/* WinnerBuild supplier invoices and payment allocations — local demo only. */
(function(){
"use strict";
const panel=document.getElementById("panel-invoices");if(!panel)return;
const $=id=>document.getElementById(id), companyData=()=>company();
const arr=k=>{if(!Array.isArray(companyData()[k]))companyData()[k]=[];return companyData()[k];};
const invoices=()=>arr("supplierInvoices"), allocations=()=>arr("supplierInvoiceAllocations"), creditNotes=()=>arr("supplierCreditNotes"), supplierReturns=()=>arr("supplierReturns"), assetCashEvents=()=>arr("equipmentAssetFinancialEvents"), equipmentAssets=()=>arr("equipmentAssets");
const cash=()=>arr("cashTransactions"), orders=()=>arr("purchaseOrders"), receipts=()=>arr("deliveries"), suppliers=()=>arr("suppliers"), items=()=>arr("inventoryItems");
const uid=()=> "inv-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8);
const esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const validDate=s=>!!window.WBFinanceIntegrity&&window.WBFinanceIntegrity.validDate(s);
const cents=n=>Math.round(Number(n)*100), money=n=>"D"+(Number(n||0)/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const supplier=id=>suppliers().find(x=>x.id===id), item=id=>items().find(x=>x.id===id);
const order=id=>orders().find(x=>x.id===id), cashEntry=id=>cash().find(x=>x.id===id);
const acceptedForOrder=o=>{
 if(!o||!window.WBFinanceIntegrity.validCentsAmount(o.unitPrice,true)||!Number.isFinite(Number(o.quantity))||Number(o.quantity)<=0)return NaN;
 const rows=receipts().filter(r=>r.orderId===o.id),ids=new Set(),numbers=new Set();
 let value=0,acceptedTotal=0;
 for(const r of rows){
  const accepted=Number(r.acceptedQuantity??r.quantity??0),rejected=Number(r.rejectedQuantity??r.rejected??0);
  if(!r.id||ids.has(r.id)||receipts().filter(x=>x.id===r.id).length!==1||!r.number||numbers.has(r.number)||receipts().filter(x=>x.number===r.number).length!==1||r.itemId!==o.itemId||r.supplierId!==o.supplierId||String(r.projectId||"")!==String(o.projectId||"")||!validDate(r.date)||!Number.isFinite(accepted)||accepted<0||!Number.isFinite(rejected)||rejected<0||accepted+rejected<=0||Math.abs(accepted-Number(r.quantity??accepted))>0.000001||r.condition!==(accepted>0&&rejected>0?"Partially accepted":accepted>0?"Accepted":"Rejected"))return NaN;
  ids.add(r.id);numbers.add(r.number);acceptedTotal+=accepted;
  value+=Math.round(accepted*Number(o.unitPrice)*100);
 }
 const received=Number(o.received??0),quantity=Number(o.quantity),status=o.status,expected=received===0?"Ordered":received>=quantity?"Received":"Partially received",statusValid=status==="Draft"&&received===0||status==="Cancelled"&&received===0||status==="Closed"&&received>0&&received<quantity||status===expected;
 if(!Number.isFinite(received)||received<0||received>quantity||!statusValid||Math.abs(acceptedTotal-received)>0.000001||acceptedTotal>quantity+0.000001)return NaN;
 return value;
};
const cashState=c=>{if(!c||!validDate(c.date)||!window.WBFinanceIntegrity.validCentsAmount(c.amount))return "invalid";if(c.reversalOf){const original=cashEntry(c.reversalOf);return original&&original.reversedBy===c.id&&original.direction!==c.direction&&cents(original.amount)===cents(c.amount)&&c.date>=original.date?"reversal":"invalid";}if(!c.reversedBy)return "active";const r=cashEntry(c.reversedBy);return r&&r.reversalOf===c.id&&r.direction!==c.direction&&cents(r.amount)===cents(c.amount)&&validDate(r.date)&&r.date>=c.date?"reversed":"invalid";};
const validAllocation=a=>{const i=invoices().find(x=>x.id===a.invoiceId),c=cashEntry(a.cashTransactionId);return !!(i&&c&&c.direction==="Paid"&&(cashState(c)==="active"||cashState(c)==="reversed")&&window.WBFinanceIntegrity.validCentsAmount(a.amount)&&cents(a.amount)<=cents(c.amount)&&a.supplierId===i.supplierId&&(!c.counterparty||String(c.counterparty).trim().toLowerCase()===String(supplier(i.supplierId)?.name||"").trim().toLowerCase()));};
const allocationActive=a=>{const c=cashEntry(a.cashTransactionId);return validAllocation(a)&&cashState(c)==="active";};
const invoicePaid=i=>allocations().filter(a=>a.invoiceId===i.id&&allocationActive(a)).reduce((sum,a)=>sum+cents(a.amount),0);
const creditApproved=n=>!n.approvalStatus||n.approvalStatus==="Approved";
const invoiceCredited=i=>creditNotes().filter(n=>n.invoiceId===i.id&&creditApproved(n)).reduce((sum,n)=>sum+cents(n.amount),0);
const invoiceBalance=i=>Math.max(0,cents(i.amount)-invoicePaid(i)-invoiceCredited(i));
const assetCostAllocated=id=>equipmentAssets().filter(a=>a.invoiceId===id&&a.acquisitionCost!==null&&a.acquisitionCost!==undefined&&Number.isFinite(Number(a.acquisitionCost))).reduce((sum,a)=>sum+cents(a.acquisitionCost),0);
const assetCashDirections={"Maintenance cost":"Paid","Repair cost":"Paid","Rental expense":"Paid","Operating cost":"Paid","Rental income":"Received","Disposal proceeds":"Received"};
const validAssetCashEvent=e=>{const a=equipmentAssets().find(x=>x.id===e.assetId),c=cashEntry(e.cashTransactionId),direction=assetCashDirections[e.type];return !!(a&&c&&direction&&c.direction===direction&&(cashState(c)==="active"||cashState(c)==="reversed")&&e.date===c.date&&window.WBFinanceIntegrity.validCentsAmount(e.amount)&&cents(e.amount)<=cents(c.amount)&&String(e.details||"").trim()&&!(e.type==="Rental income"&&a.ownership!=="Owned")&&!(e.type==="Rental expense"&&a.ownership==="Owned")&&!(e.type==="Disposal proceeds"&&a.ownership!=="Owned"));};
const assetCashActive=e=>{const c=cashEntry(e.cashTransactionId);return validAssetCashEvent(e)&&cashState(c)==="active";};
const paymentAllocated=c=>["active","reversed"].includes(cashState(c))?(allocations().filter(a=>a.cashTransactionId===c.id&&validAllocation(a)).reduce((sum,a)=>sum+cents(a.amount),0)+assetCashEvents().filter(e=>e.cashTransactionId===c.id).reduce((sum,e)=>sum+(validAssetCashEvent(e)?cents(e.amount):Infinity),0)):0;
const audit=(action,type,id,detail)=>{const rows=arr("financeAuditEvents");rows.push({id:uid(),action,recordType:type,recordId:id,detail:String(detail||"").slice(0,180),at:new Date().toISOString()});};
const fmtDate=s=>esc(s||"Not recorded");
function validHistory(){
 const ids=new Set(), refs=new Set();
 for(const i of invoices()){
  if(!i.id||ids.has(i.id)||!supplier(i.supplierId)||!order(i.orderId)||!validDate(i.invoiceDate)||i.dueDate&&(!validDate(i.dueDate)||i.dueDate<i.invoiceDate)||!window.WBFinanceIntegrity.validCentsAmount(i.amount)||!String(i.reference||"").trim()||order(i.orderId).supplierId!==i.supplierId||order(i.orderId).itemId!==i.itemId||!Number.isFinite(acceptedForOrder(order(i.orderId))))return "An existing invoice has a duplicate ID or invalid supplier, order, date, reference, amount or accepted-delivery link.";
  const key=i.supplierId+"|"+String(i.reference).trim().toLowerCase();if(refs.has(key))return "Duplicate supplier invoice references exist. Reconcile the invoice register before continuing.";ids.add(i.id);refs.add(key);
 }
 const creditIds=new Set(),creditRefs=new Set();
 for(const n of creditNotes()){const i=invoices().find(x=>x.id===n.invoiceId),r=n.supplierReturnId?supplierReturns().find(x=>x.id===n.supplierReturnId):null,receipt=r&&receipts().find(x=>x.id===r.receiptId),po=i&&order(i.orderId),key=(i?.supplierId||"")+"|"+String(n.reference||"").trim().toLowerCase();if(!n.id||creditIds.has(n.id)||creditNotes().filter(x=>x.id===n.id).length!==1||!i||invoices().filter(x=>x.id===n.invoiceId).length!==1||n.supplierId!==i.supplierId||!String(n.reference||"").trim()||creditRefs.has(key)||!validDate(n.creditDate)||!window.WBFinanceIntegrity.validCentsAmount(n.amount)||!String(n.reason||"").trim()||n.approvalStatus&&!["Pending","Approved","Rejected"].includes(n.approvalStatus)||n.supplierReturnId&&(!r||supplierReturns().filter(x=>x.id===n.supplierReturnId).length!==1||!receipt||receipts().filter(x=>x.id===r.receiptId).length!==1||!po||orders().filter(x=>x.id===i.orderId).length!==1||r.supplierId!==i.supplierId||r.orderId!==i.orderId||r.itemId!==i.itemId||receipt.orderId!==i.orderId||receipt.itemId!==i.itemId||receipt.supplierId!==i.supplierId||r.receiptNumber!==receipt.number||r.projectId!==receipt.projectId||!validDate(r.date)||r.date<receipt.date||n.creditDate<r.date))return "A supplier credit note has a duplicate ID/reference or an invalid invoice, supplier, purchase order, item, original receipt, return chain, date, amount or reason.";creditIds.add(n.id);creditRefs.add(key);}
 for(const i of invoices())if(invoiceCredited(i)>cents(i.amount)||invoiceCredited(i)+invoicePaid(i)>cents(i.amount))return "Supplier credit notes and active payments exceed the invoice total. Reconcile the invoice history.";
 const equipmentCashIds=new Set();for(const e of assetCashEvents()){if(!e.id||equipmentCashIds.has(e.id)||!validAssetCashEvent(e))return "An equipment cost or income allocation has a duplicate ID or invalid asset, Finance cash entry, direction, date or amount. Correct it in the Individual Asset Register before allocating supplier payments.";equipmentCashIds.add(e.id);}
 const allocIds=new Set();
 for(const a of allocations()){
  const i=invoices().find(x=>x.id===a.invoiceId),c=cashEntry(a.cashTransactionId);
  if(!a.id||allocIds.has(a.id)||!i||!c||c.direction!=="Paid"||c.reversalOf||!["active","reversed"].includes(cashState(c))||!validDate(c.date)||!window.WBFinanceIntegrity.validCentsAmount(a.amount)||cents(a.amount)>cents(c.amount)||a.supplierId!==i.supplierId||c.counterparty&&String(c.counterparty).trim().toLowerCase()!==String(supplier(i.supplierId)?.name||"").trim().toLowerCase())return "An existing payment allocation has an invalid invoice, cash entry, supplier, amount or duplicate ID.";
  allocIds.add(a.id);
 }
 for(const a of equipmentAssets())if(a.invoiceId){const linked=invoices().filter(i=>i.id===a.invoiceId);if(linked.length!==1||linked[0].orderId!==a.orderId||a.ownership!=="Owned"||a.acquisitionCost===null||a.acquisitionCost===undefined||!window.WBFinanceIntegrity.validCentsAmount(a.acquisitionCost,true))return "An equipment acquisition-cost reference has an invalid invoice, purchase order, ownership or amount. Reconcile the asset register before continuing.";}
 for(const i of invoices())if(assetCostAllocated(i.id)>cents(i.amount)||invoicePaid(i)+invoiceCredited(i)>cents(i.amount)||invoices().filter(x=>x.orderId===i.orderId).reduce((n,x)=>n+cents(x.amount),0)>acceptedForOrder(order(i.orderId)))return "Invoice allocations, asset acquisition-cost references or invoiced totals exceed the recorded invoice or accepted-delivery value.";
 for(const c of cash())if(paymentAllocated(c)>cents(c.amount))return "A cash payment has allocations above its recorded amount.";
 return "";
}
function eligibleOrders(){
 return orders().filter(o=>{
  const s=supplier(o.supplierId),it=item(o.itemId),accepted=acceptedForOrder(o);
  const already=invoices().filter(i=>i.orderId===o.id).reduce((n,i)=>n+cents(i.amount),0);
  return s&&it&&validDate(o.date)&&window.WBFinanceIntegrity.validCentsAmount(o.unitPrice,true)&&accepted>already&&o.status!=="Cancelled";
 });
}
function invoiceRows(){
 if(!invoices().length)return '<p class="inv-empty">No supplier invoices recorded yet.</p>';
 return invoices().slice().reverse().map(i=>{
  const paid=invoicePaid(i),total=cents(i.amount),bad=allocations().some(a=>a.invoiceId===i.id&&(!validAllocation(a)||cashState(cashEntry(a.cashTransactionId))==="invalid")),reversed=allocations().some(a=>a.invoiceId===i.id&&cashState(cashEntry(a.cashTransactionId))==="reversed");
  const credited=invoiceCredited(i),balance=invoiceBalance(i);const status=bad?"Payment link needs review":balance===0&&credited>0?"Settled by payment / credit":reversed&&paid===0?"Payment reversed":reversed?"Partly reversed":paid===0?"Unpaid":paid>=total?"Paid in full":"Part-paid";
  return '<article class="inv-record"><div><strong>'+esc(i.reference)+' · '+money(total)+'</strong><small>'+esc(supplier(i.supplierId)?.name||"Supplier unavailable")+' · '+esc(item(order(i.orderId)?.itemId)?.name||"Item unavailable")+'</small><small>Invoice '+fmtDate(i.invoiceDate)+' · Due '+fmtDate(i.dueDate)+' · PO '+esc(order(i.orderId)?.number||"Unavailable")+'</small><small>Cash allocated: '+money(paid)+' · Credits: '+money(invoiceCredited(i))+' · Balance due: '+money(invoiceBalance(i))+'</small></div><span class="inv-tag">'+status+'</span></article>';
 }).join("");
}
function allocationRows(){
 if(!allocations().length)return '<p class="inv-empty">No invoice payment allocations yet.</p>';
 return allocations().slice().reverse().map(a=>{
  const i=invoices().find(x=>x.id===a.invoiceId),c=cashEntry(a.cashTransactionId),state=cashState(c),problem=!i||!validAllocation(a)||state==="invalid",label=state==="reversed"?"Reversed — excluded from paid balance":problem?"Review required":"Linked to existing cash ledger entry";
  return '<article class="inv-record"><div><strong>'+money(cents(a.amount))+' allocated</strong><small>Invoice: '+esc(i?.reference||"Missing invoice")+' · Cash entry: '+esc(c?.id||"Missing cash entry")+'</small><small>Recorded payment date: '+fmtDate(c?.date)+' · '+label+'</small></div><span class="inv-tag">'+(state==="reversed"?"Reversed":problem?"Exception":"Linked")+'</span></article>';
 }).join("");
}
function render(){
 const issue=validHistory(),eligible=eligibleOrders(),paid=cash().filter(c=>c.direction==="Paid"&&cashState(c)==="active"&&cents(c.amount)>paymentAllocated(c));
 const orderOptions=eligible.map(o=>{const left=acceptedForOrder(o)-invoices().filter(i=>i.orderId===o.id).reduce((n,i)=>n+cents(i.amount),0);return '<option value="'+esc(o.id)+'">'+esc(o.number)+' · '+esc(supplier(o.supplierId)?.name)+' · '+esc(item(o.itemId)?.name)+' · uninvoiced accepted value '+money(left)+'</option>';}).join("");

 const invoiceTotal=invoices().reduce((n,i)=>n+cents(i.amount),0),allocatedTotal=allocations().filter(allocationActive).reduce((n,a)=>n+cents(a.amount),0),creditTotal=creditNotes().reduce((n,x)=>n+cents(x.amount),0),outstandingTotal=invoices().reduce((n,i)=>n+invoiceBalance(i),0);
 const invoiceSummary='<div class="inv-summary"><article><span>Recorded invoices</span><strong>'+money(invoiceTotal)+'</strong></article><article><span>Allocated from cash ledger</span><strong>'+money(allocatedTotal)+'</strong></article><article><span>Credit notes issued</span><strong>'+money(creditTotal)+'</strong></article><article><span>Outstanding invoice balance</span><strong>'+money(outstandingTotal)+'</strong></article></div>';
 const invoiceOptions=invoices().filter(i=>invoiceBalance(i)>0).map(i=>'<option value="'+esc(i.id)+'">'+esc(i.reference)+' · balance '+money(invoiceBalance(i))+'</option>').join("");
 const creditOptions=invoices().filter(i=>invoiceBalance(i)>0).map(i=>'<option value="'+esc(i.id)+'">'+esc(i.reference)+' · creditable outstanding '+money(invoiceBalance(i))+'</option>').join("");
 const creditRows=creditNotes().slice().reverse().map(n=>{const i=invoices().find(x=>x.id===n.invoiceId),r=n.supplierReturnId?supplierReturns().find(x=>x.id===n.supplierReturnId):null,status=n.approvalStatus||"Approved";return '<article class="inv-record"><div><strong>'+esc(n.reference)+' · '+money(cents(n.amount))+'</strong><small>Invoice: '+esc(i?.reference||"Missing invoice")+' · Date: '+fmtDate(n.creditDate)+'</small><small>Return: '+esc(r?.number||"Not linked")+' · '+esc(n.reason)+'</small><small>Status: '+esc(status)+(n.reviewReason?' · Review: '+esc(n.reviewReason):'')+(status==="Pending"?' <button type="button" class="btn secondary" data-credit-action="approve" data-credit-id="'+esc(n.id)+'">Approve</button> <button type="button" class="btn secondary" data-credit-action="reject" data-credit-id="'+esc(n.id)+'">Reject</button>':'')+'</small></div><span class="inv-tag">'+esc(status)+'</span></article>';}).join("")||'<p class="inv-empty">No supplier credit notes recorded.</p>';
 const cashOptions=paid.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.date)+' · '+esc(c.counterparty||"Supplier / party not specified")+' · unallocated '+money(cents(c.amount)-paymentAllocated(c))+' · '+esc(c.id)+'</option>').join("");
 panel.innerHTML='<div class="heading"><div><h1>Supplier Invoices & Payments</h1><p>Match supplier bills to accepted deliveries and link actual recorded cash payments.</p></div></div><div class="notice"><strong>Local prototype only:</strong> This register is not an accounting system, tax invoice verifier or bank connection. It does not prove an invoice is genuine or a payment settled. Do not enter confidential live financial data.</div>'+
 (issue?'<div class="inv-warning" role="alert">'+esc(issue)+'</div>':'')+invoiceSummary+
 '<div class="inv-grid"><section class="card"><h2>Supplier invoice register</h2><div class="inv-list">'+invoiceRows()+'</div></section><section class="card"><h2>Record supplier invoice</h2><form id="inv-form">'+
 '<div class="field"><label for="inv-order">Purchase order with accepted deliveries *</label><select id="inv-order" required><option value="">Choose a purchase order</option>'+orderOptions+'</select></div>'+
 '<div class="field"><label for="inv-reference">Supplier invoice reference *</label><input id="inv-reference" required maxlength="100"></div>'+
 '<div class="field"><label for="inv-date">Invoice date *</label><input id="inv-date" type="date" required></div>'+
 '<div class="field"><label for="inv-due">Due date</label><input id="inv-due" type="date"></div>'+
 '<div class="field"><label for="inv-amount">Invoice amount (GMD) *</label><input id="inv-amount" type="number" min="0.01" step="0.01" required></div>'+
 '<div class="field"><label for="inv-notes">Review notes</label><textarea id="inv-notes" maxlength="400"></textarea></div>'+
 '<p class="inv-note">The invoice must reference a saved purchase order and cannot exceed the value of accepted deliveries not already invoiced. Supplier identity comes from that order.</p><div class="form-actions"><button class="btn primary" type="submit" '+(issue||!eligible.length?'disabled':'')+'>Save invoice</button></div><p id="inv-error" class="inv-note" role="status"></p></form></section></div>'+
 '<div class="inv-grid" style="margin-top:14px"><section class="card"><h2>Supplier credit note register</h2><div class="inv-list">'+creditRows+'</div></section><section class="card"><h2>Record supplier credit note</h2><form id="inv-credit-form"><div class="field"><label for="inv-credit-invoice">Supplier invoice *</label><select id="inv-credit-invoice" required><option value="">Choose an outstanding invoice</option>'+creditOptions+'</select></div><div class="field"><label for="inv-credit-return">Related supplier return (optional)</label><select id="inv-credit-return"><option value="">No return linked</option>'+supplierReturns().map(r=>'<option value="'+esc(r.id)+'">'+esc(r.number)+' · '+esc(supplier(r.supplierId)?.name||"Supplier")+' · '+esc(order(r.orderId)?.number||"PO")+'</option>').join("")+'</select></div><div class="field"><label for="inv-credit-reference">Credit note reference *</label><input id="inv-credit-reference" required maxlength="100"></div><div class="field"><label for="inv-credit-date">Credit note date *</label><input id="inv-credit-date" type="date" required></div><div class="field"><label for="inv-credit-amount">Credit amount (GMD) *</label><input id="inv-credit-amount" type="number" min="0.01" step="0.01" required></div><div class="field"><label for="inv-credit-reason">Reason *</label><textarea id="inv-credit-reason" maxlength="300" required></textarea></div><p class="inv-note">A submitted credit note stays Pending and does not reduce the invoice balance until approved. Link it to a same-supplier, same-purchase-order return where applicable. Approval is a local demo action without separate user identity or role permissions; supplier documents are not independently verified. No cash receipt, refund or payment is created.</p><div class="form-actions"><button class="btn primary" type="submit" '+(issue||!creditOptions?'disabled':'')+'>Record credit note</button></div><p id="inv-credit-error" class="inv-note" role="status"></p></form></section></div><div class="inv-grid" style="margin-top:14px"><section class="card"><h2>Payment allocation history</h2><div class="inv-list">'+allocationRows()+'</div></section><section class="card"><h2>Allocate an existing cash payment</h2><form id="inv-allocation-form">'+
 '<div class="field"><label for="inv-cash">Recorded cash payment *</label><select id="inv-cash" required><option value="">Choose an unallocated payment</option>'+cashOptions+'</select></div>'+
 '<div class="field"><label for="inv-target">Supplier invoice *</label><select id="inv-target" required><option value="">Choose an outstanding invoice</option>'+invoiceOptions+'</select></div>'+
 '<div class="field"><label for="inv-allocation-amount">Amount to allocate (GMD) *</label><input id="inv-allocation-amount" type="number" min="0.01" step="0.01" required></div>'+
 '<p class="inv-note">This links an existing Paid cash-ledger entry; it does not create another payment. A single payment may be split across invoices by making separate allocations, subject to its remaining unallocated amount.</p><div class="form-actions"><button class="btn primary" type="submit" '+(issue||!paid.length||!invoiceOptions?'disabled':'')+'>Save allocation</button></div><p id="inv-allocation-error" class="inv-note" role="status"></p></form></section></div>';
}
panel.addEventListener("click",e=>{const b=e.target.closest("[data-credit-action]");if(!b)return;const n=creditNotes().find(x=>x.id===b.dataset.creditId);if(!n||n.approvalStatus!=="Pending"||creditNotes().filter(x=>x.id===n.id).length!==1)return;const action=b.dataset.creditAction,reason=prompt(action==="approve"?"Approval note (required):":"Reason for rejection (required):");if(reason===null)return;if(!reason.trim()){alert("A review reason is required.");return;}if(action==="approve"){const i=invoices().find(x=>x.id===n.invoiceId);if(!i||cents(n.amount)>invoiceBalance(i)){alert("This credit note now exceeds the invoice balance. Reconcile the invoice before approval.");return;}n.approvalStatus="Approved";}else if(action==="reject")n.approvalStatus="Rejected";else return;n.reviewReason=reason.trim();n.reviewedAt=new Date().toISOString();audit(action==="approve"?"Approved supplier credit note":"Rejected supplier credit note","Supplier credit note",n.id,reason.trim());save();render();});
panel.addEventListener("submit",e=>{
 const f=e.target;if(!(f instanceof HTMLFormElement))return;
 if(f.id==="inv-form"){
  e.preventDefault();const error=$("inv-error"),problem=validHistory();if(problem){error.textContent=problem;return;}
  const o=order($("inv-order").value),reference=$("inv-reference").value.trim(),invoiceDate=$("inv-date").value,dueDate=$("inv-due").value,amount=Number($("inv-amount").value);
  if(!o||!supplier(o.supplierId)||!item(o.itemId)||!validDate(invoiceDate)||(dueDate&&!validDate(dueDate))||dueDate&&dueDate<invoiceDate||!reference||!window.WBFinanceIntegrity.validCentsAmount(amount)){error.textContent="Check the purchase order, invoice reference, dates and positive amount.";return;}
  if(invoices().some(i=>i.supplierId===o.supplierId&&String(i.reference||"").trim().toLowerCase()===reference.toLowerCase())){error.textContent="This supplier invoice reference already exists. Review the existing invoice instead of duplicating it.";return;}
  const accepted=acceptedForOrder(o),already=invoices().filter(i=>i.orderId===o.id).reduce((n,i)=>n+cents(i.amount),0),requested=cents(amount);
  if(!window.WBFinanceIntegrity.validCentsAmount(amount)||requested>accepted-already){error.textContent="Invoice amount exceeds the value of accepted deliveries that have not yet been invoiced.";return;}
  if(!validDate(o.date)||!window.WBFinanceIntegrity.validCentsAmount(o.unitPrice,true)||!Number.isFinite(accepted)||accepted<=0){error.textContent="The linked order or accepted delivery history is inconsistent. Review procurement records first.";return;}
  const x={id:uid(),supplierId:o.supplierId,orderId:o.id,projectId:o.projectId||"",itemId:o.itemId,reference,invoiceDate,dueDate,amount:requested/100,currency:"GMD",notes:$("inv-notes").value.trim(),created:new Date().toISOString()};
  invoices().push(x);audit("Recorded supplier invoice","Supplier invoice",x.id,reference+" · "+money(requested));save();render();return;
 }
 if(f.id==="inv-credit-form"){
  e.preventDefault();const error=$("inv-credit-error"),problem=validHistory();if(problem){error.textContent=problem;return;}
  const i=invoices().find(x=>x.id===$("inv-credit-invoice").value),supplierReturnId=$("inv-credit-return").value||"",linkedReturn=supplierReturnId&&supplierReturns().find(r=>r.id===supplierReturnId),reference=$("inv-credit-reference").value.trim(),creditDate=$("inv-credit-date").value,amount=Number($("inv-credit-amount").value),reason=$("inv-credit-reason").value.trim(),requested=cents(amount);
  if(!i||!reference||!validDate(creditDate)||!window.WBFinanceIntegrity.validCentsAmount(amount)||!reason){error.textContent="Choose an invoice and enter a unique credit note reference, valid date, positive amount and reason.";return;}if(supplierReturnId&&(!linkedReturn||linkedReturn.supplierId!==i.supplierId||linkedReturn.orderId!==i.orderId||!validDate(linkedReturn.date)||creditDate<linkedReturn.date)){error.textContent="The linked return must belong to the same supplier and purchase order as this invoice, and the credit-note date cannot precede the return.";return;}
  if(creditNotes().some(n=>invoices().find(x=>x.id===n.invoiceId)?.supplierId===i.supplierId&&String(n.reference||"").trim().toLowerCase()===reference.toLowerCase())){error.textContent="This supplier credit note reference already exists. Review the existing record instead of duplicating it.";return;}
  if(requested>invoiceBalance(i)){error.textContent="Credit note exceeds the invoice balance remaining after recorded payments and earlier credits.";return;}
  const x={id:uid(),invoiceId:i.id,supplierId:i.supplierId,supplierReturnId,reference,creditDate,amount:requested/100,currency:"GMD",reason,approvalStatus:"Pending",created:new Date().toISOString()};creditNotes().push(x);audit("Recorded supplier credit note","Supplier credit note",x.id,reference+" · "+money(requested)+" · invoice "+i.reference);save();render();return;
 }
 if(f.id==="inv-allocation-form"){
  e.preventDefault();const error=$("inv-allocation-error"),problem=validHistory();if(problem){error.textContent=problem;return;}
  const c=cashEntry($("inv-cash").value),i=invoices().find(x=>x.id===$("inv-target").value),amount=Number($("inv-allocation-amount").value),requested=cents(amount);
  if(!c||!i||c.direction!=="Paid"||c.reversalOf||c.reversedBy||!validDate(c.date)||!window.WBFinanceIntegrity.validCentsAmount(c.amount)||!window.WBFinanceIntegrity.validCentsAmount(amount)){error.textContent="Choose a valid unreversed recorded cash payment and an outstanding invoice, then enter a positive amount.";return;}
  if(c.counterparty&&supplier(i.supplierId)&&String(c.counterparty).trim().toLowerCase()!==String(supplier(i.supplierId).name||"").trim().toLowerCase()){error.textContent="The cash payment party does not match the invoice supplier. Review the payment record; do not force a mismatched allocation.";return;}
  const cashLeft=cents(c.amount)-paymentAllocated(c),invoiceLeft=invoiceBalance(i);
  if(requested>cashLeft||requested>invoiceLeft){error.textContent="Allocation exceeds the remaining unallocated cash payment or the invoice balance.";return;}
  const x={id:uid(),cashTransactionId:c.id,invoiceId:i.id,supplierId:i.supplierId,amount:requested/100,currency:"GMD",created:new Date().toISOString()};
  allocations().push(x);audit("Allocated cash payment to supplier invoice","Payment allocation",x.id,money(requested)+" · cash "+c.id+" · invoice "+i.reference);save();render();return;
 }
});
const style=document.createElement("style");style.textContent=".inv-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:14px 0}.inv-summary article{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px}.inv-summary span,.inv-summary strong{display:block}.inv-summary span{font-size:11px;color:var(--muted)}.inv-summary strong{font-size:18px;margin-top:6px}.inv-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(280px,.9fr);gap:14px;margin-top:14px}.inv-grid .card h2{font-size:15px;margin:0 0 12px}.inv-list{display:grid;gap:9px}.inv-record{display:flex;justify-content:space-between;gap:10px;padding:11px;border:1px solid var(--line);border-radius:10px}.inv-record>div{min-width:0}.inv-record strong,.inv-record small{display:block;overflow-wrap:anywhere}.inv-record small{font-size:11px;color:var(--muted);margin-top:4px}.inv-tag{font-size:10px;background:#edf1f5;padding:5px 7px;border-radius:7px;white-space:nowrap;height:max-content}.inv-empty,.inv-note{font-size:11px;color:var(--muted);line-height:1.55}.inv-empty{text-align:center;padding:16px}.inv-warning{margin:12px 0;padding:12px;border:1px solid #d8a65b;border-radius:9px;background:#fff8e9;color:#735a25;font-size:12px}@media(max-width:760px){.inv-summary{grid-template-columns:1fr}.inv-grid{grid-template-columns:1fr}.inv-record{padding:9px}.inv-tag{white-space:normal}}";document.head.appendChild(style);
const oldShow=window.showPanel;window.showPanel=function(name){oldShow(name);if(name==="invoices")render();};
const oldRender=window.render;window.render=function(){oldRender();if(panel.classList.contains("active"))render();};
render();
})();