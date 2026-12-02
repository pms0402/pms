import {bossPose} from './boss-motion.js';
import {minibossPose} from './miniboss-motion.js';
import {sprite,paintSprite} from './art.js';
import {bossStyle,inks,clamp,ink,pixel,stroke,polygon,arc,stamp,spark,mote,page,seal} from './boss-pixels.js';

// All history is renderer-owned and bounded. It never changes the enemy, save,
// damage volume, attack timer or camera exposure.
const echoes=new WeakMap();
export function bossMotionEchoes(r,e){
 if(!e.boss&&!e.miniboss||e.training)return;
 const now=r.g.clock,attack=e.state==='attack'&&!e.dead&&!(e.stagger>.12),pose=e.miniboss?minibossPose(e):bossPose(e);
 let track=echoes.get(e);
 if(!track||now<track.time||e.dead){track={time:now,samples:[],key:''};echoes.set(e,track);}
 track.time=now;track.samples=track.samples.filter(q=>now-q.time<.16);
 if(!pose||e.dead||e.stagger>.12){track.samples=[];track.key='';return;}
 const key=[e.attackSerial,e.attackIndex,e.pattern,pose.sheet,pose.row,pose.col,e.dir].join(':');
 if(attack&&(key!==track.key||!track.samples.length||Math.abs(e.x-(track.samples.at(-1)?.x??e.x))>9)){
  track.key=key;track.samples.push({pose:{...pose},x:e.x,y:e.y,dir:e.dir,time:now});
  if(track.samples.length>4)track.samples.shift();
 }else if(attack&&track.samples.length){
  track.samples.at(-1).time=now;
 }
 const c=r.c;let drawn=0;
 for(let n=track.samples.length-(attack?2:1);n>=0&&drawn<2;n--){
  const q=track.samples[n],age=now-q.time;if(age<.015||age>.16)continue;
  const im=sprite(q.pose.sheet,q.pose.col,q.pose.row),scale=q.pose.size/(e.miniboss?128:192);
  c.save();c.globalAlpha=(pose.authored?.035:.11)*(1-age/.16);c.translate(Math.round(q.x),Math.round(q.y));if(q.dir<0)c.scale(-1,1);
  paintSprite(c,im,-q.pose.root*scale,-q.pose.foot*scale,q.pose.size,q.pose.size);c.restore();drawn++;
 }
}

export function detailedCharge(r,e,tip,progress){
 const c=r.c,p=inks(e),style=bossStyle(e),f=clamp(progress),x=tip.x,y=tip.y;
 c.save();
 // Spark paths converge into the actual weapon rather than marking a fake hitbox.
 for(let n=0;n<5;n++){
  const a=n*2.399+e.dir*.4,travel=(r.g.clock*.8+n*.19)%1,distance=8+(1-travel)*(17+f*13);
  const tx=x+Math.cos(a)*distance,ty=y+Math.sin(a)*distance*.7;
  ink(c,p[2],(.15+f*.25)*travel);stroke(c,tx,ty,tx+Math.cos(a)*3,ty+Math.sin(a)*3);
  ink(c,p[n%2],(.2+f*.45)*travel);pixel(c,tx,ty,n%3?1:2,1);
 }
 if(['edran','arkein'].includes(style)){
  const hx=e.x+e.dir*12,hy=e.y-Math.min(48,e.h*.65),t=.35+f*.65;
  ink(c,p[3],.7);stroke(c,hx,hy,x,y,3);ink(c,p[1],.25+f*.55);stroke(c,hx+(x-hx)*t,hy+(y-hy)*t,x,y);
  if(f>.58)spark(c,x,y,p,4+f*4,.65);
  if(e.shielding)seal(c,e.x+e.dir*18,e.y-e.h*.55,p,'edran',8,.35+f*.4);
 }else if(style==='marie'){
  for(let n=0;n<3;n++){const a=f*.8+n*2.094,xx=x+Math.cos(a)*(17-f*6),yy=y+Math.sin(a)*9;ink(c,p[1],.35+f*.45);arc(c,xx,yy,3,2,0,Math.PI*2);stroke(c,xx+3,yy,xx+3,yy-7);stroke(c,xx+3,yy-7,xx+6,yy-5);}
  seal(c,x,y-20,p,style,6,.3+f*.5);
 }else if(style==='brag'){
  for(let n=0;n<7;n++){const rise=(r.g.clock*22+n*4)%24;ink(c,p[n%2],(1-rise/24)*(.3+f*.55));pixel(c,x+(n-3)*2+Math.sin(rise*.3),y-rise,1,n%3===0?3:2);}
  if(f>.72){ink(c,p[0],.8);stroke(c,x-4,y+1,x+4,y+1);}
 }else if(style==='leonel'){
  for(let n=0;n<3;n++){const a=n*2.094+f*.65,xx=x+Math.cos(a)*(19-f*5),yy=y+Math.sin(a)*11;c.save();c.globalAlpha=.5+f*.3;page(c,xx,yy,p,4+n%2,(n-1)*2);c.restore();}
  ink(c,p[1],.6);stroke(c,x-7,y+17,x+7,y+17);for(let n=0;n<4;n++)pixel(c,x-6+n*4,y+15,1,3);
 }else if(style==='neris'){
  seal(c,x,y-20,p,style,7,.4+f*.4);
  for(let n=0;n<5;n++){const k=(r.g.clock*12+n*5)%23;ink(c,p[n%2],.55*(1-k/23));stroke(c,x+(n-2)*4,y+k*.25,x+(n-2)*4-2,y+k*.25+3);}
 }else{
  const a=r.g.clock*.7;ink(c,p[2],.35+f*.3);arc(c,x,y,18-f*4,10-f*3,-a,Math.PI-a);seal(c,x,y-18,p,style,7,.4+f*.4);
  for(let n=0;n<7;n++){const angle=n*Math.PI*2/7;ink(c,p[n%2],n/7<f?.9:.25);pixel(c,x+Math.cos(angle)*19,y+Math.sin(angle)*12,2,2);}
 }
 if(f>.88){ink(c,p[0],.9);pixel(c,x-1,y-1,3,3);}
 c.restore();
}

