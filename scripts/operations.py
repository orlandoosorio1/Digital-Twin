"""Add the operating layer for release 2: offices, leavers, commercial terms, billing,
and the system catalog with its costs, dependencies and access.

Release 2 keeps every baseline value. Money follows from the rate card, the roster and the
working calendar, so contract values, milestones and invoices always agree. Findings that the
scenario tests must discover are planted here on purpose and described where they are set.
"""

from collections import Counter
from datetime import date, timedelta
from decimal import Decimal
from hashlib import sha256
import math

from workforce import INTERNAL, PRACTICES, weighted_split


def stable(*parts):
    return int.from_bytes(sha256("/".join(str(p) for p in parts).encode()).digest()[:8], "big")


class Calendar:
    """Working days are weekdays that are not firm holidays. Periods exclude their end date."""

    def __init__(self, working_time):
        self.hours = working_time["hoursPerDay"]
        self.holidays = {date.fromisoformat(h["date"]): h["name"] for h in working_time["holidays"]}
        self._months = {}

    def working(self, day):
        return day.weekday() < 5 and day not in self.holidays

    def count(self, start, end):
        """Working days from start up to, but not including, end."""
        return self.before(end) - self.before(start)

    def before(self, day):
        # Working days between a fixed origin and day, cached by month.
        origin = date(2000, 1, 1)
        month = day.replace(day=1)
        if month not in self._months:
            self._months[month] = sum(self.working(origin + timedelta(days=n)) for n in range((month - origin).days))
        return self._months[month] + sum(self.working(month + timedelta(days=n)) for n in range(day.day - 1))

    def shift(self, day, n):
        """The nth working day after day."""
        while n:
            day += timedelta(days=1)
            n -= self.working(day)
        return day

    def on_or_before(self, day):
        while not self.working(day):
            day -= timedelta(days=1)
        return day


# Offices. Remote staff reach every firm sign-in system through remote access.
OFFICES = (
    ("OFF-NYC", "New York", "headquarters", "New York, NY"),
    ("OFF-BOS", "Boston", "office", "Boston, MA"),
    ("OFF-PHL", "Philadelphia", "office", "Philadelphia, PA"),
    ("OFF-PIT", "Pittsburgh", "office", "Pittsburgh, PA"),
    ("OFF-REM", "Remote", "remote", ""),
)
# Share of each group by office, in OFFICES order. Delivery teams cluster near their client.
OFFICE_WEIGHTS = {
    "ENG-001": (40, 10, 20, 10, 20),
    "ENG-002": (10, 5, 10, 60, 15),
    "ENG-003": (15, 65, 5, 0, 15),
    "ENG-004": (10, 0, 75, 0, 15),
    "ENG-005": (75, 0, 10, 0, 15),
    "ENG-006": (15, 70, 0, 0, 15),
    "ENG-007": (0, 0, 70, 15, 15),
    "bench": (40, 15, 15, 15, 15),
    "internal": (55, 10, 15, 10, 10),
    "EXEC": (100, 0, 0, 0, 0),
}

# Hourly rates in US dollars. Executives and internal professionals do not bill clients.
RATE_CARD = {
    "executive": (None, 320), "partner": (550, 260), "director": (450, 205), "manager": (345, 150),
    "senior": (265, 110), "consultant": (210, 85), "associate": (160, 65), "professional": (None, 60),
}

# Billing types follow each statement of work. Time and materials ceilings and fixed fees
# both carry a 5% allowance over the roster estimate.
COMMERCIAL = {
    "ENG-001": ("time_and_materials", 12, 45, "firm"),
    "ENG-002": ("fixed_fee", None, 45, "firm"),
    "ENG-003": ("time_and_materials", 8, 60, "client"),
    "ENG-004": ("fixed_fee", None, 30, "firm"),
    "ENG-005": ("time_and_materials", 5, 30, "firm"),
    "ENG-006": ("fixed_fee", None, 30, "firm"),
    "ENG-007": ("fixed_fee", None, 30, "firm"),
}
ALLOWANCE = Decimal("1.05")
# Calendar days each client usually pays after the due date. The bank pays slowly.
PAYMENT_LAG = {"ENG-001": 3, "ENG-002": 6, "ENG-003": 28, "ENG-004": 0, "ENG-005": 2, "ENG-006": 4, "ENG-007": 0}
TIME_INVOICE_DAY = 3       # Monthly time invoices go out on this working day of the next month.
MILESTONE_INVOICE_LAG = 2  # Milestone invoices go out this many working days after acceptance.

