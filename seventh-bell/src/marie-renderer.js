import {SHEETS,sprite,paintSprite} from './art.js';
import {BOSS_DEFS} from './bosses.js';
import {BOSS_ACTIONS} from './boss-actions.js';
import {attackSeconds} from './boss-tempo.js';
import {fieldActive} from './combat-fields.js';
import {stroke,arc} from './boss-pixels.js';
import {marieAnchors} from './marie-animation.js';

// The same restrained ramps used by the player and Edran. These marks support
// the newly drawn body gestures; they never supply a substitute character.
const INK={deep:'#101c27',shade:'#29454b',teal:'#63817a',pale:'#a9b4a6',ivory:'#ede5c8',bronze:'#b9a578'};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const painter=(c,color,alpha=1)=>{c.fillStyle=color;c.globalAlpha=alpha;};
const point=(c,x,y,w=1,h=w)=>c.fillRect(Math.round(x),Math.round(y),w,h);
const owner=g=>g.world.bosses.find(e=>e.id==='marie');
const hasSanctum=()=>!!SHEETS['marie-sanctum'];

export const MARIE_ARENA_RASTERS=[
 [0,0,100],[1,0,48],[2,0,228],[0,1,118],[1,1,84],[2,1,105]
];

function place(c,id,col,row,x,y,w,alpha=1,h=null){
 const im=sprite(id,col,row),b=im.opaqueBounds,height=h??w*b.h/b.w;
 c.save();c.globalAlpha*=alpha;paintSprite(c,im,b.x,b.y,b.w,b.h,Math.round(x-w/2),Math.round(y-height),w,height);c.restore();
}
function silenceLevel(g){
 let quiet=0;for(const f of g.combatFields||[]){if(f.owner!=='marie'||f.kind!=='silence'||!fieldActive(f))continue;const elapsed=f.age-f.warning;quiet=Math.max(quiet,Math.min(1,elapsed/.16,(f.duration-elapsed)/.35));}return clamp(quiet);
}
function strikeLight(e,clock){
 if(!e||e.dead)return 0;
 const returnAge=clock-e.marieReturnBorn,returnLight=Number.isFinite(returnAge)&&returnAge>=0?clamp(1-returnAge/.22):0;
 if(e.state==='transition')return Math.sin(clamp(e.t/1.6)*Math.PI)*.3;
 if(e.state!=='attack')return returnLight;
 const release=attackSeconds(['voiceStairs','reversePeal'].includes(e.pattern)?.1:.08);
 return Math.max(returnLight,clamp(1-Math.abs(e.t-release)/.14));
}

export function renderMarieArena(r,front=false){
 const d=BOSS_DEFS.marie;if(r.g.inTutorial||r.x>d.right+180||r.x+r.width<d.left-180||!hasSanctum())return;
 const c=r.c,g=r.g,e=owner(g),mid=(d.left+d.right)/2,quiet=silenceLevel(g),light=strikeLight(e,g.clock),second=e?.phase===2;
 if(!front){
  // Muffle only the rear architecture. Player silhouettes, tells and the
  // actual damaging wave edges remain readable above this layer.
  if(quiet){c.save();painter(c,INK.deep,quiet*.12);c.fillRect(Math.round(r.x),Math.round(r.y),r.width,r.height);c.restore();}
  const glass=(second?.25:.4)*(1-quiet*.65)+light*.08;
  c.save();c.translate(Math.round((r.x-mid)*.035),0);
  place(c,'marie-sanctum',0,0,d.left+160,296,100,glass);
  place(c,'marie-sanctum',0,0,d.right-140,296,100,glass);
  place(c,'marie-sanctum',1,0,mid+5,141,48,.66+light*.14);
  painter(c,INK.shade,.7);stroke(c,mid+5,15,mid+5,70);
  place(c,'marie-sanctum',2,0,d.left+215,305,228,.39);
  place(c,'marie-sanctum',2,0,d.right-195,305,228,.39);
  place(c,'marie-sanctum',0,1,mid+15,307,118,.35);
  place(c,'marie-sanctum',1,1,d.left+18,308,84,.58);
  place(c,'marie-sanctum',1,1,d.right-18,308,84,.58);
  c.restore();
 }else{
  // Existing painted candles carry the same stone/ivory material language.
  for(const x of[d.left+83,d.right-80])place(c,'cathedral-detail',3,3,x,305,23,.74-quiet*.3);
 }
}

