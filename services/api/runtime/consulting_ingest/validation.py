"""Integrity checks for workforce membership, entitlements and business-record joins."""

from collections import defaultdict
from datetime import date
import re

from ..models import fail
from .schema import REGISTERS


def active(props, on):
    return props["validFrom"] <= on < props.get("validTo", date.max)


def validate_firm(by_id, by_label, outgoing, incoming):
    def target(identifier, rel):
        return outgoing[identifier, rel][0]

    def participant(record):
        return outgoing[record.id, "INVOLVES"]

    as_of = by_label["Dataset"][0].properties["asOf"]
    for evidence in by_label["Evidence"]:
        doc_id = target(evidence.id, "IN_DOCUMENT")
        if evidence.id != f"ev:{doc_id.removeprefix('doc:')}:{evidence.properties['locator']}":
            fail(evidence.id, "document and evidence locator disagree")
    # Validate every row's own register and key, including rows referenced by links.
    registers = {"Person": "people", "Department": "departments", "Application": "applications",
                 "HostSeat": "host-seats", "AccessGrant": "grants", "Dependency": "dependencies",
                 "RecordLink": "record-links"}
    for label in (*registers, "BusinessRecord"):
        for node in by_label[label]:
            register = registers.get(label) or node.properties["register"]
            anchors = outgoing[node.id, "SUPPORTED_BY"]
            expected = f"ev:{register}:{node.id}"
            if expected not in anchors or any(a != expected and not (
                    register == "rates" and target(a, "IN_DOCUMENT") == "doc:sow") for a in anchors):
                fail(node.id, "record does not match its source register and row")

    managers = {n.id: target(n.id, "REPORTS_TO") for n in by_label["Person"]
                if outgoing[n.id, "REPORTS_TO"]}
    roots = [n for n in by_label["Person"] if n.id not in managers]
    if len(roots) != 1 or "board" not in roots[0].properties["responsibility"].lower():
        fail("people", "one chief executive must report to the board")
    connected = {roots[0].id}
    for person in by_label["Person"]:
        if person.properties["startDate"] > as_of or person.properties["status"].lower() != "active":
            fail(person.id, "employee is outside the active workforce")
        visited = set()
        current = person.id
        while current not in connected:
            if current in visited:
                fail(person.id, "cyclic reporting line")
            visited.add(current)
            current = managers[current]
        connected.update(visited)

    grants = defaultdict(list)
    for grant in by_label["AccessGrant"]:
        holder = target(grant.id, "HELD_BY")
        app = target(grant.id, "FOR_APP")
        grants[holder, app, grant.properties["role"]].append(grant.properties)
    for key, intervals in grants.items():
        intervals.sort(key=lambda p: p["validFrom"])
        for earlier, later in zip(intervals, intervals[1:]):
            if earlier.get("validTo", date.max) > later["validFrom"]:
                fail(key, "overlapping grants for the same role")

    hosts = set()
    seats = set()
    datasets = set()
    for seat in by_label["HostSeat"]:
        holder = target(seat.id, "HELD_BY")
        props = seat.properties
        if (target(seat.id, "FOR_APP") != "app:meet" or props["historicalPersonId"] != holder
                or holder in hosts or props["historicalSeatId"] in seats
                or not re.fullmatch("[a-f0-9]{64}", props["historicalDataset"])
                or not any(active(g, as_of) for g in grants[holder, "app:meet", "named-host"])):
            fail(seat.id, "invalid historical host assignment or named-host grant")
        hosts.add(holder)
        seats.add(props["historicalSeatId"])
        datasets.add(props["historicalDataset"])
    permitted = {p for (p, app, role), ranges in grants.items() if app == "app:meet"
                 and role == "named-host" and any(active(g, as_of) for g in ranges)}
    if hosts != permitted or len(datasets) != 1:
        fail("host-seats", "named-host grants must match one historical seat register")

    for dep in by_label["Dependency"]:
        if incoming[dep.id, "CONSUMES"][0] == target(dep.id, "PROVIDER"):
            fail(dep.id, "self dependency")
    for row in by_label["BusinessRecord"]:
        register = row.properties["register"]
        if target(row.id, "IN_APPLICATION") != f"app:{REGISTERS.get(register)}":
            fail(row.id, "record's application does not own this register")
        if row.properties["occurredOn"] > as_of:
            fail(row.id, "record occurs after the snapshot")

    claims = defaultdict(list)
    for link in by_label["RecordLink"]:
        source = by_id[target(link.id, "FROM_RECORD")]
        dest = by_id[target(link.id, "TO_RECORD")]
        verb = link.properties["relationship"]
        _check_link(link, source, dest, verb, participant, target, grants)
        destinations = claims[source.id, verb]
        if dest.id in destinations:
            fail(link.id, "duplicate record link")
        destinations.append(dest.id)

    for invoice in (n for n in by_label["BusinessRecord"] if n.properties["register"] == "invoices"):
        times = claims[invoice.id, "BILLS_TIME"]
        rates = claims[invoice.id, "PRICED_UNDER"]
        if not times or len(rates) != 1:
            fail(invoice.id, "invoice line must cite approved time and one signed rate")
        rate = by_id[rates[0]].properties
        for time in times:
            projects = claims[time, "CHARGED_TO"]
            if (len(projects) != 1 or len(claims[time, "APPROVED_BY"]) != 1
                    or rates[0] not in claims[projects[0], "GOVERNED_BY"]
                    or not claims[projects[0], "ORIGINATED_FROM"]
                    or not active(rate, by_id[time].properties["occurredOn"])):
                fail(invoice.id, "time, project approval or signed rate does not cover the billed service")


