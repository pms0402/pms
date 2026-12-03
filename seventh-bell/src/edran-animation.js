import {EDRAN_RIG} from './edran-registration.js';
import {BOSS_ACTIONS} from './boss-actions.js';
import {attackSeconds,attackTime} from './boss-tempo.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const clips=[[0,1,2,3,4,5,6,8],[8,9,10,11,12,13,14,15],[16,17,18,19,20,21,22,23]];
export function edranFrame(name,index,role='guard'){
 const sheet='edran-remade-'+name,rig=EDRAN_RIG[sheet];index=clamp(Math.floor(index),0,23);
 return{...rig,sheet,row:Math.floor(index/6),col:index%6,frame:index,role,authored:true,remade:true};
}
const phase=(e,stride=54)=>stride===54&&Number.isFinite(e.gaitPhase)?e.gaitPhase:(((e.walk||0)/stride)%1+1)%1;
function resting(e){
 if(Math.abs(e.vx||0)>1||e.gaitSettling)return e.phase===2?edranFrame('unbound-body',6+Math.floor(phase(e)*12),'walk'):edranFrame('body',6+Math.floor(phase(e)*12),'walk');
 return e.phase===2?edranFrame('unbound-body',Math.floor(((e.motionClock||e.t||0)*3)%6),'guard'):edranFrame('body',Math.floor(((e.motionClock||e.t||0)*3)%6),'guard');
}
function cutFrame(e,name,impact,localActive=null,following=false){
 const a=BOSS_ACTIONS[e.pattern],recovery=attackSeconds(.4),contact=name.includes('cleave')?14:12;let frame,role;
 if(e.state==='windup'){
  const f=clamp(e.t/a.windup,0,1);frame=f<.8?Math.floor(f/.8*9):9+Math.min(2,Math.floor((f-.8)/.2*3));role=f<.8?'prepare':'accelerate';
 }else if(e.state==='attack'){
  if(e.t<impact){frame=following?6+clamp(Math.floor(e.t/impact*(contact-6)),0,contact-7):contact-1;role='accelerate';}
  else if(e.t<impact+.04){frame=contact;role='strike';}
  else{frame=contact+1+clamp(Math.floor((e.t-impact-.04)/Math.max(.04,(localActive??a.active)-impact-.04)*(17-contact)),0,16-contact);role='inertia';}
 }else if(e.state==='recover'&&e.t<recovery){frame=18+clamp(Math.floor(e.t/recovery*6),0,5);role='recover';}
 else return resting(e);
 return edranFrame(name,frame,role);
}
function unbound(e,which,local,impact,following=false){
 const clip=clips[which],contact=which===1?4:5,a=BOSS_ACTIONS[e.pattern];let frame,role;
 if(e.state==='windup'){
  const f=clamp(e.t/a.windup,0,1);frame=Math.min(contact-1,Math.floor(f*contact));role=f<.8?'prepare':'accelerate';
 }else if(e.state==='attack'){
  if(local<impact){frame=following?Math.min(contact-1,Math.floor(local/impact*contact)):contact-1;role='accelerate';}
  else if(local<impact+.04){frame=contact;role='strike';}
  else{frame=contact+1+clamp(Math.floor((local-impact-.04)/attackSeconds(.3)*(6-contact)),0,6-contact);role='inertia';}
 }else if(e.state==='recover'&&e.t<attackSeconds(.4)){frame=Math.min(7,6+Math.floor(e.t/attackSeconds(.2)));role='recover';}
 else return resting(e);
 return edranFrame('unbound',clip[frame],role);
}
export function edranPose(e){
 if(e.id!=='edran'||!e.boss||e.pattern&&!BOSS_ACTIONS[e.pattern])return null;
 if(e.dead)return edranFrame('finale',(e.deathT||0)<.5?21:22,'death');
 if(e.state==='freed'||e.state==='weakened')return edranFrame('finale',21,e.state);
 if(e.state==='transition')return e.t<1.05?edranFrame('finale',Math.min(5,Math.floor(e.t/1.05*6)),'transition'):edranFrame('unbound-body',0,'transition');
 if(e.state==='entrance')return e.t<.8?edranFrame('body',6+Math.floor(phase(e)*12),'entrance'):edranFrame('body',18+Math.min(2,Math.floor((e.t-.8)/.1)),'entrance');
 if(e.stagger>.12||(['idle','recover'].includes(e.state)&&Math.abs(e.vx||0)<1&&(e.hit>0||e.guardRecoil>0))){
  const f=e.guardRecoil>0?1-e.guardRecoil/.22:e.hit>0?1-e.hit/.13:1-Math.min(e.stagger,1.35)/1.35;
  return e.phase===2?edranFrame('unbound-body',18+Math.min(5,Math.floor(f*6)),'parry'):edranFrame('body',20+Math.min(2,Math.floor(f*3)),'parry');
 }
 if(!['windup','attack','recover'].includes(e.state)||!BOSS_ACTIONS[e.pattern])return resting(e);
 if(e.state==='recover'&&e.t>=attackSeconds(.4))return resting(e);
 const a=BOSS_ACTIONS[e.pattern];
 if(e.pattern==='gateRush'){
  if(e.state==='windup')return edranFrame(e.phase===2?'unbound-body':'rush',e.phase===2?Math.min(5,Math.floor(e.t/a.windup*6)):Math.min(5,Math.floor(e.t/a.windup*6)),'prepare');
  if(e.state==='attack')return e.phase===2?edranFrame('unbound-body',6+Math.floor(phase(e,82)*12),'rush'):edranFrame('rush',6+Math.floor(phase(e,82)*12),'rush');
  return e.phase===2?edranFrame('unbound',6,'recover'):edranFrame('rush',18+Math.min(5,Math.floor(e.t/attackSeconds(.4)*6)),'recover');
 }
 if(e.pattern==='gateShield'){
  if(e.phase===2)return unbound(e,0,e.bashAt===null||e.bashAt===undefined?0:Math.max(0,e.t-e.bashAt),0);
  if(e.state==='windup')return edranFrame('body',18+Math.min(2,Math.floor(e.t/a.windup*3)),'prepare');
  if(e.state==='attack'){
   if(e.bashAt!==null&&e.bashAt!==undefined)return edranFrame('rush',18+clamp(Math.floor((e.t-e.bashAt)/attackSeconds(.22)*4),0,3),e.t-e.bashAt<.06?'strike':'inertia');
   return Math.abs(e.vx||0)>1?edranFrame('rush',6+Math.floor(phase(e)*12),'guard'):edranFrame('body',20,'guard');
  }
  return edranFrame('body',21+Math.min(2,Math.floor(e.t/attackSeconds(.4)*3)),'recover');
 }
 if(e.phase!==2&&e.pattern==='gateCounter'&&e.state==='windup'&&e.t<a.windup*.4)return edranFrame('body',18+Math.min(3,Math.floor(e.t/(a.windup*.4)*4)),'prepare');
 if(e.phase===2){
  if(e.pattern==='knightThree'){
   const beat=e.state==='windup'?0:Math.min(2,e.beat||0),local=e.state==='attack'?attackSeconds(attackTime(e)-beat*.73):e.t;
   if(beat===2)return cutFrame({...e,t:local},'unbound-slam',attackSeconds(.3),attackSeconds(.73),true);
   return unbound(e,beat,local,attackSeconds(.3),beat>0);
  }
  if(e.pattern==='gateRift')return cutFrame(e,'unbound-slam',attackSeconds(.18));
  return cutFrame(e,'unbound-cleave',attackSeconds(e.pattern==='gateCounter'?.06:.05));
 }
 return cutFrame(e,e.pattern==='gateRift'?'slam':'cleave',attackSeconds(e.pattern==='gateRift'?.18:e.pattern==='gateCounter'?.06:.05));
}
export function edranBlade(e,pose=edranPose(e),shield=false){
 if(!pose?.remade)return null;const rig=EDRAN_RIG[pose.sheet],tip=(shield?rig.shields:rig.tips)[pose.row][pose.col],hand=shield?[pose.root+10,pose.foot-31]:rig.hands[pose.row][pose.col],s=pose.size/192;
 return{ax:e.x+(hand[0]-pose.root)*s*e.dir,ay:e.y+(hand[1]-pose.foot)*s,bx:e.x+(tip[0]-pose.root)*s*e.dir,by:e.y+(tip[1]-pose.foot)*s};
}
