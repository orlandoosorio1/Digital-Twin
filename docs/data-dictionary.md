# Data dictionary

How the Osorio records fit together, the date rules they follow and how every figure can be recalculated. This document describes the data only, so it is safe to give to a system under test together with the [release 2 folder](../data/2026-12-31-r2/).

## How the records fit together

The first table links to the nine [release 1](../data/2026-12-31/) CSVs. All nine also appear in [release 2](../data/2026-12-31-r2/). Use the corresponding release 2 files for the full firm, including the 30-service catalogue.

Each CSV header gives its complete field list. IDs are text and can be joined across files without a database. Employee and sponsor IDs belong to separate populations.

| Export | Record and join keys | Business owner |
|---|---|---|
| [employees](../data/2026-12-31/employees.csv) | One employee per `employeeId`. `departmentId` identifies the home department. `managerId` references another employee and is blank for the managing partner. Includes specialty, level, employment dates and snapshot staffing status. | HR directory maintains identity and line reporting. Delivery Operations supplies staffing status. |
| [departments](../data/2026-12-31/departments.csv) | One home department per `departmentId`, with its kind and `headEmployeeId`. | HR directory |
| [systems](../data/2026-12-31/systems.csv) | One service per `systemId`, with its purpose, `ownerDepartmentId` and `ownerEmployeeId`. Ownership records express accountability. Who holds an account on each system is recorded separately, in release 2. | Named business owners |
| [clients](../data/2026-12-31/clients.csv) and [sponsors](../data/2026-12-31/sponsors.csv) | Each `sponsorId` represents an external contact at one `clientId`. | Client Accounts |
| [engagements](../data/2026-12-31/engagements.csv) | One `engagementId` per engagement. Links the client, sponsor, lead practice, partner, delivery lead and SOW. Includes dates, December position and next milestone. Quantified progress has a unit, completed count and scope. Narrative-only progress leaves those fields blank. | Engagement and staffing. Document management retains the [synthetic SOWs](../data/2026-12-31/sows/). |
| [workstreams](../data/2026-12-31/workstreams.csv) | One `workstreamId` per delivery team, linked to its engagement, participating department and lead employee. Includes its purpose, contributor role and eligible specialties (pipe-separated). | Delivery lead |
| [assignments](../data/2026-12-31/assignments.csv) | The authoritative roster. Each row identifies an employee, engagement, workstream where applicable, project role, immediate `deliveryManagerId`, effective dates and primary flag. | Engagement and staffing |
| [staffing plan](../data/2026-12-31/staffing_plan.csv) | One planned whole-person count per engagement and practice, including zeroes. Reconstruct actual staffing by joining active assignments to employee home departments. | Resource Management & Delivery Operations |

At engagement level, the delivery lead reports to the accountable partner. Both have counted primary assignments and blank workstream IDs. Workstream leads report to the delivery lead. Larger streams have team leads so individuals have a direct delivery contact. Smaller engagements use one workstream. An employee's permanent line manager remains in the employee table.

## Snapshot dates and headcount

Quarter start is October 1, 2026. Date-only fields refer to local calendar dates in `America/New_York`. A period includes its start date and excludes its end date. An empty end date has no independently scheduled end. An assignment is active only while its own period, the employee's employment period and the engagement period all cover the snapshot date. In the SOWs the last delivery day is printed inclusively.

The **client assignment rate** is the number of distinct client-practice employees with an active primary assignment divided by all client-practice employees employed on the snapshot date. Here that is **650 / 770 = 84.4%**. Each leader counts once. The denominator excludes 230 internal employees.

| Staffing status | Employees | Meaning on December 31 |
|---|---:|---|
| `client_assigned` | 650 | Active primary client assignment |
| `presales` | 50 | Proposal or presales work |
| `between_assignments` | 40 | Between primary client engagements |
| `training_or_leave` | 30 | Training or leave, recorded as a combined category |
| `internal_operations` | 230 | Member of an internal department |

In release 1, assignment records measure headcount only. Release 2 adds rates, contract values and invoices. Allocation percentages and timesheets are still not recorded. This package describes the December organization and current primary staffing. It does not reconstruct previous reporting lines or historic rosters by day.

