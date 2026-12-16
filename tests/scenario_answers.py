"""Evaluate the scenario definitions and assumptions against the published release 2 records.

This is the reference evaluator behind the scenario answer key. It reads only the published
CSVs, the manifest and the scenario definitions, and never imports the generator.
"""

import argparse
from collections import Counter, defaultdict
import csv
from datetime import date, timedelta
from decimal import Decimal
import json
import math
from pathlib import Path
from typing import NotRequired, TypedDict


ROOT = Path(__file__).resolve().parents[1]
RELEASE = ROOT / "data" / "2026-12-31-r2"
DEFINITIONS = ROOT / "scenarios" / "definitions.json"
ANSWER_KEY = ROOT / "scenarios" / "answer_key.json"
REPORT = ROOT / "scenarios" / "answer_key.md"

# Realism ranges for a mid-size advisory firm. Results outside them are flagged, not failed.
BENCHMARKS = {
    "revenuePerEmployeeUsd": (200000, 300000),
    "peopleCostShareOfRevenue": (0.55, 0.70),
    "softwareSpendPerEmployeeUsd": (2000, 4000),
    "itSpendShareOfRevenue": (0.03, 0.06),
    "annualAttrition": (0.12, 0.18),
    "practiceUtilization": (0.70, 0.85),
}


# These types describe the published inputs the evaluator reads. Keep the
# calculations here independent of the generator and the Explorer.
CsvRow = dict[str, str]


def read(directory: Path, name: str) -> list[CsvRow]:
    with (directory / name).open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def whole(value: int | Decimal) -> int:
    return int(Decimal(value).quantize(Decimal(1), rounding="ROUND_HALF_UP"))


class Release:
    def __init__(self, directory: Path) -> None:
        manifest = json.loads((directory / "manifest.json").read_text(encoding="utf-8"))
        self.as_of = date.fromisoformat(manifest["snapshotDate"])
        self.quarter_start = date.fromisoformat(manifest["quarterStart"])
        self.day_hours = manifest["hoursPerWorkingDay"]
        self.holidays = {date.fromisoformat(r["date"]) for r in read(directory, "holidays.csv")}
        index = lambda rows, key: {r[key]: r for r in rows}
        self.employees = index(read(directory, "employees.csv"), "employeeId")
        self.departments = index(read(directory, "departments.csv"), "departmentId")
        self.engagements = index(read(directory, "engagements.csv"), "engagementId")
        self.systems = index(read(directory, "systems.csv"), "systemId")
        self.offices = index(read(directory, "offices.csv"), "officeId")
        self.rates = {r["jobLevel"]: (int(r["billRateUsd"]) if r["billRateUsd"] else None, int(r["costRateUsd"]))
                      for r in read(directory, "rate_card.csv")}
        self.milestones = read(directory, "billing_milestones.csv")
        self.invoices = read(directory, "invoices.csv")
        self.dependencies = read(directory, "system_dependencies.csv")
        self.access = read(directory, "system_access.csv")
        self.needs = read(directory, "engagement_systems.csv")
        self.by_name = {s["name"]: s["systemId"] for s in self.systems.values()}
        self.active = {}
        for a in read(directory, "assignments.csv"):
            person, e = self.employees[a["employeeId"]], self.engagements[a["engagementId"]]
            start = max(date.fromisoformat(a["startDate"]), date.fromisoformat(e["startDate"]))
            end = min(date.fromisoformat(a["endDate"] or e["endDate"]), date.fromisoformat(e["endDate"]))
            if a["isPrimary"] == "true" and self.employed(person) and start <= self.as_of < end:
                self.active[a["employeeId"]] = a

    def employed(self, person: CsvRow, day: date | None = None) -> bool:
        day = day or self.as_of
        end = person["employmentEnd"]
        return date.fromisoformat(person["employmentStart"]) <= day and (not end or day < date.fromisoformat(end))

    def working(self, day: date) -> bool:
        return day.weekday() < 5 and day not in self.holidays

    def working_days(self, first: date, last: date) -> list[date]:
        days = [first + timedelta(days=n) for n in range((last - first).days + 1)]
        return [d for d in days if self.working(d)]

    def next_working(self, day: date, n: int = 1) -> date:
        while n:
            day += timedelta(days=1)
            n -= self.working(day)
        return day


