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

## Supplier, inventory, equipment and workforce edit consistency

### Supplier master records

The current Procurement supplier register exposes supplier creation and read/search only; there is no supplier edit or delete action. Existing supplier IDs are validated as unique before new inventory items and purchase orders are created. Supplier quotations and purchase orders retain supplier IDs, and downstream invoice / receipt reconciliation checks the linked supplier identity. This avoids silent mutation today, but a future supplier correction workflow must preserve the old supplier identity in historical transactions and should use a controlled merge/alias process rather than reassigning old orders.

### Inventory master records

The current inventory register exposes item creation and read/search only; there is no item edit or delete action. Inventory IDs are referenced by purchase orders, receipts, stock movements, supplier returns/replacements, allocations and equipment assets. Stock reconciliation fails closed when item references or movement identifiers are invalid. A future item correction workflow must not rewrite an item's kind, unit or identity after transactions exist; use a controlled replacement/merge with explicit conversion and retained history instead.

### Equipment assets

The equipment register has no direct edit or delete action for asset identity fields (tag, serial, item, order, receipt, invoice, ownership and acquisition cost). Changes to location, custodian, condition and lifecycle state are recorded through dated asset events, which retain the asset ID and event history. Asset lifecycle validation continues to check the accepted receipt, purchase order, inventory item and invoice references. Do not add destructive asset deletion; use lifecycle transitions and retained history.

### Workforce identity — additional protection implemented

Worker profiles can be edited, while assignments, attendance, work-progress and pay records retain a worker ID and display the current profile name/trade. Previously, changing a worker's name or trade could silently relabel historical records. The worker editor now blocks name or trade changes whenever any of those operational records reference the worker. Other profile fields (availability, skills and work-related notes) remain editable. Missing or duplicate worker IDs fail closed during edit. A verified identity correction will require a separate, auditable correction process rather than an ordinary profile edit.

### Supplier and inventory future-work limitation

The absence of edit/delete controls protects references by making these master records effectively immutable in the current demo, but it is not a complete lifecycle-management interface. Before real deployment, add explicit deactivation, duplicate-resolution and authorised correction workflows that preserve transaction snapshots and never rewrite historical supplier/item identity.



### Technical quantities and trade-package identity — additional safeguards

- Technical Quantity Register creation now requires the selected project ID to resolve exactly once. New records are blocked if the existing technical register contains missing or duplicate IDs, if the selected drawing revision does not resolve exactly once inside the selected project, or if the generated record ID collides.
- The shared `WBAddTechnicalRecord` entry point applies the same project and register identity checks. This protects quantities created by calculators and the coordinated starter-plan workflow, not only manual form submissions.
- Trade-plan package saving now requires one uniquely identified project, valid and unique package IDs, non-empty package revision metadata, and unique drawing-sheet IDs for that project. Linked drawings must resolve exactly once within that project. Package revision labels remain unique per project, and generated package ID collisions are blocked.
- Drawing lookup in the trade package view no longer silently selects the first match when duplicate sheet IDs exist.
- Existing technical records, package revisions and drawing sheets are preserved when a guard fails. No automatic repair, reassignment or deletion is performed.
- These safeguards are browser-local prototype checks. The new Playwright scenarios are authored but have not been executed; backend uniqueness and authorization controls remain outside this demo audit.

### Drawing editor workspace and sheet identity — additional safeguard

- Review found that an unsaved drawing could remain in the editor's in-memory state after a company workspace switch was cancelled. The Save action previously relied on the remembered project ID and could therefore attempt to write the old drawing into the newly active company workspace.
- Drawing-sheet saves now fail closed unless the editor's remembered company ID matches the currently selected company, the selected project ID resolves exactly once, and an existing sheet ID resolves exactly once.
- Existing sheet updates are blocked if the sheet belongs to a different project. New sheet creation is blocked if its generated ID already exists. No existing drawing sheet or drawing revision was deleted or rewritten by this safeguard.
- This is a browser-local guard. Company switching, duplicate/corrupt record states and save blocking still require browser execution; no runtime test has been run in this batch.

### Company workspace isolation — fourth batch

- The main workspace resolver no longer silently falls back to the first company when the active company ID is missing or ambiguous. It returns a non-persistent unavailable-workspace placeholder instead of exposing another company's records.
- The dashboard pauses normal workspace rendering when company IDs are missing/duplicated or the active company cannot be uniquely resolved, and displays a recovery warning. It does not rewrite the company register.
- Company dropdown changes and direct switch actions now accept only an ID that resolves to exactly one company. New company creation refuses a colliding generated ID.
- The existing JSON export is a whole-browser demo backup containing all local company workspaces; it is not a company-scoped export and must not be shared as though it belongs to one tenant. No import workflow exists in this demo.
- Added two Playwright scenarios for a missing active company and duplicate company IDs. Browser execution remains pending.

