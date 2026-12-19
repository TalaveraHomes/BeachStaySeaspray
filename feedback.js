'use strict';
const feedbackForm=document.querySelector('#stay-feedback');
const feedbackStatus=document.querySelector('#feedback-status');
feedbackForm.addEventListener('submit',async e=>{
 e.preventDefault();const b=feedbackForm.querySelector('button');b.disabled=true;feedbackStatus.textContent='Sending…';feedbackStatus.removeAttribute('data-error');
 try{
  const r=await fetch(feedbackForm.action,{method:'POST',body:new FormData(feedbackForm)});
  const d=await r.json().catch(()=>null);
  if(!r.ok||d?.ok!==true)throw Error(d?.error||'Couldn’t send. Please try again.');
  feedbackForm.reset();feedbackStatus.textContent='Thanks. Your private feedback was saved for the hosts.';
 }catch(err){feedbackStatus.setAttribute('data-error','');feedbackStatus.textContent=err.message||'Couldn’t send. Please try again.';}
 finally{b.disabled=false;}
});
