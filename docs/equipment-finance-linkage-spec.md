# Equipment-to-Finance Linkage — Control Specification

Status: partially implemented in the local demonstration. Supplier invoice capture, cash-payment allocation, individual equipment records, cash-linked asset financial events, and ownership-aware lifecycle controls are implemented in the demo branch. This remains a local prototype and is not a production asset or accounting system.

## 1. Purpose

Connect reusable equipment records to procurement and finance without treating stock quantities, supplier invoices, purchase-order commitments, and cash movements as interchangeable facts.

The first release is for the local demonstration only. It must not be described as audited accounting, bank verification, or a production asset register.

## 2. Required record chain

Use stable IDs for every relationship:

1. **Equipment item** — the operational asset type and unit of measure.
2. **Purchase order line** — supplier, project (if applicable), item, quantity, agreed unit price, currency, and order status.
3. **Goods receipt** — accepted and rejected quantities, date, condition, and the originating order line.
4. **Supplier invoice** — unique internal ID, supplier invoice reference, invoice date, due date, currency, line amount, tax/charges where separately supported, and links to the relevant order and accepted receipts.
5. **Payment allocation** — links a finance cash transaction to one or more invoice balances. A cash transaction must not be considered an invoice payment merely because supplier names or amounts happen to match.
6. **Asset acquisition record** — identifies the actual equipment units acquired, serial/asset tag where available, acquisition date, cost basis, source invoice line, project/cost centre where relevant, and custody/ownership status.
7. **Subsequent asset events** — maintenance, repair, rental income/cost, transfer, impairment, depreciation, and disposal, each recorded as a distinct dated event with supporting reference.

## 3. Accounting and reporting rules

- A purchase order is a commitment, not an invoice and not a cash payment.
- An accepted goods receipt confirms a recorded quantity, not a supplier invoice or payment.
- An invoice creates or documents an amount payable; it does not prove payment.
- A payment allocation reduces an invoice balance only when it references a valid Finance cash transaction with the correct direction, amount, currency and allocation total.
- One payment may settle several invoices; one invoice may be settled by several payments. Allocation totals must never exceed the payment amount or the invoice's remaining balance.
- Unallocated cash outflows remain unallocated. Do not auto-match by supplier name, date or amount.
- A payment transaction must not be counted again as a second expense merely because it is allocated to an invoice.
- A validly reversed cash transaction and its matching reversal remain visible as original ledger history but are excluded together from current cash totals and project budget spend. Reconciliation for a historical period still uses the dated raw ledger entries so the original and later reversal affect the periods in which they were recorded.
- Historical invoice and equipment allocations linked to a reversed original payment remain visible, do not count as active paid/received balances, and continue to count against the original payment's historical allocation ceiling. New unreversed payments remain available for allocation.
- Reports must show PO commitments, invoiced payables, recorded cash outflows and unpaid invoice balances separately. Where values overlap, explicitly warn users and never add them into one misleading total.
- Asset acquisition cost must be sourced from accepted invoice lines and approved adjustments, not from the inventory item's latest reference unit price.
- Operational equipment quantity and financial asset value must remain separate measures.
- Depreciation policy, useful life, residual value, impairment and tax treatment require explicit configuration and review; do not invent defaults or imply statutory compliance.
- Maintenance and repair costs must be separately classified and linked to an asset and, where appropriate, a project.
- Rental income and rental expense must be separately identified and linked to the relevant asset, period and agreement.
- Disposal must preserve the asset's history and record proceeds and disposal date; do not delete the original asset or acquisition.
- Only Owned equipment may be rented out by the workspace. Owned equipment may be disposed of while Active or Under maintenance; Leased and Client-owned equipment cannot be sold by the workspace and must be recorded as Returned when handed back to the owner. Leased and Client-owned equipment cannot be sold or rented out by the workspace and must be recorded as Returned when handed back to the owner.
- Rental is a controlled state transition: an Owned asset moves from Active to Rented out; a Return event moves it back to Active. A Leased or Client-owned asset returned to its owner moves to Returned and is no longer available for further operational events.
- Maintenance and Repair may start only from Active; Maintenance completed and Repair completed may be recorded only while Under maintenance. A return to the owner may be recorded for Leased or Client-owned equipment while Active or Under maintenance; the asset becomes Returned and is no longer available for further operational events.
- Rental income is permitted only for an Owned asset currently marked Rented out. Rental expense is for Leased or Client-owned assets. Disposal proceeds require an Owned asset already marked Disposed.
- Equipment cash allocations are linked classifications of existing cash movements. Reports must not add these allocations on top of the original Finance cash totals.

## 4. Integrity and authorization safeguards

