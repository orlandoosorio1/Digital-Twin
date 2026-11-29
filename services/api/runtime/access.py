"""Classify named-host assignments using source-backed activity and owner decisions."""


_DECISIONS = """
UNWIND $seatIds AS seatId
MATCH (s:Assignment {ds: $ds, id: seatId})-[:HELD_BY]->(p:Person {ds: $ds})
      -[:MEMBER_OF]->(dept:Department {ds: $ds})-[:REVIEWED_BY]->(owner:Person {ds: $ds})
RETURN seatId, p.id AS personId, owner.id AS ownerId,
       [(dept)-[:SUPPORTED_BY]->(e:Evidence {ds: $ds}) | e.id] AS ownerEvidence,
       COLLECT {
           MATCH (s)<-[:FOR_SEAT]-(a:AccessAssertion {ds: $ds})
                 -[:ASSERTED_BY]->(author:Person {ds: $ds})
           WHERE a.assertedOn <= $asOf AND a.validFrom <= $renewal
             AND (a.validTo IS NULL OR a.validTo >= $renewal + duration('P1Y'))
           OPTIONAL MATCH (a)-[:FOR_REQUIREMENT]->(r:Requirement {ds: $ds})
           WITH a, author, r, owner
           WHERE (a.disposition = 'release_cleared' AND author = owner)
              OR (a.disposition = 'required' AND r.validFrom <= $renewal
                  AND (r.validTo IS NULL OR r.validTo >= $renewal + duration('P1Y'))
                  AND EXISTS { MATCH (r)-[:OWNED_BY]->(author) })
           RETURN {id: a.id, disposition: a.disposition,
                   evidenceIds: [(a)-[:SUPPORTED_BY]->(e:Evidence {ds: $ds}) | e.id]
                              + coalesce([(r)-[:SUPPORTED_BY]->(e:Evidence {ds: $ds}) | e.id], [])}
       } AS assertions
ORDER BY seatId
"""


def _assess(seat, decision, renewal_on):
    assertions = decision["assertions"]
    evidence = set(seat["evidenceIds"]) | set(decision["ownerEvidence"])
    for assertion in assertions:
        evidence.update(assertion["evidenceIds"])
    kinds = {assertion["disposition"] for assertion in assertions}
    conflict = {"required", "release_cleared"} <= kinds
    seat_id = seat["seatId"]
    question = None
    if conflict:
        question = (f"Will {seat_id} host a {renewal_on.year} client training session, "
                    "or does the release clearance replace the roster entry?")

    if seat["activity"] == "active":
        disposition, reason = "protected", "confirmed_activity"
    elif conflict:
        disposition, reason = "pending", "conflicting_assertions"
    elif "required" in kinds:
        disposition, reason = "protected", "required_host"
    elif seat["activity"] == "unknown":
        disposition, reason = "pending", "incomplete_telemetry"
        question = f"Does {seat_id} still need host access, and can its activity coverage be reconciled?"
    elif "release_cleared" in kinds and seat["activity"] == "inactive" and seat["coverage"] == "complete":
        disposition, reason = "cleared", "owner_cleared_complete_zero"
    else:
        disposition, reason = "pending", "missing_clearance"
        question = f"Does {seat_id} need host access for the renewal year, or can it be released?"

    return dict(seatId=seat_id, personId=seat["personId"], activity=seat["activity"],
                disposition=disposition, reason=reason, ownerId=decision["ownerId"],
                evidenceIds=sorted(evidence), assertionIds=sorted(a["id"] for a in assertions),
                question=question, conflict=conflict)


def classify_access(tx, ds, activity, as_of, renewal_on):
    """Apply a single disposition to each assignment from the scoped activity result."""
    population = {seat["seatId"]: seat for seat in activity["seats"]}
    if len(population) != len(activity["seats"]):
        raise ValueError("Duplicate assignment in the activity population")
    seats = []
    groups = {"protected": [], "cleared": [], "pending": []}
    for row in tx.run(_DECISIONS, ds=ds, seatIds=list(population), asOf=as_of, renewal=renewal_on):
        seat_id = row["seatId"]
        seat = population.pop(seat_id, None)
        if seat is None or seat["personId"] != row["personId"]:
            raise ValueError(f"{seat_id}: inconsistent assignment or review ownership")
        assessment = _assess(seat, row, renewal_on)
        seats.append(assessment)
        groups[assessment["disposition"]].append(seat_id)
    if population:
        raise ValueError(f"Missing assignment review owner for {min(population)}")
    result = {"seats": seats}
    for disposition, ids in groups.items():
        result[disposition + "Ids"] = ids
        result[disposition + "Count"] = len(ids)
    return result
