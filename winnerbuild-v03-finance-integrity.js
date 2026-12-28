/* WinnerBuild v0.3 — shared finance integrity rules.
   Browser-demo safeguards only; not tamper-proof accounting or bank verification. */
(function(){
"use strict";
const validDate=s=>{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s||"")))return false;
 const d=new Date(s+"T00:00:00Z");
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;
};
const cents=n=>Math.round(Number(n)*100);
const validCentsValue=n=>{if(n===null||n===undefined||n==="")return false;const value=Number(n),rounded=cents(value);return Number.isFinite(value)&&Number.isSafeInteger(rounded)&&Math.abs(value*100-rounded)<=1e-7;};
const validCentsAmount=(n,allowZero=false)=>validCentsValue(n)&&(allowZero?Number(n)>=0:Number(n)>0);
function validateCash(rows){
 const issues=[],ids=new Map(),byId=new Map();
 rows.forEach((x,i)=>{
  if(!x||typeof x!=="object"){issues.push("Cash row "+(i+1)+" is not a record.");return;}
  const id=String(x.id||"");
  if(!id)issues.push("A cash transaction is missing its identifier.");
  else{ids.set(id,(ids.get(id)||0)+1);byId.set(id,x);}
  if(!["Received","Paid"].includes(x.direction))issues.push("Cash transaction "+(id||i+1)+" has an invalid direction.");
  if(!validCentsAmount(x.amount))issues.push("Cash transaction "+(id||i+1)+" has an invalid amount; use a positive amount in whole cents.");
  if(!validDate(x.date))issues.push("Cash transaction "+(id||i+1)+" has an invalid date.");
 });
 ids.forEach((count,id)=>{if(count!==1)issues.push("Duplicate cash transaction identifier: "+id+".");});
 rows.forEach(x=>{
  if(!x||!x.id)return;
  if(x.reversalOf&&x.reversedBy)issues.push("A reversal entry cannot itself be reversed; the cash ledger requires a controlled correction workflow.");
  if(x.reversalOf){
   const original=byId.get(String(x.reversalOf));
   if(!original||original===x||original.reversalOf||original.reversedBy!==x.id||
      original.direction===x.direction||cents(original.amount)!==cents(x.amount)||x.date<original.date)
    issues.push("Reversal "+x.id+" does not correctly match its original transaction.");
  }
  if(x.reversedBy){
   const reversal=byId.get(String(x.reversedBy));
   if(!reversal||reversal.reversalOf!==x.id||reversal.direction===x.direction||cents(reversal.amount)!==cents(x.amount)||!validDate(reversal.date)||reversal.date<x.date)
    issues.push("Original transaction "+x.id+" has an invalid reversal link.");
  }
 });
 return [...new Set(issues)];
}
function validateSupplierInvoiceSettlement(invoiceRows,allocationRows,creditRows,cashRows){
 const issues=[],invoices=Array.isArray(invoiceRows)?invoiceRows:[],allocations=Array.isArray(allocationRows)?allocationRows:[],credits=Array.isArray(creditRows)?creditRows:[],cash=Array.isArray(cashRows)?cashRows:[];
 if(!Array.isArray(invoiceRows)||!Array.isArray(allocationRows)||!Array.isArray(creditRows)||!Array.isArray(cashRows))return {ok:false,issues:["Supplier invoice settlement registers are missing or malformed."],rows:[],totals:null};
 const cashIssues=validateCash(cash);if(cashIssues.length)issues.push(...cashIssues.map(x=>"Cash ledger: "+x));
 const unique=(rows,label)=>{const ids=new Map();rows.forEach((x,i)=>{if(!x||typeof x!=="object"||Array.isArray(x)){issues.push(label+" row "+(i+1)+" is malformed.");return;}const id=String(x.id||"");if(!id)issues.push(label+" record is missing its identifier.");else ids.set(id,(ids.get(id)||0)+1);});ids.forEach((n,id)=>{if(n!==1)issues.push(label+" has duplicate identifier "+id+".");});};
 unique(invoices,"Supplier invoice");unique(allocations,"Supplier payment allocation");unique(credits,"Supplier credit note");
 const byInvoice=new Map(invoices.filter(x=>x&&x.id).map(x=>[String(x.id),x])),cashById=new Map(cash.filter(x=>x&&x.id).map(x=>[String(x.id),x])),paidByInvoice=new Map(),allocatedByCash=new Map();
 allocations.forEach((a,i)=>{if(!a||typeof a!=="object"||Array.isArray(a))return;const inv=byInvoice.get(String(a.invoiceId||"")),tx=cashById.get(String(a.cashTransactionId||""));
  if(!inv||invoices.filter(x=>x&&String(x.id)===String(a.invoiceId)).length!==1||!tx||cash.filter(x=>x&&String(x.id)===String(a.cashTransactionId)).length!==1||tx.direction!=="Paid"||tx.reversalOf||!validCentsAmount(a.amount)||a.supplierId!==inv.supplierId||!validDate(tx.date)||!validDate(inv.invoiceDate)||tx.date<inv.invoiceDate){issues.push("Supplier payment allocation "+String(a.id||i+1)+" has an invalid or ambiguous invoice, cash, supplier, date or amount link.");return;}
  const amount=cents(a.amount);allocatedByCash.set(String(tx.id),(allocatedByCash.get(String(tx.id))||0)+amount);if(!tx.reversedBy)paidByInvoice.set(String(inv.id),(paidByInvoice.get(String(inv.id))||0)+amount);
 });
 allocatedByCash.forEach((amount,id)=>{const tx=cashById.get(id);if(!tx||amount>cents(tx.amount))issues.push("Supplier payment allocations exceed cash transaction "+id+".");});
 const creditedByInvoice=new Map();
 credits.forEach((n,i)=>{if(!n||typeof n!=="object"||Array.isArray(n))return;const inv=byInvoice.get(String(n.invoiceId||"")),status=n.approvalStatus||"Approved";
  if(!inv||invoices.filter(x=>x&&String(x.id)===String(n.invoiceId)).length!==1||n.supplierId!==inv.supplierId||!validCentsAmount(n.amount)||!["Pending","Approved","Rejected"].includes(status)){issues.push("Supplier credit note "+String(n.id||i+1)+" has an invalid or ambiguous invoice, supplier, status or amount link.");return;}
  if(status==="Pending")issues.push("Supplier invoice "+String(inv.reference||inv.id)+" has a pending credit note.");if(status==="Approved")creditedByInvoice.set(String(inv.id),(creditedByInvoice.get(String(inv.id))||0)+cents(n.amount));
 });
 let invoiceTotal=0,paidTotal=0,creditTotal=0,outstandingTotal=0;
 const rows=invoices.filter(x=>x&&typeof x==="object"&&!Array.isArray(x)).map(inv=>{const total=validCentsAmount(inv.amount)?cents(inv.amount):NaN,paid=paidByInvoice.get(String(inv.id))||0,credited=creditedByInvoice.get(String(inv.id))||0;
  if(!validCentsAmount(inv.amount))issues.push("Supplier invoice "+String(inv.id||"unknown")+" has an invalid amount.");if(Number.isFinite(total)&&paid+credited>total)issues.push("Supplier invoice "+String(inv.reference||inv.id)+" has payments and approved credits exceeding its total.");
  const balance=Number.isFinite(total)?Math.max(0,total-paid-credited):null;if(Number.isFinite(total)){invoiceTotal+=total;paidTotal+=paid;creditTotal+=credited;if(balance!==null)outstandingTotal+=balance;}
  return {invoiceId:String(inv.id||""),reference:String(inv.reference||""),totalCents:Number.isFinite(total)?total:null,paidCents:paid,creditedCents:credited,balanceCents:balance};
 });
 const uniqueIssues=[...new Set(issues)];return {ok:uniqueIssues.length===0,issues:uniqueIssues,rows,totals:uniqueIssues.length?null:{invoiceCents:invoiceTotal,paidCents:paidTotal,creditedCents:creditTotal,outstandingCents:outstandingTotal}};
}
function effectiveCash(rows){
 const byId=new Map(rows.filter(x=>x&&x.id).map(x=>[String(x.id),x]));
 const validPair=(original,reversal)=>!!(original&&reversal&&original!==reversal&&
  !original.reversalOf&&original.reversedBy===reversal.id&&reversal.reversalOf===original.id&&
  ["Received","Paid"].includes(original.direction)&&["Received","Paid"].includes(reversal.direction)&&
  original.direction!==reversal.direction&&Number.isFinite(Number(original.amount))&&
  Number.isFinite(Number(reversal.amount))&&cents(original.amount)>0&&
  cents(original.amount)===cents(reversal.amount)&&validDate(original.date)&&
  validDate(reversal.date)&&reversal.date>=original.date);
 return rows.filter(x=>{
  if(!x||!x.id)return true;
  if(x.reversalOf){const original=byId.get(String(x.reversalOf));return !validPair(original,x);}
  if(x.reversedBy){const reversal=byId.get(String(x.reversedBy));if(validPair(x,reversal))return false;}
  return true;
 });
}
function snapshot(rows,start,end){
 return rows.filter(x=>x&&validDate(x.date)&&x.date>=start&&x.date<=end)
  .slice().sort((a,b)=>String(a.id).localeCompare(String(b.id)))
  .map(x=>({id:String(x.id),direction:x.direction,amount:cents(x.amount),date:x.date,projectId:String(x.projectId||"")}));
}
function assess(record,rows){
 const issues=validateCash(rows);
 const current=snapshot(rows,record.startDate,record.endDate);
 const saved=Array.isArray(record.transactionSnapshot)?record.transactionSnapshot:null;
 const ids=Array.isArray(record.transactionIds)?record.transactionIds:[];
 const currentIds=current.map(x=>x.id);
 const unique=new Set(currentIds);
 const idSet=new Set(ids.map(String));
 const missing=ids.filter(id=>!unique.has(String(id))).map(String);
 const added=currentIds.filter(id=>!idSet.has(id));
 let changed=[];
 if(saved){
  const savedById=new Map(saved.map(x=>[String(x.id),x]));
  changed=current.filter(x=>{
   const old=savedById.get(x.id);
   return !old||old.direction!==x.direction||Number(old.amount)!==x.amount||old.date!==x.date||String(old.projectId||"")!==x.projectId;
  }).map(x=>x.id);
  saved.forEach(x=>{if(!unique.has(String(x.id))&&!missing.includes(String(x.id)))missing.push(String(x.id));});
 }
 return {stale:issues.length>0||missing.length>0||added.length>0||changed.length>0,missing,added,changed,legacy:!saved,issues};
}
function latestPeriods(records){
 const sorted=records.filter(x=>x&&typeof x==="object"&&!Array.isArray(x)&&validDate(x.startDate)&&validDate(x.endDate)&&x.startDate<=x.endDate)
  .slice().sort((a,b)=>String(a.startDate).localeCompare(String(b.startDate))||String(a.endDate).localeCompare(String(b.endDate))||Number(a.version||0)-Number(b.version||0)||String(a.created||"").localeCompare(String(b.created||""))||String(a.id||"").localeCompare(String(b.id||"")));
 const latest=new Map();
 sorted.forEach(x=>latest.set(x.startDate+"|"+x.endDate,x));
 return [...latest.values()];
}
function validatePeriods(records){
 const issues=[],ids=new Map(),groups=new Map(),byId=new Map();
 if(!Array.isArray(records))return {ok:false,issues:["Reconciliation register is not an array."],latest:[]};
 records.forEach((x,i)=>{
  if(!x||typeof x!=="object"||Array.isArray(x)){issues.push("Reconciliation row "+(i+1)+" is not a valid record.");return;}
  const id=String(x.id||"");
  if(!id)issues.push("A reconciliation record is missing its identifier.");
  else{ids.set(id,(ids.get(id)||0)+1);byId.set(id,x);}
  if(!validDate(x.startDate)||!validDate(x.endDate)||x.startDate>x.endDate)issues.push("Reconciliation "+(id||i+1)+" has an invalid date range.");
  if(x.version!==undefined&&(!Number.isInteger(Number(x.version))||Number(x.version)<1))issues.push("Reconciliation "+(id||i+1)+" has an invalid version number.");
  if(validDate(x.startDate)&&validDate(x.endDate)&&x.startDate<=x.endDate){
   const key=x.startDate+"|"+x.endDate;
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(x);
  }
 });
 ids.forEach((count,id)=>{if(count!==1)issues.push("Duplicate reconciliation identifier: "+id+".");});
 groups.forEach((rows,key)=>{
  const versions=new Map();
  rows.forEach(x=>{if(x.version!==undefined){const v=Number(x.version);versions.set(v,(versions.get(v)||0)+1);}});
  versions.forEach((count,v)=>{if(count>1)issues.push("Duplicate reconciliation version "+v+" for period "+key+".");});
  rows.forEach(x=>{
   if(x.supersedesId){
    const previous=byId.get(String(x.supersedesId));
    if(!previous||previous===x||previous.startDate!==x.startDate||previous.endDate!==x.endDate||
       (x.version!==undefined&&previous.version!==undefined&&Number(previous.version)>=Number(x.version)))
     issues.push("Reconciliation "+String(x.id||"") +" has an invalid supersedes link.");
   }
  });
 });
 const latest=latestPeriods(records);
 for(let i=0;i<latest.length;i++)for(let j=i+1;j<latest.length;j++){
  const a=latest[i],b=latest[j];
  if(!(a.endDate<b.startDate||b.endDate<a.startDate))
   issues.push("Saved reconciliation periods overlap: "+a.startDate+" to "+a.endDate+" and "+b.startDate+" to "+b.endDate+".");
 }
 return {ok:issues.length===0,issues:[...new Set(issues)],latest};
}
function validateObligations(records,projects,cashRows){
 const issues=[],ids=new Map(),projectRows=Array.isArray(projects)?projects:[],cash=Array.isArray(cashRows)?cashRows:[];
 if(!Array.isArray(records))return {ok:false,issues:["Finance obligation register is missing or malformed."],openReceivables:null,openPayables:null,settledUnverified:0};
 let openReceivables=0,openPayables=0,settledUnverified=0;
 records.forEach((x,i)=>{
  if(!x||typeof x!=="object"||Array.isArray(x)){issues.push("Finance obligation row "+(i+1)+" is malformed.");return;}
  const id=String(x.id||"");
  if(!id)issues.push("A finance obligation is missing its identifier.");
  else ids.set(id,(ids.get(id)||0)+1);
  if(!["Receivable","Payable"].includes(x.kind))issues.push("Finance obligation "+(id||i+1)+" has an invalid type.");
  if(typeof x.title!=="string"||!x.title.trim())issues.push("Finance obligation "+(id||i+1)+" has no description.");
  if(!validCentsAmount(x.amount))issues.push("Finance obligation "+(id||i+1)+" has an invalid amount.");
  if(!["Open","Settled"].includes(x.status))issues.push("Finance obligation "+(id||i+1)+" has an invalid status.");
  if(x.dueDate&&!validDate(x.dueDate))issues.push("Finance obligation "+(id||i+1)+" has an invalid due date.");
  if(x.projectId){
   const matches=projectRows.filter(p=>p&&String(p.id)===String(x.projectId));
   if(matches.length!==1)issues.push("Finance obligation "+(id||i+1)+" has a missing or ambiguous project link.");
  }
  if(x.status==="Open"&&validCentsAmount(x.amount)){
   if(x.kind==="Receivable")openReceivables+=Number(x.amount);
   if(x.kind==="Payable")openPayables+=Number(x.amount);
  }
  if(x.status==="Settled"){
   const links=Array.isArray(x.settlementTransactionIds)?x.settlementTransactionIds:[];
   if(!links.length){settledUnverified++;issues.push("Settled obligation "+(id||i+1)+" has no linked cash settlement evidence.");}
   else{
    const linked=links.map(link=>cash.filter(c=>c&&String(c.id)===String(link)));
    if(linked.some(matches=>matches.length!==1)){settledUnverified++;issues.push("Settled obligation "+(id||i+1)+" has a missing or ambiguous cash settlement link.");}
    else{
     const expected=x.kind==="Receivable"?"Received":"Paid",linkedCash=linked.flat();
     const bad=linkedCash.some(c=>c.direction!==expected||c.reversalOf||c.reversedBy||!validCentsAmount(c.amount));
     const linkedCents=linkedCash.reduce((sum,c)=>sum+(validCentsAmount(c.amount)?cents(c.amount):0),0),obligationCents=cents(x.amount);
     if(bad||linkedCents!==obligationCents){settledUnverified++;issues.push("Settled obligation "+(id||i+1)+" has invalid direction/reversal links or linked cash does not exactly equal the obligation amount.");}
    }
   }
  }
 });
 ids.forEach((count,id)=>{if(count!==1)issues.push("Duplicate finance obligation identifier: "+id+".");});
 return {ok:issues.length===0,issues:[...new Set(issues)],openReceivables,openPayables,settledUnverified};
}
function assessEvidence(record,auditEvents){
 const issues=[];
 if(!record||typeof record!=="object"||Array.isArray(record))return {ok:false,issues:["Reconciliation record is malformed."],auditMatches:0,actorRecorded:false,statementEvidenceRecorded:false};
 if(typeof record.id!=="string"||!record.id.trim())issues.push("Reconciliation identifier is missing.");
 if(!validDate(record.startDate)||!validDate(record.endDate)||record.startDate>record.endDate)issues.push("Reconciliation date range is invalid.");
 if(typeof record.created!=="string"||!/^\\d{4}-\\d{2}-\\d{2}T/.test(record.created)||!Number.isFinite(Date.parse(record.created)))issues.push("Reconciliation creation timestamp is missing or invalid.");
 if(!["Matched","Difference found"].includes(record.status))issues.push("Reconciliation outcome is missing or invalid.");
 if(!Array.isArray(record.transactionIds)||!Array.isArray(record.transactionSnapshot))issues.push("Reconciliation transaction evidence snapshot is missing.");
 else{
  const ids=record.transactionIds.map(String),snap=record.transactionSnapshot;
  if(new Set(ids).size!==ids.length)issues.push("Reconciliation transaction identifiers are duplicated.");
  const snapIds=snap.map(x=>x&&String(x.id));
  if(snapIds.length!==ids.length||new Set(snapIds).size!==snapIds.length||ids.some(id=>!snapIds.includes(id)))issues.push("Reconciliation transaction ID list does not match its saved snapshot.");
 }
 const matches=Array.isArray(auditEvents)?auditEvents.filter(x=>x&&x.recordType==="Reconciliation"&&String(x.recordId||"")===String(record.id||"")&&x.action==="Completed reconciliation"&&typeof x.at==="string"&&Number.isFinite(Date.parse(x.at))):[];
 if(matches.length!==1)issues.push(matches.length?"Reconciliation has duplicate completion audit events.":"Reconciliation completion audit event is missing.");
 const actorRecorded=!!(record.createdBy||record.actorId||record.approvedBy);
 const statementEvidenceRecorded=!!(record.statementEvidenceId||record.statementFileHash||record.statementReference);
 if(!actorRecorded)issues.push("No accountable actor or approver is recorded in this local reconciliation record.");
 if(!statementEvidenceRecorded)issues.push("No bank-statement evidence reference or file hash is recorded.");
 return {ok:issues.length===0,issues,auditMatches:matches.length,actorRecorded,statementEvidenceRecorded};
}
function build(rows,start,end,opening,closing){
 const issues=validateCash(rows);
 if(issues.length)return {ok:false,issues};
 if(!validDate(start)||!validDate(end)||start>end)return {ok:false,issues:["Enter a valid chronological reconciliation period."]};
 if(!validCentsValue(opening)||!validCentsValue(closing))return {ok:false,issues:["Opening and closing balances must use valid whole-cent amounts."]};
 const snap=snapshot(rows,start,end);
 const received=snap.filter(x=>x.direction==="Received").reduce((s,x)=>s+x.amount,0)/100;
 const paid=snap.filter(x=>x.direction==="Paid").reduce((s,x)=>s+x.amount,0)/100;
 const expected=Math.round((opening+received-paid)*100)/100;
 const difference=Math.round((closing-expected)*100)/100;
 return {ok:true,ledgerReceived:received,ledgerPaid:paid,expectedClosing:expected,difference,
  status:Math.abs(difference)<0.01?"Matched":"Difference found",
  transactionIds:snap.map(x=>x.id),transactionSnapshot:snap};
}
window.WBFinanceIntegrity={validDate,validCentsValue,validCentsAmount,validateCash,validateSupplierInvoiceSettlement,validateObligations,effectiveCash,assess,assessEvidence,latestPeriods,validatePeriods,build};
})();