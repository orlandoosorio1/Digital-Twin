import type { Effect, Engagement, Invoice, JobLevel, Milestone, StaffingStatus, System } from "./model";

export const STAFFING_STATUS: Record<StaffingStatus, string> = {
  client_assigned: "On client work",
  presales: "Presales",
  between_assignments: "Between assignments",
  training_or_leave: "Training or leave",
  internal_operations: "Internal operations",
};

/** Job levels from most to least senior. */
export const JOB_LEVELS: JobLevel[] = [
  "executive",
  "partner",
  "director",
  "manager",
  "senior",
  "consultant",
  "associate",
  "professional",
];

export const JOB_LEVEL: Record<JobLevel, string> = {
  executive: "Executive",
  partner: "Partner",
  director: "Director",
  manager: "Manager",
  senior: "Senior",
  consultant: "Consultant",
  associate: "Associate",
  professional: "Professional",
};

export const BILLING_TYPE: Record<Engagement["billingType"], string> = {
  time_and_materials: "Time and materials",
  fixed_fee: "Fixed fee",
};

export const WORK_ENVIRONMENT: Record<Engagement["workEnvironment"], string> = {
  firm: "Firm-issued accounts and devices",
  client: "Client-issued accounts and devices",
};

export const TIER: Record<System["tier"], string> = {
  1: "1 · Critical",
  2: "2 · Important",
  3: "3 · Standard",
};

export const PRICING_MODEL: Record<System["pricingModel"], string> = {
  per_user: "Per user",
  per_device: "Per device",
  flat: "Flat fee",
};

export const EFFECT: Record<Effect, string> = {
  stops: "Stops the work",
  slows: "Slows the work",
};

export const INVOICE_STATUS: Record<Invoice["status"], string> = {
  paid: "Paid",
  open: "Open",
  overdue: "Overdue",
  scheduled: "Scheduled",
};

export const MILESTONE_STATUS: Record<Milestone["status"], string> = {
  achieved: "Accepted",
  pending: "Pending",
};

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usdCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });
const integer = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 });

/** "$164,000,000" */
export const formatUsd = (amount: number): string => usd.format(amount);
/** "$4,727,606.40" */
export const formatUsdCents = (amount: number): string => usdCents.format(amount);
/** "12,483" */
export const formatCount = (value: number): string => integer.format(value);
/** "84%" */
export const formatPercent = (share: number): string => percent.format(share);

/** "1 person", "650 people" */
export const people = (count: number): string => `${formatCount(count)} ${count === 1 ? "person" : "people"}`;
