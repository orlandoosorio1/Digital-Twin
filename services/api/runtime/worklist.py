"""Page through the seat assessments stored with an immutable renewal scenario."""

from hashlib import sha256
import json
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from .http_common import DatasetId, SessionDep
from .scenario_models import ScenarioSeat
from .scenarios import ScenarioId, read_scenario


router = APIRouter()
Disposition = Literal["pending", "cleared", "protected"]


class AssignmentPage(BaseModel):
    total: int
    items: list[ScenarioSeat]
    nextCursor: str | None


def _cursor(scope, offset):
    payload = json.dumps([*scope, offset], separators=(",", ":")).encode()
    return f"{offset}.{sha256(payload).hexdigest()}"


@router.get("/datasets/{ds}/scenarios/{scenario_id}/assignments", response_model=AssignmentPage)
def get_assignments(
    ds: DatasetId,
    scenario_id: ScenarioId,
    session: SessionDep,
    group: Disposition | None = None,
    reason: Annotated[str | None, Query(min_length=1, max_length=128)] = None,
    assignment_id: Annotated[str | None, Query(alias="assignmentId", min_length=1, max_length=128)] = None,
    cursor: Annotated[str | None, Query(min_length=1, max_length=96)] = None,
    limit: Annotated[int, Query(ge=1, le=50)] = 50,
):
    seats = session.execute_read(read_scenario, ds, scenario_id)["assignments"]
    if assignment_id is not None and not any(seat["seatId"] == assignment_id for seat in seats):
        raise HTTPException(404, "Unknown assignment in this scenario")
    matches = sorted(
        (seat for seat in seats
         if (group is None or group == seat["disposition"])
         and (reason is None or reason == seat["reason"])
         and (assignment_id is None or assignment_id == seat["seatId"])),
        key=lambda seat: seat["seatId"],
    )

    scope = (ds, scenario_id, group, reason, assignment_id)
    start = 0
    if cursor is not None:
        number = cursor.partition(".")[0]
        if not number.isascii() or not number.isdecimal():
            raise HTTPException(422, "Invalid assignment cursor")
        start = int(number)
        if not 0 < start < len(matches) or cursor != _cursor(scope, start):
            raise HTTPException(422, "Cursor does not match this scenario and its filters")
    end = start + limit
    return {"total": len(matches), "items": matches[start:end],
            "nextCursor": _cursor(scope, end) if end < len(matches) else None}
