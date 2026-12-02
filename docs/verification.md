# Independent review of the December 31, 2026 snapshot

**16 acceptance and negative tests passed** against the export with manifest SHA-256 `7d342e30cc04be232afc341da98977e1b182e43448dcad55c49d5ee07448b4ec`.

The matrix and individual traces below come from the dated exports. They use active primary assignments in Eastern local time. Each column uses the employee’s home department. Partners and delivery leads each occupy one roster place.

## Reconstructed staffing matrix

| Client | TECH | FINADV | OPS | LEGAL | CHANGE | DATA | Total |
|---|---:|---:|---:|---:|---:|---:|---:|
| Harlan Industrial Supply Co. | 95 | 55 | 30 | 0 | 27 | 23 | 230 |
| Allegheny Field Services Group | 76 | 0 | 53 | 0 | 34 | 22 | 185 |
| Fairmont Harbor Bancshares | 17 | 48 | 19 | 53 | 0 | 13 | 150 |
| Dalton Paper & Packaging | 0 | 28 | 0 | 0 | 0 | 0 | 28 |
| Morrow Equipment Leasing | 0 | 0 | 0 | 24 | 0 | 0 | 24 |
| Northline Refrigerated Transport | 18 | 0 | 0 | 0 | 0 | 0 | 18 |
| Bellford Home & Hardware | 0 | 0 | 0 | 0 | 15 | 0 | 15 |
| **Total** | 206 | 131 | 102 | 77 | 76 | 58 | 650 |

## Named employee checks

- **Harlan Industrial Supply Co.** Jay Fernandes (EMP-000004), Financial Controls Consultant in Finance & Accounting Advisory, reports to Cameron Monroe (EMP-000871). On Branch systems consolidation, their primary assignment is Posting controls reviewer in Posting controls. Their immediate delivery contact is Lauren Osborne (EMP-000406). The engagement delivery lead is Helen Chou (EMP-000298).
- **Allegheny Field Services Group.** Amal Mansour (EMP-000003), Field Operations Consultant in Strategy & Operations, reports to Vijay Kulkarni (EMP-000376). On Field service platform rollout, their primary assignment is Field rollout coordinator in Operating company rollout. Their immediate delivery contact is Sara Lawson (EMP-000331). The engagement delivery lead is Luis Sánchez (EMP-000908).
- **Fairmont Harbor Bancshares.** María Elena García (EMP-000006), Reconciliation Consultant in Finance & Accounting Advisory, reports to Naomi Ferguson (EMP-000940). On Commercial loan integration, their primary assignment is Loan reconciliation consultant in Loan balance reconciliation. Their immediate delivery contact is Emily Wu (EMP-000146). The engagement delivery lead is Kelly Scott (EMP-000506).
- **Dalton Paper & Packaging.** Cameron León (EMP-000012), Management Accounting Consultant in Finance & Accounting Advisory, reports to Jessica Goldman (EMP-000432). On Plant cost accounting reset, their primary assignment is Plant costing consultant in Plant standard costing. Their immediate delivery contact is Manuel Rivera (EMP-000616). The engagement delivery lead is Anh Pham (EMP-000501).
- **Morrow Equipment Leasing.** Gabriela Ortiz (EMP-000047), Contract Operations Consultant in Legal Operations & Regulatory Advisory, reports to Dennis Costello (EMP-000364). On Lease-file review, their primary assignment is Lease-file reviewer in Lease abstraction and exceptions. Their immediate delivery contact is Karina King (EMP-000319). The engagement delivery lead is Emily Ibrahim (EMP-000218).
- **Northline Refrigerated Transport.** Angela Chan (EMP-000103), Quality Engineer in Technology Consulting, reports to Gabriel Brown (EMP-000606). On Fleet maintenance integration, their primary assignment is Depot integration specialist in Depot interface delivery. Their immediate delivery contact is Teresa Vargas (EMP-000792). The engagement delivery lead is Rebecca Haley (EMP-000680).
- **Bellford Home & Hardware.** Cynthia Cannon (EMP-000025), Instructional Designer in People & Change Consulting, reports to Matthew Gibbons (EMP-000697). On Distribution supervisor training, their primary assignment is Supervisor learning consultant in Supervisor learning and rollout. Their immediate delivery contact is Helen Bailey (EMP-000924). The engagement delivery lead is Keisha Torres (EMP-000399).

