// Near scenery and physical props share one material/pixel preparation path.
// The two redrawn atlases replace artwork within existing authored footprints.
export const ARCHITECTURE_SHEETS=['objects','services','archive-objects','late-objects','journey-objects','architecture-doors','architecture-structures'];
const families=new Set(ARCHITECTURE_SHEETS);
export const isArchitectureSprite=id=>families.has(id);

// These families also contain the original walkable stone/wood tile cells.
// Their colour ramps remain untouched; terrain keeps its explicit 128px grid.
export function isArchitectureCell(id,col,row){
 if(!families.has(id))return false;
 if(id==='objects'&&row===0)return false;
 if(id==='archive-objects'&&row===1&&col<3)return false;
 if(id==='late-objects'&&row===2)return false;
 return true;
}

// Mixed prop sheets retain their original 128px prepared floor rasters.
// Preparing them at 256px and shrinking later changes nearest-neighbour samples.
export const architectureCellSize=(id,col,row,defaultSize)=>families.has(id)&&!isArchitectureCell(id,col,row)?128:defaultSize;

const opacity={archiveShelf:.76,dockcargo:.76,beacon:.78,gearwheel:.7,resonator:.72,statue:.64,tree:.6};
export const sceneryOpacity=type=>opacity[type]??.64;
