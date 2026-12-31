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

const LESSON_STEPS={
dashboard:[
["Company workspace","#dashboardBrand","This identifies the active company workspace. Confirm the company before interpreting any dashboard figures."],
["Quick actions",".dashboard-actions","These shortcuts open common tasks. They are navigation shortcuts, not approvals or completed work."],
["Project status","#dashboardStatusSummary","Status tiles summarise project stages. Open the project register to verify the individual records."],
["Pinned and recent projects","#project-shortlist","Pinned projects are kept easy to reach. Recent records help you return to current work."],
["Activity history","#activity","Activity gives a short record of changes. Open the source record before acting on an important update."]
],
projects:[
["Project register","#panel-projects","This is the selected workspace's project register. Each row represents a project."],
["Search and filter","#projectSearch","Search the register by project information. Clear the search to restore the full list."],
["Review project columns","#allProjects","Compare project name, client, location, start date, contract value and status. Check you have the correct project."],
["Open a new project form","button[onclick='openProjectModal()']","The New project action opens the project form. A real project needs accurate identity, client, location and planned start information."],
["Project information form","#projectForm","Inspect the fields and understand what each one means. Do not save a practice record in the public demo."],
["Status and change reason","#pStatusReason","An existing project's status change needs a reason. This preserves context in the status history."]
],
estimates:[
["Estimate register","#wbEstimateList","Saved estimates appear here. Review the title, client, location, status and total."],
["Estimate summary","#wbEstimateSummary","The summary shows saved estimate counts and planning values. It is not approved revenue or cash."],
["Estimate editor","#wbEstimateEditor","The editor contains estimate identity, assumptions, exclusions and cost build-up."],
["Cost line items","#wbEstimateItems","Each line needs a clear description, quantity, unit, rate and appropriate wastage. Keep units consistent."],
["Calculated totals","#wbEstimateTotals","Totals are calculated from line items, contingency and discount. Check the source inputs before trusting the total."],
["Estimate status","#wbEStatus","Draft and Ready for review describe workflow state. They do not by themselves approve a contract."]
],
clients:[
["Client and contract workspace","#ccClientsPane","This area keeps client profiles and contract records together."],
["Client profile form","#ccClientForm","A client profile captures the name, type, contact details, location and optional notes. Collect only necessary information."],
["Client identity","#ccName","Use a clear client or organisation name and the correct client type. Avoid duplicate profiles."],
["Contract form","#ccContractForm","Contracts should capture scope, value, dates, status and terms."],
["Link the contract","#ccCClient","Choose the correct client and project. Incorrect links distort responsibility and reporting."]
],
workforce:[
["Workforce workspace","#wf-content","This module brings together worker profiles and work-related records. Protect personal information."],
["Worker profile form","#wf-worker-form","Profiles capture a person's display name, trade, skills and relevant work information."],
["Worker identity and trade","#wf-name","Use an accurate name and trade. Skills should reflect actual capability and evidence."],
["Project assignment","#wf-assignment-form","Assignments link a person to a particular project and role. Check task and dates."],
["Attendance and progress","#wf-attendance-form","Records should reflect what happened, when it happened and the relevant project."],
["Pay controls","#wf-pay-form","Pay records are sensitive. Supporting evidence and independent approval controls must be respected."]
],
procurement:[
["Procurement workspace","#pr-content","Procurement connects suppliers, inventory, purchase orders, deliveries and equipment records."],
["Supplier register","#pr-supplier-form","Supplier records identify who provides goods or services. Keep contact information accurate and relevant."],
["Inventory item form","#pr-item-form","An item needs a clear name and unit. Opening stock and reorder levels must be based on checked quantities."],
["Purchase order form","#pr-order-form","A purchase order records what is ordered, from whom and for which project."],
["Goods receipt form","#pr-receipt-form","Compare delivered quantity and condition against the order. Record accepted and rejected quantities accurately."],
["Equipment lifecycle","#pr-lifecycle-update-form","Equipment allocation, maintenance, usage and disposal need linked evidence."]
],
finance:[
["Finance overview","#fin-content","Finance includes cash, obligations, invoices and reconciliation. Every amount needs context and evidence."],
["Cash transaction form","#fin-cash-form","A cash entry records money actually received or paid. It is not an estimate, invoice or promise."],
["Amount and direction","#fin-amount","Use a positive amount and choose Received or Paid correctly. Direction changes how the cash movement is interpreted."],
["Project reference","#fin-project","Link a cash entry to the right project where appropriate. Keep a useful reference and supporting evidence."],
["Supplier invoice workflow","#fin-invoice-form","Check supplier, order, delivery evidence, quantities and rates before payment."],
["Statement reconciliation","#fin-reconcile-form","Compare the ledger with an independent statement for the same period. Investigate differences."],
["Separation of duties","#fin-content","Preparing or changing a transaction is different from approving or releasing it. Never bypass required controls."]
],

schedule:[
["Schedule workspace","#panel-schedule","The schedule organises planned activities and milestones. Review the actual controls available in this version."],
["Milestones and dates","#panel-schedule","A milestone should have a clear description, responsible party and planned date."],
["Dependencies","#panel-schedule","Some activities cannot begin until earlier work is complete. Identify the predecessor tasks before changing dates."],
["Delay and recovery","#panel-schedule","When dates slip, record the cause, impact, owner and a realistic recovery action."]
],
delivery:[
["Delivery control workspace","#panel-delivery","This area tracks execution, progress, risks and delays. Review only the functions available in this build."],
["Milestone records","#panel-delivery","A milestone needs a clear description, target date, project and status."],
["Delay and risk evidence","#panel-delivery","A risk may happen; a delay is already affecting delivery. Record cause, impact and responsible follow-up."],
["Recovery action","#panel-delivery","A recovery action should be specific, assigned and checked against a realistic revised plan."]
],
reports:[
["Reports workspace","#panel-reports","Reports bring information together but do not replace the source records."],
["Reporting scope","#panel-reports","Check which project, workspace, dates and categories are included."],
["Source and limitations","#panel-reports","Look for draft records, missing data, reversals and unverified values before sharing a report."]
],
settings:[
["Workspace settings","#panel-settings","Settings affect the active workspace. Confirm the selected company before changing details."],
["Company identity","#brandingCompanyName","Use the correct company or trading name for the selected workspace."],
["Company motto","#brandingMotto","A motto is a short brand statement, not a legal guarantee."],
["Brand colour palette","#brandingPrimary","Primary, secondary, accent and neutral colours create a consistent workspace identity."],
["Logo and storage","#brandingLogo","Use a logo the company is entitled to use. In this prototype branding is stored locally on this device."]
]
};

