import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {launchBrowser,engine} from './browser-engine.mjs';
import {newProfile,SAVE_KEY} from '../src/data.js';
import {BOSS_DEFS} from '../src/bosses.js';

const base=process.env.BASE_URL||'http://127.0.0.1:4191/',out=new URL('../test-results/marie/',import.meta.url);
await mkdir(out,{recursive:true});const browser=await launchBrowser(),errors=[];
function seed(){const p=newProfile();p.started=true;p.flags.letter=true;p.flags.edran='freed';p.flags.echo=true;p.tutorial.state='done';p.story.scenes=['homecoming','arrival-1','parley-edran','arrival-2','parley-marie'];p.position={x:BOSS_DEFS.marie.left+100,y:302};p.checkpoint='choir';return p;}
async function open(context){const p=await context.newPage();p.on('pageerror',e=>errors.push(e.stack));await p.route('**/tests/marie-driver.mjs*',async r=>r.fulfill({contentType:'text/javascript',body:await readFile(new URL('marie-driver.mjs',import.meta.url),'utf8')}));await p.addInitScript(({key,profile})=>localStorage.setItem(key,JSON.stringify(profile)),{key:SAVE_KEY,profile:seed()});await p.goto(base+'?test=1');await p.waitForFunction(()=>window.__seventh,null,{timeout:120000});await p.click('#begin');await p.evaluate(()=>{const g=window.__seventh.game;g.p.invulnerable=999;g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];});await p.waitForFunction(()=>window.__seventh.game.bossActive&&window.__seventh.game.world.boss.id==='marie');return p;}

