import {host,ownerIdentity,same,body,err,json,page,escape as esc,headers,idOK,loadInquiry,phase,nights,fmt,token,digest,mail} from '../_booking/shared.js';
import {priceRequest} from '../_booking/pricing.js';
import {makeReferral} from '../_booking/referral.js';
const input=(id,label)=>'<label>'+label+'<input id="'+id+'" required type="number" min="0" max="99999.99" step=".01" inputmode="decimal"></label>';
const adminJS=`
const q=id=>document.getElementById(id), fields=['nightly','cleaning','fees','tax','benchmark'];
let previewed=null;
const f=q('offerForm'),show=q('preview'),send=q('send'),notice=q('status');
const file=q('referralFile'),submit=q('submitReferral');
const clean=()=>{if(show)show.hidden=true;if(send)send.hidden=true;previewed=null;};
if(f){
f.addEventListener('input',clean);
f.addEventListener('submit',async e=>{
 e.preventDefault();clean(); const data=Object.fromEntries(fields.map(k=>[k,q(k).value]));
 const r=await post({action:'preview',...data});if(!r)return;
 previewed=data;show.textContent=r.preview;show.hidden=false;send.hidden=false;
});
send.addEventListener('click',async()=>{if(!previewed)return;let p=previewed;clean();if(await post({action:'send',...p}))location.reload();});
}
if(submit)submit.addEventListener('click',async()=>{
 if(!q('signed').checked||!file.files[0]){notice.value='Attach the signed PDF and confirm you reviewed it.';return}
 const f=file.files[0];if(f.size>720000){notice.value='Use a signed PDF smaller than 720 KB.';return}
 submit.disabled=true;
 try{
  const b=new Uint8Array(await f.arrayBuffer());let s='';for(let x=0;x<b.length;x+=8192)s+=String.fromCharCode(...b.subarray(x,x+8192));
  if(await post({action:'submit',signed:true,pdf:btoa(s)}))location.reload();
 }catch{notice.value='The file could not be prepared.';}finally{submit.disabled=false;}
});
async function post(data){
 notice.value='Working…';
 try{
 const r=await fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 const p=await r.json(); if(!r.ok){notice.value=p.message;return null;}notice.value=p.message||'';return p;
 }catch{notice.value='No response. Refresh and check the status before sending again.';return null;}
}
`;
function offer(i,p){
 const keys=['nightly','cleaning','fees','tax','benchmark'];
 const values={};
 for(const key of keys){
  const str=p[key];if(key==='benchmark'&&str===''){values[key]=null;continue;}
  if(typeof str!=='string'||!/^\d{1,5}(?:\.\d{1,2})?$/.test(str))return null;
  values[key]=Math.round(Number(str)*100);
 }
 const n=nights(i.check_in,i.check_out);
 if(!Number.isInteger(n)||n<1||n>62||values.nightly<1)return null;
 return {...values,gross:n*values.nightly,total:n*values.nightly+values.cleaning+values.fees+values.tax};
}
function proposal(i,o){
 return 'Seaspray Unit 202C | '+i.check_in+' to '+i.check_out+' ('+nights(i.check_in,i.check_out)+' nights)\n\nRent: '+fmt(o.nightly)+' per night, '+fmt(o.gross)+' total rent\nCleaning: '+fmt(o.cleaning)+'\nBooking and other fees: '+fmt(o.fees)+'\nTaxes: '+fmt(o.tax)+'\nTotal for this stay: '+fmt(o.total)+'\n\nThis offer expires in up to 48 hours. Dates are not held and the stay is not confirmed until Seaspray confirms it.';
}
export async function onRequest(ctx){
 const {request,env,params}=ctx,id=params.id;
 const who=await ownerIdentity(ctx);
 if(!who||!idOK(id))return err('Owner sign-in is required.',403);
 const url=new URL(request.url),db=env.GUESTBOOK_DB;
 let i;try{i=await loadInquiry(db,id);}catch{return err('Owner requests are not configured yet.',503);}
 if(!i)return err('Request not found.',404);
 if(request.method==='GET'){
  if(url.searchParams.get('file')==='referral'){
   if(i.stage!=='accepted')return err('The guest must accept before you can generate a referral.',409);
   try{return new Response(await makeReferral(i),{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="Seaspray-202C-'+id+'-unsigned.pdf"'}});}
   catch{return err('A guest field doesn’t fit the official PDF. Prepare the form manually.',422);}
  }
  const calc='/owner-rates#'+new URLSearchParams({arrival:i.check_in,departure:i.check_out,ref:id});
  let markup='<section><h2>Request '+id+'</h2><p>'+esc(i.check_in)+' to '+esc(i.check_out)+' · '+i.guests+' guests</p><p>'+esc(i.guest_name)+'<br>'+esc(i.guest_email)+'<br>'+esc(i.guest_phone)+'</p><p>'+esc(i.notes)+'</p><p><strong>Status:</strong> '+esc(i.stage.replaceAll('_',' '))+'</p><a href="'+esc(calc)+'" target="_blank" rel="noopener noreferrer">Compare rates and owner proceeds</a></section>';
  markup+='<p><a href="/owner-requests/pricing">Set calendar discounts and fee rules</a></p>';
  if(i.stage==='requested')markup+='<section><h2>Price a proposal</h2><form id="offerForm"><div class="grid">'+input('nightly','Offered nightly rent ($)')+input('cleaning','Cleaning total ($)')+input('fees','Other fees total ($)')+input('tax','Tax total ($)')+'</div><label>Seaspray published rent for these dates, optional ($)<input id="benchmark" type="number" min="0" max="99999.99" step=".01" inputmode="decimal"></label><button>Preview guest email</button></form><pre id="preview" hidden></pre><button type="button" id="send" hidden>Send this proposal to guest</button></section>';
  if(i.stage==='requested'&&env.BOOKING_PRICING_PUBLIC==='true'){
   try{
    const q=await priceRequest(env,i.check_in,i.check_out,i.guests,p=>ctx.waitUntil(p));
    if(q)markup+='<p>Calendar benchmark for these dates: <strong>'+fmt(q.regular)+'</strong> Seaspray rent. Current direct rent is '+fmt(q.direct)+' and the guest-facing total is '+fmt(q.total)+' before government taxes.</p>';
   }catch{}
  }
  if(i.stage==='accepted')markup+='<section><h2>Send the owner referral</h2><p>Download the prefilled official form, verify any missing fields, and sign it yourself. Then upload the signed copy for Seaspray. The v7 form asks you to return it within 24 hours of making the referral.</p><p><a href="?file=referral">Download unsigned PDF</a></p><label>Signed PDF <input id="referralFile" type="file" accept="application/pdf"></label><label><input id="signed" type="checkbox"> I reviewed and signed this 202C referral for request '+id+'.</label><details><summary>Review office email</summary><p>To: frontdeskres@seaspraycondos.com<br>Subject: Signed owner referral | Unit 202C | '+id+'</p><p>Hello,</p><p>Please see the attached signed owner referral for Unit 202C. Please reply to confirm receipt and whether the reservation has been booked.</p><p>Thanks,<br>Eric and Cindy</p></details><button type="button" id="submitReferral">Send signed PDF to Seaspray</button></section>';
  if(['sending_offer','submitting'].includes(i.stage))markup+='<p>Delivery is pending or unconfirmed. Check the sending log before taking another action; the site will not resend automatically.</p>';
  if(i.stage==='submitted')markup+='<p>Referral submitted. The stay is not booked until Seaspray confirms it.</p>';
  return page('Owner booking request',markup+'<output id="status" aria-live="polite"></output>',adminJS);
 }
 if(request.method!=='POST'||!same(request))return err('Use the owner request page.',403);
 let p;try{p=await body(request);}catch{return err('The request was not valid.');}
 if(p?.action==='preview'||p?.action==='send'){
  if(i.stage!=='requested')return err('A proposal is already in progress for this request.',409);
  const o=offer(i,p);if(!o)return err('Enter the nightly rent and verified taxes and fees. Use 0 only when no charge applies.');
  const text=proposal(i,o);
  if(p.action==='preview')return json({preview:'To: '+i.guest_email+'\nSubject: Your Seaspray 202C stay proposal | '+id+'\n\n'+text+'\n\n[A private link lets the guest accept this offer.]'});
  if(env.BOOKING_GUEST_EMAIL!=='true')return err('Guest proposal email has not been enabled. No email was sent.',503);
  const now=Date.now(),expires=Math.min(now+172800000,Date.parse(i.check_in+'T00:00:00-06:00'));
  if(!Number.isFinite(expires)||expires<=now)return err('This stay starts too soon for an online proposal.',409);
  const t=token(),hash=await digest(t);
  if(!(await phase(db,id,'requested','sending_offer')))return err('Another owner already started this proposal.',409);
  try{
    await db.prepare('INSERT INTO stay_offers (request_id,token_hash,nightly,cleaning,fees,tax,benchmark,expires,created,approved_by) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(id,hash,o.nightly,o.cleaning,o.fees,o.tax,o.benchmark,expires,now,who).run();
  }catch{await phase(db,id,'sending_offer','requested');return err('The proposal could not be saved. No email was sent.',503);}
  let confirmed=false;
  try{confirmed=await mail(env,'offer',{id,to:i.guest_email,text:text+'\n\nReview or accept: '+host+'/stay-offer/'+t});}catch{}
  if(!confirmed)return err('Email delivery is unconfirmed. Check the sending log before retrying.',502);
  await phase(db,id,'sending_offer','offer_sent');return json({message:'Proposal sent.'});
 }
 if(p?.action==='submit'){
  if(i.stage!=='accepted')return err('The guest must accept before you submit a signed referral.',409);
  if(env.BOOKING_OFFICE_EMAIL!=='true')return err('Office email has not been enabled. Nothing was sent.',503);
  if(p.signed!==true||typeof p.pdf!=='string'||p.pdf.length>960000||!/^JVBERi0[A-Za-z0-9+/]+={0,2}$/.test(p.pdf)||p.pdf.length%4!==0)return err('Confirm that you signed the form and attach a valid PDF.');
  if(!(await phase(db,id,'accepted','submitting')))return err('Another owner already started the submission.',409);
  let confirmed=false;
  try{confirmed=await mail(env,'referral',{id,pdf:p.pdf});}catch{}
  if(!confirmed)return err('Office delivery is unconfirmed. Check the sending log before retrying.',502);
  await phase(db,id,'submitting','submitted');return json({message:'Signed referral sent to the Seaspray rental desk.'});
 }
 return err('Unknown action.');
}
