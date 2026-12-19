import {onRequestGet as calendar} from './availability.js';

const sites=new Set(['beachstayseaspray.com','www.beachstayseaspray.com']);
const emailPattern=/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const DAY=86400000;
const answer=(status,value)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status,message)=>answer(status,{message});
const goodEmail=s=>typeof s==='string'&&s.length<=254&&emailPattern.test(s);
const addressList=env=>[env.BOOKING_OWNER_1,env.BOOKING_OWNER_2];
function ready(env){
 const owners=addressList(env);
 return env.GUESTBOOK_DB&&env.GUESTBOOK_RATE_KEY?.length>=32&&
 /^[a-f0-9]{32}$/.test(env.BOOKING_CF_ACCOUNT||'')&&env.BOOKING_EMAIL_TOKEN&&
 goodEmail(env.BOOKING_SENDER)&&owners.every(goodEmail)&&owners[0].toLowerCase()!==owners[1].toLowerCase();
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
  const r=await calendar({request:new Request(url),waitUntil:p=>ctx.waitUntil(p)});
  if(!r.ok)throw Error('No current availability');
  const d=await r.json();
  if(d.snapshot||!d.days||Date.now()-Date.parse(d.checkedAt)>5*60000)throw Error('No current availability');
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
 if(testMode&&p.inspect==='verify'){
  try{
   const r=await fetch('https://api.cloudflare.com/client/v4/user/tokens/verify',{
    headers:{'Authorization':'Bearer '+env.BOOKING_EMAIL_TOKEN},signal:AbortSignal.timeout(8000),redirect:'error'});
   const p=await r.json();
   return answer(200,{credentialStatus:r.status,active:r.ok&&p.success===true&&p.result?.status==='active'});
  }catch(e){return answer(200,{credentialStatus:'unavailable',type:e?.name==='TimeoutError'?'timeout':'response'});}
 }
 const take=(x,n)=>typeof x==='string'&&x.trim().length<=n?x.trim():'';
 const name=testMode?'TEST Guest':take(p.name,100),email=testMode?'test@example.com':take(p.email,254),rawPhone=testMode?'850-555-0142':take(p.phone,32),phone=rawPhone.replace(/[^\d+(). -]/g,'');
 const guests=testMode?2:Number(p.guests),notes=testMode?'Synthetic launch test. Please ignore; no action requested.':take(p.notes,500);
 const a=day(p.checkIn),b=day(p.checkOut),today=day(local.format(new Date()));
 if(!name||/[\x00-\x1f\x7f]/.test(name)||!goodEmail(email)||phone!==rawPhone||(phone.replace(/\D/g,'').length<7)||!Number.isInteger(guests)||guests<1||guests>8)
  return fail(400,'Enter your name, a valid email address, a phone number, and a guest count between 1 and 8.');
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
 const subject=(testMode?'TEST: ':'')+'New 202C stay request | '+iso(a)+' to '+iso(b)+' | '+id;
 const message=[(testMode?'TEST ONLY: ':'')+'New booking request for Seaspray Unit 202C','Reference: '+id,'','Check-in: '+iso(a),'Checkout: '+iso(b),'Nights: '+(b-a),'Guests: '+guests,'Availability: '+(verified?'Checked when the request was submitted. Recheck before offering a stay.':'Could not be rechecked automatically. Verify dates with Seaspray before offering a stay.'),'','Guest: '+name,'Email: '+email,'Phone: '+phone,'','Notes: '+(notes||'None'),'','This is a request only. No payment, reservation, or referral was submitted.'].join('\n');
 const to=addressList(env);
 try{
  const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+env.BOOKING_CF_ACCOUNT+'/email/sending/send',{
   method:'POST',headers:{'Authorization':'Bearer '+env.BOOKING_EMAIL_TOKEN,'Content-Type':'application/json'},
   body:JSON.stringify({to,from:env.BOOKING_SENDER,subject,text:message}),signal:AbortSignal.timeout(12000),redirect:'error'});
  const p=await r.json().catch(()=>null),m=p?.result;
  const accepted=new Set([...(m?.delivered||[]),...(m?.queued||[])].map(x=>String(x).toLowerCase()));
  if(r.ok&&p?.success&&m?.message_id&&to.every(x=>accepted.has(x.toLowerCase())))return answer(201,{id});
  if(testMode)return answer(424,{providerStatus:r.status,accepted:accepted.size,code:p?.errors?.flatMap(x=>Number.isInteger(x?.code)?[x.code]:[])||[],reference:id});
 }catch(e){if(testMode)return answer(424,{providerStatus:'unavailable',type:e?.name==='TimeoutError'?'timeout':'response',reference:id});}
 return fail(502,'We couldn’t verify that your request reached both hosts. Your stay is not reserved. Please use Guest Help before sending again.');
}
