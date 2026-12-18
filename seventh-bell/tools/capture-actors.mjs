import {mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {launchBrowser} from '../tests/browser-engine.mjs';

const run=promisify(execFile),sha=data=>createHash('sha256').update(data).digest('hex');
const base=process.env.BASE_URL||'http://127.0.0.1:4191/',label=process.env.REVIEW_LABEL||'after',out=new URL('../review-actors/',import.meta.url);
await mkdir(out,{recursive:true});const browser=await launchBrowser(),errors=[],reports=[];
async function saveImage(name,image){const data=Buffer.from(image.split(',')[1],'base64');await writeFile(new URL(label+'-'+name+'.png',out),data);return sha(data);}
try{
 const p=await browser.newPage({viewport:{width:1600,height:900}});p.on('pageerror',e=>errors.push(e.stack));await p.goto(base+'?test=1');await p.waitForFunction(()=>window.__seventh,null,{timeout:120000});
 const stills=await p.evaluate(async stage=>{
  const query=new URL(document.querySelector('script[type=module]').src).search,{Game}=await import('./src/game.js'+query),{drawHero}=await import('./src/art.js'+query),{renderNativeEnemy}=await import('./src/combat-renderer.js'+query),{nativeEnemyPose,SPECIES}=await import('./src/enemy-species.js'+query),{registeredPose}=await import('./src/blade.js'+query),{ATTACKS}=await import('./src/data.js'+query),{newGait}=await import('./src/locomotion.js'+query);
  const air=stage==='after'?(await import('./src/hero-air.js'+query)).heroAirPose:()=>null;
  const{game:g,render:r,close}=window.__seventh;close();Object.assign(g,new Game());g.storage=null;g.event=()=>{};g.start();g.profile.tutorial.state='done';g.profile.flags.letter=true;g.world.minibosses=[];g.world.traps=[];g.clock=2;g.resetPlayer({x:190,y:302});g.p.invulnerable=999;g.paused=true;r.canvas.width=800;r.canvas.height=450;r.x=0;r.y=0;r.render(0);
  const result={home:{image:r.canvas.toDataURL('image/png'),geometry:{camera:{x:r.x,y:r.y,w:800,h:450},player:{x:g.p.x,y:g.p.y},terrain:g.world.platforms.map(q=>({...q})),objects:g.world.objects.map(q=>({...q})),scenery:g.world.scenery.map(q=>({...q}))}},strips:[]};
  // Read-only crops exclude every actor. They check that this actor work did
  // not alter the opening's floor, background, buildings or lighting.
  result.patches=[];for(const crop of [{id:'floor',x:0,y:350,w:800,h:100},{id:'sky',x:400,y:0,w:400,h:140}]){const c=document.createElement('canvas');c.width=crop.w;c.height=crop.h;c.getContext('2d').drawImage(r.canvas,crop.x,crop.y,crop.w,crop.h,0,0,crop.w,crop.h);result.patches.push({...crop,image:c.toDataURL('image/png')});}
  const sheet=(id,frames,paint)=>{
   const c=document.createElement('canvas');c.width=144*6;c.height=132*Math.ceil(frames.length/6);const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.pixelStyle=false;ctx.fillStyle='#14212a';ctx.fillRect(0,0,c.width,c.height);const poses=[];
   frames.forEach((f,i)=>{ctx.save();ctx.translate(i%6*144,Math.floor(i/6)*132);ctx.strokeStyle='#36454a';ctx.beginPath();ctx.moveTo(6,110.5);ctx.lineTo(138,110.5);ctx.stroke();ctx.fillStyle='#d5cbb0';ctx.font='10px monospace';ctx.fillText(f.label,5,126);poses.push(paint(ctx,f));ctx.restore();});
   const enlarged=document.createElement('canvas');enlarged.width=c.width*2;enlarged.height=c.height*2;const e=enlarged.getContext('2d');e.imageSmoothingEnabled=false;e.drawImage(c,0,0,enlarged.width,enlarged.height);result.strips.push({id,poses,native:{width:c.width,height:c.height},image:enlarged.toDataURL('image/png')});
  };
  for(const type of ['patrol','crossbow']){
   const d=SPECIES[type],base=g.world.enemies.find(e=>e.type===type),frames=[];
   for(let n=0;n<24;n++)frames.push({label:'walk '+n,state:'idle',vx:d.speed,gaitPhase:n/24,t:0});
   for(let n=0;n<8;n++)frames.push({label:'prepare '+n,state:'windup',vx:0,t:d.windup*(n+.1)/8});
   for(const t of [.02,.09,.16,.23])frames.push({label:'strike '+t,state:'attack',vx:0,t});
   for(const t of [.01,.05,.1,.15,.25,.45,.65,.82])frames.push({label:'recover '+t,state:'recover',vx:0,t});
   frames.push({label:'guard 0',state:'guard',shielding:true,vx:0,t:0,motionClock:0},{label:'guard 1',state:'guard',shielding:true,vx:0,t:0,motionClock:1},{label:'idle 0',state:'idle',vx:0,t:0,motionClock:0},{label:'idle 1',state:'idle',vx:0,t:0,motionClock:1});
   sheet(type,frames,(c,f)=>{const e={...base,dead:false,stagger:0,hit:0,gaitSettling:false,shielding:false,x:65,y:110,dir:1,gaitPhase:0,...f};renderNativeEnemy(c,e,g);return{label:f.label,...nativeEnemyPose(e)};});
  }
  const frames=[{label:'idle 0',clock:0},{label:'idle .3',clock:.3}];
  for(const style of ['walk','run'])for(let n=0;n<6;n++)frames.push({label:style+' '+n,gait:{...newGait(),state:'stride',style,phase:n/6},vx:style==='walk'?90:178});
  for(const t of [0,.08,.14,.19,.26,.33,.45,.67])frames.push({label:'light1 '+t,action:{kind:'light1',spec:ATTACKS.light1,t,serial:1,air:false,power:1}});
  for(const t of [.05,.35,.6,.9])frames.push({label:'heavy '+t,action:{kind:'heavy',spec:ATTACKS.heavy,t,serial:2,air:false,power:1}});
  for(const vy of [-330,-180,30,280])frames.push({label:'air '+vy,grounded:false,vy});
  for(const land of [.11,.06,.01])frames.push({label:'land '+land,land});
  for(const hurt of [.12,.08,.02])frames.push({label:'hurt '+hurt,hurt});
  sheet('hero',frames,(c,f)=>{const q={...g.p,x:65,y:110,dir:1,grounded:true,dead:false,hurt:0,action:null,brake:0,vx:0,vy:0,land:0,gait:newGait(),...f};drawHero(c,q,f.clock||0);return{label:f.label,...(air(q)||registeredPose(q,f.clock||0))};});
  return result;
 },label);
 const homeSha256=await saveImage('home',stills.home.image);delete stills.home.image;
 const patches=[];for(const patch of stills.patches){const imageSha256=await saveImage('patch-'+patch.id,patch.image);delete patch.image;patches.push({...patch,imageSha256});}
 const strips=[];for(const strip of stills.strips){const imageSha256=await saveImage('strip-'+strip.id,strip.image);delete strip.image;strip.poses=strip.poses.map(p=>Object.fromEntries(['label','sheet','row','col','frame','role','size','root','foot','hand','angle','steel'].filter(k=>p[k]!==undefined).map(k=>[k,p[k]])));strips.push({...strip,imageSha256});}
 for(const kind of ['hero-motion','patrol-cycle','patrol-contact']){
  const result=await p.evaluate(async kind=>{
   const query=new URL(document.querySelector('script[type=module]').src).search,{Game}=await import('./src/game.js'+query),{SPECIES}=await import('./src/enemy-species.js'+query);
   const{game:g,render:r,close}=window.__seventh;close();Object.assign(g,new Game());g.storage=null;g.event=()=>{};g.start();g.profile.tutorial.state='done';g.profile.flags.letter=true;g.world.minibosses=[];g.world.traps=[];g.bossActive=false;g.clock=2;
   const hero=kind==='hero-motion';if(hero)g.world.enemies=[];else g.world.enemies=g.world.enemies.filter(e=>e.id==='e1000');
   g.resetPlayer({x:hero?190:800,y:302});g.p.invulnerable=kind==='patrol-contact'?0:999;g.paused=false;r.canvas.width=800;r.canvas.height=450;
   const count=hero?564:kind==='patrol-contact'?480:672,left=hero?0:500,trace=[],inputs=[],frames=[],marks=[],states=new Set();let oldHp=g.p.hp;
   const take=(id)=>{r.x=left;r.y=0;r.render(0);marks.push({id,tick:trace.length,image:r.canvas.toDataURL('image/png')});};take('start');
   for(let i=0;i<count;i++){
    const input=hero&&i<144?{right:true}:hero&&i>=288&&i<320?{jump:true}:{};let press;
    if(hero&&i===180)press='attack';if(hero&&i===288)press='jump';if(hero&&i===400)press='heavy';if(press)g.press(press,input);g.update(1/120,input);inputs.push({tick:i,...input,...(press?{press}:{})});
    const q=g.p,e=g.world.enemies[0];trace.push({tick:i,clock:g.clock,player:{x:q.x,y:q.y,vx:q.vx,vy:q.vy,hp:q.hp,stamina:q.stamina,grounded:q.grounded,hurt:q.hurt,land:q.land,dead:q.dead,invulnerable:q.invulnerable,action:q.action?{kind:q.action.kind,t:q.action.t,spec:q.action.spec,air:q.action.air,hit:q.action.hit?[...q.action.hit]:null,serial:q.action.serial}:null,jumps:q.jumps,coyote:q.coyote,jumpBuffer:q.jumpBuffer},enemy:e?{id:e.id,type:e.type,x:e.x,y:e.y,vx:e.vx,vy:e.vy,w:e.w,h:e.h,hp:e.hp,maxHp:e.maxHp,dir:e.dir,grounded:e.grounded,state:e.state,t:e.t,cooldown:e.cooldown,prep:e.prep,beat:e.beat,mode:e.mode,shielding:e.shielding,didHit:e.didHit,released:e.released,walk:e.walk,gaitPhase:e.gaitPhase,gaitSettling:e.gaitSettling,hit:e.hit,stagger:e.stagger,dead:e.dead,deathT:e.deathT}:null,attackSerial:g.attackSerial,lastHits:g.lastHits.map(h=>({...h})),projectiles:g.projectiles.map(s=>({kind:s.kind,x:s.x,y:s.y,vx:s.vx,vy:s.vy,life:s.life})),hitstop:g.hitstop});
    if(hero){const named={71:'walk',143:'run',195:'prepare',213:'strike',237:'recover',300:'rising',327:'apex',350:'falling',380:'landed',430:'heavy'};if(named[i])take(named[i]);}
    else if(e){const key=e.state+':'+(e.beat||0);if(!states.has(key)){states.add(key);take(e.state+'-'+(e.beat||0));}if(g.p.hp<oldHp){take('contact-'+i);oldHp=g.p.hp;}}
    if(i%5===0){r.x=left;r.y=0;r.render(0);frames.push(r.canvas.toDataURL('image/png'));}
   }
   g.paused=true;return{kind,fixture:{simulationHz:120,captureFps:24,ticks:count,camera:{x:left,y:0,w:800,h:450},initial:{x:hero?190:800,y:302,clock:2},ordinaryEnemiesRetained:hero?[]:['e1000'],minibossesAndTrapsRemoved:true,invulnerable:kind==='patrol-contact'?0:999},trace,inputs,frames,marks,stats:hero?null:SPECIES.patrol};
  },kind);
  const traceSha256=sha(JSON.stringify(result.trace)),marks=[];
  for(const mark of result.marks){const imageSha256=await saveImage(kind+'-'+mark.id,mark.image);delete mark.image;marks.push({...mark,imageSha256});}
  const temp=await mkdtemp('/tmp/actors-review-');try{
   for(let i=0;i<result.frames.length;i++)await writeFile(temp+'/'+String(i).padStart(4,'0')+'.png',Buffer.from(result.frames[i].split(',')[1],'base64'));
   await run('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','24','-i',temp+'/%04d.png','-vf','scale=1600:900:flags=neighbor','-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',new URL(label+'-'+kind+'.mp4',out).pathname],{maxBuffer:1024*1024});
  }finally{await rm(temp,{recursive:true,force:true});}
  const frameCount=result.frames.length;delete result.frames;await writeFile(new URL(label+'-'+kind+'-trace.json',out),JSON.stringify({...result,marks,traceSha256},null,2));reports.push({kind,fixture:result.fixture,stats:result.stats,traceSha256,frameCount,marks});
 }
 if(errors.length)throw Error(errors.join('\n'));
 await writeFile(new URL(label+'-report.json',out),JSON.stringify({baseline:{version:'0.26.0',commit:'a1fdb5a92e82e424915c70676d650f993dc29589'},home:{...stills.home,imageSha256:homeSha256},patches,strips,reports,errors},null,2));console.log('PASS',label,'actor strips, native world stills and 3 deterministic movement/AI clips',reports.map(r=>({kind:r.kind,traceSha256:r.traceSha256,marks:r.marks.length})));
}finally{await browser.close();}