function note(c,x,y,size,alpha=1){
 const im=sprite('combat-atlas',1,0),b=im.opaqueBounds;c.save();c.globalAlpha*=alpha;
 paintSprite(c,im,b.x,b.y,b.w,b.h,Math.round(x-size*.42),Math.round(y-size*.55),Math.round(size*.85),Math.round(size));c.restore();
}
function futureSteps(){const d=BOSS_DEFS.marie,mid=(d.left+d.right)/2;return[[-240,255],[-110,210],[35,170],[190,210]].map(([x,y])=>({x:mid+x,y,w:105,h:18}));}
export function mariePreparation(r,e){
 if(e.id!=='marie'||!e.boss||e.dead)return false;
 if(e.state!=='windup')return false;
 const a=BOSS_ACTIONS[e.pattern];if(!a)return false;
 const c=r.c,f=clamp(e.t/a.windup),at=marieAnchors(e),bell=at.bell,hand=at.hand;
 c.save();
 // One small clapper light sits on the real held bell. The head and robes
 // are always drawn by the body sheet, never reconstructed with effects.
 if(f>.55){painter(c,INK.bronze,.35+f*.3);point(c,bell.x-1,bell.y+2,2,1);}
 if(e.pattern==='choirShards'){
  for(let n=0;n<3;n++)note(c,hand.x+e.dir*(5+n*7),hand.y-3-n*4,5,.12+f*.2);
 }else if(e.pattern==='voiceStairs'&&f>.42){
  const gathered=clamp((f-.42)/.58);
  for(const p of futureSteps()){
   painter(c,INK.teal,.16+gathered*.25);
   for(let n=0;n<7;n++){const x=p.x+p.w*(n+.5)/7,dy=Math.round((1-gathered)*(8+n%3*3));stroke(c,x-2,p.y+p.h-dy,x+2,p.y+p.h-dy);}
   // Broken pre-echoes are not a completed landing rim. The continuous
   // bright rim is only drawn once the controller creates the real collider.
   painter(c,INK.pale,gathered*.32);for(let x=p.x+8;x<p.x+p.w;x+=16)stroke(c,x,p.y+1,x+3,p.y+1);
  }
 }else if(e.pattern==='silentGround'){
  painter(c,INK.pale,.3+f*.35);stroke(c,hand.x-3,hand.y,hand.x+3,hand.y);painter(c,INK.shade,.6);point(c,hand.x-1,hand.y-1,3,3);
 }else if(e.pattern==='reversePeal'){
  painter(c,INK.teal,.15+f*.3);for(const side of[-1,1])stroke(c,hand.x+side*(12-6*f),hand.y-2,hand.x+side*(8-4*f),hand.y);
 }
 c.restore();return true;
}

export function marieFieldEffect(r,f){
 if(f.owner!=='marie'||!['ring','silence'].includes(f.kind))return false;
 const c=r.c,active=fieldActive(f);c.save();
 if(f.kind==='ring'){
  if(active){const radius=Math.max(0,(f.age-f.warning)*f.speed),ry=f.ry||24,thick=f.thickness||7;
   // Exact center, radius, vertical reach and radial band from the collision
   // field. No large decorative outer circle suggesting a second hit area.
   for(const[offset,color,alpha]of[[-thick,INK.shade,.45],[0,INK.teal,.85],[thick,INK.pale,.48]])if(radius+offset>0){painter(c,color,alpha);arc(c,f.x,f.y,radius+offset,ry,0,Math.PI*2);}
   painter(c,INK.ivory,.92);for(const side of[-1,1]){const x=f.x+side*radius;stroke(c,x,f.y-4,x,f.y+4);point(c,x-side,f.y-1,2,2);}
  }
 }else{
  const progress=clamp(f.age/Math.max(.001,f.warning)),y=f.y+f.h-2;c.beginPath();c.rect(f.x,f.y,f.w,f.h);c.clip();
  if(active){painter(c,INK.deep,.82);c.fillRect(Math.round(f.x),Math.round(f.y),Math.round(f.w),Math.round(f.h));painter(c,INK.teal,.75);for(let x=f.x+3;x<f.x+f.w-2;x+=10)stroke(c,x,y,x+4,y);painter(c,INK.pale,.8);for(const x of[f.x,f.x+f.w-1])stroke(c,x,f.y+1,x,y);}
  else{painter(c,INK.shade,.6);stroke(c,f.x,y,f.x+f.w-1,y);painter(c,INK.pale,.75);for(let x=f.x;x<f.x+f.w*progress;x+=7)stroke(c,x,y,Math.min(x+3,f.x+f.w-1),y);}
  const mid=f.x+f.w/2;painter(c,active?INK.shade:INK.teal,.8);stroke(c,mid-4,f.y+3,mid+4,f.y+3);stroke(c,mid-4,f.y+2,mid+4,f.y+4); // crossed, muted choral line
 }
 c.restore();return true;
}