const LESSONS=MODULES.filter(m=>document.getElementById("panel-"+m.id)&&document.querySelector('.nav button[data-panel="'+m.id+'"]'));

const ACADEMY_QUIZZES={
dashboard:["What should you do before acting on a dashboard summary?",["Treat the tile as the full record","Open and verify the underlying record","Assume figures are live bank balances"],1,"Dashboard cards summarise information; the source record contains the details."],
projects:["What is required when changing an existing project's status?",["A reason explaining the change","Only a new colour","No explanation"],0,"A reason preserves context in the project's status history."],
estimates:["What should you check when an estimate total looks wrong?",["Manually overwrite the total","Units, quantities, rates and wastage on each line","Ignore the difference"],1,"Reliable estimates are built from checked source inputs."],
calculators:["Can a calculation replace checking site dimensions?",["Yes, always","No, verify dimensions and assumptions","Only if the answer is a whole number"],1,"Calculators process inputs; they cannot verify the measurements entered."],
settingout:["What must be confirmed before setting out on site?",["Approved drawings and verified site references","Only the screen zoom","An assumed benchmark"],0,"Incorrect references can shift the entire layout."],
precision:["What should happen when a measurement is outside tolerance?",["Round it until it passes","Record and investigate the deviation","Delete the measurement"],1,"Deviations must remain visible and be handled through the technical process."],
drawings:["Which drawing should guide current work?",["The latest file someone forwarded","The current approved revision","Any drawing with a familiar title"],1,"Revision and approval status matter; a newer unapproved drawing is not automatically controlling."],
technical:["When is a technical workflow step complete?",["When someone clicks complete","When required checks and evidence are recorded","When the next task is urgent"],1,"Completion should reflect verified work and evidence."],
clients:["Why link a contract to the correct client and project?",["To make the screen look complete","To preserve accurate responsibility and reporting","It does not matter"],1,"Correct relationships keep obligations attached to the right parties and project."],
finance:["What does a reconciliation difference mean?",["Hide it","The records do not agree yet and need investigation","It is automatically profit"],1,"A difference is an exception to investigate, not silently adjust away."],
workforce:["What is the difference between a worker profile and an assignment?",["They are identical","A profile describes the person; an assignment links them to specific work","An assignment is a bank account"],1,"A person can have one profile and different project assignments over time."],
schedule:["What is useful to record when a milestone is delayed?",["Only a new date","Cause, impact, responsible action and recovery plan","Nothing until the project ends"],1,"A date change without cause or recovery information does not help manage delivery."],
procurement:["When should stock increase after a delivery?",["When the purchase order is raised","After delivery is checked and accepted quantities are recorded","When a quotation arrives"],1,"Ordering is not receiving. Stock should reflect accepted goods."],
delivery:["What is the difference between a risk and a delay?",["No difference","A risk may happen; a delay is already affecting delivery","A delay is always a supplier's fault"],1,"Distinguishing future uncertainty from an actual delay improves reporting."],
reports:["What should you check before comparing reports?",["Their colours","That reporting period, scope and definitions match","Only the title"],1,"Different scopes or periods can make figures incomparable."],
settings:["Where is this prototype's company branding stored?",["Securely in the production cloud","Locally in this browser workspace","Automatically on every user's device"],1,"This preview stores branding locally. Secure shared cloud storage is still required."]
};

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
st.textContent=".academy-intro{display:grid;grid-template-columns:1.3fr 1fr;gap:14px;margin-bottom:16px}.academy-hero{background:linear-gradient(125deg,#142b45,#294866);color:#fff;border-radius:14px;padding:20px}.academy-hero h2{margin:0 0 7px;font-size:21px}.academy-hero p{margin:0;color:#d7e2ed;font-size:13px}.academy-progress{display:flex;flex-direction:column;justify-content:center;gap:9px}.academy-track{height:10px;background:#e8edf2;border-radius:20px;overflow:hidden}.academy-track span{display:block;height:100%;background:#d6a84f;width:0}.academy-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.academy-module{display:flex;gap:12px;align-items:flex-start;padding:14px;background:#fff;border:1px solid #e5eaf0;border-radius:12px}.academy-module-icon{width:36px;height:36px;flex:none;display:grid;place-items:center;background:#edf2f7;border-radius:10px;color:#142b45;font-size:18px}.academy-module h3{margin:0 0 4px;font-size:14px}.academy-module p{margin:0 0 9px;color:#6d7b8b;font-size:11px;line-height:1.5}.academy-module button{border:0;border-radius:8px;background:#142b45;color:#fff;padding:8px 11px;font-size:11px;font-weight:700}.academy-done{font-size:10px;color:#39704f;font-weight:700;margin-left:7px}.academy-modebar{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}.academy-coach{position:fixed;z-index:10020;left:50%;bottom:18px;transform:translateX(-50%);width:min(540px,calc(100vw - 24px));background:#fff;border:1px solid #d9e1e9;border-radius:15px;box-shadow:0 16px 60px #0b1d2f55;padding:16px;color:#172536}.academy-coach-top{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:8px}.academy-coach h3{margin:0;font-size:16px}.academy-coach p{margin:7px 0;color:#526273;font-size:13px;line-height:1.5}.academy-coach-actions{display:flex;justify-content:space-between;gap:8px;margin-top:12px}.academy-coach button{border:0;border-radius:8px;padding:9px 13px;font-weight:700;background:#edf1f5;color:#172536}.academy-coach button.primary{background:#142b45;color:#fff}.academy-coach button:disabled{opacity:.45}.academy-count{font-size:10px;color:#6d7b8b}.academy-spotlight{position:relative!important;z-index:10010!important;outline:4px solid #d6a84f!important;outline-offset:4px!important;box-shadow:0 0 0 9999px #0b1d2f70!important;border-radius:8px!important}.academy-teach{margin:0 0 14px;border:1px solid #d6a84f;background:#fff8e9;color:#735a25;border-radius:9px;padding:9px 12px;font-weight:700;font-size:12px}.academy-sandbox{border:1px dashed #d6a84f;background:#fffaf0;border-radius:12px;padding:14px;margin-top:14px}.academy-lab{background:#fff;border:1px solid #dbe3eb;border-radius:13px;padding:15px;margin:14px 0}.academy-lab-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap}.academy-lab-head p{font-size:12px;color:#607080;margin:5px 0 12px}.academy-lab-head label,.academy-lab-fields label{display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:700;color:#425466}.academy-lab select,.academy-lab input{min-height:42px;border:1px solid #cbd5df;border-radius:8px;padding:8px;font:inherit;background:#fff;color:#172536}.academy-lab-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:10px 0 14px}.academy-lab-feedback{padding:12px;border-radius:9px;background:#f2f5f8;margin-top:12px;font-size:12px;line-height:1.5}.academy-lab-feedback p{margin:5px 0}.academy-lab-feedback.is-correct{border:1px solid #9bc7a8;background:#eff8f0}.academy-lab-feedback.is-review{border:1px solid #e1c98d;background:#fff8e9}@media(max-width:650px){.academy-intro{grid-template-columns:1fr}.academy-grid{grid-template-columns:1fr}.academy-coach{bottom:10px}.academy-hero{padding:16px}.academy-lab-fields{grid-template-columns:1fr}}";
document.head.appendChild(st);
}
function renderPractice(){
const host=$("academyPracticeContent");if(!host)return;
host.innerHTML=LESSONS.map(m=>'<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;padding:8px 0;border-top:1px solid #eadfca;font-size:12px"><span><strong>'+esc(m.name)+'</strong><br><span class="muted">'+esc(m.task)+'</span></span><label style="white-space:nowrap"><input type="checkbox" data-practice="'+m.id+'" '+(state.practice[m.id]?"checked":"")+'> Practised</label></div>').join("");
host.onchange=e=>{const c=e.target.closest("[data-practice]");if(!c)return;state.practice[c.dataset.practice]=c.checked;save();};
}
function render(){
const grid=$("academyModuleGrid");if(!grid)return;
const mods=LESSONS,done=mods.filter(m=>state.completed.includes(m.id)).length;
$("academyProgressLabel").textContent=done+" of "+mods.length+" modules completed";
$("academyProgressBar").style.width=(mods.length?done/mods.length*100:0)+"%";
grid.innerHTML=mods.map(m=>'<article class="academy-module"><div class="academy-module-icon">'+m.icon+'</div><div><h3>'+esc(m.name)+(state.completed.includes(m.id)?'<span class="academy-done">✓ Completed</span>':"")+'</h3><p>'+esc(m.what)+'</p><p class="muted">'+((LESSON_STEPS[m.id]||[]).length||3)+' guided stops · practice task · knowledge check</p><button type="button" data-academy-module="'+m.id+'">'+(state.completed.includes(m.id)?"Review lesson":"Start lesson")+'</button></div></article>').join("");
renderPractice();
}