### Equipment corruption regression coverage — fifth batch

- Added a regression scenario that seeds an equipment asset with missing item, purchase-order and accepted-receipt references. The Individual Asset Register must show an integrity warning, disable new registration and preserve the orphaned record for reconciliation.
- Added a scenario for a newly registered asset whose original registration event has disappeared. The register must warn that the registration history is incomplete, disable further registration and preserve both the asset and its remaining event history without auto-repair.
- These are authored Playwright tests only. They have not been executed in a browser; their runtime behaviour remains unverified.

### Existing procurement and equipment corruption guards confirmed

- Purchase-order creation already refuses to proceed when an existing order has a missing supplier, inventory item or estimate-line reference, or duplicated order identifiers.
- Stock reconciliation returns an invalid balance when stock movements have duplicate/missing IDs, reference missing inventory items, or receipts and orders do not reconcile. Receipt validation also checks that the receipt's supplier, item, project and source references match its purchase order.
- Equipment validation checks that an asset's accepted receipt, purchase order, inventory item and invoice references resolve consistently. Asset events with missing assets, duplicate event IDs or invalid chronology are rejected.
- These controls were inspected and retained; this batch did not rewrite procurement or equipment history. Corrupted records remain for authorised reconciliation rather than being auto-deleted.

### Corruption and recovery checks — third batch

- The schedule module now requires a uniquely identified project before creating a milestone. Progress updates fail closed unless the milestone ID resolves exactly once and its project ID resolves exactly once.
- A linked work-progress evidence record must also resolve exactly once and match the milestone's project and milestone IDs. Duplicate evidence IDs are not accepted as proof.
- Delivery-control records now require a unique project ID. Optional milestone links must resolve exactly once and belong to that same project; cross-project, missing and duplicated milestone IDs are rejected.
- Recovery plans now require any selected delay event to resolve exactly once and belong to the same project.
- These guards operate only inside the currently selected company workspace. They do not transfer records between companies or scan another company's private workspace.
- The checks block new writes and preserve corrupted historical records for reconciliation; they do not silently delete, rewrite or repair them.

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

`tests/project-reference-integrity.spec.js` contains forty-three Playwright scenarios:

1. Project deletion is blocked when a work-progress record references the project.
2. Renaming a project updates the displayed project label in contract views through the stable project ID.
3. Estimate deletion is blocked when a purchase order references the estimate.
4. Estimate editing is blocked when a purchase order depends on its saved estimate snapshot.
5. Worker deletion is blocked when a work-progress record references the worker.
6. Worker name/trade edits are blocked when an assignment, attendance, work-progress or pay record references the worker.
7. Progress updates are blocked when a milestone ID is duplicated.
8. Delivery-control records are blocked when a milestone belongs to another project.
9. Progress updates are blocked when the milestone points to a missing project.
10. A missing active company ID does not fall back to another company's workspace.
11. Duplicate company IDs pause workspace access.
12. Equipment asset operations are blocked when accepted-receipt and upstream references are missing.
13. Equipment asset operations are blocked when a newly registered asset has lost its original registration event.
14. Delivery receipt creation is blocked when an open purchase order has a missing supplier reference.
15. Delivery receipt creation is blocked when an open purchase order has a missing inventory item reference.
16. A new delivery is blocked when an existing receipt's supplier disagrees with its purchase order.
17. Opening a supplier evaluation is blocked when evaluation IDs are duplicated.
18. Supplier quotation creation is blocked when supplier IDs are duplicated.
19. Technical quantity creation is blocked when the selected project ID is duplicated.
20. Technical quantity creation is blocked when existing technical record IDs are duplicated.
21. Starter-plan design saves are blocked when the selected project ID is duplicated.
22. Starter-plan design saves are blocked when building-design IDs are duplicated.
23. Starter-plan generation is blocked when a drawing number is duplicated within an existing design revision.
24. A site-input change creates a new starter-plan revision while preserving an earlier Technical Workflow quantity snapshot.
25. Starter-plan saves are blocked when more than one building design is registered for the same project.
26. Starter-plan generation is blocked when historical generated sheets point to a different or missing design identity.
27. A malformed building-design register is preserved and blocks a save.
28. A malformed drawing-sheet register is preserved and blocks generation.
29. The shared current-drawing resolver excludes superseded revisions and returns only the latest active drawing set.
30. The shared current-drawing resolver fails closed on duplicate drawing-sheet IDs.
31. The shared current-drawing resolver fails closed on duplicate drawing numbers within a revision.
32. The shared current-drawing resolver rejects drawing sheets whose design identity disagrees with the saved building design.
33. The shared current-drawing resolver rejects a drawing-sheet ID duplicated across different projects.