- **Presales.** Tony Blackwell (EMP-000002), Integration Engineering Manager in Technology Consulting, reports to Rebecca Haley (EMP-000680). The roster has zero active assignments for this ID.
- **Internal systems owner.** Kavita Sharma (EMP-000296), Financial Controller, owns Finance and billing for Finance & Accounting. Their line manager is Charles Sullivan (EMP-000155). Their staffing status is `internal_operations`.
- **Engagement lead.** Helen Chou (EMP-000298), Director, Enterprise Applications, reports to Cheryl Barker (EMP-000158) in the permanent organization. Their primary assignment is Delivery lead on Branch systems consolidation. Their delivery chain ends with accountable partner Bethany Stephens (EMP-000842).

## Delivery-stage review

### Harlan Industrial Supply Co.

18 of 80 branches are live. East and Central regional rollout teams are preparing the next wave.

Helen Chou (EMP-000298) leads delivery. The accountable partner and delivery lead are included in the 230 people. The remaining 228 serve on 13 workstreams. The largest direct delivery reporting span is 13.

Two separate regional teams own the next branch wave. Migration and ledger reconciliation have separate technical and accounting leads, giving regional leads people to escalate conversion differences to before branches go live.

| Workstream | Accountable lead | Members | December responsibility |
|---|---|---:|---|
| Branch platform configuration | Lily Abbott (EMP-000618) | 28 | Set up branch ordering, inventory posting and location defaults for both acquired distributors. |
| Order and inventory interfaces | Phong Nguyen (EMP-000040) | 28 | Connect the ordering and inventory feeds and support cutover replay. |
| Branch acceptance testing | Julian Guzmán (EMP-000479) | 20 | Run order-to-post acceptance scripts with branches awaiting cutover. |
| Deployment environments | Mariana Sutton (EMP-000550) | 17 | Prepare tenant settings and deployment packages for the two regional teams. |
| Ledger reconciliation | Naomi Ferguson (EMP-000940) | 21 | Match converted opening balances to branch trial balances. |
| Posting controls | Jean-Paul Dalton (EMP-000267) | 22 | Test cutover approvals, exception handling and posting authority. |
| Branch margin mapping | Rob Denton (EMP-000556) | 12 | Align margin categories and cost mappings from the two acquired businesses. |
| East regional rollout | Vijay Kulkarni (EMP-000376) | 15 | Schedule the next eastern branches and clear local operational blockers. |
| Central regional rollout | Lynn Williams (EMP-000874) | 15 | Run branch readiness reviews and coordinate the central wave cutovers. |
| Branch user training | Isabel Ortiz (EMP-000149) | 13 | Rehearse branch tasks and equip local trainers for the next wave. |
| Branch adoption | David Cruz (EMP-000890) | 14 | Collect feedback from live branches and coach local managers through handover. |
| Product and customer migration | Thomas Vu (EMP-000557) | 14 | Map acquired product and customer records into the shared platform. |
| Converted data quality | Teresa Ramírez (EMP-000350) | 9 | Isolate duplicate items and reconcile post-load control totals. |

### Allegheny Field Services Group

Four of 12 operating companies are live. Offline work-order updates are being reconciled before the winter rollout continues.

Luis Sánchez (EMP-000908) leads delivery. The accountable partner and delivery lead are included in the 185 people. The remaining 183 serve on 10 workstreams. The largest direct delivery reporting span is 10.

The offline synchronization team can repair queued-message handling while field validation repeats the failure on crew devices. Field operations owns rollout readiness and can hold the next wave until those tests pass.

