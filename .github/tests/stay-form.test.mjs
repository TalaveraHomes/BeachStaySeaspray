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

function boot({host='beachstayseaspray.com', open=true, post, search=''}={}){
 const all=new Map(), calls=[];
 const element=()=>({handlers:{},nodes:[],hidden:false,disabled:false,checked:true,textContent:'',value:'',open:false,
  replaceChildren(){this.nodes=[];},
  append(x){this.nodes.push(x);},setAttribute(name){if(name==='open')this.open=true;},
  removeAttribute(name){if(name==='open')this.open=false;},
  showModal(){this.open=true;},close(){this.open=false;},
  reset(){this.resetDone=true;},
  scrollIntoView(){this.scrolled=true;},
  addEventListener(e,f){this.handlers[e]=f;}});
 const get=x=>{if(!all.has(x))all.set(x,element());return all.get(x);};
 const contacts={name:'Test Guest',email:'guest@example.test',phone:'850-555-0172',guests:'2',bringingDog:'no',notes:'Late arrival',website:''};
 const ratesContext={window:{},document:{readyState:'complete',getElementById:get,addEventListener(){},createElement:element}};
 vm.createContext(ratesContext);
 vm.runInContext(readFileSync(new URL('../../rates-config.js',import.meta.url),'utf8'),ratesContext);
 vm.runInContext(readFileSync(new URL('../../rates.js',import.meta.url),'utf8'),ratesContext);
 const location={href:'',hostname:host,search};
 const s=vm.createContext({document:{getElementById:get,createElement:element,querySelectorAll:()=>[]},Date,Intl,URL,URLSearchParams,AbortSignal,location,
  BeachStayRates:ratesContext.window.BeachStayRates,
  FormData:class{[Symbol.iterator](){return Object.entries(contacts)[Symbol.iterator]();}},
  fetch:async(url,opt)=>{
   if(String(url).includes('/api/availability'))return new Response('unavailable',{status:502});
   if(String(url).includes('booked-dates.json'))return Response.json({unit:'202C',start:'2026-12-23',end:'2027-10-31',syncedAt:'2026-12-21T14:21:00Z',minimumNights:3,booked:[],noCheckIn:[],noCheckOut:[]});
   if(String(url).includes('/api/202c-rates'))return Response.json({verified:false});
   if(String(url).includes('/api/stay-request')&&opt?.method==='POST'){
    calls.push(JSON.parse(opt.body));
    return post?post():Response.json({id:'TEST202C'},{status:201});
   }
   if(String(url).includes('/api/stay-request'))return Response.json({open});
   return Response.json({open:false});
  }});
 vm.runInContext(script,s);
 return {get,calls,location,s};
}

