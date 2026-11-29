"""Evaluate a conferencing renewal against a published evidence snapshot."""

import argparse
from collections import defaultdict
from datetime import date
import json
import os
import re

from neo4j import GraphDatabase

from .access import classify_access
from .activity import measure_activity
from .pricing import price_renewal
from .terms import resolve_terms


def recommend(tx, ds, requested_seats=None, minimum_override=None):
    """Read metadata, facts and decisions from the same immutable dataset."""
    metadata = tx.run(
        "MATCH (d:Dataset {ds: $ds}) "
        "RETURN toString(d.asOf) AS asOf, toString(d.renewalOn) AS renewalOn",
        ds=ds,
    ).single()
    if metadata is None:
        raise ValueError(f"Unknown dataset digest {ds}")
    as_of = date.fromisoformat(metadata["asOf"])
    renewal_on = date.fromisoformat(metadata["renewalOn"])
    terms = resolve_terms(tx, ds, as_of, renewal_on)
    activity = measure_activity(tx, ds)
    access = classify_access(tx, ds, activity, as_of, renewal_on)
    pricing = price_renewal(terms, access["clearedIds"], requested_seats, minimum_override)
    return dict(pricing, ds=ds, asOf=as_of.isoformat(), renewalOn=renewal_on.isoformat(),
                terms=terms, activity=activity, access=access)


def _usd(cents):
    dollars, fraction = divmod(abs(cents), 100)
    sign = "-" if cents < 0 else ""
    return f"{sign}${dollars:,}.{fraction:02d}"


def summary(result):
    terms = result["terms"]
    access = result["access"]
    lines = [f"Renewal {result['renewalOn']} using evidence through {result['asOf']}."]
    if result["status"] == "blocked":
        lines.append("Recommendation blocked.")
        for blocker in terms["blockers"]:
            lines.append(f"{blocker['key']} ({blocker['reason']}). Ask {blocker['ownerId']}: "
                         f"{blocker['question']} [{', '.join(blocker['evidenceIds'])}]")
        return "\n".join(lines)

    lines.extend([
        f"Current purchase: {terms['currentQuantity']['value']} seats, "
        f"{_usd(result['baselineCents'])} annually [{terms['currentQuantity']['anchor']}].",
        f"Renewal price: {_usd(terms['renewalPrice']['value'])} per seat per month "
        f"[{terms['renewalPrice']['anchor']}].",
        f"Signed minimum: {result['signedMin']} seats [{result['signedMinimumSource']}]. "
        f"Annual savings ceiling: {_usd(result['signedCeilingCents'])}. "
        f"Additional clearances needed at that minimum: {result['signedFloorReleaseGap']}.",
    ])
    if result["basis"] == "assumed":
        lines.append(f"Assumed minimum: {result['effectiveMin']} seats [scenario input]. "
                     f"Annual savings ceiling under this assumption: {_usd(result['ceilingCents'])}.")
    lines.append(f"Smallest supported purchase: {result['supportedSeats']} seats, "
                 f"saving {_usd(result['supportedMaxSavingsCents'])} annually.")
    if result["status"] == "below_minimum":
        lines.append(f"Requested {result['requestedSeats']} seats, below the applicable minimum. "
                     f"Nearest contract-feasible quantity: {result['nearestFeasibleSeats']}.")
    else:
        lines.append(f"Requested {result['requestedSeats']} seats ({result['status']}): "
                     f"{_usd(result['proposedCostCents'])} annual cost, "
                     f"{_usd(result['proposedDeltaCents'])} projected annual savings. "
                     f"Additional clearances needed: {result['releaseGap']}.")
    lines.append(f"Assignments: {access['protectedCount']} protected, {access['clearedCount']} "
                 f"cleared, {access['pendingCount']} pending owner review.")

    # Group recurring review questions and cite a real assignment from each group.
    groups = defaultdict(list)
    for seat in access["seats"]:
        if seat["question"]:
            groups[(seat["ownerId"], seat["reason"], seat["conflict"])].append(seat)
    for (owner, _, _), seats in groups.items():
        sample = seats[0]
        lines.append(f"{owner} has {len(seats)} with this question. "
                     f"{sample['question']} [{', '.join(sample['evidenceIds'])}]")
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", required=True, help="Full SHA-256 printed by the seed command")
    parser.add_argument("--seats", type=int, help="Proposed number of seats to renew")
    parser.add_argument("--minimum", type=int, help="Hypothetical minimum for this comparison")
    parser.add_argument("--summary", action="store_true", help="Show a short procurement summary")
    args = parser.parse_args()
    if not re.fullmatch(r"[0-9a-f]{64}", args.dataset):
        parser.error("--dataset requires a full lowercase SHA-256 digest")
    with GraphDatabase.driver(os.environ["NEO4J_URI"], auth=None) as driver:
        with driver.session(database=os.environ.get("NEO4J_DATABASE", "neo4j")) as session:
            try:
                result = session.execute_read(recommend, args.dataset, args.seats, args.minimum)
            except ValueError as error:
                parser.error(str(error))
    print(summary(result) if args.summary else json.dumps(result, sort_keys=True))


if __name__ == "__main__":
    main()
