import {sprite,paintSprite} from './art.js';
import {bragAnchors} from './brag-animation.js';
import {BOSS_ACTIONS} from './boss-actions.js';
import {fieldActive} from './combat-fields.js';
import {stroke} from './boss-pixels.js';

// Steel, soot and warm iron use the same small ramps as the native bodies.
// These marks only support the newly drawn gestures; they never draw a limb.
const INK={soot:'#101c27',iron:'#40535a',edge:'#91a0a6',pale:'#c4cccb',ash:'#a9b4a6',coal:'#49353a',ember:'#926151',warm:'#bb8970',hot:'#ded0a3'};
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
function ink(c,color,alpha=1){c.fillStyle=color;c.globalAlpha=alpha;}
function point(c,x,y,w=1,h=w){c.fillRect(Math.round(x),Math.round(y),w,h);}
function owner(g){return g.world?.bosses?.find(e=>e.id==='brag');}

export function bragPreparation(r,e){
 if(e.id!=='brag'||!e.boss||e.dead||e.state!=='windup')return false;
 const action=BOSS_ACTIONS[e.pattern];if(!action)return false;
 const f=clamp(e.t/action.windup),at=bragAnchors(e),c=r.c;c.save();
 // The full anticipation comes from the body sheet. Only the last instant
 // catches a small metal edge, rather than a floating charge disk.
 if(f>.88){const p=e.pattern==='anvilStrike'?at.hammer:e.pattern==='overheat'?at.chest:at.hand;ink(c,e.pattern==='overheat'?INK.warm:INK.pale,.75);point(c,p.x-1,p.y,2,1);}
 c.restore();return true;
}

export function bragSteelEffect(r,e){
 if(e.id!=='brag'||!e.boss)return false;
 if(e.dead||!e.steel||e.steel.life<=0)return true;
 const tip=bragAnchors(e).hammer,previous=bragAnchors({...e,t:Math.max(0,e.t-.035)}).hammer,distance=Math.hypot(tip.x-previous.x,tip.y-previous.y);
 if(distance<1||distance>45)return true;
 const c=r.c,fade=clamp(e.steel.life/e.steel.max),length=Math.min(12,distance),t=length/distance;
 c.save();ink(c,INK.edge,.32*fade);stroke(c,tip.x+(previous.x-tip.x)*t,tip.y+(previous.y-tip.y)*t,tip.x,tip.y);c.restore();return true;
}

export function bragFieldEffect(r,f){
 if(f.owner!=='brag'||!['metal','lava','heat'].includes(f.kind)||!Number.isFinite(f.w)||!Number.isFinite(f.h))return false;
 const c=r.c,active=fieldActive(f),progress=clamp(f.age/Math.max(.001,f.warning)),bottom=f.y+f.h-1,right=f.x+f.w-1,time=r.g.clock;
 // Moving/following fields can have fractional coordinates. An inward whole-
 // pixel clip prevents a soft half-pixel fringe or art outside the real area.
 const left=Math.ceil(f.x),top=Math.ceil(f.y),clipRight=Math.floor(f.x+f.w),clipBottom=Math.floor(f.y+f.h);
 c.save();c.beginPath();c.rect(left,top,Math.max(0,clipRight-left),Math.max(0,clipBottom-top));c.clip();
 if(!active){
  // Broken etched edges mean preparation. The continuous hot edge appears
  // only when the existing controller activates this exact footprint.
  ink(c,INK.iron,.8);stroke(c,f.x,bottom,right,bottom);
  ink(c,INK.warm,.72);for(let x=f.x;x<f.x+f.w*progress;x+=8)stroke(c,x,bottom,Math.min(x+3,right),bottom);
  ink(c,INK.ash,.65);for(const x of[f.x,right])stroke(c,x,bottom-3,x,bottom);
  if(f.kind==='heat'){ink(c,INK.warm,progress*.5);for(const x of[f.x+1,right-1])for(let y=f.y+5;y<bottom-5;y+=12)stroke(c,x,y,x,y+3);}
 }else if(f.kind==='lava'){
  ink(c,INK.coal,.9);c.fillRect(Math.round(f.x),Math.round(f.y),Math.ceil(f.w),Math.ceil(f.h));
  // Horizontal moving iron folds, all clipped to the live trough. No flames
  // above the hit region suggest an additional damaging height.
  for(let y=f.y+3;y<bottom;y+=5){ink(c,(Math.floor((y-f.y)/5)%2)?INK.ember:INK.warm,.7);for(let x=f.x-12;x<right;x+=23){const drift=Math.floor((time*18+y*.6)%23);stroke(c,x+drift,y,x+drift+11,y);}}
  ink(c,INK.hot,.9);stroke(c,f.x,f.y+1,right,f.y+1);ink(c,INK.warm,.9);stroke(c,f.x,bottom,right,bottom);
 }else if(f.kind==='metal'){
  ink(c,INK.coal,.9);c.fillRect(Math.round(f.x),Math.round(f.y+2),Math.ceil(f.w),Math.max(1,Math.floor(f.h-2)));
  for(let x=f.x;x<right;x+=9){const y=f.y+3+(Math.floor((x-f.x)/9)%2)*2;ink(c,INK.warm,.9);stroke(c,x,y,Math.min(x+5,right),y-2);ink(c,INK.hot,.85);point(c,x+2,y-1,2,1);}
  ink(c,INK.hot,.9);stroke(c,f.x,bottom,right,bottom);
 }else{
  // The forge's heat stays around the lower body. Sparse rising vent marks
  // leave the new armour silhouette readable instead of recolouring it.
  ink(c,INK.warm,.7);for(const x of[f.x+1,right-1])for(let y=f.y+2;y<bottom-3;y+=10)stroke(c,x,y,x,y+4);
  for(let n=0;n<8;n++){const rise=(time*16+n*11)%Math.max(1,f.h-6),x=f.x+6+n*(f.w-12)/7,y=bottom-2-rise;ink(c,n%2?INK.ember:INK.warm,.4*(1-rise/Math.max(1,f.h)));point(c,x,y,1,2);}
  ink(c,INK.hot,.88);stroke(c,f.x,bottom,right,bottom);
 }
 c.restore();return true;
}

