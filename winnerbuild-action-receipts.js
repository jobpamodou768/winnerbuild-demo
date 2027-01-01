/* WinnerBuild shared Action Receipts — local demonstration UI only.
   Receipts are in-memory, browser-generated demonstrations, not server records or audit evidence. */
(function(){
 "use strict";
 if(window.WBActionReceipts)return;
 const entries=[];
 const maxEntries=50;
 const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
 const labels={completed:"Completed",blocked:"Blocked",pending:"Pending",failed:"Failed"};
 const styles={completed:"success",blocked:"blocked",pending:"pending",failed:"failed"};
 const style=document.createElement("style");
 style.textContent=`
  .wb-ar-launch{border:1px solid #dbe2ea;background:#fff;color:#203d5b;border-radius:9px;padding:8px 11px;font-weight:700;font-size:12px;position:relative}
  .wb-ar-count{display:inline-grid;place-items:center;min-width:18px;height:18px;margin-left:5px;border-radius:20px;background:#edf1f5;font-size:10px}
  .wb-ar-toast{position:fixed;z-index:10020;right:16px;bottom:16px;width:min(390px,calc(100vw - 28px));background:#fff;border:1px solid #dbe2ea;border-left:5px solid #64748b;border-radius:12px;box-shadow:0 12px 38px #142b4530;padding:14px}
  .wb-ar-toast[data-outcome="completed"]{border-left-color:#16845b}.wb-ar-toast[data-outcome="blocked"]{border-left-color:#b7791f}.wb-ar-toast[data-outcome="pending"]{border-left-color:#3b6e9c}.wb-ar-toast[data-outcome="failed"]{border-left-color:#b64a4a}
  .wb-ar-kicker{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6d7b8b;font-weight:800}
  .wb-ar-toast h3{font-size:14px;margin:4px 0 7px}.wb-ar-toast p{font-size:12px;margin:5px 0;overflow-wrap:anywhere}.wb-ar-meta{font-size:10px;color:#6d7b8b;margin-top:9px}
  .wb-ar-dismiss{float:right;border:0;background:#edf1f5;border-radius:7px;padding:4px 8px}
  .wb-ar-backdrop{display:none;position:fixed;inset:0;z-index:10010;background:#0c1c2e88;justify-content:flex-end}
  .wb-ar-backdrop.open{display:flex}.wb-ar-drawer{width:min(520px,100%);height:100%;overflow:auto;background:#f4f6f9;padding:18px}
  .wb-ar-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px}.wb-ar-head h2{font-size:18px;margin:0}
  .wb-ar-note{font-size:11px;color:#735a25;background:#fff8e9;border:1px solid #f0dfb8;padding:10px;border-radius:9px;margin:10px 0 14px}
  .wb-ar-entry{background:#fff;border:1px solid #e5eaf0;border-radius:10px;padding:12px;margin:9px 0}
  .wb-ar-entry h3{font-size:13px;margin:5px 0}.wb-ar-entry p{font-size:11px;margin:5px 0;overflow-wrap:anywhere}
  .wb-ar-pill{display:inline-block;padding:3px 8px;border-radius:20px;background:#edf1f5;font-size:10px;font-weight:800}
  .wb-ar-pill.blocked{background:#fff2d8;color:#80520d}.wb-ar-pill.completed{background:#e5f4ec;color:#17633f}.wb-ar-pill.pending{background:#e8f0f8;color:#315b80}.wb-ar-pill.failed{background:#fbe9e9;color:#943b3b}
  @media(max-width:600px){.wb-ar-toast{right:10px;bottom:10px}.wb-ar-drawer{padding:13px}}
 `;
 document.head.appendChild(style);
 const launch=document.createElement("button");
 launch.type="button";launch.className="wb-ar-launch";launch.innerHTML='Action receipts <span class="wb-ar-count" id="wbArCount">0</span>';
 const topActions=document.querySelector(".top-actions");
 if(topActions)topActions.insertBefore(launch,topActions.firstChild);
 const backdrop=document.createElement("div");backdrop.className="wb-ar-backdrop";backdrop.id="wbArBackdrop";
 backdrop.innerHTML='<section class="wb-ar-drawer" role="dialog" aria-modal="true" aria-labelledby="wbArTitle"><div class="wb-ar-head"><h2 id="wbArTitle">Action receipts</h2><button type="button" class="btn secondary" id="wbArClose">Close</button></div><div class="wb-ar-note"><strong>Demonstration only.</strong> These receipts are generated in this browser session. They are not server-verified, permanently stored, or protected audit records.</div><div id="wbArList"></div></section>';
 document.body.appendChild(backdrop);
 let toastTimer=null;
 function renderList(){
  const host=document.getElementById("wbArList");
  if(!host)return;
  host.innerHTML=entries.length?entries.slice().reverse().map(r=>'<article class="wb-ar-entry"><div><span class="wb-ar-pill '+esc(r.outcome)+'">'+esc(labels[r.outcome])+'</span></div><h3>'+esc(r.action)+'</h3><p><strong>Reason / confirmation:</strong> '+esc(r.reason)+'</p><p><strong>Actual effect:</strong> '+esc(r.effect)+'</p>'+(r.nextStep?'<p><strong>Next step:</strong> '+esc(r.nextStep)+'</p>':'')+'<p class="wb-ar-meta">'+esc(r.reference)+' · '+esc(r.timestamp)+'</p></article>').join(""):'<div class="wb-ar-entry"><p>No action receipts have been generated in this browser session.</p></div>';
  const count=document.getElementById("wbArCount");if(count)count.textContent=String(entries.length);
 }
 function openHistory(){renderList();backdrop.classList.add("open");}
 function closeHistory(){backdrop.classList.remove("open");}
 launch.addEventListener("click",openHistory);
 backdrop.querySelector("#wbArClose").addEventListener("click",closeHistory);
 backdrop.addEventListener("click",event=>{if(event.target===backdrop)closeHistory();});
 document.addEventListener("keydown",event=>{if(event.key==="Escape")closeHistory();});
 function publish(input){
  if(!input||!Object.prototype.hasOwnProperty.call(labels,input.outcome)||!String(input.action||"").trim())return null;
  const now=new Date(),reference="DEMO-AR-"+now.getTime().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,6).toUpperCase();
  const receipt={reference,action:String(input.action).trim().slice(0,140),outcome:input.outcome,reason:String(input.reason||"No additional explanation supplied.").trim().slice(0,500),effect:String(input.effect||"Actual effect not independently verified in this browser demonstration.").trim().slice(0,500),nextStep:String(input.nextStep||"").trim().slice(0,300),timestamp:now.toISOString()};
  entries.push(receipt);if(entries.length>maxEntries)entries.shift();renderList();
  const prior=document.getElementById("wbArToast");if(prior)prior.remove();if(toastTimer)clearTimeout(toastTimer);
  const toast=document.createElement("section");toast.id="wbArToast";toast.className="wb-ar-toast";toast.dataset.outcome=receipt.outcome;toast.setAttribute("role","status");toast.setAttribute("aria-live","polite");
  toast.innerHTML='<button type="button" class="wb-ar-dismiss" aria-label="Dismiss receipt">×</button><div class="wb-ar-kicker">Demo action receipt · '+esc(labels[receipt.outcome])+'</div><h3>'+esc(receipt.action)+'</h3><p><strong>'+esc(receipt.reason)+'</strong></p><p>'+esc(receipt.effect)+'</p>'+(receipt.nextStep?'<p><strong>Next step:</strong> '+esc(receipt.nextStep)+'</p>':'')+'<div class="wb-ar-meta">'+esc(receipt.reference)+' · '+esc(receipt.timestamp)+'</div>';
  document.body.appendChild(toast);toast.querySelector("button").addEventListener("click",()=>toast.remove());
  toastTimer=setTimeout(()=>{if(toast.isConnected)toast.remove();},12000);
  return Object.freeze({...receipt});
 }
 window.WBActionReceipts=Object.freeze({publish,list:()=>entries.map(x=>({...x})),open:openHistory});
})();
