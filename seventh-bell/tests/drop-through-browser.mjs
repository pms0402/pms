import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {newProfile,SAVE_KEY} from '../src/data.js';
import {engine,launchBrowser} from './browser-engine.mjs';

const base=process.env.BASE_URL||'http://127.0.0.1:4191/',out=new URL('../test-results/drop-through/',import.meta.url),errors=[],report=[];
await mkdir(out,{recursive:true});const browser=await launchBrowser();
async function boot(touch=false){
 const context=await browser.newContext({viewport:touch?{width:1024,height:768}:{width:1440,height:900},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1}),p=await context.newPage();p.on('pageerror',e=>errors.push(e.stack));
 const seed=newProfile();Object.assign(seed,{started:true,position:{x:145,y:302}});seed.tutorial.state='done';seed.flags.letter=true;seed.story.scenes=['homecoming','arrival-1'];
 await p.addInitScript(({seed,key})=>localStorage.setItem(key,JSON.stringify(seed)),{seed,key:SAVE_KEY});
 await p.goto(base+'?test=1');await p.waitForFunction(()=>window.__seventh,null,{timeout:120000});await p.locator('#begin').click();
 await p.evaluate(()=>{const g=window.__seventh.game;g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.world.gates=[];g.world.movers=[];g.world.lift.x=-9999;g.bossActive=false;g.resetPlayer({x:615,y:246});g.p.invulnerable=999;});
 return{context,p};
}
async function reset(p,y=246){await p.evaluate(y=>{const{game:g,input,render:r}=window.__seventh;for(const key of Object.keys(input))input[key]=false;g.resetPlayer({x:615,y});g.p.invulnerable=999;g.paused=false;r.snap();r.render(0);},y);assert.equal(await p.evaluate(()=>window.__seventh.game.p.grounded),true);}
async function landed(p,y){await p.waitForFunction(y=>{const p=window.__seventh.game.p;return p.grounded&&p.y===y;},y,{timeout:7000});}
async function holdButton(p,selector){const box=await p.locator(selector).boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();return box;}
async function layout(p,viewport){await p.setViewportSize(viewport);await p.waitForTimeout(70);const r=await p.evaluate(()=>{const controls=[...document.querySelectorAll('#mobile-controls button:not([hidden])')].filter(b=>getComputedStyle(b).display!=='none'),boxes=controls.map(b=>b.getBoundingClientRect());return{overflow:document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight,inside:boxes.every(b=>b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight),overlap:boxes.some((a,i)=>boxes.some((b,j)=>j>i&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)),downLabel:document.querySelector('[data-hold="down"]').getAttribute('aria-label')};});assert.equal(r.overflow,false);assert.equal(r.inside,true);assert.equal(r.overlap,false);assert.match(r.downLabel,/발판에서 내려가기/);return{viewport,...r};}
try{
 const{context,p}=await boot();
 for(const key of ['ArrowDown','s']){
  await reset(p);await p.keyboard.down(key);await p.keyboard.down('Space');await p.waitForFunction(()=>window.__seventh.game.p.y>254);assert.ok(await p.evaluate(()=>window.__seventh.game.p.vy>=0),'drop begins by falling');await landed(p,302);
  await p.waitForTimeout(700);await p.keyboard.down('Space');await p.waitForTimeout(302);assert.equal(await p.evaluate(()=>window.__seventh.game.p.y),302,'holding and repeating jump does not fall repeatedly');await p.keyboard.up('Space');await p.keyboard.up(key);report.push({mode:key,landed:302,repeatIgnored:true});
 }
 await reset(p);await p.keyboard.down('ArrowDown');await p.waitForTimeout(302);assert.equal(await p.evaluate(()=>window.__seventh.game.p.y),246,'down alone does not drop');await p.keyboard.up('ArrowDown');
 await reset(p);await p.keyboard.down('Space');await p.waitForFunction(()=>window.__seventh.game.p.vy< -180);assert.ok(await p.evaluate(()=>window.__seventh.game.p.y<246),'plain Space remains an upward jump');await p.keyboard.up('Space');
 await reset(p,302);await p.keyboard.down('ArrowDown');await p.keyboard.down('Space');await p.waitForFunction(()=>window.__seventh.game.p.vy< -180);assert.ok(await p.evaluate(()=>window.__seventh.game.p.y<302),'solid floor cannot be dropped through');await p.keyboard.up('Space');await p.keyboard.up('ArrowDown');
 await reset(p);await p.keyboard.down('Space');await p.waitForFunction(()=>!window.__seventh.game.p.grounded);await p.keyboard.up('Space');await p.keyboard.down('ArrowDown');await p.keyboard.press('j');assert.equal(await p.evaluate(()=>window.__seventh.game.p.action?.kind),'plunge','down + attack keeps its existing airborne move');await p.keyboard.up('ArrowDown');
 await p.screenshot({path:new URL(engine+'-keyboard.png',out).pathname});await context.close();
 const mobile=await boot(true),m=mobile.p,layouts=[];
 for(const viewport of [{width:1024,height:768},{width:768,height:1024},{width:390,height:844},{width:320,height:700},{width:844,height:390}])layouts.push(await layout(m,viewport));
 await m.setViewportSize({width:1024,height:768});await reset(m);
 if(engine==='chromium'){
  const cd=await mobile.context.newCDPSession(m),down=await m.locator('[data-hold="down"]').boundingBox(),jump=await m.locator('[data-press="jump"]').boundingBox(),points=[{x:down.x+down.width/2,y:down.y+down.height/2,id:1,radiusX:2,radiusY:2},{x:jump.x+jump.width/2,y:jump.y+jump.height/2,id:2,radiusX:2,radiusY:2}];
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points[0]]});assert.equal(await m.evaluate(()=>window.__seventh.input.down),true);await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});await m.waitForFunction(()=>window.__seventh.game.p.y>254);await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[points[0]]});await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cd.detach();report.push({mode:'native two-finger touch'});
 }else{
  // Playwright's WebKit API exposes taps, not held multitouch. Exercise the
  // same down button's real pointer hold together with a native touch jump.
  await holdButton(m,'[data-hold="down"]');assert.equal(await m.evaluate(()=>window.__seventh.input.down),true);await m.locator('[data-press="jump"]').tap();await m.waitForFunction(()=>window.__seventh.game.p.y>254);await m.mouse.up();report.push({mode:'pointer-held down + native touch jump'});
 }
 await landed(m,302);assert.equal(await m.evaluate(()=>window.__seventh.input.down),false);assert.equal(await m.evaluate(()=>window.__seventh.input.jump),false);
 await reset(m);await holdButton(m,'[data-hold="down"]');assert.equal(await m.evaluate(()=>window.__seventh.input.down),true);await m.evaluate(()=>window.dispatchEvent(new Event('blur')));assert.equal(await m.evaluate(()=>window.__seventh.input.down),false,'focus loss clears held down');await m.mouse.up();
 await m.locator('#help-button').tap();assert.match(await m.locator('#modal').textContent(),/얇은 발판에서 내려가기/);assert.match(await m.locator('#modal').textContent(),/▼를 누른 채 도약/);await m.locator('#modal .close').tap();
 assert.equal(await m.evaluate(()=>window.__seventh.runtime.state.failed),false);await m.screenshot({path:new URL(engine+'-touch.png',out).pathname});report.push({mobileLanding:302,layouts});await mobile.context.close();assert.deepEqual(errors,[]);
 await writeFile(new URL(engine+'.json',out),JSON.stringify(report,null,2));console.log('PASS',engine,'Down/S + Space, held-repeat protection, real rampart-platform descent, ordinary jump and solid floor, airborne plunge, touch down button and five responsive layouts');
}finally{await browser.close();}
