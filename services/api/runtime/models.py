"""Validation boundary for a single source snapshot before its graph transaction."""

from collections import defaultdict
from dataclasses import dataclass
from datetime import date
from hashlib import sha256
import re


@dataclass
class Node:
    id: str
    label: str
    properties: dict


@dataclass(frozen=True)
class Edge:
    start: str
    type: str
    end: str


# All fields listed are mandatory. Date and integer fields are checked separately.
REQUIRED = {
    "Dataset": "alias manifestSha256 asOf renewalOn schemaVersion",
    "Vendor": "name", "Application": "name kind", "Department": "name", "Person": "displayName",
    "Assignment": "sku role validFrom", "UsageWindow": "start end metric exportStatus",
    "Observation": "events coverage", "Contract": "sku currency renewalOn",
    "Instrument": "kind status", "Term": "key valueInt unit validFrom",
    "Requirement": "title cadence capability validFrom", "Dependency": "capability purpose validFrom",
    "AccessAssertion": "disposition assertedOn validFrom rationale",
    "SourceDocument": "title revision relativePath sha256 issuedOn mediaType",
    "Evidence": "locatorKind locator excerpt excerptSha256",
}
DATES = set("start end asOf renewalOn validFrom validTo assertedOn signedOn issuedOn".split())
INTEGERS = {"valueInt", "events", "schemaVersion"}
DIGESTS = {"sha256", "manifestSha256", "excerptSha256"}
ENUMS = {
    ("Observation", "coverage"): {"complete", "partial"},
    ("Instrument", "status"): {"draft", "signed"},
    ("Instrument", "kind"): {"agreement", "amendment"},
    ("AccessAssertion", "disposition"): {"required", "release_cleared"},
    ("Evidence", "locatorKind"): {"clause", "row"},
}


def fail(identifier, reason):
    raise ValueError(f"{identifier}: {reason}")


def _validate_node(node, required, dates, integers):
    if not isinstance(node.id, str) or not node.id.strip() or node.label not in required:
        fail(node.id, f"invalid identity or unsupported label {node.label!r}")
    p = node.properties
    if not isinstance(p, dict):
        fail(node.id, "properties must be a map")
    if {"ds", "id"} & p.keys():
        fail(node.id, "id and ds are assigned by the snapshot writer")
    fields = set(required[node.label].split())
    missing = fields - p.keys()
    if missing:
        fail(node.id, f"missing {', '.join(sorted(missing))}")
    for key, value in p.items():
        if key in dates:
            if type(value) is not date:
                fail(node.id, f"{key} requires a date")
        elif key in integers:
            if type(value) is not int or not 0 <= value <= 2**63-1:
                fail(node.id, f"{key} requires a nonnegative integer")
        elif key in fields:
            if not isinstance(value, str) or not value.strip():
                fail(node.id, f"{key} requires non-empty text")
        elif type(value) not in {int, str, bool, date}:
            fail(node.id, f"unsupported property value for {key}")
        if key in DIGESTS and not re.fullmatch(r"[a-f0-9]{64}", value):
            fail(node.id, f"invalid SHA-256 in {key}")
        allowed = ENUMS.get((node.label, key))
        if allowed and value not in allowed:
            fail(node.id, f"{key} must be one of {sorted(allowed)}")
    for start, end in (("validFrom", "validTo"), ("start", "end")):
        if start in p and end in p and p[start] >= p[end]:
            fail(node.id, f"{end} must follow {start}")
    if node.label == "Instrument" and (p["status"] == "signed") != ("signedOn" in p):
        fail(node.id, "signed status must agree with signedOn")
    if node.label == "Evidence" and sha256(p["excerpt"].encode()).hexdigest() != p["excerptSha256"]:
        fail(node.id, "excerpt checksum mismatch")


