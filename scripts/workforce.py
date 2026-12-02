"""Build the December workforce, its permanent line organisation and system ownership."""

from datetime import date, timedelta
from hashlib import sha256


# Each specialty has a staff weight and the titles for its manager, senior,
# experienced individual contributor, and entry-level individual contributor.
PRACTICES = {
    "TECH": ("Technology Consulting", "Technology", [
        ("Enterprise applications", 40, "Enterprise Applications Manager", "Senior ERP Consultant", "ERP Implementation Consultant", "Enterprise Applications Analyst"),
        ("Integration engineering", 35, "Integration Engineering Manager", "Senior Integration Engineer", "Integration Engineer", "Integration Analyst"),
        ("Quality engineering", 25, "Quality Engineering Manager", "Senior Quality Engineer", "Quality Engineer", "Test Analyst"),
    ]),
    "FINADV": ("Finance & Accounting Advisory", "Finance Advisory", [
        ("Management accounting", 33, "Management Accounting Manager", "Senior Cost Accounting Consultant", "Management Accounting Consultant", "Cost Accounting Analyst"),
        ("Financial controls", 33, "Financial Controls Manager", "Senior Controls Consultant", "Financial Controls Consultant", "Controls Analyst"),
        ("Reconciliation", 34, "Reconciliation Manager", "Senior Reconciliation Consultant", "Reconciliation Consultant", "Reconciliation Analyst"),
    ]),
    "OPS": ("Strategy & Operations", "Operations Advisory", [
        ("Process design", 34, "Process Design Manager", "Senior Process Consultant", "Process Design Consultant", "Process Analyst"),
        ("Field operations", 33, "Field Operations Advisory Manager", "Senior Operations Consultant", "Field Operations Consultant", "Operations Analyst"),
        ("Operational readiness", 33, "Operational Readiness Manager", "Senior Readiness Consultant", "Operational Readiness Consultant", "Readiness Analyst"),
    ]),
    "LEGAL": ("Legal Operations & Regulatory Advisory", "Legal Operations", [
        ("Contract operations", 50, "Contract Operations Manager", "Senior Contract Operations Consultant", "Contract Operations Consultant", "Contract Operations Analyst"),
        ("Document review", 50, "Document Review Manager", "Senior Document Review Consultant", "Document Review Specialist", "Document Review Analyst"),
    ]),
    "CHANGE": ("People & Change Consulting", "People and Change", [
        ("Learning design", 50, "Learning Design Manager", "Senior Instructional Designer", "Instructional Designer", "Learning Analyst"),
        ("Change adoption", 50, "Change Adoption Manager", "Senior Change Consultant", "Change Adoption Consultant", "Change Analyst"),
    ]),
    "DATA": ("Data & Analytics", "Data and Analytics", [
        ("Data migration", 47, "Data Migration Manager", "Senior Data Engineer", "Data Migration Engineer", "Data Migration Analyst"),
        ("Data quality", 53, "Data Quality Manager", "Senior Data Quality Consultant", "Data Quality Consultant", "Data Quality Analyst"),
    ]),
}

# The team manager's title identifies the accountable job for systems it owns.
INTERNAL = {
    "SALES": ("Sales, Marketing & Client Accounts", "Commercial Director", [
        ("Client accounts", "Client Accounts Manager", "Client Account Executive"),
        ("Proposals", "Proposals Manager", "Proposal Specialist"),
        ("Marketing", "Marketing Manager", "Marketing Specialist"),
        ("Business development", "Business Development Manager", "Business Development Representative"),
        ("Sales operations", "Sales Operations Manager", "Sales Operations Analyst"),
        ("Account development", "Account Development Manager", "Account Development Specialist"),
    ]),
    "RESOURCE": ("Resource Management & Delivery Operations", "Director of Delivery Operations", [
        ("Resource planning", "Resource Planning Manager", "Resource Planner"),
        ("Delivery analytics", "Delivery Analytics Manager", "Delivery Reporting Analyst"),
        ("Engagement operations", "Engagement Operations Manager", "Engagement Operations Specialist"),
        ("Capacity planning", "Capacity Planning Manager", "Capacity Planning Analyst"),
    ]),
    "HR": ("People & Talent", "People Director", [
        ("People systems", "People Systems Manager", "HR Systems Analyst"),
        ("Recruitment", "Talent Acquisition Manager", "Recruiter"),
        ("Employee relations", "Employee Relations Manager", "Employee Relations Specialist"),
        ("Talent development", "Talent Development Manager", "Talent Development Specialist"),
    ]),
    "FIN": ("Finance & Accounting", "Financial Controller", [
        ("Project accounting", "Project Accounting Manager", "Project Accountant"),
        ("Procurement", "Procurement Manager", "Procurement Specialist"),
        ("Billing and collections", "Billing Operations Manager", "Billing Specialist"),
        ("General accounting", "Accounting Operations Manager", "Financial Accountant"),
    ]),
    "IT": ("Internal Technology & Security", "Director of Internal Technology", [
        ("Identity services", "Identity and Access Manager", "Identity Engineer"),
        ("Collaboration services", "Collaboration Services Manager", "Collaboration Engineer"),
        ("Service desk", "Service Desk Manager", "Service Desk Analyst"),
        ("Software assets", "Software Asset Manager", "Software Asset Analyst"),
        ("Endpoint security", "Endpoint Security Manager", "Endpoint Security Engineer"),
    ]),
    "RISK": ("General Counsel, Risk & Independence", "General Counsel", [
        ("Information governance", "Information Governance Manager", "Records Governance Specialist"),
        ("Client acceptance", "Independence and Risk Manager", "Client Acceptance Analyst"),
        ("Commercial contracts", "Commercial Legal Manager", "Commercial Counsel"),
    ]),
}

