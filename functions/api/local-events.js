// Read only the public calendars explicitly published by each organizer.
const cityCats=[14,24,30,26,29];
const destinCats=[14,23,26];
const unescapeText=s=>String(s||'').replace(/\\n/gi,' ').replace(/\\([,;\\])/g,'$1').trim();
const xml=s=>String(s||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Math.min(Number(n),0x10ffff))).trim();
function icsDate(s){
 const m=String(s||'').match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/);
 if(!m)return null;const date=m[1]+'-'+m[2]+'-'+m[3];
 return {date,time:m[4]?m[4]+':'+m[5]:'',utc:!!m[7]};
}
export function parseIcs(text,source='City of Fort Walton Beach',host='www.fwb.org'){
 const out=[];
 for(const block of text.replace(/\r?\n[ \t]/g,'').split('BEGIN:VEVENT').slice(1)){
  const lines=block.split('END:VEVENT')[0].split(/\r?\n/), p={};
  for(const line of lines){const i=line.indexOf(':');if(i<0)continue;const key=line.slice(0,i).split(';')[0];p[key]=line.slice(i+1);}
  const start=icsDate(p.DTSTART),end=icsDate(p.DTEND);
  if(!start||!p.SUMMARY||p.STATUS==='CANCELLED')continue;
  // All-day DTEND is exclusive under RFC 5545.
  let endDate=end?.date||start.date;
  if(end&&!end.time&&endDate>start.date){const d=new Date(endDate+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-1);endDate=d.toISOString().slice(0,10);}
  const candidate=(p.DESCRIPTION||'').match(/https:\/\/[A-Za-z0-9.]+\/calendar\.aspx\?EID=\d+/i)?.[0];
  const link=candidate&&new URL(candidate).hostname===host?candidate:'https://'+host+'/calendar.aspx';
  out.push({title:unescapeText(p.SUMMARY),date:start.date,end:endDate,time:start.time,location:unescapeText(p.LOCATION),url:link,source});
 }
 return out;
}
export function parseRss(text){
 const out=[];
 for(const b of text.split(/<item>/i).slice(1)){
  const field=k=>xml((b.match(new RegExp('<'+k+'[^>]*>([\\s\\S]*?)<\\/'+k+'>','i'))||[])[1]);
  const title=field('title'),url=field('link'),m=title.match(/^(\d{2})\/(\d{2})\/(\d{4})\s*[-–]\s*(.+)/);
  if(!m||!/^https:\/\/(?:www\.)?fwbchamber\.org\/events\/details\//i.test(url))continue;
  const date=m[3]+'-'+m[1]+'-'+m[2];
  out.push({title:m[4],date,end:date,time:'',location:'',url,source:'Fort Walton Beach Chamber'});
 }
 return out;
}
async function fetchText(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(18000),headers:{Accept:'application/json, text/calendar, application/rss+xml, text/xml, */*'}});
 if(!r.ok)throw Error('source unavailable');return r.text();
}
async function city(cat,host='www.fwb.org',source='City of Fort Walton Beach'){const s=await fetchText('https://'+host+'/common/modules/iCalendar/iCalendar.aspx?catID='+cat+'&feed=calendar');if(!s.includes('BEGIN:VCALENDAR'))throw Error('invalid');return parseIcs(s,source,host);}
async function chamber(){const s=await fetchText('https://www.fwbchamber.org/feed/rss/UpcomingEvents.rss');if(!s.includes('<rss'))throw Error('invalid');return parseRss(s);}
async function gulf(start,end){
 const out=[];
 for(let page=1;page<=4;page++){
  const u=new URL('https://gulfarium.com/wp-json/tribe/events/v1/events/');
  for(const [k,v] of Object.entries({start_date:start+' 00:00:00',end_date:end+' 23:59:59',per_page:'50',page:String(page),status:'publish'}))u.searchParams.set(k,v);
  const d=JSON.parse(await fetchText(u));if(!Array.isArray(d.events))throw Error('invalid');
  for(const e of d.events){
   const s=String(e.start_date||''),f=String(e.end_date||'');
   if(!/^https:\/\/gulfarium\.com\//.test(e.url||'')||!/^\d{4}-\d\d-\d\d/.test(s))continue;
   out.push({title:xml(e.title),date:s.slice(0,10),end:f.slice(0,10)||s.slice(0,10),time:e.all_day==='True'||e.all_day===true?'':s.slice(11,16),
    location:xml(e.venue?.venue||'Gulfarium Marine Adventure Park'),url:e.url,source:'Gulfarium'});
  }
  if(page>=Number(d.total_pages||1))break;
 }
 return out;
}
async function runLimited(jobs,limit){
 const results=new Array(jobs.length);let next=0;
 await Promise.all(Array.from({length:Math.min(limit,jobs.length)},async()=>{
  while(next<jobs.length){const i=next++;try{results[i]={status:'fulfilled',value:await jobs[i].run()};}catch{results[i]={status:'rejected'};}}
 }));return results;
}
async function buildEvents(ctx){
 const {request}=ctx;
 const u=new URL(request.url),month=u.searchParams.get('month')||'';
 if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(month))return Response.json({error:'Use YYYY-MM'}, {status:400});
 const start=month+'-01',endDate=new Date(start+'T12:00:00Z');endDate.setUTCMonth(endDate.getUTCMonth()+1);endDate.setUTCDate(0);const end=endDate.toISOString().slice(0,10);
 const jobs=[...cityCats.map(c=>({name:'Fort Walton Beach city calendar',run:()=>city(c)})),...destinCats.map(c=>({name:'Destin city calendar',run:()=>city(c,'www.cityofdestin.com','City of Destin')})),{name:'Chamber calendar',run:chamber},{name:'Gulfarium calendar',run:()=>gulf(start,end)}];
 const results=await runLimited(jobs,4);let events=[],failed=0,failedNames=new Set();
 for(const r of results){if(r.status==='fulfilled')events.push(...r.value);else {failed++;failedNames.add(jobs[results.indexOf(r)].name);}}
 const seen=new Set();events=events.filter(e=>{
  if(!e.date||e.date>end||(e.end||e.date)<start)return false;
  const k=e.title.toLowerCase()+'|'+e.date;if(seen.has(k))return false;seen.add(k);return true;
 }).sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
 return Response.json({events,partial:failed>0,failedSources:failed,unavailableSources:[...failedNames],checkedAt:new Date().toISOString(),
  sources:['City of Fort Walton Beach','City of Destin','Fort Walton Beach Chamber','Gulfarium']},{headers:{'Cache-Control':failed?'public, max-age=60':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
}

export async function onRequestGet(ctx){
 const u=new URL(ctx.request.url),month=u.searchParams.get('month')||'';
 if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(month))return buildEvents(ctx);
 const cache=typeof caches!=='undefined'?caches.default:null;
 const key=new Request(u.origin+u.pathname+'?month='+month);
 if(cache){try{const hit=await cache.match(key);if(hit)return hit;}catch{}}
 const response=await buildEvents(ctx);
 if(cache&&response.ok&&ctx.waitUntil){try{ctx.waitUntil(cache.put(key,response.clone()));}catch{}}
 return response;
}
