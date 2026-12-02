"""Rebuild or verify a release of the dated consulting snapshot, using the Python standard library.

Release 1 is the December organization and staffing baseline. Release 2 adds offices, leavers,
commercial terms, billing and the system catalog with costs, dependencies and access.
"""

import argparse
import csv
from hashlib import sha256
from io import StringIO
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from operations import build_operations
from portfolio import build_portfolio
from staffing import staff
from workforce import build_workforce


ROOT = Path(__file__).resolve().parents[1]
LATEST = 2


def release_directory(company, release):
    suffix = "" if release == 1 else f"-r{release}"
    return ROOT / "data" / f"{company['snapshotDate']}{suffix}"


def encode_table(rows):
    buffer = StringIO(newline="")
    writer = csv.DictWriter(buffer, fieldnames=list(rows[0]), lineterminator="\n")
    writer.writeheader()
    for row in rows:
        if row.keys() != rows[0].keys():
            raise ValueError(f"Row has unexpected fields: {row}")
        writer.writerow(row)
    return buffer.getvalue().encode("utf-8")


def build_snapshot(company, release=LATEST):
    with (ROOT / "data/names.csv").open(encoding="utf-8-sig", newline="") as source:
        identities = list(csv.DictReader(source))
    departments, people, systems = build_workforce(company, identities)
    clients, sponsors, engagements, streams, plan, documents = build_portfolio(company["companyName"])
    assignments = staff(people, engagements, streams, plan, company["snapshotDate"])
    for stream in streams:
        stream["eligibleSpecialties"] = "|".join(stream.pop("specialties"))
        stream["contributorRole"] = stream.pop("role")
        del stream["seats"]  # Source planning seats include leadership; actual membership lives in assignments.
    tables = {
        "assignments.csv": assignments, "clients.csv": clients, "departments.csv": departments,
        "employees.csv": people, "engagements.csv": engagements, "sponsors.csv": sponsors,
        "staffing_plan.csv": plan, "systems.csv": systems, "workstreams.csv": streams,
    }
    if release >= 2:
        tables, documents = build_operations(company, tables, documents)
    files = {name: encode_table(rows) for name, rows in sorted(tables.items())}
    files.update({path: contents.encode("utf-8") for path, contents in documents.items()})
    manifest = {
        "schemaVersion": release,
        "companyName": company["companyName"],
        "snapshotDate": company["snapshotDate"],
        "quarterStart": company["quarterStart"],
        "timeZone": company["timeZone"],
        "synthetic": True,
        "files": [],
    }
    if release >= 2:
        manifest.update(release=release, currency=company["currency"],
                        hoursPerWorkingDay=company["workingTime"]["hoursPerDay"])
        manifest["files"] = manifest.pop("files")
    for name, data in sorted(files.items()):
        entry = dict(path=name, sha256=sha256(data).hexdigest(), bytes=len(data))
        if name in tables:
            entry["rowCount"] = len(tables[name])
        manifest["files"].append(entry)
    files["manifest.json"] = (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
    return files


def compare(directory, expected):
    if not directory.is_dir():
        return [f"Snapshot directory missing: {directory}"]
    actual = {p.relative_to(directory).as_posix() for p in directory.rglob("*") if p.is_file()}
    missing = [f"missing {name}" for name in sorted(expected.keys() - actual)]
    extra = [f"unexpected {name}" for name in sorted(actual - expected.keys())]
    changed = [f"changed {name}" for name in sorted(actual & expected.keys())
               if (directory / name).read_bytes() != expected[name]]
    return missing + extra + changed


def publish(directory, files):
    # Assemble beside the target, then publish the complete, immutable snapshot with one rename.
    directory.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix=".snapshot-", dir=directory.parent) as temp:
        staged = Path(temp) / "pack"
        staged.mkdir()
        for name, data in files.items():
            path = staged / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        try:
            staged.rename(directory)
        except OSError:
            # Another generator may have won the race to publish identical bytes.
            if compare(directory, files):
                raise


def main():
    company = json.loads((ROOT / "config/company.json").read_text(encoding="utf-8"))
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release", type=int, choices=(1, 2), default=LATEST,
                        help="1 for the staffing baseline, 2 to add the operating layer (default)")
    parser.add_argument("--output", type=Path,
                        help="Destination snapshot directory (a fresh path for a new build)")
    parser.add_argument("--check", action="store_true", help="Compare every file against a clean in-memory build")
    args = parser.parse_args()
    directory = (args.output or release_directory(company, args.release)).resolve()
    files = build_snapshot(company, args.release)
    if args.check or directory.exists() and any(directory.iterdir()):
        differences = compare(directory, files)
        if differences:
            parser.exit(1, "Snapshot differs; use a fresh --output path for a new version.\n"
                        + "\n".join(differences) + "\n")
        action = "Verified"
    else:
        # A caller can supply an existing empty directory on either Windows or Unix.
        if directory.is_dir():
            directory.rmdir()
        publish(directory, files)
        action = "Published"
    digest = sha256(files["manifest.json"]).hexdigest()
    print(f"{action} {len(files)} files in {directory}\nManifest SHA-256 {digest}")


if __name__ == "__main__":
    main()