# Fixed fee milestones: code, name, planned date, share of the fee in percent, accepted date.
# Pending milestones planned on or before the snapshot are late.
MILESTONES = {
    "ENG-002": [("MOB", "Mobilization and design sign-off", "2026-06-12", "10", "2026-06-12")] + [
        (f"W{n:02d}", f"Operating company {n} live and accepted", planned, "7.5", accepted)
        for n, (planned, accepted) in enumerate([
            ("2026-08-14", "2026-09-02"), ("2026-09-14", "2026-10-09"), ("2026-10-14", "2026-11-12"),
            ("2026-11-13", "2026-12-18"), ("2026-12-14", None), ("2027-01-14", None),
            ("2027-02-12", None), ("2027-03-12", None), ("2027-04-14", None),
            ("2027-05-14", None), ("2027-06-14", None), ("2027-07-14", None)], start=1)],
    "ENG-004": [
        ("P01", "Plant 1 costing signed off", "2026-11-13", "15", "2026-11-13"),
        ("P02", "Plant 2 costing signed off", "2026-11-25", "15", "2026-11-30"),
        ("P03", "Plant 3 costing signed off", "2026-12-04", "15", "2026-12-09"),
        ("P04", "Plant 4 costing signed off", "2026-12-16", "15", "2026-12-30"),
        ("P05", "Plant 5 costing signed off", "2027-01-15", "15", None),
        ("P06", "Plant 6 costing signed off", "2027-01-29", "15", None),
        ("ACC", "Group controller acceptance", "2027-02-12", "10", None),
    ],
    "ENG-006": [
        ("MOB", "Mobilization and interface design", "2026-11-20", "10", "2026-11-20"),
        ("D01", "Depot 1 interfaces accepted", "2026-12-04", "25", "2026-12-18"),
        ("D02", "Depot 2 interfaces accepted", "2026-12-18", "25", None),
        ("D03", "Depot 3 interfaces accepted", "2027-01-22", "25", None),
        ("HND", "Supervisor handover", "2027-03-05", "15", None),
    ],
    "ENG-007": [
        ("MAT", "Training materials accepted", "2026-12-04", "30", "2026-12-04"),
        ("PIL", "Pilot sessions complete", "2026-12-16", "30", "2026-12-16"),
        ("HND", "Trainer handover", "2027-02-26", "40", None),
    ],
}

# People who left between October 1 and the snapshot: home department, level, and whether
# they were on a client workstream when they left. Each post keeps its ID; names are shuffled
# across the posts by LEAVER_NAMES so that IDs do not follow the alphabet.
LEAVERS = (
    ("Alana Whitcomb", "TECH", "consultant", True), ("Bernard Okafor", "TECH", "consultant", True),
    ("Celeste Varga", "TECH", "consultant", True), ("Dominic Hale", "TECH", "consultant", True),
    ("Esther Lindqvist", "TECH", "consultant", False), ("Farid Haddad", "TECH", "senior", True),
    ("Gemma Thornbury", "TECH", "senior", True), ("Hector Salinas", "TECH", "associate", True),
    ("Imogen Pryce", "TECH", "manager", False), ("Jasper Kowalczyk", "FINADV", "consultant", True),
    ("Keira Doyle", "FINADV", "consultant", True), ("Lionel Achebe", "FINADV", "consultant", False),
    ("Marisol Ortega", "FINADV", "senior", True), ("Nathaniel Brandt", "FINADV", "senior", True),
    ("Opal Fairweather", "FINADV", "associate", True), ("Priyanka Rao", "OPS", "consultant", True),
    ("Quentin Marsh", "OPS", "consultant", True), ("Rosalind Ebbers", "OPS", "consultant", True),
    ("Samir Nasser", "OPS", "senior", False), ("Tamsin Holloway", "OPS", "manager", False),
    ("Umar Siddiqui", "LEGAL", "consultant", True), ("Vivienne Castellano", "LEGAL", "consultant", True),
    ("Wesley Okonkwo", "LEGAL", "associate", False), ("Xenia Petrova", "CHANGE", "consultant", True),
    ("Yusuf Demir", "CHANGE", "senior", False), ("Zara Whitfield", "DATA", "consultant", True),
    ("Abel Moreno", "DATA", "consultant", True), ("Beatrix Langley", "DATA", "senior", True),
    ("Cormac Byrne", "SALES", "professional", False), ("Delphine Arceneaux", "SALES", "professional", False),
    ("Emeka Nwosu", "HR", "professional", False), ("Fiona Galloway", "FIN", "professional", False),
    ("Gideon Strand", "IT", "professional", False), ("Harriet Pembroke", "IT", "senior", False),
    ("Ivan Sokolov", "RESOURCE", "professional", False),
)
FIRST_LEAVER_NUMBER = 1001
LEAVER_NAMES = sorted((name for name, *_ in LEAVERS), key=lambda name: sha256(f"leaver-name/{name}".encode()).digest())
# Planted: deprovisioning missed these leavers, so their accounts are still open.
ORPHANED = ("EMP-001003", "EMP-001008", "EMP-001013", "EMP-001020", "EMP-001027", "EMP-001033")
LEAVER_HIRED = {
    "associate": ("2024-01-08", "2025-09-30"), "consultant": ("2021-01-04", "2025-06-30"),
    "senior": ("2017-01-02", "2023-06-30"), "manager": ("2014-01-06", "2020-12-31"),
    "professional": ("2019-01-07", "2025-03-31"),
}

