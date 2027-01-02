import test from 'node:test';
import assert from 'node:assert/strict';
import {curatedSearch} from '../../guide/catalog.js';
import {parseIcs,parseRss,onRequestGet as events} from '../../functions/api/local-events.js';
import {onRequestGet as search,inArea} from '../../functions/api/local-search.js';
import {onRequestGet as place} from '../../functions/api/local-place.js';

test('editorial search covers food and activity requests',()=>{
 for(const q of ['breakfast','pizza','oysters','BBQ','ice cream','chicken parm'])assert.ok(curatedSearch(q,'dining').length,q);
 for(const q of ['dolphins','rainy day','fishing','crab island'])assert.ok(curatedSearch(q,'activities').length,q);
 assert.equal(curatedSearch('pizza','activities').length,0);
});
test('public calendar parsing handles folded ICS and inclusive all-day end',()=>{
 const a=parseIcs('BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nSUMMARY:Beach festival\r\nDTSTART;VALUE=DATE:20270305\r\nDTEND;VALUE=DATE:20270307\r\nLOCATION:Beach\\, FL\r\nEND:VEVENT\r\nEND:VCALENDAR');
 assert.equal(a[0].date,'2027-03-05');assert.equal(a[0].end,'2027-03-06');assert.equal(a[0].location,'Beach, FL');
 const b=parseRss('<item><title>03/05/2027 - Music &amp; More</title><link>https://www.fwbchamber.org/events/details/music</link></item>');
 assert.equal(b[0].title,'Music & More');assert.equal(b[0].date,'2027-03-05');
});
test('unconfigured providers do not expose secrets or invented ratings',async()=>{
 const r=await search({request:new Request('https://example.test/api/local-search?q=pizza'),env:{}});
 const d=await r.json();assert.equal(d.mode,'snapshot');assert.ok(d.results.length);assert.ok(d.results.every(p=>p.rating==null));
 const p=await place({request:new Request('https://example.test/api/local-place?id=abcde'),env:{}});assert.equal(p.status,503);
 assert.equal(inArea({latitude:0,longitude:0}),false);
});
test('calendar validates dates and reports source failures',async()=>{
 assert.equal((await events({request:new Request('https://example.test/api/local-events?month=bad')})).status,400);
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async url=>{
   const s=String(url);
   if(s.includes('iCalendar'))return new Response('BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Festival\nDTSTART:20270305T100000\nDTEND:20270305T120000\nEND:VEVENT\nEND:VCALENDAR');
   if(s.includes('UpcomingEvents.rss'))return new Response('<rss><item><title>03/06/2027 - Music</title><link>https://www.fwbchamber.org/events/details/music</link></item></rss>');
   throw Error('source unavailable');
  };
  const r=await events({request:new Request('https://example.test/api/local-events?month=2027-03')});const d=await r.json();
  assert.equal(d.partial,true);assert.ok(d.events.some(e=>e.title==='Music'));assert.ok(d.events.some(e=>e.title==='Festival'));
 }finally{globalThis.fetch=original;}
});

test('everyday activity and pet searches return relevant local options',()=>{
 const cases=[
  ['Jetski','activities','Destiny Water Adventures'],['Go kart','activities','The Track Destin'],
  ['Movies','activities','AMC Destin Commons 14'],['Golfing','activities','Fort Walton Beach Golf Club'],
  ['Playground','activities','Captain Leonard Destin Park'],['Waffles','dining','Café Destin'],
  ['Dogs allowed','activities','Nancy Weidenhamer Dog Park'],['dog friendly restaurants','dining','Pazzo Italiano']
 ];
 for(const [q,kind,name] of cases)assert.ok(curatedSearch(q,kind).some(p=>p.name===name),q);
 assert.ok(curatedSearch('dog friendly restaurants','dining').every(p=>p.policyUrl));
 assert.ok(!curatedSearch('Golfing','activities').some(p=>p.name==='The Track Destin'));
 assert.ok(!curatedSearch('chicken parm','dining').some(p=>p.name==='Tailfins Waterfront Grill'));
});

