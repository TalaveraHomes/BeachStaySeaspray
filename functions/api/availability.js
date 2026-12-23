const ID='SXRlbTo1Njk4Nw==';
const SOURCE='https://www.seaspraycondos.com/wp-json/lmpm/v1/properties/'+ID+'/dates';
const SOURCE_HEADERS={
 Accept:'application/json',
 'Accept-Language':'en-US,en;q=0.9',
 Referer:'https://www.seaspraycondos.com/vacation-rental-search/202c/',
 'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
};
const tz=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
function localDay(now){const d=Object.fromEntries(tz.formatToParts(now).map(({type,value})=>[type,value]));return d.year+'-'+d.month+'-'+d.day;}
function offset(iso,n){const d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
const error=(status,message)=>Response.json({message},{status,headers:{'Cache-Control':'no-store'}});
const validDate=value=>typeof value==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(value)&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;

export function daysFromBookedDates(data, start, end, today){
 if(!data||data.unit!=='202C'||!data.start||!data.end||!Array.isArray(data.booked))throw Error('Invalid booked dates');
 const booked=new Set(data.booked);
 const noCheckIn=new Set(data.noCheckIn||[]);
 const noCheckOut=new Set(data.noCheckOut||[]);
 const days={};
 for(let day=start;day<=end;day=offset(day,1)){
  if(day<today)continue;
  if(day<data.start||day>data.end){days[day]={status:'unknown',stay:false,arrive:false,depart:false};continue;}
  const stay=!booked.has(day);
  const arrive=stay&&!noCheckIn.has(day);
  const previous=offset(day,-1);
  const previousOpen=previous>=data.start&&previous<=data.end&&!booked.has(previous);
  const depart=!noCheckOut.has(day)&&(stay||previousOpen);
  days[day]={status:!stay?'unavailable':(!arrive||!depart)?'restricted':'open',stay,arrive,depart,min:data.minimumNights||3,max:null};
 }
 return days;
}

export function bookedDatesFromRows(rows, syncedAt){
 if(!Array.isArray(rows)||!rows.length)throw Error('Invalid calendar');
 const seen=new Set(), booked=[], noCheckIn=[], noCheckOut=[], dates=[];
 for(const row of rows){
  if(!row||row.property_id!==ID||!validDate(row.date)||seen.has(row.date))throw Error('Invalid date record');
  if(typeof row.disable_check_in!=='boolean'||typeof row.disable_check_out!=='boolean')throw Error('Missing check-in rules');
  if(row.status!=null&&row.status!==''&&row.status!=='booked')throw Error('Unknown status');
  seen.add(row.date);dates.push(row.date);
  if(row.status==='booked')booked.push(row.date);
  if(row.disable_check_in)noCheckIn.push(row.date);
  if(row.disable_check_out)noCheckOut.push(row.date);
 }
 dates.sort();booked.sort();noCheckIn.sort();noCheckOut.sort();
 return {unit:'202C',start:dates[0],end:dates[dates.length-1],syncedAt,minimumNights:3,booked,noCheckIn,noCheckOut};
}

async function readBookedDates(ctx){
 const url=new URL('/booked-dates.json',ctx.request.url);
 const response=ctx.env?.ASSETS?await ctx.env.ASSETS.fetch(url):await fetch(url);
 if(!response.ok)throw Error('Booked dates unavailable');
 return response.json();
}

async function readLiveBookedDates(today){
 const url=new URL(SOURCE);
 url.searchParams.set('start',today);
 url.searchParams.set('end',`${Number(today.slice(0,4))+1}-12-31`);
 url.searchParams.set('pms_id',ID);
 const response=await fetch(url,{headers:SOURCE_HEADERS,redirect:'follow',signal:AbortSignal.timeout(12000)});
 const text=await response.text();
 if(!response.ok||!text.trim().startsWith('['))throw Error('Live Seaspray calendar unavailable');
 return bookedDatesFromRows(JSON.parse(text), new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'));
}

export async function onRequestGet(ctx){
 const now=new Date(),today=localDay(now),m=new URL(ctx.request.url).searchParams.get('month');
 if(!m||!/^20\d\d-(0[1-9]|1[0-2])$/.test(m))return error(400,'Use a valid YYYY-MM month.');
 const start=m+'-01',d=new Date(start+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+1);const end=offset(d.toISOString().slice(0,10),-1);
 if(end<today||start>offset(today,400))return error(400,'Month outside supported date range.');
 try{
  let data, live=false;
  if(ctx.env?.AVAILABILITY_LIVE!=='false'){
   try{data=await readLiveBookedDates(today);live=true;}
   catch{data=await readBookedDates(ctx);}
  }else data=await readBookedDates(ctx);
  const days=daysFromBookedDates(data,start,end,today);
  return Response.json({unit:'202C',month:m,checkedAt:data.syncedAt,synced:true,live,days},{headers:{'Cache-Control':live?'public, max-age=0, s-maxage=180':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'}});
 }catch{
  return error(502,'Seaspray availability could not be verified.');
 }
}
