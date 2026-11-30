"""Resolve the published synthetic inventory independently of any scenario."""

from datetime import date
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from .evidence import manifest_for_alias
from .http_common import DatasetId, SessionDep, source_root


router = APIRouter()


class Snapshot(BaseModel):
    ds: str
    alias: str
    asOf: date


def metadata(tx, ds):
    row = tx.run(
        "MATCH (d:Dataset {ds:$ds}) RETURN d.alias AS alias, "
        "toString(d.asOf) AS asOf, toString(d.renewalOn) AS renewalOn, "
        "d.manifestSha256 AS manifestSha256, d.schemaVersion AS schemaVersion",
        ds=ds,
    ).single()
    if row is None:
        raise HTTPException(404, "Unknown dataset")
    return dict(row)


def verified_metadata(tx, ds, alias, manifest_hash):
    meta = metadata(tx, ds)
    if meta["manifestSha256"] != manifest_hash or meta["alias"] != alias:
        raise HTTPException(409, "The published snapshot and source manifest disagree")
    return meta


def require_renewal_snapshot(ds: DatasetId, session: SessionDep):
    if session.execute_read(metadata, ds)["schemaVersion"] != 1:
        raise HTTPException(404, "This snapshot has no historical renewal case")


@router.get("/snapshot")
def get_snapshot(session: SessionDep, alias: Annotated[str, Query(max_length=128)] = "renewal-v1") -> Snapshot:
    manifest, manifest_hash = manifest_for_alias(source_root(), alias)
    ds = manifest["datasetSha256"]
    meta = session.execute_read(verified_metadata, ds, alias, manifest_hash)
    return Snapshot(ds=ds, alias=alias, asOf=meta["asOf"])
