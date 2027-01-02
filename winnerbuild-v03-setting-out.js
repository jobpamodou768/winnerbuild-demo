/* WinnerBuild Setting-Out Assistant
   Offline geometry helpers. Always verify site control, datum, boundaries and tolerances with the responsible professional. */
(function () {
  "use strict";
  const panel = document.getElementById("panel-settingout");
  if (!panel) return;
  const style = document.createElement("style");
  style.textContent = `
    .wb-set-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
    .wb-set-card{background:#fff;border:1px solid var(--line);border-radius:13px;padding:16px;min-width:0}
    .wb-set-card h2{font-size:15px;margin:0 0 5px}
    .wb-set-card>p{font-size:11px;color:var(--muted);margin:0 0 13px}
    .wb-set-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px}
    .wb-set-fields .field{min-width:0}
    .wb-set-fields input{min-width:0}
    .wb-set-result{background:#f2f5f8;border-radius:9px;padding:11px;margin-top:8px}
    .wb-set-result small{display:block;color:var(--muted);font-size:10px}
    .wb-set-result strong{display:block;font-size:18px;margin-top:3px;overflow-wrap:anywhere}
    .wb-set-breakdown{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:9px}
    .wb-set-breakdown>div{background:#f7f8fa;border:1px solid var(--line);border-radius:8px;padding:9px;min-width:0}
    .wb-set-breakdown small{display:block;color:var(--muted);font-size:10px}
    .wb-set-breakdown strong{font-size:12px;overflow-wrap:anywhere}
    .wb-set-error{font-size:11px;color:#a34b38;min-height:16px;margin-top:7px}
    .wb-set-note{font-size:10px;color:var(--muted);line-height:1.5;margin-top:10px}
    .wb-set-table{width:100%;border-collapse:collapse;margin-top:10px}
    .wb-set-table th,.wb-set-table td{padding:8px;border-bottom:1px solid var(--line);font-size:11px;text-align:right}
    .wb-set-table th:first-child,.wb-set-table td:first-child{text-align:left}
    @media(max-width:800px){.wb-set-grid{grid-template-columns:1fr}}
    @media(max-width:520px){.wb-set-fields{grid-template-columns:1fr}.wb-set-breakdown{grid-template-columns:1fr 1fr}}
  `;
  document.head.appendChild(style);
  const n = id => { const e=document.getElementById(id); return e&&e.value.trim()!==""?Number(e.value):NaN; };
  const fmt = (v,d=3) => Number.isFinite(v)?v.toLocaleString("en-GM",{minimumFractionDigits:d,maximumFractionDigits:d}):"—";
  const set = (id,v) => { const e=document.getElementById(id); if(e)e.textContent=v; };
  const good = xs => xs.every(v=>Number.isFinite(v)&&v>0);
  const nonneg = xs => xs.every(v=>Number.isFinite(v)&&v>=0);
  const field = (id,label,value,unit="m",step="0.001") => '<div class="field"><label for="'+id+'">'+label+' ('+unit+')</label><input id="'+id+'" type="number" min="0" step="'+step+'" value="'+value+'" inputmode="decimal"></div>';
  const result = (id,label) => '<div class="wb-set-result"><small>'+label+'</small><strong id="'+id+'">—</strong></div>';
  const pair = items => '<div class="wb-set-breakdown">'+items.map(x=>'<div><small>'+x[0]+'</small><strong id="'+x[1]+'">—</strong></div>').join("")+'</div>';
  const err = id => '<div class="wb-set-error" id="'+id+'" role="status" aria-live="polite"></div>';
  panel.innerHTML =
    '<div class="heading"><div><h1>Setting-Out Assistant</h1><p>Plan and check basic building geometry before transferring measurements to site.</p></div></div>'+
    '<div class="notice"><strong>Site safety and accuracy:</strong> This is a calculation aid, not a survey instrument. Confirm legal boundaries, benchmarks, datum, drawing revision, units, site conditions and project tolerances. Never set out from an unverified boundary or a single measurement. A competent person must independently check the work before excavation or construction.</div>'+
    '<div class="wb-set-grid">'+
      '<section class="wb-set-card"><h2>Rectangular footprint & diagonals</h2><p>Calculate the theoretical diagonal of a rectangular layout and compare two measured diagonals.</p><div class="wb-set-fields">'+field("wbs-rect-l","Length",10)+field("wbs-rect-w","Width",8)+field("wbs-rect-d1","Measured diagonal A",12.806)+field("wbs-rect-d2","Measured diagonal B",12.806)+'</div>'+result("wbs-rect-out","Theoretical diagonal") + '<button class="btn secondary wb-set-save" data-result="wbs-rect-out" data-desc="Setting-out theoretical rectangle diagonal" data-unit="m">Save to project register</button>'+pair([["Difference between measured diagonals","wbs-rect-diff"],["Average measured diagonal","wbs-rect-avg"]])+err("wbs-rect-error")+'<div class="wb-set-note">Equal diagonals are a useful rectangularity check, but do not prove that the layout is correctly positioned, aligned to the approved plan, or square to the site datum.</div></section>'+
      '<section class="wb-set-card"><h2>3-4-5 right-angle check</h2><p>Scale the classic 3-4-5 triangle to a practical site measurement.</p><div class="wb-set-fields">'+field("wbs-345-scale","Scale factor",2,"factor","0.001")+field("wbs-345-a","Measured first side",6)+field("wbs-345-b","Measured second side",8)+field("wbs-345-c","Measured diagonal",10)+'</div>'+result("wbs-345-out","Expected diagonal") + '<button class="btn secondary wb-set-save" data-result="wbs-345-out" data-desc="Setting-out 3-4-5 expected diagonal" data-unit="m">Save to project register</button>'+pair([["First-side difference","wbs-345-exp-a"],["Second-side difference","wbs-345-exp-b"],["Diagonal difference","wbs-345-diff"]])+err("wbs-345-error")+'<div class="wb-set-note">The scale factor 2 gives a 6 m × 8 m × 10 m triangle. The measured sides should be laid out from the same verified corner; check the actual diagonal against the calculated value and project tolerance.</div></section>'+
      '<section class="wb-set-card"><h2>Grid-line and bay planner</h2><p>Generate equal bays along a straight building dimension.</p><div class="wb-set-fields">'+field("wbs-grid-length","Overall grid length",12)+field("wbs-grid-bays","Number of bays",4,"bays","1")+'</div>'+result("wbs-grid-out","Equal bay spacing") + '<button class="btn secondary wb-set-save" data-result="wbs-grid-out" data-desc="Setting-out equal grid bay spacing" data-unit="m">Save to project register</button>'+ '<div id="wbs-grid-table"></div>'+err("wbs-grid-error")+'<div class="wb-set-note">This simple planner creates equal intervals only. Real structural grids may have unequal bays, offsets, grid labels and coordinated dimensions from approved drawings.</div></section>'+
      '<section class="wb-set-card"><h2>Baseline offset coordinates</h2><p>Calculate a point measured along a baseline and perpendicular to it.</p><div class="wb-set-fields">'+field("wbs-offset-x","Distance along baseline",5)+field("wbs-offset-y","Perpendicular offset",3)+'</div>'+result("wbs-offset-out","Straight-line distance from baseline start") + '<button class="btn secondary wb-set-save" data-result="wbs-offset-out" data-desc="Setting-out baseline offset distance" data-unit="m">Save to project register</button>'+pair([["Distance along baseline","wbs-offset-along"],["Perpendicular offset","wbs-offset-perp"]])+err("wbs-offset-error")+'<div class="wb-set-note">The offset sign and left/right direction must be established from the direction in which the baseline is viewed. This calculator reports positive magnitudes only; it does not establish a site coordinate reference system.</div></section>'+
    '</div>';

  // Guided site workflow: practical instructions and project-local progress.
  const guideSteps = [
    {title:"1. Confirm the information before going to site",purpose:"Do not start setting out from an unverified or superseded drawing.",items:[
      "Open the project drawing register and identify the latest approved-for-construction site plan, setting-out plan, architectural plan and relevant structural drawings.",
      "Check drawing numbers, revision letters, issue dates, status and written instructions. Resolve conflicting dimensions before measuring.",
      "Confirm the site boundary from reliable survey/legal information. Do not assume a fence, road edge or neighbour's wall is the legal boundary.",
      "Confirm the coordinate reference, units, north direction, grid labels, benchmark/datum and the exact dimensions locating the building on the plot.",
      "Check that architectural, structural and site dimensions agree. Raise a written query where dimensions, levels or grid positions conflict or are missing.",
      "Confirm required permissions, utility/service information, access, site safety arrangements and who is authorised to approve the setting-out."
    ],stop:"STOP if the boundary, drawing revision, datum, coordinates or building position cannot be verified. Obtain clarification from the responsible surveyor/designer/client before marking the ground.",output:"A checked drawing list, known site reference information and a list of resolved or outstanding queries."},
    {title:"2. Inspect and prepare the site",purpose:"Make sure the work area and reference points are safe and suitable.",items:[
      "Walk the site with the responsible site person. Identify slopes, soft ground, standing water, trees, structures, overhead lines, buried services and access restrictions.",
      "Locate and protect known underground and overhead services before driving pegs or excavating. Use the required local service-location process.",
      "Agree safe access, exclusion zones, PPE, communication and protection for people working near roads, plant or excavation areas.",
      "Clear only the area authorised for setting out. Do not remove boundary markers, survey monuments or reference pegs.",
      "Identify stable places outside planned excavation, traffic and material-storage areas where control points and profile boards can be protected.",
      "Photograph existing conditions and any damage, obstructions or uncertain site features before work begins."
    ],stop:"STOP if services are unknown where ground penetration is planned, boundary markers are disturbed, the ground is unsafe, or the reference points are unstable.",output:"A site inspection record, service/safety constraints and protected locations for control points."},
    {title:"3. Establish and verify control points and datum",purpose:"Create reliable references from which all building positions and levels can be transferred.",items:[
      "Obtain the control coordinates and benchmark level from the responsible surveyor or approved survey information. Record the source and date.",
      "Confirm the coordinate system, axis orientation, units and benchmark datum. Never mix local site coordinates with national grid coordinates without a documented transformation.",
      "Set or identify stable control points outside the construction disturbance area. Give each point a unique label and describe how to find it.",
      "Check the supplied control using the specified survey method and independent check. Record instrument identification, setup, backsight/reference and observed values as applicable.",
      "Establish a temporary benchmark only by transferring a verified level from a known benchmark using a suitable levelling procedure. Record the calculation and closure/check required by the survey specification.",
      "Protect, label and photograph control points. Tell the site team that they must not be moved without authorisation and re-establishment."
    ],stop:"STOP if control does not agree with the source information or the required survey check. Do not invent a tolerance; use the project specification and responsible surveyor's direction.",output:"A control-point schedule and benchmark record with source, coordinates/levels, checks and photographs."},
    {title:"4. Read the building layout and plan the setting-out",purpose:"Translate the approved drawings into a clear field sequence before placing pegs.",items:[
      "Identify the building grid, main baseline, grid intersections, external wall lines, column/footing centres and any offsets shown on the approved setting-out information.",
      "Read written dimensions first. Use scaled measurements only when the drawing explicitly permits it and the scale has been checked; never scale a dimension that is stated or missing.",
      "Check dimension chains by adding the individual dimensions and comparing them with the overall dimension. Record discrepancies instead of adjusting them silently.",
      "Identify the building's position relative to verified plot boundaries, road/setback lines and site control points. Confirm which face or centreline each dimension refers to.",
      "Prepare a point list or setting-out schedule showing point ID, grid reference, coordinates or baseline/offset, design level, drawing reference and revision.",
      "Plan the order of work: control and baseline, main corners, grid intersections, offsets/profile boards, level transfer and independent checks."
    ],stop:"STOP if the drawing does not define whether a dimension refers to a face, centreline or grid, or if plot offsets/setbacks are uncertain.",output:"A setting-out point schedule and field sequence tied to named drawing revisions."},
    {title:"5. Set the baseline, building position and profiles",purpose:"Transfer the approved horizontal position onto the ground without losing the reference.",items:[
      "Set out the approved baseline from verified control points using the specified survey method and equipment. Record the baseline endpoints and direction.",
      "Mark the building position using the drawing's stated coordinates or verified dimensions and offsets from the baseline/control—not by estimating from nearby features.",
      "Place corner pegs and grid/intersection marks with unique labels. Mark clearly what each peg represents (grid, wall face, column centre or excavation limit).",
      "Install profile boards/batter boards outside the excavation and likely plant routes where they can remain undisturbed. Transfer grid lines and offsets onto the profiles.",
      "Use nails, notches, durable marks or another agreed method to identify string lines. Label each line and its offset so it can be restored after excavation.",
      "Record the measured position of the set-out points and take photographs showing labels, profiles and their relationship to stable control."
    ],stop:"STOP if the building position conflicts with verified boundaries, required setbacks, services, site constraints or approved dimensions. Do not move the building to make it fit without a formal design decision.",output:"Marked building corners/grid points, protected profiles and a recorded baseline/offset schedule."},
    {title:"6. Check squareness, dimensions and grid geometry",purpose:"Independently prove the layout before excavation or construction.",items:[
      "Measure each baseline and perpendicular building dimension and compare it with the approved written dimensions.",
      "Check both diagonals of rectangular areas and compare them with each other and with the theoretical diagonal. Record the actual measurements, not just 'square'.",
      "Where appropriate, use a scaled 3-4-5 method as an additional right-angle check. Establish the sides from the same verified corner and use practical distances suited to the site.",
      "Check every grid intersection, bay dimension, offset and column/footing centre against the point schedule; do not assume equal bays unless the drawing says they are equal.",
      "Have a second competent person independently check the critical position and geometry using the project-required method. Keep the check independent of the original setting-out where required.",
      "Compare differences with the project specification, survey method and responsible professional's stated tolerances. Record pass/fail and who accepted the check."
    ],stop:"STOP if dimensions, diagonals, grid points or independent checks fall outside the specified tolerance or cannot be reconciled. A matching pair of diagonals alone does not prove the building is correctly located on the plot.",output:"A signed or attributable horizontal setting-out check sheet with actual readings and acceptance decision."},
    {title:"7. Transfer levels and vertical control",purpose:"Set excavation, foundation and floor levels from a verified datum.",items:[
      "Confirm the benchmark and datum again before transferring levels. Record the benchmark ID, known level, date and instrument setup.",
      "Transfer levels using the specified levelling method. Record backsight, intermediate sights, foresight, reduced levels and the required closing check where applicable.",
      "Mark and protect temporary level marks where they will not be disturbed. Label each with its level and datum reference.",
      "Identify separately the excavation formation level, underside/top of footing, foundation wall levels, damp-proof course, finished floor level and other specified construction levels.",
      "Read sections and elevations to understand vertical relationships. Keep internal clear ceiling height separate from floor-to-floor height, eaves level, roof-edge level and ridge level.",
      "Check level differences and falls against the drawings and specifications. Do not assume a level or slope where it is not stated."
    ],stop:"STOP if the benchmark is uncertain, the levelling check fails, vertical dimensions conflict, or a required formation/foundation level is missing.",output:"A level schedule with datum, benchmark, observations, calculated levels and protected site marks."},
    {title:"8. Hand over for excavation and foundation work",purpose:"Preserve the setting-out references and create inspection hold points.",items:[
      "Brief the excavation team on the approved drawing revision, excavation limits, grid labels, offsets, design levels, service restrictions and safe working limits.",
      "Make sure profile boards and offset marks are outside excavation and plant disturbance. Record how grid lines can be re-established from them.",
      "Before excavation starts, recheck the critical building corners, offsets, excavation limits and formation-level information.",
      "After excavation, re-establish/check the relevant grid and inspect excavation position, dimensions and formation level against the approved design.",
      "Arrange the required ground/foundation inspection and professional or authority hold point before blinding, reinforcement, formwork or concrete conceals the work.",
      "Record any unexpected ground, water, obstruction, over-excavation or discrepancy. Obtain an approved instruction before changing dimensions, levels or foundation details."
    ],stop:"STOP before concrete or concealment if required inspections, formation checks, reinforcement checks or design clarifications are outstanding.",output:"An excavation handover record, inspection requests, actual measurements and authorised release to the next activity."},
    {title:"9. Complete the setting-out record and release",purpose:"Leave evidence that another competent person can understand and verify.",items:[
      "Save the project, location, date/time, drawing numbers/revisions, survey source, coordinate system, units, benchmark/datum and weather/site conditions where relevant.",
      "Record each point ID, design coordinate or dimension, observed value, level, offset, difference, method and instrument used.",
      "Attach field sketches, point schedules, calculation sheets and photographs with labels that match the recorded point IDs.",
      "Record the name and role of the person who set out the work, the independent checker and the person authorised to accept/release it.",
      "List all deviations, unresolved queries, corrective actions and inspection/hold-point status. Do not mark the work complete while a critical discrepancy remains unresolved.",
      "Issue the checked record to the project team and link it to the exact drawing revision. If drawings change, identify which set-out points and completed work need reassessment."
    ],stop:"Do not release the work as checked or approved unless the required independent checks and authorised acceptance have actually occurred.",output:"A traceable setting-out record, linked to project drawings and ready for the next construction activity."}
  ];
  const guideRoot=document.createElement("section");
  guideRoot.className="wb-set-card";
  guideRoot.style.marginBottom="14px";
  guideRoot.innerHTML='<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap"><div><h2>Complete site-setting-out guide</h2><p>Follow the steps in order. Each step explains the purpose, field actions, checks, stop conditions and expected record.</p></div><div class="wb-set-result" style="min-width:150px;margin:0"><small>Reviewed checklist</small><strong id="wbSetGuideProgress">0 / 0</strong></div></div><div class="field" style="max-width:360px;margin-top:12px"><label for="wbSetGuideProject">Project progress belongs to</label><select id="wbSetGuideProject"></select></div><div id="wbSetGuideSteps"></div><p class="wb-set-note">This guide is practical workflow support, not a substitute for approved design information, a competent surveyor, engineering decisions, statutory requirements or project-specific tolerances. Checklist completion records that a user reviewed an item; it does not certify that the site work was performed or approved.</p>';
  panel.insertBefore(guideRoot,panel.querySelector(".wb-set-grid"));
  const guideProject=document.getElementById("wbSetGuideProject");
  const escGuide=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  function guideState(){
    const c=window.company();
    if(!c.settingOutGuideProgress||typeof c.settingOutGuideProgress!=="object")c.settingOutGuideProgress={};
    const pid=guideProject&&guideProject.value;
    if(!pid)return {};
    if(!c.settingOutGuideProgress[pid])c.settingOutGuideProgress[pid]={};
    return c.settingOutGuideProgress[pid];
  }
  function renderGuide(){
    const projects=(window.company().projects||[]);
    if(guideProject){
      const previous=guideProject.value;
      guideProject.innerHTML=projects.map(p=>'<option value="'+escGuide(p.id)+'">'+escGuide(p.name)+'</option>').join("")||'<option value="">Create a project first</option>';
      if(projects.some(p=>p.id===previous))guideProject.value=previous;
    }
    const state=guideState();
    let total=0,done=0;
    document.getElementById("wbSetGuideSteps").innerHTML=guideSteps.map((step,i)=>{
      const checks=step.items.map((item,j)=>{
        total++;const key=i+"-"+j;const checked=state[key]===true;if(checked)done++;
        return '<label style="display:flex;gap:9px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--line);font-size:12px;line-height:1.5"><input type="checkbox" data-wb-set-guide-check="'+key+'" '+(checked?"checked":"")+' style="margin-top:3px;flex:none"><span>'+escGuide(item)+'</span></label>';
      }).join("");
      return '<details class="wb-set-card" style="margin-top:10px;padding:13px" '+(i===0?"open":"")+'><summary style="cursor:pointer;font-weight:750;font-size:13px">'+escGuide(step.title)+' <span class="muted" style="font-weight:500">· '+step.items.filter((x,j)=>state[i+"-"+j]===true).length+'/'+step.items.length+' reviewed</span></summary><p class="wb-set-note">'+escGuide(step.purpose)+'</p>'+checks+'<div class="wb-set-breakdown"><div><small>Stop and obtain clarification if</small><strong style="font-size:11px">'+escGuide(step.stop)+'</strong></div><div><small>Expected output / record</small><strong style="font-size:11px">'+escGuide(step.output)+'</strong></div></div></details>';
    }).join("");
    document.getElementById("wbSetGuideProgress").textContent=done+" / "+total;
  }
  guideProject.addEventListener("change",renderGuide);
  guideRoot.addEventListener("change",e=>{
    const input=e.target.closest("[data-wb-set-guide-check]");
    if(!input)return;
    const state=guideState(),key=input.dataset.wbSetGuideCheck,previous=!input.checked;state[key]=input.checked;
    if(!window.save("Setting-out checklist progress saved on this device.")){state[key]=previous;renderGuide();return;}
    renderGuide();
  });
  const originalShowPanel=window.showPanel;
  if(typeof originalShowPanel==="function"){
    window.showPanel=function(name){originalShowPanel(name);if(name==="settingout")renderGuide();};
  }
  const originalRender=window.render;
  if(typeof originalRender==="function"){
    window.render=function(){originalRender();renderGuide();};
  }
  renderGuide();

  function calculate(){
    const l=n("wbs-rect-l"),w=n("wbs-rect-w"),d1=n("wbs-rect-d1"),d2=n("wbs-rect-d2");
    if(good([l,w])&&nonneg([d1,d2])){
      const theoretical=Math.hypot(l,w);
      set("wbs-rect-out",fmt(theoretical)+" m");
      set("wbs-rect-diff",fmt(Math.abs(d1-d2))+" m");
      set("wbs-rect-avg",fmt((d1+d2)/2)+" m");
      set("wbs-rect-error","");
    }else{["wbs-rect-out","wbs-rect-diff","wbs-rect-avg"].forEach(id=>set(id,"—"));set("wbs-rect-error","Enter positive length and width, and non-negative measured diagonals.");}

    const scale=n("wbs-345-scale"),a=n("wbs-345-a"),b=n("wbs-345-b"),c=n("wbs-345-c");
    if(good([scale])&&nonneg([a,b,c])){
      const ea=3*scale,eb=4*scale,ec=5*scale;
      set("wbs-345-out",fmt(ec)+" m");
      set("wbs-345-exp-a",fmt(Math.abs(a-ea))+" m");
      set("wbs-345-exp-b",fmt(Math.abs(b-eb))+" m");
      set("wbs-345-diff",fmt(Math.abs(c-ec))+" m");
      set("wbs-345-error","");
    }else{["wbs-345-out","wbs-345-exp-a","wbs-345-exp-b","wbs-345-diff"].forEach(id=>set(id,"—"));set("wbs-345-error","Enter a positive scale factor and non-negative measured sides.");}

    const gl=n("wbs-grid-length"),gb=n("wbs-grid-bays");
    if(good([gl])&&Number.isInteger(gb)&&gb>=1&&gb<=100){
      const spacing=gl/gb;set("wbs-grid-out",fmt(spacing)+" m");
      let rows='<table class="wb-set-table"><thead><tr><th>Grid point</th><th>Distance from start</th></tr></thead><tbody>';
      for(let i=0;i<=gb;i++)rows+='<tr><td>'+(i+1)+'</td><td>'+fmt(i*spacing)+' m</td></tr>';
      rows+='</tbody></table>';document.getElementById("wbs-grid-table").innerHTML=rows;set("wbs-grid-error","");
    }else{set("wbs-grid-out","—");document.getElementById("wbs-grid-table").innerHTML="";set("wbs-grid-error","Enter a positive length and a whole number of bays from 1 to 100.");}

    const ox=n("wbs-offset-x"),oy=n("wbs-offset-y");
    if(nonneg([ox,oy])&&(ox>0||oy>0)){
      set("wbs-offset-out",fmt(Math.hypot(ox,oy))+" m");
      set("wbs-offset-along",fmt(ox)+" m");set("wbs-offset-perp",fmt(oy)+" m");set("wbs-offset-error","");
    }else{["wbs-offset-out","wbs-offset-along","wbs-offset-perp"].forEach(id=>set(id,"—"));set("wbs-offset-error","Enter non-negative distances; at least one must be greater than zero.");}
  }
  panel.addEventListener("click",e=>{
    const b=e.target.closest(".wb-set-save");if(!b)return;
    if(!b.dataset.originalLabel)b.dataset.originalLabel=b.textContent.trim();
    if(b.dataset.wbBusy==="true")return;
    const out=document.getElementById(b.dataset.result),raw=out?out.textContent:"",qty=Number(raw.replace(/[^0-9,.-]/g,"").replace(/,/g,""));
    if(!Number.isFinite(qty)||qty<=0){window.WBFeedback.error("Calculate a valid result before saving.",{title:"Nothing saved"});return;}
    const signature=[b.dataset.result,raw].join("|");
    if(b.dataset.savedValue===signature){window.WBFeedback.show("This result is already in the project register. Change the inputs to create a new record.","pending","Already saved");return;}
    const token=window.WBFeedback.begin(b,"Saving…");
    if(!window.WBAddTechnicalRecord||!window.WBAddTechnicalRecord({description:b.dataset.desc,quantity:qty,unit:b.dataset.unit,sourceType:"Setting-out",method:"Saved from Setting-Out Assistant. Displayed result: "+raw})){window.WBFeedback.finish(token,false,"The result was not saved. Check that a project exists and browser storage is available.",{label:"Save failed"});return;}
    b.dataset.savedValue=signature;window.WBFeedback.finish(token,true,"Quantity added to the project register.",{label:"✓ Saved",silent:true});
  });
  function resetSettingSaveState(){panel.querySelectorAll(".wb-set-save").forEach(b=>{if(!b.dataset.originalLabel)b.dataset.originalLabel=b.textContent.trim();window.WBFeedback.reset(b,b.dataset.originalLabel);delete b.dataset.savedValue;});}
  panel.addEventListener("input",()=>{calculate();resetSettingSaveState();});
  panel.addEventListener("change",()=>{calculate();resetSettingSaveState();});
  calculate();
})();