# System catalog. Name, owning department and owner title come first for new systems; the
# baseline twelve keep their published rows. Terms: vendor, capability, tier (1 critical,
# 2 important, 3 standard), pricing model, yearly price per seat or flat yearly cost,
# planted seat count (None sizes seats to demand), renewal date, cancellation notice days.
BASELINE_TERMS = {
    "HR directory": ("Pellham HR Cloud", "HR records", 2, "per_user", 144, None, "2027-08-31", 90),
    "Identity and access": ("Keyvane Identity", "Single sign-on", 1, "per_user", 96, None, "2027-06-30", 90),
    "Email and calendar": ("Larchmont Workplace", "Email", 1, "per_user", 240, None, "2027-09-30", 60),
    # Planted: 1,300 seats were bought ahead of a growth plan that did not happen.
    "Document management": ("Folio Arc Content", "Document management", 1, "per_user", 360, 1300, "2027-07-01", 90),
    "Engagement and staffing": ("Tessellate PSA", "Engagement management", 2, "flat", 180000, None, "2027-10-31", 90),
    "Time and expense": ("Tessellate PSA", "Time and expense", 1, "per_user", 120, None, "2027-10-31", 90),
    "Chargeability reporting": ("Built in-house", "Management reporting", 3, "flat", 40000, None, "", None),
    "Finance and billing": ("Meridale Financials", "Finance", 1, "flat", 420000, None, "2028-03-31", 180),
    "IT service desk": ("Helpwell Service Desk", "Service desk", 2, "per_user", 1200, None, "2027-05-31", 60),
    "Procurement and vendors": ("Meridale Financials", "Procurement", 3, "flat", 55000, None, "2028-03-31", 180),
    "License management": ("Countwell Software", "Software asset management", 3, "flat", 45000, None, "2027-04-30", 60),
    "Legal research platform": ("Statute & Source", "Legal research", 3, "per_user", 1200, None, "2027-12-31", 90),
}
NEW_SYSTEMS = (
    ("Remote access", "IT", "Endpoint Security Manager",
     "Connects remote and travelling staff to firm systems over an encrypted tunnel.",
     ("Gatehaven Remote", "Remote access", 1, "per_user", 60, None, "2027-06-30", 60)),
    ("Device management", "IT", "Endpoint Security Manager",
     "Enrolls laptops and phones, applies security policy and pushes updates.",
     ("Shieldmere Devices", "Device management", 2, "per_device", 48, 1150, "2027-03-31", 60)),
    ("Team chat", "IT", "Collaboration Services Manager", "Hosts firm chat channels and direct messages.",
     ("Larchmont Workplace", "Team chat", 2, "per_user", 96, None, "2027-09-30", 60)),
    ("Video meetings", "IT", "Collaboration Services Manager", "Hosts firm video calls and webinars.",
     ("Larchmont Workplace", "Video meetings", 2, "per_user", 120, None, "2027-09-30", 60)),
    # Planted: a second video tool that marketing bought for webinars, with its own sign-in.
    ("Marketing video meetings", "SALES", "Marketing Manager",
     "Video calls the marketing team bought for client webinars.",
     ("Lumicast Video", "Video meetings", 3, "per_user", 150, 400, "2027-02-01", 30)),
    ("Client relationship management", "SALES", "Sales Operations Manager",
     "Tracks client contacts, opportunities and account plans.",
     ("Relaywell CRM", "Client relationship management", 2, "per_user", 1200, None, "2027-11-30", 90)),
    ("Proposal library", "SALES", "Proposals Manager", "Stores proposal templates, credentials and past bids.",
     ("Quindlemere Proposals", "Proposal content", 3, "flat", 36000, None, "2027-08-31", 60)),
    ("E-signature", "SALES", "Client Accounts Manager",
     "Collects client signatures on proposals, statements of work and change orders.",
     ("Sealmark Sign", "E-signature", 3, "per_user", 300, None, "2027-10-31", 30)),
    # Planted: a second e-signature tool used by recruiting and procurement, with its own sign-in.
    ("HR and procurement e-signature", "HR", "Talent Acquisition Manager",
     "Collects signatures on offer letters and supplier agreements.",
     ("Penline Sign", "E-signature", 3, "per_user", 480, None, "2027-05-31", 30)),
    ("Diagramming", "IT", "Collaboration Services Manager", "Process maps, architecture diagrams and whiteboards.",
     ("Vellum Diagrams", "Diagramming", 3, "per_user", 96, None, "2027-04-30", 30)),
    # Planted: 400 seats bought for a survey program; about 40 people still use it.
    ("Survey tool", "CHANGE", "Director, Change Adoption", "Runs adoption pulse surveys and training feedback.",
     ("Pollinate Surveys", "Surveys", 3, "per_user", 480, 400, "2027-02-28", 30)),
    # Planted: 250 seats for about 130 named users, fewer than 100 of them active.
    ("Analytics workspace", "DATA", "Director, Data Quality",
     "Shared notebooks and dashboards for client data analysis.",
     ("Corvane Analytics", "Analytics", 2, "per_user", 600, 250, "2027-04-30", 60)),
    ("Client file transfer", "RISK", "Information Governance Manager",
     "Exchanges large or sensitive files with clients under retention rules.",
     ("Tarrowick Transfer", "File transfer", 2, "flat", 30000, None, "2027-06-30", 60)),
    ("Learning platform", "HR", "Talent Development Manager", "Hosts mandatory compliance and skills courses.",
     ("Coursemere Learning", "Learning", 3, "per_user", 36, None, "2027-08-31", 60)),
    ("Payroll", "FIN", "Accounting Operations Manager", "Calculates pay, tax withholding and benefit deductions.",
     ("Pellham HR Cloud", "Payroll", 2, "flat", 90000, None, "2027-08-31", 90)),
    ("Travel booking", "FIN", "Procurement Manager", "Books flights, hotels and rail under the firm travel policy.",
     ("Farewise Travel", "Travel", 3, "flat", 25000, None, "2027-12-31", 60)),
    # Planted: nobody has signed in since June, and the notice deadline falls in January.
    ("Industry research subscription", "EXEC", "Strategic Planning Manager",
     "Sector reports and market data for proposals and planning.",
     ("Sextant Market Research", "Market research", 3, "flat", 120000, None, "2027-03-15", 60)),
    ("Code repository", "IT", "Director of Internal Technology",
     "Version control and build pipelines for client integration code.",
     ("Kettlebrook Code", "Code hosting", 2, "per_user", 252, None, "2027-05-31", 30)),
)
# Tools with their own passwords. Everything else signs in through Identity and access.
SEPARATE_SIGN_IN = {"Marketing video meetings", "HR and procurement e-signature", "Survey tool",
                    "Industry research subscription"}
