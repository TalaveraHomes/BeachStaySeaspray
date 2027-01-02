import {allowRequest,placesEnabled,inArea} from './local-search.js';
const reply=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function onRequestGet({request,env}){
 const id=new URL(request.url).searchParams.get('id')||'';
 if(!/^[A-Za-z0-9_-]{5,200}$/.test(id))return reply({error:'Invalid place ID'},400);
 if(!placesEnabled(env))return reply({error:'Live place details are not configured.'},503);
 if(!allowRequest(request))return reply({error:'Please try again shortly.'},429);
 try{
  const r=await fetch('https://places.googleapis.com/v1/places/'+encodeURIComponent(id),{headers:{
   'X-Goog-Api-Key':env.GOOGLE_PLACES_API_KEY,
   'X-Goog-FieldMask':'id,displayName,formattedAddress,location,rating,userRatingCount,regularOpeningHours,nationalPhoneNumber,websiteUri,googleMapsUri,reviews,businessStatus,attributions'
  },signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('provider');const p=await r.json();
  if(!inArea(p.location))return reply({error:'Place outside guide area'},404);
  return reply({name:p.displayName?.text,address:p.formattedAddress,rating:p.rating??null,reviewCount:p.userRatingCount??null,
   phone:p.nationalPhoneNumber,website:p.websiteUri,maps:p.googleMapsUri,hours:p.regularOpeningHours?.weekdayDescriptions||[],
   reviews:(p.reviews||[]).map(x=>({rating:x.rating,text:x.text?.text||x.originalText?.text,author:x.authorAttribution?.displayName,
    authorUri:x.authorAttribution?.uri,publishTime:x.publishTime,relativeTime:x.relativePublishTimeDescription,uri:x.googleMapsUri})),
   attributions:p.attributions||[],attribution:'Google Maps'});
 }catch{return reply({error:'Place details temporarily unavailable.'},502);}
}
