"""Synthetic Alden People directory and job assignments."""

from collections import defaultdict
from datetime import date, timedelta
from itertools import cycle
from math import ceil


# Headcount, department head, and roles that carry distinct responsibilities.
DEPARTMENTS = {
    "consulting": ("Business Consulting", 310, 3, [
        ("Business analysis", "Business Analyst", "Elicit process requirements and reconcile client observations with operating data."),
        ("Operations advisory", "Operations Consultant", "Design operating procedures with client teams and pilot improvement measures."),
        ("Change management", "Change Consultant", "Map stakeholder impacts and prepare client adoption plans."),
        ("Engagement management", "Engagement Consultant", "Track client scope, milestones and decisions against the engagement plan.")]),
    "technology": ("Technology Delivery", 285, 36, [
        ("Implementation consulting", "Implementation Consultant", "Configure client platforms and verify changes with client product owners."),
        ("Software engineering", "Software Engineer", "Deliver and test integrations in client environments."),
        ("Data engineering", "Data Engineer", "Build and reconcile client migration pipelines."),
        ("Quality engineering", "Quality Analyst", "Translate client acceptance criteria into release checks.")]),
    "operations": ("Client Operations & Support", 135, 66, [
        ("Client support", "Client Support Specialist", "Triage client incidents and confirm service restoration."),
        ("Service operations", "Service Analyst", "Review customer service trends and coordinate escalations."),
        ("Client success", "Client Success Consultant", "Run client service reviews and follow through on action items.")]),
    "training": ("Client Training & Enablement", 65, 91, [
        ("Learning design", "Instructional Designer", "Design and assess role-based learning paths for client rollouts."),
        ("Facilitation", "Client Trainer", "Lead client workshops and evaluate learner progress."),
        ("Learning operations", "Learning Coordinator", "Schedule cohorts and reconcile learner completion records.")]),
    "sales": ("Sales & Account Management", 75, 86, [
        ("Account management", "Account Manager", "Own client account plans and qualify follow-on work."),
        ("Business development", "Business Development Consultant", "Qualify opportunities and confirm sponsors and projected fees."),
        ("Sales operations", "Sales Operations Analyst", "Reconcile forecast stages and signed opportunity handoffs.")]),
    "it": ("Internal IT & Security", 45, 1, [
        ("Workplace technology", "IT Service Analyst", "Resolve employee device requests and document the handover."),
        ("Identity administration", "Identity Engineer", "Provision and review workforce access groups for internal applications."),
        ("Information security", "Security Analyst", "Investigate access anomalies and coordinate internal control reviews."),
        ("Enterprise systems", "Collaboration Engineer", "Maintain firm-wide calendars, meeting services and employee communications.")]),
    "finance": ("Finance, Legal & Procurement", 40, 2, [
        ("Client accounting", "Billing Accountant", "Reconcile approved billable hours to posted client invoices."),
        ("Legal services", "Commercial Counsel", "Review statements of work and approve contract amendments."),
        ("Procurement", "Procurement Specialist", "Coordinate supplier evaluations and track notice deadlines.")]),
    "hr": ("People & HR", 35, 161, [
        ("People operations", "HR Operations Specialist", "Process approved hires and maintain employee records."),
        ("Talent acquisition", "Talent Partner", "Coordinate candidate interviews and approved offer handoffs."),
        ("Employee development", "Learning Partner", "Maintain new-hire curricula and verify onboarding completions.")]),
}

EXECUTIVES = [
    ("Chief Executive Officer", "Reports to the board and directs the firm's strategy and operating plan."),
    ("Chief Operating Officer", "Oversees consulting delivery, training and operating performance."),
    ("Chief Financial Officer", "Oversees finance, legal and procurement and reports financial performance to the board."),
    ("Chief Technology Officer", "Oversees client technology delivery and the firm's internal technology services."),
    ("Chief People Officer", "Sets workforce policy and directs talent development and hiring."),
    ("Chief Revenue Officer", "Owns revenue planning and directs sales and account management."),
    ("Chief of Staff", "Coordinates executive decisions and follows up on strategic initiatives."),
    ("Board Secretary", "Maintains board meeting records and circulates approved resolutions."),
    ("Executive Assistant", "Coordinates the executive calendar and arranges regional leadership meetings."),
    ("Strategy Analyst", "Tracks operating indicators and prepares executive decision briefs."),
]
OFFICES = ("Philadelphia HQ", "Boston", "Raleigh", "Pittsburgh", "Richmond")
FIRST = """Amara Anika Avery Beatrice Camila Cedric Dalia Darius Elena Esme Gabriel Hana Helena Isaac
Isabel Janelle Joaquin Jordan Kavya Kenji Leila Leon Luca Malcolm Marina Mateo Mina Miriam Nikhil Nolan
Noor Olivia Oscar Petra Quinn Rafael Renata Riley Rowan Samira Sasha Selina Simon Talia Theo Vera Yasmin""".split()
LAST = """Abbott Aguilar Alvarez Anand Archer Barker Bowen Brooks Campbell Chandra Chen Clarke Coleman
Costa Dalton Davis Desai Duarte Flores Franco Garcia Grant Haddad Hart Hayes Hughes Ibarra Ito Jordan
Keller Kim King Laurent Leung Lin Lopez Malik Martin Meyer Morgan Nguyen Novak Okafor Ortiz Patel Perry
Porter Rahman Reed Rivera Rossi Santos Shah Singh Silva Soto Stewart Tan Tran Turner Wallace Walsh Ward
Warren Weaver Wright Yamamoto Young Zhou""".split()


