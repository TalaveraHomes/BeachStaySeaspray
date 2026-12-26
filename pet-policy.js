'use strict';
(function(global){
 const POLICY_HTML=`<p>Unit 202C is pet-friendly for <strong>dogs only</strong>. Strict <strong>30 lb limit per dog</strong>, and a <strong>maximum of 2 dogs</strong> per condo.</p>
<dl class="pet-policy-list">
 <dt>Pet fee</dt>
 <dd>$25 + tax per dog, per night, payable at check-in.</dd>
 <dt>Check-in and registration</dt>
 <dd>Dogs must be declared and registered at check-in. Guests must sign Seaspray's pet agreement, and vaccinations must be current. Size or pet-limit violations carry a $150 fine. Undeclared pets are grounds for immediate eviction with no refund.</dd>
 <dt>Allowed areas</dt>
 <dd>Dogs are allowed on your unit's patio or balcony and in the designated north-end grassy relief areas. Keep dogs leashed or under positive control, and clean up after them. Minimum $25 cleanup or violation fee.</dd>
 <dt>Restricted areas</dt>
 <dd>Dogs are not allowed in the courtyard, pool area, beach walkovers, south grassy area, picnic deck, or on the beach. Okaloosa County Ordinance Ch. 16-43, fines up to $500.</dd>
</dl>`;
 function fillPolicy(root){
  (root||document).querySelectorAll('[data-pet-policy-body]').forEach(el=>{
   if(!el.dataset.filled){el.innerHTML=POLICY_HTML;el.dataset.filled='1';}
  });
 }
 function modal(){return document.getElementById('pet-policy-modal');}
 function openPolicy(trigger){
  fillPolicy();
  const box=modal();
  if(!box)return;
  box._trigger=trigger||document.activeElement;
  if(box.showModal)box.showModal();
  else box.setAttribute('open','');
  box.querySelector('.pet-policy-close')?.focus({preventScroll:true});
 }
 function closePolicy(){
  const box=modal();
  if(!box)return;
  if(box.close)box.close();
  else box.removeAttribute('open');
 }
 function bindModal(){
  const box=modal();
  if(!box||box.dataset.bound)return;
  box.dataset.bound='1';
  box.querySelector('.pet-policy-close')?.addEventListener('click',closePolicy);
  box.addEventListener('click',e=>{if(e.target===box)closePolicy();});
  box.addEventListener('close',()=>{
   const trigger=box._trigger;
   if(trigger instanceof HTMLElement)trigger.focus({preventScroll:true});
   box._trigger=null;
  });
  document.querySelectorAll('[data-pet-policy]').forEach(btn=>{
   btn.addEventListener('click',()=>openPolicy(btn));
  });
 }
 function dogChoice(form){
  return form?.querySelector('input[name="bringingDog"]:checked')?.value||'';
 }
 function syncDogFields(form){
  if(!form)return;
  const yes=dogChoice(form)==='yes';
  const panel=form.querySelector('#dog-details');
  if(panel)panel.hidden=!yes;
  ['dogCount','dogWeight','dogBreed'].forEach(name=>{
   const field=form.elements[name];
   if(!field)return;
   field.required=yes;
   if(!yes)field.value='';
  });
  if(yes)fillPolicy(form);
 }
 function dogNote(payload){
  const bringing=String(payload?.bringingDog||'').toLowerCase();
  if(bringing==='yes'){
   const count=String(payload.dogCount||'').trim();
   const noun=count==='1'?'dog':'dogs';
   return 'Bringing a dog: Yes ('+count+' '+noun+', '+String(payload.dogWeight||'').trim()+', '+String(payload.dogBreed||'').trim()+')';
  }
  if(bringing==='no')return 'Bringing a dog: No';
  return '';
 }
 function withDogNotes(payload){
  const next={...payload};
  const line=dogNote(next);
  if(!line)return next;
  const notes=String(next.notes||'').trim();
  if(!notes.includes('Bringing a dog:'))next.notes=notes?notes+'\n'+line:line;
  return next;
 }
 function bindForm(form){
  if(!form||form.dataset.dogBound)return;
  form.dataset.dogBound='1';
  form.querySelectorAll('input[name="bringingDog"]').forEach(input=>{
   input.addEventListener('change',()=>syncDogFields(form));
  });
  form.addEventListener('reset',()=>setTimeout(()=>syncDogFields(form),0));
  syncDogFields(form);
 }
 function boot(){
  fillPolicy();
  bindModal();
  bindForm(document.getElementById('stay-form'));
 }
 global.BeachStayPets={POLICY_HTML,fillPolicy,openPolicy,closePolicy,syncDogFields,dogNote,withDogNotes,bindForm};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
 else boot();
})(window);
