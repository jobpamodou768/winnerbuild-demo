# WinnerBuild Connected Construction Workflow Standard

Status: product requirement and implementation standard
Scope: all modules, trades and project stages
First guided implementation: Setting-Out Assistant (nine-stage site workflow)

## Product rule

WinnerBuild is one connected construction operating system. Each project must carry information from the source drawing through measurement, estimating, procurement, site execution, inspection, finance, reporting and handover. A module is not considered complete merely because it has a navigation item, calculator, data-entry form or link to another module.

Every stage must explain what the user needs to do, why it matters, how to do it, what evidence is required, what must be checked, what can go wrong, when to stop and who can authorise the next step.

## Required workflow structure for every module

Each operational workflow must provide:

1. **Purpose and outcome** — plain-language explanation of the stage and what a correct completion produces.
2. **Prerequisites** — project information, drawings/revisions, permissions, materials, tools, people, site conditions and approvals required before starting.
3. **Step-by-step actions** — ordered practical instructions, including what to inspect, enter, measure, calculate, mark, issue or record.
4. **Required inputs** — units, source documents, responsible person, dates, references and mandatory fields. Explain how to obtain each input.
5. **Calculations and methods** — formula, units, assumptions, worked examples where useful, rounding rules and limitations. Never hide assumptions.
6. **Checks and acceptance criteria** — what to compare, how to verify independently, what evidence to retain and which project specification or professional instruction controls tolerances.
7. **Stop / escalation conditions** — missing or conflicting information, unsafe conditions, failed checks, unapproved changes and decisions reserved to qualified or authorised people.
8. **Outputs and records** — generated schedules, measurements, quantities, checklists, photographs, approvals, purchase requests, inspection records or reports.
9. **Handover to the next stage** — exactly which approved data is transferred, its source/revision, who receives it and what remains unresolved.
10. **Change and rework handling** — how revisions affect downstream estimates, orders, site work and records without overwriting history.
11. **Learning support** — definitions, diagrams or examples, common mistakes, guided practice and accessible language suitable for new entrants.
12. **Progress and audit trail** — project-scoped progress, accountable actor, timestamps, evidence and status. A checked box is not professional certification or proof that work occurred.

## Connected project data rules

- Every record belongs to a project and workspace; no cross-workspace leakage or implicit identity matching.
- Drawing-derived data must retain drawing number, discipline, revision, sheet/reference and the date/source from which it was read.
- Distinguish design quantities, calculated quantities, estimated quantities, ordered quantities, delivered quantities, accepted quantities, issued quantities, installed quantities and measured completed quantities.
- Never treat a quotation as an order, an order as a delivery, a delivery as accepted stock, or a planned quantity as installed work.
- Preserve original values and revision history. Corrections create traceable amendments rather than silent overwrites.
- A changed drawing must identify potentially affected measurements, estimates, purchase orders, setting-out, work packages and completed work for review.
- AI readings and recommendations must show confidence/uncertainty and require human confirmation before affecting approved quantities, cost, procurement or construction.
- Permissions, separation of duties, approvals, tenant isolation and audit requirements apply to every module and handoff.
- Site capture should be offline-aware, with clear pending/synced/conflict states and safe retry behaviour.
- Never invent dimensions, specifications, survey tolerances, engineering decisions, statutory approvals or missing project facts.

## Connected lifecycle and handoff contract

| Stage | Required usable detail | Output to next stage |
|---|---|---|
| Plan upload and register | File intake, file type/size validation, project/sheet classification, source, revision, issue date, status, security and replacement history | Controlled drawing set and sheet register |
| Plan Reader | Multi-sheet viewing, zoom/pan/rotate, page/sheet navigation, scale calibration, written dimension capture, symbol/legend/specification reading, confidence and human confirmation | Confirmed geometry, dimensions, levels, notes and source references |
| Quantity takeoff | Measurement methods, openings/deductions, waste/allowances, units, formulas and traceable markups | Reviewed quantities by work item, trade and drawing revision |
| Estimating and BoQ | Labour/material/equipment build-ups, rates, wastage, overheads, taxes where applicable, exclusions, assumptions and versioning | Approved estimate, budget and procurement schedule |
| Supplier sourcing | Material specifications, like-for-like comparison, quote validity, delivery location, compliance and supplier evaluation | Selected supplier recommendation and approved purchase request |
| Procurement | Purchase approvals, purchase orders, delivery schedules, amendments, returns and supplier invoice matching | Authorised order and expected delivery |
| Setting Out | Site/drawing checks, boundary and control, datum, baseline, offsets, grids, corners, diagonals, levels, profiles, independent checks, excavation handover and as-set-out record | Checked position/level records and construction release status |
| Site preparation and construction | Method statements, sequence, trade work packages, labour/equipment, materials issue, daily records, hold points and progress measurement | Actual work, consumption, progress and site evidence |
| Inspection and quality | Inspection/test plans, checklists, measurements, photographs, defects, corrective action, reinspection and authorised release | Accepted work or recorded nonconformance |
| Finance and commercial | Commitments, goods received, invoices, certificates, payments, retention, variations, refunds and reconciliation | Reconciled project cost and liabilities |
| Reports and handover | As-built information, outstanding work, test certificates, approvals, warranties, manuals, keys and maintenance schedule | Controlled handover pack and continuing maintenance record |

## Setting-Out workflow acceptance checklist

The Setting-Out Assistant must guide a user through all nine stages:

1. Confirm the information before going to site.
2. Inspect and prepare the site.
3. Establish and verify control points and datum.
4. Read the building layout and plan the setting-out.
5. Set the baseline, building position and profiles.
6. Check squareness, dimensions and grid geometry.
7. Transfer levels and vertical control.
8. Hand over for excavation and foundation work.
9. Complete the setting-out record and release.

For each stage, the app must show its purpose, ordered actions, review checklist, stop conditions and expected output. It must distinguish horizontal position from vertical levels; keep internal clear ceiling height separate from floor-to-floor, eaves, roof-edge and ridge levels; and avoid universal tolerances where the project specification or responsible surveyor must define them.

## Completion standard

A module may be described as **implemented** only when its workflow, data capture, validation, evidence, permissions, history, downstream handoff and failure handling are implemented.

A module may be described as **verified** only after the appropriate automated and human tests have actually been performed. Source inspection alone must be reported as source-level verification, not successful browser or site operation.

The current Setting-Out guided checklist is a local prototype feature. Its checklist progress is stored with the selected local demonstration project; it does not yet provide server-backed multi-user progress, verified actor identity, professional sign-off or certified survey records.