- Validate unique IDs and supplier invoice references within the appropriate supplier scope.
- Validate real calendar dates, finite non-negative amounts, supported currency, and precision to the currency's minor unit.
- Reject orphaned, duplicate, cross-supplier, cross-item, cross-project or over-allocated links.
- Recalculate invoice balances from immutable source entries and allocations; do not trust a manually editable balance field.
- Corrections should be reversing or superseding records with actor, timestamp, reason and reference; do not silently overwrite posted financial history.
- Prevent a receipt quantity from exceeding the remaining purchase-order quantity unless a separately authorized variance workflow exists.
- Prevent invoice quantities from exceeding accepted quantities unless an explicitly reviewed variance is recorded.
- Preserve a clear audit trail for creation, review, approval, allocation, reversal and disposal.
- Separate preparation, verification and approval permissions in the production design. A user who creates an invoice or payment must not automatically approve their own record.
- Production use requires server-side authorization, tenant isolation, durable audit logs, backups, concurrency-safe transactions and independent security review. Browser-local checks are not security boundaries.

## 5. Proposed implementation sequence

1. Add supplier invoice register and invoice-line matching to purchase orders and accepted receipts.
2. Add explicit payment allocation to existing Finance cash transactions, with partial and multi-invoice settlement support.
3. Add asset acquisition records sourced from invoice lines, including serial/asset tags and ownership/custody.
4. Add maintenance, repair, rental, transfer and disposal event registers, including explicit completion events and cost evidence linked to finance records.
5. Add depreciation only after an approved policy and accounting basis are specified.
6. Extend reports with separate, reconcilable views and exception lists.
7. Add Playwright coverage for normal flows, partial receipts, partial payments, multi-invoice payments, duplicate references, stale links, over-allocation, reversals, and cross-project/supplier mismatches.

## 5A. Purchase-order status lifecycle and released balances

The local demo now supports these controlled transitions:

- **Draft → Ordered:** explicitly issues a draft order so it becomes eligible for delivery.
- **Draft → Cancelled:** requires a reason; no accepted receipt may exist.
- **Ordered → Cancelled:** requires a reason; cancellation is blocked once any goods have been accepted.
- **Partially received → Closed:** requires a reason and preserves accepted receipt and stock history while closing only the unreceived balance.
- **Received:** remains complete when accepted quantity equals the ordered quantity. It cannot receive another delivery.
- **Closed:** cannot receive another delivery. Its accepted quantity remains eligible for supplier invoicing; its unreceived balance is released from the estimate quantity reservation and from open PO commitments.

A single goods receipt may record both accepted and rejected quantities. Its delivered quantity is the sum of those two fields; only the accepted quantity is posted to stock and added to the order's received total. A receipt is labelled Accepted, Rejected or Partially accepted according to the split. Supplier invoice eligibility is calculated from accepted quantities only. Rejected quantities remain outstanding for replacement and do not consume the accepted-receipt invoice ceiling. Rejected quantities do not increase the accepted-received total, stock, invoice ceiling, or reduce the remaining order commitment. A rejected delivery therefore leaves the relevant quantity outstanding for replacement or a later accepted delivery. A partially received order can be closed only after its accepted receipt total reconciles to the order's saved received quantity. The status transition stores a reason, timestamp and status-history entry, plus a local procurement audit event.

The local browser audit trail is not a tamper-proof or production audit log. The UI does not yet provide a supplier return/credit-note workflow, negotiated quantity amendments, partial cancellation before acceptance, or formal approval of a closure. Production must enforce these transitions transactionally on the server with role-based permissions and immutable audit records.

## 6. Acceptance criteria

- A purchase order alone never increases asset financial value or cash paid.
- A receipt alone never creates a payment or proves an invoice.
- An invoice without a payment allocation remains unpaid or partly unpaid according to its recorded allocations.
- A payment without an invoice allocation remains visible as unallocated cash outflow.
- Partial payments and one payment settling multiple invoices reconcile exactly to the minor currency unit.
- Duplicate or mismatched links are blocked and surfaced as exceptions.
- Reversals preserve the original event and recalculate the remaining balance.
- Equipment register quantities reconcile to stock movements and allocations; asset values reconcile independently to acquisition and subsequent asset events.
- Reports do not double-count commitments, payables, payments or asset costs.
- All browser tests pass before this workflow is accepted; syntax checks alone are insufficient.

## 7. Current limitation

The current prototype has purchase orders with explicit draft issue, reasoned cancellation and partial-receipt closure, accepted material and equipment delivery receipts, equipment stock and allocations, an individual equipment asset register, asset event history, a separate Finance cash ledger, finance obligations, a supplier invoice register, and explicit allocations from existing Paid cash entries to invoices. Individual assets are registered from accepted equipment receipts with unique tags, optional unique serial numbers, ownership type, condition, location, custodian, and source receipt / purchase-order references. Only Owned assets may carry a positive acquisition-cost reference, which requires a same-order supplier invoice; combined per-unit references cannot exceed that invoice total. These references are unverified: they do not match invoice lines, allocate freight/tax/other charges, reconcile to payment allocations, or establish a valuation. The lifecycle controls now distinguish Active, Under maintenance, Rented out, Returned and Disposed. Only Owned and Active assets may be rented out; Owned assets may be disposed while Active or Under maintenance. An Owned asset can return from Rented out to Active; Leased and Client-owned assets can be returned to their owner from Active or Under maintenance and then become unavailable for further operational events. Maintenance and repair completion are accepted only while the asset is Under maintenance. Rental income is limited to Owned assets marked Rented out; rental expense is for Leased or Client-owned assets; disposal proceeds require an Owned asset marked Disposed. Asset financial events allocate existing Finance cash entries to maintenance costs, repair costs, rental expenses, operating costs, rental income and disposal proceeds. They do not create another cash movement. Allocations share a ceiling with supplier-invoice payment allocations. Reversed cash allocations remain visible as history but are excluded from active balances and cannot be allocated again; they continue to count against the original cash amount ceiling. New unreversed payments remain available for allocation. Validly reversed original entries and their reversal entries are excluded together from current Finance totals, project cash spend and budget headroom, while period reconciliation continues to use dated raw ledger entries. This covers recorded cash movements only; unpaid service bills, service invoice verification, accrual accounting, controlled asset acquisition accounting, invoice-line cost matching, freight/tax allocation, depreciation policy, role-based approvals, server-side authorization, durable audit controls and production valuation remain unimplemented.


