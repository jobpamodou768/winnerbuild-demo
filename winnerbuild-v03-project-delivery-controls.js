/* WinnerBuild v0.3 — Project Delivery Controls
   Risks, delay events, controlled variations and recovery plans.
   Local demonstration records only. No automatic contractual entitlement or baseline change. */
(function(){
"use strict";
const panel=document.getElementById("panel-schedule");
if(!panel)return;
const $=id=>document.getElementById(id);
const company=()=>window.company();
const projects=()=>company().projects||[];
const milestones=()=>Array.isArray(company().projectMilestones)?company().projectMilestones:[];
const list=key=>{const c=company();if(!Array.isArray(c[key]))c[key]=[];return c[key];};
const risks=()=>list("projectRisks"),delays=()=>list("projectDelays"),variations=()=>list("projectVariations"),recoveries=()=>list("recoveryPlans");
const uid=prefix=>prefix+"-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>new Date().toISOString().slice(0,10);
const validDate=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+"T00:00:00Z");return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s;};
const days=(a,b)=>Math.max(0,Math.round((new Date(b+"T00:00:00Z")-new Date(a+"T00:00:00Z"))/86400000));
const projectName=id=>(projects().find(p=>String(p.id)===String(id))||{}).name||"Project unavailable";
const milestoneName=id=>(milestones().find(m=>String(m.id)===String(id))||{}).title||"No milestone linked";
const uniqueId=(rows,id)=>!!id&&rows.filter(x=>x&&String(x.id)===String(id)).length===1;
const uniqueProject=id=>uniqueId(projects(),id);
const validMilestone=(id,projectId)=>uniqueId(milestones(),id)&&milestones().filter(m=>String(m.id)===String(id)&&String(m.projectId)===String(projectId)).length===1;
const options=(items,selected,label)=>'<option value="">'+label+'</option>'+items.map(x=>'<option value="'+esc(x.id)+'" '+(String(x.id)===String(selected)?"selected":"")+'>'+esc(x.title||x.name)+'</option>').join("");
const pOptions=()=>options(projects().map(p=>({id:p.id,name:p.name})),"","Choose project");
const mOptions=projectId=>options(milestones().filter(m=>!projectId||String(m.projectId)===String(projectId)).map(m=>({id:m.id,title:m.title})),"","Optional milestone");
const status=(s)=>'<span class="dc-status '+(s==="Approved"||s==="Closed"?"good":s==="Rejected"||s==="Critical"?"bad":s==="Submitted"||s==="High"?"warn":"")+'">'+esc(s)+'</span>';
const field=(label,id,type,extra)=>'<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="'+(type||"text")+'" '+(extra||"")+'></div>';
const select=(label,id,opts)=>'<div class="field"><label for="'+id+'">'+label+'</label><select id="'+id+'">'+opts+'</select></div>';
const area=(label,id,placeholder)=>'<div class="field"><label for="'+id+'">'+label+'</label><textarea id="'+id+'" maxlength="1200" placeholder="'+esc(placeholder||"")+'"></textarea></div>';
const projectSelect=()=>select("Project *","dc-project",pOptions());
const milestoneSelect=()=>select("Related milestone","dc-milestone",mOptions(""));
function styles(){
if($("dc-style"))return;
const s=document.createElement("style");s.id="dc-style";s.textContent=`
.dc-wrap{margin-top:16px;display:grid;gap:14px}.dc-intro{font-size:11px;color:var(--muted);line-height:1.55}
.dc-tabs{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px}.dc-tabs button{border:1px solid var(--line);background:#fff;color:var(--navy);padding:9px 11px;border-radius:8px;font-size:11px;font-weight:700}.dc-tabs button.active{background:var(--navy);color:#fff}
.dc-layout{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(260px,.8fr);gap:14px}.dc-list{display:grid;gap:9px}.dc-item{border:1px solid var(--line);border-radius:10px;padding:12px;min-width:0}.dc-item h3{font-size:13px;margin:0 0 5px}.dc-meta{font-size:11px;color:var(--muted);line-height:1.6;overflow-wrap:anywhere}.dc-row{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.dc-status{display:inline-block;border-radius:20px;padding:4px 8px;font-size:10px;font-weight:700;background:#edf1f5;white-space:nowrap}.dc-status.good{background:#e8f5ee;color:#18764d}.dc-status.warn{background:#fff4df;color:#916313}.dc-status.bad{background:#fff0ed;color:#a34b38}
.dc-formgrid{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}.dc-full{grid-column:1/-1}.dc-empty{padding:16px;text-align:center;color:var(--muted);font-size:12px}.dc-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}.dc-kpis>div{background:#fff;border:1px solid var(--line);border-radius:10px;padding:11px}.dc-kpis strong{display:block;font-size:19px}.dc-kpis small{color:var(--muted);font-size:10px}.dc-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.dc-actions button{font-size:10px;padding:6px 8px}
@media(max-width:760px){.dc-layout{grid-template-columns:1fr}.dc-formgrid{grid-template-columns:1fr}.dc-full{grid-column:auto}.dc-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;document.head.appendChild(s);
}
let tab="risks";
function render(){
styles();
const r=risks(),d=delays(),v=variations(),rp=recoveries();
const openRisks=r.filter(x=>x.status!=="Closed"&&x.status!=="Resolved").length;
const openDelays=d.filter(x=>x.status!=="Closed").length;
const pending=v.filter(x=>x.status==="Draft"||x.status==="Submitted").length;
const pane='<div class="dc-wrap"><section class="notice"><strong>Controlled delivery records:</strong> Risks, delay events and variations are separate records. A reported delay does not automatically grant an extension of time. Only a properly authorised variation may be marked approved; approved dates are recorded as a revised programme reference without overwriting the original baseline.</section><div class="dc-kpis"><div><strong>'+openRisks+'</strong><small>Open risks</small></div><div><strong>'+openDelays+'</strong><small>Open delay events</small></div><div><strong>'+pending+'</strong><small>Variations awaiting decision</small></div><div><strong>'+rp.length+'</strong><small>Recovery plans</small></div></div><div class="card"><div class="dc-tabs">'+[["risks","Risks"],["delays","Delays"],["variations","Variations"],["recovery","Recovery plans"]].map(x=>'<button type="button" data-dc-tab="'+x[0]+'" class="'+(tab===x[0]?"active":"")+'">'+x[1]+'</button>').join("")+'</div><div id="dc-content"></div></div></div>';
let host=$("dc-controls");if(!host){host=document.createElement("div");host.id="dc-controls";panel.appendChild(host);}host.innerHTML=pane;
renderTab();
decorateMilestones();
}
function decorateMilestones(){
const ordered=milestones().slice().sort((a,b)=>(a.plannedStart||"").localeCompare(b.plannedStart||""));
panel.querySelectorAll(".ms-item").forEach((card,index)=>{
const m=ordered[index];if(!m)return;
const riskCount=risks().filter(x=>String(x.milestoneId)===String(m.id)&&x.status!=="Closed"&&x.status!=="Resolved").length;
const delayCount=delays().filter(x=>String(x.milestoneId)===String(m.id)&&x.status!=="Closed").length;
const recoveryCount=recoveries().filter(x=>String(x.milestoneId)===String(m.id)).length;
const baseline=m.plannedEnd||"Not set",revised=m.approvedFinishDate||"No approved date change";
const line=document.createElement("div");line.className="dc-baseline";
line.innerHTML='<div class="dc-meta"><strong>Delivery controls</strong><br>Original finish: '+esc(baseline)+' · Approved revised finish: '+esc(revised)+'<br>Open risks: '+riskCount+' · Open delays: '+delayCount+' · Recovery plans: '+recoveryCount+'</div>';
card.appendChild(line);
});
}
function renderTab(){
const host=$("dc-content");if(!host)return;
if(tab==="risks"){
host.innerHTML='<div class="dc-layout"><div><h2>Project risk register</h2><div class="dc-list">'+(risks().map(x=>'<article class="dc-item"><div class="dc-row"><div><h3>'+esc(x.title)+'</h3><div class="dc-meta">'+esc(projectName(x.projectId))+' · '+esc(milestoneName(x.milestoneId))+'</div></div>'+status(x.status)+'</div><div class="dc-meta">Likelihood: '+esc(x.likelihood)+' / 5 · Impact: '+esc(x.impact)+' / 5 · Rating: '+(Number(x.likelihood)*Number(x.impact))+'/25<br>Owner: '+esc(x.owner||"Not assigned")+' · Review: '+esc(x.reviewDate||"Not set")+'<br>Response: '+esc(x.response||"Not recorded")+'</div></article>').join("")||'<div class="dc-empty">No project risks recorded.</div>')+'</div></div><div><h2>Record a risk</h2><form id="dc-risk"><div class="dc-formgrid">'+projectSelect()+milestoneSelect()+field("Risk title *","dc-title","text",'required maxlength="140"')+select("Likelihood (1–5)","dc-likelihood",[1,2,3,4,5].map(n=>'<option>'+n+'</option>').join(""))+select("Impact (1–5)","dc-impact",[1,2,3,4,5].map(n=>'<option>'+n+'</option>').join(""))+select("Status","dc-status",["Open","Mitigating","Resolved","Closed"].map(x=>'<option>'+x+'</option>').join(""))+field("Responsible person","dc-owner","text",'maxlength="100"')+field("Next review date","dc-review","date")+'<div class="dc-full">'+area("Mitigation / response action","dc-response","What will be done to prevent or reduce this risk?")+'</div></div><button class="btn primary" type="submit">Save risk</button><p class="dc-intro" id="dc-error" role="status"></p></form></div></div>';
}else if(tab==="delays"){
host.innerHTML='<div class="dc-layout"><div><h2>Delay event register</h2><div class="dc-list">'+(delays().map(x=>'<article class="dc-item"><div class="dc-row"><div><h3>'+esc(x.cause)+'</h3><div class="dc-meta">'+esc(projectName(x.projectId))+' · '+esc(milestoneName(x.milestoneId))+'</div></div>'+status(x.status)+'</div><div class="dc-meta">From '+esc(x.startDate)+' to '+esc(x.endDate||"Ongoing")+' · '+(x.endDate?days(x.startDate,x.endDate):"Open")+' calendar day(s)<br>Reported by: '+esc(x.reportedBy||"Not recorded")+' · Notice/reference: '+esc(x.reference||"None")+'<br>Impact: '+esc(x.impact||"Not assessed")+'<br>Mitigation: '+esc(x.mitigation||"Not recorded")+'</div></article>').join("")||'<div class="dc-empty">No delay events recorded.</div>')+'</div></div><div><h2>Record a delay event</h2><form id="dc-delay"><div class="dc-formgrid">'+projectSelect()+milestoneSelect()+field("Cause / event *","dc-cause","text",'required maxlength="180"')+field("Start date *","dc-start","date",'required')+field("End date (leave blank if ongoing)","dc-end","date")+select("Status","dc-status",["Open","Under review","Mitigating","Closed"].map(x=>'<option>'+x+'</option>').join(""))+field("Reported by","dc-reporter","text",'maxlength="100"')+field("Notice / evidence reference","dc-reference","text",'maxlength="120"')+'<div class="dc-full">'+area("Schedule / work impact","dc-impact-text","Which activities, milestones or handovers are affected?")+'</div><div class="dc-full">'+area("Immediate mitigation","dc-mitigation","What has been done or proposed?")+'</div></div><button class="btn primary" type="submit">Save delay event</button><p class="dc-intro" id="dc-error" role="status"></p></form></div></div>';
}else if(tab==="variations"){
host.innerHTML='<div class="dc-layout"><div><h2>Variation register</h2><div class="dc-list">'+(variations().map(x=>'<article class="dc-item"><div class="dc-row"><div><h3>'+esc(x.title)+'</h3><div class="dc-meta">'+esc(projectName(x.projectId))+' · '+esc(milestoneName(x.milestoneId))+'</div></div>'+status(x.status)+'</div><div class="dc-meta">Time impact: '+esc(x.timeImpact||"Not stated")+' · Cost impact: '+esc(x.costImpact||"Not stated")+'<br>Requested finish: '+esc(x.revisedFinish||"No date proposed")+'<br>Decision: '+esc(x.decisionDate||"Not decided")+' · Approver: '+esc(x.approver||"Not recorded")+'<br>Reference: '+esc(x.reference||"Not recorded")+'</div></article>').join("")||'<div class="dc-empty">No variations recorded.</div>')+'</div></div><div><h2>Record a variation</h2><form id="dc-variation"><div class="dc-formgrid">'+projectSelect()+milestoneSelect()+field("Variation title *","dc-title","text",'required maxlength="160"')+select("Decision status","dc-status",["Draft","Submitted","Approved","Rejected"].map(x=>'<option>'+x+'</option>').join(""))+field("Time impact (describe)","dc-time","text",'maxlength="120" placeholder="e.g. 14 calendar days requested"')+field("Cost impact (GMD / describe)","dc-cost","text",'maxlength="120"')+field("Proposed revised milestone finish","dc-finish","date")+field("Decision date","dc-decision","date")+field("Approver / authorised role","dc-approver","text",'maxlength="120"')+field("Approval / instruction reference","dc-reference","text",'maxlength="140"')+'<div class="dc-full">'+area("Scope change and reason *","dc-scope","Describe the requested change, reason, and affected work.")+'</div></div><p class="dc-intro">To record an Approved variation, provide a valid revised finish date, decision date, approver and approval reference. This records the approval evidence supplied; it does not independently verify authority or contractual entitlement.</p><button class="btn primary" type="submit">Save variation</button><p class="dc-intro" id="dc-error" role="status"></p></form></div></div>';
}else{
host.innerHTML='<div class="dc-layout"><div><h2>Recovery plans</h2><div class="dc-list">'+(recoveries().map(x=>'<article class="dc-item"><div class="dc-row"><div><h3>'+esc(x.title)+'</h3><div class="dc-meta">'+esc(projectName(x.projectId))+' · '+esc(milestoneName(x.milestoneId))+'</div></div>'+status(x.status)+'</div><div class="dc-meta">Linked delay: '+esc((delays().find(d=>d.id===x.delayId)||{}).cause||"None")+'<br>Target date: '+esc(x.targetDate||"Not set")+' · Owner: '+esc(x.owner||"Not assigned")+'<br>Actions: '+esc(x.actions)+'<br>Resources: '+esc(x.resources||"Not specified")+'<br>Review: '+esc(x.reviewDate||"Not set")+'</div></article>').join("")||'<div class="dc-empty">No recovery plans recorded.</div>')+'</div></div><div><h2>Create recovery plan</h2><form id="dc-recovery"><div class="dc-formgrid">'+projectSelect()+milestoneSelect()+select("Related delay event","dc-delay-id",options(delays().map(d=>({id:d.id,title:d.cause})),"","Optional delay event"))+field("Plan title *","dc-title","text",'required maxlength="150"')+field("Target recovery date","dc-target","date")+field("Plan owner","dc-owner","text",'maxlength="100"')+field("Review date","dc-review","date")+'<div class="dc-full">'+area("Recovery actions *","dc-actions-text","Sequence the corrective actions, dependencies and responsible trades.")+'</div><div class="dc-full">'+area("Additional resources required","dc-resources","Labour, supervision, plant, materials, shifts or subcontractors. Include quantities where known.")+'</div></div><p class="dc-intro">A recovery plan is a proposal until resources, cost, safety, quality and any required client/contract approvals are confirmed.</p><button class="btn primary" type="submit">Save recovery plan</button><p class="dc-intro" id="dc-error" role="status"></p></form></div></div>';
}
}
panel.addEventListener("click",e=>{const b=e.target.closest("[data-dc-tab]");if(b){tab=b.dataset.dcTab;renderTab();}});
panel.addEventListener("change",e=>{if(e.target.id==="dc-project"){const m=$("dc-milestone");if(m)m.innerHTML=mOptions(e.target.value);}});
panel.addEventListener("submit",e=>{
const f=e.target;if(!f.id.startsWith("dc-"))return;e.preventDefault();
const val=id=>$(id)?.value.trim()||"",projectId=val("dc-project"),milestoneId=val("dc-milestone");
const error=$("dc-error"),fail=msg=>{if(error)error.textContent=msg;};
if(!uniqueProject(projectId)){fail("Choose one uniquely identified project. Missing or duplicate project IDs must be reconciled first.");return;}
if(milestoneId&&!validMilestone(milestoneId,projectId)){fail("The selected milestone must exist exactly once and belong to the selected project. Missing, duplicate or cross-project milestone references are blocked.");return;}
if(f.id==="dc-risk"){
const title=val("dc-title"),likelihood=Number(val("dc-likelihood")),impact=Number(val("dc-impact")),reviewDate=val("dc-review");
if(!title||likelihood<1||likelihood>5||impact<1||impact>5||(reviewDate&&!validDate(reviewDate))){fail("Enter a title, valid risk scores and a valid review date.");return;}
risks().push({id:uid("risk"),projectId,milestoneId,title,likelihood,impact,status:val("dc-status"),owner:val("dc-owner"),reviewDate,response:val("dc-response"),created:new Date().toISOString()});
}else if(f.id==="dc-delay"){
const cause=val("dc-cause"),startDate=val("dc-start"),endDate=val("dc-end");
if(!cause||!validDate(startDate)||(endDate&&(!validDate(endDate)||endDate<startDate))){fail("Enter a cause and valid chronological delay dates.");return;}
delays().push({id:uid("delay"),projectId,milestoneId,cause,startDate,endDate,status:val("dc-status"),reportedBy:val("dc-reporter"),reference:val("dc-reference"),impact:val("dc-impact-text"),mitigation:val("dc-mitigation"),created:new Date().toISOString()});
}else if(f.id==="dc-variation"){
const title=val("dc-title"),scope=val("dc-scope"),decision=val("dc-status"),finish=val("dc-finish"),decisionDate=val("dc-decision"),approver=val("dc-approver"),reference=val("dc-reference");
if(!title||!scope){fail("Enter a variation title and describe the scope change and reason.");return;}
if(decision==="Approved"&&(!milestoneId||!validDate(finish)||!validDate(decisionDate)||!approver||!reference)){fail("An approved variation needs a linked milestone, revised finish date, decision date, approver and approval reference.");return;}
const m=milestones().find(x=>String(x.id)===String(milestoneId));
const item={id:uid("var"),projectId,milestoneId,title,scope,status:decision,timeImpact:val("dc-time"),costImpact:val("dc-cost"),revisedFinish:finish,decisionDate,approver,reference,created:new Date().toISOString()};
if(decision==="Approved"){item.originalFinish=m.plannedEnd||"";item.appliedToProgramme=true;m.approvedFinishDate=finish;m.approvedVariationId=item.id;}
variations().push(item);
}else if(f.id==="dc-recovery"){
const title=val("dc-title"),actions=val("dc-actions-text"),targetDate=val("dc-target"),reviewDate=val("dc-review"),delayId=val("dc-delay-id");
if(!title||!actions||(targetDate&&!validDate(targetDate))||(reviewDate&&!validDate(reviewDate))){fail("Enter a title, recovery actions and valid target/review dates.");return;}
if(delayId&&(!uniqueId(delays(),delayId)||delays().filter(x=>String(x.id)===String(delayId)&&String(x.projectId)===String(projectId)).length!==1)){fail("The selected delay must exist exactly once and belong to this project.");return;}
recoveries().push({id:uid("recovery"),projectId,milestoneId,delayId,title,actions,resources:val("dc-resources"),targetDate,owner:val("dc-owner"),reviewDate,status:"Proposed",created:new Date().toISOString()});
}
save();render();
});
function save(){if(typeof window.save==="function")window.save();}
panel.addEventListener("wb:schedule-rendered",()=>render());
const oldShow=window.showPanel;window.showPanel=function(name){oldShow(name);if(name==="schedule")render();};
const oldRender=window.render;window.render=function(){oldRender();if(panel.classList.contains("active"))render();};
render();
})();