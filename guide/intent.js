import {catalog,curatedSearch,normalizeSearch} from './catalog.js';
import {menuPatterns,menuRecords} from './menus.js';
import {snapshotRecords,snapshotInfo} from './snapshot.js';

const key=p=>normalizeSearch(p.name)+'|'+p.area.toLowerCase();
function mergeRecords(...groups){
 const map=new Map();
 for(const group of groups)for(const p of group){
  const k=key(p),old=map.get(k);
  if(!old){map.set(k,{...p});continue;}
  const combined={...old,...p,tags:[old.tags,p.tags].filter(Boolean).join(' '),
   menuKeys:[...new Set([...(old.menuKeys||[]),...(p.menuKeys||[])])],
   menuItems:p.menuItems?.length?p.menuItems:old.menuItems};
  if(!p.menuSource&&old.menuSource){combined.menuSource=old.menuSource;combined.url=old.url;}
  map.set(k,combined);
 }
 return [...map.values()];
}
// Newer independently researched records take precedence over older guide entries.
const allRecords=mergeRecords(catalog,menuRecords,snapshotRecords);
const menuIndex=allRecords.filter(p=>p.menuKeys?.length);
const textStop=new Set('a an the and or for to in near me my our is are can i we you find show where what best good great some places place restaurant restaurants local food want like with please about recommendations'.split(' '));
function namedOrText(q,kind,area){
 const normalized=normalizeSearch(q),pool=allRecords.filter(p=>p.kind===kind&&(area==='all'||p.area===area||p.area.includes('&')));
 const words=normalized.split(' ').filter(w=>w.length>2&&!textStop.has(w));
 if(!words.length)return [];
 const stem=w=>w.replace(/s$/,'');
 return pool.map(p=>{
  const name=normalizeSearch(p.name),hay=normalizeSearch(p.name+' '+p.tags+' '+p.description+' '+(p.menuItems||[]).join(' ')).split(' ').map(stem);
  const exact=normalized.includes(name),matches=words.filter(w=>hay.includes(stem(w))).length;
  return {...p,_score:exact?100:matches,_match:matches, _exact:exact};
 }).filter(p=>p._exact||p._match===words.length).sort((a,b)=>b._score-a._score)
 .map(({_score,_match,_exact,...p})=>({...p,why:'Matches your search in the local guide'}));
}
export {snapshotInfo};
// Ordered from specific to broad. These are retrieval concepts, not claims about a venue.
export const topics=[
 ['go-karts','go karts',/\b(go[\s-]*karts?|karting)\b/i,/\b(go[\s-]*karts?|gokart|karting)\b/i],
 ['jet-skis','jet ski rentals',/\b(jet[\s-]*skis?|wave[\s-]*runners?|jetskis?)\b/i,/\b(jet[\s-]*skis?|jetski|waverunner)\b/i],
 ['mini-golf','mini golf',/\b(mini(?:ature)?[\s-]*golf|putt[\s-]*putt)\b/i,/\b(mini[\s-]*golf|putt[\s-]*putt)\b/i],
 ['dog-parks','dog parks',/\b(dog|pet|puppy)\s+parks?\b/i,/\b(dog park|fenced dog)\b/i],
 ['waffles','waffles',/\bwaffles?\b/i,/\bwaffles?\b/i],
 ['pizza','pizza',/\bpizzas?\b/i,/\bpizza\b/i],
 ['oysters','oysters',/\boysters?\b/i,/\boysters?\b/i],
 ['bbq','barbecue',/\b(bbq|barbecues?|barbeques?)\b/i,/\b(bbq|barbecue|barbeque)\b/i],
 ['ice-cream','ice cream',/\b(ice\s*cream|gelato|scoops?)\b/i,/\b(ice cream|gelato)\b/i],
 ['chicken-parm','chicken parmesan',/\b(chicken\s*(parm|parmesan|parmigiana)|chicken parmigiana)\b/i,/\b(chicken.*parm|italian)\b/i],
 ['sushi','sushi',/\b(sushi|sashimi)\b/i,/\b(sushi|sashimi)\b/i],
 ['tacos','tacos',/\b(tacos?|mexican)\b/i,/\b(tacos?|mexican)\b/i],
 ['burgers','burgers',/\b(burgers?|hamburgers?)\b/i,/\b(burgers?|hamburgers?)\b/i],
 ['seafood','seafood',/\b(seafood|fish|shrimp|grouper)\b/i,/\b(seafood|fish|shrimp|grouper)\b/i],
 ['italian','Italian food',/\b(italian|pasta|lasagna)\b/i,/\b(italian|pasta|lasagna)\b/i],
 ['coffee','coffee',/\b(coffee|espresso|cafe|café|latte)\b/i,/\b(coffee|espresso|cafe|café)\b/i],
 ['breakfast','breakfast and brunch',/\b(breakfast|brunch|pancakes?|doughnuts?|donuts?|french toast)\b/i,/\b(breakfast|brunch|pancakes?|doughnuts?|donuts?|french toast)\b/i],
 ['lunch','lunch',/\b(lunch|lunchtime)\b/i,/\b(lunch|sandwich|tacos)\b/i],
 ['dinner','dinner',/\b(dinner|supper|date night)\b/i,/\b(dinner|seafood|italian|steak)\b/i],
 ['movies','movies',/\b(movies?|cinema|theat(?:er|re)s?|films?)\b/i,/\b(movie|cinema|theater|theatre|film)\b/i],
 ['golf','golf courses',/\b(golf|golfing|tee times?)\b/i,/\b(golf|tee time)\b/i],
 ['playgrounds','playgrounds',/\b(playgrounds?|splash pads?|play areas?)\b/i,/\b(playground|splash pad|play area)\b/i],
 ['dolphins','dolphin experiences',/\b(dolphins?|marine life|aquariums?)\b/i,/\b(dolphin|marine|aquarium)\b/i],
 ['fishing','fishing',/\b(fish(?:ing)?|charters?|angling)\b/i,/\b(fishing|charter|angling)\b/i],
 ['crab-island','Crab Island',/\bcrab island\b/i,/\bcrab island\b/i],
 ['boats','boat activities',/\b(boats?|pontoon|parasailing|kayak(?:ing)?|paddleboard(?:ing)?)\b/i,/\b(boat|pontoon|parasailing|kayak|paddleboard|cruise)\b/i],
 ['shopping','shopping',/\b(shopping|shops?|mall|boutiques?)\b/i,/\b(shopping|shops?|mall|boutiques?)\b/i],
 ['beach','beach outings',/\b(beaches|beach|shoreline)\b/i,/\b(beach|shore|sand)\b/i],
 ['museums','museums',/\b(museums?|science center|history)\b/i,/\b(museum|science|history)\b/i],
 ['music','live music',/\b(live music|concerts?|music|bands?)\b/i,/\b(live music|concert|music|band)\b/i],
 ['waterfront','waterfront spots',/\b(waterfront|harbor views?|gulf views?|sunset)\b/i,/\b(waterfront|harbor|gulf view|sunset)\b/i]
];
const filterLabels={dog:'Dog-friendly',indoor:'Indoor',outdoor:'Outdoor',family:'Family-friendly',open:'Open now'};
const patterns={
 dog:/\b(dog(?:s)?|pet(?:s)?|pupp(?:y|ies)|fido)\b/i,
 indoor:/\b(indoor|indoors|rainy|raining|rain|inside|air.conditioned)\b/i,
 outdoor:/\b(outdoor|outdoors|outside|patio|terrace|open.air)\b/i,
 family:/\b(kids?|children|family|families|toddler|teen(?:s|agers)?)\b/i,
 open:/\b(open now|currently open|open right now)\b/i
};
const evidence={
 indoor:/\b(indoor|indoors|inside|arcade|cinema|movie|science center|museum|rainy)\b/i,
 outdoor:/\b(outdoor|outdoors|patio|outdoor seating|waterfront|beach|park|golf|boardwalk|outdoor attractions)\b/i,
 family:/\b(family|families|kids|children|playground|splash pad)\b/i
};
const areas=['Destin','Fort Walton Beach','Okaloosa Island'];
function areaIn(s){return areas.find(a=>s.toLowerCase().includes(a.toLowerCase()))||null;}
export function parseIntent(query='',prior='',selectedArea='all'){
 const raw=String(query).slice(0,100).trim(),previous=String(prior).slice(0,180).trim();
 const corrections={waffels:'waffles',wafflels:'waffles',jetskii:'jetski',jetsski:'jetski',golfingg:'golfing',movys:'movies',restaraunts:'restaurants',resturants:'restaurants',playgroud:'playground',pizzza:'pizza',gokarts:'go karts',dognfriendly:'dog friendly'};
 const correct=s=>s.replace(/\b[a-z]+\b/gi,w=>corrections[w.toLowerCase()]||w);
 const stripArea=s=>s.replace(/\b(fort walton beach|okaloosa island|destin)\b/gi,' ');
 const direct=topics.filter(t=>t[2].test(stripArea(correct(raw))));
 const directMenu=menuPatterns.filter(([,re])=>re.test(correct(raw)));
 const newCategory=/\b(restaurants?|dining|activities|attractions|things to do|places to eat|events?|festivals?|food)\b/i.test(raw);
 const refinement=!!previous&&!direct.length&&!directMenu.length&&!newCategory&&(Object.values(patterns).some(r=>r.test(raw))||!!areaIn(raw)||/^(only|just|more|closer|what about|nearer|cheaper)\b/i.test(raw));
 let base=previous;
 if(refinement&&areaIn(raw))base=base.replace(/\b(fort walton beach|okaloosa island|destin)\b/gi,' ');
 if(refinement&&patterns.indoor.test(raw))base=base.replace(/\b(outdoor|outdoors|outside|patio|terrace)\b/gi,' ');
 if(refinement&&patterns.outdoor.test(raw))base=base.replace(/\b(indoor|indoors|rainy|rain|inside)\b/gi,' ');
 const effective=refinement?(base+' '+raw).replace(/\s+/g,' ').trim().slice(-200):raw;
 const current=topics.filter(t=>t[2].test(stripArea(correct(effective))));
 // A specific food or activity takes precedence over broad discovery labels.
 let chosen=current;
 if(current.some(t=>['waffles','pizza','oysters','bbq','ice-cream','chicken-parm','coffee'].includes(t[0])))chosen=current.filter(t=>!['breakfast','lunch','dinner','italian','seafood'].includes(t[0]));
 if(current.some(t=>['go-karts','jet-skis','mini-golf','dog-parks','crab-island'].includes(t[0])))chosen=chosen.filter(t=>!['golf','beach','boats'].includes(t[0]));
 if(current.some(t=>t[0]==='chicken-parm'))chosen=chosen.filter(t=>t[0]!=='italian');
 const filters=Object.keys(patterns).filter(k=>patterns[k].test(effective));
 if(filters.includes('indoor')&&filters.includes('outdoor')){filters.splice(filters.indexOf('indoor'),1);}
 const area=selectedArea!=='all'&&areas.includes(selectedArea)?selectedArea:areaIn(raw)||areaIn(effective)||'all';
 const unsupported=/\b(under|less than|cheap|cheapest|budget|within \d+|minutes? away|walking distance|near me|close to|closest|nearest|wheelchair|accessible)\b/i.test(effective);
 const event=/\b(events?|festivals?|happening|calendar|concerts?)\b/i.test(raw);
 const menuKeys=menuPatterns.filter(([,re])=>re.test(correct(effective))).map(([id])=>id);
 if(menuKeys.includes('breakfast-evening'))chosen=chosen.filter(t=>!['breakfast','dinner'].includes(t[0]));
 if(menuKeys.includes('breakfast-evening'))chosen=chosen.filter(t=>!['breakfast','dinner'].includes(t[0]));
 return {raw,effective,menuKeys,corrected:correct(effective)!==effective?correct(effective):null,refinement,topics:chosen.map(t=>t[0]),filters,area,unsupported,event};
}
export function intentSummary(i){
 const labels=i.topics.map(id=>topics.find(t=>t[0]===id)?.[1]).filter(Boolean);
 const menuLabels=i.menuKeys.map(k=>k==='breakfast-evening'?'Breakfast served beyond morning':k.replace(/-/g,' '));
 return i.event?'Local events calendar':([...new Set([...menuLabels,...labels,...i.filters.map(f=>filterLabels[f]),...(i.area==='all'?[]:[i.area])])].join(' · ')||'Explore the coast');
}
export function providerPhrase(i,kind){
 const label=i.topics.map(id=>topics.find(t=>t[0]===id)?.[1]).filter(Boolean).join(' ');
 const facets=i.filters.filter(f=>f!=='open').map(f=>({dog:'dog friendly',indoor:'indoor',outdoor:'outdoor',family:'family friendly'}[f])).join(' ');
 return (label|| (kind==='dining'?'restaurants':'things to do'))+' '+facets;
}
export function rankLocal(i,kind){
 if(i.menuKeys.length){
  const keys=i.menuKeys,any=/\bor\b/i.test(i.effective);
  return menuIndex.filter(p=>kind==='dining'&&(i.area==='all'||p.area===i.area)&&(any?keys.some(k=>p.menuKeys.includes(k)):keys.every(k=>p.menuKeys.includes(k))))
   .filter(p=>!i.filters.includes('dog')||!!p.policyUrl)
   .filter(p=>{
    const hay=p.name+' '+p.tags+' '+p.description;
    if(i.filters.includes('open')||i.filters.includes('indoor'))return false;
    if(i.filters.includes('outdoor')&&!/\b(outdoor|patio|open.air)\b/i.test(hay))return false;
    if(i.filters.includes('family')&&!/\b(family|kids|children)\b/i.test(hay))return false;
    if(i.topics.includes('waterfront')&&!/\b(waterfront|harbor|beachfront|gulf.facing)\b/i.test(hay))return false;
    return true;
   })
   .map(p=>({...p,why:p.description}));
 }
 if(!i.raw)return allRecords.filter(p=>p.kind===kind&&(i.area==='all'||p.area===i.area||p.area.includes('&')));
 const matchedTopics=topics.filter(t=>i.topics.includes(t[0]));
 const named=namedOrText(i.raw,kind,i.area).filter(p=>normalizeSearch(i.raw).includes(normalizeSearch(p.name)));
 if(named.length&&!i.filters.length)return named;
 let pool=allRecords.filter(p=>p.kind===kind&&(i.area==='all'||p.area===i.area||p.area.includes('&')));
 if(matchedTopics.length)pool=pool.filter(p=>{const hay=p.name+' '+p.tags+' '+p.description;return /\bor\b/i.test(i.effective)?matchedTopics.some(t=>t[3].test(hay)):matchedTopics.every(t=>t[3].test(hay));});
 else if(!i.filters.length) return namedOrText(i.effective,kind,i.area);
 else if(/\b(only|just|more|cheaper)\b/i.test(i.raw)&&!i.refinement)return [];
 return pool.filter(p=>{
  const hay=p.name+' '+p.tags+' '+p.description;
  if(i.filters.includes('dog')&&!p.policyUrl)return false;
  for(const f of ['indoor','outdoor','family'])if(i.filters.includes(f)&&!evidence[f].test(hay))return false;
  if(kind==='activities'&&i.filters.includes('indoor')&&!['AMC Destin Commons 14','Emerald Coast Science Center','Wild Willy’s Adventure Zone'].includes(p.name))return false;
  // The editorial catalog cannot establish whether a business is open now.
  if(i.filters.includes('open'))return false;
  return true;
 }).map(p=>({...p,why:matchedTopics.length?'Matches '+matchedTopics.filter(t=>t[3].test(p.name+' '+p.tags+' '+p.description)).map(t=>t[1]).join(' / '):'Matches your selected interests'}));
}
export function applyLiveFilters(rows,i){
 return rows.filter(p=>{
  if(i.filters.includes('dog')&&p.allowsDogs!==true)return false;
  if(i.filters.includes('outdoor')&&p.outdoorSeating!==true&&p.outdoorActivity!==true)return false;
  if(i.filters.includes('indoor')&&p.indoorActivity!==true)return false;
  if(i.filters.includes('family')&&p.goodForChildren!==true&&p.familyActivity!==true)return false;
  if(i.filters.includes('open')&&p.openNow!==true)return false;
  return true;
 });
}

const foodTopics=new Set(['waffles','pizza','oysters','bbq','ice-cream','chicken-parm','sushi','tacos','burgers','seafood','italian','coffee','breakfast','dinner']);
export function kindForIntent(i,requested){
 if(i.menuKeys.length)return 'dining';
 if(!i.topics.length){
  if(/\b(restaurants?|dining|places to eat|food)\b/i.test(i.raw))return 'dining';
  if(/\b(things to do|activities|attractions)\b/i.test(i.raw))return 'activities';
  return requested;
 }
 const food=i.topics.some(t=>foodTopics.has(t)),other=i.topics.some(t=>!foodTopics.has(t));
 return food&&!other?'dining':other&&!food?'activities':requested;
}
export function resultReason(p,i){
 const names=i.topics.map(t=>topics.find(x=>x[0]===t)?.[1]).filter(Boolean);
 const parts=names.length?['Matches '+names.join(' / ')]:[];
 if(i.filters.includes('dog')&&p.allowsDogs===true)parts.push('Dogs allowed on listing');
 if(i.filters.includes('outdoor')&&p.outdoorSeating===true)parts.push('Outdoor seating on listing');
 if(i.filters.includes('open')&&p.openNow===true)parts.push('Listed open now');
 return parts.join(' · ');
}