34. Drawing Editor cannot overwrite a coordinated drawing sheet and erase its revision metadata.
35. Technical Workflow offers only current drawing revisions and flags previously accepted quantities linked to superseded drawings.

## Coordinated starter-plan generator safeguards

- The generator no longer silently selects the first project when the drawing-project selector is empty; a project must be explicitly selected.
- Building-design saves require every project ID and building-design ID to be present and unique, one design per project, and every design to reference an existing project. Ambiguous or orphaned registers fail closed.
- Loading a design refuses ambiguous identity and clears stale editor content rather than showing the first matching record.
- Existing drawing-sheet IDs must be present and unique. Generated sheets must have valid revision metadata, and drawing numbers must be unique within each design revision. Manual sheets are checked for stable IDs but are not misclassified as generated revisions.
- Generated sheet IDs are checked for collision before any new sheets are appended. Prior sheets are only treated as revisions of the current design when their design identity matches.
- Historical generated sheets that point to a different or missing design identity block generation for manual reconciliation; they are not silently orphaned or superseded under another design.
- Malformed building-design or drawing-sheet registers are preserved and rejected; the generator does not replace corrupted objects with empty arrays.
- The package signature now includes site survey, structural design, surveyed boundary points, structural reference locations and foundation quantities, so those changes cannot be mistaken for an unchanged drawing package.
- Existing technical quantity records are not rewritten when a new design revision is generated; their original source reference, revision and quantity snapshot remain attached to the earlier record. Current-revision checks can therefore distinguish old quantities from the latest design.
- These remain browser-local safeguards. They do not establish backend uniqueness, authorization, immutable audit history or production tenant isolation.

## Drawing revision hand-off safeguards

- The coordinated starter-plan module now exposes one shared `WBGetDrawingRevisions(projectId)` resolver for downstream modules. It requires an unambiguous project/design register, stable unique sheet IDs, valid revision metadata, consistent design identity and unique drawing numbers in the current revision.
- The resolver excludes records marked superseded by either package state or workflow status, and returns only the highest active design revision. Ambiguous or malformed drawing data returns no selectable current drawings.
- Drawing-sheet IDs are checked across the entire local company workspace, not only within the selected project, so cross-project ID collisions fail closed.
- `WBGetCoordinatedPackageStatus` now derives its active sheet count and revision from the same resolver, so summary counts cannot independently treat superseded records as current.
- Estimating now requires exactly one current drawing match for linked technical source lines during save and procurement-approval checks; a stale or ambiguous drawing reference blocks the operation.
- Procurement's existing source-review checks consume the shared current-drawing resolver and therefore reject old drawing references when validating linked purchase orders, consumption and source movements.
- The trade-plan package now uses the shared current-drawing resolver and requires explicit project selection. It no longer silently selects the first project when the selector is empty. Its existing `Issued to site` check continues to require at least one linked current drawing revision.
- These remain browser-local safeguards; they do not prove server-side enforcement, approval authority, immutable issue history or production access control.


### Drawing Editor and Technical Workflow revision hand-off — additional safeguards

- The Drawing Editor now refuses to overwrite an existing coordinated generated sheet. This preserves its design ID, generated-from identity, design revision and workflow status; the user must change the building design through Design Workflow to generate a new coordinated revision. Manual editor sheets remain editable through their existing path.
- Opening a saved editor sheet now requires its sheet ID to resolve exactly once, rather than silently opening the first duplicate.
- The Technical Workflow drawing selector now uses the shared current-drawing resolver instead of the raw drawing-sheet register. Superseded coordinated sheets are therefore not offered as current source selections.
- When a technical quantity is linked to a drawing, its entered source revision must exactly match the selected current drawing revision at save time. Acceptance and estimate transfer re-resolve that drawing against the current revision set.
- Previously accepted quantities linked to a drawing that is no longer current are displayed as requiring review, and their estimate-transfer action is disabled until rechecked and accepted again. The original quantity snapshot and source references remain unchanged.
- Two new Playwright scenarios (34–35) cover coordinated-sheet overwrite protection and stale technical quantity handling. They are authored only and have not been executed in a browser.