export function detailedSteel(r,e,s,fade){
 const c=r.c,p=inks(e),dx=s.bx-s.ax,dy=s.by-s.ay,length=Math.hypot(dx,dy)||1,nx=-dy/length,ny=dx/length,radius=s.radius||4;
 c.save();
 // A tapered, scalloped smear stays within the live steel's collision radius.
 for(let layer=0;layer<3;layer++){
  const width=radius*[1,.62,.22][layer],points=[];
  for(let n=0;n<=20;n++){const t=n/20,w=Math.sin(t*Math.PI)*width;points.push({x:s.ax+dx*t+nx*w,y:s.ay+dy*t+ny*w});}
  for(let n=20;n>=0;n--){const t=n/20,w=Math.sin(t*Math.PI)*width*.55;points.push({x:s.ax+dx*t-nx*w,y:s.ay+dy*t-ny*w});}
  ink(c,p[2-layer],fade*[.5,.76,.95][layer]);polygon(c,points);
 }
 ink(c,p[0],fade*.9);stroke(c,s.ax+dx*.12,s.ay+dy*.12,s.bx,s.by);
 ink(c,p[1],fade*.5);for(let n=0;n<6;n++){const t=.25+n*.12,w=Math.sin(t*Math.PI)*radius;pixel(c,s.ax+dx*t+nx*w,s.ay+dy*t+ny*w);}
 if(fade>.72)spark(c,s.bx,s.by,p,e.miniboss?4:6,(fade-.72)/.28);
 c.restore();
}

export function detailedRing(r,f){
 const c=r.c,p=inks(f.owner),radius=(f.age-f.warning)*f.speed,thickness=f.thickness||7;
 if(radius<0)return;
 c.save();
 for(const [offset,color,alpha]of[[-thickness*.6,p[2],.4],[0,p[1],.85],[thickness*.6,p[0],.7]]){
  ink(c,color,alpha);arc(c,f.x,f.y,Math.max(1,radius+offset),f.ry||24);
 }
 // The two advancing crests carry notes or bell teeth, not an opaque disc.
 for(const side of[-1,1]){
  const x=f.x+side*radius;if(x<r.x-30||x>r.x+r.width+30)continue;
  for(let n=0;n<3;n++){
   const y=f.y-7+n*6;ink(c,p[n%2],.85);stroke(c,x-side*n*3,y,x-side*(n*3+4),y);
  }
  ink(c,p[0],.85);arc(c,x,f.y-2,3,2);stroke(c,x+3,f.y-3,x+3,f.y-12);
 }
 c.restore();
}

