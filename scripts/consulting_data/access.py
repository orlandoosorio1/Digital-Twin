"""Application inventory, dependencies and approved workforce access profiles."""

APPLICATIONS = [
    ("academy", "Client Academy", "Ledger Learning", "Learning management", "Assign learning paths, deliver client training and record completions.", "P091", "Employee learners, client trainers and People & HR onboarding content owners"),
    ("meet", "Meridian Meet", "Meridian Cloud", "Conferencing", "Run client workshops and live onboarding sessions with licensed named hosts.", "P001", "Employee attendees and designated named hosts identified by training leads"),
    ("workspace", "Meridian Workspace", "Meridian Cloud", "Employee communications", "Coordinate work through mail, calendars and project channels.", "P001", "All employees and internal collaboration administrators"),
    ("people", "Alden People", "Alden Systems", "Human resources", "Maintain hire approvals, reporting lines, employment status and home departments.", "P161", "Employees using self-service and authorized People & HR administrators"),
    ("crm", "Westhaven CRM", "Westhaven", "Customer relationship management", "Record accounts, opportunity scope, sponsors and won-work handoffs.", "P086", "Sales and account management"),
    ("engagements", "Cairn Engagements", "Cairn Software", "Professional services automation", "Staff client work, issue project codes and approve billable time against budget.", "P003", "Client delivery teams, engagement leads and billing accountants"),
    ("financials", "Dunley Financials", "Dunley", "Accounting and billing", "Post invoices from approved time and contractual rates and reconcile client balances.", "P002", "Billing accountants and the finance controller"),
    ("contracts", "Pactwell Contracts", "Pactwell", "Contract management", "Retain signed agreements, track effective rates and manage renewal notice periods.", "P002", "Commercial counsel, procurement and billing reviewers"),
    ("folio", "FolioBridge", "FolioBridge", "Document management", "Version client deliverables and approve the documents released to client teams.", "P003", "Engagement contributors and delivery leads"),
    ("delivery", "Tern Delivery", "Tern Systems", "Software delivery tracking", "Trace client implementation work, defects and release acceptance.", "P036", "Technology Delivery engineers and client support liaisons"),
    ("service-desk", "Fieldstone Service Desk", "Fieldstone", "Service management", "Track employee incidents, laptop requests and onboarding handoffs.", "P001", "Employee requesters and Internal IT service agents"),
    ("identity", "Northgate Identity", "Northgate", "Identity management", "Provide workforce single sign-on and record group access grants and reviews.", "P001", "Employees authenticating and authorized identity administrators"),
]

DEPENDENCIES = [
    ("academy", "meet", "A trainer leads the live session in a licensed Meet room."),
    ("workspace", "meet", "The employee calendar invitation supplies the live meeting link."),
    ("service-desk", "people", "An approved hire triggers equipment preparation."),
    ("identity", "people", "Approved employment and job information authorize workforce groups."),
    ("workspace", "identity", "New starters use workforce single sign-on to open their schedule."),
    ("academy", "identity", "New hires authenticate before completing assigned learning."),
    ("engagements", "crm", "A won opportunity supplies the client, sponsor and agreed delivery scope."),
    ("engagements", "contracts", "Engagement setup retains the signed statement of work and project billing terms."),
    ("financials", "engagements", "Invoice preparation uses approved time against the client project code."),
    ("financials", "contracts", "The signed statement of work determines the effective billing rate."),
    ("folio", "engagements", "Approved working papers are filed against the staffed engagement."),
    ("delivery", "engagements", "The implementation team codes client release work to its staffed project."),
]


def access_for(person):
    dept = person["departmentId"].removeprefix("dept:")
    family = person["jobFamily"]
    who = person["id"]
    yield "workspace", "employee", "Use the employee mailbox, team chat and shared calendar."
    yield "meet", "attendee", "Join a meeting when invited by its host."
    yield "academy", "learner", "Complete assigned onboarding and employee training."
    yield "identity", "sso-user", "Sign in to approved employee applications."
    yield "people", "self-service", "Review personal employment details and submit updates."
    yield "service-desk", "requester", "Request equipment or report an internal service issue."
    if int(who[1:]) <= 150:
        yield "meet", "named-host", "Lead scheduled sessions under an individually mapped Meridian Meet host seat."
    if dept in {"consulting", "technology", "operations", "training"}:
        yield "engagements", "time-reporter", "Record time against assigned client project codes."
        yield "folio", "contributor", "Maintain versioned working papers for assigned engagements."
    if dept in {"consulting", "technology"} and ("Manager" in person["jobTitle"] or who in {"P003", "P036"}):
        yield "engagements", "time-approver", "Review team time against the engagement's budget and approved scope."
        yield "folio", "release-approver", "Approve client-facing deliverables for release."
    if dept == "technology":
        yield "delivery", "contributor", "Track and test client implementation changes on the delivery board."
    if dept == "operations" and family == "Client support":
        yield "delivery", "issue-reporter", "Link escalated client issues to the delivery team's release."
    if dept == "sales":
        yield "crm", "account-manager", "Maintain opportunity scope, sponsor and projected fees for client accounts."
    if dept == "training":
        yield "academy", "trainer", "Facilitate client learning and review assigned cohort completions."
    if dept == "hr":
        if family == "People operations" or who == "P161":
            yield "people", "hr-administrator", "Approve and maintain workforce records under the People Operations remit."
        if family == "Employee development" or who == "P161":
            yield "academy", "onboarding-content-owner", "Own induction curricula and review completion evidence."
    if dept == "it":
        if family == "Workplace technology" or who == "P001":
            yield "service-desk", "service-agent", "Fulfill and close employee equipment and service requests."
        if family == "Identity administration" or who == "P001":
            yield "identity", "identity-administrator", "Provision approved employee group memberships and review changes."
        if family == "Enterprise systems" or who == "P001":
            yield "workspace", "service-administrator", "Administer the firm's communication and calendar services."
    if dept == "finance":
        if family == "Client accounting" or who == "P002":
            yield "financials", "invoice-poster", "Post invoices after reconciling approved time with signed rates."
            yield "contracts", "billing-reader", "Verify signed rate schedules for invoice preparation."
            yield "engagements", "billing-reader", "Reconcile approved time with posted invoice lines."
        if family in {"Legal services", "Procurement"} or who == "P002":
            yield "contracts", "contract-steward", "Maintain signed agreements and action renewal notice dates."
