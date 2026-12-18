'use strict';
const conf = window.GUEST_CONFIG || {};
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastTimeout;
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>t.classList.remove('show'),2400)}
function paragraphs(arr){return (Array.isArray(arr)?arr:[arr]).filter(Boolean).map(s=>`<p>${esc(s)}</p>`).join('')}
function urlSafe(u){try {const x=new URL(u);return ['https:','http:','mailto:'].includes(x.protocol)?x.href:null}catch{return null}}
$('#year').textContent=new Date().getFullYear();
$('#wifi-name').textContent=conf.wifiName||'See arrival instructions';
$('#wifi-password').textContent=conf.wifiPassword||'See arrival instructions';
$$('.mini-copy').forEach(b=>{const type=b.dataset.copy;const value=type==='wifi'?conf.wifiName:conf.wifiPassword;b.disabled=!value;b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(value);toast(type==='wifi'?'Network name copied':'Wi-Fi password copied')}catch{toast('Select the text to copy')}})});
$('#checkout-time').textContent=conf.checkoutTime||'See your reservation details';
$('#checkout-checklist').innerHTML=(conf.checkoutChecklist||[]).map((s,i)=>`<label class="check-row"><input type="checkbox" aria-label="Checklist item ${i+1}"><span>${esc(s)}</span></label>`).join('');
$$('.rich-tutorial').forEach(e=>{e.innerHTML=paragraphs(conf[e.dataset.config]||['Details coming soon. Please use the information provided at check-in.'])});
if(urlSafe(conf.tvVideoUrl)){$('#tv-video').href=urlSafe(conf.tvVideoUrl);$('#tv-video-wrap').hidden=false}
if(conf.hostEmail && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(conf.hostEmail)){$('#host-contact').href='mailto:'+encodeURIComponent(conf.hostEmail)+'?subject=Seaspray%20202C%20Guest%20Question';$('#host-contact').hidden=false}
if(urlSafe(conf.bookingUrl)){$('#book-again').href=urlSafe(conf.bookingUrl)}
const reviewLinks=(conf.reviews||[]).filter(x=>urlSafe(x.url));
if(reviewLinks.length)$('#review-buttons').innerHTML=reviewLinks.map(x=>`<a class="review-link" href="${esc(urlSafe(x.url))}" target="_blank" rel="noopener noreferrer">${esc(x.label)} ↗</a>`).join('');
const offerLinks=(conf.offers||[]).filter(x=>urlSafe(x.url));
if(offerLinks.length)$('#offer-items').innerHTML=offerLinks.map(x=>`<a class="offer-link" target="_blank" rel="noopener noreferrer" href="${esc(urlSafe(x.url))}">${esc(x.title)} — ${esc(x.detail||'View details')} ↗</a>`).join('');
$$('.help-toggle').forEach(button=>button.addEventListener('click',()=>{const expanded=button.getAttribute('aria-expanded')==='true';button.setAttribute('aria-expanded',String(!expanded));document.getElementById(button.getAttribute('aria-controls')).hidden=expanded}));
$$('.quick-card').forEach(card=>card.addEventListener('click',()=>{const id=card.getAttribute('href').slice(1);openTopic(id)}));
function openTopic(id){const item=document.getElementById(id);if(!item)return;const toggle=item.querySelector('.help-toggle');if(toggle){toggle.setAttribute('aria-expanded','true');document.getElementById(toggle.getAttribute('aria-controls')).hidden=false}}
if(location.hash)openTopic(location.hash.slice(1));
window.addEventListener('hashchange',()=>openTopic(location.hash.slice(1)));
const search=$('#help-search');const clear=$('#clear-search');
function filterCards(){const q=search.value.trim().toLowerCase();clear.hidden=!q;let visible=0;$$('.quick-card').forEach(c=>{const found=(c.textContent+' '+c.dataset.search).toLowerCase().includes(q);c.hidden=!found;if(found)visible++});$('#search-empty').hidden=visible>0}
search.addEventListener('input',filterCards);clear.addEventListener('click',()=>{search.value='';filterCards();search.focus()});