### Drawing register status contract — additional safeguards

- Added `WBGetDrawingRevisionStatus(projectId)`, returning a structured status: `current`, `empty`, or `invalid`, with an explanatory error and a drawing list.
- The existing `WBGetDrawingRevisions(projectId)` API remains backward-compatible and returns the status API's validated drawing list. Consumers that need to distinguish corruption from an empty register now use the structured status API.
- Coordinated package status now carries the same status and error, so its summary does not label a corrupt drawing register as simply having no generated package.
- Technical Workflow displays the drawing-register state and blocks drawing-based quantity creation when register integrity is invalid. Independent site-measurement or other non-drawing source entries remain available.
- Trade Plan Package displays the explicit status. It does not present a corrupt register as an ordinary empty drawing set; when the register is valid but empty, it explains that drawing-linked site issue must wait for current drawings.
- Three new Playwright scenarios (36–38) cover valid-empty, invalid-duplicate-ID, and current-revision status responses. They are authored only and have not been executed.


- The shared status resolver also verifies every drawing-sheet record has a valid project link, including records outside the selected project. Orphaned drawing sheets now invalidate the register instead of being silently ignored.
- The Procurement technical-source review now surfaces the resolver's integrity reason when a purchase or consumption source points to a drawing in an invalid register.
- The coordinated starter-plan resolver is loaded before the Trade Plan Package UI in `index.html`, so the package's first render has access to the status service rather than displaying a temporary unavailable-service message.
- One additional Playwright scenario (39) covers a drawing sheet whose project link points to a missing project. It is authored only and has not been executed.


## Estimate approval and downstream procurement snapshot audit

- A previously accepted technical quantity can remain in its original estimate line after its linked drawing is superseded. Technical Workflow already flags the technical record, and procurement already excludes the estimate line through the shared drawing-revision checks; however, the estimate's stored procurement approval timestamp previously remained visible until the estimate was manually edited or its technical record was deleted.
- Estimating now revalidates linked source snapshots when the estimate list is rendered and when an estimate detail is opened. It checks unique source identity, project ownership, accepted state, source reference, revision, quantity, unit, drawing identity/current revision and coordinated design revision.
- When a linked source no longer validates, the estimate is marked `sourceReviewRequired`, a reason is stored, and its `procurementApprovedAt` and approval note are cleared. The detail view reports that procurement approval was withdrawn and source review is required. The original estimate line and its source snapshot are retained; no quantities or historical source references are silently rewritten.
- Procurement's existing `estimateLineReviewIssue` continues to prevent stale estimate lines from being offered for new purchase orders or consumption. Existing purchase orders and consumption movements retain their source snapshot fields; their register views dynamically display a source-review warning when the estimate/source/drawing no longer validates. Receipt creation and further consumption are blocked when the source is no longer currently approved.
- Existing order, receipt and stock-movement records are not automatically rewritten or cancelled when a drawing is superseded. This preserves operational history; a human must review the affected order/remaining commitment and decide whether to cancel, close, amend through a controlled future workflow, or continue under a separately documented authorization.
- Added Playwright scenario 40 to cover a superseded linked drawing causing a previously approved estimate to be flagged and its stored procurement approval withdrawn. The test is authored only and has not been executed in a browser.
- The estimate refresh is a browser-local validation safeguard. It is not a signed approval workflow, server-side revocation mechanism, or immutable audit event. A production implementation must enforce approval revocation and downstream order review on the server, with actor, timestamp, reason and append-only history.


## Project completion and financial closeout dependency audit

- Project status changes to `Completed` are now blocked unless a local cross-module closeout check finds no unresolved operational or recorded financial dependencies. Other project status changes remain available.
- The closeout check validates the project's milestone register and requires each linked milestone's latest dated progress update to record 100%. Missing/duplicate milestone IDs fail closed.
- Unresolved risks, open delay events, draft/submitted variations, unfinished recovery plans, active workforce assignments, open purchase orders and unreturned equipment allocations block completion.
- Contracts still marked `Signed` or `Active` block completion until their owning contract record is formally updated to a completed or terminated status.
- Workforce `Amount due` records not marked `Paid` block completion for workers with active assignments to the project. Pay records currently do not carry a project ID, so this is deliberately conservative: a due record for a worker actively assigned to the project is treated as potentially related.
- Open project finance obligations block completion. Supplier invoices linked to the project are checked against recorded, unreversed cash-payment allocations and approved credit notes; unpaid balances or inconsistent payment links block completion.
- Accepted quantities on received or partially closed purchase orders must reconcile to delivery records and be fully matched to supplier invoice totals before completion. Unresolved supplier returns must be covered by accepted replacement quantities and/or approved supplier credits.
- The closeout check reads Finance and supplier-invoice registers but does not modify Finance source files or any financial transaction. It does not create, settle, reverse or rewrite an obligation, invoice, payment, credit note, receipt or order.
- Added three Playwright scenarios (41–43): closeout is blocked by cross-module operational dependencies, clean project completion remains possible, and open payables/unpaid supplier invoices block completion. These tests are authored only and have not been executed in a browser.
- This is a local browser safeguard, not a financial close certificate, legal contract discharge, statutory accounting process, server-side authorization control or immutable audit event. Production closeout needs role-authorized review and append-only evidence for each financial and contractual clearance.