# (source, verb, target). Outgoing/incoming multiplicities use '?' for zero or
# one, '1' for exactly one, '+' for one or more, and '*' for unrestricted.
RULES = {
    ("Vendor", "OFFERS", "Application"): ("*", "1"),
    ("Person", "MEMBER_OF", "Department"): ("1", "*"),
    ("Department", "REVIEWED_BY", "Person"): ("1", "*"),
    ("Assignment", "HELD_BY", "Person"): ("1", "*"),
    ("Assignment", "LICENSES", "Application"): ("1", "*"),
    ("UsageWindow", "FOR_APP", "Application"): ("1", "*"),
    ("Observation", "FOR_SEAT", "Assignment"): ("1", "*"),
    ("Observation", "IN_WINDOW", "UsageWindow"): ("1", "*"),
    ("Contract", "COVERS", "Application"): ("1", "*"),
    ("Contract", "WITH_VENDOR", "Vendor"): ("1", "*"),
    ("Contract", "HAS_INSTRUMENT", "Instrument"): ("+", "1"),
    ("Instrument", "AMENDS", "Instrument"): ("?", "*"),
    ("Instrument", "FROM_DOCUMENT", "SourceDocument"): ("1", "*"),
    ("Instrument", "SETS", "Term"): ("*", "1"),
    ("Term", "SUPERSEDES", "Term"): ("?", "*"),
    ("Requirement", "USES", "Application"): ("+", "*"),
    ("Application", "CONSUMES", "Dependency"): ("*", "1"),
    ("Dependency", "PROVIDER", "Application"): ("1", "*"),
    ("AccessAssertion", "FOR_SEAT", "Assignment"): ("1", "*"),
    ("AccessAssertion", "ASSERTED_BY", "Person"): ("1", "*"),
    ("AccessAssertion", "FOR_REQUIREMENT", "Requirement"): ("?", "*"),
    ("Evidence", "IN_DOCUMENT", "SourceDocument"): ("1", "*"),
}
for source in ("Requirement", "Application", "Contract"):
    RULES[source, "OWNED_BY", "Person"] = ("1", "*")
for source in REQUIRED.keys() - {"Evidence", "SourceDocument"}:
    count = {"Dataset": "*", "Term": "1"}.get(source, "+")
    RULES[source, "SUPPORTED_BY", "Evidence"] = (count, "*")


def _check_count(identifier, relation, count, expected):
    if ((expected in {"1", "+"} and count == 0) or
            (expected in {"1", "?"} and count > 1)):
        fail(identifier, f"{relation} cardinality {count}, expected {expected}")


