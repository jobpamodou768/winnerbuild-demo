const { test, expect } = require("@playwright/test");

async function seedWorkspace(page, seed) {
  await page.goto("/");
  await page.evaluate((data) => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
    Object.keys(data).forEach(key => { c[key] = data[key]; });
    localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
  }, seed);
  await page.reload();
}

test.describe("WinnerBuild cross-module reference protection", () => {
  test("blocks project deletion while another module references the project", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "p-ref", name: "Referenced project", status: "Active" }],
      workProgressRecords: [{ id: "progress-1", projectId: "p-ref", activity: "Blockwork" }]
    });

    await page.getByRole("button", { name: /Projects/ }).click();
    let message = "";
    page.once("dialog", async dialog => {
      message = dialog.message();
      await dialog.accept();
    });
    await page.locator('[data-project-action="delete"][data-project-id="p-ref"]').click();

    expect(message).toContain("linked record reference");
    const projects = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.projects;
    });
    expect(projects).toHaveLength(1);
    expect(projects[0].id).toBe("p-ref");
  });

  test("project name edits are reflected in contract views without changing contract ownership", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "p-edit", name: "Old project name", status: "Active" }],
      clients: [{ id: "client-1", name: "Demo client", type: "Organisation", permission: true }],
      contracts: [{
        id: "contract-1", title: "Building contract", clientId: "client-1",
        projectId: "p-edit", projectName: "Old project name", value: 1000,
        status: "Draft", start: "", end: "", scope: "", terms: ""
      }]
    });

    await page.getByRole("button", { name: /Projects/ }).click();
    await page.locator('[data-project-action="edit"][data-project-id="p-edit"]').click();
    await page.locator("#pName").fill("Updated project name");
    await page.locator("#projectForm button[type=submit]").click();

    await page.getByRole("button", { name: /Clients/ }).click();
    await page.locator('[data-cc="tab"][data-cc-tab="contracts"]').click();
    await expect(page.locator("#ccContractList")).toContainText("Updated project name");
  });

  test("blocks estimate deletion while a purchase order depends on it", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "p-est", name: "Estimate project", status: "Active" }],
      estimates: [{
        id: "est-linked", title: "Procurement-linked estimate",
        status: "Ready for review", items: []
      }],
      purchaseOrders: [{
        id: "po-linked", number: "PO-LINKED", estimateId: "est-linked",
        projectId: "p-est", status: "Draft"
      }]
    });

    await page.getByRole("button", { name: /Estimating/ }).click();
    let message = "";
    page.once("dialog", async dialog => {
      message = dialog.message();
      await dialog.accept();
    });
    await page.locator('[data-act="delete"][data-id="est-linked"]').click();

    expect(message).toContain("downstream record reference");
    const estimateIds = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.estimates.map(x => x.id);
    });
    expect(estimateIds).toContain("est-linked");
  });

  test("blocks worker deletion while work-progress records still reference the worker", async ({ page }) => {
    await seedWorkspace(page, {
      workers: [{ id: "worker-linked", name: "Demo mason", trade: "Mason", skills: "", type: "Employee", availability: "Available" }],
      workProgressRecords: [{ id: "progress-worker-1", workerId: "worker-linked", projectId: "p1", activity: "Blockwork" }]
    });

    await page.getByRole("button", { name: /Workforce/ }).click();
    let message = "";
    page.once("dialog", async dialog => {
      message = dialog.message();
      await dialog.accept();
    });
    await page.locator('[data-wf="delete-worker"][data-id="worker-linked"]').click();

    expect(message).toContain("work-progress");
    const workerIds = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.workers.map(x => x.id);
    });
    expect(workerIds).toContain("worker-linked");
  });
  test("blocks estimate edits while a purchase order depends on its saved snapshot", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "p-est-edit", name: "Estimate edit project", status: "Active" }],
      estimates: [{
        id: "est-edit-linked", title: "Locked estimate snapshot",
        status: "Ready for review", items: [{ description: "Blockwork", qty: 10, unit: "m²", rate: 50 }]
      }],
      purchaseOrders: [{
        id: "po-edit-linked", number: "PO-EDIT-LINKED", estimateId: "est-edit-linked",
        projectId: "p-est-edit", status: "Draft"
      }]
    });

    await page.getByRole("button", { name: /Estimating/ }).click();
    let message = "";
    page.once("dialog", async dialog => {
      message = dialog.message();
      await dialog.accept();
    });
    await page.locator('[data-act="edit"][data-id="est-edit-linked"]').click();

    expect(message).toContain("Editing is blocked");
    const estimate = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return c.estimates.find(x => x.id === "est-edit-linked");
    });
    expect(estimate.title).toBe("Locked estimate snapshot");
    expect(estimate.items[0].qty).toBe(10);
  });

  test("locks worker identity fields when operational history depends on the worker", async ({ page }) => {
    await seedWorkspace(page, {
      workers: [{
        id: "worker-history", name: "Original mason", trade: "Mason",
        skills: "Blockwork", experience: "8", qualification: "",
        type: "Employee", availability: "Available", phone: "",
        contactPermission: false, notes: ""
      }],
      assignments: [{
        id: "assignment-history", workerId: "worker-history",
        projectId: "p1", role: "Mason", basis: "Daily", rate: 500,
        start: "2026-01-01", end: "", status: "Active"
      }]
    });

    await page.getByRole("button", { name: /Workforce/ }).click();
    await page.locator('[data-wf="edit-worker"][data-id="worker-history"]').click();
    await page.locator("#wf-name").fill("Changed worker name");
    await page.locator("#wf-trade").selectOption("Carpenter");
    await page.locator("#wf-worker-form button[type=submit]").click();

    await expect(page.locator("#wf-error")).toContainText("locked to preserve historical records");
    const result = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
      return {
        worker: c.workers.find(x => x.id === "worker-history"),
        assignment: c.assignments.find(x => x.id === "assignment-history")
      };
    });
    expect(result.worker.name).toBe("Original mason");
    expect(result.worker.trade).toBe("Mason");
    expect(result.assignment.workerId).toBe("worker-history");
  });


test("blocks milestone updates when the milestone ID is duplicated", async ({ page }) => {
  await seedWorkspace(page, {
    projects: [{ id: "p-ms", name: "Schedule project", status: "Active" }],
    projectMilestones: [
      { id: "ms-duplicate", projectId: "p-ms", title: "Foundation", plannedStart: "2026-01-01", plannedEnd: "2026-01-10", updates: [] },
      { id: "ms-duplicate", projectId: "p-ms", title: "Duplicate foundation", plannedStart: "2026-01-01", plannedEnd: "2026-01-10", updates: [] }
    ]
  });
  await page.getByRole("button", { name: /Schedule/ }).click();
  await page.locator('[data-ms-update="ms-duplicate"]').first().click();
  await page.locator("#ms-percent").fill("25");
  await page.locator("#ms-date").fill("2026-01-05");
  await page.locator("#ms-update button[type=submit]").click();
  const updates = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
    return c.projectMilestones.map(x => x.updates.length);
  });
  expect(updates).toEqual([0, 0]);
});

test("blocks delivery-control records with a milestone from another project", async ({ page }) => {
  await seedWorkspace(page, {
    projects: [
      { id: "p-one", name: "Project one", status: "Active" },
      { id: "p-two", name: "Project two", status: "Active" }
    ],
    projectMilestones: [
      { id: "ms-two", projectId: "p-two", title: "Roof", plannedStart: "2026-01-01", plannedEnd: "2026-01-10", updates: [] }
    ]
  });
  await page.getByRole("button", { name: /Schedule/ }).click();
  await page.locator('[data-dc-tab="risks"]').click();
  await page.locator("#dc-project").selectOption("p-one");
  await page.evaluate(() => {
    const m = document.getElementById("dc-milestone");
    m.add(new Option("Roof (tampered)", "ms-two"));
    m.value = "ms-two";
  });
  await page.locator("#dc-title").fill("Cross-project risk");
  await page.locator("#dc-risk button[type=submit]").click();
  const risks = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
    return c.projectRisks || [];
  });
  expect(risks).toHaveLength(0);
});

test("blocks progress updates for a milestone whose project reference is missing", async ({ page }) => {
  await seedWorkspace(page, {
    projects: [{ id: "p-valid", name: "Valid project", status: "Active" }],
    projectMilestones: [{
      id: "ms-orphan", projectId: "p-missing", title: "Orphan milestone",
      plannedStart: "2026-01-01", plannedEnd: "2026-01-10", updates: []
    }]
  });
  await page.getByRole("button", { name: /Schedule/ }).click();
  await page.locator('[data-ms-update="ms-orphan"]').click();
  await page.locator("#ms-percent").fill("20");
  await page.locator("#ms-date").fill("2026-01-05");
  await page.locator("#ms-update button[type=submit]").click();
  const count = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
    return c.projectMilestones[0].updates.length;
  });
  expect(count).toBe(0);
});

