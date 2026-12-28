/* WinnerBuild v0.3 — estimating workspace. Local demo records only. */
(function () {
  "use strict";
  const panel = document.getElementById("panel-estimates");
  if (!panel) return;
  const style = document.createElement("style");
  style.textContent = ".est-grid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(240px,.8fr);gap:14px}.est-record{border:1px solid var(--line);border-radius:10px;padding:12px;margin:9px 0;background:#fff}.est-record h3{font-size:13px;margin:0 0 4px}.est-record p,.est-note{font-size:11px;color:var(--muted)}.est-row{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-top:10px}.est-actions{display:flex;gap:6px;flex-wrap:wrap}.est-actions button{font-size:11px;padding:7px 9px}.est-status{display:inline-block;border-radius:20px;padding:4px 8px;background:#fff4df;color:#916313;font-size:10px;font-weight:700}.est-status.ready{background:#eaf0f8;color:#3b5e83}.est-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px}.est-form .field.full{grid-column:1/-1}.est-items{overflow-x:auto}.est-items table{width:100%;border-collapse:collapse;min-width:690px}.est-items th,.est-items td{padding:8px 6px;border-bottom:1px solid var(--line);font-size:11px;text-align:left}.est-items input,.est-items select{width:100%;min-width:65px;padding:8px 6px;border:1px solid #dbe2ea;border-radius:7px;font:inherit}.est-items .desc{min-width:140px}.est-total{font-weight:750;white-space:nowrap}.est-summary{display:grid;gap:9px}.est-summary-row{display:flex;justify-content:space-between;gap:10px;font-size:12px}.est-summary-row.total{border-top:1px solid var(--line);padding-top:10px;font-size:17px;font-weight:800}.est-remove{border:0;background:#fff0ed;color:#a34b38;border-radius:7px;padding:7px 9px}.est-empty{padding:22px;text-align:center;color:var(--muted);font-size:12px}.est-detail{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0}.est-detail>div{padding:10px;background:#f5f7fa;border-radius:8px}.est-detail small{display:block;color:var(--muted);font-size:10px}.est-detail strong{font-size:12px;overflow-wrap:anywhere}.est-pre{white-space:pre-wrap;overflow-wrap:anywhere}.est-print-table{width:100%;border-collapse:collapse}.est-print-table th,.est-print-table td{padding:8px;border-bottom:1px solid #ddd;text-align:left;font-size:12px}@media(max-width:800px){.est-grid{grid-template-columns:1fr}}@media(max-width:650px){.est-form-grid{grid-template-columns:1fr}.est-form .field.full{grid-column:auto}.est-row{align-items:flex-start;flex-direction:column}.est-detail{grid-template-columns:1fr 1fr}}@media print{body *{visibility:hidden!important}#wbEstimatePrint,#wbEstimatePrint *{visibility:visible!important}#wbEstimatePrint{position:absolute;left:0;top:0;width:100%;padding:20px;background:white;color:#111}}";
  document.head.appendChild(style);
  const mobileStyle = document.createElement("style");
  mobileStyle.textContent = "@media(max-width:650px){.est-items{overflow:visible}.est-items table,.est-items tbody,.est-items tr,.est-items td{display:block;width:100%;min-width:0}.est-items thead{display:none}.est-items tr{border:1px solid var(--line);border-radius:9px;padding:8px;margin-bottom:9px;background:#fff}.est-items td{display:grid;grid-template-columns:105px minmax(0,1fr);gap:8px;align-items:center;border-bottom:1px solid var(--line)}.est-items td:nth-child(1):before{content:'Description'}.est-items td:nth-child(2):before{content:'Quantity'}.est-items td:nth-child(3):before{content:'Unit'}.est-items td:nth-child(4):before{content:'Unit rate (GMD)'}.est-items td:nth-child(5):before{content:'Wastage %'}.est-items td:nth-child(6):before{content:'Line total'}.est-items td:nth-child(7){display:flex;justify-content:flex-end}.est-items td:nth-child(7):before{content:'Remove';margin-right:auto}.est-items td:before{font-size:10px;font-weight:650;color:var(--muted)}.est-items input,.est-items select{min-width:0}.est-items .est-total{white-space:normal}}";
  document.head.appendChild(mobileStyle);

  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const n = v => Number.isFinite(Number(v)) ? Number(v) : 0;
  const fmt = v => "GMD " + n(v).toLocaleString("en-GM",{minimumFractionDigits:2,maximumFractionDigits:2});
  const list = () => { if (!Array.isArray(company().estimates)) company().estimates=[]; return company().estimates; };
  const lineAmount = x => Math.max(0,n(x.qty))*Math.max(0,n(x.rate))*(1+Math.min(100,Math.max(0,n(x.waste)))/100);
  const calc = e => {
    const subtotal=(e.items||[]).reduce((s,x)=>s+lineAmount(x),0);
    const contingency=subtotal*Math.min(100,Math.max(0,n(e.contingency)))/100;
    const discount=Math.min(subtotal+contingency,Math.max(0,n(e.discount)));
    return {subtotal,contingency,discount,total:Math.max(0,subtotal+contingency-discount)};
  };
  const get = id => { const matches=list().filter(x=>String(x.id)===String(id)); return matches.length===1?matches[0]:null; };
  function linkedEstimateReferences(id) {
    const seen=new WeakSet(),references=[];
    function scan(value,path){
      if(!value||typeof value!=="object"||seen.has(value))return;
      seen.add(value);
      if(Array.isArray(value)){value.forEach((item,index)=>scan(item,path+"["+index+"]"));return;}
      Object.keys(value).forEach(key=>{
        if((key==="estimateId"||key==="sourceEstimateId")&&String(value[key])===String(id)){references.push(path);return;}
        scan(value[key],path?path+"."+key:key);
      });
    }
    Object.keys(company()).forEach(key=>{if(key!=="estimates")scan(company()[key],key);});
    return [...new Set(references)];
  }
  const itemRow = x => "<tr class='est-line' data-source-id='"+esc(x.sourceId||"")+"' data-source-project='"+esc(x.sourceProjectId||"")+"' data-source-ref='"+esc(x.sourceRef||"")+"' data-source-revision='"+esc(x.sourceRevision||"")+"' data-source-drawing='"+esc(x.sourceDrawingId||"")+"' data-source-drawing-revision='"+esc(x.sourceDrawingRevision||"")+"' data-source-accepted-at='"+esc(x.sourceAcceptedAt||"")+"'><td><input class='desc' data-k='description' maxlength='160' aria-label='Description' placeholder='e.g. Cement' value='"+esc(x.description)+"'></td><td><input data-k='qty' type='number' min='0.001' step='0.001' aria-label='Quantity' value='"+esc(x.qty)+"'></td><td><select data-k='unit' aria-label='Unit'>"+["item","m","m²","m³","kg","tonne","bag","litre","day","hour","trip","set","lot"].map(u=>"<option "+(x.unit===u?"selected":"")+">"+u+"</option>").join("")+"</select></td><td><input data-k='rate' type='number' min='0' step='0.01' aria-label='Unit rate' value='"+esc(x.rate)+"'></td><td><input data-k='waste' type='number' min='0' max='100' step='0.1' aria-label='Wastage percent' value='"+esc(x.waste)+"'></td><td class='est-total'>"+fmt(lineAmount(x))+"</td><td><button type='button' class='est-remove' data-act='remove-line' aria-label='Remove item'>×</button></td></tr>";
  const itemsRead = () => Array.from(document.querySelectorAll("#wbEstimateItems .est-line")).map(row => {
    const v=k=>row.querySelector("[data-k='"+k+"']").value;
    return {description:v("description").trim(),qty:n(v("qty")),unit:v("unit"),rate:n(v("rate")),waste:n(v("waste")),sourceId:row.dataset.sourceId||"",sourceProjectId:row.dataset.sourceProject||"",sourceRef:row.dataset.sourceRef||"",sourceRevision:row.dataset.sourceRevision||"",sourceDrawingId:row.dataset.sourceDrawing||"",sourceDrawingRevision:row.dataset.sourceDrawingRevision||"",sourceAcceptedAt:row.dataset.sourceAcceptedAt||""};
  });
  const draftRead = () => ({
    title:document.getElementById("wbETitle").value.trim(),
    client:document.getElementById("wbEClient").value.trim(),
    location:document.getElementById("wbELocation").value.trim(),
    date:document.getElementById("wbEDate").value,
    valid:document.getElementById("wbEValid").value,
    status:document.getElementById("wbEStatus").value,
    contingency:n(document.getElementById("wbECont").value),
    discount:n(document.getElementById("wbEDiscount").value),
    assumptions:document.getElementById("wbEAssumptions").value.trim(),
    exclusions:document.getElementById("wbEExclusions").value.trim(),
    items:itemsRead()
  });
  function estimateSourceIssue(e) {
    for (const line of (e&&Array.isArray(e.items)?e.items:[])) {
      if (!line.sourceId) continue;
      const c=company(),sources=(c.technicalRecords||[]).filter(x=>x&&x.id===line.sourceId);
      if(sources.length!==1)return "A linked technical source is missing or duplicated."; 
      const source=sources[0],projects=(c.projects||[]).filter(p=>p&&p.id===line.sourceProjectId);
      if(projects.length!==1||source.projectId!==line.sourceProjectId||source.estimateReviewStatus!=="Accepted"||source.sourceRef!==line.sourceRef||String(source.revision||"")!==String(line.sourceRevision||"")||Number(source.quantity)!==Number(line.qty)||source.unit!==line.unit)return "A linked technical source changed, is no longer accepted, or no longer matches this estimate snapshot."; 
      if(String(source.drawingId||"")!==String(line.sourceDrawingId||""))return "The technical source drawing link changed."; 
      if(line.sourceDrawingId){
        const status=window.WBGetDrawingRevisionStatus?window.WBGetDrawingRevisionStatus(line.sourceProjectId):{status:"invalid",error:"Drawing revision status service is unavailable."};
        if(status.status!=="current")return status.error||"A linked drawing revision is no longer current."; 
        const drawings=(status.drawings||[]).filter(d=>d&&d.id===line.sourceDrawingId);
        if(drawings.length!==1||String(drawings[0].revision||"")!==String(line.sourceDrawingRevision||""))return "A linked drawing revision is no longer current."; 
      }
      const pkg=window.WBGetCoordinatedPackageStatus?window.WBGetCoordinatedPackageStatus(line.sourceProjectId):null;
      if(pkg&&pkg.status==="invalid")return pkg.error||"The coordinated drawing register is invalid."; 
      if(pkg&&pkg.sheetCount&&line.sourceRevision!==""&&Number.isFinite(Number(String(line.sourceRevision).replace(/^R/i,"")))&&Number(String(line.sourceRevision).replace(/^R/i,""))!==Number(pkg.designRevision))return "A linked technical source belongs to an earlier design revision."; 
    }
    return "";
  }
  function refreshSourceReview(e) {
    const issue=estimateSourceIssue(e);if(!issue)return false;
    const changed=!e.sourceReviewRequired||e.sourceReviewReason!==issue||!!e.procurementApprovedAt||!!e.procurementApprovalNote;
    e.sourceReviewRequired=true;e.sourceReviewReason=issue;e.procurementApprovedAt="";e.procurementApprovalNote="";
    return changed;
  }
  function render() {
    const q=(document.getElementById("wbEstimateSearch")?.value||"").toLowerCase();
    let reviewChanged=false;list().forEach(e=>{if(refreshSourceReview(e))reviewChanged=true;});if(reviewChanged)save();
    const all=list().slice().sort((a,b)=>(b.updated||"").localeCompare(a.updated||""));
    const rows=all.filter(e=>[e.title,e.client,e.location,e.status].join(" ").toLowerCase().includes(q));
    document.getElementById("wbEstimateList").innerHTML=rows.map(e=>{
      const t=calc(e);
      return "<article class='est-record'><div class='est-row' style='margin-top:0'><div><h3>"+esc(e.title)+"</h3><p>"+esc(e.client||"Client not specified")+" · "+esc(e.location||"Location not specified")+"</p></div><span class='est-status "+(e.status==="Ready for review"?"ready":"")+"'>"+esc(e.status)+"</span></div><div class='est-row'><div><strong>"+fmt(t.total)+"</strong><p>Updated "+esc((e.updated||"").slice(0,10)||"—")+"</p></div><div class='est-actions'><button class='btn secondary' data-act='view' data-id='"+esc(e.id)+"'>View</button><button class='btn secondary' data-act='edit' data-id='"+esc(e.id)+"'>Edit</button><button class='est-remove' data-act='delete' data-id='"+esc(e.id)+"'>Delete</button></div></div></article>";
    }).join("")||"<div class='est-empty'>No estimates found. Create a draft estimate to get started.</div>";
    const total=all.reduce((s,e)=>s+calc(e).total,0);
    document.getElementById("wbEstimateSummary").innerHTML="<div class='metric-top'><span>Saved estimates</span><span class='metric-icon'>▤</span></div><div class='metric-value'>"+all.length+"</div><div class='metric-note'>Saved in this browser workspace</div><hr style='border:0;border-top:1px solid var(--line);margin:14px 0'><div class='est-summary-row'><span>Drafts</span><strong>"+all.filter(e=>e.status!=="Ready for review").length+"</strong></div><div class='est-summary-row'><span>Combined estimate value</span><strong>"+fmt(total)+"</strong></div><p class='est-note'>Planning figures only. Not approved quotations, invoices or verified market prices.</p>";
  }
  function updateTotals() {
    if (!document.getElementById("wbEstimateForm")) return;
    const e=draftRead(), t=calc(e);
    document.querySelectorAll("#wbEstimateItems .est-line").forEach((row,i)=>{row.querySelector(".est-total").textContent=fmt(lineAmount(e.items[i]||{}));});
    document.getElementById("wbEstimateTotals").innerHTML="<div class='est-summary-row'><span>Subtotal including wastage</span><strong>"+fmt(t.subtotal)+"</strong></div><div class='est-summary-row'><span>Contingency</span><strong>"+fmt(t.contingency)+"</strong></div><div class='est-summary-row'><span>Discount</span><strong>− "+fmt(t.discount)+"</strong></div><div class='est-summary-row total'><span>Estimated total</span><strong>"+fmt(t.total)+"</strong></div>";
  }
  function editor(e) {
    e=e||{id:"",title:"",client:"",location:"",date:"",valid:"",status:"Draft",contingency:0,discount:0,assumptions:"",exclusions:"",items:[{description:"",qty:1,unit:"item",rate:0,waste:0}]};
    const fields=[
      ["wbETitle","Estimate title *",e.title,"text"],["wbEClient","Client / prospective client",e.client,"text"],
      ["wbELocation","Project location",e.location,"text"],["wbEDate","Estimate date",e.date,"date"],
      ["wbEValid","Price validity until",e.valid,"date"]
    ];
    document.getElementById("wbEstimateEditor").innerHTML="<div class='card'><div class='section-row' style='margin:0 0 12px'><h2>"+(e.id?"Edit estimate":"New estimate")+"</h2><span>Draft preparation</span></div><form id='wbEstimateForm' data-id='"+esc(e.id)+"' class='est-form' novalidate><div class='est-form-grid'>"+fields.map(f=>"<div class='field'><label for='"+f[0]+"'>"+f[1]+"</label><input id='"+f[0]+"' type='"+f[3]+"' value='"+esc(f[2])+"' "+(f[0]==="wbETitle"?"required maxlength='120'":"")+(f[0]==="wbEClient"||f[0]==="wbELocation"?" maxlength='120'":"")+"></div>").join("")+"<div class='field'><label for='wbEStatus'>Document status</label><select id='wbEStatus'><option "+(e.status==="Draft"?"selected":"")+">Draft</option><option "+(e.status==="Ready for review"?"selected":"")+">Ready for review</option></select></div></div><div class='section-row'><h2>Cost items</h2><button type='button' class='btn secondary' data-act='add-line'>＋ Add item</button></div><p class='est-note'>Enter measured quantities and your own unit rates. Wastage is applied to each line. Rates are not supplied or verified by WinnerBuild.</p><div class='est-items'><table><thead><tr><th>Description</th><th>Qty</th><th>Unit</th><th>Rate (GMD)</th><th>Wastage %</th><th>Amount</th><th></th></tr></thead><tbody id='wbEstimateItems'>"+(e.items&&e.items.length?e.items:[{description:"",qty:1,unit:"item",rate:0,waste:0}]).map(itemRow).join("")+"</tbody></table></div><div class='est-form-grid' style='margin-top:14px'><div class='field'><label for='wbECont'>Contingency (%)</label><input id='wbECont' type='number' min='0' max='100' step='0.1' value='"+esc(e.contingency||0)+"'></div><div class='field'><label for='wbEDiscount'>Discount (GMD)</label><input id='wbEDiscount' type='number' min='0' step='0.01' value='"+esc(e.discount||0)+"'></div><div class='field full'><label for='wbEAssumptions'>Assumptions</label><textarea id='wbEAssumptions' maxlength='2000' placeholder='Measurements, material specifications, site access and other assumptions'>"+esc(e.assumptions||"")+"</textarea></div><div class='field full'><label for='wbEExclusions'>Exclusions</label><textarea id='wbEExclusions' maxlength='2000' placeholder='Items or services not included'>"+esc(e.exclusions||"")+"</textarea></div></div><div class='card' style='background:#f8fafc;box-shadow:none'><div id='wbEstimateTotals' class='est-summary'></div></div><p class='est-note'>Tax is not automatically added. Confirm applicable taxes, permits, duties, professional fees and contract terms separately before issuing any quotation.</p><div class='form-actions'><button type='button' class='btn secondary' data-act='cancel'>Cancel</button><button type='submit' class='btn primary'>Save estimate</button></div><p id='wbEstimateError' class='est-note' role='status' aria-live='polite'></p></form></div>";
    updateTotals();
    document.getElementById("wbEstimateEditor").scrollIntoView({behavior:"smooth",block:"start"});
  }
  function detail(e) {
    if(refreshSourceReview(e))save();
    const t=calc(e);
    const body=(e.items||[]).map(x=>"<tr><td>"+esc(x.description)+(x.sourceId?"<br><small>Source: "+esc(x.sourceId)+"</small>":"")+"</td><td>"+n(x.qty)+" "+esc(x.unit)+"</td><td>"+fmt(x.rate)+"</td><td>"+n(x.waste)+"%</td><td>"+fmt(lineAmount(x))+"</td></tr>").join("");
    document.getElementById("wbEstimateDetail").innerHTML="<div class='card' id='wbEstimatePrint'>"+(e.sourceReviewRequired?"<div class='est-status' role='status'>Source review required · "+esc(e.sourceReviewReason||"A linked technical source changed.")+"</div>":"")+"<div style='font-weight:800;color:#142b45;font-size:20px'>WinnerBuild</div><p class='est-note'>Construction estimate · Demonstration document</p><h2>"+esc(e.title)+"</h2><p>"+esc(e.client||"Client not specified")+" · "+esc(e.location||"Location not specified")+"</p><div class='est-detail'><div><small>Estimate date</small><strong>"+esc(e.date||"Not set")+"</strong></div><div><small>Valid until</small><strong>"+esc(e.valid||"Not specified")+"</strong></div></div><table class='est-print-table'><thead><tr><th>Description</th><th>Quantity</th><th>Unit rate</th><th>Wastage</th><th>Amount</th></tr></thead><tbody>"+body+"</tbody></table><div style='max-width:330px;margin:14px 0 0 auto' class='est-summary'><div class='est-summary-row'><span>Subtotal incl. wastage</span><strong>"+fmt(t.subtotal)+"</strong></div><div class='est-summary-row'><span>Contingency</span><strong>"+fmt(t.contingency)+"</strong></div><div class='est-summary-row'><span>Discount</span><strong>− "+fmt(t.discount)+"</strong></div><div class='est-summary-row total'><span>Estimated total</span><strong>"+fmt(t.total)+"</strong></div></div><h3>Assumptions</h3><p class='est-note est-pre'>"+esc(e.assumptions||"None recorded.")+"</p><h3>Exclusions</h3><p class='est-note est-pre'>"+esc(e.exclusions||"None recorded.")+"</p><p class='est-note'>Planning estimate only. User-entered rates are not independently verified. This is not a signed contract, invoice or guarantee of final construction cost.</p></div><div class='est-actions' style='margin-top:10px'>"+(e.procurementApprovedAt?"<span class='est-status ready'>Approved for procurement · "+esc(e.procurementApprovedAt.slice(0,10))+"</span>":"<button class='btn secondary' data-act='approve-procurement' data-id='"+esc(e.id)+"'>Approve for procurement</button>")+"<button class='btn secondary' data-act='edit' data-id='"+esc(e.id)+"'>Edit estimate</button><button class='btn secondary' data-act='print'>Print / save PDF</button><button class='btn secondary' data-act='back'>Back to estimates</button></div>";
    document.getElementById("wbEstimateDetail").scrollIntoView({behavior:"smooth",block:"start"});
  }
  function act(b) {
    const a=b.dataset.act,id=b.dataset.id;
    if(a==="new") editor(null);
    if(a==="approve-procurement"){const e=get(id);if(!e)return;if(e.status!=="Ready for review"){alert("Set the estimate to Ready for review and save it before requesting procurement approval.");return;}if(!e.items||!e.items.length||e.items.some(x=>!x.sourceId)){alert("Every line must have a reviewed Technical Register source before this estimate can be approved for procurement. Add non-procurement work separately.");return;}const invalid=e.items.some(x=>{const sourceMatches=(company().technicalRecords||[]).filter(t=>t.id===x.sourceId);const r=sourceMatches.length===1?sourceMatches[0]:null;if(!r||!(company().projects||[]).some(p=>p.id===x.sourceProjectId)||r.projectId!==x.sourceProjectId||r.estimateReviewStatus!=="Accepted"||r.sourceRef!==x.sourceRef||String(r.revision||"")!==String(x.sourceRevision||"")||Number(r.quantity)!==Number(x.qty)||r.unit!==x.unit)return true;if(x.sourceDrawingId){const drawings=window.WBGetDrawingRevisions?window.WBGetDrawingRevisions(x.sourceProjectId).filter(z=>z&&z.id===x.sourceDrawingId):[];if(drawings.length!==1||String(drawings[0].revision)!==String(x.sourceDrawingRevision||""))return true;}const pkg=window.WBGetCoordinatedPackageStatus?window.WBGetCoordinatedPackageStatus(x.sourceProjectId):null;return !!(pkg&&pkg.sheetCount&&x.sourceRevision!==""&&Number.isFinite(Number(String(x.sourceRevision).replace(/^R/i,"")))&&Number(String(x.sourceRevision).replace(/^R/i,""))!==Number(pkg.designRevision));});if(invalid){alert("One or more estimate quantities are no longer accepted or have an outdated drawing source. Review the estimate first.");return;}if(!confirm("Confirm that you have reviewed this estimate and authorise its eligible sourced quantities for procurement? This does not place an order."))return;e.procurementApprovedAt=new Date().toISOString();e.procurementApprovalNote="User-confirmed local demonstration approval";save();detail(e);}
    if(a==="add-line"){document.getElementById("wbEstimateItems").insertAdjacentHTML("beforeend",itemRow({description:"",qty:1,unit:"item",rate:0,waste:0}));updateTotals();}
    if(a==="remove-line"){const rows=document.querySelectorAll("#wbEstimateItems .est-line");if(rows.length<=1){alert("Keep at least one cost item.");return;}b.closest("tr").remove();updateTotals();}
    if(a==="cancel"){document.getElementById("wbEstimateEditor").innerHTML="";}
    if(a==="view"){const e=get(id);if(e)detail(e);}
    if(a==="edit"){
      const e=get(id);
      if(!e)return;
      const references=linkedEstimateReferences(id);
      if(references.length){
        const modules=[...new Set(references.map(path=>path.split(".")[0].split("[")[0]))];
        alert("This estimate already has downstream records in: "+modules.join(", ")+". Editing is blocked to preserve the approved source snapshot. Resolve or close those records in their owning modules first.");
        return;
      }
      editor(JSON.parse(JSON.stringify(e)));
    }
    if(a==="delete"){
      const e=get(id);
      if(!e)return;
      const references=linkedEstimateReferences(id);
      if(references.length){
        const modules=[...new Set(references.map(path=>path.split(".")[0].split("[")[0]))];
        alert("This estimate is linked to " + references.length + " downstream record reference(s) in: " + modules.join(", ") + ". Keep the estimate and resolve or close those records in their owning modules first. No records were changed.");
        return;
      }
      if(confirm("Delete estimate '"+e.title+"'?")){
        const i=list().findIndex(x=>String(x.id)===String(id));
        if(i>=0)list().splice(i,1);
        save();render();document.getElementById("wbEstimateDetail").innerHTML="";
      }
    }
    if(a==="back"){document.getElementById("wbEstimateDetail").innerHTML="";}
    if(a==="print"){const node=document.getElementById("wbEstimatePrint");if(node)window.print();}
  }

  panel.innerHTML="<div class='heading'><div><h1>Estimating</h1><p>Prepare transparent construction cost estimates and draft quotations.</p></div><button class='btn primary' data-act='new'>＋ New estimate</button></div><div class='notice'><strong>Demonstration module:</strong> Estimates are saved only in this browser. Do not enter real client information or rely on these figures for live contracts. Rates must be supplied and checked by the user.</div><div class='est-grid'><div class='card'><div class='est-toolbar'><input class='search' id='wbEstimateSearch' placeholder='Search estimates…' aria-label='Search estimates'></div><div id='wbEstimateList'></div></div><div class='card' id='wbEstimateSummary'></div></div><div id='wbEstimateEditor' style='margin-top:14px'></div><div id='wbEstimateDetail' style='margin-top:14px'></div>";
  panel.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(b)act(b);});
  panel.addEventListener("input",e=>{if(e.target.id==="wbEstimateSearch")render();if(e.target.closest("#wbEstimateForm"))updateTotals();});
  panel.addEventListener("change",e=>{if(e.target.closest("#wbEstimateForm"))updateTotals();});
  panel.addEventListener("submit",e=>{
    if(e.target.id!=="wbEstimateForm")return;
    e.preventDefault();
    const d=draftRead(),msg=document.getElementById("wbEstimateError");
    if(!d.title){msg.textContent="Enter an estimate title.";return;}
    if(!d.items.length||d.items.some(x=>!x.description||x.qty<=0||x.rate<0||x.waste<0||x.waste>100)){msg.textContent="Check every item: description required, quantity above zero, rate non-negative and wastage between 0 and 100%.";return;}
    if(d.contingency<0||d.contingency>100||d.discount<0){msg.textContent="Contingency must be 0–100% and discount cannot be negative.";return;}
    if(d.valid&&d.date&&d.valid<d.date){msg.textContent="Validity date cannot be earlier than estimate date.";return;}
    const stale=d.items.filter(x=>x.sourceId).some(x=>{const c=company(),matches=(c.technicalRecords||[]).filter(t=>t.id===x.sourceId),r=matches.length===1?matches[0]:null;if(!r||!(c.projects||[]).some(p=>p.id===x.sourceProjectId)||r.projectId!==x.sourceProjectId||r.estimateReviewStatus!=="Accepted"||r.sourceRef!==x.sourceRef||String(r.revision||"")!==String(x.sourceRevision||"")||Number(r.quantity)!==Number(x.qty)||r.unit!==x.unit)return true;if(x.sourceDrawingId){const drawings=window.WBGetDrawingRevisions?window.WBGetDrawingRevisions(x.sourceProjectId).filter(z=>z&&z.id===x.sourceDrawingId):[];if(drawings.length!==1||String(drawings[0].revision)!==String(x.sourceDrawingRevision||"")||String(r.revision||"")!==String(drawings[0].revision||""))return true;}const pkg=window.WBGetCoordinatedPackageStatus?window.WBGetCoordinatedPackageStatus(x.sourceProjectId):null;return !!(pkg&&pkg.sheetCount&&x.sourceRevision!==""&&Number.isFinite(Number(String(x.sourceRevision).replace(/^R/i,"")))&&Number(String(x.sourceRevision).replace(/^R/i,""))!==Number(pkg.designRevision));});if(stale){msg.textContent="One or more source quantities are missing, no longer accepted, or linked to an outdated drawing revision. Return to Technical Workflow and review them before saving this estimate.";return;}const id=e.target.dataset.id,old=id?get(id):null,now=new Date().toISOString();
    if(old)Object.assign(old,d,{updated:now,procurementApprovedAt:"",procurementApprovalNote:"",sourceReviewRequired:false,sourceReviewReason:""});else list().push(Object.assign({id:"est-"+Date.now().toString(36),created:now,updated:now,procurementApprovedAt:"",procurementApprovalNote:"",sourceReviewRequired:false,sourceReviewReason:""},d));
    save();document.getElementById("wbEstimateEditor").innerHTML="";document.getElementById("wbEstimateDetail").innerHTML="";render();
  });
  window.WBAddEstimateItem=function(item){
    if(!item||!item.description||!(Number(item.qty)>0))return false;
    const needsEditor=!document.getElementById("wbEstimateForm");
    if(needsEditor)editor(null);
    const tbody=document.getElementById("wbEstimateItems");if(!tbody)return false;
    if(needsEditor)tbody.innerHTML="";
    tbody.insertAdjacentHTML("beforeend",itemRow({description:item.description,qty:Number(item.qty),unit:item.unit||"item",rate:0,waste:0,sourceId:item.sourceId||"",sourceProjectId:item.sourceProjectId||"",sourceRef:item.sourceRef||"",sourceRevision:item.sourceRevision||"",sourceDrawingId:item.sourceDrawingId||"",sourceDrawingRevision:item.sourceDrawingRevision||"",sourceAcceptedAt:item.sourceAcceptedAt||""}));
    updateTotals();return true;
  };
  const oldShow=window.showPanel;
  window.showPanel=function(name){oldShow(name);if(name==="estimates")render();};
  const oldRender=window.render;
  window.render=function(){oldRender();render();};
  render();
})();