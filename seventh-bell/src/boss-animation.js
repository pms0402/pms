import {bragPose,bragAnchors} from './brag-animation.js';
import {mariePose,marieReleaseAt} from './marie-animation.js';
import {edranPose} from './edran-animation.js';
import {ATTACK_RIG} from './attack-registration.js';
import {BOSS_ACTIONS} from './boss-actions.js';
import {attackSeconds} from './boss-tempo.js';
import {creatureGaitPose} from './creature-motion.js';
export const ATTACK_SHEETS=Object.fromEntries(Object.entries(ATTACK_RIG).map(([id,r])=>[id,[r.cols,r.rows,192]]));
const CLIPS={gateShield:['edran-shield-attack',.875,10],gateBlade:['edran-cleave-attack',attackSeconds(.05),12],gateRift:['edran-slam-attack',attackSeconds(.18),10],gateCounter:['edran-cleave-attack',attackSeconds(.06),12],gateRush:['edran-shield-attack',attackSeconds(.08),10]};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const STYLES={
 soundRing:0,choirShards:1,silentGround:2,voiceStairs:3,reversePeal:0,
 anvilStrike:0,chainCast:1,moltenFlow:2,metalSpray:3,overheat:2,
 bookMaze:0,recordBlades:1,eraseSentence:2,futureRecord:1,invertedPage:3,
 royalFirst:0,dawnThrust:1,royalGuard:2,royalProcession:3,artificialDawn:2,royalFour:3,
 anchorThrow:0,hookPull:1,risingTide:2,lighthouseAim:2,ropeOrbit:3,
 bellVibration:0,leftAttack:1,resonanceClones:2,gearRotation:3,seventhPeal:0
};
export function bossReleaseAt(pattern){if(BOSS_ACTIONS[pattern]?.owner==='marie')return marieReleaseAt(pattern);return attackSeconds(({gateBlade:.05,gateCounter:.06,gateRift:.18,knightThree:.3,anvilStrike:.18,chainCast:.08,moltenFlow:.13,metalSpray:.12,overheat:.12,recordBlades:.06,eraseSentence:.13,bookMaze:.1,futureRecord:.12,invertedPage:.15,royalFirst:.06,dawnThrust:.05,royalProcession:.35,royalFour:.33,anchorThrow:.1,hookPull:.08,risingTide:.15,lighthouseAim:.1,ropeOrbit:.1,leftAttack:.08,resonanceClones:.15,gearRotation:.15,seventhPeal:.2})[pattern]??.08);}
function choreographedPose(e){
 const alternate=e.phase===2&&['edran','arkein'].includes(e.id),sheet=alternate?e.id+'-phase2-attack':e.id+'-actions',rig=ATTACK_RIG[sheet],a=BOSS_ACTIONS[e.pattern];
 let clip=STYLES[e.pattern];
 if(alternate)clip=e.id==='edran'?(e.pattern==='gateRift'||e.pattern==='knightThree'&&e.beat===2?1:0):e.pattern==='dawnThrust'?1:0;
 if(!rig||!a||clip===undefined||e.dead||e.stagger>.12)return null;
 let frame,role;
 const impact=bossReleaseAt(e.pattern);
 const contact=e.pattern==='anvilStrike'||alternate&&e.id==='edran'&&clip===1?9:7;
 let t=e.t,selectedClip=clip,following=false;
 // Re-chamber between committed combo beats, with each new cut following its
 // own body arc. Controllers still decide direction, release and hit windows.
 const rhythm={knightThree:.73,royalProcession:.8,royalFour:.76,royalFirst:0,seventhPeal:e.pealInterval||.85,bellVibration:.57};
 if(e.state==='attack'&&rhythm[e.pattern]){const period=attackSeconds(rhythm[e.pattern]);following=e.t>=period;t=e.t%period;}
 if(e.pattern==='royalFirst'&&e.state==='attack'&&e.t>=attackSeconds(.38)){t=e.t-attackSeconds(.62);selectedClip=alternate?0:3;following=true;}
 if(e.pattern==='royalGuard'&&e.state==='attack')t=e.counterAt===undefined?0:Math.max(0,e.t-e.counterAt+impact);
 if(e.state==='windup'){const f=e.t/a.windup;frame=f<.8?Math.min(3,Math.floor(f/.8*4)):4+Math.min(contact-5,Math.floor((f-.8)/.2*(contact-4)));role=f<.8?'prepare':'accelerate';}
 else if(e.state==='attack'){
  if(t<impact){frame=following?clamp(2+Math.floor(Math.max(0,t)/Math.max(.001,impact)*(contact-2)),2,contact-1):contact-1;role='accelerate';}
  else if(t<impact+.045){frame=contact;role='strike';}
  else{frame=contact+1+clamp(Math.floor((t-impact-.045)/Math.max(.08,Math.min(.35,a.active-impact))*(11-contact)),0,10-contact);role='inertia';}
 }else if(e.state==='recover'&&e.t<attackSeconds(.4)){frame=12+clamp(Math.floor(e.t/attackSeconds(.4)*4),0,3);role='recover';}
 else return null;
 const absolute=selectedClip*16+frame;
 return{...rig,sheet,row:Math.floor(absolute/rig.cols),col:absolute%rig.cols,frame,role,authored:true};
}
export function authoredBossPose(e){
 const smith=bragPose(e);if(smith)return smith;
 const saint=mariePose(e);if(saint)return saint;
 const rebuilt=edranPose(e);if(rebuilt)return rebuilt;
 if(e.id==='edran'&&e.pattern==='gateRush'&&e.state==='attack'&&!e.dead&&e.stagger<=.12)return{...creatureGaitPose(e,'edran-gait',e.phase===2?4:0,54,206),role:'rush'};
 const detailed=choreographedPose(e);if(detailed)return detailed;
 const entry=CLIPS[e.pattern];if(!entry||e.phase===2||e.dead||e.stagger>.12)return null;
 const [sheet,impact,contactFrame]=entry,a=BOSS_ACTIONS[e.pattern];let frame,role;
 if(e.state==='windup'){const f=e.t/a.windup;frame=f<.8?clamp(Math.floor(f/.8*6),0,5):6+clamp(Math.floor((f-.8)/.2*4),0,3);role=f<.8?'prepare':'accelerate';}
 else if(e.state==='attack'){
  const contact=e.pattern==='gateShield'?(e.bashAt??impact):impact;
  if(e.t<contact){frame=contactFrame===12?10+clamp(Math.floor(e.t/Math.max(.001,contact)*2),0,1):9;role='accelerate';}
  else if(e.t<contact+.055){frame=contactFrame+clamp(Math.floor((e.t-contact)/.055*(13-contactFrame)),0,12-contactFrame);role='strike';}
  else{frame=13+clamp(Math.floor((e.t-contact-.055)/Math.max(.04,a.active-contact-.055)*5),0,4);role='inertia';}
 }else if(e.state==='recover'&&e.t<.4){frame=18+clamp(Math.floor(e.t/.4*6),0,5);role='recover';}
 else return null;
 return{...ATTACK_RIG[sheet],sheet,row:Math.floor(frame/6),col:frame%6,frame,role,authored:true};
}
export function authoredWeaponTip(e,pose){
 if(pose?.brag)return{...bragAnchors(e,pose).hammer,pose};
 const rig=ATTACK_RIG[pose?.sheet],tip=rig?.tips[pose.row]?.[pose.col];if(!tip)return null;
 const scale=pose.size/192;
 return{x:e.x+(tip[0]-pose.root)*scale*e.dir,y:e.pattern==='gateShield'&&!pose.remade?e.y-27:e.y+(tip[1]-pose.foot)*scale,pose};
}
