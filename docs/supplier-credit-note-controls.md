# Supplier credit-note controls — local demo

## Return linkage
A supplier credit note may optionally reference a supplier return. When linked, the return must belong to the same supplier and purchase order as the selected invoice. The credit-note date cannot precede the return date. A return from another supplier or purchase order is rejected.

The link is a traceability reference only. It does not prove the returned goods were collected, that the supplier accepted the return, or that the supplier-issued credit document is genuine. Staff must reconcile the return record against supplier correspondence and the actual credit note.

## Review state
New credit notes are saved as **Pending**. Pending and Rejected notes do not reduce the invoice balance. An **Approved** note reduces the balance, subject to a fresh balance check at approval time. Approval and rejection require a review note and create a local finance audit event. Older demo records without an approval status are treated as legacy approved entries to preserve existing balances.

## Demo-only limitation
Approval buttons are not protected by authenticated identities, role permissions, separation of duties, or server-side transactions. A user with access to this local prototype can operate the controls. The review state is a workflow demonstration, not a legally reliable approval or accounting control.

Credit notes never create cash receipts, refunds, or payments. They do not automatically classify project expenses or update accounting journals. Do not enter confidential live financial information.
