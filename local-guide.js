const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
function safeUrl(s){try{const u=new URL(s,location.origin);return ['http:','https:'].includes(u.protocol)||(/^tel:\+?[\d]+$/.test(s))?u.href:null;}catch{return null;}}
function link(label,url){const a=el('a','',label),u=safeUrl(url);if(!u)return a;a.href=u;if(!u.startsWith(location.origin+'/')&&!u.startsWith('tel:')){a.target='_blank';a.rel='noopener noreferrer';}return a;}
const maps=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q+' Emerald Coast Florida');
let tab='dining',rows=[],mode='curated',searchSeq=0,month='',events=[],selected='',eventSeq=0,eventNote='';
const chips={dining:['Breakfast','Pizza','Oysters','BBQ','Ice cream','Chicken parm','Seafood'],activities:['Family','Rainy day','Beach','Fishing','Shopping','Waterfront']};
function activate(next){
 tab=next;document.querySelectorAll('[data-tab]').forEach(b=>{if(b.dataset.tab===next)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
 $('search-panel').hidden=next==='events';$('events-panel').hidden=next!=='events';
 if(next==='events'){if(!month)setMonthNow();loadEvents();return;}
 $('section-label').textContent=next==='dining'?'Dining discovery':'Activity discovery';
 $('search-title').textContent=next==='dining'?'What are you craving?':'What would you like to do?';
 $('query').placeholder=next==='dining'?'Try breakfast, oysters, chicken parm…':'Try dolphins, fishing, rainy day…';
 $('query').value='';$('area').value='all';$('sort').value='relevance';makeChips();search();
}
function makeChips(){
 $('chips').replaceChildren();
 for(const q of chips[tab]){const b=el('button','chip',q);b.type='button';b.onclick=()=>{$('query').value=q;search();};$('chips').append(b);}
}
async function search(){
 if(tab==='events')return;
 const n=++searchSeq,q=$('query').value.trim(),area=$('area').value,kind=tab;
 $('search-status').textContent='Searching…';$('search-fallback').replaceChildren();
 try{
  const r=await fetch('/api/local-search?'+new URLSearchParams({q,area,kind}));
  if(!r.ok)throw Error('Search unavailable');const d=await r.json();if(n!==searchSeq)return;
  rows=d.results||[];mode=d.mode;renderResults(d.message);
 }catch{if(n!==searchSeq)return;rows=[];mode='error';renderResults('Search is temporarily unavailable.');}
}
function renderResults(message){
 const q=$('query').value.trim(),sort=$('sort').value;
 let a=[...rows];if(sort==='name')a.sort((x,y)=>x.name.localeCompare(y.name));
 if(sort==='rating')a.sort((x,y)=>(y.rating??-1)-(x.rating??-1)||(y.reviewCount||0)-(x.reviewCount||0));
 $('search-status').textContent=(mode==='google'?'Live Google Maps results':'Editorial suggestions')+' · '+a.length+' result'+(a.length===1?'':'s')+(message?' · '+message:'');
 $('sort').querySelector('[value="rating"]').disabled=mode!=='google';if(mode!=='google'&&sort==='rating')$('sort').value='relevance';
 const root=$('results');root.replaceChildren();
 for(const p of a){
  const card=el('article','card');card.append(el('p','eyebrow',p.type||p.area||'Local pick'),el('h3','',p.name));
  if(p.rating!=null)card.append(el('p','rating','★ '+Number(p.rating).toFixed(1)+' · '+(p.reviewCount??0).toLocaleString()+' Google reviews'));
  if(p.address)card.append(el('p','muted',p.address));
  if(p.description)card.append(el('p','',p.description));
  if(p.openNow!=null)card.append(el('p','muted',p.openNow?'Open now (per listing)':'Closed now (per listing)'));
  const actions=el('div','card-actions');
  if(p.id){const b=el('button','','Hours & reviews');b.type='button';b.onclick=()=>showPlace(p.id,p.name);actions.append(b);}
  if(p.url)actions.append(link(p.kind==='dining'?'Menu / website':'Visit site',p.url));
  if(p.website)actions.append(link('Menu / website',p.website));
  if(p.phone)actions.append(link('Call','tel:'+p.phone.replace(/[^\d+]/g,'')));
  actions.append(link(p.id?'Maps & reviews':'Current reviews / directions',p.maps||maps(p.name+' '+(p.area||''))));
  card.append(actions);root.append(card);
 }
 if(!a.length)root.append(el('p','empty','No matching suggestions in this list. Try a broader search or another area.'));
 if(q)$('search-fallback').append(link('Search Google Maps for “'+q+'” ↗',maps(q+' '+($('area').value==='all'?'Destin Fort Walton Beach':$('area').value))));
 if(mode==='google')$('search-fallback').append(el('span','muted',' · Results from Google Maps. Check the business before visiting.'));
}
async function showPlace(id,name){
 $('detail-title').textContent=name;$('detail-body').replaceChildren(el('p','','Loading details…'));$('details').showModal();
 try{
  const r=await fetch('/api/local-place?id='+encodeURIComponent(id));if(!r.ok)throw Error();const p=await r.json();
  const b=$('detail-body');b.replaceChildren();if(p.address)b.append(el('p','',p.address));
  if(p.rating!=null)b.append(el('p','rating','★ '+p.rating+' · '+p.reviewCount+' Google reviews'));
  if(p.hours?.length){b.append(el('h3','','Opening hours'));const ul=el('ul');p.hours.forEach(h=>ul.append(el('li','',h)));b.append(ul);}
  const actions=el('div','card-actions');if(p.website)actions.append(link('Website / menu / booking',p.website));if(p.phone)actions.append(link('Call '+p.phone,'tel:'+p.phone.replace(/[^\d+]/g,'')));if(p.maps)actions.append(link('Maps, reviews & reservations',p.maps));b.append(actions);
  if(p.reviews?.length){b.append(el('h3','','Recent reviews'));for(const r of p.reviews){const v=el('article','review');const author=el('p','rating',r.rating?'★ '+r.rating+' · ':'');author.append(r.authorUri?link(r.author||'Google reviewer',r.authorUri):el('span','',r.author||'Google reviewer'));v.append(author);if(r.text)v.append(el('p','',r.text));if(r.relativeTime)v.append(el('p','muted',r.relativeTime));if(r.uri)v.append(link('View review',r.uri));b.append(v);}}
  b.append(el('p','sources','Place information and reviews from Google Maps.'));
  for(const a of p.attributions||[])if(a.providerUri)b.append(link(a.provider||'Data provider',a.providerUri));
 }catch{$('detail-body').replaceChildren(el('p','empty','Details are temporarily unavailable. Please use the Maps link on the card.'));}
}
function today(){
 const f=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}),p=Object.fromEntries(f.formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;
}
function setMonthNow(){month=today().slice(0,7);selected='';}
function moveMonth(n){let d=new Date(month+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);month=d.toISOString().slice(0,7);selected='';loadEvents();}
function dateLabel(s,opts){return new Intl.DateTimeFormat('en-US',{timeZone:'UTC',...opts}).format(new Date(s+'T12:00:00Z'));}
async function loadEvents(){
 const n=++eventSeq;$('month-title').textContent=dateLabel(month+'-01',{month:'long',year:'numeric'});$('event-status').textContent='Loading calendars…';$('event-list').replaceChildren();$('month-grid').replaceChildren();
 try{const r=await fetch('/api/local-events?month='+month);if(!r.ok)throw Error();const d=await r.json();if(n!==eventSeq)return;events=d.events||[];eventNote=d.partial?'Some calendars could not be reached: '+(d.unavailableSources||[]).join(', ')+'.':'';renderEvents();}
 catch{if(n!==eventSeq)return;events=[];eventNote='Calendar sources are temporarily unavailable.';renderEvents();}
}
function filteredEvents(){
 const q=$('event-query').value.toLowerCase().trim(),s=$('source').value;
 return events.filter(e=>(s==='all'||e.source===s)&&(!q||(e.title+' '+e.location+' '+e.source).toLowerCase().includes(q))&&(!selected||(e.date<=selected&&(e.end||e.date)>=selected)));
}
function renderEvents(note=eventNote){
 const a=filteredEvents(),grid=$('month-grid'),list=$('event-list');grid.replaceChildren();list.replaceChildren();
 const monthView=$('view').value==='month';grid.hidden=!monthView;
 $('event-status').textContent=a.length+' event'+(a.length===1?'':'s')+(selected?' on '+dateLabel(selected,{month:'short',day:'numeric'}):' this month')+(note?' · '+note:'');
 if(monthView){
  const g=el('div','calendar-grid');for(const w of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])g.append(el('div','weekday',w));
  const first=new Date(month+'-01T12:00:00Z'),offset=first.getUTCDay(),last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  for(let i=0;i<offset;i++)g.append(el('div'));
  for(let i=1;i<=last;i++){
   const date=month+'-'+String(i).padStart(2,'0'),count=events.filter(e=>e.date<=date&&(e.end||e.date)>=date&&($('source').value==='all'||e.source===$('source').value)&&(!$('event-query').value.trim()||(e.title+' '+e.location+' '+e.source).toLowerCase().includes($('event-query').value.trim().toLowerCase()))).length;
   const b=el('button','day'+(count?' has-events':'')+(selected===date?' selected':''),i);b.type='button';b.setAttribute('aria-label',dateLabel(date,{dateStyle:'full'})+', '+count+' events');b.setAttribute('aria-pressed',selected===date?'true':'false');if(count)b.append(el('span','',count+' events'));b.onclick=()=>{selected=selected===date?'':date;renderEvents(note);};g.append(b);
  }grid.append(g);
 }
 if(!a.length)list.append(el('p','empty','No matching events in the available source calendars.'));
 for(const e of a){
  const row=el('article','event'),box=el('div','datebox');box.append(el('span','',dateLabel(e.date,{month:'short'})),el('b','',String(Number(e.date.slice(-2)))));row.append(box);
  const body=el('div');body.append(el('p','eyebrow',e.source),el('h3','',e.title));
  body.append(el('p','muted',dateLabel(e.date,{weekday:'short',month:'short',day:'numeric'})+(e.end&&e.end!==e.date?' – '+dateLabel(e.end,{month:'short',day:'numeric'}):'')+(e.time?' · '+e.time:'')));
  if(e.location)body.append(el('p','',e.location));const actions=el('div','card-actions');actions.append(link('Event details ↗',e.url));
  const b=el('button','','Add to calendar');b.onclick=()=>downloadEvent(e);actions.append(b);body.append(actions);row.append(body);list.append(row);
 }
}
function downloadEvent(e){
 const esc=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
 const d=new Date((e.end||e.date)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);const end=d.toISOString().slice(0,10).replace(/-/g,'');
 const data=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BeachStay Seaspray//Local Guide//EN','BEGIN:VEVENT','UID:'+encodeURIComponent(e.url+e.date)+'@beachstayseaspray.com','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),'DTSTART;VALUE=DATE:'+e.date.replace(/-/g,''),'DTEND;VALUE=DATE:'+end,'SUMMARY:'+esc(e.title),'LOCATION:'+esc(e.location),'DESCRIPTION:'+esc((e.time?'Listed time: '+e.time+'; ':'')+e.url),'END:VEVENT','END:VCALENDAR'].join('\r\n');
 const u=URL.createObjectURL(new Blob([data],{type:'text/calendar'})),a=el('a');a.href=u;a.download='local-event.ics';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{history.replaceState(null,'','#'+b.dataset.tab);activate(b.dataset.tab);});
$('search-form').onsubmit=e=>{e.preventDefault();search();};$('area').onchange=search;$('sort').onchange=()=>renderResults();
$('close-detail').onclick=()=>$('details').close();
$('prev-month').onclick=()=>moveMonth(-1);$('next-month').onclick=()=>moveMonth(1);$('today').onclick=()=>{setMonthNow();loadEvents();};
$('view').onchange=()=>{selected='';renderEvents();};$('source').onchange=()=>{selected='';renderEvents();};$('event-query').oninput=()=>{selected='';renderEvents();};
const initial=location.hash.slice(1);activate(['dining','activities','events'].includes(initial)?initial:'dining');
