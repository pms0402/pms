import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {Game} from '../src/game.js';
import {newProfile,SAVE_KEY,validProfile} from '../src/data.js';
import {NARRATIVE_IDS,NARRATIVE_ORDER} from '../src/narrative.js';
import {MINIBOSS_IDS} from '../src/miniboss-data.js';
import {engine,launchBrowser} from './browser-engine.mjs';

const base=process.env.BASE_URL||'http://127.0.0.1:4191/',out=new URL('../test-results/layout/',import.meta.url);
await mkdir(out,{recursive:true});const browser=await launchBrowser(),errors=[],report=[];
const model=new Game(),seed=newProfile();Object.assign(seed,{started:true,hp:47,flasks:1,marks:137,checkpoint:'belltower',position:{x:36400,y:302},killed:model.world.enemies.map(e=>e.id),minibosses:[...MINIBOSS_IDS]});
seed.tutorial.state='done';seed.flags.letter=true;for(const id of NARRATIVE_ORDER)seed.flags[id]='freed';
for(const id of ['echo','voice','forge','memory','sister','tide','resonance'])seed.flags[id]=true;
for(const id of Object.keys(seed.routes))seed.routes[id]=true;seed.story.scenes=[...NARRATIVE_IDS];seed.story.seen=[...NARRATIVE_ORDER];assert.ok(validProfile(seed));

