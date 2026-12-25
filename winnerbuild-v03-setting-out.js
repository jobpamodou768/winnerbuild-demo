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
    const out=document.getElementById(b.dataset.result),raw=out?out.textContent:"";
    const qty=Number(raw.replace(/[^0-9,.-]/g,"").replace(/,/g,""));
    if(!Number.isFinite(qty)||qty<=0){alert("Calculate a valid result before saving.");return;}
    if(!window.WBAddTechnicalRecord||!window.WBAddTechnicalRecord({description:b.dataset.desc,quantity:qty,unit:b.dataset.unit,sourceType:"Setting-out",method:"Saved from Setting-Out Assistant. Displayed result: "+raw})){alert("Create a project and open Technical Workflow before saving this result.");return;}
    b.textContent="Saved to project register";
  });
  panel.addEventListener("input",calculate);
  panel.addEventListener("change",calculate);
  calculate();
})();