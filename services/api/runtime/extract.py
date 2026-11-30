"""Translate verified source records to graph entities, retaining their exact anchors."""

from collections import defaultdict
from datetime import date
from hashlib import sha256

from .models import DATES, INTEGERS, Edge, Node, Snapshot


# Source document IDs identify the version-one export formats, independently of paths.
CSV_LABELS = {
    "doc:vendors": "Vendor", "doc:applications": "Application",
    "doc:departments": "Department", "doc:people": "Person",
    "doc:assignments": "Assignment", "doc:usage": "Observation",
    "doc:training-roster": "AccessAssertion", "doc:release-attestations": "AccessAssertion",
    "doc:ownership": "OwnerRecord", "doc:coverage-exceptions": "CoverageException",
}
CSV_COLUMNS = {
    "doc:vendors": "id name", "doc:applications": "id name vendorId kind",
    "doc:departments": "id name", "doc:people": "id displayName departmentId",
    "doc:assignments": "id personId applicationId sku role validFrom",
    "doc:usage": "id assignmentId windowId events coverage",
    "doc:ownership": "id subjectId ownerId responsibility",
    "doc:coverage-exceptions": "id assignmentId windowId reason",
    "doc:training-roster": "id assignmentId assertedBy disposition assertedOn validFrom rationale requirementId",
    "doc:release-attestations": "id assignmentId assertedBy disposition assertedOn validFrom rationale",
}
CLAUSE_LABELS = {
    "contract": "Contract", "term": "Term", "instrument": "Instrument",
    "req": "Requirement", "dep": "Dependency", "window": "UsageWindow", "scope": "DecisionScope",
}
PROPERTIES = {
    "Vendor": "name", "Application": "name kind", "Department": "name", "Person": "displayName",
    "Assignment": "sku role validFrom validTo", "Observation": "events coverage",
    "AccessAssertion": "disposition assertedOn validFrom validTo rationale",
    "Contract": "currency sku renewalOn", "Instrument": "kind status signedOn",
    "Term": "key valueInt unit validFrom validTo", "Requirement": "title cadence capability validFrom validTo",
    "Dependency": "capability purpose validFrom validTo",
    "UsageWindow": "start end metric exportStatus sku",
}
# Each entry maps a foreign key to its relationship and the direction from this record.
OUTGOING = {
    "Person": {"departmentId": "MEMBER_OF"},
    "Assignment": {"personId": "HELD_BY", "applicationId": "LICENSES"},
    "Observation": {"assignmentId": "FOR_SEAT", "windowId": "IN_WINDOW"},
    "AccessAssertion": {"assignmentId": "FOR_SEAT", "assertedBy": "ASSERTED_BY",
                        "requirementId": "FOR_REQUIREMENT"},
    "Contract": {"applicationId": "COVERS", "vendorId": "WITH_VENDOR"},
    "Term": {"supersedes": "SUPERSEDES"},
    "Requirement": {"ownerId": "OWNED_BY", "consumerId": "USES"},
    "Dependency": {"providerId": "PROVIDER"},
    "UsageWindow": {"applicationId": "FOR_APP"},
    "Instrument": {"amends": "AMENDS"},
}
INCOMING = {
    "Application": {"vendorId": "OFFERS"}, "Dependency": {"consumerId": "CONSUMES"},
    "Instrument": {"contractId": "HAS_INSTRUMENT"}, "Term": {"instrumentId": "SETS"},
}


def properties(values, names, dates=DATES, integers=INTEGERS):
    result = {}
    for key in names.split():
        raw = values.get(key)
        if raw is None or raw == "":
            continue
        if key in dates:
            result[key] = date.fromisoformat(raw)
        elif key in integers:
            result[key] = int(raw)
        else:
            result[key] = raw
    return result


def snapshot_entities(manifest, manifest_hash, docs, records):
    dataset_id = "dataset:" + manifest["alias"]
    dataset = Node(dataset_id, "Dataset", {
        "alias": manifest["alias"], "schemaVersion": manifest["schemaVersion"],
        "asOf": date.fromisoformat(manifest["asOf"]),
        "manifestSha256": manifest_hash,
    })
    if "renewalOn" in manifest:
        dataset.properties["renewalOn"] = date.fromisoformat(manifest["renewalOn"])
    nodes = [dataset, *docs]
    edges = []
    for record in records:
        evidence = {"locatorKind": record.kind, "locator": record.locator, "excerpt": record.excerpt,
                    "excerptSha256": sha256(record.excerpt.encode()).hexdigest()}
        nodes.append(Node(record.anchor, "Evidence", evidence))
        edges.append(Edge(record.anchor, "IN_DOCUMENT", record.document_id))
    return dataset, nodes, edges