test('mobile form stays on the calendar, carries chosen dates, and confirms it is only a request',async()=>{
 const {get,calls,location,s}=boot();
 await wait();
 assert.equal(get('book-now').hidden,true);
 assert.match(page,/Phone number<input[^>]*required>/);
 assert.match(page,/Email address<input[^>]*required>/);
 assert.match(page,/name="website"/);
 assert.match(page,/Book Now/);
 assert.match(page,/Are you bringing a dog\?/);
 assert.match(page,/name="bringingDog"/);
 assert.match(page,/id="dog-details"/);
 assert.match(page,/30 lbs max per dog/);
 assert.match(page,/id="stay-total"[\s\S]*id="book-modal"[\s\S]*class="legend/);
 assert.match(page,/Your request goes directly to the owner/);
 assert.match(page,/We'll confirm availability and lock in your Owner Referral rate—usually within minutes/);
 assert.match(page,/Once the reservation is confirmed, payment is handled directly by Seaspray/);
 assert.match(page,/No payment is collected on this site/);
 assert.doesNotMatch(page,/ASAP|Automatic sending activates on beachstayseaspray\.com/);
 assert.doesNotMatch(page,/mailto:|First-time guest|Welcome Credit/i);
 await vm.runInContext('select('+JSON.stringify(iso(8))+')',s);
 assert.equal(get('book-now').hidden,true);
 await vm.runInContext('select('+JSON.stringify(iso(11))+')',s);
 assert.equal(get('stay-total').hidden,false);
 assert.equal(get('stay-total').scrolled,true);
 assert.equal(get('book-now').hidden,false);
 assert.match(get('stay-nights').textContent,/3 nights/);
 get('book-now').handlers.click();
 assert.equal(get('book-modal').open,true);
 await get('stay-form').handlers.submit({preventDefault(){},currentTarget:get('stay-form')});
 assert.equal(location.href,'');
 assert.deepEqual(calls,[{name:'Test Guest',email:'guest@example.test',phone:'850-555-0172',guests:'2',bringingDog:'no',notes:'Late arrival\nBringing a dog: No',website:'',checkIn:iso(8),checkOut:iso(11)}]);
 assert.match(get('request-result').textContent,/Request sent\. Reference TEST202C/);
 assert.match(get('request-result').textContent,/not reserved/);
 assert.equal(get('book-now').hidden,true);
});

test('preview hosts keep the request layout visible and do not submit',async()=>{
 const {get,calls,s}=boot({host:'cursor-seo-homepage-guest-gu.beachstayseaspray.pages.dev',open:false});
 await wait();
 await vm.runInContext('select('+JSON.stringify(iso(8))+')',s);
 await vm.runInContext('select('+JSON.stringify(iso(11))+')',s);
 assert.equal(get('stay-total').hidden,false);
 assert.equal(get('book-now').hidden,false);
 get('book-now').handlers.click();
 assert.equal(get('book-modal').open,true);
 assert.equal(get('stay-send').disabled,false);
 assert.equal(get('not-open').hidden,true);
 await get('stay-form').handlers.submit({preventDefault(){},currentTarget:get('stay-form')});
 assert.equal(calls.length,0);
 assert.match(get('request-result').textContent,/preview does not send the request/);
});

test('cobia month links open the requested calendar month and other visits stay on the current month',async()=>{
 const current=boot();
 await wait();
 assert.equal(await vm.runInContext('month',current.s), today.slice(0,7));
 assert.match(current.get('month').textContent, new RegExp(new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(today.slice(0,7)+'-01T00:00:00Z'))));
 const april=boot({search:'?month=2027-04'});
 await wait();
 assert.equal(await vm.runInContext('month',april.s),'2027-04');
 assert.equal(april.get('month').textContent,'April 2027');
 const invalid=boot({search:'?month=2027-13'});
 await wait();
 assert.equal(await vm.runInContext('month',invalid.s), today.slice(0,7));
});

test('availability page no longer prefills a January special stay request',async()=>{
 const {get,s}=boot();
 s.location.search='?promo=winter-getaway';
 await wait();
 assert.equal(await vm.runInContext('start',s),'');
 assert.equal(await vm.runInContext('end',s),'');
 assert.equal(get('stay-notes').value,'');
 assert.doesNotMatch(page,/Winter Beach Getaway|January Special|\$1,400|winter-getaway|applyWinterPromo/);
});

test('bringing a dog appends count, weight, and breed to the stay request',async()=>{
 const {get,calls,s}=boot();
 await wait();
 await vm.runInContext('select('+JSON.stringify(iso(8))+')',s);
 await vm.runInContext('select('+JSON.stringify(iso(11))+')',s);
 get('book-now').handlers.click();
 s.FormData=class{[Symbol.iterator](){return Object.entries({name:'Test Guest',email:'guest@example.test',phone:'850-555-0172',guests:'2',bringingDog:'yes',dogCount:'1',dogWeight:'18 lbs',dogBreed:'Miniature Goldendoodle',notes:'Late arrival',website:''})[Symbol.iterator]();}};
 await get('stay-form').handlers.submit({preventDefault(){},currentTarget:get('stay-form')});
 assert.deepEqual(calls,[{name:'Test Guest',email:'guest@example.test',phone:'850-555-0172',guests:'2',bringingDog:'yes',dogCount:'1',dogWeight:'18 lbs',dogBreed:'Miniature Goldendoodle',notes:'Late arrival\nBringing a dog: Yes (1 dog, 18 lbs, Miniature Goldendoodle)',website:'',checkIn:iso(8),checkOut:iso(11)}]);
});

test('production hides the form when stay requests are closed',async()=>{
 const {get,s}=boot({host:'beachstayseaspray.com',open:false});
 await wait();
 await vm.runInContext('select('+JSON.stringify(iso(8))+')',s);
 await vm.runInContext('select('+JSON.stringify(iso(11))+')',s);
 assert.equal(get('stay-total').hidden,false);
 assert.equal(get('book-now').hidden,true);
 assert.equal(get('not-open').hidden,false);
});
