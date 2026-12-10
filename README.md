# Digital Twin: Osorio Consulting Group

A synthetic but realistic 1,000-person consulting firm, built as the foundation for an enterprise digital twin. The data describes the firm on December 31, 2026: its people and reporting lines, seven client engagements and the teams delivering them, its contracts and billing, and the 30 systems it runs on, with who owns them, who uses them and what depends on them.

The project has two parts:

1. **[Company explorer](apps/explorer/)** (in progress): a web app to browse the firm, following a client agreement down to the people and systems doing the work. Its pages are plain HTML with a clean off-white design and a sidebar for finding your way around.
2. **Scenarios** (later): outage and cost simulations, such as "What happens if identity and access goes down for one office?", with visualizations of the impact.

Every name, company and figure is fictional.

## The firm at a glance

| | |
|---|---|
| People | 1,000 employees in 6 client practices and 7 internal departments, across 4 offices and remote; 35 left this quarter |
| Clients | 7 engagements with 34 workstreams and 650 people on client work |
| Money | $355M in contract value; 32 invoices issued or scheduled; one overdue |
| Systems | 30 systems costing $3.39M a year, with owners, dependencies and 12,483 user accounts |

## Repository layout

| Folder | Contents |
|---|---|
| [`apps/explorer/`](apps/explorer/) | The company explorer: a React and TypeScript web app that reads release 2 directly. |
| [`data/`](data/) | The published data. [`2026-12-31/`](data/2026-12-31/) is release 1, the organization and staffing baseline. [`2026-12-31-r2/`](data/2026-12-31-r2/) is release 2, which adds offices, leavers, billing and systems. Use release 2. |
| [`config/`](config/) | Approved company settings: headcounts, the baseline system list and the working calendar. |
| [`scripts/`](scripts/) | The generator that builds both releases, plus command-line tools to verify and explore them. |
| [`tests/`](tests/) | Acceptance tests that recalculate the data independently, and the scenario evaluator. |
| [`scenarios/`](scenarios/) | Outage and savings scenarios with their answer key. |
| [`docs/`](docs/) | The [data dictionary](docs/data-dictionary.md), [scenarios](docs/scenarios.md), [development guide](docs/development.md) and the [release 1 verification report](docs/verification.md). |

## Quick start

Python 3.11 or newer is the only requirement. Everything uses the standard library.

```sh
python3 -B scripts/verify.py                          # rebuild both releases and run every test
python3 -B scripts/explore.py ENG-003 --roster        # follow an engagement to its team
python3 -B scripts/explore.py EMP-000006 --snapshot data/2026-12-31-r2
```

On Windows, replace `python3` with `.\scripts\python.cmd`.

`verify.py` runs all acceptance tests, then rebuilds each release twice in fresh folders and checks every byte against the published files. The same check runs on every push and pull request, alongside the explorer's type check, tests and build.

To browse the firm in a web browser (Node.js 22.22 or newer):

```sh
cd apps/explorer && npm install && npm run dev
```

The explorer is published as a static site on Vercel; [its README](apps/explorer/README.md#deploy) explains the setup.

## Documentation

- [Release 2 data review](docs/release-2-data-review.md) traces all seven client agreements to their delivery teams, acceptance criteria and open items.
- [Data dictionary](docs/data-dictionary.md): every file, its join keys, the date rules and how to recalculate any figure.
- [Scenarios](docs/scenarios.md): the eight test scenarios and how to test a system without showing it the answers.
- [Development](docs/development.md): how the generator works and how to rebuild, verify and explore the data.

## License

[MIT](LICENSE)