test("does not fall back to another company when the active workspace ID is missing", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    state.companies = [
      { id: "co-a", name: "Private workspace A", projects: [{ id: "secret-a", name: "Private project A" }] },
      { id: "co-b", name: "Private workspace B", projects: [{ id: "secret-b", name: "Private project B" }] }
    ];
    state.activeCompany = "co-missing";
    localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
  });
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("No other company workspace will be selected automatically");
  await expect(page.locator("#recentProjects")).not.toContainText("Private project A");
  await expect(page.locator("#recentProjects")).not.toContainText("Private project B");
});

test("pauses workspace access when company IDs are duplicated", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    state.companies = [
      { id: "co-duplicate", name: "Workspace one", projects: [{ id: "one", name: "Workspace one project" }] },
      { id: "co-duplicate", name: "Workspace two", projects: [{ id: "two", name: "Workspace two project" }] }
    ];
    state.activeCompany = "co-duplicate";
    localStorage.setItem("winnerbuild_demo_v1", JSON.stringify(state));
  });
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("identifier is duplicated");
  await expect(page.locator("#recentProjects")).not.toContainText("Workspace one project");
  await expect(page.locator("#recentProjects")).not.toContainText("Workspace two project");
});


test("blocks equipment asset operations when its accepted receipt reference is missing", async ({ page }) => {
  await seedWorkspace(page, {
    equipmentAssets: [{
      id: "asset-orphan", tag: "WB-EQ-ORPHAN", itemId: "item-missing",
      orderId: "order-missing", receiptId: "receipt-missing",
      ownership: "Owned", condition: "Good", status: "Active",
      location: "Demo yard", registeredDate: "2026-01-01", created: "2026-01-01T00:00:00.000Z"
    }],
    equipmentAssetEvents: []
  });
  await page.getByRole("button", { name: /Procurement/ }).click();
  await page.getByRole("button", { name: "Individual Asset Register" }).click();
  await expect(page.getByRole("alert")).toContainText("accepted receipt");
  await expect(page.getByRole("button", { name: "Register asset units" })).toBeDisabled();
  const preserved = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
    return c.equipmentAssets[0].id;
  });
  expect(preserved).toBe("asset-orphan");
});

test("blocks equipment operations when a newly registered asset has lost its registration history", async ({ page }) => {
  await seedWorkspace(page, {
    inventoryItems: [{ id: "equipment-item", name: "Concrete mixer", kind: "Equipment", unit: "Each" }],
    purchaseOrders: [{
      id: "equipment-order", number: "PO-EQ-1", supplierId: "supplier-1",
      itemId: "equipment-item", projectId: "", date: "2026-01-01",
      quantity: 1, received: 1, unitPrice: 1000, status: "Received"
    }],
    deliveries: [{
      id: "equipment-receipt", number: "GRN-EQ-1", orderId: "equipment-order",
      supplierId: "supplier-1", itemId: "equipment-item", projectId: "",
      date: "2026-01-02", quantity: 1, acceptedQuantity: 1,
      rejectedQuantity: 0, condition: "Accepted"
    }],
    equipmentAssets: [{
      id: "asset-history-missing", tag: "WB-EQ-0001", itemId: "equipment-item",
      orderId: "equipment-order", receiptId: "equipment-receipt", invoiceId: "",
      acquisitionCost: null, ownership: "Owned", condition: "Good",
      status: "Active", location: "Demo yard", custodian: "",
      registeredDate: "2026-01-02", created: "2026-01-02T00:00:00.000Z"
    }],
    equipmentAssetEvents: []
  });
  await page.getByRole("button", { name: /Procurement/ }).click();
  await page.getByRole("button", { name: "Individual Asset Register" }).click();
  await expect(page.getByRole("alert")).toContainText("registration event");
  await expect(page.getByRole("button", { name: "Register asset units" })).toBeDisabled();
  const preserved = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany) || state.companies[0];
    return { assets: c.equipmentAssets.length, events: c.equipmentAssetEvents.length };
  });
  expect(preserved).toEqual({ assets: 1, events: 0 });
});


test("blocks delivery receipt when an open purchase order has a missing supplier reference", async ({ page }) => {
  await seedWorkspace(page, {
    suppliers: [],
    inventoryItems: [{ id: "item-valid", name: "Cement", kind: "Material", unit: "bag" }],
    purchaseOrders: [{ id: "po-missing-supplier", number: "PO-MISSING-SUPPLIER", supplierId: "supplier-missing", itemId: "item-valid", projectId: "p1", quantity: 5, received: 0, unitPrice: 100, date: "2026-01-01", status: "Ordered", estimateId: "estimate-missing", estimateLineIndex: 0 }]
  });
  await page.getByRole("button", { name: /Procurement/ }).click();
  await page.locator('[data-pr-tab="receipts"]').click();
  await page.locator("#pr-r-order").selectOption("po-missing-supplier");
  await page.locator("#pr-r-quantity").fill("1");
  await page.locator("#pr-r-rejected").fill("0");
  await page.locator("#pr-r-date").fill("2026-01-02");
  await page.locator("#pr-receipt-form button[type=submit]").click();
  await expect(page.locator("#pr-error")).toContainText("saved supplier, material");
  const result = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany);
    return { receipts: c.deliveries || [], received: c.purchaseOrders[0].received };
  });
  expect(result.receipts).toHaveLength(0);
  expect(result.received).toBe(0);
});

test("blocks delivery receipt when an open purchase order has a missing inventory item reference", async ({ page }) => {
  await seedWorkspace(page, {
    suppliers: [{ id: "supplier-valid", name: "Demo supplier" }],
    inventoryItems: [],
    purchaseOrders: [{ id: "po-missing-item", number: "PO-MISSING-ITEM", supplierId: "supplier-valid", itemId: "item-missing", projectId: "p1", quantity: 5, received: 0, unitPrice: 100, date: "2026-01-01", status: "Ordered", estimateId: "estimate-missing", estimateLineIndex: 0 }]
  });
  await page.getByRole("button", { name: /Procurement/ }).click();
  await page.locator('[data-pr-tab="receipts"]').click();
  await page.locator("#pr-r-order").selectOption("po-missing-item");
  await page.locator("#pr-r-quantity").fill("1");
  await page.locator("#pr-r-rejected").fill("0");
  await page.locator("#pr-r-date").fill("2026-01-02");
  await page.locator("#pr-receipt-form button[type=submit]").click();
  await expect(page.locator("#pr-error")).toContainText("saved supplier, material");
  const result = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany);
    return { receipts: c.deliveries || [], received: c.purchaseOrders[0].received };
  });
  expect(result.receipts).toHaveLength(0);
  expect(result.received).toBe(0);
});

test("blocks a new delivery when an existing receipt disagrees with its purchase order supplier", async ({ page }) => {
  await seedWorkspace(page, {
    suppliers: [{ id: "supplier-po", name: "Purchase order supplier" }, { id: "supplier-other", name: "Different supplier" }],
    inventoryItems: [{ id: "cement-item", name: "Cement", kind: "Material", unit: "bag" }],
    estimates: [{
      id: "estimate-proc", title: "Approved cement estimate", status: "Ready for review", procurementApprovedAt: "2026-01-01T00:00:00.000Z",
      items: [{ description: "Cement", qty: 10, unit: "bag", sourceId: "tech-proc", sourceProjectId: "p1", sourceRef: "TECH-1", sourceRevision: "1" }]
    }],
    technicalRecords: [{ id: "tech-proc", projectId: "p1", sourceRef: "TECH-1", revision: "1", quantity: 10, unit: "bag", estimateReviewStatus: "Accepted" }],
    purchaseOrders: [{
      id: "po-receipt-mismatch", number: "PO-RECEIPT-MISMATCH", supplierId: "supplier-po", itemId: "cement-item", projectId: "p1",
      quantity: 5, received: 1, unitPrice: 100, date: "2026-01-01", status: "Partially received",
      estimateId: "estimate-proc", estimateLineIndex: 0, technicalSourceId: "tech-proc", technicalSourceRevision: "1", technicalSourceRef: "TECH-1"
    }],
    deliveries: [{
      id: "receipt-supplier-mismatch", number: "GRN-MISMATCH", orderId: "po-receipt-mismatch", supplierId: "supplier-other",
      itemId: "cement-item", projectId: "p1", estimateId: "estimate-proc", estimateLineIndex: 0, technicalSourceId: "tech-proc",
      technicalSourceRevision: "1", technicalSourceRef: "TECH-1", orderedQuantity: 5, acceptedQuantity: 1, rejectedQuantity: 0,
      quantity: 1, date: "2026-01-02", condition: "Accepted"
    }],
    stockMovements: [{
      id: "movement-mismatch", itemId: "cement-item", quantity: 1, type: "Delivery receipt", date: "2026-01-02", projectId: "p1",
      orderId: "po-receipt-mismatch", receiptId: "receipt-supplier-mismatch", receiptNumber: "GRN-MISMATCH",
      estimateId: "estimate-proc", estimateLineIndex: 0, technicalSourceId: "tech-proc", technicalSourceRevision: "1", technicalSourceRef: "TECH-1"
    }]
  });
  await page.getByRole("button", { name: /Procurement/ }).click();
  await page.locator('[data-pr-tab="receipts"]').click();
  await page.locator("#pr-r-order").selectOption("po-receipt-mismatch");
  await page.locator("#pr-r-quantity").fill("1");
  await page.locator("#pr-r-rejected").fill("0");
  await page.locator("#pr-r-date").fill("2026-01-03");
  await page.locator("#pr-receipt-form button[type=submit]").click();
  await expect(page.locator("#pr-error")).toContainText("do not reconcile");
  const result = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany);
    return { receipts: c.deliveries.length, received: c.purchaseOrders[0].received };
  });
  expect(result.receipts).toBe(1);
  expect(result.received).toBe(1);
});


