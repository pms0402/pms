import {stageValue} from '../src/stage-difficulty.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {beginNativeBoss} from '../src/boss-runtime.js';
import {Game} from '../src/game.js';
import {BOSS_DEFS,PATTERNS} from '../src/bosses.js';
import {BOSS_MOTION,bossPose,bossWindup,bossImpactAt,bossRecovery,BOSS_RECOVER_STEP} from '../src/boss-motion.js';

function scene(id='edran'){const g=new Game();g.start();g.world.enemies=[];g.world.traps=[];const e=g.world.bosses.find(e=>e.id===id);g.world.boss=e;g.bossActive=true;Object.assign(g.p,{x:e.x-150,y:302,vx:0,vy:0,invulnerable:0,dir:1});return{g,e};}
test('every boss attack has registered preparation, contact and recovery drawings with stable scale',()=>{
 let count=0;
 for(const[id,m]of Object.entries(BOSS_MOTION))for(const pattern of new Set(BOSS_DEFS[id].patterns.flat())){
  const{e}=scene(id);e.pattern=pattern;e.phase=PATTERNS[pattern].phase||1;e.stagger=0;const cells=new Set(),sizes=new Set();
  for(const[state,duration]of [['windup',PATTERNS[pattern].windup],['attack',PATTERNS[pattern].active],['recover',.4]])for(let n=0;n<100;n++){
   e.state=state;e.t=duration*n/100;const pose=bossPose(e);assert.ok(pose&&Number.isFinite(pose.foot));assert.ok(pose.size>0);cells.add(pose.sheet+':'+pose.row+':'+pose.col);sizes.add(pose.size);
  }
  assert.ok(cells.size>=6,pattern);assert.ok(sizes.size<=2,pattern);if(pattern!=='gateRush')assert.equal(sizes.size,1,pattern);if(['gateBlade','gateRift'].includes(pattern))assert.ok(cells.size>=18,pattern);count++;
 }
 assert.equal(count,37);
});
test('ordinary damage preserves an approaching boss and a committed attack instead of knocking it down',()=>{
 for(const id of Object.keys(BOSS_DEFS))for(const state of ['idle','windup','attack','recover']){const{g,e}=scene(id);Object.assign(e,{state,pattern:BOSS_DEFS[id].patterns[0][0],t:state==='recover'?.6:.1,vx:-20,walk:20,stagger:0});const before=bossPose(e),t=e.t,y=e.y;g.damageEnemy(e,7,1,230,'light3');assert.equal(e.state,state);assert.equal(e.t,t);assert.equal(e.stagger,0);assert.equal(e.vx,-20);assert.equal(e.y,y);assert.equal(e.dead,false);assert.deepEqual(bossPose(e),before);assert.ok(e.hit>0);}
});
test('bosses walk during their approach and later recovery while the full attack opening remains',()=>{
 for(const id of Object.keys(BOSS_DEFS)){const{g,e}=scene(id);g.p.x=e.x-320;e.cooldown=10;const x=e.x;g.updateBoss(.1);assert.ok(e.x<x);assert.equal(bossPose(e).role,'walk');
  Object.assign(e,{state:'recover',pattern:BOSS_DEFS[id].patterns[0][0],t:0,vx:0});const at=e.x;g.updateBoss(.1);assert.equal(e.x,at);assert.equal(bossPose(e).role,'recover');g.updateBoss(.35);assert.ok(e.x<at);assert.equal(e.state,'recover');assert.equal(bossPose(e).role,'walk');assert.ok(e.t<bossRecovery(e));
  g.p.x=e.x-30;const speed=Math.abs(e.vx);g.updateBoss(.01);assert.ok(Math.abs(e.vx)<speed,'approach brakes instead of snapping');for(let n=0;n<72;n++)g.updateBoss(1/120);assert.equal(e.vx,0);assert.equal(bossPose(e).role,'guard');
 }
});
test('melee damage and ground waves wait for the actual contact drawing and release only once',()=>{
 for(const[id,pattern]of [['edran','sweep'],['edran','slam'],['brag','hammer'],['leonel','footnote'],['arkein','royalFall']]){const{g,e}=scene(id),spec=PATTERNS[pattern];Object.assign(e,{state:'attack',pattern,t:0,dir:-1,didHit:false,released:false});g.p.x=e.x-40;
  const contact=bossImpactAt(pattern);g.updateBoss(contact-.001);assert.equal(g.p.hp,100);assert.equal(g.projectiles.length,0);g.updateBoss(.002);assert.equal(g.p.hp,100-stageValue(spec.damage,BOSS_DEFS[id].chapter,'boss'));assert.equal(bossPose(e).col,spec.wave?4:3);const count=g.projectiles.length;assert.equal(count,spec.wave?2:0);g.p.invulnerable=0;g.updateBoss(.02);assert.equal(g.p.hp,100-stageValue(spec.damage,BOSS_DEFS[id].chapter,'boss'));assert.equal(g.projectiles.length,count);
 }
});
test('book and voice casts keep their original finite projectiles but release with the extended-hand pose',()=>{
 for(const[id,pattern]of [['marie','choir'],['leonel','folio']]){const{g,e}=scene(id);Object.assign(e,{state:'attack',pattern,t:0,dir:-1,released:false});const contact=bossImpactAt(pattern);g.updateBoss(contact-.001);assert.equal(g.projectiles.length,0);g.updateBoss(.002);assert.equal(g.projectiles.length,1);assert.equal(bossPose(e).role,'strike');assert.equal(g.projectiles[0].owner,id);assert.ok(g.projectiles[0].range<=380);g.updateBoss(.02);assert.equal(g.projectiles.length,1);}
});
test('a real parry leaves the boss standing, still grants a paid counter and then returns to approach',()=>{
 for(const [id,pattern,at] of [['edran','gateBlade',.05],['brag','anvilStrike',.18],['arkein','royalFirst',.06],['carillon','leftAttack',.08]]){const{g,e}=scene(id);g.p.x=e.x-30;beginNativeBoss(g,e,pattern);Object.assign(e,{state:'attack',t:at-.01,dir:-1});g.parry();g.p.action.t=.08;const y=e.y,hp=g.p.hp;g.updateBoss(.02);assert.equal(g.p.hp,hp);assert.equal(e.state,'recover');assert.equal(e.stagger,1.35);assert.equal(bossPose(e).role,'parry');assert.equal(e.y,y);assert.equal(e.dead,false);assert.ok(g.p.counterReady>0);assert.ok(g.press('attack'));assert.equal(g.p.action.kind,'counter');assert.equal(g.projectiles.filter(q=>q.owner===id).length,0);for(let i=0;i<110;i++)g.update(1/120);assert.ok(e.hp<e.maxHp,'the parry counter must actually land');g.p.x=e.x-250;g.updateBoss(1.4);g.updateBoss(.01);assert.equal(e.stagger,0);assert.equal(e.y,y);assert.equal(bossPose(e).role,'walk');}
});
test('stabilization and death retain their separate story poses instead of being ordinary reactions',()=>{
 for(const id of Object.keys(BOSS_DEFS)){
  const{e}=scene(id);for(const state of ['weakened','transition']){
   Object.assign(e,{state,t:0});const pose=bossPose(e);
   const sheet=id==='edran'?'edran-remade-finale':id==='marie'?'marie-rework':id==='brag'?(state==='transition'?'brag-forged':'brag-reactions'):id+'-motion';
   assert.equal(pose.sheet,sheet);
   if(id==='marie')assert.equal(pose.row,state==='transition'?6:7);
   else if(id==='brag')assert.equal(pose.row,state==='transition'?7:2);
   else if(id!=='edran')assert.equal(pose.row,8);
   assert.equal(pose.role,state);
  }
  e.state='recover';e.dead=true;const pose=bossPose(e);
  if(id==='brag'){assert.equal(pose.sheet,'brag-reactions');assert.equal(pose.row,3);}
  else if(id!=='edran')assert.equal(pose.row,id==='marie'?7:8);
  assert.equal(pose.role,'death');
 }
});
test('parrying a blow cancels its own shockwave without clearing older or friendly projectiles',()=>{
 const{g,e}=scene('brag');e.attackSerial=7;Object.assign(e,{state:'attack',pattern:'hammer',t:bossImpactAt('hammer')-.001,dir:-1});g.p.x=e.x-45;
 g.spawnShot(e.x+150,200,100,0,8,e.id);g.projectiles[0].attackSerial=6;
 g.projectiles.push({friendly:true,owner:'player',attackSerial:7});
 g.parry();g.p.action.t=.08;g.updateBoss(.002);assert.equal(e.stagger,1.35);assert.equal(g.projectiles.length,2);assert.ok(g.projectiles.some(q=>q.owner===e.id&&q.attackSerial===6));assert.ok(g.projectiles.some(q=>q.friendly));assert.equal(g.projectiles.some(q=>q.owner===e.id&&q.attackSerial===7),false);
});