class Assumptions(TypedDict):
    slowedShareLost: float
    stoppedWhenShareLost: float
    activeWithinDays: int
    minimumSeatUse: float
    seatHeadroom: float


class OutageWindow(TypedDict):
    start: str
    end: str
    hoursPerDay: int
    office: NotRequired[str]


class VendorOutage(OutageWindow):
    vendor: str


class SystemOutage(OutageWindow):
    systems: list[str]


class DelayedInvoice(TypedDict):
    invoiceId: str
    engagementId: str
    basis: str
    amountUsd: float
    issueDate: str
    newIssueDate: str
    daysLate: int


class TeamTotals(TypedDict):
    people: int
    affected: int
    teamHours: Decimal
    lostHours: Decimal
    revenueLostUsd: Decimal
    costAbsorbedUsd: Decimal


class InternalTotals(TypedDict):
    people: int
    lostHours: Decimal
    costUsd: Decimal


class EngagementImpact(TypedDict):
    name: str
    billingType: str
    status: str
    teamSize: int
    peopleAffected: int
    hoursLost: float
    shareOfTeamHoursLost: float
    revenueLostUsd: int
    costAbsorbedUsd: int
    milestonesAtRisk: list[str]


class OutageResult(TypedDict):
    systemsDown: list[str]
    remoteStaffAlsoLose: list[str]
    workingDays: int
    hoursPerPerson: int
    totals: dict[str, int | float]
    peopleAffectedByOffice: dict[str, int]
    engagements: dict[str, EngagementImpact]
    invoicesDelayed: list[DelayedInvoice]
    fallbacks: dict[str, list[str]]
    fallbackHolders: dict[str, dict[str, int]]