try{
 const context=await browser.newContext({viewport:{width:1760,height:720}}),page=await open(context);
 const x=await page.evaluate(()=>window.__seventh.game.p.x);await page.keyboard.down('ArrowRight');try{await page.waitForFunction(x=>window.__seventh.game.p.x>x+20,x,{timeout:10000});}finally{await page.keyboard.up('ArrowRight');}
 await page.keyboard.press('Space');await page.waitForFunction(()=>!window.__seventh.game.p.grounded);await page.keyboard.press('KeyJ');await page.waitForFunction(()=>!!window.__seventh.game.p.action);await page.screenshot({path:new URL(engine+'-native-input.png',out).pathname});
 const report=await page.evaluate(async()=>{
  const q=new URL(document.querySelector('script[type=module]').src).search,{MARIE_CASES,prepareMarie,mariePoseRecord,marieRecorder}=await import('./tests/marie-driver.mjs'+q),{beginNativeBoss}=await import('./src/boss-runtime.js'+q),{BOSS_DEFS}=await import('./src/bosses.js'+q),{drawBoss,drawCell,sprite,SHEETS,artStats}=await import('./src/art.js'+q),{marieAnchors}=await import('./src/marie-animation.js'+q);
  const {game:g,render:r,close}=window.__seventh;close();const cases=[],times=[],bodyCanvas=document.createElement('canvas');bodyCanvas.width=bodyCanvas.height=192;const pc=bodyCanvas.getContext('2d',{willReadFrequently:true});pc.imageSmoothingEnabled=false;pc.pixelStyle=true;
  let probeCalls=[];const paintProbe=pc.drawImage.bind(pc);pc.drawImage=(...args)=>{probeCalls.push({image:args[0],args:args.slice(1),matrix:pc.getTransform()});return paintProbe(...args);};
  let bodyImage=null,drawn=0;const actualPaint=r.c.drawImage.bind(r.c);r.c.drawImage=(...args)=>{if(args[0]===bodyImage)drawn++;return actualPaint(...args);};
  try{
   for(const scenario of MARIE_CASES){
    const e=prepareMarie(g,scenario);if(scenario.pattern)beginNativeBoss(g,e,scenario.pattern);const recorder=marieRecorder(g,e),roles=new Set(),drawings=new Set();let frames=0;
    for(let tick=0;tick<Math.ceil(scenario.seconds*120);tick++){
     if(!scenario.naturalFollowup&&e.state==='idle')e.cooldown=1000;g.paused=false;g.update(1/120,{});recorder.sample();const pose=mariePoseRecord(e);
     if(!pose||pose.size!==192||pose.root!==96||pose.foot!==180)throw Error('Unstable Marie anatomy/pivot '+scenario.id+' '+JSON.stringify(pose));
     if(!['marie-rework','marie-awakened'].includes(pose.sheet))throw Error('Legacy body sheet remains '+scenario.id+' '+pose.sheet);
     const anchors=marieAnchors(e);if(![anchors.bell.x,anchors.bell.y,anchors.hand.x,anchors.hand.y].every(Number.isFinite))throw Error('Invalid cast anchor');
     roles.add(pose.role);drawings.add(pose.sheet+':'+pose.row+':'+pose.col);
     if(tick%6===0){
      pc.clearRect(0,0,192,192);probeCalls=[];drawBoss(pc,{...e,x:96,y:180,hit:0,teleportFade:0});if(probeCalls.length!==1)throw Error('Multiple drawn body layers '+scenario.id);
      const call=probeCalls[0],m=call.matrix;if(call.args.length!==2||!call.args.every(Number.isInteger)||Math.abs(m.a)!==1||m.d!==1||m.b||m.c||![m.e,m.f].every(Number.isInteger))throw Error('Fractional live body scaling '+scenario.id);
      bodyImage=call.image;drawn=0;g.paused=true;r.snap();const start=performance.now();r.render(0);times.push(performance.now()-start);if(!r.c.pixelStyle)throw Error('Marie lost shared pixel style');if(drawn!==1)throw Error('Expected one complete body per actual frame, got '+drawn+' '+scenario.id);frames++;
     }
    }
    recorder.close();if(scenario.pattern&&!scenario.naturalFollowup&&drawings.size<6)throw Error('Too few actual body drawings '+scenario.id);
    if(scenario.pattern&&!scenario.naturalFollowup)for(const role of['prepare','accelerate','strike','inertia','recover'])if(!roles.has(role))throw Error('Missing motion stage '+scenario.id+' '+role);
    if(scenario.pattern==='reversePeal'&&(!recorder.births[1]?.aliveAfterTick||recorder.births.length!==2))throw Error('Late return disappears in gate');
    cases.push({id:scenario.id,drawings:drawings.size,roles:[...roles],frames,births:recorder.births});
   }
  }finally{r.c.drawImage=actualPaint;}
  // Inspect every authored cell independently of which poses a controller uses.
  const cells=[],raw=document.createElement('canvas');raw.width=raw.height=192;const rc=raw.getContext('2d',{willReadFrequently:true});rc.imageSmoothingEnabled=false;
  for(const id of['marie-rework','marie-awakened']){
   if(SHEETS[id]?.[0]!==8||SHEETS[id]?.[1]!==8)throw Error('Incomplete Marie atlas');
   for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    rc.clearRect(0,0,192,192);drawCell(rc,id,col,row,0,0);const data=rc.getImageData(0,0,192,192).data,s=sprite(id,col,row),b=s.opaqueBounds;let ink=0;
    for(let i=0;i<data.length;i+=4){if(data[i+3]!==0&&data[i+3]!==255)throw Error('Soft sprite alpha '+id+':'+row+':'+col);if(!data[i+3])continue;ink++;if(data[i]>220&&data[i+1]<50&&data[i+2]<60||data[i]>220&&data[i+1]>200&&data[i+2]<45)throw Error('Export matte fringe '+id+':'+row+':'+col);}
    if(!ink||b.x<1||b.y<1||b.x+b.w>=192||b.y+b.h>=192)throw Error('Empty/clipped native sprite '+id+':'+row+':'+col);
    cells.push({id,row,col,bounds:b,ink});
   }
  }
  g.paused=true;const current=g.world.boss;current.phase=2;current.state='idle';current.pattern=null;current.vx=0;g.resetPlayer({x:current.x-150,y:302});r.snap();r.x=BOSS_DEFS.marie.left;r.y=0;r.render(0);window.__seventh.updateUI();times.sort((a,b)=>a-b);return{cases,cells,p95:times[Math.floor(times.length*.95)],runtime:window.__seventh.runtime.state.failed,art:artStats()};
 });
 assert.equal(report.cases.length,13);assert.equal(report.cells.length,128);assert.equal(report.runtime,false);assert.ok(report.p95<50,'Marie render p95');assert.equal(report.art.memory.runtimeBuilds,0);await page.screenshot({path:new URL(engine+'-phase2.png',out).pathname});
 const mobile=await browser.newContext({viewport:{width:1024,height:768},deviceScaleFactor:2,isMobile:true,hasTouch:true}),touch=await open(mobile);await touch.waitForFunction(()=>window.__seventh.game.p.grounded);await touch.locator('[data-press="attack"]').tap();await touch.waitForFunction(()=>!!window.__seventh.game.p.action);const grid=await touch.evaluate(()=>{const c=document.querySelector('#world'),b=c.getBoundingClientRect();return{scaleX:b.width*devicePixelRatio/c.width,scaleY:b.height*devicePixelRatio/c.height,smoothing:c.getContext('2d').imageSmoothingEnabled,style:c.getContext('2d').pixelStyle};});assert.ok(Number.isInteger(grid.scaleX)&&grid.scaleX>=1);assert.equal(grid.scaleX,grid.scaleY);assert.equal(grid.smoothing,false);assert.equal(grid.style,true);await touch.screenshot({path:new URL(engine+'-ipad-touch.png',out).pathname});await mobile.close();
 assert.deepEqual(errors,[]);await writeFile(new URL(engine+'.json',out),JSON.stringify({report,grid},null,2));console.log('PASS',engine,'all five Marie attacks in both phases, 128 authored cells, single native body, anchors, live keyboard/touch and integer device pixels',JSON.stringify({cases:report.cases.length,cells:report.cells.length,p95:report.p95,grid}));
}finally{await browser.close();}
