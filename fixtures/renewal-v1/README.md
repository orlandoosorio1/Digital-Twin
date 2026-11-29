# Conferencing renewal source pack

These fictional records support the 1 January 2027 procurement review. The evidence cutoff is 15 November 2026.

| Review question | Original records |
|---|---|
| What did Procurement buy and at what price? | [Subscription agreement](agreement.md), §§2.1 and 2.2 |
| Which renewal instruments were signed? | [Signed amendment](amendment-01.md), §§1–2, and [circulated draft](draft-02.md), §§1–2 |
| What does the training program require? | [Training runbook](training-runbook.md), §§2–3, and the [approved host roster](training-roster.csv) |
| Which decisions exist for S121? | Row `roster:S121` in the host roster and row `release:S121` in the [release register](release-attestations.csv) |
| Which records cover missing decisions or telemetry? | [Decision scope](decision-scope.md), [usage coverage](usage-coverage.md) and [coverage exceptions](coverage-exceptions.csv) |

## Reading and verifying the sources

The [manifest](manifest.json) lists every source document with its stable ID, revision, issue date and SHA-256 of the original UTF-8 file bytes. All source files use LF. CSV locators use the value of the `id` column. For a row excerpt, use the original complete row excluding its terminating LF. The header gives the ordered field list.

Markdown clause locators use the number after § in a second-level heading. A clause excerpt is the complete body from after its heading to before the next second-level heading or the end of the file, stripping only leading and trailing LF. Its embedded record ID and excerpt hash appear in the manifest. Evidence IDs use `ev:<document slug>:<locator>`, where the slug is the document ID after `doc:`. For example, `ev:agreement:2.2` addresses the price clause, and `ev:training-roster:roster:S121` addresses the named trainer's roster entry.

To verify the dataset identity, remove the top-level `datasetSha256` member, serialize the remaining manifest as UTF-8 JSON with sorted object keys, no insignificant whitespace and unescaped Unicode, and take its SHA-256. Array order is preserved. The index and checkout settings are outside the source-document list.
