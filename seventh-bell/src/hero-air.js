import {ACTOR_RIG} from './actor-registration.js';

const clamp=n=>Math.max(0,Math.min(5,Math.floor(n)));
export function heroAirPose(p){
 if(p.dead)return null;
 let row,col,role;
 if(p.hurt>0){row=3;col=clamp((1-Math.min(.32,p.hurt)/.32)*6);role='hurt';}
 else if(p.action)return null;
 else if(!p.grounded){
  row=p.vy<0?0:1;col=clamp(p.vy<0?(p.vy+390)/390*6:p.vy/350*6);role=row===0?'rise':'fall';
 }else if(p.land>0){row=2;col=clamp((1-p.land/.12)*6);role='land';}
 else return null;
 const rig=ACTOR_RIG['hero-air'];
 return{...rig,sheet:'hero-air',row,col,frame:row*6+col,role,hand:rig.hands[row][col],angle:24,steel:true,heroAir:true};
}
