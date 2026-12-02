"""Match funded delivery positions to existing employees at the December snapshot."""

from collections import Counter, defaultdict, deque
from dataclasses import dataclass
from datetime import date, timedelta
from hashlib import sha256
from math import ceil


PRACTICES = ("TECH", "FINADV", "OPS", "LEGAL", "CHANGE", "DATA")
STAFFED = dict(zip(PRACTICES, (206, 131, 102, 77, 76, 58), strict=True))
# A plausible distribution of the firm-wide 50 presales and 40 between assignments.
# Each practice's remaining people are training or on leave.
PRESALES = dict(zip(PRACTICES, (16, 10, 10, 8, 1, 5), strict=True))
BETWEEN = dict(zip(PRACTICES, (13, 8, 8, 5, 2, 4), strict=True))
LEVELS = {
    "partner": {"partner": 0},
    "director": {"director": 0, "partner": 1},
    "stream": {"manager": 0, "director": 0},
    "team": {"senior": 0, "manager": 0, "director": 1},
    "member": {"consultant": 0, "senior": 0, "associate": 0, "manager": 1, "director": 2},
}
# Delivery directors are selected for the central problem the client has engaged us to solve.
DELIVERY_SPECIALTIES = {
    "ENG-001": ("Enterprise applications",), "ENG-002": ("Field operations", "Operational readiness"),
    "ENG-003": ("Reconciliation", "Financial controls"), "ENG-004": ("Management accounting",),
    "ENG-005": ("Contract operations", "Document review"), "ENG-006": ("Integration engineering",),
    "ENG-007": ("Learning design",),
}


def stable_number(*parts):
    return int.from_bytes(sha256("|".join(parts).encode()).digest()[:8], "big")


@dataclass(frozen=True)
class Position:
    key: str
    engagement: str
    department: str
    stream: str
    specialties: tuple
    kind: str
    title: str
    parent: str


def design_positions(engagements, streams, matrix):
    """Reserve leadership inside the approved headcounts before creating teams."""
    planned = {(r["engagementId"], r["departmentId"]): int(r["plannedCount"]) for r in matrix}
    positions = []
    for eng in engagements:
        eid, dept = eng["engagementId"], eng["leadDepartmentId"]
        local = [s for s in streams if s["engagementId"] == eid]
        anchor = max((s for s in local if s["departmentId"] == dept), key=lambda s: s["seats"])
        partner, lead = eid + "/partner", eid + "/delivery"
        positions.extend([
            Position(partner, eid, dept, "", (), "partner", "Accountable partner", ""),
            Position(lead, eid, dept, "", DELIVERY_SPECIALTIES[eid], "director", "Delivery lead", partner),
        ])
        for s in local:
            sid, sd = s["workstreamId"], s["departmentId"]
            count = s["seats"] - (2 if s is anchor else 0)
            if count < 1:
                raise ValueError(f"{sid} has no positions after reserving engagement leadership")
            common = (eid, sd, sid, tuple(s["specialties"]))
            positions.append(Position(sid, *common, "stream", "Workstream lead", lead))
            # A larger stream is split into delivery teams. Each team lead occupies
            # a funded position; contributors have one direct delivery contact.
            groups = ceil((count - 1) / 10) if count > 11 else 0
            team_keys = [f"{sid}/team-{i + 1}" for i in range(groups)]
            for key in team_keys:
                positions.append(Position(key, *common, "team", "Team lead", sid))
            for i in range(count - 1 - groups):
                parent = team_keys[i % groups] if groups else sid
                positions.append(Position(f"{sid}/member-{i + 1}", *common, "member", s["role"], parent))
    seats = Counter((p.engagement, p.department) for p in positions)
    if set(planned) != {(e["engagementId"], d) for e in engagements for d in PRACTICES}:
        raise ValueError("The staffing plan must specify all seven engagements by all six practices")
    if seats != Counter(planned) or Counter({d: sum(n for (e, dep), n in planned.items() if dep == d)
                                              for d in PRACTICES}) != Counter(STAFFED):
        raise ValueError("Position design does not reconcile to the approved practice totals and matrix")
    return positions


