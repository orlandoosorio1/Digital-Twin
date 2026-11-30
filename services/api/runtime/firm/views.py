"""Public read models for the consulting portfolio."""

from datetime import date
from typing import Literal

from pydantic import BaseModel


class NamedRecord(BaseModel):
    id: str
    name: str


class FirmEmployee(BaseModel):
    id: str
    displayName: str
    departmentId: str
    departmentName: str
    office: str
    jobFamily: str
    jobTitle: str


class DepartmentCount(NamedRecord):
    headcount: int


class OfficeCount(BaseModel):
    name: str
    headcount: int


class FirmApplication(NamedRecord):
    vendor: str
    kind: str
    purpose: str
    typicalUsers: str
    owner: FirmEmployee
    evidenceIds: list[str]


class FirmSummary(BaseModel):
    ds: str
    asOf: date
    headcount: int
    departments: list[DepartmentCount]
    applications: list[FirmApplication]


class FirmPeoplePage(BaseModel):
    ds: str
    asOf: date
    total: int
    page: int
    pageSize: int
    people: list[FirmEmployee]
    departments: list[DepartmentCount]
    offices: list[str]
    jobFamilies: list[str]
    departmentCounts: list[DepartmentCount]
    officeCounts: list[OfficeCount]


class FirmAccess(BaseModel):
    id: str
    application: NamedRecord
    role: str
    reason: str
    validFrom: date
    validTo: date | None
    evidenceIds: list[str]


class FirmHostSeat(BaseModel):
    id: str
    historicalDataset: str
    historicalSeatId: str
    historicalPersonId: str
    evidenceIds: list[str]


class FirmProfile(FirmEmployee):
    ds: str
    asOf: date
    responsibility: str
    startDate: date
    status: str
    manager: FirmEmployee | None
    evidenceIds: list[str]
    grants: list[FirmAccess]
    hostSeats: list[FirmHostSeat]
    ownedApplications: list[NamedRecord]


class AccessCohort(BaseModel):
    role: str
    people: int
    examplePerson: NamedRecord
    evidenceIds: list[str]


class FirmDependency(BaseModel):
    id: str
    consumer: NamedRecord
    provider: NamedRecord
    purpose: str
    evidenceIds: list[str]


class FirmApplicationDetail(FirmApplication):
    ds: str
    asOf: date
    peopleWithAccess: int
    activeGrantCount: int
    paidHostSeats: int
    roles: list[AccessCohort]
    dependencies: list[FirmDependency]


class JourneyLink(BaseModel):
    relationship: str
    targetId: str
    targetKind: Literal["record", "person", "grant", "hostSeat"]
    targetName: str
    evidenceIds: list[str]
    targetEvidenceIds: list[str]


class JourneyStep(BaseModel):
    id: str
    title: str
    status: str
    occurredOn: date
    sourceRegister: str
    detail: str
    application: NamedRecord
    person: NamedRecord | None
    projectCode: str | None
    minutes: int | None
    rateCents: int | None
    amountCents: int | None
    validFrom: date | None
    validTo: date | None
    evidenceIds: list[str]
    links: list[JourneyLink]


class BillingCheck(BaseModel):
    currency: str
    billedMinutes: int
    approvedMinutes: int
    postedRateCents: int
    contractRateCents: int
    postedCents: int
    supportedCents: int
    differenceCents: int


class FirmJourney(BaseModel):
    ds: str
    kind: Literal["onboarding", "billing"]
    rootId: str
    steps: list[JourneyStep]
    billing: BillingCheck | None
