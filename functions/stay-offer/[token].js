import {host,workflow,same,body,err,json,page,escape as esc,digest,fmt,nights,mail,ownerPath} from '../_booking/shared.js';
import {checkDates} from '../api/stay-request.js';
const script=`
const action=document.getElementById('accept'), status=document.getElementById('out');
action?.addEventListener('submit',async e=>{
 e.preventDefault();
 const button=action.querySelector('button');button.disabled=true;
 try{
 const response=await fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accept:true})});
 const p=await response.json();status.value=p.message;
 if(response.ok){action.hidden=true;}else button.disabled=false;
 }catch{status.value='No response. Refresh to check whether your acceptance was received.';button.disabled=false;}
});
`;
export async function onRequest(ctx){
 const {request,env,params}=ctx,url=new URL(request.url);
 if(!workflow(env)||url.origin!==host||!/^[a-f0-9]{64}$/.test(params.token||''))return err('This offer link is not valid.',404);
 const h=await digest(params.token),db=env.GUESTBOOK_DB;
 const i=await db.prepare("SELECT r.id,r.stage,r.check_in,r.check_out,r.guests,r.accepted_at,o.nightly,o.cleaning,o.fees,o.tax,o.expires FROM stay_offers o JOIN stay_inquiries r ON r.id=o.request_id WHERE o.token_hash=? AND r.stage IN ('offer_sent','accepted','submitting','submitted')").bind(h).first();
 if(!i)return err('This offer is not available yet.',404);
 const complete=i.accepted_at!=null;
 if(!complete&&i.expires<=Date.now())return err('This offer expired. Please reply to your original email for an updated offer.',410);
 if(request.method==='POST'&&same(request)){
  let p;try{p=await body(request,512);}catch{}
  if(p?.accept!==true)return err('Please confirm you want to accept the offer.');
  if(complete)return json({message:'Your acceptance is already on record. Seaspray still needs to confirm the reservation.'});
  const day=s=>Date.parse(s+'T00:00:00Z')/86400000;
  try{
   if(!(await checkDates(ctx,day(i.check_in),day(i.check_out))))return err('Seaspray no longer shows these dates as available. Please reply to your offer email for help.',409);
  }catch{return err('We could not check availability just now. Try again shortly or reply to your offer email.',503);}
  const change=await db.prepare("UPDATE stay_inquiries SET stage='accepted',accepted_at=? WHERE id=? AND stage='offer_sent' AND EXISTS(SELECT 1 FROM stay_offers WHERE request_id=? AND token_hash=? AND expires>?)").bind(Date.now(),i.id,i.id,h,Date.now()).run();
  if(change.meta.changes!==1)return err('The offer changed or was already accepted. Refresh for its latest status.',409);
  ctx.waitUntil(mail(env,'accepted',{id:i.id,url:ownerPath(i.id)}).catch(()=>false));
  return json({message:'Offer accepted. The owners have your response. Your reservation is not confirmed until Seaspray confirms it.'});
 }
 if(request.method!=='GET')return err('Open the offer on Beach Stay Seaspray.',403);
 const rent=nights(i.check_in,i.check_out)*i.nightly;
 const row=(label,value)=>'<p>'+label+': <strong>'+fmt(value)+'</strong></p>';
 const markup='<section><p><strong>'+esc(i.check_in)+' to '+esc(i.check_out)+'</strong> · '+i.guests+' guests</p>'+row('Nightly rent',i.nightly)+row('Total rent',rent)+row('Cleaning',i.cleaning)+row('Booking and other fees',i.fees)+row('Taxes',i.tax)+row('Total',rent+i.cleaning+i.fees+i.tax)+'</section><p>Dates are not held. Seaspray must confirm the reservation before your stay is booked.</p>'+
 (complete?'<p><strong>Thank you. Your acceptance is on record.</strong></p>':'<form id="accept"><label><input type="checkbox" required> I accept this price and understand the reservation is not yet confirmed.</label><button>Accept offer</button></form><output id="out" aria-live="polite"></output>');
 return page('Your 202C stay offer',markup,script);
}
