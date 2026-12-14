import {chapterAtWorld} from './layout.js';

const cached=new WeakMap();
const temporary=q=>q.echo||q.voice||q.memory||q.tide||q.resonance||q.index||q.routeMode||q.bridge||q.journey;

// Lamps hang from real permanent masonry. The old fixed world-space grid put
// fixtures in the middle of stairs, lifts and empty air after rooms were added.
export function worldLamps(world){
 if(cached.has(world))return cached.get(world);
 const lamps=[];
 for(const roof of world.platforms){
  if(!roof.oneway||roof.ceiling||roof.w<180||temporary(roof))continue;
  const n=Math.ceil(roof.w/260);
  for(let i=0;i<n;i++){
   const x=Math.round(roof.x+roof.w*(i+.5)/n),anchor=roof.y+roof.h,y=anchor+44;
   const below=world.platforms.filter(q=>!q.ceiling&&!temporary(q)&&q.x<=x&&q.x+q.w>=x&&q.y>=anchor).sort((a,b)=>a.y-b.y)[0];
   if(!below||below.y-y<64)continue;
   if(world.gates.some(q=>!q.mapBoundary&&x+25>q.x&&x-25<q.x+q.w&&y>q.y&&anchor<q.y+q.h))continue;
   if(lamps.some(q=>Math.abs(q.x-x)<90&&Math.abs(q.y-y)<60))continue;
   lamps.push({x,y,anchor,roof,type:chapterAtWorld(x)===4?'archiveLamp':'lantern'});
  }
 }
 cached.set(world,lamps);return lamps;
}