# Other dependencies: system, the system it needs, effect when that system fails, why.
DEPENDENCIES = (
    ("Identity and access", "HR directory", "slows", "Joiners and leavers are not provisioned until the directory returns."),
    ("Payroll", "HR directory", "slows", "Pay changes wait for directory updates."),
    ("Time and expense", "Engagement and staffing", "slows", "New assignments cannot get charge codes."),
    ("Chargeability reporting", "Time and expense", "stops", "Reports are built from approved time."),
    ("Finance and billing", "Time and expense", "slows", "Time and materials invoices need approved time."),
    ("License management", "Procurement and vendors", "slows", "Entitlements come from purchase records."),
    ("Device management", "Identity and access", "stops", "Devices enroll with firm credentials."),
)

# Who should have each system. A person gets access when any rule matches.
ACCESS_POLICY = {
    "HR directory": [("all", "")],
    "Identity and access": [("all", "")],
    "Email and calendar": [("all", "")],
    "Document management": [("all", "")],
    "Engagement and staffing": [("department", "RESOURCE"), ("department", "EXEC"), ("practice_level", "partner"),
                                ("practice_level", "director"), ("practice_level", "manager")],
    "Time and expense": [("all", "")],
    "Chargeability reporting": [("department", "RESOURCE"), ("department", "FIN"), ("department", "EXEC"),
                                ("practice_level", "partner"), ("practice_level", "director")],
    "Finance and billing": [("department", "FIN")],
    "IT service desk": [("department", "IT")],
    "Procurement and vendors": [("department", "FIN")],
    "License management": [("department", "IT")],
    "Legal research platform": [("department", "LEGAL"), ("department", "RISK")],
    "Remote access": [("all", "")],
    "Device management": [("department", "IT")],
    "Team chat": [("all", "")],
    "Video meetings": [("all", "")],
    "Marketing video meetings": [("department", "SALES"), ("practice_level", "partner"), ("practice_level", "director")],
    "Client relationship management": [("department", "SALES"), ("department", "EXEC"), ("practice_level", "partner"),
                                       ("practice_level", "director")],
    "Proposal library": [("department", "SALES"), ("practice_level", "partner"), ("practice_level", "director"),
                         ("practice_level", "manager")],
    "E-signature": [("department", "SALES"), ("department", "EXEC")],
    "HR and procurement e-signature": [("department", "HR"), ("specialty", "Procurement")],
    "Diagramming": [("department", "TECH"), ("department", "OPS"), ("department", "DATA"), ("department", "IT")],
    "Survey tool": [("department", "CHANGE"), ("department", "OPS"), ("department", "HR"), ("department", "SALES")],
    "Analytics workspace": [("department", "DATA"), ("specialty", "Management accounting"), ("engagement", "ENG-004"),
                            ("workstream", "WS-001-MAR")],
    "Client file transfer": [("department", "LEGAL"), ("department", "FINADV"), ("department", "RISK"),
                             ("engagement", "ENG-003")],
    "Learning platform": [("all", "")],
    "Payroll": [("specialty", "General accounting"), ("specialty", "People systems")],
    "Travel booking": [("department_kind", "practice"), ("department", "SALES"), ("department", "EXEC")],
    "Industry research subscription": [("department", "EXEC"), ("specialty", "Marketing"), ("practice_level", "partner")],
    "Code repository": [("specialty", "Integration engineering"), ("specialty", "Enterprise applications"),
                        ("specialty", "Data migration"), ("department", "IT"), ("workstream", "WS-006-FLEET")],
}
# How recently a typical user last signed in, as a range of days before the snapshot.
# "daily" means one of the last four working days. Planted tools are handled separately.
USAGE = {
    "HR directory": (0, 80), "Engagement and staffing": (0, 30), "Chargeability reporting": (0, 40),
    "Procurement and vendors": (0, 20), "License management": (0, 30), "Legal research platform": (0, 45),
    "Client relationship management": (0, 30), "Proposal library": (0, 60), "E-signature": (0, 60),
    "HR and procurement e-signature": (0, 45), "Diagramming": (0, 75), "Client file transfer": (0, 60),
    "Learning platform": (5, 85), "Payroll": (0, 14), "Travel booking": (0, 85), "Code repository": (0, 20),
    "Remote access": (0, 80),
}
ACTIVE_USERS = {"Marketing video meetings": 35, "Survey tool": 40, "Analytics workspace": 95}
RESEARCH_LAST_USED = (date(2026, 4, 1), date(2026, 6, 26))

