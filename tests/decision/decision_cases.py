"""Build verified source variants in temporary directories for the decision suite."""

from hashlib import sha256
from pathlib import Path
import re
import shutil
import sys
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from integration.test_seed import FIXTURE, read_manifest, reseal, revise_rows
from runtime.sources import load_snapshot


def revise_clause(pack, filename, edit):
    path = pack / filename
    original = path.read_text(encoding="utf-8")
    updated = edit(original)
    if original == updated:
        raise AssertionError(f"No test change to {filename}")
    path.write_text(updated, encoding="utf-8", newline="\n")
    manifest = read_manifest(pack)
    document = next(doc for doc in manifest["documents"] if doc["relativePath"] == filename)
    headings = re.split(r"(?m)^## §([\d.]+) [^\n]+\n", updated)
    sections = []
    for locator, body in zip(headings[1::2], headings[2::2]):
        excerpt = body.strip("\n")
        fact = re.search(r"(?m)^- id: (.+)$", excerpt).group(1)
        sections.append(dict(locator=locator, factId=fact, excerptSha256=sha256(excerpt.encode()).hexdigest()))
    document["sections"] = sections
    reseal(pack, manifest)


def add_assertions(pack, filename, prefix, seats):
    def append(rows):
        template = rows[0]
        rows.extend({**template, "id": f"{prefix}:{seat}", "assignmentId": seat} for seat in seats)
    revise_rows(pack, filename, append)


def missing_price(pack):
    revise_clause(pack, "agreement.md", lambda text: re.sub(r"## §2\.2 .*?(?=## §3\.1 )", "", text, flags=re.S))


def expiring_price(pack):
    revise_clause(pack, "agreement.md", lambda text: text.replace(
        "continues into the renewal term.", "expires at the renewal date.").replace(
        "- unit: USD_cents_per_seat_month\n- validFrom: 2026-01-01",
        "- unit: USD_cents_per_seat_month\n- validFrom: 2026-01-01\n- validTo: 2027-01-01"))


def competing_minimum(pack):
    # A second signed term replaces the base; neither replacement supersedes the other.
    def add_clause(text):
        return text + """
## §3 Additional signed renewal minimum

This schedule also replaces agreement §3.1 and requires 130 seats.

- id: term:competing-130
- instrumentId: instrument:amendment-01
- key: min_seats
- valueInt: 130
- unit: seats
- validFrom: 2027-01-01
- supersedes: term:base-minimum
"""
    revise_clause(pack, "amendment-01.md", add_clause)


def inventory_mismatch(pack):
    revise_clause(pack, "agreement.md", lambda text: text.replace("purchases 150", "purchases 149")
                  .replace("valueInt: 150", "valueInt: 149"))


def one_unassigned_license(pack):
    """Keep the signed 150-seat purchase and reduce the assignment register to 149."""
    for filename, key in (("assignments.csv", "id"), ("coverage-exceptions.csv", "assignmentId")):
        revise_rows(pack, filename, lambda rows: rows.remove(next(row for row in rows if row[key] == "S150")))
    revise_clause(pack, "decision-scope.md", lambda text: text.replace("150-seat", "149-seat")
                  .replace("through S150", "through S149").replace("populationCount: 150", "populationCount: 149"))


def partial_observation(pack, events):
    def revise(rows):
        row = next(r for r in rows if r["assignmentId"] == "S097")
        row.update(events=str(events), coverage="partial")
    revise_rows(pack, "usage.csv", revise)


def expire_clearance(pack):
    def revise(rows):
        row = next(r for r in rows if r["assignmentId"] == "S097")
        row.update(validFrom="2026-11-10", validTo="2026-12-31")
    revise_rows(pack, "release-attestations.csv", revise)


def changed_snapshot(change, *args):
    with TemporaryDirectory() as tmp:
        pack = Path(tmp) / "pack"
        shutil.copytree(FIXTURE, pack)
        change(pack, *args)
        reseal(pack)
        return load_snapshot(pack)
