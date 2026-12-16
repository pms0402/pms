import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {engine,launchBrowser} from '../tests/browser-engine.mjs';

// Uses the running server directly. Does not intercept requests or recapture art.
const directory=new URL('../review-brag/',import.meta.url);
const base=process.env.BASE_URL||'http://127.0.0.1:4191/';
const url=new URL('review-brag/',base.endsWith('/')?base:base+'/').href;
const fields=['id','phase','pattern','frames','seconds','events','births','balance','camera','inputs','fixture','hash'];
const report={checkedAt:new Date().toISOString(),engine,url,comparison:{},gallery:{viewports:[],media:[],links:[],pageErrors:[],failedRequests:[],httpErrors:[]},pass:false};
let browser;
try{
 const raw=await Promise.all(['before','after'].map(kind=>readFile(new URL(kind+'-report.json',directory),'utf8')));
 const [before,after]=raw.map(JSON.parse);
 report.comparison.reportSha256=Object.fromEntries(['before','after'].map((kind,i)=>[kind,createHash('sha256').update(raw[i]).digest('hex')]));
 report.comparison.fields=fields;
 report.comparison.cases=before.map(b=>{const a=after.find(c=>c.id===b.id);return{id:b.id,checks:Object.fromEntries(fields.map(k=>[k,equal(b[k],a?.[k])])),beforeHash:b.hash,afterHash:a?.hash};});
 assert.equal(before.length,15);
 assert.deepEqual(before.map(c=>c.id),after.map(c=>c.id));
 assert(report.comparison.cases.every(c=>Object.values(c.checks).every(Boolean)),'Capture gameplay records differ');
 report.comparison.allExact=true;
 browser=await launchBrowser();
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>report.gallery.pageErrors.push(e.message));
 page.on('requestfailed',r=>{if(!/ERR_ABORTED|cancelled/i.test(r.failure()?.errorText||''))report.gallery.failedRequests.push({url:r.url(),error:r.failure()?.errorText});});
 page.on('response',r=>{if(r.status()>=400)report.gallery.httpErrors.push({url:r.url(),status:r.status()});});
 assert.equal((await page.goto(url)).status(),200);
 await page.waitForSelector('#scene option',{state:'attached'});
 const ids=await page.locator('#scene option').evaluateAll(options=>options.map(o=>o.value));
 assert.deepEqual(ids,before.map(c=>c.id));
 for(const width of[1600,390,320]){
  await page.setViewportSize({width,height:1000});
  const viewport={width,scenes:[]};report.gallery.viewports.push(viewport);
  for(const id of ids){
   await page.selectOption('#scene',id);
   await page.waitForFunction(()=>['before','after'].every(kind=>document.getElementById(kind+'-video').readyState>=1));
   const state=await page.evaluate(async()=>{
    const images=[];
    for(const kind of['before','after'])for(const suffix of['image','poses',...(!document.getElementById('supplement').hidden?['extra']:[])]){
     const img=document.getElementById(kind+'-'+suffix);await img.decode();
     images.push({path:img.getAttribute('src'),size:[img.naturalWidth,img.naturalHeight],decoded:img.complete&&img.naturalWidth>0});
    }
    return{id:document.getElementById('scene').value,hash:location.hash,description:document.getElementById('description').textContent,documentWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,images};
   });
   viewport.scenes.push(state);assert.equal(state.id,id);assert.equal(state.hash,'#'+id);assert(state.description.length>0);assert(state.documentWidth<=width,`Overflow at ${width}px`);
   for(const image of state.images){assert(image.decoded);assert.deepEqual(image.size,image.path.endsWith('-poses.webp')?[2000,310]:[2080,840]);}
   if(width===1600){
    await page.locator('#play').click();
    await page.waitForFunction(()=>['before','after'].every(kind=>document.getElementById(kind+'-video').currentTime>.05));
    await page.evaluate(()=>{for(const kind of['before','after'])document.getElementById(kind+'-video').playbackRate=8;});
    await page.waitForFunction(()=>['before','after'].every(kind=>document.getElementById(kind+'-video').ended));
    const videos=await page.evaluate(()=>['before','after'].map(kind=>{const v=document.getElementById(kind+'-video');return{kind,path:v.getAttribute('src'),poster:v.getAttribute('poster'),size:[v.videoWidth,v.videoHeight],duration:v.duration,time:v.currentTime,ended:v.ended,error:v.error?.message||null};}));
    for(const video of videos){assert.deepEqual(video.size,[2080,840]);assert(video.ended);assert.equal(video.error,null);assert.equal(video.poster,video.path.replace(/\.mp4$/,'.webp'));}
    report.gallery.media.push({id,videos});
   }
  }
 }
 for(const path of['before-report.json','after-report.json','comparison-report.json','gallery-check.json','NOTES.md']){
  assert.equal(await page.locator(`a[href="${path}"]`).count(),1);
  const response=await page.request.get(new URL(path,url).href);report.gallery.links.push({path,status:response.status()});assert.equal(response.status(),200);
 }
 await page.goto(url+'#coolant');await page.waitForFunction(()=>document.getElementById('scene').value==='coolant');report.gallery.hashChange=true;
 await page.reload();await page.waitForFunction(()=>document.getElementById('scene').value==='coolant');report.gallery.hashInitialLoad=true;
 await page.screenshot({path:new URL('../test-results/brag/gallery-mobile.png',import.meta.url).pathname,fullPage:true});
 assert.equal(report.gallery.pageErrors.length,0);assert.equal(report.gallery.failedRequests.length,0);assert.equal(report.gallery.httpErrors.length,0);
 report.gallery.mediaCount=report.gallery.media.reduce((sum,s)=>sum+s.videos.length,0);
 report.gallery.visualQualityInspected=false;
 report.gallery.limits=['Availability, record equality and real MP4 decoding/playback checks only; visual quality needs separate inspection.','Request cancellation caused by changing the media source is excluded.','Linux browser; not physical iPad Safari.'];
 report.pass=true;
}catch(error){report.error=error.stack;process.exitCode=1;}
finally{if(browser)await browser.close();await writeFile(new URL('gallery-check.json',directory),JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({pass:report.pass,exact:report.comparison.allExact,cases:report.comparison.cases?.length,media:report.gallery.mediaCount,viewports:report.gallery.viewports.map(v=>({width:v.width,scenes:v.scenes.length})),pageErrors:report.gallery.pageErrors,httpErrors:report.gallery.httpErrors,error:report.error},null,2));
