import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {engine,launchBrowser} from '../tests/browser-engine.mjs';

// BASE_URL is the game root, for example http://127.0.0.1:4191/.
// Reads the local capture reports and writes review-architecture/geometry-check.json.
// This check uses the running server directly and does not create screenshots.
const rootUrl=process.env.BASE_URL||'http://127.0.0.1:4191/';
const url=new URL('review-architecture/',rootUrl.endsWith('/')?rootUrl:rootUrl+'/').href;
const directory=new URL('../review-architecture/',import.meta.url);
const output=new URL('geometry-check.json',directory);
const paths={before:'review-architecture/before-report.json',after:'review-architecture/after-report.json'};
const fields=['camera','player','props','objects'];
const report={
 checkedAt:new Date().toISOString(),
 method:{
  browser:engine,
  source:'Actual HTTP responses from running server; no route interception',
  url,
  geometrySource:paths,
  comparison:'Node isDeepStrictEqual for camera, player, props, objects and entire scene record'
 },
 scope:{
  scenes:8,
  uniqueImages:16,
  expectedCanvas:[800,450],
  visualQualityInspected:false,
  limits:[
   'Selected fixture geometry and image availability only.',
   'No claim about all world states, ordinary combat, boss victories, collision behavior or absence of softness/mosaic in artwork.'
  ]
 },
 geometry:{},
 gallery:{defaultScene:null,viewportChecks:[],navigation:{},documentLinks:[],pageErrors:[],failedRequests:[],httpErrors:[]},
 pass:false
};

