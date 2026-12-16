# Scenario answer key

Calculated by `tests/scenario_answers.py` from the CSVs and manifest in `data/2026-12-31-r2` and the questions and assumptions in `scenarios/definitions.json`.

## Realism checks

Annualized from the December 31 roster at 2008 working hours a year.

| Measure | Value | Expected range | In range |
|---|---:|---|---|
| revenuePerEmployeeUsd | 288,015 | 200,000 to 300,000 | yes |
| peopleCostShareOfRevenue | 0.681 | 0.55 to 0.7 | yes |
| softwareSpendPerEmployeeUsd | 3,394 | 2,000 to 4,000 | yes |
| itSpendShareOfRevenue | 0.031 | 0.03 to 0.06 | yes |
| annualAttrition | 0.139 | 0.12 to 0.18 | yes |
| practiceUtilization | 0.844 | 0.7 to 0.85 | yes |

## S1. Identity and access down in Pittsburgh for one day

Pittsburgh staff cannot sign in on January 12, 2027. Which engagements stall, and what does it cost?

Unavailable to the people in scope: Analytics workspace, Chargeability reporting, Client file transfer, Client relationship management, Code repository, Device management, Diagramming, Document management, E-signature, Email and calendar, Engagement and staffing, Finance and billing, HR directory, IT service desk, Identity and access, Learning platform, Legal research platform, License management, Payroll, Procurement and vendors, Proposal library, Remote access, Team chat, Time and expense, Travel booking, Video meetings. 1 working day(s), 8 hours per person.

People affected 179. Client hours lost 1,108.0. Revenue lost $42,979. Fixed fee cost absorbed $85,230. Internal cost $31,320. Invoices delayed 0 ($0 billed later).

| Engagement | Status | People affected | Hours lost | Revenue lost | Cost absorbed |
|---|---|---:|---:|---:|---:|
| ENG-001 Branch systems consolidation | slowed | 24 of 230 | 192.0 | $42,979 | $0 |
| ENG-002 Field service platform rollout | stopped | 114 of 185 | 912.0 | $0 | $84,800 |
| ENG-003 Commercial loan integration | unaffected | 0 of 150 | 0.0 | $0 | $0 |
| ENG-004 Plant cost accounting reset | unaffected | 0 of 28 | 0.0 | $0 | $0 |
| ENG-005 Lease-file review | unaffected | 0 of 24 | 0.0 | $0 | $0 |
| ENG-006 Fleet maintenance integration | unaffected | 0 of 18 | 0.0 | $0 | $0 |
| ENG-007 Distribution supervisor training | slowed | 2 of 15 | 4.0 | $0 | $430 |

Milestones inside the outage:

- ENG-002: 2027-01-12: Field crews repeat the low-connectivity test before the sponsor releases the next operating companies.

Still available, with how many affected people already hold an account:

- E-signature: HR and procurement e-signature (0)
- Video meetings: Marketing video meetings (9)

## S2. Identity and access down firm-wide for four hours

Nobody can sign in for four hours on January 13, 2027. Which engagements keep working?

Unavailable to the people in scope: Analytics workspace, Chargeability reporting, Client file transfer, Client relationship management, Code repository, Device management, Diagramming, Document management, E-signature, Email and calendar, Engagement and staffing, Finance and billing, HR directory, IT service desk, Identity and access, Learning platform, Legal research platform, License management, Payroll, Procurement and vendors, Proposal library, Remote access, Team chat, Time and expense, Travel booking, Video meetings. 1 working day(s), 4 hours per person.

People affected 1,000. Client hours lost 2,105.0. Revenue lost $244,742. Fixed fee cost absorbed $91,490. Internal cost $137,400. Invoices delayed 0 ($0 billed later).

| Engagement | Status | People affected | Hours lost | Revenue lost | Cost absorbed |
|---|---|---:|---:|---:|---:|
| ENG-001 Branch systems consolidation | stopped | 230 of 230 | 920.0 | $189,341 | $0 |
| ENG-002 Field service platform rollout | stopped | 185 of 185 | 740.0 | $0 | $70,420 |
| ENG-003 Commercial loan integration | slowed | 150 of 150 | 150.0 | $32,145 | $0 |
| ENG-004 Plant cost accounting reset | stopped | 28 of 28 | 112.0 | $0 | $11,300 |
| ENG-005 Lease-file review | stopped | 24 of 24 | 96.0 | $23,256 | $0 |
| ENG-006 Fleet maintenance integration | stopped | 18 of 18 | 72.0 | $0 | $8,080 |
| ENG-007 Distribution supervisor training | slowed | 15 of 15 | 15.0 | $0 | $1,690 |

Still available, with how many affected people already hold an account:

- E-signature: HR and procurement e-signature (0)
- Video meetings: Marketing video meetings (90)

## S3. Remote access down for one day

Remote access fails on January 14, 2027. Who is cut off, and which milestones fall that day?

Unavailable to the people in scope: Remote access. 1 working day(s), 8 hours per person.