test("blocks opening supplier evaluations when evaluation IDs are duplicated", async ({ page }) => {
  await seedWorkspace(page, {
    supplierEvaluations: [
      { id: "eval-duplicate", title: "First evaluation", specification: "Cement", quantity: 10, quotes: [], status: "Draft", createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "eval-duplicate", title: "Second evaluation", specification: "Blocks", quantity: 20, quotes: [], status: "Draft", createdAt: "2026-01-02T00:00:00.000Z" }
    ]
  });
  await page.getByRole("button", { name: /Procurement/ }).click();
  await page.locator("[data-c109-tab]").click();
  let message = "";
  page.once("dialog", async dialog => { message = dialog.message(); await dialog.accept(); });
  await page.locator('[data-c109-open="eval-duplicate"]').first().click();
  expect(message).toContain("duplicate evaluation");
  await expect(page.locator("#c109-quote-form")).toHaveCount(0);
  const count = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany);
    return c.supplierEvaluations.length;
  });
  expect(count).toBe(2);
});

test("blocks supplier quotation creation when supplier IDs are duplicated", async ({ page }) => {
  await seedWorkspace(page, {
    suppliers: [
      { id: "supplier-duplicate", name: "Supplier One" },
      { id: "supplier-duplicate", name: "Supplier Two" }
    ],
    supplierEvaluations: [
      { id: "eval-valid", title: "Cement requirement", specification: "50kg cement", quantity: 10, quotes: [], status: "Draft", createdAt: "2026-01-01T00:00:00.000Z" }
    ]
  });
  await page.getByRole("button", { name: /Procurement/ }).click();
  await page.locator("[data-c109-tab]").click();
  await page.locator('[data-c109-open="eval-valid"]').click();
  await page.locator("#c109-supplier").selectOption("supplier-duplicate");
  await page.locator("#c109-ref").fill("QUOTE-001");
  await page.locator("#c109-price").fill("500");
  await page.locator("#c109-delivery").fill("100");
  await page.locator("#c109-qqty").fill("10");
  await page.locator("#c109-lead").fill("3");
  await page.locator("#c109-credit").fill("0");
  await page.locator("#c109-terms").fill("Payment on delivery");
  await page.locator("#c109-valid").fill("2027-12-31");
  await page.locator("#c109-reliability").fill("4");
  await page.locator("#c109-evidence").fill("DEMO-EVIDENCE-001");
  await page.locator("#c109-quote-form button[type=submit]").click();
  await expect(page.locator("#c109-qerror")).toContainText("duplicate supplier IDs");
  const result = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany);
    return { quotes: c.supplierEvaluations[0].quotes.length, supplierIds: c.suppliers.map(x => x.id) };
  });
  expect(result.quotes).toBe(0);
  expect(result.supplierIds).toEqual(["supplier-duplicate", "supplier-duplicate"]);
});

test("blocks technical quantity creation when the selected project ID is duplicated", async ({ page }) => {
  await seedWorkspace(page, {
    projects: [
      { id: "duplicate-project", name: "Project One" },
      { id: "duplicate-project", name: "Project Two" }
    ],
    technicalRecords: []
  });
  const result = await page.evaluate(() => {
    const before = window.company().technicalRecords.length;
    const accepted = window.WBAddTechnicalRecord({
      projectId: "duplicate-project", description: "Test quantity", quantity: 2,
      unit: "m", sourceType: "Test", sourceRef: "TEST-REF"
    });
    return { accepted, before, after: window.company().technicalRecords.length };
  });
  expect(result.accepted).toBe(false);
  expect(result.after).toBe(result.before);
});

