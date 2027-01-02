const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
function safeUrl(s){try{const u=new URL(s,location.origin);return ['http:','https:'].includes(u.protocol)||(/^tel:\+?[\d]+$/.test(s))?u.href:null;}catch{return null;}}
function link(label,url){const a=el('a','',label),u=safeUrl(url);if(!u)return a;a.href=u;if(!u.startsWith(location.origin+'/')&&!u.startsWith('tel:')){a.target='_blank';a.rel='noopener noreferrer';}return a;}
const maps=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q+' Emerald Coast Florida');
let tab='events',rows=[],mode='curated',searchSeq=0,month='',events=[],selected='',eventSeq=0,eventNote='',lastQuery='';
const chips={dining:['Breakfast','Pizza','Oysters','BBQ','Ice cream','Chicken parm','Seafood'],activities:['Go karts','Jet skis','Movies','Golf','Playgrounds','Dog parks','Family','Fishing']};
function activate(next,keepQuery=false,runSearch=true){
 tab=next;document.querySelectorAll('[data-tab]').forEach(b=>{if(b.dataset.tab===next)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
 $('search-panel').hidden=next==='events';$('events-panel').hidden=next!=='events';
 if(next==='events'){lastQuery='';$('suggestions').replaceChildren();for(const s of ['Breakfast with dogs','Indoor activities for kids','Local events this weekend']){const o=el('option');o.value=s;$('suggestions').append(o);}if(!month)setMonthNow();loadEvents();return;}
 $('section-label').textContent=next==='dining'?'Dining discovery':'Activity discovery';
 $('search-title').textContent=next==='dining'?'What are you craving?':'What would you like to do?';
 $('query').placeholder='Ask: “Where can we go with kids on a rainy day?”';
 if(!keepQuery){lastQuery='';$('query').value='';$('area').value='all';} $('suggestions').replaceChildren();
 for(const s of (next==='dining'?['Breakfast','Waffles','Pizza','Oysters','BBQ','Chicken parm','Dog friendly restaurants']:['Go karts','Jet skis','Movies','Golf','Playgrounds','Dog parks','Dolphins','Fishing'])){const o=el('option');o.value=s;$('suggestions').append(o);}
 $('sort').value='relevance';makeChips();if(runSearch)search();
}
function makeChips(){
 $('chips').replaceChildren();
 for(const q of chips[tab]){const b=el('button','chip',q);b.type='button';b.onclick=()=>{$('query').value=q;search();};$('chips').append(b);}
}
async function search(){
 if(tab==='events')return;
 const n=++searchSeq,q=$('query').value.trim(),area=$('area').value,kind=tab,prior=lastQuery;
 $('search-status').textContent='Searching…';$('search-fallback').replaceChildren();
 try{
  const r=await fetch('/api/local-search?'+new URLSearchParams({q,area,kind,prior}));
  if(!r.ok)throw Error('Search unavailable');const d=await r.json();if(n!==searchSeq)return;
  rows=d.results||[];mode=d.mode;
  if(d.kind&&d.kind!==tab)activate(d.kind,true,false);
  lastQuery=d.effective||'';renderUnderstanding(d,q);renderResults(d.message);
 }catch{if(n!==searchSeq)return;rows=[];mode='error';$('search-understanding').hidden=true;renderResults('Search is temporarily unavailable.');}
}
function renderUnderstanding(d,q){
 const box=$('search-understanding'),ref=$('refinements');box.hidden=!q;ref.replaceChildren();if(!q)return;
 $('understood').textContent='Searching for: '+(d.understood||q)+(d.refinement?' · refined from your previous search':'');
 $('search-notice').textContent=[d.corrected?'Interpreted as: '+d.corrected:'',d.notice||''].filter(Boolean).join(' · ');
 if(d.mode==='calendar'){
  const b=el('button','chip','Open events calendar');b.onclick=()=>{history.replaceState(null,'','#events');activate('events');const period=/weekend/i.test(q)?'weekend':/today/i.test(q)?'today':/this week/i.test(q)?'week':'month';document.querySelector('[data-period="'+period+'"]').click();$('events-panel').scrollIntoView({behavior:'smooth'});};ref.append(b);return;
 }
 for(const [label,value,key] of [['With dogs','With dogs','dog'],['Outdoor','Outdoor','outdoor'],['Indoor','Indoor','indoor'],['For families','For families','family'],['Open now','Open now','open']]){
  if(d.filters?.includes(key))continue;
  const b=el('button','chip','Refine: '+label);b.type='button';b.onclick=()=>{$('query').value=value;search();};ref.append(b);
 }
}
$('reset-search').onclick=()=>{lastQuery='';$('query').value='';$('area').value='all';search();$('query').focus();};
function renderResults(message){
 const q=$('query').value.trim(),sort=$('sort').value;
 let a=[...rows];if(sort==='name')a.sort((x,y)=>x.name.localeCompare(y.name));
 if(sort==='rating')a.sort((x,y)=>(y.rating??-1)-(x.rating??-1)||(y.reviewCount||0)-(x.reviewCount||0));
 $('search-status').textContent=(mode==='calendar'?'Events calendar':mode==='menu'?'Published menu matches':mode==='google'?'Live Google Maps results':'Seasonal local guide')+' · '+a.length+' result'+(a.length===1?'':'s')+(message?' · '+message:'');
 $('sort').querySelector('[value="rating"]').disabled=mode!=='google';if(mode!=='google'&&sort==='rating')$('sort').value='relevance';
 const root=$('results');root.replaceChildren();
 for(const p of a){
  const card=el('article','card');card.append(el('p','eyebrow',p.type||p.area||'Local pick'),el('h3','',p.name));
  if(p.rating!=null)card.append(el('p','rating','★ '+Number(p.rating).toFixed(1)+' · '+(p.reviewCount??0).toLocaleString()+' Google reviews'));
  if(p.address)card.append(el('p','muted',p.address));
  if(p.description)card.append(el('p','',p.description));
  if(p.why)card.append(el('p','match-reason',p.why));
  if(p.menuItems?.length){card.append(el('p','menu-items','Menu examples: '+p.menuItems.join(' · ')));}
  if(p.sourceChecked||p.menuChecked)card.append(el('p','muted','Source checked '+(p.sourceChecked||p.menuChecked)+' · verify before visiting'));
  if(p.openNow!=null)card.append(el('p','muted',p.openNow?'Open now (per listing)':'Closed now (per listing)'));
  const actions=el('div','card-actions');
  if(p.id){const b=el('button','','Hours & reviews');b.type='button';b.onclick=()=>showPlace(p.id,p.name);actions.append(b);}
  if(p.url)actions.append(link(p.menuSource?'View menu':p.sourceUrl?'View source':p.kind==='dining'?'Menu / website':'Visit site',p.url));
  if(p.sourceUrl&&p.sourceUrl!==p.url)actions.append(link('Source details',p.sourceUrl));
  if(p.website)actions.append(link('Menu / website',p.website));
  if(p.policyUrl)actions.append(link('Pet policy / source',p.policyUrl));
  if(p.phone)actions.append(link('Call','tel:'+p.phone.replace(/[^\d+]/g,'')));
  actions.append(link(p.id?'Maps & reviews':'Current reviews / directions',p.maps||maps(p.name+' '+(p.area||''))));
  card.append(actions);root.append(card);
 }
 if(mode==='calendar'){root.append(el('p','empty','Open the events calendar to browse dates and organizers.'));return;}
 if(!a.length){
  root.append(el('p','empty','No matches with all those filters. Try removing a constraint or changing the area.'));
  const alternatives=el('div','chips');for(const suggestion of chips[tab].slice(0,6)){const b=el('button','chip',suggestion);b.type='button';b.onclick=()=>{$('query').value=suggestion;search();};alternatives.append(b);}root.append(alternatives);
 }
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
let view='month', anchor='', range='month', loadedMonth='', loading=false;
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const weekStart=s=>addDays(s,-new Date(s+'T12:00:00Z').getUTCDay());
const monthShift=(s,n)=>{const d=new Date(s.slice(0,7)+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,10);};
function setMonthNow(){anchor=today();month=anchor.slice(0,7);selected='';range='month';expanded=false;agendaLimit=8;}
function movePeriod(n){
 if(view==='week'){anchor=addDays(anchor,n*7);range='week';selected='';}
 else{anchor=monthShift(anchor,n);range='month';selected='';}
 month=anchor.slice(0,7);expanded=false;agendaLimit=8;loadEvents();
}
function dateLabel(s,opts){return new Intl.DateTimeFormat('en-US',{timeZone:'UTC',...opts}).format(new Date(s+'T12:00:00Z'));}
function categoryOf(e){
 const t=(e.title+' '+(e.location||'')+' '+e.source).toLowerCase();
 const rules={family:/kids?|children|family|storytime|toddler|youth|gulfarium|dolphin|aquarium/,music:/music|concert|jazz|band\b|live at|song|open mic|singer/,food:/food|wine|beer|tasting|dining|restaurant|brunch|coffee|seafood|farmers market/,outdoors:/beach|outdoor|nature|hike|fishing|kayak|garden|sunset|park/,arts:/art\b|arts|gallery|theat[re]|museum|craft|film|dance|culture|book/,sports:/sport|fitness|yoga|volleyball|baseball|run\b|race|golf|pickleball|workout|football/};
 const cats=Object.entries(rules).filter(([,re])=>re.test(t)).map(([k])=>k);return cats.length?cats:['community'];
}
function eventMatches(e){
 const q=$('event-query').value.toLowerCase().trim(),s=$('source').value,c=$('category').value;
 const hide=$('hide-meetings').checked;
 const excluded=hide&&/\b(kiwanis|rotary|board meeting|business after hours|networking|chamber meeting|committee meeting|board of directors|club meeting|resale store open)\b/i.test(e.title);
 return !excluded&&(s==='all'||e.source===s)&&(c==='all'||categoryOf(e).includes(c))&&(!q||(e.title+' '+(e.location||'')+' '+e.source).toLowerCase().includes(q));
}
async function loadEvents(){
 const n=++eventSeq;loading=true;renderEvents();
 const months=new Set([month]);
 if(range==='weekend'){const t=today(),d=new Date(t+'T12:00:00Z').getUTCDay(),f=addDays(t,d===0?0:6-d);months.add(f.slice(0,7));months.add(addDays(f,d===0?0:1).slice(0,7));}
 if(view==='week'){const w=weekStart(anchor);months.add(w.slice(0,7));months.add(addDays(w,6).slice(0,7));}
 const responses=await Promise.all([...months].map(async m=>{try{const r=await fetch('/api/local-events?month='+m);if(!r.ok)throw Error();return await r.json();}catch{return {events:[],partial:true,unavailableSources:['Calendar service']};}}));
 if(n!==eventSeq)return;
 const seen=new Set();events=responses.flatMap(r=>r.events||[]).filter(e=>{const k=e.title+'|'+e.date+'|'+e.source;if(seen.has(k))return false;seen.add(k);return true;}).sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
 const failed=[...new Set(responses.flatMap(r=>r.unavailableSources||[]))];eventNote=failed.length?'Some sources could not be reached: '+failed.join(', ')+'.':'';
 loadedMonth=month;loading=false;renderEvents();
}
let expanded=false,agendaLimit=8;
function showEventDetails(e){
 $('detail-title').textContent=e.title;
 const body=$('detail-body');body.replaceChildren();
 body.append(el('p','eyebrow',e.source),el('p','',dateLabel(e.date,{weekday:'long',month:'long',day:'numeric',year:'numeric'})+(e.end&&e.end!==e.date?' – '+dateLabel(e.end,{month:'long',day:'numeric'}):'')+(e.time?' · '+e.time:'')));
 if(e.location)body.append(el('p','',e.location));
 const actions=el('div','card-actions');actions.append(link('Organizer details ↗',e.url));
 const b=el('button','','Add to calendar');b.type='button';b.onclick=()=>downloadEvent(e);actions.append(b);body.append(actions);
 body.append(el('p','muted','Confirm the time and details with the organizer.'));
 $('details').showModal();
}
function renderEvents(){
 const grid=$('month-grid'),list=$('event-list');grid.replaceChildren();list.replaceChildren();
 $('month-title').textContent=view==='week'?dateLabel(weekStart(anchor),{month:'short',day:'numeric'})+' – '+dateLabel(addDays(weekStart(anchor),6),{month:'short',day:'numeric',year:'numeric'}):dateLabel(month+'-01',{month:'long',year:'numeric'});
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 grid.hidden=view==='agenda';grid.className=view==='week'?'week-strip':'';
 if(loading){$('event-status').textContent='Loading local calendars…';return;}
 const matching=events.filter(eventMatches),onDay=d=>matching.filter(e=>e.date<=d&&(e.end||e.date)>=d);
 let from=month+'-01',to=monthShift(month+'-01',1);
 if(view==='week'){from=weekStart(anchor);to=addDays(from,7);}
 if(range==='today'){from=today();to=addDays(from,1);}
 if(range==='weekend'){const t=today(),dow=new Date(t+'T12:00:00Z').getUTCDay();from=addDays(t,dow===0?0:6-dow);to=addDays(from,dow===0?1:2);}
 const periodEvents=matching.filter(e=>e.date<to&&(e.end||e.date)>=from);
 // Select a useful day automatically, never expand the whole month into cards.
 if(view!=='agenda'&&!selected){
  const preferred=today()>=from&&today()<to&&onDay(today()).length?today():null;
  const next=periodEvents.find(e=>(e.end||e.date)>=today());
  selected=preferred|| (next? (next.date<from?from:next.date):periodEvents.length?(periodEvents[0].date<from?from:periodEvents[0].date): (anchor>=from&&anchor<to?anchor:from));
 }
 if(view==='month'){
  const g=el('div','calendar-grid');
  for(const w of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])g.append(el('div','weekday',w));
  const offset=new Date(month+'-01T12:00:00Z').getUTCDay();
  for(let i=0;i<offset;i++)g.append(el('div','blank-day'));
  const count=new Date(monthShift(month+'-01',1)+'T12:00:00Z');count.setUTCDate(0);
  for(let i=1;i<=count.getUTCDate();i++){
   const d=month+'-'+String(i).padStart(2,'0'),items=onDay(d),b=el('button','day'+(items.length?' has-events':'')+(selected===d?' selected':'')+(d===today()?' is-today':''));
   b.type='button';b.setAttribute('aria-label',dateLabel(d,{dateStyle:'full'})+', '+items.length+' events');b.setAttribute('aria-pressed',String(selected===d));
   b.append(el('b','day-number',i));
   if(items.length){const dots=el('span','day-dots');for(let n=0;n<Math.min(items.length,3);n++)dots.append(el('i',''));b.append(dots);}
   for(const e of items.slice(0,2))b.append(el('span','day-event',e.title));
   if(items.length>2)b.append(el('span','more-events','+'+(items.length-2)+' more'));
   b.onclick=()=>{selected=d;range='month';expanded=false;renderEvents();};g.append(b);
  }grid.append(g);
 }else if(view==='week'){
  for(let i=0;i<7;i++){
   const d=addDays(weekStart(anchor),i),count=onDay(d).length,b=el('button','week-day'+(selected===d?' selected':''));
   b.type='button';b.setAttribute('aria-pressed',String(selected===d));b.setAttribute('aria-label',dateLabel(d,{dateStyle:'full'})+', '+count+' events');
   b.append(el('span','',dateLabel(d,{weekday:'short'})),el('b','',String(Number(d.slice(-2)))),el('small','',count?count+' events':'—'));
   b.onclick=()=>{selected=d;range='week';expanded=false;renderEvents();};grid.append(b);
  }
 }
 const dayMode=view!=='agenda',a=dayMode?onDay(selected):periodEvents;
 const heading=el('div','event-section-heading');
 heading.append(el('h3','',dayMode?dateLabel(selected,{weekday:'long',month:'long',day:'numeric'}):range==='weekend'?'This weekend':range==='today'?'Today':'Events this month'));
 heading.append(el('span','event-count',a.length+' event'+(a.length===1?'':'s')));list.append(heading);
 $('event-status').textContent=(eventNote?eventNote+' ':'')+'Select a date to explore events.'+($('hide-meetings').checked?' Business and club meetings hidden.':''); 
 if(!a.length){list.append(el('p','empty','No matching events listed for this date. Try another date or filter.'));return;}
 const limit=dayMode?(expanded?a.length:3):agendaLimit;let group='';
 const rows=el('div','compact-events');
 for(const e of a.slice(0,limit)){
  const date=e.date<from?from:e.date;
  if(!dayMode&&group!==date){group=date;rows.append(el('h4','compact-date',dateLabel(date,{weekday:'short',month:'short',day:'numeric'})));}
  const b=el('button','compact-event');b.type='button';b.onclick=()=>showEventDetails(e);
  const mark=el('span','event-mark');mark.setAttribute('aria-hidden','true');
  const body=el('span','compact-event-body');body.append(el('strong','',e.title));
  const detail=[e.time||'',e.location||e.source].filter(Boolean).join(' · ');
  if(detail)body.append(el('small','',detail));
  b.append(mark,body,el('span','event-chevron','›'));rows.append(b);
 }
 list.append(rows);
 if(a.length>limit){
  const more=el('button','show-more',dayMode?'Show all '+a.length+' events':'Show more events');more.type='button';
  more.onclick=()=>{if(dayMode)expanded=true;else agendaLimit+=8;renderEvents();};list.append(more);
 }
}
function downloadEvent(e){
 const esc=s=>String(s||'').replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
 const d=new Date((e.end||e.date)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);const end=d.toISOString().slice(0,10).replace(/-/g,'');
 const data=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//BeachStay Seaspray//Local Guide//EN','BEGIN:VEVENT','UID:'+encodeURIComponent(e.url+e.date)+'@beachstayseaspray.com','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),'DTSTART;VALUE=DATE:'+e.date.replace(/-/g,''),'DTEND;VALUE=DATE:'+end,'SUMMARY:'+esc(e.title),'LOCATION:'+esc(e.location),'DESCRIPTION:'+esc((e.time?'Listed time: '+e.time+'; ':'')+e.url),'END:VEVENT','END:VCALENDAR'].join('\r\n');
 const u=URL.createObjectURL(new Blob([data],{type:'text/calendar'})),a=el('a');a.href=u;a.download='local-event.ics';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{history.replaceState(null,'','#'+b.dataset.tab);activate(b.dataset.tab);});
$('search-form').onsubmit=e=>{e.preventDefault();if(tab==='events')activate('activities',true,false);search();};$('area').onchange=()=>{if(tab!=='events')search();};$('sort').onchange=()=>renderResults();
$('close-detail').onclick=()=>$('details').close();
$('prev-month').onclick=()=>movePeriod(-1);$('next-month').onclick=()=>movePeriod(1);$('today').onclick=()=>{view='month';setMonthNow();loadEvents();};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;selected='';expanded=false;agendaLimit=8;range=view==='week'?'week':'month';loadEvents();});
document.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{
 const t=today();anchor=t;month=t.slice(0,7);selected='';range=b.dataset.period;expanded=false;agendaLimit=8;view=range==='week'||range==='weekend'?'week':'month';if(range==='weekend'){const d=new Date(t+'T12:00:00Z').getUTCDay();anchor=addDays(t,d===0?0:6-d);month=anchor.slice(0,7);}if(range==='today')selected=t;loadEvents();
});
function refilter(){selected='';expanded=false;agendaLimit=8;renderEvents();}
$('category').onchange=refilter;$('source').onchange=refilter;$('event-query').oninput=refilter;$('hide-meetings').onchange=refilter;
const initial=location.hash.slice(1);activate(['dining','activities','events'].includes(initial)?initial:'events');
