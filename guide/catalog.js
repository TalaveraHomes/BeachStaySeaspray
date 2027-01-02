// Editorial starting points. Ratings, hours and reviews are never invented.
export const catalog=[
 ['The Donut Hole','dining','Destin','breakfast doughnuts donuts brunch pancakes coffee','https://donutholerestaurant.com/','Hearty breakfasts and fresh doughnuts.'],
 ['The Gulf','dining','Okaloosa Island','seafood lunch grouper waterfront outdoor fish shrimp','https://thegulf.com/locations/fort-walton-beach/fort-walton-beach-menu/','Waterfront outdoor dining and Gulf seafood.'],
 ['Clemenza’s at Uptown','dining','Fort Walton Beach','italian pizza wood fired chicken parmesan parm pasta dinner lasagna','https://clemenzasuptown.wordpress.com/','Classic Italian dishes and wood-fired pizza.'],
 ['Dewey Destin’s Harborside','dining','Destin','seafood dinner waterfront fish shrimp harbor','https://www.destinseafood.com/Harborside-Restaurant/','Sit-down seafood on the harbor.'],
 ['Stewby’s Seafood Shanty','dining','Fort Walton Beach','seafood fish tacos shrimp lunch casual','https://stewbys.com/menu/','Casual Gulf seafood and fish tacos.'],
 ['Ciao Italian Bistro & Pizza','dining','Destin','italian pizza pasta chicken parmesan dinner','https://www.ciaoitaliandestin.com/menu','Stone-baked pizza and Italian favorites.'],
 ['Pazzo Italiano','dining','Destin','italian pizza wood fired pasta chicken parm parmesan dinner dog dogs pet pets patio','https://www.pazzodestin.com/destin-italian-restaurant/','Wood-fired pizza and Italian classics. Outdoor dog seating is reported; call to confirm.'],
 ['Moe’s Original BBQ','dining','Destin','bbq barbecue barbeque brisket pulled pork smoked ribs lunch','https://www.moesoriginalbbq.com/destin','Alabama-style barbecue and Southern sides.'],
 ['Red Dot Cevichery & Oyster Bar','dining','Fort Walton Beach','oyster oysters raw bar seafood ceviche lunch','https://redotgulf.com/','Gulf oysters and Peruvian-inspired ceviche.'],
 ['AJ’s Oyster Shanty','dining','Okaloosa Island','oyster oysters raw baked seafood bar live music','https://ajsoystershanty.com/','Oysters and a casual coastal bar atmosphere.'],
 ['Pink Coyote Dessert Co.','dining','Fort Walton Beach','ice cream dessert sweets frozen gelato','https://www.pinkcoyotedessertco.com/location','Homemade ice cream; check the location page for hours.'],
 ['Bruster’s Ice Cream','dining','Destin','ice cream dessert frozen sweets sherbet','https://brusters.com/locations/destin/320/','Scooped ice cream and frozen treats.'],
 ['Gulfarium Marine Adventure Park','activities','Okaloosa Island','kids family dolphins aquarium marine animals rainy day wildlife','https://gulfarium.com/','Marine habitats and animal presentations.'],
 ['Destin Harbor Boardwalk','activities','Destin','harbor boardwalk fishing boats waterfront walking shopping family','https://www.cityofdestin.com/376/Destin-Harbor-Boardwalk','A waterfront walk along Destin Harbor.'],
 ['Southern Star Dolphin Cruise','activities','Destin','dolphin dolphins boat cruise family wildlife water tour','https://southernstardolphincruise.com/cruises/dolphin-cruise/','A family-friendly dolphin watching cruise.'],
 ['Emerald Coast Science Center','activities','Fort Walton Beach','kids family rainy indoor science museum animals education','https://www.ecscience.org/about','Interactive science exhibits and animal encounters.'],
 ['Big Kahuna’s Water & Adventure Park','activities','Destin','kids family water slides pool waterpark summer outdoor','https://bigkahunas.com/destin/','Water slides, pools and adventure activities; check seasonal hours.'],
 ['Charter Boat Huntress','activities','Destin','fishing charter offshore boat fishing angling','https://www.destincharterfishing.net/','Offshore fishing charter; check availability with the operator.'],
 ['Destin Bay Hopper Crab Island Excursions','activities','Destin','crab island boat tour water pontoon excursion','https://www.destinbayhopper.com/cruises/crab-island-excursions','Boat excursions to Crab Island.'],
 ['Seaspray Property Map','activities','Okaloosa Island','pool playground beach bbq volleyball shuffleboard gym courtyard condo','/property-map','Explore the pool, courtyard and beach access on the property map.'],
 ['Emerald Coast Land Adventures','activities','Destin & Fort Walton Beach','family kids parks shopping attractions land adventures','https://www.destinfwb.com/explore/land-adventures/','Regional parks, attractions and shopping ideas.']
].map(([name,kind,area,tags,url,description])=>({name,kind,area,tags,url,description}));