## Verification boundary

- Source changes and the new test file were committed to the isolated audit branch.
- Branch comparison is recorded separately after each audit batch; the branch remains isolated from the baseline.
- The forty-three Playwright scenarios have **not** been executed in a browser. Drawing-editor and trade-package save guards still have no dedicated runtime scenarios. No GitHub Actions workflow was triggered. Source edits were made through the GitHub file API; browser-runtime behaviour remains unverified.
- The coordinated starter-plan, technical-workflow, trade-package and estimating JavaScript modules and the 43-scenario Playwright test file passed syntax-only parsing. This is not a substitute for browser execution or behavioural testing.
- Supplier and inventory master records currently have no edit/delete UI; equipment asset identity fields likewise have no direct edit/delete UI. C-109 now fails closed on duplicate/missing evaluation IDs, quotation IDs or supplier IDs before quote changes/submission. These browser-local guards are not substitutes for backend uniqueness constraints.
- This is not browser-runtime verification, backend authorization, tenant isolation, immutable audit logging, or production-readiness certification.
- Finance files were not changed. No merge to `main`, production deployment, or paid build activity was performed.

## Remaining audit work

- Continue with the next cross-module design audit: drawing revision references consumed by estimating, procurement and issued-to-site controls; verify superseded revisions cannot be selected as current evidence.
- Procurement regression coverage for missing supplier/item references and a receipt/order supplier mismatch has been added; browser execution remains pending.
- Keep the current JSON export clearly labelled as an all-workspace local demo export. Do not add import or imply company-scoped backup/restore until owner permissions, scope selection, validation, conflict handling and audit behaviour are designed and tested.
- Keep destructive actions fail-closed; prefer status transitions or retained history for records with operational or financial dependencies.


## Project closeout evidence and reporting audit

- A successful transition to Completed now appends a project closeout evidence record to the selected company workspace's projectCloseouts register, after the existing cross-module dependency check returns no outstanding issues.
- Each record captures a generated record ID, project ID, decision, timestamp, project identity snapshot, and the IDs/statuses/revisions of linked milestone, risk, delay, variation, recovery-plan, purchase-order, equipment-allocation, contract, finance-obligation, supplier-invoice, supplier-return and workforce-assignment records visible to the local workspace at the time of the check.
- The completion path does not edit or delete earlier closeout records. Reopening and completing a project later creates a separate record and preserves the earlier one.
- Completion is blocked if the closeout evidence register is malformed or contains missing/duplicate record IDs. No closeout record is written unless the project identity can be captured uniquely.
- The project detail view displays recorded closeout decisions and timestamps so the local record can be reviewed. This is a summary view, not a full report export, and it does not establish that source documents were independently verified.
- Added three Playwright scenarios (44–46): successful evidence capture, preservation of prior closeout records across a later completion, and fail-closed behaviour for a malformed/ambiguous evidence register. These tests are authored only and have not been executed in a browser.
- The record is browser-local and can be altered by anyone with access to the device/browser storage. It is not cryptographically signed, immutable, server-authoritative, role-approved or tamper-evident. Production closeout reporting must move this append-only event to an authenticated server, bind it to the actor and permission decision, preserve source-document hashes/versions, and use server-enforced write-once history.
- Finance source files and financial transactions were not modified. The closeout evidence record snapshots linked record identifiers and descriptive status fields; it does not settle, reverse, approve or rewrite financial records.


## Project closeout reporting audit

