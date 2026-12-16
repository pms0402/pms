import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {launchBrowser,engine} from './browser-engine.mjs';
const base=process.env.BASE_URL||'http://127.0.0.1:4191/',out=new URL('../test-results/brag-presentation/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await launchBrowser(),errors=[];
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'?test=1');await p.waitForFunction(()=>window.__seventh,null,{timeout:120000});
 const result=await p.evaluate(async()=>{
  const query=new URL(document.querySelector('script[type=module]').src).search,{bragProjectile,bragFieldEffect}=await import('./src/brag-renderer.js'+query),c=document.createElement('canvas');c.width=c.height=256;const context=c.getContext('2d',{willReadFrequently:true});context.imageSmoothingEnabled=false;context.pixelStyle=true;
  const projectiles=[];
  for(const[kind,radius]of[['ironWeight',7],['metalShard',4]]){context.clearRect(0,0,256,256);const q=Object.freeze({owner:'brag',kind,x:128,y:128,vx:-190,vy:0,radius,life:2}),copy={...q};if(!bragProjectile(context,q,{world:{bosses:[]}}))throw Error('missing specific projectile');const pixels=context.getImageData(0,0,256,256).data;let ink=0,maxDistance=0;
   for(let y=0;y<256;y++)for(let x=0;x<256;x++)if(pixels[(y*256+x)*4+3]){ink++;maxDistance=Math.max(maxDistance,Math.hypot(x+.5-q.x,y+.5-q.y));}
   if(ink<5||maxDistance>radius+1)throw Error('projectile art exceeds existing collision radius '+kind+' '+maxDistance);if(JSON.stringify(copy)!==JSON.stringify(q))throw Error('projectile mutated');projectiles.push({kind,radius,ink,maxDistance});
  }
  const fields=[];
  for(const[kind,w,h]of[['metal',84,11],['lava',150,47],['heat',106,74]])for(const age of[.4,1.2]){context.clearRect(0,0,256,256);const f=Object.freeze({owner:'brag',kind,x:40,y:80,w,h,age,warning:.75,duration:4,damage:31}),copy={...f};if(!bragFieldEffect({c:context,g:{clock:2}},f))throw Error('missing field');const pixels=context.getImageData(0,0,256,256).data;let ink=0;
   for(let y=0;y<256;y++)for(let x=0;x<256;x++)if(pixels[(y*256+x)*4+3]){ink++;if(x<f.x||x>=f.x+f.w||y<f.y||y>=f.y+f.h)throw Error('field exceeds its actual collision footprint '+kind);}
   if(!ink||JSON.stringify(copy)!==JSON.stringify(f))throw Error('empty or mutated field');fields.push({kind,age,ink});
  }
  context.clearRect(0,0,256,256);const moving={owner:'brag',kind:'heat',x:40.4,y:80.2,w:106,h:74,age:1.2,warning:.75,duration:4};bragFieldEffect({c:context,g:{clock:2}},moving);const movingPixels=context.getImageData(0,0,256,256).data;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++)if(movingPixels[(y*256+x)*4+3]&&(x<Math.ceil(moving.x)||x>=Math.floor(moving.x+moving.w)||y<Math.ceil(moving.y)||y>=Math.floor(moving.y+moving.h)))throw Error('fractional follow field draws a soft exterior fringe');
  return{projectiles,fields,fractionalFieldInside:true};
 });assert.equal(result.projectiles.length,2);assert.equal(result.fields.length,6);assert.deepEqual(errors,[]);await writeFile(new URL(engine+'.json',out),JSON.stringify(result,null,2));console.log('PASS',engine,'Brag projectile art fits both live radii and all warning/active field pixels stay inside real footprints',JSON.stringify(result.projectiles));
}finally{await browser.close();}
