"""Read and verify a manifest and every source used to publish its snapshot."""

import csv
from dataclasses import dataclass
from datetime import date
from hashlib import sha256
from io import StringIO
import json
from pathlib import Path, PureWindowsPath
import re

from .extract import CSV_COLUMNS, assemble
from .models import Node, Snapshot
from .consulting_ingest import schema as firm_schema


@dataclass
class Record:
    document_id: str
    locator: str
    values: dict[str, str]
    excerpt: str
    kind: str

    @property
    def anchor(self):
        return f"ev:{self.document_id.removeprefix('doc:')}:{self.locator}"


def digest(data):
    return sha256(data).hexdigest()


def unique_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate key {key!r}")
        result[key] = value
    return result


def csv_records(document, content, schema_version=1):
    """Use the CSV reader's physical line position for exact multiline excerpts."""
    doc_id = document["id"]
    if document.get("rowKey") != "id":
        raise ValueError(f"{doc_id}: expected id as row key")
    lines = content.split("\n")
    reader = csv.reader(StringIO(content, newline=""), strict=True)
    header = next(reader, [])
    if not header or "id" not in header or len(set(header)) != len(header) or "" in header:
        raise ValueError(f"{doc_id}: missing or ambiguous CSV header")
    columns = CSV_COLUMNS if schema_version == 1 else firm_schema.CSV_COLUMNS
    if doc_id not in columns:
        raise ValueError(f"{doc_id}: unsupported CSV register")
    expected = columns[doc_id].split()
    if schema_version == 2 and header != expected:
        raise ValueError(f"{doc_id}: columns must match the versioned source contract")
    missing = set(expected) - set(header)
    if missing:
        raise ValueError(f"{doc_id}: missing CSV columns {sorted(missing)}")
    seen = set()
    previous = reader.line_num
    for row in reader:
        excerpt = "\n".join(lines[previous:reader.line_num])
        previous = reader.line_num
        if len(row) != len(header):
            raise ValueError(f"{doc_id}: wrong field count at line {previous}")
        values = dict(zip(header, row))
        identifier = values["id"]
        if not identifier.strip() or identifier in seen:
            raise ValueError(f"{doc_id}: empty or duplicate row ID {identifier!r}")
        seen.add(identifier)
        yield Record(doc_id, identifier, values, excerpt, "row")


def clause_records(document, content):
    doc_id = document["id"]
    declared = unique_keys((s["locator"], s) for s in document["sections"])
    bodies = re.split(r"(?m)^## §(\d+(?:\.\d+)*) [^\n]+\n", content)
    clauses = unique_keys(zip(bodies[1::2], bodies[2::2]))
    if not clauses or declared.keys() != clauses.keys():
        raise ValueError(f"{doc_id}: clause index disagrees with headings {set(declared) ^ set(clauses)}")
    for locator, body in clauses.items():
        excerpt = body.strip("\n")
        sections = declared[locator]
        anchor = f"{doc_id} §{locator} ({sections['factId']})"
        if digest(excerpt.encode()) != sections["excerptSha256"]:
            raise ValueError(f"{anchor}: excerpt digest mismatch")
        values = unique_keys(re.findall(r"(?m)^- ([a-zA-Z][a-zA-Z0-9]*): (.+)$", excerpt))
        if not values.get("id") or values["id"] != sections["factId"]:
            raise ValueError(f"{anchor}: fact ID mismatch, source identifies {values.get('id')!r}")
        yield Record(doc_id, locator, values, excerpt, "clause")


def safe_path(root, relative):
    windows_path = PureWindowsPath(relative)
    path = (root / relative).resolve()
    if (not relative or windows_path.drive or windows_path.root or "\\" in relative
            or ".." in Path(relative).parts or not path.is_relative_to(root)):
        raise ValueError(f"Path outside the fixture: {relative!r}")
    return path


def load_snapshot(directory: Path) -> Snapshot:
    root = Path(directory).resolve(strict=True)
    manifest_path = safe_path(root, "manifest.json")
    raw_manifest = manifest_path.read_bytes()
    manifest = json.loads(raw_manifest.decode("utf-8"), object_pairs_hook=unique_keys)
    if not isinstance(manifest, dict):
        raise ValueError("manifest.json: expected a JSON object")
    version = manifest.get("schemaVersion")
    if type(version) is not int or version not in (1, 2):
        raise ValueError("manifest.json: unsupported schema version")
    for field in (("alias", "asOf", "renewalOn") if version == 1 else ("alias", "asOf")):
        if not isinstance(manifest.get(field), str) or not manifest[field].strip():
            raise ValueError(f"manifest.json: missing {field}")
    if not isinstance(manifest.get("documents"), list):
        raise ValueError("manifest.json: missing documents array")
    ds = manifest.pop("datasetSha256", None)
    canonical = json.dumps(manifest, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    if digest(canonical.encode()) != ds:
        raise ValueError("manifest.json: canonical dataset digest mismatch")
    docs = []
    records = []
    seen_paths = set()
    seen_ids = set()
    for document in manifest["documents"]:
        if not isinstance(document, dict):
            raise ValueError("manifest.json: expected an object for each document")
        doc_id = document.get("id", "")
        try:
            if not re.fullmatch(r"doc:[a-z0-9][a-z0-9-]*", doc_id) or doc_id in seen_ids:
                raise ValueError("invalid or duplicate document ID")
            seen_ids.add(doc_id)
            path = safe_path(root, document["relativePath"])
            if path in seen_paths:
                raise ValueError("duplicate source path")
            seen_paths.add(path)
            data = path.read_bytes()
            if digest(data) != document["sha256"]:
                raise ValueError(f"{path.name}: source digest mismatch")
            content = data.decode("utf-8")
            if "\r" in content:
                raise ValueError("source pack requires LF line endings")
            props = {k: document[k] for k in ("title", "revision", "relativePath", "mediaType", "sha256")}
            props["issuedOn"] = date.fromisoformat(document["issuedOn"])
            docs.append(Node(doc_id, "SourceDocument", props))
            if props["mediaType"] == "text/markdown":
                records.extend(clause_records(document, content))
            elif props["mediaType"] == "text/csv":
                records.extend(csv_records(document, content, version))
            else:
                raise ValueError("unsupported document type")
        except (KeyError, OSError, TypeError, ValueError, csv.Error) as exc:
            raise ValueError(f"{doc_id}: {exc}") from exc
    assembler = assemble
    if version == 2:
        from .consulting_ingest.assemble import assemble_firm
        assembler = assemble_firm
    snapshot = assembler(ds, manifest, digest(raw_manifest), docs, records)
    snapshot.validate()
    return snapshot
