const { test, expect } = require("@playwright/test");

async function seedEquipmentReceipt(page) {
  await page.goto("/");
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
    c.suppliers = [{ id: "sup-eq", name: "Banjul Plant Hire", category: "Equipment hire" }];
    c.inventoryItems = [{ id: "eq-1", name: "Concrete Mixer", kind: "Equipment", unit: "piece", price: 25000, priceDate: "2026-12-01", supplierId: "sup-eq" }];
    c.purchaseOrders = [{
      id: "po-eq", number: "PO-EQ-001", supplierId: "sup-eq", itemId: "eq-1",
      projectId: "p1", quantity: 2, unitPrice: 25000, date: "2026-12-01",
      status: "Received", received: 2, estimateId: "estimate-eq",
      estimateLineIndex: 0, technicalSourceId: "tech-eq", technicalSourceRevision: "1",
      technicalSourceRef: "TECH-EQ-001"
    }];
    c.deliveries = [{
      id: "grn-eq", number: "GRN-EQ-001", orderId: "po-eq", itemId: "eq-1",
      supplierId: "sup-eq", projectId: "p1", estimateId: "estimate-eq",
      estimateLineIndex: 0, technicalSourceId: "tech-eq", technicalSourceRevision: "1",
      technicalSourceRef: "TECH-EQ-001", orderedQuantity: 2, acceptedQuantity: 2,
      rejectedQuantity: 0, quantity: 2, date: "2026-12-02", condition: "Accepted"
    }];
    c.stockMovements = [{
      id: "move-eq", itemId: "eq-1", quantity: 2, type: "Delivery receipt",
      date: "2026-12-02", projectId: "p1", orderId: "po-eq", receiptId: "grn-eq",
      receiptNumber: "GRN-EQ-001", estimateId: "estimate-eq", estimateLineIndex: 0,
      technicalSourceId: "tech-eq", technicalSourceRevision: "1",
      technicalSourceRef: "TECH-EQ-001"
    }];
    c.supplierInvoices = [{
      id: "inv-eq", supplierId: "sup-eq", orderId: "po-eq", itemId: "eq-1",
      reference: "INV-EQ-001", invoiceDate: "2026-12-02", amount: 50000, currency: "GMD"
    }];
    c.cashTransactions = [{
      id: "cash-maint-1", direction: "Paid", amount: 5000, date: "2026-12-07",
      counterparty: "Banjul Plant Hire", reference: "PAY-EQ-001",
      category: "Equipment maintenance", projectId: "p1"
    }, {
      id: "cash-rent-1", direction: "Received", amount: 1000, date: "2026-12-08",
      counterparty: "Client A", reference: "RENT-EQ-001",
      category: "Equipment rental income", projectId: "p1"
    }];
    c.supplierInvoiceAllocations = [{
      id: "inv-alloc-existing", invoiceId: "inv-eq", cashTransactionId: "cash-maint-1",
      supplierId: "sup-eq", amount: 3000
    }];
    localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
  });
  await page.reload();
  await page.getByRole("button", { name: /Procurement/ }).click();
  await page.locator('[data-pr-tab="asset-register"]').click();
  await expect(page.getByRole("heading", { name: "Register received equipment" })).toBeVisible();
}

