const ID='SXRlbTo1Njk4Nw==';
const SOURCE='https://www.seaspraycondos.com/wp-json/lmpm/v1/properties/'+ID+'/property-items/search';
const DAY=86400000;
const local=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
const today=()=>local.format(new Date());
const iso=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const add=(s,n)=>new Date(Date.parse(s+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);
const nights=(a,b)=>(Date.parse(b)-Date.parse(a))/DAY;
const json=(payload,status=200)=>Response.json(payload,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const money=v=>{
 if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>100000)return null;
 const cents=Math.round(v*100);
 return Math.abs(v*100-cents)<.01?cents:null;
};
export const beachStayRent=listedCents=>Math.round(listedCents*0.9);

export function buildQuote(q,arrival,departure,guests){
 const n=nights(arrival,departure),s=q?.cost_summary;
 if(!iso(arrival)||!iso(departure)||!Number.isInteger(n)||n<1||n>62||
  q?.property_id!==ID||q.currency!=='USD'||q.start_date!==arrival||q.end_date!==departure||q.adults!==guests||
  q.unavailable!==false||q.error||q.empty_quote_result||q.has_valid_booking_policy!==true||q.advance_booking_window_is_valid!==true||
  !Array.isArray(q.dates)||q.dates.length!==n||q.dates.some((x,i)=>x.date!==add(arrival,i)||x.property_id!==ID||x.unavailable!==false))
  return null;
 const listed=money(s?.item?.subtotal?.deal),fees=money(s?.fees?.subtotal?.deal),tax=money(s?.total_tax_amount),publishedTotal=money(s?.total?.deal);
 if(listed===null||listed<=0||fees===null||tax===null||publishedTotal===null||Math.abs(listed+fees+tax-publishedTotal)>1)return null;
 const direct=beachStayRent(listed);
 return {
  arrival,departure,nights:n,guests,
  listedRent:listed,beachStayRent:direct,savings:listed-direct,discountPercent:10,
  fees,tax,seasprayTotal:publishedTotal,
  source:'Seaspray 202C live quote rent line, before cleaning, booking fees, and tax'
 };
}

async function lookup(arrival,departure,guests){
 const u=new URL(SOURCE);
 for(const [k,v] of Object.entries({page:1,size:50,exclusive:'false',start:arrival,end:departure,startDate:arrival,endDate:departure,adults:guests,pms_id:ID,listing_type:1}))
  u.searchParams.set(k,v);
 const r=await fetch(u,{
  headers:{
   Accept:'application/json',
   'Accept-Language':'en-US,en;q=0.9',
   Referer:'https://www.seaspraycondos.com/vacation-rental-search/202c/',
   'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
  },
  signal:AbortSignal.timeout(12000),
  redirect:'follow'
 });
 const text=await r.text();
 if(!r.ok||!text.trim().startsWith('{'))throw Error('upstream');
 return JSON.parse(text);
}

export async function onRequestGet({request}){
 const u=new URL(request.url);
 const arrival=u.searchParams.get('arrival'),departure=u.searchParams.get('departure');
 const guests=Number(u.searchParams.get('guests')||2);
 if(!iso(arrival)||!iso(departure)||arrival<=today()||nights(today(),arrival)>400||nights(arrival,departure)<1||nights(arrival,departure)>62)
  return json({verified:false,message:'Choose a valid future check-in and checkout.'},400);
 if(!Number.isInteger(guests)||guests<1||guests>8)
  return json({verified:false,message:'Guest count must be between 1 and 8.'},400);
 try{
  const quote=buildQuote(await lookup(arrival,departure,guests),arrival,departure,guests);
  if(!quote)return json({verified:false,message:'Seaspray’s listed rate could not be verified for these dates.'});
  return json({verified:true,quote,checkedAt:new Date().toISOString()});
 }catch{
  return json({verified:false,message:'Seaspray’s listed rate could not be verified right now.'});
 }
}