| Workstream | Accountable lead | Members | December responsibility |
|---|---|---:|---|
| Dispatch and mobile configuration | Jo Ann Hanley (EMP-000388) | 29 | Configure dispatcher screens, mobile forms and status transitions. |
| Offline work-order synchronization | Emily Nguyen (EMP-000244) | 26 | Reconcile queued updates and duplicate messages after devices reconnect. |
| Field validation | Patricia Segal (EMP-000136) | 21 | Reproduce winter-route offline failures with crew devices and verify the fixes. |
| Dispatch workflow design | Cynthia Spence (EMP-000188) | 17 | Standardize release, dispatch, completion and exception handoffs. |
| Operating company rollout | Lucía Cabrera (EMP-000518) | 18 | Sequence site launches and confirm local operating coverage. |
| Winter release readiness | Anh Duong (EMP-000574) | 16 | Collect evidence from field tests and prepare the go-live decision. |
| Crew adoption | Alejandro Christian (EMP-000363) | 18 | Help supervisors bring crews onto the new mobile workflow. |
| Dispatcher learning | Matthew Gibbons (EMP-000697) | 16 | Train dispatchers on queue changes and offline exceptions. |
| Service territory conversion | Amelia Preston (EMP-000486) | 12 | Convert territories, crews and outstanding work orders. |
| Work-order data assurance | Amir Aziz (EMP-000337) | 10 | Check each converted order and reconcile test discrepancies with field operations. |

### Fairmont Harbor Bancshares

The first commercial loan portfolio is reconciled. The bank is reviewing exceptions before authorizing conversion.

Kelly Scott (EMP-000506) leads delivery. The accountable partner and delivery lead are included in the 150 people. The remaining 148 serve on 7 workstreams. The largest direct delivery reporting span is 9.

Finance owns the balance tie-out, Data checks source-field differences and Legal Operations routes disputed provisions to the bank’s counsel. The client sponsor and acceptance clause place conversion authorization with the bank.

| Workstream | Accountable lead | Members | December responsibility |
|---|---|---:|---|
| Servicing interfaces | Alice Lee (EMP-000689) | 17 | Map servicing events and validate the conversion interface with the bank. |
| Loan balance reconciliation | Anna Duffy (EMP-000781) | 23 | Tie principal, accrued interest and fees to the servicing ledger. |
| Conversion controls | Rebecca Bradley (EMP-000755) | 23 | Prepare sign-off evidence, control totals and exception tolerances. |
| Servicing handover | David Reyes (EMP-000418) | 19 | Design the servicing handoffs and assemble the bank decision pack. |
| Loan document exceptions | Jorge Brewer (EMP-000159) | 30 | Match executed instruments to loan files and flag missing documentation. |
| Terms and amendments | Phong Vu (EMP-000595) | 23 | Index amendments and route inconsistent provisions to the bank's counsel. |
| Servicing data quality | Eric Chang (EMP-000505) | 13 | Check field-level mapping exceptions and trace reconciliation differences to source records. |

## Findings resolved before publication

The first allocation preferred experienced contributors across all programs and matched some delivery directors by department alone. The build was revised to balance delivery grades and select directors whose specialties fit the project. The independent acceptance suite now checks both conditions.

The final rosters contain 70 associates, 364 consultants, 147 seniors, 51 managers, 11 directors and 7 partners. 52 consultant-grade practice employees have no primary assignment.

| Engagement | Delivery lead | Permanent specialty | Client sponsor’s job |
|---|---|---|---|
| Branch systems consolidation | Helen Chou (EMP-000298) | Enterprise applications | Chief Operating Officer |
| Field service platform rollout | Luis Sánchez (EMP-000908) | Field operations | Vice President, Field Operations |
| Commercial loan integration | Kelly Scott (EMP-000506) | Reconciliation | Head of Commercial Lending Operations |
| Plant cost accounting reset | Anh Pham (EMP-000501) | Management accounting | Group Controller |
| Lease-file review | Emily Ibrahim (EMP-000218) | Contract operations | Vice President, Servicing Operations |
| Fleet maintenance integration | Rebecca Haley (EMP-000680) | Integration engineering | Director of Fleet Maintenance |
| Distribution supervisor training | Keisha Torres (EMP-000399) | Learning design | Director of Distribution Operations |

## Verification commands

Run from the project root with Python 3.11 or newer.

```text
python -B -m unittest discover -s tests -v
python -B tests/review.py
```
