import {edranBlade} from './edran-animation.js';
export function edranPlayerContact(g,e,kind,contact){
 if(e.id!=='edran'||!e.boss)return false;
 const guard=e.phase===1&&e.shielding&&(g.p.x-e.x)*e.dir>0;
 let at=contact&&Number.isFinite(contact.x)&&Number.isFinite(contact.y)?contact:{x:e.x+e.dir*24,y:e.y-39};
 if(guard){const edge=edranBlade(e,undefined,true);if(edge)at={x:edge.bx,y:Math.max(e.y-e.h+15,Math.min(e.y-12,at.y))};}
 g.effects.push({kind:guard?'edranBlock':'edranArmor',x:at.x,y:at.y,heavy:['heavy','light3','plunge','counter'].includes(kind),life:.16,max:.16});
 g.sound(guard?'edranShield':'edranArmor');return true;
}
export function edranCutCue(g,e,segment,contact,heavy){
 if(e.id!=='edran')return false;
 if(contact){g.effects.push({kind:'edranSteel',x:contact.x,y:contact.y,heavy,life:.18,max:.18});g.hitstop=Math.max(g.hitstop,heavy?.075:.05);g.shake=Math.max(g.shake,heavy?2.2:1.3);}
 if(heavy&&Math.abs(segment.by-e.y)<12){g.effects.push({kind:'edranGround',x:segment.bx,y:e.y,life:.28,max:.28});g.shake=Math.max(g.shake,1.8);}
 const shield=e.phase===1&&['gateShield','gateRush'].includes(e.pattern);g.sound(shield?'edranBash':heavy?'edranGround':'edranBlade');return true;
}