def outage(r: Release, scenario: VendorOutage | SystemOutage, assumptions: Assumptions) -> OutageResult:
    if "vendor" in scenario:
        failed = {s for s, row in r.systems.items() if row["vendor"] == scenario["vendor"]}
    else:
        failed = {r.by_name[name] for name in scenario["systems"]}
    identity, remote = r.by_name["Identity and access"], r.by_name["Remote access"]
    remote_office = {o for o, row in r.offices.items() if row["kind"] == "remote"}

    def closure(down: set[str]) -> set[str]:
        down = set(down)
        while True:
            more = {d["systemId"] for d in r.dependencies if d["effect"] == "stops" and d["dependsOnSystemId"] in down}
            if more <= down:
                return down
            down |= more

    office = scenario.get("office")
    cache = {}

    def down_for(person: CsvRow) -> tuple[set[str], bool]:
        in_scope = not office or person["officeId"] == office
        is_remote = person["officeId"] in remote_office
        key = (in_scope, is_remote)
        if key not in cache:
            down = closure(set(failed) if in_scope else set())
            if is_remote and remote in down:
                down = closure(down | {identity})  # Remote staff sign in through the tunnel.
            signed_out = identity in down or (is_remote and remote in down)
            cache[key] = (down, signed_out)
        return cache[key]

    days = r.working_days(date.fromisoformat(scenario["start"]), date.fromisoformat(scenario["end"]))
    window = len(days) * scenario["hoursPerDay"]
    slowed_share = Decimal(str(assumptions["slowedShareLost"]))
    needs = defaultdict(list)
    for n in r.needs:
        needs[n["engagementId"]].append(n)

    teams = defaultdict(lambda: TeamTotals(
        people=0, affected=0, teamHours=Decimal(0), lostHours=Decimal(0),
        revenueLostUsd=Decimal(0), costAbsorbedUsd=Decimal(0),
    ))
    internal = InternalTotals(people=0, lostHours=Decimal(0), costUsd=Decimal(0))
    offices = Counter()
    groups = defaultdict(list)
    for pid, person in r.employees.items():
        if not r.employed(person):
            continue
        down, signed_out = down_for(person)
        groups[(not office or person["officeId"] == office,
                person["officeId"] in remote_office)].append(pid)
        bill, cost = r.rates[person["jobLevel"]]
        assignment = r.active.get(pid)
        if assignment:
            e = r.engagements[assignment["engagementId"]]
            mine = [n for n in needs[e["engagementId"]] if n["workstreamId"] in ("", assignment["workstreamId"])]
            share = Decimal(0)
            if any(n["effect"] == "stops" and n["systemId"] in down for n in mine):
                share = Decimal(1)
            elif any(n["systemId"] in down for n in mine):
                share = slowed_share
            team = teams[e["engagementId"]]
            team["people"] += 1
            team["teamHours"] += window
            lost = share * window
            if share and window:
                team["affected"] += 1
                team["lostHours"] += lost
                offices[person["officeId"]] += 1
                if e["billingType"] == "time_and_materials":
                    if bill is None:
                        raise ValueError(f"Missing bill rate for {person['jobLevel']}")
                    team["revenueLostUsd"] += lost * bill * (100 - int(e["rateDiscountPct"])) / 100
                else:
                    team["costAbsorbedUsd"] += lost * cost
        elif signed_out and window:
            internal["people"] += 1
            internal["lostHours"] += window
            internal["costUsd"] += window * cost
            offices[person["officeId"]] += 1

    in_window = {d.isoformat() for d in days}
    engagements: dict[str, EngagementImpact] = {}
    for engagement_id, e in sorted(r.engagements.items()):
        team = teams[engagement_id]
        share = team["lostHours"] / team["teamHours"] if team["teamHours"] else Decimal(0)
        status = ("stopped" if share >= Decimal(str(assumptions["stoppedWhenShareLost"]))
                  else "slowed" if share else "unaffected")
        at_risk = []
        if share:
            if e["nextMilestoneDate"] in in_window:
                at_risk.append(f"{e['nextMilestoneDate']}: {e['nextMilestone']}")
            at_risk += [f"{m['plannedDate']}: {m['name']} (${int(m['amountUsd']):,} billing milestone)"
                        for m in r.milestones if m["engagementId"] == engagement_id
                        and m["status"] == "pending" and m["plannedDate"] in in_window]
        engagements[engagement_id] = EngagementImpact(
            name=e["name"], billingType=e["billingType"], status=status, teamSize=team["people"],
            peopleAffected=team["affected"], hoursLost=float(round(team["lostHours"], 1)),
            shareOfTeamHoursLost=float(round(share, 3)), revenueLostUsd=whole(team["revenueLostUsd"]),
            costAbsorbedUsd=whole(team["costAbsorbedUsd"]), milestonesAtRisk=at_risk)

    # Invoices wait for a firm-wide outage of the systems that issue them.
    delayed: list[DelayedInvoice] = []
    if not office and days:
        down = closure(failed)
        outage_days = set(days)
        billing, timesheets = r.by_name["Finance and billing"], r.by_name["Time and expense"]
        for inv in r.invoices:
            issued = date.fromisoformat(inv["issueDate"])
            if issued < days[0]:
                continue
            new = issued
            if inv["basis"] == "time" and timesheets in down:
                # Approval needs as many working days with Time and expense up as it had before.
                needed = len(r.working_days(date.fromisoformat(inv["periodEnd"]), issued))
                day, got = date.fromisoformat(inv["periodEnd"]) - timedelta(days=1), 0
                while got < needed:
                    day = r.next_working(day)
                    got += day not in outage_days
                new = max(new, day)
            if billing in down:
                while new in outage_days:
                    new = r.next_working(new)
            if new > issued:
                delayed.append(DelayedInvoice(
                    invoiceId=inv["invoiceId"], engagementId=inv["engagementId"], basis=inv["basis"],
                    amountUsd=float(inv["amountUsd"]), issueDate=inv["issueDate"],
                    newIssueDate=new.isoformat(), daysLate=(new - issued).days,
                ))

    # Other systems with the same capability that stay up for each affected group, and how many of
    # the people who lost a system already hold an account on its alternative.
    held = defaultdict(set)
    for a in r.access:
        held[a["systemId"]].add(a["employeeId"])
    spare, holders = defaultdict(set), defaultdict(lambda: defaultdict(set))
    for key, pids in groups.items():
        down = cache[key][0] if window else set()
        for system_id in down:
            for alt, s in r.systems.items():
                if alt != system_id and s["capability"] == r.systems[system_id]["capability"] and alt not in down:
                    name = r.systems[system_id]["name"]
                    spare[name].add(s["name"])
                    holders[name][s["name"]].update(p for p in pids if p in held[system_id] and p in held[alt])
    fallbacks = {k: sorted(v) for k, v in sorted(spare.items())}
    fallback_holders = {k: {alt: len(v) for alt, v in sorted(holders[k].items())} for k in fallbacks}

    totals: dict[str, int | float] = dict(
        peopleAffected=sum(t["peopleAffected"] for t in engagements.values()) + internal["people"],
        clientHoursLost=float(round(sum(t["lostHours"] for t in teams.values()), 1)),
        revenueLostUsd=sum(t["revenueLostUsd"] for t in engagements.values()),
        costAbsorbedUsd=sum(t["costAbsorbedUsd"] for t in engagements.values()),
        internalHoursLost=float(internal["lostHours"]), internalCostUsd=whole(internal["costUsd"]),
        invoicesDelayed=len(delayed), billingDelayedUsd=round(sum(d["amountUsd"] for d in delayed), 2))
    office_down = closure(failed)
    remote_down = closure(office_down | {identity}) if remote in office_down else office_down
    return OutageResult(
        systemsDown=sorted(r.systems[s]["name"] for s in office_down),
        remoteStaffAlsoLose=sorted(r.systems[s]["name"] for s in remote_down - office_down), workingDays=len(days),
        hoursPerPerson=window, totals=totals, peopleAffectedByOffice=dict(sorted(offices.items())),
        engagements=engagements, invoicesDelayed=delayed, fallbacks=fallbacks,
        fallbackHolders=fallback_holders,
    )


