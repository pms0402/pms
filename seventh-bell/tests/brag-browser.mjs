import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {launchBrowser,engine} from './browser-engine.mjs';
import {newProfile,SAVE_KEY} from '../src/data.js';
import {BOSS_DEFS} from '../src/bosses.js';

const base=process.env.BASE_URL||'http://127.0.0.1:4191/',out=new URL('../test-results/brag/',import.meta.url);
await mkdir(out,{recursive:true});const browser=await launchBrowser(),errors=[];
function seed(){const p=newProfile();p.started=true;p.flags.letter=true;p.flags.edran='freed';p.flags.marie='freed';p.flags.echo=true;p.flags.voice=true;p.tutorial.state='done';p.story.scenes=['homecoming','arrival-1','parley-edran','arrival-2','parley-marie','arrival-3','parley-brag'];p.position={x:BOSS_DEFS.brag.x-110,y:302};p.checkpoint='anvil';return p;}
async function open(context){
 const p=await context.newPage();p.on('pageerror',e=>errors.push(e.stack));
 await p.route('**/tests/brag-driver.mjs*',async r=>r.fulfill({contentType:'text/javascript',body:await readFile(new URL('brag-driver.mjs',import.meta.url),'utf8')}));
 await p.addInitScript(({key,profile})=>localStorage.setItem(key,JSON.stringify(profile)),{key:SAVE_KEY,profile:seed()});await p.goto(base+'?test=1');
 await p.waitForFunction(()=>window.__seventh,null,{timeout:120000});await p.click('#begin');
 await p.evaluate(()=>{const g=window.__seventh.game;g.p.invulnerable=999;g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];});
 await p.waitForFunction(()=>window.__seventh.game.bossActive&&window.__seventh.game.world.boss.id==='brag');return p;
}
try{
 const context=await browser.newContext({viewport:{width:2080,height:840}}),page=await open(context);
 const x=await page.evaluate(()=>window.__seventh.game.p.x);await page.keyboard.down('ArrowRight');try{await page.waitForFunction(x=>window.__seventh.game.p.x>x+20,x,{timeout:10000});}finally{await page.keyboard.up('ArrowRight');}
 await page.keyboard.press('Space');await page.waitForFunction(()=>!window.__seventh.game.p.grounded);await page.keyboard.press('KeyJ');await page.waitForFunction(()=>!!window.__seventh.game.p.action);await page.screenshot({path:new URL(engine+'-native-input.png',out).pathname});
 const report=await page.evaluate(async()=>{
  const q=new URL(document.querySelector('script[type=module]').src).search,{BRAG_CASES,prepareBrag,stepBrag,bragPoseRecord,bragRecorder}=await import('./tests/brag-driver.mjs'+q),{beginNativeBoss}=await import('./src/boss-runtime.js'+q),{BOSS_DEFS}=await import('./src/bosses.js'+q),{drawBoss,drawCell,sprite,SHEETS,artStats}=await import('./src/art.js'+q),{bragAnchors}=await import('./src/brag-animation.js'+q),{bragMatte}=await import('./src/brag-matte.js'+q);
  const{game:g,render:r,close}=window.__seventh;close();const cases=[],times=[],bodyCanvas=document.createElement('canvas');bodyCanvas.width=bodyCanvas.height=192;const pc=bodyCanvas.getContext('2d',{willReadFrequently:true});pc.imageSmoothingEnabled=false;pc.pixelStyle=true;
  let calls=[];const probe=pc.drawImage.bind(pc);pc.drawImage=(...args)=>{calls.push({image:args[0],args:args.slice(1),matrix:pc.getTransform()});return probe(...args);};
  let bodyImage=null,bodyDraws=0;const paint=r.c.drawImage.bind(r.c);r.c.drawImage=(...args)=>{if(args[0]===bodyImage)bodyDraws++;return paint(...args);};
  try{
   for(const scenario of BRAG_CASES){
    const e=prepareBrag(g,scenario);if(scenario.pattern)beginNativeBoss(g,e,scenario.pattern);const rec=bragRecorder(g,e),roles=new Set(),drawings=new Set();let frames=0;
    for(let tick=0;tick<5*Math.ceil(scenario.seconds*24);tick++){
     stepBrag(g,e,scenario,tick);rec.sample();const p=bragPoseRecord(e);
     if(!p||p.size!==192||p.root!==96||p.foot!==180)throw Error('Unstable native body root/sole '+scenario.id+' '+JSON.stringify(p));
     if(!['brag-forged','brag-overheated','brag-reactions','brag-stride'].includes(p.sheet))throw Error('Old body sheet remains '+scenario.id+' '+p.sheet);
     if(['brag-forged','brag-overheated'].includes(p.sheet)&&p.row===4&&p.col===3)throw Error('Clipped source fist selected');
     const anchors=bragAnchors(e);if(![anchors.hammer,anchors.hand,anchors.chest].flatMap(v=>[v.x,v.y]).every(Number.isFinite))throw Error('Invalid body landmark');
     roles.add(p.role);drawings.add(p.sheet+':'+p.row+':'+p.col);
     if(tick%6===0){
      pc.clearRect(0,0,192,192);calls=[];drawBoss(pc,{...e,x:96,y:180,hit:0,teleportFade:0});if(calls.length!==1)throw Error('Expected one full body, got '+calls.length+' '+scenario.id);
      const call=calls[0],m=call.matrix;if(call.args.length!==2||!call.args.every(Number.isInteger)||Math.abs(m.a)!==1||m.d!==1||m.b||m.c||![m.e,m.f].every(Number.isInteger))throw Error('Fractional body scaling '+scenario.id);
      bodyImage=call.image;bodyDraws=0;g.paused=true;r.snap();const start=performance.now();r.render(0);times.push(performance.now()-start);
      if(!r.c.pixelStyle)throw Error('Brag encounter lost shared pixel style');if(bodyDraws!==1)throw Error('Live frame painted '+bodyDraws+' bodies '+scenario.id);frames++;
     }
    }
    rec.close();if(scenario.pattern&&!scenario.coolant&&!scenario.naturalFollowup){if(drawings.size<(scenario.pattern==='anvilStrike'?16:7))throw Error('Incomplete actual drawn sequence '+scenario.id);for(const role of['prepare','accelerate','strike','inertia','recover'])if(!roles.has(role))throw Error('Missing body motion stage '+scenario.id+' '+role);}
    if(scenario.id.startsWith('walk')&&[...drawings].filter(d=>d.startsWith('brag-stride:')).length!==24)throw Error('Walking omitted source poses '+scenario.id);
    if(scenario.coolant&&!g.bragFixtureActions.some(a=>a.ok&&a.nearest==='arena-coolant'))throw Error('Actual cooling-valve interaction failed');
    cases.push({id:scenario.id,drawings:drawings.size,roles:[...roles],frames,births:rec.births,fixtureActions:g.bragFixtureActions});
   }
  }finally{r.c.drawImage=paint;}
  g.paused=true;const cells=[],raw=document.createElement('canvas');raw.width=raw.height=192;const rc=raw.getContext('2d',{willReadFrequently:true});rc.imageSmoothingEnabled=false;
  for(const id of['brag-forged','brag-overheated','brag-reactions','brag-stride']){
   const[cols,rows]=SHEETS[id];if(cols!==(id==='brag-forged'||id==='brag-overheated'?8:6))throw Error('Incomplete atlas '+id);
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    rc.clearRect(0,0,192,192);drawCell(rc,id,col,row,0,0);const data=rc.getImageData(0,0,192,192).data,s=sprite(id,col,row),b=s.opaqueBounds;let ink=0,digest=2166136261;
    for(let i=0;i<data.length;i+=4){if(data[i+3]!==0&&data[i+3]!==255)throw Error('Soft alpha '+id+':'+row+':'+col);if(!data[i+3])continue;ink++;if(bragMatte(data[i],data[i+1],data[i+2]))throw Error('Export fringe '+id+':'+row+':'+col);for(let n=0;n<4;n++)digest=Math.imul(digest^data[i+n],16777619)>>>0;}
    if(!ink||b.x<1||b.y<1||b.x+b.w>=192||b.y+b.h>=192)throw Error('Empty/clipped compiled cell '+id+':'+row+':'+col);
    cells.push({id,row,col,bounds:b,ink,digest,rejectedSource:['brag-forged','brag-overheated'].includes(id)&&row===4&&col===3});
   }
  }
  const strideHashes=new Set(cells.filter(c=>c.id==='brag-stride').map(c=>c.digest));if(strideHashes.size!==24)throw Error('Stride source repeated pixels '+strideHashes.size);
  const current=g.world.boss;Object.assign(current,{phase:2,state:'idle',pattern:null,vx:0,stagger:0,hit:0,t:0});g.resetPlayer({x:current.x-135,y:302});r.snap();r.x=BOSS_DEFS.brag.left-40;r.y=0;r.render(0);window.__seventh.updateUI();times.sort((a,b)=>a-b);
  return{cases,cells,strideUnique:strideHashes.size,p95:times[Math.floor(times.length*.95)],runtime:window.__seventh.runtime.state.failed,art:artStats()};
 });
 assert.equal(report.cases.length,15);assert.equal(report.cells.length,176);assert.equal(report.runtime,false);assert.ok(report.p95<50,'native render p95');assert.equal(report.art.memory.runtimeBuilds,0);await page.screenshot({path:new URL(engine+'-phase2.png',out).pathname});
 const mobile=await browser.newContext({viewport:{width:1024,height:768},deviceScaleFactor:2,isMobile:true,hasTouch:true}),touch=await open(mobile);await touch.waitForFunction(()=>window.__seventh.game.p.grounded);await touch.locator('[data-press="attack"]').tap();await touch.waitForFunction(()=>!!window.__seventh.game.p.action);
 const grid=await touch.evaluate(()=>{const c=document.querySelector('#world'),b=c.getBoundingClientRect();return{scaleX:b.width*devicePixelRatio/c.width,scaleY:b.height*devicePixelRatio/c.height,smoothing:c.getContext('2d').imageSmoothingEnabled,style:c.getContext('2d').pixelStyle};});
 assert.ok(Number.isInteger(grid.scaleX)&&grid.scaleX>=1);assert.equal(grid.scaleX,grid.scaleY);assert.equal(grid.smoothing,false);assert.equal(grid.style,true);await touch.screenshot({path:new URL(engine+'-ipad-touch.png',out).pathname});await mobile.close();
 assert.deepEqual(errors,[]);await writeFile(new URL(engine+'.json',out),JSON.stringify({report,grid,fixture:{invulnerable:true,nonbossEnemiesRemoved:true,normalVictoryClaimed:false}},null,2));console.log('PASS',engine,'15 native Brag scenes, 176 prepared cells, one body per render, 24 unique stride poses, fixed roots, native keyboard/touch and integer device pixels',JSON.stringify({p95:report.p95,cases:report.cases.length,cells:report.cells.length,grid}));
}finally{await browser.close();}