- The existing Reports module now includes a read-only Project closeout evidence section, showing valid local completion decisions, project identity, record timestamp, outstanding-item count captured at the check, and closeout record ID.
- The report performs basic structural checks before including a closeout entry: nonblank unique record ID, nonblank project ID, Completed decision, parseable timestamp, and matching project identity in the evidence snapshot. Entries failing these checks are counted separately as unusable rather than silently presented as valid decisions.
- The report does not edit or repair the closeout register, financial records, supplier invoices, obligations, payments, contracts or project status. Refresh and print remain read-only report actions.
- Added two Playwright scenarios (47–48): valid closeout reporting leaves source evidence unchanged, and duplicate/malformed records are separately identified. Tests are authored only and have not been executed in a browser.
- The report is an index, not a full evidence dossier. It does not verify source-document contents, certify payment, establish contract discharge, or prove the closeout check was performed by an authorized person. Browser-local records remain editable by someone with access to the device storage.
- Production reporting requires server-side authenticated access, permission-aware project scoping, immutable evidence storage, source document/version references, actor identity, and auditable export controls. PDF/print output remains a convenience view, not a signed or certified report.
- Finance source files and transaction registers were not changed.


## Reports data-quality and reference audit

- Reports now identifies source registers that are not arrays and excludes malformed non-object rows from aggregation rather than allowing those rows to crash report rendering.
- Added a read-only data-quality section that counts malformed register/row warnings, missing or duplicate record IDs across the inspected registers, project links that do not resolve in the selected workspace, and projects with multiple budget records.
- Project lifecycle reporting now withholds a budget/headroom figure when more than one budget record matches the project instead of silently using the first match.
- Milestone outlook now uses only progress updates with a valid ISO date and finite progress value. Progress displayed for the latest valid update is bounded to 0–100%; invalid dates are ignored for forecasting, preventing malformed dates from crashing the report or producing a misleading forecast.
- Added Playwright scenario 49 for a malformed purchase-order register and duplicate project budgets. It asserts that the report surfaces warnings and leaves source workspace data unchanged.
- These checks are diagnostic, not a complete schema validator. Some figures can remain partial when warnings exist; the report explicitly warns users not to treat affected figures as complete. No automatic repair is attempted.
- Finance source files and transaction registers remain unchanged. The Finance registers are read-only inputs to the report.
- Scenario 49 is authored only and has not been executed in a browser. No CI, deployment, merge or billing-dependent workflow was triggered.


## Reports operational reconciliation audit

- Procurement & Assets now exposes a read-only inventory control snapshot for reporting. It uses the existing stock-ledger validator and dated equipment-allocation checks; invalid balances are returned as invalid rather than being converted to zero.
- Reports uses that validated snapshot for available material quantities, reorder counts and equipment allocation/availability. If required inventory source registers or the validator are unavailable, it warns and withholds balances rather than invoking a path that could initialize or repair malformed source registers.
- Reports flags invalid attendance entries when worker identity, date, attendance status or hours are invalid. The recorded-hours total includes only entries passing those basic checks.
- Reports flags invalid work-progress records when worker identity, quantities, planned quantity, labour hours or labour cost are invalid. The headline activity count and labour-cost total exclude those invalid entries. The detailed activity table remains a record listing, not a certification.
- Measured-work percentages shown in the report are bounded to 0–100% to avoid misleading progress displays where entered quantities exceed the entered plan.
- Added Playwright scenario 50: malformed stock-movement register plus invalid attendance and work-progress records are surfaced as warnings, and the report must leave the complete source workspace unchanged.
- Scenario 50 is authored only and has not been run in a browser. No browser execution, CI, deployment, merge or billing-dependent workflow was performed.
- Finance source files and transaction records remain read-only and unmodified.
- These are basic integrity checks, not a full audit of attendance evidence, worker agreements, measurement certification, stock valuation, or financial accounting.

## Reports purchase-order lifecycle value audit

- The Reports purchase-order value total previously excluded Cancelled orders but still included Draft orders. Draft orders are not issued commitments and could inflate the displayed purchase-order value.
- The report now includes only orders in Ordered, Partially received, Received or Closed states in the purchase-order value total. Draft and Cancelled orders remain visible in the overall order count, but are excluded from the value total.
- The metric note now states the included lifecycle states and explicitly identifies the Draft and Cancelled exclusions. Project-level open commitment remains separately limited to Ordered and Partially received orders and is calculated from unreceived quantity; received/closed order history is not treated as outstanding commitment.
- Added Playwright scenario 51 to cover Draft, Cancelled, Ordered, Partially received, Received and Closed order states, and to assert the displayed value excludes Draft and Cancelled orders.
- Reports, procurement, Finance, supplier-invoice and test source files passed syntax-only parsing after this batch. Scenario 51 is authored only and has not been executed in a browser.
- Finance source files and transaction records remain unchanged. No browser execution, CI, deployment, merge or billing-dependent workflow was performed.
- The audit branch remains isolated and is 119 commits ahead, 0 behind integration/winnerbuild-master at this comparison. This is not a merge or production-readiness claim.

