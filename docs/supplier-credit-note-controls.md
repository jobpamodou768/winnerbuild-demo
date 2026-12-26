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
