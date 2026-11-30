"""Read the vendor inventory and its evidence-backed training dependencies."""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Path, Query
from pydantic import BaseModel

from .http_common import DatasetId, SessionDep


router = APIRouter()


class Vendor(BaseModel):
    id: str
    name: str
    evidenceIds: list[str]


class PortfolioApplication(BaseModel):
    id: str
    name: str
    kind: str
    vendorId: str
    ownerId: str
    caseId: str | None
    evidenceIds: list[str]


class Dependency(BaseModel):
    id: str
    consumerAppId: str
    providerAppId: str
    capability: str
    purpose: str
    validFrom: date
    validTo: date | None
    evidenceIds: list[str]


class Portfolio(BaseModel):
    ds: str
    renewalOn: date
    vendors: list[Vendor]
    applications: list[PortfolioApplication]
    dependencies: list[Dependency]


class PathEdge(BaseModel):
    id: str
    type: Literal["USES", "CONSUMES", "PROVIDER"]
    sourceId: str
    targetId: str
    evidenceIds: list[str]


class TrainingPath(BaseModel):
    orderedNodeIds: list[str]
    consumerName: str
    edges: list[PathEdge]
    vendorIdsInOrder: list[str]
    title: str
    cadence: str
    capability: str
    purpose: str
    validFrom: date
    validTo: date | None
    ownerId: str
    ownerName: str
    departmentId: str
    departmentName: str
    ownerEvidenceIds: list[str]


class RequirementPaths(BaseModel):
    ds: str
    renewalOn: date
    paths: list[TrainingPath]


def _renewal_date(tx, ds):
    record = tx.run("MATCH (d:Dataset {ds:$ds}) RETURN toString(d.renewalOn) AS renewal",
                    ds=ds).single()
    if record is None:
        raise HTTPException(404, "Unknown dataset")
    return date.fromisoformat(record["renewal"])


def _entities(tx, query, **params):
    entities = []
    for record in tx.run(query, **params):
        entity = dict(record)
        entity["evidenceIds"] = sorted(entity["evidenceIds"])
        entities.append(entity)
    return entities


def _portfolio(tx, ds):
    renewal = _renewal_date(tx, ds)
    vendors = _entities(tx, """
        MATCH (v:Vendor {ds:$ds})
        RETURN v.id AS id, v.name AS name,
               [(v)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds}) | e.id] AS evidenceIds
        ORDER BY id
        """, ds=ds)
    applications = _entities(tx, """
        MATCH (v:Vendor {ds:$ds})-[:OFFERS]->(a:Application {ds:$ds})
              -[:OWNED_BY]->(owner:Person {ds:$ds})
        RETURN a.id AS id, a.name AS name, a.kind AS kind, v.id AS vendorId, owner.id AS ownerId,
               CASE WHEN EXISTS { MATCH (:Contract {ds:$ds, id:'contract:meet-host'})-[:COVERS]->(a) }
                    THEN 'conferencing-renewal' ELSE null END AS caseId,
               [(a)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds}) | e.id] AS evidenceIds
        ORDER BY id
        """, ds=ds)
    dependencies = _entities(tx, """
        MATCH (c:Application {ds:$ds})-[:CONSUMES]->(x:Dependency {ds:$ds})
              -[:PROVIDER]->(p:Application {ds:$ds})
        WHERE x.validFrom <= $renewal AND (x.validTo IS NULL OR $renewal < x.validTo)
        RETURN x.id AS id, c.id AS consumerAppId, p.id AS providerAppId,
               x.capability AS capability, x.purpose AS purpose,
               toString(x.validFrom) AS validFrom, toString(x.validTo) AS validTo,
               [(x)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds}) | e.id] AS evidenceIds
        ORDER BY id
        """, ds=ds, renewal=renewal)
    return Portfolio(ds=ds, renewalOn=renewal, vendors=vendors, applications=applications,
                     dependencies=dependencies)


@router.get("/datasets/{ds}/portfolio")
def get_portfolio(ds: DatasetId, session: SessionDep) -> Portfolio:
    return session.execute_read(_portfolio, ds)