def assemble(ds, manifest, manifest_hash, docs, records):
    dataset, nodes, edges = snapshot_entities(manifest, manifest_hash, docs, records)
    by_label = defaultdict(list)
    required_docs = CSV_LABELS.keys() - {d.id for d in docs if d.properties["mediaType"] == "text/csv"}
    if required_docs:
        raise ValueError(f"Missing CSV registers: {sorted(required_docs)}")
    for record in records:
        values = record.values
        identifier = values["id"]
        anchor = record.anchor
        try:
            if record.kind == "row":
                label = CSV_LABELS[record.document_id]
            else:
                label = CLAUSE_LABELS[identifier.split(":", 1)[0]]
            by_label[label].append(record)
            if label == "OwnerRecord":
                rel = {"inventory": "OWNED_BY", "contract": "OWNED_BY",
                       "seat_review": "REVIEWED_BY"}[values["responsibility"]]
                edges.extend([Edge(values["subjectId"], rel, values["ownerId"]),
                              Edge(values["subjectId"], "SUPPORTED_BY", anchor)])
            elif label == "CoverageException":
                if not values.get("reason", "").strip():
                    raise ValueError("coverage exception needs a reason")
                for field in ("assignmentId", "windowId"):
                    edges.append(Edge(values[field], "SUPPORTED_BY", anchor))
            elif label == "DecisionScope":
                edges.append(Edge(dataset.id, "SUPPORTED_BY", anchor))
            else:
                nodes.append(Node(identifier, label, properties(values, PROPERTIES[label])))
                edges.append(Edge(identifier, "SUPPORTED_BY", anchor))
                if label == "Instrument":
                    edges.append(Edge(identifier, "FROM_DOCUMENT", record.document_id))
                for key, rel in OUTGOING.get(label, {}).items():
                    if values.get(key):
                        edges.append(Edge(identifier, rel, values[key]))
                for key, rel in INCOMING.get(label, {}).items():
                    if values.get(key):
                        edges.append(Edge(values[key], rel, identifier))
        except (ValueError, KeyError, TypeError) as exc:
            raise ValueError(f"{identifier} ({anchor}): {exc}") from exc
    try:
        reconcile(dataset, by_label, edges)
    except KeyError as exc:
        raise ValueError(f"Missing source field or reference: {exc}") from exc
    return Snapshot(ds, nodes, edges)


def exactly_one(by_label, label):
    rows = by_label[label]
    if len(rows) != 1:
        raise ValueError(f"Expected one {label} record in the renewal pack; found {len(rows)}")
    return rows[0]


def require_field(record, key, expected):
    if record.values.get(key) != expected:
        raise ValueError(f"{record.values['id']}: {key} must match {expected!r}")


def reconcile(dataset, by_label, edges):
    """Align the two exported population manifests with the case contract and seats."""
    scope = exactly_one(by_label, "DecisionScope")
    window = exactly_one(by_label, "UsageWindow")
    contract = exactly_one(by_label, "Contract")
    require_field(scope, "asOf", dataset.properties["asOf"].isoformat())
    require_field(scope, "renewalOn", dataset.properties["renewalOn"].isoformat())
    require_field(contract, "renewalOn", scope.values["renewalOn"])
    require_field(scope, "sku", contract.values["sku"])
    require_field(window, "applicationId", contract.values["applicationId"])
    require_field(window, "sku", contract.values["sku"])
    require_field(scope, "populationDocumentId", "doc:assignments")
    require_field(scope, "rosterDocumentId", "doc:training-roster")
    require_field(scope, "clearanceDocumentId", "doc:release-attestations")
    require_field(window, "observationsDocumentId", "doc:usage")
    require_field(window, "exceptionsDocumentId", "doc:coverage-exceptions")
    population = set()
    for seat in by_label["Assignment"]:
        values = seat.values
        require_field(seat, "sku", scope.values["sku"])
        require_field(seat, "applicationId", window.values["applicationId"])
        if (date.fromisoformat(values["validFrom"]) > date.fromisoformat(window.values["start"])
                or (values.get("validTo") and
                    date.fromisoformat(values["validTo"]) <= dataset.properties["renewalOn"])):
            raise ValueError(f"{values['id']}: assignment does not span the case window and renewal")
        population.add(values["id"])
        edges.append(Edge(values["id"], "SUPPORTED_BY", scope.anchor))
    if str(len(population)) != scope.values.get("populationCount"):
        raise ValueError(f"{scope.values['id']}: assignment population differs from declared count")

    seen = {}
    for record in by_label["Observation"] + by_label["CoverageException"]:
        require_field(record, "windowId", window.values["id"])
        seat = record.values["assignmentId"]
        if seat in seen:
            raise ValueError(f"{record.values['id']}: duplicate coverage for {seat} with {seen[seat]}")
        if seat not in population:
            raise ValueError(f"{record.values['id']}: unknown assignment {seat}")
        seen[seat] = record.values["id"]
        if record.document_id == "doc:usage":
            require_field(record, "id", f"obs:{window.values['id']}:{seat}")
    missing = population - seen.keys()
    if missing:
        raise ValueError(f"{window.values['id']}: missing observations or exceptions for {sorted(missing)}")
    status = window.values.get("exportStatus")
    has_gaps = bool(by_label["CoverageException"]) or any(
        r.values["coverage"] != "complete" for r in by_label["Observation"])
    if status not in {"partial", "complete"} or (has_gaps and status == "complete"):
        raise ValueError(f"{window.values['id']}: export status disagrees with telemetry coverage")

    requirements = {r.values["id"]: r for r in by_label["Requirement"]}
    for dependency in by_label["Dependency"]:
        target = dependency.values.get("requirementId")
        if target not in requirements:
            raise ValueError(f"{dependency.values['id']}: missing requirement {target}")
        for key in ("consumerId", "capability"):
            require_field(dependency, key, requirements[target].values[key])
    for record in by_label["AccessAssertion"]:
        if record.document_id == "doc:training-roster":
            require_field(record, "disposition", "required")
            if record.values.get("requirementId") not in requirements:
                raise ValueError(f"{record.values['id']}: missing host requirement")
        else:
            require_field(record, "disposition", "release_cleared")
