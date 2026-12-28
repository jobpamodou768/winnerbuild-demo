/* WinnerBuild Drawing & Plan Studio foundation — local metadata and revision register only. */
(function(){
"use strict";
const panel=document.getElementById("panel-drawings");if(!panel)return;
const style=document.createElement("style");style.textContent=`
.wb-draw-layout{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(270px,.9fr);gap:14px}
.wb-draw-card{background:#fff;border:1px solid var(--line);border-radius:13px;padding:16px;min-width:0}
.wb-draw-card h2{font-size:15px;margin:0 0 7px}
.wb-draw-muted{font-size:11px;color:var(--muted);line-height:1.5}
.wb-draw-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px}
.wb-draw-form .field{min-width:0}.wb-draw-form .full{grid-column:1/-1}
.wb-draw-form input,.wb-draw-form select,.wb-draw-form textarea{min-width:0;width:100%}
.wb-draw-record{border:1px solid var(--line);border-radius:10px;padding:12px;margin-top:9px}
.wb-draw-record strong{display:block;font-size:13px;overflow-wrap:anywhere}
.wb-draw-meta{font-size:10px;color:var(--muted);margin:4px 0 8px;overflow-wrap:anywhere}
.wb-draw-actions{display:flex;gap:7px;flex-wrap:wrap}.wb-draw-actions button{font-size:11px}
.wb-draw-tag{display:inline-block;font-size:10px;font-weight:700;padding:4px 8px;border-radius:20px;background:#edf1f5;color:#42566c}
.wb-draw-empty{padding:18px;text-align:center;color:var(--muted);font-size:12px}
@media(max-width:800px){.wb-draw-layout{grid-template-columns:1fr}}
@media(max-width:520px){.wb-draw-form{grid-template-columns:1fr}.wb-draw-form .full{grid-column:auto}}
`;document.head.appendChild(style);
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const all=()=>{const c=window.company();if(!Array.isArray(c.drawings))c.drawings=[];return c.drawings;};
function flagEstimatesForSupersededDrawing(projectId,drawingNo,currentDrawingId){
 const rows=all(),oldIds=new Set(rows.filter(d=>d&&d.projectId===projectId&&String(d.drawingNo||"").toLowerCase()===String(drawingNo||"").toLowerCase()&&d.id!==currentDrawingId).map(d=>d.id));
 if(!oldIds.size)return;
 const company=window.company(),affected=new Set();
 (company.technicalRecords||[]).forEach(record=>{
  if(record&&oldIds.has(record.drawingId)){record.estimateReviewStatus="Review required";record.estimateReviewReason="Linked drawing revision was superseded.";affected.add(record.id);}
 });
 if(!affected.size)return;
 (company.estimates||[]).forEach(estimate=>{
  if((estimate.items||[]).some(line=>affected.has(line.sourceId))){
   estimate.sourceReviewRequired=true;estimate.sourceReviewReason="A linked drawing revision was superseded. Recheck the technical quantities.";
   estimate.procurementApprovedAt="";estimate.procurementApprovalNote="";
  }
 });
}

let filterProject="";
const statuses=["Draft","For review","Approved for construction","Superseded"];
function projectOptions(){return (window.company().projects||[]).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("")||'<option value="">No projects available</option>';}
function safeUrl(value){if(!value)return "";try{const u=new URL(value);return ["http:","https:"].includes(u.protocol)?u.href:"";}catch(e){return "";}}
function render(){
 const projects=window.company().projects||[];if(!projects.some(p=>p.id===filterProject))filterProject=projects[0]?.id||"";
 const select=document.getElementById("wbDrawProject");if(select)select.innerHTML=projectOptions(),select.value=filterProject;
 const rows=all().filter(d=>!filterProject||d.projectId===filterProject).slice().sort((a,b)=>(b.created||"").localeCompare(a.created||""));
 const grouped=new Map();rows.forEach(d=>{const key=d.drawingNo.toLowerCase();if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(d);});
 document.getElementById("wbDrawCount").textContent=rows.length+" revision record(s)";
 document.getElementById("wbDrawList").innerHTML=rows.length?Array.from(grouped.values()).map(group=>{
  const latest=group[0];return '<article class="wb-draw-record"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><strong>'+esc(latest.title)+'</strong><div class="wb-draw-meta">'+esc(latest.drawingNo)+' · '+esc(latest.discipline)+'</div></div><span class="wb-draw-tag">'+esc(latest.status)+'</span></div><div class="wb-draw-meta">Current recorded revision: '+esc(latest.revision)+' · Issue date: '+esc(latest.issueDate||"Not supplied")+' · '+group.length+' saved revision(s)</div>'+(latest.fileName?'<div class="wb-draw-muted">File name: '+esc(latest.fileName)+'</div>':'')+(safeUrl(latest.fileUrl)?'<div class="wb-draw-muted"><a href="'+esc(safeUrl(latest.fileUrl))+'" target="_blank" rel="noopener noreferrer">Open supplied file link</a></div>':'')+(latest.notes?'<div class="wb-draw-muted">'+esc(latest.notes)+'</div>':'')+'<div class="wb-draw-actions" style="margin-top:9px"><button class="btn secondary" data-draw-act="history" data-id="'+esc(latest.id)+'">Revision history ('+group.length+')</button><button class="btn secondary" data-draw-act="revise" data-id="'+esc(latest.id)+'">＋ Add revision</button></div><div id="wbDrawHistory-'+esc(latest.id)+'" hidden></div></article>';
 }).join(""):'<div class="wb-draw-empty">No drawings recorded for this project. Add a drawing reference and its first revision.</div>';
}
function resetForm(){document.getElementById("wbDrawForm").reset();document.getElementById("wbDrawEditId").value="";document.getElementById("wbDrawSave").textContent="＋ Save drawing revision";}
function setForm(d){document.getElementById("wbDrawProject").value=d.projectId;document.getElementById("wbDrawNumber").value=d.drawingNo;document.getElementById("wbDrawTitle").value=d.title;document.getElementById("wbDrawDiscipline").value=d.discipline;document.getElementById("wbDrawRevision").value="";document.getElementById("wbDrawDate").value="";document.getElementById("wbDrawStatus").value="Draft";document.getElementById("wbDrawFile").value="";document.getElementById("wbDrawUrl").value="";document.getElementById("wbDrawNotes").value="";document.getElementById("wbDrawEditId").value=d.id;document.getElementById("wbDrawSave").textContent="＋ Save new revision";}
panel.innerHTML='<div class="heading"><div><h1>Drawing & Plan Studio</h1><p>Register project drawings, track revisions and link measured quantities to the exact drawing revision.</p></div></div>'+
'<div class="notice"><strong>Foundation only:</strong> this module stores drawing metadata, revision history and optional file names/links. It does not upload, store, display, edit or interpret PDF, image, CAD or 3D files. “Approved for construction” is a user-entered status, not an independent approval or professional certification. Keep the actual controlled drawing in your authorised document storage.</div>'+
'<div class="wb-draw-layout"><section class="wb-draw-card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><h2>Project drawing register</h2><span class="muted" id="wbDrawCount">0 revisions</span></div><div class="field"><label for="wbDrawProject">Project</label><select id="wbDrawProject">'+projectOptions()+'</select></div><div id="wbDrawList"></div></section>'+
'<section class="wb-draw-card"><h2>Register a drawing or add a revision</h2><p class="wb-draw-muted">Each save creates a new revision record. Existing revision details are not overwritten.</p><form id="wbDrawForm" class="wb-draw-form">'+
'<input type="hidden" id="wbDrawEditId">'+
'<div class="field"><label for="wbDrawNumber">Drawing number / reference *</label><input id="wbDrawNumber" maxlength="80" required placeholder="e.g. AR-001"></div>'+
'<div class="field"><label for="wbDrawRevision">Revision *</label><input id="wbDrawRevision" maxlength="40" required placeholder="e.g. Rev A"></div>'+
'<div class="field full"><label for="wbDrawTitle">Drawing title *</label><input id="wbDrawTitle" maxlength="140" required placeholder="e.g. Ground floor plan"></div>'+
'<div class="field"><label for="wbDrawDiscipline">Discipline *</label><select id="wbDrawDiscipline"><option>Architectural</option><option>Structural</option><option>Civil</option><option>Electrical</option><option>Mechanical</option><option>Plumbing</option><option>Survey</option><option>Other</option></select></div>'+
'<div class="field"><label for="wbDrawDate">Issue date</label><input id="wbDrawDate" type="date"></div>'+
'<div class="field"><label for="wbDrawStatus">Recorded status</label><select id="wbDrawStatus">'+statuses.filter(s=>s!=="Superseded").map(s=>'<option>'+s+'</option>').join("")+'</select></div>'+
'<div class="field"><label for="wbDrawFile">Source file name (optional)</label><input id="wbDrawFile" maxlength="180" placeholder="e.g. AR-001-RevA.pdf"></div>'+
'<div class="field full"><label for="wbDrawUrl">Existing authorised file link (optional)</label><input id="wbDrawUrl" type="url" maxlength="500" placeholder="https://…"></div>'+
'<div class="field full"><label for="wbDrawNotes">Notes / issue details</label><textarea id="wbDrawNotes" maxlength="1500" placeholder="Purpose, issuer, received from, changes from previous revision…"></textarea></div>'+
'<div class="full"><button class="btn primary" id="wbDrawSave" type="submit">＋ Save drawing revision</button> <button class="btn secondary" id="wbDrawCancel" type="button">Clear form</button><p id="wbDrawMessage" class="wb-draw-muted" role="status" aria-live="polite"></p></div></form></section></div>';
panel.addEventListener("change",e=>{if(e.target.id==="wbDrawProject"){filterProject=e.target.value;render();}});
panel.addEventListener("click",e=>{
 const b=e.target.closest("[data-draw-act]");if(!b)return;const d=all().find(x=>x.id===b.dataset.id);if(!d)return;
 if(b.dataset.drawAct==="revise"){setForm(d);document.getElementById("wbDrawMessage").textContent="Enter the new revision details. Saving will retain the previous revision and mark it superseded.";}
 if(b.dataset.drawAct==="history"){const box=document.getElementById("wbDrawHistory-"+d.id);if(!box)return;const group=all().filter(x=>x.projectId===d.projectId&&x.drawingNo.toLowerCase()===d.drawingNo.toLowerCase()).sort((a,b)=>(b.created||"").localeCompare(a.created||""));box.hidden=!box.hidden;box.innerHTML=group.map(x=>'<div class="wb-draw-meta" style="padding:7px 0;border-top:1px solid var(--line)"><strong>'+esc(x.revision)+' · '+esc(x.status)+'</strong><br>'+esc(x.issueDate||"No issue date")+' · Saved '+esc(x.created||"")+(x.supersededBy?'<br>Superseded by '+esc(x.supersededBy):"")+(x.notes?'<br>'+esc(x.notes):"")+'</div>').join("");}
});
panel.addEventListener("click",e=>{if(e.target.id==="wbDrawCancel"){resetForm();document.getElementById("wbDrawMessage").textContent="Form cleared."; }});
panel.addEventListener("submit",e=>{
 if(e.target.id!=="wbDrawForm")return;e.preventDefault();
 const projectId=document.getElementById("wbDrawProject").value,number=document.getElementById("wbDrawNumber").value.trim(),revision=document.getElementById("wbDrawRevision").value.trim(),title=document.getElementById("wbDrawTitle").value.trim(),url=document.getElementById("wbDrawUrl").value.trim(),message=document.getElementById("wbDrawMessage");
 if(!projectId){message.textContent="Create a project before registering drawings.";return;}
 if(url&&!safeUrl(url)){message.textContent="Enter a valid HTTP or HTTPS file link, or leave it blank.";return;}
 const existing=all().filter(x=>x.projectId===projectId&&x.drawingNo.toLowerCase()===number.toLowerCase());
 if(existing.some(x=>x.revision.toLowerCase()===revision.toLowerCase())){message.textContent="That drawing number and revision already exist. Use a new revision label; saved revisions cannot be overwritten.";return;}
 const latest=existing.sort((a,b)=>(b.created||"").localeCompare(a.created||""))[0];
 const d={id:"WBD-"+Date.now().toString(36).toUpperCase(),projectId,drawingNo:number,revision,title,discipline:document.getElementById("wbDrawDiscipline").value,issueDate:document.getElementById("wbDrawDate").value,status:document.getElementById("wbDrawStatus").value,fileName:document.getElementById("wbDrawFile").value.trim(),fileUrl:safeUrl(url),notes:document.getElementById("wbDrawNotes").value.trim(),created:new Date().toISOString(),supersedes:latest?latest.id:""};
 if(latest&&latest.status!=="Superseded"){latest.previousStatus=latest.status;latest.status="Superseded";latest.supersededBy=revision;latest.supersededAt=d.created;}
 all().push(d);flagEstimatesForSupersededDrawing(projectId,number,d.id);window.save();filterProject=projectId;resetForm();render();message.textContent="New drawing revision saved. Previous revision history retained.";
});
window.WBSyncGeneratedDrawingSheets=function(sheets){
 const rows=all();
 (Array.isArray(sheets)?sheets:[]).forEach(sheet=>{
  if(!sheet||!sheet.id||rows.some(x=>x.generatedSheetId===sheet.id))return;
  rows.filter(x=>x.projectId===sheet.projectId&&x.generatedDesignId===sheet.designId&&String(x.drawingNo||"").toLowerCase()===String(sheet.drawingNo).toLowerCase()&&x.status!=="Superseded").forEach(x=>{x.previousStatus=x.status;x.status="Superseded";x.supersededBy=sheet.revision;x.supersededAt=new Date().toISOString();});
  rows.push({id:"WBD-GEN-"+sheet.id,projectId:sheet.projectId,drawingNo:sheet.drawingNo,revision:sheet.revision,title:sheet.title,discipline:sheet.discipline||"Architectural",issueDate:"",status:"Draft",fileName:"",fileUrl:"",notes:"Generated from coordinated building design "+sheet.designId+" · design revision "+sheet.designRevision+". "+(sheet.missingInputs||[]).join(" "),created:sheet.updated||new Date().toISOString(),generatedSheetId:sheet.id,generatedDesignId:sheet.designId,generatedDesignRevision:sheet.designRevision});
  flagEstimatesForSupersededDrawing(sheet.projectId,sheet.drawingNo,"WBD-GEN-"+sheet.id);
 });
 if(typeof window.save==="function")window.save();
 render();
};
window.WBGetDrawingRevisions=function(projectId){const rows=all();return rows.filter(d=>d&&d.projectId===projectId&&d.status!=="Superseded"&&d.id&&rows.filter(x=>x&&x.id===d.id).length===1&&rows.filter(x=>x&&x.projectId===d.projectId&&String(x.drawingNo||"").toLowerCase()===String(d.drawingNo||"").toLowerCase()&&String(x.revision||"").toLowerCase()===String(d.revision||"").toLowerCase()).length===1).map(d=>({id:d.id,drawingNo:d.drawingNo,revision:d.revision,title:d.title,discipline:d.discipline,status:d.status}));};
const oldShow=window.showPanel;window.showPanel=function(name){oldShow(name);if(name==="drawings")render();};
const oldRender=window.render;window.render=function(){oldRender();render();};
render();
})();