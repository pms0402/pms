import {ACTOR_RIG} from './actor-registration.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const phase=value=>((value%1)+1)%1;
export const PATROL_CLIP_TIMING={windup:.76,active:.25,recovery:.85,inertia:.12};
export const PATROL_WALK_FRAMES=8;
const PLAY='patrol-coherent-play';

function frame(sheet,row,col,role,gaitFrame){
 const rig=ACTOR_RIG[sheet];
 row=clamp(Math.floor(row),0,rig.rows-1);col=clamp(Math.floor(col),0,rig.cols-1);
 const p={sheet,row,col,size:rig.size,coordinateSize:rig.coordinateSize,root:rig.root,foot:rig.foot,
  frame:gaitFrame??row*rig.cols+col,role,authored:true,patrol:true,gait:gaitFrame!==undefined};
 if(sheet===PLAY){
  p.hand=rig.hands[row][col];p.steel=true;p.steelLength=44;
  p.angle=row===2?([18,-12,-125,-24,-2,-4,16,18][col]):row===1?([18,0,0,0,5,5,10,18][col]):18;
 }
 return p;
}
const play=(row,col,role,gaitFrame)=>frame(PLAY,row,col,role,gaitFrame);

// Deliberate contact poses and holds, not a slideshow of every source cell.
// Only the presentation is sampled here; AI timers, reach and damage stay put.
export function patrolPose(e){
 if(e.type!=='patrol'||e.boss||e.miniboss||e.training)return null;
 if(e.dead)return frame('patrol-coherent',7,Math.min(4,Math.floor(Math.max(0,e.deathT||0)/.14)),'death');
 if(e.stagger>0||e.hit>0)return play(3,e.hit>.065?5:6,'hurt');
 const t=Math.max(0,e.t||0),low=!!(e.beat%2);
 if(e.state==='windup'){
  const p=clamp(t/(e.prep>0?e.prep:PATROL_CLIP_TIMING.windup),0,1);
  // The second hit first withdraws the extended thrust, then loads overhead.
  if(low){
   if(p<.16)return play(1,6,'withdraw');
   if(p<.34)return play(2,0,'prepare');
   if(p<.58)return play(2,1,'prepare');
   return play(2,p<.93?2:3,p<.93?'prepare':'accelerate');
  }
  return play(1,p<.12?0:p<.38?1:p<.93?2:3,p<.93?'prepare':'accelerate');
 }
 // Contact extends through the entire unchanged active window. In particular
 // the knee-height second hit no longer plays a retracted recovery drawing.
 if(e.state==='attack')return play(low?2:1,t<.055?4:5,low?'low-strike':'strike');
 if(e.state==='recover'){
  if(t<PATROL_CLIP_TIMING.inertia)return play(low?2:1,5,'inertia');
  if(t<.32)return play(low?2:1,6,'recover');
  return play(3,0,'ready');
 }
 if(Math.abs(e.vx||0)>1||e.gaitSettling){
  const n=Math.floor(phase(e.gaitPhase??(e.walk||0)/44)*PATROL_WALK_FRAMES+1e-7)%PATROL_WALK_FRAMES;
  return play(0,n,'walk',n);
 }
 if(e.state==='guard')return play(3,2,'guard');
 // A quiet, grounded ready stance; do not duck and straighten every .3s.
 return play(3,0,e.shielding?'guard':'idle');
}
