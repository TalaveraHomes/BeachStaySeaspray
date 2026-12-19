import test from 'node:test';
import assert from 'node:assert/strict';
import {today,add,empty,validate,buildQuote,referralFormFees,feeFor} from '../../functions/_booking/pricing.js';
import {onRequestGet} from '../../functions/api/202c-pricing.js';
const start=add(today(),6),end=add(start,3),property='SXRlbTo1Njk4Nw==',guestCount=2;
const data={property_id:property,currency:'USD',start_date:start,end_date:end,adults:guestCount,
 unavailable:false,error:'',empty_quote_result:false,has_valid_booking_policy:true,advance_booking_window_is_valid:true,
 dates:[0,1,2].map(i=>({property_id:property,date:add(start,i),rate:158,unavailable:false})),
 cost_summary:{item:{subtotal:{deal:472}},fees:{subtotal:{deal:195}},total_tax_amount:76.96000000001,total:{deal:743.96}}};
const verified={...empty,enabled:true,cleaning:12000,bookingNight:2500,bookingCap:35000,other:0,feeExpires:add(today(),30),feeSource:'Test quote only',maxNights:14};
test('uses exact stay subtotal (not nightly feed) and shows mandatory fees with rent discount',()=>{
 const result=buildQuote(data,start,end,verified,guestCount);
 assert.equal(result.regular,47200);assert.equal(result.direct,42480);assert.equal(result.fees,19500);assert.equal(result.total,61980);assert.equal(result.savings,4720);
 for(const bad of [{unavailable:true},{property_id:'another'},{start_date:today()},{adults:3},{cost_summary:{...data.cost_summary,total:{deal:700}}}]){
  assert.equal(buildQuote({...data,...bad},start,end,verified,guestCount),null);
 }
});
test('owner specials override the 10% only for matching full stays and never stack',()=>{
 const approved=validate({...verified,promos:[{start,end,bps:1500}]});
 assert.equal(buildQuote(data,start,end,approved,guestCount).direct,40120);
 const partial=validate({...verified,promos:[{start:add(start,1),end,bps:1500}]});
 assert.equal(buildQuote(data,start,end,partial,guestCount).direct,42480);
 assert.equal(validate({...verified,promos:[{start,end,bps:800}]}),null);
 assert.equal(validate({...verified,promos:[{start,end,bps:1200},{start:add(start,1),end,bps:1500}]}),null);
 assert.equal(validate({...verified,other:null}),null);
 assert.equal(buildQuote(data,start,end,{...verified,feeExpires:today()},guestCount),null);
});
test('quote route never fetches or displays prices until enabled and fees verified',async()=>{
 const request=new Request('https://beachstayseaspray.com/api/202c-pricing?arrival='+start+'&departure='+end+'&guests=2');
 let fetches=0;const original=globalThis.fetch;
 globalThis.fetch=async url=>{fetches++;assert.match(String(url),/\/property-items\/search\?/);return Response.json(data);};
 try{
  const ctx={request,env:{},waitUntil(){}};
  assert.equal((await(await onRequestGet(ctx)).json()).enabled,false);
  ctx.env={BOOKING_PRICING_PUBLIC:'true',GUESTBOOK_DB:{prepare:()=>({first:async()=>({config:JSON.stringify({...verified,bookingNight:null})})})}};
  assert.equal((await(await onRequestGet(ctx)).json()).enabled,false);assert.equal(fetches,0);
  ctx.env.GUESTBOOK_DB.prepare=()=>({first:async()=>({config:JSON.stringify(verified)})});
  assert.equal((await(await onRequestGet(ctx)).json()).quote.total,61980);assert.equal(fetches,1);
 }finally{globalThis.fetch=original;}
});

test('form fee preset applies capped fees and fails closed when the stay quote disagrees',()=>{
 assert.equal(feeFor(3,referralFormFees),19500);
 assert.equal(feeFor(14,referralFormFees),47000);
 assert.equal(feeFor(15,referralFormFees),47000);
 const changed={...data,cost_summary:{...data.cost_summary,fees:{subtotal:{deal:200}},total:{deal:748.96}}};
 assert.equal(buildQuote(changed,start,end,verified,guestCount),null);
 assert.equal(buildQuote(changed,start,end,{...verified,checkPublishedFees:false},guestCount).total,61980);
 assert.equal(validate({...verified,checkPublishedFees:'true'}),null);
});