const LAB_SCENARIOS={
project:{title:"Create a sample project",intro:"A client wants a small boundary wall. Check whether the sample project details are complete. Nothing will be saved to Projects.",fields:[["name","Project name","Boundary wall practice"],["client","Client","Practice client"],["location","Location","Brikama"],["budget","Expected value (GMD)","85000"]]},
estimate:{title:"Build a simple estimate",intro:"Calculate a practice line for concrete blocks. The correct total includes 5% wastage.",fields:[["quantity","Quantity (blocks)","24"],["rate","Rate per block (GMD)","125"],["wastage","Wastage (%)","5"]]},
receipt:{title:"Check a material delivery",intro:"A supplier delivers against an order. Only accepted items should be counted as received stock.",fields:[["ordered","Ordered quantity","50"],["accepted","Accepted quantity","46"],["rejected","Rejected quantity","4"]]},
reconcile:{title:"Reconcile a supplier statement",intro:"Compare the ledger and statement. The difference is explained by a separately evidenced bank fee.",fields:[["ledger","Ledger balance (GMD)","12500"],["statement","Supplier statement (GMD)","12000"],["fee","Verified fee / adjustment (GMD)","500"]]}
};
let labScenario="project";
function renderLab(){
const host=$("academyLabHost");if(!host)return;
const s=LAB_SCENARIOS[labScenario];
host.innerHTML='<div class="academy-lab-head"><div><strong>'+esc(s.title)+'</strong><p>'+esc(s.intro)+'</p></div><label>Practice scenario<select id="academyLabScenario">'+Object.keys(LAB_SCENARIOS).map(k=>'<option value="'+k+'" '+(k===labScenario?'selected':'')+'>'+esc(LAB_SCENARIOS[k].title)+(state.practice['lab-'+k]?' ✓ completed':'')+'</option>').join('')+'</select></label></div><div class="academy-lab-fields">'+s.fields.map(f=>'<label>'+esc(f[1])+'<input id="academyLab_'+f[0]+'" inputmode="decimal" value="'+esc(f[2])+'" '+(f[0]==="name"||f[0]==="client"||f[0]==="location"?'type="text"':'type="number" min="0" step="any"')+'></label>').join('')+'</div><button class="btn primary" id="academyLabCheck" type="button">Check my work</button><div id="academyLabFeedback" class="academy-lab-feedback" aria-live="polite">Complete the fields, then check your work. Your entries stay in this training screen only.</div>';
$("academyLabScenario").onchange=e=>{labScenario=e.target.value;renderLab();};
$("academyLabCheck").onclick=checkLab;
}
function checkLab(){
const val=id=>String($("academyLab_"+id)?.value??"").trim();
const num=id=>Number(val(id));
let ok=false,message="",result="";
if(labScenario==="project"){
ok=!!(val("name")&&val("client")&&val("location")&&num("budget")>0);
result=ok?"Sample project summary: "+val("name")+" · "+val("client")+" · "+val("location")+" · D"+num("budget").toLocaleString("en-US"):"";
message=ok?"Good work. The practice project has the required identity, client, location and positive expected value. In a real workspace, check permissions and review all details before saving.":"Complete every field and enter an expected value greater than zero. A project without clear identity or location is difficult to manage.";
}
if(labScenario==="estimate"){
const base=num("quantity")*num("rate"),total=base*(1+num("wastage")/100);
ok=num("quantity")===24&&num("rate")===125&&num("wastage")===5&&Number.isFinite(total);
result="Base: D"+base.toLocaleString("en-US")+" · Wastage: D"+(total-base).toLocaleString("en-US")+" · Practice total: D"+total.toLocaleString("en-US");
message=ok?"Correct. You applied wastage to the base amount. Always confirm quantities, units and current rates before using a real estimate.":"Check the sample values: 24 blocks × D125 each, with 5% wastage. Keep quantity, unit and rate consistent.";
}
if(labScenario==="receipt"){
ok=num("ordered")===50&&num("accepted")===46&&num("rejected")===4&&num("accepted")+num("rejected")===num("ordered");
result="Accepted into practice stock: "+num("accepted")+" · Rejected / not accepted: "+num("rejected");
message=ok?"Correct. Only 46 accepted items count as received in this exercise. The 4 rejected items must remain visible and supported by evidence.":"The quantities must reconcile to the order: 50 ordered = 46 accepted + 4 rejected. Do not count rejected items as available stock.";
}
if(labScenario==="reconcile"){
ok=num("ledger")===12500&&num("statement")===12000&&num("fee")===500&&Math.abs(num("ledger")-num("statement")-num("fee"))<0.001;
result="Ledger D"+num("ledger").toLocaleString("en-US")+" − statement D"+num("statement").toLocaleString("en-US")+" = D"+(num("ledger")-num("statement")).toLocaleString("en-US")+" explained adjustment";
message=ok?"Correct. The difference is explained by the verified D500 adjustment. In real finance, confirm the supporting evidence and approval; never invent a balancing entry.":"Check the reconciliation equation: ledger balance = statement balance + verified adjustment. An unexplained difference must remain an exception.";
}
const feedback=$("academyLabFeedback");if(feedback){feedback.className="academy-lab-feedback "+(ok?"is-correct":"is-review");feedback.innerHTML="<strong>"+(ok?"✓ Correct":"↻ Review and try again")+"</strong><p>"+esc(message)+"</p>"+(result?"<p><strong>"+esc(result)+"</strong></p>":"");}
if(ok){state.practice["lab-"+labScenario]=true;save();}
}

