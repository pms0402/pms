// Authored dressing and interaction positions on the existing map. These are
// local placement repairs: no room, checkpoint, mechanism, reward or save key
// is replaced. In particular, lift controls stay at their original landings.
export const OBJECT_PLACEMENTS=[
 // Give the arrival door its own bay; Elma stands beside the onward route.
 ['elma-guide-2',6640,302],['elma-guide-3',11800,302],
 ['elma-guide-4',17545,302],['elma-guide-5',24110,302],
 ['elma-guide-6',30645,302],['dockkeeper',31160,302],
 ['elma-guide-7',36265,302],
 // Keep the return arch on its permanent landing. This one fixed call post
 // moves 33px toward the shaft; its machine, target and travel are unchanged.
 ['tower-lower-call-302',36400,302],
 // Separate reward chests from the machinery and its stationary call posts.
 ['ash-cache',13705,114],['route-archive-cache',19170,-180],
 // The top room reads from left to right: call post, chest, notes, lens,
 // return lever, call post. The existing lift paths remain unobstructed.
 ['route-tower-cache',36540,-1000],['conductor-notes',36608,-1000],
 ['tower-lens',36678,-1000],['tower-return-lever',36742,-1000]
];

const SCENERY_PLACEMENTS=[
 ['statue',2390,302,2600,302],
 ['statue',8300,302,8550,302],
 ['statue',12760,302,12550,302],
 ['statue',14080,302,14360,302],
 // Shelves belong inside the lower reading room, rather than inside its wall.
 ['archiveShelf',20140,430,20270,430],
 // Keep the entrance arch and the archive rest stop free of shelf silhouettes.
 ['archiveShelf',17410,302,17900,302],
 ['archiveShelf',19760,302,20065,302],
 // Cargo is stacked in its own stretch of quay, away from the service bench.
 ['dockcargo',32710,302,33000,302],
 ['dockcargo',30880,302,31680,302],
 ['dockcargo',31460,302,31510,302],
 // The large rear beacon is a distant quay fixture, not a second copy of the
 // interactive lantern behind the progression gate.
 ['beacon',34230,302,33480,302],
 // Put decorative engines in the long gear hall, outside doors and rest bays.
 ['gearwheel',36390,302,38850,302],
 ['gearwheel',36840,302,38660,302],
 ['gearwheel',39820,302,39500,302]
];

export function applyWorldPlacement(world){
 for(const[id,x,y]of OBJECT_PLACEMENTS){const o=world.objects.find(o=>o.id===id);if(o)Object.assign(o,{x,y});}
 // Resolve the original records before changing coordinates so an authored
 // destination can never accidentally match a later source in this table.
 const scenery=SCENERY_PLACEMENTS.map(([type,fromX,fromY,x,y])=>({
  item:world.scenery.find(o=>o.type===type&&o.x===fromX&&o.y===fromY),x,y
 }));
 for(const{item,x,y}of scenery)if(item)Object.assign(item,{x,y});
 return world;
}
