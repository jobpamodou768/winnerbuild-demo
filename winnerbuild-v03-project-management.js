/* WinnerBuild v0.3 — project details, edit and delete
   Add this file beside index.html and include:
   <script src="./winnerbuild-v03-project-management.js"><\/script>
   immediately AFTER the existing application script. */
(function () {
  "use strict";
  let editingProjectId = null;

  const style = document.createElement("style");
  style.textContent = `
    .project-open{border:1px solid #dbe2ea;background:#f5f7fa;color:#203d5b;border-radius:7px;padding:6px 9px;font-size:11px;font-weight:700}
    .project-actions{display:flex;gap:6px;flex-wrap:wrap}
    .detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .detail-item{padding:10px;background:#f5f7fa;border-radius:9px;min-width:0}
    .detail-item small{display:block;color:#6d7b8b;font-size:10px;margin-bottom:4px}
    .detail-item strong{display:block;overflow-wrap:anywhere;font-size:12px}
    .detail-notes{white-space:pre-wrap;overflow-wrap:anywhere}
    .status.on-hold{background:#fff0ed;color:#a34b38}
    @media(max-width:760px){.detail-grid{grid-template-columns:1fr 1fr}.project-actions{min-width:105px}}
  `;
  document.head.appendChild(style);

  const detailBackdrop = document.createElement("div");
  detailBackdrop.className = "modal-backdrop";
  detailBackdrop.id = "projectDetailsModal";
  detailBackdrop.setAttribute("role", "dialog");
  detailBackdrop.setAttribute("aria-modal", "true");
  detailBackdrop.innerHTML = `
    <div class="modal">
      <div class="modal-head"><h2 id="projectDetailsTitle">Project details</h2>
      <button class="close" type="button" id="closeProjectDetails" aria-label="Close">×</button></div>
      <div id="projectDetailsBody"></div>
      <div class="form-actions">
        <button class="btn secondary" type="button" id="detailCloseButton">Close</button>
        <button class="btn primary" type="button" id="detailEditButton">Edit project</button>
      </div>
    </div>`;
  document.body.appendChild(detailBackdrop);

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c =>
      ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function findProject(id) {
    const matches = (company().projects || []).filter(p => String(p.id) === String(id));
    return matches.length === 1 ? matches[0] : null;
  }
  function closeDetails() { detailBackdrop.classList.remove("open"); }
  function openDetails(id) {
    const p = findProject(id);
    if (!p) return;
    document.getElementById("projectDetailsTitle").textContent = p.name || "Project details";
    const fields = [
      ["Client", p.client || "Not provided"],
      ["Location", p.location || "Not provided"],
      ["Expected start", p.date || "Not set"],
      ["Contract value", money(p.value)],
      ["Status", p.status || "Not set"]
    ];
    document.getElementById("projectDetailsBody").innerHTML =
      '<div class="detail-grid">' + fields.map(([label, value]) =>
        '<div class="detail-item"><small>' + esc(label) + '</small><strong>' + esc(value) + '</strong></div>'
      ).join("") + '</div><div class="detail-item" style="margin-top:12px"><small>Project notes</small><div class="detail-notes">' +
      esc(p.notes || "No notes added.") + '</div></div>' +
      (Array.isArray(company().projectCloseouts) ? company().projectCloseouts.filter(x=>x&&String(x.projectId)===String(p.id)).map(x=>
        '<div class="detail-item" style="margin-top:12px"><small>Recorded project closeout</small><strong>'+esc(x.id)+'</strong><div class="detail-notes">Decision: '+esc(x.decision)+' · Recorded: '+esc(x.recordedAt)+' · Outstanding issues at check: '+esc(x.outstandingIssues)+'</div><small>'+esc(x.limitation)+'</small></div>'
      ).join("") : "");
    document.getElementById("detailEditButton").dataset.projectId = p.id;
    detailBackdrop.classList.add("open");
  }
  function startEdit(id) {
    const p = findProject(id);
    if (!p) return;
    editingProjectId = String(p.id);
    document.getElementById("modalTitle").textContent = "Edit project";
    document.getElementById("pName").value = p.name || "";
    document.getElementById("pClient").value = p.client || "";
    document.getElementById("pLocation").value = p.location || "";
    document.getElementById("pValue").value = Number(p.value || 0);
    document.getElementById("pDate").value = p.date || "";
    document.getElementById("pStatus").value = p.status || "Planning";
    document.getElementById("pNotes").value = p.notes || "";
    closeDetails();
    document.getElementById("projectModal").classList.add("open");
    document.getElementById("pName").focus();
  }
  function linkedProjectReferences(id) {
    const c = company();
    const found = [];
    const seen = new WeakSet();
    function scan(value, path) {
      if (!value || typeof value !== "object" || seen.has(value)) return;
      seen.add(value);
      if (Array.isArray(value)) {
        value.forEach((item, index) => scan(item, path + "[" + index + "]"));
        return;
      }
      Object.keys(value).forEach(key => {
        const child = value[key];
        if ((key === "projectId" || key === "sourceProjectId") && String(child) === String(id)) {
          found.push(path);
          return;
        }
        scan(child, path ? path + "." + key : key);
      });
    }
    Object.keys(c).forEach(key => {
      // The owning project record is not a dependent reference.
      if (key !== "projects") scan(c[key], key);
    });
    return [...new Set(found)];
  }

  function projectClosureIssues(id) {
    const ws=company(),issues=[];
    const rows=(key)=>{const value=ws[key];if(value===undefined||value===null)return [];if(!Array.isArray(value)){issues.push(key+" register is invalid; reconcile it before closing the project.");return [];}return value;};
    const linked=(key)=>rows(key).filter(x=>x&&String(x.projectId||x.sourceProjectId||"")===String(id));
    const unique=(key,items)=>{if(items.some(x=>!x.id)||new Set(items.map(x=>x.id)).size!==items.length)issues.push(key+" contains missing or duplicate record IDs.");};
    const milestones=linked("projectMilestones");unique("Project milestones",milestones);
    milestones.forEach(m=>{const updates=Array.isArray(m.updates)?m.updates:[];const latest=updates.slice().sort((a,b)=>String(a.date||"").localeCompare(String(b.date||""))).slice(-1)[0];if(!latest||!Number.isFinite(Number(latest.percent))||Number(latest.percent)<100)issues.push("Milestone "+(m.title||m.id)+" is not recorded as 100% complete.");});
    const risks=linked("projectRisks");unique("Risks",risks);risks.filter(x=>!["Closed","Resolved"].includes(x.status)).forEach(x=>issues.push("Risk remains open: "+(x.title||x.id)+"."));
    const delays=linked("projectDelays");unique("Delay events",delays);delays.filter(x=>x.status!=="Closed").forEach(x=>issues.push("Delay event remains open: "+(x.cause||x.id)+"."));
    const variations=linked("projectVariations");unique("Variations",variations);variations.filter(x=>["Draft","Submitted"].includes(x.status)).forEach(x=>issues.push("Variation awaits a decision: "+(x.title||x.id)+"."));
    const recoveries=linked("recoveryPlans");unique("Recovery plans",recoveries);recoveries.filter(x=>!["Completed","Closed","Cancelled"].includes(x.status)).forEach(x=>issues.push("Recovery plan is not closed: "+(x.title||x.id)+"."));
    const orders=linked("purchaseOrders");unique("Purchase orders",orders);orders.filter(x=>!["Cancelled","Closed","Received"].includes(x.status)).forEach(x=>issues.push("Purchase order remains unfulfilled: "+(x.number||x.id)+"."));
    const allocations=linked("assetAllocations");unique("Equipment allocations",allocations);allocations.filter(x=>!x.returned).forEach(x=>issues.push("Equipment remains allocated: "+(x.id||"unknown allocation")+"."));
    const contracts=linked("contracts");unique("Contracts",contracts);contracts.filter(x=>["Signed","Active"].includes(x.status)).forEach(x=>issues.push("Contract still has an active contractual status: "+(x.title||x.id)+"."));
    const obligations=linked("financeObligations");unique("Finance obligations",obligations);obligations.filter(x=>x.status==="Open").forEach(x=>issues.push("Open finance obligation remains: "+(x.title||x.id)+" ("+x.kind+")."));
    const invoices=linked("supplierInvoices");unique("Supplier invoices",invoices);
    const invoiceAllocations=rows("supplierInvoiceAllocations"),credits=rows("supplierCreditNotes"),cash=rows("cashTransactions");unique("Supplier invoice allocations",invoiceAllocations);unique("Supplier credit notes",credits);unique("Cash transactions",cash);
    const returns=linked("supplierReturns");unique("Supplier returns",returns);
    const replacements=rows("supplierReplacements");unique("Supplier replacements",replacements);
    returns.forEach(r=>{
      const po=rows("purchaseOrders").filter(o=>o&&o.id===r.orderId);
      const qty=Number(r.quantity),price=po.length===1?Number(po[0].unitPrice):NaN;
      if(po.length!==1||!Number.isFinite(qty)||qty<=0||!Number.isFinite(price)||price<=0){issues.push("Supplier return "+(r.number||r.id)+" has an invalid purchase-order or value reference.");return;}
      const accepted=replacements.filter(x=>x&&x.supplierReturnId===r.id).reduce((n,x)=>n+Number(x.acceptedQuantity??x.quantity??0),0);
      const credited=credits.filter(x=>x&&x.supplierReturnId===r.id&&(!x.approvalStatus||x.approvalStatus==="Approved")).reduce((n,x)=>n+Math.round(Number(x.amount||0)*100),0);
      const value=Math.round(qty*price*100),resolved=Math.round(accepted*price*100)+credited;
      if(!Number.isFinite(accepted)||!Number.isFinite(credited)||resolved+1<value)issues.push("Supplier return remains unresolved: "+(r.number||r.id)+" (replacement or approved credit still outstanding).");
    });
    invoices.forEach(inv=>{
      if(credits.some(x=>x&&x.invoiceId===inv.id&&x.approvalStatus==="Pending"))issues.push("Supplier invoice "+(inv.reference||inv.id)+" has a pending supplier credit note.");
      const invPayments=invoiceAllocations.filter(a=>a&&a.invoiceId===inv.id);
      let paid=0,invalidPayment=false;
      invPayments.forEach(a=>{const tx=cash.filter(x=>x&&x.id===a.cashTransactionId);if(tx.length!==1||tx[0].direction!=="Paid"||tx[0].reversalOf||tx[0].reversedBy||!Number.isFinite(Number(a.amount))||Number(a.amount)<=0){invalidPayment=true;return;}paid+=Math.round(Number(a.amount)*100);});
      const approvedCredits=credits.filter(x=>x&&x.invoiceId===inv.id&&(!x.approvalStatus||x.approvalStatus==="Approved")).reduce((n,x)=>n+Math.round(Number(x.amount||0)*100),0);
      const total=Math.round(Number(inv.amount)*100);
      if(invalidPayment||!Number.isFinite(total)||total<=0||!Number.isFinite(approvedCredits)||paid+approvedCredits>total){issues.push("Supplier invoice "+(inv.reference||inv.id)+" has invalid or unreconciled payment/credit links.");return;}
      if(total-paid-approvedCredits>0)issues.push("Supplier invoice remains unpaid: "+(inv.reference||inv.id)+" (balance "+((total-paid-approvedCredits)/100).toFixed(2)+" GMD).");
    });
    const projectOrders=linked("purchaseOrders");
    projectOrders.filter(o=>o.status==="Received"||o.status==="Closed").forEach(o=>{
      const orderDeliveries=rows("deliveries").filter(d=>d&&d.orderId===o.id);
      const accepted=orderDeliveries.reduce((n,d)=>n+Number(d.acceptedQuantity??d.quantity??0),0);
      const received=Number(o.received||0),expected=Math.round(accepted*Number(o.unitPrice)*100);
      const invoiced=Math.round(invoices.filter(i=>i.orderId===o.id).reduce((n,i)=>n+Number(i.amount||0),0)*100);
      if(!Number.isFinite(accepted)||!Number.isFinite(received)||Math.abs(accepted-received)>0.000001||(o.status==="Received"&&Math.abs(received-Number(o.quantity))>0.000001))issues.push("Purchase order "+(o.number||o.id)+" does not reconcile with its accepted delivery quantities.");
      if(!Number.isFinite(expected)||!Number.isFinite(invoiced)||invoiced+1<expected)issues.push("Purchase order "+(o.number||o.id)+" has accepted deliveries not fully matched to supplier invoices.");
    });
    const assignments=linked("assignments");unique("Workforce assignments",assignments);assignments.filter(x=>x.status==="Active").forEach(x=>issues.push("Workforce assignment remains active: "+(x.role||x.id)+"."));
    const workers=new Set(assignments.filter(x=>x.status==="Active").map(x=>String(x.workerId||"")).filter(Boolean));
    if(workers.size){const pay=rows("payRecords");unique("Workforce pay records",pay);pay.filter(x=>workers.has(String(x.workerId||""))&&x.kind==="Amount due"&&x.status!=="Paid").forEach(x=>issues.push("Unpaid or unconfirmed worker amount due exists for an active project assignee ("+(x.date||"date not recorded")+")."));}
    return [...new Set(issues)];
  }
  function projectCloseoutEvidence(id) {
    const ws=company(), keys=["projectMilestones","projectRisks","projectDelays","projectVariations","recoveryPlans","purchaseOrders","assetAllocations","contracts","financeObligations","supplierInvoices","supplierReturns","assignments"];
    const registers={};
    keys.forEach(key=>{const value=ws[key];registers[key]=Array.isArray(value)?value.filter(x=>x&&String(x.projectId||x.sourceProjectId||"")===String(id)).map(x=>({id:String(x.id||""),status:String(x.status||"Not recorded"),revision:x.revision==null?null:String(x.revision)})):null;});
    const matches=(ws.projects||[]).filter(x=>x&&String(x.id)===String(id));
    return {projectId:String(id),project:matches.length===1?{name:String(matches[0].name||""),client:String(matches[0].client||""),location:String(matches[0].location||""),contractValue:Number(matches[0].value||0)}:null,registers};
  }
  function appendProjectCloseout(id) {
    const ws=company();
    if(ws.projectCloseouts!==undefined&&!Array.isArray(ws.projectCloseouts))return {ok:false,reason:"Project closeout evidence register is invalid; no completion record was written."};
    const records=Array.isArray(ws.projectCloseouts)?ws.projectCloseouts:[];
    if(records.some(x=>!x||!x.id)||new Set(records.map(x=>x.id)).size!==records.length)return {ok:false,reason:"Project closeout evidence contains missing or duplicate IDs; reconcile it before completing this project."};
    const evidence=projectCloseoutEvidence(id);
    if(!evidence.project)return {ok:false,reason:"The project identity could not be captured uniquely; no completion record was written."};
    const recordId="closeout-"+Date.now();
    if(records.some(x=>String(x.id)===recordId))return {ok:false,reason:"A closeout record ID collision was detected; no completion record was written."};
    records.push({id:recordId,projectId:String(id),decision:"Completed",recordedAt:new Date().toISOString(),checkType:"Local cross-module closeout dependency check",outstandingIssues:0,evidence,limitation:"Browser-local demonstration record; not a signed approval, statutory closeout, financial clearance certificate or immutable server audit event."});
    ws.projectCloseouts=records;
    return {ok:true,record:records[records.length-1]};
  }

  function deleteProject(id) {
    const matches = (company().projects || []).filter(item => String(item.id) === String(id));
    if (matches.length !== 1) {
      alert("Project deletion is blocked because its project record is missing or duplicated. Reconcile the project register first.");
      return;
    }
    const p = matches[0];
    const references = linkedProjectReferences(id);
    if (references.length) {
      const modules = [...new Set(references.map(path => path.split(".")[0].split("[")[0]))];
      alert("This project still has " + references.length + " linked record reference(s) in: " +
        modules.join(", ") + ". Reassign or formally close those records in their owning modules before deleting the project. No records were changed.");
      return;
    }
    if (!confirm('Delete "' + p.name + '"? This cannot be undone in this browser.')) return;
    company().projects = (company().projects || []).filter(item => String(item.id) !== String(id));
    save();
    closeDetails();
    render();
  }

  // Replace the project table renderer while preserving its existing search.
  window.renderProjects = function () {
    const search = (document.getElementById("projectSearch")?.value || "").toLowerCase();
    const projects = (company().projects || []).filter(p =>
      [p.name, p.client, p.location].join(" ").toLowerCase().includes(search));
    const total = document.getElementById("projectTotal");
    if (total) total.textContent = projects.length + " records";
    const tbody = document.getElementById("allProjects");
    if (!tbody) return;
    tbody.innerHTML = projects.map(p =>
      '<tr><td><strong>' + esc(p.name) + '</strong></td>' +
      '<td>' + esc(p.client || "—") + '</td><td>' + esc(p.location || "—") + '</td>' +
      '<td>' + esc(p.date || "—") + '</td><td>' + esc(money(p.value)) + '</td>' +
      '<td><span class="status ' + esc(String(p.status || "").toLowerCase().replace(" ", "-")) + '">' +
      esc(p.status || "Planning") + '</span></td><td><div class="project-actions">' +
      '<button class="project-open" type="button" data-project-action="open" data-project-id="' + esc(p.id) + '">Open</button>' +
      '<button class="project-open" type="button" data-project-action="edit" data-project-id="' + esc(p.id) + '">Edit</button>' +
      '<button class="project-open" type="button" data-project-action="delete" data-project-id="' + esc(p.id) + '">Delete</button>' +
      '</div></td></tr>'
    ).join("") || '<tr><td colspan="7" class="empty">No matching projects.</td></tr>';
    const table = tbody.closest("table");
    if (table && table.tHead && table.tHead.rows[0].cells.length === 6) {
      const th = document.createElement("th");
      th.textContent = "ACTIONS";
      table.tHead.rows[0].appendChild(th);
    }
  };

  function actionFromEvent(event) {
    const button = event.target.closest("[data-project-action]");
    if (!button) return;
    const id = button.dataset.projectId;
    const action = button.dataset.projectAction;
    if (action === "open") openDetails(id);
    if (action === "edit") startEdit(id);
    if (action === "delete") deleteProject(id);
  }
  document.getElementById("allProjects").addEventListener("click", actionFromEvent);

  // Make recent dashboard project names open the same detail view.
  const recent = document.getElementById("recentProjects");
  recent.addEventListener("click", event => {
    const row = event.target.closest("tr");
    if (!row) return;
    const rowProjectId = row.dataset.projectId;
    if (rowProjectId) {
      openDetails(rowProjectId);
      return;
    }
    const name = row.querySelector("td strong")?.textContent;
    const p = (company().projects || []).slice().reverse().find(item => item.name === name);
    if (p) openDetails(p.id);
  });
  const originalRender = window.render;
  window.render = function () {
    originalRender();
    const rows = document.querySelectorAll("#recentProjects tr");
    rows.forEach(row => {
      const name = row.querySelector("td strong")?.textContent;
      const p = (company().projects || []).slice().reverse().find(item => item.name === name);
      if (p) row.dataset.projectId = p.id;
    });
  };

  // Capture edit submissions before the original create-project handler.
  document.getElementById("projectForm").addEventListener("submit", event => {
    if (!editingProjectId) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const p = findProject(editingProjectId);
    if (!p) { editingProjectId = null; return; }
    p.name = document.getElementById("pName").value.trim();
    p.client = document.getElementById("pClient").value.trim();
    p.location = document.getElementById("pLocation").value.trim();
    p.value = Number(document.getElementById("pValue").value || 0);
    p.date = document.getElementById("pDate").value;
    const nextStatus = document.getElementById("pStatus").value;
    if (nextStatus === "Completed" && p.status !== "Completed") {
      const issues = projectClosureIssues(p.id);
      if (issues.length) {
        alert("Project closeout is blocked. Resolve or formally review these items first:\n\n" + issues.slice(0,12).map((x,i)=>(i+1)+". "+x).join("\n") + (issues.length>12?"\n…and "+(issues.length-12)+" more item(s).":"") + "\n\nThis local check does not verify supplier invoices, client receipts or all financial settlement records.");
        return;
      }
    }
    if (nextStatus === "Completed" && p.status !== "Completed") {
      const savedCloseout=appendProjectCloseout(p.id);
      if(!savedCloseout.ok){alert(savedCloseout.reason);return;}
    }
    p.status = nextStatus;
    p.notes = document.getElementById("pNotes").value.trim();
    editingProjectId = null;
    save();
    event.target.reset();
    document.getElementById("modalTitle").textContent = "Create project";
    closeProjectModal();
    render();
    showPanel("projects");
  }, true);

  // Ensure closing or cancelling an edit does not leave edit mode active.
  const oldClose = window.closeProjectModal;
  window.closeProjectModal = function () {
    editingProjectId = null;
    document.getElementById("modalTitle").textContent = "Create project";
    oldClose();
  };

  // A new-project action must never reopen the last project's edit values.
  const oldOpen = window.openProjectModal;
  window.openProjectModal = function () {
    editingProjectId = null;
    document.getElementById("projectForm").reset();
    document.getElementById("modalTitle").textContent = "Create project";
    oldOpen();
  };

  document.getElementById("closeProjectDetails").addEventListener("click", closeDetails);
  document.getElementById("detailCloseButton").addEventListener("click", closeDetails);
  document.getElementById("detailEditButton").addEventListener("click", event =>
    startEdit(event.currentTarget.dataset.projectId));
  detailBackdrop.addEventListener("click", event => {
    if (event.target === detailBackdrop) closeDetails();
  });

  // Make recent rows visibly interactive and refresh both lists after every render.
  const baseRender = window.render;
  window.render = function () {
    baseRender();
    document.querySelectorAll("#recentProjects tr").forEach(row => {
      if (row.dataset.projectId) row.style.cursor = "pointer";
    });
  };
  window.render();
})();