# Validate the typed reach of each source assertion before writing a RecordLink.
LINK_TYPES = {
    "REQUESTED_EQUIPMENT": ("hires", "tickets"), "AUTHORIZED_ACCESS": ("hires", "access-events"),
    "GRANTED": ("access-events", "AccessGrant"), "SCHEDULED": ("hires", "schedules"),
    "ASSIGNED_LEARNING": ("schedules", "learning"), "COMPLETED_BY": ("learning", "learning"),
    "INVITED": ("schedules", "schedules"), "ATTENDED": ("schedules", "sessions"),
    "ATTENDED_SESSION": ("sessions", "sessions"), "HOSTED_WITH": ("sessions", "HostSeat"),
    "BILLS_TIME": ("invoices", "time"), "PRICED_UNDER": ("invoices", "rates"),
    "CHARGED_TO": ("time", "projects"), "APPROVED_BY": ("time", "Person"),
    "ORIGINATED_FROM": ("projects", "opportunities"), "GOVERNED_BY": ("projects", "rates"),
    "STAFFED_BY": ("projects", "Person"), "RESOLVED_BY": ("tickets", "Person"),
    "RECORDED_BY": ("hires", "Person"), "PROVISIONED_BY": ("access-events", "Person"),
}
SAME_EMPLOYEE = {"REQUESTED_EQUIPMENT", "AUTHORIZED_ACCESS", "SCHEDULED", "ASSIGNED_LEARNING",
                 "COMPLETED_BY", "INVITED", "ATTENDED"}

# A register can contain several events for the same person. The relationship
# identifies which stage each endpoint records. A non-event target has no stage.
ONBOARDING_STATUSES = {
    "REQUESTED_EQUIPMENT": ("approved", "resolved"),
    "AUTHORIZED_ACCESS": ("approved", "granted"),
    "SCHEDULED": ("approved", "sent"),
    "ASSIGNED_LEARNING": ("sent", "assigned"),
    "COMPLETED_BY": ("assigned", "completed"),
    "INVITED": ("sent", "invited"),
    "ATTENDED": ("invited", "attended"),
    "ATTENDED_SESSION": ("attended", "held"),
    "GRANTED": ("granted", None),
    "HOSTED_WITH": ("held", None),
    "RECORDED_BY": ("approved", None),
    "RESOLVED_BY": ("resolved", None),
    "PROVISIONED_BY": ("granted", None),
}


def _check_link(link, source, dest, verb, participant, target, grants):
    origin, end = source.properties, dest.properties
    pair = (origin["register"], end.get("register", dest.label))
    if LINK_TYPES.get(verb) != pair or source.id == dest.id:
        fail(link.id, f"invalid endpoints for {verb}: {pair}")
    if verb in ONBOARDING_STATUSES:
        source_status, target_status = ONBOARDING_STATUSES[verb]
        if origin["status"] != source_status or (target_status and end["status"] != target_status):
            fail(link.id, f"invalid event status for {verb}: {source.id} -> {dest.id}")
    if verb in SAME_EMPLOYEE:
        if not participant(source) or participant(source) != participant(dest):
            fail(link.id, "onboarding records identify different employees")
        if origin["occurredOn"] > end["occurredOn"]:
            fail(link.id, "onboarding event precedes its prerequisite")
    if verb == "ATTENDED_SESSION" and (origin["occurredOn"] != end["occurredOn"] or not origin.get("minutes")
            or origin["minutes"] > end.get("minutes", 0) or participant(source) == participant(dest)):
        fail(link.id, "attendance and hosted session disagree")
    if verb in {"BILLS_TIME", "PRICED_UNDER", "CHARGED_TO", "ORIGINATED_FROM", "GOVERNED_BY"}:
        if not origin.get("projectCode") or origin["projectCode"] != end.get("projectCode"):
            fail(link.id, "business records identify different projects")
    if verb == "BILLS_TIME" and (end["status"].lower() != "approved" or not end.get("minutes")):
        fail(link.id, "billed time must be approved and positive")
    if verb in {"PRICED_UNDER", "GOVERNED_BY"} and "signedOn" not in end:
        fail(link.id, "rate lacks a signed governing clause")
    if verb == "ORIGINATED_FROM" and end["status"].lower() != "won":
        fail(link.id, "engagement lacks a won opportunity")
    actor_roles = {"APPROVED_BY": ("engagements", "time-approver"),
                   "RECORDED_BY": ("people", "hr-administrator"),
                   "RESOLVED_BY": ("service-desk", "service-agent"),
                   "PROVISIONED_BY": ("identity", "identity-administrator")}
    if verb in actor_roles:
        application, role = actor_roles[verb]
        if not any(active(g, origin["occurredOn"]) for g in grants[dest.id, f"app:{application}", role]):
            fail(link.id, "actor lacks authorization on the record date")
    if verb in {"GRANTED", "HOSTED_WITH"} and participant(source) != [target(dest.id, "HELD_BY")]:
        fail(link.id, "access or host seat held by a different person")
    if verb == "GRANTED" and not active(end, origin["occurredOn"]):
        fail(link.id, "granted access is outside its valid dates")
