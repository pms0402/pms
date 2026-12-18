import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {launchBrowser} from '../tests/browser-engine.mjs';

const root=new URL('../review-actors/',import.meta.url),read=name=>readFile(new URL(name,root),'utf8').then(JSON.parse);
const before=await read('before-report.json'),after=await read('after-report.json');
assert.deepEqual(before.home.geometry,after.home.geometry);
for(const patch of before.patches)assert.equal(patch.imageSha256,after.patches.find(p=>p.id===patch.id).imageSha256,patch.id+' unchanged world pixels');
const comparisons=[];
for(const a of before.reports){
 const b=after.reports.find(v=>v.kind===a.kind);for(const key of ['fixture','stats','traceSha256','frameCount'])assert.deepEqual(a[key],b[key],a.kind+' '+key);
 const old=await read('before-'+a.kind+'-trace.json'),fresh=await read('after-'+a.kind+'-trace.json');assert.deepEqual(old.inputs,fresh.inputs);assert.deepEqual(old.trace,fresh.trace);
 const states=[...new Set(fresh.trace.map(v=>v.enemy?.state).filter(Boolean))];if(a.kind.startsWith('patrol'))for(const state of ['windup','attack','recover'])assert.ok(states.includes(state));
 comparisons.push({kind:a.kind,exact:true,ticks:old.trace.length,traceSha256:a.traceSha256,states,playerHit:old.trace.some(v=>v.player.hp<100)});
}
assert.equal(before.strips.find(v=>v.id==='crossbow').imageSha256,after.strips.find(v=>v.id==='crossbow').imageSha256,'unmodified crossbow');
await writeFile(new URL('comparison-report.json',root),JSON.stringify({baseline:before.baseline,version:'0.26.1',worldGeometryEqual:true,worldPatchPixelsEqual:before.patches.map(p=>p.id),unmodifiedCrossbowStripEqual:true,comparisons},null,2));
const browser=await launchBrowser(),errors=[],checks=[];
try{
 const p=await browser.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:4191/')+'review-actors/');
 for(const width of [1440,390,320]){
  await p.setViewportSize({width,height:900});const keys=await p.locator('#scene option').evaluateAll(options=>options.map(o=>o.value));
  for(const key of keys){
   await p.locator('#scene').selectOption(key);await p.waitForFunction(key=>document.querySelector('#scene').value===key&&[...document.querySelectorAll('.pair img,.pair video')].every(n=>n.src.includes(key)),key);
   if(key.startsWith('strip-')||key==='home')await p.locator('.pair img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
   else await p.locator('.pair video').evaluateAll(videos=>Promise.all(videos.map(v=>new Promise((resolve,reject)=>{if(v.readyState>=1)return resolve();v.onloadedmetadata=resolve;v.onerror=()=>reject(Error('video metadata'));}))));
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,width+' '+key);
   if(width===1440&&!key.startsWith('strip-')&&key!=='home'){
    await p.locator('.pair video').evaluateAll(videos=>Promise.all(videos.map(v=>{v.muted=true;v.playbackRate=8;return v.play();})));
    await p.waitForFunction(()=>[...document.querySelectorAll('.pair video')].every(v=>v.currentTime>.1));
    await p.locator('.pair video').evaluateAll(videos=>videos.forEach(v=>v.pause()));
   }
   checks.push({width,key});
  }
 }
 assert.deepEqual(errors,[]);await writeFile(new URL('gallery-check.json',root),JSON.stringify({checks,videoPairsPlayed:3,errors},null,2));
 console.log('PASS actor gameplay traces, unchanged world patches and crossbow, 3 played video pairs and responsive comparison gallery');
}finally{await browser.close();}