# The manager's index references a preceding executive office position.
EXECUTIVES = [
    ("Managing Partner", "executive", None),
    ("Chief Operating Officer", "executive", 0),
    ("Chief Financial Officer", "executive", 0),
    ("Managing Partner, Delivery Practices", "partner", 0),
    ("Managing Partner, Advisory Practices", "partner", 0),
    ("Chief Growth Officer", "executive", 0),
    ("Chief of Staff", "director", 0),
    ("Director of Corporate Services", "director", 1),
    ("Executive Operations Manager", "manager", 6),
    ("Workplace Coordinator", "professional", 7),
    ("Executive Assistant", "professional", 8),
    ("Executive Assistant", "professional", 8),
    ("Board Liaison", "senior", 6),
    ("Strategic Planning Manager", "manager", 2),
    ("Corporate Planning Analyst", "associate", 13),
]
SPONSORS = {
    "TECH": 3, "OPS": 3, "DATA": 3,
    "FINADV": 4, "CHANGE": 4, "LEGAL": 4,
    "SALES": 5, "RESOURCE": 1, "HR": 1, "FIN": 2, "IT": 1, "RISK": 0,
}

SYSTEMS = [
    ("HR directory", "HR", "People Systems Manager", "Maintains employee identities, employment periods and permanent reporting lines."),
    ("Identity and access", "IT", "Identity and Access Manager", "Manages workforce sign-in and the lifecycle of application access."),
    ("Email and calendar", "IT", "Collaboration Services Manager", "Routes firm email and maintains employee calendars and meeting invitations."),
    ("Document management", "RISK", "Information Governance Manager", "Controls versions, retention and publication of client documents and firm policies."),
    ("Engagement and staffing", "RESOURCE", "Resource Planning Manager", "Maintains engagement records, workstreams and consultant staffing decisions."),
    ("Time and expense", "FIN", "Project Accounting Manager", "Collects and approves project time entries and reimbursable expenses."),
    ("Chargeability reporting", "RESOURCE", "Delivery Analytics Manager", "Publishes management reports from approved time and working calendars."),
    ("Finance and billing", "FIN", "Financial Controller", "Maintains the ledger, issues client invoices and tracks receivables."),
    ("IT service desk", "IT", "Service Desk Manager", "Routes employee support requests and records service incident ownership."),
    ("Procurement and vendors", "FIN", "Procurement Manager", "Tracks suppliers, purchase orders, software commitments and renewal dates."),
    ("License management", "IT", "Software Asset Manager", "Reconciles purchased entitlements with assigned seats and recorded use."),
    ("Legal research platform", "LEGAL", "Director of Legal Research and Review", "Provides reference material for legal operations and document review teams."),
]