let browser;
try{
 const raw=Object.fromEntries(await Promise.all(Object.keys(paths).map(async kind=>[
  kind,await readFile(new URL(kind+'-report.json',directory),'utf8')
 ])));
 const reports=Object.fromEntries(Object.entries(raw).map(([kind,value])=>[kind,JSON.parse(value)]));
 report.baseline=reports.before.baseline;
 report.method.geometrySourceSha256=Object.fromEntries(Object.entries(raw).map(([kind,value])=>[
  kind,createHash('sha256').update(value).digest('hex')
 ]));
 const ids=reports.before.scenes.map(scene=>scene.id);
 const scenes=reports.before.scenes.map(before=>{
  const after=reports.after.scenes.find(scene=>scene.id===before.id);
  return {
   id:before.id,
   camera:before.camera,
   player:before.player,
   propsCount:before.props.length,
   objectsCount:before.objects.length,
   exactEquality:Object.fromEntries(fields.map(field=>[field,equal(before[field],after?.[field])])),
   entireSceneRecordEqual:equal(before,after)
  };
 });
 report.geometry={
  fixtureExactEquality:equal(reports.before.fixture,reports.after.fixture),
  fixture:reports.before.fixture,
  sceneIdOrderExactEquality:equal(ids,reports.after.scenes.map(scene=>scene.id)),
  scenes
 };
 assert.equal(ids.length,8,'Expected eight captured scenes');
 assert.equal(new Set(ids).size,8,'Capture scene IDs must be unique');
 assert.equal(report.geometry.fixtureExactEquality,true,'Capture fixture changed');
 assert.equal(report.geometry.sceneIdOrderExactEquality,true,'Capture scene IDs/order changed');
 assert(scenes.every(scene=>scene.entireSceneRecordEqual&&Object.values(scene.exactEquality).every(Boolean)),
  'Before/after camera, player, props, objects or full scene records differ');

 browser=await launchBrowser();
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 page.setDefaultTimeout(15000);
 page.on('pageerror',error=>report.gallery.pageErrors.push(error.message));
 page.on('requestfailed',request=>report.gallery.failedRequests.push({url:request.url(),error:request.failure()?.errorText}));
 page.on('response',response=>{
  if(response.status()>=400)report.gallery.httpErrors.push({url:response.url(),status:response.status()});
 });
 const response=await page.goto(url);
 report.gallery.pageStatus=response.status();
 assert.equal(response.status(),200,'Gallery page did not return HTTP 200');
 await page.waitForSelector('#scene option',{state:'attached'});
 report.gallery.defaultScene=await page.locator('#scene').inputValue();
 assert.equal(report.gallery.defaultScene,'harbor-door','Default scene must be harbor-door');
 const choices=await page.locator('#scene option').evaluateAll(items=>items.map(item=>item.value));
 report.gallery.sceneChoices=choices;
 assert.deepEqual(choices,ids,'Gallery choices differ from capture scene IDs');

 for(const width of [1440,390,320]){
  await page.setViewportSize({width,height:1000});
  const check={viewport:[width,1000],scenes:[]};
  report.gallery.viewportChecks.push(check);
  for(const id of choices){
   await page.selectOption('#scene',id);
   const state=await page.evaluate(async id=>{
    const images=await Promise.all(['before','after'].map(async kind=>{
     const image=document.querySelector(`#${kind}-image`);
     const link=document.querySelector(`#${kind}-original`);
     const expected=`${kind}-${id}.png`;
     if(image.getAttribute('src')!==expected)throw new Error(`Wrong image path: ${image.getAttribute('src')}`);
     // decode() also handles images already present in the browser cache.
     await image.decode();
     const rect=image.getBoundingClientRect();
     return {
      kind,
      path:image.getAttribute('src'),
      decoded:image.complete&&image.naturalWidth>0,
      naturalSize:[image.naturalWidth,image.naturalHeight],
      visible:!image.hidden&&rect.width>0&&rect.height>0,
      errorMessageHidden:document.querySelector(`#${kind}-error`).hidden,
      renderedSize:[rect.width,rect.height],
      originalPath:link.getAttribute('href'),
      originalPathMatches:link.getAttribute('href')===expected,
      target:link.target
     };
    }));
    return {
     id:document.querySelector('#scene').value,
     hash:location.hash,
     description:document.querySelector('#description').textContent,
     count:document.querySelector('#count').textContent,
     documentWidth:document.documentElement.scrollWidth,
     viewportWidth:innerWidth,
     gridColumns:getComputedStyle(document.querySelector('.pair')).gridTemplateColumns,
     images
    };
   },id);
   check.scenes.push(state);
   assert.equal(state.id,id,'Selected scene differs');
   assert.equal(state.hash,'#'+id,'Scene hash differs');
   assert.equal(state.count,`${choices.indexOf(id)+1} / 8`,'Scene count differs');
   assert(state.description.length>0,'Missing scene description');
   assert(state.documentWidth<=width,`Horizontal overflow at ${width}px`);
   for(const image of state.images){
    assert(image.decoded&&image.visible&&image.errorMessageHidden,`Image not shown: ${image.path}`);
    assert.deepEqual(image.naturalSize,[800,450],`Wrong image dimensions: ${image.path}`);
    assert.equal(image.originalPathMatches,true,`Original PNG link differs: ${image.path}`);
    assert.equal(image.target,'_blank',`Original PNG link target differs: ${image.path}`);
   }
  }
  check.decodedImages=check.scenes.reduce((sum,scene)=>sum+scene.images.filter(image=>image.decoded).length,0);
  check.horizontalOverflow=check.scenes.some(scene=>scene.documentWidth>width);
  assert.equal(check.decodedImages,16,`Expected sixteen image decodes at ${width}px`);
  assert.equal(check.horizontalOverflow,false,`Horizontal overflow at ${width}px`);
 }

 await page.click('#next');
 report.gallery.navigation.nextWrap=await page.locator('#scene').inputValue()==='harbor-door';
 await page.click('#previous');
 report.gallery.navigation.previousWrap=await page.locator('#scene').inputValue()==='cliff-post';
 await page.goto(url+'#mine-support');
 await page.waitForFunction(()=>document.querySelector('#scene').value==='mine-support');
 report.gallery.navigation.hashChange=await page.locator('#scene').inputValue()==='mine-support';
 await page.reload();
 report.gallery.navigation.hashInitialLoad=await page.locator('#scene').inputValue()==='mine-support';
 assert(Object.values(report.gallery.navigation).every(Boolean),'Previous/next or hash navigation failed');
 for(const filename of ['before-report.json','after-report.json','NOTES.md']){
  const link=page.locator(`a[href="${filename}"]`);
  assert.equal(await link.count(),1,`Expected one ${filename} link`);
  const response=await page.request.get(new URL(await link.getAttribute('href'),url).href);
  report.gallery.documentLinks.push({path:filename,status:response.status()});
  assert.equal(response.status(),200,`Document link failed: ${filename}`);
 }
 assert.equal(report.gallery.pageErrors.length,0,'Gallery page errors occurred');
 assert.equal(report.gallery.failedRequests.length,0,'Gallery requests failed');
 assert.equal(report.gallery.httpErrors.length,0,'Gallery HTTP errors occurred');
 report.pass=true;
}catch(error){
 report.error=error.stack;
 process.exitCode=1;
}finally{
 if(browser)await browser.close();
 await writeFile(output,JSON.stringify(report,null,2)+'\n');
}

console.log(JSON.stringify({
 output:output.pathname,
 pass:report.pass,
 geometryScenes:report.geometry.scenes?.length,
 exactFields:fields,
 viewportChecks:report.gallery.viewportChecks.map(check=>({
  viewport:check.viewport,decodedImages:check.decodedImages,horizontalOverflow:check.horizontalOverflow
 })),
 navigation:report.gallery.navigation,
 pageErrors:report.gallery.pageErrors,
 httpErrors:report.gallery.httpErrors,
 error:report.error
},null,2));