# What each engagement needs. A blank workstream means the whole team.
ENGAGEMENT_NEEDS = (
    ("ENG-001", "", "Identity and access", "stops", "The team signs in to the client's branch platform with firm credentials."),
    ("ENG-001", "WS-001-INT", "Code repository", "stops", "Interface code and replay scripts are built from the firm repository."),
    ("ENG-001", "WS-001-DEP", "Code repository", "stops", "Deployment packages are versioned in the firm repository."),
    ("ENG-001", "WS-001-MAR", "Analytics workspace", "stops", "Margin models run in the analytics workspace."),
    ("ENG-001", "WS-001-VAL", "Analytics workspace", "slows", "Converted-data checks run as shared notebooks."),
    ("ENG-001", "", "Document management", "slows", "Cutover runbooks and branch acceptance scripts."),
    ("ENG-001", "", "Video meetings", "slows", "Regional rollout teams hold daily cutover calls."),
    ("ENG-001", "", "Email and calendar", "slows", "Client and branch coordination."),
    ("ENG-002", "", "Identity and access", "stops", "The team configures the client's field platform with firm credentials."),
    ("ENG-002", "WS-002-SYNC", "Code repository", "stops", "Synchronization adapters are built from the firm repository."),
    ("ENG-002", "WS-002-LOAD", "Analytics workspace", "slows", "Territory conversion checks run in shared notebooks."),
    ("ENG-002", "WS-002-TRN", "Video meetings", "stops", "Dispatcher training sessions are delivered by video."),
    ("ENG-002", "", "Document management", "slows", "Rollout checklists and test evidence."),
    ("ENG-002", "", "Email and calendar", "slows", "Client and crew coordination."),
    ("ENG-003", "", "Email and calendar", "slows", "Exception queries to the bank go by email."),
    ("ENG-003", "", "Document management", "slows", "Working papers are filed in firm document management after each review."),
    ("ENG-003", "", "Client file transfer", "slows", "Loan tapes and exception files are exchanged by secure transfer."),
    ("ENG-004", "", "Document management", "stops", "Plant cost models and reconciliation packs are kept in document management."),
    ("ENG-004", "", "Analytics workspace", "slows", "Inventory valuation comparisons."),
    ("ENG-004", "", "Email and calendar", "slows", "Plant controller coordination."),
    ("ENG-005", "", "Document management", "stops", "Lease files are reviewed inside document management."),
    ("ENG-005", "", "Legal research platform", "slows", "Reference material for notice periods and renewal terms."),
    ("ENG-005", "", "Client file transfer", "slows", "The client sends scanned lease batches by secure transfer."),
    ("ENG-005", "", "Email and calendar", "slows", "Questions for client counsel."),
    ("ENG-006", "", "Identity and access", "stops", "Interfaces are tested in the client's depot systems through firm sign-in."),
    ("ENG-006", "WS-006-FLEET", "Code repository", "stops", "Interface and replay code is built from the firm repository."),
    ("ENG-006", "", "Document management", "slows", "Depot test packs."),
    ("ENG-006", "", "Email and calendar", "slows", "Depot supervisor coordination."),
    ("ENG-007", "", "Document management", "slows", "Trainer guides and exercises."),
    ("ENG-007", "", "Survey tool", "slows", "Observation checklists and session feedback."),
    ("ENG-007", "", "Video meetings", "slows", "Remote coaching for client trainers."),
    ("ENG-007", "", "Email and calendar", "slows", "Session scheduling."),
)


def three_figures(value, up=False):
    """Round to three significant figures, upward for a ceiling."""
    unit = Decimal(10) ** (len(str(int(value))) - 3)
    steps = value / unit
    steps = math.ceil(steps) if up else int(steps.quantize(Decimal(1), rounding="ROUND_HALF_UP"))
    return int(steps * unit)


def money(value):
    return f"{value:.2f}"


