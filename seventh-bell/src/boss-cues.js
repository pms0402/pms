import {bragCutCue,bragCastCue} from './brag-feedback.js';
import {marieAnchors} from './marie-animation.js';
import {edranCutCue} from './edran-feedback.js';
// Presentation events only. Combat controllers remain the source of all hits,
// timing, ranges, damage and projectile behaviour.
const heavyCuts=new Set(['gateRift','anvilStrike']);
const KIN={rook:'edran',censer:'marie',slag:'brag',folio:'leonel',seren:'arkein',ballast:'neris',pendulum:'carillon'};
export function bossCutCue(g,e,segment,contact=null){
 const heavy=heavyCuts.has(e.pattern)||(e.pattern==='knightThree'&&e.beat===2)||(e.pattern==='royalFour'&&e.beat===3);
 e.cueSerial=e.attackSerial;if(edranCutCue(g,e,segment,contact,heavy))return;if(bragCutCue(g,e,segment,contact))return;
 g.effects.push({kind:'bossContact',style:e.id,x:contact?.x??segment.bx,y:contact?.y??segment.by,floorY:e.y,dir:e.dir,heavy,life:heavy?.5:.28,max:heavy?.5:.28});
 if(heavy&&Math.abs(segment.by-e.y)<14)g.shake=Math.max(g.shake,1.4);
 g.sound(heavy?'bossSlam':'bossSwing',{bossStyle:e.id});
}
const MARIE_CUES={soundRing:'marieRing',choirShards:'marieShards',silentGround:'marieSilence',voiceStairs:'marieStairs',reversePeal:'marieReverse'};
function marieCast(g,e,pattern,returning=false){
 const at=marieAnchors(e),point=['soundRing','reversePeal'].includes(pattern)?at.bell:at.hand;
 g.effects.push({kind:'marieCast',pattern,returning,x:point.x,y:point.y,groundX:e.x,groundY:e.y-8,dir:e.dir,life:.18,max:.18});g.sound(MARIE_CUES[pattern]);
}
export function bossCastCue(g,e){
 // The delayed returning wave is its own presentation event. It must not
 // consume the next attack's serial or accidentally play its note/stair cue.
 if(e.id==='marie'&&e.marieReturningCue){marieCast(g,e,'reversePeal',true);return;}
 if(e.cueSerial===e.attackSerial)return;e.cueSerial=e.attackSerial;
 const style=KIN[e.type]||e.id;if(bragCastCue(g,e))return;
 if(e.id==='marie'&&MARIE_CUES[e.pattern]){marieCast(g,e,e.pattern);return;}
 g.effects.push({kind:'bossCastBloom',style,x:e.x+e.dir*24,y:e.y-Math.min(55,e.h*.65),dir:e.dir,life:.45,max:.45});
 g.sound('bossCast',{bossStyle:style});
}
export function minibossCutCue(g,e,a){
 const heavy=a.kind==='slam';
 const style=KIN[e.type];
 g.effects.push({kind:'bossContact',style,x:e.steel?.bx??e.x+e.dir*30,y:e.steel?.by??e.y-25,floorY:e.y,dir:e.dir,heavy,life:heavy?.4:.25,max:heavy?.4:.25});
 g.sound(heavy?'bossSlam':'bossSwing',{bossStyle:style});
}
