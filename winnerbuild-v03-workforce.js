/* WinnerBuild v0.3 — Workforce Management

function wbRestoreCompanySnapshot(snapshot){const target=company();if(!target||typeof target!=="object")return;Object.keys(target).forEach(key=>delete target[key]);Object.assign(target,snapshot);}
   Local demonstration records only. Do not store real worker or payroll data here. */
(function(){
  "use strict";
  const panel=document.getElementById("panel-workforce");
  if(!panel)return;
  let tab="workers", editingWorker=null, editingAssignment=null;
  const $=id=>document.getElementById(id);
  const arr=k=>{const c=company();if(!Array.isArray(c[k]))c[k]=[];return c[k];};
  const uid=()=> "wf-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const today=()=>new Date().toISOString().slice(0,10);
  const validDate=s=>!s||(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s)&&!Number.isNaN(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s);
  const fmt=n=>"D"+Number(n||0).toLocaleString("en-US",{maximumFractionDigits:2});
  const projects=()=>company().projects||[];
  const validProject=id=>!id||projects().some(p=>String(p.id)===String(id));
  function matchingAssignments(record){
    return assignments().filter(a=>a&&String(a.workerId)===String(record.workerId)&&String(a.projectId||"")===String(record.projectId||"")&&["Active","Completed"].includes(a.status)&&(!a.start||record.date>=a.start)&&(!a.end||record.date<=a.end));
  }
  function attendanceCost(record){
    if(!record||!["Present","Late"].includes(record.status)||!record.date||!validDate(record.date)||!worker(record.workerId)||!validProject(record.projectId))return {state:"not-worked",amount:0};
    const matches=matchingAssignments(record);
    if(matches.length!==1)return {state:matches.length?"ambiguous":"unmatched",amount:0};
    const a=matches[0],rate=Number(a.rate),basis=String(a.basis||"").toLowerCase();
    if(!Number.isFinite(rate)||rate<0)return {state:"invalid-rate",amount:0};
    if(basis==="hourly")return Number.isFinite(Number(record.hours))&&Number(record.hours)>0&&Number(record.hours)<=24?{state:"estimated",amount:rate*Number(record.hours),assignment:a}:{state:"no-hours",amount:0,assignment:a};
    if(basis==="daily")return {state:"estimated",amount:rate,assignment:a};
    return {state:"fixed-or-task",amount:0,assignment:a};
  }
  function workerIdentitySnapshot(w){return {workerNameSnapshot:String(w&&w.name||""),workerTradeSnapshot:String(w&&w.trade||"")};}
  function captureLegacyWorkerSnapshots(workspace,workerId,before,at){
    let count=0;
    [["assignments","assignments"],["attendance","attendance"],["payRecords","pay"]].forEach(([key])=>{
      const rows=Array.isArray(workspace&&workspace[key])?workspace[key]:[];
      rows.forEach(record=>{
        if(!record||String(record.workerId)!==String(workerId))return;
        if(record.workerNameSnapshot!=null||record.workerTradeSnapshot!=null)return;
        Object.assign(record,workerIdentitySnapshot(before),{workerSnapshotCapturedAt:at,workerSnapshotSource:"profile-before-first-edit"});
        count++;
      });
    });
    return count;
  }
  function workerProfileChangeEvent(before,after,workerId,id,at){
    const changedFields=[];
    if(String(before&&before.name||"")!==String(after&&after.name||""))changedFields.push("name");
    if(String(before&&before.trade||"")!==String(after&&after.trade||""))changedFields.push("trade");
    if(!changedFields.length)return null;
    return {id,workerId:String(workerId),at,before:workerIdentitySnapshot(before),after:workerIdentitySnapshot(after),changedFields};
  }
  function workerRecordLabel(record,current){
    if(record&&record.workerNameSnapshot!=null&&record.workerTradeSnapshot!=null){
      return String(record.workerNameSnapshot)+(record.workerTradeSnapshot?" · "+String(record.workerTradeSnapshot):"");
    }
    return String(current&&current.name||"Worker record unavailable")+(current&&current.trade?" · "+String(current.trade):"")+" · current profile (legacy record; no snapshot)";
  }
  function workerProfileRegressionTests(){
    const results=[];
    const check=(name,fn)=>{try{if(!fn())throw new Error("assertion failed");results.push({name,passed:true});}catch(e){results.push({name,passed:false,error:String(e&&e.message||e)});}};
    check("name and trade snapshot retained",()=>{const x=workerIdentitySnapshot({name:"Awa",trade:"Mason"});return x.workerNameSnapshot==="Awa"&&x.workerTradeSnapshot==="Mason";});
    check("legacy assignment, attendance and pay get one baseline",()=>{const w={assignments:[{workerId:"w1"},{workerId:"w2"}],attendance:[{workerId:"w1"}],payRecords:[{workerId:"w1"}]},n=captureLegacyWorkerSnapshots(w,"w1",{name:"Awa",trade:"Mason"},"2026-12-29T00:00:00Z");return n===3&&w.assignments[0].workerNameSnapshot==="Awa"&&w.attendance[0].workerTradeSnapshot==="Mason"&&w.payRecords[0].workerSnapshotSource==="profile-before-first-edit"&&w.assignments[1].workerNameSnapshot==null;});
    check("existing snapshots are never overwritten",()=>{const w={assignments:[{workerId:"w1",workerNameSnapshot:"Old",workerTradeSnapshot:"Carpenter"}],attendance:[],payRecords:[]};return captureLegacyWorkerSnapshots(w,"w1",{name:"New",trade:"Mason"},"now")===0&&w.assignments[0].workerNameSnapshot==="Old";});
    check("name/trade change creates before-after event",()=>{const e=workerProfileChangeEvent({name:"Awa",trade:"Mason"},{name:"Awa J.",trade:"Carpenter"},"w1","e1","now");return !!e&&e.changedFields.join(",")==="name,trade"&&e.before.workerTradeSnapshot==="Mason"&&e.after.workerTradeSnapshot==="Carpenter";});
    check("non-identity profile edit creates no event",()=>workerProfileChangeEvent({name:"Awa",trade:"Mason"},{name:"Awa",trade:"Mason",availability:"Unavailable"},"w1","e1","now")===null);
    check("historical display prefers retained snapshot",()=>workerRecordLabel({workerNameSnapshot:"Old Awa",workerTradeSnapshot:"Mason"},{name:"New Awa",trade:"Carpenter"})==="Old Awa · Mason");
    check("legacy display is explicitly qualified",()=>workerRecordLabel({}, {name:"Awa",trade:"Mason"}).includes("legacy record; no snapshot"));
    return results;
  }
  window.WBWorkforceLifecycle={runProfileRegressionTests:workerProfileRegressionTests,captureLegacySnapshots:captureLegacyWorkerSnapshots,buildProfileChangeEvent:workerProfileChangeEvent,recordLabel:workerRecordLabel};
  function workforceIntegrity(){
    const issues=[],sets=[["worker",workers()],["assignment",assignments()],["attendance",attendance()],["pay",pay()]];
    sets.forEach(([label,rows])=>{const ids=new Set();rows.forEach(x=>{if(!x||typeof x!=="object"){issues.push("A "+label+" entry is empty or malformed.");return;}if(!x.id)issues.push("A "+label+" record is missing its ID.");else{if(ids.has(String(x.id)))issues.push("Duplicate "+label+" record ID: "+x.id+".");ids.add(String(x.id));}});});
    [["assignment",assignments()],["attendance",attendance()],["pay",pay()]].forEach(([label,rows])=>rows.forEach(r=>{if((r.workerNameSnapshot==null)!==(r.workerTradeSnapshot==null))issues.push("A "+label+" record has an incomplete worker identity snapshot.");}));
    const history=Array.isArray(company().workerProfileHistory)?company().workerProfileHistory:[];
    const historyIds=new Set();history.forEach(h=>{if(!h||!h.id||historyIds.has(String(h.id)))issues.push("Worker profile history has a missing or duplicate event ID.");else historyIds.add(String(h.id));if(!h.workerId||!worker(h.workerId))issues.push("Worker profile history refers to a missing worker.");if(!h.at||Number.isNaN(Date.parse(h.at)))issues.push("Worker profile history has an invalid timestamp.");if(!h.before||!h.after||!Array.isArray(h.changedFields)||!h.changedFields.length||h.changedFields.some(x=>!["name","trade"].includes(x)))issues.push("Worker profile history has invalid before/after identity details.");});
    assignments().forEach(a=>{if(!worker(a.workerId))issues.push("An assignment refers to a missing worker.");if(!validProject(a.projectId))issues.push("An assignment refers to a missing project.");if(!validDate(a.start)||!validDate(a.end)||(a.start&&a.end&&a.end<a.start))issues.push("An assignment has invalid or reversed dates.");if(!Number.isFinite(Number(a.rate))||Number(a.rate)<0)issues.push("An assignment has an invalid agreed rate.");if(!["Daily","Hourly","Fixed","Task"].includes(a.basis))issues.push("An assignment has a missing or unrecognised pay basis.");});
    attendance().forEach(a=>{if(!worker(a.workerId))issues.push("An attendance record refers to a missing worker.");if(!validProject(a.projectId))issues.push("An attendance record refers to a missing project.");if(!validDate(a.date)||!a.date)issues.push("An attendance record has an invalid date.");if(!Number.isFinite(Number(a.hours))||Number(a.hours)<0||Number(a.hours)>24)issues.push("An attendance record has invalid hours.");if(!["Present","Late","Absent","Leave"].includes(a.status))issues.push("An attendance record has an unrecognised status.");if(["Absent","Leave"].includes(a.status)&&Number(a.hours)>0)issues.push("An absent or leave attendance record contains worked hours.");if(["Present","Late"].includes(a.status)){const matches=matchingAssignments(a);if(!matches.length)issues.push("Worked attendance has no matching active or completed assignment for the same worker, project and date.");else if(matches.length>1)issues.push("Worked attendance matches multiple assignments; labour cost is not estimated until resolved.");else if(!["Daily","Hourly"].includes(matches[0].basis))issues.push("Worked attendance is linked to a fixed/task assignment; attendance-based labour cost is not calculated.");else if(matches[0].basis==="Hourly"&&!(Number(a.hours)>0))issues.push("Hourly attendance needs recorded worked hours before a labour estimate can be calculated.");}});
    const cashRows=Array.isArray(company().cashTransactions)?company().cashTransactions:[];
    const linkedCash=new Set();
    pay().forEach(p=>{if(!worker(p.workerId))issues.push("A pay record refers to a missing worker.");if(!validProject(p.projectId))issues.push("A pay record refers to a missing project.");if(!validDate(p.date)||!p.date)issues.push("A pay record has an invalid date.");if(!Number.isFinite(Number(p.amount))||Number(p.amount)<=0)issues.push("A pay record has an invalid amount.");if(!["Amount due","Payment made"].includes(p.kind))issues.push("A pay record has an unrecognised record type.");if(!["Recorded","Pending confirmation","Paid"].includes(p.status))issues.push("A pay record has an unrecognised payment status.");if(p.cashTransactionId&&p.kind!=="Payment made")issues.push("An amount-due record must not link to a Finance cash payment.");if(p.cashTransactionId){if(linkedCash.has(String(p.cashTransactionId)))issues.push("A cash payment is linked to more than one workforce pay record.");linkedCash.add(String(p.cashTransactionId));const tx=cashRows.find(x=>String(x.id)===String(p.cashTransactionId));if(!tx)issues.push("A workforce pay record refers to a missing cash transaction.");else{if(tx.direction!=="Paid"||tx.category!=="Labour / workforce"||tx.reversalOf||tx.reversedBy)issues.push("A workforce pay record must link to an active Labour / workforce cash payment.");if(Math.abs(Number(tx.amount)-Number(p.amount))>0.009)issues.push("A workforce pay record amount does not match its linked cash payment.");if(p.projectId&&String(tx.projectId||"")!==String(p.projectId))issues.push("A workforce pay record and linked cash payment have different project links.");}}if(Boolean(p.periodStart)!==Boolean(p.periodEnd)||(p.periodStart&&(!validDate(p.periodStart)||!validDate(p.periodEnd)||p.periodStart>p.periodEnd)))issues.push("A workforce pay record has an incomplete or invalid covered period.");if(p.status==="Paid"&&(p.kind!=="Payment made"||!p.cashTransactionId))issues.push("A workforce pay record marked Paid must be a Payment made record linked to a Finance cash payment.");});
    return issues;
  }


  window.WBIntegrityRegistry=window.WBIntegrityRegistry||{};window.WBIntegrityRegistry["Workforce"]=workforceIntegrity;
  const workers=()=>arr("workers");
  const assignments=()=>arr("assignments");
  const attendance=()=>arr("attendance");
  const pay=()=>arr("payRecords");
  const worker=id=>workers().find(x=>String(x.id)===String(id));
  const workerMatches=id=>workers().filter(x=>x&&String(x.id)===String(id));
  const workerLabel=record=>workerRecordLabel(record,worker(record&&record.workerId));
  const projectName=id=>(projects().find(p=>String(p.id)===String(id))||{}).name||"Project not linked";
  const opts=(items,selected)=>items.map(x=>'<option value="'+esc(x[0])+'" '+(String(x[0])===String(selected)?"selected":"")+'>'+esc(x[1])+'</option>').join("");
  const field=(label,id,type="text",value="",extra="")=>'<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></div>';
  const select=(label,id,options,value)=>'<div class="field"><label for="'+id+'">'+label+'</label><select id="'+id+'">'+opts(options,value)+'</select></div>';
  const projectOptions=()=>[["","No project linked"],...projects().filter(p=>p&&p.status!=="Archived").map(p=>[p.id,p.name])];
  const workerOptions=()=>[["","Choose worker"],...workers().map(w=>[w.id,w.name+" — "+w.trade])];
  function styles(){
    if($("wf-style"))return;
    const s=document.createElement("style");s.id="wf-style";s.textContent=`
      .wf-tabs{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 14px}
      .wf-tabs button{border:1px solid #dbe2ea;background:#fff;color:#203d5b;border-radius:8px;padding:9px 12px;font-weight:700;font-size:12px}
      .wf-tabs button.active{background:#142b45;color:#fff;border-color:#142b45}
      .wf-layout{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(260px,.8fr);gap:14px}
      .wf-formgrid{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}
      .wf-formgrid .full{grid-column:1/-1}
      .wf-list{display:grid;gap:9px}
      .wf-item{border:1px solid #e5eaf0;border-radius:10px;padding:12px;background:#fff;min-width:0}
      .wf-item h3{font-size:14px;margin:0 0 5px}
      .wf-meta{font-size:11px;color:#6d7b8b;line-height:1.6;overflow-wrap:anywhere}
      .wf-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}
      .wf-actions button{padding:6px 9px;font-size:11px}
      .wf-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-bottom:14px}
      .wf-kpi{background:#f5f7fa;border-radius:9px;padding:11px}
      .wf-kpi strong{display:block;font-size:19px;color:#142b45}
      .wf-kpi small{font-size:10px;color:#6d7b8b}
      .wf-note{font-size:11px;color:#6d7b8b;line-height:1.5}
      .wf-empty{padding:18px;text-align:center;color:#6d7b8b;font-size:12px}
      @media(max-width:760px){.wf-layout{grid-template-columns:1fr}.wf-formgrid{grid-template-columns:1fr}.wf-formgrid .full{grid-column:auto}.wf-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.wf-kpi{padding:8px}.wf-kpi strong{font-size:16px}}
    `;document.head.appendChild(s);
  }
  function workerForm(w){
    const v=w||{};
    return '<div class="card"><h2>'+(w?"Edit worker profile":"Add worker / tradesperson")+'</h2><form id="wf-worker-form" data-id="'+esc(v.id||"")+'"><div class="wf-formgrid">'+
      field("Full name / display name *","wf-name","text",v.name||"",'required maxlength="100"')+
      select("Trade / work category","wf-trade",[["Mason","Mason"],["Carpenter","Carpenter"],["Electrician","Electrician"],["Plumber","Plumber"],["Painter","Painter"],["Roofer","Roofer"],["Steel fixer","Steel fixer"],["Machine operator","Machine operator"],["Site supervisor","Site supervisor"],["General labourer","General labourer"],["Quantity surveyor","Quantity surveyor"],["Engineer / technician","Engineer / technician"],["Other","Other"]],v.trade||"Mason")+
      field("Skills (comma separated)","wf-skills","text",v.skills||"",'maxlength="500" placeholder="e.g. blockwork, plastering, tiling"')+
      field("Years of practical experience","wf-experience","number",v.experience??"", 'min="0" max="80" step="1"')+
      field("Qualification / skill evidence notes (optional)","wf-qualification","text",v.qualification||"",'maxlength="250" placeholder="Do not upload identity documents"')+
      select("Work arrangement","wf-type",[["Employee","Employee"],["Independent contractor","Independent contractor"],["Subcontractor","Subcontractor"],["Apprentice","Apprentice"],["Casual / day worker","Casual / day worker"],["Other / to be reviewed","Other / to be reviewed"]],v.type||"Casual / day worker")+
      select("Availability","wf-availability",[["Available","Available"],["Limited availability","Limited availability"],["Unavailable","Unavailable"],["On assignment","On assignment"]],v.availability||"Available")+
      field("Phone (only with permission)","wf-phone","tel",v.phone||"",'maxlength="40"')+
      '<div class="field"><label><input id="wf-contact-permission" type="checkbox" '+(v.contactPermission?"checked":"")+'> I have permission / a valid lawful basis to keep this contact detail.</label></div>'+
      '<div class="field full"><label for="wf-notes">Work-related notes (no sensitive personal details)</label><textarea id="wf-notes" maxlength="700">'+esc(v.notes||"")+'</textarea></div></div>'+
      '<p class="wf-note">Formal certificates are not required for every trade. Record practical skills and experience fairly. Do not enter national ID, passport, bank, medical or other sensitive details.</p>'+
      '<div class="form-actions"><button type="button" class="btn secondary" data-wf="cancel">Cancel</button><button class="btn primary" type="submit">Save worker profile</button></div><p id="wf-error" class="wf-note" role="status" aria-live="polite"></p></form></div>';
  }
  function renderWorkers(){
    const q=($("wf-search")?.value||"").toLowerCase();
    const list=workers().filter(w=>(w.name+" "+w.trade+" "+w.skills).toLowerCase().includes(q));
    $("wf-content").innerHTML='<div class="wf-layout"><div><div class="card"><div class="toolbar"><input class="search" id="wf-search" placeholder="Search workers, trades or skills…" value="'+esc(q)+'"><button class="btn primary" data-wf="new-worker">＋ Add worker</button></div><div class="wf-list" style="margin-top:12px">'+(list.map(w=>'<article class="wf-item"><h3>'+esc(w.name)+'</h3><div class="wf-meta"><strong>'+esc(w.trade)+'</strong> · '+esc(w.type)+'<br>Skills: '+esc(w.skills||"Not recorded")+'<br>Experience: '+(w.experience!==""&&w.experience!=null?esc(w.experience)+" years":"Not recorded")+' · Availability: '+esc(w.availability)+'<br>Phone: '+(w.contactPermission?esc(w.phone||"Not recorded"):"Not displayed")+(Array.isArray(company().workerProfileHistory)?company().workerProfileHistory.filter(h=>h&&String(h.workerId)===String(w.id)).slice().reverse().map(h=>'<br>Profile change '+esc(h.at||"Date unavailable")+' · '+esc(Array.isArray(h.changedFields)?h.changedFields.join(", "):"details unavailable")+' · '+esc(h.before&&h.before.workerNameSnapshot||"Unavailable")+' / '+esc(h.before&&h.before.workerTradeSnapshot||"Unavailable")+' → '+esc(h.after&&h.after.workerNameSnapshot||"Unavailable")+' / '+esc(h.after&&h.after.workerTradeSnapshot||"Unavailable")).join(""):"")+'</div><div class="wf-actions"><button class="btn secondary" data-wf="edit-worker" data-id="'+esc(w.id)+'">Edit</button><button class="btn secondary" data-wf="delete-worker" data-id="'+esc(w.id)+'">Delete</button></div></article>').join("")||'<div class="wf-empty">No worker profiles found. Add a worker to begin.</div>')+'</div></div></div><div id="wf-editor">'+(editingWorker?workerForm(editingWorker):'<div class="card"><h2>Skills-first workforce</h2><p class="wf-note">Include skilled tradespeople, experienced workers and apprentices. Practical experience can be recorded alongside formal qualifications.</p><p class="wf-note">A profile is not identity, licence or qualification verification.</p></div>')+'</div></div>';
  }
  function renderAssignments(){
    const rows=assignments().slice().reverse(),v=editingAssignment||{};
    $("wf-content").innerHTML='<div class="wf-layout"><div class="card"><h2>Project assignments</h2><div class="wf-list">'+(rows.map(a=>'<article class="wf-item"><h3>'+esc(workerLabel(a))+'</h3><div class="wf-meta">'+esc(a.role)+' · '+esc(projectName(a.projectId))+'<br>'+esc(a.start||"Start not set")+' to '+esc(a.end||"End not set")+' · '+esc(a.status)+'<br>Agreed pay basis: '+esc(a.basis)+' · '+fmt(a.rate)+' per '+esc(a.basis.toLowerCase())+'</div><div class="wf-actions"><button class="btn secondary" data-wf="edit-assignment" data-id="'+esc(a.id)+'">Edit assignment</button></div></article>').join("")||'<div class="wf-empty">No assignments recorded.</div>')+'</div></div><div class="card"><h2>'+(editingAssignment?"Edit project assignment":"Assign worker to project")+'</h2><form id="wf-assignment-form" data-id="'+esc(v.id||"")+'">'+select("Worker *","wf-a-worker",workerOptions(),v.workerId||"")+select("Project","wf-a-project",projectOptions(),v.projectId||"")+field("Role / task","wf-a-role","text",v.role||"",'required maxlength="120" placeholder="e.g. blockwork mason"')+select("Pay basis","wf-a-basis",[["Daily","Daily"],["Hourly","Hourly"],["Fixed","Fixed task / contract"],["Task","Per task"]],v.basis||"Daily")+field("Agreed rate (GMD)","wf-a-rate","number",v.rate??"",'required min="0" step="0.01"')+field("Start date","wf-a-start","date",v.start||today())+field("End date","wf-a-end","date",v.end||"")+select("Assignment status","wf-a-status",[["Planned","Planned"],["Active","Active"],["Completed","Completed"],["Cancelled","Cancelled"]],v.status||"Planned")+'<p class="wf-note">Record the agreed terms with the worker. Confirm worker classification and written terms under applicable law before live use.</p><div class="form-actions">'+(editingAssignment?'<button type="button" class="btn secondary" data-wf="cancel-assignment">Cancel edit</button>':"")+'<button class="btn primary" type="submit">'+(editingAssignment?"Save assignment changes":"Save assignment")+'</button></div><p id="wf-error" class="wf-note" role="status"></p></form></div></div>';
  }
    const rows=assignments().slice().reverse();
    $("wf-content").innerHTML='<div class="wf-layout"><div class="card"><h2>Project assignments</h2><div class="wf-list">'+(rows.map(a=>'<article class="wf-item"><h3>'+esc(workerLabel(a))+'</h3><div class="wf-meta">'+esc(a.role)+' · '+esc(projectName(a.projectId))+'<br>'+esc(a.start||"Start not set")+' to '+esc(a.end||"End not set")+' · '+esc(a.status)+'<br>Agreed pay basis: '+esc(a.basis)+' · '+fmt(a.rate)+' per '+esc(a.basis.toLowerCase())+'</div></article>').join("")||'<div class="wf-empty">No assignments recorded.</div>')+'</div></div><div class="card"><h2>Assign worker to project</h2><form id="wf-assignment-form">'+select("Worker *","wf-a-worker",workerOptions(),"")+select("Project","wf-a-project",projectOptions(),"")+field("Role / task","wf-a-role","text","",'required maxlength="120" placeholder="e.g. blockwork mason"')+select("Pay basis","wf-a-basis",[["Daily","Daily"],["Hourly","Hourly"],["Fixed","Fixed task / contract"],["Task","Per task"]],"Daily")+field("Agreed rate (GMD)","wf-a-rate","number","",'required min="0" step="0.01"')+field("Start date","wf-a-start","date",today())+field("End date","wf-a-end","date","")+select("Assignment status","wf-a-status",[["Planned","Planned"],["Active","Active"],["Completed","Completed"],["Cancelled","Cancelled"]],"Planned")+'<p class="wf-note">Record the agreed terms with the worker. Confirm worker classification and written terms under applicable law before live use.</p><div class="form-actions"><button class="btn primary" type="submit">Save assignment</button></div><p id="wf-error" class="wf-note" role="status"></p></form></div></div>';
  }
  function renderAttendance(){
    const rows=attendance().slice().reverse();
    const estimates=attendance().map(a=>({record:a,result:attendanceCost(a)}));
    const estimatedTotal=estimates.filter(x=>x.result.state==="estimated").reduce((sum,x)=>sum+x.result.amount,0);
    const estimatedCount=estimates.filter(x=>x.result.state==="estimated").length;
    const estimateLabel=a=>{const r=attendanceCost(a);return r.state==="estimated"?"Estimated labour: "+fmt(r.amount)+" GMD":r.state==="fixed-or-task"?"Not calculated · fixed/task rate":r.state==="ambiguous"?"Not calculated · multiple assignments":r.state==="unmatched"?"Not calculated · no matching assignment":"No worked hours to cost";};
    $("wf-content").innerHTML='<div class="card"><h2>Attendance-based labour estimate</h2><p class="wf-note">'+fmt(estimatedTotal)+' GMD across '+estimatedCount+' matched attendance record(s). This is an estimate, not an amount due or paid. Daily rates count one full attendance day; hourly rates use recorded hours. Fixed/task rates, unmatched records and ambiguous assignments are excluded. No overtime, deductions or partial-day proration is assumed.</p></div><div class="wf-layout"><div class="card"><h2>Attendance history</h2><div class="wf-list">'+(rows.map(a=>'<article class="wf-item"><h3>'+esc(workerLabel(a))+'</h3><div class="wf-meta">'+esc(a.date)+' · '+esc(projectName(a.projectId))+'<br>'+esc(a.status)+' · '+esc(a.hours||0)+' hours worked<br>'+esc(estimateLabel(a))+(a.notes?"<br>"+esc(a.notes):"")+'</div></article>').join("")||'<div class="wf-empty">No attendance records yet.</div>')+'</div></div><div class="card"><h2>Record attendance</h2><form id="wf-attendance-form">'+select("Worker *","wf-t-worker",workerOptions(),"")+select("Project","wf-t-project",projectOptions(),"")+field("Date *","wf-t-date","date",today(),'required')+select("Attendance","wf-t-status",[["Present","Present"],["Late","Late"],["Absent","Absent"],["Leave","Leave"]],"Present")+field("Hours worked","wf-t-hours","number","",'min="0" max="24" step="0.25"')+'<div class="field"><label for="wf-t-notes">Short work-related note (optional)</label><textarea id="wf-t-notes" maxlength="300" placeholder="Do not record medical or sensitive reasons"></textarea></div><div class="form-actions"><button class="btn primary" type="submit">Save attendance</button></div><p id="wf-error" class="wf-note" role="status"></p></form></div></div>';
  }
  function payReconciliation(){
    const groups=new Map(),cashRows=Array.isArray(company().cashTransactions)?company().cashTransactions:[],usedCash=new Set(),unallocated={due:0,paid:0,pendingPayments:0,records:0};
    const periodOf=p=>p&&p.periodStart&&p.periodEnd?String(p.periodStart)+".."+String(p.periodEnd):"";
    const get=(workerId,projectId,period,source)=>{const k=String(workerId)+"::"+String(projectId||"")+"::"+period;if(!groups.has(k))groups.set(k,{workerId,projectId:projectId||null,periodStart:period.split("..")[0],periodEnd:period.split("..")[1],workerNameSnapshot:source&&source.workerNameSnapshot,workerTradeSnapshot:source&&source.workerTradeSnapshot,estimated:0,estimatedEntries:0,due:0,paid:0,pendingPayments:0,dueEntries:0,paidEntries:0});const g=groups.get(k);if(g.workerNameSnapshot==null&&source&&source.workerNameSnapshot!=null&&source.workerTradeSnapshot!=null){g.workerNameSnapshot=source.workerNameSnapshot;g.workerTradeSnapshot=source.workerTradeSnapshot;}return g;};
    const confirm=p=>{const tx=cashRows.find(x=>x&&String(x.id)===String(p.cashTransactionId));const ok=p.kind==="Payment made"&&p.status==="Paid"&&tx&&tx.direction==="Paid"&&tx.category==="Labour / workforce"&&!tx.reversalOf&&!tx.reversedBy&&Math.abs(Number(tx.amount)-Number(p.amount))<=0.009&&(!p.projectId||String(tx.projectId||"")===String(p.projectId))&&!usedCash.has(String(p.cashTransactionId));if(ok)usedCash.add(String(p.cashTransactionId));return ok;};
    pay().forEach(p=>{if(!p||!worker(p.workerId))return;const period=periodOf(p);if(!period){unallocated.records++;if(p.kind==="Amount due")unallocated.due+=Number(p.amount)||0;else if(p.kind==="Payment made"){if(confirm(p))unallocated.paid+=Number(p.amount)||0;else unallocated.pendingPayments+=Number(p.amount)||0;}return;}const g=get(p.workerId,p.projectId,period,p);if(p.kind==="Amount due"){g.due+=Number(p.amount)||0;g.dueEntries++;}else if(p.kind==="Payment made"){if(confirm(p)){g.paid+=Number(p.amount)||0;g.paidEntries++;}else g.pendingPayments+=Number(p.amount)||0;}});
    const periodTargets=new Map();pay().forEach(p=>{const period=periodOf(p);if(period&&worker(p.workerId)){const k=String(p.workerId)+"::"+String(p.projectId||"")+"::"+period;periodTargets.set(k,{workerId:p.workerId,projectId:p.projectId,period});}});
    attendance().forEach(a=>{const r=attendanceCost(a);if(r.state!=="estimated")return;const date=String(a.date||"");periodTargets.forEach(t=>{if(t.workerId===a.workerId&&String(t.projectId||"")===String(a.projectId||"")&&date>=t.period.split("..")[0]&&date<=t.period.split("..")[1]){const g=get(t.workerId,t.projectId,t.period,a);g.estimated+=r.amount;g.estimatedEntries++;}});});
    const rows=Array.from(groups.values()).map(g=>({...g,unpaidDue:Math.max(0,g.due-g.paid),paidExcess:Math.max(0,g.paid-g.due),dueVariance:g.due-g.estimated})).sort((x,y)=>String(workerRecordLabel(x,worker(x.workerId))).localeCompare(String((worker(y.workerId)||{}).name||"")));
    return {rows,unallocated};
  }
  function payReconciliationView(){
    const result=payReconciliation(),rows=result.rows,u=result.unallocated,total=x=>rows.reduce((sum,r)=>sum+r[x],0);
    const html=rows.map(r=>{const estimate=r.estimatedEntries?fmt(r.estimated):"Not available",variance=r.estimatedEntries?fmt(r.dueVariance):"Not comparable",state=r.unpaidDue>0.009?"Due balance remains":r.pendingPayments>0.009?"Payment needs confirmation":"No recorded due balance";
      return '<article class="wf-item"><h3>'+esc(workerRecordLabel(r,worker(r.workerId)))+' - '+esc(projectName(r.projectId))+'</h3><div class="wf-meta">Covered period: <strong>'+esc(r.periodStart)+' to '+esc(r.periodEnd)+'</strong><br>Attendance estimate: '+estimate+' GMD; Amounts due: '+fmt(r.due)+' GMD; Confirmed paid: '+fmt(r.paid)+' GMD<br>Unpaid recorded due: '+fmt(r.unpaidDue)+' GMD; Confirmed excess: '+fmt(r.paidExcess)+' GMD; Awaiting confirmation: '+fmt(r.pendingPayments)+' GMD<br>Due less attendance estimate: '+variance+' GMD; '+r.estimatedEntries+' costed attendance record(s), '+r.dueEntries+' due record(s), '+r.paidEntries+' confirmed payment(s)<br>'+esc(state)+'</div></article>';
    }).join("");
    return '<section class="card"><h2>Labour payment reconciliation</h2><p class="wf-note">Comparisons use exact matching worker, project and covered-period dates. Attendance estimates include only costed attendance inside that period. Different or overlapping ranges remain separate and are not prorated; the same attendance may appear in more than one overlapping period, so estimates must not be added across those rows. Historical records without periods remain visible below but are excluded from period comparisons. Attendance estimates are not proof of wages owed. Only Paid entries with a matching, unreversed Finance cash transaction count as confirmed.</p><div class="wf-kpis"><div class="wf-kpi"><strong>See period rows</strong><small>Attendance estimates are not totalled across periods</small></div><div class="wf-kpi"><strong>'+fmt(total("due"))+'</strong><small>Period amounts due (GMD)</small></div><div class="wf-kpi"><strong>'+fmt(total("paid"))+'</strong><small>Period confirmed payments (GMD)</small></div><div class="wf-kpi"><strong>'+fmt(total("unpaidDue"))+'</strong><small>Period unpaid recorded due (GMD)</small></div></div><div class="wf-list">'+(html||'<div class="wf-empty">No period-assigned records are available.</div>')+'</div><article class="wf-item"><h3>Unassigned-period records</h3><div class="wf-meta">'+u.records+' legacy/unallocated records; Amounts due: '+fmt(u.due)+' GMD; Confirmed payments: '+fmt(u.paid)+' GMD; Awaiting confirmation: '+fmt(u.pendingPayments)+' GMD. These records are preserved, not compared.</div></article></section>';
  }
  function renderPay(){
    const rows=pay().slice().reverse();
    const cashOptions=[["","No linked Finance payment"],...(Array.isArray(company().cashTransactions)?company().cashTransactions:[]).filter(x=>x&&x.direction==="Paid"&&x.category==="Labour / workforce"&&!x.reversalOf&&!x.reversedBy).map(x=>[x.id,fmt(x.amount)+" GMD · "+(x.date||"No date")+" · "+(x.reference||"Workforce payment")])];
    $("wf-content").innerHTML=payReconciliationView()+'<div class="wf-layout"><div class="card"><h2>Pay records</h2><div class="wf-list">'+(rows.map(p=>'<article class="wf-item"><h3>'+esc(workerLabel(p))+'</h3><div class="wf-meta">'+esc(p.date)+' · '+esc(p.kind)+' · '+esc(projectName(p.projectId))+(p.periodStart&&p.periodEnd?'<br>Covered: '+esc(p.periodStart)+' to '+esc(p.periodEnd):'<br>Covered period: Unassigned')+'<br>Amount: <strong>'+fmt(p.amount)+'</strong> GMD · '+esc(p.status)+(p.cashTransactionId?" · Finance link: "+esc(p.cashTransactionId):"")+(p.reference?"<br>Reference: "+esc(p.reference):"")+'</div></article>').join("")||'<div class="wf-empty">No pay records yet.</div>')+'</div></div><div class="card"><h2>Record agreed pay / payment</h2><form id="wf-pay-form">'+select("Worker *","wf-p-worker",workerOptions(),"")+select("Project (optional)","wf-p-project",projectOptions(),"")+select("Record type","wf-p-kind",[["Amount due","Amount due"],["Payment made","Payment made"]],"Amount due")+field("Amount (GMD) *","wf-p-amount","number","",'required min="0.01" step="0.01"')+field("Date *","wf-p-date","date",today(),'required')+field("Covered period start (optional)","wf-p-period-start","date","")+field("Covered period end (optional)","wf-p-period-end","date","")+select("Status","wf-p-status",[["Recorded","Recorded"],["Pending confirmation","Pending confirmation"],["Paid","Paid"]],"Recorded")+select("Existing Finance cash payment (required when marking paid)","wf-p-cash",cashOptions,"")+field("Payment reference (optional)","wf-p-reference","text","",'maxlength="100"')+'<p class="wf-note">For reliable comparisons, enter both covered-period dates on each due and payment record. Leave both blank only for historical/unallocated records. The payment date may fall after the covered period. This is a manual record only. WinnerBuild does not transfer money, calculate statutory deductions, run payroll or verify payment. Record “Paid” only after independently confirming payment.</p><div class="form-actions"><button class="btn primary" type="submit">Save pay record</button></div><p id="wf-error" class="wf-note" role="status"></p></form></div></div>';
  }
  function render(){
    styles();const integrityIssues=workforceIntegrity();
    const c=company(),w=workers(),a=assignments();
    panel.innerHTML='<div class="card" style="margin-bottom:14px;padding:12px"><h2>Workforce record integrity</h2><p class="wf-note">Read-only checks for duplicate IDs, missing worker/project links, invalid dates and numeric values. Historical records are not changed automatically.</p>'+(integrityIssues.length?'<div class="wf-list">'+integrityIssues.slice(0,8).map(x=>'<div class="wf-item"><div class="wf-meta">'+esc(x)+'</div></div>').join("")+(integrityIssues.length>8?'<p class="wf-note">And '+(integrityIssues.length-8)+' more issue(s).</p>':"")+'</div>':'<p class="wf-note">No workforce integrity issues detected by these checks.</p>')+'</div><div class="heading"><div><h1>Workforce Management</h1><p>Skills, fair work, project assignments, attendance and agreed pay records.</p></div></div><div class="notice"><strong>Local demonstration only:</strong> Workforce records stay in this browser. Do not enter real worker contact, attendance or payment information until secure sign-in, permissions, encrypted storage, backups and audit controls are implemented.</div><div class="wf-kpis"><div class="wf-kpi"><strong>'+w.length+'</strong><small>Worker profiles</small></div><div class="wf-kpi"><strong>'+a.filter(x=>x.status==="Active").length+'</strong><small>Active assignments</small></div><div class="wf-kpi"><strong>'+attendance().length+'</strong><small>Attendance entries</small></div></div><div class="wf-tabs" role="tablist"><button data-wf-tab="workers" class="'+(tab==="workers"?"active":"")+'">Workers</button><button data-wf-tab="assignments" class="'+(tab==="assignments"?"active":"")+'">Assignments</button><button data-wf-tab="attendance" class="'+(tab==="attendance"?"active":"")+'">Attendance</button><button data-wf-tab="pay" class="'+(tab==="pay"?"active":"")+'">Pay records</button></div><div id="wf-content"></div><p class="wf-note">Fair-work reminder: explain duties, pay basis, expected hours, safety arrangements and complaint routes clearly. Check current Gambian requirements on worker classification, contracts, wages, leave, occupational safety, tax and social security before using this for real operations.</p>';
    if(tab==="workers")renderWorkers();if(tab==="assignments")renderAssignments();if(tab==="attendance")renderAttendance();if(tab==="pay")renderPay();
  }
  panel.addEventListener("click",e=>{
    const t=e.target.closest("[data-wf-tab]");if(t){tab=t.dataset.wfTab;editingWorker=null;editingAssignment=null;render();return;}
    const b=e.target.closest("[data-wf]");if(!b)return;
    const id=b.dataset.id;
    if(b.dataset.wf==="new-worker"){editingWorker=null;$("wf-editor").innerHTML=workerForm(null);}
    if(b.dataset.wf==="edit-assignment"){const matches=assignments().filter(x=>x&&String(x.id)===String(id));if(matches.length!==1){alert("This assignment is missing or has a duplicate ID. Editing is blocked until the record is reviewed.");return;}editingAssignment=JSON.parse(JSON.stringify(matches[0]));renderAssignments();}
    if(b.dataset.wf==="cancel-assignment"){editingAssignment=null;renderAssignments();}
    if(b.dataset.wf==="edit-worker"){editingWorker=JSON.parse(JSON.stringify(worker(id)));renderWorkers();}
    if(b.dataset.wf==="cancel"){editingWorker=null;renderWorkers();}
    if(b.dataset.wf==="delete-worker"){
      const matches=workers().filter(x=>x&&String(x.id)===String(id));if(matches.length!==1){alert("This worker ID is missing or duplicated. Deletion is blocked until the record is reviewed.");return;}
      if(assignments().some(x=>String(x.workerId)===String(id))||attendance().some(x=>String(x.workerId)===String(id))||pay().some(x=>String(x.workerId)===String(id))||(Array.isArray(company().workerProfileHistory)&&company().workerProfileHistory.some(x=>String(x.workerId)===String(id)))){alert("This worker has linked assignment, attendance, pay or profile-history records. Keep the profile for record integrity; change availability/status instead.");return;}
      if(confirm("Delete this worker profile? This cannot be undone in this browser.")){const before=workers().slice();company().workers=before.filter(x=>x.id!==id);if(!save()){company().workers=before;return;}render();}
    }
  });
  panel.addEventListener("input",e=>{if(e.target.id==="wf-search"){const q=e.target.value;renderWorkers();const s=$("wf-search");if(s){s.focus();s.setSelectionRange(q.length,q.length);}}});
  panel.addEventListener("submit",e=>{const snapshot=JSON.parse(JSON.stringify(company()));
    const form=e.target;
    if(form.id==="wf-worker-form"){
      e.preventDefault();const val=id=>$(id).value.trim(),d={name:val("wf-name"),trade:$("wf-trade").value,skills:val("wf-skills"),experience:val("wf-experience"),qualification:val("wf-qualification"),type:$("wf-type").value,availability:$("wf-availability").value,phone:val("wf-phone"),contactPermission:$("wf-contact-permission").checked,notes:val("wf-notes")};
      if(d.phone&&!d.contactPermission){$("wf-error").textContent="Confirm permission or another valid lawful basis before storing a phone number.";return;}
      if(d.experience!==""&&(!Number.isInteger(Number(d.experience))||Number(d.experience)<0||Number(d.experience)>80)){$("wf-error").textContent="Enter experience as a whole number from 0 to 80.";return;}
      const editId=form.dataset.id||"",matches=editId?workers().filter(x=>x&&String(x.id)===String(editId)):[],old=editId?(matches.length===1?matches[0]:null):null;if(editId&&!old){$("wf-error").textContent="This worker record is missing or has a duplicate ID. Editing is blocked until the record is reviewed.";return;}const at=new Date().toISOString();if(old){const before={name:old.name,trade:old.trade};captureLegacyWorkerSnapshots(company(),editId,before,at);const event=workerProfileChangeEvent(before,d,editId,uid(),at);Object.assign(old,d,{updated:at});if(event)arr("workerProfileHistory").push(event);}else workers().push({...d,id:uid(),created:at});
      editingWorker=null;if(!save()){wbRestoreCompanySnapshot(snapshot);alert("Changes were not saved. The previous data has been restored.");render();return;}render();return;
    }
    if(form.id==="wf-assignment-form"){
      e.preventDefault();const workerId=$("wf-a-worker").value,role=$("wf-a-role").value.trim(),rate=Number($("wf-a-rate").value),start=$("wf-a-start").value,end=$("wf-a-end").value;
      if(workerMatches(workerId).length!==1||!role||!Number.isFinite(rate)||rate<0){$("wf-error").textContent="Choose exactly one saved worker, enter a role and a valid non-negative rate.";return;}
       if(!validProject($("wf-a-project").value)){$("wf-error").textContent="Choose a project in the active workspace or leave the project link blank.";return;}
      if(!validDate(start)||!validDate(end)||(start&&end&&end<start)){$("wf-error").textContent="Enter valid calendar dates; the end date cannot be earlier than the start date.";return;}
      const editId=form.dataset.id||"",matches=editId?assignments().filter(x=>x&&String(x.id)===String(editId)):[],old=editId?(matches.length===1?matches[0]:null):null;if(editId&&!old){$("wf-error").textContent="This assignment is missing or has a duplicate ID. Editing is blocked until the record is reviewed.";return;}const at=new Date().toISOString(),next={workerId,...workerIdentitySnapshot(worker(workerId)),workerSnapshotCapturedAt:old?.workerSnapshotCapturedAt||at,workerSnapshotSource:old?.workerSnapshotSource||"record-created",projectId:$("wf-a-project").value||null,role,basis:$("wf-a-basis").value,rate,start,end,status:$("wf-a-status").value};if(old){const before={workerId:old.workerId,projectId:old.projectId,role:old.role,basis:old.basis,rate:old.rate,start:old.start,end:old.end,status:old.status};Object.assign(old,next,{updated:at});arr("assignmentHistory").push({id:uid(),assignmentId:old.id,at,before,after:{...next},action:"assignment-updated"});}else assignments().push({id:uid(),...next,created:at});editingAssignment=null;if(!save()){wbRestoreCompanySnapshot(snapshot);alert("Changes were not saved. The previous data has been restored.");render();return;}render();return;
    }
    if(form.id==="wf-attendance-form"){
      e.preventDefault();const workerId=$("wf-t-worker").value,hours=$("wf-t-hours").value;
      if(workerMatches(workerId).length!==1){$("wf-error").textContent="Choose exactly one saved worker.";return;}
       if(!validProject($("wf-t-project").value)){$("wf-error").textContent="Choose a project in the active workspace or leave the project link blank.";return;}
      if(!validDate($("wf-t-date").value)||!$("wf-t-date").value){$("wf-error").textContent="Enter a valid attendance date.";return;}
       if(hours!==""&&(!Number.isFinite(Number(hours))||Number(hours)<0||Number(hours)>24)){$("wf-error").textContent="Hours must be between 0 and 24.";return;}
      attendance().push({id:uid(),workerId,...workerIdentitySnapshot(worker(workerId)),workerSnapshotCapturedAt:new Date().toISOString(),workerSnapshotSource:"record-created",projectId:$("wf-t-project").value,date:$("wf-t-date").value,status:$("wf-t-status").value,hours:hours===""?0:Number(hours),notes:$("wf-t-notes").value.trim(),created:new Date().toISOString()});if(!save()){wbRestoreCompanySnapshot(snapshot);alert("Changes were not saved. The previous data has been restored.");render();return;}render();return;
    }
    if(form.id==="wf-pay-form"){
      e.preventDefault();const workerId=$("wf-p-worker").value,amount=Number($("wf-p-amount").value),kind=$("wf-p-kind").value,status=$("wf-p-status").value,projectId=$("wf-p-project").value,cashTransactionId=$("wf-p-cash").value;const periodStart=$("wf-p-period-start").value,periodEnd=$("wf-p-period-end").value;
      if(workerMatches(workerId).length!==1||!Number.isFinite(amount)||amount<=0){$("wf-error").textContent="Choose exactly one saved worker and enter an amount greater than zero.";return;}
      if(!validDate($("wf-p-date").value)||!$("wf-p-date").value){$("wf-error").textContent="Enter a valid pay record date.";return;}
      if(Boolean(periodStart)!==Boolean(periodEnd)||(periodStart&&(!validDate(periodStart)||!validDate(periodEnd)||periodStart>periodEnd))){$("wf-error").textContent="Enter both valid covered-period dates, with the start on or before the end, or leave both blank.";return;}
      if(!validProject(projectId)){$("wf-error").textContent="Choose a valid project.";return;}
      if(status==="Paid"&&(kind!=="Payment made"||!cashTransactionId)){$("wf-error").textContent="A record can be marked Paid only as Payment made with an existing Finance cash payment linked.";return;}
      if(cashTransactionId){const tx=(Array.isArray(company().cashTransactions)?company().cashTransactions:[]).find(x=>String(x.id)===String(cashTransactionId));if(kind!=="Payment made"||!tx||tx.direction!=="Paid"||tx.category!=="Labour / workforce"||tx.reversalOf||tx.reversedBy||Math.abs(Number(tx.amount)-amount)>0.009||(projectId&&String(tx.projectId||"")!==String(projectId))||pay().some(x=>String(x.cashTransactionId||"")===String(cashTransactionId))){$("wf-error").textContent="Choose an unused, active Finance payment categorised Labour / workforce for the same amount and project.";return;}}
       pay().push({id:uid(),workerId,...workerIdentitySnapshot(worker(workerId)),workerSnapshotCapturedAt:new Date().toISOString(),workerSnapshotSource:"record-created",projectId:projectId||null,kind,amount,date:$("wf-p-date").value,periodStart:periodStart||null,periodEnd:periodEnd||null,status,cashTransactionId:cashTransactionId||null,reference:$("wf-p-reference").value.trim(),created:new Date().toISOString()});if(!save()){wbRestoreCompanySnapshot(snapshot);alert("Changes were not saved. The previous data has been restored.");render();return;}render();
    }
  });
  const oldShow=window.showPanel;
  window.showPanel=function(name){oldShow(name);if(name==="workforce")render();};
  const oldRender=window.render;
  window.render=function(){oldRender();if($("panel-workforce").classList.contains("active"))render();};
  render();
})();