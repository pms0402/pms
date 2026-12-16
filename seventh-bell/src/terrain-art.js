import {drawCell,sprite,paintSprite} from './art.js';
import {environmentAt} from './journey-data.js';
import {terrainVariant} from './terrain-variants.js';

// Keep the worn stone architecture. Its six painted weathering variants share
// one pixel scale; clipping/fill still match the physical collider.
export const TERRAIN_INKS=[
 ['#24333c','#70828a','#15242e'],['#192d38','#8c9b9e','#12212a'],
 ['#2c2c30','#8b8278','#1c2229'],['#292d36','#8a8c94','#1b202a'],
 ['#28313a','#8a9299','#1b242e'],['#26343c','#829298','#17232e'],
 ['#282e38','#8a9099','#19222d'],['#302923','#aa9170','#191f23']
];
export function terrainRow(q,x=q.x){
 if(Number.isInteger(q.skin))return q.skin;
 if(q.mover||q.timber)return 7;
 if(q.material==='archive')return 3;if(q.material==='harbor')return 5;if(q.material==='tower')return 6;
 const e=environmentAt(x),patch=((Math.floor(x/64)*17+Math.floor(q.y/64)*7)%23+23)%23/23;
 return(e.journey&&patch<e.mix?e.to:e.from)-1;
}
export function terrainArt(r,q,{wall=false}={}){
 const c=r.c,left=Math.max(q.x,r.x),right=Math.min(q.x+q.w,r.x+r.width),top=Math.max(q.y,r.y),bottom=Math.min(q.y+q.h,r.y+r.height);
 if(left>=right||top>=bottom)return;
 c.save();c.beginPath();c.rect(q.x,q.y,q.w,q.h);c.clip();
 c.fillStyle=TERRAIN_INKS[terrainRow(q,q.x+q.w/2)][0];c.fillRect(left,top,right-left,bottom-top);
 if(wall||q.timber||q.mover&&q.id){
  const im=sprite('combat-atlas',wall?4:1,wall?(q.style==='bookcase'?2:3):3),b=im.opaqueBounds;
  paintSprite(c,im,b.x,b.y,b.w,b.h,Math.round(q.x),Math.round(q.y),q.w,q.h);
 }else if(q.mover){
  drawCell(c,'masonry',3,0,0,0,128,13,q.x,q.y,q.w,q.h);
 }else{
  const staged=Number.isInteger(q.skin),late=!staged&&['harbor','tower'].includes(q.material),archive=!staged&&q.material==='archive';
  const sheet=late?'late-objects':archive?'archive-objects':'masonry',col=staged?(q.skin===2?2:0):(q.tile??0),row=late?2:archive?1:0;
  for(let x=Math.max(Math.floor(q.x/128)*128,Math.floor(r.x/128)*128);x<Math.min(q.x+q.w,r.x+r.width+128);x+=128)
   for(let y=q.y+Math.max(0,Math.floor((r.y-q.y)/128))*128;y<bottom;y+=128){
    if(sheet==='masonry'&&col===0){const variant=terrainVariant(Math.floor(x/128),Math.floor(y/128));drawCell(c,'weathered-stone',variant%3,Math.floor(variant/3),x,y);}
    else drawCell(c,sheet,col,row,x,y,128,128);
   }
 }
 c.restore();
}