def pid(number):
    return f"P{number:03d}"


def build_people(historical):
    known_names = {row["id"]: row["displayName"] for row in historical}
    teams = defaultdict(list)
    # Keep the two original service owners and the historical client training cohort.
    for key, numbers in {"it": [1], "finance": [2], "consulting": range(3, 36),
                         "technology": range(36, 66), "operations": range(66, 86),
                         "sales": range(86, 91), "training": range(91, 151),
                         "hr": [161]}.items():
        teams[key].extend(numbers)
    teams["technology"].append(1000)
    rotation = cycle(DEPARTMENTS)
    for number in range(162, 1000):
        department = next(rotation)
        while len(teams[department]) == DEPARTMENTS[department][1]:
            department = next(rotation)
        teams[department].append(number)

    people = []

    def person(number, department, manager, family, title, duty, office):
        name = known_names.get(pid(number))
        if not name:
            # A coprime stride permutes the name table without global random state.
            name_index = (number - 151) * 257 % (len(FIRST) * len(LAST))
            name = f"{FIRST[name_index % len(FIRST)]} {LAST[name_index // len(FIRST)]}"
        if number in (681, 682):
            # Two people share a display name, as can happen in an employee directory.
            name = "Jordan Brooks"
        elif number == 1000:
            name = "Mara Chen"
        start = date(2014, 1, 6) + timedelta(weeks=(number * 13) % 535)
        return dict(id=pid(number), displayName=name, departmentId=f"dept:{department}",
                    managerId=pid(manager) if manager else "", office=office, jobFamily=family,
                    jobTitle=title, responsibility=duty,
                    startDate="2027-03-15" if number == 1000 else start.isoformat(), status="active")

    for i, (title, duty) in enumerate(EXECUTIVES):
        manager = None if i == 0 else (157 if i >= 7 else 151)
        people.append(person(151+i, "executive", manager, "Executive leadership" if i < 6 else "Executive operations",
                             title, duty, OFFICES[0]))

    sponsors = {"consulting": 152, "technology": 154, "operations": 152, "training": 152,
                "sales": 156, "it": 154, "finance": 153, "hr": 155}
    head_titles = {"consulting": "Managing Director, Consulting", "technology": "Director of Technology Delivery",
                   "operations": "Director of Client Services", "training": "Director of Client Learning",
                   "sales": "Director of Sales", "it": "Director of Internal IT",
                   "finance": "Finance and Commercial Director", "hr": "Director of People Operations"}
    head_duties = {"consulting": "Owns Cairn staffing and FolioBridge delivery standards. Leads ENG-042 and approves project time.",
                   "technology": "Owns Tern Delivery and oversees client implementation and release quality.",
                   "operations": "Manages client support coverage and owns escalation to delivery teams.",
                   "training": "Owns Client Academy and identifies Meet hosts for instructor-led programs.",
                   "sales": "Owns Westhaven CRM and transfers won engagements to delivery leadership.",
                   "it": "Owns internal identity, workplace collaboration and employee service management.",
                   "finance": "Owns billing and contract management and approves commercial terms.",
                   "hr": "Owns Alden People and the employee onboarding curriculum in Client Academy."}
    for dept, (label, count, director, roles) in DEPARTMENTS.items():
        others = sorted(n for n in teams[dept] if n != director)
        managers = others[:ceil(count/11)]
        regional = managers[:ceil(len(managers)/7)] if len(managers) > 9 else []
        supervisors = managers[len(regional):]
        people.append(person(director, dept, sponsors[dept], "Department leadership", head_titles[dept],
                             head_duties[dept], OFFICES[0]))
        for i, n in enumerate(regional):
            people.append(person(n, dept, director, "Practice leadership", f"Practice Lead, {label}",
                                 f"Review staffing and quality across {label.lower()} teams.", OFFICES[1+i%4]))
        for i, n in enumerate(supervisors):
            family = roles[i % len(roles)][0]
            office = OFFICES[i % len(OFFICES)]
            people.append(person(n, dept, regional[i%len(regional)] if regional else director, family,
                                 f"{family.title()} Manager",
                                 f"Coach the {family.lower()} team in {office} and review its work.", office))
        for i, n in enumerate(others[len(managers):]):
            team = i % len(supervisors)
            family, title, duty = roles[team % len(roles)]
            if n == 1000:
                team = 0
                family, title, duty = roles[0]
                duty = "Configure the Northmill intake workflow and verify client acceptance on ENG-042."
            people.append(person(n, dept, supervisors[team], family, title, duty, OFFICES[team%len(OFFICES)]))
    return sorted(people, key=lambda p: int(p["id"][1:]))
