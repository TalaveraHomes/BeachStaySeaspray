import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestPost as post,onRequestGet as get} from '../../functions/api/stay-request.js';
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const iso=n=>new Date(Date.parse(today+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const domain='https://beachstayseaspray.com';
const bookedDates=()=>({
 unit:'202C',start:iso(1),end:iso(40),syncedAt:'2026-12-21T14:21:00Z',minimumNights:3,
 booked:mode==='blocked'?[iso(9)]:[],
 noCheckIn:mode==='blocked'?[iso(9)]:[],
 noCheckOut:mode==='blocked'?[iso(9)]:[ ]
});
const env={BOOKING_OPEN:'true',AVAILABILITY_LIVE:'false',GUESTBOOK_RATE_KEY:'a'.repeat(32),BOOKING_MAILER:{fetch:async(url,opt)=>{
 assert.equal(url,'https://booking-mail.internal/deliver');sent.push(JSON.parse(opt.body));
 return mode==='partial'?Response.json({ok:false,code:'unconfirmed'},{status:424}):Response.json({ok:true});
 }},
 GUESTBOOK_DB:{prepare:()=>({bind:()=>({first:async()=>({n:1}),run:async()=>({success:true})})})},
 ASSETS:{fetch:async()=>{
  if(mode==='down')return new Response('missing',{status:404});
  return Response.json(bookedDates());
 }}};
const booking={checkIn:iso(8),checkOut:iso(11),name:'Test Guest',email:'guest@example.test',phone:'555-010-0199',guests:'2',notes:'Synthetic only.',website:''};
const context=(p={},override={},opts={})=>({env:{...env,...override},request:new Request((opts.host||domain)+'/api/stay-request',{
 method:'POST',headers:{'Origin':opts.origin||domain,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify({...booking,...p})}),waitUntil:()=>{}});
let sent=[], mode='good';
test('valid stay includes dates and contact details, and uses private delivery without accepting recipient overrides',async()=>{
 const r=await post(context());assert.equal(r.status,201);assert.match((await r.json()).id,/^[A-F0-9]{8}$/);
 assert.equal(sent[0].to,undefined);assert.match(sent[0].text,/Test Guest/);assert.match(sent[0].text,/guest@example.test/);assert.match(sent[0].text,/555-010-0199/);
 assert.match(sent[0].text,new RegExp(booking.checkIn));assert.match(sent[0].text,new RegExp(booking.checkOut));assert.match(sent[0].text,/No payment/);
 assert.match(sent[0].text,/Estimate only, not a final total/);assert.match(sent[0].text,/Cleaning fee: \$120/);assert.match(sent[0].text,/Taxes 13%:/);assert.match(sent[0].text,/Estimated All-in Total: \$/);assert.doesNotMatch(sent[0].text,/Welcome credit|First-time guest/); assert.ok(sent[0].text.length<=2200);
 assert.doesNotMatch(sent[0].text,/Dogs:|Bringing a dog:/);
});
test('dog details are included in the owner email and notes',async()=>{
 const r=await post(context({bringingDog:'yes',dogCount:'2',dogWeight:'18 lbs',dogBreed:'Miniature Goldendoodle',notes:'Late arrival'}));
 assert.equal(r.status,201);
 const text=sent.at(-1).text;
 assert.match(text,/Dogs: Yes/);
 assert.match(text,/Dog count: 2/);
 assert.match(text,/Dog weight: 18 lbs/);
 assert.match(text,/Dog breed: Miniature Goldendoodle/);
 assert.match(text,/Notes: Late arrival\nBringing a dog: Yes \(2 dogs, 18 lbs, Miniature Goldendoodle\)/);
 assert.ok(text.length<=2200);
});
test('rejects incomplete or overweight dog details',async()=>{
 assert.equal((await post(context({bringingDog:'yes'}))).status,400);
 assert.equal((await post(context({bringingDog:'yes',dogCount:'3',dogWeight:'18 lbs',dogBreed:'Mix'}))).status,400);
 assert.equal((await post(context({bringingDog:'yes',dogCount:'1',dogWeight:'40 lbs',dogBreed:'Mix'}))).status,400);
 assert.equal((await post(context({bringingDog:'maybe'}))).status,400);
});
test('fails closed without configuration and hides form on the preview host',async()=>{
 assert.equal((await get(context()).json()).open,true);
 assert.equal((await get(context({}, {BOOKING_OPEN:'false'})).json()).open,false);
 assert.equal((await get(context({}, {}, {host:'https://preview.pages.dev'})).json()).open,false);
 assert.equal((await post(context({}, {BOOKING_MAILER:undefined}))).status,503);
});
test('rejects forged origins, spam, bad dates, invalid email and invalid guest counts',async()=>{
 for(const [p,status,opts] of [[{},403,{origin:'https://example.test'}],[{website:'spam'},400],[{checkIn:'2026-02-29'},400],[{email:'bad'},400],[{phone:''},400],[{guests:9},400],[{checkIn:iso(0)},400]]){
  assert.equal((await post(context(p,{},opts))).status,status);
 }
 assert.equal(sent.length,2);
});
test('blocks synced booked-date conflicts and flags a missing availability file for the owners',async()=>{
 assert.equal((await post(context({checkOut:iso(10)}))).status,409);
 mode='blocked';assert.equal((await post(context())).status,409);
 mode='down';assert.equal((await post(context())).status,201);
 assert.equal(sent.length,3);assert.match(sent.at(-1).text,/Could not be rechecked automatically/);
});
test('does not report success when the private mail service does not confirm acceptance',async()=>{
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
