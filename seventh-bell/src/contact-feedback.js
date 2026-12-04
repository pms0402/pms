import {enemyHurtbox} from './enemy-hurtbox.js';
export function combatContact(g,e,kind,point,target=enemyHurtbox(e)){
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return false;
 const r=target,heavy=['light3','heavy','plunge','counter'].includes(kind),x=Math.max(r.x,Math.min(r.x+r.w,point.x)),y=Math.max(r.y,Math.min(r.y+r.h,point.y));
 g.effects.push({kind:'steelContact',x,y,life:heavy?.13:.09,max:heavy?.13:.09,heavy,dir:g.p.dir,seed:g.clock,target:{...r}});
 g.sound(heavy?'steelSlam':'steelHit');return true;
}
export function paintContact(c,e){
 const f=Math.max(0,e.life/e.max),n=Math.ceil((e.heavy?7:4)*f),x=Math.round(e.x),y=Math.round(e.y);
 c.save();c.globalAlpha=Math.min(1,f*1.8);c.fillStyle='#e9dec2';c.fillRect(x-n,y,2*n+1,1);c.fillRect(x,y-n,1,2*n+1);c.fillStyle='#bfa474';c.fillRect(x-2,y-2,2,2);c.fillRect(x+1,y+1,2,2);c.restore();
}
