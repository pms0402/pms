import {mkdir,writeFile,mkdtemp,rm,readFile,copyFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';import {promisify}from'node:util';import{createHash}from'node:crypto';
import{launchBrowser}from'../tests/browser-engine.mjs';
import{MARIE_CASES}from'../tests/marie-driver.mjs';
const run=promisify(execFile),base=process.env.BASE_URL||'http://127.0.0.1:4191/',label=process.env.REVIEW_LABEL||'after',out=new URL('../review-marie/',import.meta.url),reportOnly=!!process.env.REPORT_ONLY,temp=await mkdtemp('/tmp/marie-film-');await mkdir(out,{recursive:true});
if(base.includes(':4194'))await copyFile(new URL('../tests/marie-driver.mjs',import.meta.url),'/tmp/marie-before/seventh-bell/tests/marie-driver.mjs');
const browser=await launchBrowser(),report=[],errors=[];
try{
 const page=await browser.newPage({viewport:{width:1760,height:720}});await page.route('**/tests/marie-driver.mjs*',async route=>route.fulfill({contentType:'text/javascript',body:await readFile(new URL('../tests/marie-driver.mjs',import.meta.url),'utf8')}));page.on('pageerror',e=>errors.push(e.stack));await page.exposeFunction('marieFrame',async({id,index,data})=>{const dir=temp+'/'+id;await mkdir(dir,{recursive:true});await writeFile(dir+'/'+String(index).padStart(4,'0')+'.png',Buffer.from(data.split(',')[1],'base64'));});
 await page.goto(base+'?test=1');await page.waitForFunction(()=>window.__seventh,null,{timeout:120000});
 for(const scenario of MARIE_CASES.filter(c=>!process.env.MARIE_CASES||process.env.MARIE_CASES.split(',').includes(c.id))){
  const result=await page.evaluate(async({scenario,reportOnly})=>{
   const q=new URL(document.querySelector('script[type=module]').src).search,{prepareMarie,marieRecorder,mariePoseRecord,marieBalance}=await import('./tests/marie-driver.mjs'+q),{beginNativeBoss}=await import('./src/boss-runtime.js'+q),{BOSS_DEFS}=await import('./src/bosses.js'+q);
   const{game:g,render:r,close}=window.__seventh;close();const e=prepareMarie(g,scenario);if(scenario.pattern)beginNativeBoss(g,e,scenario.pattern);const record=marieRecorder(g,e),trace=[],poses=[],allPoses=[],frames=Math.ceil(scenario.seconds*24),left=BOSS_DEFS.marie.left,top=0;
   for(let frame=0;frame<frames;frame++){
    for(let n=0;n<5;n++){if(!scenario.naturalFollowup&&e.state==='idle')e.cooldown=1000;g.paused=false;g.update(1/120,{});trace.push(record.sample());allPoses.push(mariePoseRecord(e));}
    g.paused=true;r.snap();r.x=left;r.y=top;r.render(0);poses.push({...mariePoseRecord(e),frame});if(!reportOnly)await window.marieFrame({id:scenario.id,index:frame,data:r.canvas.toDataURL('image/png')});
   }
   record.close();return{id:scenario.id,phase:scenario.phase,pattern:scenario.pattern,frames,seconds:scenario.seconds,poses,allPoses,trace,events:record.events,births:record.births,balance:marieBalance(),camera:{left,top,width:r.width,height:r.height},fixture:{isolatedPattern:!scenario.naturalFollowup,playerInvulnerable:true,nonbossEnemiesRemoved:true,existingBalcony:scenario.pattern==='reversePeal'}};
  },{scenario,reportOnly});
  const roles=['prepare','accelerate','strike','inertia','recover'];const indices=roles.map((role,i)=>{const candidates=result.poses.filter(p=>p.role===role).map(p=>p.frame);return candidates.length?candidates[i===0?Math.floor(candidates.length*.65):0]:Math.floor(result.frames*(i+.5)/5);});
  if(scenario.id==='transition')for(let i=0;i<5;i++)indices[i]=Math.floor([.05,.35,.7,1.1,1.55][i]*24);
  if(!reportOnly){const dir=temp+'/'+scenario.id,stamp=String(indices[2]).padStart(4,'0');await run('ffmpeg',['-nostdin','-loglevel','error','-framerate','24','-i',dir+'/%04d.png','-vf','scale=1760:720:flags=neighbor','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','-y',new URL(label+'-'+scenario.id+'.mp4',out).pathname]);await run('ffmpeg',['-nostdin','-loglevel','error','-i',dir+'/'+stamp+'.png','-vf','scale=1760:720:flags=neighbor','-c:v','libwebp','-lossless','1','-y',new URL(label+'-'+scenario.id+'.webp',out).pathname]);
   for(let i=0;i<indices.length;i++)await run('ffmpeg',['-nostdin','-loglevel','error','-i',dir+'/'+String(indices[i]).padStart(4,'0')+'.png','-vf','crop=400:310:300:10','-frames:v','1','-y',dir+'/stage'+i+'.png']);await run('ffmpeg',['-nostdin','-loglevel','error','-framerate','1','-i',dir+'/stage%d.png','-vf','tile=5x1','-frames:v','1','-c:v','libwebp','-lossless','1','-y',new URL(label+'-'+scenario.id+'-poses.webp',out).pathname]);
   if(scenario.pattern==='reversePeal')await run('ffmpeg',['-nostdin','-loglevel','error','-i',dir+'/'+String(Math.floor(5.7*24)).padStart(4,'0')+'.png','-vf','scale=1760:720:flags=neighbor','-c:v','libwebp','-lossless','1','-y',new URL(label+'-'+scenario.id+'-return.webp',out).pathname]);
  }
  result.keyFrames=indices;result.hash=createHash('sha256').update(JSON.stringify(result.trace)).digest('hex');delete result.trace;result.poseCounts={};for(const p of result.allPoses){const key=p?.sheet+':'+p?.row+':'+p?.col;result.poseCounts[key]=(result.poseCounts[key]||0)+1;}delete result.allPoses;report.push(result);console.log('Captured',label,scenario.id,result.frames,'actual native frames',result.events.length,'mechanic events');
 }
 if(errors.length)throw Error(errors.join('\n'));const previous=process.env.MARIE_CASES?JSON.parse(await readFile(new URL(label+'-report.json',out)).catch(()=>Buffer.from('[]'))):[];await writeFile(new URL(label+'-report.json',out),JSON.stringify([...previous.filter(c=>!report.some(x=>x.id===c.id)),...report],null,2));
}finally{await browser.close();await rm(temp,{recursive:true,force:true});}
