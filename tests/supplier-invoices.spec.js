const { test, expect } = require("@playwright/test");

async function seedInvoiceScenario(page) {
  await page.goto("/");
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
    c.suppliers = [{ id: "sup-1", name: "Ceesay Supplies", category: "Building materials" }];
    c.inventoryItems = [{ id: "item-1", name: "Cement", kind: "Material", unit: "bag" }];
    c.purchaseOrders = [{
      id: "po-1", number: "PO-0001", supplierId: "sup-1", itemId: "item-1",
      projectId: "p1", quantity: 10, unitPrice: 500, date: "2026-12-01",
      status: "Received", received: 10
    }];
    c.deliveries = [{
      id: "grn-1", number: "GRN-0001", orderId: "po-1", itemId: "item-1",
      supplierId: "sup-1", projectId: "p1", acceptedQuantity: 10,
      rejectedQuantity: 0, quantity: 10, date: "2026-12-02", condition: "Accepted"
    }];
    c.cashTransactions = [{
      id: "cash-1", direction: "Paid", amount: 3000, date: "2026-12-03",
      counterparty: "Ceesay Supplies", category: "Project materials", projectId: "p1"
    }];
    localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
  });
  await page.reload();
  await page.getByRole("button", { name: /Supplier Invoices/ }).click();
  await expect(page.getByRole("heading", { name: "Supplier Invoices & Payments" })).toBeVisible();
}

