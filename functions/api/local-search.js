import {parseIntent,kindForIntent,intentSummary,rankLocal,resultReason,snapshotInfo} from '../../guide/intent.js';
const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
export const bounds={low:{latitude:30.28,longitude:-86.70},high:{latitude:30.52,longitude:-86.35}};
export function inArea(p){return !!p&&p.latitude>=30.28&&p.latitude<=30.52&&p.longitude>=-86.70&&p.longitude<=-86.35;}
// Free snapshot mode: no paid provider can be invoked by this endpoint.
export function placesEnabled(){return false;}
export function allowRequest(){return false;}
export async function onRequestGet({request}){
 const u=new URL(request.url),q=(u.searchParams.get('q')||'').slice(0,100),prior=(u.searchParams.get('prior')||'').slice(0,180);
 const requested=u.searchParams.get('kind')==='activities'?'activities':'dining',area=u.searchParams.get('area')||'all';
 if(!['all','Destin','Fort Walton Beach','Okaloosa Island'].includes(area))return reply({error:'Invalid area'},400);
 const i=parseIntent(q,prior,area),kind=kindForIntent(i,requested);
 const meta={kind,effective:i.effective,understood:intentSummary(i),corrected:i.corrected,
  filters:i.filters,area:i.area,refinement:i.refinement,event:i.event,menuKeys:i.menuKeys,snapshot:snapshotInfo,
  notice:i.unsupported?'Price, travel time and accessibility constraints are not verified. Check with the venue.':''};
 if(i.event)return reply({...meta,mode:'calendar',results:[],message:'Browse the local events calendar for dates and organizers.'});
 const results=rankLocal(i,kind).map(p=>({...p,why:p.why||resultReason(p,i)}));
 return reply({...meta,mode:i.menuKeys.length?'menu':'snapshot',results,
  message:i.filters.includes('open')?'Live opening status is not available in the free guide.':
   'Free seasonal guide. Information may change; check the linked source.'});
}