function buildPanel(){
const p=$("panel-academy");if(!p)return;
p.innerHTML='<div class="heading"><div><h1>WinnerBuild Academy</h1><p>Learn by exploring the real app, with a guide beside you.</p></div></div><div class="academy-intro"><div class="academy-hero"><h2>Learn WinnerBuild by doing</h2><p>Follow a guided tour, learn one module at a time, or practise with safe sample scenarios. Your learning progress is kept separately from company records.</p></div><div class="card academy-progress"><strong id="academyProgressLabel">0 of 15 modules completed</strong><div class="academy-track"><span id="academyProgressBar"></span></div><small class="muted">Pause, leave and return whenever you like.</small><button class="btn primary" id="academyStartTour" type="button">Start full guided tour</button></div></div><div class="academy-modebar"><button class="btn secondary" id="academyPracticeMode" type="button">Practice mode</button><button class="btn secondary" id="academyResetProgress" type="button">Reset learning progress</button></div><div class="section-row"><h2>Learn a module</h2><span>15 guided lessons</span></div><div class="academy-grid" id="academyModuleGrid"></div><div class="academy-sandbox" id="academyPracticePanel" hidden><strong>Practice mode · training only</strong><p class="muted" style="font-size:12px">Practice prompts and completion marks are stored only in this browser under WinnerBuild Academy. They do not create, edit, approve or delete company records.</p><div id="academyPracticeContent"></div></div><section class="academy-lab" id="academyLabPanel"><div class="section-row"><h2>Practice Lab · safe training data</h2><span>4 interactive exercises</span></div><p class="muted" style="font-size:12px">Work through realistic examples. The lab calculates and checks your answers locally; it never writes to Projects, Finance, Workforce, Procurement or any company workspace.</p><div id="academyLabHost"></div></section>';
render();
renderLab();
$("academyStartTour").onclick=startTour;
$("academyPracticeMode").onclick=()=>{$("academyPracticePanel").hidden=!$("academyPracticePanel").hidden;renderPractice();};
$("academyResetProgress").onclick=()=>{if(!confirm("Reset Academy lesson progress on this device? Company and project records will not be changed."))return;state.completed=[];state.practice={};save();render();renderLab();};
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
const steps=LESSON_STEPS[m.id]||[[m.name,"#panel-"+m.id,m.what+" "+m.learn]];
const practiceIndex=steps.length,quizIndex=steps.length+1,isPractice=step===practiceIndex,isQuiz=step===quizIndex,total=steps.length+2;
const data=steps[step],quiz=m.quiz||{q:"What is the safest way to use this module?",a:["Check the source information and permissions","Assume all data is correct","Skip required checks"],correct:0,why:"Verify the information and follow the required workflow."};
let body="";
if(!isPractice&&!isQuiz){const target=document.querySelector(data[1]);body='<p>'+esc(data[2])+'</p><p><strong>Look at:</strong> '+(target?"The highlighted control or section in the app.":"This feature is not available in the current preview. This lesson explains its intended workflow; it does not claim the feature is operational.")+'</p>';}
if(isPractice)body='<p><strong>Practice task</strong></p><p>'+esc(m.task)+'</p><div class="academy-sandbox">Use demo information only. Do not submit real records, payments, approvals, orders or personal information.</div><label><input type="checkbox" id="academyTaskDone" '+(marked?"checked":"")+'> I have completed or reviewed this task</label>';
if(isQuiz)body='<p><strong>'+esc(quiz.q)+'</strong></p>'+quiz.a.map((a,i)=>'<label style="display:block;padding:7px;border:1px solid #e5eaf0;border-radius:8px;margin:6px 0"><input type="radio" name="academyQuiz" value="'+i+'" '+(window.__wbAcademyChoice===i?"checked":"")+'> '+esc(a)+'</label>').join("")+'<div id="academyQuizFeedback"></div>';
box.innerHTML='<div class="academy-coach-top"><span class="academy-count">'+esc(m.name)+' · '+(step+1)+' of '+total+'</span><button type="button" data-coach-exit>Save & exit ×</button></div><div style="height:6px;background:#edf1f5;border-radius:9px;margin:8px 0"><span style="display:block;height:6px;width:'+((step+1)/total*100)+'%;background:#d6a84f;border-radius:9px"></span></div><h3>'+esc(isPractice?"Apply what you learned":isQuiz?"Knowledge check":data[0])+'</h3>'+body+'<div class="academy-coach-actions"><button type="button" data-coach-back '+(step===0?"disabled":"")+'>Back</button><button class="primary" type="button" data-coach-next '+((isPractice&&!marked)||(isQuiz&&window.__wbAcademyChoice==null)?"disabled":"")+'>'+(isQuiz?"Check answer":isPractice?"Continue":"Next step")+'</button></div>';
box.querySelector("[data-coach-exit]").onclick=stop;
box.querySelector("[data-coach-back]").onclick=()=>{if(step>0){step--;showStep();}};
box.querySelector("[data-coach-next]").onclick=next;
const cb=box.querySelector("#academyTaskDone");if(cb)cb.onchange=()=>{marked=cb.checked;box.querySelector("[data-coach-next]").disabled=!marked;};
box.querySelectorAll('input[name="academyQuiz"]').forEach(r=>r.onchange=()=>{window.__wbAcademyChoice=Number(r.value);box.querySelector("[data-coach-next]").disabled=false;});
}
function showStep(){
clearSpotlight();
const m=LESSONS.find(x=>x.id===active);if(!m)return;
const steps=LESSON_STEPS[m.id]||[[m.name,"#panel-"+m.id,m.what+" "+m.learn]];
if(step<steps.length&&typeof window.showPanel==="function")window.showPanel(m.id);
const target=step<steps.length?document.querySelector(steps[step][1]):null;
if(target){target.classList.add("academy-spotlight");try{target.scrollIntoView({behavior:"smooth",block:"center",inline:"nearest"});}catch(_){}}
coach();
}
function startLesson(id){if(!LESSONS.some(x=>x.id===id))return;active=id;step=0;marked=false;queue=[];showStep();}
function startTour(){queue=LESSONS.map(m=>m.id);queueIndex=0;active=queue[0];step=0;marked=false;showStep();}
function next(){
const m=LESSONS.find(x=>x.id===active);if(!m)return;
const steps=LESSON_STEPS[m.id]||[[m.name,"#panel-"+m.id,m.what+" "+m.learn]],q=ACADEMY_QUIZZES[m.id]||["What is the safest way to use this module?",["Check source information and permissions","Assume all data is correct","Skip required checks"],0,"Verify information and follow required workflows."],quiz={q:q[0],a:q[1],correct:q[2],why:q[3]};
if(step<steps.length-1){step++;showStep();return;}
if(step===steps.length-1){step++;marked=false;window.__wbAcademyChoice=null;clearSpotlight();coach();return;}
if(step===steps.length){step++;window.__wbAcademyChoice=null;coach();return;}
if(window.__wbAcademyChoice!==quiz.correct){const fb=$("academyQuizFeedback");if(fb)fb.textContent="Not quite. "+quiz.why;return;}
if(!state.completed.includes(active))state.completed.push(active);state.practice[active]=true;save();
if(queue.length&&queueIndex<queue.length-1){queueIndex++;active=queue[queueIndex];step=0;marked=false;window.__wbAcademyChoice=null;showStep();return;}
stop();alert("Lesson completed. Your progress is saved on this device.");
}
function teachButton(id){
const m=LESSONS.find(x=>x.id===id),p=$("panel-"+id);if(!m||!p||p.querySelector(".academy-teach"))return;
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
window.WinnerBuildAcademy={modules:LESSONS.map(m=>({id:m.id,name:m.name,steps:(LESSON_STEPS[m.id]||[]).length+2})),practiceScenarios:Object.keys(LAB_SCENARIOS),startLesson:startLesson,startTour:startTour,getProgress:()=>({completed:state.completed.slice(),practice:Object.assign({},state.practice)})};
})();