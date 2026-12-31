(function(){
"use strict";
const KEY="winnerbuild.academy.training-project.v1", $=id=>document.getElementById(id);
const initial=()=>({id:"academy-bungalow-001",name:"Sample three-bedroom bungalow",client:"Academy Practice Client",location:"Brikama, The Gambia",budget:1850000,estimate:{blocks:2400,blockRate:18,cement:85,cementRate:420,labour:320000},schedule:{total:90,foundation:14,structure:28,finishes:35,handover:13},workforce:{masons:2,labourers:4,carpenters:2,electricians:1,plumbers:1},procurement:{supplier:"Practice Building Supplies",blocksOrdered:2400,blocksAccepted:2400,cementOrdered:85,cementAccepted:85},finance:{invoice:0,paid:0},done:[],challengeDone:[]});
const read=()=>{try{let x=JSON.parse(localStorage.getItem(KEY)||"null");return x&&x.id==="academy-bungalow-001"?x:initial()}catch(_){return initial()}};
let d=read();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const stages=[
["brief","Project brief","Set the client, site and budget."],
["estimate","Estimate & budget","Build a material and labour estimate and compare it with the budget."],
["programme","Schedule & milestones","Plan foundation, structure, finishes and handover."],
["people","Workforce","Allocate trades and labour to the project."],
["orders","Procurement","Order materials against the estimate."],
["receipt","Delivery inspection","Reconcile ordered and accepted quantities."],
["accounts","Finance & reconciliation","Compare supplier invoice and simulated payments."],
["review","Reports & project review","Review the linked project and unresolved exceptions."]
];
const challenges=[
["short","Supplier short-delivers blocks","2,400 blocks were ordered but only 2,250 arrive in acceptable condition.",["Record 2,250 accepted and 150 outstanding; notify supplier","Record all 2,400 as received","Pay without checking"],0,"Only accepted goods count as received stock. Keep the shortage visible and follow up."],
["absence","A mason is absent","One assigned mason does not report to site.",["Mark them present","Record the absence, assess impact and arrange authorised cover","Delete the worker profile"],1,"Attendance must reflect reality. Record impact and an accountable recovery action."],
["price","Cement price increases","The supplier quotes a higher price before the order is approved.",["Silently overwrite the old estimate","Compare like-for-like prices, record variance and obtain approval","Order immediately"],1,"Preserve the original estimate and obtain required approval before commitment."],
["delay","Foundation is delayed","Rain and site access delay foundation work.",["Change the date without explanation","Record cause, impact, owner and realistic recovery action","Mark it complete"],1,"A useful delay record explains cause and impact and assigns recovery."],
["invoice","Invoice mismatch","The invoice bills 2,400 blocks, but only 2,250 were accepted.",["Approve the full invoice","Hold the disputed amount and match invoice to order and receipt","Delete the receipt"],1,"Verify invoices against accepted delivery evidence; do not pay unsupported quantities."]
];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(d));return true}catch(_){return false}};
const total=()=>d.estimate.blocks*d.estimate.blockRate+d.estimate.cement*d.estimate.cementRate+d.estimate.labour;
function ready(i){
if(i===0)return !!(d.name.trim()&&d.client.trim()&&d.location.trim()&&d.budget>0);
if(i===1)return total()>0&&total()<=d.budget;
if(i===2)return d.schedule.total>0&&d.schedule.foundation+d.schedule.structure+d.schedule.finishes+d.schedule.handover<=d.schedule.total;
if(i===3)return d.workforce.masons>0&&d.workforce.labourers>0;
if(i===4)return d.procurement.blocksOrdered>=d.estimate.blocks&&d.procurement.cementOrdered>=d.estimate.cement;
if(i===5)return d.procurement.blocksAccepted>0&&d.procurement.blocksAccepted<=d.procurement.blocksOrdered&&d.procurement.cementAccepted<=d.procurement.cementOrdered;
if(i===6)return d.finance.invoice>=0&&d.finance.paid>=0&&d.finance.paid<=d.finance.invoice;
return d.done.includes("accounts")&&d.done.includes("receipt");
}
function render(){
const host=$("academyConnectedProject");if(!host)return;
const materials=d.estimate.blocks*d.estimate.blockRate+d.estimate.cement*d.estimate.cementRate;
host.innerHTML='<div class="wbt-head"><div><small>ACADEMY ONLY · SIMULATED DATA</small><h3>'+esc(d.name)+'</h3><p>'+esc(d.client)+' · '+esc(d.location)+'</p><div class="wbt-progress"><span style="width:'+(d.done.length/8*100)+'%"></span></div><small>'+d.done.length+' of 8 stages completed</small></div><div><small>Practice budget</small><h3>D'+d.budget.toLocaleString("en-US")+'</h3><small>Current estimate D'+total().toLocaleString("en-US")+'</small></div></div><div class="wbt-layout"><div><div class="wbt-stages">'+stages.map((s,i)=>{let status=d.done.includes(s[0])?"Completed":i===0||d.done.includes(stages[i-1][0])?"Ready":"Locked";return '<article><b>'+(i+1)+'</b><div><strong>'+s[1]+'</strong><span class="wbt-status '+status.toLowerCase()+'">'+status+'</span><p>'+s[2]+'</p><button data-wbt-stage="'+i+'" '+(status==="Locked"?"disabled":"")+'>'+(status==="Completed"?"Review":"Open stage")+'</button></div></article>'}).join("")+'</div><section class="wbt-editor" id="wbtEditor"><h4>Start with the project brief</h4><p>Open a stage to enter and check connected training information.</p></section></div><aside class="wbt-summary"><h4>Linked project summary</h4><p>Materials <b>D'+materials.toLocaleString("en-US")+'</b></p><p>Labour <b>D'+d.estimate.labour.toLocaleString("en-US")+'</b></p><p>Budget balance <b>D'+(d.budget-total()).toLocaleString("en-US")+'</b></p><p>Blocks <b>'+d.procurement.blocksAccepted+'/'+d.procurement.blocksOrdered+'</b></p><p>Cement <b>'+d.procurement.cementAccepted+'/'+d.procurement.cementOrdered+'</b></p><p>Invoice <b>D'+d.finance.invoice.toLocaleString("en-US")+'</b></p><p>Paid <b>D'+d.finance.paid.toLocaleString("en-US")+'</b></p><small>Training figures only. Not live stock, payroll, invoices, payments or company records.</small></aside></div><section class="wbt-challenges"><div class="wbt-ch-head"><div><h4>Site challenge room</h4><p>Resolve realistic issues using the same bungalow project.</p></div><button id="wbtReset">Reset training project</button></div><div class="wbt-ch-list">'+challenges.map(c=>'<button data-wbt-ch="'+c[0]+'">'+c[1]+(d.challengeDone.includes(c[0])?" ✓":"")+'</button>').join("")+'</div><div id="wbtChallenge"></div></section>';
host.querySelectorAll("[data-wbt-stage]").forEach(b=>b.onclick=()=>openStage(+b.dataset.wbtStage));
host.querySelectorAll("[data-wbt-ch]").forEach(b=>b.onclick=()=>openChallenge(b.dataset.wbtCh));
$("wbtReset").onclick=()=>{if(confirm("Reset only this Academy bungalow simulation and its progress?")){d=initial();save();render();}};
}
function openStage(i){
const e=$("wbtEditor"),s=stages[i];if(i>0&&!d.done.includes(stages[i-1][0])){e.textContent="Complete the previous stage first.";return;}
const forms=[
[['name','Project name',d.name,'text'],['client','Client',d.client,'text'],['location','Site / location',d.location,'text'],['budget','Practice budget (GMD)',d.budget,'number']],
[['blocks','Blocks quantity',d.estimate.blocks],['blockRate','Rate per block (GMD)',d.estimate.blockRate],['cement','Cement bags',d.estimate.cement],['cementRate','Rate per bag (GMD)',d.estimate.cementRate],['labour','Labour allowance (GMD)',d.estimate.labour]],
[['totalDays','Total planned days',d.schedule.total],['foundation','Foundation days',d.schedule.foundation],['structure','Structure days',d.schedule.structure],['finishes','Finishes days',d.schedule.finishes],['handover','Handover days',d.schedule.handover]],
[['masons','Masons',d.workforce.masons],['labourers','Labourers',d.workforce.labourers],['carpenters','Carpenters',d.workforce.carpenters],['electricians','Electricians',d.workforce.electricians],['plumbers','Plumbers',d.workforce.plumbers]],
[['supplier','Supplier',d.procurement.supplier,'text'],['blocksOrdered','Blocks ordered',d.procurement.blocksOrdered],['cementOrdered','Cement bags ordered',d.procurement.cementOrdered]],
[['blocksAccepted','Blocks accepted',d.procurement.blocksAccepted],['cementAccepted','Cement bags accepted',d.procurement.cementAccepted]],
[['invoice','Supplier invoice total (GMD)',d.finance.invoice],['paid','Simulated payment total (GMD)',d.finance.paid]],[]
];
e.innerHTML='<h4>Stage '+(i+1)+': '+s[1]+'</h4><p>'+s[2]+'</p><div class="wbt-form">'+(forms[i].length?forms[i].map(f=>'<label>'+f[1]+'<input id="wbt_'+f[0]+'" type="'+(f[3]||"number")+'" '+(f[3]==="text"?"":"min='0'")+' value="'+esc(f[2])+'"></label>').join(""):'<p>Review the completed project, source records and any unresolved exceptions before producing a report.</p>')+'</div><p id="wbtFeedback" aria-live="polite"></p><button id="wbtSaveStage">Save practice stage & check</button>';
$("wbtSaveStage").onclick=()=>{
const val=k=>$( "wbt_"+k)?.value??"",num=k=>Number(val(k));
if(i===0){d.name=val("name").trim();d.client=val("client").trim();d.location=val("location").trim();d.budget=num("budget")}
if(i===1)d.estimate={blocks:num("blocks"),blockRate:num("blockRate"),cement:num("cement"),cementRate:num("cementRate"),labour:num("labour")};
if(i===2)d.schedule={total:num("totalDays"),foundation:num("foundation"),structure:num("structure"),finishes:num("finishes"),handover:num("handover")};
if(i===3)d.workforce={masons:num("masons"),labourers:num("labourers"),carpenters:num("carpenters"),electricians:num("electricians"),plumbers:num("plumbers")};
if(i===4){d.procurement.supplier=val("supplier");d.procurement.blocksOrdered=num("blocksOrdered");d.procurement.cementOrdered=num("cementOrdered")}
if(i===5){d.procurement.blocksAccepted=num("blocksAccepted");d.procurement.cementAccepted=num("cementAccepted")}
if(i===6)d.finance={invoice:num("invoice"),paid:num("paid")};
if(ready(i)){if(!d.done.includes(s[0]))d.done.push(s[0]);save();render();openStage(i);$("wbtFeedback").textContent="Checks passed. The next stage is now available. Saved only in Academy training data."}
else{$("wbtFeedback").textContent=i===1?"Estimate must be positive and within budget. Check quantities, rates and budget.":i===2?"Milestone days must be positive and fit within the total programme.":i===4?"Purchase quantities must cover the estimate.":i===5?"Accepted quantities cannot exceed ordered quantities.":i===6?"Simulated payment cannot exceed the invoice.":"Complete required fields with valid values."}
};
}
function openChallenge(id){
const c=challenges.find(x=>x[0]===id),host=$("wbtChallenge");if(!c||!host)return;
host.innerHTML='<h4>'+c[1]+'</h4><p>'+c[2]+'</p><div class="wbt-options">'+c[3].map((o,i)=>'<label><input type="radio" name="wbtAnswer" value="'+i+'"> '+o+'</label>').join("")+'</div><button id="wbtCheckChallenge">Check response</button><p id="wbtChallengeFeedback"></p>';
$("wbtCheckChallenge").onclick=()=>{const a=host.querySelector('input[name="wbtAnswer"]:checked'),f=$("wbtChallengeFeedback");if(!a){f.textContent="Choose a response first.";return}const ok=+a.value===c[4];f.textContent=(ok?"Correct. ":"Review. ")+c[5];if(ok&&!d.challengeDone.includes(id)){d.challengeDone.push(id);save();}};
}
function init(){
const panel=$("panel-academy");if(!panel||$("academyConnectedProject"))return;
const style=document.createElement("style");style.textContent=".wbt-head{display:flex;justify-content:space-between;gap:15px;padding:14px;background:#f4f6f9;border-radius:12px}.wbt-head h3{margin:6px 0}.wbt-head small{font-size:11px;color:#64748b}.wbt-progress{height:8px;background:#e1e7ed;border-radius:8px;overflow:hidden;margin:10px 0 4px;max-width:350px}.wbt-progress span{display:block;height:100%;background:#d6a84f}.wbt-layout{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(210px,.8fr);gap:12px;margin-top:12px}.wbt-stages{display:grid;gap:8px}.wbt-stages article{display:flex;gap:10px;padding:11px;border:1px solid #e1e7ed;border-radius:10px}.wbt-stages article>b{background:#f5e8c8;border-radius:50%;width:27px;height:27px;display:grid;place-items:center;flex:none}.wbt-stages article>div{flex:1;min-width:0}.wbt-stages p,.wbt-challenges p{font-size:12px;color:#64748b;margin:5px 0}.wbt-status{float:right;font-size:10px;padding:3px 6px;border-radius:10px;background:#edf1f5}.wbt-status.completed{background:#e0f1e8;color:#17633d}.wbt-status.ready{background:#f8edcf;color:#785718}.wbt-stages button,.wbt-editor button,.wbt-challenges button{border:0;border-radius:7px;padding:8px 10px;background:#142b45;color:white;font-weight:700}.wbt-stages button:disabled{opacity:.35}.wbt-summary,.wbt-editor,.wbt-challenges{border:1px solid #e1e7ed;border-radius:11px;padding:13px;margin-top:12px}.wbt-summary p{display:flex;justify-content:space-between;border-bottom:1px solid #e8edf2;padding:5px 0;margin:0;font-size:12px}.wbt-summary small{font-size:10px;color:#64748b}.wbt-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.wbt-form label{display:grid;gap:4px;font-size:12px;font-weight:700}.wbt-form input{width:100%;min-width:0;padding:9px;border:1px solid #cbd5df;border-radius:7px}.wbt-editor>p{font-size:12px;color:#64748b}.wbt-ch-head{display:flex;justify-content:space-between;gap:10px;align-items:center}.wbt-ch-list{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.wbt-ch-list button{font-size:11px;background:#edf1f5;color:#26394d}.wbt-options{display:grid;gap:7px;margin:10px 0}.wbt-options label{font-size:12px;border:1px solid #e1e7ed;border-radius:7px;padding:9px}.wbt-challenges #wbtChallengeFeedback,.wbt-editor #wbtFeedback{font-size:12px;font-weight:700;color:#17633d}@media(max-width:650px){.wbt-layout{grid-template-columns:1fr}.wbt-head{flex-direction:column}.wbt-form{grid-template-columns:1fr}.wbt-ch-list{grid-template-columns:repeat(2,minmax(0,1fr))}.wbt-ch-head{align-items:flex-start;flex-direction:column}}";
document.head.appendChild(style);
const section=document.createElement("section");section.style.cssText="margin-top:18px;border:1px solid #dfe6ed;border-radius:15px;padding:14px;background:white";section.innerHTML='<div class="section-row"><h2>Connected Bungalow Project</h2><span>8 linked stages · 5 site challenges</span></div><p style="font-size:13px;color:#64748b">Run one realistic sample construction project from brief to final report. Every stage shares the same practice data. All changes stay in a dedicated Academy-only local storage record.</p><div id="academyConnectedProject"></div>';
const lab=$("academyLabPanel");if(lab)lab.insertAdjacentElement("beforebegin",section);else panel.appendChild(section);render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.WinnerBuildAcademyTraining={getProject:()=>JSON.parse(JSON.stringify(d)),reset:()=>{d=initial();save();render()}};
})();