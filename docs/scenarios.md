# Scenarios

[definitions.json](../scenarios/definitions.json) sets out eight test scenarios: identity, remote access, finance, time, document and vendor outages, and a software savings review. Each lists the answer decided before the data was built, plus the assumptions used to score it. [scenario_answers.py](../tests/scenario_answers.py) calculates complete answers from the release 2 CSVs alone and writes [answer_key.json](../scenarios/answer_key.json) and a readable [answer_key.md](../scenarios/answer_key.md). The tests fail if the data stops producing the expected answers.

## Testing a system blind

Give the system under test only the [release 2 folder](../data/2026-12-31-r2/) and the [data dictionary](data-dictionary.md). Keep everything else away from it: `scenarios/`, `tests/`, `scripts/` and this document all contain or reveal the answers. Ask it each scenario's question from `definitions.json` without the expected answers or assumptions, or give the assumptions if you are testing calculation rather than judgment.

The savings answer has two figures. The full saving withdraws access some people hold but do not use. The lower figure keeps every current employee's access. A good answer tells the two apart.

