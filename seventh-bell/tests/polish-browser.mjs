import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {launchBrowser,engine} from './browser-engine.mjs';
import {newProfile,SAVE_KEY} from '../src/data.js';
const base=process.env.BASE_URL||'http://127.0.0.1:4199/',out=new URL('../test-results/polish/',import.meta.url);
await mkdir(out,{recursive:true});const b=await launchBrowser(),errors=[],report=[];
try{
 for(const [width,height]of [[1280,720],[1024,768],[844,390],[390,844],[375,812],[320,568]]){
  const touch=width!==1280,c=await b.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch}),p=await c.newPage();
  p.on('pageerror',e=>errors.push(e.stack));const seed=newProfile();seed.started=true;seed.flags.letter=true;seed.tutorial.state='done';seed.story.scenes=['homecoming','arrival-1'];seed.talents=['bellPulse','blackChain'];
  await p.addInitScript(({seed,key})=>localStorage.setItem(key,JSON.stringify(seed)),{seed,key:SAVE_KEY});
  await p.goto(base+'?test=1');await p.waitForFunction(()=>window.__seventh,null,{timeout:120000});await p.click('#begin');
  await p.evaluate(()=>{window.__seventh.game.world.enemies=[];window.__seventh.game.world.minibosses=[];window.__seventh.updateUI();});
  if(touch){
   const layout=await p.evaluate(()=>{const buttons=[...document.querySelectorAll('#mobile-controls button')].filter(e=>!e.hidden&&e.offsetWidth),bounds=buttons.map(e=>({id:e.dataset.press||e.dataset.hold||e.id,r:e.getBoundingClientRect()})),overlaps=[];
    for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){const a=bounds[i],b=bounds[j];if(Math.min(a.r.right,b.r.right)>Math.max(a.r.left,b.r.left)+1&&Math.min(a.r.bottom,b.r.bottom)>Math.max(a.r.top,b.r.top)+1)overlaps.push([a.id,b.id]);}
    return{overlaps,inside:bounds.every(({r})=>r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight),targets:bounds.every(({r})=>r.width>=44&&r.height>=44),overflow:document.documentElement.scrollWidth>innerWidth};
   });assert.deepEqual(layout,{overlaps:[],inside:true,targets:true,overflow:false},width+' touch layout');
   await p.locator('[data-press="jump"]').tap();await p.waitForTimeout(170);assert.ok(await p.evaluate(()=>!window.__seventh.game.p.grounded));
   await p.waitForTimeout(350);await p.locator('[data-press="attack"]').tap();await p.waitForTimeout(50);assert.equal(await p.evaluate(()=>window.__seventh.game.p.action?.kind),'light1');
  }else{
   const motion=await p.evaluate(async()=>{const g=window.__seventh.game,r=window.__seventh.render;g.resetPlayer({x:190,y:302});r.snap();const start=r.y,ys=[],py=[];window.jumpProbe=setInterval(()=>{ys.push(r.y);py.push(g.p.y);},10);window.jumpReport={start,ys,py};});
   await p.keyboard.down('Space');await p.waitForFunction(()=>window.__seventh.game.p.vy< -100);await p.waitForTimeout(220);await p.keyboard.up('Space');await p.waitForTimeout(500);
   const jump=await p.evaluate(()=>{clearInterval(window.jumpProbe);const v=window.jumpReport;return{min:Math.min(...v.py),travel:Math.max(...v.ys)-Math.min(...v.ys)};});assert.ok(jump.min<270,JSON.stringify(jump));assert.ok(jump.travel<4,'small jump pulls the entire world upward');
  }
  await p.waitForTimeout(650);const resources=await p.evaluate(()=>{const g=window.__seventh.game;return[g.p.hp,g.profile.marks,g.profile.flasks];});
  await p.locator('#map-button').click();await p.locator('#map').waitFor();assert.equal(await p.locator('#map').getAttribute('width'),'960');assert.ok(await p.locator('.map-regions').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=10));
  await p.screenshot({path:new URL('map-'+engine+'-'+width+'.png',out).pathname});
  if(!touch){for(let i=0;i<12;i++){await p.keyboard.press('Tab');assert.ok(await p.evaluate(()=>!!document.activeElement.closest('#modal')));}}
  await p.locator('#modal .close').click();assert.deepEqual(await p.evaluate(()=>{const g=window.__seventh.game;return[g.p.hp,g.profile.marks,g.profile.flasks];}),resources);
  await p.locator('#journal-button').click();assert.ok(!(await p.locator('#modal').innerText()).includes('미래를 빛으로'));await p.screenshot({path:new URL('journal-'+engine+'-'+width+'.png',out).pathname});await p.locator('#modal .close').click();await p.waitForTimeout(100);
  await p.screenshot({path:new URL('hud-'+engine+'-'+width+'.png',out).pathname});
  if(!touch){
   const bounds=await p.evaluate(async()=>{const query=new URL(document.querySelector('script[type=module]').src).search,{terrainArt}=await import('./src/terrain-art.js'+query);let cells=0;
    for(const [x,skin]of [[100,0],[7000,1],[14000,2],[20000,3],[28000,4],[33000,5],[38000,6]])for(const h of [13,18,87]){
     const q={x,y:302,w:91,h,skin},can=document.createElement('canvas');can.width=95;can.height=h+4;const c=can.getContext('2d');c.translate(-x+2,-300);terrainArt({c,x:x-2,y:300,width:95,height:h+4},q);const data=c.getImageData(0,0,95,h+4).data;
     for(let y=0;y<h+4;y++)for(let px=0;px<95;px++){const inside=px>=2&&px<93&&y>=2&&y<h+2;if(data[(y*95+px)*4+3]!== (inside?255:0))throw Error('Terrain differs from collider '+skin+':'+h);}
     cells++;
    }return cells;});assert.equal(bounds,21);
   await p.locator('#menu-button').click();await p.getByRole('button',{name:'소리 끄기',exact:true}).click();await p.waitForTimeout(150);assert.ok(await p.evaluate(()=>window.__seventh.audio.master.gain.value<.02));await p.getByRole('button',{name:'소리 켜기',exact:true}).click();await p.waitForTimeout(150);assert.ok(await p.evaluate(()=>window.__seventh.audio.master.gain.value>.7));await p.locator('#resume').click();
  }
  assert.equal(await p.evaluate(()=>window.__seventh.runtime.state.failed),false);report.push({width,height,touch,controls:true,map:true,journal:true});await c.close();
 }
 const review=await b.newPage({viewport:{width:1280,height:900}});review.on('pageerror',e=>errors.push(e.stack));await review.goto(base+'review-polish/');await review.waitForFunction(()=>[...document.images].length===2&&[...document.images].every(i=>i.complete&&i.naturalWidth>0));await review.selectOption('#scene','region-5');await review.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));await review.click('#mode');assert.ok(await review.locator('#images').evaluate(e=>e.classList.contains('overlay')));await review.click('#both');await review.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.currentTime>.1),null,{timeout:30000});await review.screenshot({path:new URL('review-'+engine+'.png',out).pathname});await review.close();
 assert.deepEqual(errors,[]);await writeFile(new URL('polish-'+engine+'.json',out),JSON.stringify(report,null,2));console.log('PASS',engine,'six screen sizes, actual jump/attack inputs, large non-overlapping touch targets, spoiler-safe map/journal, exact terrain edges, native mute and modal keyboard focus');
}finally{await b.close();}
