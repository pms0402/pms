import {sprite,paintSprite} from './art.js';
import {BOSS_DEFS} from './bosses.js';
import {edranBlade,edranPose} from './edran-animation.js';
function piece(c,col,row,x,y,width,alpha=1){const im=sprite('edran-remade-gate',col,row),b=im.opaqueBounds,height=width*b.h/b.w;c.save();c.globalAlpha*=alpha;paintSprite(c,im,b.x,b.y,b.w,b.h,Math.round(x-width/2),Math.round(y-height),width,height);c.restore();}
export function renderEdranArena(r,front=false){
 const d=BOSS_DEFS.edran;if(r.g.inTutorial||r.x>d.right+240||r.x+r.width<d.left-240)return;
 const c=r.c,mid=(d.left+d.right)/2;
 if(!front){
  c.save();c.translate(Math.round((r.x-mid)*.06),0);
  piece(c,2,0,mid+85,306,424,.48);piece(c,0,0,d.left+16,310,214,.66);piece(c,1,0,d.right+40,310,235,.65);
  piece(c,1,1,d.left+115,256,82,.72);piece(c,2,1,d.right-130,307,137,.55);c.restore();
 }else{
  piece(c,0,1,d.left-90,321,150,.88);piece(c,0,1,d.right+100,322,176,.8);
  const e=r.g.world.bosses.find(b=>b.id==='edran');if(e?.shieldDrop){const im=sprite('edran-remade-finale',5,3),b=im.opaqueBounds,scale=256/192,w=b.w*scale,h=b.h*scale;c.save();c.translate(Math.round(e.shieldDrop.x),Math.round(e.shieldDrop.y));if(e.shieldDrop.dir<0)c.scale(-1,1);paintSprite(c,im,b.x,b.y,b.w,b.h,-w/2,-h,w,h);c.restore();}
 }
}
function line(c,x0,y0,x1,y1){x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;let err=dx+dy;for(let n=0;n<400;n++){c.fillRect(x0,y0,1,1);if(x0===x1&&y0===y1)break;const f=2*err;if(f>=dy){err+=dy;x0+=sx;}if(f<=dx){err+=dx;y0+=sy;}}}
export function edranSteelEffect(r,e){
 if(e.id!=='edran')return false;if(!e.steel||e.steel.life<=0||e.dead||['gateRush','gateShield'].includes(e.pattern))return true;
 const edge=edranBlade(e),pose=edranPose(e);if(!edge||!['strike','inertia'].includes(pose.role))return true;
 const c=r.c;c.save();c.globalAlpha=.48*Math.min(1,e.steel.life/e.steel.max);c.fillStyle='#c4cccb';line(c,edge.ax,edge.ay,edge.bx,edge.by);c.restore();return true;
}
export function edranImpact(r,e){
 if(!e.kind?.startsWith('edran'))return false;const c=r.c,f=1-e.life/e.max,x=Math.round(e.x),y=Math.round(e.y);c.save();c.globalAlpha=1-f;
 if(e.kind==='edranGround'){
  c.fillStyle='#7d8480';for(let n=0;n<6;n++){const direction=n%2?1:-1,dx=direction*(3+Math.floor(f*(7+n*2))),dy=-Math.floor((Math.sin(f*Math.PI)*(4+n%3)));c.fillRect(x+dx,y+dy,2,1);}
 }else{
  c.fillStyle=e.kind==='edranBlock'?'#b9a578':'#c4cccb';const a=Math.round(2+f*(e.heavy?7:4));line(c,x-a,y+1,x+a,y-1);line(c,x-1,y-a,x+1,y+a);if(f<.3){c.fillStyle='#ede5c8';c.fillRect(x-1,y-1,3,2);}
 }
 c.restore();return true;
}
export function edranGroundField(r,f,active,progress){
 if(f.owner!=='edran'||f.kind!=='crack')return false;
 const c=r.c,bottom=f.y+f.h-3,limit=active?f.w:Math.max(2,Math.floor(f.w*progress));c.save();c.beginPath();c.rect(f.x,f.y,f.w,f.h);c.clip();
 let last={x:f.x,y:bottom};for(let dx=5;dx<limit+5;dx+=5){const point={x:Math.min(f.x+f.w-1,f.x+dx),y:bottom-((dx*7)%5)};c.fillStyle='#101c27';line(c,last.x,last.y+1,point.x,point.y+1);c.fillStyle=active?'#b9a578':'#95805a';line(c,last.x,last.y,point.x,point.y);if(dx%15===0){c.fillStyle=active?'#715b43':'#526053';line(c,point.x,point.y,point.x-4,point.y-3);}last=point;}
 c.restore();return true;
}
