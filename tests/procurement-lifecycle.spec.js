const { test, expect } = require("@playwright/test");

async function seedPartialOrder(page) {
  await page.goto("/");
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
    c.projects = [{ id: "p1", name: "Partial delivery project", status: "Active" }];
    c.suppliers = [{ id: "sup-1", name: "Reliable Building Supplies", category: "Building materials" }];
    c.inventoryItems = [{ id: "item-1", name: "Cement", kind: "Material", unit: "bag", reorder: 0 }];
    c.purchaseOrders = [{
      id: "po-partial", number: "PO-0001", supplierId: "sup-1", itemId: "item-1",
      projectId: "p1", quantity: 10, received: 4, unitPrice: 500, date: "2026-12-01",
      status: "Partially received", estimateId: "estimate-1", estimateLineIndex: 0,
      technicalSourceId: "tech-1", technicalSourceRevision: "1", technicalSourceRef: "TECH-1"
    }];
    c.deliveries = [{
      id: "grn-1", number: "GRN-0001", orderId: "po-partial", itemId: "item-1",
      supplierId: "sup-1", projectId: "p1", estimateId: "estimate-1",
      estimateLineIndex: 0, technicalSourceId: "tech-1", technicalSourceRevision: "1",
      technicalSourceRef: "TECH-1", orderedQuantity: 10, acceptedQuantity: 4,
      rejectedQuantity: 0, quantity: 4, date: "2026-12-02", condition: "Accepted"
    }];
    c.stockMovements = [{
      id: "move-1", itemId: "item-1", quantity: 4, type: "Delivery receipt",
      date: "2026-12-02", projectId: "p1", orderId: "po-partial", receiptId: "grn-1",
      receiptNumber: "GRN-0001", estimateId: "estimate-1", estimateLineIndex: 0,
      technicalSourceId: "tech-1", technicalSourceRevision: "1", technicalSourceRef: "TECH-1"
    }];
    c.estimates = [{
      id: "estimate-1", title: "Approved estimate", status: "Ready for review",
      procurementApprovedAt: "2026-12-01T00:00:00.000Z",
      items: [{ description: "Cement", qty: 10, unit: "bag", sourceId: "tech-1",
        sourceProjectId: "p1", sourceRef: "TECH-1", sourceRevision: "1" }]
    }];
    c.technicalRecords = [{
      id: "tech-1", projectId: "p1", sourceRef: "TECH-1", revision: "1",
      quantity: 10, unit: "bag", estimateReviewStatus: "Accepted"
    }];
    c.supplierInvoices = [];
    localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
  });
  await page.reload();
  await page.getByRole("button", { name: /Procurement/ }).click();
  await page.locator('[data-pr-tab="orders"]').click();
}

