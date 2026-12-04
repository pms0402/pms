import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {launchBrowser,engine} from './browser-engine.mjs';
const base=process.env.BASE_URL||'http://127.0.0.1:4191/',label=process.env.REVIEW_LABEL||'after',out=new URL('../test-results/royal-hurtbox/',import.meta.url);await mkdir(out,{recursive:true});const browser=await launchBrowser(),errors=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'?test=1');await page.waitForFunction(()=>window.__seventh,null,{timeout:120000});
 const report=[];
 for(const kind of ['thrust','helmet-echo','air-miss']){
  const result=await page.evaluate(async({kind,label})=>{
   const q=new URL(document.querySelector('script[type=module]').src).search,{Game}=await import('./src/game.js'+q),{body}=await import('./src/world.js'+q);let box=body;try{box=(await import('./src/enemy-hurtbox.js'+q)).enemyHurtbox;}catch{}
   const {game:g,render:r,close,updateUI}=window.__seventh;close();Object.assign(g,new Game());g.storage=null;g.event=()=>{};g.profile.started=true;g.profile.tutorial.state='done';g.profile.flags.letter=true;g.start();g.bossActive=false;
   const e=g.world.enemies.find(e=>e.type==='royalguard'&&e.id==='e26');if(!e)throw Error('Missing original palace encounter');g.world.enemies=[e];g.world.minibosses=[];g.world.traps=[];Object.assign(e,{state:kind==='helmet-echo'?'idle':'recover',t:kind==='helmet-echo'?0:.1,dir:1,shielding:false,stagger:0,vx:0,vy:0,gaitPhase:0,walk:0,boundUntil:999,cooldown:999});g.resetPlayer({x:e.x+148,y:e.y});g.p.dir=-1;g.p.invulnerable=999;const hp=e.hp,physics=body(e),initialBox=box(e);let firstHit=null;
   document.querySelector('#welcome').hidden=true;document.querySelector('#hud').hidden=false;updateUI();let captured=null;const capture=()=>{g.paused=true;r.snap();r.render(0);updateUI();const image=r.canvas.toDataURL('image/png'),c=r.c;c.save();c.strokeStyle=label==='before'?'#ef56b2':'#8ee3ba';c.lineWidth=1;const b=box(e);c.strokeRect(Math.round(b.x-r.x),Math.round(b.y-r.y),Math.round(b.w),Math.round(b.h));c.restore();return{image,bounds:r.canvas.toDataURL('image/png')};};
   if(kind==='thrust'){
    if(!g.press('dash')||!g.press('attack')||g.p.action?.kind!=='thrust')throw Error('Actual dash→attack input did not start thrust');
    for(let n=0;n<72;n++){g.paused=false;g.update(1/120,{});g.paused=true;if(firstHit===null&&e.hp<hp)firstHit=n;if(n===19)captured=capture();}
   }else{const y=e.y-(kind==='helmet-echo'?56:50);g.projectiles=[{kind:'echoBlade',friendly:true,x:e.x-40,y,vx:200,vy:0,damage:31,owner:'player',life:1,range:100,distance:0,hit:new Set(),pierce:2}];g.updateProjectiles(.3);}
   if(!captured)captured=capture();
   return{kind,label,hpBefore:hp,hpAfter:e.hp,firstHit,physicsBefore:physics,physicsAfter:body(e),initialBox,finalBox:box(e),...captured,x:e.x,y:e.y,action:g.p.action?.kind};
  },{kind,label});
  for(const[field,suffix]of [['image',''],['bounds','-bounds']]){await writeFile(new URL(label+'-'+kind+suffix+'.png',out),Buffer.from(result[field].split(',')[1],'base64'));delete result[field];}
  if(label==='after'){if(kind==='air-miss')assert.equal(result.hpAfter,result.hpBefore);else assert.ok(result.hpAfter<result.hpBefore,kind+' hits visible armour');}else{if(kind==='air-miss')assert.ok(result.hpAfter<result.hpBefore);else assert.equal(result.hpAfter,result.hpBefore,kind+' reproduces old miss');}
  assert.equal(result.physicsBefore.w,25);assert.equal(result.physicsAfter.w,25);assert.equal(result.physicsBefore.h,52);assert.equal(result.physicsAfter.h,52);report.push(result);
 }
 assert.deepEqual(errors,[]);await writeFile(new URL(label+'-'+engine+'.json',out),JSON.stringify(report,null,2));console.log('PASS',label,engine,'original palace royalguard, real dash→thrust, visible helmet echo, crouched air miss, physics and no runtime errors',JSON.stringify(report.map(({kind,hpBefore,hpAfter,firstHit})=>({kind,hpBefore,hpAfter,firstHit}))));
}finally{await browser.close();}
