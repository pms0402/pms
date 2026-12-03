import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {engine,launchBrowser} from './browser-engine.mjs';
import {newProfile,SAVE_KEY} from '../src/data.js';

const base=process.env.BASE_URL||'http://127.0.0.1:4199/';
const out=new URL('../test-results/boss-silhouette/',import.meta.url);
await mkdir(out,{recursive:true});
const browser=await launchBrowser(),errors=[];
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 p.on('pageerror',e=>errors.push(e.stack));
 const seed=newProfile();seed.started=true;seed.flags.letter=true;
 seed.tutorial.state='done';seed.story.scenes=['homecoming','arrival-1'];
 await p.addInitScript(({seed,key})=>localStorage.setItem(key,JSON.stringify(seed)),{seed,key:SAVE_KEY});
 await p.goto(base+'?test=1');await p.waitForFunction(()=>window.__seventh,null,{timeout:120000});
 await p.click('#begin');
 const report=await p.evaluate(async()=>{
  const query=new URL(document.querySelector('script[type=module]').src).search;
  const {Game}=await import('./src/game.js'+query);
  const {beginNativeBoss}=await import('./src/boss-runtime.js'+query);
  const {BOSS_ACTIONS}=await import('./src/boss-actions.js'+query);
  const {bossPose}=await import('./src/boss-motion.js'+query);
  const {SHEETS,sprite,drawBoss}=await import('./src/art.js'+query);
  const {game:g,render:r}=window.__seventh;
  const cases=[['edran','gateBlade',1],['edran','gateRift',1],['edran','knightThree',2],['marie','soundRing',1],['brag','anvilStrike',1],['leonel','eraseSentence',1],['arkein','royalFirst',1],['arkein','royalFirst',2],['neris','anchorThrow',1],['carillon','leftAttack',1]];
  const gallery=document.createElement('canvas');gallery.width=1440;gallery.height=cases.length*180;
  const gc=gallery.getContext('2d');gc.imageSmoothingEnabled=false;gc.fillStyle='#172531';gc.fillRect(0,0,gallery.width,gallery.height);
  const report=[];
  for(const [index,[id,pattern,phase]]of cases.entries()){
   Object.assign(g,new Game());g.storage=null;g.event=()=>{};g.start();
   g.profile.tutorial.state='done';g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];
   g.world.boss=g.world.bosses.find(e=>e.id===id);const e=g.world.boss;e.phase=phase;
   g.bossActive=true;g.resetPlayer({x:e.x-150,y:302});g.p.invulnerable=999;
   const bodyRects=new Map();
   for(const [sheet,[cols,rows]]of Object.entries(SHEETS))if((sheet===id||sheet.startsWith(id+'-'))&&sheet!=='edran-remade-gate'){
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
     if(sheet==='edran-remade-finale'&&x===5&&y===3)continue;const s=sprite(sheet,x,y);if(!bodyRects.has(s.image))bodyRects.set(s.image,new Set());
     bodyRects.get(s.image).add([s.sx||0,s.sy||0,s.opaqueBounds.w,s.opaqueBounds.h].join(':'));
    }
   }
   const original=r.c.drawImage.bind(r.c);let drawn=0,maxBodies=0,frames=0;
   r.c.drawImage=(...a)=>{if(bodyRects.get(a[0])?.has(a.slice(1,5).join(':')))drawn++;return original(...a);};
   beginNativeBoss(g,e,pattern);const a=BOSS_ACTIONS[pattern];
   const marks=[a.windup*.5,a.windup*.92,a.windup+.025,a.windup+.18,a.windup+a.active+.05,a.windup+a.active+.28];let mark=0;
   try{
    for(let n=0;n<Math.ceil((a.windup+a.active+.32)*120);n++){
     g.update(1/120,{});
     if(n%2===0){drawn=0;r.snap();r.render(0);frames++;maxBodies=Math.max(maxBodies,drawn);
      if(drawn!==1)throw Error(`${id} ${pattern} phase ${phase}: ${drawn} overlapping body sprites at ${e.state} ${e.t}`);
     }
     if(mark<marks.length&&n/120>=marks[mark]){
      gc.save();gc.beginPath();gc.rect(mark*240,index*180,240,180);gc.clip();
      drawBoss(gc,{...e,x:mark*240+120,y:index*180+165});gc.restore();
      gc.fillStyle='#e4d5ad';gc.font='11px monospace';gc.fillText(`${id} ${phase} ${bossPose(e)?.role}`,mark*240+8,index*180+15);mark++;
     }
    }
   }finally{r.c.drawImage=original;}
   report.push({id,pattern,phase,frames,maxBodies});
  }
  g.paused=true;
  return{cases:report,gallery:gallery.toDataURL().split(',')[1]};
 });
 assert.equal(report.cases.length,10);assert.ok(report.cases.every(c=>c.maxBodies===1));
 assert.deepEqual(errors,[]);
 await writeFile(new URL('poses-'+engine+'.png',out),Buffer.from(report.gallery,'base64'));
 await writeFile(new URL('report-'+engine+'.json',out),JSON.stringify(report.cases,null,2));
 console.log('PASS',engine,'seven bosses, both alternate phases, one body per rendered frame, sword-only echoes',JSON.stringify(report.cases));
}finally{await browser.close();}
