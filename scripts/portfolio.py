"""Design inputs for the seven synthetic client engagements at December close.

The plan counts people. It does not estimate hours, fees, or utilization.
Employee identities and assignment periods are supplied by the staffing generator.
"""

from datetime import date, timedelta


PRACTICES = ("TECH", "FINADV", "OPS", "LEGAL", "CHANGE", "DATA")
# Approved practice contributions before named employees are selected.
STAFFING_PLAN = {
    "ENG-001": (95, 55, 30, 0, 27, 23),
    "ENG-002": (76, 0, 53, 0, 34, 22),
    "ENG-003": (17, 48, 19, 53, 0, 13),
    "ENG-004": (0, 28, 0, 0, 0, 0),
    "ENG-005": (0, 0, 0, 24, 0, 0),
    "ENG-006": (18, 0, 0, 0, 0, 0),
    "ENG-007": (0, 0, 0, 0, 15, 0),
}

# A stream's first specialty is preferred. Alternatives cover closely related
# work within the same practice. The two program leaders count inside the
# lead practice's planned complement and are assigned at engagement level.
def stream(code, name, department, seats, specialties, role, purpose):
    return {
        "code": code, "name": name, "departmentId": department, "seats": seats,
        "specialties": specialties, "role": role, "purpose": purpose,
    }


