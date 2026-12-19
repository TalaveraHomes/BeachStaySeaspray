const ID='SXRlbTo1Njk4Nw==',source='https://www.seaspraycondos.com/wp-json/lmpm/v1/properties/'+ID+'/property-items/search';
export const iso=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export const add=(s,n)=>new Date(Date.parse(s+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
export const dayCount=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000;
const local=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
export const today=()=>local.format(new Date());
export const validInt=(v,hi)=>Number.isSafeInteger(v)&&v>=0&&v<=hi;
export const discount=(rate,bps)=>Math.round(rate*(10000-bps)/10000);
export const referralFormFees=Object.freeze({cleaning:12000,bookingNight:2500,bookingCap:35000,other:0,feeSource:'Seaspray Owner Referral Form v7 (effective November 10, 2025); fee total must match live 202C quote',checkPublishedFees:true});
export const empty={enabled:false,base:1000,promos:[],...referralFormFees,feeExpires:'',maxNights:14};
export function validate(p){
 if(!p||typeof p.enabled!=='boolean'||(p.checkPublishedFees!==undefined&&typeof p.checkPublishedFees!=='boolean')||!validInt(p.base,9500)||!Array.isArray(p.promos)||p.promos.length>20||![p.cleaning,p.bookingNight,p.bookingCap,p.other].every(v=>v===null||validInt(v,1000000))||
 !Number.isInteger(p.maxNights)||p.maxNights<3||p.maxNights>62||typeof p.feeExpires!=='string'||(p.feeExpires!==''&&!iso(p.feeExpires))||typeof p.feeSource!=='string'||p.feeSource.length>250)return null;
 const promos=[...p.promos].sort((a,b)=>String(a?.start).localeCompare(String(b?.start)));
 if(promos.some((x,i)=>!x||!iso(x.start)||!iso(x.end)||x.end<=x.start||!validInt(x.bps,9500)||x.bps<p.base||(i&&promos[i-1].end>x.start)))return null;
 if(p.enabled&&(!p.feeSource.trim()||!iso(p.feeExpires)||p.feeExpires<today()||[p.cleaning,p.bookingNight,p.bookingCap,p.other].some(v=>v===null)||(p.bookingNight>0&&p.bookingCap>0&&p.bookingCap<p.bookingNight)))return null;
 return {...p,checkPublishedFees:p.checkPublishedFees??false,promos};
}
export function feeFor(n,p){
 return p.cleaning+p.other+Math.min(n*p.bookingNight,p.bookingCap===0?Infinity:p.bookingCap);
}
const money=v=>{
 if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>100000)return null;
 const cents=Math.round(v*100);
 return Math.abs(v*100-cents)<.01?cents:null;
};
export function buildQuote(q,a,b,p,guests){
 const n=dayCount(a,b),s=q?.cost_summary;
 if(!Number.isInteger(n)||n<1||n>p.maxNights||b>add(p.feeExpires,1)||
 q?.property_id!==ID||q.currency!=='USD'||q.start_date!==a||q.end_date!==b||q.adults!==guests||
 q.unavailable!==false||q.error||q.empty_quote_result||q.has_valid_booking_policy!==true||q.advance_booking_window_is_valid!==true||
 !Array.isArray(q.dates)||q.dates.length!==n||q.dates.some((x,i)=>x.date!==add(a,i)||x.property_id!==ID||x.unavailable!==false))return null;
 const regular=money(s?.item?.subtotal?.deal),paidFees=money(s?.fees?.subtotal?.deal),tax=money(s?.total_tax_amount),publishedTotal=money(s?.total?.deal);
 if(regular===null||regular<=0||paidFees===null||tax===null||publishedTotal===null||Math.abs(regular+paidFees+tax-publishedTotal)>1)return null;
 // Compare against the actual Seaspray stay quote, not summing potentially different calendar rates.
 const bps=p.promos.find(x=>a>=x.start&&b<=x.end)?.bps??p.base;
 const direct=discount(regular,bps),fees=feeFor(n,p);
 // The form puts its booking fee under non-paying guests. In form mode do not
 // display an estimate unless mandatory fees also corroborate it for these dates.
 if(p.checkPublishedFees&&paidFees!==fees)return null;
 return {arrival:a,departure:b,nights:n,regular,direct,fees,total:direct+fees,savings:regular-direct,bps,guests};
}
export async function config(env){
 try{
 const row=await env.GUESTBOOK_DB.prepare('SELECT config FROM booking_pricing WHERE id=1').first();
 return row?validate(JSON.parse(row.config))??empty:empty;
 }catch{return empty;}
}

export async function lookupPrice(a,b,guests,waitUntil,{cacheOnly=false}={}){
 const u=new URL(source),cache=globalThis.caches?.default;
 const key=new Request('https://beachstayseaspray.com/api/202c-pricing?cachedQuote='+a+':'+b+':'+guests);
 const hit=await cache?.match(key).catch(()=>null);
 if(hit){try{if(Date.now()-Number(hit.headers.get('X-Fetched-At'))<180000)return await hit.json();}catch{}}
 if(cacheOnly)return null;
 for(const [k,v] of Object.entries({page:1,size:50,exclusive:'false',start:a,end:b,startDate:a,endDate:b,adults:guests,pms_id:ID,listing_type:1}))u.searchParams.set(k,v);
 const r=await fetch(u,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(6000),redirect:'error'});
 if(!r.ok)throw Error('upstream');
 const q=await r.json(),s=q?.cost_summary??{};
 // Cache only validated, nonpersonal quote fields. Ignore any ancillary source data.
 const sanitized={property_id:q?.property_id,currency:q?.currency,start_date:q?.start_date,end_date:q?.end_date,adults:q?.adults,unavailable:q?.unavailable,
  error:!!q?.error,empty_quote_result:!!q?.empty_quote_result,has_valid_booking_policy:q?.has_valid_booking_policy,advance_booking_window_is_valid:q?.advance_booking_window_is_valid,
  dates:Array.isArray(q?.dates)&&q.dates.length<=62?q.dates.map(x=>({date:x.date,property_id:x.property_id,unavailable:x.unavailable})):null,
  cost_summary:{item:{subtotal:{deal:s.item?.subtotal?.deal}},fees:{subtotal:{deal:s.fees?.subtotal?.deal}},total_tax_amount:s.total_tax_amount,total:{deal:s.total?.deal}}};
 if(cache&&waitUntil&&sanitized.unavailable===false&&sanitized.dates)waitUntil(cache.put(key,Response.json(sanitized,{headers:{'Cache-Control':'public,max-age=180','X-Fetched-At':String(Date.now())}})).catch(()=>{}));
 return sanitized;
}
export async function priceRequest(env,a,b,guests,waitUntil,options){
 if(env.BOOKING_PRICING_PUBLIC!=='true'||!iso(a)||!iso(b)||a<=today()||dayCount(today(),a)>400||dayCount(a,b)<1||dayCount(a,b)>62||!Number.isInteger(guests)||guests<1||guests>8)return null;
 const p=await config(env);if(!p.enabled||b>add(p.feeExpires,1)||dayCount(a,b)>p.maxNights)return null;
 return buildQuote(await lookupPrice(a,b,guests,waitUntil,options),a,b,p,guests);
}
