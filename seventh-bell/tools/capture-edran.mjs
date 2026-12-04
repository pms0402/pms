import {mkdir,writeFile,mkdtemp,rm,readFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';import {promisify} from 'node:util';import{createHash}from'node:crypto';
import {launchBrowser} from '../tests/browser-engine.mjs';
const run=promisify(execFile),base=process.env.BASE_URL||'http://127.0.0.1:4191/',label=process.env.REVIEW_LABEL||'after',reportOnly=!!process.env.REPORT_ONLY,out=new URL('../'+(process.env.REVIEW_DIR||'review-edran')+'/',import.meta.url),temp=await mkdtemp('/tmp/edran-film-');
await mkdir(out,{recursive:true});const browser=await launchBrowser(),report=[],errors=[];
try{const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>errors.push(e.stack));
 await page.exposeFunction('edranFrame',async({pattern,index,data})=>{const folder=temp+'/'+pattern;await mkdir(folder,{recursive:true});await writeFile(folder+'/'+String(index).padStart(4,'0')+'.png',Buffer.from(data.split(',')[1],'base64'));});
 await page.goto(base+'?test=1');await page.waitForFunction(()=>window.__seventh,null,{timeout:120000});
 const cases=[['gateShield',1],['gateBlade',1],['gateRift',1],['gateRush',1],['gateCounter',1],['knightThree',2],['transition',2],['walk',1],['entrance',1],['victory',2],['contact',1],['guardHit',1]];
 for(const[pattern,phase]of cases.filter(([id])=>!process.env.EDRAN_CASES||process.env.EDRAN_CASES.split(',').includes(id))){const result=await page.evaluate(async({pattern,phase,reportOnly})=>{
  const query=new URL(document.querySelector('script[type=module]').src).search,{Game}=await import('./src/game.js'+query),{beginNativeBoss}=await import('./src/boss-runtime.js'+query),{BOSS_ACTIONS}=await import('./src/boss-actions.js'+query),{bossPose}=await import('./src/boss-motion.js'+query),{bossReleaseAt}=await import('./src/boss-animation.js'+query);
  const {game:g,render:r,updateUI,close}=window.__seventh;close();Object.assign(g,new Game());g.storage=null;g.event=()=>{};g.start();g.profile.started=true;g.profile.tutorial.state='done';g.profile.flags.letter=true;
  g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.world.boss=g.world.bosses.find(e=>e.id==='edran');const e=g.world.boss;e.phase=phase;e.hp=phase===2?e.maxHp*.45:e.maxHp;g.bossActive=true;g.resetPlayer({x:e.x-(pattern==='gateRush'?260:135),y:302});g.p.invulnerable=pattern==='contact'?0:999;g.p.hp=100;if(['contact','guardHit'].includes(pattern))g.resetPlayer({x:e.x-(pattern==='contact'?60:35),y:302});
  const special=['transition','walk','entrance','victory'].includes(pattern);if(special){e.phase=1;e.pattern=null;e.state='idle';e.cooldown=10;if(pattern==='transition')e.hp=e.maxHp*.45;if(pattern==='victory'){e.phase=1;e.hp=e.maxHp*.45;e.dir=-1;g.paused=false;for(let k=0;k<200;k++)g.update(1/120,{});g.paused=true;e.hp=1;e.vx=0;e.state='idle';e.cooldown=10;g.resetPlayer({x:e.x-35,y:302});g.p.invulnerable=999;}if(pattern==='walk')g.resetPlayer({x:e.x-260,y:302});if(pattern==='entrance'){g.bossActive=false;g.resetPlayer({x:e.x-425,y:302});}}else beginNativeBoss(g,e,pattern==='contact'?'gateBlade':pattern==='guardHit'?'gateShield':pattern);const a=special?{windup:0,active:pattern==='transition'?2.1:1.8,recover:0}:BOSS_ACTIONS[pattern==='contact'?'gateBlade':pattern==='guardHit'?'gateShield':pattern],origin=e.x,left=origin-340,top=42,frames=Math.ceil((a.windup+a.active+a.recover)*24),trace=[],poses=[];let feedbackFrame=null;
  for(let frame=0;frame<frames;frame++){
   g.paused=false;if((pattern==='victory'&&frame===2)||(pattern==='guardHit'&&frame===3))g.press('attack');for(let n=0;n<5;n++)g.update(1/120,{});g.paused=true;r.snap();r.x=left;r.y=top;r.render(0);
   if(pattern==='guardHit'&&feedbackFrame===null&&g.effects.some(f=>['edranBlock','parry'].includes(f.kind)))feedbackFrame=frame;
   const pose=bossPose(e);poses.push(pose?{frame,role:pose.role,sheet:pose.sheet,col:pose.col,row:pose.row}:null);trace.push([g.p.x,g.p.y,g.p.hp,e.x,e.y,e.phase,e.state,e.t,e.hp]);
   if(!reportOnly)await window.edranFrame({pattern,index:frame,data:r.canvas.toDataURL('image/png')});
  }
  document.querySelector('#welcome').hidden=true;document.querySelector('#hud').hidden=false;updateUI();
  return{pattern,phase,frames,poses,trace,actions:a,feedbackFrame};
 },{pattern,phase,reportOnly});
 if(!reportOnly){
 const folder=temp+'/'+pattern,contact=result.feedbackFrame??result.poses.findIndex(p=>p?.role==='strike'),stamp=String(contact>=0?contact:Math.floor(result.frames/2)).padStart(4,'0');
 await run('ffmpeg',['-nostdin','-loglevel','error','-framerate','24','-i',folder+'/%04d.png','-vf','scale=1280:720:flags=neighbor','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','-y',new URL(label+'-'+pattern+'.mp4',out).pathname]);
 await run('ffmpeg',['-nostdin','-loglevel','error','-i',folder+'/'+stamp+'.png','-vf','scale=1280:720:flags=neighbor','-c:v','libwebp','-lossless','1','-y',new URL(label+'-'+pattern+'.webp',out).pathname]);
 }
 const stages=['prepare','accelerate','strike','inertia','recover'];const indexes=result.feedbackFrame!==null?[-2,0,2,5,10].map(d=>Math.max(0,Math.min(result.frames-1,result.feedbackFrame+d))):stages.map((role,i)=>{const candidates=result.poses.filter(p=>p?.role===role).map(p=>p.frame);return candidates.length?candidates[i===0?Math.floor(candidates.length*.65):0]:Math.floor(result.frames*i/5);});
 if(!reportOnly){const folder=temp+'/'+pattern;
 for(let j=0;j<indexes.length;j++)await run('ffmpeg',['-nostdin','-loglevel','error','-i',folder+'/'+String(indexes[j]).padStart(4,'0')+'.png','-vf','crop=310:235:170:45','-frames:v','1','-y',folder+'/stage'+j+'.png']);
 await run('ffmpeg',['-nostdin','-loglevel','error','-framerate','1','-i',folder+'/stage%d.png','-vf','tile=5x1','-frames:v','1','-c:v','libwebp','-lossless','1','-y',new URL(label+'-'+pattern+'-poses.webp',out).pathname]);
 }
 result.keyFrames=indexes;
 result.hash=createHash('sha256').update(JSON.stringify(result.trace)).digest('hex');delete result.trace;report.push(result);console.log('Captured',label,pattern,result.frames,'native frames');
 }
 if(errors.length)throw Error(errors.join('\n'));const previous=process.env.EDRAN_CASES?JSON.parse(await readFile(new URL(label+'-report.json',out)).catch(()=>Buffer.from('[]'))):[];await writeFile(new URL(label+'-report.json',out),JSON.stringify([...previous.filter(p=>!report.some(q=>q.pattern===p.pattern)),...report],null,2));
}finally{await browser.close();await rm(temp,{recursive:true,force:true});}