test("blocks technical quantity creation when existing technical record IDs are duplicated", async ({ page }) => {
  await seedWorkspace(page, {
    projects: [{ id: "p1", name: "Project One" }],
    technicalRecords: [
      { id: "duplicate-tech", projectId: "p1", description: "First", quantity: 1, unit: "m" },
      { id: "duplicate-tech", projectId: "p1", description: "Second", quantity: 2, unit: "m" }
    ]
  });
  const result = await page.evaluate(() => {
    const before = window.company().technicalRecords.length;
    const accepted = window.WBAddTechnicalRecord({
      projectId: "p1", description: "Test quantity", quantity: 2,
      unit: "m", sourceType: "Test", sourceRef: "TEST-REF"
    });
    return { accepted, before, after: window.company().technicalRecords.length };
  });
  expect(result.accepted).toBe(false);
  expect(result.after).toBe(result.before);
});


  test("blocks starter-plan saves when the selected project ID is duplicated", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [
        { id: "duplicate-design-project", name: "Project One" },
        { id: "duplicate-design-project", name: "Project Two" }
      ],
      buildingDesigns: []
    });
    await page.locator('[data-panel="drawings"]').click();
    await page.locator("#wbcsSaveRooms").click();
    await expect(page.locator("#wbcsStatus")).toContainText("Project IDs are missing or duplicated");
    const result = await page.evaluate(() => window.company().buildingDesigns || []);
    expect(result).toHaveLength(0);
  });

  test("blocks starter-plan saves when building-design IDs are duplicated", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [
        { id: "design-p1", name: "Project One" },
        { id: "design-p2", name: "Project Two" }
      ],
      buildingDesigns: [
        { id: "duplicate-design-id", projectId: "design-p1", revision: 1 },
        { id: "duplicate-design-id", projectId: "design-p2", revision: 1 }
      ]
    });
    await page.locator('[data-panel="drawings"]').click();
    await page.locator("#wbcsSaveRooms").click();
    await expect(page.locator("#wbcsStatus")).toContainText("Building-design IDs are duplicated");
    const result = await page.evaluate(() => window.company().buildingDesigns);
    expect(result).toHaveLength(2);
    expect(result.map(x => x.id)).toEqual(["duplicate-design-id", "duplicate-design-id"]);
  });

  test("blocks starter-plan generation when a drawing number is duplicated within a saved design revision", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "sheet-p1", name: "Sheet integrity project" }],
      buildingDesigns: [],
      drawingSheets: [
        { id: "sheet-existing-1", projectId: "sheet-p1", designId: "WBD-sheet-p1", designRevision: 1, drawingNo: "A-101", status: "Issued" },
        { id: "sheet-existing-2", projectId: "sheet-p1", designId: "WBD-sheet-p1", designRevision: 1, drawingNo: "A-101", status: "Issued" }
      ]
    });
    await page.locator('[data-panel="drawings"]').click();
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#wbcsGenerate").click();
    await expect(page.locator("#wbcsStatus")).toContainText("drawing number is duplicated");
    const result = await page.evaluate(() => window.company().drawingSheets);
    expect(result).toHaveLength(2);
    expect(result.every(x => x.status === "Issued")).toBeTruthy();
  });

  test("creates a new starter-plan revision when site inputs change and preserves prior technical quantity snapshots", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "revision-p1", name: "Revision integrity project" }],
      buildingDesigns: [],
      drawingSheets: [],
      technicalRecords: [{
        id: "technical-snapshot-r1", projectId: "revision-p1", description: "Previously verified concrete quantity",
        quantity: 12, unit: "m³", sourceType: "Designer-supplied schedule",
        sourceRef: "STRUCT-R1-SNAPSHOT", revision: "R1", method: "Original verified source snapshot"
      }]
    });
    await page.locator('[data-panel="drawings"]').click();
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#wbcsGenerate").click();
    await expect(page.locator("#wbcsStatus")).toContainText("Coordinated package saved");
    await page.locator("#wbcsSiteAddress").fill("Confirmed demo site reference");
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#wbcsGenerate").click();
    await expect(page.locator("#wbcsStatus")).toContainText("design revision R2");
    const result = await page.evaluate(() => {
      const c = window.company();
      return {
        designRevision: c.buildingDesigns.find(x => x.projectId === "revision-p1").revision,
        activeRevisions: [...new Set(c.drawingSheets.filter(x => x.projectId === "revision-p1" && x.designId).map(x => x.designRevision))],
        supersededCount: c.drawingSheets.filter(x => x.projectId === "revision-p1" && x.status === "Superseded").length,
        technical: c.technicalRecords.find(x => x.id === "technical-snapshot-r1")
      };
    });
    expect(result.designRevision).toBe(2);
    expect(result.activeRevisions).toEqual([1, 2]);
    expect(result.supersededCount).toBeGreaterThan(0);
    expect(result.technical).toMatchObject({
      id: "technical-snapshot-r1", quantity: 12, unit: "m³",
      sourceRef: "STRUCT-R1-SNAPSHOT", revision: "R1",
      method: "Original verified source snapshot"
    });
  });


  test("blocks starter-plan saves when more than one design is registered for the same project", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "multi-design-p1", name: "Project with duplicate designs" }],
      buildingDesigns: [
        { id: "design-one", projectId: "multi-design-p1", revision: 1 },
        { id: "design-two", projectId: "multi-design-p1", revision: 2 }
      ]
    });
    await page.locator('[data-panel="drawings"]').click();
    await page.locator("#wbcsSaveRooms").click();
    await expect(page.locator("#wbcsStatus")).toContainText("More than one building design is registered for the same project");
    const result = await page.evaluate(() => window.company().buildingDesigns);
    expect(result.map(x => x.id)).toEqual(["design-one", "design-two"]);
  });

  test("blocks starter-plan generation when historical sheets point to a different design identity", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "orphan-sheet-p1", name: "Orphaned sheet project" }],
      buildingDesigns: [],
      drawingSheets: [{
        id: "orphan-generated-sheet", projectId: "orphan-sheet-p1",
        designId: "WBD-previous-design", designRevision: 1,
        drawingNo: "A-101", status: "Issued"
      }]
    });
    await page.locator('[data-panel="drawings"]').click();
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#wbcsGenerate").click();
    await expect(page.locator("#wbcsStatus")).toContainText("different or missing building-design identity");
    const result = await page.evaluate(() => window.company().drawingSheets);
    expect(result).toHaveLength(1);
    expect(result[0].status).toBe("Issued");
  });


  test("does not replace a malformed building-design register during a save", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "malformed-design-p1", name: "Malformed design register project" }],
      buildingDesigns: { corrupted: true }
    });
    await page.locator('[data-panel="drawings"]').click();
    await page.locator("#wbcsSaveRooms").click();
    await expect(page.locator("#wbcsStatus")).toContainText("Building-design register has an invalid structure");
    const result = await page.evaluate(() => window.company().buildingDesigns);
    expect(result).toEqual({ corrupted: true });
  });

  test("does not replace a malformed drawing-sheet register during generation", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "malformed-sheets-p1", name: "Malformed sheet register project" }],
      buildingDesigns: [],
      drawingSheets: { corrupted: true }
    });
    await page.locator('[data-panel="drawings"]').click();
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#wbcsGenerate").click();
    await expect(page.locator("#wbcsStatus")).toContainText("Drawing-sheet register has an invalid structure");
    const result = await page.evaluate(() => window.company().drawingSheets);
    expect(result).toEqual({ corrupted: true });
  });


  test("current drawing resolver excludes superseded revisions and returns only the latest active set", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "drawing-current-p1", name: "Drawing current project" }],
      buildingDesigns: [{ id: "WBD-drawing-current-p1", projectId: "drawing-current-p1", revision: 2 }],
      drawingSheets: [
        { id: "drawing-r1", projectId: "drawing-current-p1", designId: "WBD-drawing-current-p1", designRevision: 1, drawingNo: "A-101", revision: "R1", packageState: "Superseded", status: "Superseded" },
        { id: "drawing-r2", projectId: "drawing-current-p1", designId: "WBD-drawing-current-p1", designRevision: 2, drawingNo: "A-101", revision: "R2", packageState: "Generated coordination concept — professional review required", status: "Generated" },
        { id: "drawing-r2b", projectId: "drawing-current-p1", designId: "WBD-drawing-current-p1", designRevision: 2, drawingNo: "S-001", revision: "R2", packageState: "Requires project input", status: "Draft" }
      ]
    });
    const result = await page.evaluate(() => ({
      ids: window.WBGetDrawingRevisions("drawing-current-p1").map(x => x.id),
      status: window.WBGetCoordinatedPackageStatus("drawing-current-p1")
    }));
    expect(result.ids).toEqual(["drawing-r2", "drawing-r2b"]);
    expect(result.status.designRevision).toBe(2);
    expect(result.status.sheetCount).toBe(2);
    expect(result.status.superseded).toBe(1);
  });

  test("current drawing resolver fails closed on duplicate sheet IDs", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "drawing-duplicate-p1", name: "Duplicate drawing ID project" }],
      buildingDesigns: [{ id: "WBD-drawing-duplicate-p1", projectId: "drawing-duplicate-p1", revision: 1 }],
      drawingSheets: [
        { id: "same-sheet-id", projectId: "drawing-duplicate-p1", designId: "WBD-drawing-duplicate-p1", designRevision: 1, drawingNo: "A-101", revision: "R1", packageState: "Generated" },
        { id: "same-sheet-id", projectId: "drawing-duplicate-p1", designId: "WBD-drawing-duplicate-p1", designRevision: 1, drawingNo: "S-001", revision: "R1", packageState: "Generated" }
      ]
    });
    const result = await page.evaluate(() => window.WBGetDrawingRevisions("drawing-duplicate-p1"));
    expect(result).toEqual([]);
  });

  test("current drawing resolver fails closed on duplicate drawing numbers within a revision", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "drawing-number-p1", name: "Duplicate drawing number project" }],
      buildingDesigns: [{ id: "WBD-drawing-number-p1", projectId: "drawing-number-p1", revision: 1 }],
      drawingSheets: [
        { id: "sheet-number-1", projectId: "drawing-number-p1", designId: "WBD-drawing-number-p1", designRevision: 1, drawingNo: "A-101", revision: "R1", packageState: "Generated" },
        { id: "sheet-number-2", projectId: "drawing-number-p1", designId: "WBD-drawing-number-p1", designRevision: 1, drawingNo: " a-101 ", revision: "R1", packageState: "Generated" }
      ]
    });
    const result = await page.evaluate(() => window.WBGetDrawingRevisions("drawing-number-p1"));
    expect(result).toEqual([]);
  });

  test("current drawing resolver rejects sheets whose design identity disagrees with the saved building design", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "drawing-design-p1", name: "Design identity project" }],
      buildingDesigns: [{ id: "WBD-drawing-design-p1", projectId: "drawing-design-p1", revision: 2 }],
      drawingSheets: [{
        id: "sheet-wrong-design", projectId: "drawing-design-p1",
        designId: "WBD-some-other-project", designRevision: 2,
        drawingNo: "A-101", revision: "R2", packageState: "Generated",
        generatedFrom: { designId: "WBD-some-other-project" }
      }]
    });
    const result = await page.evaluate(() => window.WBGetDrawingRevisions("drawing-design-p1"));
    expect(result).toEqual([]);
  });


  test("current drawing resolver rejects a sheet ID duplicated across projects", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [
        { id: "drawing-global-p1", name: "First drawing project" },
        { id: "drawing-global-p2", name: "Second drawing project" }
      ],
      buildingDesigns: [
        { id: "WBD-drawing-global-p1", projectId: "drawing-global-p1", revision: 1 },
        { id: "WBD-drawing-global-p2", projectId: "drawing-global-p2", revision: 1 }
      ],
      drawingSheets: [
        { id: "globally-duplicated-sheet", projectId: "drawing-global-p1", designId: "WBD-drawing-global-p1", designRevision: 1, drawingNo: "A-101", revision: "R1", packageState: "Generated" },
        { id: "globally-duplicated-sheet", projectId: "drawing-global-p2", designId: "WBD-drawing-global-p2", designRevision: 1, drawingNo: "A-101", revision: "R1", packageState: "Generated" }
      ]
    });
    const result = await page.evaluate(() => window.WBGetDrawingRevisions("drawing-global-p1"));
    expect(result).toEqual([]);
  });


  test("drawing editor cannot overwrite coordinated drawing revision metadata", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "editor-revision-p1", name: "Editor revision project" }],
      buildingDesigns: [{ id: "WBD-editor-revision-p1", projectId: "editor-revision-p1", revision: 2 }],
      drawingSheets: [{
        id: "generated-sheet-r2", projectId: "editor-revision-p1",
        designId: "WBD-editor-revision-p1", designRevision: 2,
        generatedFrom: { designId: "WBD-editor-revision-p1" },
        drawingNo: "A-101", revision: "R2", title: "Current coordinated plan",
        elements: [], packageState: "Generated", status: "Generated"
      }]
    });
    await page.locator('[data-panel="drawings"]').click();
    await page.locator('[data-wbds-tab="sheets"]').click();
    await page.locator('[data-wbds-open="generated-sheet-r2"]').click();
    await page.locator("#wbdsTitle").fill("Attempted overwrite");
    await page.locator("#wbdsSave").click();
    await expect(page.locator("#wbdsMsg")).toContainText("coordinated design revision");
    const result = await page.evaluate(() => window.company().drawingSheets[0]);
    expect(result).toMatchObject({
      id: "generated-sheet-r2", designId: "WBD-editor-revision-p1",
      designRevision: 2, revision: "R2", title: "Current coordinated plan"
    });
  });

  test("technical workflow only offers current drawings and flags accepted quantities from superseded revisions", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "technical-current-p1", name: "Technical current project" }],
      buildingDesigns: [{ id: "WBD-technical-current-p1", projectId: "technical-current-p1", revision: 2 }],
      drawingSheets: [
        {
          id: "technical-drawing-r1", projectId: "technical-current-p1",
          designId: "WBD-technical-current-p1", designRevision: 1,
          drawingNo: "A-101", revision: "R1", title: "Old plan",
          packageState: "Superseded", status: "Superseded"
        },
        {
          id: "technical-drawing-r2", projectId: "technical-current-p1",
          designId: "WBD-technical-current-p1", designRevision: 2,
          drawingNo: "A-101", revision: "R2", title: "Current plan",
          packageState: "Generated", status: "Generated"
        }
      ],
      technicalRecords: [{
        id: "technical-accepted-r1", projectId: "technical-current-p1",
        description: "Old foundation quantity", quantity: 12, unit: "m³",
        sourceType: "Drawing", sourceRef: "A-101", drawingId: "technical-drawing-r1",
        revision: "R1", checkStatus: "Checked by user",
        estimateReviewStatus: "Accepted", estimateAcceptedAt: "2026-12-01T00:00:00.000Z"
      }]
    });
    await page.getByRole("button", { name: /Technical Workflow/ }).click();
    const options = await page.locator("#wbTechDrawing option").evaluateAll(items => items.map(x => x.value));
    expect(options).toContain("technical-drawing-r2");
    expect(options).not.toContain("technical-drawing-r1");
    await expect(page.locator("#wbTechList")).toContainText("Review required");
    await expect(page.locator('[data-tech-act="estimate"][data-id="technical-accepted-r1"]')).toBeDisabled();
  });


  test("drawing revision status distinguishes a valid empty register from an invalid one", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "drawing-status-empty", name: "No drawings yet" }],
      buildingDesigns: [{ id: "WBD-drawing-status-empty", projectId: "drawing-status-empty", revision: 1 }],
      drawingSheets: []
    });
    const status = await page.evaluate(() => window.WBGetDrawingRevisionStatus("drawing-status-empty"));
    expect(status.status).toBe("empty");
    expect(status.drawings).toEqual([]);
    expect(status.error).toBe("");
  });

  test("drawing revision status reports corrupted drawing identity instead of an empty package", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "drawing-status-invalid", name: "Corrupt drawing register" }],
      buildingDesigns: [{ id: "WBD-drawing-status-invalid", projectId: "drawing-status-invalid", revision: 1 }],
      drawingSheets: [
        { id: "duplicate-status-sheet", projectId: "drawing-status-invalid", designId: "WBD-drawing-status-invalid", designRevision: 1, drawingNo: "A-101", revision: "R1", packageState: "Generated" },
        { id: "duplicate-status-sheet", projectId: "drawing-status-invalid", designId: "WBD-drawing-status-invalid", designRevision: 1, drawingNo: "A-102", revision: "R1", packageState: "Generated" }
      ]
    });
    const result = await page.evaluate(() => ({
      status: window.WBGetDrawingRevisionStatus("drawing-status-invalid"),
      package: window.WBGetCoordinatedPackageStatus("drawing-status-invalid")
    }));
    expect(result.status.status).toBe("invalid");
    expect(result.status.error).toContain("duplicated ID");
    expect(result.status.drawings).toEqual([]);
    expect(result.package.status).toBe("invalid");
    expect(result.package.error).toContain("duplicated ID");
  });

  test("drawing revision status returns only the validated current revision set", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "drawing-status-current", name: "Current drawing register" }],
      buildingDesigns: [{ id: "WBD-drawing-status-current", projectId: "drawing-status-current", revision: 2 }],
      drawingSheets: [
        { id: "status-old-sheet", projectId: "drawing-status-current", designId: "WBD-drawing-status-current", designRevision: 1, drawingNo: "A-101", revision: "R1", packageState: "Superseded", status: "Superseded" },
        { id: "status-current-sheet", projectId: "drawing-status-current", designId: "WBD-drawing-status-current", designRevision: 2, drawingNo: "A-101", revision: "R2", packageState: "Generated", status: "Generated" }
      ]
    });
    const status = await page.evaluate(() => window.WBGetDrawingRevisionStatus("drawing-status-current"));
    expect(status.status).toBe("current");
    expect(status.drawings.map(x => x.id)).toEqual(["status-current-sheet"]);
  });


  test("drawing revision status rejects sheets with missing or invalid project ownership", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "drawing-status-orphan", name: "Drawing ownership project" }],
      buildingDesigns: [{ id: "WBD-drawing-status-orphan", projectId: "drawing-status-orphan", revision: 1 }],
      drawingSheets: [{
        id: "orphan-drawing-sheet", projectId: "missing-project",
        designId: "WBD-drawing-status-orphan", designRevision: 1,
        drawingNo: "A-101", revision: "R1", packageState: "Generated"
      }]
    });
    const status = await page.evaluate(() => window.WBGetDrawingRevisionStatus("drawing-status-orphan"));
    expect(status.status).toBe("invalid");
    expect(status.error).toContain("invalid project link");
    expect(status.drawings).toEqual([]);
  });

  test("superseding a linked drawing flags its estimate and withdraws stored procurement approval", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "estimate-stale-p1", name: "Estimate stale-source project" }],
      buildingDesigns: [{ id: "WBD-estimate-stale-p1", projectId: "estimate-stale-p1", revision: 2 }],
      drawingSheets: [
        { id: "estimate-stale-r1", projectId: "estimate-stale-p1", designId: "WBD-estimate-stale-p1", designRevision: 1, drawingNo: "A-101", revision: "R1", packageState: "Superseded", status: "Superseded" },
        { id: "estimate-stale-r2", projectId: "estimate-stale-p1", designId: "WBD-estimate-stale-p1", designRevision: 2, drawingNo: "A-101", revision: "R2", packageState: "Generated", status: "Generated" }
      ],
      technicalRecords: [{
        id: "estimate-stale-source", projectId: "estimate-stale-p1",
        drawingId: "estimate-stale-r1", description: "Foundation excavation",
        quantity: 12, unit: "m³", sourceRef: "A-101", revision: "R1",
        estimateReviewStatus: "Accepted", estimateAcceptedAt: "2026-12-01T00:00:00.000Z"
      }],
      estimates: [{
        id: "estimate-stale-approved", title: "Previously approved estimate",
        status: "Ready for review", procurementApprovedAt: "2026-12-10T00:00:00.000Z",
        procurementApprovalNote: "User-confirmed local demonstration approval",
        sourceReviewRequired: false, items: [{
          description: "Foundation excavation", qty: 12, unit: "m³", rate: 100, waste: 0,
          sourceId: "estimate-stale-source", sourceProjectId: "estimate-stale-p1",
          sourceRef: "A-101", sourceRevision: "R1",
          sourceDrawingId: "estimate-stale-r1", sourceDrawingRevision: "R1"
        }]
      }]
    });

    await page.getByRole("button", { name: /Estimating/ }).click();
    const estimate = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany);
      return c.estimates.find(x => x.id === "estimate-stale-approved");
    });
    expect(estimate.sourceReviewRequired).toBe(true);
    expect(estimate.sourceReviewReason).toContain("drawing revision");
    expect(estimate.procurementApprovedAt).toBe("");
    expect(estimate.procurementApprovalNote).toBe("");
    await page.locator('[data-act="view"][data-id="estimate-stale-approved"]').click();
    await expect(page.locator("#wbEstimateDetail")).toContainText("Procurement approval withdrawn");
  });

  test("project completion is blocked while cross-module closeout obligations remain", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "closeout-p1", name: "Closeout project", status: "Active" }],
      projectMilestones: [{ id: "closeout-m1", projectId: "closeout-p1", title: "Foundation", status: "In progress", updates: [{ date: "2026-12-20", percent: 70 }] }],
      projectRisks: [{ id: "closeout-risk", projectId: "closeout-p1", title: "Unresolved site risk", status: "Open" }],
      projectDelays: [{ id: "closeout-delay", projectId: "closeout-p1", cause: "Material delay", status: "Open" }],
      projectVariations: [{ id: "closeout-var", projectId: "closeout-p1", title: "Pending variation", status: "Submitted" }],
      recoveryPlans: [{ id: "closeout-recovery", projectId: "closeout-p1", title: "Recovery actions", status: "Proposed" }],
      purchaseOrders: [{ id: "closeout-po", number: "PO-CLOSEOUT", projectId: "closeout-p1", status: "Ordered", quantity: 10, received: 0 }],
      assetAllocations: [{ id: "closeout-allocation", projectId: "closeout-p1", returned: false }],
      contracts: [{ id: "closeout-contract", projectId: "closeout-p1", title: "Active works contract", status: "Active" }],
      workers: [{ id: "closeout-worker", name: "Demo worker", trade: "Mason" }],
      assignments: [{ id: "closeout-assignment", projectId: "closeout-p1", workerId: "closeout-worker", status: "Active" }],
      payRecords: [{ id: "closeout-pay", workerId: "closeout-worker", kind: "Amount due", amount: 500, date: "2026-12-20", status: "Pending confirmation" }]
    });
    await page.getByRole("button", { name: /Projects/ }).click();
    await page.locator('[data-project-action="edit"][data-project-id="closeout-p1"]').click();
    await page.locator("#pStatus").selectOption("Completed");
    let message = "";
    page.once("dialog", async dialog => { message = dialog.message(); await dialog.accept(); });
    await page.locator("#projectForm button[type=submit]").click();
    expect(message).toContain("Project closeout is blocked");
    expect(message).toContain("Milestone Foundation");
    expect(message).toContain("Unresolved site risk");
    expect(message).toContain("PO-CLOSEOUT");
    expect(message).toContain("unpaid or unconfirmed worker amount due");
    const status = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      return state.companies.find(x => x.id === state.activeCompany).projects.find(x => x.id === "closeout-p1").status;
    });
    expect(status).toBe("Active");
  });

  test("project can be marked completed when closeout checks find no outstanding operational blockers", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "closeout-clean-p1", name: "Clean closeout project", status: "Active" }]
    });
    await page.getByRole("button", { name: /Projects/ }).click();
    await page.locator('[data-project-action="edit"][data-project-id="closeout-clean-p1"]').click();
    await page.locator("#pStatus").selectOption("Completed");
    await page.locator("#projectForm button[type=submit]").click();
    const status = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      return state.companies.find(x => x.id === state.activeCompany).projects.find(x => x.id === "closeout-clean-p1").status;
    });
    expect(status).toBe("Completed");
  });

  test("project completion is blocked by open project payables and unpaid supplier invoices", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "closeout-finance-p1", name: "Financial closeout project", status: "Active" }],
      financeObligations: [{ id: "closeout-payable", projectId: "closeout-finance-p1", kind: "Payable", title: "Final subcontractor balance", amount: 900, status: "Open" }],
      supplierInvoices: [{ id: "closeout-invoice", projectId: "closeout-finance-p1", reference: "INV-OPEN-01", amount: 450 }]
    });
    await page.getByRole("button", { name: /Projects/ }).click();
    await page.locator('[data-project-action="edit"][data-project-id="closeout-finance-p1"]').click();
    await page.locator("#pStatus").selectOption("Completed");
    let message = "";
    page.once("dialog", async dialog => { message = dialog.message(); await dialog.accept(); });
    await page.locator("#projectForm button[type=submit]").click();
    expect(message).toContain("Final subcontractor balance");
    expect(message).toContain("INV-OPEN-01");
    const status = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      return state.companies.find(x => x.id === state.activeCompany).projects.find(x => x.id === "closeout-finance-p1").status;
    });
    expect(status).toBe("Active");
  });

});