def weighted_split(total, weights):
    """Allocate whole people with deterministic largest-remainder rounding."""
    denominator = sum(weights)
    quantities = [total * weight // denominator for weight in weights]
    remainder_order = sorted(range(len(weights)), key=lambda i: -(total * weights[i] % denominator))
    for i in remainder_order[:total - sum(quantities)]:
        quantities[i] += 1
    return quantities


def split_evenly(total, groups):
    quotient, remainder = divmod(total, groups)
    return [quotient + (i < remainder) for i in range(groups)]


def employment_start(employee_id, level):
    # Firm tenure is distinct from prior experience, including lateral hires.
    bounds = {
        "executive": (2007, 2016), "partner": (2008, 2018), "director": (2011, 2021),
        "manager": (2013, 2022), "senior": (2016, 2025), "consultant": (2018, 2026),
        "associate": (2023, 2026), "professional": (2018, 2026),
    }
    first, last = bounds[level]
    lower, upper = date(first, 1, 1), date(last, 12, 28)
    key = sha256(f"firm-start/{employee_id}".encode()).digest()
    day = lower + timedelta(days=int.from_bytes(key[:4], "big") % ((upper - lower).days + 1))
    if day.weekday() >= 5:
        day += timedelta(days=7 - day.weekday())
    return day.isoformat()


def build_workforce(company, identities):
    """Return department, employee and system rows. Identities have permanent IDs."""
    if len(identities) != company["employeeCount"]:
        raise ValueError("Employee identity count differs from the approved company headcount")
    for field in ("employeeId", "displayName"):
        keys = {row[field].strip().casefold() for row in identities}
        if len(keys) != len(identities) or "" in keys:
            raise ValueError(f"Duplicate or empty {field} in identity register")
    ordered = sorted(identities, key=lambda row: sha256(("org/" + row["employeeId"]).encode()).digest())
    employees, departments = [], []
    seats = iter(ordered)

    def hire(dept, manager_id, title, level, specialty):
        person = next(seats)
        employee_id = person["employeeId"]
        employees.append(dict(employeeId=employee_id, displayName=person["displayName"], departmentId=dept,
                              managerId=manager_id, jobTitle=title, jobLevel=level, specialty=specialty,
                              employmentStart=employment_start(employee_id, level), employmentEnd=""))
        return employee_id

    def department(code, name, kind, head):
        departments.append(dict(departmentId=code, name=name, kind=kind, headEmployeeId=head))

    targets = company["departments"]
    executive_name = "Executive Office & Corporate Operations"
    if targets["internalDepartments"][executive_name] != len(EXECUTIVES):
        raise ValueError("Executive posts differ from the approved Executive Office headcount")
    executives = []
    for title, level, manager in EXECUTIVES:
        boss = "" if manager is None else executives[manager]
        executives.append(hire("EXEC", boss, title, level, "Corporate operations"))
    department("EXEC", executive_name, "internal", executives[0])

    for code, (name, short, teams) in PRACTICES.items():
        count = targets["clientFacingPractices"][name]
        head = hire(code, executives[SPONSORS[code]], f"{short} Practice Partner", "partner", teams[0][0])
        department(code, name, "practice", head)
        partners = [head]
        for i in range(2 if count >= 200 else 1):
            specialty = teams[i + 1][0]
            partners.append(hire(code, head, f"Client Partner, {short}", "partner", specialty))
        specialty_sizes = weighted_split(count - len(partners), [team[1] for team in teams])
        director_number = 0
        for team, size in zip(teams, specialty_sizes):
            specialty, _, manager_title, senior_title, consultant_title, associate_title = team
            # A director oversees several line managers. A large specialty can
            # have multiple directors so reporting spans do not grow with headcount.
            director_count = (size + 59) // 60
            for n, director_size in enumerate(split_evenly(size, director_count)):
                director_title = f"Director, {specialty.title()}"
                if code == "LEGAL" and specialty == "Document review" and n == 0:
                    director_title = "Director of Legal Research and Review"
                director = hire(code, partners[director_number % len(partners)], director_title, "director", specialty)
                director_number += 1
                manager_count = (director_size - 1 + 9) // 10
                for pod_size in split_evenly(director_size - 1, manager_count):
                    manager = hire(code, director, manager_title, "manager", specialty)
                    for i in range(pod_size - 1):
                        level, title = ("consultant", consultant_title)
                        if i < 2:
                            level, title = ("senior", senior_title)
                        elif i == pod_size - 2:
                            level, title = ("associate", associate_title)
                        hire(code, manager, title, level, specialty)

    for code, (name, head_title, teams) in INTERNAL.items():
        count = targets["internalDepartments"][name]
        head = hire(code, executives[SPONSORS[code]], head_title, "director", name)
        department(code, name, "internal", head)
        for (specialty, manager_title, contributor_title), size in zip(teams, split_evenly(count - 1, len(teams))):
            manager = hire(code, head, manager_title, "manager", specialty)
            for i in range(size - 1):
                senior = i == 0
                title = f"Senior {contributor_title}" if senior else contributor_title
                hire(code, manager, title, "senior" if senior else "professional", specialty)

    if len(employees) != len(ordered):
        raise ValueError("Department allocations do not exhaust the identity register")
    if [definition[0] for definition in SYSTEMS] != company["systems"]:
        raise ValueError("System ownership definitions differ from the approved catalog")
    systems = []
    for i, (name, code, title, purpose) in enumerate(SYSTEMS, start=1):
        owners = [p["employeeId"] for p in employees if (p["departmentId"], p["jobTitle"]) == (code, title)]
        if len(owners) != 1:
            raise ValueError(f"{name} needs exactly one designated {title} in {code}")
        systems.append(dict(systemId=f"SYS-{i:03d}", name=name, ownerDepartmentId=code,
                            ownerEmployeeId=owners[0], purpose=purpose))
    return departments, sorted(employees, key=lambda p: p["employeeId"]), systems