// Sourced editorial additions. These are not live ratings or guaranteed availability.
const additions=[
 ['The Track Destin','activities','Destin','gokart go-kart racing mini golf arcade family kids outdoor rides','https://funatthetrack.com/pages/destin-location','Go-kart tracks, mini golf and an arcade.'],
 ['Wild Willy’s Adventure Zone','activities','Okaloosa Island','gokart go-kart mini golf arcade family kids indoor rainy day rides','https://wwazone.com/about','Indoor arcade and outdoor family attractions, including mini go-karts.'],
 ['Destiny Water Adventures','activities','Fort Walton Beach','jet ski jetski waverunner rental watersports water sport boat outdoor crab island','https://destinywateradventures.com/jet-ski-rentals/','Jet ski rentals; check availability and operator requirements.'],
 ['Xtreme H2O','activities','Fort Walton Beach','jet ski jetski waverunner pontoon watersports parasailing crab island boat outdoor','https://xtremeh2o.net/locations','Watersports rentals at the Fort Walton Beach location.'],
 ['Fort Walton Beach Golf Club','activities','Fort Walton Beach','golf golfing golf course tee time driving range outdoors sports','https://fwbgolf.com/','Two 18-hole courses and a driving range.'],
 ['Kelly Plantation Golf Club','activities','Destin','golf golfing golf course tee time outdoors sports public','https://www.kellyplantationgolf.com/','Public championship golf with waterfront scenery.'],
 ['Regatta Bay Golf & Yacht Club','activities','Destin','golf golfing golf course tee time outdoors sports','https://www.regattabay.com/','An 18-hole golf course and golf academy.'],
 ['AMC Destin Commons 14','activities','Destin','movie movies cinema theater theatre films film indoor rainy day family showtimes','https://www.amctheatres.com/movie-theatres/destin/amc-destin-commons-14','Check the theater site for current showtimes and tickets.'],
 ['Captain Leonard Destin Park','activities','Destin','playground playgrounds kids children family splash pad park outdoor beach','https://www.cityofdestin.com/Facilities/Facility/Details/Captain-Leonard-Destin-Park-40','Playground, splash pad, boardwalk and kayak launch.'],
 ['Clement E. Taylor Park','activities','Destin','playground playgrounds kids children family park outdoor waterfront','https://www.cityofdestin.com/718/Clement-E-Taylor-Park','Waterfront park with a playground and picnic area.'],
 ['Don & Susan Stillwell Park','activities','Fort Walton Beach','playground playgrounds kids children family park outdoor walking','https://www.destinfwb.com/listing/don-susan-stillwell-park/50353/','Playground, walking trail and picnic areas.'],
 ['Nancy Weidenhamer Dog Park','activities','Destin','dog dogs pet pets dog friendly allowed park off leash outdoor','https://www.cityofdestin.com/facilities/facility/details/Destin-Dog-Park-9','Separate areas for large and small dogs. Check city rules and hours.'],
 ['Liza Jackson Park','activities','Fort Walton Beach','dog dogs pet pets dog friendly allowed park playground kids children family outdoor','https://www.fwb.org/Facilities/Facility/Details/Liza-Jackson-Park-31','City park with fenced dog areas; check current access during renovations.'],
 ['Destin Commons','activities','Destin','shopping movies cinema theater bowling kids family playground splash pad dog dogs pets pet friendly rainy day','https://destincommons.com/faqs/','Shopping and family attractions; leashed dogs are permitted under the property’s rules.'],
 ['Café Destin','dining','Destin','breakfast brunch waffle waffles pancakes french toast coffee eggs lunch','https://cafedestin.com/menu/','Breakfast and brunch menu with waffles, pancakes and French toast.'],
 ['Tailfins Waterfront Grill','dining','Destin','breakfast brunch waffle waffles chicken seafood oysters bbq ribs waterfront lunch dinner','https://tailfinswaterfrontgrill.com/menu/','Harbor views, breakfast, seafood and a raw oyster bar.'],
  ['Camille’s at Crystal Beach','dining','Destin','seafood sushi pizza dinner dog dogs pet pets friendly allowed patio','https://www.camillesatcrystalbeach.com/camilles-restaurant-menus/','Seafood and sushi; outdoor dog seating is reported. Call to confirm.']
];
catalog.push(...additions.map(([name,kind,area,tags,url,description])=>({name,kind,area,tags,url,description})));
const aliases=[
 [/\b(go[\s-]*karts?|karting)\b/g,'gokart'],[/\b(jet[\s-]*skis?|wave runners?|waverunners?)\b/g,'jetski'],
 [/\b(movies?|cinemas?|theatres?|theaters?)\b/g,'movie'],[/\b(golfing|golf courses?)\b/g,'golf'],
 [/\b(playgrounds?)\b/g,'playground'],[/\b(waffles?)\b/g,'waffle'],[/\b(dogs?|puppies|pets?|pups?)\b/g,'dog'],
 [/\b(kids?|children|childrens)\b/g,'family'],[/\b(permits?|allowed|friendly|welcoming|accepts?|welcome)\b/g,''],
 [/\b(parmesan|parmigiana)\b/g,'parm'],[/\b(barbecue|barbeque|barbecues)\b/g,'bbq'],
 [/\b(doughnuts?|donuts?)\b/g,'donuts'],[/\b(vegetarian)\b/g,'vegetarian']
];
export function normalizeSearch(s){
 let t=String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(?:fort walton beach|okaloosa island|destin florida)\b/g,' ');for(const [re,v] of aliases)t=t.replace(re,v);
 return t.replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
}
const stop=new Set('the and for near best good with some where what which place places want food restaurant restaurants to a an is are can i we you me my our bring take get find show looking in at around please that have has do know florida fl destin fort walton okaloosa island'.split(' '));
const wordMap={gokarts:'gokart',jetskis:'jetski',oysters:'oyster',dolphins:'dolphin',parm:'parmesan',bbq:'barbecue',icecream:'ice cream'};
export function curatedSearch(q,kind,area='all'){
 const normalized=normalizeSearch(q),words=[...new Set(normalized.split(' ').filter(w=>w&&!stop.has(w)))];
 // "dog" is a constraint, not a synonym for all family activities.
 const hasDog=words.includes('dog');
 const stem=w=>wordMap[w]||w.replace(/s$/,'');
 const tokens=words.map(stem);
 const isSpecific=tokens.filter(w=>!['family','indoor','outdoor','waterfront','rainy','day','dog','golf','movie'].includes(w));
 const ranked=catalog.filter(p=>p.kind===kind&&(area==='all'||p.area===area||p.area.includes('&'))).map(p=>{
  const name=normalizeSearch(p.name),tags=normalizeSearch(p.tags+' '+p.description),hay=(name+' '+tags).split(' ').map(stem);
  const matches=tokens.filter(w=>hay.includes(w)||hay.includes(w+'s'));
  const score=matches.length*5+tokens.filter(w=>name.split(' ').map(stem).includes(w)).length*4;
  return {...p,score,matchCount:matches.length,dogMatch:hay.includes('dog'),specificMatch:isSpecific.some(w=>matches.includes(w))};
 }).filter(p=>!tokens.length||(p.matchCount>0&&(!hasDog||p.dogMatch)&&(!isSpecific.length||p.specificMatch)))
 .filter(p=>!tokens.includes('golf')||tokens.includes('mini')||!normalizeSearch(p.tags).includes('mini golf'))
 .sort((a,b)=>b.score-a.score);
 const maxMatches=Math.max(0,...ranked.map(p=>p.matchCount));
 return ranked.filter(p=>maxMatches<2||p.matchCount===maxMatches).map(({score,matchCount,dogMatch,specificMatch,...p})=>p);
}

const policySources={
 'Pazzo Italiano':'https://www.bringfido.com/restaurant/90551',
 'Camille’s at Crystal Beach':'https://www.bringfido.com/restaurant/10696',
 'Nancy Weidenhamer Dog Park':'https://www.cityofdestin.com/facilities/facility/details/Destin-Dog-Park-9',
 'Liza Jackson Park':'https://www.fwb.org/548/Athletic-Field-and-Facility-Rentals',
 'Destin Commons':'https://destincommons.com/faqs/'
};
for(const p of catalog)if(policySources[p.name])p.policyUrl=policySources[p.name];

catalog.push({name:'Another Broken Egg Cafe',kind:'dining',area:'Destin',
 tags:'breakfast brunch pancakes french toast coffee dog dogs pet pets patio outdoor family kids',
 url:'https://www.anotherbrokenegg.com/locations/destin-fl',
 policyUrl:'https://www.anotherbrokenegg.com/locations/destin-fl',
 description:'Breakfast and brunch at Destin Commons; the restaurant lists pet-friendly patio dining.'});
