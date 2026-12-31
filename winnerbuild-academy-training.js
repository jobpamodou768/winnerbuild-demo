(function(){
"use strict";
const KEY="winnerbuild.academy.training-project.v1", $=id=>document.getElementById(id);
const initial=()=>({id:"academy-bungalow-001",version:2,name:"Sample three-bedroom bungalow",client:"Academy Practice Client",location:"Brikama, The Gambia",budget:1850000,estimate:{blocks:2400,blockRate:18,cement:85,cementRate:420,labour:320000},schedule:{total:90,foundation:14,structure:28,finishes:35,handover:13,delayDays:0,delayReason:""},workforce:{masons:2,labourers:4,carpenters:2,electricians:1,plumbers:1,absentMasons:0,coverMasons:0},procurement:{supplier:"Practice Building Supplies",blocksOrdered:2400,blocksAccepted:2400,cementOrdered:85,cementAccepted:85},finance:{invoice:0,paid:0,blocksBilled:0,cementBilled:0},done:[],challengeDone:[],appliedChallenges:[],events:[]});
const base=initial();
function read(){try{const x=JSON.parse(localStorage.getItem(KEY)||"null");if(!x||x.id!==base.id)return base;return {...base,...x,estimate:{...base.estimate,...x.estimate},schedule:{...base.schedule,...x.schedule},workforce:{...base.workforce,...x.workforce},procurement:{...base.procurement,...x.procurement},finance:{...base.finance,...x.finance},done:Array.isArray(x.done)?x.done:[],challengeDone:Array.isArray(x.challengeDone)?x.challengeDone:[],appliedChallenges:Array.isArray(x.appliedChallenges)?x.appliedChallenges:[],events:Array.isArray(x.events)?x.events:[]};}catch(_){return base;}}
let d=read();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>"D"+Number(n||0).toLocaleString("en-US",{maximumFractionDigits:2});
const stages=[["brief","Project brief","Set the client, site and practice budget."],["estimate","Estimate & budget","Edit quantities and rates; the project balance recalculates."],["programme","Schedule & milestones","Plan durations and record a delay with its reason."],["people","Workforce & attendance","Allocate trades, record absence and authorised cover."],["orders","Procurement","Order materials against estimated quantities."],["receipt","Delivery inspection","Only accepted goods become available stock."],["accounts","Finance & reconciliation","Match supplier invoice quantities to accepted deliveries."],["review","Reports & project review","Review live variances, delays, shortages and invoice exceptions."]];
const challenges=[
["short","Supplier short-delivers blocks","2,400 blocks were ordered but only 2,250 arrive in acceptable condition.",["Record 2,250 accepted; 150 remain outstanding","Record all 2,400 as received","Pay without checking"],0,"Only accepted goods become available stock. The outstanding 150 remain visible."],
["absence","A mason is absent","One assigned mason does not report to site.",["Mark them present","Record one absence and arrange authorised cover","Delete the worker profile"],1,"Attendance reduces available masons. Cover is shown separately, not silently added to the original allocation."],
["price","Cement price increases","The supplier quotes a higher price before the order is approved.",["Silently overwrite the old estimate","Increase the practice rate and review the budget variance","Order immediately"],1,"A changed rate recalculates the estimate and budget balance. Real commitments require approval."],
["delay","Foundation is delayed","Rain and site access delay foundation work.",["Hide the delay","Record a five-day delay and its cause","Mark foundation complete"],1,"The planned finish moves by five days and the delay appears in the report."],
["invoice","Invoice mismatch","The invoice bills 2,400 blocks, but only 2,250 were accepted.",["Approve the full invoice","Record 2,400 billed blocks and hold unsupported value","Delete the receipt"],1,"The supported block quantity is capped at accepted stock; the disputed amount remains an exception."]
];
const save=()=>{try{d.version=2;localStorage.setItem(KEY,JSON.stringify(d));return true}catch(_){return false}};
const estimateTotal=()=>d.estimate.blocks*d.estimate.blockRate+d.estimate.cement*d.estimate.cementRate+d.estimate.labour;
const stock=()=>({blocks:d.procurement.blocksAccepted,cement:d.procurement.cementAccepted});
const supportedInvoice=()=>Math.min(d.finance.blocksBilled,d.procurement.blocksAccepted)*d.estimate.blockRate+Math.min(d.finance.cementBilled,d.procurement.cementAccepted)*d.estimate.cementRate;
const exceptions=()=>{
const x=[],s=stock(),sum=estimateTotal();
if(sum>d.budget)x.push("Estimate exceeds the practice budget by "+money(sum-d.budget)+".");
if(d.procurement.blocksAccepted<d.estimate.blocks)x.push((d.estimate.blocks-d.procurement.blocksAccepted)+" blocks remain unavailable against the estimate.");
if(d.procurement.cementAccepted<d.estimate.cement)x.push((d.estimate.cement-d.procurement.cementAccepted)+" cement bags remain unavailable against the estimate.");
if(d.schedule.delayDays>0)x.push("Programme delayed by "+d.schedule.delayDays+" day(s): "+(d.schedule.delayReason||"reason not recorded")+".");
if(d.workforce.absentMasons>d.workforce.masons)x.push("Recorded mason absences exceed allocated masons.");
if(d.finance.blocksBilled>d.procurement.blocksAccepted)x.push((d.finance.blocksBilled-d.procurement.blocksAccepted)+" invoiced blocks are unsupported by accepted delivery.");
if(d.finance.cementBilled>d.procurement.cementAccepted)x.push((d.finance.cementBilled-d.procurement.cementAccepted)+" invoiced cement bags are unsupported by accepted delivery.");
if(d.finance.invoice>supportedInvoice())x.push("Supplier invoice exceeds supported accepted-goods value by "+money(d.finance.invoice-supportedInvoice())+".");
if(d.finance.paid>supportedInvoice())x.push("Simulated payments exceed supported accepted-goods value.");
return x;
};
function ready(i){
if(i===0)return !!(d.name.trim()&&d.client.trim()&&d.location.trim()&&d.budget>0);
if(i===1)return estimateTotal()>0&&estimateTotal()<=d.budget&&d.estimate.blocks>0&&d.estimate.cement>0;
if(i===2)return d.schedule.total>0&&d.schedule.foundation+d.schedule.structure+d.schedule.finishes+d.schedule.handover<=d.schedule.total&&d.schedule.delayDays>=0;
if(i===3)return d.workforce.masons>0&&d.workforce.labourers>0&&d.workforce.absentMasons<=d.workforce.masons&&d.workforce.coverMasons>=0;
if(i===4)return d.procurement.blocksOrdered>=d.estimate.blocks&&d.procurement.cementOrdered>=d.estimate.cement;
if(i===5)return d.procurement.blocksAccepted>=0&&d.procurement.blocksAccepted<=d.procurement.blocksOrdered&&d.procurement.cementAccepted>=0&&d.procurement.cementAccepted<=d.procurement.cementOrdered;
if(i===6)return d.finance.invoice>=0&&d.finance.paid>=0&&d.finance.paid<=d.finance.invoice&&d.finance.paid<=supportedInvoice();
return d.done.includes("accounts")&&d.done.includes("receipt");
}
function recordEvent(message){d.events.push({at:new Date().toISOString(),message});if(d.events.length>40)d.events=d.events.slice(-40);}
function invalidateFrom(index){for(const stage of stages.slice(index))d.done=d.done.filter(key=>key!==stage[0]);}
function render(){
const host=$("academyConnectedProject");if(!host)return;
const s=stock(),exc=exceptions(),sum=estimateTotal(),days=d.schedule.foundation+d.schedule.structure+d.schedule.finishes+d.schedule.handover;
host.innerHTML='<div class="wbt-head"><div><small>ACADEMY ONLY · SIMULATED DATA</small><h3>'+esc(d.name)+'</h3><p>'+esc(d.client)+' · '+esc(d.location)+'</p><div class="wbt-progress"><span style="width:'+(d.done.length/8*100)+'%"></span></div><small>'+d.done.length+' of 8 stages completed</small></div><div><small>Practice budget</small><h3>'+money(d.budget)+'</h3><small>Estimate '+money(sum)+' · Balance '+money(d.budget-sum)+'</small></div></div>'+
'<div class="wbt-kpis"><div><small>Accepted blocks in stock</small><b>'+s.blocks.toLocaleString()+'</b></div><div><small>Accepted cement bags</small><b>'+s.cement.toLocaleString()+'</b></div><div><small>Available masons incl. cover</small><b>'+Math.max(0,d.workforce.masons-d.workforce.absentMasons)+d.workforce.coverMasons+'</b></div><div><small>Programme finish</small><b>Day '+(days+d.schedule.delayDays)+'</b></div></div>'+
'<div class="wbt-layout"><div><div class="wbt-stages">'+stages.map((a,i)=>{const status=d.done.includes(a[0])?"Completed":i===0||d.done.includes(stages[i-1][0])?"Ready":"Locked";return '<article><b>'+(i+1)+'</b><div><strong>'+a[1]+'</strong><span class="wbt-status '+status.toLowerCase()+'">'+status+'</span><p>'+a[2]+'</p><button data-wbt-stage="'+i+'" '+(status==="Locked"?"disabled":"")+'>'+(status==="Completed"?"Review":"Open stage")+'</button></div></article>'}).join("")+'</div><section class="wbt-editor" id="wbtEditor"><h4>Start with the project brief</h4><p>Open a stage to enter and check connected training information.</p></section></div>'+
'<aside class="wbt-summary"><h4>Live project position</h4><p>Materials estimate <b>'+money(d.estimate.blocks*d.estimate.blockRate+d.estimate.cement*d.estimate.cementRate)+'</b></p><p>Labour allowance <b>'+money(d.estimate.labour)+'</b></p><p>Blocks received <b>'+s.blocks+'/'+d.procurement.blocksOrdered+'</b></p><p>Cement received <b>'+s.cement+'/'+d.procurement.cementOrdered+'</b></p><p>Supplier invoice <b>'+money(d.finance.invoice)+'</b></p><p>Supported value <b>'+money(supportedInvoice())+'</b></p><p>Paid <b>'+money(d.finance.paid)+'</b></p><p>Unresolved issues <b>'+exc.length+'</b></p><small>Accepted deliveries determine stock and invoice support. All figures are simulated.</small></aside></div>'+
'<section class="wbt-report"><h4>Live exception & impact register</h4>'+(exc.length?'<ul>'+exc.map(v=>'<li>'+esc(v)+'</li>').join("")+'</ul>':'<p>No current exceptions from the entered training data.</p>')+'<h4>Recent simulation activity</h4>'+(d.events.length?'<ul>'+d.events.slice(-5).reverse().map(v=>'<li>'+esc(v.message)+'</li>').join("")+'</ul>':'<p>No changes recorded yet.</p>')+'</section>'+
'<section class="wbt-challenges"><div class="wbt-ch-head"><div><h4>Site challenge room</h4><p>Check a response, then explicitly apply it to the simulated project to see the consequences.</p></div><button id="wbtReset">Reset training project</button></div><div class="wbt-ch-list">'+challenges.map(c=>'<button data-wbt-ch="'+c[0]+'">'+c[1]+(d.appliedChallenges.includes(c[0])?" · Applied":d.challengeDone.includes(c[0])?" ✓":"")+'</button>').join("")+'</div><div id="wbtChallenge"></div></section>';
host.querySelectorAll("[data-wbt-stage]").forEach(b=>b.onclick=()=>openStage(+b.dataset.wbtStage));
host.querySelectorAll("[data-wbt-ch]").forEach(b=>b.onclick=()=>openChallenge(b.dataset.wbtCh));
$("wbtReset").onclick=()=>{if(confirm("Reset only this Academy bungalow simulation and its learning progress?")){d=initial();save();render();}};
}
const field=(key,label,value,type="number",min=0,step="1")=>({key,label,value,type,min,step});
function openStage(i){
const e=$("wbtEditor"),s=stages[i];if(i>0&&!d.done.includes(stages[i-1][0])){e.textContent="Complete the previous stage first.";return;}
let f=[];
if(i===0)f=[field("name","Project name",d.name,"text"),field("client","Client",d.client,"text"),field("location","Site / location",d.location,"text"),field("budget","Practice budget (GMD)",d.budget)];
if(i===1)f=[field("blocks","Estimated blocks",d.estimate.blocks),field("blockRate","Rate per block (GMD)",d.estimate.blockRate),field("cement","Estimated cement bags",d.estimate.cement),field("cementRate","Rate per bag (GMD)",d.estimate.cementRate),field("labour","Labour allowance (GMD)",d.estimate.labour)];
if(i===2)f=[field("totalDays","Total planned days",d.schedule.total),field("foundation","Foundation days",d.schedule.foundation),field("structure","Structure days",d.schedule.structure),field("finishes","Finishes days",d.schedule.finishes),field("handover","Handover days",d.schedule.handover),field("delayDays","Recorded delay days",d.schedule.delayDays),field("delayReason","Delay cause / reason",d.schedule.delayReason,"text")];
if(i===3)f=[field("masons","Allocated masons",d.workforce.masons),field("labourers","Labourers",d.workforce.labourers),field("carpenters","Carpenters",d.workforce.carpenters),field("electricians","Electricians",d.workforce.electricians),field("plumbers","Plumbers",d.workforce.plumbers),field("absentMasons","Masons absent",d.workforce.absentMasons),field("coverMasons","Authorised cover masons",d.workforce.coverMasons)];
if(i===4)f=[field("supplier","Supplier",d.procurement.supplier,"text"),field("blocksOrdered","Blocks ordered",d.procurement.blocksOrdered),field("cementOrdered","Cement bags ordered",d.procurement.cementOrdered)];
if(i===5)f=[field("blocksAccepted","Accepted blocks",d.procurement.blocksAccepted),field("cementAccepted","Accepted cement bags",d.procurement.cementAccepted)];
if(i===6)f=[field("blocksBilled","Blocks billed on invoice",d.finance.blocksBilled),field("cementBilled","Cement bags billed on invoice",d.finance.cementBilled),field("invoice","Supplier invoice total (GMD)",d.finance.invoice),field("paid","Simulated payment total (GMD)",d.finance.paid)];
let explanation=i===5?"Stock available to the training project equals accepted quantities only. Rejected or outstanding goods do not count.":i===6?"Supported value is calculated from the lesser of billed quantity and accepted quantity, multiplied by the estimate rates. Payments cannot exceed that supported value.":i===7?"This report is generated from the current project data. Outstanding issues remain visible; completing this stage does not erase them.":"Changes recalculate the linked project summary and exception register.";
e.innerHTML='<h4>Stage '+(i+1)+': '+s[1]+'</h4><p>'+s[2]+'</p><div class="wbt-form">'+f.map(a=>'<label>'+a.label+'<input id="wbt_'+a.key+'" type="'+a.type+'" '+(a.type==="text"?'':'min="'+a.min+'" step="'+a.step+'"')+' value="'+esc(a.value)+'"></label>').join("")+'</div><p class="wbt-hint">'+explanation+'</p><p id="wbtFeedback" aria-live="polite"></p><button id="wbtSaveStage">Save practice stage & check</button>';
$("wbtSaveStage").onclick=()=>{
const val=k=>$("wbt_"+k)?.value??"",num=k=>Number(val(k));
const before=JSON.stringify(d);
if(i===0){d.name=val("name").trim();d.client=val("client").trim();d.location=val("location").trim();d.budget=num("budget");}
if(i===1)d.estimate={blocks:num("blocks"),blockRate:num("blockRate"),cement:num("cement"),cementRate:num("cementRate"),labour:num("labour")};
if(i===2)d.schedule={...d.schedule,total:num("totalDays"),foundation:num("foundation"),structure:num("structure"),finishes:num("finishes"),handover:num("handover"),delayDays:num("delayDays"),delayReason:val("delayReason").trim()};
if(i===3)d.workforce={...d.workforce,masons:num("masons"),labourers:num("labourers"),carpenters:num("carpenters"),electricians:num("electricians"),plumbers:num("plumbers"),absentMasons:num("absentMasons"),coverMasons:num("coverMasons")};
if(i===4)d.procurement={...d.procurement,supplier:val("supplier").trim(),blocksOrdered:num("blocksOrdered"),cementOrdered:num("cementOrdered")};
if(i===5)d.procurement={...d.procurement,blocksAccepted:num("blocksAccepted"),cementAccepted:num("cementAccepted")};
if(i===6)d.finance={blocksBilled:num("blocksBilled"),cementBilled:num("cementBilled"),invoice:num("invoice"),paid:num("paid")};
if(ready(i)){
if(!d.done.includes(s[0]))d.done.push(s[0]);recordEvent(s[1]+" updated; connected project figures recalculated.");
if(save()){render();openStage(i);$("wbtFeedback").textContent="Checks passed. The next stage is available. Connected effects and exceptions have been recalculated; saved only in Academy data.";}else{d=JSON.parse(before);$("wbtFeedback").textContent="Could not save training data on this device. Your previous saved data has been restored.";}
}else{
d=JSON.parse(before);
$("wbtFeedback").textContent=i===1?"Estimate must be positive and within budget. Check quantities, rates and budget.":i===2?"Milestone durations must fit within the total programme; delay days must be zero or more.":i===3?"Enter valid counts. Absences cannot exceed allocated masons.":i===4?"Purchase quantities must cover the estimate.":i===5?"Accepted quantities cannot exceed ordered quantities.":i===6?"Payments must not exceed the invoice or the supported value of accepted goods.":"Complete all required fields with valid values.";
}
};
}
function openChallenge(id){
const c=challenges.find(x=>x[0]===id),host=$("wbtChallenge");if(!c||!host)return;
host.innerHTML='<h4>'+c[1]+'</h4><p>'+c[2]+'</p><div class="wbt-options">'+c[3].map((o,i)=>'<label><input type="radio" name="wbtAnswer" value="'+i+'"> '+o+'</label>').join("")+'</div><button id="wbtCheckChallenge">Check response</button><p id="wbtChallengeFeedback" aria-live="polite"></p><button id="wbtApplyChallenge" disabled>Apply scenario to training project</button>';
$("wbtCheckChallenge").onclick=()=>{const a=host.querySelector('input[name="wbtAnswer"]:checked'),f=$("wbtChallengeFeedback");if(!a){f.textContent="Choose a response first.";return;}const ok=+a.value===c[4];f.textContent=(ok?"Correct. ":"Review. ")+c[5];if(ok){if(!d.challengeDone.includes(id))d.challengeDone.push(id);save();$("wbtApplyChallenge").disabled=d.appliedChallenges.includes(id);}};
$("wbtApplyChallenge").onclick=()=>{
if(!d.challengeDone.includes(id)||d.appliedChallenges.includes(id))return;
if(id==="short"){d.procurement.blocksAccepted=Math.min(d.procurement.blocksOrdered,2250);invalidateFrom(5);}
if(id==="absence"){d.workforce.absentMasons=Math.min(d.workforce.masons,1);d.workforce.coverMasons=0;invalidateFrom(3);}
if(id==="price"){d.estimate.cementRate=Math.round(d.estimate.cementRate*1.1);invalidateFrom(1);}
if(id==="delay"){d.schedule.delayDays=5;d.schedule.delayReason="Rain and restricted site access";invalidateFrom(2);}
if(id==="invoice"){d.finance.blocksBilled=d.procurement.blocksOrdered;d.finance.invoice=d.finance.blocksBilled*d.estimate.blockRate+d.finance.cementBilled*d.estimate.cementRate;d.finance.paid=Math.min(d.finance.paid,supportedInvoice());invalidateFrom(6);}
d.appliedChallenges.push(id);recordEvent("Applied site challenge: "+c[1]+". Review downstream stages and exceptions.");if(save()){render();openChallenge(id);$("wbtChallengeFeedback").textContent="Scenario applied. The linked project, downstream checks and exception register have updated."; $("wbtApplyChallenge").disabled=true;}
};
}
function init(){
const panel=$("panel-academy");if(!panel||$("academyConnectedProject"))return;
const style=document.createElement("style");style.textContent=".wbt-head{display:flex;justify-content:space-between;gap:15px;padding:14px;background:#f4f6f9;border-radius:12px}.wbt-head h3{margin:6px 0}.wbt-head small{font-size:11px;color:#64748b}.wbt-progress{height:8px;background:#e1e7ed;border-radius:8px;overflow:hidden;margin:10px 0 4px;max-width:350px}.wbt-progress span{display:block;height:100%;background:#d6a84f}.wbt-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:10px}.wbt-kpis>div{padding:10px;border:1px solid #e1e7ed;border-radius:9px;display:grid;gap:5px}.wbt-kpis small{font-size:10px;color:#64748b}.wbt-kpis b{font-size:16px}.wbt-layout{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(210px,.8fr);gap:12px;margin-top:12px}.wbt-stages{display:grid;gap:8px}.wbt-stages article{display:flex;gap:10px;padding:11px;border:1px solid #e1e7ed;border-radius:10px}.wbt-stages article>b{background:#f5e8c8;border-radius:50%;width:27px;height:27px;display:grid;place-items:center;flex:none}.wbt-stages article>div{flex:1;min-width:0}.wbt-stages p,.wbt-challenges p{font-size:12px;color:#64748b;margin:5px 0}.wbt-status{float:right;font-size:10px;padding:3px 6px;border-radius:10px;background:#edf1f5}.wbt-status.completed{background:#e0f1e8;color:#17633d}.wbt-status.ready{background:#f8edcf;color:#785718}.wbt-stages button,.wbt-editor button,.wbt-challenges button{border:0;border-radius:7px;padding:8px 10px;background:#142b45;color:white;font-weight:700}.wbt-stages button:disabled,.wbt-challenges button:disabled{opacity:.4}.wbt-summary,.wbt-editor,.wbt-challenges,.wbt-report{border:1px solid #e1e7ed;border-radius:11px;padding:13px;margin-top:12px}.wbt-summary p{display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #e8edf2;padding:5px 0;margin:0;font-size:12px}.wbt-summary small,.wbt-hint{font-size:10px;color:#64748b}.wbt-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.wbt-form label{display:grid;gap:4px;font-size:12px;font-weight:700}.wbt-form input{width:100%;min-width:0;padding:9px;border:1px solid #cbd5df;border-radius:7px}.wbt-editor>p{font-size:12px;color:#64748b}.wbt-ch-head{display:flex;justify-content:space-between;gap:10px;align-items:center}.wbt-ch-list{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.wbt-ch-list button{font-size:11px;background:#edf1f5;color:#26394d}.wbt-options{display:grid;gap:7px;margin:10px 0}.wbt-options label{font-size:12px;border:1px solid #e1e7ed;border-radius:7px;padding:9px}.wbt-challenges #wbtChallengeFeedback,.wbt-editor #wbtFeedback{font-size:12px;font-weight:700;color:#17633d}.wbt-report ul{padding-left:20px}.wbt-report li{font-size:12px;margin:6px 0}.wbt-report p{font-size:12px;color:#64748b}@media(max-width:650px){.wbt-layout{grid-template-columns:1fr}.wbt-head{flex-direction:column}.wbt-form{grid-template-columns:1fr}.wbt-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.wbt-ch-list{grid-template-columns:repeat(2,minmax(0,1fr))}.wbt-ch-head{align-items:flex-start;flex-direction:column}}";
document.head.appendChild(style);
const section=document.createElement("section");section.style.cssText="margin-top:18px;border:1px solid #dfe6ed;border-radius:15px;padding:14px;background:white";section.innerHTML='<div class="section-row"><h2>Connected Bungalow Project</h2><span>8 linked stages · 5 applied site scenarios</span></div><p style="font-size:13px;color:#64748b">A practice construction project with linked estimating, programme, attendance, procurement, accepted stock, supplier invoice checks and a live exception report. All changes stay in a dedicated Academy-only local storage record.</p><div id="academyConnectedProject"></div>';
const lab=$("academyLabPanel");if(lab)lab.insertAdjacentElement("beforebegin",section);else panel.appendChild(section);render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.WinnerBuildAcademyTraining={getProject:()=>JSON.parse(JSON.stringify(d)),getExceptions:()=>exceptions(),getSupportedInvoice:supportedInvoice,reset:()=>{d=initial();save();render();}};
})();