import {ACTOR_RIG} from './actor-registration.js';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const phase=value=>((value%1)+1)%1;
export const PATROL_CLIP_TIMING={windup:.76,active:.25,recovery:.85,inertia:.2};

function frame(sheet,row,col,role,gaitFrame){
 const rig=ACTOR_RIG[sheet];
 row=clamp(Math.floor(row),0,rig.rows-1);col=clamp(Math.floor(col),0,rig.cols-1);
 return{...rig,sheet,row,col,root:rig.roots?.[row]?.[col]??rig.root,foot:rig.feet?.[row]?.[col]??rig.foot,
  frame:gaitFrame??row*rig.cols+col,role,authored:true,patrol:true,gait:gaitFrame!==undefined};
}

// This chooses pictures from the existing AI's states. It never advances a
// timer, changes reach, or delays the first damage frame of an attack.
export function patrolPose(e){
 if(e.type!=='patrol'||e.boss||e.miniboss||e.training)return null;
 // The final exported fall touches its cell edge; hold the intact prone pose.
 if(e.dead)return frame('patrol-coherent',7,Math.min(4,Math.floor(Math.max(0,e.deathT||0)/.14)),'death');
 if(e.stagger>0||e.hit>0){
  const progress=e.stagger>0?1-Math.min(e.stagger,.32)/.32:1-Math.min(e.hit,.13)/.13;
  return frame('patrol-coherent',6,Math.min(5,Math.floor(progress*6)),'hurt');
 }
 const t=Math.max(0,e.t||0);
 if(e.state==='windup'){
  const progress=clamp(t/(e.prep>0?e.prep:PATROL_CLIP_TIMING.windup),0,1);
  return progress<.8
   ?frame('patrol-coherent-actions',0,Math.min(5,Math.floor(progress/.8*6)),'prepare')
   :frame('patrol-coherent-actions',1,Math.min(1,Math.floor((progress-.8)/.2*2)),'accelerate');
 }
 if(e.state==='attack')return e.beat%2
  ?frame('patrol-coherent-actions',2,Math.min(3,Math.floor(t/PATROL_CLIP_TIMING.active*4)),'low-strike')
  :frame('patrol-coherent-actions',1,2+Math.min(3,Math.floor(t/PATROL_CLIP_TIMING.active*4)),'strike');
 if(e.state==='recover'){
  return t<PATROL_CLIP_TIMING.inertia
   ?frame('patrol-coherent-actions',2,e.beat%2?4+Math.min(1,Math.floor(t/PATROL_CLIP_TIMING.inertia*2)):Math.min(5,Math.floor(t/PATROL_CLIP_TIMING.inertia*6)),'inertia')
   :frame('patrol-coherent-actions',3,Math.min(5,Math.floor((t-PATROL_CLIP_TIMING.inertia)/(PATROL_CLIP_TIMING.recovery-PATROL_CLIP_TIMING.inertia)*6)),'recover');
 }
 if(Math.abs(e.vx||0)>1||e.gaitSettling){
  const n=Math.floor(phase(e.gaitPhase??(e.walk||0)/44)*24+1e-7)%24;
  return frame('patrol-coherent',1+Math.floor(n/6),n%6,'walk',n);
 }
 const idle=Math.floor(phase((e.motionClock??t)/2)*6);
 return frame('patrol-coherent',e.shielding?5:0,idle,e.shielding?'guard':'idle');
}