export function marieProjectile(c,q,g){
 if(q.owner!=='marie'||!['note','choirWave'].includes(q.kind))return false;
 const radius=q.radius||6,dir=Math.sign(q.vx)||1,incoming=q.kind==='choirWave'&&owner(g)?.mariePeal?.dir!==undefined&&dir!==owner(g).mariePeal.dir;c.save();
 if(q.kind==='note'){
  // The actual musical-note artwork is fitted inside the projectile's
  // existing radius, rather than enlarged beyond the collision footprint.
  note(c,q.x,q.y,Math.round(radius*1.8));
  painter(c,INK.pale,.36);stroke(c,q.x-dir*(radius+2),q.y,q.x-dir*(radius+5),q.y);
 }else{
  const r=radius-1;let previous=null;
  for(let y=-r;y<=r;y++){
   const x=q.x+dir*Math.sqrt(Math.max(0,r*r-y*y))*.72,p={x,y:q.y+y};
   if(previous){painter(c,INK.shade,.85);stroke(c,previous.x-dir*2,previous.y,p.x-dir*2,p.y,3);painter(c,incoming?INK.pale:INK.teal,.95);stroke(c,previous.x,previous.y,p.x,p.y,2);painter(c,INK.ivory,.86);stroke(c,previous.x+dir,previous.y,p.x+dir,p.y);}
   previous=p;
  }
  painter(c,INK.pale,.36);stroke(c,q.x-dir*(radius-1),q.y-2,q.x-dir*(radius+2),q.y);stroke(c,q.x-dir*(radius-1),q.y+2,q.x-dir*(radius+2),q.y);
 }
 c.restore();return true;
}

export function mariePlatform(r,p){
 if(p.owner!=='marie'||p.style!=='voice'||!hasSanctum())return false;
 const c=r.c,im=sprite('marie-sanctum',2,1),b=im.opaqueBounds,forming=clamp(p.age/.18),retiring=p.age>p.life-1.4;
 c.save();c.beginPath();c.rect(p.x,p.y,p.w,p.h);c.clip();c.globalAlpha=retiring?(Math.floor(r.g.clock*8)%2?.6:.9):.82+.18*forming;
 paintSprite(c,im,b.x,b.y,b.w,b.h,Math.round(p.x),Math.round(p.y),p.w,p.h);
 painter(c,INK.ivory,retiring?.78:1);stroke(c,p.x,p.y,p.x+p.w-1,p.y);
 if(forming<1){painter(c,INK.pale,(1-forming)*.4);const x=p.x+p.w/2,reach=p.w*.5*forming;stroke(c,x-reach,p.y+5,x+reach,p.y+5);}
 c.restore();return true;
}

export function marieEffect(r,e){
 if(e.kind!=='marieCast')return false;
 const c=r.c,f=clamp(1-e.life/e.max),x=e.x,y=e.y;c.save();
 // A brief clapper/hand flash, not a floating spell disk or body afterimage.
 painter(c,INK.ivory,(1-f)*.75);stroke(c,x-2,y,x+2,y);stroke(c,x,y-2,x,y+2);
 painter(c,INK.teal,(1-f)*.55);for(const side of[-1,1])stroke(c,x+side*(3+f*4),y+1,x+side*(5+f*4),y+2);
 c.restore();return true;
}