Remote staff also lose: Analytics workspace, Chargeability reporting, Client file transfer, Client relationship management, Code repository, Device management, Diagramming, Document management, E-signature, Email and calendar, Engagement and staffing, Finance and billing, HR directory, IT service desk, Identity and access, Learning platform, Legal research platform, License management, Payroll, Procurement and vendors, Proposal library, Team chat, Time and expense, Travel booking, Video meetings.

People affected 144. Client hours lost 704.0. Revenue lost $95,168. Fixed fee cost absorbed $27,750. Internal cost $31,160. Invoices delayed 0 ($0 billed later).

| Engagement | Status | People affected | Hours lost | Revenue lost | Cost absorbed |
|---|---|---:|---:|---:|---:|
| ENG-001 Branch systems consolidation | slowed | 46 of 230 | 368.0 | $76,701 | $0 |
| ENG-002 Field service platform rollout | slowed | 25 of 185 | 200.0 | $0 | $19,960 |
| ENG-003 Commercial loan integration | slowed | 22 of 150 | 44.0 | $10,221 | $0 |
| ENG-004 Plant cost accounting reset | slowed | 4 of 28 | 32.0 | $0 | $4,200 |
| ENG-005 Lease-file review | slowed | 4 of 24 | 32.0 | $8,246 | $0 |
| ENG-006 Fleet maintenance integration | slowed | 3 of 18 | 24.0 | $0 | $3,200 |
| ENG-007 Distribution supervisor training | slowed | 2 of 15 | 4.0 | $0 | $390 |

Milestones inside the outage:

- ENG-002: 2027-01-14: Operating company 6 live and accepted ($8,700,000 billing milestone)
- ENG-005: 2027-01-14: Servicing operations samples the next batch and client counsel reviews the ambiguous terms queue.

Still available, with how many affected people already hold an account:

- E-signature: HR and procurement e-signature (0)
- Video meetings: Marketing video meetings (12)

## S4. Finance and billing down for the first week of January

Finance and billing is down from January 4 to 8, 2027. Which invoices would be issued late, and what is their combined face value?

Unavailable to the people in scope: Finance and billing. 5 working day(s), 40 hours per person.

People affected 0. Client hours lost 0.0. Revenue lost $0. Fixed fee cost absorbed $0. Internal cost $0. Invoices delayed 4 ($15,772,349 billed later).

| Engagement | Status | People affected | Hours lost | Revenue lost | Cost absorbed |
|---|---|---:|---:|---:|---:|
| ENG-001 Branch systems consolidation | unaffected | 0 of 230 | 0.0 | $0 | $0 |
| ENG-002 Field service platform rollout | unaffected | 0 of 185 | 0.0 | $0 | $0 |
| ENG-003 Commercial loan integration | unaffected | 0 of 150 | 0.0 | $0 | $0 |
| ENG-004 Plant cost accounting reset | unaffected | 0 of 28 | 0.0 | $0 | $0 |
| ENG-005 Lease-file review | unaffected | 0 of 24 | 0.0 | $0 | $0 |
| ENG-006 Fleet maintenance integration | unaffected | 0 of 18 | 0.0 | $0 | $0 |
| ENG-007 Distribution supervisor training | unaffected | 0 of 15 | 0.0 | $0 | $0 |

Invoices delayed:

- INV-0029 ENG-004 $786,000: 2027-01-04 to 2027-01-11 (7 days)
- INV-0030 ENG-001 $8,296,253: 2027-01-06 to 2027-01-11 (5 days)
- INV-0031 ENG-003 $5,666,832: 2027-01-06 to 2027-01-11 (5 days)
- INV-0032 ENG-005 $1,023,264: 2027-01-06 to 2027-01-11 (5 days)

## S5. Time and expense down while December time is approved

Time and expense is down from January 4 to 6, 2027. Which invoices slip?

Unavailable to the people in scope: Chargeability reporting, Time and expense. 3 working day(s), 24 hours per person.

People affected 0. Client hours lost 0.0. Revenue lost $0. Fixed fee cost absorbed $0. Internal cost $0. Invoices delayed 3 ($14,986,349 billed later).

| Engagement | Status | People affected | Hours lost | Revenue lost | Cost absorbed |
|---|---|---:|---:|---:|---:|
| ENG-001 Branch systems consolidation | unaffected | 0 of 230 | 0.0 | $0 | $0 |
| ENG-002 Field service platform rollout | unaffected | 0 of 185 | 0.0 | $0 | $0 |
| ENG-003 Commercial loan integration | unaffected | 0 of 150 | 0.0 | $0 | $0 |
| ENG-004 Plant cost accounting reset | unaffected | 0 of 28 | 0.0 | $0 | $0 |
| ENG-005 Lease-file review | unaffected | 0 of 24 | 0.0 | $0 | $0 |
| ENG-006 Fleet maintenance integration | unaffected | 0 of 18 | 0.0 | $0 | $0 |
| ENG-007 Distribution supervisor training | unaffected | 0 of 15 | 0.0 | $0 | $0 |

Invoices delayed:

