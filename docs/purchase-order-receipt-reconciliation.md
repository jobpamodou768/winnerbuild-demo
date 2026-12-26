# Purchase-order and accepted-receipt reconciliation — local demo

The procurement stock validator now checks every saved purchase order before trusting an item's stock total. Each order must have a unique identifier and order number, a valid supplier and inventory item, a valid order date, a positive ordered quantity, and a non-negative unit price.

For each order, the saved accepted quantity must equal the sum of accepted quantities on its linked delivery receipts. The accepted total cannot exceed the ordered quantity. The order status must agree with its accepted quantity: an unreceived order is Ordered (or Draft / Cancelled under the applicable zero-receipt state), a partially accepted order is Partially received, and a fully accepted order is Received. A partially received order may instead be Closed when its remaining quantity has been explicitly closed.

Only accepted delivery quantities enter stock and the purchase-order received total. Rejected quantities remain outside stock and do not count as accepted receipt quantity; they remain part of the supplier replacement / outstanding-delivery process. A later accepted replacement replenishes stock through its own linked movement but does not rewrite the original purchase-order received total or create another original-order invoice liability.

If an order's saved received total, receipt aggregate, status, identity, supplier, item, date, quantity or price is inconsistent, the stock validator fails closed for the affected inventory calculation rather than displaying a trusted total.

These checks are browser-local integrity checks over editable demo data. They do not provide server-side transaction guarantees, authenticated approval, immutable audit records, or protection against a user editing browser storage. The corresponding Playwright scenario has been added but has not been executed. Do not use this demo for confidential or live procurement records.
