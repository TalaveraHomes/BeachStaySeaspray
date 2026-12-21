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
const id='SXRlbTo1Njk4Nw==';
test('mobile form stays on the calendar, carries chosen dates, and confirms it is only a request',async()=>{
 const all=new Map(),calls=[];
 const element=()=>({handlers:{},nodes:[],hidden:false,disabled:false,
  replaceChildren(){this.nodes=[];},
  append(x){this.nodes.push(x);},setAttribute(){},reset(){this.resetDone=true;},
  addEventListener(e,f){this.handlers[e]=f;}});
 const get=x=>{if(!all.has(x))all.set(x,element());return all.get(x);};
 const contacts={name:'Test Guest',email:'guest@example.test',phone:'850-555-0172',guests:'2'};
 const s=vm.createContext({document:{getElementById:get,createElement:element},Date,Intl,URL,AbortSignal,
  FormData:class{[Symbol.iterator](){return Object.entries(contacts)[Symbol.iterator]();}},
  fetch:async(url,opt)=>{
   if(String(url).includes('booked-dates.json'))return Response.json({unit:'202C',start:iso(1),end:iso(40),syncedAt:'2026-12-21T14:21:00Z',minimumNights:3,booked:[],noCheckIn:[],noCheckOut:[]});
   if(opt?.method==='POST'){calls.push(JSON.parse(opt.body));return Response.json({id:'TEST202C'},{status:201});}
   return Response.json({open:true});
  }});
 vm.runInContext(script,s);
 await wait();
 assert.equal(get('stay-section').hidden,false);
 assert.equal(get('stay-form').hidden,true);
 assert.match(page,/Phone number<input[^>]*required>/);
 assert.match(page,/Email address<input[^>]*required>/);
 await vm.runInContext('select('+JSON.stringify(iso(8))+')',s);
 assert.equal(get('stay-form').hidden,true);
 await vm.runInContext('select('+JSON.stringify(iso(11))+')',s);
 assert.equal(get('stay-form').hidden,false);
 assert.match(get('request-dates').textContent,/3 nights/);
 await get('stay-form').handlers.submit({preventDefault(){},currentTarget:get('stay-form')});
 assert.deepEqual(calls,[{...contacts,checkIn:iso(8),checkOut:iso(11)}]);
 assert.match(get('request-result').textContent,/Request sent.*not reserved/);
 assert.equal(get('stay-form').hidden,true);
});
