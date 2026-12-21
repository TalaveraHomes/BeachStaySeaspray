const tz=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
function localDay(now){const d=Object.fromEntries(tz.formatToParts(now).map(({type,value})=>[type,value]));return d.year+'-'+d.month+'-'+d.day;}
function offset(iso,n){const d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
const error=(status,message)=>Response.json({message},{status,headers:{'Cache-Control':'no-store'}});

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

async function readBookedDates(ctx){
 const url=new URL('/booked-dates.json',ctx.request.url);
 const response=ctx.env?.ASSETS?await ctx.env.ASSETS.fetch(url):await fetch(url);
 if(!response.ok)throw Error('Booked dates unavailable');
 return response.json();
}

export async function onRequestGet(ctx){
 const now=new Date(),today=localDay(now),m=new URL(ctx.request.url).searchParams.get('month');
 if(!m||!/^20\d\d-(0[1-9]|1[0-2])$/.test(m))return error(400,'Use a valid YYYY-MM month.');
 const start=m+'-01',d=new Date(start+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+1);const end=offset(d.toISOString().slice(0,10),-1);
 if(end<today||start>offset(today,400))return error(400,'Month outside supported date range.');
 try{
  const data=await readBookedDates(ctx);
  const days=daysFromBookedDates(data,start,end,today);
  return Response.json({unit:'202C',month:m,checkedAt:data.syncedAt,synced:true,days},{headers:{'Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'}});
 }catch{
  return error(502,'Seaspray availability could not be verified.');
 }
}
