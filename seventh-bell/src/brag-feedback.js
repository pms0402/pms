import {bragAnchors} from './brag-animation.js';

const sounds={moltenFlow:'bragPour',chainCast:'bragChain',metalSpray:'bragShards',overheat:'bragHeat'};
export function bragCutCue(g,e,segment,contact){
 if(e.id!=='brag'||!e.boss)return false;
 // The controller already applies its accepted hurt pause. Misses never
 // acquire a hitstop or camera kick simply because the weapon was swung.
 const hit=!!contact,at=contact||{x:segment.bx,y:segment.by};
 g.effects.push({kind:hit?'bragContact':'bragMiss',x:at.x,y:at.y,dir:e.dir,life:hit?.18:.12,max:hit?.18:.12});
 g.sound(hit?'bragHammer':'bragHammerMiss');return true;
}
export function bragCastCue(g,e){
 if(e.id!=='brag'||!e.boss||!sounds[e.pattern])return false;
 const at=bragAnchors(e),p=e.pattern==='overheat'?at.chest:at.hand;
 g.effects.push({kind:'bragCast',pattern:e.pattern,x:p.x,y:p.y,dir:e.dir,life:.14,max:.14});
 g.sound(sounds[e.pattern]);return true;
}