export function detailedTether(c,a,b,p,active){
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1,nx=-dy/length,ny=dx/length;
 ink(c,p[3],active?.9:.4);stroke(c,a.x,a.y,b.x,b.y,4);
 for(let d=0;d<length;d+=7){
  const t=d/length,x=a.x+dx*t,y=a.y+dy*t,sign=Math.floor(d/7)%2?1:-1;
  ink(c,p[1],active?.95:.55);stroke(c,x+nx*sign*2,y+ny*sign*2,x+dx/length*4,y+dy/length*4);
  ink(c,p[0],active?.75:.4);pixel(c,x,y);
 }
}

function fieldEdges(c,f,p,progress){
 const x=f.x,right=f.x+f.w-1,bottom=f.y+f.h-1;
 ink(c,p[3],.9);stroke(c,x,bottom,right,bottom,2);
 ink(c,p[1],.85);stroke(c,x,bottom,x+(f.w-1)*progress,bottom);
 for(const edge of[x+1,right-1]){ink(c,p[0],.85);stroke(c,edge,bottom-5,edge,bottom);stroke(c,edge,bottom,edge+(edge===x+1?4:-4),bottom-3);}
}

export function detailedField(r,f,active,progress){
 const c=r.c,p=inks(f.owner),time=r.g.clock,life=clamp((f.age-f.warning)/Math.max(.001,f.duration));
 if(!Number.isFinite(f.w)||!Number.isFinite(f.h))return false;
 c.save();c.beginPath();c.rect(f.x,f.y,f.w,f.h);c.clip();
 fieldEdges(c,f,p,active?1:progress);
 if(!active){
  // Broken etched contours read as preparation; solid pale cores mean danger.
  const tall=f.h>35;
  if(tall)for(const x of[f.x+1,f.x+f.w-2])for(let y=f.y+2;y<f.y+f.h-5;y+=8){ink(c,p[1],.3+progress*.4);stroke(c,x,y,x,Math.min(y+3,f.y+f.h-2));}
  if(tall){seal(c,f.x+f.w/2,f.y+Math.min(18,f.h*.3),p,f.owner,Math.min(10,f.w*.2),.35+progress*.5);}
  if(['light','future','heat','lava'].includes(f.kind))for(let n=0;n<Math.min(12,Math.ceil(f.w/9));n++){
   const x=f.x+3+(n*17)%Math.max(1,f.w-5),rise=(time*18+n*11)%Math.max(1,f.h-4);ink(c,p[1],.15+progress*.4);pixel(c,x,f.y+f.h-3-rise,1,2);
  }
  if(['crack','metal','erase','silence'].includes(f.kind))for(let x=f.x+3;x<f.x+f.w-3;x+=8){ink(c,p[2],.55);stroke(c,x,f.y+f.h*.5,x+4,f.y+f.h*.5+Math.sin(x)*2);}
  c.restore();return true;
 }
 // A quiet woven curtain spans the complete live area. Gaps between a spell's
 // ornamental blades must never read as safe holes in its damage volume.
 if(f.h>30)for(let y=f.y+2;y<f.y+f.h;y+=4){
  ink(c,p[2],f.kind==='flood'?.08:.12);c.fillRect(Math.round(f.x),Math.round(y),Math.ceil(f.w),1);
 }
 if(f.kind==='light'){
  const count=Math.max(1,Math.floor(f.w/35)),spacing=f.w/count;
  for(let n=0;n<count;n++){
   const x=f.x+spacing*(n+.5),y=f.y+4,bottom=f.y+f.h-2,w=Math.min(12,spacing*.35);
   ink(c,p[2],.3);stroke(c,x,y,x,bottom,Math.ceil(w*1.7));
   ink(c,p[1],.65);polygon(c,[{x:x-w*.4,y},{x:x+w*.4,y},{x:x+w,y:y+17},{x:x+w*.35,y:bottom-16},{x,y:bottom},{x:x-w*.35,y:bottom-16},{x:x-w,y:y+17}]);
   ink(c,p[0],.95);stroke(c,x,y+6,x,bottom-3,2);stroke(c,x-w,y+21,x+w,y+21);
   for(let k=0;k<4;k++){const yy=f.y+(time*100+n*31+k*37)%f.h;ink(c,p[k%2],.7);pixel(c,x+(k%2?1:-1)*(w+3),yy,1,3);}
   seal(c,x,y+7,p,f.owner,5,.9);
  }
 }else if(f.kind==='future'){
  for(let n=0;n<3;n++){
   const x=f.x+f.w*(n+1)/4,y=f.y+12+(life*1.7+n*.29)%1*(f.h-21);
   ink(c,p[2],.55);stroke(c,x,f.y+4,x,f.y+f.h-3);
   stamp(c,3,0,x,y,Math.min(35,f.w*.55),12);
   ink(c,p[0],.8);stroke(c,x,y-11,x,y+8);
  }
 }else if(['crack','metal','embers'].includes(f.kind)){
  const base=f.y+f.h-1;
  for(let x=f.x;x<f.x+f.w;x+=6){
   const h=Math.max(2,f.h*(.4+.45*Math.abs(Math.sin(x*.31+time*4))));
   ink(c,p[2],.95);polygon(c,[{x,y:base},{x:x+2,y:base-h},{x:x+5,y:base-h*.65},{x:x+7,y:base}]);
   ink(c,p[1],.9);stroke(c,x+2,base-h+2,x+4,base-1);ink(c,p[0],.8);pixel(c,x+2,base-h+1,1,2);
  }
 }else if(['lava','heat'].includes(f.kind)){
  const base=f.y+f.h;
  for(let x=f.x-5;x<f.x+f.w+5;x+=12){
   const h=f.h*(.45+.5*(.5+.5*Math.sin(time*6+x*.17))),bend=Math.sin(time*4+x)*4;
   ink(c,p[2],.8);polygon(c,[{x:x-6,y:base},{x:x-3,y:base-h*.5},{x:x+bend,y:base-h},{x:x+3,y:base-h*.4},{x:x+7,y:base}]);
   ink(c,p[1],.9);polygon(c,[{x:x-3,y:base},{x:x+bend*.3,y:base-h*.75},{x:x+4,y:base}]);
   ink(c,p[0],.9);polygon(c,[{x:x-1,y:base},{x:x+1,y:base-h*.35},{x:x+3,y:base}]);
  }
 }else if(f.kind==='silence'){
  for(let y=f.y+2;y<f.y+f.h;y+=4){ink(c,p[2],.28);stroke(c,f.x,y,f.x+f.w-1,y);}
  for(let x=f.x;x<f.x+f.w;x+=4){const yy=f.y+f.h*.5+Math.sin(x*.12-time*3)*Math.min(3,f.h*.25);ink(c,p[1],.8);stroke(c,x,yy,Math.min(x+4,f.x+f.w-1),f.y+f.h*.5+Math.sin((x+4)*.12-time*3)*Math.min(3,f.h*.25));}
  for(let x=f.x+14;x<f.x+f.w;x+=29){ink(c,p[0],.75);stroke(c,x,f.y+2,x,f.y+f.h-3);}
 }else if(f.kind==='erase'){
  ink(c,p[3]);c.fillRect(Math.round(f.x),Math.round(f.y),Math.ceil(f.w),Math.ceil(f.h));
  for(let x=f.x;x<f.x+f.w;x+=5){ink(c,p[2],.9);stroke(c,x,f.y+1,x+3,f.y+2);ink(c,p[0],.65);pixel(c,x+1,f.y+2);}
  ink(c,p[1],.8);stroke(c,f.x,f.y,f.x+f.w-1,f.y);
 }else if(f.kind==='flood'){
  for(let y=f.y;y<f.y+f.h;y+=4){ink(c,y-f.y<8?p[1]:p[2],y-f.y<8?.6:.25);stroke(c,f.x,y,f.x+f.w-1,y);}
  for(let x=f.x-12;x<f.x+f.w;x+=28){const yy=f.y+3+Math.sin(time*3+x*.09)*2;ink(c,p[0],.8);arc(c,x+14,yy,14,3,Math.PI,Math.PI*2);ink(c,p[1],.5);stroke(c,x+5,yy+6,x+16,yy+6);}
  for(let n=0;n<Math.min(20,Math.ceil(f.w/36));n++){const x=f.x+(n*53+time*8)%Math.max(1,f.w),y=f.y+12+(n*31)%Math.max(1,f.h-12);ink(c,p[1],.35);stroke(c,x,y,x+5,y);}
 }else{c.restore();return false;}
 c.restore();return true;
}

