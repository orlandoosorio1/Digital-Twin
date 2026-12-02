"""Independent acceptance criteria from the approved December 2026 company brief."""

from datetime import date

AS_OF = date(2026, 12, 31)
PRACTICES = ("TECH", "FINADV", "OPS", "LEGAL", "CHANGE", "DATA")

HEADCOUNT = {
    "TECH": 245, "FINADV": 155, "OPS": 125, "LEGAL": 95, "CHANGE": 80, "DATA": 70,
    "SALES": 60, "RESOURCE": 38, "HR": 34, "FIN": 32, "IT": 33, "RISK": 18,
    "EXEC": 15,
}

STAFFED = dict(zip(PRACTICES, (206, 131, 102, 77, 76, 58)))

# This is the plan handed off before any individuals were allocated. Matrix
# tests reconstruct each cell by joining the delivered CSV records.
PORTFOLIO = {
    "Harlan Industrial Supply Co.": (
        "Branch systems consolidation", "TECH", (95, 55, 30, 0, 27, 23)),
    "Allegheny Field Services Group": (
        "Field service platform rollout", "OPS", (76, 0, 53, 0, 34, 22)),
    "Fairmont Harbor Bancshares": (
        "Commercial loan integration", "FINADV", (17, 48, 19, 53, 0, 13)),
    "Dalton Paper & Packaging": (
        "Plant cost accounting reset", "FINADV", (0, 28, 0, 0, 0, 0)),
    "Morrow Equipment Leasing": (
        "Lease-file review", "LEGAL", (0, 0, 0, 24, 0, 0)),
    "Northline Refrigerated Transport": (
        "Fleet maintenance integration", "TECH", (18, 0, 0, 0, 0, 0)),
    "Bellford Home & Hardware": (
        "Distribution supervisor training", "CHANGE", (0, 0, 0, 0, 15, 0)),
}

SYSTEM_NAMES = (
    "HR directory", "Identity and access", "Email and calendar", "Document management",
    "Engagement and staffing", "Time and expense", "Chargeability reporting",
    "Finance and billing", "IT service desk", "Procurement and vendors",
    "License management", "Legal research platform",
)

SYSTEM_OWNERS = (
    ("HR", "People Systems Manager"), ("IT", "Identity and Access Manager"),
    ("IT", "Collaboration Services Manager"), ("RISK", "Information Governance Manager"),
    ("RESOURCE", "Resource Planning Manager"), ("FIN", "Project Accounting Manager"),
    ("RESOURCE", "Delivery Analytics Manager"), ("FIN", "Financial Controller"),
    ("IT", "Service Desk Manager"), ("FIN", "Procurement Manager"),
    ("IT", "Software Asset Manager"), ("LEGAL", "Director of Legal Research and Review"),
)
