import {HERO_RIG} from './hero-rig.js';
import {ACTOR_RIG} from './actor-registration.js';

export const MOVE={speed:178,acceleration:360,braking:600,turning:900,start:.22,settle:.28,walkStride:72,runStride:104};
const approach=(v,target,step)=>v<target?Math.min(target,v+step):Math.max(target,v-step);
export const newGait=()=>({phase:0,cycles:0,state:'idle',time:0,style:'walk',turnSpeed:0});
export function groundVelocity(v,intent,dt){return approach(v,intent*MOVE.speed,(intent?(v*intent<0?MOVE.turning:MOVE.acceleration):MOVE.braking)*dt);}

// Integrate foot phase from the distance actually travelled after collision.
// A new speed or sprite sheet never divides the accumulated distance again.
export function updateGait(p,dx,dt,intent){
 const g=p.gait??=newGait(),speed=Math.abs(p.vx),moving=speed>.25&&Math.abs(dx)>.00001;
 if(!p.grounded||p.action||p.hurt>0||p.dead){g.state='idle';g.time=0;return;}
 const oldPhase=g.phase;
 if(moving&&g.state!=='start'){
  const stride=g.style==='run'?MOVE.runStride:MOVE.walkStride;
  const phase=g.phase+Math.abs(dx)/stride;g.cycles+=Math.floor(phase);g.phase=phase%1;
 }
 const contact=g.phase<oldPhase||oldPhase<.5&&g.phase>=.5;
 if(contact){if(g.style==='walk'&&speed>=128)g.style='run';else if(g.style==='run'&&speed<100)g.style='walk';}
 if(intent&&p.vx*intent< -8){
  if(g.state!=='turn'){g.turnSpeed=speed;g.time=0;}g.state='turn';g.time+=dt;return;
 }
 if(intent&&moving){
  if(g.state==='idle'){g.state=speed>80?'stride':'start';g.time=0;g.style='walk';}
  else if(g.state==='stop'||g.state==='turn'){if(g.state==='turn')g.style='walk';g.state='stride';g.time=0;}
  if(g.state==='start'){g.time+=dt;if(g.time>=MOVE.start){g.state='stride';g.phase=0;}}
  return;
 }
 if(moving&&speed>90){g.state='stride';return;}
 if(g.state!=='idle'&&g.state!=='stop'){g.state='stop';g.time=0;}
 if(g.state==='stop'){g.time+=dt;if(g.time>=MOVE.settle&&!moving){g.state='idle';g.time=0;g.style='walk';}}
}

const TRANSITION_HANDS=[[62,74],[62,74],[61,74],[60,74],[59,73],[58,73],[59,72],[58,72],[58,72],[59,72],[59,73],[59,73],[60,73],[60,73],[60,73],[60,73],[61,73],[62,73],[63,73],[64,73],[64,73],[64,73],[64,73],[64,73]];
export function locomotionPose(p){
 if(!p.grounded||p.action||p.hurt>0||p.dead||p.land>0)return null;
 const g=p.gait||{state:Math.abs(p.vx)>12?'stride':'idle',phase:((p.walk||0)/MOVE.walkStride)%1,cycles:0,style:Math.abs(p.vx)>140?'run':'walk'};
 if(g.state==='idle')return null;
 let sheet,frame,size,hand;
 if(['start','stop','turn'].includes(g.state)){
  sheet='gait-transitions';size=HERO_RIG.gaitTransitions.size;
  frame=g.state==='start'?Math.min(7,Math.floor(g.time/MOVE.start*8)):g.state==='turn'?12+Math.min(8,Math.floor((1-Math.abs(p.vx)/Math.max(1,g.turnSpeed))*9)):12+Math.min(11,Math.floor(g.time/MOVE.settle*12));
  hand=TRANSITION_HANDS[frame];
 }else{
  const rig=ACTOR_RIG['hero-stride'],row=g.style==='run'?1:0;
  frame=Math.min(7,Math.floor(g.phase*8));
  return{sheet:'hero-stride',frame,col:frame,row,size:rig.size,coordinateSize:rig.coordinateSize,root:rig.root,foot:rig.foot,hand:rig.hands[row][frame],angle:24,steel:true,gait:true};
 }
 return{sheet,frame,col:frame%6,row:Math.floor(frame/6),size,root:70,foot:sheet==='gait-transitions'?123:125,hand,angle:24,steel:true,gait:true};
}
