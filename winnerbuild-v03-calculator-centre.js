/* WinnerBuild Construction Calculator Centre
   Offline, browser-only quantity tools. Results are planning estimates, not engineering approval. */
(function () {
  "use strict";
  const panel = document.getElementById("panel-calculators");
  if (!panel) return;

  const style = document.createElement("style");
  style.textContent = `
    .wb-calc-grid[hidden],.wb-calc-detail-screen[hidden],.wb-calc-list-screen[hidden],.wb-calc-card[hidden],.wb-calc-intro[hidden]{display:none!important}
    .wb-calc-intro{margin-bottom:14px}
    .wb-calc-list-heading{margin:8px 0 12px}
    .wb-calc-list-heading h2{font-size:16px;margin:0 0 4px}
    .wb-calc-list-heading p{font-size:12px;color:var(--muted);margin:0}
    .wb-calc-tool-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
    .wb-calc-tool-choice{display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;width:100%;padding:15px;background:#fff;border:1px solid var(--line);border-radius:12px;color:inherit;cursor:pointer;min-height:76px}
    .wb-calc-tool-choice:focus-visible{outline:3px solid var(--accent,#315f9b);outline-offset:2px}
    .wb-calc-tool-choice-copy{display:grid;gap:5px}
    .wb-calc-tool-choice strong{font-size:13px}
    .wb-calc-tool-choice small{font-size:11px;color:var(--muted);line-height:1.4}
    .wb-calc-tool-choice>span:last-child{font-size:24px;color:var(--muted)}
    .wb-calc-detail-screen{display:grid;gap:12px}
    .wb-calc-detail-content>.wb-calc-card{width:100%;max-width:100%}
    @media(max-width:520px){.wb-calc-tool-list{grid-template-columns:1fr}}

    .wb-calc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
    .wb-calc-card{background:#fff;border:1px solid var(--line);border-radius:13px;padding:16px;min-width:0}
    .wb-calc-card h2{font-size:15px;margin:0 0 5px}
    .wb-calc-card>p{font-size:11px;color:var(--muted);margin:0 0 13px}
    .wb-calc-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px}
    .wb-calc-fields .field{min-width:0}
    .wb-calc-fields input{min-width:0}
    .wb-calc-result{background:#f2f5f8;border-radius:9px;padding:11px;margin-top:7px}
    .wb-calc-result small{display:block;color:var(--muted);font-size:10px}
    .wb-calc-result strong{display:block;font-size:19px;margin-top:3px;overflow-wrap:anywhere}
    .wb-calc-breakdown{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:9px}
    .wb-calc-breakdown>div{background:#f7f8fa;border:1px solid var(--line);border-radius:8px;padding:9px;min-width:0}
    .wb-calc-breakdown small{display:block;color:var(--muted);font-size:10px}
    .wb-calc-breakdown strong{font-size:12px;overflow-wrap:anywhere}
    .wb-calc-assumption{font-size:10px;color:var(--muted);line-height:1.5;margin-top:10px}
    .wb-calc-error{color:#a34b38;font-size:11px;min-height:16px;margin-top:7px}
    .wb-calc-wide{grid-column:1/-1}
    @media(max-width:800px){.wb-calc-grid{grid-template-columns:1fr}}
    @media(max-width:520px){.wb-calc-fields{grid-template-columns:1fr}.wb-calc-breakdown{grid-template-columns:1fr 1fr}}
  `;
  document.head.appendChild(style);

  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, c =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num = id => {
    const el = document.getElementById(id);
    return el && el.value.trim() !== "" ? Number(el.value) : NaN;
  };
  const fmt = (value, digits = 2) => Number.isFinite(value)
    ? value.toLocaleString("en-GM",{minimumFractionDigits:digits,maximumFractionDigits:digits})
    : "—";
  const field = (id,label,value,step="0.01",unit="m") =>
    '<div class="field"><label for="'+id+'">'+label+' ('+unit+')</label><input id="'+id+'" type="number" min="0" step="'+step+'" value="'+value+'" inputmode="decimal"></div>';
  const result = (id,label) =>
    '<div class="wb-calc-result"><small>'+label+'</small><strong id="'+id+'">—</strong></div>';
  const breakdown = (items) =>
    '<div class="wb-calc-breakdown">'+items.map(x=>'<div><small>'+x[0]+'</small><strong id="'+x[1]+'">—</strong></div>').join("")+'</div>';
  const error = id => '<div class="wb-calc-error" id="'+id+'" role="status" aria-live="polite"></div>';

  panel.innerHTML =
    '<div class="heading"><div><h1>Construction Calculator Centre</h1><p>Practical metric quantity calculations for site and estimating work.</p></div></div>'+
    '<div class="notice wb-calc-intro"><strong>Planning tool:</strong> These calculators provide indicative quantities from the dimensions and assumptions entered. Confirm measurements, drawings, specifications, material standards and site conditions before ordering or building. They are not structural design or engineering approval tools. No prices or market rates are assumed.</div>'+
    '<section class="wb-calc-card wb-calc-wide"><h2>Local construction measurements</h2><p>Set the actual capacity of the containers and vehicles used by your company. WinnerBuild converts sand and stone volumes into familiar site quantities using these measurements.</p><div class="wb-calc-fields"><div class="field"><label for="wbc-unit-wheelbarrow">Wheelbarrow capacity (litres)</label><input id="wbc-unit-wheelbarrow" type="number" min="0" step="1" placeholder="Enter measured capacity"></div><div class="field"><label for="wbc-unit-headpan">Headpan capacity (litres)</label><input id="wbc-unit-headpan" type="number" min="0" step="1" placeholder="Enter measured capacity"></div><div class="field"><label for="wbc-unit-bucket">Bucket capacity (litres)</label><input id="wbc-unit-bucket" type="number" min="0" step="1" placeholder="Enter measured capacity"></div><div class="field"><label for="wbc-unit-truck">Truck capacity (m³)</label><input id="wbc-unit-truck" type="number" min="0" step="0.1" placeholder="Enter verified truck capacity"></div></div><button type="button" class="btn secondary" id="wbc-unit-save">Save company measurements</button><div class="wb-calc-assumption" id="wbc-unit-status" role="status" aria-live="polite">Not configured yet. Measure your own containers; no standard wheelbarrow, headpan, bucket or truck size is assumed. You may configure only the units you use.</div></section><div class="wb-calc-grid">'+
      '<section class="wb-calc-card"><h2>Area & perimeter</h2><p>Rectangular floor, wall, ceiling or site surface.</p><div class="wb-calc-fields">'+field("wbc-area-l","Length",10)+field("wbc-area-w","Width",8)+'</div>'+result("wbc-area-out","Calculated area") + '<button class="btn secondary wb-calc-save" data-result="wbc-area-out" data-desc="Calculated surface area" data-unit="m²">Save to project register</button>' + breakdown([["Perimeter","wbc-perimeter-out"]])+error("wbc-area-error")+'</section>'+
      '<section class="wb-calc-card"><h2>Rectangular volume</h2><p>Excavation, fill, room or simple rectangular volume.</p><div class="wb-calc-fields">'+field("wbc-vol-l","Length",4)+field("wbc-vol-w","Width",3)+field("wbc-vol-h","Depth / height",0.3)+'</div>'+result("wbc-vol-out","Calculated volume") + '<button class="btn secondary wb-calc-save" data-result="wbc-vol-out" data-desc="Rectangular volume" data-unit="m³">Save to project register</button>'+breakdown([["Base area","wbc-vol-area"]])+error("wbc-vol-error")+'</section>'+
      '<section class="wb-calc-card"><h2>Concrete material estimator</h2><p>Estimate cement, sand and coarse aggregate for the selected nominal volume mix. This is not a concrete grade selector.</p><div class="wb-calc-fields">'+field("wbc-con-l","Slab length",10)+field("wbc-con-w","Slab width",8)+field("wbc-con-t","Thickness",0.1,"0.001","m")+'<div class="field"><label for="wbc-con-ratio">Cement : sand : stone ratio</label><select id="wbc-con-ratio"><option value="1:1.5:3">1 : 1.5 : 3</option><option value="1:2:4" selected>1 : 2 : 4</option><option value="1:3:6">1 : 3 : 6</option><option value="custom">Custom ratio</option></select></div><div class="field"><label for="wbc-con-cement-parts">Cement parts (custom)</label><input id="wbc-con-cement-parts" type="number" min="0.1" step="0.1" value="1"></div><div class="field"><label for="wbc-con-sand-parts">Sand parts (custom)</label><input id="wbc-con-sand-parts" type="number" min="0.1" step="0.1" value="2"></div><div class="field"><label for="wbc-con-stone-parts">Stone parts (custom)</label><input id="wbc-con-stone-parts" type="number" min="0.1" step="0.1" value="4"></div><div class="field"><label for="wbc-con-bag">Cement bag weight (kg)</label><input id="wbc-con-bag" type="number" min="1" step="1" value="50"></div><div class="field"><label for="wbc-con-dry-factor">Dry-volume factor</label><input id="wbc-con-dry-factor" type="number" min="1" max="2" step="0.01" value="1.54"></div><div class="field"><label for="wbc-con-waste">Wastage allowance (%)</label><input id="wbc-con-waste" type="number" min="0" max="100" step="0.5" value="5"></div></div>'+result("wbc-con-out","Wet concrete volume including allowance") + '<button class="btn secondary wb-calc-save" data-result="wbc-con-out" data-desc="Concrete volume including allowance" data-unit="m³">Save concrete volume</button>'+breakdown([["Dry material volume (m³)","wbc-con-dry"],["Selected cement : sand : stone ratio","wbc-con-ratio-out"],["Cement required (bags)","wbc-con-cement"],["Whole cement bags to allow","wbc-con-bags-round"],["Sand required (m³)","wbc-con-sand"],["Coarse aggregate / stone (m³)","wbc-con-stone"]])+'<div class="wb-calc-breakdown"><div><small>Sand in configured local units</small><strong id="wbc-con-sand-local">Configure measurements above</strong></div><div><small>Stone in configured local units</small><strong id="wbc-con-stone-local">Configure measurements above</strong></div></div><button class="btn secondary wb-calc-save" data-result="wbc-con-bags-round" data-desc="Concrete cement purchase allowance" data-unit="bags">Save cement requirement</button><button class="btn secondary wb-calc-save" data-result="wbc-con-sand" data-desc="Concrete sand requirement" data-unit="m³">Save sand requirement</button><button class="btn secondary wb-calc-save" data-result="wbc-con-stone" data-desc="Concrete coarse aggregate requirement" data-unit="m³">Save stone requirement</button><div class="wb-calc-assumption">Estimating assumptions: editable dry-volume factor (default 1.54), cement bulk density 1,440 kg/m³ and editable bag weight. Nominal volume ratios do not establish concrete strength or grade. Structural concrete must follow the project engineer's specification and appropriate mix design, materials testing and quality controls. Aggregate grading, moisture, compaction and site conditions affect quantities.</div>'+error("wbc-con-error")+'</section>'+
      '<section class="wb-calc-card"><h2>Blockwork quantity</h2><p>Estimate blocks for a rectangular wall after deducting openings.</p><div class="wb-calc-fields">'+field("wbc-block-l","Wall length",10)+field("wbc-block-h","Wall height",3)+field("wbc-block-open","Total opening area",2,"0.01","m²")+field("wbc-block-face-w","Block nominal length",0.45,"0.001","m")+field("wbc-block-face-h","Block nominal height",0.225,"0.001","m")+'<div class="field"><label for="wbc-block-waste">Wastage allowance (%)</label><input id="wbc-block-waste" type="number" min="0" max="100" step="0.5" value="5"></div></div>'+result("wbc-block-out","Estimated blocks to allow for") + '<button class="btn secondary wb-calc-save" data-result="wbc-block-out" data-desc="Estimated block quantity" data-unit="item">Save to project register</button>'+breakdown([["Net wall area (m²)","wbc-block-area"],["Blocks before allowance","wbc-block-base"]])+'<div class="wb-calc-assumption">Uses the entered nominal block face dimensions as the laying module. Confirm the actual block size, mortar joint, bond, cuts, piers, lintels and openings on the project.</div>'+error("wbc-block-error")+'</section>'+
      '<section class="wb-calc-card"><h2>Plaster material estimator</h2><p>Estimate mortar volume and the cement and sand required for your selected mix.</p><div class="wb-calc-fields">'+field("wbc-plaster-l","Surface length",10)+field("wbc-plaster-h","Surface height",3)+field("wbc-plaster-open","Total openings",1,"0.01","m²")+field("wbc-plaster-t","Thickness",15,"0.5","mm")+'<div class="field"><label for="wbc-plaster-ratio">Cement : sand ratio</label><select id="wbc-plaster-ratio"><option value="1:3">1 : 3</option><option value="1:4" selected>1 : 4</option><option value="1:5">1 : 5</option><option value="1:6">1 : 6</option><option value="custom">Custom ratio</option></select></div><div class="field"><label for="wbc-plaster-cement-parts">Cement parts (custom)</label><input id="wbc-plaster-cement-parts" type="number" min="0.1" step="0.1" value="1"></div><div class="field"><label for="wbc-plaster-sand-parts">Sand parts (custom)</label><input id="wbc-plaster-sand-parts" type="number" min="0.1" step="0.1" value="4"></div><div class="field"><label for="wbc-plaster-bag">Cement bag weight (kg)</label><input id="wbc-plaster-bag" type="number" min="1" step="1" value="50"></div><div class="field"><label for="wbc-plaster-dry-factor">Mortar dry-volume factor</label><input id="wbc-plaster-dry-factor" type="number" min="1" max="2" step="0.01" value="1.33"></div><div class="field"><label for="wbc-plaster-waste">Wastage allowance (%)</label><input id="wbc-plaster-waste" type="number" min="0" max="100" step="0.5" value="10"></div></div>'+result("wbc-plaster-out","Wet mortar volume including allowance") + '<button class="btn secondary wb-calc-save" data-result="wbc-plaster-out" data-desc="Plaster render mortar volume" data-unit="m³">Save mortar volume to project register</button>'+breakdown([["Net plaster area (m²)","wbc-plaster-area"],["Wet volume before allowance (m³)","wbc-plaster-base"],["Dry material volume (m³)","wbc-plaster-dry"],["Selected cement : sand ratio","wbc-plaster-ratio-out"],["Cement required (bags)","wbc-plaster-cement"],["Whole cement bags to allow","wbc-plaster-bags-round"],["Sand required (m³)","wbc-plaster-sand"],["Sand in configured local units","wbc-plaster-sand-local"]])+'<button class="btn secondary wb-calc-save" data-result="wbc-plaster-bags-round" data-desc="Plaster cement purchase allowance" data-unit="bags">Save cement requirement</button><button class="btn secondary wb-calc-save" data-result="wbc-plaster-sand" data-desc="Plaster sand requirement" data-unit="m³">Save sand requirement</button><div class="wb-calc-assumption">Estimating assumptions: dry-volume factor 1.33 and cement bulk density 1,440 kg/m³; both are editable assumptions, not universal constants. Bag weight is editable. Water is not assigned a fixed quantity because it depends on sand moisture, cement, workability and site conditions; add water gradually to the specified workable consistency. Confirm the specified mix, substrate, thickness and workmanship requirements before use.</div>'+error("wbc-plaster-error")+'</section>'+
      '<section class="wb-calc-card"><h2>Length conversion</h2><p>Convert a measurement between common metric and imperial units.</p><div class="field"><label for="wbc-convert-value">Measurement</label><input id="wbc-convert-value" type="number" min="0" step="any" value="1"></div><div class="wb-calc-fields"><div class="field"><label for="wbc-convert-from">From</label><select id="wbc-convert-from"><option value="m">Metres (m)</option><option value="mm">Millimetres (mm)</option><option value="cm">Centimetres (cm)</option><option value="km">Kilometres (km)</option><option value="ft">Feet (ft)</option><option value="in">Inches (in)</option></select></div><div class="field"><label for="wbc-convert-to">To</label><select id="wbc-convert-to"><option value="mm">Millimetres (mm)</option><option value="m">Metres (m)</option><option value="cm">Centimetres (cm)</option><option value="km">Kilometres (km)</option><option value="ft">Feet (ft)</option><option value="in">Inches (in)</option></select></div></div>'+result("wbc-convert-out","Converted measurement")+error("wbc-convert-error")+'</section>'+
    '</div>';

  // Each calculator is presented as its own focused screen.
  const calcGrid=panel.querySelector(".wb-calc-grid");
  const calcCards=Array.from(calcGrid.querySelectorAll(":scope > .wb-calc-card"));
  const localSettings=panel.querySelector(".wb-calc-wide");
  const intro=panel.querySelector(".wb-calc-intro");
  const heading=panel.querySelector(".heading");
  const listScreen=document.createElement("section");
  listScreen.className="wb-calc-list-screen";
  listScreen.innerHTML='<div class="wb-calc-list-heading"><h2>Choose a calculation</h2><p>Open one tool at a time. Each calculator has its own inputs, results and guidance.</p></div><div class="wb-calc-tool-list"></div>';
  const detailScreen=document.createElement("section");
  detailScreen.className="wb-calc-detail-screen";
  detailScreen.hidden=true;
  detailScreen.innerHTML='<div class="wb-calc-detail-content"></div>';
  const toolList=listScreen.querySelector(".wb-calc-tool-list");
  const detailContent=detailScreen.querySelector(".wb-calc-detail-content");
  const tools=[{title:"Local construction measurements",description:"Configure your company wheelbarrow, headpan, bucket and truck capacities.",card:localSettings},{title:"Area & perimeter",description:"Calculate floor, wall, ceiling and site surface measurements.",card:calcCards[0]},{title:"Rectangular volume",description:"Calculate excavation, fill, room and rectangular volumes.",card:calcCards[1]},{title:"Concrete quantity",description:"Calculate concrete volume and estimated cement, sand and stone quantities.",card:calcCards[2]},{title:"Blockwork quantity",description:"Estimate blocks after deducting doors, windows and other openings.",card:calcCards[3]},{title:"Plaster / render quantity",description:"Calculate plaster mortar, cement bags and sand for a chosen ratio.",card:calcCards[4]},{title:"Length conversion",description:"Convert metric and imperial length measurements.",card:calcCards[5]}].filter(x=>x.card);
  function showCalculatorList(){detailScreen.hidden=true;listScreen.hidden=false;tools.forEach(x=>x.card.hidden=true);if(intro)intro.hidden=false;}
  function openCalculator(tool){if(intro)intro.hidden=true;history.pushState({winnerBuildPanel:typeof wbCurrentPanel!=="undefined"?wbCurrentPanel:"calculators",winnerBuildCalculatorDetail:true},"",location.pathname+location.search+"#calculators");listScreen.hidden=true;detailScreen.hidden=false;tools.forEach(x=>x.card.hidden=true);tool.card.hidden=false;detailContent.replaceChildren(tool.card);}
  tools.forEach((tool,index)=>{tool.card.hidden=true;const button=document.createElement("button");button.type="button";button.className="wb-calc-tool-choice";button.innerHTML='<span class="wb-calc-tool-choice-copy"><strong>'+esc(tool.title)+'</strong><small>'+esc(tool.description)+'</small></span><span aria-hidden="true">›</span>';button.addEventListener("click",()=>openCalculator(tool));toolList.appendChild(button);});
  if(heading)heading.insertAdjacentElement("afterend",listScreen);
  listScreen.insertAdjacentElement("afterend",detailScreen);
  calcGrid.hidden=true;
  if(localSettings)localSettings.hidden=true;
  window.WBCalculatorBack=function(){if(detailScreen.hidden)return false;showCalculatorList();return true;};
  showCalculatorList();

  const LOCAL_UNITS_KEY="winnerbuild_demo_local_construction_units_v1";
  function localUnitsKey(){const active=typeof company==="function"?company():null;return LOCAL_UNITS_KEY+":"+(active&&active.id?String(active.id):"default");}
  function readLocalUnits(){try{const value=JSON.parse(localStorage.getItem(localUnitsKey())||"{}");return value&&typeof value==="object"?value:{};}catch(_){return {};}}
  function loadLocalUnits(){const u=readLocalUnits();[["wheelbarrow","wbc-unit-wheelbarrow"],["headpan","wbc-unit-headpan"],["bucket","wbc-unit-bucket"],["truck","wbc-unit-truck"]].forEach(([key,id])=>{const el=document.getElementById(id);if(el&&Number(u[key])>0)el.value=String(u[key]);});}
  function localVolumeText(volumeM3){const u=readLocalUnits(),parts=[];if(Number(u.wheelbarrow)>0)parts.push(fmt(volumeM3*1000/Number(u.wheelbarrow),1)+" wheelbarrows");if(Number(u.headpan)>0)parts.push(fmt(volumeM3*1000/Number(u.headpan),1)+" headpans");if(Number(u.bucket)>0)parts.push(fmt(volumeM3*1000/Number(u.bucket),1)+" buckets");if(Number(u.truck)>0)parts.push(fmt(volumeM3/Number(u.truck),2)+" truckloads");return parts.length?parts.join(" · "):"Configure measurements above";}
  function updateLocalConcrete(sandM3,stoneM3){set("wbc-con-sand-local",localVolumeText(sandM3));set("wbc-con-stone-local",localVolumeText(stoneM3));}
  function saveLocalUnits(){const raw={wheelbarrow:num("wbc-unit-wheelbarrow"),headpan:num("wbc-unit-headpan"),bucket:num("wbc-unit-bucket"),truck:num("wbc-unit-truck")};const values={};Object.entries(raw).forEach(([key,value])=>{if(Number.isFinite(value)&&value>0)values[key]=value;});if(!Object.keys(values).length||Object.values(raw).some(v=>Number.isFinite(v)&&v<=0)){set("wbc-unit-status","Enter at least one measured positive capacity. Leave units you do not use blank.");if(window.WBFeedback)window.WBFeedback.error("Enter at least one valid measured capacity; unused units may be left blank.",{title:"Measurements not saved"});return;}try{localStorage.setItem(localUnitsKey(),JSON.stringify(values));set("wbc-unit-status","Company measurements saved on this device. Quantity equivalents now use these capacities.");calculate();if(window.WBFeedback)window.WBFeedback.success("Company-specific site measurements saved on this device.");}catch(_){set("wbc-unit-status","Could not save measurements. Check available browser storage.");if(window.WBFeedback)window.WBFeedback.error("Measurements were not saved. Check browser storage.");}}
  const set = (id,value) => { const el=document.getElementById(id); if(el) el.textContent=value; };
  const invalid = (id,message) => set(id,message||"Check the entered dimensions.");
  function positive(values){return values.every(v=>Number.isFinite(v)&&v>0);}
  function allowance(value){return Number.isFinite(value)&&value>=0&&value<=100;}
  function calculate(){
    const al=num("wbc-area-l"), aw=num("wbc-area-w");
    if(positive([al,aw])){set("wbc-area-out",fmt(al*aw)+" m²");set("wbc-perimeter-out",fmt(2*(al+aw))+" m");set("wbc-area-error","");}
    else{set("wbc-area-out","—");set("wbc-perimeter-out","—");invalid("wbc-area-error");}

    const vl=num("wbc-vol-l"),vw=num("wbc-vol-w"),vh=num("wbc-vol-h");
    if(positive([vl,vw,vh])){set("wbc-vol-out",fmt(vl*vw*vh)+" m³");set("wbc-vol-area",fmt(vl*vw)+" m²");set("wbc-vol-error","");}
    else{set("wbc-vol-out","—");set("wbc-vol-area","—");invalid("wbc-vol-error");}

    const cl=num("wbc-con-l"),cw=num("wbc-con-w"),ct=num("wbc-con-t"),cwa=num("wbc-con-waste"),cbag=num("wbc-con-bag"),cdf=num("wbc-con-dry-factor"),cc=num("wbc-con-cement-parts"),cs=num("wbc-con-sand-parts"),cst=num("wbc-con-stone-parts"),cr=document.getElementById("wbc-con-ratio").value;
    let cementParts=cc,sandParts=cs,stoneParts=cst,concreteRatio="Custom "+fmt(cc,2)+" : "+fmt(cs,2)+" : "+fmt(cst,2);
    if(cr!=="custom"){const pair=cr.split(":").map(Number);cementParts=pair[0];sandParts=pair[1];stoneParts=pair[2];concreteRatio=cr.replaceAll(":", " : ");}
    if(positive([cl,cw,ct,cbag,cdf,cementParts,sandParts,stoneParts])&&cdf<=2&&allowance(cwa)){
      const wet=cl*cw*ct*(1+cwa/100),dry=wet*cdf,total=cementParts+sandParts+stoneParts,cementVol=dry*cementParts/total,sandVol=dry*sandParts/total,stoneVol=dry*stoneParts/total,cementBags=cementVol*1440/cbag;
      set("wbc-con-out",fmt(wet)+" m³");set("wbc-con-dry",fmt(dry)+" m³");set("wbc-con-ratio-out",concreteRatio);set("wbc-con-cement",fmt(cementBags,1)+" bags");set("wbc-con-bags-round",Math.ceil(cementBags)+" bags");set("wbc-con-sand",fmt(sandVol)+" m³");set("wbc-con-stone",fmt(stoneVol)+" m³");updateLocalConcrete(sandVol,stoneVol);set("wbc-con-error","");
    }else{["wbc-con-out","wbc-con-dry","wbc-con-ratio-out","wbc-con-cement","wbc-con-bags-round","wbc-con-sand","wbc-con-stone","wbc-con-sand-local","wbc-con-stone-local"].forEach(id=>set(id,"—"));invalid("wbc-con-error","Check dimensions, ratio parts, bag weight, dry-volume factor (1–2) and wastage (0–100%).");}

    const bl=num("wbc-block-l"),bh=num("wbc-block-h"),bo=num("wbc-block-open"),bfw=num("wbc-block-face-w"),bfh=num("wbc-block-face-h"),bwa=num("wbc-block-waste");
    const gross=bl*bh,net=gross-bo,face=bfw*bfh;
    if(positive([bl,bh,bfw,bfh])&&Number.isFinite(bo)&&bo>=0&&bo<=gross&&allowance(bwa)){
      const base=net/face,total=Math.ceil(base*(1+bwa/100));
      set("wbc-block-out",total.toLocaleString("en-GM")+" blocks");set("wbc-block-area",fmt(net)+" m²");set("wbc-block-base",fmt(base,1));set("wbc-block-error","");
    }else{["wbc-block-out","wbc-block-area","wbc-block-base"].forEach(id=>set(id,"—"));invalid("wbc-block-error","Check dimensions, openings (not greater than wall area) and wastage (0–100%).");}

    const pl=num("wbc-plaster-l"),ph=num("wbc-plaster-h"),po=num("wbc-plaster-open"),pt=num("wbc-plaster-t"),pwa=num("wbc-plaster-waste"),pbag=num("wbc-plaster-bag"),pdf=num("wbc-plaster-dry-factor"),pc=num("wbc-plaster-cement-parts"),ps=num("wbc-plaster-sand-parts"),pr=document.getElementById("wbc-plaster-ratio").value,pg=pl*ph,pnet=pg-po,pbase=pnet*pt/1000;
    let cementParts=pc,sandParts=ps,ratioLabel="Custom "+fmt(pc,2)+" : "+fmt(ps,2);
    if(pr!=="custom"){const pair=pr.split(":").map(Number);cementParts=pair[0];sandParts=pair[1];ratioLabel=pr.replace(":", " : ");}
    if(positive([pl,ph,pt,pbag,pdf,cementParts,sandParts])&&pdf<=2&&Number.isFinite(po)&&po>=0&&po<=pg&&allowance(pwa)){
      const wetWithWaste=pbase*(1+pwa/100),dry=wetWithWaste*pdf,totalParts=cementParts+sandParts,cementVolume=dry*cementParts/totalParts,sandVolume=dry*sandParts/totalParts,cementBags=cementVolume*1440/pbag;
      set("wbc-plaster-out",fmt(wetWithWaste)+" m³");set("wbc-plaster-area",fmt(pnet)+" m²");set("wbc-plaster-base",fmt(pbase)+" m³");set("wbc-plaster-dry",fmt(dry)+" m³");set("wbc-plaster-ratio-out",ratioLabel);set("wbc-plaster-cement",fmt(cementBags,1)+" bags");set("wbc-plaster-bags-round",Math.ceil(cementBags)+" bags");set("wbc-plaster-sand",fmt(sandVolume)+" m³");set("wbc-plaster-sand-local",localVolumeText(sandVolume));set("wbc-plaster-error","");
    }else{["wbc-plaster-out","wbc-plaster-area","wbc-plaster-base","wbc-plaster-dry","wbc-plaster-ratio-out","wbc-plaster-cement","wbc-plaster-bags-round","wbc-plaster-sand","wbc-plaster-sand-local"].forEach(id=>set(id,"—"));invalid("wbc-plaster-error","Check dimensions, ratio parts, bag weight, dry-volume factor (1–2), openings and wastage (0–100%).");}

    const cv=num("wbc-convert-value"),from=document.getElementById("wbc-convert-from").value,to=document.getElementById("wbc-convert-to").value;
    const metres={m:1,mm:.001,cm:.01,km:1000,ft:.3048,in:.0254};
    if(Number.isFinite(cv)&&cv>=0){set("wbc-convert-out",fmt(cv*metres[from]/metres[to],4)+" "+to);set("wbc-convert-error","");}
    else{set("wbc-convert-out","—");invalid("wbc-convert-error","Enter a non-negative measurement.");}
  }
  document.getElementById("wbc-unit-save").addEventListener("click",saveLocalUnits);
  loadLocalUnits();
  panel.addEventListener("click",e=>{
    const b=e.target.closest(".wb-calc-save");if(!b)return;
    if(!b.dataset.originalLabel)b.dataset.originalLabel=b.textContent.trim();
    if(b.dataset.wbBusy==="true")return;
    const out=document.getElementById(b.dataset.result),raw=out?out.textContent:"";
    const qty=Number(raw.replace(/[^0-9,.-]/g,"").replace(/,/g,""));
    if(!Number.isFinite(qty)||qty<=0){if(window.WBFeedback)window.WBFeedback.error("Calculate a valid quantity before saving.",{title:"Nothing saved"});return;}
    const signature=[b.dataset.result,raw].join("|");
    if(b.dataset.savedValue===signature){if(window.WBFeedback)window.WBFeedback.show("This result is already in the project register. Change the inputs to create a new record.","pending","Already saved");return;}
    const token=window.WBFeedback?window.WBFeedback.begin(b,"Saving…"):null;
    if(!window.WBAddTechnicalRecord||!window.WBAddTechnicalRecord({description:b.dataset.desc,quantity:qty,unit:b.dataset.unit,sourceType:"Calculator",method:"Saved from Construction Calculator Centre. Displayed result: "+raw})){
      if(window.WBFeedback&&token)window.WBFeedback.finish(token,false,"The result was not saved. Check that a project exists and browser storage is available.",{label:"Save failed"});
      else alert("The result was not saved. Create a project and check browser storage.");
      return;
    }
    b.dataset.savedValue=signature;
    if(window.WBFeedback&&token)window.WBFeedback.finish(token,true,"Quantity added to the project register.",{label:"✓ Saved",silent:true});
    else b.textContent="✓ Saved to project register";
  });
  function resetCalculatorSaveState(){
    panel.querySelectorAll(".wb-calc-save").forEach(b=>{
      if(!b.dataset.originalLabel)b.dataset.originalLabel=b.textContent.trim();
      if(window.WBFeedback)window.WBFeedback.reset(b,b.dataset.originalLabel);
      else{b.disabled=false;b.textContent=b.dataset.originalLabel;b.classList.remove("wb-action-success","wb-action-error","wb-action-pending");}
      delete b.dataset.savedValue;
    });
  }
  panel.addEventListener("input",()=>{calculate();resetCalculatorSaveState();});
  panel.addEventListener("change",()=>{calculate();resetCalculatorSaveState();});
  calculate();
})();