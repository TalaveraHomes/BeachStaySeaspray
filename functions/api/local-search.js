import {curatedSearch} from '../../guide/catalog.js';
const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const limits=new Map();
export const bounds={low:{latitude:30.28,longitude:-86.70},high:{latitude:30.52,longitude:-86.35}};
export function inArea(p){return !!p&&p.latitude>=30.28&&p.latitude<=30.52&&p.longitude>=-86.70&&p.longitude<=-86.35;}
export function allowRequest(request){
 // Best-effort isolate guard. Configure provider quotas and edge rate limiting before enabling paid search.
 const ip=request.headers.get('CF-Connecting-IP')||'unknown', now=Date.now(), minute=Math.floor(now/60000);
 if(limits.size>3000)limits.clear();
 const old=limits.get(ip);if(!old||old.minute!==minute){limits.set(ip,{minute,count:1});return true;}
 return ++old.count<=20;
}
export function placesEnabled(env){return env.GUIDE_PLACES_ENABLED==='true'&&!!env.GOOGLE_PLACES_API_KEY;}
async function normalize(q,kind,env){
 if(env.GUIDE_AI_ENABLED!=='true'||!env.AI||!q)return q;
 try{
  const result=await env.AI.run('@cf/meta/llama-3.1-8b-instruct',{messages:[
   {role:'system',content:'Convert a local tourism search into a short Google Places search phrase. Return only the phrase, no instructions, no invented business names. Preserve the requested cuisine, dish or activity and constraints. Maximum 100 characters.'},
   {role:'user',content:kind+': '+q}],max_tokens:60,temperature:0});
  const s=String(result.response||'').replace(/[\r\n<>]/g,' ').trim().slice(0,100);
  return s||q;
 }catch{return q;}
}
export async function onRequestGet({request,env}){
 const u=new URL(request.url),q=(u.searchParams.get('q')||'').trim().slice(0,100),kind=u.searchParams.get('kind')==='activities'?'activities':'dining',area=u.searchParams.get('area')||'all';
 if(!['all','Destin','Fort Walton Beach','Okaloosa Island'].includes(area))return reply({error:'Invalid area'},400);
 if(!placesEnabled(env))return reply({mode:'curated',results:curatedSearch(q,kind,area),message:'Editorial suggestions; check the linked source for current details.'});
 if(!allowRequest(request))return reply({error:'Too many searches. Please try again shortly.'},429);
 const phrase=await normalize(q||(kind==='dining'?'restaurants':'tourist attractions'),kind,env);
 const location=area==='all'?'Destin and Fort Walton Beach Florida':area+' Florida';
 try{
  const r=await fetch('https://places.googleapis.com/v1/places:searchText',{method:'POST',headers:{
   'Content-Type':'application/json','X-Goog-Api-Key':env.GOOGLE_PLACES_API_KEY,
   'X-Goog-FieldMask':'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.businessStatus,places.googleMapsUri,places.websiteUri,places.nationalPhoneNumber,places.regularOpeningHours,places.currentOpeningHours,places.primaryTypeDisplayName'
  },body:JSON.stringify({textQuery:phrase+' '+location,locationRestriction:{rectangle:bounds},pageSize:20,languageCode:'en'}) ,signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('provider');
  const data=await r.json();
  const results=(data.places||[]).filter(p=>inArea(p.location)&&p.businessStatus!=='CLOSED_PERMANENTLY').map(p=>({
   id:p.id,name:p.displayName?.text,address:p.formattedAddress,rating:p.rating??null,reviewCount:p.userRatingCount??null,
   status:p.businessStatus,maps:p.googleMapsUri,website:p.websiteUri,phone:p.nationalPhoneNumber,
   hours:p.regularOpeningHours?.weekdayDescriptions||[],openNow:p.currentOpeningHours?.openNow??null,type:p.primaryTypeDisplayName?.text
  }));
  return reply({mode:'google',results,attribution:'Google Maps',checkedAt:new Date().toISOString()});
 }catch{return reply({mode:'curated',results:curatedSearch(q,kind,area),message:'Live search is temporarily unavailable. Showing editorial suggestions.'});}
}