## Reports drawing-revision lifecycle audit

- Added a read-only drawing lifecycle section to Reports using the shared `WBGetDrawingRevisionStatus(projectId)` resolver for current drawing counts.
- Superseded drawing sheets are counted as retained historical records and are not included in current active drawing totals. Projects with invalid drawing registers are counted separately; their current sheet count is withheld rather than guessed.
- Added Playwright scenario 52 with an active revision and a superseded prior revision, asserting that Reports surfaces current and historical drawing lifecycle sections.
- Reports and test source files passed syntax-only parsing. Scenario 52 is authored only and has not been executed in a browser.
- Supplier-return and replacement integrity remains enforced by the procurement stock validator, which validates return/replacement records and their corresponding stock movements before producing a valid inventory balance. This batch did not alter those transaction records or Finance source files.
- No browser execution, CI, deployment, merge or billing-dependent workflow was performed.

## Supplier-return and replacement reporting audit

- The procurement inventory snapshot now exposes validated supplier-return quantity and accepted supplier-replacement quantity per item, but only when the full stock validator confirms the item's linked order, receipt, return, replacement and movement records.
- Reports aggregates these two lifecycle flows from valid inventory snapshots. Returned quantity is labelled as historical flow, not a second stock deduction. Accepted replacement quantity is labelled as already included in the inventory balance, preventing users from adding it again to available stock.
- Invalid stock/return/replacement relationships remain invalid and are excluded from both flow totals; affected item balances remain withheld. Added Playwright scenario 53 for an orphan supplier return, asserting that Reports surfaces the inventory-integrity warning rather than treating the record as a valid flow.
- Reports, procurement and test files passed syntax-only parsing. Scenario 53 is authored only and has not been executed in a browser.
- Reversed cash transactions continue to be handled through the existing Finance effective-cash resolver used by Reports. Finance source files were inspected but not edited. This batch did not modify supplier invoice or financial transaction records.
- No browser execution, CI, deployment, merge or billing-dependent workflow was performed.

## Finance cash-ledger integrity reporting audit

- Reports now calls the shared Finance cash-ledger validator before presenting cash-derived figures. Missing or malformed cash registers, invalid transaction fields, duplicate IDs and broken/mismatched reversal links are surfaced as cash-ledger integrity warnings.
- When the cash ledger fails validation, Reports withholds unreversed receipts, unreversed payments, net cash movement, compared/uncompared cash totals and project-level recorded cash outflow/headroom. It no longer presents a misleading zero or includes an invalid reversal pair in these totals.
- Reconciliation assessments continue to use the shared Finance integrity service and identify stale/legacy periods. The Finance source module and transaction registers were not modified.
- Added Playwright scenarios 54 and 55 for broken reversal linkage and a malformed cash transaction register. Both assert withholding and source preservation where applicable. Scenarios are authored only; no browser execution was performed.
- Reports, Finance, shared Finance integrity and test files passed syntax-only parsing. No CI, deployment, merge or billing-dependent workflow was performed.

## Reconciliation-period identity and overlap audit

- The shared Finance integrity service now validates saved reconciliation registers for malformed rows, missing or duplicate IDs, invalid date ranges, invalid version numbers, duplicate version numbers within a date range, and invalid supersedes links.
- Latest-version selection is deterministic for each exact date range. Distinct saved periods are checked for inclusive date overlap; overlapping ranges are treated as ambiguous rather than counted as independent reconciliations.
- Reports surfaces period-integrity issues and withholds compared and not-yet-compared cash summaries whenever the reconciliation register is invalid. This avoids presenting an overlapping or ambiguous period set as a complete comparison.
- Finance's existing creation flow already blocks partial overlap for newly created periods and allows a new version only for an exact date-range match. Finance UI/source file was not modified in this batch.
- Added Playwright scenarios 56 and 57 for overlapping periods and duplicate IDs/invalid dates. Scenarios are authored only and have not been executed in a browser.
- Shared Finance integrity, Reports and test files passed syntax-only parsing. No browser execution, CI, deployment, merge or billing-dependent workflow was performed.

## Reconciliation evidence and approval traceability audit

