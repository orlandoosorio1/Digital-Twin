"""Translate sourced HR, access and service records into one immutable firm."""

from ..extract import properties, snapshot_entities
from ..models import Edge, Node, Snapshot
from . import schema


# Each foreign-key column maps to an edge directed from the row's entity.
ENTITIES = {
    "departments": ("Department", {}),
    "people": ("Person", {"departmentId": "MEMBER_OF", "managerId": "REPORTS_TO"}),
    "applications": ("Application", {"ownerId": "OWNED_BY"}),
    "grants": ("AccessGrant", {"personId": "HELD_BY", "applicationId": "FOR_APP"}),
    "host-seats": ("HostSeat", {"personId": "HELD_BY", "applicationId": "FOR_APP"}),
    "dependencies": ("Dependency", {"providerId": "PROVIDER"}),
    "record-links": ("RecordLink", {"fromId": "FROM_RECORD", "toId": "TO_RECORD"}),
    **{register: ("BusinessRecord", {"personId": "INVOLVES", "applicationId": "IN_APPLICATION"})
       for register in schema.REGISTERS},
}


def assemble_firm(ds, manifest, manifest_hash, docs, records):
    expected = set(schema.CSV_COLUMNS) | {"doc:sow"}
    if {doc.id for doc in docs} != expected:
        raise ValueError("Consulting manifest must contain the specified registers and signed SOW")
    _, nodes, edges = snapshot_entities(manifest, manifest_hash, docs, records)
    clauses = {}
    rates = {}
    for record in records:
        values = record.values
        identifier = values["id"]
        if record.kind == "clause":
            if record.document_id != "doc:sow" or identifier in clauses:
                raise ValueError(f"{record.anchor}: invalid or repeated governing clause")
            clauses[identifier] = record
            continue
        register = record.document_id.removeprefix("doc:")
        label, relations = ENTITIES[register]
        fields = [k for k in values if k not in relations and k not in {"id", "consumerId"}]
        props = properties(values, " ".join(fields), schema.DATES, schema.INTEGERS)
        if label == "BusinessRecord":
            props["register"] = register
        node = Node(identifier, label, props)
        nodes.append(node)
        edges.append(Edge(identifier, "SUPPORTED_BY", record.anchor))
        edges.extend(Edge(identifier, rel, values[key]) for key, rel in relations.items() if values[key])
        if register == "dependencies":
            edges.append(Edge(values["consumerId"], "CONSUMES", identifier))
        elif register == "rates":
            rates[identifier] = node

    if not clauses:
        raise ValueError("Missing governing SOW clauses")
    for rate_id, clause in clauses.items():
        rate = rates.get(rate_id)
        if rate is None:
            raise ValueError(f"{clause.anchor}: missing corresponding rate")
        values = clause.values
        if (values.get("status") != "signed" or rate.properties.get("status") != "signed"
                or values.get("currency") != "USD"
                or values.get("projectCode") != rate.properties.get("projectCode")
                or str(rate.properties.get("rateCents")) != values.get("rateCents")
                or not all(values.get(key) for key in ("signedOn", "validFrom", "validTo"))):
            raise ValueError(f"{clause.anchor}: signed clause disagrees with rate or lacks effective dates")
        rate.properties.update(properties(values, "signedOn validFrom validTo currency", schema.DATES))
        edges.append(Edge(rate_id, "SUPPORTED_BY", clause.anchor))
    return Snapshot(ds, nodes, edges)
