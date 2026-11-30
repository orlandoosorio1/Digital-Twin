"""Dataset-scoped, read-only consulting portfolio endpoints."""

from typing import Annotated, Literal

from fastapi import APIRouter, Query

from ..http_common import DatasetId, SessionDep
from . import portfolio
from .journeys import journey
from .views import FirmApplicationDetail, FirmJourney, FirmPeoplePage, FirmProfile, FirmSummary


router = APIRouter(prefix="/datasets/{ds}/firm")
Filter = Annotated[str, Query(max_length=200)]


@router.get("")
def consulting_summary(ds: DatasetId, session: SessionDep) -> FirmSummary:
    return session.execute_read(portfolio.summary, ds)


@router.get("/people")
def consulting_people(ds: DatasetId, session: SessionDep, q: Filter = "", department: Filter = "",
                      office: Filter = "", jobFamily: Filter = "", page: Annotated[int, Query(ge=1, le=2**31-1)] = 1,
                      pageSize: Annotated[int, Query(ge=1, le=50)] = 20) -> FirmPeoplePage:
    return session.execute_read(portfolio.directory, ds, q, department, office, jobFamily, page, pageSize)


@router.get("/people/{id}")
def consulting_profile(ds: DatasetId, id: str, session: SessionDep) -> FirmProfile:
    return session.execute_read(portfolio.profile, ds, id)


@router.get("/applications/{id}")
def consulting_application(ds: DatasetId, id: str, session: SessionDep) -> FirmApplicationDetail:
    return session.execute_read(portfolio.application, ds, id)


@router.get("/journeys/{kind}")
def consulting_journey(ds: DatasetId, kind: Literal["onboarding", "billing"], session: SessionDep) -> FirmJourney:
    return session.execute_read(journey, ds, kind)
