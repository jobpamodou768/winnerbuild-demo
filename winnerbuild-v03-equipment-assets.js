/* WinnerBuild equipment asset register and lifecycle — local demonstration only. */
(function(){
"use strict";
const panel=document.getElementById("panel-procurement");if(!panel)return;
const $=id=>document.getElementById(id);
const c=()=>company();
const arr=k=>{if(!Array.isArray(c()[k]))c()[k]=[];return c()[k];};
const assets=()=>arr("equipmentAssets"),events=()=>arr("equipmentAssetEvents"),financialEvents=()=>arr("equipmentAssetFinancialEvents"),receipts=()=>arr("deliveries"),orders=()=>arr("purchaseOrders"),items=()=>arr("inventoryItems"),invoices=()=>arr("supplierInvoices"),cashTransactions=()=>arr("cashTransactions"),invoiceAllocations=()=>arr("supplierInvoiceAllocations");
const uid=()=> "ast-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8);
const esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const validDate=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s||"")))return false;const d=new Date(s+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;};
const item=id=>items().find(x=>x.id===id),order=id=>orders().find(x=>x.id===id),receipt=id=>receipts().find(x=>x.id===id);
const money=n=>"D"+Number(n||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const allUnique=(rows,key)=>{const seen=new Set();return rows.every(x=>{const v=String(x[key]||"").trim().toLowerCase();if(!v||seen.has(v))return false;seen.add(v);return true;});};
const cents=n=>Math.round(Number(n)*100);
const invoiceCostAllocated=id=>assets().filter(a=>a.invoiceId===id&&Number.isFinite(Number(a.acquisitionCost))).reduce((n,a)=>n+cents(a.acquisitionCost),0);
const cashTransaction=id=>cashTransactions().find(x=>x.id===id);
const cashState=c=>{if(!c||!validDate(c.date)||!window.WBFinanceIntegrity.validCentsAmount(c.amount))return "invalid";if(c.reversalOf){const original=cashTransaction(c.reversalOf);return original&&original.reversedBy===c.id&&original.direction!==c.direction&&cents(original.amount)===cents(c.amount)&&validDate(c.date)&&c.date>=original.date?"reversal":"invalid";}if(!c.reversedBy)return "active";const r=cashTransaction(c.reversedBy);return r&&r.reversalOf===c.id&&r.direction!==c.direction&&cents(r.amount)===cents(c.amount)&&validDate(r.date)&&r.date>=c.date?"reversed":"invalid";};
const cashAllocatedTotal=id=>{const rows=[...invoiceAllocations().filter(x=>x.cashTransactionId===id),...financialEvents().filter(x=>x.cashTransactionId===id)];if(rows.some(x=>!window.WBFinanceIntegrity.validCentsAmount(x.amount)))return Infinity;return rows.reduce((n,x)=>n+cents(x.amount),0);};
const cashCommitted=id=>{const cash=cashTransaction(id);if(cashState(cash)==="reversed"||cashState(cash)==="reversal")return 0;if(cashState(cash)!=="active")return Infinity;return cashAllocatedTotal(id);};
const financeDirections={"Maintenance cost":"Paid","Repair cost":"Paid","Rental expense":"Paid","Operating cost":"Paid","Rental income":"Received","Disposal proceeds":"Received"};
let active=false;
function addTab(){
 const tabs=panel.querySelector(".pr-tabs");if(!tabs||tabs.querySelector('[data-pr-tab="asset-register"]'))return;
 const b=document.createElement("button");b.type="button";b.dataset.prTab="asset-register";b.textContent="Individual Asset Register";tabs.appendChild(b);
}
function validAssetData(){
 const cashIssues=window.WBFinanceIntegrity.validateCash(cashTransactions());if(cashIssues.length)return "Cash reversal history is invalid: "+cashIssues[0];
 const ids=new Set(),tags=[],serials=[],unitsByReceipt=new Map();
 for(const a of assets()){
  const r=receipt(a.receiptId),o=r&&order(r.orderId),it=item(a.itemId),linkedInvoices=a.invoiceId?invoices().filter(i=>i.id===a.invoiceId&&i.orderId===a.orderId&&i.supplierId===o?.supplierId&&i.itemId===o?.itemId):[];
  if(!a.id||ids.has(a.id)||assets().filter(x=>x.id===a.id).length!==1||!a.tag||!r||receipts().filter(x=>x.id===a.receiptId).length!==1||!o||orders().filter(x=>x.id===o.id).length!==1||!it||it.kind!=="Equipment"||r.itemId!==a.itemId||r.orderId!==a.orderId||o.itemId!==a.itemId||String(r.projectId||"")!==String(o.projectId||"")||r.supplierId!==o.supplierId||r.condition!=="Accepted"||Number(r.acceptedQuantity??r.quantity)<=0||!validDate(r.date)||!validDate(a.registeredDate)||a.registeredDate<r.date||!["Owned","Leased","Client-owned"].includes(a.ownership)||!["New","Good","Fair","Needs repair","Out of service"].includes(a.condition)||!String(a.location||"").trim()||!["Active","Under maintenance","Rented out","Returned","Disposed"].includes(a.status)||a.acquisitionCost!==null&&a.acquisitionCost!==undefined&&(!window.WBFinanceIntegrity.validCentsAmount(a.acquisitionCost,true))||a.invoiceId&&(linkedInvoices.length!==1||a.ownership!=="Owned"||a.acquisitionCost===null||a.acquisitionCost===undefined)||Number(a.acquisitionCost)>0&&(!a.invoiceId||a.ownership!=="Owned"))return "An existing asset record has an invalid ID, tag, equipment item, accepted receipt, supplier, registration date, ownership, condition, location, status or invoice-linked acquisition cost.";
  ids.add(a.id);tags.push(a.tag);if(a.serial)serials.push(a.serial);unitsByReceipt.set(a.receiptId,(unitsByReceipt.get(a.receiptId)||0)+1);
 }
 for(const [receiptId,count] of unitsByReceipt){const r=receipt(receiptId),accepted=Number(r?.acceptedQuantity??r?.quantity);if(!Number.isFinite(accepted)||count>Math.floor(accepted))return "Registered equipment units exceed the accepted quantity on their original delivery receipt. Reconcile the asset register before continuing.";}
 if(!allUnique(assets(),"tag")||assets().some(a=>a.serial)&&new Set(serials.map(x=>x.toLowerCase())).size!==serials.length)return "Duplicate asset tags or serial numbers exist. Reconcile the register before continuing.";
 for(const i of invoices())if(invoiceCostAllocated(i.id)>cents(i.amount))return "Allocated asset acquisition cost exceeds its linked supplier invoice. Reconcile the asset costs before continuing.";
 const financeIds=new Set();
 for(const x of financialEvents()){
  const a=assets().find(y=>y.id===x.assetId),cash=cashTransaction(x.cashTransactionId),direction=financeDirections[x.type];
  if(!x.id||financeIds.has(x.id)||financialEvents().filter(y=>y.id===x.id).length!==1||!a||!cash||!direction||cash.direction!==direction||cashState(cash)==="invalid"||x.date!==cash.date||!validDate(x.date)||x.date<a.registeredDate||!window.WBFinanceIntegrity.validCentsAmount(x.amount)||cents(x.amount)>cents(cash.amount)||!String(x.details||"").trim()||x.type==="Rental income"&&a.ownership!=="Owned"||x.type==="Rental expense"&&a.ownership==="Owned"||x.type==="Disposal proceeds"&&a.ownership!=="Owned")return "An equipment financial record has an invalid asset, ownership, cash transaction, direction, date, amount or details.";
  financeIds.add(x.id);
 }
 for(const cash of cashTransactions())if(cashAllocatedTotal(cash.id)>cents(cash.amount))return "An existing cash transaction is over-allocated across supplier invoices and equipment costs. Reconcile it before continuing.";
 const eventIds=new Set(),lastEventDate=new Map();
 for(const e of events()){
  const a=assets().find(x=>x.id===e.assetId),prior=lastEventDate.get(e.assetId)||a?.registeredDate;
  if(!e.id||eventIds.has(e.id)||!a||!validDate(e.date)||e.date<a.registeredDate||prior&&e.date<prior||!["Transfer","Maintenance","Repair","Maintenance completed","Repair completed","Return","Rental","Disposal","Condition update"].includes(e.type)||!String(e.details||"").trim())return "An existing asset event has a missing asset, duplicate ID, date before registration or earlier event, invalid event type or details.";
  eventIds.add(e.id);lastEventDate.set(e.assetId,e.date);
 }
 for(const a of assets()){
  const history=events().filter(x=>x.assetId===a.id),registrations=history.filter(e=>e.type==="Condition update"&&String(e.details||"").startsWith("Asset registered from accepted delivery receipt ")),registration=registrations[0];
  const legacyInitialCondition=registration&&String(registration.details||"").match(/initial condition (New|Good|Fair|Needs repair|Out of service)\./)?.[1];
  if(a.created&&(registrations.length!==1||history[0]!==registration||registration.date!==a.registeredDate||!(registration.condition||legacyInitialCondition)))return "A newly registered asset must have exactly one valid registration event as the first entry in its history. Reconcile the asset event history before continuing.";
  const initialCondition=registration?.condition||legacyInitialCondition||a.condition;
  const conditionEvents=history.filter(e=>e.condition);
  if(conditionEvents.length&&a.condition!==conditionEvents[conditionEvents.length-1].condition)return "An asset's saved condition does not match its latest condition event. Reconcile the asset event history before continuing.";
  let replayStatus=initialCondition==="Out of service"?"Under maintenance":"Active";
  for(const e of history){
   if(e.condition&&![ "New","Good","Fair","Needs repair","Out of service" ].includes(e.condition))return "An asset event contains an invalid condition value. Reconcile the event history before continuing.";
   const allowed=(e.type==="Transfer"||e.type==="Maintenance"||e.type==="Repair")?replayStatus==="Active":(e.type==="Maintenance completed"||e.type==="Repair completed")?replayStatus==="Under maintenance":e.type==="Rental"?a.ownership==="Owned"&&replayStatus==="Active":e.type==="Return"?(a.ownership==="Owned"?replayStatus==="Rented out":["Active","Under maintenance"].includes(replayStatus)):e.type==="Disposal"?a.ownership==="Owned"&&["Active","Under maintenance"].includes(replayStatus):e.type==="Condition update";
   if(!allowed)return "An asset event history contains a lifecycle transition that was not permitted for its ownership or previous status. Reconcile the event history before continuing.";
   if(e.type==="Maintenance"||e.type==="Repair")replayStatus="Under maintenance";
   if(e.type==="Maintenance completed"||e.type==="Repair completed")replayStatus="Active";
   if(e.type==="Rental")replayStatus="Rented out";
   if(e.type==="Return")replayStatus=a.ownership==="Owned"?"Active":"Returned";
   if(e.type==="Disposal")replayStatus="Disposed";
  }
  if(a.status!==replayStatus)return "An asset's saved status does not match its validated lifecycle event history. Reconcile the asset event history before continuing.";
 }
 return "";
}
function receiptOptions(){
 return receipts().filter(r=>{const o=order(r.orderId),it=item(r.itemId);return r.condition==="Accepted"&&Number(r.acceptedQuantity??r.quantity)>0&&o&&it&&it.kind==="Equipment";}).map(r=>{
  const n=assets().filter(a=>a.receiptId===r.id).length,accepted=Number(r.acceptedQuantity??r.quantity);
  return {r,o,n,remaining:Math.floor(accepted)-n,it:item(r.itemId)};
 }).filter(x=>x.remaining>0);
}
function invoiceOptions(poId){
 const o=order(poId);return invoices().filter(i=>i.orderId===poId&&o&&i.supplierId===o.supplierId&&i.itemId===o.itemId).map(i=>'<option value="'+esc(i.id)+'">'+esc(i.reference)+' · '+money(i.amount)+'</option>').join("");
}
function assetRows(){
 if(!assets().length)return '<p class="pr-empty">No individual equipment assets registered yet.</p>';
 return assets().slice().reverse().map(a=>'<article class="pr-item"><h3>'+esc(a.tag)+' · '+esc(item(a.itemId)?.name||"Equipment unavailable")+'</h3><div class="pr-meta">Serial: '+esc(a.serial||"Not recorded")+' · '+esc(a.ownership)+' · '+esc(a.condition)+'<br>Status: <strong>'+esc(a.status)+'</strong> · Location: '+esc(a.location)+' · Custodian: '+esc(a.custodian||"Not assigned")+'<br>Receipt: '+esc(receipt(a.receiptId)?.number||"Unavailable")+' · PO: '+esc(order(a.orderId)?.number||"Unavailable")+' · Invoice: '+esc(invoices().find(i=>i.id===a.invoiceId)?.reference||"Not linked")+'<br>Registered: '+esc(a.registeredDate)+' · Purchase cost: '+(Number.isFinite(Number(a.acquisitionCost))?money(a.acquisitionCost):"Not recorded")+'</div><div class="pr-actions"><button class="btn secondary" type="button" data-asset-event="'+esc(a.id)+'">Record event</button></div></article>').join("");
}
function financialRows(){
 if(!financialEvents().length)return '<p class="pr-empty">No equipment costs or income linked to Finance cash entries yet.</p>';
 return financialEvents().slice().reverse().map(x=>{const a=assets().find(y=>y.id===x.assetId),cash=cashTransaction(x.cashTransactionId),state=cashState(cash);return '<article class="pr-item"><h3>'+esc(x.type)+' · '+esc(a?.tag||"Asset unavailable")+' · '+money(x.amount)+'</h3><div class="pr-meta">'+esc(x.date)+' · Finance entry: '+esc(cash?.reference||cash?.id||"Unavailable")+' · '+esc(cash?.counterparty||"Party not specified")+'<br>'+esc(x.details)+'<br>'+(state==="reversed"?"<strong>Payment/receipt reversed — excluded from active totals</strong>":state==="invalid"?"<strong>Finance link needs review</strong>":"Active cash allocation")+'</div></article>';}).join("");
}
function financialCashOptions(type){const direction=financeDirections[type];return cashTransactions().filter(x=>x.direction===direction&&!x.reversalOf&&!x.reversedBy&&validDate(x.date)&&window.WBFinanceIntegrity.validCentsAmount(x.amount)&&cents(x.amount)-cashCommitted(x.id)>0).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.date)+' · '+esc(x.counterparty||"Party not specified")+' · '+money(cents(x.amount)-cashCommitted(x.id))+' remaining · '+esc(x.reference||x.id)+'</option>').join("");}
function eventRows(){
 if(!events().length)return '<p class="pr-empty">No asset events recorded yet.</p>';
 return events().slice().reverse().map(e=>'<article class="pr-item"><h3>'+esc(e.type)+' · '+esc(assets().find(a=>a.id===e.assetId)?.tag||"Asset unavailable")+'</h3><div class="pr-meta">'+esc(e.date)+' · '+esc(e.details)+(e.from?"<br>From: "+esc(e.from):"")+(e.to?" · To: "+esc(e.to):"")+'</div></article>').join("");
}
function render(){
 active=true;addTab();
 const options=receiptOptions();
 const receiptOpts=options.map(x=>'<option value="'+esc(x.r.id)+'">'+esc(x.r.number)+' · '+esc(x.it.name)+' · '+x.remaining+' unit(s) available to register</option>').join("");
 const eventOpts=assets().filter(a=>!["Disposed","Returned"].includes(a.status)).map(a=>'<option value="'+esc(a.id)+'">'+esc(a.tag)+' · '+esc(item(a.itemId)?.name||"Equipment")+'</option>').join("");
 const issue=validAssetData();
 $("pr-content").innerHTML='<div class="notice"><strong>Asset-control demonstration:</strong> Individual records are created only from accepted equipment receipts. Only Owned assets may carry an acquisition-cost reference or be disposed of. Leased and Client-owned assets can be returned to their owner but cannot be sold or rented out by this workspace. Rental status, return and maintenance completion follow controlled lifecycle transitions. Linked invoice costs remain unverified references, not accounting valuations.</div>'+
 (issue?'<div class="inv-warning" role="alert">'+esc(issue)+'</div>':'')+
 '<div class="pr-layout"><section class="card"><h2>Individual equipment assets</h2><div class="pr-list">'+assetRows()+'</div></section><section class="card"><h2>Register received equipment</h2><form id="asset-register-form">'+
 '<div class="field"><label for="asset-receipt">Accepted equipment delivery *</label><select id="asset-receipt" required><option value="">Choose accepted receipt</option>'+receiptOpts+'</select></div>'+
 '<div class="field"><label for="asset-count">Number of individual units *</label><input id="asset-count" type="number" min="1" step="1" required></div>'+
 '<div class="field"><label for="asset-tags">Asset tags (one per line, required) *</label><textarea id="asset-tags" required maxlength="2000" placeholder="WB-EQ-0001&#10;WB-EQ-0002"></textarea></div>'+
 '<div class="field"><label for="asset-serials">Serial numbers (one per line, optional)</label><textarea id="asset-serials" maxlength="2000" placeholder="Leave a blank line for a unit without a serial number"></textarea></div>'+
 '<div class="field"><label for="asset-ownership">Ownership *</label><select id="asset-ownership"><option>Owned</option><option>Leased</option><option>Client-owned</option></select></div>'+
 '<div class="field"><label for="asset-condition">Condition at registration *</label><select id="asset-condition"><option>New</option><option>Good</option><option>Fair</option><option>Needs repair</option><option>Out of service</option></select></div>'+
 '<div class="field"><label for="asset-location">Current location *</label><input id="asset-location" required maxlength="120" placeholder="Store, yard or project site"></div>'+
 '<div class="field"><label for="asset-custodian">Current custodian / responsible person</label><input id="asset-custodian" maxlength="120"></div>'+
 '<div class="field"><label for="asset-invoice">Linked supplier invoice (optional)</label><select id="asset-invoice"><option value="">No invoice linked</option></select></div>'+
 '<div class="field"><label for="asset-cost">Acquisition cost per unit (GMD, optional)</label><input id="asset-cost" type="number" min="0" step="0.01"></div>'+
 '<div class="field"><label for="asset-date">Registration date *</label><input id="asset-date" type="date" required value="'+new Date().toISOString().slice(0,10)+'"></div>'+
 '<p class="pr-note">Each physical unit gets its own unique tag. The number of tags must exactly match the unit count and cannot exceed the unregistered accepted quantity on the selected receipt. Serial numbers, when supplied, must also be unique.</p><div class="form-actions"><button class="btn primary" type="submit" '+(issue||!options.length?'disabled':'')+'>Register asset units</button></div><p id="asset-register-error" class="pr-note" role="status"></p></form></section></div>'+
 '<div class="pr-layout" style="margin-top:14px"><section class="card"><h2>Asset costs and income</h2><div class="pr-list">'+financialRows()+'</div></section><section class="card"><h2>Allocate an existing Finance entry</h2><form id="asset-finance-form"><div class="field"><label for="asset-finance-asset">Equipment asset *</label><select id="asset-finance-asset" required><option value="">Choose asset</option>'+assets().map(a=>'<option value="'+esc(a.id)+'">'+esc(a.tag)+' · '+esc(item(a.itemId)?.name||"Equipment")+'</option>').join("")+'</select></div><div class="field"><label for="asset-finance-type">Cost or income type *</label><select id="asset-finance-type">'+Object.keys(financeDirections).map(x=>'<option>'+x+'</option>').join("")+'</select></div><div class="field"><label for="asset-finance-cash">Existing Finance cash entry *</label><select id="asset-finance-cash" required><option value="">Choose cash entry</option>'+financialCashOptions("Maintenance cost")+'</select></div><div class="field"><label for="asset-finance-amount">Amount allocated (GMD) *</label><input id="asset-finance-amount" type="number" min="0.01" step="0.01" required></div><div class="field"><label for="asset-finance-details">Description / reference *</label><textarea id="asset-finance-details" required maxlength="500"></textarea></div><p class="pr-note">This allocates part of an existing Finance cash transaction; it never creates a second payment. The total allocation across supplier invoices and equipment records cannot exceed the original cash entry. Only recorded cash movement is covered; unpaid bills and unverified invoices are not included.</p><div class="form-actions"><button class="btn primary" type="submit" '+(issue||!assets().length?'disabled':'')+'>Allocate existing cash entry</button></div><p id="asset-finance-error" class="pr-note" role="status"></p></form></section></div><div class="pr-layout" style="margin-top:14px"><section class="card"><h2>Asset event history</h2><div class="pr-list">'+eventRows()+'</div></section><section class="card"><h2>Record asset event</h2><form id="asset-event-form">'+
 '<div class="field"><label for="asset-event-target">Asset *</label><select id="asset-event-target" required><option value="">Choose asset</option>'+eventOpts+'</select></div>'+
 '<div class="field"><label for="asset-event-type">Event type *</label><select id="asset-event-type"><option>Transfer</option><option>Maintenance</option><option>Repair</option><option>Maintenance completed</option><option>Repair completed</option><option>Return</option><option>Rental</option><option>Disposal</option><option>Condition update</option></select></div>'+
 '<div class="field"><label for="asset-event-date">Event date *</label><input id="asset-event-date" type="date" required value="'+new Date().toISOString().slice(0,10)+'"></div>'+
 '<div class="field"><label for="asset-event-details">Details / work performed *</label><textarea id="asset-event-details" required maxlength="500"></textarea></div>'+
 '<div class="field"><label for="asset-event-location">New location *</label><input id="asset-event-location" maxlength="120"></div><div class="field"><label for="asset-event-custodian">New custodian / responsible person *</label><input id="asset-event-custodian" maxlength="120"></div>'+
 '<div class="field"><label for="asset-event-condition">Updated condition (if changed)</label><select id="asset-event-condition"><option value="">No condition change</option><option>New</option><option>Good</option><option>Fair</option><option>Needs repair</option><option>Out of service</option></select></div>'+
 '<div class="form-actions"><button class="btn primary" type="submit" '+(issue||!assets().length?'disabled':'')+'>Save asset event</button></div><p id="asset-event-error" class="pr-note" role="status"></p></form></section></div>'+
 '<p class="pr-note">A transfer or return updates the recorded custodian/location; maintenance and repair events update condition only when a new condition is selected. Disposal changes status but preserves the asset and its history. This prototype does not yet record unpaid service bills or enforce role-based approvals, server-side authorization or tamper-resistant records.</p>';
 const select=$("asset-receipt"),invoice=$("asset-invoice"),financeType=$("asset-finance-type"),financeCash=$("asset-finance-cash");
 if(financeType&&financeCash)financeType.addEventListener("change",()=>{financeCash.innerHTML='<option value="">Choose cash entry</option>'+financialCashOptions(financeType.value);});
 if(select)select.addEventListener("change",()=>{const x=options.find(y=>y.r.id===select.value);invoice.innerHTML='<option value="">No invoice linked</option>'+(x?invoiceOptions(x.o.id):"");});
 panel.querySelectorAll("[data-asset-event]").forEach(b=>b.addEventListener("click",()=>{$("asset-event-target").value=b.dataset.assetEvent;$("asset-event-target").focus();}));
}
panel.addEventListener("click",e=>{
 const b=e.target.closest("[data-pr-tab]");
 if(!b||b.dataset.prTab!=="asset-register")return;
 e.preventDefault();panel.querySelectorAll(".pr-tabs button").forEach(x=>x.classList.toggle("active",x===b));render();
});
panel.addEventListener("submit",e=>{
 const f=e.target;if(!(f instanceof HTMLFormElement))return;
 if(f.id==="asset-register-form"){
  e.preventDefault();const error=$("asset-register-error"),issue=validAssetData();if(issue){error.textContent=issue;return;}
  const r=receipt($("asset-receipt").value),o=r&&order(r.orderId),it=r&&item(r.itemId),count=Number($("asset-count").value),tags=$("asset-tags").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),serialLines=$("asset-serials").value.split(/\r?\n/).map(x=>x.trim()),serials=serialLines.length===1&&!serialLines[0]?[]:serialLines;
  const used=assets().filter(a=>a.receiptId===r?.id).length,remaining=Math.floor(Number(r?.acceptedQuantity??r?.quantity))-used,date=$("asset-date").value,cost=$("asset-cost").value===""?null:Number($("asset-cost").value),invoiceId=$("asset-invoice").value,invoice=invoices().find(i=>i.id===invoiceId);
  if(!r||!o||!it||it.kind!=="Equipment"||r.condition!=="Accepted"||!Number.isInteger(count)||count<1||count>remaining||tags.length!==count||tags.some(x=>!x)||new Set(tags.map(x=>x.toLowerCase())).size!==tags.length||tags.some(t=>assets().some(a=>String(a.tag).toLowerCase()===t.toLowerCase()))){error.textContent="Choose a valid accepted equipment receipt, and enter exactly one unique asset tag for each remaining physical unit.";return;}
  if(serials.length&&serials.length!==count||serials.filter(Boolean).some(x=>assets().some(a=>a.serial&&String(a.serial).toLowerCase()===x.toLowerCase()))||serials.filter(Boolean).length!==new Set(serials.filter(Boolean).map(x=>x.toLowerCase())).size){error.textContent="Serial numbers must be blank or supplied once per unit, and every supplied serial number must be unique.";return;}
  if(!validDate(date)||date<r.date||!["Owned","Leased","Client-owned"].includes($("asset-ownership").value)||!["New","Good","Fair","Needs repair","Out of service"].includes($("asset-condition").value)||!$("asset-location").value.trim()||cost!==null&&!window.WBFinanceIntegrity.validCentsAmount(cost,true)||cost!==null&&cost>0&&(!invoiceId||$("asset-ownership").value!=="Owned")||invoiceId&&(!invoice||invoice.orderId!==o.id||invoice.supplierId!==o.supplierId||invoice.itemId!==o.itemId||$("asset-ownership").value!=="Owned"||cost===null)||invoiceId&&cost!==null&&invoiceCostAllocated(invoiceId)+count*cents(cost)>cents(invoice.amount)){error.textContent="Registration date cannot precede the accepted delivery receipt date. Also check ownership, condition, location and cost. An invoice-linked acquisition cost requires an Owned asset, a recorded per-unit cost and an invoice for the same purchase order, supplier and item. Total unit costs must not exceed that invoice amount.";return;}
  for(let n=0;n<count;n++){const a={id:uid(),tag:tags[n],serial:serials[n]||"",itemId:it.id,orderId:o.id,receiptId:r.id,invoiceId:invoiceId||"",acquisitionCost:cost,ownership:$("asset-ownership").value,condition:$("asset-condition").value,status:$("asset-condition").value==="Out of service"?"Under maintenance":"Active",location:$("asset-location").value.trim(),custodian:$("asset-custodian").value.trim(),registeredDate:date,created:new Date().toISOString()};assets().push(a);events().push({id:uid(),assetId:a.id,type:"Condition update",date,details:"Asset registered from accepted delivery receipt "+r.number+"; initial condition "+a.condition+".",condition:a.condition,to:a.location});}
  if(window.save)save();render();return;
 }
 if(f.id==="asset-finance-form"){
  e.preventDefault();const error=$("asset-finance-error"),issue=validAssetData();if(issue){error.textContent=issue;return;}
  const asset=assets().find(x=>x.id===$("asset-finance-asset").value),type=$("asset-finance-type").value,cash=cashTransaction($("asset-finance-cash").value),amount=Number($("asset-finance-amount").value),details=$("asset-finance-details").value.trim(),direction=financeDirections[type];
  const financeOwnershipAllowed=asset&&((type==="Disposal proceeds"&&asset.ownership==="Owned"&&asset.status==="Disposed")||(type==="Rental income"&&asset.ownership==="Owned"&&asset.status==="Rented out")||(type==="Rental expense"&&["Leased","Client-owned"].includes(asset.ownership)&&!["Returned","Disposed"].includes(asset.status))||(["Maintenance cost","Repair cost","Operating cost"].includes(type)&&!["Returned","Disposed","Rented out"].includes(asset.status)));
  if(!asset||!cash||!direction||cash.direction!==direction||cash.reversalOf||cash.reversedBy||!validDate(cash.date)||!window.WBFinanceIntegrity.validCentsAmount(cash.amount)||!Number.isFinite(amount)||!window.WBFinanceIntegrity.validCentsAmount(amount)||cents(amount)>cents(cash.amount)-cashCommitted(cash.id)||!financeOwnershipAllowed||!details){error.textContent="This financial record is not permitted for the asset ownership or lifecycle state. Rental income is for an Owned asset currently rented out; rental expense is for Leased or Client-owned equipment; disposal proceeds require an Owned asset already disposed. The cash entry must be unreversed and have sufficient unallocated balance.";return;}
  const record={id:uid(),assetId:asset.id,type,date:cash.date,cashTransactionId:cash.id,amount:cents(amount)/100,details,created:new Date().toISOString()};
  financialEvents().push(record);
  arr("financeAuditEvents").push({id:uid(),action:"Allocated existing cash to equipment",recordType:"Equipment financial event",recordId:record.id,detail:type+" · "+asset.tag+" · "+money(record.amount),at:new Date().toISOString()});
  if(window.save)save();render();return;
 }
 if(f.id==="asset-event-form"){
  e.preventDefault();const error=$("asset-event-error"),issue=validAssetData();if(issue){error.textContent=issue;return;}
  const a=assets().find(x=>x.id===$("asset-event-target").value),type=$("asset-event-type").value,date=$("asset-event-date").value,details=$("asset-event-details").value.trim(),toLocation=$("asset-event-location").value.trim(),toCustodian=$("asset-event-custodian").value.trim(),condition=$("asset-event-condition").value;
  const priorEvents=events().filter(x=>x.assetId===a?.id),lastEventDate=priorEvents.length?priorEvents[priorEvents.length-1].date:a?.registeredDate;if(!a||["Disposed","Returned"].includes(a.status)||!validDate(date)||date<a.registeredDate||lastEventDate&&date<lastEventDate||!["Transfer","Maintenance","Repair","Maintenance completed","Repair completed","Return","Rental","Disposal","Condition update"].includes(type)||!details){error.textContent="Choose an asset still under this workspace control, enter a valid event date on or after registration and the previous asset event, select a valid event type, and enter details.";return;}
  const transitionAllowed=(type==="Transfer"||type==="Maintenance"||type==="Repair")?a.status==="Active":(type==="Maintenance completed"||type==="Repair completed")?a.status==="Under maintenance":type==="Rental"?a.ownership==="Owned"&&a.status==="Active":type==="Return"?(a.ownership==="Owned"?a.status==="Rented out":["Active","Under maintenance"].includes(a.status)):type==="Disposal"?a.ownership==="Owned"&&["Active","Under maintenance"].includes(a.status):type==="Condition update";
  if(!transitionAllowed){error.textContent="That event is not allowed for this asset. Only Owned equipment can be rented out; disposal is limited to Owned assets that are Active or Under maintenance; rental returns require a Rented out asset; Leased and Client-owned equipment must be returned to their owner; maintenance completion requires an asset Under maintenance.";return;}
  const from=[a.location,a.custodian].filter(Boolean).join(" / ");
  if(["Transfer","Return","Rental"].includes(type)&&(!toLocation||!toCustodian)){error.textContent="Enter the new location and the new custodian separately for this event.";return;}
  events().push({id:uid(),assetId:a.id,type,date,details,from,to:[toLocation,toCustodian].filter(Boolean).join(" / "),toLocation,toCustodian,condition:condition||"",created:new Date().toISOString()});
  if(["Transfer","Return","Rental"].includes(type)){a.location=toLocation;a.custodian=toCustodian;}
  if(condition)a.condition=condition;
  if(type==="Maintenance"||type==="Repair")a.status="Under maintenance";
  if(type==="Maintenance completed"||type==="Repair completed")a.status="Active";
  if(type==="Rental")a.status="Rented out";
  if(type==="Disposal")a.status="Disposed";
  if(type==="Return")a.status=a.ownership==="Owned"?"Active":"Returned";
  if(window.save)save();render();return;
 }
});
const oldShow=window.showPanel;window.showPanel=function(name){oldShow(name);if(name==="procurement"){active=false;addTab();}};
const oldRender=window.render;window.render=function(){oldRender();if(panel.classList.contains("active")){if(active)render();else addTab();}};
addTab();
})();