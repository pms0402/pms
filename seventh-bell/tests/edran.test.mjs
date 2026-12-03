import test from 'node:test';import assert from 'node:assert/strict';
import {Game}from'../src/game.js';import{beginNativeBoss}from'../src/boss-runtime.js';import{BOSS_DEFS}from'../src/bosses.js';import{BOSS_ACTIONS,ACTION_SETS}from'../src/boss-actions.js';import{bossPose}from'../src/boss-motion.js';import{EDRAN_LAYOUT,EDRAN_RIG}from'../src/edran-registration.js';import{clearEdranBackdrop}from'../src/edran-alpha.js';
function scene(pattern,phase=1,distance=60){const g=new Game();g.start();g.storage=null;g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];const e=g.world.bosses[0];g.world.boss=e;g.bossActive=true;e.phase=phase;e.hp=phase===2?e.maxHp*.45:e.maxHp;g.resetPlayer({x:e.x-distance,y:302});beginNativeBoss(g,e,pattern);return{g,e};}

test('Edran retains his health, damage, pattern order, attack clocks and recovery costs',()=>{
 assert.equal(BOSS_DEFS.edran.hp,840);assert.deepEqual(ACTION_SETS.edran,[['gateShield','gateBlade','gateRift','gateRush','gateCounter'],['knightThree','gateBlade','gateRift','gateRush']]);
 for(const[id,damage,windup,active]of[['gateBlade',42,.875,.2833333333333334],['gateRift',49,1.1666666666666667,.2916666666666667],['gateRush',44,1,.7916666666666666],['gateCounter',38,.875,.26666666666666666],['knightThree',42,.9583333333333333,1.875]]){assert.equal(BOSS_ACTIONS[id].damage,damage);assert.ok(Math.abs(BOSS_ACTIONS[id].windup-windup)<1e-10);assert.equal(BOSS_ACTIONS[id].active,active);}
});
test('the replacement body families keep one anatomical height, sole and pivot across their new drawings',()=>{
 assert.equal(Object.keys(EDRAN_RIG).length,9);
 for(const[id,r]of Object.entries(EDRAN_RIG)){assert.deepEqual([r.cols,r.rows,r.size,r.root,r.foot],[6,4,256,96,179]);const layout=EDRAN_LAYOUT[id],first=layout.cells[0][0],neutralHeight=(first[5]-first[1])*layout.scale*r.size/192;assert.ok(neutralHeight>=109&&neutralHeight<=115,id+' neutral body height');for(const grid of[r.tips,r.hands,r.shields])for(const row of grid)for(const p of row)assert.ok(p.every(Number.isFinite));}
});
test('real grounded contact happens on the drawn strike, never in the raised preparation pose',()=>{
 for(const[pattern,phase]of[['gateBlade',1],['gateCounter',1],['gateRift',1],['gateBlade',2],['gateRift',2],['knightThree',2]]){
  const{g,e}=scene(pattern,phase),hp=g.p.hp;let hit=false;
  for(let n=0;n<480;n++){const was=g.p.hp;g.update(1/120,{});if(e.state==='windup')assert.equal(g.p.hp,hp,pattern+' hits during windup');if(g.p.hp<was){assert.equal(bossPose(e).role,'strike',pattern+' contact pose');assert.ok(e.steel&&e.steel.at===g.clock);hit=true;break;}}
  assert.ok(hit,pattern+':'+phase+' must reach a grounded opponent');
 }
});
test('the planted forward step is committed, limited, and never tracks a dodging player',()=>{
 const{g,e}=scene('gateBlade',1,95),start=e.x,a=BOSS_ACTIONS.gateBlade;g.p.invulnerable=999;
 for(let n=0;n<110;n++){g.update(1/120,{});if(e.state==='windup')assert.ok(Math.abs(e.x-start)<=32.001);if(e.t>a.windup*.6)g.p.x=start+200;}
 assert.ok(e.x<start);assert.equal(e.dir,-1);assert.ok(Math.abs(e.x-start)<=32.001);
});
test('shield release is an actual staged transition and leaves one shield on the real arena floor',()=>{
 const{g,e}=scene('gateBlade'),hp=e.maxHp*.45;e.hp=hp;e.state='idle';e.pattern=null;e.cooldown=10;g.p.invulnerable=999;const frames=new Set();
 for(let n=0;n<150;n++){g.update(1/120,{});if(e.state==='transition'){frames.add(bossPose(e).frame);if(e.t<1.05)assert.equal(e.shieldDrop,undefined);}}
 assert.ok(frames.size>=6);assert.ok(e.shieldDrop);assert.equal(e.shieldDrop.y,303);assert.equal(e.hp,hp);
 for(let n=0;n<100;n++)g.update(1/120,{});assert.equal(e.phase,2);assert.ok(!bossPose(e).sheet.endsWith('-body')||bossPose(e).sheet.includes('unbound'));
});
test('background matting clears border-connected white while retaining enclosed ivory armour highlights',()=>{
 const w=7,data=new Uint8ClampedArray(w*w*4);for(let i=0;i<w*w;i++)data.set([252,252,251,189],i*4);
 for(let y=1;y<6;y++)for(let x=1;x<6;x++)data.set(x===1||x===5||y===1||y===5?[35,45,48,255]:[239,238,229,255],(y*w+x)*4);
 clearEdranBackdrop(data,w,w);assert.equal(data[3],0);assert.equal(data[(3*w+3)*4+3],255);assert.equal(data[(w+1)*4+3],255);
});

test('shield feedback sits on the visible shield rather than the body damage box',()=>{
 const{g,e}=scene('gateShield',1,40);e.shielding=true;e.dir=-1;const hp=e.hp;g.damageEnemy(e,100,1,80,'light1',{x:e.x-20,y:e.y-35});const spark=g.effects.find(f=>f.kind==='edranBlock');assert.equal(e.hp,hp-22);assert.ok(spark);assert.ok(spark.x<e.x-e.w/2-5);assert.equal(spark.y,e.y-35);
});