import {parseIntent,kindForIntent,rankLocal,applyLiveFilters,intentSummary} from '../../guide/intent.js';
test('conversational queries, refinements, routing and honest constraints',()=>{
 const i=parseIntent('Where can we get breakfast with a dog friendly patio?');
 assert.equal(kindForIntent(i,'activities'),'dining');
 assert.deepEqual(i.filters,['dog','outdoor']);
 assert.ok(rankLocal(i,'dining').some(p=>p.name==='Another Broken Egg Cafe'));
 assert.ok(rankLocal(i,'dining').every(p=>p.policyUrl));
 const follow=parseIntent('With dogs','breakfast');
 assert.deepEqual(follow.topics,['breakfast']);assert.equal(follow.refinement,true);
 assert.ok(rankLocal(follow,'dining').some(p=>p.name==='Another Broken Egg Cafe'));
 assert.equal(parseIntent('waffels').topics[0],'waffles');
 assert.equal(parseIntent('events this weekend').event,true);
 assert.equal(parseIntent('golf in Fort Walton Beach').area,'Fort Walton Beach');
 assert.ok(parseIntent('pizza under $20').unsupported);
 assert.equal(rankLocal(parseIntent('open now','pizza'),'dining').length,0);
 assert.deepEqual(applyLiveFilters([{name:'Unknown'},{name:'Open',openNow:true}],parseIntent('open now')).map(p=>p.name),['Open']);
 assert.ok(!rankLocal(parseIntent('indoor activities for kids'),'activities').some(p=>p.name==='The Track Destin'));
 assert.match(intentSummary(follow),/Dog-friendly/);
});
test('search endpoint routes calendar and carries context without a provider',async()=>{
 const r=await search({request:new Request('https://example.test/api/local-search?q=With%20dogs&prior=breakfast&kind=activities'),env:{}});
 const d=await r.json();assert.equal(d.kind,'dining');assert.equal(d.refinement,true);assert.ok(d.results.length);
 const e=await search({request:new Request('https://example.test/api/local-search?q=events%20this%20weekend'),env:{}});
 assert.equal((await e.json()).mode,'calendar');
});

test('a new broad category does not inherit the last search',()=>{
 const i=parseIntent('indoor activities for kids','breakfast');
 assert.equal(i.refinement,false);assert.deepEqual(i.topics,[]);
 assert.ok(rankLocal(i,'activities').some(p=>p.name==='AMC Destin Commons 14'));
});

test('menu searches use published dish evidence and meal times, not generic categories',()=>{
 const cases=[['Fajitas','Pepito’s Mexican Restaurant'],['Great appetizers','The Shack'],['Breakfast for dinner','Waffle House #91']];
 for(const [q,name] of cases){
  const i=parseIntent(q),r=rankLocal(i,kindForIntent(i,'activities'));
  assert.ok(r.some(p=>p.name===name),q);assert.ok(r.every(p=>p.menuSource&&p.menuItems.length),q);
 }
 const breakfast=rankLocal(parseIntent('Breakfast for dinner'),'dining');
 assert.ok(!breakfast.some(p=>p.name==='Cafe Destin'));
 assert.equal(parseIntent('what about fajitas','breakfast for dinner').refinement,false);
 assert.ok(rankLocal(parseIntent('fajitas in Fort Walton Beach'),'dining').every(p=>p.area==='Fort Walton Beach'));
});
test('menu endpoint returns evidence rather than generic dinner matches',async()=>{
 const r=await search({request:new Request('https://example.test/api/local-search?q=breakfast%20for%20dinner'),env:{}});
 const d=await r.json();assert.equal(d.mode,'menu');assert.ok(d.results.length);assert.ok(d.results.every(p=>p.menuKeys.includes('breakfast-evening')));
});

import {snapshotInfo,snapshotRecords} from '../../guide/snapshot.js';
test('seasonal snapshot is source-linked and has no copied ratings',()=>{
 assert.match(snapshotInfo.version,/^\d{4}-\d{2}-\d{2}$/);
 assert.ok(snapshotRecords.length>=20);
 for(const p of snapshotRecords){assert.match(p.sourceUrl,/^https:\/\//);assert.equal(p.sourceChecked,snapshotInfo.checked);assert.equal(p.rating,undefined);}
});
test('seasonal records support new venue and menu searches without external calls',async()=>{
 const original=globalThis.fetch;globalThis.fetch=()=>{throw Error('Paid provider must not be called');};
 try{
  for(const [q,kind,name] of [['waterfront oysters','dining','The Boathouse Oyster Bar'],['Wood Foot Beer Co','dining','Wood Foot Beer Co.'],['fajitas','dining','Rockin’ Tacos Grill & Tequila Bar'],['Henderson Beach State Park','activities','Henderson Beach State Park']]){
   const r=await search({request:new Request('https://example.test/api/local-search?'+new URLSearchParams({q,kind})),env:{GUIDE_PLACES_ENABLED:'true',GOOGLE_PLACES_API_KEY:'not-used'}});
   const d=await r.json();assert.ok(d.results.some(p=>p.name===name),q);assert.equal(d.snapshot.version,'2027-01-01');
  }
 }finally{globalThis.fetch=original;}
});

test('combined interests require both, not a generic waterfront match',()=>{
 const r=rankLocal(parseIntent('waterfront oysters'),'dining');
 assert.ok(r.some(p=>p.name==='The Boathouse Oyster Bar'));
 assert.ok(!r.some(p=>p.name==='The Gulf'));
});