test.describe("WinnerBuild individual equipment asset lifecycle", () => {
  test("blocks an equipment allocation return before its issue date", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.assetAllocations = [{ id: "future-allocation", itemId: "eq-1", quantity: 1,
        person: "Site operator", date: "2026-12-30", projectId: "p1",
        returned: false }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="allocations"]').click();
    page.on("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Record return" }).click();
    await expect(page.locator("#pr-error")).toContainText("cannot precede the equipment allocation date");
    const allocation = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.assetAllocations[0];
    });
    expect(allocation.returned).toBe(false);
    expect(allocation.returnDate).toBeUndefined();
  });


  test("registers separate units from an accepted equipment receipt and records a transfer", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.locator("#asset-receipt").selectOption("grn-eq");
    await page.locator("#asset-count").fill("2");
    await page.locator("#asset-tags").fill("WB-MIX-001\nWB-MIX-002");
    await page.locator("#asset-serials").fill("SERIAL-001\n");
    await page.locator("#asset-invoice").selectOption("inv-eq");
    await page.locator("#asset-cost").fill("25000");
    await page.locator("#asset-location").fill("Main equipment yard");
    await page.locator("#asset-custodian").fill("Storekeeper");
    await page.locator("#asset-register-form button[type=submit]").click();
    await expect(page.getByText("WB-MIX-001 · Concrete Mixer")).toBeVisible();
    await expect(page.getByText("WB-MIX-002 · Concrete Mixer")).toBeVisible();

    await page.locator("#asset-event-target").selectOption({ label: /WB-MIX-001/ });
    await page.locator("#asset-event-type").selectOption("Transfer");
    await page.locator("#asset-event-date").fill("2026-12-04");
    await page.locator("#asset-event-details").fill("Issued to active project team");
    await page.locator("#asset-event-location").fill("Site A");
    await page.locator("#asset-event-custodian").fill("Lamin");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.getByText(/Location: Site A · Custodian: Lamin/)).toBeVisible();
    await expect(page.getByText(/Transfer · WB-MIX-001/)).toBeVisible();
  });


  test("blocks equipment registration dated before its accepted delivery receipt", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.locator("#asset-receipt").selectOption("grn-eq");
    await page.locator("#asset-count").fill("1");
    await page.locator("#asset-tags").fill("WB-BACKDATED-001");
    await page.locator("#asset-date").fill("2026-12-01");
    await page.locator("#asset-location").fill("Main equipment yard");
    await page.locator("#asset-register-form button[type=submit]").click();
    await expect(page.locator("#asset-register-error")).toContainText("Registration date cannot precede the accepted delivery receipt date");
    const count = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return (c.equipmentAssets || []).length;
    });
    expect(count).toBe(0);
  });

  test("blocks an asset event dated before its registration", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.locator("#asset-receipt").selectOption("grn-eq");
    await page.locator("#asset-count").fill("1");
    await page.locator("#asset-tags").fill("WB-CHRONO-001");
    await page.locator("#asset-date").fill("2026-12-10");
    await page.locator("#asset-location").fill("Main equipment yard");
    await page.locator("#asset-register-form button[type=submit]").click();
    await expect(page.getByText("WB-CHRONO-001 · Concrete Mixer")).toBeVisible();

    await page.locator("#asset-event-target").selectOption({ label: /WB-CHRONO-001/ });
    await page.locator("#asset-event-type").selectOption("Maintenance");
    await page.locator("#asset-event-date").fill("2026-12-09");
    await page.locator("#asset-event-details").fill("Invalid backdated maintenance");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.locator("#asset-event-error")).toContainText("on or after registration");
    const events = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.equipmentAssetEvents.filter(x => x.assetId === c.equipmentAssets.find(a => a.tag === "WB-CHRONO-001").id);
    });
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe("Condition update");
  });

  test("rejects duplicate asset tags and registration above accepted receipt quantity", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.locator("#asset-receipt").selectOption("grn-eq");
    await page.locator("#asset-count").fill("2");
    await page.locator("#asset-tags").fill("WB-DUP\nWB-DUP");
    await page.locator("#asset-location").fill("Main yard");
    await page.locator("#asset-register-form button[type=submit]").click();
    await expect(page.locator("#asset-register-error")).toContainText("unique asset tag");

    await page.locator("#asset-tags").fill("WB-001\nWB-002\nWB-003");
    await page.locator("#asset-count").fill("3");
    await page.locator("#asset-register-form button[type=submit]").click();
    await expect(page.locator("#asset-register-error")).toContainText("unique asset tag");
  });
  test("caps invoice-linked acquisition cost and records maintenance completion", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.locator("#asset-receipt").selectOption("grn-eq");
    await page.locator("#asset-count").fill("2");
    await page.locator("#asset-tags").fill("WB-COST-001\nWB-COST-002");
    await page.locator("#asset-invoice").selectOption("inv-eq");
    await page.locator("#asset-cost").fill("30000");
    await page.locator("#asset-location").fill("Main equipment yard");
    await page.locator("#asset-register-form button[type=submit]").click();
    await expect(page.locator("#asset-register-error")).toContainText("must not exceed that invoice amount");

    await page.locator("#asset-cost").fill("25000");
    await page.locator("#asset-register-form button[type=submit]").click();
    await expect(page.getByText("WB-COST-001 · Concrete Mixer")).toBeVisible();

    await page.locator("#asset-event-target").selectOption({ label: /WB-COST-001/ });
    await page.locator("#asset-event-type").selectOption("Maintenance");
    await page.locator("#asset-event-date").fill("2026-12-05");
    await page.locator("#asset-event-details").fill("Routine service started");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.locator(".pr-layout").first().locator(".pr-item").filter({ hasText: "WB-COST-001" }).getByText(/Status: Under maintenance/)).toBeVisible();

    await page.locator("#asset-event-target").selectOption({ label: /WB-COST-001/ });
    await page.locator("#asset-event-type").selectOption("Maintenance completed");
    await page.locator("#asset-event-date").fill("2026-12-06");
    await page.locator("#asset-event-details").fill("Routine service completed and checked");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.locator(".pr-layout").first().locator(".pr-item").filter({ hasText: "WB-COST-001" }).getByText(/Status: Active/)).toBeVisible();
    await expect(page.getByText(/Maintenance completed · WB-COST-001/)).toBeVisible();
  });
  test("allocates existing cash to asset costs without duplicating or over-allocating payment", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.locator("#asset-receipt").selectOption("grn-eq");
    await page.locator("#asset-count").fill("2");
    await page.locator("#asset-tags").fill("WB-FIN-001\nWB-FIN-002");
    await page.locator("#asset-location").fill("Main equipment yard");
    await page.locator("#asset-register-form button[type=submit]").click();
    await expect(page.getByText("WB-FIN-001 · Concrete Mixer")).toBeVisible();

    await page.locator("#asset-finance-asset").selectOption({ label: /WB-FIN-001/ });
    await page.locator("#asset-finance-type").selectOption("Repair cost");
    await page.locator("#asset-finance-cash").selectOption("cash-maint-1");
    await page.locator("#asset-finance-amount").fill("2500");
    await page.locator("#asset-finance-details").fill("Repair labour and parts");
    await page.locator("#asset-finance-form button[type=submit]").click();
    await expect(page.locator("#asset-finance-error")).toContainText("unallocated balance");

    await page.locator("#asset-finance-amount").fill("2000");
    await page.locator("#asset-finance-form button[type=submit]").click();
    await expect(page.getByText(/Repair cost · WB-FIN-001 · D2,000.00/)).toBeVisible();
    const allocations = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return { events: c.equipmentAssetFinancialEvents, cash: c.cashTransactions };
    });
    expect(allocations.events).toHaveLength(1);
    expect(allocations.events[0].cashTransactionId).toBe("cash-maint-1");
    expect(allocations.events[0].amount).toBe(2000);
    expect(allocations.cash).toHaveLength(2);
    expect(allocations.cash[0].amount).toBe(5000);
    await page.locator("#asset-finance-asset").selectOption({ label: /WB-FIN-002/ });
    await page.locator("#asset-finance-type").selectOption("Rental income");
    await page.locator("#asset-finance-cash").selectOption("cash-rent-1");
    await page.locator("#asset-finance-amount").fill("1000");
    await page.locator("#asset-finance-details").fill("Short-term mixer hire income");
    await page.locator("#asset-finance-form button[type=submit]").click();
    await expect(page.getByText(/Rental income · WB-FIN-002 · D1,000.00/)).toBeVisible();
  });

  test("fails closed when reversed equipment cash retains over-allocated invoice and asset costs", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets = [{
        id: "asset-reversed-over", tag: "WB-REV-OVER-001", itemId: "eq-1",
        orderId: "po-eq", receiptId: "grn-eq", registeredDate: "2026-12-03",
        ownership: "Owned", condition: "Good", status: "Active", location: "Main yard"
      }];
      c.equipmentAssetFinancialEvents = [{
        id: "asset-reversed-over-cost", assetId: "asset-reversed-over",
        type: "Repair cost", date: "2026-12-07", cashTransactionId: "cash-maint-1",
        amount: 3000, details: "Historical cost linked to reversed payment"
      }];
      c.cashTransactions[0].reversedBy = "cash-maint-reversal";
      c.cashTransactions.push({
        id: "cash-maint-reversal", direction: "Received", amount: 5000,
        date: "2026-12-09", counterparty: "Banjul Plant Hire",
        reference: "REVERSAL PAY-EQ-001", reversalOf: "cash-maint-1"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator(".inv-warning")).toContainText("cash transaction is over-allocated");
    await expect(page.locator("#asset-register-form button[type=submit]")).toBeDisabled();
  });


  test("preserves reversed equipment cost allocation but excludes it from active cash", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets = [{
        id: "asset-reversed", tag: "WB-REV-001", itemId: "eq-1", orderId: "po-eq",
        receiptId: "grn-eq", registeredDate: "2026-12-03", ownership: "Owned",
        condition: "Good", status: "Active", location: "Main yard"
      }];
      c.equipmentAssetFinancialEvents = [{
        id: "asset-reversed-cost", assetId: "asset-reversed", type: "Repair cost",
        date: "2026-12-07", cashTransactionId: "cash-maint-1", amount: 2000,
        details: "Repair payment later reversed"
      }];
      c.cashTransactions[0].reversedBy = "cash-maint-reversal";
      c.cashTransactions.push({
        id: "cash-maint-reversal", direction: "Received", amount: 5000,
        date: "2026-12-09", counterparty: "Banjul Plant Hire",
        reference: "REVERSAL PAY-EQ-001", reversalOf: "cash-maint-1"
      });
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.getByText("WB-REV-001 · Concrete Mixer")).toBeVisible();
    await expect(page.getByText("Payment/receipt reversed — excluded from active totals")).toBeVisible();
    await expect(page.locator("#asset-finance-cash option[value='cash-maint-1']")).toHaveCount(0);
    await expect(page.locator("#asset-finance-cash option[value='cash-rent-1']")).toHaveCount(0);
  });


  test("enforces ownership, rental, return, disposal and maintenance state transitions", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets = [
        { id: "owned-life", tag: "WB-OWN-001", itemId: "eq-1", orderId: "po-eq", receiptId: "grn-eq",
          registeredDate: "2026-12-03", ownership: "Owned", condition: "Good", status: "Active",
          location: "Main yard", custodian: "Storekeeper", acquisitionCost: null, invoiceId: "" },
        { id: "leased-life", tag: "WB-LEASE-001", itemId: "eq-1", orderId: "po-eq", receiptId: "grn-eq",
          registeredDate: "2026-12-03", ownership: "Leased", condition: "Good", status: "Active",
          location: "Main yard", custodian: "Storekeeper", acquisitionCost: null, invoiceId: "" }
      ];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();

    await page.locator("#asset-event-target").selectOption({ label: /WB-OWN-001/ });
    await page.locator("#asset-event-type").selectOption("Rental");
    await page.locator("#asset-event-date").fill("2026-12-10");
    await page.locator("#asset-event-details").fill("Rented to project customer");
    await page.locator("#asset-event-location").fill("Customer site");
    await page.locator("#asset-event-custodian").fill("Customer operator");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.locator(".pr-layout").first().locator(".pr-item").filter({ hasText: "WB-OWN-001" }).getByText(/Status: Rented out/)).toBeVisible();

    await page.locator("#asset-finance-asset").selectOption({ label: /WB-OWN-001/ });
    await page.locator("#asset-finance-type").selectOption("Rental income");
    await page.locator("#asset-finance-cash").selectOption("cash-rent-1");
    await page.locator("#asset-finance-amount").fill("1000");
    await page.locator("#asset-finance-details").fill("Rental receipt");
    await page.locator("#asset-finance-form button[type=submit]").click();
    await expect(page.getByText(/Rental income · WB-OWN-001 · D1,000.00/)).toBeVisible();

    await page.locator("#asset-event-target").selectOption({ label: /WB-OWN-001/ });
    await page.locator("#asset-event-type").selectOption("Return");
    await page.locator("#asset-event-date").fill("2026-12-11");
    await page.locator("#asset-event-details").fill("Equipment returned and inspected");
    await page.locator("#asset-event-location").fill("Main yard");
    await page.locator("#asset-event-custodian").fill("Storekeeper");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.locator(".pr-layout").first().locator(".pr-item").filter({ hasText: "WB-OWN-001" }).getByText(/Status: Active/)).toBeVisible();

    await page.locator("#asset-event-target").selectOption({ label: /WB-OWN-001/ });
    await page.locator("#asset-event-type").selectOption("Maintenance");
    await page.locator("#asset-event-date").fill("2026-12-11");
    await page.locator("#asset-event-details").fill("Maintenance started before disposal");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.locator(".pr-layout").first().locator(".pr-item").filter({ hasText: "WB-OWN-001" }).getByText(/Status: Under maintenance/)).toBeVisible();

    await page.locator("#asset-event-target").selectOption({ label: /WB-OWN-001/ });
    await page.locator("#asset-event-type").selectOption("Disposal");
    await page.locator("#asset-event-date").fill("2026-12-12");
    await page.locator("#asset-event-details").fill("Disposed after maintenance assessment");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.locator(".pr-layout").first().locator(".pr-item").filter({ hasText: "WB-OWN-001" }).getByText(/Status: Disposed/)).toBeVisible();

    await page.locator("#asset-event-target").selectOption({ label: /WB-LEASE-001/ });
    await page.locator("#asset-event-type").selectOption("Disposal");
    await page.locator("#asset-event-date").fill("2026-12-12");
    await page.locator("#asset-event-details").fill("Attempted disposal of leased equipment");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.locator("#asset-event-error")).toContainText("Only Owned equipment can be rented out");

    await page.locator("#asset-event-target").selectOption({ label: /WB-LEASE-001/ });
    await page.locator("#asset-event-type").selectOption("Maintenance");
    await page.locator("#asset-event-date").fill("2026-12-12");
    await page.locator("#asset-event-details").fill("Leased asset requires maintenance before hand-back");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.locator(".pr-layout").first().locator(".pr-item").filter({ hasText: "WB-LEASE-001" }).getByText(/Status: Under maintenance/)).toBeVisible();

    await page.locator("#asset-event-type").selectOption("Return");
    await page.locator("#asset-event-date").fill("2026-12-12");
    await page.locator("#asset-event-details").fill("Returned to equipment owner");
    await page.locator("#asset-event-location").fill("Lessor depot");
    await page.locator("#asset-event-custodian").fill("Lessor representative");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.locator(".pr-layout").first().locator(".pr-item").filter({ hasText: "WB-LEASE-001" }).getByText(/Status: Returned/)).toBeVisible();
    await expect(page.locator("#asset-event-target option").filter({ hasText: "WB-LEASE-001" })).toHaveCount(0);
  });

  test("rejects maintenance completion unless maintenance or repair is in progress", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.locator("#asset-receipt").selectOption("grn-eq");
    await page.locator("#asset-count").fill("1");
    await page.locator("#asset-tags").fill("WB-STATE-001");
    await page.locator("#asset-location").fill("Main equipment yard");
    await page.locator("#asset-register-form button[type=submit]").click();
    await expect(page.getByText("WB-STATE-001 · Concrete Mixer")).toBeVisible();

    await page.locator("#asset-event-target").selectOption({ label: /WB-STATE-001/ });
    await page.locator("#asset-event-type").selectOption("Maintenance completed");
    await page.locator("#asset-event-date").fill("2026-12-13");
    await page.locator("#asset-event-details").fill("Attempted completion without maintenance start");
    await page.locator("#asset-event-form button[type=submit]").click();
    await expect(page.locator("#asset-event-error")).toContainText("maintenance completion requires an asset Under maintenance");
    await expect(page.locator(".pr-layout").first().locator(".pr-item").filter({ hasText: "WB-STATE-001" }).getByText(/Status: Active/)).toBeVisible();
  });

  test("fails closed when saved asset units exceed accepted equipment receipt quantity", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets = [1, 2, 3].map(n => ({
        id: "tampered-asset-" + n, tag: "WB-TAMPER-" + n, itemId: "eq-1",
        orderId: "po-eq", receiptId: "grn-eq", ownership: "Owned", condition: "Good",
        location: "Main yard", status: "Active", registeredDate: "2026-12-03"
      }));
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator(".inv-warning")).toContainText("Registered equipment units exceed the accepted quantity");
    await expect(page.locator("#asset-register-form button[type=submit]")).toBeDisabled();
  });

  test("rejects rental income allocated to leased equipment in saved history", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets = [{
        id: "leased-asset-history", tag: "WB-LEASED-HISTORY", itemId: "eq-1",
        orderId: "po-eq", receiptId: "grn-eq", ownership: "Leased", condition: "Good",
        location: "Main yard", status: "Active", registeredDate: "2026-12-03"
      }];
      c.equipmentAssetFinancialEvents = [{
        id: "invalid-leased-income", assetId: "leased-asset-history", type: "Rental income",
        date: "2026-12-08", cashTransactionId: "cash-rent-1", amount: 500, details: "Tampered rental income"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator(".inv-warning")).toContainText("invalid asset, ownership, cash transaction");
    await expect(page.locator("#asset-finance-form button[type=submit]")).toBeDisabled();
  });



  test("rejects an asset whose receipt item does not match its purchase order", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.inventoryItems.push({ id: "eq-other", name: "Plate Compactor", kind: "Equipment", unit: "piece" });
      c.purchaseOrders.find(x => x.id === "po-eq").itemId = "eq-other";
      c.equipmentAssets = [{
        id: "asset-cross-link", tag: "WB-EQ-CROSS-001", itemId: "eq-1",
        orderId: "po-eq", receiptId: "grn-eq", registeredDate: "2026-12-03",
        ownership: "Owned", condition: "Good", status: "Active", location: "Main yard",
        acquisitionCost: null
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator(".inv-warning")).toContainText("existing asset record has an invalid ID");
  });


  test("rejects an asset invoice linked to the correct order but the wrong supplier or item", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierInvoices[0].itemId = "different-item";
      c.equipmentAssets = [{
        id: "asset-invoice-chain", tag: "WB-INVOICE-CHAIN-001",
        itemId: "eq-1", orderId: "po-eq", receiptId: "grn-eq",
        registeredDate: "2026-12-03", ownership: "Owned", condition: "Good",
        status: "Active", location: "Main yard", invoiceId: "inv-eq",
        acquisitionCost: 25000
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator(".inv-warning")).toContainText("invoice-linked acquisition cost");
    await expect(page.locator("#asset-register-form button[type=submit]")).toBeDisabled();
  });


  test("does not offer an invoice whose supplier or item differs from the accepted equipment order", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.supplierInvoices[0].supplierId = "different-supplier";
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await page.locator("#asset-receipt").selectOption("grn-eq");
    await expect(page.locator("#asset-invoice")).not.toContainText("INV-EQ-001");
  });

  test("blocks equipment operations when cash history contains a chained reversal", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.cashTransactions.push(
        { id: "cash-chain-original", direction: "Paid", amount: 100, date: "2026-12-09", reversedBy: "cash-chain-reversal" },
        { id: "cash-chain-reversal", direction: "Received", amount: 100, date: "2026-12-10", reversalOf: "cash-chain-original", reversedBy: "cash-chain-second" },
        { id: "cash-chain-second", direction: "Paid", amount: 100, date: "2026-12-11", reversalOf: "cash-chain-reversal" }
      );
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator("#asset-register-form button[type=submit]")).toBeDisabled();
  });


  test("fails closed when saved asset status conflicts with its latest lifecycle event", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets = [{
        id: "asset-status-conflict", tag: "WB-STATUS-CONFLICT-001",
        itemId: "eq-1", orderId: "po-eq", receiptId: "grn-eq",
        registeredDate: "2026-12-03", ownership: "Owned",
        condition: "Good", status: "Active", location: "Main yard"
      }];
      c.equipmentAssetEvents = [{
        id: "event-status-conflict", assetId: "asset-status-conflict",
        type: "Disposal", date: "2026-12-10",
        details: "Historical disposal event"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator(".inv-warning")).toContainText("status does not match its latest lifecycle event");
    await expect(page.locator("#asset-event-form button[type=submit]")).toBeDisabled();
  });



  test("rejects historical equipment events that violate ownership transition rules", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets = [{
        id: "asset-invalid-transition", tag: "WB-INVALID-TRANSITION-001",
        itemId: "eq-1", orderId: "po-eq", receiptId: "grn-eq",
        registeredDate: "2026-12-03", ownership: "Leased",
        condition: "Good", status: "Returned", location: "Lessor depot"
      }];
      c.equipmentAssetEvents = [
        { id: "event-invalid-rental", assetId: "asset-invalid-transition",
          type: "Rental", date: "2026-12-10", details: "Tampered rental of leased equipment" },
        { id: "event-invalid-return", assetId: "asset-invalid-transition",
          type: "Return", date: "2026-12-11", details: "Tampered return after prohibited rental" }
      ];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator(".inv-warning")).toContainText("lifecycle transition that was not permitted");
    await expect(page.locator("#asset-event-form button[type=submit]")).toBeDisabled();
  });


  test("preserves the registered lifecycle baseline when an out-of-service asset condition is later updated", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.locator("#asset-receipt").selectOption("grn-eq");
    await page.locator("#asset-count").fill("1");
    await page.locator("#asset-tags").fill("WB-MIX-OOS-001");
    await page.locator("#asset-condition").selectOption("Out of service");
    await page.locator("#asset-location").fill("Main equipment yard");
    await page.locator("#asset-date").fill("2026-12-03");
    await page.locator("#asset-register-form button[type=submit]").click();
    await expect(page.getByText(/Under maintenance/)).toBeVisible();

    await page.locator("#asset-event-target").selectOption({ label: /WB-MIX-OOS-001/ });
    await page.locator("#asset-event-type").selectOption("Condition update");
    await page.locator("#asset-event-date").fill("2026-12-04");
    await page.locator("#asset-event-details").fill("Condition re-inspected; external condition improved");
    await page.locator("#asset-event-condition").selectOption("Good");
    await page.locator("#asset-event-form button[type=submit]").click();

    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return { asset: c.equipmentAssets[0], events: c.equipmentAssetEvents };
    });
    expect(result.asset.condition).toBe("Good");
    expect(result.asset.status).toBe("Under maintenance");
    expect(result.events[0].condition).toBe("Out of service");
    expect(result.events[1].condition).toBe("Good");
    await expect(page.locator(".inv-warning")).toHaveCount(0);
    await expect(page.locator("#asset-event-form button[type=submit]")).toBeEnabled();
  });



  test("fails closed when a newly registered asset has no registration event", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets = [{
        id: "asset-missing-registration", tag: "WB-MISSING-REG-001",
        itemId: "eq-1", orderId: "po-eq", receiptId: "grn-eq",
        registeredDate: "2026-12-03", created: "2026-12-03T10:00:00.000Z",
        ownership: "Owned", condition: "Good", status: "Active", location: "Main yard"
      }];
      c.equipmentAssetEvents = [];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator(".inv-warning")).toContainText("exactly one valid registration event");
    await expect(page.locator("#asset-register-form button[type=submit]")).toBeDisabled();
  });

  test("fails closed when saved asset condition conflicts with its latest condition event", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets = [{
        id: "asset-condition-conflict", tag: "WB-CONDITION-CONFLICT-001",
        itemId: "eq-1", orderId: "po-eq", receiptId: "grn-eq",
        registeredDate: "2026-12-03", created: "2026-12-03T10:00:00.000Z",
        ownership: "Owned", condition: "Fair", status: "Active", location: "Main yard"
      }];
      c.equipmentAssetEvents = [{
        id: "event-condition-registration", assetId: "asset-condition-conflict",
        type: "Condition update", date: "2026-12-03",
        details: "Asset registered from accepted delivery receipt GRN-EQ-001; initial condition Good.",
        condition: "Good"
      }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator(".inv-warning")).toContainText("saved condition does not match its latest condition event");
    await expect(page.locator("#asset-event-form button[type=submit]")).toBeDisabled();
  });


  test("fails closed when an invoice-linked asset is changed to non-Owned without a valid acquisition cost", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.locator("#asset-receipt").selectOption("grn-eq");
    await page.locator("#asset-count").fill("1");
    await page.locator("#asset-tags").fill("WB-MIX-INVOICE-001");
    await page.locator("#asset-invoice").selectOption("inv-eq");
    await page.locator("#asset-cost").fill("25000");
    await page.locator("#asset-location").fill("Main equipment yard");
    await page.locator("#asset-register-form button[type=submit]").click();
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.equipmentAssets[0].ownership = "Leased";
      c.equipmentAssets[0].acquisitionCost = null;
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator(".inv-warning")).toContainText("invalid ID, tag, equipment item, accepted receipt");
    await expect(page.locator("#asset-register-form button[type=submit]")).toBeDisabled();
  });


  test("fails closed when an accepted equipment receipt is assigned to a different project than its purchase order", async ({ page }) => {
    await seedEquipmentReceipt(page);
    await page.locator("#asset-receipt").selectOption("grn-eq");
    await page.locator("#asset-count").fill("1");
    await page.locator("#asset-tags").fill("WB-MIX-PROJECT-001");
    await page.locator("#asset-location").fill("Main equipment yard");
    await page.locator("#asset-register-form button[type=submit]").click();
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.deliveries.find(x => x.id === "grn-eq").projectId = "different-project";
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.getByRole("button", { name: /Procurement/ }).click();
    await page.locator('[data-pr-tab="asset-register"]').click();
    await expect(page.locator(".inv-warning")).toContainText("invalid ID, tag, equipment item, accepted receipt");
    await expect(page.locator("#asset-register-form button[type=submit]")).toBeDisabled();
  });

});