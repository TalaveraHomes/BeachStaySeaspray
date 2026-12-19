import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestPost as post,onRequestGet as get} from '../../functions/api/stay-request.js';
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const iso=n=>new Date(Date.parse(today+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const domain='https://beachstayseaspray.com';
const addresses=['owner1@example.test','owner2@example.test'];
const env={BOOKING_OPEN:'true',BOOKING_CF_ACCOUNT:'a'.repeat(32),BOOKING_EMAIL_TOKEN:'fake-token',BOOKING_SENDER:'notifications@example.test',
 BOOKING_OWNER_1:addresses[0],BOOKING_OWNER_2:addresses[1],GUESTBOOK_RATE_KEY:'a'.repeat(32),
 GUESTBOOK_DB:{prepare:()=>({bind:()=>({first:async()=>({n:1}),run:async()=>({success:true})})})}};
const booking={checkIn:iso(8),checkOut:iso(11),name:'Test Guest',email:'guest@example.test',phone:'555-010-0199',guests:'2',notes:'Synthetic only.',website:''};
const context=(p={},override={},opts={})=>({env:{...env,...override},request:new Request((opts.host||domain)+'/api/stay-request',{
 method:'POST',headers:{'Origin':opts.origin||domain,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify({...booking,...p})}),waitUntil:()=>{}});
let sent=[], mode='good';
const restore=globalThis.fetch;
globalThis.fetch=async (url,opt)=>{
 if(String(url).includes('api.cloudflare.com')){
  let msg=JSON.parse(opt.body);sent.push(msg);
  const delivered=mode==='partial'?[addresses[0]]:addresses;
  return Response.json({success:true,result:{message_id:'fake-message',delivered}});
 }
 assert.match(String(url),/seaspraycondos.com/);
 if(mode==='down')return new Response(null,{status:503});
 return Response.json(Array.from({length:35},(_,i)=>({date:iso(i+1),property_id:'SXRlbTo1Njk4Nw==',disable_check_in:false,disable_check_out:false,mlos:3,
 status:mode==='blocked'&&i===9?'booked':null})));
};
test.after(()=>{globalThis.fetch=restore;});
test('valid stay includes dates and contact details, and goes to exactly both owners',async()=>{
 const r=await post(context());assert.equal(r.status,201);assert.match((await r.json()).id,/^[A-F0-9]{8}$/);
 assert.deepEqual(sent[0].to,addresses);assert.match(sent[0].text,/Test Guest/);assert.match(sent[0].text,/guest@example.test/);assert.match(sent[0].text,/555-010-0199/);
 assert.match(sent[0].text,new RegExp(booking.checkIn));assert.match(sent[0].text,new RegExp(booking.checkOut));assert.match(sent[0].text,/No payment/);
});
test('fails closed without configuration and hides form on the preview host',async()=>{
 assert.equal((await get(context()).json()).open,true);
 assert.equal((await get(context({}, {BOOKING_OPEN:'false'})).json()).open,false);
 assert.equal((await get(context({}, {}, {host:'https://preview.pages.dev'})).json()).open,false);
 assert.equal((await post(context({}, {BOOKING_EMAIL_TOKEN:undefined}))).status,503);
});
test('rejects forged origins, spam, bad dates, invalid email and invalid guest counts',async()=>{
 for(const [p,status,opts] of [[{},403,{origin:'https://example.test'}],[{website:'spam'},400],[{checkIn:'2026-02-29'},400],[{email:'bad'},400],[{phone:''},400],[{guests:9},400],[{checkIn:iso(0)},400]]){
  assert.equal((await post(context(p,{},opts))).status,status);
 }
 assert.equal(sent.length,1);
});
test('blocks recently verified conflicts and flags live-feed outages for the owners',async()=>{
 assert.equal((await post(context({checkOut:iso(10)}))).status,409);
 mode='blocked';assert.equal((await post(context())).status,409);
 mode='down';assert.equal((await post(context())).status,201);
 assert.equal(sent.length,2);assert.match(sent.at(-1).text,/Could not be rechecked automatically/);
});
test('does not report success when email provider accepts only one address',async()=>{
 mode='partial';assert.equal((await post(context())).status,502);
});

test('closed launch test requires a matching secret and sends fake contacts only',async()=>{
 mode='good';
 const base=context({},{BOOKING_OPEN:'false',BOOKING_TEST_HASH:createHash('sha256').update('b'.repeat(64)).digest('hex')});
 assert.equal((await post(base)).status,503);
 const auth=context({name:'Should not appear',email:'real@example.test',phone:'512-555-0111'},{BOOKING_OPEN:'false',BOOKING_TEST_HASH:createHash('sha256').update('b'.repeat(64)).digest('hex')});
 auth.request.headers.set('X-Booking-Launch-Test','b'.repeat(64));
 assert.equal((await post(auth)).status,201);
 assert.match(sent.at(-1).subject,/^TEST:/);
 assert.match(sent.at(-1).text,/test@example.com/);
 assert.doesNotMatch(sent.at(-1).text,/real@example.test/);
});