## Supplier credit note control (demo)

The supplier invoice register records credit notes against an existing supplier invoice. Each note requires a supplier-scoped unique reference, a valid date, a positive GMD amount and a reason. The credit amount is capped at the invoice balance remaining after active cash allocations and earlier credit notes; duplicate references and invalid links block further changes. Credit notes reduce the invoice balance due but do not create a cash receipt, refund, payment or Finance cash-ledger transaction. Credit-note records remain separate from payment allocations and are included in the local finance audit-event list. The demo does not independently verify supplier-issued documents, approve credit notes, post accounting journals or handle supplier refunds / credit balances on already-paid invoices.

Supplier returns of accepted goods, stock-return movements, replacement-delivery chains and the distinction between accepted goods later returned versus goods rejected at initial receipt remain unimplemented. Rejected-at-receipt quantities are not stocked and must not be entered again as supplier returns. These controls require a separate return/replacement lifecycle before operational use.


## Supplier returns and replacement deliveries (demo lifecycle)

Supplier returns are recorded only against an original delivery receipt that contains accepted goods. Goods rejected at initial receipt are excluded: they never entered stock and cannot be returned again. A return requires a positive quantity, a valid date on or after the source receipt date, and a reason. Cumulative returns cannot exceed the receipt's accepted quantity, and the quantity returned cannot exceed current available stock. Each return creates a linked negative stock movement and a procurement audit event; the original receipt, purchase-order received total and accepted-delivery invoice eligibility remain historical facts.

Replacement deliveries are recorded against a specific supplier return. Cumulative replacement quantities cannot exceed the quantity returned. A replacement creates a linked positive stock movement and an audit event, but does not increase the original purchase-order received total or create a second supplier invoice liability. This preserves the original procurement and invoice history while restoring stock when replacement goods physically arrive.

The demo records supplier return and replacement quantities and links them to source receipts/returns. It does not implement supplier-return authorization, collection/transport evidence, supplier dispute workflow, supplier-issued credit-note verification, credit-note-to-return automatic matching, refunds, replacement quality acceptance approvals, or server-side transactional enforcement. Supplier credit notes remain separate records linked to supplier invoices; they reduce invoice balance due and do not create cash movements. A credit note should be reconciled by a responsible officer against the relevant supplier return and supporting supplier document before operational accounting use.


## Additional whole-procurement cross-record controls — 26 December 2026
- Individual equipment assets are validated against exactly one original delivery receipt and purchase order; the receipt supplier must agree with the purchase order supplier.
- Asset registration dates cannot predate the accepted delivery receipt.
- The number of saved individual assets registered against a receipt cannot exceed that receipt's accepted quantity, even if browser storage is manually altered after registration.
- Supplier-invoice links on assets must resolve to exactly one invoice for the same purchase order.
- Equipment financial history validates ownership compatibility: rental income and disposal proceeds require Owned assets; rental expenses require Leased or Client-owned assets. These ownership checks do not infer historical asset status from the asset's current status.
- Equipment cash reversal validation now requires the reversal date to be on or after the original cash transaction date, matching the shared Finance and supplier-invoice controls.
- Playwright tamper-state scenarios cover asset count exceeding accepted receipt quantity and rental income incorrectly allocated to a leased asset.
- These remain local demo integrity checks, not server-side authorization or immutable accounting controls.


## Shared invoice / equipment acquisition-cost reconciliation — 26 December 2026
- The Supplier Invoices integrity gate now independently validates every equipment asset carrying an invoice reference: the invoice must resolve uniquely, match the asset purchase order, use Owned ownership, and carry a finite non-negative acquisition-cost reference.
- Combined per-unit acquisition-cost references across all assets linked to one invoice must not exceed that invoice's recorded total, including when the Supplier Invoices screen is opened before the Individual Asset Register.
- This closes a cross-module validation gap where a tampered asset-cost total could be missed by the invoice workflow even though the asset register itself had a separate invoice ceiling check.
- Added a Playwright tampered-state scenario proving the invoice workflow fails closed when two asset cost references exceed their linked invoice amount.
- Acquisition-cost references remain unverified allocation references, not verified asset valuations or invoice-line matching.