- The shared Finance integrity service now assesses each latest reconciliation record for a valid identity, date range, creation timestamp, supported outcome, transaction ID/snapshot consistency and exactly one matching completion audit event.
- Reports counts reconciliation evidence gaps and adds their explanations to the existing read-only data-quality warnings. It specifically identifies missing accountable actor/approver metadata and missing bank-statement evidence references or file hashes.
- Existing local Finance records do not capture an authenticated actor, approval decision, or bank-statement attachment/hash. The audit deliberately reports these as evidence gaps; it does not invent an approver, imply formal approval, or describe a matched calculation as bank verification.
- Finance source module and transaction records remain unchanged. No approval workflow or attachment storage was introduced because that requires a separately designed permission-aware, authenticated evidence workflow.
- Added Playwright scenario 58 for disclosure of missing actor and statement evidence. Scenario authored only; browser execution not performed.
- Shared integrity, Reports and test files passed syntax-only parsing. No CI, deployment, merge or billing-dependent workflow was performed.

## Finance obligation and cash-settlement integrity audit

- The shared Finance integrity service now validates obligation register shape, unique identifiers, type, description, positive whole-cent amount, supported status, optional due date and unambiguous project references.
- Open receivable/payable totals are withheld when the obligation register is invalid; project-level open payables are also withheld rather than silently shown as zero.
- An obligation marked Settled is flagged as unverified unless it has explicit linked cash transaction IDs that each resolve exactly once, use the correct direction (Received for receivables; Paid for payables), are not reversed, and sum exactly to the obligation amount.
- Existing Finance UI does not currently create settlement links when an obligation is marked Settled. Therefore existing settled records without such links are intentionally reported as evidence gaps, not automatically treated as verified payments or receipts. No cash or obligation record was modified.
- Added Playwright scenario 59 for duplicate obligation identifiers and unsupported settled status. Scenario authored only; not browser-executed.
- Finance source module remains unchanged. Shared integrity, Reports and test files passed syntax-only parsing. No CI, deployment, merge or billing-dependent workflow was performed.


### Supplier invoice, credit-note and cash-reversal integrity audit

- Supplier invoice register access no longer replaces a malformed existing register with an empty array. Missing optional registers may be initialized, but an existing non-array register is preserved and invoice processing is blocked with a specific integrity warning.
- Shared cash validation now rejects a reversal entry that is itself reversed. The current cash workflow supports one original entry and one linked opposite-direction reversal; chained reversals are not a supported correction process. This prevents a malformed chain from being treated as a valid reversal history by supplier invoice allocations or cash reporting.
- Supplier invoice payment allocations continue to count only valid, unreversed Paid cash entries in invoice paid balances. Allocations linked to a valid reversed original payment remain in history but are excluded from paid totals; invalid reversal chains fail the shared cash-ledger validation and block invoice processing.
- Approved credit notes reduce invoice balance; Pending and Rejected credit notes do not. Approval rechecks the current invoice balance and return/replacement reconciliation before approval. No cash refund or payment is created by a credit note.
- Added Playwright scenarios 60 and 61 for chained cash reversals and malformed supplier invoice allocation register preservation. These scenarios are authored only and have not been browser-executed.
- Finance source module and transaction records were not modified. Changes are limited to shared Finance integrity validation, supplier invoice register handling, tests and audit documentation. Syntax-only verification remains pending; no CI, deployment, merge or billing-dependent workflow was run.


### Shared supplier invoice settlement reconciliation

- Added a shared Finance integrity validator for supplier invoice totals, cash payment allocations, approved/pending/rejected credit notes and cash reversals.
- The validator checks unique invoice/allocation/credit identifiers, exact invoice and cash links, payment direction, supplier identity, dates, whole-cent amounts, aggregate allocations per cash transaction, and payments/approved credits against each invoice total.
- Reversed payment allocations remain in historical records but are excluded from active paid balances. Pending and rejected credit notes do not reduce outstanding balances; pending notes remain a closeout warning.
- Supplier invoice processing now uses the shared settlement validator. Reports includes a dedicated supplier invoice settlement section and withholds all its totals if the settlement register is invalid. Project closeout uses the same validated balances and blocks completion on settlement integrity issues or unpaid invoice balances.
- Added Playwright scenario 62 for a cash payment over-allocated across two invoices. It is authored only and has not been browser-executed.
- Finance source module and transaction records remain unchanged. This batch modifies shared Finance integrity, supplier invoice validation, project closeout, Reports, tests and audit documentation. Syntax-only parsing passed for all five modified JavaScript files and the test file. Scenario 62 is authored only and has not been browser-executed. No CI, deployment, merge or billing-dependent workflow was run.