export function detailedWake(c,q){
 if(!q.bossTempo)return;
 const p=inks(q.bossStyle),style=q.bossStyle,speed=Math.hypot(q.vx,q.vy)||1,dx=q.vx/speed,dy=q.vy/speed,nx=-dy,ny=dx,radius=Math.max(2,q.radius||5);
 c.save();
 for(let n=6;n>=1;n--){const x=q.x-dx*n*4,y=q.y-dy*n*4,w=radius*(1-n/7)*.6;ink(c,p[n>3?2:1],(1-n/7)*.5);stroke(c,x-nx*w,y-ny*w,x+nx*w,y+ny*w);}
 if(['note','choirWave','bellWave','resonance'].includes(q.kind)){
  for(const side of[-1,1]){ink(c,p[0],.7);arc(c,q.x-dx*4,q.y-dy*4,radius+2,radius*.8,side>0?-.9:Math.PI-.9,side>0?.9:Math.PI+.9);}
 }else if(style==='leonel'){
  for(let n=1;n<3;n++){const x=q.x-dx*n*9+nx*3,y=q.y-dy*n*9+ny*3;ink(c,p[0],.6/n);stroke(c,x,y,x+nx*3,y+ny*3);ink(c,p[2],.5);pixel(c,x-1,y+2);}
 }else if(['brag','edran'].includes(style)){
  for(let n=0;n<3;n++){const sign=n%2?1:-1,x=q.x-dx*(9+n*5)+nx*sign*(n+2),y=q.y-dy*(9+n*5)+ny*sign*(n+2);ink(c,p[n%2],.7-n*.16);stroke(c,x,y,x-dx*2,y-dy*2);}
 }else if(style==='neris'){
  for(let n=1;n<4;n++){const x=q.x-dx*n*7+nx*(n%2?4:-4),y=q.y-dy*n*7+ny*(n%2?4:-4);ink(c,p[0],.6-n*.1);pixel(c,x,y,1,2);}
 }
 c.restore();
}