@dataclass
class Snapshot:
    ds: str
    nodes: list[Node]
    edges: list[Edge]

    def validate(self):
        if not re.fullmatch(r"[0-9a-f]{64}", self.ds):
            fail(self.ds, "invalid dataset digest")
        datasets = [n for n in self.nodes if n.label == "Dataset"]
        if len(datasets) != 1:
            fail(self.ds, "exactly one Dataset is required")
        version = datasets[0].properties.get("schemaVersion")
        if type(version) is not int or version not in (1, 2):
            fail(self.ds, "unsupported schema version")
        required, rules, dates, integers = REQUIRED, RULES, DATES, INTEGERS
        if version == 2:
            from .consulting_ingest import schema
            required, rules, dates, integers = schema.REQUIRED, schema.RULES, schema.DATES, schema.INTEGERS
        by_id = {}
        by_label = defaultdict(list)
        for node in self.nodes:
            _validate_node(node, required, dates, integers)
            if node.id in by_id:
                fail(node.id, "duplicate node ID")
            by_id[node.id] = node
            by_label[node.label].append(node)
        outgoing = defaultdict(list)
        incoming = defaultdict(list)
        seen = set()
        for edge in self.edges:
            for identifier in (edge.start, edge.end):
                if identifier not in by_id:
                    fail(identifier, f"unresolved endpoint of {edge}")
            pattern = (by_id[edge.start].label, edge.type, by_id[edge.end].label)
            if pattern not in rules:
                fail(edge.start, f"invalid relationship {pattern} to {edge.end}")
            if edge in seen:
                fail(edge.start, f"duplicate edge {edge}")
            seen.add(edge)
            outgoing[edge.start, edge.type].append(edge.end)
            incoming[edge.end, edge.type].append(edge.start)
        for (source, rel, target), (out_limit, in_limit) in rules.items():
            if out_limit != "*":
                for node in by_label[source]:
                    _check_count(node.id, rel, len(outgoing[node.id, rel]), out_limit)
            if in_limit != "*":
                for node in by_label[target]:
                    _check_count(node.id, rel, len(incoming[node.id, rel]), in_limit)

        def out(identifier, rel):
            return outgoing[identifier, rel][0]

        def inc(identifier, rel):
            return incoming[identifier, rel][0]

        if version == 2:
            from .consulting_ingest.validation import validate_firm
            validate_firm(by_id, by_label, outgoing, incoming)
            return

        # Keep one observation per assignment/window even when record IDs differ.
        pairs = set()
        for obs in by_label["Observation"]:
            seat, window = out(obs.id, "FOR_SEAT"), out(obs.id, "IN_WINDOW")
            if (seat, window) in pairs:
                fail(obs.id, f"duplicate observation for {seat}/{window}")
            if out(seat, "LICENSES") != out(window, "FOR_APP"):
                fail(obs.id, "seat and usage window cover different applications")
            pairs.add((seat, window))

        assignments = defaultdict(list)
        for seat in by_label["Assignment"]:
            key = (out(seat.id, "LICENSES"), seat.properties["sku"], out(seat.id, "HELD_BY"))
            assignments[key].append(seat)
        for seats in assignments.values():
            seats.sort(key=lambda seat: seat.properties["validFrom"])
            for prev, curr in zip(seats, seats[1:]):
                if prev.properties.get("validTo", date.max) > curr.properties["validFrom"]:
                    fail(curr.id, f"assignment overlaps {prev.id}")

        for contract in by_label["Contract"]:
            if inc(out(contract.id, "COVERS"), "OFFERS") != out(contract.id, "WITH_VENDOR"):
                fail(contract.id, "contract vendor does not offer the covered application")

        for instrument in by_label["Instrument"]:
            parents = outgoing[instrument.id, "AMENDS"]
            if bool(parents) != (instrument.properties["kind"] == "amendment"):
                fail(instrument.id, "amendments require one AMENDS edge and base agreements require zero")
            if parents and inc(instrument.id, "HAS_INSTRUMENT") != inc(parents[0], "HAS_INSTRUMENT"):
                fail(instrument.id, "amendment crosses contract family")
            _check_chain(instrument.id, "AMENDS", outgoing)

        for term in by_label["Term"]:
            instrument = inc(term.id, "SETS")
            anchor = out(term.id, "SUPPORTED_BY")
            _check_term_anchor(term, by_id[anchor], out(anchor, "IN_DOCUMENT"),
                               out(instrument, "FROM_DOCUMENT"))
            for target_id in outgoing[term.id, "SUPERSEDES"]:
                target = by_id[target_id]
                if (inc(instrument, "HAS_INSTRUMENT") != inc(inc(target_id, "SETS"), "HAS_INSTRUMENT")
                        or term.properties["key"] != target.properties["key"]
                        or term.properties["unit"] != target.properties["unit"]
                        or term.properties["validFrom"] < target.properties["validFrom"]
                        or term.properties.get("validTo", date.max) > target.properties.get("validTo", date.max)):
                    fail(term.id, f"incompatible replacement for {target_id}")
            _check_chain(term.id, "SUPERSEDES", outgoing, max_hops=8)


def _check_term_anchor(term, evidence, document, instrument_document):
    if document != instrument_document or evidence.properties["locatorKind"] != "clause":
        fail(term.id, "term anchor must cite a clause in its own instrument document")
    embedded_ids = re.findall(r"(?m)^- id: (.+)$", evidence.properties["excerpt"])
    if embedded_ids != [term.id]:
        fail(term.id, f"source clause {evidence.id} identifies {embedded_ids}, expected {term.id}")


def _check_chain(identifier, rel, outgoing, max_hops=None):
    current = identifier
    visited = {current}
    while outgoing[current, rel]:
        current = outgoing[current, rel][0]
        if current in visited or (max_hops is not None and len(visited) > max_hops):
            fail(identifier, f"cyclic or overlong {rel} path")
        visited.add(current)
