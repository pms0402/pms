import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {launchBrowser,engine} from './browser-engine.mjs';
import {newProfile,SAVE_KEY} from '../src/data.js';

const base=process.env.BASE_URL||'http://127.0.0.1:4191/',out=new URL('../test-results/architecture/',import.meta.url);
await mkdir(out,{recursive:true});const browser=await launchBrowser(),errors=[];
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>errors.push(e.stack));
 const seed=newProfile();seed.started=true;seed.tutorial.state='done';seed.flags.letter=true;seed.story.scenes=['homecoming','arrival-1'];
 await p.addInitScript(({seed,key})=>localStorage.setItem(key,JSON.stringify(seed)),{seed,key:SAVE_KEY});
 await p.goto(base+'?test=1');await p.waitForFunction(()=>window.__seventh,null,{timeout:120000});
 const result=await p.evaluate(async()=>{
  const q=new URL(document.querySelector('script[type=module]').src).search;
  const{SHEETS,sprite,paintSprite,artStats}=await import('./src/art.js'+q),{ARCHITECTURE_SHEETS,isArchitectureCell}=await import('./src/architecture-style.js'+q),{RAMPART_PALETTE}=await import('./src/pixel-style.js'+q);
  const palette=new Set(RAMPART_PALETTE.map(v=>parseInt(v.slice(1),16))),raw=document.createElement('canvas');raw.width=raw.height=256;
  const rc=raw.getContext('2d',{willReadFrequently:true});rc.imageSmoothingEnabled=false;const cells=[],floors={};let expectedCells=0;
  for(const id of ARCHITECTURE_SHEETS){
   const[cols,rows,size]=SHEETS[id];if(size!==256)throw Error('Architecture still prepared below enlarged prop resolution: '+id);
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const s=sprite(id,col,row),expected=isArchitectureCell(id,col,row);if(s.architecture!==expected)throw Error('Incorrect tile/prop material flag '+id+':'+col+':'+row);
    if(!expected){
     if(s.width!==128||s.height!==128)throw Error('Original floor raster resized: '+id+':'+col+':'+row);
     const b=s.opaqueBounds,fc=document.createElement('canvas');fc.width=b.w;fc.height=b.h;
     const f=fc.getContext('2d',{willReadFrequently:true});f.drawImage(s.image,s.sx||0,s.sy||0,b.w,b.h,0,0,b.w,b.h);
     const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',f.getImageData(0,0,b.w,b.h).data))].map(n=>n.toString(16).padStart(2,'0')).join('');
     floors[[id,col,row].join(':')]=[b.w,b.h,s.width,s.footPad,s.sourceAspect,b.x,b.y,hash];continue;
    }expectedCells++;
    const b=s.opaqueBounds;rc.clearRect(0,0,256,256);
    rc.drawImage(s.image,s.sx||0,s.sy||0,b.w,b.h,b.x,b.y,b.w,b.h);
    const data=rc.getImageData(0,0,256,256).data,colors=new Set();let ink=0;
    for(let i=0;i<data.length;i+=4){
     if(data[i+3]!==0&&data[i+3]!==255)throw Error('Soft prepared alpha '+id+':'+col+':'+row);
     if(!data[i+3])continue;ink++;const color=data[i]*65536+data[i+1]*256+data[i+2];colors.add(color);
     if(!palette.has(color))throw Error('Prepared architecture is outside shared materials '+id+':'+col+':'+row);
    }
    if(!ink)throw Error('Empty architecture cell '+id+':'+col+':'+row);
    cells.push({id,col,row,ink,colors:colors.size});
   }
  }
  // The ordinary canvas path also needs native 1:1 architecture output. Its
  // source crop and requested size are intentionally fractional here.
  const native=document.createElement('canvas');native.width=native.height=300;const c=native.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;c.pixelStyle=false;
  const calls=[],paint=c.drawImage.bind(c);c.drawImage=(...args)=>{calls.push({args:args.slice(1),matrix:c.getTransform()});paint(...args);};
  const nativeBlits=[];
  for(const[id,col,row]of[['journey-objects',2,2],['architecture-doors',0,2],['architecture-structures',0,0]]){
   calls.length=0;c.clearRect(0,0,300,300);
   const s=sprite(id,col,row),b=s.opaqueBounds;paintSprite(c,s,b.x,b.y,b.w,b.h,12.3,15.7,193.4,220.2);
   if(calls.length!==1||calls[0].args.length!==2||!calls[0].args.every(Number.isInteger))throw Error('Architecture is stretched at draw time: '+id);
   const m=calls[0].matrix;if(m.a!==1||m.d!==1||m.b||m.c||!Number.isInteger(m.e)||!Number.isInteger(m.f))throw Error('Architecture transform left the world pixel grid: '+id);
   const pixels=c.getImageData(0,0,300,300).data;for(let i=3;i<pixels.length;i+=4)if(pixels[i]!==0&&pixels[i]!==255)throw Error('Fractional projected edge creates soft alpha: '+id);
   nativeBlits.push({id,args:calls[0].args});
  }
  const{game:g,render:r,close}=window.__seventh;close();g.paused=true;g.world.minibosses=[];g.world.traps=[];g.resetPlayer({x:30980,y:302});r.snap();
  const times=[];for(let i=0;i<30;i++){const start=performance.now();r.render(0);if(i>5)times.push(performance.now()-start);}times.sort((a,b)=>a-b);
  return{cells,floors,expectedCells,families:ARCHITECTURE_SHEETS,nativeBlits,p95:times[Math.floor(times.length*.95)],runtime:window.__seventh.runtime.state.failed,art:artStats()};
 });
 assert.deepEqual(result.families.toSorted(),['objects','services','archive-objects','late-objects','journey-objects','architecture-doors','architecture-structures'].toSorted());
 const originalFloors=JSON.parse(await readFile(new URL('./fixtures/architecture-floors-0240.json',import.meta.url)));
 assert.deepEqual(result.floors,originalFloors.cells,'Decoded original floor pixels, size and anchor');
 assert.equal(result.cells.length,result.expectedCells);assert.equal(result.expectedCells,78);assert.equal(result.runtime,false);assert.equal(result.art.memory.runtimeBuilds,0);assert.ok(result.p95<50,'architecture render budget');assert.deepEqual(errors,[]);
 await p.screenshot({path:new URL(engine+'-harbor.png',out).pathname});await writeFile(new URL(engine+'.json',out),JSON.stringify(result,null,2));
 console.log('PASS',engine,result.cells.length,'prepared architecture cells, shared materials, hard alpha, native 1:1 ordinary-canvas blit, retained tile exclusions',JSON.stringify({p95:result.p95,nativeBlits:result.nativeBlits}));
}finally{await browser.close();}
