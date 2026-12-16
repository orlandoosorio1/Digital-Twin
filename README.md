# Osorio Consulting Group · An enterprise digital twin

I built a model of a fictional **1,000-person consulting firm** to answer a practical question. When a client depends on a team, which people and systems does the work depend on?

A Python generator publishes two snapshots that [acceptance tests](tests/) rebuild and check byte for byte. The [React and TypeScript Explorer](apps/explorer/) turns the latest snapshot into **1,135 pre-rendered pages**. A separate evaluator scores **eight outage and cost scenarios**. The interactive previews show who holds accounts, while the evaluator calculates business impact.

[Read the release 2 review](docs/release-2-data-review.md) · [Run the Explorer](apps/explorer/README.md#run-it) · [Inspect the data model](docs/data-dictionary.md)

## Follow a loan balance from contract to system

Open [Fairmont Harbor Bancshares’ agreement](data/2026-12-31-r2/sows/ENG-003.md). The bank wants acquired loans reconciled before conversion. In the Explorer, start at `/documents/ENG-003` and follow the links in the page.

1. Open **Commercial loan integration** (`ENG-003`) to see who is responsible for delivery.
2. Choose **Loan balance reconciliation** (`WS-003-BAL`) to find the team that checks principal, accrued interest and fees.
3. Select **María Elena García** (`EMP-000006`). Her profile separates her line manager from the people directing the client work.
4. Follow **Client file transfer** (`SYS-025`) to see who owns the service, who has access and which systems it needs.

## The firm on December 31, 2026

| Area | Snapshot |
|---|---|
| People | 1,000 current employees across four offices and remote, plus 35 who left this quarter |
| Clients | 650 people on seven engagements across 34 workstreams |
| Contracts | $355 million in fees and ceilings, 32 invoices issued or scheduled, one overdue |
| Systems | 30 services costing $3.39 million a year, with 12,483 accounts |

Every person, organization and figure is fictional.

## Run and verify

For the site, use Node.js 24 and run these commands from the repository root.

```sh
cd apps/explorer
npm ci
npm run dev
```

For the data tools, use Python 3.12 to match CI. Only the standard library is required. Run these commands from the repository root. On Windows, replace `python3` with `.\scripts\python.cmd` and set `PYTHON` to the interpreter path if needed.

```sh
python3 -B scripts/verify.py
python3 -B scripts/explore.py ENG-003 --roster --snapshot data/2026-12-31-r2
python3 -B scripts/explore.py EMP-000006 --snapshot data/2026-12-31-r2
```

The [data workflow](.github/workflows/verify.yml) runs the Python suite, replays both releases with different hash seeds and checks the generated review and answer keys on pushes to main and pull requests. The [Explorer workflow](.github/workflows/explorer.yml) runs lint and unit tests, builds the site and tests it in Chromium for changes to the app, release 2, shared checkout attributes, the project license or its workflow.

## Repository guide

- [Release 2](data/2026-12-31-r2/) is self-contained. [Release 1](data/2026-12-31/) preserves the original organization and staffing baseline. [The identity register](data/names.csv) keeps employee IDs paired with names.
- [Configuration](config/) and [generation scripts](scripts/) define the firm. The [development guide](docs/development.md) covers reproducibility and CLI lookups. See also the [baseline verification report](docs/verification.md).
- [Scenario guide](docs/scenarios.md) explains how to administer a blind exercise. The repository contains [scoring materials](scenarios/). Share only the intended data and questions with a participant.
- [Design notes](apps/explorer/DESIGN.md) explain the drawings, typography, keyboard controls and motion. The [deployment guide](apps/explorer/README.md#deploy) covers static hosting.

The [six working briefs](docs/briefs/explorer/), [original audit](docs/audit-report.md) and [archived design studies, screenshots and name catalogue](docs/archive.md) document the development process. Keep them out of blind exercises.

[MIT license](LICENSE)