PROGRAMS = (
    {
        "id": "ENG-001", "code": "HAR-BRANCH", "name": "Branch systems consolidation",
        "client": "Harlan Industrial Supply Co.", "industry": "Industrial distribution",
        "sponsor": ("Marion Delaney", "Chief Operating Officer"), "lead": "TECH",
        "commercialBasis": "Time and materials for approved branch-wave delivery work.",
        "signed": "2026-02-20", "start": "2026-03-02", "end": "2027-11-01",
        "scope": "Move 80 branches onto a shared order, inventory and finance platform following two distributor acquisitions. Warehouse machinery and supplier pricing remain under local control.",
        "outputs": ("Configured branch platform, order interfaces and a reconciled opening ledger.",
                    "Two regional deployment plans, branch acceptance scripts and training materials."),
        "accept": "Regional branch managers confirm order entry and stock posting, the controller approves the ledger tie-out, and the sponsor releases each cutover wave.",
        "statusDate": "2026-12-18", "progress": (18, 80, "branches live"),
        "position": "18 of 80 branches are live. East and Central regional rollout teams are preparing the next wave.",
        "next": "East and Central rollout leads present their January wave readiness packs.",
        "nextDate": "2027-01-15",
        "streams": [
            stream("ERP", "Branch platform configuration", "TECH", 30, ["Enterprise applications"],
                   "Branch application configuration specialist", "Set up branch ordering, inventory posting and location defaults for both acquired distributors."),
            stream("INT", "Order and inventory interfaces", "TECH", 28, ["Integration engineering"],
                   "Order interface engineer", "Connect the ordering and inventory feeds and support cutover replay."),
            stream("TEST", "Branch acceptance testing", "TECH", 20, ["Quality engineering", "Enterprise applications"],
                   "Branch acceptance tester", "Run order-to-post acceptance scripts with branches awaiting cutover."),
            stream("DEP", "Deployment environments", "TECH", 17, ["Enterprise applications", "Integration engineering"],
                   "Deployment configuration specialist", "Prepare tenant settings and deployment packages for the two regional teams."),
            stream("LED", "Ledger reconciliation", "FINADV", 21, ["Reconciliation"],
                   "Ledger reconciliation consultant", "Match converted opening balances to branch trial balances."),
            stream("CTL", "Posting controls", "FINADV", 22, ["Financial controls"],
                   "Posting controls reviewer", "Test cutover approvals, exception handling and posting authority."),
            stream("MAR", "Branch margin mapping", "FINADV", 12, ["Management accounting", "Reconciliation"],
                   "Margin mapping consultant", "Align margin categories and cost mappings from the two acquired businesses."),
            stream("EAST", "East regional rollout", "OPS", 15, ["Field operations", "Operational readiness"],
                   "East branch rollout coordinator", "Schedule the next eastern branches and clear local operational blockers."),
            stream("CENT", "Central regional rollout", "OPS", 15, ["Operational readiness", "Field operations"],
                   "Central branch rollout coordinator", "Run branch readiness reviews and coordinate the central wave cutovers."),
            stream("TRN", "Branch user training", "CHANGE", 13, ["Learning design", "Change adoption"],
                   "Branch training consultant", "Rehearse branch tasks and equip local trainers for the next wave."),
            stream("ADP", "Branch adoption", "CHANGE", 14, ["Change adoption", "Learning design"],
                   "Branch adoption consultant", "Collect feedback from live branches and coach local managers through handover."),
            stream("MAP", "Product and customer migration", "DATA", 14, ["Data migration"],
                   "Master data migration consultant", "Map acquired product and customer records into the shared platform."),
            stream("VAL", "Converted data quality", "DATA", 9, ["Data quality", "Data migration"],
                   "Conversion validation analyst", "Isolate duplicate items and reconcile post-load control totals."),
        ],
    },
    {
        "id": "ENG-002", "code": "AFS-FIELD", "name": "Field service platform rollout",
        "client": "Allegheny Field Services Group", "industry": "Utility field contracting",
        "sponsor": ("Warren Belisle", "Vice President, Field Operations"), "lead": "OPS",
        "commercialBasis": "Fixed fee by operating-company rollout wave, subject to documented acceptance.",
        "signed": "2026-04-17", "start": "2026-05-04", "end": "2027-09-01",
        "scope": "Replace dispatch and work-order tools at 12 operating companies with a shared scheduling and mobile platform. The client retains responsibility for dispatch decisions and field safety.",
        "outputs": ("Configured dispatch and mobile workflows with migrated service territories and open orders.",
                    "Offline synchronization tests, dispatcher training and a company rollout checklist."),
        "accept": "Each operating company demonstrates that a crew can receive, update and close a work order after losing and regaining connectivity, and its dispatch manager signs off.",
        "statusDate": "2026-12-22", "progress": (4, 12, "operating companies live"),
        "position": "Four of 12 operating companies are live. Offline work-order updates are being reconciled before the winter rollout continues.",
        "next": "Field crews repeat the low-connectivity test before the sponsor releases the next operating companies.",
        "nextDate": "2027-01-12",
        "streams": [
            stream("MOB", "Dispatch and mobile configuration", "TECH", 29, ["Enterprise applications", "Integration engineering"],
                   "Field platform configuration specialist", "Configure dispatcher screens, mobile forms and status transitions."),
            stream("SYNC", "Offline work-order synchronization", "TECH", 26, ["Integration engineering"],
                   "Mobile synchronization engineer", "Reconcile queued updates and duplicate messages after devices reconnect."),
            stream("TEST", "Field validation", "TECH", 21, ["Quality engineering"],
                   "Field validation tester", "Reproduce winter-route offline failures with crew devices and verify the fixes."),
            stream("PROC", "Dispatch workflow design", "OPS", 19, ["Process design", "Field operations"],
                   "Dispatch workflow consultant", "Standardize release, dispatch, completion and exception handoffs."),
            stream("FIELD", "Operating company rollout", "OPS", 18, ["Field operations", "Operational readiness"],
                   "Field rollout coordinator", "Sequence site launches and confirm local operating coverage."),
            stream("RDY", "Winter release readiness", "OPS", 16, ["Operational readiness", "Process design"],
                   "Release readiness consultant", "Collect evidence from field tests and prepare the go-live decision."),
            stream("ADP", "Crew adoption", "CHANGE", 18, ["Change adoption", "Learning design"],
                   "Crew adoption consultant", "Help supervisors bring crews onto the new mobile workflow."),
            stream("TRN", "Dispatcher learning", "CHANGE", 16, ["Learning design", "Change adoption"],
                   "Dispatcher training consultant", "Train dispatchers on queue changes and offline exceptions."),
            stream("LOAD", "Service territory conversion", "DATA", 12, ["Data migration"],
                   "Field data migration consultant", "Convert territories, crews and outstanding work orders."),
            stream("AUD", "Work-order data assurance", "DATA", 10, ["Data quality", "Data migration"],
                   "Work-order quality analyst", "Check each converted order and reconcile test discrepancies with field operations."),
        ],
    },
    {
        "id": "ENG-003", "code": "FHB-LOAN", "name": "Commercial loan integration",
        "client": "Fairmont Harbor Bancshares", "industry": "Commercial banking",
        "sponsor": ("Celina Arnett", "Head of Commercial Lending Operations"), "lead": "FINADV",
        "commercialBasis": "Time and materials for approved portfolio conversion and exception-review work.",
        "signed": "2026-06-19", "start": "2026-07-06", "end": "2027-06-01",
        "scope": "Prepare acquired commercial loan portfolios for conversion to the bank's servicing system. The bank retains credit decisions, interpretation of disputed provisions and final conversion authority.",
        "outputs": ("Loan balance tie-outs, exception files and a servicing-field conversion map.",
                    "A records handover and decision pack for the bank's conversion committee."),
        "accept": "The bank signs off the reconciled balances and resolves or accepts documented exceptions before authorizing each conversion.",
        "statusDate": "2026-12-21", "progress": ("", "", ""),
        "position": "The first commercial loan portfolio is reconciled. The bank is reviewing exceptions before authorizing conversion.",
        "next": "Bank conversion committee reviews outstanding exceptions and decides whether to release the first portfolio.",
        "nextDate": "2027-01-20",
        "streams": [
            stream("INT", "Servicing interfaces", "TECH", 17, ["Integration engineering", "Enterprise applications"],
                   "Servicing integration engineer", "Map servicing events and validate the conversion interface with the bank."),
            stream("BAL", "Loan balance reconciliation", "FINADV", 25, ["Reconciliation", "Management accounting"],
                   "Loan reconciliation consultant", "Tie principal, accrued interest and fees to the servicing ledger."),
            stream("CTL", "Conversion controls", "FINADV", 23, ["Financial controls", "Reconciliation"],
                   "Conversion controls consultant", "Prepare sign-off evidence, control totals and exception tolerances."),
            stream("OPS", "Servicing handover", "OPS", 19, ["Process design", "Operational readiness"],
                   "Servicing handover consultant", "Design the servicing handoffs and assemble the bank decision pack."),
            stream("FILE", "Loan document exceptions", "LEGAL", 30, ["Document review", "Contract operations"],
                   "Loan file reviewer", "Match executed instruments to loan files and flag missing documentation."),
            stream("TERM", "Terms and amendments", "LEGAL", 23, ["Contract operations", "Document review"],
                   "Loan terms analyst", "Index amendments and route inconsistent provisions to the bank's counsel."),
            stream("DQ", "Servicing data quality", "DATA", 13, ["Data quality", "Data migration"],
                   "Servicing data quality analyst", "Check field-level mapping exceptions and trace reconciliation differences to source records."),
        ],
    },
    {
        "id": "ENG-004", "code": "DAL-COST", "name": "Plant cost accounting reset",
        "client": "Dalton Paper & Packaging", "industry": "Paper and packaging manufacturing",
        "sponsor": ("Helen Bouchard", "Group Controller"), "lead": "FINADV",
        "commercialBasis": "Fixed fee for the six-plant costing and reconciliation package.",
        "signed": "2026-09-04", "start": "2026-09-21", "end": "2027-02-13",
        "scope": "Reset standard costs for six plants and validate their inventory valuations against the year-end count.",
        "outputs": ("Plant cost models and documented material and overhead assumptions.",
                    "A reconciliation pack with a plant controller sign-off for each site."),
        "accept": "The group controller accepts all six reconciliations after plant controllers verify count adjustments and standard costs.",
        "statusDate": "2026-12-30", "progress": (4, 6, "plants signed off"),
        "position": "Four of six plants have signed off. Two are completing year-end inventory counts.",
        "next": "The final two controllers submit their count adjustments and sign-off packs.",
        "nextDate": "2027-01-15",
        "streams": [
            stream("COST", "Plant standard costing", "FINADV", 28, ["Management accounting", "Reconciliation", "Financial controls"],
                   "Plant costing consultant", "Rebuild standard costs and trace inventory valuation differences to plant counts."),
        ],
    },
    {
        "id": "ENG-005", "code": "MOR-LEASE", "name": "Lease-file review",
        "client": "Morrow Equipment Leasing", "industry": "Equipment leasing",
        "sponsor": ("Silas Mercado", "Vice President, Servicing Operations"), "lead": "LEGAL",
        "commercialBasis": "Time and materials for approved lease abstraction and exception review.",
        "signed": "2026-10-02", "start": "2026-10-19", "end": "2027-03-27",
        "scope": "Prepare lease files for a new servicing platform by capturing notice periods, renewal terms and amendment completeness. Client counsel interprets ambiguous provisions.",
        "outputs": ("A verified lease-term register with source-file references.",
                    "An exception queue distinguishing missing amendments from questions for client counsel."),
        "accept": "Servicing operations accepts the indexed files after its sample checks, with each outstanding interpretation assigned to client counsel.",
        "statusDate": "2026-12-18", "progress": ("", "", ""),
        "position": "Lease-file review is underway. Ambiguous provisions are routed to the client's counsel.",
        "next": "Servicing operations samples the next batch and client counsel reviews the ambiguous terms queue.",
        "nextDate": "2027-01-14",
        "streams": [
            stream("REV", "Lease abstraction and exceptions", "LEGAL", 24, ["Contract operations", "Document review"],
                   "Lease-file reviewer", "Record renewal terms and notice dates, flag missing amendments and refer ambiguity to client counsel."),
        ],
    },
    {
        "id": "ENG-006", "code": "NOR-FLEET", "name": "Fleet maintenance integration",
        "client": "Northline Refrigerated Transport", "industry": "Cold-chain transport",
        "sponsor": ("Calvin Moretti", "Director of Fleet Maintenance"), "lead": "TECH",
        "commercialBasis": "Fixed fee for delivery and acceptance of the three depot interfaces.",
        "signed": "2026-10-09", "start": "2026-10-26", "end": "2027-03-06",
        "scope": "Connect maintenance work orders and parts inventory across three depots. A parts issue must update inventory exactly once when a mechanic closes the job.",
        "outputs": ("Work-order and parts posting interfaces with replay controls.",
                    "Depot test packs and a handover guide for maintenance supervisors."),
        "accept": "Each depot confirms that a completed maintenance job posts the correct parts movement, including after a replay.",
        "statusDate": "2026-12-21", "progress": (1, 3, "depots live"),
        "position": "One of three depots is live. The other two are in integration testing.",
        "next": "The two remaining depot supervisors witness parts posting and replay tests.",
        "nextDate": "2027-01-19",
        "streams": [
            stream("FLEET", "Depot interface delivery", "TECH", 18, ["Integration engineering", "Quality engineering", "Enterprise applications"],
                   "Depot integration specialist", "Configure, test and reconcile work-order and parts messages at the three depots."),
        ],
    },
    {
        "id": "ENG-007", "code": "BEL-SHIFT", "name": "Distribution supervisor training",
        "client": "Bellford Home & Hardware", "industry": "Hardware retail and distribution",
        "sponsor": ("Joyce Elwell", "Director of Distribution Operations"), "lead": "CHANGE",
        "commercialBasis": "Fixed fee for the training materials, pilot and trainer handover.",
        "signed": "2026-10-30", "start": "2026-11-16", "end": "2027-02-27",
        "scope": "Introduce a common shift-handover process for day and night supervisors at the client's distribution centers.",
        "outputs": ("A trainer guide, shift-handover exercises and a supervisor observation checklist.",
                    "A trainer handover and a schedule covering both shifts."),
        "accept": "Client trainers independently run day and night sessions and demonstrate the agreed shift handover.",
        "statusDate": "2026-12-17", "progress": ("", "", ""),
        "position": "The pilot is complete. Trainers are preparing the January sessions for day and night supervisors.",
        "next": "Client trainers and consulting facilitators deliver the first January day and night sessions.",
        "nextDate": "2027-01-11",
        "streams": [
            stream("TRN", "Supervisor learning and rollout", "CHANGE", 15, ["Learning design", "Change adoption"],
                   "Supervisor learning consultant", "Adapt the exercises after the pilot and prepare trainers for the January sessions."),
        ],
    },
)


