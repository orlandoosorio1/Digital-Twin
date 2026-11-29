"""Measure qualifying host activity separately from telemetry completeness."""


_WINDOW = """
MATCH (d:Dataset {ds: $ds})
MATCH (w:UsageWindow {ds: $ds, id: $window, sku: $sku})-[:FOR_APP]->
      (:Application {ds: $ds, id: $app})
WHERE w.metric = 'authenticated_host_sessions'
RETURN w.id AS id, toString(w.start) AS start, toString(w.end) AS endExclusive,
       w.metric AS metric, w.exportStatus AS exportStatus, toString(d.renewalOn) AS renewal,
       [(w)-[:SUPPORTED_BY]->(e:Evidence {ds: $ds, locatorKind: 'clause'}) | e.id] AS evidenceIds
"""

_SEATS = """
MATCH (w:UsageWindow {ds: $ds, id: $window})-[:FOR_APP]->(app:Application {ds: $ds, id: $app})
MATCH (s:Assignment {ds: $ds, sku: $sku})-[:LICENSES]->(app)
WHERE s.validFrom <= w.start AND (s.validTo IS NULL OR date($renewal) < s.validTo)
MATCH (s)-[:HELD_BY]->(p:Person {ds: $ds})
OPTIONAL MATCH (s)<-[:FOR_SEAT]-(o:Observation {ds: $ds})-[:IN_WINDOW]->(w)
RETURN s.id AS seatId, p.id AS personId, o.id AS observationId,
       o.coverage AS coverage, o.events AS events,
       [(s)-[:SUPPORTED_BY]->(e:Evidence {ds: $ds}) | e.id] AS seatEvidence,
       [(o)-[:SUPPORTED_BY]->(e:Evidence {ds: $ds}) | e.id] AS observationEvidence
ORDER BY seatId, observationId
"""


def measure_activity(tx, ds, *, app_id="app:meet", sku="MEET-NAMED-HOST",
                     window_id="window:meet-2026-q3"):
    """Return reproducible counts, denominators and the source-backed seat assessments."""
    scope = dict(ds=ds, app=app_id, sku=sku, window=window_id)
    record = tx.run(_WINDOW, **scope).single()
    if record is None:
        raise ValueError(f"{ds}: no matching host usage window {window_id} for {app_id}, {sku}")
    window = dict(record)
    renewal = window.pop("renewal")
    window["evidenceIds"] = sorted(window["evidenceIds"])

    seats = []
    for row in tx.run(_SEATS, **scope, renewal=renewal):
        seat_id = row["seatId"]
        if seats and seats[-1]["seatId"] == seat_id:
            raise ValueError(f"{seat_id}: duplicate observation for {window_id}")
        observation = row["observationId"]
        coverage = row["coverage"] if observation is not None else "missing"
        events = row["events"]
        activity = "unknown"
        if observation is not None:
            if coverage not in {"complete", "partial"} or type(events) is not int or events < 0:
                raise ValueError(f"{seat_id}: invalid coverage or event count on {observation}")
            if events > 0:
                activity = "active"
            elif coverage == "complete":
                activity = "inactive"
        evidence = set(window["evidenceIds"])
        evidence.update(row["seatEvidence"])
        evidence.update(row["observationEvidence"] or [])
        seats.append(dict(seatId=seat_id, personId=row["personId"], observationId=observation,
                          coverage=coverage, events=events, activity=activity,
                          evidenceIds=sorted(evidence)))

    total = len(seats)
    active = sum(s["activity"] == "active" for s in seats)
    inactive = sum(s["activity"] == "inactive" for s in seats)
    complete = sum(s["coverage"] == "complete" for s in seats)
    complete_active = sum(s["coverage"] == "complete" and s["activity"] == "active" for s in seats)
    return {
        "assignedSeats": total, "confirmedActiveSeats": active, "completeZeroSeats": inactive,
        "unknownSeats": total - active - inactive,
        "confirmedActivePerAssigned": {"numerator": active, "denominator": total},
        "completeCoverage": {"numerator": complete, "denominator": total},
        "activeAmongFullyObserved": {"numerator": complete_active, "denominator": complete},
        "window": window, "seats": seats,
    }
