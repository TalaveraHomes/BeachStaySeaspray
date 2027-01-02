// Menu evidence from published restaurant menus. Checked 2027-01-01.
// Entries are editorial, not live availability or quality rankings.
export const menuPatterns=[
 ['breakfast-evening',/\b(breakfast\s+(?:for|at|in the)\s+(?:dinner|night|evening)|breakfast\s+tonight|all[\s-]day breakfast|breakfast all day)\b/i],
 ['fajitas',/\bfajitas?\b/i],['appetizers',/\b(appetizers?|starters?|small plates|something to share)\b/i],
 ['crab-dip',/\b(crab|seafood)\s+(?:and shrimp\s+)?dip\b/i],['calamari',/\bcalamari\b/i],
 ['wings',/\b(chicken\s+)?wings?\b/i],['nachos',/\bnachos?\b/i],
 ['queso',/\b(queso|cheese dip)\b/i],['guacamole',/\bguacamole\b/i],
 ['smoked-tuna-dip',/\bsmoked tuna dip\b/i],['shrimp-grits',/\bshrimp (?:and|&) grits\b/i]
];
const rows=[
 ['Waffle House #91','Fort Walton Beach','https://locations.wafflehouse.com/ftwaltonbeach-fl-91/',
  ['breakfast-evening'],['Waffles','Egg breakfasts','Hashbrowns'],'The location lists 24-hour service and a breakfast menu.'],
 ['Waffle House #662','Destin','https://locations.wafflehouse.com/destin-fl-662/',
  ['breakfast-evening'],['Waffles','Egg breakfasts','Hashbrowns'],'The location lists 24-hour service and a breakfast menu.'],
 ['Cracker Barrel Old Country Store','Destin','https://www.crackerbarrel.com/locations/states/fl/destin/479',
  ['breakfast-evening'],['All-day breakfast'],'The location advertises all-day breakfast; check current hours.'],
 ['Pepito’s Mexican Restaurant','Fort Walton Beach','https://mypepitos.com/menu/',
  ['fajitas','appetizers','nachos'],['Steak and seafood fajitas','Loaded tortilla chips'],'The restaurant menu lists fajitas and loaded tortilla chips.'],
 ['Pepito’s Mexican Restaurant – Destin','Destin','https://mypepitos.com/destin-best-mexican-restaurant-margaritas/',
  ['fajitas'],['Sizzling fajitas'],'The Destin location highlights fajitas; check the local menu.'],
 ['Rockin’ Tacos Grill & Tequila Bar','Fort Walton Beach','https://www.rockintacos.com/menu',
  ['fajitas','appetizers','nachos'],['Fajitas','Loaded tortilla chips'],'The beachfront restaurant lists fajitas and shareable starters.'],
 ['Que Pasa Mexican Kitchen & Tequila','Destin','https://quepasamexjax.com/locations/que-pasa-mex-destin-menu/',
  ['fajitas','appetizers'],['Fajitas','Vegetable fajitas'],'The Destin menu lists a fajita section.'],
 ['The Shack','Fort Walton Beach','https://theshackfwb.com/menu/food-menu/',
  ['appetizers','crab-dip','smoked-tuna-dip'],['Crab dip','Smoked tuna dip','Spinach and artichoke dip'],'The menu lists shareable dips.'],
 ['The Crab Trap – Destin','Destin','https://www.crabtrapflorida.com/menu-destin',
  ['appetizers','crab-dip'],['Hot crab and shrimp dip'],'The Destin menu lists a hot crab and shrimp dip.'],
 ['The Crab Trap – Fort Walton Beach','Fort Walton Beach','https://www.crabtrapflorida.com/menu-fort-walton-beach',
  ['appetizers','crab-dip'],['Hot crab and shrimp dip'],'The Fort Walton Beach menu lists a hot crab and shrimp dip.'],
 ['Surf Hut','Destin','https://www.surfhutdestin.com/menu',
  ['appetizers','crab-dip','smoked-tuna-dip'],['Crab and shrimp dip','Smoked tuna'],'The menu includes seafood starters and smoked tuna.'],
 ['Tailfins Waterfront Grill','Destin','https://tailfinswaterfrontgrill.com/appetizers/',
  ['appetizers','wings','queso'],['Chicken wings','Cheese dip','Oysters'],'The appetizer menu lists wings, dips and oysters.'],
 ['Fudpucker’s Beachside Bar & Grill','Destin','https://www.fudpucker.com/menu/',
  ['appetizers','nachos'],['Seafood-topped tortilla chips'],'The menu includes tortilla chips topped with crab dip and shrimp.'],
 ['Harbor Docks','Destin','https://www.harbordocks.com/menus/',
  ['appetizers','sushi'],['Seafood starters','Sushi rolls'],'The restaurant publishes seafood and sushi menus.']
];
export const menuRecords=rows.map(([name,area,url,keys,items,description])=>({
 name,kind:'dining',area,url,menuKeys:keys,menuItems:items,description,
 tags:keys.join(' ')+' '+items.join(' ')+' '+(keys.includes('breakfast-evening')?'breakfast brunch dinner all day':''),
 menuSource:url,menuChecked:'2027-01-01'
}));