test("writes a project closeout evidence record after a clean completion", async ({ page }) => {
  await seedWorkspace(page, {
    projects: [{ id: "p-evidence", name: "Evidence bungalow", client: "Demo client", location: "The Gambia", value: 250000, status: "Active" }],
    projectCloseouts: [],
    projectMilestones: [{ id: "mile-evidence", projectId: "p-evidence", title: "Practical completion", updates: [{ id: "update-evidence", date: "2026-12-20", percent: 100 }] }]
  });
  await page.getByRole("button", { name: /Projects/ }).click();
  await page.locator('[data-project-action="edit"][data-project-id="p-evidence"]').click();
  await page.locator("#pStatus").selectOption("Completed");
  await page.locator("#projectForm button[type=submit]").click();
  const result = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany);
    return { status: c.projects[0].status, closeouts: c.projectCloseouts };
  });
  expect(result.status).toBe("Completed");
  expect(result.closeouts).toHaveLength(1);
  expect(result.closeouts[0]).toMatchObject({
    projectId: "p-evidence", decision: "Completed", outstandingIssues: 0,
    evidence: { project: { name: "Evidence bungalow" } }
  });
  expect(result.closeouts[0].evidence.registers.projectMilestones[0].id).toBe("mile-evidence");
  expect(result.closeouts[0].recordedAt).toBeTruthy();
});