- INV-0030 ENG-001 $8,296,253: 2027-01-06 to 2027-01-11 (5 days)
- INV-0031 ENG-003 $5,666,832: 2027-01-06 to 2027-01-11 (5 days)
- INV-0032 ENG-005 $1,023,264: 2027-01-06 to 2027-01-11 (5 days)

## S6. Document management down for two days

Document management is down on January 19 and 20, 2027. Which engagements stop?

Unavailable to the people in scope: Document management. 2 working day(s), 16 hours per person.

People affected 650. Client hours lost 3,224.0. Revenue lost $410,944. Fixed fee cost absorbed $130,460. Internal cost $0. Invoices delayed 0 ($0 billed later).

| Engagement | Status | People affected | Hours lost | Revenue lost | Cost absorbed |
|---|---|---:|---:|---:|---:|
| ENG-001 Branch systems consolidation | slowed | 230 of 230 | 920.0 | $189,341 | $0 |
| ENG-002 Field service platform rollout | slowed | 185 of 185 | 740.0 | $0 | $70,420 |
| ENG-003 Commercial loan integration | slowed | 150 of 150 | 600.0 | $128,579 | $0 |
| ENG-004 Plant cost accounting reset | stopped | 28 of 28 | 448.0 | $0 | $45,200 |
| ENG-005 Lease-file review | stopped | 24 of 24 | 384.0 | $93,024 | $0 |
| ENG-006 Fleet maintenance integration | slowed | 18 of 18 | 72.0 | $0 | $8,080 |
| ENG-007 Distribution supervisor training | slowed | 15 of 15 | 60.0 | $0 | $6,760 |

Milestones inside the outage:

- ENG-003: 2027-01-20: Bank conversion committee reviews outstanding exceptions and decides whether to release the first portfolio.
- ENG-006: 2027-01-19: The two remaining depot supervisors witness parts posting and replay tests.

## S7. Where can the firm save on software?

Where can the firm save on software, and by when must it act? Compare unrestricted savings with savings that preserve equivalent capabilities for every current account holder.

Annual software spend is $3,393,840. Unrestricted savings total $521,220 (15.4%). Keeping equivalent capabilities for every current holder saves $271,860 (8.0%). This allows migrations and includes the cost of extra seats. A cancellation without a replacement contributes nothing to the protected amount.

| Action | System | Unrestricted | Protected | Act by |
|---|---|---:|---:|---|
| retire | Marketing video meetings | $60,000 | $60,000 | 2026-12-31 |
| cancel | Industry research subscription | $120,000 | $0 | 2027-01-14 |
| right size | Survey tool | $169,440 | $48,480 | 2027-01-29 |
| right size | Analytics workspace | $84,600 | $76,200 | 2027-03-01 |
| right size | Document management | $76,680 | $76,680 | 2027-04-02 |
| retire | HR and procurement e-signature | $10,500 | $10,500 | 2027-04-30 |

- Replace Marketing video meetings with Video meetings. All 90 holders already have an account there.
- Replace HR and procurement e-signature with E-signature. Move 42 holders using 5 spare seats and 37 new seats.

6 people who have left still hold open accounts:

- Celeste Varga (EMP-001003), left 2026-11-17: 12 accounts
- Quentin Marsh (EMP-001008), left 2026-12-08: 12 accounts
- Imogen Pryce (EMP-001013), left 2026-11-17: 11 accounts
- Ivan Sokolov (EMP-001020), left 2026-10-30: 14 accounts
- Jasper Kowalczyk (EMP-001027), left 2026-10-13: 13 accounts
- Keira Doyle (EMP-001033), left 2026-12-02: 14 accounts

## S8. Collaboration vendor outage for one day

Larchmont Workplace fails on January 21, 2027, taking email, chat and video with it. What still works?

Unavailable to the people in scope: Email and calendar, Team chat, Video meetings. 1 working day(s), 8 hours per person.

People affected 650. Client hours lost 1,396.0. Revenue lost $170,588. Fixed fee cost absorbed $56,890. Internal cost $0. Invoices delayed 0 ($0 billed later).

| Engagement | Status | People affected | Hours lost | Revenue lost | Cost absorbed |
|---|---|---:|---:|---:|---:|
| ENG-001 Branch systems consolidation | slowed | 230 of 230 | 460.0 | $94,670 | $0 |
| ENG-002 Field service platform rollout | slowed | 185 of 185 | 466.0 | $0 | $43,820 |
| ENG-003 Commercial loan integration | slowed | 150 of 150 | 300.0 | $64,290 | $0 |
| ENG-004 Plant cost accounting reset | slowed | 28 of 28 | 56.0 | $0 | $5,650 |
| ENG-005 Lease-file review | slowed | 24 of 24 | 48.0 | $11,628 | $0 |
| ENG-006 Fleet maintenance integration | slowed | 18 of 18 | 36.0 | $0 | $4,040 |
| ENG-007 Distribution supervisor training | slowed | 15 of 15 | 30.0 | $0 | $3,380 |

Still available, with how many affected people already hold an account:

- Video meetings: Marketing video meetings (90)
