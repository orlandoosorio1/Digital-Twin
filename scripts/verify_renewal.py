"""Verify the seeded renewal through the same HTTP origin as the browser."""

import argparse
import json
import sys
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen


def fetch(url, body=None):
    request = Request(url, headers={"Accept": "application/json"})
    if body is not None:
        request.add_header("Content-Type", "application/json")
        request.data = json.dumps(body).encode("utf-8")
    with urlopen(request, timeout=30) as response:
        return json.load(response)


def equal(label, actual, expected):
    if actual != expected:
        raise ValueError(f"{label}: expected {expected!r}, received {actual!r}")


def verify(base_url, oracle):
    api = base_url.rstrip("/") + "/api/v1"
    case = fetch(api + "/cases/conferencing-renewal")
    compare = oracle["annualComparison"]
    ds = case["ds"]
    equal("dataset digest", ds, oracle["source"]["datasetSha256"])
    equal("contract", case["contractId"], oracle["inventory"]["contractId"])
    equal("usage window", case["windowId"], oracle["inventory"]["windowId"])
    bases = {basis["minimumOverride"]: basis for basis in compare["termsByBasis"]}
    equal("default seat count", case["defaultRequestedSeats"], bases[None]["supportedSeats"])
    endpoint = f"{api}/datasets/{ds}/scenarios"
    ids = {}
    for sample in compare["scenarios"]:
        label = sample["id"]
        request = {"contractId": case["contractId"], "windowId": case["windowId"], **sample["input"]}
        result = fetch(endpoint, request)
        facts = result["facts"]
        equal(f"{label} snapshot", result["ds"], ds)
        for field, expected in sample["expected"].items():
            value = result[field] if field in result else facts[field]["value"]
            equal(f"{label} {field}", value, expected)
        basis = bases[request["minimumOverride"]]
        for field in ("supportedSeats", "supportedMaxSavingsCents", "effectiveMin"):
            equal(f"{label} {field}", facts[field]["value"], basis[field])
        for field in ("baselineCents", "signedCeilingCents"):
            equal(f"{label} {field}", facts[field]["value"], compare[field])
        ids[label] = result["scenarioId"]
        if request["requestedSeats"] == case["defaultRequestedSeats"] and request["minimumOverride"] is None:
            equal("reopened scenario", fetch(f"{endpoint}/{result['scenarioId']}"), result)
    equal("distinct saved proposals", len(set(ids.values())), len(compare["scenarios"]))
    return {"dataset": ds, "supportedSeats": case["defaultRequestedSeats"],
            "supportedSavingsCents": bases[None]["supportedMaxSavingsCents"],
            "signedCeilingCents": compare["signedCeilingCents"],
            "hypotheticalCeilingCents": next(s["expected"]["ceilingCents"] for s in compare["scenarios"]
                                             if s["input"]["minimumOverride"] is not None),
            "scenarioIds": ids}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", required=True)
    parser.add_argument("--oracle", type=Path, required=True)
    args = parser.parse_args()
    try:
        print(json.dumps(verify(args.base_url, json.loads(args.oracle.read_text(encoding="utf-8"))),
                         sort_keys=True))
    except (OSError, URLError, KeyError, ValueError) as error:
        sys.exit(f"Renewal verification failed: {error}")