test("preserves earlier closeout evidence when a project is reopened and completed again", async ({ page }) => {
  await seedWorkspace(page, {
    projects: [{ id: "p-repeat-closeout", name: "Repeat closeout project", status: "Active" }],
    projectCloseouts: [{
      id: "closeout-historical-1", projectId: "p-repeat-closeout", decision: "Completed",
      recordedAt: "2026-12-01T10:00:00.000Z", outstandingIssues: 0,
      evidence: { projectId: "p-repeat-closeout", project: { name: "Repeat closeout project" }, registers: {} }
    }]
  });
  await page.getByRole("button", { name: /Projects/ }).click();
  await page.locator('[data-project-action="edit"][data-project-id="p-repeat-closeout"]').click();
  await page.locator("#pStatus").selectOption("On hold");
  await page.locator("#projectForm button[type=submit]").click();
  await page.locator('[data-project-action="edit"][data-project-id="p-repeat-closeout"]').click();
  await page.locator("#pStatus").selectOption("Completed");
  await page.locator("#projectForm button[type=submit]").click();
  const records = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany);
    return c.projectCloseouts;
  });
  expect(records).toHaveLength(2);
  expect(records[0].id).toBe("closeout-historical-1");
  expect(records[0].recordedAt).toBe("2026-12-01T10:00:00.000Z");
  expect(records[1].projectId).toBe("p-repeat-closeout");
});

test("blocks project completion when the closeout evidence register has duplicate IDs", async ({ page }) => {
  await seedWorkspace(page, {
    projects: [{ id: "p-bad-evidence", name: "Evidence register project", status: "Active" }],
    projectCloseouts: [
      { id: "duplicate-closeout", projectId: "p-bad-evidence", decision: "Completed" },
      { id: "duplicate-closeout", projectId: "p-bad-evidence", decision: "Completed" }
    ]
  });
  await page.getByRole("button", { name: /Projects/ }).click();
  await page.locator('[data-project-action="edit"][data-project-id="p-bad-evidence"]').click();
  await page.locator("#pStatus").selectOption("Completed");
  let message = "";
  page.once("dialog", async dialog => { message = dialog.message(); await dialog.accept(); });
  await page.locator("#projectForm button[type=submit]").click();
  expect(message).toContain("missing or duplicate IDs");
  const result = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
    const c = state.companies.find(x => x.id === state.activeCompany);
    return { status: c.projects[0].status, closeouts: c.projectCloseouts.length };
  });
  expect(result).toEqual({ status: "Active", closeouts: 2 });
});


