/* WinnerBuild Precision Centre
   Offline browser-only field calculation aids. Verify all readings and tolerances independently. */
(function () {
  "use strict";
  const panel = document.getElementById("panel-precision");
  if (!panel) return;

  const style = document.createElement("style");
  style.textContent = `
    .wb-precision-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
    .wb-precision-card{background:#fff;border:1px solid var(--line);border-radius:13px;padding:16px;min-width:0}
    .wb-precision-card h2{font-size:15px;margin:0 0 5px}
    .wb-precision-card>p{font-size:11px;color:var(--muted);margin:0 0 13px}
    .wb-precision-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 10px}
    .wb-precision-fields .field{min-width:0}
    .wb-precision-fields input{min-width:0}
    .wb-precision-result{background:#f2f5f8;border-radius:9px;padding:11px;margin-top:7px}
    .wb-precision-result small{display:block;color:var(--muted);font-size:10px}
    .wb-precision-result strong{display:block;font-size:19px;margin-top:3px;overflow-wrap:anywhere}
    .wb-precision-breakdown{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:9px}
    .wb-precision-breakdown>div{background:#f7f8fa;border:1px solid var(--line);border-radius:8px;padding:9px;min-width:0}
    .wb-precision-breakdown small{display:block;color:var(--muted);font-size:10px}
    .wb-precision-breakdown strong{font-size:12px;overflow-wrap:anywhere}
    .wb-precision-note{font-size:10px;color:var(--muted);line-height:1.5;margin-top:10px}
    .wb-precision-error{color:#a34b38;font-size:11px;min-height:16px;margin-top:7px}
    @media(max-width:800px){.wb-precision-grid{grid-template-columns:1fr}}
    @media(max-width:520px){.wb-precision-fields{grid-template-columns:1fr}.wb-precision-breakdown{grid-template-columns:1fr 1fr}}
  `;
  document.head.appendChild(style);

  const num = id => {
    const el = document.getElementById(id);
    return el && el.value.trim() !== "" ? Number(el.value) : NaN;
  };
  const fmt = (v,d=3) => Number.isFinite(v)
    ? v.toLocaleString("en-GM",{minimumFractionDigits:d,maximumFractionDigits:d}) : "—";
  const set = (id,v) => { const el=document.getElementById(id); if(el) el.textContent=v; };
  const positive = values => values.every(v=>Number.isFinite(v)&&v>0);
  const finite = values => values.every(Number.isFinite);
  const field = (id,label,value,unit="m",step="0.001",min="0") =>
    '<div class="field"><label for="'+id+'">'+label+' ('+unit+')</label><input id="'+id+'" type="number" '+(min==="-"?"":'min="'+min+'" ')+'step="'+step+'" value="'+value+'" inputmode="decimal"></div>';
  const result = (id,label) =>
    '<div class="wb-precision-result"><small>'+label+'</small><strong id="'+id+'">—</strong></div>';
  const pair = items =>
    '<div class="wb-precision-breakdown">'+items.map(x=>'<div><small>'+x[0]+'</small><strong id="'+x[1]+'">—</strong></div>').join("")+'</div>';
  const error = id => '<div class="wb-precision-error" id="'+id+'" role="status" aria-live="polite"></div>';

  panel.innerHTML =
    '<div class="heading"><div><h1>Precision Centre</h1><p>Levels, gradients, angles and coordinate measurements for construction fieldwork.</p></div></div>'+
    '<div class="notice"><strong>Measurement and safety:</strong> This centre calculates from readings you enter; it does not turn a phone into a calibrated level, total station or survey instrument. Confirm the benchmark, datum, instrument setup, units, drawing revision and project tolerances. Check readings independently and have a competent person verify critical levels and setting-out before work proceeds.</div>'+
    '<div class="wb-precision-grid">'+
      '<section class="wb-precision-card"><h2>Height of instrument (HI) level calculation</h2><p>Calculate an instrument height from a known reduced level and backsight, then calculate point levels from staff readings.</p><div class="wb-precision-fields">'+field("wbp-known-rl","Known benchmark reduced level",12.500,"m","0.001","-") + field("wbp-bs","Backsight (BS)",1.325,"m") + field("wbp-reading-a","Point A staff reading",1.850,"m") + field("wbp-reading-b","Point B staff reading",2.105,"m")+'</div>'+result("wbp-hi-out","Height of instrument (HI)") + '<button class="btn secondary wb-precision-save" data-result="wbp-rl-a" data-desc="Point A reduced level" data-unit="m">Save point A level</button>' + pair([["Point A reduced level","wbp-rl-a"],["Point B reduced level","wbp-rl-b"]])+error("wbp-level-error")+'<div class="wb-precision-note">Formula: HI = known RL + BS; point RL = HI − staff reading. This is a simple single-setup calculation, not a complete level-book closure or adjustment.</div></section>'+
      '<section class="wb-precision-card"><h2>Slope and gradient</h2><p>Calculate rise/fall, gradient ratio, percentage and slope angle between two points.</p><div class="wb-precision-fields">'+field("wbp-slope-run","Horizontal distance",10,"m")+field("wbp-slope-rise","Rise / fall",0.5,"m","0.001","-")+'</div>'+result("wbp-slope-out","Gradient (1 in N)") + '<button class="btn secondary wb-precision-save" data-result="wbp-slope-length" data-desc="Calculated slope length" data-unit="m">Save slope length</button>'+pair([["Gradient percentage","wbp-slope-percent"],["Slope angle","wbp-slope-angle"],["Slope length","wbp-slope-length"]])+error("wbp-slope-error")+'<div class="wb-precision-note">Enter a negative rise for a fall. The ratio is expressed as horizontal distance per unit vertical change. Confirm whether the project specifies slope by percentage, ratio or angle.</div></section>'+
      '<section class="wb-precision-card"><h2>Right-triangle geometry</h2><p>Calculate a missing side, area and acute angle from two perpendicular sides.</p><div class="wb-precision-fields">'+field("wbp-tri-a","Side A",3,"m")+field("wbp-tri-b","Side B",4,"m")+'</div>'+result("wbp-tri-out","Hypotenuse") + '<button class="btn secondary wb-precision-save" data-result="wbp-tri-out" data-desc="Right triangle hypotenuse" data-unit="m">Save hypotenuse</button>'+pair([["Triangle area","wbp-tri-area"],["Angle opposite side A","wbp-tri-angle-a"],["Angle opposite side B","wbp-tri-angle-b"]])+error("wbp-tri-error")+'<div class="wb-precision-note">Assumes a right-angled triangle. Confirm the geometry and orientation against the approved drawing before using results on site.</div></section>'+
      '<section class="wb-precision-card"><h2>Coordinate distance and bearing</h2><p>Calculate horizontal distance and bearing from a start point to an end point using Easting and Northing changes.</p><div class="wb-precision-fields">'+field("wbp-east","Change in Easting (ΔE)",4,"m","0.001","-")+field("wbp-north","Change in Northing (ΔN)",3,"m","0.001","-")+'</div>'+result("wbp-coord-out","Horizontal distance") + '<button class="btn secondary wb-precision-save" data-result="wbp-coord-out" data-desc="Coordinate horizontal distance" data-unit="m">Save distance</button>'+pair([["Bearing from north, clockwise","wbp-bearing"],["Easting change","wbp-east-out"],["Northing change","wbp-north-out"]])+error("wbp-coord-error")+'<div class="wb-precision-note">Bearing is reported from 000° to 360°, clockwise from grid north. This is a relative calculation only; it does not establish a geodetic datum, projection, site control or true-north correction.</div></section>'+
    '</div>';

  function calculate(){
    const rl=num("wbp-known-rl"),bs=num("wbp-bs"),ra=num("wbp-reading-a"),rb=num("wbp-reading-b");
    if(finite([rl,bs,ra,rb])&&bs>=0&&ra>=0&&rb>=0){
      const hi=rl+bs;set("wbp-hi-out",fmt(hi)+" m");set("wbp-rl-a",fmt(hi-ra)+" m");set("wbp-rl-b",fmt(hi-rb)+" m");set("wbp-level-error","");
    }else{["wbp-hi-out","wbp-rl-a","wbp-rl-b"].forEach(id=>set(id,"—"));set("wbp-level-error","Enter a valid benchmark RL and non-negative staff readings.");}

    const run=num("wbp-slope-run"),rise=num("wbp-slope-rise");
    if(Number.isFinite(run)&&run>0&&Number.isFinite(rise)){
      const ratio=rise===0?"Level": "1 in "+fmt(Math.abs(run/rise),2);
      set("wbp-slope-out",ratio);set("wbp-slope-percent",fmt(rise/run*100,2)+"%");set("wbp-slope-angle",fmt(Math.atan(rise/run)*180/Math.PI,2)+"°");set("wbp-slope-length",fmt(Math.hypot(run,rise))+" m");set("wbp-slope-error","");
    }else{["wbp-slope-out","wbp-slope-percent","wbp-slope-angle","wbp-slope-length"].forEach(id=>set(id,"—"));set("wbp-slope-error","Enter a positive horizontal distance and a valid rise or fall.");}

    const a=num("wbp-tri-a"),b=num("wbp-tri-b");
    if(positive([a,b])){
      set("wbp-tri-out",fmt(Math.hypot(a,b))+" m");set("wbp-tri-area",fmt(a*b/2)+" m²");set("wbp-tri-angle-a",fmt(Math.atan(a/b)*180/Math.PI,2)+"°");set("wbp-tri-angle-b",fmt(Math.atan(b/a)*180/Math.PI,2)+"°");set("wbp-tri-error","");
    }else{["wbp-tri-out","wbp-tri-area","wbp-tri-angle-a","wbp-tri-angle-b"].forEach(id=>set(id,"—"));set("wbp-tri-error","Enter positive perpendicular side lengths.");}

    const de=num("wbp-east"),dn=num("wbp-north");
    if(finite([de,dn])&&(de!==0||dn!==0)){
      let bearing=Math.atan2(de,dn)*180/Math.PI;if(bearing<0)bearing+=360;
      set("wbp-coord-out",fmt(Math.hypot(de,dn))+" m");set("wbp-bearing",fmt(bearing,2)+"°");set("wbp-east-out",fmt(de)+" m");set("wbp-north-out",fmt(dn)+" m");set("wbp-coord-error","");
    }else{["wbp-coord-out","wbp-bearing","wbp-east-out","wbp-north-out"].forEach(id=>set(id,"—"));set("wbp-coord-error","Enter valid coordinate changes; at least one must be non-zero.");}
  }
  panel.addEventListener("click",e=>{
    const b=e.target.closest(".wb-precision-save");if(!b)return;
    if(!b.dataset.originalLabel)b.dataset.originalLabel=b.textContent.trim();
    if(b.dataset.wbBusy==="true")return;
    const out=document.getElementById(b.dataset.result),raw=out?out.textContent:"",qty=Number(raw.replace(/[^0-9,.-]/g,"").replace(/,/g,""));
    if(!Number.isFinite(qty)||qty<=0){window.WBFeedback.error("Calculate a valid result before saving.",{title:"Nothing saved"});return;}
    const signature=[b.dataset.result,raw].join("|");
    if(b.dataset.savedValue===signature){window.WBFeedback.show("This result is already in the project register. Change the inputs to create a new record.","pending","Already saved");return;}
    const token=window.WBFeedback.begin(b,"Saving…");
    if(!window.WBAddTechnicalRecord||!window.WBAddTechnicalRecord({description:b.dataset.desc,quantity:qty,unit:b.dataset.unit,sourceType:"Precision Centre",method:"Saved from Precision Centre. Displayed result: "+raw})){window.WBFeedback.finish(token,false,"The result was not saved. Check that a project exists and browser storage is available.",{label:"Save failed"});return;}
    b.dataset.savedValue=signature;window.WBFeedback.finish(token,true,"Quantity added to the project register.",{label:"✓ Saved",silent:true});
  });
  function resetPrecisionSaveState(){panel.querySelectorAll(".wb-precision-save").forEach(b=>{if(!b.dataset.originalLabel)b.dataset.originalLabel=b.textContent.trim();window.WBFeedback.reset(b,b.dataset.originalLabel);delete b.dataset.savedValue;});}
  panel.addEventListener("input",()=>{calculate();resetPrecisionSaveState();});
  panel.addEventListener("change",()=>{calculate();resetPrecisionSaveState();});
  calculate();
})();
