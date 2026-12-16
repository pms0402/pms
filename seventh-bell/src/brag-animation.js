import {BRAG_RIG} from './brag-registration.js';
import {BOSS_ACTIONS} from './boss-actions.js';
import {attackSeconds} from './boss-tempo.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ROWS={chainCast:4,moltenFlow:5,metalSpray:6,overheat:7};
const RELEASE={anvilStrike:.18,chainCast:.08,moltenFlow:.13,metalSpray:.12,overheat:.12};
export const bragReleaseAt=pattern=>attackSeconds(RELEASE[pattern]??.12);
function frame(sheet,row,col,role){
 const rig=BRAG_RIG[sheet];col=clamp(Math.floor(col),0,rig.cols-1);row=clamp(Math.floor(row),0,rig.rows-1);
 // Two source fists reach the edge of the cell. Keep the intact chambered
 // drawing until the separate projectile is released by the real controller.
 if(['brag-forged','brag-overheated'].includes(sheet)&&row===4&&col===3)col=2;
 return{...rig,sheet,row,col,frame:row*rig.cols+col,role,authored:true,brag:true};
}
export function bragFrame(e,row,col,role='guard',reaction=false){return frame(reaction?'brag-reactions':e.phase===2?'brag-overheated':'brag-forged',row,col,role);}
function resting(e){
 if(Math.abs(e.vx||0)>1||e.gaitSettling){const phase=e.gaitPhase??(((e.walk||0)/52)%1+1)%1,n=Math.floor(phase*24)%24;return frame('brag-stride',Math.floor(n/6),n%6,'walk');}
 return bragFrame(e,0,Math.floor(((e.motionClock||e.t||0)*3)%8),'guard');
}
export function bragPose(e){
 if(e.id!=='brag'||!e.boss||e.pattern&&!BOSS_ACTIONS[e.pattern])return null;
 if(e.dead)return bragFrame(e,3,Math.min(5,Math.floor((e.deathT||0)/.2)),'death',true);
 if(e.state==='freed')return bragFrame(e,2,4+Math.floor(((e.motionClock||e.t||0)*1.5)%2),'freed',true);
 if(e.state==='weakened')return bragFrame(e,2,Math.min(5,Math.floor((e.t||0)*3)),'weakened',true);
 if(e.state==='transition'){const f=clamp(e.t/1.6,0,.999);return bragFrame({...e,phase:f<.5?1:2},7,Math.floor(f*8),'transition');}
 if(e.stagger>.12){const cooled=e.pattern==='overheat'&&e.cooledUntil>0&&!e.wasHot,f=1-Math.min(e.stagger,1.35)/1.35;return bragFrame(e,cooled?1:0,Math.min(5,Math.floor(f*6)),'parry',true);}
 if(['idle','recover'].includes(e.state)&&Math.abs(e.vx||0)<1&&e.hit>0)return bragFrame(e,0,Math.min(5,Math.floor((1-e.hit/.13)*6)),'parry',true);
 if(!['windup','attack','recover'].includes(e.state)||!BOSS_ACTIONS[e.pattern])return resting(e);
 const a=BOSS_ACTIONS[e.pattern],impact=bragReleaseAt(e.pattern),recovery=attackSeconds(.4);
 if(e.state==='recover'&&e.t>=recovery)return resting(e);
 let n,role;
 if(e.pattern==='anvilStrike'){
  if(e.state==='windup'){const f=clamp(e.t/a.windup,0,.999);n=f<.8?Math.floor(f/.8*6):6+Math.floor((f-.8)/.2*2);role=f<.8?'prepare':'accelerate';}
  else if(e.state==='attack'){
   if(e.t<impact){n=8+Math.min(1,Math.floor(e.t/impact*2));role='accelerate';}
   else if(e.t<impact+.045){n=10;role='strike';}
   else{n=11+clamp(Math.floor((e.t-impact-.045)/Math.max(.04,a.active-impact-.045)*2),0,1);role='inertia';}
  }else{n=13+Math.min(2,Math.floor(e.t/recovery*3));role='recover';}
  return bragFrame(e,2+Math.floor(n/8),n%8,role);
 }
 const row=ROWS[e.pattern];if(row===undefined)return resting(e);
 if(e.state==='windup'){const f=clamp(e.t/a.windup,0,.999);n=f<.8?Math.floor(f/.8*3):3;role=f<.8?'prepare':'accelerate';}
 else if(e.state==='attack'){
  if(e.t<impact){n=3;role='accelerate';}
  else if(e.t<impact+.045){n=4;role='strike';}
  else{n=5;role='inertia';}
 }else{n=6+Math.min(1,Math.floor(e.t/recovery*2));role='recover';}
 return bragFrame(e,row,n,role);
}
export function bragAnchors(e,pose=bragPose(e)){
 if(!pose?.brag)return{hammer:{x:e.x+e.dir*49,y:e.y-28},hand:{x:e.x+e.dir*20,y:e.y-49},chest:{x:e.x,y:e.y-57}};
 const rig=BRAG_RIG[pose.sheet],at=p=>({x:e.x+(p[0]-pose.root)*e.dir,y:e.y+p[1]-pose.foot});
 return{hammer:at(rig.hammers[pose.row][pose.col]),hand:at(rig.hands[pose.row][pose.col]),chest:at(rig.chests[pose.row][pose.col])};
}
