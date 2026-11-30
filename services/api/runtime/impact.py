"""Trace the people and workflows exposed to a hypothetical service interruption."""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from .http_common import DatasetId, SessionDep
from .topology import TrainingPath, effective_paths

router = APIRouter()
Identifier = Annotated[str, Query(min_length=1, max_length=256)]


class ImpactAssertion(BaseModel):
    disposition: Literal["required", "release_cleared"]
    evidenceIds: list[str]


class ImpactAssignment(BaseModel):
    id: str
    hostStatus: Literal["confirmed", "disputed", "assigned_only"]
    evidenceIds: list[str]
    assertions: list[ImpactAssertion]


class ImpactPerson(BaseModel):
    id: str
    displayName: str
    departmentName: str
    assignments: list[ImpactAssignment]


class OutageImpact(BaseModel):
    ds: str
    asOf: date
    on: date
    providerAppId: str
    providerName: str
    capability: str
    workflows: list[TrainingPath]
    people: list[ImpactPerson]


_PEOPLE = """
MATCH (app:Application {ds:$ds,id:$provider})<-[:LICENSES]-(s:Assignment {ds:$ds,role:$capability})
      -[:HELD_BY]->(p:Person {ds:$ds})-[:MEMBER_OF]->(dept:Department {ds:$ds})
WHERE s.validFrom <= $on AND (s.validTo IS NULL OR $on < s.validTo)
WITH p, dept, s, COLLECT {
    MATCH (s)<-[:FOR_SEAT]-(a:AccessAssertion {ds:$ds})-[:ASSERTED_BY]->(author:Person {ds:$ds})
    WHERE a.assertedOn <= $known AND a.validFrom <= $on AND (a.validTo IS NULL OR $on < a.validTo)
      AND ((a.disposition = 'required' AND EXISTS {
        MATCH (a)-[:FOR_REQUIREMENT]->(r:Requirement {ds:$ds})-[:OWNED_BY]->(author)
        WHERE r.id IN $requirements
      }) OR (a.disposition = 'release_cleared' AND EXISTS { MATCH (dept)-[:REVIEWED_BY]->(author) }))
    RETURN {disposition:a.disposition, evidenceIds:[(a)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds}) | e.id]}
    ORDER BY a.id
} AS assertions
ORDER BY s.id
RETURN p.id AS id, p.displayName AS displayName, dept.name AS departmentName,
       collect({id:s.id, assertions:assertions,
          evidenceIds:[(s)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds})-[:IN_DOCUMENT]->
              (:SourceDocument {ds:$ds,id:'doc:assignments'}) | e.id]}) AS assignments
ORDER BY displayName, id
"""


def _assignment(record):
    dispositions = {assertion["disposition"] for assertion in record["assertions"]}
    if "required" not in dispositions:
        return ImpactAssignment(**{**record, "assertions": []}, hostStatus="assigned_only")
    return ImpactAssignment(**record, hostStatus="disputed" if "release_cleared" in dispositions else "confirmed")


def _impact(tx, ds, provider, capability, on):
    scope = tx.run("""
        MATCH (d:Dataset {ds:$ds}), (a:Application {ds:$ds,id:$provider})
        RETURN toString(d.asOf) AS asOf, a.name AS providerName
        """, ds=ds, provider=provider).single()
    if scope is None:
        raise HTTPException(404, "Unknown dataset or application")
    as_of = date.fromisoformat(scope["asOf"])
    workflows = effective_paths(tx, ds, on, provider=provider, capability=capability)
    requirements = sorted({path.orderedNodeIds[0] for path in workflows})
    rows = tx.run(_PEOPLE, ds=ds, provider=provider, capability=capability, on=on,
                  known=min(as_of, on), requirements=requirements)
    people = [ImpactPerson(id=row["id"], displayName=row["displayName"], departmentName=row["departmentName"],
                           assignments=[_assignment(seat) for seat in row["assignments"]]) for row in rows]
    return OutageImpact(ds=ds, asOf=as_of, on=on, providerAppId=provider, providerName=scope["providerName"],
                        capability=capability, workflows=workflows, people=people)


@router.get("/datasets/{ds}/impact")
def outage_impact(ds: DatasetId, providerAppId: Identifier, capability: Identifier,
                  on: date, session: SessionDep) -> OutageImpact:
    return session.execute_read(_impact, ds, providerAppId, capability, on)
