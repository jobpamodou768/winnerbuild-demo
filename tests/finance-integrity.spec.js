const { test, expect } = require("@playwright/test");

test.describe("WinnerBuild finance integrity", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect.poll(() => page.evaluate(() => !!window.WBFinanceIntegrity)).toBe(true);
  });

  test("validates real calendar dates, including leap years", async ({ page }) => {
    const result = await page.evaluate(() => ({
      leap: WBFinanceIntegrity.validDate("2028-02-29"),
      impossible: WBFinanceIntegrity.validDate("2027-02-29"),
      malformed: WBFinanceIntegrity.validDate("29-02-2028")
    }));
    expect(result).toEqual({ leap: true, impossible: false, malformed: false });
  });

  test("reconciles cash to cents and preserves transaction snapshots", async ({ page }) => {
    const result = await page.evaluate(() => WBFinanceIntegrity.build([
      { id: "cash-in", direction: "Received", amount: 500.25, date: "2026-01-10", projectId: "p1" },
      { id: "cash-out", direction: "Paid", amount: 100.25, date: "2026-01-11", projectId: "p1" }
    ], "2026-01-01", "2026-01-31", 1000, 1400));
    expect(result.ok).toBe(true);
    expect(result.ledgerReceived).toBe(500.25);
    expect(result.ledgerPaid).toBe(100.25);
    expect(result.expectedClosing).toBe(1400);
    expect(result.difference).toBe(0);
    expect(result.status).toBe("Matched");
    expect(result.transactionSnapshot).toHaveLength(2);
  });

  test("blocks duplicate identifiers, invalid amounts and broken reversals", async ({ page }) => {
    const result = await page.evaluate(() => {
      const duplicate = [
        { id: "same", direction: "Received", amount: 10, date: "2026-01-01" },
        { id: "same", direction: "Paid", amount: 10, date: "2026-01-02" }
      ];
      const invalidAmount = [{ id: "bad", direction: "Paid", amount: 0, date: "2026-01-01" }];
      const brokenReversal = [
        { id: "original", direction: "Paid", amount: 25, date: "2026-01-01", reversedBy: "wrong-id" }
      ];
      return {
        duplicate: WBFinanceIntegrity.validateCash(duplicate),
        invalidAmount: WBFinanceIntegrity.validateCash(invalidAmount),
        brokenReversal: WBFinanceIntegrity.validateCash(brokenReversal)
      };
    });
    expect(result.duplicate.join(" ")).toContain("Duplicate cash transaction identifier");
    expect(result.invalidAmount.join(" ")).toContain("invalid amount");
    expect(result.brokenReversal.join(" ")).toContain("invalid reversal link");
  });

  test("rejects sub-cent and fractional-cent cash amounts before snapshot rounding", async ({ page }) => {
    const result = await page.evaluate(() => {
      const subCent = [{ id: "sub-cent", direction: "Received", amount: 0.001, date: "2026-01-01" }];
      const fractionalCent = [{ id: "fractional-cent", direction: "Paid", amount: 1.005, date: "2026-01-01" }];
      return {
        subCentIssues: WBFinanceIntegrity.validateCash(subCent),
        fractionalCentIssues: WBFinanceIntegrity.validateCash(fractionalCent),
        build: WBFinanceIntegrity.build(subCent, "2026-01-01", "2026-01-31", 0, 0)
      };
    });
    expect(result.subCentIssues.join(" ")).toContain("whole cents");
    expect(result.fractionalCentIssues.join(" ")).toContain("whole cents");
    expect(result.build.ok).toBe(false);
  });

  test("exposes exact whole-cent validation for shared finance modules", async ({ page }) => {
    const result = await page.evaluate(() => ({
      cent: WBFinanceIntegrity.validCentsAmount(0.01),
      subCent: WBFinanceIntegrity.validCentsAmount(0.001),
      fractionalCent: WBFinanceIntegrity.validCentsAmount(1.005),
      zeroAllowed: WBFinanceIntegrity.validCentsAmount(0, true),
      zeroRejected: WBFinanceIntegrity.validCentsAmount(0)
    }));
    expect(result).toEqual({ cent: true, subCent: false, fractionalCent: false, zeroAllowed: true, zeroRejected: false });
  });

  test("accepts a correctly linked reversal exactly once", async ({ page }) => {
    const issues = await page.evaluate(() => {
      const original = { id: "paid-1", direction: "Paid", amount: 80, date: "2026-01-01", reversedBy: "reverse-1" };
      const reversal = { id: "reverse-1", direction: "Received", amount: 80, date: "2026-01-02", reversalOf: "paid-1" };
      return WBFinanceIntegrity.validateCash([original, reversal]);
    });
    expect(issues).toEqual([]);
  });

  test("excludes both sides of a valid reversal from current cash totals but retains raw ledger history", async ({ page }) => {
    const result = await page.evaluate(() => {
      const rows = [
        { id: "active-paid", direction: "Paid", amount: 25, date: "2026-01-03" },
        { id: "reversed-paid", direction: "Paid", amount: 80, date: "2026-01-01", reversedBy: "reverse-80" },
        { id: "reverse-80", direction: "Received", amount: 80, date: "2026-01-02", reversalOf: "reversed-paid" }
      ];
      return {
        issues: WBFinanceIntegrity.validateCash(rows),
        effective: WBFinanceIntegrity.effectiveCash(rows).map(x => x.id)
      };
    });
    expect(result.issues).toEqual([]);
    expect(result.effective).toEqual(["active-paid"]);
  });

  test("rejects a reversal dated before its original transaction", async ({ page }) => {
    const issues = await page.evaluate(() => WBFinanceIntegrity.validateCash([
      { id: "original", direction: "Paid", amount: 50, date: "2026-01-10", reversedBy: "reverse" },
      { id: "reverse", direction: "Received", amount: 50, date: "2026-01-09", reversalOf: "original" }
    ]));
    expect(issues.join(" ")).toContain("does not correctly match");
    expect(issues.join(" ")).toContain("invalid reversal link");
  });

  test("marks a saved reconciliation stale when an entry is added or changed", async ({ page }) => {
    const result = await page.evaluate(() => {
      const initial = [{ id: "one", direction: "Paid", amount: 40, date: "2026-01-05", projectId: "p1" }];
      const built = WBFinanceIntegrity.build(initial, "2026-01-01", "2026-01-31", 100, 60);
      const saved = { ...built, startDate: "2026-01-01", endDate: "2026-01-31" };
      const unchanged = WBFinanceIntegrity.assess(saved, initial);
      const added = WBFinanceIntegrity.assess(saved, [...initial, {
        id: "two", direction: "Paid", amount: 5, date: "2026-01-06", projectId: "p1"
      }]);
      const changed = WBFinanceIntegrity.assess(saved, [{
        ...initial[0], amount: 41
      }]);
      return { unchanged, added, changed };
    });
    expect(result.unchanged.stale).toBe(false);
    expect(result.added.stale).toBe(true);
    expect(result.added.added).toContain("two");
    expect(result.changed.stale).toBe(true);
    expect(result.changed.changed).toContain("one");
  });

  test("Finance summary and project budget exclude a validly reversed payment", async ({ page }) => {
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      c.projects = [{ id: "p-reverse", name: "Reversal budget test", status: "Active" }];
      c.cashTransactions = [
        { id: "paid-reversed", direction: "Paid", amount: 2500, date: "2026-01-01", projectId: "p-reverse", reversedBy: "cash-reversal" },
        { id: "cash-reversal", direction: "Received", amount: 2500, date: "2026-01-02", projectId: "p-reverse", reversalOf: "paid-reversed" },
        { id: "paid-active", direction: "Paid", amount: 1000, date: "2026-01-03", projectId: "p-reverse" }
      ];
      c.financeObligations = [];
      c.projectBudgets = [{ id: "budget-reverse", projectId: "p-reverse", amount: 20000 }];
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
    });
    await page.reload();
    await page.locator('[data-panel="finance"]').click();
    const finance = page.locator("#panel-finance");
    await expect(finance).toContainText("Unreversed payments");
    await expect(finance).toContainText("D1,000");
    await finance.locator('[data-fin-tab="budgets"]').click();
    await expect(finance).toContainText("Unreversed cash paid entries: D1,000");
    await expect(finance).toContainText("Remaining: D19,000");
  });

  test("accepts signed whole-cent statement balances and rejects fractional cents", async ({ page }) => {
    const result = await page.evaluate(() => ({
      negativeWholeCent: WBFinanceIntegrity.validCentsValue(-125.25),
      zero: WBFinanceIntegrity.validCentsValue(0),
      fractionalCent: WBFinanceIntegrity.validCentsValue(10.005),
      blank: WBFinanceIntegrity.validCentsValue("")
    }));
    expect(result).toEqual({ negativeWholeCent: true, zero: true, fractionalCent: false, blank: false });
    const fractional = await page.evaluate(() => WBFinanceIntegrity.build([], "2026-01-01", "2026-01-31", 0, 10.005));
    expect(fractional.ok).toBe(false);
    expect(fractional.issues.join(" ")).toContain("whole-cent");
  });

  test("uses only the latest saved version of each period", async ({ page }) => {
    const latest = await page.evaluate(() => WBFinanceIntegrity.latestPeriods([
      { id: "old", startDate: "2026-01-01", endDate: "2026-01-31", created: "2026-02-01T10:00:00Z" },
      { id: "other", startDate: "2026-02-01", endDate: "2026-02-28", created: "2026-03-01T10:00:00Z" },
      { id: "new", startDate: "2026-01-01", endDate: "2026-01-31", created: "2026-02-02T10:00:00Z" }
    ]).map(x => x.id));
    expect(latest).toContain("new");
    expect(latest).not.toContain("old");
    expect(latest).toContain("other");
  });

  test("reports and project cash headroom exclude validly reversed payments", async ({ page }) => {
    await page.evaluate(() => {
      const demo = {
        activeCompany: "co-reversal",
        companies: [{
          id: "co-reversal",
          name: "Reversal Reporting Workspace",
          projects: [{ id: "p1", name: "Reversal test project", value: 50000, status: "Active" }],
          cashTransactions: [
            { id: "paid-reversed", direction: "Paid", amount: 2500, date: "2026-01-01", projectId: "p1", reversedBy: "cash-reversal" },
            { id: "cash-reversal", direction: "Received", amount: 2500, date: "2026-01-02", projectId: "p1", reversalOf: "paid-reversed" },
            { id: "paid-active", direction: "Paid", amount: 1000, date: "2026-01-03", projectId: "p1" }
          ],
          financeObligations: [],
          projectBudgets: [{ id: "budget-1", projectId: "p1", amount: 20000 }],
          estimates: [], clients: [], contracts: [], workers: [], assignments: [],
          attendance: [], payRecords: [], suppliers: [], inventoryItems: [],
          purchaseOrders: [], deliveries: [], assetAllocations: [], stockMovements: [],
          workProgressRecords: [], projectMilestones: [], financeReconciliations: []
        }]
      };
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(demo));
    });
    await page.reload();
    await page.locator('[data-panel="reports"]').click();
    const finance = page.locator(".ri-section").filter({ hasText: "Finance summary" });
    await expect(finance.getByText("Unreversed cash paid")).toBeVisible();
    await expect(finance).toContainText("D1,000");
    const lifecycle = page.locator(".ri-section").filter({ hasText: "Project financial lifecycle" });
    await expect(lifecycle).toContainText("D1,000");
    await expect(lifecycle).toContainText("D19,000");
  });

  test("renders lifecycle and equipment controls without combining commitments", async ({ page }) => {
    await page.evaluate(() => {
      const demo = {
        activeCompany: "co-test",
        companies: [{
          id: "co-test",
          name: "Integrity Test Workspace",
          projects: [{ id: "p1", name: "Test bungalow", value: 100000, status: "Active" }],
          cashTransactions: [{ id: "paid-1", direction: "Paid", amount: 2500, category: "Project materials", projectId: "p1", date: "2026-01-10" }],
          financeObligations: [{ id: "ob-1", kind: "Payable", amount: 900, status: "Open", projectId: "p1" }],
          projectBudgets: [{ id: "bud-1", projectId: "p1", amount: 20000 }],
          purchaseOrders: [{ id: "po-1", status: "Ordered", projectId: "p1", quantity: 10, received: 2, unitPrice: 100 }],
          inventoryItems: [{ id: "eq-1", name: "Concrete mixer", kind: "Equipment", unit: "piece", price: 5000 }],
          stockMovements: [{ id: "move-1", itemId: "eq-1", quantity: 2, type: "Opening balance", date: "2026-01-01" }],
          assetAllocations: [{ id: "alloc-1", itemId: "eq-1", quantity: 1, person: "Crew A", projectId: "p1", date: "2026-01-02", returned: false }]
        }]
      };
      localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(demo));
    });
    await page.reload();
    await page.locator('[data-panel="reports"]').click();
    await expect(page.getByText("Project financial lifecycle")).toBeVisible();
    await expect(page.getByText("Equipment register and financial linkage")).toBeVisible();
    await expect(page.getByText("Open payables are shown separately")).toBeVisible();
    await expect(page.getByText("Concrete mixer")).toBeVisible();
  });
});
