# Client Enablement training runbook

Fictional enterprise record. Revision 2027.1, issued 2026-10-28.

## §2 Training calendar and ownership

Client Enablement delivers its client training program through Client Academy every April and October. Priya Ellis owns the program and approves host coverage for both sessions.

- id: req:client-training
- title: Semiannual client training
- cadence: April and October
- ownerId: P091
- consumerId: app:academy
- capability: named-host
- validFrom: 2027-01-01
- validTo: 2028-01-01

## §3 Live class hosting

Client Academy uses a Meridian Meet session for each live class. Each designated trainer must have an individual named-host seat to open the session and run it for clients.

- id: dep:academy-meet
- consumerId: app:academy
- providerId: app:meet
- requirementId: req:client-training
- capability: named-host
- purpose: Live client class hosting
- validFrom: 2027-01-01
- validTo: 2028-01-01
