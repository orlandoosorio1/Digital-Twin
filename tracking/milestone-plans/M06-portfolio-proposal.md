# M06 plan revision 2 · Portfolio, workforce and scenarios

**Proposed for Director approval.** The current [approved M06 plan](M06.md) refined the renewal workspace. The Director returned that iteration for redesign and asked to see the workforce, employee profiles and the impact of a conferencing outage. This amendment would expand the prototype around those journeys. The earlier Release 1 business expectations continue to apply to the renewal.

## Try the design

Open the [clickable walkthrough](M06-portfolio-walkthrough.html) in a browser. Portfolio offers applications, people and two scenario questions. Workforce includes two representative profiles. Scenarios opens either question directly. The walkthrough uses local evidence and fixed examples. Search, full directory coverage, live calculations and graph queries are deliverables of the proposed build.

| Starting question | First action | Useful result |
|---|---|---|
| What does this organization use? | Open **Portfolio**, then an application | See its vendor, owner, documented use and dependencies. A related scenario is one click away. |
| Who is Priya Ellis? | Open **Workforce** and search for Priya | See her department, S091 assignment, ownership of Client Academy and training responsibility. Each claim links to its source. Returning restores the directory filter. |
| Who relies on conferencing during client training? | Choose **What if Meridian Meet goes offline?** | See the dependent activity, accountable owner, confirmed hosts, disputed host and wider population with potential exposure. Open the people behind each group. |
| What can we save at renewal? | Choose **How many Meet seats should we renew?** | Start at 126 supported seats, compare the signed minimum of 120, and inspect the evidence for the six additional clearances. |

## Data and simulation assumptions

The source snapshot contains 150 people across Operations (90) and Client Enablement (60). All 150 have a Meridian Meet named-host assignment. The profile uses the recorded name, person ID, department, assignments and documented responsibilities. Distinct people can occur in several roles. [People](../../fixtures/renewal-v1/people.csv) · [Assignments](../../fixtures/renewal-v1/assignments.csv) · [Ownership](../../fixtures/renewal-v1/ownership.csv)

The first outage exercise assumes that named-host meetings are unavailable during an April 2027 client training session. This falls inside the runbook’s effective period. Use Meridian Meet, the portfolio’s fictional Teams-like conferencing service. Six designated hosts have undisputed records. Ada Imani has competing records for S121. Priya Ellis is both a confirmed host and the program owner. Count unique people per group and explain overlaps. The 150 license assignments measure potential exposure. Actual attendance, outages, fallback arrangements, lost hours and business losses are unknown. [Runbook](../../fixtures/renewal-v1/training-runbook.md) · [Roster](../../fixtures/renewal-v1/training-roster.csv) · [Release register](../../fixtures/renewal-v1/release-attestations.csv)

## Implementation and ownership

The following are work packages under the amended M06 tasks. The lead owns integration, the workflow journal and the final report. The scope uses the existing local web, API and graph stack.

| Package | Owner and dependency | Responsibility and acceptance |
|---|---|---|
| U06-01a · Portfolio entry and navigation | UX and frontend, after approval | Build the portfolio home, application detail and scenario navigation. Use real links and clear destinations at desktop and phone widths. Portfolio offers both scenarios directly. Opening a directory or application makes zero renewal scenario submissions. |
| U06-02a · Workforce and profiles | Data/API and directory frontend, parallel with the shell | Deliver dataset-scoped, read-only person list/detail views. Search by name or ID, filter by department and open any of the 150 profiles, including people with no ownership. Link the original records. Back restores the filtered directory and focus. |
| U06-02b · Outage impact | Graph/API and scenario frontend, parallel with workforce after agreeing shared identifiers | Deliver a read-only impact view for the specified capability and exercise date. Trace provider, consuming application, capability and workflow with effective dates. List owners and distinct people by evidence group. Verify the six confirmed, one disputed and 150 potentially exposed against independently read original records. Exercise an expired or disconnected dependency. |
| U06-01b · Renewal migration | Frontend integration, after shell routes are agreed | Put the existing decision inside Scenarios. Retain the original financial results, exact-source links, optional 3D view and historical addresses. Opening a legacy root URL with signed/hypothetical IDs must issue only reads. Preserve selected application and fragment focus. Update the service health check to verify the new entry. |
| U06-03 · Journey and regression audit | Independent QA and reviewer, after integration | Walk from a fresh home page to a named profile, a sourced outage outcome, and a signed renewal decision. Exercise loading, empty, unavailable and invalid states, browser Back, fresh links, keyboard, reduced motion, phone widths, accessibility scans and real WebGL. Run the backend and browser suites, original financial oracle and clean-start checks. |

The lead will agree the route and data contracts before parallel edits and assign disjoint paths. A reviewer who did not implement the features will verify the finished flows. The approval requested here covers local implementation and verification of this scope. Milestone acceptance and publication follow the existing repository process.