def statement_of_work(program, sponsor_name, company_name):
    last_day = date.fromisoformat(program["end"]) - timedelta(days=1)
    outputs = "\n".join(f"- {deliverable}" for deliverable in program["outputs"])
    return (
        f"# {program['client']} — {program['name']}\n\n"
        "Synthetic statement of work for the fictional consulting firm.\n\n"
        f"Consulting firm {company_name}  \n"
        f"Engagement {program['id']} · {program['code']}  \n"
        f"Agreement date {program['signed']}  \n"
        f"Delivery period {program['start']} through {last_day.isoformat()}  \n"
        f"Client sponsor {sponsor_name}, {program['sponsor'][1]}\n\n"
        f"## Scope\n\n{program['scope']}\n\n"
        f"## Deliverables\n\n{outputs}\n\n"
        f"## Acceptance\n\n{program['accept']}\n\n"
        f"## Commercial basis\n\n{program['commercialBasis']}\n"
    )


def build_portfolio(company_name="Alderwick Consulting Group"):
    clients, sponsors, engagements, workstreams, matrix = [], [], [], [], []
    documents = {}
    for program in PROGRAMS:
        engagement_id = program["id"]
        number = engagement_id.removeprefix("ENG-")
        client_id, sponsor_id = f"CLI-{number}", f"SPN-{number}"
        sponsor_name, sponsor_title = program["sponsor"]
        clients.append(dict(clientId=client_id, name=program["client"], industry=program["industry"]))
        sponsors.append(dict(sponsorId=sponsor_id, clientId=client_id, displayName=sponsor_name, jobTitle=sponsor_title))
        path = f"sows/{engagement_id}.md"
        documents[path] = statement_of_work(program, sponsor_name, company_name)
        complete, total, unit = program["progress"]
        engagements.append(dict(
            engagementId=engagement_id, engagementCode=program["code"], name=program["name"],
            clientId=client_id, sponsorId=sponsor_id, leadDepartmentId=program["lead"],
            startDate=program["start"], endDate=program["end"], sowPath=path,
            scope=program["scope"], statusDate=program["statusDate"], decemberPosition=program["position"],
            unitsComplete=complete, unitsInScope=total, progressUnit=unit,
            nextMilestone=program["next"], nextMilestoneDate=program["nextDate"],
        ))
        stream_counts = dict.fromkeys(PRACTICES, 0)
        for definition in program["streams"]:
            details = definition.copy()
            code = details.pop("code")
            workstreams.append(dict(workstreamId=f"WS-{number}-{code}", engagementId=engagement_id, **details))
            stream_counts[details["departmentId"]] += details["seats"]
        for practice, count in zip(PRACTICES, STAFFING_PLAN[engagement_id], strict=True):
            if stream_counts[practice] != count:
                raise ValueError(f"Workstream seats disagree with the plan for {engagement_id} / {practice}")
            matrix.append(dict(engagementId=engagement_id, departmentId=practice, plannedCount=count))
    return clients, sponsors, engagements, workstreams, matrix, documents
