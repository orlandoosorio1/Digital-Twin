"""Read an immutable scenario result in its original dataset."""

import json

from fastapi import HTTPException


def read_scenario(tx, ds, scenario_id):
    row = tx.run("MATCH (s:Scenario {ds:$ds, id:$id}) RETURN s.resultJson AS bundle",
                 ds=ds, id=scenario_id).single()
    if row is None:
        raise HTTPException(404, "Unknown scenario in dataset")
    return json.loads(row["bundle"])