function projectileArt(c,col,row,q){
 const im=sprite('combat-atlas',col,row),b=im.opaqueBounds,diameter=Math.max(2,(q.radius||4)*2),scale=(diameter-1)/Math.max(b.w,b.h),w=Math.max(1,Math.floor(b.w*scale)),h=Math.max(1,Math.floor(b.h*scale));
 paintSprite(c,im,b.x,b.y,b.w,b.h,Math.round(q.x-w/2),Math.round(q.y-h/2),w,h);
}
export function bragProjectile(c,q,g){
 if(q.owner!=='brag'||!['ironWeight','metalShard'].includes(q.kind))return false;
 c.save();
 if(q.kind==='ironWeight'&&q.tether){
  const e=owner(g);if(e){const hand=bragAnchors(e).hand,dx=q.x-hand.x,dy=q.y-hand.y,length=Math.hypot(dx,dy)||1;
   // Thin iron links are a non-damaging tether; only the existing weight
   // collider is highlighted. The chain begins at the actual held hand.
   for(let d=0;d<length;d+=6){const t=d/length,x=hand.x+dx*t,y=hand.y+dy*t;ink(c,INK.iron,.9);stroke(c,x,y,x+dx/length*3,y+dy/length*3);ink(c,INK.edge,.8);point(c,x,y);}
  }
 }
 projectileArt(c,q.kind==='ironWeight'?4:2,1,q);
 // One bright edge gives the physically small shard a readable leading tip.
 const sign=Math.sign(q.vx)||1;ink(c,q.kind==='ironWeight'?INK.pale:INK.hot,.95);point(c,q.x+sign*Math.max(0,(q.radius||4)-2),q.y,1,1);
 c.restore();return true;
}

export function bragEffect(r,e){
 if(!['bragContact','bragCast','bragMiss'].includes(e.kind))return false;
 const c=r.c,f=clamp(1-e.life/e.max),x=e.x,y=e.y;c.save();
 if(e.kind==='bragContact'){
  ink(c,INK.pale,(1-f)*.95);stroke(c,x-3-f*3,y-1,x+3+f*3,y+1);stroke(c,x,y-3-f*2,x,y+2);
  for(let n=0;n<4;n++){const side=n%2?1:-1;ink(c,n%2?INK.warm:INK.edge,(1-f)*.75);point(c,x+side*(4+f*(5+n*2)),y-2-f*(3+n%3),n%2?1:2,1);}
 }else if(e.kind==='bragMiss'){
  ink(c,INK.edge,(1-f)*.25);for(let n=0;n<3;n++)point(c,x-e.dir*(2+n*3),y+n%2,2,1);
 }else{
  ink(c,e.pattern==='overheat'?INK.warm:INK.pale,(1-f)*.65);stroke(c,x-2,y,x+2,y);
  if(e.pattern==='metalSpray')for(let n=0;n<3;n++){ink(c,INK.warm,(1-f)*.45);point(c,x+e.dir*(3+n*2),y-n,1,1);}
 }
 c.restore();return true;
}