_PATHS = """
MATCH (r:Requirement {ds:$ds})-[:USES]->(c:Application {ds:$ds})
      -[:CONSUMES]->(x:Dependency {ds:$ds})-[:PROVIDER]->(p:Application {ds:$ds})
WHERE ($requirement IS NULL OR r.id = $requirement) AND ($provider IS NULL OR p.id = $provider)
  AND r.capability = x.capability AND ($capability IS NULL OR x.capability = $capability)
  AND all(n IN [r,x] WHERE n.validFrom <= $on AND (n.validTo IS NULL OR $on < n.validTo))
MATCH (cv:Vendor {ds:$ds})-[:OFFERS]->(c), (pv:Vendor {ds:$ds})-[:OFFERS]->(p)
MATCH (r)-[:OWNED_BY]->(o:Person {ds:$ds})-[:MEMBER_OF]->(dept:Department {ds:$ds})
RETURN [r.id,c.id,x.id,p.id] AS orderedNodeIds, [cv.id,pv.id] AS vendorIdsInOrder,
       c.name AS consumerName, r.title AS title, r.cadence AS cadence, x.capability AS capability, x.purpose AS purpose,
       toString(CASE WHEN r.validFrom > x.validFrom THEN r.validFrom ELSE x.validFrom END) AS validFrom,
       toString(CASE WHEN x.validTo IS NULL OR r.validTo < x.validTo
                     THEN r.validTo ELSE x.validTo END) AS validTo,
       o.id AS ownerId, o.displayName AS ownerName, dept.id AS departmentId, dept.name AS departmentName,
       [(r)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds}) | e.id] AS requirementEvidence,
       [(x)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds}) | e.id] AS dependencyEvidence,
       [(o)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds}) | e.id] AS ownerEvidenceIds
ORDER BY orderedNodeIds
"""


def effective_paths(tx, ds, on, *, requirement=None, provider=None, capability=None):
    paths = []
    for record in tx.run(_PATHS, ds=ds, requirement=requirement, provider=provider, on=on, capability=capability):
        path = dict(record)
        nodes = path["orderedNodeIds"]
        requirement_refs = sorted(path.pop("requirementEvidence"))
        dependency_refs = sorted(path.pop("dependencyEvidence"))
        path["ownerEvidenceIds"] = sorted(path["ownerEvidenceIds"])
        edges = []
        for source, kind, target, refs in zip(nodes[:-1], ("USES", "CONSUMES", "PROVIDER"), nodes[1:],
                                               (requirement_refs, dependency_refs, dependency_refs), strict=True):
            edges.append(PathEdge(id=f"{source}/{kind}/{target}", type=kind, sourceId=source,
                                  targetId=target, evidenceIds=refs))
        paths.append(TrainingPath(**path, edges=edges))
    return paths


def _paths(tx, ds, requirement, provider):
    renewal = _renewal_date(tx, ds)
    scope = tx.run("""
        RETURN EXISTS { MATCH (:Requirement {ds:$ds,id:$requirement}) } AS requirementFound,
               EXISTS { MATCH (:Application {ds:$ds,id:$provider}) } AS providerFound
        """, ds=ds, requirement=requirement, provider=provider).single(strict=True)
    if not scope["requirementFound"] or (provider is not None and not scope["providerFound"]):
        raise HTTPException(404, "Unknown requirement or provider in this dataset")
    return RequirementPaths(ds=ds, renewalOn=renewal,
                            paths=effective_paths(tx, ds, renewal, requirement=requirement, provider=provider))


@router.get("/datasets/{ds}/requirements/{id}/paths")
def get_requirement_paths(ds: DatasetId, id: Annotated[str, Path(min_length=1, max_length=256)],
                          session: SessionDep,
                          providerAppId: Annotated[str | None, Query(min_length=1, max_length=256)] = None
                          ) -> RequirementPaths:
    """Filter by the selected provider while retaining the consumer-to-provider direction."""
    return session.execute_read(_paths, ds, id, providerAppId)
