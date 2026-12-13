import {MARIE_RIG} from './marie-registration.js';
import {BOSS_ACTIONS} from './boss-actions.js';
import {attackSeconds} from './boss-tempo.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ROWS={soundRing:1,choirShards:2,silentGround:3,voiceStairs:4,reversePeal:5};
export const marieReleaseAt=pattern=>attackSeconds(['voiceStairs','reversePeal'].includes(pattern)?.1:.08);
export function marieFrame(e,row,col,role){const sheet=e.phase===2?'marie-awakened':'marie-rework';col=clamp(Math.floor(col),0,7);if(row===1&&col===5)col=6;return{...MARIE_RIG[sheet],sheet,row,col,frame:row*8+col,role,authored:true,marie:true};}
function rest(e){const moving=Math.abs(e.vx||0)>1||e.gaitSettling,phase=moving?(e.gaitPhase??((e.walk||0)/46)%1):((e.motionClock||e.t||0)*2.8)%8/8;return marieFrame(e,0,Math.floor(phase*8),moving?'walk':'guard');}
export function mariePose(e){
 if(e.id!=='marie'||!e.boss||e.pattern&&!BOSS_ACTIONS[e.pattern])return null;
 if(e.dead)return marieFrame(e,7,(e.deathT||0)<.4?6:7,'death');
 if(e.state==='freed')return marieFrame(e,7,6,'freed');
 if(e.state==='weakened')return marieFrame(e,7,5,'weakened');
 if(e.state==='transition'){const f=clamp(e.t/1.6,0,.999);return marieFrame({...e,phase:f<.5?1:2},6,Math.floor(f*8),'transition');}
 if(e.stagger>.12)return marieFrame(e,7,1+clamp(Math.floor((1-Math.min(e.stagger,1.35)/1.35)*3),0,2),'parry');
 if(!['windup','attack','recover'].includes(e.state)||ROWS[e.pattern]===undefined){
  const returning=(e.motionClock||0)-(e.marieReturnPoseAt??-999);if(returning>=0&&returning<.6)return marieFrame(e,5,4+Math.floor(returning/.6*4),'return');return rest(e);
 }
 const row=ROWS[e.pattern],a=BOSS_ACTIONS[e.pattern],impact=marieReleaseAt(e.pattern);let frame,role;
 if(e.state==='windup'){
  const f=clamp(e.t/a.windup,0,.999);if(e.pattern==='choirShards'){frame=f<.8?Math.floor(f/.8*2):2;role=f<.8?'prepare':'accelerate';}
  else{frame=f<.8?Math.floor(f/.8*3):3;role=f<.8?'prepare':'accelerate';}
 }else if(e.state==='attack'){
  if(e.pattern==='choirShards'){
   if(e.t<impact){frame=2;role='accelerate';}else{const beat=clamp(Math.floor((e.t-impact)/attackSeconds(.13)),0,2);frame=3+beat;role=e.t-(impact+beat*attackSeconds(.13))<.04?'strike':'inertia';}
  }else if(e.t<impact){frame=3;role='accelerate';}
  else if(e.t<impact+.04){frame=4;role='strike';}
  else{frame=5;role='inertia';}
 }else if(e.t<attackSeconds(.4)){frame=6+clamp(Math.floor(e.t/attackSeconds(.2)),0,1);role='recover';}
 else {const returning=(e.motionClock||0)-(e.marieReturnPoseAt??-999);return returning>=0&&returning<.6?marieFrame(e,5,4+Math.floor(returning/.6*4),'return'):rest(e);}
 return marieFrame(e,row,frame,role);
}
export function marieAnchors(e,pose=mariePose(e)){
 if(!pose?.marie)return{bell:{x:e.x+e.dir*16,y:e.y-49},hand:{x:e.x+e.dir*20,y:e.y-49}};
 const rig=MARIE_RIG[pose.sheet],world=p=>({x:e.x+(p[0]-pose.root)*e.dir,y:e.y+p[1]-pose.foot});
 return{bell:world(rig.bells[pose.row][pose.col]),hand:world(rig.hands[pose.row][pose.col])};
}
export {marieMatte} from './marie-matte.js';