def build_operations(company, tables, documents):
    """Return release 2 tables and documents built on the baseline ones."""
    as_of = date.fromisoformat(company["snapshotDate"])
    calendar = Calendar(company["workingTime"])
    departments = {d["departmentId"]: d for d in tables["departments.csv"]}
    practice_ids = [d for d, row in departments.items() if row["kind"] == "practice"]
    engagements = {e["engagementId"]: dict(e) for e in tables["engagements.csv"]}
    streams = {w["workstreamId"]: w for w in tables["workstreams.csv"]}
    assignments = [dict(a) for a in tables["assignments.csv"]]
    employees = [dict(p) for p in tables["employees.csv"]]
    stream_leads = {a["workstreamId"]: a for a in assignments if a["projectRole"] == "Workstream lead"}

    # Leavers: their records, and the assignment each was on when they left.
    q4_days = [as_of - timedelta(days=n) for n in range(1, 92)]
    q4_days = sorted(d for d in q4_days if calendar.working(d))
    leavers = []
    for number, ((_, dept, level, assigned), name) in enumerate(zip(LEAVERS, LEAVER_NAMES), start=FIRST_LEAVER_NUMBER):
        employee_id = f"EMP-{number:06d}"
        last_day = q4_days[stable("last-day", employee_id) % len(q4_days)]
        first, last = (date.fromisoformat(d) for d in LEAVER_HIRED[level])
        hired = first + timedelta(days=stable("hired", employee_id) % ((last - first).days + 1))
        hired += timedelta(days=(7 - hired.weekday()) % 7 if hired.weekday() >= 5 else 0)
        stream = None
        if dept in PRACTICES:
            short, teams = PRACTICES[dept][1], PRACTICES[dept][2]
            if assigned:
                options = sorted(s for s, row in streams.items() if row["departmentId"] == dept
                                 and max(date.fromisoformat(engagements[row["engagementId"]]["startDate"]),
                                         date.fromisoformat(stream_leads[s]["startDate"]), hired)
                                 <= last_day - timedelta(days=30))
                stream = streams[options[stable("stream", employee_id) % len(options)]]
                specialty = stream["eligibleSpecialties"].split("|")[0]
            else:
                specialty = teams[stable("specialty", employee_id) % len(teams)][0]
            team = next(t for t in teams if t[0] == specialty)
            title = {"manager": team[2], "senior": team[3], "consultant": team[4], "associate": team[5]}[level]
            if level == "manager":
                bosses = [p for p in employees if p["departmentId"] == dept and p["jobLevel"] == "director"
                          and p["specialty"] == specialty]
            else:
                bosses = [p for p in employees if p["departmentId"] == dept and p["jobTitle"] == team[2]]
        else:
            teams = INTERNAL[dept][2]
            specialty, manager_title, contributor = teams[stable("team", employee_id) % len(teams)]
            title = f"Senior {contributor}" if level == "senior" else contributor
            bosses = [p for p in employees if p["departmentId"] == dept and p["jobTitle"] == manager_title]
        boss = sorted(bosses, key=lambda p: stable("boss", employee_id, p["employeeId"]))[0]
        end = last_day + timedelta(days=1)
        leavers.append(dict(employeeId=employee_id, displayName=name, departmentId=dept, managerId=boss["employeeId"],
                            jobTitle=title, jobLevel=level, specialty=specialty, employmentStart=hired.isoformat(),
                            employmentEnd=end.isoformat(), staffingStatus=""))
        if stream:
            engagement = engagements[stream["engagementId"]]
            start = max(date.fromisoformat(engagement["startDate"]),
                        date.fromisoformat(stream_leads[stream["workstreamId"]]["startDate"]), hired)
            assignments.append(dict(
                assignmentId=f"ASG-{number:06d}-{stream['engagementId'][-3:]}", employeeId=employee_id,
                engagementId=stream["engagementId"], workstreamId=stream["workstreamId"],
                projectRole=stream["contributorRole"], deliveryManagerId=stream["leadEmployeeId"],
                startDate=start.isoformat(), endDate=end.isoformat(), isPrimary="true"))
    people = {p["employeeId"]: p for p in employees + leavers}

    def employed(person, day=as_of):
        return (date.fromisoformat(person["employmentStart"]) <= day
                and (not person["employmentEnd"] or day < date.fromisoformat(person["employmentEnd"])))

    def period(a):
        end = a["endDate"] or engagements[a["engagementId"]]["endDate"]
        return date.fromisoformat(a["startDate"]), date.fromisoformat(end)

    active = {a["employeeId"]: a for a in assignments
              if employed(people[a["employeeId"]]) and period(a)[0] <= as_of < period(a)[1]}
    last_assignment = {a["employeeId"]: a for a in assignments}

    # Offices: whole-person splits within each group, ordered by a stable shuffle.
    groups = {}
    for p in employees + leavers:
        if p["departmentId"] == "EXEC":
            key = "EXEC"
        elif p["departmentId"] not in practice_ids:
            key = "internal"
        elif p["employeeId"] in last_assignment:
            key = last_assignment[p["employeeId"]]["engagementId"]
        else:
            key = "bench"
        groups.setdefault(key, []).append(p)
    for key, members in groups.items():
        members.sort(key=lambda p: stable("office", p["employeeId"]))
        sizes = weighted_split(len(members), OFFICE_WEIGHTS[key])
        offices = [office[0] for office, size in zip(OFFICES, sizes) for _ in range(size)]
        for p, office in zip(members, offices):
            p["officeId"] = office

    # Hours by level for an engagement between two dates, from every assignment row.
    def hours_by_level(engagement_id, start, end):
        hours = Counter()
        for a in assignments:
            if a["engagementId"] != engagement_id:
                continue
            first, last = period(a)
            first, last = max(first, start), min(last, end)
            if first < last:
                hours[people[a["employeeId"]]["jobLevel"]] += calendar.count(first, last) * calendar.hours
        return hours

    def fees(hours, discount=0):
        return sum(Decimal(h) * RATE_CARD[level][0] for level, h in hours.items()) * (100 - discount) / 100

    milestone_rows, invoices = [], []
    sows = {}
    for engagement_id, e in engagements.items():
        billing, discount, terms, environment = COMMERCIAL[engagement_id]
        start, end = date.fromisoformat(e["startDate"]), date.fromisoformat(e["endDate"])
        estimate = fees(hours_by_level(engagement_id, start, end), discount or 0)
        value = three_figures(estimate * ALLOWANCE, up=billing == "time_and_materials")
        e.update(billingType=billing, contractValueUsd=str(value),
                 rateDiscountPct="" if discount is None else str(discount),
                 paymentTermsDays=str(terms), workEnvironment=environment)

        def invoice(basis, issued, amount, milestone="", first="", last="", hours=""):
            due = issued + timedelta(days=terms)
            paid = due + timedelta(days=PAYMENT_LAG[engagement_id])
            while not calendar.working(paid):  # Payments clear on working days.
                paid += timedelta(days=1)
            if issued > as_of:
                status, paid = "scheduled", None
            elif paid <= as_of:
                status = "paid"
            else:
                status, paid = ("overdue" if due < as_of else "open"), None
            invoices.append(dict(engagementId=engagement_id, basis=basis, milestoneId=milestone,
                                 periodStart=first, periodEnd=last, billedHours=hours,
                                 issueDate=issued.isoformat(), dueDate=due.isoformat(), amountUsd=money(amount),
                                 status=status, paidDate=paid.isoformat() if paid else ""))

        lines = []
        if billing == "time_and_materials":
            month = start.replace(day=1)
            while month <= as_of:
                following = (month + timedelta(days=32)).replace(day=1)
                hours = hours_by_level(engagement_id, max(month, start), following)
                issued = calendar.shift(following - timedelta(days=1), TIME_INVOICE_DAY)
                invoice("time", issued, fees(hours, discount), first=month.isoformat(), last=following.isoformat(),
                        hours=str(sum(hours.values())))
                month = following
            lines += [f"- Not-to-exceed value: ${value:,}",
                      f"- Rates: {company['companyName']} standard rate card, discounted by {discount}%",
                      "- Invoicing: monthly in arrears for approved time",
                      f"- Payment terms: net {terms} days"]
        else:
            plan = MILESTONES[engagement_id]
            amounts = [Decimal(value) * Decimal(share) / 100 for _, _, _, share, _ in plan]
            amounts[-1] += value - sum(amounts)
            lines += [f"- Fixed fee: ${value:,}", "- Invoicing: on acceptance of each milestone below",
                      f"- Payment terms: net {terms} days", "", "| Milestone | Planned date | Amount |",
                      "|---|---|---:|"]
            for (code, name, planned, _, accepted), amount in zip(plan, amounts):
                if amount != amount.to_integral_value():
                    raise ValueError(f"{engagement_id} {code} is not a whole-dollar amount")
                milestone_id = f"MS-{engagement_id[-3:]}-{code}"
                milestone_rows.append(dict(milestoneId=milestone_id, engagementId=engagement_id, name=name,
                                           plannedDate=planned, amountUsd=str(int(amount)),
                                           status="achieved" if accepted else "pending", achievedDate=accepted or ""))
                if accepted:
                    issued = calendar.shift(date.fromisoformat(accepted), MILESTONE_INVOICE_LAG)
                    invoice("milestone", issued, amount, milestone=milestone_id)
                lines.append(f"| {name} | {planned} | ${int(amount):,} |")
        if environment == "client":
            lines.append("- Working environment: the client provides the accounts and devices used for delivery work")
        else:
            lines.append(f"- Working environment: {company['companyName']} provides the accounts and devices used for delivery work")
        sows[f"sows/{engagement_id}.md"] = "\n" + "\n".join(lines) + "\n"
    invoices.sort(key=lambda i: (i["issueDate"], i["engagementId"], i["milestoneId"]))
    for n, row in enumerate(invoices, start=1):
        row.update(invoiceId=f"INV-{n:04d}")
    invoices = [dict(invoiceId=row.pop("invoiceId"), **row) for row in invoices]

    # Systems, owners and costs.
    catalog = []
    for row in tables["systems.csv"]:
        catalog.append((dict(row), BASELINE_TERMS[row["name"]]))
    for n, (name, dept, title, purpose, terms) in enumerate(NEW_SYSTEMS, start=len(catalog) + 1):
        owners = [p["employeeId"] for p in employees if (p["departmentId"], p["jobTitle"]) == (dept, title)]
        if len(owners) != 1:
            raise ValueError(f"{name} needs exactly one {title} in {dept}")
        catalog.append((dict(systemId=f"SYS-{n:03d}", name=name, ownerDepartmentId=dept, ownerEmployeeId=owners[0],
                             purpose=purpose), terms))
    system_ids = {row["name"]: row["systemId"] for row, _ in catalog}

    # Access: current staff get exactly what the policy grants. Orphaned leavers keep theirs.
    def matches(person, applies, value):
        dept = person["departmentId"]
        return {
            "all": True, "department": dept == value, "specialty": person["specialty"] == value,
            "department_kind": departments[dept]["kind"] == value,
            "practice_level": dept in practice_ids and person["jobLevel"] == value,
            "engagement": person["employeeId"] in active and active[person["employeeId"]]["engagementId"] == value,
            "workstream": person["employeeId"] in active and active[person["employeeId"]]["workstreamId"] == value,
        }[applies]

    holders = [p for p in employees if employed(p)] + [p for p in leavers if p["employeeId"] in ORPHANED]
    recent = sorted((d for d in (as_of - timedelta(days=n) for n in range(10)) if calendar.working(d)), reverse=True)[:4]

    def days_ago(person, system, low, high):
        day = calendar.on_or_before(as_of - timedelta(days=low + stable("seen", person, system) % (high - low + 1)))
        return day

    access = []
    needs = {(n[0], n[1], n[2]) for n in ENGAGEMENT_NEEDS}
    for row, terms in catalog:
        name = row["name"]
        granted = [p for p in holders if any(matches(p, *rule) for rule in ACCESS_POLICY[name])]
        chosen = set()
        if name in ACTIVE_USERS:
            # Planted low use: people whose engagement needs the tool first, then a stable pick.
            current = [p for p in granted if employed(p) and p["staffingStatus"] != "training_or_leave"]
            def needed(p):
                a = active.get(p["employeeId"])
                return a and any((a["engagementId"], ws, name) in needs for ws in ("", a["workstreamId"]))
            ranked = sorted(current, key=lambda p: (not needed(p), p["departmentId"] != "SALES" or name != "Marketing video meetings",
                                                    stable("user", name, p["employeeId"])))
            chosen = {p["employeeId"] for p in ranked[:ACTIVE_USERS[name]]}
        for p in sorted(granted, key=lambda p: p["employeeId"]):
            pid = p["employeeId"]
            if not employed(p):
                last_day = date.fromisoformat(p["employmentEnd"]) - timedelta(days=1)
                seen = calendar.on_or_before(last_day - timedelta(days=stable("seen", pid, name) % 5))
            elif p["staffingStatus"] == "training_or_leave":
                seen = calendar.on_or_before(as_of - timedelta(days=25 + stable("leave", pid) % 115))
            elif name == "Industry research subscription":
                low, high = RESEARCH_LAST_USED
                seen = calendar.on_or_before(low + timedelta(days=stable("seen", pid, name) % ((high - low).days + 1)))
            elif name in ACTIVE_USERS and pid not in chosen:
                seen = calendar.on_or_before(as_of - timedelta(days=100 + stable("seen", pid, name) % 380))
            elif name in USAGE and not (name == "Remote access" and p["officeId"] == "OFF-REM"):
                seen = days_ago(pid, name, *USAGE[name])
            else:
                seen = recent[stable("seen", pid, name) % len(recent)]
            hired = date.fromisoformat(p["employmentStart"])
            if seen < hired:
                seen = None if name in ACTIVE_USERS or name == "Industry research subscription" else min(as_of, max(hired, seen))
            access.append(dict(employeeId=pid, systemId=row["systemId"], lastActiveDate=seen.isoformat() if seen else ""))

    tunnel = system_ids["Remote access"]
    own_sign_in = {system_ids[n] for n in SEPARATE_SIGN_IN}
    latest = {}
    for a in access:
        if a["systemId"] not in own_sign_in | {tunnel} and a["lastActiveDate"]:
            latest[a["employeeId"]] = max(latest.get(a["employeeId"], ""), a["lastActiveDate"])
    for a in access:
        if a["systemId"] == tunnel and people[a["employeeId"]]["officeId"] == "OFF-REM":
            a["lastActiveDate"] = max(a["lastActiveDate"], latest.get(a["employeeId"], ""))

    seats_held = Counter(a["systemId"] for a in access if employed(people[a["employeeId"]]))
    systems = []
    for row, (vendor, capability, tier, pricing, price, seats, renewal, notice) in catalog:
        if pricing == "per_user" and seats is None:
            seats = math.ceil(seats_held[row["systemId"]] * 1.04 / 5) * 5
        cost = price * seats if pricing != "flat" else price
        cancel_by = ""
        if renewal:
            cancel_by = calendar.on_or_before(date.fromisoformat(renewal) - timedelta(days=notice)).isoformat()
        systems.append(dict(row, vendor=vendor, capability=capability, tier=str(tier), pricingModel=pricing,
                            annualCostUsd=str(cost), seatsPurchased="" if pricing == "flat" else str(seats),
                            renewalDate=renewal, noticeDays="" if notice is None else str(notice),
                            cancelByDate=cancel_by))

    dependencies = [dict(systemId=row["systemId"], dependsOnSystemId=system_ids["Identity and access"], effect="stops",
                         note="Users sign in with firm credentials.")
                    for row, _ in catalog if row["name"] not in SEPARATE_SIGN_IN | {"Identity and access", "Device management"}]
    dependencies += [dict(systemId=system_ids[a], dependsOnSystemId=system_ids[b], effect=effect, note=note)
                     for a, b, effect, note in DEPENDENCIES]
    dependencies.sort(key=lambda d: (d["systemId"], d["dependsOnSystemId"]))

    policy = [dict(systemId=system_ids[name], appliesTo=applies, value=value)
              for name, rules in ACCESS_POLICY.items() for applies, value in rules]
    policy.sort(key=lambda r: r["systemId"])
    engagement_systems = [dict(engagementId=e, workstreamId=w, systemId=system_ids[s], effect=effect, reason=reason)
                          for e, w, s, effect, reason in ENGAGEMENT_NEEDS]

    staff = sorted(employees + leavers, key=lambda p: p["employeeId"])
    release = dict(tables)
    release.update({
        "employees.csv": staff,
        "engagements.csv": list(engagements.values()),
        "assignments.csv": sorted(assignments, key=lambda a: a["assignmentId"]),
        "systems.csv": systems,
        "offices.csv": [dict(officeId=o, name=n, kind=k, city=c) for o, n, k, c in OFFICES],
        "holidays.csv": [dict(date=d.isoformat(), name=n) for d, n in sorted(calendar.holidays.items())],
        "rate_card.csv": [dict(jobLevel=level, billRateUsd="" if bill is None else str(bill), costRateUsd=str(cost))
                          for level, (bill, cost) in RATE_CARD.items()],
        "billing_milestones.csv": milestone_rows,
        "invoices.csv": invoices,
        "system_dependencies.csv": dependencies,
        "access_policy.csv": policy,
        "system_access.csv": access,
        "engagement_systems.csv": engagement_systems,
    })
    texts = {path: text + sows[path] if path in sows else text for path, text in documents.items()}
    return release, texts
