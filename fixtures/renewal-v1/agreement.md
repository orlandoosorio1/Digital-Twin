# Meridian Meet named-host subscription agreement

Fictional enterprise record. Revision A, issued 2025-12-01.

## §1 Subscription schedule

Meridian Cloud supplies Meridian Meet named-host seats. Procurement renews this subscription in US dollars on the date below.

- id: contract:meet-host
- applicationId: app:meet
- vendorId: vendor:meridian
- sku: MEET-NAMED-HOST
- currency: USD
- renewalOn: 2027-01-01

## §2.1 Purchased seats for 2026

The enterprise purchases 150 individually assigned named-host seats for calendar year 2026.

- id: term:current-quantity
- instrumentId: instrument:agreement
- key: purchased_seats
- valueInt: 150
- unit: seats
- validFrom: 2026-01-01
- validTo: 2027-01-01

## §2.2 Monthly seat price

The fee is USD 12.00 per named-host seat per month. The same rate continues into the renewal term.

- id: term:seat-price
- instrumentId: instrument:agreement
- key: price_usd_cents_per_seat_month
- valueInt: 1200
- unit: USD_cents_per_seat_month
- validFrom: 2026-01-01

## §3.1 Renewal minimum

Each renewal from January 2027 has a minimum purchase of 100 named-host seats.

- id: term:base-minimum
- instrumentId: instrument:agreement
- key: min_seats
- valueInt: 100
- unit: seats
- validFrom: 2027-01-01

## §4 Execution

Procurement and Meridian Cloud executed revision A on 1 December 2025.

- id: instrument:agreement
- kind: agreement
- contractId: contract:meet-host
- status: signed
- signedOn: 2025-12-01