def match_positions(positions, employees, engagements, snapshot):
    """Prioritize scarce roles. Reassign an eligible match if a later seat needs it."""
    by_department = defaultdict(list)
    for person in employees:
        if person["employmentStart"] <= snapshot and (not person["employmentEnd"] or snapshot < person["employmentEnd"]):
            by_department[person["departmentId"]].append(person)
    starts = {e["engagementId"]: e["startDate"] for e in engagements}
    candidates = {}
    for seat in positions:
        ranked = []
        for person in by_department[seat.department]:
            level, specialty = person["jobLevel"], person["specialty"]
            if level not in LEVELS[seat.kind] or (seat.specialties and specialty not in seat.specialties):
                continue
            if seat.kind in ("partner", "director") and person["employmentStart"] > starts[seat.engagement]:
                continue
            pid = person["employeeId"]
            ranked.append((LEVELS[seat.kind][level],
                           seat.specialties.index(specialty) if seat.specialties else 0,
                           stable_number(seat.key, pid), pid))
        candidates[seat.key] = [r[-1] for r in sorted(ranked)]

    assigned, held = {}, {}
    by_key = {s.key: s for s in positions}
    for wanted in sorted(candidates, key=lambda key: (len(candidates[key]), key)):
        queue, previous = deque([wanted]), {wanted: None}
        while queue:
            key = queue.popleft()
            for pid in candidates[key]:
                occupied = held.get(pid)
                if occupied is None:
                    while key is not None:
                        old = assigned.get(key)
                        assigned[key], held[pid] = pid, key
                        key, pid = previous[key], old
                    break
                if occupied not in previous:
                    previous[occupied] = key
                    queue.append(occupied)
            else:
                continue
            break
        else:
            seat = by_key[wanted]
            raise ValueError(f"No eligible staffing match for {wanted} ({seat.kind}, {seat.department}, "
                             f"{seat.specialties}); {len(candidates[wanted])} direct candidates")
    return assigned


def staff(people, engagements, streams, matrix, snapshot):
    positions = design_positions(engagements, streams, matrix)
    matched = match_positions(positions, people, engagements, snapshot)
    person = {p["employeeId"]: p for p in people}
    eng = {e["engagementId"]: e for e in engagements}
    stream = {s["workstreamId"]: s for s in streams}
    # Snapshot-date arrival represents one December-to-January delivery handover.
    joiner = next(s for s in positions if s.kind == "member" and s.engagement == "ENG-001")
    start_dates = {}
    assignments = []
    for seat in positions:
        eid = seat.engagement
        pid = matched[seat.key]
        first = max(eng[eid]["startDate"], person[pid]["employmentStart"])
        if seat.parent:
            first = max(first, start_dates[seat.parent])
        if seat.kind == "member" and first < snapshot:
            days = (date.fromisoformat(snapshot) - date.fromisoformat(first)).days
            lag = stable_number("mobilization", pid, eid) % (min(days, 35) + 1)
            first = (date.fromisoformat(first) + timedelta(days=lag)).isoformat()
        if seat == joiner:
            first = snapshot
        start_dates[seat.key] = first
        if seat.kind == "partner":
            eng[eid]["partnerEmployeeId"] = pid
        elif seat.kind == "director":
            eng[eid]["deliveryLeadEmployeeId"] = pid
        elif seat.kind == "stream":
            stream[seat.stream]["leadEmployeeId"] = pid
        # No separate end date for leaders and some contributors. Employment and
        # engagement still bound the effective assignment interval in this case.
        end = eng[eid]["endDate"] if seat.kind == "member" and stable_number("end", pid) % 3 else ""
        assignments.append(dict(assignmentId="ASG-" + pid.removeprefix("EMP-") + "-" + eid.removeprefix("ENG-"),
                                employeeId=pid, engagementId=eid, workstreamId=seat.stream,
                                projectRole=seat.title, deliveryManagerId=matched.get(seat.parent, ""),
                                startDate=first, endDate=end, isPrimary="true"))

    staffed_ids = set(matched.values())
    for p in people:
        if p["employeeId"] in staffed_ids:
            p["staffingStatus"] = "client_assigned"
        elif p["departmentId"] not in PRACTICES:
            p["staffingStatus"] = "internal_operations"
    for dep in PRACTICES:
        free = [p for p in people if p["departmentId"] == dep and p["employeeId"] not in staffed_ids]
        # A bid team combines commercial leadership with people who can scope and demonstrate the work.
        bid_leaders = [p for p in free if p["jobLevel"] in ("partner", "director", "manager")]
        bid_leaders.sort(key=lambda p: (p["jobLevel"] != "partner", stable_number("bid-lead", p["employeeId"])))
        leaders = {p["employeeId"] for p in bid_leaders[:(PRESALES[dep] + 1) // 2]}
        free.sort(key=lambda p: (p["employeeId"] not in leaders, stable_number("presales", p["employeeId"])))
        for p in free[:PRESALES[dep]]:
            p["staffingStatus"] = "presales"
        remaining = sorted(free[PRESALES[dep]:], key=lambda p: stable_number("between", p["employeeId"]))
        for i, p in enumerate(remaining):
            p["staffingStatus"] = "between_assignments" if i < BETWEEN[dep] else "training_or_leave"
    return sorted(assignments, key=lambda r: r["assignmentId"])
