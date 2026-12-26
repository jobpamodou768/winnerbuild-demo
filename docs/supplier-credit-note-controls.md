# Supplier credit-note controls — local demo

## Return linkage
A supplier credit note may optionally reference a supplier return. When linked, the return must belong to the same supplier and purchase order as the selected invoice. The credit-note date cannot precede the return date. A return from another supplier or purchase order is rejected.

The link is a traceability reference only. It does not prove the returned goods were collected, that the supplier accepted the return, or that the supplier-issued credit document is genuine. Staff must reconcile the return record against supplier correspondence and the actual credit note.

## Review state
New credit notes are saved as **Pending**. Pending and Rejected notes do not reduce the invoice balance. An **Approved** note reduces the balance, subject to a fresh balance check at approval time. Approval and rejection require a review note and create a local finance audit event. Older demo records without an approval status are treated as legacy approved entries to preserve existing balances.

## Demo-only limitation
Approval buttons are not protected by authenticated identities, role permissions, separation of duties, or server-side transactions. A user with access to this local prototype can operate the controls. The review state is a workflow demonstration, not a legally reliable approval or accounting control.

Credit notes never create cash receipts, refunds, or payments. They do not automatically classify project expenses or update accounting journals. Do not enter confidential live financial information.

## Replacement delivery inspection
Every replacement batch records its delivered quantity and an inspection split into accepted and rejected quantities. The accepted and rejected quantities must add up exactly to the delivered quantity. Only accepted quantity creates a positive stock movement. Rejected quantity is retained in the replacement history but remains outstanding against the supplier return, so it can be replaced again. A fully rejected batch creates no stock movement. The original purchase-order received quantity and supplier invoice liability are not increased by replacement deliveries.

This is a user-entered inspection record in the local demo; it is not an independent quality certification or supplier dispute decision. Physical inspection and supporting evidence remain the responsibility of authorised site staff. The prototype does not yet provide a separate reviewer identity, attachment evidence, or server-enforced inspection permissions.


## Return and replacement inspection traceability
New supplier return records require the recorder's entered name / role and may include an evidence reference (for example, a photo identifier, delivery note, inspection report or separately stored file reference). Replacement inspection records require the inspector's entered name / role. If any replacement quantity is rejected, a rejection reason is mandatory. The return and replacement history displays these fields alongside the recorded timestamp, and the local procurement audit event captures the same submitted details. Replacement inspections against one return must be dated in chronological order; a later inspection cannot be entered with a date earlier than an already recorded replacement inspection.

Evidence references are labels only: the demo does not upload, retain, authenticate or verify the referenced evidence. Entered names / roles are not authenticated identities and do not prove authority, independence or that an inspection occurred. Older records remain readable and are labelled as legacy where the fields were not captured. This remains a browser-local demonstration, not an immutable or server-enforced audit trail.


## Supplier return / replacement reconciliation view
The Supplier returns tab now provides a derived reconciliation for each return: original returned quantity, total replacement quantity delivered, accepted replacement quantity, rejected replacement quantity, and outstanding replacement quantity. Only accepted replacement quantities reduce the outstanding amount. Rejected replacement goods remain outstanding and never increase stock. The derived status is “Awaiting accepted replacement”, “Partially fulfilled” or “Fulfilled by accepted replacement”; it does not claim supplier acknowledgement, dispute resolution or a contractual settlement.

The view also reports whether the current browser-local stock ledger passes the module's existing integrity checks for the returned item. Linked supplier credit notes are displayed separately with their approval state and amount. Credit notes are financial records only: they do not add stock, reduce replacement quantities, create cash movements or automatically settle a return. This display is not a valuation or proof that a supplier credit is contractually due.


## Cross-record return / replacement integrity
The stock ledger now checks the complete return chain across the original accepted receipt, purchase order, supplier, item and project. Aggregate returned quantity cannot exceed the accepted quantity on the original receipt. Each return must have exactly one matching negative stock movement; each replacement must belong to the same supplier, purchase order, item and receipt chain as its return. Accepted replacement quantity cannot exceed the return quantity. Each accepted replacement must have exactly one matching positive movement, while a fully rejected replacement must have no stock movement.

Movement identifiers must be unique, and orphaned, duplicate, wrong-item, wrong-receipt or mismatched-chain movements make the affected stock balance fail closed rather than display a trusted total. These are browser-local consistency checks against editable demo data; they are not tamper-proof controls or a substitute for server-side transactions and database constraints.

Supplier credit notes remain separately linked financial references. No automatic conversion between credit-note amounts and returned quantities is inferred because invoice line pricing, tax, freight and agreed credit terms are not established by this demo.


## Credit-note return-chain validation
A credit note linked to a supplier return must resolve to exactly one invoice, return and original delivery receipt. The invoice, return, receipt and purchase order must agree on supplier, purchase order and item; the return must identify the same receipt number and project, and its date cannot precede the receipt. A credit-note date cannot precede the return. Broken or ambiguous links block the supplier invoice history from being treated as valid.

This validates record linkage only. It does not establish that a supplier owes the credit, independently verify supplier documents, or calculate a credit amount from returned quantities.
