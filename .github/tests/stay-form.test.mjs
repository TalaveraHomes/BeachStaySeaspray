import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../../availability.html',import.meta.url),'utf8');
const script=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('const $='));
if(!script)throw new Error('availability calendar script missing');
const wait=()=>new Promise(r=>setImmediate(r));
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const iso=n=>new Date(Date.parse(today+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
test('mobile form stays on the calendar, carries chosen dates, and confirms it is only a request',async()=>{
 const all=new Map(),opened=[];
 const element=()=>({handlers:{},nodes:[],hidden:false,disabled:false,checked:true,textContent:'',
  replaceChildren(){this.nodes=[];},
  append(x){this.nodes.push(x);},setAttribute(){},reset(){this.resetDone=true;},
  scrollIntoView(){this.scrolled=true;},
  addEventListener(e,f){this.handlers[e]=f;}});
 const get=x=>{if(!all.has(x))all.set(x,element());return all.get(x);};
 const contacts={name:'Test Guest',email:'guest@example.test',phone:'850-555-0172',guests:'2',notes:'Late arrival'};
 const ratesContext={window:{},document:{readyState:'complete',getElementById:get,addEventListener(){},createElement:element}};
 vm.createContext(ratesContext);
 vm.runInContext(readFileSync(new URL('../../rates-config.js',import.meta.url),'utf8'),ratesContext);
 vm.runInContext(readFileSync(new URL('../../rates.js',import.meta.url),'utf8'),ratesContext);
 const location={href:''};
 const s=vm.createContext({document:{getElementById:get,createElement:element},Date,Intl,URL,AbortSignal,location,
  BeachStayRates:ratesContext.window.BeachStayRates,
  FormData:class{[Symbol.iterator](){return Object.entries(contacts)[Symbol.iterator]();}},
  fetch:async(url)=>{
   if(String(url).includes('booked-dates.json'))return Response.json({unit:'202C',start:iso(1),end:iso(40),syncedAt:'2026-12-21T14:21:00Z',minimumNights:3,booked:[],noCheckIn:[],noCheckOut:[]});
   return Response.json({open:false});
  }});
 vm.runInContext(script,s);
 await wait();
 assert.equal(get('stay-section').hidden,true);
 assert.equal(get('stay-form').hidden,true);
 assert.match(page,/Phone number<input[^>]*required>/);
 assert.match(page,/Email address<input[^>]*required>/);
 assert.match(page,/Request to Book/);
 assert.match(page,/id="stay-total"[\s\S]*id="stay-section"[\s\S]*class="legend/);
 assert.doesNotMatch(page,/not reserved yet|stay is booked|reservation confirmed/i);
 await vm.runInContext('select('+JSON.stringify(iso(8))+')',s);
 assert.equal(get('stay-form').hidden,true);
 await vm.runInContext('select('+JSON.stringify(iso(11))+')',s);
 assert.equal(get('stay-section').hidden,false);
 assert.equal(get('stay-form').hidden,false);
 assert.equal(get('stay-total').hidden,false);
 assert.equal(get('stay-total').scrolled,true);
 assert.match(get('request-dates').textContent,/3 nights/);
 assert.match(get('stay-nights').textContent,/3 nights/);
 get('stay-form').handlers.submit({preventDefault(){},currentTarget:get('stay-form')});
 assert.equal(opened.length,0);
 assert.match(location.href,/^mailto:eric@talavera-homes\.com,cindystensrudrealtor@gmail\.com\?/);
 const body=decodeURIComponent(location.href.split('body=')[1]);
 assert.match(body,/Check-in: /);
 assert.match(body,/Checkout: /);
 assert.match(body,/Nights: 3/);
 assert.match(body,/Estimated rent: /);
 assert.match(body,/First-time guest: Yes/);
 assert.match(body,/Guest name: Test Guest/);
 assert.match(body,/Email: guest@example.test/);
 assert.match(body,/Phone: 850-555-0172/);
 assert.match(body,/Guests: 2/);
 assert.match(body,/Message: Late arrival/);
 assert.match(body,/not reserved or confirmed/);
 assert.match(get('request-result').textContent,/not reserved or confirmed/);
});