test.describe("WinnerBuild supplier invoice and payment allocation", () => {
  test("records invoice only up to accepted delivery value and allocates existing cash", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-001");
    await page.locator("#inv-date").fill("2026-12-02");
    await page.locator("#inv-due").fill("2026-12-20");
    await page.locator("#inv-amount").fill("4000");
    await page.locator("#inv-form button[type=submit]").click();
    await expect(page.getByText("INV-001 · D4,000.00")).toBeVisible();

    await page.locator("#inv-cash").selectOption("cash-1");
    await page.locator("#inv-target").selectOption({ label: /INV-001/ });
    await page.locator("#inv-allocation-amount").fill("2500");
    await page.locator("#inv-allocation-form button[type=submit]").click();
    await expect(page.getByText("Allocated: D2,500.00 · Balance: D1,500.00")).toBeVisible();
    await expect(page.getByText("D2,500.00 allocated")).toBeVisible();
  });

  test("blocks invoice amount above accepted delivery value", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-OVER");
    await page.locator("#inv-date").fill("2026-12-02");
    await page.locator("#inv-amount").fill("5000.01");
    await page.locator("#inv-form button[type=submit]").click();
    await expect(page.locator("#inv-error")).toContainText("exceeds the value of accepted deliveries");
  });

  test("blocks allocations above remaining invoice or cash balances", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-002");
    await page.locator("#inv-date").fill("2026-12-02");
    await page.locator("#inv-amount").fill("4000");
    await page.locator("#inv-form button[type=submit]").click();
    await page.locator("#inv-cash").selectOption("cash-1");
    await page.locator("#inv-target").selectOption({ label: /INV-002/ });
    await page.locator("#inv-allocation-amount").fill("2500");
    await page.locator("#inv-allocation-form button[type=submit]").click();
    await page.locator("#inv-cash").selectOption("cash-1");
    await page.locator("#inv-target").selectOption({ label: /INV-002/ });
    await page.locator("#inv-allocation-amount").fill("600");
    await page.locator("#inv-allocation-form button[type=submit]").click();
    await expect(page.locator("#inv-allocation-error")).toContainText("exceeds the remaining unallocated cash payment");
  });
  test("reserves cash already allocated to equipment costs before supplier invoice payment", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets = [{
        id: "asset-1", tag: "WB-GEN-001", itemId: "generator-1", orderId: "po-eq",
        receiptId: "grn-eq", registeredDate: "2026-12-02", ownership: "Owned",
        condition: "Good", status: "Active", location: "Main yard"
      }];
      c.equipmentAssetFinancialEvents = [{
        id: "asset-cost-1", assetId: "asset-1", type: "Repair cost",
        date: "2026-12-03", cashTransactionId: "cash-1", amount: 1500,
        details: "Generator repair"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.getByRole("heading", { name: "Supplier Invoices & Payments" })).toBeVisible();
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-CROSS-001");
    await page.locator("#inv-date").fill("2026-12-02");
    await page.locator("#inv-amount").fill("4000");
    await page.locator("#inv-form button[type=submit]").click();

    await page.locator("#inv-cash").selectOption("cash-1");
    await page.locator("#inv-target").selectOption({ label: /INV-CROSS-001/ });
    await page.locator("#inv-allocation-amount").fill("1600");
    await page.locator("#inv-allocation-form button[type=submit]").click();
    await expect(page.locator("#inv-allocation-error")).toContainText("remaining unallocated cash payment");

    await page.locator("#inv-allocation-amount").fill("1500");
    await page.locator("#inv-allocation-form button[type=submit]").click();
    await expect(page.getByText("Cash allocated: D1,500.00 · Credits: D0.00 · Balance due: D3,500.00")).toBeVisible();
  });
  test("keeps reversed supplier payment allocations in history but removes them from paid balance", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierInvoices = [{
        id: "inv-reversed", supplierId: "sup-1", orderId: "po-1", itemId: "item-1",
        reference: "INV-REVERSED", invoiceDate: "2026-12-02", amount: 4000, currency: "GMD"
      }];
      c.supplierInvoiceAllocations = [{
        id: "allocation-reversed", invoiceId: "inv-reversed", cashTransactionId: "cash-1",
        supplierId: "sup-1", amount: 2500
      }];
      c.cashTransactions[0].reversedBy = "cash-reversal-1";
      c.cashTransactions.push({
        id: "cash-reversal-1", direction: "Received", amount: 3000, date: "2026-12-04",
        counterparty: "Ceesay Supplies", reference: "REVERSAL cash-1", reversalOf: "cash-1"
      });
      c.cashTransactions.push({
        id: "cash-2", direction: "Paid", amount: 1000, date: "2026-12-05",
        counterparty: "Ceesay Supplies", reference: "PAY-NEW-001"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.getByText("INV-REVERSED · D4,000.00")).toBeVisible();
    await expect(page.getByText("Payment reversed")).toBeVisible();
    await expect(page.getByText("Reversed — excluded from paid balance")).toBeVisible();
    await expect(page.getByText("Allocated from cash ledger").locator("..")).toContainText("D0.00");
    await expect(page.locator("#inv-cash option[value='cash-1']")).toHaveCount(0);

    await page.locator("#inv-cash").selectOption("cash-2");
    await page.locator("#inv-target").selectOption("inv-reversed");
    await page.locator("#inv-allocation-amount").fill("1000");
    await page.locator("#inv-allocation-form button[type=submit]").click();
    await expect(page.locator("#inv-allocation-error")).toBeEmpty();
    await expect(page.getByText("Cash allocated: D1,000.00 · Credits: D0.00 · Balance due: D3,000.00")).toBeVisible();
    await expect(page.getByText("Partly reversed")).toBeVisible();
  });


  test("caps supplier credit notes at the invoice balance and does not create cash", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-CREDIT-001");
    await page.locator("#inv-date").fill("2026-12-02");
    await page.locator("#inv-amount").fill("5000");
    await page.locator("#inv-form button[type=submit]").click();

    const before = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.cashTransactions.length;
    });
    await page.locator("#inv-credit-invoice").selectOption({ index: 1 });
    await page.locator("#inv-credit-reference").fill("CN-001");
    await page.locator("#inv-credit-date").fill("2026-12-04");
    await page.locator("#inv-credit-amount").fill("2000.01");
    await page.locator("#inv-credit-reason").fill("Returned damaged bags agreed with supplier");
    await page.locator("#inv-credit-form button[type=submit]").click();
    await expect(page.locator("#inv-credit-error")).toContainText("exceeds the invoice balance");

    await page.locator("#inv-credit-amount").fill("2000");
    await page.locator("#inv-credit-form button[type=submit]").click();
    await expect(page.getByText("CN-001 · D2,000.00")).toBeVisible();
    await expect(page.getByText(/Cash allocated: D3,000.00 · Credits: D2,000.00 · Balance due: D0.00/)).toBeVisible();
    const after = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return { cashCount: c.cashTransactions.length, notes: c.supplierCreditNotes };
    });
    expect(after.cashCount).toBe(before);
    expect(after.notes).toHaveLength(1);
  });


  test("blocks a credit note linked to a return from a different item chain", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierInvoices = [{ id: "inv-chain", reference: "INV-CHAIN", supplierId: "sup-1",
        orderId: "po-1", itemId: "item-1", invoiceDate: "2026-12-02", amount: 4000,
        currency: "GMD" }];
      c.supplierReturns = [{ id: "ret-chain", number: "RET-CHAIN", receiptId: "grn-1",
        receiptNumber: "GRN-0001", orderId: "po-1", supplierId: "sup-1",
        itemId: "different-item", projectId: "p1", quantity: 1,
        date: "2026-12-03", reason: "Returned goods", inspector: "Storekeeper" }];
      c.supplierCreditNotes = [{ id: "cn-chain", invoiceId: "inv-chain", supplierId: "sup-1",
        supplierReturnId: "ret-chain", reference: "CN-CHAIN", creditDate: "2026-12-04",
        amount: 100, currency: "GMD", reason: "Supplier credit for returned goods",
        approvalStatus: "Pending" }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator(".inv-warning")).toContainText("original receipt, return chain");
  });



  test("fails closed when equipment acquisition-cost references exceed their linked invoice", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierInvoices = [{ id: "inv-cost", reference: "INV-COST", supplierId: "sup-1",
        orderId: "po-1", itemId: "item-1", invoiceDate: "2026-12-02", amount: 4000,
        currency: "GMD" }];
      c.equipmentAssets = [
        { id: "asset-cost-1", tag: "WB-COST-001", itemId: "item-1", orderId: "po-1",
          receiptId: "grn-1", registeredDate: "2026-12-03", ownership: "Owned",
          condition: "Good", status: "Active", location: "Main yard", invoiceId: "inv-cost", acquisitionCost: 2500 },
        { id: "asset-cost-2", tag: "WB-COST-002", itemId: "item-1", orderId: "po-1",
          receiptId: "grn-1", registeredDate: "2026-12-03", ownership: "Owned",
          condition: "Good", status: "Active", location: "Main yard", invoiceId: "inv-cost", acquisitionCost: 2000 }
      ];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator(".inv-warning")).toContainText("asset acquisition-cost references");
    await expect(page.locator("#inv-allocation-form button[type=submit]")).toBeDisabled();
  });


  test("blocks supplier credit notes dated before their invoice", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-CHRONO-CREDIT");
    await page.locator("#inv-date").fill("2026-12-04");
    await page.locator("#inv-amount").fill("2000");
    await page.locator("#inv-form button[type=submit]").click();

    await page.locator("#inv-credit-invoice").selectOption({ index: 1 });
    await page.locator("#inv-credit-reference").fill("CN-BEFORE-INVOICE");
    await page.locator("#inv-credit-date").fill("2026-12-03");
    await page.locator("#inv-credit-amount").fill("500");
    await page.locator("#inv-credit-reason").fill("Chronology regression check");
    await page.locator("#inv-credit-form button[type=submit]").click();

    await expect(page.locator("#inv-credit-error")).toContainText("date on or after the invoice date");
    const count = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return (c.supplierCreditNotes || []).length;
    });
    expect(count).toBe(0);
  });

  test("blocks allocating a cash payment dated before its supplier invoice", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-CHRONO-PAYMENT");
    await page.locator("#inv-date").fill("2026-12-04");
    await page.locator("#inv-amount").fill("2000");
    await page.locator("#inv-form button[type=submit]").click();

    await page.locator("#inv-cash").selectOption("cash-1");
    await page.locator("#inv-target").selectOption({ label: /INV-CHRONO-PAYMENT/ });
    await page.locator("#inv-allocation-amount").fill("500");
    await page.locator("#inv-allocation-form button[type=submit]").click();

    await expect(page.locator("#inv-allocation-error")).toContainText("dated on or after the invoice date");
    const count = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return (c.supplierInvoiceAllocations || []).length;
    });
    expect(count).toBe(0);
  });


  test("caps a return-linked credit note at the returned goods value", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{
        id: "return-credit-cap", number: "RET-CREDIT-CAP", receiptId: "grn-1",
        receiptNumber: "GRN-0001", orderId: "po-1", itemId: "item-1",
        supplierId: "sup-1", projectId: "p1", quantity: 1,
        date: "2026-12-03", reason: "One damaged bag returned"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-RETURN-CAP");
    await page.locator("#inv-date").fill("2026-12-02");
    await page.locator("#inv-amount").fill("5000");
    await page.locator("#inv-form button[type=submit]").click();

    await page.locator("#inv-credit-invoice").selectOption({ index: 1 });
    await page.locator("#inv-credit-return").selectOption("return-credit-cap");
    await page.locator("#inv-credit-reference").fill("CN-RETURN-CAP");
    await page.locator("#inv-credit-date").fill("2026-12-04");
    await page.locator("#inv-credit-amount").fill("500.01");
    await page.locator("#inv-credit-reason").fill("Credit for one returned bag");
    await page.locator("#inv-credit-form button[type=submit]").click();
    await expect(page.locator("#inv-credit-error")).toContainText("exceeds the recorded value of goods");

    await page.locator("#inv-credit-amount").fill("500");
    await page.locator("#inv-credit-form button[type=submit]").click();
    const amount = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.supplierCreditNotes[0].amount;
    });
    expect(amount).toBe(500);
  });


  test("prevents credit and accepted replacement from compensating the same returned goods twice", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{
        id: "return-double-comp", number: "RET-DOUBLE-COMP", receiptId: "grn-1",
        receiptNumber: "GRN-0001", orderId: "po-1", itemId: "item-1",
        supplierId: "sup-1", projectId: "p1", quantity: 1,
        date: "2026-12-03", reason: "One damaged bag returned"
      }];
      c.supplierReplacements = [{
        id: "replacement-double-comp", number: "RPL-DOUBLE-COMP",
        supplierReturnId: "return-double-comp", returnNumber: "RET-DOUBLE-COMP",
        orderId: "po-1", itemId: "item-1", supplierId: "sup-1",
        deliveredQuantity: 1, acceptedQuantity: 1, rejectedQuantity: 0,
        quantity: 1, date: "2026-12-04", notes: "Accepted replacement",
        inspector: "Site Storekeeper"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-DOUBLE-COMP");
    await page.locator("#inv-date").fill("2026-12-02");
    await page.locator("#inv-amount").fill("5000");
    await page.locator("#inv-form button[type=submit]").click();

    await page.locator("#inv-credit-invoice").selectOption({ index: 1 });
    await page.locator("#inv-credit-return").selectOption("return-double-comp");
    await page.locator("#inv-credit-reference").fill("CN-DOUBLE-COMP");
    await page.locator("#inv-credit-date").fill("2026-12-05");
    await page.locator("#inv-credit-amount").fill("0.01");
    await page.locator("#inv-credit-reason").fill("Attempted duplicate compensation");
    await page.locator("#inv-credit-form button[type=submit]").click();
    await expect(page.locator("#inv-credit-error")).toContainText("accepted replacements cannot exceed");
    const count = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return (c.supplierCreditNotes || []).length;
    });
    expect(count).toBe(0);
  });


  test("blocks credit calculation when linked supplier replacement history is malformed", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{
        id: "return-malformed-replacement", number: "RET-MALFORMED",
        receiptId: "grn-1", receiptNumber: "GRN-0001", orderId: "po-1",
        itemId: "item-1", supplierId: "sup-1", projectId: "p1",
        quantity: 1, date: "2026-12-03", reason: "One damaged bag returned"
      }];
      c.supplierReplacements = [{
        id: "replacement-malformed", number: "RPL-MALFORMED",
        supplierReturnId: "return-malformed-replacement", returnNumber: "RET-MALFORMED",
        orderId: "po-1", itemId: "item-1", supplierId: "sup-1",
        deliveredQuantity: 1, acceptedQuantity: "not-a-number", rejectedQuantity: 0,
        quantity: 1, date: "2026-12-04", notes: "Malformed accepted quantity",
        inspector: "Site Storekeeper"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-MALFORMED-REPL");
    await page.locator("#inv-date").fill("2026-12-02");
    await page.locator("#inv-amount").fill("5000");
    await page.locator("#inv-form button[type=submit]").click();

    await page.locator("#inv-credit-invoice").selectOption({ index: 1 });
    await page.locator("#inv-credit-return").selectOption("return-malformed-replacement");
    await page.locator("#inv-credit-reference").fill("CN-MALFORMED-REPL");
    await page.locator("#inv-credit-date").fill("2026-12-05");
    await page.locator("#inv-credit-amount").fill("500");
    await page.locator("#inv-credit-reason").fill("Test malformed replacement protection");
    await page.locator("#inv-credit-form button[type=submit]").click();
    await expect(page.locator("#inv-credit-error")).toContainText("replacement history is invalid");
    const count = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return (c.supplierCreditNotes || []).length;
    });
    expect(count).toBe(0);
  });


  test("rejects equipment cash costs dated before asset registration", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets = [{
        id: "asset-date-check", tag: "WB-EQ-DATE-001", itemId: "generator-1",
        orderId: "po-eq", receiptId: "grn-eq", registeredDate: "2026-12-04",
        ownership: "Owned", condition: "Good", status: "Active", location: "Main yard"
      }];
      c.equipmentAssetFinancialEvents = [{
        id: "asset-cost-before-registration", assetId: "asset-date-check",
        type: "Maintenance cost", date: "2026-12-03", cashTransactionId: "cash-1",
        amount: 100, details: "Invalid pre-registration cost"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator(".inv-warning")).toContainText("invalid asset, Finance cash entry, direction, date or amount");
  });


  test("fails closed when an invoice-linked asset points to a different purchase-order item", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierInvoices = [{ id: "inv-asset-chain", reference: "INV-ASSET-CHAIN",
        supplierId: "sup-1", orderId: "po-1", itemId: "item-1",
        invoiceDate: "2026-12-02", amount: 4000, currency: "GMD" }];
      c.equipmentAssets = [{
        id: "asset-wrong-item", tag: "WB-WRONG-ITEM-001", itemId: "different-item",
        orderId: "po-1", receiptId: "grn-1", registeredDate: "2026-12-03",
        ownership: "Owned", condition: "Good", status: "Active", location: "Main yard",
        invoiceId: "inv-asset-chain", acquisitionCost: 1000
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator(".inv-warning")).toContainText("supplier, item, purchase order");
    await expect(page.locator("#inv-allocation-form button[type=submit]")).toBeDisabled();
  });

  test("fails closed when cash history contains a chained reversal", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.cashTransactions = [
        { id: "cash-1", direction: "Paid", amount: 3000, date: "2026-12-03", reversedBy: "cash-rev-1" },
        { id: "cash-rev-1", direction: "Received", amount: 3000, date: "2026-12-04", reversalOf: "cash-1", reversedBy: "cash-rev-2" },
        { id: "cash-rev-2", direction: "Paid", amount: 3000, date: "2026-12-05", reversalOf: "cash-rev-1" }
      ];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator(".inv-warning")).toContainText("Cash reversal history is invalid");
    await expect(page.locator("#inv-form button[type=submit]")).toBeDisabled();
  });

  test("revalidates return and replacement compensation before approving a pending credit note", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierInvoices = [{
        id: "inv-approval-guard", reference: "INV-APPROVAL-GUARD", supplierId: "sup-1",
        orderId: "po-1", itemId: "item-1", invoiceDate: "2026-12-02", amount: 5000,
        currency: "GMD"
      }];
      c.supplierReturns = [{
        id: "return-approval-guard", number: "RET-APPROVAL-GUARD", receiptId: "grn-1",
        receiptNumber: "GRN-0001", orderId: "po-1", itemId: "item-1",
        supplierId: "sup-1", projectId: "p1", quantity: 1,
        date: "2026-12-03", reason: "Returned bag"
      }];
      c.supplierCreditNotes = [{
        id: "credit-approval-guard", invoiceId: "inv-approval-guard", supplierId: "sup-1",
        supplierReturnId: "return-approval-guard", reference: "CN-APPROVAL-GUARD",
        creditDate: "2026-12-04", amount: 500, currency: "GMD",
        reason: "Credit for returned bag", approvalStatus: "Pending"
      }];
      c.supplierReplacements = [{
        id: "replacement-approval-guard", number: "RPL-APPROVAL-GUARD",
        supplierReturnId: "return-approval-guard", returnNumber: "RET-APPROVAL-GUARD",
        orderId: "po-1", itemId: "item-1", supplierId: "sup-1",
        deliveredQuantity: 1, acceptedQuantity: 1, rejectedQuantity: 0,
        quantity: 1, date: "2026-12-05", notes: "Accepted replacement",
        inspector: "Site Storekeeper"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    page.on("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Approve" }).click();
    const status = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.supplierCreditNotes[0].approvalStatus;
    });
    expect(status).toBe("Pending");
  });



  test("fails closed when a historical accepted receipt predates its purchase order", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.deliveries[0].date = "2026-11-30";
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator(".inv-warning")).toContainText("invalid supplier, order, date, reference, amount or accepted-delivery link");
  });


  test("rounds the combined accepted delivery value once across partial receipts", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.purchaseOrders[0].quantity = 1;
      c.purchaseOrders[0].unitPrice = 0.01;
      c.purchaseOrders[0].received = 1;
      c.deliveries = [
        { id: "grn-half-a", number: "GRN-HALF-A", orderId: "po-1", itemId: "item-1",
          supplierId: "sup-1", projectId: "p1", quantity: 0.5, acceptedQuantity: 0.5,
          rejectedQuantity: 0, date: "2026-12-02", condition: "Accepted" },
        { id: "grn-half-b", number: "GRN-HALF-B", orderId: "po-1", itemId: "item-1",
          supplierId: "sup-1", projectId: "p1", quantity: 0.5, acceptedQuantity: 0.5,
          rejectedQuantity: 0, date: "2026-12-03", condition: "Accepted" }
      ];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-ROUNDING");
    await page.locator("#inv-date").fill("2026-12-03");
    await page.locator("#inv-amount").fill("0.02");
    await page.locator("#inv-form button[type=submit]").click();
    await expect(page.locator("#inv-error")).toContainText("exceeds the value of accepted deliveries");
    await expect(page.getByText("INV-ROUNDING")).toHaveCount(0);
  });


  test("blocks an invoice dated before its linked purchase order", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-BEFORE-PO");
    await page.locator("#inv-date").fill("2026-11-30");
    await page.locator("#inv-amount").fill("1000");
    await page.locator("#inv-form button[type=submit]").click();
    await expect(page.locator("#inv-error")).toContainText("cannot precede the linked purchase order date");
    const count = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.supplierInvoices.length;
    });
    expect(count).toBe(0);
  });

  test("fails closed when historical supplier invoice predates its purchase order", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierInvoices = [{
        id: "inv-before-po", reference: "INV-BEFORE-PO", supplierId: "sup-1",
        orderId: "po-1", itemId: "item-1", invoiceDate: "2026-11-30",
        amount: 1000, currency: "GMD"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator(".inv-warning")).toContainText("invalid supplier, order, date, reference, amount or accepted-delivery link");
  });


  test("fails closed when a historical supplier invoice is attributed to a different project than its purchase order", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierInvoices = [{
        id: "inv-wrong-project", reference: "INV-WRONG-PROJECT", supplierId: "sup-1",
        orderId: "po-1", itemId: "item-1", projectId: "different-project",
        invoiceDate: "2026-12-02", amount: 1000, currency: "GMD"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator(".inv-warning")).toContainText("invalid supplier, order, date, reference, amount or accepted-delivery link");
  });


  test("credits only the unfilled value after rejected supplier replacements are redelivered", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{
        id: "return-redelivery-credit", number: "RET-REDELIVERY-CREDIT",
        receiptId: "grn-1", receiptNumber: "GRN-0001", orderId: "po-1",
        itemId: "item-1", supplierId: "sup-1", projectId: "p1",
        quantity: 1, date: "2026-12-03", reason: "One damaged bag returned"
      }];
      c.supplierReplacements = [
        { id: "replacement-rejected-credit", number: "RPL-REJECTED-CREDIT",
          supplierReturnId: "return-redelivery-credit", returnNumber: "RET-REDELIVERY-CREDIT",
          orderId: "po-1", itemId: "item-1", supplierId: "sup-1",
          deliveredQuantity: 1, acceptedQuantity: 0, rejectedQuantity: 1,
          quantity: 0, date: "2026-12-04", notes: "First replacement rejected",
          inspector: "Storekeeper", rejectionReason: "Damaged on arrival" },
        { id: "replacement-partial-credit", number: "RPL-PARTIAL-CREDIT",
          supplierReturnId: "return-redelivery-credit", returnNumber: "RET-REDELIVERY-CREDIT",
          orderId: "po-1", itemId: "item-1", supplierId: "sup-1",
          deliveredQuantity: 1, acceptedQuantity: 0.5, rejectedQuantity: 0.5,
          quantity: 0.5, date: "2026-12-05", notes: "Second replacement partly accepted",
          inspector: "Storekeeper", rejectionReason: "Half the delivery was damaged" }
      ];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-REDELIVERY-CREDIT");
    await page.locator("#inv-date").fill("2026-12-02");
    await page.locator("#inv-amount").fill("5000");
    await page.locator("#inv-form button[type=submit]").click();

    await page.locator("#inv-credit-invoice").selectOption({ index: 1 });
    await page.locator("#inv-credit-return").selectOption("return-redelivery-credit");
    await page.locator("#inv-credit-reference").fill("CN-REDELIVERY-CREDIT");
    await page.locator("#inv-credit-date").fill("2026-12-06");
    await page.locator("#inv-credit-amount").fill("250");
    await page.locator("#inv-credit-reason").fill("Credit for the half unit not replaced");
    await page.locator("#inv-credit-form button[type=submit]").click();

    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.supplierCreditNotes.find(x => x.reference === "CN-REDELIVERY-CREDIT");
    });
    expect(result.amount).toBe(250);
    expect(result.approvalStatus).toBe("Pending");
  });


  test("fails closed when supplier returns exceed the accepted quantity on their receipt", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [
        { id: "return-over-accepted-a", number: "RET-OVER-A", receiptId: "grn-1",
          receiptNumber: "GRN-0001", orderId: "po-1", itemId: "item-1",
          supplierId: "sup-1", projectId: "p1", quantity: 6,
          date: "2026-12-03", reason: "First return" },
        { id: "return-over-accepted-b", number: "RET-OVER-B", receiptId: "grn-1",
          receiptNumber: "GRN-0001", orderId: "po-1", itemId: "item-1",
          supplierId: "sup-1", projectId: "p1", quantity: 5,
          date: "2026-12-04", reason: "Second return" }
      ];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator(".inv-warning")).toContainText("Supplier return history is invalid or exceeds the accepted quantity");
    await expect(page.locator("#inv-form button[type=submit]")).toBeDisabled();
  });


  test("preserves supplier invoice capture and payment reconciliation while warning on a stale purchase-order source", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.estimates = [{
        id: "estimate-stale-source", title: "Bungalow estimate", status: "Ready for review",
        procurementApprovedAt: "2026-12-01T08:00:00.000Z",
        sourceReviewRequired: true,
        sourceReviewReason: "A newer drawing revision requires estimate review.",
        items: [{ sourceId: "technical-old", sourceProjectId: "p1", sourceRef: "TECH-01",
          sourceRevision: "R1", qty: 10, unit: "bag" }]
      }];
      Object.assign(c.purchaseOrders[0], {
        estimateId: "estimate-stale-source", estimateLineIndex: 0,
        technicalSourceId: "technical-old", technicalSourceRevision: "R1",
        technicalSourceRef: "TECH-01"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await page.locator("#inv-order").selectOption("po-1");
    await page.locator("#inv-reference").fill("INV-STALE-SOURCE");
    await page.locator("#inv-date").fill("2026-12-02");
    await page.locator("#inv-amount").fill("4000");
    await page.locator("#inv-form button[type=submit]").click();
    await expect(page.getByText("INV-STALE-SOURCE · D4,000.00")).toBeVisible();
    await expect(page.locator(".inv-record").filter({ hasText: "INV-STALE-SOURCE" }))
      .toContainText("Source review required");
    await page.locator("#inv-cash").selectOption("cash-1");
    await page.locator("#inv-target").selectOption({ label: /INV-STALE-SOURCE/ });
    await page.locator("#inv-allocation-amount").fill("2500");
    await page.locator("#inv-allocation-form button[type=submit]").click();
    await expect(page.locator("#inv-allocation-error")).toBeEmpty();
    await expect(page.locator(".inv-record").filter({ hasText: "INV-STALE-SOURCE" }))
      .toContainText("Source review required");
    const records = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return {
        invoiceCount: c.supplierInvoices.length,
        allocationCount: c.supplierInvoiceAllocations.length,
        amount: c.supplierInvoices[0].amount,
        allocated: c.supplierInvoiceAllocations[0].amount
      };
    });
    expect(records).toEqual({ invoiceCount: 1, allocationCount: 1, amount: 4000, allocated: 2500 });
  });

  test("blocks finance actions when an accepted supplier replacement has no matching stock movement", async ({ page }) => {
    await seedInvoiceScenario(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierReturns = [{
        id: "ret-ledger-check", number: "RET-LEDGER-CHECK", receiptId: "grn-1",
        receiptNumber: "GRN-0001", orderId: "po-1", itemId: "item-1",
        supplierId: "sup-1", projectId: "p1", quantity: 2,
        date: "2026-12-03", reason: "Damaged goods", inspector: "Storekeeper"
      }];
      c.supplierReplacements = [{
        id: "rpl-ledger-check", number: "RPL-LEDGER-CHECK",
        supplierReturnId: "ret-ledger-check", returnNumber: "RET-LEDGER-CHECK",
        orderId: "po-1", itemId: "item-1", supplierId: "sup-1",
        deliveredQuantity: 1, acceptedQuantity: 1, rejectedQuantity: 0,
        quantity: 1, date: "2026-12-04", notes: "Replacement accepted",
        inspector: "Storekeeper"
      }];
      c.stockMovements = [{
        id: "move-return-ledger-check", itemId: "item-1", quantity: -2,
        type: "Supplier return", date: "2026-12-03", projectId: "p1",
        orderId: "po-1", receiptId: "grn-1", receiptNumber: "GRN-0001",
        supplierReturnId: "ret-ledger-check", returnNumber: "RET-LEDGER-CHECK"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator(".inv-warning")).toContainText("do not reconcile with their stock movements");
    await expect(page.locator("#inv-form button[type=submit]")).toBeDisabled();
    await expect(page.locator("#inv-allocation-form button[type=submit]")).toBeDisabled();
  });

});
