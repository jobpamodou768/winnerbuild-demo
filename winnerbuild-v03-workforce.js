/* WinnerBuild v0.3 — Workforce Management
   Local demonstration records only. Do not store real worker or payroll data here. */
(function(){
  "use strict";
  const panel=document.getElementById("panel-workforce");
  if(!panel)return;
  let tab="workers", editingWorker=null;
  const $=id=>document.getElementById(id);
  const arr=k=>{const c=company();if(!Array.isArray(c[k]))c[k]=[];return c[k];};
  const uid=()=> "wf-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const today=()=>new Date().toISOString().slice(0,10);
  const fmt=n=>"D"+Number(n||0).toLocaleString("en-US",{maximumFractionDigits:2});
  const projects=()=>company().projects||[];
  const workers=()=>arr("workers");
  const assignments=()=>arr("assignments");
  const attendance=()=>arr("attendance");
  const pay=()=>arr("payRecords");
  const progressRecords=()=>arr("workProgressRecords");
  const worker=id=>{const matches=workers().filter(x=>String(x.id)===String(id));return matches.length===1?matches[0]:null;};
  const workerHasHistory=id=>assignments().some(x=>String(x.workerId)===String(id))||attendance().some(x=>String(x.workerId)===String(id))||progressRecords().some(x=>String(x.workerId)===String(id))||pay().some(x=>String(x.workerId)===String(id));
  const projectName=id=>(projects().find(p=>String(p.id)===String(id))||{}).name||"Project not linked";
  const opts=(items,selected)=>items.map(x=>'<option value="'+esc(x[0])+'" '+(String(x[0])===String(selected)?"selected":"")+'>'+esc(x[1])+'</option>').join("");
  const field=(label,id,type="text",value="",extra="")=>'<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></div>';
  const select=(label,id,options,value)=>'<div class="field"><label for="'+id+'">'+label+'</label><select id="'+id+'">'+opts(options,value)+'</select></div>';
  const projectOptions=[["","No project linked"],...projects().map(p=>[p.id,p.name])];
  const workerOptions=[["","Choose worker"],...workers().map(w=>[w.id,w.name+" — "+w.trade])];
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
      .wf-progress-kpi{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}
      .wf-progress-kpi span{background:#f5f7fa;border-radius:8px;padding:7px 9px;font-size:11px}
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
    $("wf-content").innerHTML='<div class="wf-layout"><div><div class="card"><div class="toolbar"><input class="search" id="wf-search" placeholder="Search workers, trades or skills…" value="'+esc(q)+'"><button class="btn primary" data-wf="new-worker">＋ Add worker</button></div><div class="wf-list" style="margin-top:12px">'+(list.map(w=>'<article class="wf-item"><h3>'+esc(w.name)+'</h3><div class="wf-meta"><strong>'+esc(w.trade)+'</strong> · '+esc(w.type)+'<br>Skills: '+esc(w.skills||"Not recorded")+'<br>Experience: '+(w.experience!==""&&w.experience!=null?esc(w.experience)+" years":"Not recorded")+' · Availability: '+esc(w.availability)+'<br>Phone: '+(w.contactPermission?esc(w.phone||"Not recorded"):"Not displayed")+'</div><div class="wf-actions"><button class="btn secondary" data-wf="edit-worker" data-id="'+esc(w.id)+'">Edit</button><button class="btn secondary" data-wf="delete-worker" data-id="'+esc(w.id)+'">Delete</button></div></article>').join("")||'<div class="wf-empty">No worker profiles found. Add a worker to begin.</div>')+'</div></div></div><div id="wf-editor">'+(editingWorker?workerForm(editingWorker):'<div class="card"><h2>Skills-first workforce</h2><p class="wf-note">Include skilled tradespeople, experienced workers and apprentices. Practical experience can be recorded alongside formal qualifications.</p><p class="wf-note">A profile is not identity, licence or qualification verification.</p></div>')+'</div></div>';
  }
  function renderAssignments(){
    const rows=assignments().slice().reverse();
    $("wf-content").innerHTML='<div class="wf-layout"><div class="card"><h2>Project assignments</h2><div class="wf-list">'+(rows.map(a=>'<article class="wf-item"><h3>'+esc((worker(a.workerId)||{}).name||"Worker record unavailable")+'</h3><div class="wf-meta">'+esc(a.role)+' · '+esc(projectName(a.projectId))+'<br>'+esc(a.start||"Start not set")+' to '+esc(a.end||"End not set")+' · '+esc(a.status)+'<br>Agreed pay basis: '+esc(a.basis)+' · '+fmt(a.rate)+' per '+esc(a.basis.toLowerCase())+'</div></article>').join("")||'<div class="wf-empty">No assignments recorded.</div>')+'</div></div><div class="card"><h2>Assign worker to project</h2><form id="wf-assignment-form">'+select("Worker *","wf-a-worker",workerOptions,"")+select("Project","wf-a-project",projectOptions,"")+field("Role / task","wf-a-role","text","",'required maxlength="120" placeholder="e.g. blockwork mason"')+select("Pay basis","wf-a-basis",[["Daily","Daily"],["Hourly","Hourly"],["Fixed","Fixed task / contract"],["Task","Per task"]],"Daily")+field("Agreed rate (GMD)","wf-a-rate","number","",'required min="0" step="0.01"')+field("Start date","wf-a-start","date",today())+field("End date","wf-a-end","date","")+select("Assignment status","wf-a-status",[["Planned","Planned"],["Active","Active"],["Completed","Completed"],["Cancelled","Cancelled"]],"Planned")+'<p class="wf-note">Record the agreed terms with the worker. Confirm worker classification and written terms under applicable law before live use.</p><div class="form-actions"><button class="btn primary" type="submit">Save assignment</button></div><p id="wf-error" class="wf-note" role="status"></p></form></div></div>';
  }
  function renderAttendance(){
    const rows=attendance().slice().reverse();
    $("wf-content").innerHTML='<div class="wf-layout"><div class="card"><h2>Attendance history</h2><div class="wf-list">'+(rows.map(a=>'<article class="wf-item"><h3>'+esc((worker(a.workerId)||{}).name||"Worker record unavailable")+'</h3><div class="wf-meta">'+esc(a.date)+' · '+esc(projectName(a.projectId))+'<br>'+esc(a.status)+' · '+esc(a.hours||0)+' hours worked'+(a.notes?"<br>"+esc(a.notes):"")+'</div></article>').join("")||'<div class="wf-empty">No attendance records yet.</div>')+'</div></div><div class="card"><h2>Record attendance</h2><form id="wf-attendance-form">'+select("Worker *","wf-t-worker",workerOptions,"")+select("Project","wf-t-project",projectOptions,"")+field("Date *","wf-t-date","date",today(),'required')+select("Attendance","wf-t-status",[["Present","Present"],["Late","Late"],["Absent","Absent"],["Leave","Leave"]],"Present")+field("Hours worked","wf-t-hours","number","",'min="0" max="24" step="0.25"')+'<div class="field"><label for="wf-t-notes">Short work-related note (optional)</label><textarea id="wf-t-notes" maxlength="300" placeholder="Do not record medical or sensitive reasons"></textarea></div><div class="form-actions"><button class="btn primary" type="submit">Save attendance</button></div><p id="wf-error" class="wf-note" role="status"></p></form></div></div>';
  }
  function renderProgress(){
    const rows=progressRecords().slice().reverse();
    const assignmentOptions=[["","Choose project assignment"],...assignments().filter(a=>a.projectId&&a.status!=="Cancelled").map(a=>[a.id,(worker(a.workerId)||{}).name+" · "+a.role+" · "+projectName(a.projectId)])];
    const attendanceOptions=[["","Choose matching attendance record"],...attendance().filter(a=>a.projectId&&["Present","Late"].includes(a.status)).map(a=>[a.id,(worker(a.workerId)||{}).name+" · "+a.date+" · "+projectName(a.projectId)+" · "+(a.hours||0)+"h"])];
    const milestoneOptions=[["","No milestone link"],...(window.WBGetProjectMilestones?window.WBGetProjectMilestones().filter(m=>m.status!=="Cancelled").map(m=>[m.id,m.title+" · "+projectName(m.projectId)]):[])];
    const projectCount=new Set(rows.map(x=>x.projectId)).size,totalLabour=rows.reduce((n,x)=>n+Number(x.labourCost||0),0);
    $("wf-content").innerHTML='<div class="wf-progress-kpi"><span><strong>'+rows.length+'</strong> recorded work activities</span><span><strong>'+projectCount+'</strong> projects with progress</span><span><strong>'+fmt(totalLabour)+'</strong> GMD recorded labour cost</span></div><div class="wf-layout"><div class="card"><h2>Measured work progress</h2><div class="wf-list">'+(rows.map(x=>'<article class="wf-item"><h3>'+esc(x.activity)+'</h3><div class="wf-meta">'+esc(projectName(x.projectId))+' · '+esc(x.date)+'<br>Worker: '+esc((worker(x.workerId)||{}).name||"Unavailable")+' · '+esc(x.role||"")+'<br>Completed: <strong>'+esc(x.quantity)+' / '+esc(x.plannedQuantity)+' '+esc(x.unit)+'</strong> · '+(Number(x.plannedQuantity)>0?Math.round(Number(x.quantity)/Number(x.plannedQuantity)*100):0)+'% of recorded plan<br>Attendance: '+esc(x.attendanceId||"Not linked")+' · Labour: '+esc(x.labourHours)+' hours · Cost: '+fmt(x.labourCost)+' GMD · '+esc(x.costMethod)+(x.notes?'<br>'+esc(x.notes):'')+'</div></article>').join("")||'<div class="wf-empty">No measured work progress recorded yet.</div>')+'</div></div><div class="card"><h2>Record completed work</h2><form id="wf-progress-form">'+select("Project assignment *","wf-g-assignment",assignmentOptions,"")+select("Matching attendance record *","wf-g-attendance",attendanceOptions,"")+select("Project milestone (optional)","wf-g-milestone",milestoneOptions,"")+field("Work activity / task *","wf-g-activity","text","",'required maxlength="140" placeholder="e.g. Ground-floor blockwork"')+field("Planned total quantity *","wf-g-planned","number","",'required min="0.0001" step="any"')+field("Quantity completed *","wf-g-quantity","number","",'required min="0.0001" step="any"')+select("Measurement unit *","wf-g-unit",[["item","item"],["m","metre (m)"],["m²","square metre (m²)"],["m³","cubic metre (m³)"],["kg","kilogram (kg)"],["tonne","tonne"],["load","load"],["day","day"],["set","set"]],"m²")+field("Labour hours allocated *","wf-g-hours","number","",'required min="0.01" max="24" step="0.25"')+field("Verified labour cost for non-hourly pay basis (GMD)","wf-g-cost","number","",'min="0" step="0.01"')+'<div class="field"><label><input id="wf-g-cost-confirm" type="checkbox"> I checked this labour cost against the agreed terms / site record.</label></div><div class="field"><label for="wf-g-notes">Measurement / site notes</label><textarea id="wf-g-notes" maxlength="500"></textarea></div><p class="wf-note">Hourly assignments calculate labour cost from allocated hours × agreed hourly rate. Daily, fixed and task rates require a manually entered, confirmed cost. Attendance hours are allocated once and cannot be double-counted. Quantities are recorded as entered; they are not certified measurements.</p><div class="form-actions"><button class="btn primary" type="submit">Save work progress</button></div><p id="wf-error" class="wf-note" role="status" aria-live="polite"></p></form></div></div>';
  }
  function renderPay(){
    const rows=pay().slice().reverse();
    $("wf-content").innerHTML='<div class="wf-layout"><div class="card"><h2>Pay records</h2><div class="wf-list">'+(rows.map(p=>'<article class="wf-item"><h3>'+esc((worker(p.workerId)||{}).name||"Worker record unavailable")+'</h3><div class="wf-meta">'+esc(p.date)+' · '+esc(p.kind)+'<br>Amount: <strong>'+fmt(p.amount)+'</strong> GMD · '+esc(p.status)+(p.reference?"<br>Reference: "+esc(p.reference):"")+'</div></article>').join("")||'<div class="wf-empty">No pay records yet.</div>')+'</div></div><div class="card"><h2>Record agreed pay / payment</h2><form id="wf-pay-form">'+select("Worker *","wf-p-worker",workerOptions,"")+select("Record type","wf-p-kind",[["Amount due","Amount due"],["Payment made","Payment made"]],"Amount due")+field("Amount (GMD) *","wf-p-amount","number","",'required min="0.01" step="0.01"')+field("Date *","wf-p-date","date",today(),'required')+select("Status","wf-p-status",[["Recorded","Recorded"],["Pending confirmation","Pending confirmation"],["Paid","Paid"]],"Recorded")+field("Payment reference (optional)","wf-p-reference","text","",'maxlength="100"')+'<p class="wf-note">This is a manual record only. WinnerBuild does not transfer money, calculate statutory deductions, run payroll or verify payment. Record “Paid” only after independently confirming payment.</p><div class="form-actions"><button class="btn primary" type="submit">Save pay record</button></div><p id="wf-error" class="wf-note" role="status"></p></form></div></div>';
  }
  function render(){
    styles();
    const c=company(),w=workers(),a=assignments();
    panel.innerHTML='<div class="heading"><div><h1>Workforce Management</h1><p>Skills, fair work, project assignments, attendance and agreed pay records.</p></div></div><div class="notice"><strong>Local demonstration only:</strong> Workforce records stay in this browser. Do not enter real worker contact, attendance or payment information until secure sign-in, permissions, encrypted storage, backups and audit controls are implemented.</div><div class="wf-kpis"><div class="wf-kpi"><strong>'+w.length+'</strong><small>Worker profiles</small></div><div class="wf-kpi"><strong>'+a.filter(x=>x.status==="Active").length+'</strong><small>Active assignments</small></div><div class="wf-kpi"><strong>'+attendance().length+'</strong><small>Attendance entries</small></div></div><div class="wf-tabs" role="tablist"><button data-wf-tab="workers" class="'+(tab==="workers"?"active":"")+'">Workers</button><button data-wf-tab="assignments" class="'+(tab==="assignments"?"active":"")+'">Assignments</button><button data-wf-tab="attendance" class="'+(tab==="attendance"?"active":"")+'">Attendance</button><button data-wf-tab="progress" class="'+(tab==="progress"?"active":"")+'">Work progress</button><button data-wf-tab="pay" class="'+(tab==="pay"?"active":"")+'">Pay records</button></div><div id="wf-content"></div><p class="wf-note">Fair-work reminder: explain duties, pay basis, expected hours, safety arrangements and complaint routes clearly. Check current Gambian requirements on worker classification, contracts, wages, leave, occupational safety, tax and social security before using this for real operations.</p>';
    if(tab==="workers")renderWorkers();if(tab==="assignments")renderAssignments();if(tab==="attendance")renderAttendance();if(tab==="progress")renderProgress();if(tab==="pay")renderPay();
  }
  panel.addEventListener("click",e=>{
    const t=e.target.closest("[data-wf-tab]");if(t){tab=t.dataset.wfTab;editingWorker=null;render();return;}
    const b=e.target.closest("[data-wf]");if(!b)return;
    const id=b.dataset.id;
    if(b.dataset.wf==="new-worker"){editingWorker=null;$("wf-editor").innerHTML=workerForm(null);}
    if(b.dataset.wf==="edit-worker"){
      const matches=workers().filter(x=>String(x.id)===String(id));
      if(matches.length!==1){alert("Worker editing is blocked because the profile is missing or duplicated. Reconcile the worker register first.");return;}
      editingWorker=JSON.parse(JSON.stringify(matches[0]));renderWorkers();
    }
    if(b.dataset.wf==="cancel"){editingWorker=null;renderWorkers();}
    if(b.dataset.wf==="delete-worker"){
      const workerMatches=workers().filter(x=>String(x.id)===String(id));
      if(workerMatches.length!==1){alert("Worker deletion is blocked because the worker record is missing or duplicated. Reconcile the worker register first.");return;}
      if(assignments().some(x=>String(x.workerId)===String(id))||attendance().some(x=>String(x.workerId)===String(id))||pay().some(x=>String(x.workerId)===String(id))||progressRecords().some(x=>String(x.workerId)===String(id))){alert("This worker has linked assignment, attendance, work-progress or pay records. Keep the profile for record integrity; change availability/status instead.");return;}
      if(confirm("Delete this worker profile?")){company().workers=workers().filter(x=>x.id!==id);save();render();}
    }
  });
  panel.addEventListener("input",e=>{if(e.target.id==="wf-search"){const q=e.target.value;renderWorkers();const s=$("wf-search");if(s){s.focus();s.setSelectionRange(q.length,q.length);}}});
  panel.addEventListener("submit",e=>{
    const form=e.target;
    if(form.id==="wf-worker-form"){
      e.preventDefault();const val=id=>$(id).value.trim(),d={name:val("wf-name"),trade:$("wf-trade").value,skills:val("wf-skills"),experience:val("wf-experience"),qualification:val("wf-qualification"),type:$("wf-type").value,availability:$("wf-availability").value,phone:val("wf-phone"),contactPermission:$("wf-contact-permission").checked,notes:val("wf-notes")};
      if(d.phone&&!d.contactPermission){$("wf-error").textContent="Confirm permission or another valid lawful basis before storing a phone number.";return;}
      if(d.experience!==""&&(!Number.isInteger(Number(d.experience))||Number(d.experience)<0||Number(d.experience)>80)){$("wf-error").textContent="Enter experience as a whole number from 0 to 80.";return;}
      const old=form.dataset.id?worker(form.dataset.id):null;
      if(form.dataset.id&&!old){$("wf-error").textContent="This worker profile is missing or duplicated. Reconcile the worker register before editing.";return;}
      if(old&&workerHasHistory(old.id)&&(String(d.name).trim()!==String(old.name).trim()||d.trade!==old.trade)){
        $("wf-error").textContent="This worker has assignment, attendance, work-progress or pay history. The worker's name and trade are locked to preserve historical records. Update availability, skills or work-related notes instead; use a separate authorised identity-correction process for verified corrections.";
        return;
      }
      if(old)Object.assign(old,d,{updated:new Date().toISOString()});else workers().push({...d,id:uid(),created:new Date().toISOString()});
      editingWorker=null;save();render();return;
    }
    if(form.id==="wf-assignment-form"){
      e.preventDefault();const workerId=$("wf-a-worker").value,role=$("wf-a-role").value.trim(),rate=Number($("wf-a-rate").value),start=$("wf-a-start").value,end=$("wf-a-end").value;
      if(!worker(workerId)||!role||!Number.isFinite(rate)||rate<0){$("wf-error").textContent="Choose a saved worker, enter a role and a valid non-negative rate.";return;}
      if(start&&end&&end<start){$("wf-error").textContent="End date cannot be earlier than start date.";return;}
      assignments().push({id:uid(),workerId,projectId:$("wf-a-project").value,role,basis:$("wf-a-basis").value,rate,start,end,status:$("wf-a-status").value,created:new Date().toISOString()});save();render();return;
    }
    if(form.id==="wf-attendance-form"){
      e.preventDefault();const workerId=$("wf-t-worker").value,hours=$("wf-t-hours").value;
      if(!worker(workerId)){$("wf-error").textContent="Choose a saved worker.";return;}
      if(hours!==""&&(!Number.isFinite(Number(hours))||Number(hours)<0||Number(hours)>24)){$("wf-error").textContent="Hours must be between 0 and 24.";return;}
      attendance().push({id:uid(),workerId,projectId:$("wf-t-project").value,date:$("wf-t-date").value,status:$("wf-t-status").value,hours:hours===""?0:Number(hours),notes:$("wf-t-notes").value.trim(),created:new Date().toISOString()});save();render();return;
    }
    if(form.id==="wf-progress-form"){
      e.preventDefault();const a=assignments().find(x=>x.id===$("wf-g-assignment").value),t=attendance().find(x=>x.id===$("wf-g-attendance").value),milestoneId=$("wf-g-milestone").value,quantity=Number($("wf-g-quantity").value),plannedQuantity=Number($("wf-g-planned").value),hours=Number($("wf-g-hours").value),manualCost=$("wf-g-cost").value===""?null:Number($("wf-g-cost").value),activity=$("wf-g-activity").value.trim();
      if(!a||!a.projectId||!projects().some(p=>String(p.id)===String(a.projectId))||!worker(a.workerId)||a.status==="Cancelled"||!activity){$("wf-error").textContent="Choose a valid project assignment and enter an activity.";return;}
      const milestone=milestoneId&&window.WBGetProjectMilestones?window.WBGetProjectMilestones().find(m=>m.id===milestoneId):null;if(milestoneId&&(!milestone||String(milestone.projectId)!==String(a.projectId))){$("wf-error").textContent="Choose a milestone belonging to the same project as the assignment.";return;}
      if(!t||((a.start&&t.date<a.start)||(a.end&&t.date>a.end))){$("wf-error").textContent="Choose attendance within the assignment dates.";return;}
      if(t.workerId!==a.workerId||String(t.projectId)!==String(a.projectId)||!["Present","Late"].includes(t.status)||!t.date){$("wf-error").textContent="Attendance must match the assigned worker, project and date, and be Present or Late.";return;}
      if(!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(plannedQuantity)||plannedQuantity<=0||!Number.isFinite(hours)||hours<=0||hours>24){$("wf-error").textContent="Enter positive completed quantity and labour hours.";return;}
      const already=progressRecords().filter(x=>x.attendanceId===t.id).reduce((n,x)=>n+Number(x.labourHours||0),0),available=Number(t.hours||0)-already;
      if(hours>available+0.000001){$("wf-error").textContent="Only "+Math.max(0,available)+" unallocated attendance hours remain. This prevents double-counting.";return;}
      let labourCost,costMethod;if(a.basis==="Hourly"){labourCost=hours*Number(a.rate||0);costMethod="Calculated from agreed hourly rate";}else{if(manualCost===null||!Number.isFinite(manualCost)||manualCost<0||!$("wf-g-cost-confirm").checked){$("wf-error").textContent="For daily, fixed or task rates, enter a verified allocated labour cost and confirm it.";return;}labourCost=manualCost;costMethod="Manually entered and user-confirmed";}
      progressRecords().push({id:uid(),projectId:a.projectId,milestoneId:milestone?milestone.id:"",assignmentId:a.id,attendanceId:t.id,workerId:a.workerId,role:a.role,date:t.date,activity,plannedQuantity,quantity,unit:$("wf-g-unit").value,labourHours:hours,labourCost,costMethod,notes:$("wf-g-notes").value.trim(),created:new Date().toISOString()});save();render();return;
    }
    if(form.id==="wf-pay-form"){
      e.preventDefault();const workerId=$("wf-p-worker").value,amount=Number($("wf-p-amount").value);
      if(!worker(workerId)||!Number.isFinite(amount)||amount<=0){$("wf-error").textContent="Choose a saved worker and enter an amount greater than zero.";return;}
      pay().push({id:uid(),workerId,kind:$("wf-p-kind").value,amount,date:$("wf-p-date").value,status:$("wf-p-status").value,reference:$("wf-p-reference").value.trim(),created:new Date().toISOString()});save();render();
    }
  });
  window.WBGetWorkProgressRecords=function(projectId){return progressRecords().filter(x=>!projectId||String(x.projectId)===String(projectId)).map(x=>({...x}));};
  const oldShow=window.showPanel;
  window.showPanel=function(name){oldShow(name);if(name==="workforce")render();};
  const oldRender=window.render;
  window.render=function(){oldRender();if($("panel-workforce").classList.contains("active"))render();};
  render();
})();