"""Resolve signed contract clauses and reconcile them to the scoped inventory."""

from datetime import date


_SCOPE = """
MATCH (dataset:Dataset {ds: $ds})
MATCH (contract:Contract {ds: $ds, id: $contract, sku: $sku})
      -[:COVERS]->(app:Application {ds: $ds, id: $app})
MATCH (contract)-[:OWNED_BY]->(buyer:Person {ds: $ds}),
      (app)-[:OWNED_BY]->(manager:Person {ds: $ds})
RETURN contract.currency AS currency, buyer.id AS contractOwnerId,
       manager.id AS inventoryOwnerId,
       [(contract)-[:SUPPORTED_BY]->(e:Evidence {ds: $ds}) | e.id] AS contractEvidence,
       [(dataset)-[:SUPPORTED_BY]->(e:Evidence {ds: $ds}) | e.id] AS populationEvidence,
       [(app)-[:SUPPORTED_BY]->(e:Evidence {ds: $ds}) | e.id] AS inventoryEvidence,
       COUNT {
           MATCH (s:Assignment {ds: $ds, sku: $sku})-[:LICENSES]->(app)
           WHERE s.validFrom <= $asOf AND (s.validTo IS NULL OR $asOf < s.validTo)
       } AS assignedCount
"""

_WINNERS = """
UNWIND $lookups AS need
MATCH (c:Contract {ds: $ds, id: $contract, sku: $sku})-[:HAS_INSTRUMENT]->
      (i:Instrument {ds: $ds, status: 'signed'})-[:SETS]->(t:Term {ds: $ds})
WHERE t.key = need.key AND i.signedOn <= $asOf AND t.validFrom <= need.onDate
  AND (t.validTo IS NULL OR need.onDate < t.validTo)
WITH need, collect(t) AS eligible
UNWIND eligible AS winner
WITH need, eligible, winner
WHERE NOT EXISTS {
    MATCH (replacement:Term {ds: $ds})-[:SUPERSEDES*1..8]->(winner)
    WHERE replacement IN eligible
}
MATCH (i:Instrument {ds: $ds})-[:SETS]->(winner)-[:SUPPORTED_BY]->(e:Evidence {ds: $ds})
      -[:IN_DOCUMENT]->(doc:SourceDocument {ds: $ds})
MATCH (i)-[:SUPPORTED_BY]->(execution:Evidence {ds: $ds})-[:IN_DOCUMENT]->(doc)
RETURN need.field AS field, winner.id AS termId, winner.valueInt AS value,
       winner.unit AS unit, e.id AS anchor, doc.id AS document,
       i.id AS instrumentId, execution.id AS signatureAnchor
ORDER BY field, termId
"""


def resolve_terms(tx, ds: str, as_of: date, renewal_on: date, *,
                  contract_id="contract:meet-host", app_id="app:meet", sku="MEET-NAMED-HOST"):
    """Return uniquely resolved facts and actionable blockers in one read transaction."""
    params = dict(ds=ds, contract=contract_id, sku=sku, asOf=as_of)
    scope = tx.run(_SCOPE, **params, app=app_id).single()
    if scope is None:
        raise ValueError(f"Unknown dataset, contract, application or SKU: {ds}, {contract_id}, {app_id}, {sku}")
    if scope["currency"] != "USD":
        raise ValueError(f"Unsupported contract currency: {scope['currency']}")

    lookups = [
        dict(field="currentQuantity", key="purchased_seats", onDate=as_of, unit="seats"),
        dict(field="currentPrice", key="price_usd_cents_per_seat_month", onDate=as_of,
             unit="USD_cents_per_seat_month"),
        dict(field="renewalPrice", key="price_usd_cents_per_seat_month", onDate=renewal_on,
             unit="USD_cents_per_seat_month"),
        dict(field="signedMinimum", key="min_seats", onDate=renewal_on, unit="seats"),
    ]
    candidates = {need["field"]: [] for need in lookups}
    for row in tx.run(_WINNERS, **params, lookups=lookups):
        fact = dict(row)
        candidates[fact.pop("field")].append(fact)

    result = {key: scope[key] for key in ("contractOwnerId", "inventoryOwnerId", "assignedCount")}
    blockers = []
    for need in lookups:
        field = need["field"]
        winners = candidates[field]
        if len(winners) == 1 and winners[0]["unit"] == need["unit"]:
            result[field] = winners[0]
            continue
        result[field] = None
        reason = "missing_term"
        if winners:
            reason = "ambiguous_term" if len(winners) > 1 else "invalid_unit"
        anchors = set(scope["contractEvidence"])
        for fact in winners:
            anchors.update((fact["anchor"], fact["signatureAnchor"]))
        blockers.append(dict(
            key=field, reason=reason, ownerId=scope["contractOwnerId"],
            question=f"Which signed clause establishes {need['key']} for {need['onDate']}?",
            candidates=winners, evidenceIds=sorted(anchors),
        ))

    purchase = result["currentQuantity"]
    if purchase and purchase["value"] != result["assignedCount"]:
        anchors = {purchase["anchor"], *scope["populationEvidence"], *scope["inventoryEvidence"]}
        blockers.append(dict(
            key="assignedCount", reason="inventory_mismatch", ownerId=scope["inventoryOwnerId"],
            question=f"Can you reconcile the {result['assignedCount']} assigned seats "
                     f"with the {purchase['value']} purchased seats?",
            candidates=[], evidenceIds=sorted(anchors),
        ))
    result.update(status="blocked" if blockers else "resolved", blockers=blockers)
    return result