async function boot(touch){
 const context=await browser.newContext({viewport:touch?{width:1024,height:768}:{width:1440,height:900},hasTouch:touch,isMobile:touch}),p=await context.newPage();
 p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.stack));
 await p.addInitScript(({seed,key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{seed,key:SAVE_KEY});
 await p.goto(base+'?test=1');await p.waitForFunction(()=>window.__seventh,null,{timeout:120000});await p.locator('#begin').click();
 await p.evaluate(()=>{const g=window.__seventh.game;g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.p.invulnerable=999;});
 return{context,p};
}
async function approach(p,x){
 for(let attempt=0;attempt<6;attempt++){
  const dx=x-await p.evaluate(()=>window.__seventh.game.p.x);if(Math.abs(dx)<7)return;
  const dir=Math.sign(dx),key=dir>0?'ArrowRight':'ArrowLeft';await p.keyboard.down(key);
  try{await p.waitForFunction(({x,dir})=>{const a=window.__seventh.game.p;return (x-a.x)*dir<=a.vx*a.vx/1200+3;},{x,dir},{timeout:10000});}finally{await p.keyboard.up(key);}
  await p.waitForTimeout(400);
 }
 assert.ok(Math.abs(x-await p.evaluate(()=>window.__seventh.game.p.x))<12,'native approach '+x);
}
async function use(p,touch,id){
 await p.waitForFunction(id=>window.__seventh.game.nearest()?.id===id,id);
 await p.waitForFunction(()=>!document.querySelector('#interact-prompt').hidden);
 if(touch)await p.locator('#interact-prompt').tap();else await p.keyboard.press('e');
}
const supplies=p=>p.evaluate(()=>{const g=window.__seventh.game;return{hp:g.p.hp,flasks:g.profile.flasks,marks:g.profile.marks};});

try{
 for(const touch of [false,true]){
  const{context,p}=await boot(touch),tag=engine+(touch?'-touch':'-keys');
  try{
   // Only the initial mechanical state is placed. Recall, boarding, travel
   // and doorway use below are driven by actual browser input and game time.
   await p.evaluate(()=>{const{game:g,render:r}=window.__seventh,m=g.world.movers.find(q=>q.id==='tower-lower');m.y=m.target=m.top;g.resetPlayer({x:36400,y:302});g.p.invulnerable=999;g.paused=false;r.snap();window.__seventh.updateUI();});
   assert.equal(await p.evaluate(()=>window.__seventh.game.nearest()?.id),'tower-lower-call-302');
   await p.screenshot({path:new URL(tag+'-call.png',out).pathname});await use(p,touch,'tower-lower-call-302');
   await p.waitForFunction(()=>window.__seventh.game.world.movers.find(q=>q.id==='tower-lower').y===302,null,{timeout:12000});
   assert.deepEqual(await supplies(p),{hp:47,flasks:1,marks:137});
   await approach(p,36340);await use(p,touch,'tower-lower');
   await p.waitForFunction(()=>{const g=window.__seventh.game,m=g.world.movers.find(q=>q.id==='tower-lower');return m.y===-120&&g.p.y===-120&&g.p.support===m;},null,{timeout:12000});
   await p.screenshot({path:new URL(tag+'-ridden.png',out).pathname});
   await use(p,touch,'tower-lower');await p.waitForFunction(()=>window.__seventh.game.world.movers.find(q=>q.id==='tower-lower').y===302,null,{timeout:12000});
   await approach(p,36555);assert.equal(await p.evaluate(()=>window.__seventh.game.nearest()?.id),'coast-return');
   await p.screenshot({path:new URL(tag+'-door.png',out).pathname});await use(p,touch,'coast-return');
   await p.waitForFunction(()=>window.__seventh.game.p.x>52000);
   const end=await p.evaluate(()=>window.__seventh.game.world.journeys.find(j=>j.id==='coast').end);
   await approach(p,end-90);await use(p,touch,'coast-leave-east');
   await p.waitForFunction(()=>window.__seventh.game.p.x<40000);assert.equal(await p.evaluate(()=>window.__seventh.game.p.grounded),true);
   assert.deepEqual(await supplies(p),{hp:47,flasks:1,marks:137});
   await approach(p,36265);assert.equal(await p.evaluate(()=>window.__seventh.game.nearest()?.id),'elma-guide-7');
   await p.waitForFunction(()=>document.querySelector('#interact-prompt span').textContent.includes('엘마'));

   const barriers=[];
   for(const key of ['foundryPower','harborBeacon']){
    const gate=await p.evaluate(key=>{const{game:g,render:r}=window.__seventh,q=g.world.gates.find(q=>q.route&&q.key===key);g.profile.flags[q.owner]=null;g.profile.routes[key]=false;g.bossActive=false;for(const e of g.world.bosses)e.dead=true;g.resetPlayer({x:q.x-50,y:302});g.p.invulnerable=999;g.paused=false;r.snap();return{x:q.x,w:q.w};},key);
    await p.keyboard.down('ArrowRight');try{await p.waitForTimeout(850);}finally{await p.keyboard.up('ArrowRight');}await p.waitForTimeout(200);
    const blocked=await p.evaluate(()=>window.__seventh.game.p.x);assert.ok(blocked<=gate.x-9+.1,key+' must block a real walk');
    // Separate route tests operate the real lever. Here the fixture changes
    // just its flag to compare closed/open collision at the same position.
    await p.evaluate(key=>{window.__seventh.game.profile.routes[key]=true;},key);
    await p.keyboard.down('ArrowRight');try{await p.waitForFunction(x=>window.__seventh.game.p.x>x,gate.x+gate.w+10);}finally{await p.keyboard.up('ArrowRight');}
    await p.waitForTimeout(200);barriers.push({key,blocked,after:await p.evaluate(()=>window.__seventh.game.p.x)});
   }

   // This is an independent chest fixture. Its exact original reward and
   // scarce supplies must survive native interaction and browser reload.
   const points=await p.evaluate(()=>{const{game:g,render:r,close}=window.__seventh;close();for(const id of ['edran','marie','brag','leonel','arkein','neris','carillon'])g.profile.flags[id]='freed';g.profile.opened=g.profile.opened.filter(id=>id!=='ash-cache');g.profile.hp=47;g.profile.flasks=1;g.profile.marks=137;g.resetPlayer({x:13705,y:114});g.p.invulnerable=999;g.bossActive=false;g.paused=false;r.snap();window.__seventh.updateUI();return g.profile.points;});
   await use(p,touch,'ash-cache');await p.waitForFunction(()=>window.__seventh.game.profile.opened.includes('ash-cache'));
   assert.deepEqual(await supplies(p),{hp:47,flasks:1,marks:177});assert.equal(await p.evaluate(()=>window.__seventh.game.profile.points),points+1);
   if(touch)await p.locator('#save-button').tap();else await p.locator('#save-button').click();
   await p.reload();await p.waitForFunction(()=>window.__seventh,null,{timeout:120000});await p.locator('#begin').click();
   await p.evaluate(()=>{const g=window.__seventh.game;g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.p.invulnerable=999;});
   assert.deepEqual(await supplies(p),{hp:47,flasks:1,marks:177});assert.equal(await p.evaluate(()=>window.__seventh.game.profile.points),points+1);
   await p.keyboard.press('e');await p.waitForTimeout(150);assert.deepEqual(await supplies(p),{hp:47,flasks:1,marks:177});
   assert.equal(await p.evaluate(()=>window.__seventh.runtime.state.failed),false);
   await p.screenshot({path:new URL(tag+'-chest-reloaded.png',out).pathname});report.push({touch,recall:true,boarded:true,roundTripDoor:true,npcDistinct:true,barriers,chest:{reward:40,points:1,persisted:true}});
  }catch(e){console.error('LAYOUT FAILURE',tag,await p.evaluate(()=>{const g=window.__seventh?.game;return g?{x:g.p.x,y:g.p.y,vx:g.p.vx,grounded:g.p.grounded,paused:g.paused,near:g.nearest()?.id,hp:g.p.hp,marks:g.profile.marks}:null;}));await p.screenshot({path:new URL(tag+'-failure.png',out).pathname});throw e;}finally{await context.close();}
 }
 assert.deepEqual(errors,[]);await writeFile(new URL(engine+'.json',out),JSON.stringify({engine,fixture:{enemiesAndTrapsRemoved:true,invulnerable:true},cases:report},null,2));console.log('PASS',engine,'native keyboard and touch: distinct fixed call/door/NPC, lift recall and physical boarding, two locked/open gates, one-time chest reward and scarce supplies after reload');
}finally{await browser.close();}
