import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {launchBrowser,engine} from './browser-engine.mjs';

const base=process.env.BASE_URL||'http://127.0.0.1:4191/',out=new URL('../test-results/actors/',import.meta.url);
await mkdir(out,{recursive:true});const browser=await launchBrowser(),errors=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>errors.push(e.stack));
 await page.goto(base+'?test=1');await page.waitForFunction(()=>window.__seventh,null,{timeout:120000});
 const result=await page.evaluate(async()=>{
  const query=new URL(document.querySelector('script[type=module]').src).search;
  const{sprite,drawPose,drawHero,artStats}=await import('./src/art.js'+query),{patrolPose}=await import('./src/patrol-animation.js'+query),{heroAirPose}=await import('./src/hero-air.js'+query),{ACTOR_RIG}=await import('./src/actor-registration.js'+query);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=192;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.pixelStyle=false;
  const sha=async data=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join('');
  const cells=[];
  for(const[id,rig]of Object.entries(ACTOR_RIG))for(let row=0;row<rig.rows;row++)for(let col=0;col<rig.cols;col++){
   const s=sprite(id,col,row),b=s.opaqueBounds;ctx.clearRect(0,0,192,192);ctx.drawImage(s.image,s.sx||0,s.sy||0,b.w,b.h,0,0,b.w,b.h);
   const data=ctx.getImageData(0,0,b.w,b.h).data,colors=new Set();let ink=0;
   for(let i=0;i<data.length;i+=4){if(data[i+3]!==0&&data[i+3]!==255)throw Error('Soft sprite edge '+id);if(data[i+3]){ink++;colors.add(data[i]+','+data[i+1]+','+data[i+2]);}}
   if(!ink||colors.size>(id.startsWith('hero-')?24:15))throw Error('Unexpected material ramp '+id+' '+colors.size);
   cells.push({id,row,col,colors:colors.size,ink,sha256:await sha(data)});
  }
  const calls=[],original=ctx.drawImage.bind(ctx);ctx.drawImage=(...args)=>{calls.push(args);return original(...args);};
  const poseHashes=[];
  for(let n=0;n<8;n++){
   const e={type:'patrol',state:'idle',vx:46,gaitPhase:n/8,t:0,hit:0,stagger:0,dead:false},pose=patrolPose(e);
   ctx.clearRect(0,0,192,192);drawPose(ctx,pose,80,150,1);if(ctx.pixelStyle!==false)throw Error('Actor style leaked into the world');
   poseHashes.push(await sha(ctx.getImageData(0,0,192,192).data));
  }
  if(new Set(poseHashes).size!==8)throw Error('Patrol walk has duplicate rendered poses');
  const {game:g,render:r,close}=window.__seventh;close();const hero=[];
  for(let row=0;row<4;row++)for(let col=0;col<6;col++){
   const p={...g.p,dead:false,hurt:row===3?.32*(1-(col+.1)/6):0,land:row===2?.12*(1-(col+.1)/6):0,grounded:row>=2,action:null,vy:row===0?-390+(col+.1)/6*390:(col+.1)/6*350,x:80,y:150,dir:1};
   ctx.clearRect(0,0,192,192);drawHero(ctx,p,0);if(ctx.pixelStyle!==false)throw Error('Hero style leaked into scenery');const pose=heroAirPose(p);hero.push({row:pose.row,col:pose.col});
  }
  if(calls.some(a=>a.length!==3||!Number.isInteger(a[1])||!Number.isInteger(a[2])))throw Error('Non-native actor blit');
  const times=[];for(let n=0;n<120;n++){const start=performance.now();r.render(0);times.push(performance.now()-start);}times.sort((a,b)=>a-b);
  const stats=artStats();if(stats.memory.runtimeBuilds!==0)throw Error('Source sprites built during play');
  return{cells,walkPoses:8,heroPoses:hero.length,nativeBlits:calls.length,p95:times[Math.floor(times.length*.95)],pixelCache:stats.pixelStyle,memory:stats.memory};
 });
 assert.equal(result.cells.length,120);assert.equal(result.walkPoses,8);assert.equal(result.heroPoses,24);assert.deepEqual(errors,[]);
 await writeFile(new URL(engine+'.json',out),JSON.stringify(result,null,2));console.log('PASS',engine,'120 prepared cells, 8 deliberate native patrol walk poses, 24 hero air/landing/hurt poses, fixed colour ramps and isolated actor raster',JSON.stringify({p95:result.p95}));
}finally{await browser.close();}
