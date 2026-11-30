"""Resolve dataset-scoped evidence to the verified bytes of its original revision."""

import csv
from io import StringIO
import json
from pathlib import Path
import re
from typing import Annotated, Literal
from urllib.parse import quote

from fastapi import APIRouter, HTTPException, Query, Response
from pydantic import BaseModel

from .http_common import DatasetId, SessionDep, source_root
from .saved_results import read_scenario
from .sources import clause_records, csv_records, digest, safe_path, unique_keys


router = APIRouter()


class EvidenceDetail(BaseModel):
    ds: str
    evidenceId: str
    documentId: str
    title: str
    revision: str
    sha256: str
    locatorKind: Literal["row", "clause"]
    locator: str
    excerpt: str
    excerptSha256: str
    context: str
    headers: list[str]
    factIds: list[str]
    documentUrl: str


def _manifest(raw: bytes) -> dict:
    manifest = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_keys)
    ds = manifest.pop("datasetSha256")
    canonical = json.dumps(manifest, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    version = manifest.get("schemaVersion")
    if digest(canonical.encode()) != ds or type(version) is not int or version not in {1, 2}:
        raise ValueError("Manifest identity mismatch")
    manifest["datasetSha256"] = ds
    return manifest


def manifest_for_alias(root: Path, alias: str) -> tuple[dict, str]:
    """The case alias names a versioned source directory under the configured mount."""
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", alias):
        raise HTTPException(422, "Invalid fixture alias")
    try:
        raw = safe_path(root.resolve(), f"{alias}/manifest.json").read_bytes()
        manifest = _manifest(raw)
        if manifest["alias"] != alias:
            raise HTTPException(404, "Unknown fixture alias")
        return manifest, digest(raw)
    except FileNotFoundError as exc:
        raise HTTPException(404, "Unknown fixture alias") from exc
    except (OSError, TypeError, ValueError, KeyError, AttributeError) as exc:
        raise HTTPException(503, "Fixture manifest could not be verified") from exc


def _locate_revision(root: Path, ds: str, manifest_hash: str):
    """Match exact registered manifest bytes even if revisions share an alias."""
    root = root.resolve()
    for path in sorted(root.glob("*/manifest.json")):
        if not path.resolve().is_relative_to(root):
            continue
        raw = path.read_bytes()
        if digest(raw) == manifest_hash:
            manifest = _manifest(raw)
            if manifest["datasetSha256"] != ds:
                raise ValueError("Registered manifest does not match dataset")
            return path.parent.resolve(), manifest
    raise ValueError("Registered source revision is unavailable")


def _document_bytes(ds: str, row):
    root, manifest = _locate_revision(source_root(), ds, row["manifestHash"])
    docs = unique_keys((doc["id"], doc) for doc in manifest["documents"])
    document = docs[row["document"]["id"]]
    if any(document[key] != row["document"][key]
           for key in ("title", "revision", "mediaType", "sha256", "relativePath")):
        raise ValueError("Registered document metadata differs from the manifest")
    raw = safe_path(root, document["relativePath"]).read_bytes()
    if digest(raw) != document["sha256"]:
        raise ValueError("Document digest mismatch")
    return document, raw, manifest["schemaVersion"]


_DOCUMENT = """
MATCH (dataset:Dataset {ds:$ds}), (d:SourceDocument {ds:$ds,id:$id})
RETURN dataset.manifestSha256 AS manifestHash, properties(d) AS document
"""

_ANCHOR = """
MATCH (dataset:Dataset {ds:$ds}),
      (e:Evidence {ds:$ds,id:$id})-[:IN_DOCUMENT]->(d:SourceDocument {ds:$ds})
OPTIONAL MATCH (f:Entity {ds:$ds})-[:SUPPORTED_BY]->(e)
WHERE NOT f:Scenario
RETURN dataset.manifestSha256 AS manifestHash, properties(d) AS document,
       properties(e) AS anchor, collect(DISTINCT f.id) AS factIds
"""


def _read(tx, query, ds, identifier):
    row = tx.run(query, ds=ds, id=identifier).single()
    if row is None:
        raise HTTPException(404, "Unknown source ID in this dataset")
    return row


def _read_citation(tx, ds, evidence_id, fact_id, scenario_id):
    row = _read(tx, _ANCHOR, ds, evidence_id)
    if scenario_id is None:
        if fact_id is not None and fact_id not in row["factIds"]:
            raise HTTPException(422, "Evidence does not support the supplied source fact")
        return row

    scenario = read_scenario(tx, ds, scenario_id)
    if not any(fact["id"] == fact_id and evidence_id in fact["evidenceIds"]
               for fact in scenario["facts"].values()):
        raise HTTPException(422, "The saved scenario fact does not cite this evidence")
    return row


@router.get("/datasets/{ds}/documents/{document_id}", response_class=Response,
            responses={200: {"content": {"text/csv": {}, "text/markdown": {}}}})
def original_document(ds: DatasetId, document_id: str, session: SessionDep):
    row = session.execute_read(_read, _DOCUMENT, ds, document_id)
    try:
        document, raw, _ = _document_bytes(ds, row)
    except (OSError, ValueError, KeyError, TypeError) as exc:
        raise HTTPException(503, f"Could not verify original document {document_id}") from exc
    return Response(raw, media_type=document["mediaType"],
                    headers={"ETag": f'"{document["sha256"]}"', "X-Content-Type-Options": "nosniff"})


@router.get("/datasets/{ds}/evidence/{evidence_id}", response_model=EvidenceDetail)
def evidence_detail(ds: DatasetId, evidence_id: str, session: SessionDep,
                    fact_id: Annotated[str | None, Query(alias="factId", min_length=1,
                        description="Source entity ID, or the saved fact's id when scenarioId is present.")] = None,
                    scenario_id: Annotated[str | None, Query(alias="scenarioId", pattern=r"^[0-9a-f]{64}$",
                        description="Scope factId to the immutable facts of this saved scenario.")] = None):
    """Follow an original source citation or verify a saved fact using scenarioId and factId together."""
    row = session.execute_read(_read_citation, ds, evidence_id, fact_id, scenario_id)
    try:
        doc, raw, version = _document_bytes(ds, row)
        content = raw.decode("utf-8")
        anchor = row["anchor"]
        headers = []
        if doc["mediaType"] == "text/csv":
            records = csv_records(doc, content, schema_version=version)
            headers = next(csv.reader(StringIO(content, newline="")))
        else:
            records = clause_records(doc, content)
        record = next((r for r in records if r.anchor == evidence_id), None)
        if (record is None or record.kind != anchor["locatorKind"] or record.locator != anchor["locator"]
                or record.excerpt != anchor["excerpt"] or digest(record.excerpt.encode()) != anchor["excerptSha256"]):
            raise ValueError("Source locator differs from the graph")
        fact_ids = sorted(row["factIds"])
        # A signed term must bind to the fact declared by this exact instrument clause.
        if any(fid.startswith("term:") and fid != record.values["id"] for fid in fact_ids):
            raise ValueError("Contract term disagrees with source fact")
        if scenario_id is not None:
            fact_ids = sorted({*fact_ids, fact_id})
        if record.kind == "clause":
            heading = next(line for line in content.splitlines() if line.startswith(f"## §{record.locator} "))
            context = heading + "\n\n" + record.excerpt
        else:
            context = content.partition("\n")[0] + "\n" + record.excerpt
    except (OSError, ValueError, KeyError, TypeError, StopIteration, csv.Error) as exc:
        raise HTTPException(503, f"Could not verify source anchor {evidence_id}") from exc
    return EvidenceDetail(ds=ds, evidenceId=evidence_id, documentId=doc["id"], title=doc["title"],
                          revision=doc["revision"], sha256=doc["sha256"], locatorKind=record.kind,
                          locator=record.locator, excerpt=record.excerpt, excerptSha256=anchor["excerptSha256"],
                          context=context, headers=headers, factIds=fact_ids,
                          documentUrl=f"/api/v1/datasets/{ds}/documents/{quote(doc['id'], safe=':')}")
