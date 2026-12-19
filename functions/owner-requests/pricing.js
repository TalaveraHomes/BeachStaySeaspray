import {ownerIdentity,page,same,body,err,json} from '../_booking/shared.js';
import {config,validate} from '../_booking/pricing.js';
const screen=`
<section><p>The standard offer is 10% off Seaspray’s nightly rent. Add a higher discount for date ranges without changing the standard rate. A stay must fit entirely inside a special; specials do not stack.</p>
<form id="pricing">
<label>Default rent discount (%) <input required name="base" min="0" max="95" step=".01" type="number"></label>
<label>Specials, one per line <textarea name="promos" rows="4" placeholder="2027-01-15,2027-01-19,15"></textarea>
<small>Enter first night, checkout date (exclusive), and percent. Overlapping specials are not allowed.</small></label>
<h2>Verified guest fees</h2>
<p>Only publish for stays where this rule covers all required guest fees. Use 0 for confirmed no charge; leave unknown fees blank.</p>
<div class="grid">
<label>Cleaning per stay ($) <input name="cleaning" min="0" max="10000" step=".01" type="number"></label>
<label>Booking per night ($) <input name="bookingNight" min="0" max="10000" step=".01" type="number"></label>
<label>Booking fee cap per stay ($) <input name="bookingCap" min="0" max="10000" step=".01" type="number"><small>Use 0 only if uncapped.</small></label>
<label>Other required charges per stay ($) <input name="other" min="0" max="10000" step=".01" type="number"></label>
</div>
<label>Maximum nights this rule covers <input required name="maxNights" min="3" max="62" step="1" type="number"></label>
<label>Fee rule valid through <input name="feeExpires" type="date"></label>
<label>Fee source <input name="feeSource" maxlength="250" placeholder="e.g., Seaspray rate sheet and date"></label>
<label><input name="checkPublishedFees" type="checkbox"> Hide the price if fees differ from Seaspray’s live quote</label>
<p><small>The Owner Referral Form v7 lists $120 guest cleaning for 202C’s unit type and $25 per day for booking, capped at $350. That booking fee appears under non-paying guests, so cross-checking with the live quote is on by default.</small></p>
<label><input name="enabled" type="checkbox"> Show verified prices to guests</label>
<button>Save pricing settings</button></form><output aria-live="polite" id="result"></output></section>`;
const js=`
const f=document.getElementById('pricing'),o=document.getElementById('result'),els=f.elements;
const cents=v=>v===''?null:Math.round(Number(v)*100);
async function load(){
 try {
 const r=await fetch(location.pathname+'?json=1');if(!r.ok)throw Error();
 const p=await r.json();
 els.base.value=p.base/100;
 for(const k of ['cleaning','bookingNight','bookingCap','other'])els[k].value=p[k]===null?'':p[k]/100;
 for(const k of ['maxNights','feeExpires','feeSource'])els[k].value=p[k];
 els.enabled.checked=p.enabled;els.checkPublishedFees.checked=p.checkPublishedFees;els.promos.value=p.promos.map(x=>[x.start,x.end,x.bps/100].join(',')).join(String.fromCharCode(10));
 }catch{o.value='Could not load pricing settings.';}
}
f.addEventListener('submit',async e=>{
 e.preventDefault();
 const promoLines=els.promos.value.split(String.fromCharCode(10)).map(x=>x.trim()).filter(Boolean);
 const promos=[];
 for(const s of promoLines){const parts=s.split(',').map(x=>x.trim());if(parts.length!==3||!/^\\d+(?:\\.\\d{1,2})?$/.test(parts[2])){o.value='Use start date, checkout date, discount percent for each special.';return;}promos.push({start:parts[0],end:parts[1],bps:cents(parts[2])});}
 const p={enabled:els.enabled.checked,checkPublishedFees:els.checkPublishedFees.checked,base:cents(els.base.value),promos,maxNights:Number(els.maxNights.value),feeExpires:els.feeExpires.value,feeSource:els.feeSource.value};
 for(const k of ['cleaning','bookingNight','bookingCap','other'])p[k]=cents(els[k].value);
 const b=f.querySelector('button');b.disabled=true;
 try{const r=await fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)});o.value=(await r.json()).message;}
 catch{o.value='Could not verify save. Refresh before trying again.';}finally{b.disabled=false;}
});load();`;
export async function onRequest(ctx){
 const {request,env}=ctx,who=await ownerIdentity(ctx);
 if(!who)return err('Owner sign-in is required.',403);
 if(request.method==='GET'){
  if(new URL(request.url).searchParams.get('json')==='1')return json(await config(env));
  return page('202C calendar pricing',screen,js);
 }
 if(request.method!=='POST'||!same(request))return err('Use the protected pricing settings.',403);
 let p;try{
  const v=await body(request,10000);
  p=validate({enabled:v.enabled,checkPublishedFees:v.checkPublishedFees,base:v.base,promos:v.promos,cleaning:v.cleaning,bookingNight:v.bookingNight,bookingCap:v.bookingCap,other:v.other,feeExpires:v.feeExpires,feeSource:v.feeSource,maxNights:v.maxNights});
 }catch{}
 if(!p)return err('Check the dates, discount percentages and verified fees. Specials can’t overlap or be smaller than the default.');
 try{
  await env.GUESTBOOK_DB.prepare('INSERT INTO booking_pricing (id,config,updated_at,updated_by) VALUES (1,?,?,?) ON CONFLICT(id) DO UPDATE SET config=excluded.config,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind(JSON.stringify(p),Date.now(),who).run();
 }catch{return err('Pricing settings could not be saved.',503);}
 return json({message:p.enabled?(env.BOOKING_PRICING_PUBLIC==='true'?'Pricing settings saved.':'Settings saved. Public pricing is not enabled on the site yet.'):'Settings saved. Guest pricing is off.'});
}
