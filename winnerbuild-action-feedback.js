/* WinnerBuild app-wide action feedback. Local-demo confirmations only; never an authoritative audit receipt. */
(function(){
"use strict";
if(window.WBFeedback)return;
let host=null,sequence=0;
function ensureHost(){
 if(host&&host.isConnected)return host;
 host=document.getElementById("wbFeedbackHost");
 if(!host){host=document.createElement("div");host.id="wbFeedbackHost";host.className="wb-feedback-host";host.setAttribute("aria-live","polite");host.setAttribute("aria-atomic","false");document.body.appendChild(host);}
 return host;
}
function show(message,kind="success",title){
 const node=document.createElement("div"),symbol=kind==="error"?"!":kind==="pending"?"…":"✓";
 node.className="wb-feedback wb-feedback-"+kind;node.setAttribute("role",kind==="error"?"alert":"status");
 const mark=document.createElement("span");mark.className="wb-feedback-mark";mark.setAttribute("aria-hidden","true");mark.textContent=symbol;
 const copy=document.createElement("div");copy.className="wb-feedback-copy";
 const strong=document.createElement("strong");strong.textContent=title||(kind==="error"?"Action not completed":kind==="pending"?"Working":"Action completed");
 const detail=document.createElement("span");detail.textContent=String(message||"");
 copy.append(strong,detail);node.append(mark,copy);ensureHost().appendChild(node);
 const id=++sequence;node.dataset.feedbackId=String(id);
 if(kind!=="pending")window.setTimeout(()=>{if(node.isConnected)node.remove();},6500);
 return node;
}
function setButton(button,state,label){
 if(!button)return;
 button.classList.remove("wb-action-success","wb-action-error","wb-action-pending");
 if(state)button.classList.add("wb-action-"+state);
 if(label)button.textContent=label;
 button.setAttribute("aria-live","polite");
}
function begin(button,label){
 if(button&&button.dataset.wbBusy==="true")return null;
 if(button){button.dataset.wbBusy="true";button.disabled=true;setButton(button,"pending",label||"Working…");}
 return {button,started:true};
}
function finish(token,ok,message,options={}){
 if(token&&token.button){const b=token.button;delete b.dataset.wbBusy;b.disabled=false;setButton(b,ok?"success":"error",options.label||(ok?"Saved":"Try again"));}
 return options.silent?null:show(message,ok?"success":"error",options.title);
}
function reset(button,label){
 if(!button)return;delete button.dataset.wbBusy;button.disabled=false;
 button.classList.remove("wb-action-success","wb-action-error","wb-action-pending");
 if(label)button.textContent=label;
}
async function run(button,work,options={}){
 const token=begin(button,options.pendingLabel);if(button&&!token)return false;
 try{const result=await work();if(result===false)throw new Error(options.failureMessage||"The change was not saved.");finish(token,true,options.successMessage||"Changes saved on this device.",options);return true;}
 catch(error){finish(token,false,error&&error.message?error.message:(options.failureMessage||"Please try again."),options);return false;}
}
const style=document.createElement("style");style.textContent=`
.wb-feedback-host{position:fixed;right:16px;bottom:16px;z-index:10000;display:grid;gap:9px;width:min(390px,calc(100vw - 28px));pointer-events:none}
.wb-feedback{display:flex;align-items:flex-start;gap:11px;padding:13px 15px;border:1px solid #cfe5d9;border-left:5px solid #16845b;border-radius:11px;background:#fff;color:#172536;box-shadow:0 10px 30px #142b4526;animation:wbFeedbackIn .18s ease-out}
.wb-feedback-error{border-color:#f0cccc;border-left-color:#b64a4a}.wb-feedback-pending{border-color:#d8e2ec;border-left-color:#52718f}
.wb-feedback-mark{width:25px;height:25px;flex:none;display:grid;place-items:center;border-radius:50%;background:#e7f4ed;color:#16845b;font-weight:900}
.wb-feedback-error .wb-feedback-mark{background:#faeaea;color:#b64a4a}.wb-feedback-pending .wb-feedback-mark{background:#edf2f7;color:#52718f}
.wb-feedback-copy{display:grid;gap:2px;min-width:0}.wb-feedback-copy strong{font-size:12px}.wb-feedback-copy span{font-size:12px;line-height:1.4;overflow-wrap:anywhere}
.wb-action-success{background:#e5f4eb!important;color:#126b49!important;border:1px solid #9ccfb1!important}
.wb-action-error{background:#faeaea!important;color:#9f3434!important;border:1px solid #e7b2b2!important}
.wb-action-pending{opacity:.75;cursor:wait!important}
@keyframes wbFeedbackIn{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}
@media(max-width:520px){.wb-feedback-host{right:10px;bottom:10px;width:calc(100vw - 20px)}}
@media(prefers-reduced-motion:reduce){.wb-feedback{animation:none}}
`;document.head.appendChild(style);
window.WBFeedback={show,success:(message,options={})=>show(message,"success",options.title),error:(message,options={})=>show(message,"error",options.title),pending:(message)=>show(message,"pending"),begin,finish,reset,run};
})();