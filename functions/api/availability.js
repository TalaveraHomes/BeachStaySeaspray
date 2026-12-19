const ID='SXRlbTo1Njk4Nw==';
const SOURCE='https://www.seaspraycondos.com/wp-json/lmpm/v1/properties/'+ID+'/dates';
const tz=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
function localDay(now){const d=Object.fromEntries(tz.formatToParts(now).map(({type,value})=>[type,value]));return d.year+'-'+d.month+'-'+d.day;}
function offset(iso,n){const d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function known(x){return x&&!x.placeholder&&typeof x.disable_check_in==='boolean'&&typeof x.disable_check_out==='boolean'&&(x.status==null||x.status===''||x.status==='booked');}
function unavailable(x){return x.status==='booked'||!!x.blocked_by_remote_agent_ids?.length||!!x.blocked_by_parent_child_property_ids?.length;}
function count(x){return Number.isInteger(x)&&x>0&&x<367?x:null;}
export function convert(rows, start, end, today){
 if(!Array.isArray(rows)||!rows.length)throw Error('Invalid calendar');
 const data=new Map();
 for(const x of rows){if(!x||x.property_id!==ID||!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||data.has(x.date))throw Error('Wrong or duplicate unit date');data.set(x.date,x);}
 const days={};
 for(let day=start;day<=end;day=offset(day,1)){
  if(day<today)continue;
  const x=data.get(day);
  if(!known(x)){days[day]={status:'unknown',stay:false,arrive:false,depart:false};continue;}
  const stay=!unavailable(x), previous=data.get(offset(day,-1));
  const arrive=stay&&!x.disable_check_in;
  const depart=!x.disable_check_out&&(stay||(known(previous)&&!unavailable(previous)));
  days[day]={status:!stay?'unavailable':(!arrive||!depart)?'restricted':'open',stay,arrive,depart,min:count(x.mlos),max:count(x.maxlos)};
 }
 return days;
}
const error=(status,message)=>Response.json({message},{status,headers:{'Cache-Control':'no-store'}});
export async function onRequestGet(ctx){
 const now=new Date(),today=localDay(now),m=new URL(ctx.request.url).searchParams.get('month');
 if(!m||!/^20\d\d-(0[1-9]|1[0-2])$/.test(m))return error(400,'Use a valid YYYY-MM month.');
 const start=m+'-01',d=new Date(start+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+1);const end=offset(d.toISOString().slice(0,10),-1);
 if(end<today||start>offset(today,400))return error(400,'Month outside supported date range.');
 try{
  const key=new URL('/api/availability',ctx.request.url);key.searchParams.set('month',m);
  const cache=globalThis.caches?.default;const hit=await cache?.match(key.href);if(hit)return hit;
  const u=new URL(SOURCE);
  u.searchParams.set('start',offset(start<today?today:start,-1));
  u.searchParams.set('end',offset(end,1));
  u.searchParams.set('pms_id',ID);
  const r=await fetch(u,{signal:AbortSignal.timeout(10000),redirect:'error',headers:{Accept:'application/json'}});
  if(!r.ok||!r.headers.get('content-type')?.includes('json'))throw Error('Source unavailable');
  const days=convert(await r.json(),start,end,today);
  const response=Response.json({unit:'202C',month:m,checkedAt:new Date().toISOString(),days},{headers:{'Cache-Control':'public, max-age=0, s-maxage=180','X-Content-Type-Options':'nosniff'}});
  if(cache)ctx.waitUntil(cache.put(key.href,response.clone()).catch(()=>{}));
  return response;
 }catch{return error(502,'Seaspray availability could not be verified.');}
}
