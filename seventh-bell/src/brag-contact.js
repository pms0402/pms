import {ATTACK_RIG} from './attack-registration.js';
import {BOSS_ACTIONS} from './boss-actions.js';
import {attackSeconds} from './boss-tempo.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

// The old animation also supplied the hammer's gameplay endpoint. Keep that
// endpoint's exact calculation independent of the newly authored body poses.
// The contact drawing is registered to this point, not the other way around.
export function bragCombatSegment(e,length=85){
 const rig=ATTACK_RIG['brag-actions'],a=BOSS_ACTIONS.anvilStrike,impact=attackSeconds(.18),contact=9,t=e.t;
 let n=contact-1;
 if(t>=impact)n=t<impact+.045?contact:contact+1+clamp(Math.floor((t-impact-.045)/Math.max(.08,Math.min(.35,a.active-impact))*(11-contact)),0,10-contact);
 const row=Math.floor(n/8),col=n%8,tip=rig.tips[row][col],scale=rig.size/192,tx=e.x+(tip[0]-rig.root)*scale*e.dir,ty=e.y+(tip[1]-rig.foot)*scale;
 return{ax:e.x+e.dir*12,ay:e.y-43,bx:e.x+e.dir*Math.min(length,Math.max(25,Math.abs(tx-e.x))),by:ty,ghost:{id:e.id,x:e.x,y:e.y,dir:e.dir,row,col}};
}
