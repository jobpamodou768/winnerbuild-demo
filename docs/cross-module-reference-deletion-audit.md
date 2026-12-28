# WinnerBuild cross-module reference and deletion audit

**Repository:** `jobpamodou768/winnerbuild-demo`  
**Audit branch:** `audit/cross-module-reference-deletion`  
**Baseline:** `integration/winnerbuild-master`  
**Scope:** browser-local prototype records only. No production repository, database, or deployment was changed.

## Ownership boundaries

| Owning module | Records / references reviewed | Integrity rule |
|---|---|---|
| Projects | Company project register; project-linked records throughout the workspace | Project ID is the stable link. Project deletion must be blocked while any dependent record still refers to it. |
| Clients & Contracts | Client profiles; contract records; contract-to-client and optional contract-to-project links | A client with a linked contract cannot be deleted. Contract project labels resolve from the current project record by project ID rather than relying on a stale copied name. |
| Workforce | Worker profiles, assignments, attendance, work progress and pay records | A worker profile cannot be deleted while any assignment, attendance, work-progress or pay record refers to it. |
| Estimating | Estimates and estimate line references to technical quantities | An estimate cannot be deleted while a downstream record refers to its estimate ID. |
| Technical Workflow | Project measurement records and their drawing/source references | Deleting a technical source marks linked estimates for source review and withdraws their procurement approval. Downstream procurement validation fails closed when a source is missing or changed. |
| Drawing Studio / Drawing Editor | Drawing revisions and project drawing sheets | Revisions are retained and superseded rather than overwritten; linked estimate quantities are flagged for review when a drawing revision is superseded. |
| Procurement | Suppliers, inventory items, purchase orders, receipts, stock movements, returns, replacements and equipment allocations | Purchase orders retain estimate and technical-source references. Receipt, return, replacement and stock-movement reconciliation checks protect the linked lifecycle. |
| Project Schedule / Delivery Controls | Milestones, progress observations, risks, delays, variations and recovery plans | Records carry project IDs; milestone-linked records must resolve to a milestone belonging to the same project. |
| Equipment Assets | Individual assets, asset events and equipment financial-event allocations | Assets resolve to accepted receipts and purchase orders; lifecycle history is retained instead of deleting disposed or returned assets. |
| Finance | Cash transactions, obligations, project budgets and reconciliations | Finance source files were not changed in this audit. Existing reversal and reconciliation controls remain in place. |

## Findings and changes

### 1. Project deletion could orphan references — fixed on audit branch

Previously, the Projects module removed a project from `company().projects` without checking the other module records. This could leave dangling `projectId` or `sourceProjectId` values in contracts, budgets, cash entries, workforce, estimates, procurement, drawings, schedule, technical records and other workspace data.

The project deletion path now recursively scans the selected company workspace for those reference fields (excluding the owning project register) and blocks deletion when references exist. It reports the affected record groups and makes no changes. Project detail/edit lookup and deletion fail closed when the project ID is missing or duplicated.

### 2. Estimate deletion could break Procurement links — fixed on audit branch

Previously, an estimate could be deleted even when a purchase order or stock movement retained its `estimateId`. Estimate edit and deletion now scan other company-owned records for `estimateId` and `sourceEstimateId` references and block changes until dependent records are resolved in their owning modules. This protects purchase-order line indexes and the saved source snapshot from silent changes. Estimate lookups also fail closed for missing or duplicate IDs.

### 3. Worker deletion omitted work-progress records — fixed on audit branch

Previously, worker deletion checked assignments, attendance and pay records but omitted `workProgressRecords`. The guard now includes work-progress references and fails closed if the worker ID is missing or duplicated.

### 4. Contract project labels could become stale after project rename — fixed on audit branch

Contract views previously displayed the saved `projectName` snapshot. Contract list and detail views now resolve the current project name from the contract's `projectId`, without rewriting contract records or transferring ownership of contract data to the Projects module. Client and contract record lookup also rejects ambiguous duplicate IDs.

## Existing protections retained

- Client deletion is blocked while a contract references that client.
- Technical source deletion flags dependent estimates for review and withdraws procurement approval.
- Procurement validates the estimate line, technical source, project ID and drawing revision before accepting linked orders or consumption.
- Drawing revisions are retained as history and superseded rather than overwritten.
- Building-design subrecord edits/removals are captured by the saved design input signature; saving changed design inputs advances the revision, so older Technical Workflow quantity snapshots no longer pass the current-revision checks.
- Purchase-order, receipt, supplier-return, replacement and stock-movement integrity checks remain in their owning modules.
- Equipment assets and asset events are retained through lifecycle transitions; disposal and return are status changes, not destructive deletion.
- Finance code was not modified.

## Regression coverage added

`tests/project-reference-integrity.spec.js` adds four Playwright scenarios:

1. Project deletion is blocked when a work-progress record references the project.
2. Renaming a project updates the displayed project label in contract views through the stable project ID.
3. Estimate deletion is blocked when a purchase order references the estimate.
4. Estimate editing is blocked when a purchase order depends on its saved estimate snapshot.
5. Worker deletion is blocked when a work-progress record references the worker.

## Verification boundary

- Source changes and the new test file were committed to the isolated audit branch.
- The branch is seven commits ahead of `integration/winnerbuild-master` and has no divergence from that baseline.
- The Playwright tests have **not** been executed. No GitHub Actions workflow was triggered.
- This is not browser-runtime verification, backend authorization, tenant isolation, immutable audit logging, or production-readiness certification.
- Finance files were not changed. No merge to `main`, production deployment, or paid build activity was performed.

## Remaining audit work

- Review every module's edit/update paths for stable IDs and dependent snapshots, especially supplier/item/worker references.
- Add corruption/tamper-state tests for duplicate IDs, missing linked records, cross-project milestone links and nested source references.
- Review company switching and workspace export/import for cross-tenant reference leakage.
- Keep destructive actions fail-closed; prefer status transitions or retained history for records with operational or financial dependencies.
