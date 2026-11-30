"""Evaluate a renewal once and reopen its immutable, evidence-backed result."""

from hashlib import sha256
import json
from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, Query, Request

from .evidence import manifest_for_alias
from .http_common import DatasetId, SessionDep, source_root
from .recommend import recommend
from .saved_results import read_scenario
from .scenario_models import Case, ScenarioRequest, ScenarioResult


router = APIRouter()
ENGINE_VERSION = "renewal-1"
CONTRACT = "contract:meet-host"
WINDOW = "window:meet-2026-q3"
APP = "app:meet"
SKU = "MEET-NAMED-HOST"
ScenarioId = Annotated[str, Path(pattern=r"^[0-9a-f]{64}$")]
TERM_FIELDS = ("currentQuantity", "currentPrice", "renewalPrice", "signedMinimum")


def _canonical(data):
    return json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def _metadata(tx, ds):
    row = tx.run(
        "MATCH (d:Dataset {ds:$ds}) RETURN d.alias AS alias, "
        "toString(d.asOf) AS asOf, toString(d.renewalOn) AS renewalOn, "
        "d.manifestSha256 AS manifestSha256",
        ds=ds,
    ).single()
    if row is None:
        raise HTTPException(404, "Unknown dataset")
    return dict(row)


def _bootstrap(tx, ds, alias, manifest_hash, cached):
    meta = _metadata(tx, ds)
    if meta["manifestSha256"] != manifest_hash or meta["alias"] != alias:
        raise HTTPException(409, "The published snapshot and source manifest disagree")
    key = (ds, alias, manifest_hash, meta["asOf"], meta["renewalOn"], ENGINE_VERSION)
    if cached is not None and cached[0] == key:
        return cached
    result = recommend(tx, ds)
    case = dict(ds=ds, alias=alias, asOf=meta["asOf"], renewalOn=meta["renewalOn"],
                currency=result["currency"], contractId=CONTRACT, windowId=WINDOW, appId=APP,
                window=result["activity"]["window"],
                sku=SKU, ownerId=result["terms"]["contractOwnerId"], basis="signed",
                defaultRequestedSeats=result["supportedSeats"], signedMin=result["signedMin"],
                status=result["status"], blockers=result["terms"]["blockers"])
    return key, case


@router.get("/cases/conferencing-renewal", response_model=Case)
def bootstrap_case(request: Request, session: SessionDep,
                   alias: Annotated[str, Query(max_length=128)] = "renewal-v1"):
    manifest, manifest_hash = manifest_for_alias(source_root(), alias)
    # Each process retains one compact case. Every hit still verifies the mounted
    # manifest against the published dataset in a live database transaction.
    cached = getattr(request.app.state, "renewal_case", None)
    entry = session.execute_read(_bootstrap, manifest["datasetSha256"], alias, manifest_hash, cached)
    request.app.state.renewal_case = entry
    return entry[1]


