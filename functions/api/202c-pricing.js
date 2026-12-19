import {host,json} from '../_booking/shared.js';
import {config,today,add,dayCount,iso,lookupPrice,buildQuote,priceRequest} from '../_booking/pricing.js';
export async function onRequestGet(ctx){
 const {request,env}=ctx,w=p=>ctx.waitUntil(p);
 const u=new URL(request.url),m=u.searchParams.get('month'),a=u.searchParams.get('arrival'),b=u.searchParams.get('departure');
 if((u.origin!==host&&u.origin!=='https://www.beachstayseaspray.com')||env.BOOKING_PRICING_PUBLIC!=='true')return json({enabled:false});
 const p=await config(env);if(!p.enabled)return json({enabled:false});
 try{
  const guests=Number(u.searchParams.get('guests')||2);
  if(!Number.isInteger(guests)||guests<1||guests>8)return json({enabled:true,quote:null});
  if(a||b){
   const quote=await priceRequest(env,a,b,guests,w);
   return quote?json({enabled:true,quote}):json({enabled:true,quote:null});
  }
  if(!m||!/^20\d\d-(0[1-9]|1[0-2])$/.test(m))return json({enabled:true,days:{}});
  const f=m+'-01',x=new Date(f+'T00:00:00Z');x.setUTCMonth(x.getUTCMonth()+1);const next=x.toISOString().slice(0,10);
  const y=today();
  if(!iso(f)||dayCount(y,f)>400||next<=y)return json({enabled:true,days:{}});
  const first=f<=y?add(y,1):f,last=add(next,-1),days={};
  // Calendar tiles reuse recently verified three-night exact quotes only. Do not
  // fan out dozens of source calls or advertise a guessed rate.
  await Promise.all(Array.from({length:Math.max(0,dayCount(first,last)+1)},async(_,i)=>{
   const d=add(first,i),depart=add(d,3);
   const q=buildQuote(await lookupPrice(d,depart,guests,w,{cacheOnly:true}),d,depart,p,guests);
   if(q)days[d]={total:q.total,nights:q.nights};
  }));
  return json({enabled:true,days});
 }catch{return json({enabled:true,quote:null,days:{}});}
}
