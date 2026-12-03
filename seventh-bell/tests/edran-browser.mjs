import assert from 'node:assert/strict';import {mkdir,writeFile}from'node:fs/promises';import{launchBrowser,engine}from'./browser-engine.mjs';import{newProfile,SAVE_KEY}from'../src/data.js';import{BOSS_DEFS}from'../src/bosses.js';
const base=process.env.BASE_URL||'http://127.0.0.1:4191/',out=new URL('../test-results/edran/',import.meta.url);await mkdir(out,{recursive:true});const browser=await launchBrowser(),errors=[];
try{
 const context=await browser.newContext({viewport:{width:1280,height:720}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.stack));
 const seed=newProfile();seed.started=true;seed.flags.letter=true;seed.tutorial.state='done';seed.story.scenes=['homecoming','arrival-1','parley-edran'];seed.position={x:BOSS_DEFS.edran.left+100,y:302};seed.checkpoint='gate';
 await page.addInitScript(({seed,key})=>localStorage.setItem(key,JSON.stringify(seed)),{seed,key:SAVE_KEY});await page.goto(base+'?test=1');await page.waitForFunction(()=>window.__seventh,null,{timeout:120000});await page.click('#begin');await page.evaluate(()=>{const g=window.__seventh.game;g.p.invulnerable=999;g.world.enemies=[];g.world.minibosses=[];});
 await page.waitForFunction(()=>window.__seventh.game.bossActive&&window.__seventh.game.world.boss.id==='edran');
 await page.waitForFunction(()=>window.__seventh.game.world.boss.state!=='entrance');
 await page.keyboard.down('ArrowRight');try{await page.waitForFunction(()=>{const g=window.__seventh.game;return Math.abs(g.world.boss.x-g.p.x)<80;},null,{timeout:10000});}finally{await page.keyboard.up('ArrowRight');}
 await page.keyboard.press('Space');await page.waitForFunction(()=>!window.__seventh.game.p.grounded);await page.waitForTimeout(450);
 await page.keyboard.press('KeyJ');await page.waitForFunction(()=>!!window.__seventh.game.p.action);await page.screenshot({path:new URL(engine+'-native.png',out).pathname});
 const result=await page.evaluate(async()=>{
  const query=new URL(document.querySelector('script[type=module]').src).search,{Game}=await import('./src/game.js'+query),{beginNativeBoss}=await import('./src/boss-runtime.js'+query),{BOSS_ACTIONS}=await import('./src/boss-actions.js'+query),{bossPose}=await import('./src/boss-motion.js'+query),{EDRAN_RIG}=await import('./src/edran-registration.js'+query);
  const {game:g,render:r,close}=window.__seventh;close();const cases=[],durations=[];
  for(const[pattern,a]of Object.entries(BOSS_ACTIONS).filter(([,a])=>a.owner==='edran'))for(const phase of a.phase?[2]:[1,2]){
   Object.assign(g,new Game());g.storage=null;g.event=()=>{};g.start();g.profile.started=true;g.profile.flags.letter=true;g.profile.tutorial.state='done';g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.world.boss=g.world.bosses[0];g.bossActive=true;const e=g.world.boss;e.phase=phase;e.hp=phase===2?e.maxHp*.45:e.maxHp;g.resetPlayer({x:e.x-80,y:302});g.p.invulnerable=999;beginNativeBoss(g,e,pattern);
   const roles=new Set(),drawings=new Set();for(let n=0;n<Math.ceil((a.windup+a.active+.4)*120);n++){g.paused=false;g.update(1/120,{});const p=bossPose(e);if(!p?.remade)throw Error('Old Edran pose remains '+pattern);if(p.foot!==179||p.root!==96||p.size!==256)throw Error('Anatomy scale jump');if(!EDRAN_RIG[p.sheet])throw Error('Unregistered Edran drawing');roles.add(p.role);drawings.add(p.sheet+':'+p.row+':'+p.col);if(n%8===0){r.snap();const start=performance.now();r.render(0);durations.push(performance.now()-start);}}
   if(drawings.size<10)throw Error('Incomplete drawn sequence '+pattern+':'+phase+' '+drawings.size);cases.push({pattern,phase,drawings:drawings.size,roles:[...roles]});
  }
  g.paused=true;durations.sort((a,b)=>a-b);return{cases,p95:durations[Math.floor(durations.length*.95)],runtime:window.__seventh.runtime.state.failed};
 });
 assert.equal(result.cases.length,11);assert.equal(result.runtime,false);assert.ok(result.p95<50);assert.deepEqual(errors,[]);await writeFile(new URL(engine+'.json',out),JSON.stringify(result,null,2));console.log('PASS',engine,'native keyboard movement/jump/attack and every available Edran attack/phase, fixed anatomy and render budget',JSON.stringify({p95:result.p95,cases:result.cases.length}));
}finally{await browser.close();}
