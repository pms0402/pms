// Authored chapter progression, not player-level rubber-banding. Returning to
// the wall never strengthens its enemies; telegraphs and attack timers stay put.
const curves={
 enemy:{hp:[1,1.04,1.09,1.15,1.22,1.30,1.39],damage:[1,1.05,1.10,1.17,1.25,1.34,1.44]},
 boss:{hp:[1,1.025,1.05,1.08,1.12,1.16,1.20],damage:[1,1.03,1.06,1.10,1.15,1.20,1.26]},
 mini:{hp:[1,1.03,1.07,1.11,1.16,1.22,1.29],damage:[1,1.04,1.08,1.13,1.19,1.26,1.34]}
};
export function stageValue(value,chapter=1,kind='enemy',stat='damage'){
 const i=Math.max(0,Math.min(6,Math.floor(chapter)-1)),curve=curves[kind]||curves.enemy;
 return Math.round(value*curve[stat][i]);
}
export function incomingStageDamage(g,value,source){
 const owner=source.owner&&[...g.world.enemies,...(g.world.minibosses||[]),...(g.world.bosses||[])].find(e=>e.id===source.owner),e=owner||source;
 if(e.training||(!e.id&&!e.type)||e.trap)return value;
 const boss=e.boss,mini=e.miniboss,chapter=e.chapter||((e.rank??0)+1);
 return stageValue(value,chapter,boss?'boss':mini?'mini':'enemy');
}
