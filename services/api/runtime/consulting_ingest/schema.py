"""Consulting source formats and the closed graph vocabulary used by the seed."""

from .. import models


REGISTERS = {
    "hires": "people", "tickets": "service-desk", "access-events": "identity",
    "schedules": "workspace", "learning": "academy", "sessions": "meet",
    "opportunities": "crm", "projects": "engagements", "time": "engagements",
    "invoices": "financials", "rates": "contracts",
}
BUSINESS_COLUMNS = "id title status personId applicationId projectCode occurredOn detail minutes rateCents amountCents"
CSV_COLUMNS = {
    "doc:departments": "id name",
    "doc:people": "id displayName departmentId managerId office jobFamily jobTitle responsibility startDate status",
    "doc:applications": "id name vendor kind purpose ownerId typicalUsers",
    "doc:grants": "id personId applicationId role reason validFrom validTo",
    "doc:host-seats": "id personId applicationId historicalSeatId historicalPersonId historicalDataset",
    "doc:dependencies": "id consumerId providerId purpose",
    "doc:record-links": "id fromId toId relationship",
    **{f"doc:{register}": BUSINESS_COLUMNS for register in REGISTERS},
}
DATES = models.DATES | {"startDate", "occurredOn"}
INTEGERS = models.INTEGERS | {"minutes", "rateCents", "amountCents"}
REQUIRED = {
    "Dataset": "alias manifestSha256 asOf schemaVersion",
    "Department": "name", "Person": "displayName office jobFamily jobTitle responsibility startDate status",
    "Application": "vendor kind name purpose typicalUsers",
    "AccessGrant": "role reason validFrom",
    "HostSeat": "historicalSeatId historicalPersonId historicalDataset",
    "Dependency": "purpose", "BusinessRecord": "register title status occurredOn detail",
    "RecordLink": "relationship",
    "Evidence": models.REQUIRED["Evidence"], "SourceDocument": models.REQUIRED["SourceDocument"],
}
RULES = {
    ("Person", "MEMBER_OF", "Department"): ("1", "*"),
    ("Person", "REPORTS_TO", "Person"): ("?", "*"),
    ("Application", "OWNED_BY", "Person"): ("1", "*"),
    ("AccessGrant", "HELD_BY", "Person"): ("1", "*"),
    ("AccessGrant", "FOR_APP", "Application"): ("1", "*"),
    ("HostSeat", "HELD_BY", "Person"): ("1", "*"),
    ("HostSeat", "FOR_APP", "Application"): ("1", "*"),
    ("Application", "CONSUMES", "Dependency"): ("*", "1"),
    ("Dependency", "PROVIDER", "Application"): ("1", "*"),
    ("BusinessRecord", "IN_APPLICATION", "Application"): ("1", "*"),
    ("BusinessRecord", "INVOLVES", "Person"): ("?", "*"),
    ("RecordLink", "FROM_RECORD", "BusinessRecord"): ("1", "*"),
    ("Evidence", "IN_DOCUMENT", "SourceDocument"): ("1", "*"),
}
for target in ("BusinessRecord", "AccessGrant", "HostSeat", "Person"):
    RULES["RecordLink", "TO_RECORD", target] = ("1", "*")
for label in REQUIRED.keys() - {"Evidence", "SourceDocument", "Dataset"}:
    RULES[label, "SUPPORTED_BY", "Evidence"] = ("+", "*")
