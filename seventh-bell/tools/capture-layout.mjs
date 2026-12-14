import {mkdir,writeFile} from 'node:fs/promises';
import {launchBrowser} from '../tests/browser-engine.mjs';
import {LAYOUT_SCENES} from './layout-scenes.mjs';
const base=process.env.BASE_URL||'http://127.0.0.1:4191/',label=process.env.REVIEW_LABEL||'after';
const out=new URL('../review-layout/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await launchBrowser(),errors=[],report=[];
try{
 const page=await browser.newPage({viewport:{width:1600,height:900}});page.on('pageerror',e=>errors.push(e.stack));
 await page.goto(base+'?test=1');await page.waitForFunction(()=>window.__seventh,null,{timeout:120000});
 for(const scene of LAYOUT_SCENES){
  const result=await page.evaluate(async s=>{
   const query=new URL(document.querySelector('script[type=module]').src).search,{Game}=await import('./src/game.js'+query),{BOSS_ORDER,BOSS_DEFS}=await import('./src/bosses.js'+query);
   const{game:g,render:r,close}=window.__seventh;close();Object.assign(g,new Game());g.storage=null;g.event=()=>{};g.start();g.profile.started=true;g.profile.tutorial.state='done';g.profile.flags.letter=true;
   for(const id of BOSS_ORDER)if(BOSS_DEFS[id].chapter<s.chapter)g.profile.flags[id]='freed';
   for(const key of ['echo','voice','forge','memory','sister','tide','resonance'])g.profile.flags[key]=true;
   if(s.unlocked)for(const key of Object.keys(g.profile.routes))g.profile.routes[key]=true;
   g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.bossActive=false;g.clock=2;
   g.resetPlayer({x:s.x,y:s.y});g.p.invulnerable=999;g.paused=true;r.canvas.width=800;r.canvas.height=450;r.snap();r.x=s.left;r.y=s.top;r.render(0);
   return{image:r.canvas.toDataURL('image/png'),camera:{x:r.x,y:r.y,w:r.width,h:r.height},player:{x:g.p.x,y:g.p.y},objects:g.world.objects.filter(o=>o.x>=s.left&&o.x<=s.left+800&&o.y>=s.top&&o.y<=s.top+450).map(o=>({id:o.id,type:o.type,x:o.x,y:o.y})),gates:g.world.gates.filter(o=>o.x>=s.left&&o.x<=s.left+800).map(o=>({id:o.id,x:o.x,y:o.y,w:o.w,h:o.h}))};
  },scene);
  await writeFile(new URL(label+'-'+scene.id+'.png',out),Buffer.from(result.image.split(',')[1],'base64'));delete result.image;report.push({...scene,...result});
 }
 if(errors.length)throw Error(errors.join('\n'));await writeFile(new URL(label+'-report.json',out),JSON.stringify({baseline:'80c50ae (0.23.0)',fixture:{nativeCanvas:[800,450],clock:2,nonbossEnemiesRemoved:true,trapsRemoved:true,pausedForStill:true},scenes:report},null,2));console.log('PASS captured',label,report.length,'actual map scenes');
}finally{await browser.close();}