test.describe("WinnerBuild purchase-order lifecycle", () => {

  test("flags stock consumption dated before the goods receipt that supplied it", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.stockMovements.push({
        id: "move-consume-before-receipt", number: "USE-0001", itemId: "item-1",
        quantity: -1, type: "Project consumption", date: "2026-12-01",
        projectId: "p1", estimateId: "estimate-1", estimateLineIndex: 0,
        technicalSourceId: "tech-1", technicalSourceRevision: "1",
        technicalSourceRef: "TECH-1", note: "Invalid pre-delivery consumption"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.getByText(/Available quantity: Reconciliation required bag/)).toBeVisible();
  });

  test("blocks a goods receipt dated before its purchase order", async ({ page }) => {
    await seedPartialOrder(page);
    await page.locator('[data-pr-tab="receipts"]').click();
    await page.locator("#pr-r-order").selectOption("po-partial");
    await page.locator("#pr-r-quantity").fill("1");
    await page.locator("#pr-r-rejected").fill("0");
    await page.locator("#pr-r-date").fill("2026-11-30");
    await page.locator("#pr-receipt-form button[type=submit]").click();
    await expect(page.locator("#pr-error")).toContainText("cannot precede the purchase order date");
    const receipts = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.deliveries.length;
    });
    expect(receipts).toBe(1);
  });


  test("closes only the unreceived balance while retaining accepted goods and invoice eligibility", async ({ page }) => {
    await seedPartialOrder(page);
    page.on("dialog", dialog => dialog.accept("Supplier confirmed the remaining quantity will not be delivered."));
    await expect(page.getByText("Remaining commitment: D3,000")).toBeVisible();
    await page.getByRole("button", { name: "Close remaining quantity" }).click();

    const order = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return { order: c.purchaseOrders[0], receipts: c.deliveries, audit: c.procurementAuditEvents };
    });
    expect(order.order.status).toBe("Closed");
    expect(order.order.received).toBe(4);
    expect(order.order.statusReason).toContain("remaining quantity");
    expect(order.order.statusHistory.at(-1).from).toBe("Partially received");
    expect(order.order.statusHistory.at(-1).to).toBe("Closed");
    expect(order.receipts).toHaveLength(1);
    expect(order.audit).toHaveLength(1);

    await expect(page.getByText("Remaining commitment: D0")).toBeVisible();
    await page.locator('[data-pr-tab="receipts"]').click();
    await expect(page.locator("#pr-r-order option[value='po-partial']")).toHaveCount(0);

    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator("#inv-order option[value='po-partial']")).toHaveCount(1);
    await page.locator("#inv-order").selectOption("po-partial");
    await page.locator("#inv-reference").fill("INV-CLOSED-OVER");
    await page.locator("#inv-date").fill("2026-12-02");
    await page.locator("#inv-amount").fill("2000.01");
    await page.locator("#inv-form button[type=submit]").click();
    await expect(page.locator("#inv-error")).toContainText("exceeds the value of accepted deliveries");
  });

  test("allows a draft order to be issued and cancelled orders require a reason", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.suppliers = [{ id: "sup-1", name: "Supplier A" }];
      c.inventoryItems = [{ id: "item-1", name: "Cement", kind: "Material", unit: "bag" }];
      c.purchaseOrders = [
        { id: "draft-issue", number: "PO-DRAFT-1", supplierId: "sup-1", itemId: "item-1",
          projectId: "p1", quantity: 5, received: 0, unitPrice: 400, date: "2026-12-01", status: "Draft" },
        { id: "draft-cancel", number: "PO-DRAFT-2", supplierId: "sup-1", itemId: "item-1",
          projectId: "p1", quantity: 3, received: 0, unitPrice: 400, date: "2026-12-01", status: "Draft" }
      ];
      c.deliveries = [];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="orders"]').click();
    await page.getByRole("button", { name: "Issue order" }).click();

    page.on("dialog", dialog => dialog.accept("Client changed the scope before delivery."));
    await page.getByRole("button", { name: "Cancel draft" }).click();
    const statuses = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.purchaseOrders.map(x => ({ status: x.status, reason: x.statusReason }));
    });
    expect(statuses.map(x => x.status)).toEqual(["Ordered", "Cancelled"]);
    expect(statuses[1].reason).toContain("scope");
  });

  test("blocks partial closure when accepted receipt totals do not match the order", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.deliveries[0].acceptedQuantity = 3;
      c.deliveries[0].quantity = 3;
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="orders"]').click();
    await page.getByRole("button", { name: "Close remaining quantity" }).click();
    await expect(page.getByText(/do not reconcile/i)).toBeVisible();
    const status = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.purchaseOrders[0].status;
    });
    expect(status).toBe("Partially received");
  });

  test("records mixed accepted and rejected quantities without stocking rejected goods or invoicing them", async ({ page }) => {
    await seedPartialOrder(page);
    await page.locator('[data-pr-tab="receipts"]').click();
    await page.locator("#pr-r-order").selectOption("po-partial");
    await page.locator("#pr-r-quantity").fill("3");
    await page.locator("#pr-r-rejected").fill("2");
    await page.locator("#pr-r-date").fill("2026-12-03");
    await page.locator("#pr-receipt-form button[type=submit]").click();

    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      const receipt = c.deliveries.find(x => x.orderId === "po-partial" && x.date === "2026-12-03");
      return {
        order: c.purchaseOrders.find(x => x.id === "po-partial"),
        receipt,
        movement: c.stockMovements.find(x => x.receiptId === receipt?.id)
      };
    });
    expect(result.receipt.acceptedQuantity).toBe(3);
    expect(result.receipt.rejectedQuantity).toBe(2);
    expect(result.receipt.quantity).toBe(3);
    expect(result.receipt.condition).toBe("Partially accepted");
    expect(result.order.received).toBe(7);
    expect(result.order.status).toBe("Partially received");
    expect(result.movement.quantity).toBe(3);

    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await page.locator("#inv-order").selectOption("po-partial");
    await page.locator("#inv-reference").fill("INV-MIXED-OVER");
    await page.locator("#inv-date").fill("2026-12-03");
    await page.locator("#inv-amount").fill("3500.01");
    await page.locator("#inv-form button[type=submit]").click();
    await expect(page.locator("#inv-error")).toContainText("exceeds the value of accepted deliveries");
  });

  test("returns accepted goods against their receipt, deducts stock and excludes initially rejected goods", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.deliveries.push({
        id: "grn-rejected", number: "GRN-REJECTED", orderId: "po-partial",
        itemId: "item-1", supplierId: "sup-1", projectId: "p1",
        estimateId: "estimate-1", estimateLineIndex: 0, technicalSourceId: "tech-1",
        technicalSourceRevision: "1", technicalSourceRef: "TECH-1",
        orderedQuantity: 10, acceptedQuantity: 0, rejectedQuantity: 2,
        quantity: 0, date: "2026-12-02", condition: "Rejected"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="returns"]').click();
    await expect(page.locator("#pr-return-receipt option[value='grn-rejected']")).toHaveCount(0);
    await page.locator("#pr-return-receipt").selectOption("grn-1");
    await page.locator("#pr-return-quantity").fill("4.01");
    await page.locator("#pr-return-date").fill("2026-12-04");
    await page.locator("#pr-return-inspector").fill("Site Storekeeper");
    await page.locator("#pr-return-evidence").fill("PHOTO-RET-001");
    await page.locator("#pr-return-reason").fill("Damaged goods confirmed after inspection");
    await page.locator("#pr-return-form button[type=submit]").click();
    await expect(page.locator("#pr-return-error")).toContainText("cannot exceed the unreturned accepted quantity");

    await page.locator("#pr-return-quantity").fill("2");
    await page.locator("#pr-return-form button[type=submit]").click();
    await expect(page.getByText("RET-0001 · Cement")).toBeVisible();
    const after = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return {
        stock: c.stockMovements.filter(m => m.itemId === "item-1").reduce((n, m) => n + Number(m.quantity), 0),
        returns: c.supplierReturns,
        returnMovements: c.stockMovements.filter(m => m.type === "Supplier return")
      };
    });
    expect(after.stock).toBe(2);
    expect(after.returns).toHaveLength(1);
    expect(after.returns[0].receiptId).toBe("grn-1");
    expect(after.returns[0].inspector).toBe("Site Storekeeper");
    expect(after.returns[0].evidenceRef).toBe("PHOTO-RET-001");
    expect(after.returnMovements).toHaveLength(1);
    expect(after.returnMovements[0].quantity).toBe(-2);

    await page.locator("#pr-return-receipt").selectOption("grn-1");
    await page.locator("#pr-return-quantity").fill("3");
    await page.locator("#pr-return-form button[type=submit]").click();
    await expect(page.locator("#pr-return-error")).toContainText("cannot exceed the unreturned accepted quantity");

    await page.locator("#pr-replacement-return").selectOption({ index: 1 });
    await page.locator("#pr-replacement-quantity").fill("2.01");
    await page.locator("#pr-replacement-accepted").fill("2.01");
    await page.locator("#pr-replacement-rejected").fill("0");
    await page.locator("#pr-replacement-date").fill("2026-12-05");
    await page.locator("#pr-replacement-inspector").fill("Site Storekeeper");
    await page.locator("#pr-replacement-notes").fill("Replacement bags inspected and accepted");
    await page.locator("#pr-replacement-form button[type=submit]").click();
    await expect(page.locator("#pr-replacement-error")).toContainText("cannot exceed the outstanding quantity");
    await page.locator("#pr-replacement-quantity").fill("2");
    await page.locator("#pr-replacement-accepted").fill("2");
    await page.locator("#pr-replacement-rejected").fill("1");
    await page.locator("#pr-replacement-form button[type=submit]").click();
    await expect(page.locator("#pr-replacement-error")).toContainText("must exactly equal");
    await page.locator("#pr-replacement-accepted").fill("1");
    await page.locator("#pr-replacement-rejected").fill("1");
    await page.locator("#pr-replacement-rejection").fill("One bag damaged on inspection");
    await page.locator("#pr-replacement-evidence").fill("PHOTO-RPL-001");
    await page.locator("#pr-replacement-form button[type=submit]").click();
    await expect(page.getByText("RPL-0001 · Cement")).toBeVisible();
    const replacementResult = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return {
        stock: c.stockMovements.filter(m => m.itemId === "item-1").reduce((n, m) => n + Number(m.quantity), 0),
        replacements: c.supplierReplacements,
        movements: c.stockMovements.filter(m => m.type === "Supplier replacement")
      };
    });
    expect(replacementResult.stock).toBe(3);
    expect(replacementResult.replacements).toHaveLength(1);
    expect(replacementResult.replacements[0].supplierReturnId).toBe(after.returns[0].id);
    expect(replacementResult.replacements[0].deliveredQuantity).toBe(2);
    expect(replacementResult.replacements[0].acceptedQuantity).toBe(1);
    expect(replacementResult.replacements[0].rejectedQuantity).toBe(1);
    expect(replacementResult.movements).toHaveLength(1);
    expect(replacementResult.movements[0].quantity).toBe(1);
    expect(replacementResult.replacements[0].inspector).toBe("Site Storekeeper");
    expect(replacementResult.replacements[0].evidenceRef).toBe("PHOTO-RPL-001");
    expect(replacementResult.replacements[0].rejectionReason).toContain("damaged");
    await expect(page.getByText(/Inspected by: Site Storekeeper/)).toBeVisible();

    // A fully rejected replacement is retained for audit but adds no stock.
    await page.locator("#pr-replacement-return").selectOption({ index: 1 });
    await page.locator("#pr-replacement-quantity").fill("1");
    await page.locator("#pr-replacement-accepted").fill("0");
    await page.locator("#pr-replacement-rejected").fill("1");
    await page.locator("#pr-replacement-date").fill("2026-12-07");
    await page.locator("#pr-replacement-inspector").fill("Site Storekeeper");
    await page.locator("#pr-replacement-rejection").fill("Replacement batch failed inspection");
    await page.locator("#pr-replacement-notes").fill("Entire replacement batch rejected");
    await page.locator("#pr-replacement-form button[type=submit]").click();
    const fullyRejected = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return { stock: c.stockMovements.filter(m => m.itemId === "item-1").reduce((n,m) => n + Number(m.quantity),0),
        replacements: c.supplierReplacements, movements: c.stockMovements.filter(m => m.type === "Supplier replacement"),
        audit: c.procurementAuditEvents.filter(e => e.type === "Supplier replacement inspected") };
    });
    expect(fullyRejected.stock).toBe(3);
    expect(fullyRejected.replacements).toHaveLength(2);
    expect(fullyRejected.movements).toHaveLength(1);
    expect(fullyRejected.audit.at(-1).acceptedQuantity).toBe(0);
    expect(fullyRejected.audit.at(-1).rejectionReason).toContain("failed inspection");
    await expect(page.getByText("Outstanding replacement:", { exact: false })).toBeVisible();
    await expect(page.getByText("Partially fulfilled", { exact: false })).toBeVisible();

    await page.locator("#pr-replacement-return").selectOption({ index: 1 });
    await page.locator("#pr-replacement-quantity").fill("1");
    await page.locator("#pr-replacement-accepted").fill("1");
    await page.locator("#pr-replacement-rejected").fill("0");
    await page.locator("#pr-replacement-date").fill("2026-12-06");
    await page.locator("#pr-replacement-inspector").fill("Site Storekeeper");
    await page.locator("#pr-replacement-notes").fill("Replacement for rejected unit inspected and accepted");
    await page.locator("#pr-replacement-form button[type=submit]").click();
    await expect(page.locator("#pr-replacement-error")).toContainText("cannot be dated before an earlier replacement");
    await page.locator("#pr-replacement-date").fill("2026-12-08");
    await page.locator("#pr-replacement-form button[type=submit]").click();
    const finalReplacementState = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return { stock: c.stockMovements.filter(m => m.itemId === "item-1").reduce((n,m) => n + Number(m.quantity),0),
        replacements: c.supplierReplacements, movements: c.stockMovements.filter(m => m.type === "Supplier replacement") };
    });
    expect(finalReplacementState.stock).toBe(4);
    expect(finalReplacementState.replacements).toHaveLength(3);
    expect(finalReplacementState.movements).toHaveLength(2);
    expect(finalReplacementState.movements.reduce((n,m) => n + Number(m.quantity),0)).toBe(2);
    await expect(page.getByText("Fulfilled by accepted replacement", { exact: false })).toBeVisible();
    await expect(page.getByText("Replacement quantity outstanding", { exact: false })).toBeVisible();
  });

  test("links supplier credit notes only to returns from the invoice supplier and purchase order", async ({ page }) => {
    await seedPartialOrder(page);
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="returns"]').click();
    await page.locator("#pr-return-receipt").selectOption("grn-1");
    await page.locator("#pr-return-quantity").fill("1");
    await page.locator("#pr-return-date").fill("2026-12-04");
    await page.locator("#pr-return-reason").fill("Defective cement bags");
    await page.locator("#pr-return-form button[type=submit]").click();

    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns.push({ id: "wrong-return", number: "RET-WRONG", receiptId: "other-receipt",
        receiptNumber: "GRN-OTHER", orderId: "other-order", itemId: "item-1", supplierId: "other-supplier",
        projectId: "p1", quantity: 1, date: "2026-12-04", reason: "Other supplier return" });
      c.suppliers.push({ id: "other-supplier", name: "Other Supplier" });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await page.locator("#inv-order").selectOption("po-partial");
    await page.locator("#inv-reference").fill("INV-RETURN-LINK");
    await page.locator("#inv-date").fill("2026-12-03");
    await page.locator("#inv-amount").fill("1000");
    await page.locator("#inv-form button[type=submit]").click();

    const cashBefore = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return (c.cashTransactions || []).length;
    });
    await page.locator("#inv-credit-invoice").selectOption({ index: 1 });
    await page.locator("#inv-credit-return").selectOption("wrong-return");
    await page.locator("#inv-credit-reference").fill("CN-WRONG-RETURN");
    await page.locator("#inv-credit-date").fill("2026-12-05");
    await page.locator("#inv-credit-amount").fill("1000.01");
    await page.locator("#inv-credit-reason").fill("Supplier credit for returned goods");
    await page.locator("#inv-credit-form button[type=submit]").click();
    await expect(page.locator("#inv-credit-error")).toContainText("same supplier and purchase order");

    await page.locator("#inv-credit-return").selectOption({ index: 1 });
    await page.locator("#inv-credit-amount").fill("1000.01");
    await page.locator("#inv-credit-form button[type=submit]").click();
    await expect(page.locator("#inv-credit-error")).toContainText("exceeds the invoice balance");

    await page.locator("#inv-credit-amount").fill("500");
    await page.locator("#inv-credit-form button[type=submit]").click();
    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return { note: c.supplierCreditNotes[0], cashCount: (c.cashTransactions || []).length };
    });
    expect(result.note.supplierReturnId).toBeTruthy();
    expect(result.note.supplierReturnId).not.toBe("wrong-return");
    expect(result.note.amount).toBe(500);
    expect(result.note.approvalStatus).toBe("Pending");
    expect(result.cashCount).toBe(cashBefore);
    await expect(page.locator(".inv-record").filter({ hasText: "CN-WRONG-RETURN" })).toHaveCount(0);
    await expect(page.locator(".inv-record").filter({ hasText: "Supplier credit for returned goods" })).toContainText("Pending");
    await expect(page.locator(".inv-record").filter({ hasText: "INV-RETURN-LINK" })).toContainText("Balance due: D1,000.00");
    let promptAnswer = "Return inspected; supplier credit document checked for demo.";
    page.on("dialog", dialog => dialog.accept(promptAnswer));
    await page.locator('[data-credit-action="approve"]').click();
    const approved = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return { note: c.supplierCreditNotes[0], invoice: c.supplierInvoices[0],
        cashCount: (c.cashTransactions || []).length };
    });
    expect(approved.note.approvalStatus).toBe("Approved");
    expect(approved.note.reviewReason).toContain("Return inspected");
    expect(approved.cashCount).toBe(cashBefore);
    await expect(page.locator(".inv-record").filter({ hasText: "INV-RETURN-LINK" })).toContainText("Balance due: D500.00");

    await page.locator("#inv-credit-invoice").selectOption({ index: 1 });
    await page.locator("#inv-credit-reference").fill("CN-REJECTED");
    await page.locator("#inv-credit-date").fill("2026-12-06");
    await page.locator("#inv-credit-amount").fill("200");
    await page.locator("#inv-credit-reason").fill("Additional unsupported supplier claim");
    await page.locator("#inv-credit-form button[type=submit]").click();
    promptAnswer = "Supporting supplier evidence was not provided.";
    await page.locator('[data-credit-action="reject"]').click();
    const rejected = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return { note: c.supplierCreditNotes.find(x => x.reference === "CN-REJECTED"),
        balance: c.supplierInvoices[0].amount - c.supplierCreditNotes.filter(n => !n.approvalStatus || n.approvalStatus === "Approved").reduce((sum,n) => sum + n.amount, 0) };
    });
    expect(rejected.note.approvalStatus).toBe("Rejected");
    expect(rejected.note.reviewReason).toContain("evidence");
    expect(rejected.balance).toBe(500);
  });

  test("blocks stock totals when a supplier return has duplicate stock movements", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      const ret = { id: "ret-integrity", number: "RET-INT-1", receiptId: "grn-1",
        receiptNumber: "GRN-0001", orderId: "po-partial", itemId: "item-1",
        supplierId: "sup-1", projectId: "p1", quantity: 1, date: "2026-12-03",
        reason: "Cross-record integrity test", inspector: "Storekeeper" };
      const movement = { id: "ret-move-1", itemId: "item-1", quantity: -1,
        type: "Supplier return", date: ret.date, projectId: "p1", orderId: "po-partial",
        receiptId: "grn-1", receiptNumber: "GRN-0001", supplierReturnId: ret.id,
        returnNumber: ret.number };
      c.supplierReturns = [ret];
      c.stockMovements.push(movement, { ...movement, id: "ret-move-2" });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.locator(".pr-item").filter({ hasText: "Cement" })).toContainText("NaN bag");
  });

  test("reconciles replacement return number and accepted quantity against its source return", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{ id: "ret-meta", number: "RET-META", receiptId: "grn-1",
        receiptNumber: "GRN-0001", orderId: "po-partial", itemId: "item-1",
        supplierId: "sup-1", projectId: "p1", quantity: 1, date: "2026-12-03",
        reason: "Replacement metadata test", inspector: "Storekeeper" }];
      c.supplierReplacements = [{ id: "rpl-meta", number: "RPL-META",
        supplierReturnId: "ret-meta", returnNumber: "RET-META", orderId: "po-partial",
        itemId: "item-1", supplierId: "sup-1", deliveredQuantity: 1,
        acceptedQuantity: 1, rejectedQuantity: 0, quantity: 1, date: "2026-12-04",
        notes: "Replacement metadata test", inspector: "Storekeeper" }];
      c.stockMovements.push(
        { id: "ret-meta-move", itemId: "item-1", quantity: -1, type: "Supplier return",
          date: "2026-12-03", projectId: "p1", orderId: "po-partial", receiptId: "grn-1",
          receiptNumber: "GRN-0001", supplierReturnId: "ret-meta", returnNumber: "RET-META" },
        { id: "rpl-meta-move", itemId: "item-1", quantity: 1, type: "Supplier replacement",
          date: "2026-12-04", projectId: "p1", orderId: "po-partial", receiptId: "grn-1",
          receiptNumber: "GRN-0001", returnNumber: "RET-META", supplierReturnId: "ret-meta",
          supplierReplacementId: "rpl-meta", replacementNumber: "RPL-META" }
      );
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReplacements[0].returnNumber = "RET-WRONG";
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.locator(".pr-item").filter({ hasText: "Cement" })).toContainText("Reconciliation required");

    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReplacements[0].returnNumber = "RET-META";
      c.supplierReplacements[0].quantity = 0.5;
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.locator(".pr-item").filter({ hasText: "Cement" })).toContainText("Reconciliation required");
  });

  test("allows a rejected supplier replacement to be redelivered without exceeding accepted return quantity", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{ id: "ret-redelivery", number: "RET-REDELIVERY", receiptId: "grn-1",
        receiptNumber: "GRN-0001", orderId: "po-partial", itemId: "item-1",
        supplierId: "sup-1", projectId: "p1", quantity: 1, date: "2026-12-03",
        reason: "Defective bag returned", inspector: "Storekeeper" }];
      c.supplierReplacements = [
        { id: "rpl-rejected", number: "RPL-REJECTED", supplierReturnId: "ret-redelivery",
          returnNumber: "RET-REDELIVERY", orderId: "po-partial", itemId: "item-1",
          supplierId: "sup-1", deliveredQuantity: 1, acceptedQuantity: 0, rejectedQuantity: 1,
          quantity: 0, date: "2026-12-04", notes: "First replacement was damaged",
          inspector: "Storekeeper", rejectionReason: "Damaged on arrival" },
        { id: "rpl-accepted", number: "RPL-ACCEPTED", supplierReturnId: "ret-redelivery",
          returnNumber: "RET-REDELIVERY", orderId: "po-partial", itemId: "item-1",
          supplierId: "sup-1", deliveredQuantity: 1, acceptedQuantity: 1, rejectedQuantity: 0,
          quantity: 1, date: "2026-12-05", notes: "Second replacement passed inspection",
          inspector: "Storekeeper" }
      ];
      c.stockMovements.push(
        { id: "ret-redelivery-move", itemId: "item-1", quantity: -1, type: "Supplier return",
          date: "2026-12-03", projectId: "p1", orderId: "po-partial", receiptId: "grn-1",
          receiptNumber: "GRN-0001", supplierReturnId: "ret-redelivery", returnNumber: "RET-REDELIVERY" },
        { id: "rpl-accepted-move", itemId: "item-1", quantity: 1, type: "Supplier replacement",
          date: "2026-12-05", projectId: "p1", orderId: "po-partial", receiptId: "grn-1",
          receiptNumber: "GRN-0001", returnNumber: "RET-REDELIVERY", supplierReturnId: "ret-redelivery",
          supplierReplacementId: "rpl-accepted", replacementNumber: "RPL-ACCEPTED" }
      );
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.locator(".pr-item").filter({ hasText: "Cement" })).toContainText("Available quantity: 4 bag");
  });

  test("blocks stock totals when a replacement crosses its supplier or receipt chain", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{ id: "ret-chain", number: "RET-CHAIN", receiptId: "grn-1",
        receiptNumber: "GRN-0001", orderId: "po-partial", itemId: "item-1",
        supplierId: "sup-1", projectId: "p1", quantity: 1, date: "2026-12-03",
        reason: "Chain integrity test", inspector: "Storekeeper" }];
      c.supplierReplacements = [{ id: "rpl-chain", number: "RPL-CHAIN",
        supplierReturnId: "ret-chain", returnNumber: "RET-CHAIN", orderId: "po-partial",
        itemId: "item-1", supplierId: "wrong-supplier", deliveredQuantity: 1,
        acceptedQuantity: 1, rejectedQuantity: 0, quantity: 1, date: "2026-12-04",
        notes: "Chain integrity test", inspector: "Storekeeper" }];
      c.stockMovements.push(
        { id: "ret-chain-move", itemId: "item-1", quantity: -1, type: "Supplier return",
          date: "2026-12-03", projectId: "p1", orderId: "po-partial", receiptId: "grn-1",
          receiptNumber: "GRN-0001", supplierReturnId: "ret-chain", returnNumber: "RET-CHAIN" },
        { id: "rpl-chain-move", itemId: "item-1", quantity: 1, type: "Supplier replacement",
          date: "2026-12-04", projectId: "p1", orderId: "po-partial", receiptId: "grn-1",
          receiptNumber: "GRN-0001", returnNumber: "RET-CHAIN", supplierReturnId: "ret-chain",
          supplierReplacementId: "rpl-chain", replacementNumber: "RPL-CHAIN" }
      );
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.locator(".pr-item").filter({ hasText: "Cement" })).toContainText("NaN bag");
  });
  test("blocks stock totals when purchase-order accepted totals do not reconcile to receipts", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.suppliers = [{ id: "sup-po-integrity", name: "Integrity Supplies", category: "Building materials" }];
      c.inventoryItems = [{ id: "item-po-integrity", name: "Cement", kind: "Material", unit: "bag" }];
      c.purchaseOrders = [{
        id: "po-integrity", number: "PO-INTEGRITY-001", supplierId: "sup-po-integrity",
        itemId: "item-po-integrity", quantity: 10, unitPrice: 500, date: "2026-12-01",
        status: "Partially received", received: 4
      }];
      c.deliveries = [{
        id: "grn-integrity", number: "GRN-INTEGRITY-001", orderId: "po-integrity",
        itemId: "item-po-integrity", supplierId: "sup-po-integrity", acceptedQuantity: 3,
        rejectedQuantity: 1, quantity: 3, date: "2026-12-02", condition: "Partially accepted"
      }];
      c.stockMovements = [{
        id: "movement-integrity", type: "Delivery receipt", itemId: "item-po-integrity",
        quantity: 3, date: "2026-12-02", orderId: "po-integrity", receiptId: "grn-integrity",
        receiptNumber: "GRN-INTEGRITY-001"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.locator(".pr-item").filter({ hasText: "Cement" })).toContainText("NaN bag");
  });


  test("flags orphan stock movements whose inventory item no longer exists", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.stockMovements.push({ id: "orphan-movement", itemId: "deleted-item", quantity: 2,
        type: "Opening balance", date: "2026-12-01", projectId: "p1" });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.getByText(/Available quantity: Reconciliation required bag/)).toBeVisible();
  });

  test("blocks equipment allocation dated before the equipment entered stock", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.inventoryItems = [{ id: "equipment-date-1", name: "Concrete mixer", kind: "Equipment", unit: "unit" }];
      c.stockMovements = [{ id: "equipment-opening-1", itemId: "equipment-date-1",
        quantity: 2, type: "Opening balance", date: "2026-12-05", note: "Dated availability fixture" }];
      c.assetAllocations = [];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="allocations"]').click();
    await page.locator("#pr-a-item").selectOption("equipment-date-1");
    await page.locator("#pr-a-quantity").fill("1");
    await page.locator("#pr-a-person").fill("Site crew");
    await page.locator("#pr-a-date").fill("2026-12-04");
    await page.locator("#pr-allocation-form button[type=submit]").click();
    await expect(page.locator("#pr-error")).toContainText("does not have enough unallocated equipment in stock");
    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return (c.assetAllocations || []).length;
    });
    expect(result).toBe(0);
  });

  test("blocks closing an equipment allocation when later stock returns leave insufficient units", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.inventoryItems[0].kind = "Equipment";
      c.assetAllocations = [{ id: "allocation-after-receipt", itemId: "item-1", quantity: 2,
        person: "Site crew", projectId: "p1", date: "2026-12-02", returned: false }];
      const ret = { id: "return-after-allocation", number: "RET-AFTER-ALLOC", receiptId: "grn-1",
        receiptNumber: "GRN-0001", orderId: "po-partial", itemId: "item-1", supplierId: "sup-1",
        projectId: "p1", quantity: 3, date: "2026-12-03", reason: "Supplier return after inspection",
        inspector: "Storekeeper" };
      c.supplierReturns = [ret];
      c.stockMovements.push({ id: "return-after-allocation-move", itemId: "item-1", quantity: -3,
        type: "Supplier return", date: ret.date, projectId: "p1", orderId: "po-partial",
        receiptId: "grn-1", receiptNumber: "GRN-0001", supplierReturnId: ret.id,
        returnNumber: ret.number });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="allocations"]').click();
    await page.locator('[data-pr-return="allocation-after-receipt"]').click();
    await expect(page.locator("#pr-error")).toContainText("allocation or asset history is inconsistent");
    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.assetAllocations[0];
    });
    expect(result.returned).toBe(false);
    expect(result.returnDate).toBeUndefined();
  });


  test("requires a stock movement for every accepted supplier replacement", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{ id: "ret-missing-rpl-move", number: "RET-MISSING-RPL-MOVE",
        receiptId: "grn-1", receiptNumber: "GRN-0001", orderId: "po-partial",
        itemId: "item-1", supplierId: "sup-1", projectId: "p1", quantity: 1,
        date: "2026-12-03", reason: "Replacement movement integrity test", inspector: "Storekeeper" }];
      c.supplierReplacements = [{ id: "rpl-missing-move", number: "RPL-MISSING-MOVE",
        supplierReturnId: "ret-missing-rpl-move", returnNumber: "RET-MISSING-RPL-MOVE",
        orderId: "po-partial", itemId: "item-1", supplierId: "sup-1",
        deliveredQuantity: 1, acceptedQuantity: 1, rejectedQuantity: 0, quantity: 1,
        date: "2026-12-04", notes: "Accepted replacement without its stock movement",
        inspector: "Storekeeper" }];
      c.stockMovements.push({ id: "ret-missing-rpl-move-stock", itemId: "item-1",
        quantity: -1, type: "Supplier return", date: "2026-12-03", projectId: "p1",
        orderId: "po-partial", receiptId: "grn-1", receiptNumber: "GRN-0001",
        supplierReturnId: "ret-missing-rpl-move", returnNumber: "RET-MISSING-RPL-MOVE" });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.locator(".pr-item").filter({ hasText: "Cement" })).toContainText("Reconciliation required");
  });


  test("requires one correctly dated stock deduction for every supplier return", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{ id: "ret-missing-move", number: "RET-MISSING-MOVE",
        receiptId: "grn-1", receiptNumber: "GRN-0001", orderId: "po-partial",
        itemId: "item-1", supplierId: "sup-1", projectId: "p1", quantity: 1,
        date: "2026-12-03", reason: "Return movement integrity test", inspector: "Storekeeper" }];
      c.stockMovements = c.stockMovements.filter(m => m.type !== "Supplier return");
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.locator(".pr-item").filter({ hasText: "Cement" })).toContainText("Reconciliation required");

    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.stockMovements.push({ id: "ret-wrong-date-move", itemId: "item-1",
        quantity: -1, type: "Supplier return", date: "2026-12-04", projectId: "p1",
        orderId: "po-partial", receiptId: "grn-1", receiptNumber: "GRN-0001",
        supplierReturnId: "ret-missing-move", returnNumber: "RET-MISSING-MOVE" });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.locator(".pr-item").filter({ hasText: "Cement" })).toContainText("Reconciliation required");
  });


  test("blocks a supplier return dated before its accepted delivery receipt", async ({ page }) => {
    await seedPartialOrder(page);
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="returns"]').click();
    await page.locator("#pr-return-receipt").selectOption("grn-1");
    await page.locator("#pr-return-quantity").fill("1");
    await page.locator("#pr-return-date").fill("2026-12-01");
    await page.locator("#pr-return-inspector").fill("Storekeeper");
    await page.locator("#pr-return-reason").fill("Chronology validation test");
    await page.locator("#pr-return-form button[type=submit]").click();
    await expect(page.locator("#pr-return-error")).toContainText("valid return date");
    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return { returns: (c.supplierReturns || []).length,
        returnMovements: (c.stockMovements || []).filter(m => m.type === "Supplier return").length };
    });
    expect(result).toEqual({ returns: 0, returnMovements: 0 });
  });


  test("blocks a replacement inspection dated before an earlier replacement delivery", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{ id: "ret-rpl-date", number: "RET-RPL-DATE",
        receiptId: "grn-1", receiptNumber: "GRN-0001", orderId: "po-partial",
        itemId: "item-1", supplierId: "sup-1", projectId: "p1", quantity: 1,
        date: "2026-12-03", reason: "Replacement chronology test", inspector: "Storekeeper" }];
      c.supplierReplacements = [{ id: "rpl-first-date", number: "RPL-FIRST-DATE",
        supplierReturnId: "ret-rpl-date", returnNumber: "RET-RPL-DATE",
        orderId: "po-partial", itemId: "item-1", supplierId: "sup-1",
        deliveredQuantity: 1, acceptedQuantity: 0, rejectedQuantity: 1, quantity: 0,
        date: "2026-12-05", notes: "First delivery rejected", inspector: "Storekeeper",
        rejectionReason: "Damaged on arrival" }];
      c.stockMovements.push({ id: "ret-rpl-date-move", itemId: "item-1",
        quantity: -1, type: "Supplier return", date: "2026-12-03", projectId: "p1",
        orderId: "po-partial", receiptId: "grn-1", receiptNumber: "GRN-0001",
        supplierReturnId: "ret-rpl-date", returnNumber: "RET-RPL-DATE" });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="returns"]').click();
    await page.locator("#pr-replacement-return").selectOption("ret-rpl-date");
    await page.locator("#pr-replacement-quantity").fill("1");
    await page.locator("#pr-replacement-accepted").fill("1");
    await page.locator("#pr-replacement-rejected").fill("0");
    await page.locator("#pr-replacement-date").fill("2026-12-04");
    await page.locator("#pr-replacement-inspector").fill("Storekeeper");
    await page.locator("#pr-replacement-notes").fill("Second delivery chronology test");
    await page.locator("#pr-replacement-form button[type=submit]").click();
    await expect(page.locator("#pr-replacement-error")).toContainText("cannot be dated before an earlier replacement");
    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return { replacements: c.supplierReplacements.length,
        replacementMovements: c.stockMovements.filter(m => m.type === "Supplier replacement").length };
    });
    expect(result).toEqual({ replacements: 1, replacementMovements: 0 });
  });


  test("flags historical supplier replacements stored out of inspection-date order", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{ id: "ret-rpl-order", number: "RET-RPL-ORDER",
        receiptId: "grn-1", receiptNumber: "GRN-0001", orderId: "po-partial",
        itemId: "item-1", supplierId: "sup-1", projectId: "p1", quantity: 1,
        date: "2026-12-03", reason: "Replacement order test", inspector: "Storekeeper" }];
      c.supplierReplacements = [
        { id: "rpl-later", number: "RPL-LATER", supplierReturnId: "ret-rpl-order",
          returnNumber: "RET-RPL-ORDER", orderId: "po-partial", itemId: "item-1",
          supplierId: "sup-1", deliveredQuantity: 1, acceptedQuantity: 0,
          rejectedQuantity: 1, quantity: 0, date: "2026-12-05", notes: "Later inspection",
          inspector: "Storekeeper", rejectionReason: "Damaged" },
        { id: "rpl-earlier", number: "RPL-EARLIER", supplierReturnId: "ret-rpl-order",
          returnNumber: "RET-RPL-ORDER", orderId: "po-partial", itemId: "item-1",
          supplierId: "sup-1", deliveredQuantity: 1, acceptedQuantity: 0,
          rejectedQuantity: 1, quantity: 0, date: "2026-12-04", notes: "Earlier inspection",
          inspector: "Storekeeper", rejectionReason: "Damaged" }
      ];
      c.stockMovements.push({ id: "ret-rpl-order-move", itemId: "item-1",
        quantity: -1, type: "Supplier return", date: "2026-12-03", projectId: "p1",
        orderId: "po-partial", receiptId: "grn-1", receiptNumber: "GRN-0001",
        supplierReturnId: "ret-rpl-order", returnNumber: "RET-RPL-ORDER" });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.getByText(/Available quantity: Reconciliation required bag/)).toBeVisible();
  });


  test("flags material consumption linked to a missing or wrong-project work activity", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.stockMovements.push({
        id: "move-consume-orphan-activity", number: "USE-0001", itemId: "item-1",
        quantity: -1, type: "Project consumption", date: "2026-12-03",
        projectId: "p1", estimateId: "estimate-1", estimateLineIndex: 0,
        technicalSourceId: "tech-1", technicalSourceRevision: "1",
        technicalSourceRef: "TECH-1", workProgressId: "missing-or-wrong-project-activity",
        note: "Consumption with an invalid work activity link"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.getByText(/Available quantity: Reconciliation required bag/)).toBeVisible();
  });


  test("flags duplicate identifiers in linked work activity history", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.stockMovements.push({
        id: "move-consume-duplicate-activity", number: "USE-0001", itemId: "item-1",
        quantity: -1, type: "Project consumption", date: "2026-12-03",
        projectId: "p1", estimateId: "estimate-1", estimateLineIndex: 0,
        technicalSourceId: "tech-1", technicalSourceRevision: "1",
        technicalSourceRef: "TECH-1", workProgressId: "duplicate-activity",
        note: "Consumption with a duplicate activity identifier"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.evaluate(() => {
      window.WBGetWorkProgressRecords = () => [
        { id: "duplicate-activity", projectId: "p1", activity: "Foundation" },
        { id: "duplicate-activity", projectId: "p1", activity: "Blockwork" }
      ];
    });
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.getByText(/Available quantity: Reconciliation required bag/)).toBeVisible();
  });


  test("flags material consumption linked to a duplicated estimate identifier", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      const estimate = c.estimates.find(x => x.id === "estimate-1");
      c.estimates.push({ ...JSON.parse(JSON.stringify(estimate)), title: "Duplicate estimate record" });
      c.stockMovements.push({
        id: "move-consume-duplicate-estimate", number: "USE-DUP-EST", itemId: "item-1",
        quantity: -1, type: "Project consumption", date: "2026-12-03",
        projectId: "p1", estimateId: "estimate-1", estimateLineIndex: 0,
        technicalSourceId: "tech-1", technicalSourceRevision: "1",
        technicalSourceRef: "TECH-1", note: "Consumption with duplicate estimate identity"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.getByText(/Available quantity: Reconciliation required bag/)).toBeVisible();
  });

  test("flags material consumption linked to a duplicated technical source identifier", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      const source = c.technicalRecords.find(x => x.id === "tech-1");
      c.technicalRecords.push({ ...JSON.parse(JSON.stringify(source)), title: "Duplicate technical source" });
      c.stockMovements.push({
        id: "move-consume-duplicate-source", number: "USE-DUP-SRC", itemId: "item-1",
        quantity: -1, type: "Project consumption", date: "2026-12-03",
        projectId: "p1", estimateId: "estimate-1", estimateLineIndex: 0,
        technicalSourceId: "tech-1", technicalSourceRevision: "1",
        technicalSourceRef: "TECH-1", note: "Consumption with duplicate technical source identity"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.getByText(/Available quantity: Reconciliation required bag/)).toBeVisible();
  });


  test("flags material consumption when its linked drawing record identifier is duplicated", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.estimates[0].items[0].sourceDrawingId = "drawing-duplicate-id";
      c.estimates[0].items[0].sourceDrawingRevision = "A";
      c.technicalRecords[0].drawingId = "drawing-duplicate-id";
      c.drawings = [
        { id: "drawing-duplicate-id", projectId: "p1", drawingNo: "S-01", revision: "A", status: "For review" },
        { id: "drawing-duplicate-id", projectId: "p1", drawingNo: "S-02", revision: "A", status: "For review" }
      ];
      c.stockMovements.push({
        id: "move-consume-duplicate-drawing", number: "USE-DUP-DRAW", itemId: "item-1",
        quantity: -1, type: "Project consumption", date: "2026-12-03",
        projectId: "p1", estimateId: "estimate-1", estimateLineIndex: 0,
        technicalSourceId: "tech-1", technicalSourceRevision: "1",
        technicalSourceRef: "TECH-1", sourceDrawingId: "drawing-duplicate-id",
        sourceDrawingRevision: "A"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.getByText(/Available quantity: Reconciliation required bag/)).toBeVisible();
  });

  test("flags material consumption when the linked drawing revision is duplicated", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.estimates[0].items[0].sourceDrawingId = "drawing-revision-one";
      c.estimates[0].items[0].sourceDrawingRevision = "A";
      c.technicalRecords[0].drawingId = "drawing-revision-one";
      c.drawings = [
        { id: "drawing-revision-one", projectId: "p1", drawingNo: "S-01", revision: "A", status: "For review" },
        { id: "drawing-revision-two", projectId: "p1", drawingNo: "S-01", revision: "A", status: "For review" }
      ];
      c.stockMovements.push({
        id: "move-consume-duplicate-drawing-revision", number: "USE-DUP-REV", itemId: "item-1",
        quantity: -1, type: "Project consumption", date: "2026-12-03",
        projectId: "p1", estimateId: "estimate-1", estimateLineIndex: 0,
        technicalSourceId: "tech-1", technicalSourceRevision: "1",
        technicalSourceRef: "TECH-1", sourceDrawingId: "drawing-revision-one",
        sourceDrawingRevision: "A"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="inventory"]').click();
    await expect(page.getByText(/Available quantity: Reconciliation required bag/)).toBeVisible();
  });


  test("blocks estimate procurement approval when a technical source identifier is duplicated", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      delete c.estimates[0].procurementApprovedAt;
      c.estimates[0].status = "Ready for review";
      c.technicalRecords.push({ ...c.technicalRecords[0] });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.evaluate(() => window.showPanel("estimates"));
    await page.locator('#wbEstimateList [data-act="view"]').click();
    let alertMessage = "";
    page.once("dialog", async dialog => {
      alertMessage = dialog.message();
      await dialog.accept();
    });
    await page.locator('#wbEstimateDetail [data-act="approve-procurement"]').click();
    expect(alertMessage).toContain("no longer accepted or have an outdated drawing source");
    const approvedAt = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.estimates[0].procurementApprovedAt || "";
    });
    expect(approvedAt).toBe("");
  });

  test("does not delete a technical register record when its identifier is duplicated", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.technicalRecords.push({ ...c.technicalRecords[0] });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.evaluate(() => window.showPanel("technical"));
    await expect(page.locator("#wbTechList .wb-tech-record")).toHaveCount(2);
    await page.locator('#wbTechList [data-tech-act="delete"]').first().click();
    const recordCount = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.technicalRecords.filter(x => x.id === "tech-1").length;
    });
    expect(recordCount).toBe(2);
  });


  test("withdraws procurement approval and flags an estimate when its technical source is deleted", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => window.showPanel("technical"));
    page.once("dialog", dialog => dialog.accept());
    await page.locator('#wbTechList [data-tech-act="delete"]').click();
    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      const estimate = c.estimates[0];
      return {
        procurementApprovedAt: estimate.procurementApprovedAt || "",
        sourceReviewRequired: estimate.sourceReviewRequired === true,
        sourceReviewReason: estimate.sourceReviewReason || "",
        technicalRecordCount: c.technicalRecords.filter(x => x.id === "tech-1").length
      };
    });
    expect(result.procurementApprovedAt).toBe("");
    expect(result.sourceReviewRequired).toBe(true);
    expect(result.sourceReviewReason).toContain("deleted");
    expect(result.technicalRecordCount).toBe(0);
  });


  test("withdraws estimate procurement approval when a linked drawing receives a newer revision", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.drawings = [{
        id: "drawing-rev-a", projectId: "p1", drawingNo: "S-01",
        revision: "A", title: "Structural foundation plan",
        discipline: "Structural", status: "Approved for construction",
        created: "2026-11-01T00:00:00.000Z"
      }];
      c.technicalRecords[0].drawingId = "drawing-rev-a";
      c.estimates[0].items[0].sourceDrawingId = "drawing-rev-a";
      c.estimates[0].items[0].sourceDrawingRevision = "A";
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.evaluate(() => {
      window.showPanel("drawings");
      document.getElementById("wbDrawProject").value = "p1";
      document.getElementById("wbDrawNumber").value = "S-01";
      document.getElementById("wbDrawRevision").value = "B";
      document.getElementById("wbDrawTitle").value = "Structural foundation plan";
      document.getElementById("wbDrawDiscipline").value = "Structural";
      document.getElementById("wbDrawStatus").value = "For review";
      document.getElementById("wbDrawForm").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return {
        approvedAt: c.estimates[0].procurementApprovedAt || "",
        estimateReviewRequired: c.estimates[0].sourceReviewRequired === true,
        estimateReason: c.estimates[0].sourceReviewReason || "",
        technicalStatus: c.technicalRecords[0].estimateReviewStatus,
        oldDrawingStatus: c.drawings.find(x => x.id === "drawing-rev-a").status,
        newRevisionExists: c.drawings.some(x => x.drawingNo === "S-01" && x.revision === "B")
      };
    });
    expect(result.approvedAt).toBe("");
    expect(result.estimateReviewRequired).toBe(true);
    expect(result.estimateReason).toContain("drawing revision");
    expect(result.technicalStatus).toBe("Review required");
    expect(result.oldDrawingStatus).toBe("Superseded");
    expect(result.newRevisionExists).toBe(true);
  });


  test("preserves and flags existing orders, receipts and consumption after an estimate source is invalidated", async ({ page }) => {
    await seedPartialOrder(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.estimates[0].sourceReviewRequired = true;
      c.estimates[0].sourceReviewReason = "A linked drawing revision was superseded. Recheck the technical quantities.";
      c.estimates[0].procurementApprovedAt = "";
      c.stockMovements.push({
        id: "usage-existing-stale-source", number: "USE-0001", itemId: "item-1",
        quantity: -1, type: "Project consumption", date: "2026-12-03",
        projectId: "p1", estimateId: "estimate-1", estimateLineIndex: 0,
        technicalSourceId: "tech-1", technicalSourceRevision: "1",
        technicalSourceRef: "TECH-1", note: "Historical consumption"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();

    await page.locator('[data-pr-tab="orders"]').click();
    await expect(page.getByText(/Source review required:/).first()).toBeVisible();
    expect(await page.locator("#pr-o-estimate option").count()).toBe(1);

    await page.locator('[data-pr-tab="receipts"]').click();
    await expect(page.getByText(/Source review required:/).first()).toBeVisible();

    await page.locator('[data-pr-tab="usage"]').click();
    await expect(page.getByText(/Source review required:/).first()).toBeVisible();
    expect(await page.locator("#pr-u-estimate option").count()).toBe(1);

    const history = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return {
        orders: c.purchaseOrders.length,
        receipts: c.deliveries.length,
        consumption: c.stockMovements.filter(x => x.type === "Project consumption").length,
        approval: c.estimates[0].procurementApprovedAt || ""
      };
    });
    expect(history.orders).toBe(1);
    expect(history.receipts).toBe(1);
    expect(history.consumption).toBe(1);
    expect(history.approval).toBe("");
  });

});