def _facts(result, terms):
    """Give each public metric its unit, basis and direct evidence or input references."""
    facts = {}
    activity = result["activity"]
    access = result["access"]
    basis = result["basis"]
    override_ref = ["input:minimumOverride"] if basis == "assumed" else []
    proposal_refs = ["input:requestedSeats", *override_ref]

    def add(key, value, unit, basis, evidence, inputs=()):
        facts[key] = dict(id=f"fact:{key}", value=value, unit=unit, basis=basis,
                          evidenceIds=sorted(evidence), inputRefs=list(inputs))

    def term_sources(field):
        term = terms[field]
        if term:
            return {term["anchor"], term["signatureAnchor"]}
        return {source for blocker in result["terms"]["blockers"] if blocker["key"] == field
                for source in blocker["evidenceIds"]}

    purchase = term_sources("currentQuantity")
    current_price = term_sources("currentPrice")
    renewal_price = term_sources("renewalPrice")
    signed = term_sources("signedMinimum")
    floor_sources = signed if basis == "signed" else set()
    telemetry = {anchor for seat in activity["seats"] for anchor in seat["evidenceIds"]}
    reviewed = {anchor for seat in access["seats"] for anchor in seat["evidenceIds"]}
    baseline = purchase | current_price
    supported = purchase | floor_sources | reviewed

    add("currentQuantity", terms["currentQuantity"]["value"] if terms["currentQuantity"] else None,
        "seats", "signed", purchase)
    for key in ("currentPrice", "renewalPrice"):
        add(key, terms[key]["value"] if terms[key] else None, "USD_cents_per_seat_month",
            "signed", term_sources(key))
    add("signedMin", result["signedMin"], "seats", "signed", signed)
    add("effectiveMin", result["effectiveMin"], "seats", basis, floor_sources, override_ref)
    if override_ref:
        facts["minimumOverride"] = dict(id="input:minimumOverride", value=result["minimumOverride"],
                                        unit="seats", basis="assumed", evidenceIds=[], inputRefs=[])
    add("requestedSeats", result["requestedSeats"], "seats", "proposal", set(), ["input:requestedSeats"])
    add("baselineCents", result["baselineCents"], "USD_cents_per_year", "signed", baseline)
    add("priceCentsPerSeatYear", result["priceCentsPerSeatYear"], "USD_cents_per_seat_year",
        "signed", renewal_price)
    for key in ("assignedSeats", "confirmedActiveSeats", "completeZeroSeats", "unknownSeats"):
        add(key, activity[key], "seats", "observed", telemetry)
    for key in ("confirmedActivePerAssigned", "completeCoverage", "activeAmongFullyObserved"):
        add(key, activity[key], "seat_ratio", "observed", telemetry)
    for key in ("protectedCount", "clearedCount", "pendingCount"):
        add(key, access[key], "seats", "observed", reviewed)
    add("signedCeilingCents", result["signedCeilingCents"], "USD_cents_per_year", "signed",
        purchase | renewal_price | signed)
    add("ceilingCents", result["ceilingCents"], "USD_cents_per_year", basis,
        purchase | renewal_price | floor_sources, override_ref)
    add("supportedSeats", result["supportedSeats"], "seats", basis, supported, override_ref)
    add("supportedMaxSavingsCents", result["supportedMaxSavingsCents"], "USD_cents_per_year", basis,
        supported | renewal_price, override_ref)
    add("signedFloorReleaseGap", result["signedFloorReleaseGap"], "seats", "signed",
        purchase | reviewed | signed)
    add("releaseGap", result["releaseGap"], "seats", basis, supported, proposal_refs)
    add("nearestFeasibleSeats", result["nearestFeasibleSeats"], "seats", basis, floor_sources, proposal_refs)
    add("proposedCostCents", result["proposedCostCents"], "USD_cents_per_year", basis,
        renewal_price | floor_sources, proposal_refs)
    add("proposedDeltaCents", result["proposedDeltaCents"], "USD_cents_per_year", basis,
        baseline | renewal_price | floor_sources, proposal_refs)
    return facts


def _check_case_inputs(tx, ds, request):
    for key, actual, expected, label in (("contractId", request.contractId, CONTRACT, "Contract"),
                                          ("windowId", request.windowId, WINDOW, "UsageWindow")):
        if actual == expected:
            continue
        match = tx.run("MATCH (n:Entity {ds:$ds, id:$id}) RETURN labels(n) AS labels",
                       ds=ds, id=actual).single()
        if match is None:
            raise HTTPException(404, f"Unknown {key} in dataset")
        raise HTTPException(422, f"{key} must identify the case's {label}")