class SavingsFinding(TypedDict):
    action: str
    system: str
    activeUsers: int
    accountHolders: int
    annualSavingUsd: int
    savingKeepingAccessUsd: int
    requiresAccessChange: bool
    actBy: str | None
    keep: NotRequired[str]
    usersNeedingSeats: NotRequired[int]
    seatsToBuy: NotRequired[int]
    holdersNeedingSeats: NotRequired[int]
    seatsToBuyKeepingAccess: NotRequired[int]
    seatsPurchased: NotRequired[int]
    targetSeats: NotRequired[int]


class OrphanedAccount(TypedDict):
    employeeId: str
    name: str
    left: str
    openAccounts: int
    systems: list[str]


class SavingsResult(TypedDict):
    softwareSpendUsd: int
    annualSavingUsd: int
    shareOfSpend: float
    savingKeepingAccessUsd: int
    shareKeepingAccess: float
    findings: list[SavingsFinding]
    orphanedAccounts: list[OrphanedAccount]


def savings(r: Release, assumptions: Assumptions) -> SavingsResult:
    cutoff = r.as_of - timedelta(days=assumptions["activeWithinDays"])
    holders, users = defaultdict(set), defaultdict(set)
    orphans = defaultdict(list)
    for a in r.access:
        person = r.employees[a["employeeId"]]
        if not r.employed(person):
            orphans[a["employeeId"]].append(a["systemId"])
            continue
        holders[a["systemId"]].add(a["employeeId"])
        if a["lastActiveDate"] and date.fromisoformat(a["lastActiveDate"]) >= cutoff:
            users[a["systemId"]].add(a["employeeId"])

    def deadline(system: CsvRow) -> str | None:
        return system["cancelByDate"] or None

    def unit(system: CsvRow) -> Decimal:
        return Decimal(system["annualCostUsd"]) / int(system["seatsPurchased"])

    findings: list[SavingsFinding] = []
    retired: set[str] = set()
    by_capability = defaultdict(list)
    for sid, s in r.systems.items():
        by_capability[s["capability"]].append(sid)
    for capability, ids in sorted(by_capability.items()):
        if len(ids) < 2:
            continue
        keep, *others = sorted(ids, key=lambda sid: (-len(users[sid]), sid))
        kept = r.systems[keep]
        # Track each proposal separately. A holder already covered needs no second account.
        unrestricted = holders[keep].copy()
        protected = holders[keep].copy()

        def migrate(covered: set[str], incoming: set[str]) -> tuple[int, int, Decimal | int]:
            moving = incoming - covered
            buy = 0
            if kept["pricingModel"] == "per_user":
                free = max(0, int(kept["seatsPurchased"]) - len(covered))
                buy = max(0, len(moving) - free)
            covered.update(moving)
            cost = buy * unit(kept) if buy else 0
            return len(moving), buy, cost

        for sid in others:
            s = r.systems[sid]
            moving, buy, cost = migrate(unrestricted, users[sid])
            all_moving, all_buy, all_cost = migrate(protected, holders[sid])
            annual = Decimal(s["annualCostUsd"])
            retired.add(sid)
            findings.append(SavingsFinding(
                action="retire", system=s["name"], keep=kept["name"], activeUsers=len(users[sid]),
                accountHolders=len(holders[sid]), usersNeedingSeats=moving, seatsToBuy=buy,
                holdersNeedingSeats=all_moving, seatsToBuyKeepingAccess=all_buy,
                annualSavingUsd=whole(annual - cost), savingKeepingAccessUsd=whole(annual - all_cost),
                requiresAccessChange=not holders[sid] <= unrestricted, actBy=deadline(s),
            ))
    for sid, s in sorted(r.systems.items()):
        if sid in retired:
            continue
        if s["pricingModel"] == "per_user":
            seats, active = int(s["seatsPurchased"]), len(users[sid])
            if active < assumptions["minimumSeatUse"] * seats:
                target = math.ceil(active * assumptions["seatHeadroom"] - 1e-9)
                keep_target = max(target, len(holders[sid]))
                findings.append(SavingsFinding(
                    action="right_size", system=s["name"], seatsPurchased=seats, activeUsers=active,
                    accountHolders=len(holders[sid]), targetSeats=target,
                    annualSavingUsd=whole((seats - target) * unit(s)),
                    savingKeepingAccessUsd=whole(max(0, seats - keep_target) * unit(s)),
                    requiresAccessChange=keep_target > target, actBy=deadline(s),
                ))
        elif s["pricingModel"] == "flat" and holders[sid] and not users[sid]:
            findings.append(SavingsFinding(
                action="cancel", system=s["name"], accountHolders=len(holders[sid]), activeUsers=0,
                annualSavingUsd=int(s["annualCostUsd"]), savingKeepingAccessUsd=0,
                requiresAccessChange=True, actBy=deadline(s),
            ))
    findings.sort(key=lambda f: (f["actBy"] or "9999", f["system"]))
    total_spend = sum(int(s["annualCostUsd"]) for s in r.systems.values())
    total = sum(f["annualSavingUsd"] for f in findings)
    keeping = sum(f["savingKeepingAccessUsd"] for f in findings)
    accounts = [
        OrphanedAccount(
            employeeId=pid, name=r.employees[pid]["displayName"], left=r.employees[pid]["employmentEnd"],
            openAccounts=len(ids), systems=sorted(r.systems[s]["name"] for s in ids),
        )
        for pid, ids in sorted(orphans.items())
    ]
    return SavingsResult(
        softwareSpendUsd=total_spend, annualSavingUsd=total, shareOfSpend=round(total / total_spend, 3),
        savingKeepingAccessUsd=keeping, shareKeepingAccess=round(keeping / total_spend, 3),
        findings=findings, orphanedAccounts=accounts,
    )


