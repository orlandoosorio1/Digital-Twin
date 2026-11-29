"""Evaluate a fixed-rate, twelve-month conferencing renewal in integer USD cents."""


# Release 1 scopes a proposed quantity or hypothetical minimum to 1–150 seats.
CASE_SEAT_LIMIT = 150


def price_renewal(terms, cleared_ids, requested_seats=None, minimum_override=None):
    """Price a proposal or select the smallest purchase the evidence supports."""
    population = terms["assignedCount"]
    # An unresolved purchase or inventory discrepancy cannot narrow the case input domain.
    limit = CASE_SEAT_LIMIT if terms["status"] == "blocked" else population
    for name, value in (("requestedSeats", requested_seats), ("minimumOverride", minimum_override)):
        if value is not None and (type(value) is not int or not 1 <= value <= limit):
            raise ValueError(f"{name} must be an integer between 1 and {limit}")

    pool = sorted(cleared_ids)
    if len(pool) != len(set(pool)) or len(pool) > population:
        raise ValueError("Release clearances must identify distinct assigned seats")

    quantity = terms["currentQuantity"]
    current_price = terms["currentPrice"]
    renewal_price = terms["renewalPrice"]
    signed = terms["signedMinimum"]
    assumed = minimum_override is not None
    basis = "assumed" if assumed else "signed"
    minimum_source = signed["anchor"] if signed else None
    result = dict(
        currency="USD", months=12, basis=basis, requestedSeats=requested_seats,
        minimumOverride=minimum_override, signedMin=signed["value"] if signed else None,
        signedMinimumSource=minimum_source,
        effectiveMinimumSource="input:minimumOverride" if assumed else minimum_source,
        baselineCents=quantity["value"] * current_price["value"] * 12 if quantity and current_price else None,
        priceCentsPerSeatYear=renewal_price["value"] * 12 if renewal_price else None,
        effectiveMin=None, signedCeilingCents=None, ceilingCents=None, signedFloorReleaseGap=None,
        supportedSeats=None, supportedMaxSavingsCents=None, proposedCostCents=None,
        proposedDeltaCents=None, releaseGap=None, nearestFeasibleSeats=None,
        selectedClearedIds=[], partialClearedPool=[],
    )
    if terms["status"] == "blocked":
        return dict(result, status="blocked", blockers=terms["blockers"])

    baseline_seats = quantity["value"]
    signed_floor = signed["value"]
    if not 1 <= signed_floor <= baseline_seats:
        raise ValueError("Signed minimum is outside the supported renewal range")
    if current_price["value"] != renewal_price["value"]:
        raise ValueError("This fixed-rate renewal requires the same current and renewal unit price")
    if assumed and minimum_override < signed_floor:
        raise ValueError(f"minimumOverride must be at least the signed minimum of {signed_floor}")

    floor = minimum_override if assumed else signed_floor
    retained = baseline_seats - len(pool)
    supported = max(floor, retained)
    seats = supported if requested_seats is None else requested_seats
    annual_rate = result["priceCentsPerSeatYear"]
    result.update(
        requestedSeats=seats, effectiveMin=floor,
        signedCeilingCents=(baseline_seats - signed_floor) * annual_rate,
        ceilingCents=(baseline_seats - floor) * annual_rate,
        signedFloorReleaseGap=max(0, retained - signed_floor),
        supportedSeats=supported, supportedMaxSavingsCents=(baseline_seats - supported) * annual_rate,
    )
    if seats < floor:
        return dict(result, status="below_minimum", nearestFeasibleSeats=floor)

    to_release = baseline_seats - seats
    gap = max(0, to_release - len(pool))
    result.update(proposedCostCents=seats * annual_rate, proposedDeltaCents=to_release * annual_rate,
                  releaseGap=gap)
    if gap:
        return dict(result, status="needs_review", partialClearedPool=pool)
    return dict(result, status="supported", selectedClearedIds=pool[:to_release])