export function bossBloomEffect(r,e){
 if(!['bossContact','bossCastBloom'].includes(e.kind))return false;
 const c=r.c,p=inks(e.style),f=clamp(1-e.life/e.max),alpha=1-f,heavy=e.heavy,spread=e.kind==='bossCastBloom'?26:heavy?32:18;
 c.save();
 if(f<.2)spark(c,e.x,e.y,p,(heavy?11:7)*(1-f),alpha*.9);
 const count=heavy?16:10;
 for(let n=0;n<count;n++){
  const angle=n*2.399+(e.dir||1)*.3,distance=(4+n%5)*spread*.15*Math.sqrt(f),x=e.x+Math.cos(angle)*distance,y=e.y+Math.sin(angle)*distance*.65+f*f*(heavy?12:5);
  if(e.style==='leonel'&&n%3===0){c.save();page(c,x,y,p,2+n%2,Math.sin(n+f*4)*3);c.restore();}
  else if(e.style==='neris'){ink(c,p[n%2],alpha*.8);stroke(c,x,y,x-2,y-3);}
  else if(e.style==='marie'&&n%3===0){ink(c,p[1],alpha*.7);arc(c,x,y,2,1.5);stroke(c,x+2,y,x+2,y-4);}
  else if(heavy||e.style==='brag')mote(c,x,y,p,n,alpha*.8);
  else{ink(c,p[n%2],alpha*.8);stroke(c,x,y,x-Math.cos(angle)*3,y-Math.sin(angle)*3);}
 }
 if(e.kind==='bossCastBloom'){
  seal(c,e.x,e.y-5-f*5,p,e.style,9+f*5,alpha*.7);
  ink(c,p[1],alpha*.5);for(let n=0;n<3;n++)arc(c,e.x,e.y,10+f*18+n*3,5+f*8,Math.PI*(n*.65),Math.PI*(n*.65+.35));
 }else if(heavy){
  ink(c,p[2],alpha*.35);arc(c,e.x,e.floorY??e.y,8+f*25,2+f*3,Math.PI,Math.PI*2);
  ink(c,p[1],alpha*.5);for(const side of[-1,1])stroke(c,e.x+side*f*28,e.floorY??e.y,e.x+side*(f*28+4),e.floorY??e.y);
 }
 c.restore();return true;
}
