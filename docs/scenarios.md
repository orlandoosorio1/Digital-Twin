# Scenarios

[Eight exercises](../scenarios/definitions.json) cover service outages and a software savings review. Each has a question, assumptions and expected findings. The [answer engine](../tests/scenario_answers.py) reads the published release 2 CSVs and manifest plus the definitions and assumptions. It computes results independently of the generator. Tests compare the results with the [JSON key](../scenarios/answer_key.json) and [readable report](../scenarios/answer_key.md).

Run `python3 -B scripts/verify.py` from the root to check the publication. Use `python3 -B tests/scenario_answers.py --write` only to refresh both keys after an approved scoring change. See the [Windows instructions](development.md).

## Testing a system blind

Supply only the [release 2 folder](../data/2026-12-31-r2/), [data dictionary](data-dictionary.md) and the questions copied from the definitions. For a calculation exercise, include the relevant assumptions. Withhold the repository, full definitions, answer keys, tests, scripts, historical briefs, audit and this guide. They can reveal the answers.

The Explorer’s interactive previews show recorded accounts. Scoring also considers effects on delivery and costs. In the original software review, the lower savings figure limits seat reductions to spare capacity but still counts cancellations and retirements.