def realism(r):
    year = r.as_of.year
    annual_hours = len(r.working_days(date(year, 1, 1), date(year, 12, 31))) * r.day_hours
    current = [p for p in r.employees.values() if r.employed(p)]
    revenue = Decimal(0)
    for pid, a in r.active.items():
        e = r.engagements[a["engagementId"]]
        factor = (100 - int(e["rateDiscountPct"])) / Decimal(100) if e["billingType"] == "time_and_materials" else 1
        revenue += annual_hours * r.rates[r.employees[pid]["jobLevel"]][0] * factor
    people_cost = sum(Decimal(annual_hours * r.rates[p["jobLevel"]][1]) for p in current)
    it_people = sum(Decimal(annual_hours * r.rates[p["jobLevel"]][1]) for p in current if p["departmentId"] == "IT")
    software = sum(int(s["annualCostUsd"]) for s in r.systems.values())
    practice = [p for p in current if r.departments[p["departmentId"]]["kind"] == "practice"]
    leavers = [p for p in r.employees.values() if p["employmentEnd"]
               and r.quarter_start < date.fromisoformat(p["employmentEnd"]) <= r.as_of]
    quarter_share = Decimal((r.as_of - r.quarter_start).days + 1) / Decimal(365)
    values = {
        "revenuePerEmployeeUsd": whole(revenue / len(current)),
        "peopleCostShareOfRevenue": float(round(people_cost / revenue, 3)),
        "softwareSpendPerEmployeeUsd": whole(Decimal(software) / len(current)),
        "itSpendShareOfRevenue": float(round((it_people + software) / revenue, 3)),
        "annualAttrition": float(round(len(leavers) / quarter_share / len(current), 3)),
        "practiceUtilization": float(round(Decimal(len([p for p in practice if p["employeeId"] in r.active]))
                                           / len(practice), 3)),
    }
    return dict(basis=f"Annualized from the December 31 roster at {annual_hours} working hours a year.",
                annualRevenueRunRateUsd=whole(revenue), annualPeopleCostUsd=whole(people_cost),
                checks={k: dict(value=v, low=BENCHMARKS[k][0], high=BENCHMARKS[k][1],
                                withinRange=BENCHMARKS[k][0] <= v <= BENCHMARKS[k][1]) for k, v in values.items()})