def _evaluate(tx, ds, request):
    meta = _metadata(tx, ds)
    _check_case_inputs(tx, ds, request)
    inputs = dict(request.model_dump(), appId=APP, sku=SKU, asOf=meta["asOf"], renewalOn=meta["renewalOn"])
    identity = dict(ds=ds, engineVersion=ENGINE_VERSION, inputs=inputs)
    scenario_id = sha256(_canonical(identity).encode()).hexdigest()
    # The existing unique Entity(ds,id) key serializes claims, including concurrent POSTs.
    # A failed evaluation or link write rolls back this claim in the same transaction.
    claimed = tx.run(
        "MERGE (s:Entity {ds:$ds, id:$id}) ON CREATE SET s:Scenario "
        "RETURN s:Scenario AS scenario, s.resultJson AS bundle",
        ds=ds, id=scenario_id,
    ).single(strict=True)
    if not claimed["scenario"]:
        raise RuntimeError("Scenario identity collides with another entity")
    if claimed["bundle"] is not None:
        return json.loads(claimed["bundle"])

    try:
        result = recommend(tx, ds, request.requestedSeats, request.minimumOverride)
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
    terms = {key: result["terms"][key] for key in TERM_FIELDS}
    observations = {seat["seatId"]: seat for seat in result["activity"]["seats"]}
    seats = [dict(observations[seat["seatId"]], **seat) for seat in result["access"]["seats"]]
    facts = _facts(result, terms)
    blockers = result["terms"]["blockers"]
    envelope = dict(identity, scenarioId=scenario_id, currency=result["currency"], status=result["status"],
                    window=result["activity"]["window"],
                    basis=result["basis"], facts=facts, terms=terms, selectedClearedIds=result["selectedClearedIds"],
                    partialClearedPool=result["partialClearedPool"], blockers=blockers, assignments=seats)
    envelope = ScenarioResult.model_validate(envelope).model_dump(mode="json")
    scalars = {key: result[key] for key in ("signedMin", "effectiveMin", "baselineCents", "ceilingCents",
                                            "supportedMaxSavingsCents", "proposedCostCents", "proposedDeltaCents",
                                            "releaseGap", "requestedSeats", "status")}
    scalars.update({key: result["access"][key] for key in ("protectedCount", "pendingCount", "clearedCount")})
    tx.run("MATCH (s:Scenario {ds:$ds,id:$id}) SET s += $scalars, s.inputJson=$inputs, "
           "s.resultJson=$bundle, s.engineVersion=$engine",
           ds=ds, id=scenario_id, scalars=scalars, inputs=_canonical(inputs),
           bundle=_canonical(envelope), engine=ENGINE_VERSION).consume()
    evidence = {anchor for fact in facts.values() for anchor in fact["evidenceIds"]}
    evidence.update(anchor for seat in seats for anchor in seat["evidenceIds"])
    evidence.update(anchor for blocker in blockers for anchor in blocker["evidenceIds"])
    term_ids = {term["termId"] for term in terms.values() if term}
    for relation, label, ids in (("ASSESSES", "Contract", [CONTRACT]), ("USES_WINDOW", "UsageWindow", [WINDOW]),
                                 ("USES_TERM", "Term", sorted(term_ids)), ("CITES", "Evidence", sorted(evidence))):
        row = tx.run(f"MATCH (s:Scenario {{ds:$ds,id:$id}}) UNWIND $ids AS target "
                     f"MATCH (n:{label} {{ds:$ds,id:target}}) CREATE (s)-[:{relation}]->(n) "
                     "RETURN count(n) AS count", ds=ds, id=scenario_id, ids=ids).single(strict=True)
        if row["count"] != len(ids):
            raise RuntimeError(f"Unresolved scenario {relation} reference")
    return envelope


@router.post("/datasets/{ds}/scenarios", response_model=ScenarioResult)
def create_scenario(ds: DatasetId, request: ScenarioRequest, session: SessionDep):
    return session.execute_write(_evaluate, ds, request)


@router.get("/datasets/{ds}/scenarios/{scenario_id}", response_model=ScenarioResult)
def get_scenario(ds: DatasetId, scenario_id: ScenarioId, session: SessionDep):
    return session.execute_read(read_scenario, ds, scenario_id)
