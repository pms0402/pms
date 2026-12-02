import {drawCell} from './art.js';
import {environmentAt} from './journey-data.js';

export const TERRAIN_INKS=[
 ['#283944','#81918e','#14242e'],['#253743','#a0aaa8','#142631'],
 ['#282b30','#9c8e78','#171d24'],['#302b29','#aa9475','#1b2025'],
 ['#39414b','#b5b8af','#222c36'],['#29363c','#9ba59a','#17262e'],
 ['#30313d','#a4a2a7','#1b2330'],['#302923','#aa9170','#191f23']
];
export function terrainRow(q,x=q.x){
 if(Number.isInteger(q.skin))return q.skin;
 if(q.mover||q.timber)return 7;
 if(q.material==='archive')return 3;if(q.material==='harbor')return 5;if(q.material==='tower')return 6;
 const e=environmentAt(x),patch=((Math.floor(x/64)*17+Math.floor(q.y/64)*7)%23+23)%23/23;
 return(e.journey&&patch<e.mix?e.to:e.from)-1;
}
// All structural ink stays within the real collider. Caps are cropped strips,
// never stretched icons; thin ledges and tall foundations use the same scale.
export function terrainArt(r,q,{wall=false}={}){
 const c=r.c,left=Math.max(q.x,r.x),right=Math.min(q.x+q.w,r.x+r.width),top=Math.max(q.y,r.y),bottom=Math.min(q.y+q.h,r.y+r.height);
 if(left>=right||top>=bottom)return;
 c.save();c.beginPath();c.rect(q.x,q.y,q.w,q.h);c.clip();
 const row=terrainRow(q,q.x+q.w/2),p=TERRAIN_INKS[row];c.fillStyle=p[0];c.fillRect(left,top,right-left,bottom-top);
 for(let y=q.y+Math.max(0,Math.floor((top-q.y)/64))*64;y<bottom;y+=64)
  for(let x=Math.floor(left/64)*64;x<right;x+=64){
   const skin=terrainRow(q,x+32),variant=((Math.floor(x/64)*3+Math.floor((y-q.y)/64))%4+4)%4;
   drawCell(c,'world-masonry',!wall&&y===q.y&&!q.ceiling?4:variant,skin,x,y);
  }
 if(!wall&&!q.ceiling&&q.y>=top-1){
  drawCell(c,'world-masonry',5,row,0,0,7,64,q.x,q.y,7,64);
  drawCell(c,'world-masonry',6,row,57,0,7,64,q.x+q.w-7,q.y,7,64);
  c.fillStyle=p[1];c.fillRect(q.x,q.y,q.w,1);
 }
 c.fillStyle=p[2];c.fillRect(q.x,q.y+1,1,q.h-1);c.fillRect(q.x+q.w-1,q.y+1,1,q.h-1);
 if(q.h<=32)c.fillRect(q.x,q.y+q.h-2,q.w,2);
 if(wall){drawCell(c,'world-masonry',7,row,0,0,8,64,q.x,q.y,8,64);c.fillStyle=p[2];c.fillRect(q.x+q.w-3,q.y,3,q.h);}
 c.restore();
}
