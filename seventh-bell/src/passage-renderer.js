import {terrainArt,TERRAIN_INKS,terrainRow} from './terrain-art.js';
export function solidTerrainBase(r,q){if(q.echo)return;r.c.fillStyle=TERRAIN_INKS[terrainRow(q)][0];r.c.fillRect(q.x,q.y,q.w,q.h);}
export function passageWall(r,q){terrainArt(r,q,{wall:true});}
