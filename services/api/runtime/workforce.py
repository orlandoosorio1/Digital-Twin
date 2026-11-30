"""Read people, application assignments and their documented responsibilities."""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Path
from pydantic import BaseModel

from .http_common import DatasetId, SessionDep


router = APIRouter()


class WorkforcePerson(BaseModel):
    id: str
    displayName: str
    departmentId: str
    departmentName: str


class WorkforceDirectory(BaseModel):
    ds: str
    people: list[WorkforcePerson]


class ProfileAssignment(BaseModel):
    id: str
    applicationId: str
    applicationName: str
    role: str
    evidenceIds: list[str]


class ProfileResponsibility(BaseModel):
    subjectId: str
    subjectName: str
    kind: Literal["application", "contract", "department", "program"]
    evidenceIds: list[str]


class TrainingDuty(BaseModel):
    assignmentId: str
    requirementId: str
    title: str
    cadence: str
    reviewOwnerId: str
    reviewOwnerName: str
    rosterEvidenceIds: list[str]
    clearanceEvidenceIds: list[str]


class WorkforceProfile(WorkforcePerson):
    ds: str
    asOf: date
    dutiesOn: date
    evidenceIds: list[str]
    departmentEvidenceIds: list[str]
    assignments: list[ProfileAssignment]
    responsibilities: list[ProfileResponsibility]
    trainingDuties: list[TrainingDuty]


def _directory(tx, ds):
    row = tx.run("""
        MATCH (:Dataset {ds:$ds})
        RETURN COLLECT {
            MATCH (person:Person {ds:$ds})-[:MEMBER_OF]->(dept:Department {ds:$ds})
            RETURN {id:person.id, displayName:person.displayName, departmentId:dept.id,
                    departmentName:dept.name} AS entry
            ORDER BY entry.displayName, entry.id
        } AS people
        """, ds=ds).single()
    if row is None:
        raise HTTPException(404, "Unknown dataset")
    return WorkforceDirectory(ds=ds, people=row["people"])


def _profile(tx, ds, person_id):
    row = tx.run("""
        MATCH (d:Dataset {ds:$ds}), (p:Person {ds:$ds,id:$person})-[:MEMBER_OF]->(dept:Department {ds:$ds})
        RETURN p.id AS id, p.displayName AS displayName, dept.id AS departmentId,
            dept.name AS departmentName, toString(d.asOf) AS asOf, toString(d.renewalOn) AS dutiesOn,
            [(p)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds}) | e.id] AS evidenceIds,
            [(dept)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds})-[:IN_DOCUMENT]->
                (:SourceDocument {ds:$ds,id:'doc:departments'}) | e.id] AS departmentEvidenceIds,
            COLLECT {
                MATCH (s:Assignment {ds:$ds})-[:HELD_BY]->(p), (s)-[:LICENSES]->(app:Application {ds:$ds})
                WHERE s.validFrom <= d.asOf AND (s.validTo IS NULL OR d.asOf < s.validTo)
                RETURN {id:s.id, applicationId:app.id, applicationName:app.name, role:s.role,
                    evidenceIds:[(s)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds})-[:IN_DOCUMENT]->
                        (:SourceDocument {ds:$ds,id:'doc:assignments'}) | e.id]} AS assignment
                ORDER BY assignment.applicationName, assignment.id
            } AS assignments,
            COLLECT {
                MATCH (subject:Entity {ds:$ds})-[:OWNED_BY|REVIEWED_BY]->(p)
                WHERE NOT subject:Requirement OR
                    (subject.validFrom <= d.renewalOn AND (subject.validTo IS NULL OR d.renewalOn < subject.validTo))
                OPTIONAL MATCH (subject)-[:COVERS]->(app:Application {ds:$ds})
                MATCH (subject)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds})-[:IN_DOCUMENT]->(doc:SourceDocument {ds:$ds})
                WHERE subject:Requirement OR doc.id = 'doc:ownership'
                WITH subject, app, e ORDER BY e.id
                WITH subject, app, collect(e.id) AS sources
                RETURN {subjectId:subject.id, subjectName:coalesce(subject.name,subject.title,app.name,subject.id),
                    kind:CASE WHEN subject:Requirement THEN 'program' WHEN subject:Department THEN 'department'
                              WHEN subject:Contract THEN 'contract' ELSE 'application' END,
                    evidenceIds:sources} AS responsibility
                ORDER BY responsibility.subjectName, responsibility.subjectId
            } AS responsibilities,
            COLLECT {
                MATCH (s:Assignment {ds:$ds})-[:HELD_BY]->(p), (dept)-[:REVIEWED_BY]->(owner:Person {ds:$ds}),
                    (s)<-[:FOR_SEAT]-(roster:AccessAssertion {ds:$ds,disposition:'required'})
                       -[:FOR_REQUIREMENT]->(r:Requirement {ds:$ds}),
                    (r)-[:OWNED_BY]->(:Person {ds:$ds})<-[:ASSERTED_BY]-(roster),
                    (roster)-[:SUPPORTED_BY]->(anchor:Evidence {ds:$ds})
                WHERE roster.assertedOn <= d.asOf AND all(record IN [s,roster,r] WHERE
                    record.validFrom <= d.renewalOn AND (record.validTo IS NULL OR d.renewalOn < record.validTo))
                WITH d,s,r,owner,anchor ORDER BY anchor.id
                WITH d,s,r,owner,collect(DISTINCT anchor.id) AS rosterEvidence
                RETURN {assignmentId:s.id, requirementId:r.id, title:r.title, cadence:r.cadence,
                    reviewOwnerId:owner.id, reviewOwnerName:owner.displayName, rosterEvidenceIds:rosterEvidence,
                    clearanceEvidenceIds:COLLECT {
                        MATCH (s)<-[:FOR_SEAT]-(release:AccessAssertion {ds:$ds,disposition:'release_cleared'})
                            -[:ASSERTED_BY]->(owner), (release)-[:SUPPORTED_BY]->(e:Evidence {ds:$ds})
                        WHERE release.assertedOn <= d.asOf AND release.validFrom <= d.renewalOn
                            AND (release.validTo IS NULL OR d.renewalOn < release.validTo)
                        RETURN DISTINCT e.id AS id ORDER BY id
                    }} AS duty
                ORDER BY duty.title, duty.assignmentId
            } AS trainingDuties
        """, ds=ds, person=person_id).single()
    if row is None:
        raise HTTPException(404, "Unknown person in this dataset")
    return WorkforceProfile(ds=ds, **dict(row))


@router.get("/datasets/{ds}/people")
def get_people(ds: DatasetId, session: SessionDep) -> WorkforceDirectory:
    return session.execute_read(_directory, ds)


@router.get("/datasets/{ds}/people/{id}")
def get_profile(ds: DatasetId, id: Annotated[str, Path(min_length=1, max_length=256)],
                session: SessionDep) -> WorkforceProfile:
    return session.execute_read(_profile, ds, id)
