(function () {
"use strict";
const MODULES=[
{id:"dashboard",name:"Dashboard",icon:"▦",what:"Your command centre for project activity, status, key figures and shortcuts.",learn:"Read the project status tiles, open a recent project and use a quick action. Demo figures are examples, not live accounts.",task:"Find the project overview and identify where you would open a project."},
{id:"projects",name:"Projects",icon:"▣",what:"Create and manage projects, clients, locations, values, dates and status.",learn:"Open a project record and review its details and status history. Status changes and archiving need a clear reason.",task:"Open a sample project and locate its status and details. Do not delete sample records."},
{id:"estimates",name:"Estimating",icon:"▤",what:"Build cost estimates from work items, quantities, rates and totals.",learn:"Explore estimate structure. Check units, quantities, rates, wastage and totals before relying on a figure.",task:"Find where an estimate is created or reviewed. Treat sample rates as illustrative."},
{id:"calculators",name:"Calculators",icon:"∑",what:"Use construction calculations to support quantities, dimensions and site decisions.",learn:"Choose the relevant calculator, enter values with correct units, then check that the result makes sense.",task:"Open a calculator and identify its input units and result. Do not use practice results as site instructions."},
{id:"settingout",name:"Setting Out",icon:"⌖",what:"Organise setting-out information for positions, dimensions, levels and site layout.",learn:"Review reference dimensions and control points. Verify site benchmarks and measurements independently.",task:"Locate the setting-out workflow and identify the reference information it needs."},
{id:"precision",name:"Precision Centre",icon:"∠",what:"Work with measurement checks, tolerances and accuracy information.",learn:"Understand the difference between a measured value, a design value and an allowed tolerance.",task:"Find a precision check and identify what must be verified before work proceeds."},
{id:"drawings",name:"Drawing Studio",icon:"▧",what:"Access and work with construction drawings and drawing-related information.",learn:"Explore drawing navigation, views and revision information. Confirm you are using the current approved drawing.",task:"Open the drawing area and locate where drawing details or revisions are shown."},
{id:"technical",name:"Technical Workflow",icon:"⌁",what:"Follow structured technical steps and coordinate information across construction activities.",learn:"Follow the sequence, review required inputs and record checks at the appropriate stage.",task:"Locate a technical workflow and identify its first required check."},
{id:"clients",name:"Clients",icon:"♙",what:"Keep client and contract information organised and connected to the right project.",learn:"Review client details and contract records. Keep confidential information within the correct workspace.",task:"Find a client record and identify how it connects to a project or contract."},
{id:"finance",name:"Finance",icon:"◈",what:"Track budgets, costs, payments and financial records with supporting evidence.",learn:"Understand the difference between an estimate, approved commitment, invoice and payment. Follow approval controls.",task:"Locate a finance record and identify its supporting reference. Do not approve or release anything in practice."},
{id:"workforce",name:"Workforce",icon:"♧",what:"Manage people, skills, assignments and attendance for construction work.",learn:"Review a worker profile and understand how skills and project assignments are recorded. Respect permissions and personal data.",task:"Find the workforce area and identify where skills or assignments are displayed."},
{id:"schedule",name:"Schedule",icon:"◷",what:"Plan activities, milestones, expected dates and progress.",learn:"Review a milestone, its planned date and status. Record delays and recovery actions honestly.",task:"Locate a project milestone and identify its planned date and progress status."},
{id:"delivery",name:"Delivery",icon:"◷",what:"Track project delivery milestones, delays, risks and recovery actions.",learn:"Review delivery milestones, evidence, delays and recovery notes. Keep dates and explanations accurate.",task:"Find a delivery milestone and identify its current status and any recorded delay."},
{id:"procurement",name:"Procurement",icon:"▱",what:"Manage suppliers, quotations, purchase orders, deliveries, stock and equipment.",learn:"Compare like-for-like specifications and landed costs. Check delivery evidence before updating stock or settling invoices.",task:"Find a supplier or purchase order and identify where delivery evidence is recorded."},
{id:"reports",name:"Reports",icon:"▥",what:"Understand project, finance, workforce and business performance information.",learn:"Check the reporting period, source records and limitations before sharing a report.",task:"Open Reports and identify which business area you would review first."},
{id:"settings",name:"Settings",icon:"⚙",what:"Manage workspace preferences, company identity, branding and configuration.",learn:"Review the company profile and branding. Only people with permission should change workspace settings.",task:"Find the company profile and identify where the motto and brand colours are set."}
];
const LESSONS=MODULES.filter(m=>document.getElementById("panel-"+m.id)&&document.querySelector('.nav button[data-panel="'+m.id+'"]'));
const KEY="winnerbuild.academy.v1";
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||"{}");return v&&typeof v==="object"?v:{}}catch(_){return {}}};
let state=read(),active=null,step=0,queue=[],queueIndex=0,marked=false;
state.completed=Array.isArray(state.completed)?state.completed:[];
state.practice=state.practice&&typeof state.practice==="object"?state.practice:{};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch(_){return false}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=id=>document.getElementById(id);
function styles(){
if($("wbAcademyStyles"))return;
const st=document.createElement("style");st.id="wbAcademyStyles";
st.textContent=".academy-intro{display:grid;grid-template-columns:1.3fr 1fr;gap:14px;margin-bottom:16px}.academy-hero{background:linear-gradient(125deg,#142b45,#294866);color:#fff;border-radius:14px;padding:20px}.academy-hero h2{margin:0 0 7px;font-size:21px}.academy-hero p{margin:0;color:#d7e2ed;font-size:13px}.academy-progress{display:flex;flex-direction:column;justify-content:center;gap:9px}.academy-track{height:10px;background:#e8edf2;border-radius:20px;overflow:hidden}.academy-track span{display:block;height:100%;background:#d6a84f;width:0}.academy-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.academy-module{display:flex;gap:12px;align-items:flex-start;padding:14px;background:#fff;border:1px solid #e5eaf0;border-radius:12px}.academy-module-icon{width:36px;height:36px;flex:none;display:grid;place-items:center;background:#edf2f7;border-radius:10px;color:#142b45;font-size:18px}.academy-module h3{margin:0 0 4px;font-size:14px}.academy-module p{margin:0 0 9px;color:#6d7b8b;font-size:11px;line-height:1.5}.academy-module button{border:0;border-radius:8px;background:#142b45;color:#fff;padding:8px 11px;font-size:11px;font-weight:700}.academy-done{font-size:10px;color:#39704f;font-weight:700;margin-left:7px}.academy-modebar{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}.academy-coach{position:fixed;z-index:10020;left:50%;bottom:18px;transform:translateX(-50%);width:min(540px,calc(100vw - 24px));background:#fff;border:1px solid #d9e1e9;border-radius:15px;box-shadow:0 16px 60px #0b1d2f55;padding:16px;color:#172536}.academy-coach-top{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:8px}.academy-coach h3{margin:0;font-size:16px}.academy-coach p{margin:7px 0;color:#526273;font-size:13px;line-height:1.5}.academy-coach-actions{display:flex;justify-content:space-between;gap:8px;margin-top:12px}.academy-coach button{border:0;border-radius:8px;padding:9px 13px;font-weight:700;background:#edf1f5;color:#172536}.academy-coach button.primary{background:#142b45;color:#fff}.academy-coach button:disabled{opacity:.45}.academy-count{font-size:10px;color:#6d7b8b}.academy-spotlight{position:relative!important;z-index:10010!important;outline:4px solid #d6a84f!important;outline-offset:4px!important;box-shadow:0 0 0 9999px #0b1d2f70!important;border-radius:8px!important}.academy-teach{margin:0 0 14px;border:1px solid #d6a84f;background:#fff8e9;color:#735a25;border-radius:9px;padding:9px 12px;font-weight:700;font-size:12px}.academy-sandbox{border:1px dashed #d6a84f;background:#fffaf0;border-radius:12px;padding:14px;margin-top:14px}@media(max-width:650px){.academy-intro{grid-template-columns:1fr}.academy-grid{grid-template-columns:1fr}.academy-coach{bottom:10px}.academy-hero{padding:16px}}";
document.head.appendChild(st);
}
function renderPractice(){
const host=$("academyPracticeContent");if(!host)return;
host.innerHTML=LESSONS.map(m=>'<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;padding:8px 0;border-top:1px solid #eadfca;font-size:12px"><span><strong>'+esc(m.name)+'</strong><br><span class="muted">'+esc(m.task)+'</span></span><label style="white-space:nowrap"><input type="checkbox" data-practice="'+m.id+'" '+(state.practice[m.id]?"checked":"")+'> Practised</label></div>').join("");
host.onchange=e=>{const c=e.target.closest("[data-practice]");if(!c)return;state.practice[c.dataset.practice]=c.checked;save();};
}
function render(){
const grid=$("academyModuleGrid");if(!grid)return;
const done=state.completed.length;
$("academyProgressLabel").textContent=done+" of "+MODULES.length+" modules completed";
$("academyProgressBar").style.width=(done/LESSONS.length*100)+"%";
grid.innerHTML=MODULES.map(m=>'<article class="academy-module"><div class="academy-module-icon">'+m.icon+'</div><div><h3>'+esc(m.name)+(state.completed.includes(m.id)?'<span class="academy-done">✓ Completed</span>':"")+'</h3><p>'+esc(m.what)+'</p><button type="button" data-academy-module="'+m.id+'">'+(state.completed.includes(m.id)?"Review lesson":"Start lesson")+'</button></div></article>').join("");
renderPractice();
}
function buildPanel(){
const p=$("panel-academy");if(!p)return;
p.innerHTML='<div class="heading"><div><h1>WinnerBuild Academy</h1><p>Learn by exploring the real app, with a guide beside you.</p></div></div><div class="academy-intro"><div class="academy-hero"><h2>Learn WinnerBuild by doing</h2><p>Follow a guided tour, learn one module at a time, or practise with safe sample scenarios. Your learning progress is kept separately from company records.</p></div><div class="card academy-progress"><strong id="academyProgressLabel">0 of 15 modules completed</strong><div class="academy-track"><span id="academyProgressBar"></span></div><small class="muted">Pause, leave and return whenever you like.</small><button class="btn primary" id="academyStartTour" type="button">Start full guided tour</button></div></div><div class="academy-modebar"><button class="btn secondary" id="academyPracticeMode" type="button">Practice mode</button><button class="btn secondary" id="academyResetProgress" type="button">Reset learning progress</button></div><div class="section-row"><h2>Learn a module</h2><span>15 guided lessons</span></div><div class="academy-grid" id="academyModuleGrid"></div><div class="academy-sandbox" id="academyPracticePanel" hidden><strong>Practice mode · training only</strong><p class="muted" style="font-size:12px">Practice prompts and completion marks are stored only in this browser under WinnerBuild Academy. They do not create, edit, approve or delete company records.</p><div id="academyPracticeContent"></div></div>';
render();
$("academyStartTour").onclick=startTour;
$("academyPracticeMode").onclick=()=>{$("academyPracticePanel").hidden=!$("academyPracticePanel").hidden;renderPractice();};
$("academyResetProgress").onclick=()=>{if(!confirm("Reset Academy lesson progress on this device? Company and project records will not be changed."))return;state.completed=[];state.practice={};save();render();};
$("academyModuleGrid").onclick=e=>{const b=e.target.closest("[data-academy-module]");if(b)startLesson(b.dataset.academyModule);};
}
function targetFor(m,which){
if(which===0)return document.querySelector('.nav button[data-panel="'+m.id+'"]');
const p=$("panel-"+m.id);return p&&(p.querySelector(".heading")||p.querySelector(".card")||p);
}
function clearSpotlight(){document.querySelectorAll(".academy-spotlight").forEach(x=>x.classList.remove("academy-spotlight"));}
function stop(){clearSpotlight();$("academyCoach")?.remove();active=null;step=0;queue=[];render();}
function coach(){
let box=$("academyCoach");if(!box){box=document.createElement("section");box.id="academyCoach";box.className="academy-coach";box.setAttribute("role","dialog");box.setAttribute("aria-live","polite");document.body.appendChild(box);}
const m=LESSONS.find(x=>x.id===active);if(!m)return;
const isTask=step===2;
const explanation=step===0?"This is the "+m.name+" section. The highlighted item opens it. Select Next and the guide will take you there.":step===1?m.what+" "+m.learn:m.task+" This is a learning exercise only; it will not change company records.";
box.innerHTML='<div class="academy-coach-top"><span class="academy-count">'+esc(m.name)+' · Step '+(step+1)+' of 3</span><button type="button" data-coach-exit aria-label="Close tutorial">✕</button></div><h3>'+esc(step===0?"Find "+m.name:step===1?"Explore "+m.name:"Try it: "+m.name)+'</h3><p>'+esc(explanation)+'</p>'+(isTask?'<label style="display:flex;gap:8px;align-items:flex-start;font-size:12px"><input type="checkbox" id="academyTaskDone" '+(marked?"checked":"")+'> I have completed this practice step</label>':"")+'<div class="academy-coach-actions"><button type="button" data-coach-back '+(step===0?"disabled":"")+'>Back</button><span></span><button class="primary" type="button" data-coach-next '+(isTask&&!marked?"disabled":"")+'>'+(isTask?"Complete lesson":"Next")+'</button></div>';
box.querySelector("[data-coach-exit]").onclick=stop;
box.querySelector("[data-coach-back]").onclick=()=>{if(step>0){step--;showStep();}};
box.querySelector("[data-coach-next]").onclick=next;
const cb=box.querySelector("#academyTaskDone");if(cb)cb.onchange=()=>{marked=cb.checked;box.querySelector("[data-coach-next]").disabled=!marked;};
}
function showStep(){
clearSpotlight();
const m=MODULES.find(x=>x.id===active);if(!m)return;
if(step===1&&typeof window.showPanel==="function")window.showPanel(m.id);
const t=targetFor(m,step===0?0:1);if(t){t.classList.add("academy-spotlight");try{t.scrollIntoView({behavior:"smooth",block:"center",inline:"nearest"});}catch(_){}}
coach();
}
function startLesson(id){if(!LESSONS.some(x=>x.id===id))return;active=id;step=0;marked=false;queue=[];showStep();}
function startTour(){queue=LESSONS.map(m=>m.id);queueIndex=0;active=queue[0];step=0;marked=false;showStep();}
function next(){
if(step<2){step++;marked=false;showStep();return;}
if(!marked)return;
if(!state.completed.includes(active))state.completed.push(active);
state.practice[active]=true;save();
if(queue.length&&queueIndex<queue.length-1){queueIndex++;active=queue[queueIndex];step=0;marked=false;showStep();return;}
const all=state.completed.filter(id=>LESSONS.some(m=>m.id===id)).length===LESSONS.length;stop();window.setTimeout(()=>alert(all?"Excellent work. You have completed all 15 WinnerBuild module lessons.":"Lesson completed. Choose another module or resume the full tour."),50);
}
function teachButton(id){
const m=MODULES.find(x=>x.id===id),p=$("panel-"+id);if(!m||!p||p.querySelector(".academy-teach"))return;
const b=document.createElement("button");b.type="button";b.className="academy-teach";b.textContent="✦ Teach me this module";b.onclick=()=>startLesson(id);p.insertBefore(b,p.firstChild);
}
function init(){
styles();
const nav=$("nav");if(nav){let b=nav.querySelector('[data-panel="academy"]');if(!b){b=document.createElement("button");b.type="button";b.dataset.panel="academy";b.innerHTML='<span class="ico">✦</span>Academy';nav.appendChild(b);}b.addEventListener("click",()=>window.showPanel&&window.showPanel("academy"));}
buildPanel();MODULES.forEach(m=>teachButton(m.id));
if(typeof window.showPanel==="function"){const original=window.showPanel;window.showPanel=function(name,...args){original.apply(this,[name,...args]);if(name!=="academy")teachButton(name);};}
const d=$("panel-dashboard");if(d&&!$("academyDashboardCard")){const card=document.createElement("div");card.id="academyDashboardCard";card.className="card";card.style.margin="0 0 15px";card.innerHTML='<div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><strong>New to WinnerBuild?</strong><p class="muted" style="font-size:12px;margin:4px 0 0">Take an interactive tour and learn each module as you go.</p></div><button class="btn primary" type="button">Open WinnerBuild Academy</button></div>';card.querySelector("button").onclick=()=>window.showPanel&&window.showPanel("academy");const brand=$("dashboardBrand");if(brand)brand.insertAdjacentElement("afterend",card);else d.insertBefore(card,d.firstChild);}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.WinnerBuildAcademy={modules:LESSONS.map(m=>({id:m.id,name:m.name})),startLesson:startLesson,startTour:startTour,getProgress:()=>({completed:state.completed.slice(),practice:Object.assign({},state.practice)})};
})();