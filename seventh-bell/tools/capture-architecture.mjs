import {mkdir,writeFile} from 'node:fs/promises';
import {launchBrowser} from '../tests/browser-engine.mjs';

export const ARCHITECTURE_SCENES=[
 {id:'harbor-door',name:'항구 · 선착장 출입문',chapter:6,x:30980,y:302,left:30560,top:0},
 {id:'archive-shelf',name:'서고 · 상층 책장',chapter:4,x:20040,y:302,left:19640,top:0},
 {id:'archive-lower',name:'서고 · 낮은 서가',chapter:4,x:20350,y:430,left:19950,top:140},
 {id:'foundry-gate',name:'제철도시 · 정비대와 봉쇄문',chapter:3,x:14100,y:302,left:13740,top:0},
 {id:'dock-cargo',name:'항구 · 화물 적치장',chapter:6,x:33050,y:302,left:32650,top:0},
 {id:'tower-door',name:'종탑 · 귀환문과 승강장',chapter:7,x:36555,y:302,left:36180,top:0},
 {id:'mine-support',name:'폐광 · 목재 지지대',chapter:2,x:45510,y:434,left:45110,top:134},
 {id:'cliff-post',name:'절벽길 · 다리와 계류 기둥',chapter:5,x:51300,y:482,left:50900,top:180}
];
const base=process.env.BASE_URL||'http://127.0.0.1:4191/',label=process.env.REVIEW_LABEL||'after';
const out=new URL('../review-architecture/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await launchBrowser(),errors=[],report=[];
try{
 const page=await browser.newPage({viewport:{width:1600,height:900}});page.on('pageerror',e=>errors.push(e.stack));
 await page.goto(base+'?test=1');await page.waitForFunction(()=>window.__seventh,null,{timeout:120000});
 for(const scene of ARCHITECTURE_SCENES){
  const result=await page.evaluate(async s=>{
   const query=new URL(document.querySelector('script[type=module]').src).search,{Game}=await import('./src/game.js'+query),{BOSS_ORDER,BOSS_DEFS}=await import('./src/bosses.js'+query);
   const{game:g,render:r,close}=window.__seventh;close();Object.assign(g,new Game());g.storage=null;g.event=()=>{};g.start();g.profile.started=true;g.profile.tutorial.state='done';g.profile.flags.letter=true;
   for(const id of BOSS_ORDER)if(BOSS_DEFS[id].chapter<s.chapter)g.profile.flags[id]='freed';
   for(const key of ['echo','voice','forge','memory','sister','tide','resonance'])g.profile.flags[key]=true;
   for(const key of Object.keys(g.profile.routes))g.profile.routes[key]=true;
   // Ordinary enemies stay in the scene so their materials can be compared.
   // The scene is paused; this is a visual fixture rather than a battle clear.
   g.world.minibosses=[];g.world.traps=[];g.bossActive=false;g.clock=2;
   g.resetPlayer({x:s.x,y:s.y});g.p.invulnerable=999;g.paused=true;r.canvas.width=800;r.canvas.height=450;r.snap();r.x=s.left;r.y=s.top;r.render(0);
   return{image:r.canvas.toDataURL('image/png'),camera:{x:r.x,y:r.y,w:r.width,h:r.height},player:{x:g.p.x,y:g.p.y},props:g.world.scenery.filter(o=>o.x>=s.left&&o.x<=s.left+800).map(o=>({type:o.type,x:o.x,y:o.y,s:o.s})),objects:g.world.objects.filter(o=>o.x>=s.left&&o.x<=s.left+800).map(o=>({id:o.id,x:o.x,y:o.y,type:o.type}))};
  },scene);
  await writeFile(new URL(label+'-'+scene.id+'.png',out),Buffer.from(result.image.split(',')[1],'base64'));delete result.image;report.push({...scene,...result});
 }
 if(errors.length)throw Error(errors.join('\n'));await writeFile(new URL(label+'-report.json',out),JSON.stringify({baseline:'a748923 (0.24.0)',fixture:{canvas:[800,450],clock:2,ordinaryEnemiesRetained:true,minibossesAndTrapsRemoved:true,paused:true},scenes:report},null,2));console.log('PASS captured',label,report.length,'architecture material scenes');
}finally{await browser.close();}
