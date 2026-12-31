/* WinnerBuild v0.3 — project details, edit and delete

function wbRestoreCompanySnapshot(snapshot){const target=company();if(!target||typeof target!=="object")return;Object.keys(target).forEach(key=>delete target[key]);Object.assign(target,snapshot);}
   Add this file beside index.html and include:
   <script src="./winnerbuild-v03-project-management.js"><\/script>
   immediately AFTER the existing application script. */
(function () {
  "use strict";
  let editingProjectId = null;
  let editingOriginalProjectName = "";

  const style = document.createElement("style");
  style.textContent = `
    .project-open{border:1px solid #dbe2ea;background:#f5f7fa;color:#203d5b;border-radius:7px;padding:6px 9px;font-size:11px;font-weight:700}
    .project-actions{display:flex;gap:6px;flex-wrap:wrap}
    .detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .detail-item{padding:10px;background:#f5f7fa;border-radius:9px;min-width:0}
    .detail-item small{display:block;color:#6d7b8b;font-size:10px;margin-bottom:4px}
    .detail-item strong{display:block;overflow-wrap:anywhere;font-size:12px}
    .detail-notes{white-space:pre-wrap;overflow-wrap:anywhere}
    /* High-contrast gold status system: distinct shades retain a consistent brand identity. */
    .status{display:inline-flex;align-items:center;gap:6px;min-width:82px;justify-content:center;padding:6px 11px;border:1px solid #c99a36;border-radius:999px;background:#fff2cf;color:#5b3d08;font-size:11px;font-weight:800;letter-spacing:.15px;line-height:1.2;white-space:nowrap;box-shadow:inset 0 0 0 1px #ffffff80}
    .status::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}
    .status.planning{background:#fff6dc;border-color:#dfbd6b;color:#76520d}
    .status.active{background:#e7b84f;border-color:#bd8620;color:#332100}
    .status.on-hold{background:#f5d58b;border-color:#c28b2a;color:#5c3900}
    .status.completed{background:#d6a84f;border-color:#9f741d;color:#302000}
    .status.archived{background:#eee5d1;border-color:#b8a57e;color:#51452d}
    .detail-status{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border-radius:999px;background:#e7b84f;border:1px solid #bd8620;color:#332100;font-size:12px;font-weight:800}
    .detail-status::before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor}
    .status-history{display:grid;gap:8px;margin-top:8px}.status-history-item{border-left:3px solid #d6a84f;padding:7px 10px;background:#f7f9fb;border-radius:0 8px 8px 0}.status-history-item small{display:block;color:#6d7b8b;font-size:10px}.status-history-item strong{font-size:11px}.status-history-item p{margin:3px 0 0;font-size:11px;overflow-wrap:anywhere}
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
  // Status reason is collected only when an existing project status changes.
  const statusField=document.getElementById("pStatus");
  if(statusField&&!document.getElementById("pStatusReason")){
    const reasonWrap=document.createElement("div");reasonWrap.className="field";
    reasonWrap.innerHTML='<label for="pStatusReason">Reason for status change (required when status changes)</label><textarea id="pStatusReason" maxlength="500" placeholder="Explain why the project is moving to this status"></textarea>';
    statusField.parentElement.insertAdjacentElement("afterend",reasonWrap);
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c =>
      ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function findProject(id) {
    return (company().projects || []).find(p => String(p.id) === String(id));
  }
  function closeDetails() { detailBackdrop.classList.remove("open"); }
  function openDetails(id) {
    const p = findProject(id);
    if (!p) return;
    document.getElementById("projectDetailsTitle").textContent = p.name || "Project details";
    const history=Array.isArray(p.statusHistory)?p.statusHistory:[];
    const historyHtml=history.length?history.slice().reverse().map(item=>
      '<div class="status-history-item"><small>'+esc(item.at?new Date(item.at).toLocaleString():"Date not recorded")+'</small><strong>'+esc(item.from||"Initial")+' → '+esc(item.to||"Unknown")+'</strong><p>'+esc(item.reason||"No reason recorded.")+'</p></div>').join(""):
      '<div class="detail-item"><small>Status history</small><strong>No status changes recorded. Existing status: '+esc(p.status||"Planning")+'</strong></div>';
    const fields = [
      ["Client", p.client || "Not provided"],
      ["Location", p.location || "Not provided"],
      ["Expected start", p.date || "Not set"],
      ["Contract value", money(p.value)],
      ["Status", p.status || "Not set"]
    ];
    const deliveryKeys = {
      milestones: "projectMilestones",
      progress: "projectProgressUpdates",
      delays: "projectDelays",
      risks: "projectRisks",
      recovery: "projectRecoveryActions"
    };
    const delivery = Object.fromEntries(Object.entries(deliveryKeys).map(([label, key]) => [
      label, (Array.isArray(company()[key]) ? company()[key] : []).filter(record =>
        record && String(record.projectId) === String(p.id))
    ]));
    const overdue = delivery.milestones.filter(x =>
      x.status !== "Completed" && x.targetDate && x.targetDate < new Date().toISOString().slice(0, 10));
    const openDelays = delivery.delays.filter(x => x.status !== "Resolved");
    const openRisks = delivery.risks.filter(x => x.status !== "Closed");
    const latestProgress = delivery.progress.slice().sort((a, b) =>
      String(b.date || b.created || "").localeCompare(String(a.date || a.created || ""))).slice(0, 3);
    const linkedOrders = (Array.isArray(company().purchaseOrders) ? company().purchaseOrders : [])
      .filter(record => record && String(record.projectId) === String(p.id));
    const linkedReceipts = (Array.isArray(company().deliveries) ? company().deliveries : [])
      .filter(record => record && String(record.projectId) === String(p.id));
    const linkedMovements = (Array.isArray(company().stockMovements) ? company().stockMovements : [])
      .filter(record => record && String(record.projectId) === String(p.id));
    const inventory = Array.isArray(company().inventoryItems) ? company().inventoryItems : [];
    const suppliers = Array.isArray(company().suppliers) ? company().suppliers : [];
    const itemName = id => (inventory.find(item => String(item.id) === String(id)) || {}).name || "Item unavailable";
    const supplierName = id => (suppliers.find(item => String(item.id) === String(id)) || {}).name || "Supplier unavailable";
    const orderLines = order => Array.isArray(order.lineItems) && order.lineItems.length
      ? order.lineItems : [{ itemId: order.itemId, quantity: order.quantity, unitPrice: order.unitPrice, received: order.received }];
    const orderHtml = linkedOrders.slice().reverse().slice(0, 5).map(order =>
      '<div class="detail-item" style="margin-top:7px"><small>' + esc(order.number || "Purchase order") +
      ' · ' + esc(order.date || "Date not set") + ' · ' + esc(order.status || "Status not set") +
      '</small><strong>' + esc(supplierName(order.supplierId)) + '</strong><div class="detail-notes">' +
      orderLines(order).map(line => esc(itemName(line.itemId)) + ': ' + esc(line.received || 0) +
      ' / ' + esc(line.quantity || 0) + ' received').join(' · ') + '</div></div>'
    ).join("") || '<div class="detail-item" style="margin-top:7px"><small>Purchase orders</small><strong>No project-linked purchase orders.</strong></div>';
    const receiptHtml = linkedReceipts.slice().reverse().slice(0, 5).map(receipt =>
      '<div class="detail-item" style="margin-top:7px"><small>' + esc(receipt.number || "Goods receipt") +
      ' · ' + esc(receipt.date || "Date not set") + ' · ' + esc(receipt.condition || "Condition not recorded") +
      '</small><strong>' + esc(itemName(receipt.itemId)) + ' · Accepted ' + esc(receipt.quantity || 0) +
      (Number(receipt.rejected || 0) > 0 ? ' · Rejected ' + esc(receipt.rejected) : '') +
      '</strong><div class="detail-notes">PO: ' + esc((linkedOrders.find(order => String(order.id) === String(receipt.orderId)) || {}).number || "Order reference unavailable") +
      ' · ' + esc(supplierName(receipt.supplierId)) + '</div></div>'
    ).join("") || '<div class="detail-item" style="margin-top:7px"><small>Goods receipts</small><strong>No project-linked receipts.</strong></div>';
    const deliveryMetric = (label, value) =>
      '<div class="detail-item"><small>' + esc(label) + '</small><strong>' + esc(value) + '</strong></div>';
    const recentHtml = latestProgress.length ? latestProgress.map(x =>
      '<div class="detail-item" style="margin-top:7px"><small>' + esc(x.date || "Date not set") +
      ' · ' + esc(x.stage || "Progress update") + '</small><strong>' + esc(x.percent ?? "—") +
      '% complete</strong><div class="detail-notes">' + esc(x.blockers || x.notes || "No notes recorded.") +
      '</div></div>').join("") : '<div class="detail-item" style="margin-top:7px"><small>Progress history</small><strong>No updates recorded.</strong></div>';
    document.getElementById("projectDetailsBody").innerHTML =
      '<div class="detail-grid">' + fields.map(([label, value]) =>
        '<div class="detail-item"><small>' + esc(label) + '</small>' + (label==="Status"?'<span class="detail-status">'+esc(value)+'</span>':'<strong>'+esc(value)+'</strong>') + '</div>'
      ).join("") + '</div><div class="detail-item" style="margin-top:12px"><small>Project notes</small><div class="detail-notes">' +
      esc(p.notes || "No notes added.") + '</div></div>' +
      '<section style="margin-top:14px"><h3 style="font-size:14px;margin:0 0 8px">Status history</h3><div class="status-history">'+historyHtml+'</div></section>' +
      '<section style="margin-top:14px"><h3 style="font-size:14px;margin:0 0 8px">Delivery snapshot</h3><div class="detail-grid">' +
      deliveryMetric("Milestones", delivery.milestones.length) +
      deliveryMetric("Overdue milestones", overdue.length) +
      deliveryMetric("Progress updates", delivery.progress.length) +
      deliveryMetric("Open delays", openDelays.length) +
      deliveryMetric("Open risks", openRisks.length) +
      deliveryMetric("Recovery actions", delivery.recovery.length) +
      '</div><h4 style="font-size:12px;margin:12px 0 6px">Latest progress</h4>' + recentHtml +
      '</section><section style="margin-top:14px"><h3 style="font-size:14px;margin:0 0 8px">Procurement & goods received</h3><div class="detail-grid">' +
      deliveryMetric("Project purchase orders", linkedOrders.length) +
      deliveryMetric("Goods receipt notes", linkedReceipts.length) +
      deliveryMetric("Linked stock movements", linkedMovements.length) +
      '</div><h4 style="font-size:12px;margin:12px 0 6px">Purchase order trace</h4>' + orderHtml +
      '<h4 style="font-size:12px;margin:12px 0 6px">Goods receipt trace</h4>' + receiptHtml +
      '<div class="detail-notes" style="margin-top:8px">Only records explicitly linked to this project are shown. Accepted receipt quantities are traceable to their purchase order and stock movement; rejected quantities do not increase stock.</div></section>';
    document.getElementById("detailEditButton").dataset.projectId = p.id;
    detailBackdrop.classList.add("open");
  }
  function startEdit(id) {
    const p = findProject(id);
    if (!p) return;
    editingProjectId = String(p.id);
    editingOriginalProjectName = String(p.name || "");
    document.getElementById("modalTitle").textContent = "Edit project";
    document.getElementById("pName").value = p.name || "";
    document.getElementById("pClient").value = p.client || "";
    document.getElementById("pLocation").value = p.location || "";
    document.getElementById("pValue").value = Number(p.value || 0);
    document.getElementById("pDate").value = p.date || "";
    document.getElementById("pStatus").value = p.status || "Planning";
    document.getElementById("pStatusReason").value = "";
    document.getElementById("pNotes").value = p.notes || "";
    closeDetails();
    document.getElementById("projectModal").classList.add("open");
    document.getElementById("pName").focus();
  }
  function archiveProject(id) {
    const matches=(company().projects||[]).filter(x=>x&&String(x.id)===String(id));
    if(matches.length!==1||matches[0].status==="Archived"){alert("Project ID is missing, duplicated or already archived. No changes made.");return;}
    const project=matches[0];
    if(!confirm('Archive "'+project.name+'"? Existing records will be retained; new project work will be blocked.'))return;
    const reason=prompt("Why is this project being archived?");if(reason===null||!reason.trim()){alert("A reason is required. No changes made.");return;}
    const snapshot=JSON.parse(JSON.stringify(company()));
    const previous=project.status||"Planning",at=new Date().toISOString();
    project.statusHistory=Array.isArray(project.statusHistory)?project.statusHistory:[];
    project.statusHistory.push({from:previous,to:"Archived",reason:reason.trim(),at});
    project.statusBeforeArchive=previous;project.archivedAt=at;project.status="Archived";project.statusUpdatedAt=at;
    if(!save()){wbRestoreCompanySnapshot(snapshot);alert("Archive was not saved. Previous data restored.");return;}closeDetails();render();
  }
  function restoreProject(id) {
    const matches=(company().projects||[]).filter(x=>x&&String(x.id)===String(id));
    if(matches.length!==1||matches[0].status!=="Archived"){alert("Archived project could not be identified safely.");return;}
    if(!confirm('Restore "'+matches[0].name+'"? Existing history will remain linked.'))return;
    const reason=prompt("Why is this project being restored?");if(reason===null||!reason.trim()){alert("A reason is required. No changes made.");return;}
    const snapshot=JSON.parse(JSON.stringify(company())),project=matches[0];
    const previous="Archived",restored=["Planning","Active","On hold","Completed"].includes(project.statusBeforeArchive)?project.statusBeforeArchive:"Active",at=new Date().toISOString();
    project.statusHistory=Array.isArray(project.statusHistory)?project.statusHistory:[];
    project.statusHistory.push({from:previous,to:restored,reason:reason.trim(),at});
    project.status=restored;project.statusUpdatedAt=at;
    delete project.statusBeforeArchive;delete project.archivedAt;
    if(!save()){wbRestoreCompanySnapshot(snapshot);alert("Restore was not saved. Previous data restored.");return;}closeDetails();render();
  }
  window.WBProjectLifecycle={
    isArchived:id=>{const m=(company().projects||[]).filter(x=>x&&String(x.id)===String(id));return m.length!==1||m[0].status==="Archived";},
    canStartWork:id=>{const m=(company().projects||[]).filter(x=>x&&String(x.id)===String(id));return m.length===1&&m[0].status!=="Archived";},
    activeProjects:()=>(company().projects||[]).filter(x=>x&&x.status!=="Archived"),
    referenceAudit:id=>{const m=(company().projects||[]).filter(x=>x&&String(x.id)===String(id));return m.length===1?projectReferenceAudit(company(),id,m[0].name):[{key:"projects",count:m.length,possibleByName:0}];},
    runReferenceRegressionTests:projectReferenceRegressionTests
  };
  document.addEventListener("submit",event=>{
    const form=event.target;if(!form||!form.querySelectorAll)return;
    // Existing records may retain links to archived projects; only block new records.
    if(form.dataset&&String(form.dataset.id||"").trim())return;
    const fields=Array.from(form.querySelectorAll("select,input")).filter(el=>/project/i.test((el.id||"")+" "+(el.name||"")));
    for(const field of fields){const id=String(field.value||"");if(id&&window.WBProjectLifecycle.isArchived(id)){event.preventDefault();event.stopImmediatePropagation();alert("This project is archived or its ID is ambiguous. Restore it before creating project-linked records.");return;}}
  },true);

  function projectReferenceAudit(workspace,id,projectName){
    const linked=[];
    const hasReference=(value,seen)=>{
      if(value==null||typeof value!=="object"||seen.has(value))return false;seen.add(value);
      if(Array.isArray(value))return value.some(x=>hasReference(x,seen));
      for(const [key,child] of Object.entries(value)){
        if(key==="projectId"&&child!=null&&String(child)===String(id))return true;
        if(key==="projectIds"&&Array.isArray(child)&&child.some(x=>String(x)===String(id)))return true;
        if(hasReference(child,seen))return true;
      }
      return false;
    };
    const hasName=(value,seen)=>{
      if(value==null||typeof value!=="object"||seen.has(value))return false;seen.add(value);
      if(Array.isArray(value))return value.some(x=>hasName(x,seen));
      if(value.projectName!=null&&String(value.projectName).trim()!==""&&String(value.projectName).trim()===String(projectName||"").trim())return true;
      return Object.values(value).some(x=>hasName(x,seen));
    };
    Object.entries(workspace||{}).filter(([key,value])=>key!=="projects"&&Array.isArray(value)).forEach(([key,records])=>{
      let byId=0,possibleByName=0;
      records.forEach(record=>{if(!record||typeof record!=="object")return;const idMatch=hasReference(record,new WeakSet());if(idMatch)byId++;else if(hasName(record,new WeakSet()))possibleByName++;});
      if(byId||possibleByName)linked.push({key,count:byId,possibleByName});
    });
    return linked;
  }
  function projectReferenceRegressionTests(){
    const cases=[
      ["direct finance project link",projectReferenceAudit({projects:[],customerInvoices:[{projectId:"p1"}]},"p1","House").length===1],
      ["procurement invoice project link",projectReferenceAudit({projects:[],supplierInvoices:[{projectId:"p1"}]},"p1","House").length===1],
      ["workforce project link",projectReferenceAudit({projects:[],attendance:[{projectId:"p1"}]},"p1","House").length===1],
      ["delivery milestone project link",projectReferenceAudit({projects:[],projectMilestones:[{projectId:"p1"}]},"p1","House").length===1],
      ["nested projectIds array",projectReferenceAudit({projects:[],finance:[{references:{projectIds:["p1"]}}]},"p1","House").length===1],
      ["legacy name-only link",projectReferenceAudit({projects:[],finance:[{projectName:"House"}]},"p1","House")[0]?.possibleByName===1],
      ["multiple linked records counted",projectReferenceAudit({projects:[],cashTransactions:[{projectId:"p1"},{nested:{projectId:"p1"}}]},"p1","House")[0]?.count===2],
      ["unrelated record",projectReferenceAudit({projects:[],finance:[{projectId:"p2",projectName:"Other"}]},"p1","House").length===0],
      ["unrelated project name",projectReferenceAudit({projects:[],finance:[{projectName:"Other"}]},"p1","House").length===0]
    ];
    return {passed:cases.filter(x=>x[1]).length,total:cases.length,results:cases.map(([name,passed])=>({name,passed}))};
  }
  function deleteProject(id) {
    const matches=(company().projects||[]).filter(item=>item&&String(item.id)===String(id));
    if(matches.length!==1){
      alert(matches.length>1?"This project ID is duplicated. Deletion is blocked until the duplicate project records are reviewed.":"This project could not be identified safely. No records were changed.");
      return;
    }
    const p=matches[0];
    if(id==null||String(id)===""){
      alert("This project has no stable ID. Deletion is blocked to protect linked history.");
      return;
    }
    const linked=projectReferenceAudit(company(),id,p.name);
    if (linked.length) {
      const summary = linked.map(x => x.key + ": " + x.count + (x.possibleByName ? " possible name-only link(s): " + x.possibleByName : "")).join("\n");
      alert("This project has linked or possibly linked records and cannot be deleted. Name-only matches need review because they do not contain a stable project ID.\n\nLinked records:\n" + summary + "\n\nKeep the project and change its status instead.");
      return;
    }
    if (!confirm('Delete "' + p.name + '"? This cannot be undone in this browser.')) return;
    const projects = company().projects || [];
    company().projects = projects.filter(item => String(item.id) !== String(id));
    if (!save()) { company().projects = projects; return; }
    closeDetails();
    render();
  }

  // Read-only cross-module project relationship reconciliation.
  function projectIntegrity(){
    const c=company(),projects=Array.isArray(c.projects)?c.projects:[],issues=[],byId=new Map(),byName=new Map();
    projects.forEach((p,index)=>{
      if(!p||p.id==null||String(p.id)===""){issues.push("Project row "+(index+1)+" has no stable ID.");return;}
      const id=String(p.id);byId.set(id,(byId.get(id)||0)+1);
      const name=String(p.name||"").trim();
      if(name)byName.set(name,(byName.get(name)||0)+1);
    });
    byId.forEach((count,id)=>{if(count>1)issues.push("Project ID "+id+" appears "+count+" times.");});
    // Inspect every top-level module collection, not only a fixed list. This keeps
    // new finance, payroll, procurement and lifecycle arrays inside the audit.
    Object.entries(c).forEach(([key,rows])=>{
      if(key==="projects"||!Array.isArray(rows))return;
      rows.forEach((record,index)=>{
        if(!record||typeof record!=="object")return;
        const label=key+" record "+(record.id||("#"+(index+1)));
        const hasId=record.projectId!=null&&String(record.projectId)!=="";
        const name=String(record.projectName||"").trim();
        if(!hasId){
          if(name&&byName.has(name)){
            const count=byName.get(name);
            issues.push(label+(count>1?" has an ambiguous project-name-only reference matching "+count+" projects.":" has a project-name-only reference; add a stable project ID after review."));
          }
          return;
        }
        const id=String(record.projectId),matches=projects.filter(p=>p&&String(p.id)===id);
        if(matches.length===0){issues.push(label+" refers to missing project ID "+id+".");return;}
        if(matches.length>1){issues.push(label+" refers to duplicate project ID "+id+".");return;}
        if(name&&name!==String(matches[0].name||"")){
          issues.push(label+" has an outdated project-name snapshot; linked project ID remains valid.");
        }
      });
    });
    return issues;
  }

  window.WBIntegrityRegistry=window.WBIntegrityRegistry||{};window.WBIntegrityRegistry["Projects"]=projectIntegrity;
  function renderProjectIntegrity(){
    const host=document.getElementById("panel-projects");if(!host)return;
    let card=host.querySelector(".project-integrity-panel");
    if(!card){card=document.createElement("div");card.className="card project-integrity-panel";card.style.cssText="margin-top:12px;padding:12px";const tableCard=host.querySelector(".table-wrap")?.closest(".card");if(tableCard)tableCard.insertAdjacentElement("afterend",card);else host.appendChild(card);}
    const issues=projectIntegrity();
    card.innerHTML='<h2>Project relationship integrity</h2><p style="font-size:11px;color:#6d7b8b">Read-only cross-module check of stable project IDs and saved project-name snapshots across estimates, contracts, workforce, procurement, delivery and finance records, including cash entries, obligations, budgets, supplier and customer invoices, asset acquisitions, payment claims and certificates, variations and equipment operating costs. No historical records are changed automatically. Legacy records without a project link are not treated as errors.</p>'+
      (issues.length?'<div style="font-size:11px;line-height:1.6">'+issues.slice(0,10).map(x=>'<div style="padding:6px 0;border-top:1px solid #e5eaf0">'+esc(x)+'</div>').join('')+(issues.length>10?'<p>And '+(issues.length-10)+' more issue(s).</p>':'')+'</div>':'<p style="font-size:11px;color:#39704f">No project relationship issues detected by these checks.</p>');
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
    renderProjectIntegrity();
    tbody.innerHTML = projects.map(p =>
      '<tr><td><strong>' + esc(p.name) + '</strong></td>' +
      '<td>' + esc(p.client || "—") + '</td><td>' + esc(p.location || "—") + '</td>' +
      '<td>' + esc(p.date || "—") + '</td><td>' + esc(money(p.value)) + '</td>' +
      '<td><span class="status ' + esc(String(p.status || "").toLowerCase().replace(" ", "-")) + '">' +
      esc(p.status || "Planning") + '</span></td><td><div class="project-actions">' +
      '<button class="project-open" type="button" data-project-action="open" data-project-id="' + esc(p.id) + '">Open</button>' +
      '<button class="project-open" type="button" data-project-action="edit" data-project-id="' + esc(p.id) + '">Edit</button>' +
      (p.status==="Archived"?
      '<button class="project-open" type="button" data-project-action="restore" data-project-id="' + esc(p.id) + '">Restore</button>':
      '<button class="project-open" type="button" data-project-action="archive" data-project-id="' + esc(p.id) + '">Archive</button>') +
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
    if (action === "archive") archiveProject(id);
    if (action === "restore") restoreProject(id);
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
    const snapshot = JSON.parse(JSON.stringify(company()));
    const p = findProject(editingProjectId);
    if (!p) { editingProjectId = null; return; }
    const previousStatus=p.status||"Planning",nextStatus=document.getElementById("pStatus").value;
    const statusReason=document.getElementById("pStatusReason").value.trim();
    if(nextStatus!==previousStatus&&!statusReason){alert("Enter a reason before changing the project status.");return;}
    p.name = document.getElementById("pName").value.trim();
    if (p.name !== editingOriginalProjectName) {
      Object.entries(company()).forEach(([key,rows])=>{
        if(key==="projects"||!Array.isArray(rows))return;
        rows.forEach(record=>{if(record&&String(record.projectId)===String(p.id)&&Object.prototype.hasOwnProperty.call(record,"projectName"))record.projectName=p.name;});
      });
    }
    p.client = document.getElementById("pClient").value.trim();
    p.location = document.getElementById("pLocation").value.trim();
    p.value = Number(document.getElementById("pValue").value || 0);
    p.date = document.getElementById("pDate").value;
    if(p.status==="Archived"){alert("Use the dedicated Restore action to change an archived project.");wbRestoreCompanySnapshot(snapshot);editingProjectId=null;editingOriginalProjectName="";return;}
    if(nextStatus!==previousStatus){
      const at=new Date().toISOString();p.statusHistory=Array.isArray(p.statusHistory)?p.statusHistory:[];
      p.statusHistory.push({from:previousStatus,to:nextStatus,reason:statusReason,at});p.statusUpdatedAt=at;
    }
    p.status = nextStatus;
    p.notes = document.getElementById("pNotes").value.trim();
    editingProjectId = null;
    editingOriginalProjectName = "";
    if (!save()) { wbRestoreCompanySnapshot(snapshot); editingProjectId = null; editingOriginalProjectName = ""; alert("Project changes were not saved. The previous project and linked records have been restored."); render(); return; }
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
    editingOriginalProjectName = "";
    document.getElementById("modalTitle").textContent = "Create project";
    oldClose();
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