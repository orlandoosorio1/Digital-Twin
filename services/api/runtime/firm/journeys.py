"""Follow directed source assertions from the selected hire or invoice."""

from collections import defaultdict
from fastapi import HTTPException

from .portfolio import anchors, firm_date


ROOTS = {"onboarding": "hire:1000", "billing": "invoice:disputed"}

STEPS = f"""
    UNWIND $ids AS id
    MATCH (b:BusinessRecord {{ds:$ds,id:id}})-[:IN_APPLICATION]->(a:Application {{ds:$ds}})
    OPTIONAL MATCH (b)-[:INVOLVES]->(p:Person {{ds:$ds}})
    RETURN b.id AS id,b.title AS title,b.register AS sourceRegister,b.status AS status,b.detail AS detail,
           toString(b.occurredOn) AS occurredOn,a {{.id,.name}} AS application,
           p {{.id,name:p.displayName}} AS person,b.projectCode AS projectCode,b.minutes AS minutes,
           b.rateCents AS rateCents,b.amountCents AS amountCents,toString(b.validFrom) AS validFrom,
           toString(b.validTo) AS validTo,{anchors('b')} AS evidenceIds
"""
LINKS = f"""
    UNWIND $ids AS id
    MATCH (b:BusinessRecord {{ds:$ds,id:id}})<-[:FROM_RECORD]-(l:RecordLink {{ds:$ds}})
          -[:TO_RECORD]->(t:Entity {{ds:$ds}})
    OPTIONAL MATCH (t)-[:FOR_APP]->(a:Application {{ds:$ds}})
    RETURN b.id AS fromId,l.relationship AS relationship,t.id AS targetId,
           CASE WHEN t:Person THEN 'person' WHEN t:AccessGrant THEN 'grant'
                WHEN t:HostSeat THEN 'hostSeat' ELSE 'record' END AS targetKind,
           coalesce(t.title,t.displayName,t.historicalSeatId,a.name + ' · ' + t.role) AS targetName,
           {anchors('l')} AS evidenceIds,{anchors('t')} AS targetEvidenceIds
    ORDER BY l.id
"""


def billing_check(invoice, steps, targets):
    # The ingest validates status, approver, project joins and signed effective dates.
    rates = targets[invoice["id"], "PRICED_UNDER"]
    times = targets[invoice["id"], "BILLS_TIME"]
    if len(rates) != 1 or not times:
        raise HTTPException(409, "Invoice has incomplete time or rate evidence")
    rate = steps[rates[0]]
    minutes = sum(steps[entry]["minutes"] for entry in times)
    supported, fraction = divmod(minutes * rate["rateCents"], 60)
    if fraction:
        raise HTTPException(409, "A fractional cent requires a documented rounding rule")
    if any(invoice[field] is None for field in ("amountCents", "rateCents", "minutes")):
        raise HTTPException(409, "Invoice is missing its posted charge, rate or time")
    return dict(currency="USD", billedMinutes=invoice["minutes"], approvedMinutes=minutes,
                postedRateCents=invoice["rateCents"], contractRateCents=rate["rateCents"],
                postedCents=invoice["amountCents"], supportedCents=supported,
                differenceCents=invoice["amountCents"] - supported)


def journey(tx, ds, kind):
    firm_date(tx, ds)
    root = ROOTS[kind]
    frontier = [root]
    steps = {}
    targets = defaultdict(list)
    while frontier:
        batch = tx.run(STEPS, ds=ds, ids=frontier).data()
        if len(batch) != len(frontier):
            raise HTTPException(404, "Journey record unavailable in this snapshot")
        for row in batch:
            steps[row["id"]] = dict(**row, links=[])
        next_ids = set()
        for link in tx.run(LINKS, ds=ds, ids=frontier).data():
            origin = link.pop("fromId")
            steps[origin]["links"].append(link)
            targets[origin, link["relationship"]].append(link["targetId"])
            if link["targetKind"] == "record" and link["targetId"] not in steps:
                next_ids.add(link["targetId"])
        frontier = sorted(next_ids)
    if kind == "billing":
        order = {"invoices": 0, "time": 1, "projects": 2, "rates": 3, "opportunities": 4}
        ordered = sorted(steps.values(), key=lambda s: (order[s["sourceRegister"]], s["id"]))
        billing = billing_check(steps[root], steps, targets)
    else:
        # Within one day, show provisioning before the invite and the hosted session
        # before the separate attendance entry. IDs break ties between equivalent events.
        order = {"hires": 0, "tickets": 1, "access-events": 2, "schedules": 3, "learning": 4, "sessions": 5}
        ordered = sorted(steps.values(), key=lambda s: (
            s["occurredOn"], order[s["sourceRegister"]], s["status"] in {"invited", "completed", "attended"}, s["id"]
        ))
        billing = None
    return dict(ds=ds, rootId=root, kind=kind, steps=ordered, billing=billing)
