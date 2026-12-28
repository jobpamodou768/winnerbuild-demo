/* WinnerBuild v0.3 — Client and Contract Management
   Browser-local demonstration only. Do not store real personal or confidential records. */
(function () {
  "use strict";
  const panel=document.getElementById("panel-clients");
  if(!panel)return;
  const style=document.createElement("style");
  style.textContent=".cc-tabs{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 13px}.cc-tabs button{border:1px solid var(--line);background:#fff;border-radius:8px;padding:9px 13px;color:var(--ink);font:inherit;font-size:12px}.cc-tabs button.active{background:#142b45;color:#fff;border-color:#142b45}.cc-layout{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(230px,.75fr);gap:14px}.cc-record{border:1px solid var(--line);border-radius:10px;padding:12px;margin:9px 0;background:#fff}.cc-record h3{font-size:13px;margin:0 0 4px}.cc-record p{font-size:11px;color:var(--muted);margin:3px 0}.cc-record-head,.cc-record-foot{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.cc-record-foot{margin-top:10px;align-items:center}.cc-actions{display:flex;gap:6px;flex-wrap:wrap}.cc-actions button{font-size:11px;padding:7px 9px}.cc-status{display:inline-block;border-radius:20px;padding:4px 8px;background:#fff4df;color:#916313;font-size:10px;font-weight:700;white-space:nowrap}.cc-status.good{background:#e8f3ed;color:#276343}.cc-status.neutral{background:#eaf0f8;color:#3b5e83}.cc-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px}.cc-form .field.full{grid-column:1/-1}.cc-note{font-size:11px;color:var(--muted);line-height:1.5}.cc-empty{padding:22px;text-align:center;color:var(--muted);font-size:12px}.cc-metric{display:flex;justify-content:space-between;gap:10px;font-size:12px;margin:9px 0}.cc-check{display:flex;gap:9px;align-items:flex-start;font-size:12px;margin:10px 0}.cc-check input{margin-top:3px}.cc-detail{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0}.cc-detail>div{padding:10px;background:#f5f7fa;border-radius:8px;min-width:0}.cc-detail small{display:block;color:var(--muted);font-size:10px}.cc-detail strong{font-size:12px;overflow-wrap:anywhere}.cc-pre{white-space:pre-wrap;overflow-wrap:anywhere}.cc-filter{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}.cc-filter input,.cc-filter select{max-width:100%}@media(max-width:800px){.cc-layout{grid-template-columns:1fr}}@media(max-width:650px){.cc-form-grid{grid-template-columns:1fr}.cc-form .field.full{grid-column:auto}.cc-record-head,.cc-record-foot{align-items:flex-start;flex-direction:column}.cc-detail{grid-template-columns:1fr 1fr}}@media print{body *{visibility:hidden!important}#ccPrint,#ccPrint *{visibility:visible!important}#ccPrint{position:absolute;left:0;top:0;width:100%;padding:20px;background:#fff;color:#111}}";
  document.head.appendChild(style);
  const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const n=v=>Number.isFinite(Number(v))?Number(v):0;
  const fmt=v=>"GMD "+n(v).toLocaleString("en-GM",{minimumFractionDigits:2,maximumFractionDigits:2});
  const data=()=>{const c=company();if(!Array.isArray(c.clients))c.clients=[];if(!Array.isArray(c.contracts))c.contracts=[];return c;};
  const clients=()=>data().clients, contracts=()=>data().contracts;
  const id=()=> "cc-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,6);
  const getClient=x=>{const rows=clients().filter(c=>String(c.id)===String(x));return rows.length===1?rows[0]:null;};
  const getContract=x=>{const rows=contracts().filter(c=>String(c.id)===String(x));return rows.length===1?rows[0]:null;};
  const projects=()=>company().projects||[];
  const projectName=x=>projects().find(p=>String(p.id)===String(x))?.name||"Project not linked";
  const clientName=x=>getClient(x)?.name||"Client record unavailable";
  const statusClass=s=>s==="Signed"||s==="Completed"?"good":s==="Under review"||s==="Draft"?"neutral":"";
  let activeTab="clients";

  function summary(){
    const signed=contracts().filter(c=>c.status==="Signed").length;
    const value=contracts().filter(c=>c.status==="Signed"||c.status==="Completed").reduce((s,c)=>s+n(c.value),0);
    document.getElementById("ccSummary").innerHTML="<div class='metric-top'><span>Client records</span><span class='metric-icon'>♙</span></div><div class='metric-value'>"+clients().length+"</div><div class='metric-note'>Saved in this browser workspace</div><hr style='border:0;border-top:1px solid var(--line);margin:13px 0'><div class='cc-metric'><span>Contracts recorded</span><strong>"+contracts().length+"</strong></div><div class='cc-metric'><span>Signed / completed</span><strong>"+signed+"</strong></div><div class='cc-metric'><span>Value of signed / completed</span><strong>"+fmt(value)+"</strong></div><p class='cc-note'>Contract values are manually entered records, not verified revenue or proof of payment.</p>";
  }
  function renderClients(){
    const q=(document.getElementById("ccSearch")?.value||"").toLowerCase();
    const rows=clients().filter(c=>[c.name,c.type,c.contact,c.location,c.email,c.phone].join(" ").toLowerCase().includes(q));
    document.getElementById("ccList").innerHTML=rows.map(c=>"<article class='cc-record'><div class='cc-record-head'><div><h3>"+esc(c.name)+"</h3><p>"+esc(c.type)+" · "+esc(c.location||"Location not recorded")+"</p><p>"+(c.contact?"Contact: "+esc(c.contact):"No contact person recorded")+"</p></div><span class='cc-status "+(c.permission?"good":"")+"'>"+(c.permission?"Contact permission recorded":"Permission not recorded")+"</span></div><div class='cc-record-foot'><span class='cc-note'>"+esc(c.email||"No email")+" · "+esc(c.phone||"No phone")+"</span><div class='cc-actions'><button class='btn secondary' data-cc='client-view' data-id='"+esc(c.id)+"'>View</button><button class='btn secondary' data-cc='client-edit' data-id='"+esc(c.id)+"'>Edit</button><button class='est-remove' data-cc='client-delete' data-id='"+esc(c.id)+"'>Delete</button></div></div></article>").join("")||"<div class='cc-empty'>No client records found. Add a client to get started.</div>";
  }
  function renderContracts(){
    const q=(document.getElementById("ccContractSearch")?.value||"").toLowerCase();
    const rows=contracts().filter(c=>[c.title,clientName(c.clientId),c.status,c.projectName].join(" ").toLowerCase().includes(q)).slice().sort((a,b)=>(b.updated||"").localeCompare(a.updated||""));
    document.getElementById("ccContractList").innerHTML=rows.map(c=>"<article class='cc-record'><div class='cc-record-head'><div><h3>"+esc(c.title)+"</h3><p>"+esc(clientName(c.clientId))+(c.projectId?" · "+esc(projectName(c.projectId)):"")+"</p></div><span class='cc-status "+statusClass(c.status)+"'>"+esc(c.status)+"</span></div><div class='cc-record-foot'><div><strong>"+fmt(c.value)+"</strong><p>"+esc(c.start||"Start not set")+" – "+esc(c.end||"End not set")+"</p></div><div class='cc-actions'><button class='btn secondary' data-cc='contract-view' data-id='"+esc(c.id)+"'>View</button><button class='btn secondary' data-cc='contract-edit' data-id='"+esc(c.id)+"'>Edit</button><button class='est-remove' data-cc='contract-delete' data-id='"+esc(c.id)+"'>Delete</button></div></div></article>").join("")||"<div class='cc-empty'>No contract records found. Create a draft contract summary.</div>";
  }
  function render(){
    data();
    document.getElementById("ccClientsPane").hidden=activeTab!=="clients";
    document.getElementById("ccContractsPane").hidden=activeTab!=="contracts";
    document.querySelectorAll("[data-cc-tab]").forEach(b=>b.classList.toggle("active",b.dataset.ccTab===activeTab));
    renderClients();renderContracts();summary();
  }
  function clientEditor(c){
    c=c||{id:"",name:"",type:"Individual",contact:"",phone:"",email:"",location:"",notes:"",permission:false};
    document.getElementById("ccEditor").innerHTML="<div class='card'><div class='section-row'><h2>"+(c.id?"Edit client":"New client")+"</h2></div><form id='ccClientForm' class='cc-form' data-id='"+esc(c.id)+"' novalidate><div class='cc-form-grid'><div class='field'><label for='ccName'>Client / organisation name *</label><input id='ccName' maxlength='120' required value='"+esc(c.name)+"' placeholder='Name or business'></div><div class='field'><label for='ccType'>Client type</label><select id='ccType'>"+["Individual","Business","Institution","NGO","Public body","Other"].map(x=>"<option "+(c.type===x?"selected":"")+">"+x+"</option>").join("")+"</select></div><div class='field'><label for='ccContact'>Contact person</label><input id='ccContact' maxlength='100' value='"+esc(c.contact)+"' placeholder='Optional'></div><div class='field'><label for='ccPhone'>Telephone</label><input id='ccPhone' type='tel' maxlength='35' value='"+esc(c.phone)+"' placeholder='Optional'></div><div class='field'><label for='ccEmail'>Email</label><input id='ccEmail' type='email' maxlength='150' value='"+esc(c.email)+"' placeholder='Optional'></div><div class='field'><label for='ccLocation'>Town / location</label><input id='ccLocation' maxlength='120' value='"+esc(c.location)+"' placeholder='Optional'></div><div class='field full'><label for='ccNotes'>Business notes (avoid sensitive information)</label><textarea id='ccNotes' maxlength='1000' placeholder='Only information needed to manage the business relationship'>"+esc(c.notes)+"</textarea></div></div><label class='cc-check'><input id='ccPermission' type='checkbox' "+(c.permission?"checked":"")+"><span>I have permission or another valid lawful basis to store these contact details and use them for the stated business relationship. *</span></label><p class='cc-note'>Record only necessary business contact information. This checkbox is an internal record, not a substitute for a lawful basis, privacy notice or any required consent.</p><div class='form-actions'><button type='button' class='btn secondary' data-cc='cancel-edit'>Cancel</button><button class='btn primary' type='submit'>Save client</button></div><p id='ccClientError' class='cc-note' role='status' aria-live='polite'></p></form></div>";
    document.getElementById("ccEditor").scrollIntoView({behavior:"smooth",block:"start"});
  }
  function contractEditor(c){
    c=c||{id:"",title:"",clientId:"",projectId:"",scope:"",value:0,start:"",end:"",status:"Draft",terms:""};
    const clientOptions=clients().map(x=>"<option value='"+esc(x.id)+"' "+(c.clientId===x.id?"selected":"")+">"+esc(x.name)+"</option>").join("");
    const projectOptions=projects().map(x=>"<option value='"+esc(x.id)+"' "+(c.projectId===x.id?"selected":"")+">"+esc(x.name)+"</option>").join("");
    document.getElementById("ccEditor").innerHTML="<div class='card'><div class='section-row'><h2>"+(c.id?"Edit contract record":"New contract record")+"</h2></div><form id='ccContractForm' class='cc-form' data-id='"+esc(c.id)+"' novalidate><div class='cc-form-grid'><div class='field full'><label for='ccCTitle'>Contract / agreement title *</label><input id='ccCTitle' required maxlength='140' value='"+esc(c.title)+"' placeholder='e.g. Bungalow construction agreement'></div><div class='field'><label for='ccCClient'>Client *</label><select id='ccCClient' required><option value=''>Choose a saved client</option>"+clientOptions+"</select></div><div class='field'><label for='ccCProject'>Related project (optional)</label><select id='ccCProject'><option value=''>No project linked</option>"+projectOptions+"</select></div><div class='field'><label for='ccCValue'>Agreed / proposed value (GMD)</label><input id='ccCValue' type='number' min='0' step='0.01' value='"+esc(c.value||0)+"'></div><div class='field'><label for='ccCStatus'>Record status</label><select id='ccCStatus'>"+["Draft","Under review","Signed","Active","Completed","Terminated"].map(x=>"<option "+(c.status===x?"selected":"")+">"+x+"</option>").join("")+"</select></div><div class='field'><label for='ccCStart'>Start date</label><input id='ccCStart' type='date' value='"+esc(c.start)+"'></div><div class='field'><label for='ccCEnd'>End / completion date</label><input id='ccCEnd' type='date' value='"+esc(c.end)+"'></div><div class='field full'><label for='ccCScope'>Scope and deliverables</label><textarea id='ccCScope' maxlength='3000' placeholder='Describe the agreed work, deliverables and responsibilities'>"+esc(c.scope)+"</textarea></div><div class='field full'><label for='ccCTerms'>Key terms / notes</label><textarea id='ccCTerms' maxlength='2000' placeholder='Payment schedule, variation process, exclusions and other agreed points'>"+esc(c.terms)+"</textarea></div></div><p class='cc-note'>This records contract information only. It does not generate a legally reviewed agreement, authenticate signatures, verify payment or establish enforceability. Have actual agreements reviewed and signed appropriately.</p><div class='form-actions'><button type='button' class='btn secondary' data-cc='cancel-edit'>Cancel</button><button class='btn primary' type='submit'>Save contract record</button></div><p id='ccContractError' class='cc-note' role='status' aria-live='polite'></p></form></div>";
    document.getElementById("ccEditor").scrollIntoView({behavior:"smooth",block:"start"});
  }
  function viewClient(c){
    document.getElementById("ccDetail").innerHTML="<div class='card'><div class='section-row'><h2>"+esc(c.name)+"</h2><span class='cc-status neutral'>"+esc(c.type)+"</span></div><div class='cc-detail'><div><small>Contact person</small><strong>"+esc(c.contact||"Not recorded")+"</strong></div><div><small>Telephone</small><strong>"+esc(c.phone||"Not recorded")+"</strong></div><div><small>Email</small><strong>"+esc(c.email||"Not recorded")+"</strong></div><div><small>Location</small><strong>"+esc(c.location||"Not recorded")+"</strong></div></div><h3>Business notes</h3><p class='cc-note cc-pre'>"+esc(c.notes||"No notes.")+"</p><p class='cc-note'>Contact permission / lawful-basis confirmation recorded: "+(c.permission?"Yes":"No")+". This record does not replace privacy compliance.</p><div class='cc-actions'><button class='btn secondary' data-cc='client-edit' data-id='"+esc(c.id)+"'>Edit</button><button class='btn secondary' data-cc='client-contract' data-id='"+esc(c.id)+"'>Create contract</button></div></div>";
    document.getElementById("ccDetail").scrollIntoView({behavior:"smooth",block:"start"});
  }
  function viewContract(c){
    document.getElementById("ccDetail").innerHTML="<div class='card' id='ccPrint'><div style='font-weight:800;color:#142b45;font-size:20px'>WinnerBuild</div><p class='cc-note'>Contract record summary · Not a legal contract</p><h2>"+esc(c.title)+"</h2><div class='cc-detail'><div><small>Client</small><strong>"+esc(clientName(c.clientId))+"</strong></div><div><small>Related project</small><strong>"+esc(c.projectId?projectName(c.projectId):"Not linked")+"</strong></div><div><small>Proposed / recorded value</small><strong>"+fmt(c.value)+"</strong></div><div><small>Status</small><strong>"+esc(c.status)+"</strong></div><div><small>Start date</small><strong>"+esc(c.start||"Not set")+"</strong></div><div><small>End date</small><strong>"+esc(c.end||"Not set")+"</strong></div></div><h3>Scope and deliverables</h3><p class='cc-note cc-pre'>"+esc(c.scope||"Not recorded.")+"</p><h3>Key terms / notes</h3><p class='cc-note cc-pre'>"+esc(c.terms||"Not recorded.")+"</p><p class='cc-note' style='border-top:1px solid #e5eaf0;padding-top:12px'>This is an internal record summary, not a legal agreement, proof of signature or proof of payment. Obtain appropriate legal review and executed contract documents before relying on contractual rights or obligations.</p></div><div class='cc-actions' style='margin-top:10px'><button class='btn secondary' data-cc='contract-edit' data-id='"+esc(c.id)+"'>Edit</button><button class='btn secondary' data-cc='print'>Print / save PDF</button></div>";
    document.getElementById("ccDetail").scrollIntoView({behavior:"smooth",block:"start"});
  }
  function action(b){
    const a=b.dataset.cc,x=b.dataset.id;
    if(a==="tab"){activeTab=b.dataset.ccTab;document.getElementById("ccEditor").innerHTML="";document.getElementById("ccDetail").innerHTML="";render();}
    if(a==="client-new")clientEditor(null);
    if(a==="contract-new"){if(!clients().length){alert("Add a client record first.");activeTab="clients";render();clientEditor(null);return;}activeTab="contracts";render();contractEditor(null);}
    if(a==="client-view"){const c=getClient(x);if(c)viewClient(c);}
    if(a==="client-edit"){const c=getClient(x);if(c)clientEditor(JSON.parse(JSON.stringify(c)));}
    if(a==="client-contract"){const c=getClient(x);if(c){activeTab="contracts";render();contractEditor({clientId:c.id,title:"",projectId:"",scope:"",value:0,start:"",end:"",status:"Draft",terms:""});}}
    if(a==="client-delete"){const c=getClient(x);if(!c)return;if(contracts().some(k=>k.clientId===x)){alert("This client is linked to a contract record. Remove or reassign those contract records first.");return;}if(confirm("Delete client record '"+c.name+"'?")){const i=clients().findIndex(k=>k.id===x);if(i>=0)clients().splice(i,1);save();render();document.getElementById("ccDetail").innerHTML="";}}
    if(a==="contract-view"){const c=getContract(x);if(c)viewContract(c);}
    if(a==="contract-edit"){const c=getContract(x);if(c)contractEditor(JSON.parse(JSON.stringify(c)));}
    if(a==="contract-delete"){const c=getContract(x);if(c&&confirm("Delete contract record '"+c.title+"'?")){const i=contracts().findIndex(k=>k.id===x);if(i>=0)contracts().splice(i,1);save();render();document.getElementById("ccDetail").innerHTML="";}}
    if(a==="cancel-edit"){document.getElementById("ccEditor").innerHTML="";}
    if(a==="print"){if(document.getElementById("ccPrint"))window.print();}
  }
  panel.innerHTML="<div class='heading'><div><h1>Clients & Contracts</h1><p>Manage business relationships, project links and agreement records.</p></div><button class='btn primary' data-cc='client-new'>＋ Add client</button></div><div class='notice'><strong>Demonstration module:</strong> Records are stored only in this browser. Do not enter real personal, confidential or financial information. Cloud authentication, secure storage, backups and company access controls are not yet connected.</div><div class='cc-layout'><div><div class='cc-tabs'><button class='active' data-cc='tab' data-cc-tab='clients'>Clients</button><button data-cc='tab' data-cc-tab='contracts'>Contracts</button></div><section id='ccClientsPane'><div class='card'><div class='toolbar'><input class='search' id='ccSearch' placeholder='Search client records…' aria-label='Search clients'></div><div id='ccList'></div></div></section><section id='ccContractsPane' hidden><div class='card'><div class='toolbar'><input class='search' id='ccContractSearch' placeholder='Search contract records…' aria-label='Search contracts'><button class='btn primary' data-cc='contract-new'>＋ New contract</button></div><div id='ccContractList'></div></div></section></div><div class='card' id='ccSummary'></div></div><div id='ccEditor' style='margin-top:14px'></div><div id='ccDetail' style='margin-top:14px'></div>";
  panel.addEventListener("click",e=>{const b=e.target.closest("[data-cc]");if(b)action(b);});
  panel.addEventListener("input",e=>{if(e.target.id==="ccSearch")renderClients();if(e.target.id==="ccContractSearch")renderContracts();});
  panel.addEventListener("submit",e=>{
    if(e.target.id==="ccClientForm"){
      e.preventDefault();const v=id=>document.getElementById(id).value.trim();
      const d={name:v("ccName"),type:document.getElementById("ccType").value,contact:v("ccContact"),phone:v("ccPhone"),email:v("ccEmail"),location:v("ccLocation"),notes:v("ccNotes"),permission:document.getElementById("ccPermission").checked};
      const msg=document.getElementById("ccClientError");
      if(!d.name){msg.textContent="Enter a client or organisation name.";return;}
      if(!d.permission){msg.textContent="Confirm that you have permission or another valid lawful basis before storing contact details.";return;}
      const old=e.target.dataset.id?getClient(e.target.dataset.id):null,now=new Date().toISOString();
      if(old)Object.assign(old,d,{updated:now});else clients().push(Object.assign({id:id(),created:now,updated:now},d));
      save();document.getElementById("ccEditor").innerHTML="";render();return;
    }
    if(e.target.id==="ccContractForm"){
      e.preventDefault();const v=id=>document.getElementById(id).value.trim();
      const d={title:v("ccCTitle"),clientId:v("ccCClient"),projectId:v("ccCProject"),value:n(v("ccCValue")),status:document.getElementById("ccCStatus").value,start:v("ccCStart"),end:v("ccCEnd"),scope:v("ccCScope"),terms:v("ccCTerms")};
      const msg=document.getElementById("ccContractError");
      if(!d.title||!getClient(d.clientId)){msg.textContent="Enter a title and choose a saved client.";return;}
      if(d.value<0){msg.textContent="Contract value cannot be negative.";return;}
      if(d.start&&d.end&&d.end<d.start){msg.textContent="End date cannot be earlier than start date.";return;}
      const p=projects().find(x=>String(x.id)===d.projectId);d.projectName=p?p.name:"";
      const old=e.target.dataset.id?getContract(e.target.dataset.id):null,now=new Date().toISOString();
      if(old)Object.assign(old,d,{updated:now});else contracts().push(Object.assign({id:id(),created:now,updated:now},d));
      save();document.getElementById("ccEditor").innerHTML="";activeTab="contracts";render();
    }
  });
  const oldShow=window.showPanel;
  window.showPanel=function(name){oldShow(name);if(name==="clients")render();};
  const oldRender=window.render;
  window.render=function(){oldRender();render();};
  render();
})();