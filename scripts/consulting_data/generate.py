"""Reproduce the consulting-v1 source pack with Python's standard library."""

import argparse
import csv
from hashlib import sha256
from io import StringIO
import json
from pathlib import Path

from access import access_for, APPLICATIONS, DEPENDENCIES
from journeys import FIELDS, SOW, workflow_sources
from workforce import build_people, DEPARTMENTS


ROOT = Path(__file__).resolve().parents[2]
HISTORICAL = ROOT / "fixtures" / "renewal-v1"
AS_OF = "2027-04-01"
HISTORICAL_DIGEST = "8f6838ffd7abf12fe2006b1145c6cb2fdf6a5df42a8b97f311e65a0193823b62"
REGISTERS = {
    "departments": ("Home department register", "id name"),
    "people": ("Alden People employee directory", "id displayName departmentId managerId office jobFamily jobTitle responsibility startDate status"),
    "applications": ("Accountable application owners and service purposes", "id name vendor kind purpose ownerId typicalUsers"),
    "grants": ("Northgate group access and authorization register", "id personId applicationId role reason validFrom validTo"),
    "host-seats": ("Meridian named-host seat reconciliation", "id personId applicationId historicalSeatId historicalPersonId historicalDataset"),
    "dependencies": ("Application operating dependencies", "id consumerId providerId purpose"),
    "record-links": ("Cross-system record reconciliation", "id fromId toId relationship"),
}
BUSINESS_REGISTERS = {
    "hires": "Alden People hiring approvals", "tickets": "Fieldstone equipment requests",
    "access-events": "Northgate provisioning log", "schedules": "Meridian Workspace induction calendar",
    "learning": "Client Academy learning history", "sessions": "Meridian Meet host and attendance log",
    "opportunities": "Westhaven won opportunities", "projects": "Cairn engagement staffing register",
    "time": "Cairn consultant time ledger", "invoices": "Dunley invoice dispute register",
    "rates": "Pactwell billing rate register",
}


def canonical(obj):
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def historical_exports():
    manifest = json.loads((HISTORICAL / "manifest.json").read_bytes())
    ds = manifest.pop("datasetSha256")
    if ds != HISTORICAL_DIGEST or sha256(canonical(manifest)).hexdigest() != ds:
        raise ValueError("renewal-v1: original dataset identity changed")
    docs = {d["id"]: d for d in manifest["documents"]}
    result = []
    for key in ("people", "assignments"):
        doc = docs[f"doc:{key}"]
        raw = (HISTORICAL / doc["relativePath"]).read_bytes()
        if sha256(raw).hexdigest() != doc["sha256"]:
            raise ValueError(f"{doc['id']}: original source digest changed")
        result.append(list(csv.DictReader(StringIO(raw.decode(), newline=""))))
    return result


def csv_bytes(fields, rows):
    stream = StringIO(newline="")
    writer = csv.DictWriter(stream, fieldnames=fields, lineterminator="\n")
    writer.writeheader()
    for row in rows:
        missing = set(fields).difference(row)
        if missing:
            raise ValueError(f"{row.get('id', '<unknown>')}: missing columns {sorted(missing)}")
        writer.writerow(row)
    return stream.getvalue().encode()


def build_pack():
    old_people, seats = historical_exports()
    people = build_people(old_people)
    registers = workflow_sources(people)
    registers["people"] = people
    registers["departments"] = [dict(id=f"dept:{key}", name=spec[0]) for key, spec in DEPARTMENTS.items()]
    registers["departments"].append(dict(id="dept:executive", name="Executive Office"))
    app_fields = REGISTERS["applications"][1].split()
    registers["applications"] = [dict(zip(app_fields, ("app:"+key, *values), strict=True))
                                for key, *values in APPLICATIONS]
    registers["dependencies"] = [
        dict(id=f"dep:{consumer}-{provider}", consumerId="app:"+consumer, providerId="app:"+provider, purpose=purpose)
        for consumer, provider, purpose in DEPENDENCIES
    ]
    registers["grants"] = [
        dict(id=f"grant:{p['id']}:{app}:{role}", personId=p["id"], applicationId="app:"+app,
             role=role, reason=reason, validFrom=max(p["startDate"], "2026-01-01"), validTo="")
        for p in people for app, role, reason in access_for(p)
    ]
    registers["host-seats"] = [
        dict(id=f"host:{row['id']}", personId=row["personId"], applicationId=row["applicationId"],
             historicalSeatId=row["id"], historicalPersonId=row["personId"], historicalDataset=HISTORICAL_DIGEST)
        for row in seats
    ]
    ids = set()
    files = {}
    docs = []
    definitions = {**REGISTERS, **{k: (title, " ".join(FIELDS)) for k, title in BUSINESS_REGISTERS.items()}}
    for key, (title, header) in sorted(definitions.items()):
        filename = key + ".csv"
        rows = registers[key]
        for row in rows:
            if not row["id"] or row["id"] in ids:
                raise ValueError(f"doc:{key}: duplicate or missing row id {row['id']!r}")
            ids.add(row["id"])
        files[filename] = csv_bytes(header.split(), rows)
        docs.append(dict(id="doc:"+key, title=title, revision="1", issuedOn=AS_OF, relativePath=filename,
                         mediaType="text/csv", rowKey="id", sha256=sha256(files[filename]).hexdigest()))
    for link in registers["record-links"]:
        for field in ("fromId", "toId"):
            if link[field] not in ids:
                raise ValueError(f"{link['id']}: unknown {field} {link[field]}")

    files["sow.md"] = ("# Signed statement of work NM-042\n\nSynthetic commercial record.\n\n"
                       "## §1 Implementation rate and scope\n\n" + SOW + "\n").encode()
    section = dict(locator="1", factId="rate:standard", excerptSha256=sha256(SOW.encode()).hexdigest())
    docs.append(dict(id="doc:sow", title="Northmill signed statement of work NM-042", revision="signed-1",
                     issuedOn="2027-02-15", relativePath="sow.md", mediaType="text/markdown",
                     sections=[section], sha256=sha256(files["sow.md"]).hexdigest()))
    manifest = dict(schemaVersion=2, alias="consulting-v1", asOf=AS_OF, documents=docs)
    manifest["datasetSha256"] = sha256(canonical(manifest)).hexdigest()
    files["manifest.json"] = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode()
    return manifest["datasetSha256"], files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "fixtures" / "consulting-v1")
    parser.add_argument("--check", action="store_true", help="Compare all generated bytes with the existing pack")
    opts = parser.parse_args()
    ds, files = build_pack()
    if opts.check:
        actual = {p.name for p in opts.output.iterdir() if p.is_file()}
        if actual != files.keys():
            parser.exit(1, f"Unexpected or missing files: {sorted(actual ^ files.keys())}\n")
        for name, raw in files.items():
            if (opts.output / name).read_bytes() != raw:
                parser.exit(1, f"Source mismatch: {name}\n")
    else:
        opts.output.mkdir(parents=True, exist_ok=True)
        for name, raw in files.items():
            (opts.output / name).write_bytes(raw)
    print(f"consulting-v1 {ds} · {len(files)} files")


if __name__ == "__main__":
    main()
