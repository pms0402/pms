import {mkdir,writeFile,mkdtemp,rm,readFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';import {promisify}from'node:util';import{createHash}from'node:crypto';
import{launchBrowser}from'../tests/browser-engine.mjs';
import{BRAG_CASES}from'../tests/brag-driver.mjs';
const run=promisify(execFile),base=process.env.BASE_URL||'http://127.0.0.1:4191/',label=process.env.REVIEW_LABEL||'after',out=new URL('../review-brag/',import.meta.url),reportOnly=!!process.env.REPORT_ONLY,temp=await mkdtemp('/tmp/brag-film-');await mkdir(out,{recursive:true});
const browser=await launchBrowser(),report=[],errors=[];
try{
 const page=await browser.newPage({viewport:{width:2080,height:840}});await page.route('**/tests/brag-driver.mjs*',async route=>route.fulfill({contentType:'text/javascript',body:await readFile(new URL('../tests/brag-driver.mjs',import.meta.url),'utf8')}));page.on('pageerror',e=>errors.push(e.stack));await page.exposeFunction('bragFrame',async({id,index,data})=>{const dir=temp+'/'+id;await mkdir(dir,{recursive:true});await writeFile(dir+'/'+String(index).padStart(4,'0')+'.png',Buffer.from(data.split(',')[1],'base64'));});
 await page.goto(base+'?test=1');await page.waitForFunction(()=>window.__seventh,null,{timeout:120000});
 for(const scenario of BRAG_CASES.filter(c=>!process.env.BRAG_CASES||process.env.BRAG_CASES.split(',').includes(c.id))){
  const result=await page.evaluate(async({scenario,reportOnly})=>{
   const q=new URL(document.querySelector('script[type=module]').src).search,{prepareBrag,bragRecorder,bragPoseRecord,bragBalance,stepBrag}=await import('./tests/brag-driver.mjs'+q),{beginNativeBoss}=await import('./src/boss-runtime.js'+q),{BOSS_DEFS}=await import('./src/bosses.js'+q);
   const{game:g,render:r,close}=window.__seventh;close();const e=prepareBrag(g,scenario);if(scenario.pattern)beginNativeBoss(g,e,scenario.pattern);const record=bragRecorder(g,e),trace=[],poses=[],allPoses=[],frames=Math.ceil(scenario.seconds*24),left=BOSS_DEFS.brag.left,top=0;
   for(let frame=0;frame<frames;frame++){
    for(let n=0;n<5;n++){stepBrag(g,e,scenario,frame*5+n);trace.push(record.sample());allPoses.push(bragPoseRecord(e));}
    g.paused=true;r.snap();r.x=left;r.y=top;r.render(0);poses.push({...bragPoseRecord(e),frame});if(!reportOnly)await window.bragFrame({id:scenario.id,index:frame,data:r.canvas.toDataURL('image/png')});
   }
   record.close();return{id:scenario.id,phase:scenario.phase,pattern:scenario.pattern,frames,seconds:scenario.seconds,poses,allPoses,trace,events:record.events,births:record.births,balance:bragBalance(),camera:{left,top,width:r.width,height:r.height},inputs:g.bragFixtureActions,fixture:{isolatedPattern:!scenario.naturalFollowup,playerInvulnerable:true,nonbossEnemiesRemoved:true,trapsRemoved:true,existingGroundOnly:true,coolantInputAt:scenario.coolant?2:null,chainObservedFromRight:scenario.pattern==='chainCast'}};
  },{scenario,reportOnly});
  const roles=['prepare','accelerate','strike','inertia','recover'];const indices=roles.map((role,i)=>{const candidates=result.poses.filter(p=>p.role===role).map(p=>p.frame);return candidates.length?candidates[i===0?Math.floor(candidates.length*.65):0]:Math.floor(result.frames*(i+.5)/5);});
  if(scenario.id==='transition')for(let i=0;i<5;i++)indices[i]=Math.floor([.05,.35,.7,1.1,1.55][i]*24);
  if(!reportOnly){const dir=temp+'/'+scenario.id,stamp=String(indices[2]).padStart(4,'0');await run('ffmpeg',['-nostdin','-loglevel','error','-framerate','24','-i',dir+'/%04d.png','-vf','scale=2080:840:flags=neighbor','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','-y',new URL(label+'-'+scenario.id+'.mp4',out).pathname]);await run('ffmpeg',['-nostdin','-loglevel','error','-i',dir+'/'+stamp+'.png','-vf','scale=2080:840:flags=neighbor','-c:v','libwebp','-lossless','1','-y',new URL(label+'-'+scenario.id+'.webp',out).pathname]);
   for(let i=0;i<indices.length;i++)await run('ffmpeg',['-nostdin','-loglevel','error','-i',dir+'/'+String(indices[i]).padStart(4,'0')+'.png','-vf','crop=400:310:280:10','-frames:v','1','-y',dir+'/stage'+i+'.png']);await run('ffmpeg',['-nostdin','-loglevel','error','-framerate','1','-i',dir+'/stage%d.png','-vf','tile=5x1','-frames:v','1','-c:v','libwebp','-lossless','1','-y',new URL(label+'-'+scenario.id+'-poses.webp',out).pathname]);
   for(const[mark,time]of scenario.coolant?[['quenched',2.2]]:scenario.pattern==='overheat'?[['hot',2.5]]:scenario.pattern==='chainCast'?[['return',3.5]]:[]){await run('ffmpeg',['-nostdin','-loglevel','error','-i',dir+'/'+String(Math.floor(time*24)).padStart(4,'0')+'.png','-vf','scale=2080:840:flags=neighbor','-c:v','libwebp','-lossless','1','-y',new URL(label+'-'+scenario.id+'-'+mark+'.webp',out).pathname]);}
  }
  result.keyFrames=indices;result.hash=createHash('sha256').update(JSON.stringify(result.trace)).digest('hex');delete result.trace;result.poseCounts={};for(const p of result.allPoses){const key=p?.sheet+':'+p?.row+':'+p?.col;result.poseCounts[key]=(result.poseCounts[key]||0)+1;}delete result.allPoses;report.push(result);console.log('Captured',label,scenario.id,result.frames,'actual native frames',result.events.length,'mechanic events');
 }
 if(errors.length)throw Error(errors.join('\n'));const previous=process.env.BRAG_CASES?JSON.parse(await readFile(new URL(label+'-report.json',out)).catch(()=>Buffer.from('[]'))):[];const merged=[...previous.filter(c=>!report.some(x=>x.id===c.id)),...report].sort((a,b)=>BRAG_CASES.findIndex(c=>c.id===a.id)-BRAG_CASES.findIndex(c=>c.id===b.id));await writeFile(new URL(label+'-report.json',out),JSON.stringify(merged,null,2));
}finally{await browser.close();await rm(temp,{recursive:true,force:true});}
