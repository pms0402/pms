import {portalInScene,PASSAGE_BACKDROPS} from './passage-layout.js';
import {liftById} from './lift-controls.js';
import {inCathedralBay} from './cathedral-presentation.js';
import {cathedralPortal} from './cathedral-renderer.js';
import {sprite,paintSprite} from './art.js';
import {journeyAt} from './journey-data.js';
// New drawings keep the old prop's destination rectangle and foot anchor.
// Artwork selection never changes passage geometry or interaction positions.
const doors={0:0,2:1,3:2,4:3,8:4,9:5,10:6,11:7,14:8,16:9};
const structures={21:0,13:1,12:2,15:3,22:4,23:5,5:6,6:7,17:8};
// Measured opaque width/height from the original 128px cells in 0.24.0.
// Preparing the retained atlas at 256px can round its bounds differently;
// redrawn artwork must not inherit that change in its destination rectangle.
const originalRatios={0:96/89,2:87/88,3:82/84,4:89/78,5:84/87,6:93/63,8:84/83,9:86/82,10:85/83,11:86/80,12:87/78,13:79/77,14:87/77,15:78/83,16:85/84,17:85/60,21:86/78,22:82/79,23:75/85};
export function journeyPropRect(index,x,y,height,bounds){
 const w=height*(originalRatios[index]??bounds.w/bounds.h);
 return{x:Math.round(x-w/2),y:Math.round(y-height),w:Math.round(w),h:Math.round(height)};
}
export function journeyProp(c,index,x,y,height=120,alpha=1){
 const original=sprite('journey-objects',index%6,Math.floor(index/6)),rect=journeyPropRect(index,x,y,height,original.opaqueBounds);
 const door=doors[index],structure=structures[index],im=door!==undefined?sprite('architecture-doors',door%4,Math.floor(door/4)):structure!==undefined?sprite('architecture-structures',structure%3,Math.floor(structure/3)):original,b=im.opaqueBounds;
 c.save();c.globalAlpha=alpha;paintSprite(c,im,b.x,b.y,b.w,b.h,rect.x,rect.y,rect.w,rect.h);c.restore();
}
// Paint rock masses before the real terrain so the deck covers their facing
// edge. Their recorded y remains the landing anchor; the bulk sits beneath it.
export function renderJourneySupports(r){const j=journeyAt(r.g.p.x);if(!j)return;for(const d of r.g.world.journeyScenery||[])if(d.belowDeck&&d.journey===j.id&&d.x>r.x-260&&d.x<r.x+r.width+260)journeyProp(r.c,d.art,d.x,d.y+d.size-12,d.size,.82);}
export function renderJourneys(r){const g=r.g,c=r.c,j=journeyAt(g.p.x),visible=x=>x>r.x-260&&x<r.x+r.width+260;
 if(j){for(let dx=130;dx<j.length;dx+=210){const x=j.start+dx;if(!visible(x))continue;const floors=g.world.platforms.filter(q=>q.journey===j.id&&q.foundation&&x>=q.x&&x<q.x+q.w),y=floors[0]?.y||302;const blend=Math.max(0,Math.min(1,(dx/j.length-.3)/.4)),height=['mine','crypt','rail'].includes(j.kind)?210:180;if(blend<1)journeyProp(c,PASSAGE_BACKDROPS[j.kind][0],x,y,height,.24*(1-blend));if(blend>0)journeyProp(c,PASSAGE_BACKDROPS[j.kind][1],x,y,height,.24*blend);}
 }
 for(const d of g.world.journeyScenery||[])if(!d.belowDeck&&d.journey===j?.id&&visible(d.x))journeyProp(c,d.art,d.x,d.y,d.size,.82);
 for(const o of g.world.objects){if(!visible(o.x))continue;if(['journey-door','journey-exit'].includes(o.type)){if(!portalInScene(g.p.x,o))continue;if(o.id==='pilgrim-return'&&inCathedralBay(o.x,o.y))cathedralPortal(c,o.x,o.y);else journeyProp(c,o.art,o.x,o.y,220);r.glow(o.x,o.y-75,48,'#b8c7a4');}else if(['journey-call','journey-latch'].includes(o.type)){journeyProp(c,o.art,o.x,o.y,54);if(o.type==='journey-call'){const m=liftById(g.world,o.machine);c.fillStyle=m?.enabled&&!g.profile.routes[m.enabled]?'#6d777b':m&&Math.abs(m.y-o.target)<2?'#b3d2bb':'#d8ae75';c.fillRect(Math.round(o.x)-1,Math.round(o.y)-41,2,3);}}}
 // Ward posts mark the actual protected interval; overlapping shrines share posts.
 const zones=(g.world.sanctuaries||[]).filter(z=>z.x+z.w>r.x-80&&z.x<r.x+r.width+80).sort((a,b)=>a.x-b.x),merged=[];
 for(const z of zones){const last=merged.at(-1);if(last&&z.x<=last.x+last.w&&z.floor===last.floor){last.w=Math.max(last.w,z.x+z.w-last.x);}else merged.push({...z});}
 for(const z of merged)for(const x of[z.x+10,z.x+z.w-10]){if(!visible(x))continue;journeyProp(c,18,x,z.floor,46,.9);if(!g.bossActive)r.glow(x,z.floor-28,38,'#a4d6c7');}
}
