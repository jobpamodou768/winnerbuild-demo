/* WinnerBuild shared technical workflow — local demo register; quantities require independent review. */
(function(){
"use strict";
const panel=document.getElementById("panel-technical");if(!panel)return;
const style=document.createElement("style");style.textContent=`
.wb-tech-layout{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(260px,.85fr);gap:14px}
.wb-tech-card{background:#fff;border:1px solid var(--line);border-radius:13px;padding:16px;min-width:0}
.wb-tech-card h2{font-size:15px;margin:0 0 6px}.wb-tech-muted{font-size:11px;color:var(--muted);line-height:1.5}
.wb-tech-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px}.wb-tech-form .field{min-width:0}
.wb-tech-form input,.wb-tech-form select,.wb-tech-form textarea{min-width:0;width:100%}.wb-tech-form .full{grid-column:1/-1}
.wb-tech-record{border:1px solid var(--line);border-radius:10px;padding:12px;margin-top:9px}
.wb-tech-record strong{display:block;font-size:13px;overflow-wrap:anywhere}.wb-tech-meta{font-size:10px;color:var(--muted);margin:4px 0 9px;overflow-wrap:anywhere}
.wb-tech-actions{display:flex;gap:7px;flex-wrap:wrap}.wb-tech-actions button{font-size:11px}
.wb-tech-empty{padding:18px;text-align:center;color:var(--muted);font-size:12px}
.wb-tech-state{font-size:10px;font-weight:700;color:#735a25;background:#fff4df;border-radius:20px;padding:4px 8px}
@media(max-width:800px){.wb-tech-layout{grid-template-columns:1fr}}@media(max-width:520px){.wb-tech-form{grid-template-columns:1fr}.wb-tech-form .full{grid-column:auto}}
`;document.head.appendChild(style);
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const records=()=>{const c=window.company();if(!Array.isArray(c.technicalRecords))c.technicalRecords=[];return c.technicalRecords;};
let selectedProject="";
function render(){
 const ps=window.company().projects||[];if(!ps.some(p=>p.id===selectedProject))selectedProject=ps[0]?.id||"";
 const select=document.getElementById("wbTechProject");
 if(select)select.innerHTML=ps.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selectedProject?'selected':'')+'>'+esc(p.name)+'</option>').join("")||'<option value="">No projects available</option>';
 const drawingSelect=document.getElementById("wbTechDrawing");if(drawingSelect){const drawings=window.WBGetDrawingRevisions?window.WBGetDrawingRevisions(selectedProject):[];drawingSelect.innerHTML='<option value="">No drawing linked / enter source manually</option>'+drawings.map(d=>'<option value="'+esc(d.id)+'">'+esc(d.drawingNo)+' · '+esc(d.revision)+' · '+esc(d.title)+'</option>').join("");}
 const rows=records().filter(r=>!selectedProject||r.projectId===selectedProject).slice().sort((a,b)=>(b.created||"").localeCompare(a.created||""));
 document.getElementById("wbTechList").innerHTML=rows.map(r=>'<article class="wb-tech-record"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><strong>'+esc(r.description)+'</strong><span class="wb-tech-state">'+(r.estimateReviewStatus==="Accepted"?"Accepted for estimating":r.checkStatus==="Checked by user"?"User checked · awaiting acceptance":"Pending independent check")+'</span></div><div style="font-size:16px;font-weight:750;margin-top:7px">'+esc(Number(r.quantity).toLocaleString("en-GM",{maximumFractionDigits:4}))+' '+esc(r.unit)+'</div><div class="wb-tech-meta">Ref '+esc(r.id)+' · '+esc(r.sourceType)+' · Source: '+esc(r.sourceRef||"Not supplied")+' · Revision: '+esc(r.revision||"Not supplied")+'</div>'+(r.method?'<div class="wb-tech-muted">Basis: '+esc(r.method)+'</div>':'')+'<div class="wb-tech-actions" style="margin-top:9px">'+(r.estimateReviewStatus==="Accepted"?"<span class='wb-tech-muted'>Accepted by user on "+esc((r.estimateAcceptedAt||"").slice(0,10))+"</span>":'<button class="btn secondary" data-tech-act="accept" data-id="'+esc(r.id)+'">Accept for estimating</button>')+'<button class="btn secondary" data-tech-act="estimate" data-id="'+esc(r.id)+'" '+(r.estimateReviewStatus==="Accepted"?"":"disabled")+'>'+ (r.estimateReviewStatus==="Accepted"?"Use in estimate":"Review required before estimate")+'</button><button class="btn secondary" data-tech-act="delete" data-id="'+esc(r.id)+'">Delete record</button></div></article>').join("")||'<div class="wb-tech-empty">No technical records for this project yet. Add a measured quantity with its source.</div>';
 document.getElementById("wbTechCount").textContent=rows.length+" record(s)";
}
panel.innerHTML='<div class="heading"><div><h1>Technical Workflow</h1><p>Keep project measurements and quantity references together, then transfer selected quantities into an estimate.</p></div></div>'+
'<div class="notice"><strong>Shared-record rule:</strong> This is a local demonstration register, not a drawing reader or approved BOQ. Enter quantities only after checking the source. Transferring a quantity creates an estimate line linked to its source reference; it does not copy or certify the original drawing. If the source measurement changes later, review the estimate manually.</div>'+
'<div class="wb-tech-layout"><section class="wb-tech-card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><h2>Project measurement register</h2><span class="muted" id="wbTechCount">0 records</span></div><div class="field"><label for="wbTechProject">Project</label><select id="wbTechProject"></select></div><div id="wbTechList"></div></section>'+
'<section class="wb-tech-card"><h2>Add a measured quantity</h2><p class="wb-tech-muted">Record the quantity once here. Include enough source detail for later checking.</p><form id="wbTechForm" class="wb-tech-form">'+
'<div class="field full"><label for="wbTechDescription">Description *</label><input id="wbTechDescription" maxlength="140" required placeholder="e.g. External foundation trench excavation"></div>'+
'<div class="field"><label for="wbTechQuantity">Quantity *</label><input id="wbTechQuantity" type="number" min="0.0001" step="0.0001" required inputmode="decimal" placeholder="0.00"></div>'+
'<div class="field"><label for="wbTechUnit">Unit *</label><select id="wbTechUnit">'+["m","m²","m³","kg","tonne","item","bag","litre","day","hour","trip","set","lot"].map(u=>'<option>'+u+'</option>').join("")+'</select></div>'+
'<div class="field"><label for="wbTechSource">Quantity source *</label><select id="wbTechSource"><option>Plan / drawing</option><option>Site measurement</option><option>Calculator</option><option>Setting-out</option><option>Other</option></select></div>'+
'<div class="field full"><label for="wbTechDrawing">Link to registered drawing revision (optional)</label><select id="wbTechDrawing"><option value="">No drawing linked / enter source manually</option></select></div><div class="field"><label for="wbTechRef">Drawing / source reference</label><input id="wbTechRef" maxlength="100" placeholder="e.g. Foundation plan A-02"></div>'+
'<div class="field"><label for="wbTechRevision">Revision</label><input id="wbTechRevision" maxlength="40" placeholder="e.g. Rev B"></div>'+
'<div class="field"><label for="wbTechCheck">Checking status</label><select id="wbTechCheck"><option>Pending independent check</option><option>Checked by user</option></select></div>'+
'<div class="field full"><label for="wbTechMethod">Calculation basis / notes</label><textarea id="wbTechMethod" maxlength="1000" placeholder="Dimensions, formula, openings, assumptions or site measurement notes"></textarea></div>'+
'<div class="full"><button class="btn primary" type="submit">＋ Save quantity record</button><p id="wbTechError" class="wb-tech-muted" role="status" aria-live="polite"></p></div></form></section></div>';
panel.addEventListener("change",e=>{if(e.target.id==="wbTechProject"){selectedProject=e.target.value;render();}if(e.target.id==="wbTechDrawing"&&e.target.value){const d=(window.WBGetDrawingRevisions?window.WBGetDrawingRevisions(selectedProject):[]).find(x=>x.id===e.target.value);if(d){document.getElementById("wbTechSource").value="Plan / drawing";document.getElementById("wbTechRef").value=d.drawingNo;document.getElementById("wbTechRevision").value=d.revision;}}});
panel.addEventListener("submit",e=>{
 if(e.target.id!=="wbTechForm")return;e.preventDefault();
 const projectId=document.getElementById("wbTechProject").value,quantity=Number(document.getElementById("wbTechQuantity").value),msg=document.getElementById("wbTechError");
 if(!projectId){msg.textContent="Create a project before adding technical records.";return;}
 if(!Number.isFinite(quantity)||quantity<=0){msg.textContent="Enter a quantity greater than zero.";return;}
 const drawingId=document.getElementById("wbTechDrawing").value;const id="WBQ-"+Date.now().toString(36).toUpperCase();
 const list=records(),record={id,projectId,drawingId:drawingId||"",description:document.getElementById("wbTechDescription").value.trim(),quantity,unit:document.getElementById("wbTechUnit").value,sourceType:document.getElementById("wbTechSource").value,sourceRef:document.getElementById("wbTechRef").value.trim(),revision:document.getElementById("wbTechRevision").value.trim(),checkStatus:document.getElementById("wbTechCheck").value==="Checked by user"?"Checked by user":"Pending independent check",method:document.getElementById("wbTechMethod").value.trim(),created:new Date().toISOString()};
 list.push(record);
 if(!window.save("Quantity record saved to this project.")){list.pop();render();msg.textContent="Save failed. Your entries remain in the form; check browser storage and try again.";return;}
 e.target.reset();render();msg.textContent="Quantity record saved to this project.";
});
panel.addEventListener("click",e=>{
 const b=e.target.closest("[data-tech-act]");if(!b)return;const r=records().find(x=>x.id===b.dataset.id);if(!r)return;
 if(b.dataset.techAct==="accept"){const currentDrawing=r.drawingId?(window.WBGetDrawingRevisions?window.WBGetDrawingRevisions(r.projectId).find(d=>d.id===r.drawingId):null):null;if(r.checkStatus!=="Checked by user"||!r.sourceRef){alert("Before acceptance, mark the quantity Checked by user and enter a clear source reference.");return;}if(r.drawingId&&(!currentDrawing||String(currentDrawing.revision)!==String(r.revision))){alert("This quantity is linked to a missing or different drawing revision. Update and recheck its source first.");return;}const pkg=window.WBGetCoordinatedPackageStatus?window.WBGetCoordinatedPackageStatus(r.projectId):null;if(pkg&&pkg.sheetCount&&r.revision!==""&&Number.isFinite(Number(String(r.revision).replace(/^R/i,"")))&&Number(String(r.revision).replace(/^R/i,""))!==Number(pkg.designRevision)){alert("The quantity belongs to an earlier building design revision. Recheck its source before acceptance.");return;}r.estimateReviewStatus="Accepted";r.estimateAcceptedAt=new Date().toISOString();r.estimateAcceptedDrawingRevision=currentDrawing?String(currentDrawing.revision):"";window.save();render();return;}
 if(b.dataset.techAct==="delete"){if(!confirm("Delete this technical quantity record? Estimate lines already created remain as saved snapshots."))return;const a=records(),i=a.findIndex(x=>x.id===r.id);if(i>=0)a.splice(i,1);window.save();render();}
 if(b.dataset.techAct==="estimate"){if(r.estimateReviewStatus!=="Accepted"){alert("Accept this quantity for estimating only after its source has been checked.");return;}const currentDrawing=r.drawingId?(window.WBGetDrawingRevisions?window.WBGetDrawingRevisions(r.projectId).find(d=>d.id===r.drawingId):null):null;if(r.drawingId&&(!currentDrawing||String(currentDrawing.revision)!==String(r.revision))){r.estimateReviewStatus="Review required";window.save();render();alert("The linked drawing revision is no longer current. Review the quantity before estimating.");return;}const pkg=window.WBGetCoordinatedPackageStatus?window.WBGetCoordinatedPackageStatus(r.projectId):null;if(pkg&&pkg.sheetCount&&r.revision!==""&&Number.isFinite(Number(String(r.revision).replace(/^R/i,"")))&&Number(String(r.revision).replace(/^R/i,""))!==Number(pkg.designRevision)){r.estimateReviewStatus="Review required";window.save();render();alert("The quantity belongs to an earlier building design revision. Review it before estimating.");return;}if(!window.WBAddEstimateItem){alert("Estimating workspace unavailable. Reopen the app and try again.");return;}window.showPanel("estimates");window.WBAddEstimateItem({description:r.description,qty:r.quantity,unit:r.unit,rate:0,waste:0,sourceId:r.id,sourceProjectId:r.projectId,sourceRef:r.sourceRef,sourceRevision:r.revision,sourceDrawingId:r.drawingId||"",sourceDrawingRevision:currentDrawing?String(currentDrawing.revision):"",sourceAcceptedAt:r.estimateAcceptedAt});}
});
  window.WBAddTechnicalRecord=function(record){
    const ps=window.company().projects||[],projectId=record&&record.projectId?record.projectId:(selectedProject||(ps[0]&&ps[0].id));
    if(!projectId||!record||!record.description||!Number.isFinite(Number(record.quantity))||Number(record.quantity)<=0)return false;
    const id="WBQ-"+Date.now().toString(36).toUpperCase();
    const list=records(),entry={id,projectId,description:record.description,quantity:Number(record.quantity),unit:record.unit||"item",sourceType:record.sourceType||"Calculator",sourceRef:record.sourceRef||"Calculated result",revision:record.revision||"",checkStatus:"Pending independent check",method:record.method||"Saved directly from a WinnerBuild calculation. Verify inputs and source before use.",created:new Date().toISOString()};
    list.push(entry);
    if(!window.save("Quantity added to the project register.")){list.pop();return false;}
    render();return true;
  };
const oldShow=window.showPanel;window.showPanel=function(name){oldShow(name);if(name==="technical")render();};
const oldRender=window.render;window.render=function(){oldRender();render();};render();
})();