def answer(directory: Path = RELEASE, definitions: Path = DEFINITIONS):
    spec = json.loads(definitions.read_text(encoding="utf-8"))
    r = Release(directory)
    results = {}
    body: SavingsResult | OutageResult
    for scenario in spec["scenarios"]:
        if scenario["type"] == "savings":
            body = savings(r, spec["assumptions"])
        else:
            body = outage(r, scenario, spec["assumptions"])
        results[scenario["id"]] = dict(title=scenario["title"], question=scenario["question"], **body)
    return dict(release=spec["release"], realism=realism(r), scenarios=results)


def usd(value: int | float | Decimal) -> str:
    return f"${value:,.0f}"


def report(key) -> str:
    lines = ["# Scenario answer key", "",
             f"Calculated by `tests/scenario_answers.py` from the CSVs and manifest in `{key['release']}` "
             "and the questions and assumptions in `scenarios/definitions.json`.", "",
             "## Realism checks", "", key["realism"]["basis"], "",
             "| Measure | Value | Expected range | In range |", "|---|---:|---|---|"]
    for name, c in key["realism"]["checks"].items():
        lines.append(f"| {name} | {c['value']:,} | {c['low']:,} to {c['high']:,} | {'yes' if c['withinRange'] else 'no'} |")
    for sid, s in key["scenarios"].items():
        lines += ["", f"## {sid}. {s['title']}", "", s["question"], ""]
        if "findings" in s:
            lines += [f"Annual software spend is {usd(s['softwareSpendUsd'])}. Unrestricted savings total "
                      f"{usd(s['annualSavingUsd'])} ({s['shareOfSpend']:.1%}). Keeping equivalent capabilities for "
                      f"every current holder saves {usd(s['savingKeepingAccessUsd'])} ({s['shareKeepingAccess']:.1%}). "
                      "This allows migrations and includes the cost of extra seats. A cancellation without "
                      "a replacement contributes nothing to the protected amount.", "",
                      "| Action | System | Unrestricted | Protected | Act by |", "|---|---|---:|---:|---|"]
            lines += [f"| {f['action'].replace('_', ' ')} | {f['system']} | {usd(f['annualSavingUsd'])} | "
                      f"{usd(f['savingKeepingAccessUsd'])} | {f['actBy'] or ''} |" for f in s["findings"]]
            lines.append("")
            for f in s["findings"]:
                if f["action"] == "retire":
                    moving, buy = f["holdersNeedingSeats"], f["seatsToBuyKeepingAccess"]
                    if moving:
                        detail = f"Move {moving} holders using {moving - buy} spare seats and {buy} new seats."
                    else:
                        detail = f"All {f['accountHolders']} holders already have an account there."
                    lines.append(f"- Replace {f['system']} with {f['keep']}. {detail}")
            lines += ["", f"{len(s['orphanedAccounts'])} people who have left still hold open accounts:", ""]
            lines += [f"- {a['name']} ({a['employeeId']}), left {a['left']}: {a['openAccounts']} accounts"
                      for a in s["orphanedAccounts"]]
            continue
        t = s["totals"]
        lines += [f"Unavailable to the people in scope: {', '.join(s['systemsDown'])}. {s['workingDays']} working day(s), "
                  f"{s['hoursPerPerson']} hours per person.", ""]
        if s["remoteStaffAlsoLose"]:
            lines += [f"Remote staff also lose: {', '.join(s['remoteStaffAlsoLose'])}.", ""]
        lines += [
                  f"People affected {t['peopleAffected']:,}. Client hours lost {t['clientHoursLost']:,}. "
                  f"Revenue lost {usd(t['revenueLostUsd'])}. Fixed fee cost absorbed {usd(t['costAbsorbedUsd'])}. "
                  f"Internal cost {usd(t['internalCostUsd'])}. Invoices delayed {t['invoicesDelayed']} "
                  f"({usd(t['billingDelayedUsd'])} billed later).", "",
                  "| Engagement | Status | People affected | Hours lost | Revenue lost | Cost absorbed |",
                  "|---|---|---:|---:|---:|---:|"]
        for eid, e in s["engagements"].items():
            lines.append(f"| {eid} {e['name']} | {e['status']} | {e['peopleAffected']} of {e['teamSize']} | "
                         f"{e['hoursLost']:,} | {usd(e['revenueLostUsd'])} | {usd(e['costAbsorbedUsd'])} |")
        risks = [f"- {eid}: {m}" for eid, e in s["engagements"].items() for m in e["milestonesAtRisk"]]
        if risks:
            lines += ["", "Milestones inside the outage:", "", *risks]
        if s["invoicesDelayed"]:
            lines += ["", "Invoices delayed:", ""]
            lines += [f"- {d['invoiceId']} {d['engagementId']} {usd(d['amountUsd'])}: {d['issueDate']} to "
                      f"{d['newIssueDate']} ({d['daysLate']} days)" for d in s["invoicesDelayed"]]
        if s["fallbacks"]:
            lines += ["", "Still available, with how many affected people already hold an account:", ""]
            lines += [f"- {k}: " + ", ".join(f"{alt} ({s['fallbackHolders'][k][alt]:,})" for alt in v)
                      for k, v in s["fallbacks"].items()]
    return "\n".join(lines) + "\n"


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--snapshot", type=Path, default=RELEASE)
    cli.add_argument("--write", action="store_true", help="Rewrite the answer key and its report")
    args = cli.parse_args()
    key = answer(args.snapshot)
    text = json.dumps(key, indent=2, ensure_ascii=False) + "\n"
    if args.write:
        ANSWER_KEY.write_text(text, encoding="utf-8", newline="\n")
        REPORT.write_text(report(key), encoding="utf-8", newline="\n")
        print(f"Wrote {ANSWER_KEY} and {REPORT}")
    else:
        print(report(key))


if __name__ == "__main__":
    main()
