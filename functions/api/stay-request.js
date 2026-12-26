import {onRequestGet as calendar} from './availability.js';
import {onRequestGet as seasprayRates} from './202c-rates.js';

const sites=new Set(['beachstayseaspray.com','www.beachstayseaspray.com']);
const emailPattern=/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const DAY=86400000;
const answer=(status,value)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status,message)=>answer(status,{message});
const goodEmail=s=>typeof s==='string'&&s.length<=254&&emailPattern.test(s);
function ready(env){
 return env.GUESTBOOK_DB&&env.GUESTBOOK_RATE_KEY?.length>=32&&typeof env.BOOKING_MAILER?.fetch==='function';
}
const validHost=r=>sites.has(new URL(r.url).hostname);
export function onRequestGet({env,request}){return answer(200,{open:!!(validHost(request)&&env.BOOKING_OPEN==='true'&&ready(env))});}
function day(s){
 if(typeof s!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(s))return NaN;
 const t=Date.parse(s+'T00:00:00Z');
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t/DAY:NaN;
}
const local=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'});
const iso=n=>new Date(n*DAY).toISOString().slice(0,10);
const rateSchedule={
 seasons:[
  {label:'Winter Nightly',start:'11-01',end:'03-14',nightly:155},
  {label:'Spring & Spring Break',start:'03-15',end:'05-22',nightly:259},
  {label:'Peak Summer',start:'05-23',end:'07-31',nightly:379},
  {label:'Late Summer & Fall',start:'08-01',end:'10-31',nightly:235}
 ],
 snowbird:{label:'Winter Snowbird Monthly',start:'11-01',end:'03-15',minimumNights:28,monthly:2050,longStayNights:56,longStayMonthly:1950,monthNights:30},
 winterGetaway:{label:'Winter Beach Getaway',arrival:'2027-01-01',departure:'2027-01-31',price:1400},
 cleaningFee:120,bookingFeePerNight:25,bookingFeeCap:350,taxRate:0.13
};
const monthDay=s=>s.slice(5);
const inWindow=(isoDate,start,end)=>{const value=monthDay(isoDate);return start<=end?value>=start&&value<=end:value>=start||value<=end;};
const addDays=(isoDate,count)=>iso(day(isoDate)+count);
const money=amount=>'$'+Number(amount).toFixed(Number.isInteger(amount)?0:2);
const roundCents=amount=>Math.round(amount*100)/100;
function allInFromRent(rent,nights){
 const cleaning=rateSchedule.cleaningFee;
 const bookingFee=Math.min(nights*rateSchedule.bookingFeePerNight,rateSchedule.bookingFeeCap);
 const tax=roundCents((rent+cleaning)*rateSchedule.taxRate);
 return {rent,cleaning,bookingFee,tax,total:roundCents(rent+cleaning+bookingFee+tax)};
}
function stayEstimate(arrival,departure){
 const nights=day(departure)-day(arrival);
 if(!(nights>0))return null;
 const promo=rateSchedule.winterGetaway;
 if(promo&&arrival===promo.arrival&&departure===promo.departure)
  return {nights,rate:promo.label+' · January 1 to January 31, 2027',promo:true,snowbird:false,rent:promo.price,cleaning:null,bookingFee:null,tax:null,total:promo.price};
 const stayNights=Array.from({length:nights},(_,i)=>addDays(arrival,i));
 const snowbird=nights>=rateSchedule.snowbird.minimumNights&&stayNights.every(d=>inWindow(d,rateSchedule.snowbird.start,rateSchedule.snowbird.end));
 let rent=0, rate='';
 if(snowbird){
  const monthly=nights>=rateSchedule.snowbird.longStayNights?rateSchedule.snowbird.longStayMonthly:rateSchedule.snowbird.monthly;
  rent=Math.round(nights/rateSchedule.snowbird.monthNights*monthly);
  rate=rateSchedule.snowbird.label+' · '+nights+' nights · '+money(monthly)+'/month prorated';
  return {nights,rate,snowbird:true,rent,cleaning:null,bookingFee:null,tax:null,total:rent};
 }else{
  const groups=[];
  for(const night of stayNights){
   const season=rateSchedule.seasons.find(item=>inWindow(night,item.start,item.end));
   if(!season)return null;
   rent+=season.nightly;
   const last=groups[groups.length-1];
   if(last&&last.label===season.label){last.nights+=1;last.amount+=season.nightly;}
   else groups.push({label:season.label,nights:1,rate:season.nightly,amount:season.nightly});
  }
  rate=groups.map(group=>group.label+' · '+group.nights+(group.nights===1?' night':' nights')+' · '+money(group.rate)+'/night').join('; ');
 }
 return {nights,rate,snowbird:false,...allInFromRent(rent,nights)};
}
async function rate(env,ip){
 const e=new TextEncoder(),d=Math.floor(Date.now()/DAY);
 const k=await crypto.subtle.importKey('raw',e.encode(env.GUESTBOOK_RATE_KEY),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=await crypto.subtle.sign('HMAC',k,e.encode('booking:'+d+':'+ip));
 const id=Array.from(new Uint8Array(sig),a=>a.toString(16).padStart(2,'0')).join('');
 const row=await env.GUESTBOOK_DB.prepare('INSERT INTO guestbook_limits(client_key,window,n) VALUES(?,?,1) ON CONFLICT(client_key,window) DO UPDATE SET n=n+1 RETURNING n').bind(id,d).first();
 await env.GUESTBOOK_DB.prepare('DELETE FROM guestbook_limits WHERE window < ?').bind(d-1).run();
 return row?.n<=5;
}
async function checkDates(ctx,a,b){
 const months=[...new Set(Array.from({length:b-a+1},(_,i)=>iso(a+i).slice(0,7)))];
 const data=await Promise.all(months.map(async m=>{
  const url=new URL('/api/availability',ctx.request.url);url.searchParams.set('month',m);
  const r=await calendar({request:new Request(url),env:ctx.env,waitUntil:p=>ctx.waitUntil(p)});
  if(!r.ok)throw Error('No current availability');
  const d=await r.json();
  if(!d.days||!Number.isFinite(Date.parse(d.checkedAt)))throw Error('No current availability');
  return d.days;
 }));
 const days=Object.assign({},...data),arrive=days[iso(a)],depart=days[iso(b)];
 if(!arrive?.arrive||!depart?.depart||(arrive.min&&b-a<arrive.min)||(arrive.max&&b-a>arrive.max))return false;
 for(let i=a;i<b;i++)if(!days[iso(i)]?.stay)return false;
 return true;
}
async function parse(req){
 if(!req.body)return null;
 const reader=req.body.getReader(),chunks=[];let bytes=0;
 while(true){
  const r=await reader.read();if(r.done)break;
  bytes+=r.value.byteLength;
  if(bytes>4096){await reader.cancel();return null;}
  chunks.push(r.value);
 }
 const body=new Uint8Array(bytes);let i=0;for(const c of chunks){body.set(c,i);i+=c.length;}
 return JSON.parse(new TextDecoder().decode(body));
}
export async function onRequestPost(ctx){
 const {env,request}=ctx;
 const url=new URL(request.url);
 if(!validHost(request)||request.headers.get('Origin')!==url.origin)return fail(403,'Open the booking form on Beach Stay Seaspray.');
 const testHash=env.BOOKING_TEST_HASH;
 const supplied=request.headers.get('X-Booking-Launch-Test')||'';
 let testMode=false;
 if(env.BOOKING_OPEN!=='true'&&/^[a-f0-9]{64}$/.test(testHash||'')&&/^[A-Za-z0-9_-]{48,96}$/.test(supplied)){
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(supplied))),b=>b.toString(16).padStart(2,'0')).join('');
  testMode=Array.from(testHash).reduce((different,c,i)=>different|(c.charCodeAt(0)^digest.charCodeAt(i)),0)===0;
 }
 if(!ready(env)||(!testMode&&env.BOOKING_OPEN!=='true'))return fail(503,'Online stay requests are not open yet.');
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return fail(415,'Use the booking request form.');
 let p;try{p=await parse(request);}catch{}
 if(!p||p.website)return fail(400,'Please check your request.');
 const take=(x,n)=>typeof x==='string'&&x.trim().length<=n?x.trim():'';
 const name=testMode?'TEST Guest':take(p.name,100),email=testMode?'test@example.com':take(p.email,254),rawPhone=testMode?'850-555-0142':take(p.phone,32),phone=rawPhone.replace(/[^\d+(). -]/g,'');
 const guests=testMode?2:Number(p.guests);
 const bringingDog=testMode?'':take(p.bringingDog,8).toLowerCase();
 const dogCount=testMode?'':String(p.dogCount??'').trim();
 const dogWeight=testMode?'':take(p.dogWeight,40);
 const dogBreed=testMode?'':take(p.dogBreed,80);
 let notes=testMode?'Synthetic launch test. Please ignore; no action requested.':take(p.notes,800);
 const a=day(p.checkIn),b=day(p.checkOut),today=day(local.format(new Date()));
 if(!name||/[\x00-\x1f\x7f]/.test(name)||!goodEmail(email)||phone!==rawPhone||(phone.replace(/\D/g,'').length<7)||!Number.isInteger(guests)||guests<1||guests>8)
  return fail(400,'Enter your name, a valid email address, a phone number, and a guest count between 1 and 8.');
 if(bringingDog&&bringingDog!=='yes'&&bringingDog!=='no')
  return fail(400,'Tell us whether you are bringing a dog.');
 if(bringingDog==='yes'){
  const pounds=Number((dogWeight.match(/\d+(?:\.\d+)?/)||[])[0]);
  if(!['1','2'].includes(dogCount)||!dogWeight||/[\x00-\x1f\x7f]/.test(dogWeight)||!dogBreed||/[\x00-\x1f\x7f]/.test(dogBreed))
   return fail(400,'Enter how many dogs, their weight, and breed.');
  if(Number.isFinite(pounds)&&pounds>30)
   return fail(400,'Each dog must be 30 lbs or less.');
 }
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<=today||b>today+400||b-a<1||b-a>62)
  return fail(400,'Choose valid check-in and checkout dates on the calendar.');
 const ip=request.headers.get('CF-Connecting-IP');if(!ip)return fail(429,'Please try again later.');
 try{if(!(await rate(env,ip)))return fail(429,'Too many requests today. Please try again tomorrow.');}
 catch{return fail(503,'The request form is temporarily unavailable. Please try again later.');}
 let verified=false;
 try{
  verified=await checkDates(ctx,a,b);
  if(!verified)return fail(409,'The latest Seaspray calendar does not show these dates as available for this stay. Refresh the calendar and choose new dates.');
 }catch{} // An inquiry does not reserve inventory. Tell the hosts to recheck an unavailable source.
 const id=crypto.randomUUID().slice(0,8).toUpperCase();
 const ownerLink='https://beachstayseaspray.com/owner-rates#'+new URLSearchParams({arrival:iso(a),departure:iso(b),ref:id}).toString();
 const subject=(testMode?'TEST: ':'')+'New 202C stay request | '+iso(a)+' to '+iso(b)+' | '+id;
 const estimate=stayEstimate(iso(a),iso(b));
 let savingsLine='';
 if(estimate&&!estimate.snowbird&&!estimate.promo){
  try{
   const rateUrl=new URL('/api/202c-rates',request.url);
   rateUrl.searchParams.set('arrival',iso(a));
   rateUrl.searchParams.set('departure',iso(b));
   rateUrl.searchParams.set('guests',String(guests));
   const rateResponse=await seasprayRates({request:new Request(rateUrl)});
   const rateBody=await rateResponse.json();
   const seasprayRent=Number(rateBody?.quote?.listedRent)/100;
   if(rateBody?.verified&&seasprayRent>0){
    const seaspray=allInFromRent(seasprayRent,estimate.nights);
    const amount=roundCents(seaspray.total-estimate.total);
    const percent=seaspray.total?amount/seaspray.total:0;
    if(amount>=1&&percent>=0.01)savingsLine='Seaspray savings: Save '+Math.round(percent*100)+'% ('+money(amount)+') vs. Seaspray all-in total '+money(seaspray.total);
   }
  }catch{}
 }
 const estimateLines=!estimate?[]:estimate.promo
  ?['','Estimate only, not a final total:','Rate: '+estimate.rate,'January special: '+money(estimate.total),'Stay details: confirm when reviewing this request']
  :estimate.snowbird
  ?['','Estimate only, not a final total:','Rate: '+estimate.rate,'Rent: '+money(estimate.rent),'Monthly cleaning, booking fee, and tax: Seaspray front desk confirms']
  :['','Estimate only, not a final total:','Rate: '+estimate.rate,'Rent: '+money(estimate.rent),'Cleaning fee: '+money(estimate.cleaning),'Booking fee: '+money(estimate.bookingFee),'Taxes 13%: '+money(estimate.tax),'Estimated All-in Total: '+money(estimate.total),...(savingsLine?[savingsLine]:[])];
 const dogLine=bringingDog==='yes'?'Bringing a dog: Yes ('+dogCount+' '+(dogCount==='1'?'dog':'dogs')+', '+dogWeight+', '+dogBreed+')':bringingDog==='no'?'Bringing a dog: No':'';
 if(dogLine&&!notes.includes('Bringing a dog:'))notes=notes?notes+'\n'+dogLine:dogLine;
 const dogLines=bringingDog==='yes'?['Dogs: Yes','Dog count: '+dogCount,'Dog weight: '+dogWeight,'Dog breed: '+dogBreed]:bringingDog==='no'?['Dogs: No']:[];
 const message=[(testMode?'TEST ONLY: ':'')+'New booking request for Seaspray Unit 202C','Reference: '+id,'Compare rates and draft a proposal: '+ownerLink,'','Check-in: '+iso(a),'Checkout: '+iso(b),'Nights: '+(b-a),'Guests: '+guests,...dogLines,'Availability: '+(verified?'Checked when the request was submitted. Recheck before offering a stay.':'Could not be rechecked automatically. Verify dates with Seaspray before offering a stay.'),...estimateLines,'','Guest: '+name,'Email: '+email,'Phone: '+phone,'','Notes: '+(notes||'None'),'','This is a request only. No payment, reservation, or referral was submitted.'].join('\n');
 try{
  const r=await env.BOOKING_MAILER.fetch('https://booking-mail.internal/deliver',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subject,text:message})});
  const sent=await r.json().catch(()=>null);
  if(r.ok&&sent?.ok===true)return answer(201,{id});
  if(testMode)return answer(424,{providerStatus:r.status,code:/^[A-Za-z0-9_]{1,80}$/.test(sent?.code||'')?sent.code:'unconfirmed',reference:id});
 }catch{if(testMode)return answer(424,{providerStatus:'unavailable',reference:id});}
 return fail(502,'We couldn’t verify that your request reached both hosts. Your stay is not reserved. Please use Guest Help before sending again.');
}

