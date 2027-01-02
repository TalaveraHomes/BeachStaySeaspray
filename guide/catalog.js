// Editorial starting points. Ratings, hours and reviews are never invented.
export const catalog=[
 ['The Donut Hole','dining','Destin','breakfast doughnuts donuts brunch pancakes coffee','https://donutholerestaurant.com/','Hearty breakfasts and fresh doughnuts.'],
 ['The Gulf','dining','Okaloosa Island','seafood lunch grouper waterfront outdoor fish shrimp','https://thegulf.com/locations/fort-walton-beach/fort-walton-beach-menu/','Waterfront outdoor dining and Gulf seafood.'],
 ['Clemenza’s at Uptown','dining','Fort Walton Beach','italian pizza wood fired chicken parmesan parm pasta dinner lasagna','https://clemenzasuptown.wordpress.com/','Classic Italian dishes and wood-fired pizza.'],
 ['Dewey Destin’s Harborside','dining','Destin','seafood dinner waterfront fish shrimp harbor','https://www.destinseafood.com/Harborside-Restaurant/','Sit-down seafood on the harbor.'],
 ['Stewby’s Seafood Shanty','dining','Fort Walton Beach','seafood fish tacos shrimp lunch casual','https://stewbys.com/menu/','Casual Gulf seafood and fish tacos.'],
 ['Ciao Italian Bistro & Pizza','dining','Destin','italian pizza pasta chicken parmesan dinner','https://www.ciaoitaliandestin.com/menu','Stone-baked pizza and Italian favorites.'],
 ['Pazzo Italiano','dining','Destin','italian pizza wood fired pasta chicken parm parmesan dinner','https://www.pazzodestin.com/destin-italian-restaurant/','Wood-fired pizza and Italian classics.'],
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
export function curatedSearch(q,kind,area='all'){
 const words=q.toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>2&&!['the','and','for','near','best','good','with','some','where','place','places','want','food','restaurant','restaurants','to'].includes(w));
 const synonyms={parm:['parmesan','italian'],parmesan:['parm','italian'],barbecue:['bbq','barbeque'],barbeque:['bbq','barbecue'],donuts:['doughnuts','breakfast'],doughnuts:['donuts','breakfast'],children:['kids','family'],child:['kids','family'],rain:['rainy'],indoor:['rainy'],dolphin:['dolphins'],oyster:['oysters']};
 const expanded=new Set(words.flatMap(w=>[w,...(synonyms[w]||[])]));
 return catalog.filter(p=>p.kind===kind&&(area==='all'||p.area.toLowerCase().includes(area.toLowerCase())||p.area.includes('&'))).map(p=>{
  const hay=(p.name+' '+p.tags+' '+p.description).toLowerCase();
  return {...p,score:[...expanded].reduce((n,w)=>n+(hay.includes(w)?1:0),0)};
 }).filter(p=>!words.length||p.score>0).sort((a,b)=>b.score-a.score);
}
