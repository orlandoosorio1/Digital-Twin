"""Individual system exports for a new hire and a disputed client invoice."""

from collections import defaultdict


FIELDS = "id title status personId applicationId projectCode occurredOn detail minutes rateCents amountCents".split()
SOW = """Northmill Distribution and the firm signed SOW NM-042 on February 15, 2027.
For project ENG-042, implementation consulting delivered from March 1 through June 30,
2027 is billable in actual approved minutes at USD 180.00 per hour. Thirty-minute
rounding and draft time are excluded. This schedule governs the intake workflow rollout.

- id: rate:standard
- status: signed
- projectCode: ENG-042
- currency: USD
- rateCents: 18000
- signedOn: 2027-02-15
- validFrom: 2027-03-01
- validTo: 2027-07-01"""


def workflow_sources(people):
    groups = defaultdict(list)

    def practitioner(family, title):
        return next(p["id"] for p in people if p["jobFamily"] == family and p["jobTitle"] == title)

    hr = practitioner("People operations", "HR Operations Specialist")
    technician = practitioner("Workplace technology", "IT Service Analyst")
    provisioner = practitioner("Identity administration", "Identity Engineer")
    accountant = practitioner("Client accounting", "Billing Accountant")
    lawyer = practitioner("Legal services", "Commercial Counsel")

    def record(register, app, key, title, status, person, day, detail, project="", minutes="", rate="", amount=""):
        groups[register].append(dict(zip(FIELDS, (key, title, status, person, "app:"+app, project,
                                                  day, detail, minutes, rate, amount), strict=True)))

    record("hires", "people", "hire:1000", "Approved implementation consultant hire", "approved", "P1000",
           "2027-03-08", "People Operations approved Mara Chen to join Technology Delivery on March 15.")
    record("tickets", "service-desk", "ticket:laptop", "Prepare consultant laptop", "resolved", "P1000",
           "2027-03-15", "Workplace Technology delivered an encrypted laptop to Mara and recorded the handover.")
    record("access-events", "identity", "access:delivery", "Provision delivery project access", "granted", "P1000",
           "2027-03-15", "Identity Administration added Mara to the Tern contributor group for client implementation.")
    record("schedules", "workspace", "schedule:induction", "First-week induction schedule", "sent", "P1000",
           "2027-03-15", "People Operations sent the schedule for foundational learning and the live induction.")
    record("learning", "academy", "learning:assigned", "Consultant foundations assigned", "assigned", "P1000",
           "2027-03-15", "People & HR assigned the consultant foundations learning path before the live workshop.")
    record("learning", "academy", "learning:completed", "Consultant foundations completed", "completed", "P1000",
           "2027-03-17", "Mara completed the assigned course and passed its case assessment.")
    record("schedules", "workspace", "invitation:induction", "Invitation to live induction", "invited", "P1000",
           "2027-03-16", "The calendar invitation linked Mara to Priya Ellis's March 18 Meridian Meet room.")
    record("sessions", "meet", "session:induction", "Live consultant induction", "held", "P091", "2027-03-18",
           "Priya Ellis hosted the live consulting standards workshop with her named-host seat.", minutes=60)
    record("sessions", "meet", "attendance:induction", "Consultant attendance register", "attended", "P1000",
           "2027-03-18", "Mara joined the induction as an attendee. The attendance export records 54 minutes.", minutes=54)

    project = "ENG-042"
    record("opportunities", "crm", "opportunity:won", "Northmill intake modernization", "won", "P086", "2027-02-15",
           "Northmill Distribution's operations director sponsored implementation of the new intake workflow.", project)
    record("rates", "contracts", "rate:standard", "Northmill implementation rate", "signed", lawyer, "2027-02-15",
           "Signed SOW NM-042 section 1 sets the billable implementation rate and effective service period.",
           project, rate=18000)
    record("rates", "contracts", "rate:other", "Separate Northmill advisory rate", "draft", lawyer, "2027-03-26",
           "Unexecuted advisory proposal for ENG-081. Its rate does not govern implementation under ENG-042.",
           "ENG-081", rate=21500)
    record("projects", "engagements", "project:eng-042", "Northmill intake rollout", "active", "P003",
           "2027-03-01", "The engagement lead coordinates Business Consulting and Technology Delivery against NM-042.", project)
    record("time", "engagements", "time:approved", "Intake configuration and test", "approved", "P1000",
           "2027-03-24", "Mara recorded 7 hours 30 minutes of chargeable client configuration. The engagement lead approved the entry.", project, minutes=450)
    record("time", "engagements", "time:pending", "Additional handover notes", "submitted", "P1000", "2027-03-25",
           "Thirty minutes awaiting engagement lead review. Billing has no approval to charge this time.", project, minutes=30)
    record("invoices", "financials", "invoice:disputed", "Disputed Northmill invoice line 03", "disputed", accountant,
           "2027-03-31", "Northmill questioned the eight hours posted to March invoice NM-3103 for the March 24 intake work.",
           project, minutes=480, rate=18000, amount=144000)

    pairs = [
        ("hire:1000", "ticket:laptop", "REQUESTED_EQUIPMENT"),
        ("hire:1000", "access:delivery", "AUTHORIZED_ACCESS"),
        ("access:delivery", "grant:P1000:delivery:contributor", "GRANTED"),
        ("hire:1000", "schedule:induction", "SCHEDULED"),
        ("schedule:induction", "learning:assigned", "ASSIGNED_LEARNING"),
        ("learning:assigned", "learning:completed", "COMPLETED_BY"),
        ("schedule:induction", "invitation:induction", "INVITED"),
        ("invitation:induction", "attendance:induction", "ATTENDED"),
        ("attendance:induction", "session:induction", "ATTENDED_SESSION"),
        ("session:induction", "host:S091", "HOSTED_WITH"),
        ("hire:1000", hr, "RECORDED_BY"),
        ("ticket:laptop", technician, "RESOLVED_BY"),
        ("access:delivery", provisioner, "PROVISIONED_BY"),
        ("invoice:disputed", "time:approved", "BILLS_TIME"),
        ("invoice:disputed", "rate:standard", "PRICED_UNDER"),
        ("time:approved", "project:eng-042", "CHARGED_TO"),
        ("time:approved", "P003", "APPROVED_BY"),
        ("project:eng-042", "opportunity:won", "ORIGINATED_FROM"),
        ("project:eng-042", "rate:standard", "GOVERNED_BY"),
        ("project:eng-042", "P003", "STAFFED_BY"),
        ("project:eng-042", "P1000", "STAFFED_BY"),
    ]
    groups["record-links"] = [dict(id=f"link:{i:03d}", fromId=start, toId=end, relationship=rel)
                              for i, (start, end, rel) in enumerate(pairs, 1)]
    return groups
