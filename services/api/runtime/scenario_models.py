"""Public HTTP models for the first version of the saved renewal decision."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field


class ScenarioRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    contractId: Annotated[str, Field(min_length=1, max_length=128)]
    windowId: Annotated[str, Field(min_length=1, max_length=128)]
    requestedSeats: Annotated[int, Field(ge=1, le=150)]
    minimumOverride: Annotated[int, Field(ge=1, le=150)] | None = None


class ScenarioInputs(ScenarioRequest):
    appId: str
    sku: str
    asOf: str
    renewalOn: str


class Term(BaseModel):
    termId: str
    value: int
    unit: str
    anchor: str
    document: str
    instrumentId: str
    signatureAnchor: str


class Blocker(BaseModel):
    key: str
    reason: str
    ownerId: str
    question: str
    evidenceIds: list[str]
    candidates: list[Term]


class ScenarioSeat(BaseModel):
    seatId: str
    personId: str
    ownerId: str
    activity: Literal["active", "inactive", "unknown"]
    coverage: Literal["complete", "partial", "missing"]
    events: int | None
    observationId: str | None
    disposition: Literal["protected", "cleared", "pending"]
    reason: str
    conflict: bool
    question: str | None
    assertionIds: list[str]
    evidenceIds: list[str]


class Ratio(BaseModel):
    numerator: int
    denominator: int


class UsageWindow(BaseModel):
    id: str
    start: str
    endExclusive: str
    metric: str
    exportStatus: str
    evidenceIds: list[str]


class Fact(BaseModel):
    id: str
    value: int | Ratio | None
    unit: str
    basis: Literal["observed", "signed", "assumed", "proposal"]
    evidenceIds: list[str]
    inputRefs: list[str]


class ScenarioResult(BaseModel):
    scenarioId: str
    engineVersion: str
    ds: str
    inputs: ScenarioInputs
    window: UsageWindow
    currency: Literal["USD"]
    status: Literal["supported", "needs_review", "below_minimum", "blocked"]
    basis: Literal["signed", "assumed"]
    facts: dict[str, Fact]
    terms: dict[str, Term | None]
    selectedClearedIds: list[str]
    partialClearedPool: list[str]
    blockers: list[Blocker]
    assignments: list[ScenarioSeat]


class Case(BaseModel):
    ds: str
    alias: str
    asOf: str
    renewalOn: str
    currency: Literal["USD"]
    contractId: str
    appId: str
    windowId: str
    window: UsageWindow
    sku: str
    ownerId: str
    basis: Literal["signed"]
    defaultRequestedSeats: int | None
    signedMin: int | None
    status: Literal["supported", "blocked"]
    blockers: list[Blocker]