test("reports valid project closeout decisions without changing the evidence records", async ({ page }) => {
  await seedWorkspace(page, {
    projects: [{ id: "report-closeout-p1", name: "Report bungalow", status: "Completed" }],
    projectCloseouts: [{
      id: "report-closeout-001", projectId: "report-closeout-p1", decision: "Completed",
      recordedAt: "2026-12-28T10:00:00.000Z", outstandingIssues: 0,
      evidence: { projectId: "report-closeout-p1", project: { name: "Report bungalow" }, registers: { projectMilestones: [] } }
    }]
  });
  const before = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("winnerbuild_demo_v1")).companies[0].projectCloseouts));
  await page.getByRole("button", { name: /Reports/ }).click();
  await expect(page.locator("#panel-reports")).toContainText("Project closeout evidence");
  await expect(page.locator("#panel-reports")).toContainText("report-closeout-001");
  await expect(page.locator("#panel-reports")).toContainText("Report bungalow");
  const after = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("winnerbuild_demo_v1")).companies[0].projectCloseouts));
  expect(after).toBe(before);
});

test("reports malformed and duplicate closeout records separately from valid decisions", async ({ page }) => {
  await seedWorkspace(page, {
    projects: [{ id: "report-closeout-p2", name: "Report integrity project", status: "Completed" }],
    projectCloseouts: [
      { id: "report-duplicate", projectId: "report-closeout-p2", decision: "Completed", recordedAt: "2026-12-28T10:00:00.000Z", evidence: { projectId: "report-closeout-p2", project: { name: "Report integrity project" } } },
      { id: "report-duplicate", projectId: "report-closeout-p2", decision: "Completed", recordedAt: "2026-12-28T11:00:00.000Z", evidence: { projectId: "report-closeout-p2", project: { name: "Report integrity project" } } },
      { id: "", projectId: "report-closeout-p2", decision: "Completed" }
    ]
  });
  await page.getByRole("button", { name: /Reports/ }).click();
  await expect(page.locator("#panel-reports")).toContainText("Unusable closeout records");
  await expect(page.locator("#panel-reports")).toContainText("2");
  await expect(page.locator("#panel-reports")).toContainText("Review the local evidence register");

  test("reports malformed registers and ambiguous project budgets without changing source data", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "report-quality-p1", name: "Quality check project", status: "Active" }],
      purchaseOrders: { malformed: true },
      projectBudgets: [
        { id: "budget-quality-1", projectId: "report-quality-p1", amount: 1000 },
        { id: "budget-quality-2", projectId: "report-quality-p1", amount: 2000 }
      ]
    });
    const before = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("winnerbuild_demo_v1")).companies[0]));
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Data quality and reference checks");
    await expect(page.locator("#panel-reports")).toContainText("Register warnings");
    await expect(page.locator("#panel-reports")).toContainText("Ambiguous project budgets");
    await expect(page.locator("#panel-reports")).toContainText("do not treat those figures as complete");
    const after = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("winnerbuild_demo_v1")).companies[0]));
    expect(after).toBe(before);
  });


  test("reports inventory, attendance and measured-work integrity warnings without repairing source records", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "report-ops-p1", name: "Operations integrity project", status: "Active" }],
      workers: [{ id: "report-ops-worker", name: "Demo worker", trade: "Mason" }],
      inventoryItems: [],
      stockMovements: { malformed: true },
      attendance: [
        { id: "report-attendance-bad", workerId: "missing-worker", projectId: "report-ops-p1", date: "not-a-date", status: "Present", hours: 40 }
      ],
      workProgressRecords: [
        { id: "report-progress-bad", projectId: "report-ops-p1", workerId: "missing-worker", quantity: -2, plannedQuantity: 0, labourHours: 30, labourCost: -50 }
      ]
    });
    const before = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("winnerbuild_demo_v1")).companies[0]));
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Invalid inventory balances");
    await expect(page.locator("#panel-reports")).toContainText("Invalid attendance records");
    await expect(page.locator("#panel-reports")).toContainText("Invalid work-progress records");
    const after = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("winnerbuild_demo_v1")).companies[0]));
    expect(after).toBe(before);
  });

  test("drawing lifecycle report excludes superseded sheets from current totals and preserves historical counts", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "report-drawing-p1", name: "Drawing lifecycle project" }],
      buildingDesigns: [{ id: "report-drawing-design", projectId: "report-drawing-p1", revision: 2 }],
      drawingSheets: [
        { id: "report-drawing-old", projectId: "report-drawing-p1", designId: "report-drawing-design", designRevision: 1, drawingNo: "A-001", revision: "R1", packageState: "Superseded", status: "Superseded" },
        { id: "report-drawing-current", projectId: "report-drawing-p1", designId: "report-drawing-design", designRevision: 2, drawingNo: "A-001", revision: "R2", packageState: "Generated", status: "Current" }
      ]
    });
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Drawing revision lifecycle");
    await expect(page.locator("#panel-reports")).toContainText("Current drawing sheets");
    await expect(page.locator("#panel-reports")).toContainText("Superseded historical sheets");
    await expect(page.locator("#panel-reports")).toContainText("Drawing lifecycle project");
  });

  test("malformed finance obligations withhold open balances and flag unsupported settled status", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "obligation-p1", name: "Obligation audit project", status: "Active" }],
      cashTransactions: [{ id: "obligation-cash-1", direction: "Received", amount: 200, date: "2026-12-05" }],
      financeObligations: [
        { id: "obligation-dup", kind: "Receivable", title: "Client balance", amount: 500, status: "Open", projectId: "obligation-p1" },
        { id: "obligation-dup", kind: "Payable", title: "Supplier balance", amount: 100, status: "Open", projectId: "obligation-p1" },
        { id: "obligation-settled-unlinked", kind: "Payable", title: "Claimed settled", amount: 200, status: "Settled", projectId: "obligation-p1" }
      ]
    });
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Duplicate finance obligation identifier");
    await expect(page.locator("#panel-reports")).toContainText("Settled obligation obligation-settled-unlinked has no linked cash settlement evidence");
    await expect(page.locator("#panel-reports")).toContainText("Open receivables");
    await expect(page.locator("#panel-reports")).toContainText("Withheld");
  });

  test("reconciliation evidence gaps are disclosed without claiming approval or bank verification", async ({ page }) => {
    await seedWorkspace(page, {
      cashTransactions: [{ id: "evidence-cash-1", direction: "Received", amount: 120, date: "2026-12-05" }],
      financeAuditEvents: [{ id: "evidence-audit-1", action: "Completed reconciliation", recordType: "Reconciliation", recordId: "evidence-rec-1", detail: "Matched", at: "2026-12-06T10:00:00.000Z" }],
      financeReconciliations: [{ id: "evidence-rec-1", startDate: "2026-12-01", endDate: "2026-12-10", version: 1, created: "2026-12-06T10:00:00.000Z", status: "Matched", transactionIds: ["evidence-cash-1"], transactionSnapshot: [{ id: "evidence-cash-1", direction: "Received", amount: 12000, date: "2026-12-05", projectId: "" }] }]
    });
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Reconciliation evidence gaps");
    await expect(page.locator("#panel-reports")).toContainText("No accountable actor or approver");
    await expect(page.locator("#panel-reports")).toContainText("No bank-statement evidence reference");
    await expect(page.locator("#panel-reports")).toContainText("A matched calculation is not bank verification");
  });

  test("duplicate reconciliation identities and invalid date ranges are surfaced and withheld", async ({ page }) => {
    await seedWorkspace(page, {
      cashTransactions: [{ id: "period-invalid-cash", direction: "Paid", amount: 75, date: "2026-12-05" }],
      financeReconciliations: [
        { id: "duplicate-period-id", startDate: "2026-12-01", endDate: "2026-12-05", version: 1, status: "Matched", transactionIds: ["period-invalid-cash"], transactionSnapshot: [{ id: "period-invalid-cash", direction: "Paid", amount: 7500, date: "2026-12-05", projectId: "" }] },
        { id: "duplicate-period-id", startDate: "2026-12-06", endDate: "2026-12-03", version: 1, status: "Matched", transactionIds: [], transactionSnapshot: [] }
      ]
    });
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Invalid reconciliation periods");
    await expect(page.locator("#panel-reports")).toContainText("Duplicate reconciliation identifier");
    await expect(page.locator("#panel-reports")).toContainText("invalid date range");
    await expect(page.locator("#panel-reports")).toContainText("Withheld");
  });

  test("overlapping reconciliation periods withhold compared and uncompared cash summaries", async ({ page }) => {
    await seedWorkspace(page, {
      cashTransactions: [{ id: "period-cash-1", direction: "Received", amount: 300, date: "2026-12-05" }],
      financeReconciliations: [
        { id: "period-a", startDate: "2026-12-01", endDate: "2026-12-10", version: 1, created: "2026-12-11T10:00:00Z", status: "Matched", transactionIds: ["period-cash-1"], transactionSnapshot: [{ id: "period-cash-1", direction: "Received", amount: 30000, date: "2026-12-05", projectId: "" }] },
        { id: "period-b", startDate: "2026-12-08", endDate: "2026-12-15", version: 1, created: "2026-12-16T10:00:00Z", status: "Matched", transactionIds: ["period-cash-1"], transactionSnapshot: [{ id: "period-cash-1", direction: "Received", amount: 30000, date: "2026-12-05", projectId: "" }] }
      ]
    });
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Invalid reconciliation periods");
    await expect(page.locator("#panel-reports")).toContainText("Saved reconciliation periods overlap");
    await expect(page.locator("#panel-reports")).toContainText("Withheld");
  });

  test("malformed cash transaction register withholds finance-derived cash metrics", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "cash-malformed-p1", name: "Malformed cash project", status: "Active" }],
      cashTransactions: "not-an-array"
    });
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Invalid cash ledger records");
    await expect(page.locator("#panel-reports")).toContainText("Cash transaction register is missing or malformed");
    await expect(page.locator("#panel-reports")).toContainText("Withheld");
  });

  test("invalid cash reversal linkage withholds cash-derived Reports totals without changing ledger records", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "cash-audit-p1", name: "Cash audit project", status: "Active" }],
      projectBudgets: [{ id: "cash-audit-budget", projectId: "cash-audit-p1", amount: 5000 }],
      cashTransactions: [
        { id: "cash-audit-original", direction: "Received", amount: 1000, date: "2026-12-01", projectId: "cash-audit-p1", reversedBy: "missing-reversal" },
        { id: "cash-audit-paid", direction: "Paid", amount: 250, date: "2026-12-02", projectId: "cash-audit-p1" }
      ]
    });
    const before = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany);
      return JSON.stringify(c.cashTransactions);
    });
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Invalid cash ledger records");
    await expect(page.locator("#panel-reports")).toContainText("Cash ledger integrity check failed");
    await expect(page.locator("#panel-reports")).toContainText("Withheld");
    const after = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      const c = state.companies.find(x => x.id === state.activeCompany);
      return JSON.stringify(c.cashTransactions);
    });
    expect(after).toBe(before);
  });

  test("a reversal entry cannot itself be reversed; Reports withholds cash figures and preserves the ledger", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "cash-chain-p1", name: "Cash chain project", status: "Active" }],
      cashTransactions: [
        { id: "cash-chain-original", direction: "Paid", amount: 300, date: "2026-12-01", projectId: "cash-chain-p1", reversedBy: "cash-chain-reversal" },
        { id: "cash-chain-reversal", direction: "Received", amount: 300, date: "2026-12-02", projectId: "cash-chain-p1", reversalOf: "cash-chain-original", reversedBy: "cash-chain-second" },
        { id: "cash-chain-second", direction: "Paid", amount: 300, date: "2026-12-03", projectId: "cash-chain-p1", reversalOf: "cash-chain-reversal" }
      ]
    });
    const before = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      return JSON.stringify(state.companies.find(x => x.id === state.activeCompany).cashTransactions);
    });
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Invalid cash ledger records");
    await expect(page.locator("#panel-reports")).toContainText("Withheld");
    const after = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      return JSON.stringify(state.companies.find(x => x.id === state.activeCompany).cashTransactions);
    });
    expect(after).toBe(before);
  });

  test("Reports withholds invoice totals when one cash payment is over-allocated across invoices", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "invoice-overalloc-p1", name: "Invoice over-allocation project", status: "Active" }],
      suppliers: [{ id: "invoice-overalloc-s1", name: "Cement supplier" }],
      supplierInvoices: [
        { id: "invoice-overalloc-a", supplierId: "invoice-overalloc-s1", reference: "INV-OVER-A", invoiceDate: "2026-12-03", amount: 1000 },
        { id: "invoice-overalloc-b", supplierId: "invoice-overalloc-s1", reference: "INV-OVER-B", invoiceDate: "2026-12-03", amount: 1000 }
      ],
      cashTransactions: [{ id: "invoice-overalloc-cash", direction: "Paid", amount: 1000, date: "2026-12-04", counterparty: "Cement supplier" }],
      supplierInvoiceAllocations: [
        { id: "invoice-overalloc-alloc-a", invoiceId: "invoice-overalloc-a", cashTransactionId: "invoice-overalloc-cash", supplierId: "invoice-overalloc-s1", amount: 700 },
        { id: "invoice-overalloc-alloc-b", invoiceId: "invoice-overalloc-b", cashTransactionId: "invoice-overalloc-cash", supplierId: "invoice-overalloc-s1", amount: 700 }
      ]
    });
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Supplier invoice settlement");
    await expect(page.locator("#panel-reports")).toContainText("Withheld");
    await expect(page.locator("#panel-reports")).toContainText("allocations exceed cash transaction");
  });

  test("malformed supplier invoice allocation register is preserved and blocks invoice processing", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "invoice-register-p1", name: "Invoice register project" }],
      supplierInvoiceAllocations: { damaged: true },
      supplierInvoices: []
    });
    await page.getByRole("button", { name: /Supplier Invoices/ }).click();
    await expect(page.locator("#panel-invoices")).toContainText("supplierInvoiceAllocations register is malformed");
    const saved = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem("winnerbuild_demo_v1"));
      return state.companies.find(x => x.id === state.activeCompany).supplierInvoiceAllocations;
    });
    expect(saved).toEqual({ damaged: true });
  });

  test("orphan supplier return invalidates inventory reporting instead of being counted as valid stock flow", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "return-audit-p1", name: "Return audit project" }],
      suppliers: [{ id: "return-audit-s1", name: "Return audit supplier" }],
      inventoryItems: [{ id: "return-audit-i1", name: "Cement", kind: "Material", unit: "bags", reorder: 1 }],
      stockMovements: [{ id: "return-audit-open", itemId: "return-audit-i1", type: "Opening balance", quantity: 20, date: "2026-12-01" }],
      supplierReturns: [{ id: "orphan-return", number: "RET-ORPHAN", receiptId: "missing-receipt", orderId: "missing-order", itemId: "return-audit-i1", supplierId: "return-audit-s1", projectId: "return-audit-p1", quantity: 2, date: "2026-12-02", reason: "Damaged" }]
    });
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Invalid inventory balances");
    await expect(page.locator("#panel-reports")).toContainText("Supplier-return quantity");
    await expect(page.locator("#panel-reports")).toContainText("Accepted replacement quantity");
    await expect(page.locator("#panel-reports")).toContainText("Inventory integrity");
  });

  test("purchase order value excludes draft and cancelled orders but retains issued and completed order history", async ({ page }) => {
    await seedWorkspace(page, {
      projects: [{ id: "report-order-p1", name: "Order lifecycle project", status: "Active" }],
      suppliers: [{ id: "report-order-s1", name: "Demo supplier" }],
      inventoryItems: [{ id: "report-order-i1", name: "Cement", kind: "Material", unit: "bags", reorder: 0 }],
      purchaseOrders: [
        { id: "report-order-draft", number: "PO-DRAFT", projectId: "report-order-p1", supplierId: "report-order-s1", itemId: "report-order-i1", date: "2026-12-01", quantity: 10, received: 0, unitPrice: 100, status: "Draft" },
        { id: "report-order-cancelled", number: "PO-CANCEL", projectId: "report-order-p1", supplierId: "report-order-s1", itemId: "report-order-i1", date: "2026-12-02", quantity: 10, received: 0, unitPrice: 200, status: "Cancelled" },
        { id: "report-order-issued", number: "PO-ISSUED", projectId: "report-order-p1", supplierId: "report-order-s1", itemId: "report-order-i1", date: "2026-12-03", quantity: 2, received: 0, unitPrice: 10, status: "Ordered" },
        { id: "report-order-partial", number: "PO-PARTIAL", projectId: "report-order-p1", supplierId: "report-order-s1", itemId: "report-order-i1", date: "2026-12-04", quantity: 3, received: 1, unitPrice: 10, status: "Partially received" },
        { id: "report-order-received", number: "PO-RECEIVED", projectId: "report-order-p1", supplierId: "report-order-s1", itemId: "report-order-i1", date: "2026-12-05", quantity: 3, received: 3, unitPrice: 10, status: "Received" },
        { id: "report-order-closed", number: "PO-CLOSED", projectId: "report-order-p1", supplierId: "report-order-s1", itemId: "report-order-i1", date: "2026-12-06", quantity: 1, received: 1, unitPrice: 5, status: "Closed" }
      ]
    });
    await page.getByRole("button", { name: /Reports/ }).click();
    await expect(page.locator("#panel-reports")).toContainText("Purchase order value");
    await expect(page.locator("#panel-reports")).toContainText("D55");
    await expect(page.locator("#panel-reports")).toContainText("excludes drafts and cancelled orders");
  });

});