## Release 2: operating layer

[Release 2](../data/2026-12-31-r2/) adds what outage and cost scenarios need. The baseline CSV values are preserved. The statements of work gain commercial terms. Release 2 holds the full set of files, so it can be used on its own.

| Export | What release 2 adds | Joins |
|---|---|---|
| [employees](../data/2026-12-31-r2/employees.csv) | `officeId` for everyone. 35 people who left between October 1 and December 31 have an `employmentEnd` and a blank staffing status. Headcount counts only people employed on the snapshot date. A leaver left in the quarter when their `employmentEnd` falls after October 1 and on or before December 31: an end date of October 1 means their last day was September 30. | offices |
| [assignments](../data/2026-12-31-r2/assignments.csv) | The 21 assignments leavers held, ending when they left. | |
| [offices](../data/2026-12-31-r2/offices.csv) | Headquarters, three offices and a Remote location. | |
| [holidays](../data/2026-12-31-r2/holidays.csv) | Firm holidays for 2026 and 2027. A working day is a weekday that is not a holiday. | |
| [rate_card](../data/2026-12-31-r2/rate_card.csv) | Hourly bill and cost rates by job level, in US dollars. Executives and internal professionals do not bill clients. | employees `jobLevel` |
| [engagements](../data/2026-12-31-r2/engagements.csv) | `billingType`, `contractValueUsd`, `rateDiscountPct`, `paymentTermsDays` and `workEnvironment`. The contract value is the fixed fee, or the not-to-exceed ceiling for time and materials. The discount applies only to time and materials. `firm` means the firm's own accounts and devices are used for delivery work, and `client` means the client issues them. Each statement of work says which. | |
| [billing_milestones](../data/2026-12-31-r2/billing_milestones.csv) | Fixed fee payment milestones with planned date, amount and acceptance. A pending milestone planned on or before the snapshot is late. | engagements |
| [invoices](../data/2026-12-31-r2/invoices.csv) | Every invoice issued in 2026 and those scheduled for early January. Status is `paid`, `open`, `overdue` or `scheduled`. | engagements, billing_milestones |
| [systems](../data/2026-12-31-r2/systems.csv) | Vendor, capability, tier (1 critical, 2 important, 3 standard), pricing model, annual cost, seats bought, renewal date, cancellation notice in days and `cancelByDate`, the last day to give notice: the renewal date less the notice, moved back to a working day. 18 systems are new. All vendors are fictional. | |
| [system_dependencies](../data/2026-12-31-r2/system_dependencies.csv) | Which system needs which, and whether losing it `stops` or `slows` the dependent system. | systems |
| [access_policy](../data/2026-12-31-r2/access_policy.csv) | Who should hold each system. A person qualifies when any rule matches. | systems |
| [system_access](../data/2026-12-31-r2/system_access.csv) | One row per open account, with the date it was last used. A blank date means never used. | employees, systems |
| [engagement_systems](../data/2026-12-31-r2/engagement_systems.csv) | Which systems each engagement or workstream needs, and whether losing one `stops` or `slows` the work. A blank workstream means the whole team. | engagements, workstreams, systems |

Every figure can be recalculated from the CSVs with these rules:

- A working day has 8 hours, recorded as `hoursPerWorkingDay` in the manifest. Billed hours are working days on assignment times 8. Individual leave is not modeled.
- A time invoice covers one calendar month. It equals billed hours times the bill rate for each person's level, less the engagement discount, and goes out on the third working day of the next month.
- A milestone invoice equals the milestone amount and goes out two working days after acceptance. Fixed fee milestones add up to the contract value.
- Use discounted roster fees for time and materials and undiscounted roster fees for fixed contracts. Add 5% to each estimate. Round to three significant figures, up for time and materials ceilings and to the nearest for fixed fees.
- Systems that depend on Identity and access with effect `stops` use firm sign-in. Staff in the Remote location reach all of them through Remote access, so their Remote access use is at least as recent as their use of any firm sign-in system. Everyone else is assumed to work from their home office.
