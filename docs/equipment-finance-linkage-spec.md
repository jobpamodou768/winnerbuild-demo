# Equipment-to-Finance Linkage — Control Specification

Status: partially implemented in the local demonstration. Supplier invoice capture and cash-payment allocation now exist for purchase orders with accepted delivery receipts. The broader asset-finance workflow remains a specification and is not implemented.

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
- Reports must show PO commitments, invoiced payables, recorded cash outflows and unpaid invoice balances separately. Where values overlap, explicitly warn users and never add them into one misleading total.
- Asset acquisition cost must be sourced from accepted invoice lines and approved adjustments, not from the inventory item's latest reference unit price.
- Operational equipment quantity and financial asset value must remain separate measures.
- Depreciation policy, useful life, residual value, impairment and tax treatment require explicit configuration and review; do not invent defaults or imply statutory compliance.
- Maintenance and repair costs must be separately classified and linked to an asset and, where appropriate, a project.
- Rental income and rental expense must be separately identified and linked to the relevant asset, period and agreement.
- Disposal must preserve the asset's history and record proceeds and disposal date; do not delete the original asset or acquisition.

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

The current prototype has purchase orders, accepted material and equipment delivery receipts, equipment stock and allocations, an individual equipment asset register, asset event history, a separate Finance cash ledger, finance obligations, a supplier invoice register, and explicit allocations from existing Paid cash entries to invoices. Individual assets can be registered only against accepted equipment receipts, with unique tags, optional unique serial numbers, ownership type, condition, location, custodian, and source receipt / purchase-order references. Asset events record transfer, maintenance, repair, return, rental, disposal and condition updates; the current custodian/location and status are updated for applicable events. A supplier invoice from the same purchase order may be referenced. A positive per-unit acquisition-cost reference requires that invoice, and the combined per-unit references for assets linked to one invoice cannot exceed the invoice total. This is only a basic ceiling check: it does not match supplier invoice lines, allocate freight/tax/other charges, or reconcile the cost references to payment allocations, and it is not a verified valuation. Maintenance and repair can be explicitly marked completed, returning the asset to Active status. A separate asset financial-event register now allocates existing Finance cash transactions to maintenance costs, repair costs, rental expenses, operating costs, rental income and disposal proceeds. It does not create another payment or receipt: allocations are capped against the cash entry's remaining value, jointly with supplier-invoice payment allocations, and the supplier invoice module applies the same shared cash ceiling. Historical asset costs remain valid after later disposal. If a linked Finance cash entry is reversed, the original equipment/invoice allocation remains visible as historical evidence but is excluded from active paid/received balances and cannot be allocated again. The reversal must match the original transaction's link, opposite direction and amount; malformed reversal links remain exceptions. This covers recorded cash movements only; it does not record unpaid service bills, create service invoices, verify supporting documents, or establish accrual accounting. The invoice register remains separate from the existing obligations summary to avoid silently double-counting payables. The prototype still lacks invoice document verification, invoice approval, a controlled asset acquisition ledger, invoice-line cost matching, cost allocation for freight/tax/other charges, depreciation policy, maintenance/rental accrual accounting, role-based approvals, server-side authorization and durable audit controls. These gaps remain open until implemented and browser-tested.
