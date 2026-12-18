import {assertDialogueStructure} from './dialogue-contract.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Game} from '../src/game.js';
import {BOSS_DEFS,createBoss} from '../src/bosses.js';
import {BOSS_ACTIONS,ACTION_SETS} from '../src/boss-actions.js';
import {BOSS_MOTION,bossPose} from '../src/boss-motion.js';
import {beginNativeBoss} from '../src/boss-runtime.js';
import {newProfile,restoreProfile,SAVE_KEY} from '../src/data.js';
import {STORY_ORDER,ENDING_TITLES,newStory,bossStory,endingStory} from '../src/story.js';
import {NARRATIVE_IDS,narrativeScene} from '../src/narrative.js';
import {solids,moveBody} from '../src/world.js';
import {MARIE_LAYOUT,MARIE_RIG} from '../src/marie-registration.js';
import {mariePose,marieAnchors,marieReleaseAt,marieMatte} from '../src/marie-animation.js';

const baseline=JSON.parse(await readFile(new URL('fixtures/marie-balance-0221.json',import.meta.url))),patterns=Object.keys(baseline.actions),hash=v=>createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
const numbers=(o,keys)=>Object.fromEntries(keys.filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
function scene(phase=1){
 const g=new Game();g.storage=null;g.event=()=>{};g.start();g.profile.started=true;g.profile.tutorial.state='done';g.profile.flags.letter=true;g.profile.flags.edran='freed';g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.world.boss=g.world.bosses.find(e=>e.id==='marie');g.bossActive=true;
 const e=g.world.boss;Object.assign(e,{phase,hp:e.maxHp*(phase===2?.45:1),pattern:null,state:'idle',t:0,vx:0,cooldown:9999,dir:-1});g.resetPlayer({x:e.x-220,y:302});g.p.invulnerable=999;g.paused=false;return{g,e};
}
function simulate(pattern,phase){
 const{g,e}=scene(phase),born=[],fields=new Set(),platforms=new Set(),events=[],trace=[];let seenBorn=0;const spawn=g.spawnShot.bind(g);g.spawnShot=(...args)=>{const value=spawn(...args);born.push({q:g.projectiles.at(-1),x:args[0],y:args[1]});return value;};beginNativeBoss(g,e,pattern);
 const seconds=baseline.cases[pattern+'-p'+phase].seconds;
 for(let n=0;n<Math.ceil(seconds*120);n++){
  // Isolate this controller but leave delayed scheduled attacks and movement live.
  if(e.state==='idle')e.cooldown=9999;g.update(1/120,{});
  for(const b of born.slice(seenBorn)){const q=b.q;if(q.owner==='marie')events.push({tick:n,type:'shot',...numbers(q,['kind','vx','vy','damage','radius','range','bossTempo','destructible']),x:b.x,y:b.y});}seenBorn=born.length;
  for(const f of g.combatFields)if(f.owner==='marie'&&!fields.has(f.id)){fields.add(f.id);events.push({tick:n,type:'field',...numbers(f,['kind','pattern','x','y','w','h','speed','ry','thickness','warning','duration','damage'])});}
  for(const p of g.arenaPlatforms)if(p.owner==='marie'&&!platforms.has(p.id)){platforms.add(p.id);events.push({tick:n,type:'platform',...numbers(p,['x','y','w','h','oneway','life','style'])});}
  trace.push([g.clock,g.p.x,g.p.y,g.p.hp,e.x,e.y,e.hp,e.phase,e.state,e.pattern,e.t,g.p.silenced||0,g.projectiles.filter(q=>q.owner==='marie').map(q=>numbers(q,['kind','x','y','vx','vy','damage','radius','range','life'])),g.combatFields.filter(f=>f.owner==='marie').map(f=>numbers(f,['kind','x','y','w','h','age','warning','duration','damage','speed','ry'])),g.arenaPlatforms.filter(p=>p.owner==='marie').map(p=>numbers(p,['x','y','w','h','age','life','oneway']))]);
 }
 return{g,e,events,traceHash:hash(trace)};
}

test('Marie retains published health, collision body, damage, warnings, clocks, action order and other boss statistics',()=>{
 assert.deepEqual(BOSS_DEFS.marie,baseline.boss);assert.deepEqual(numbers(createBoss('marie'),['x','y','w','h','maxHp']),baseline.body);assert.deepEqual(Object.fromEntries(patterns.map(id=>[id,BOSS_ACTIONS[id]])),baseline.actions);assert.deepEqual(ACTION_SETS.marie,baseline.sets);
 for(const[key,value]of Object.entries({bossDefs:BOSS_DEFS,actions:BOSS_ACTIONS,sets:ACTION_SETS,movement:BOSS_MOTION}))assert.equal(hash(value),baseline.hashes[key],key+' changed');
});
for(const pattern of patterns.filter(p=>p!=='reversePeal'))for(const phase of[1,2])test(pattern+' phase '+phase+' keeps the published native gameplay trace and exact field/projectile/platform releases',()=>{
 const result=simulate(pattern,phase),expected=baseline.cases[pattern+'-p'+phase];assert.deepEqual(result.events,expected.events);assert.equal(result.traceHash,expected.traceHash);
});

test('reverse peal keeps both real scheduled births, warning time, damage, speed and range, including the late return',()=>{
 for(const phase of[1,2]){const actual=simulate('reversePeal',phase).events,expected=baseline.cases['reversePeal-p'+phase].events,withoutOrigin=a=>a.map(({x,y,...rest})=>rest);assert.equal(actual.length,2,'count births before wall removal, not just surviving projectiles');assert.deepEqual(withoutOrigin(actual),withoutOrigin(expected));assert.equal(actual[0].tick,166);assert.equal(actual[1].tick,658);assert.equal(actual[0].y,288);assert.equal(actual[1].y,288);assert.ok(actual[0].vx*actual[1].vx<0);}
});

test('voice stairs remain genuinely collidable exactly when their four original ledges appear',()=>{
 const{g,e}=scene();beginNativeBoss(g,e,'voiceStairs');for(let i=0;i<161;i++)g.update(1/120,{});assert.equal(g.arenaPlatforms.length,0);g.update(1/120,{});assert.equal(g.arenaPlatforms.length,4);
 const expected=baseline.cases['voiceStairs-p1'].events;for(const[p,i]of g.arenaPlatforms.map((p,i)=>[p,i])){assert.deepEqual(numbers(p,['x','y','w','h','oneway','life','style']),Object.fromEntries(Object.entries(expected[i]).filter(([k])=>k!=='tick'&&k!=='type')));assert.ok(solids(g).includes(p));const probe={x:p.x+p.w/2,y:p.y-4,w:20,h:42,vx:0,vy:300,grounded:false};moveBody(probe,.02,[p]);assert.equal(probe.y,p.y);assert.equal(probe.support,p);assert.equal(probe.grounded,true);}
});

test('other bosses keep their phase selections, story structure and saved progression remain unchanged',async()=>{
 // Brag now has its own visual rework and regression fixture; every other
 // boss still retains the phase drawings protected by Marie's original test.
 const actual={};for(const id of Object.keys(BOSS_DEFS).filter(id=>id!=='marie'&&id!=='brag'))for(const phase of[1,2])for(const state of['idle','windup','attack','recover','transition','weakened','dead']){const e=createBoss(id);Object.assign(e,{phase,state,t:state==='attack'?.16:.25,pattern:Object.keys(BOSS_ACTIONS).find(k=>BOSS_ACTIONS[k].owner===id),dead:state==='dead',deathT:.3,stagger:0,hit:0,vx:state==='idle'?20:0,walk:15,gaitPhase:.3,beat:0});const p=bossPose(e);actual[id+'-'+phase+'-'+state]=p?numbers(p,['sheet','row','col','frame','role','size','root','foot']):null;}assert.deepEqual(actual,Object.fromEntries(Object.entries(baseline.otherPoses).filter(([key])=>!key.startsWith('brag-'))));
 assertDialogueStructure('boss',STORY_ORDER.flatMap(id=>['freed','slain'].map(outcome=>bossStory(id,outcome))));assertDialogueStructure('endings',Object.keys(ENDING_TITLES).map(endingStory));assertDialogueStructure('narrative',NARRATIVE_IDS.map(narrativeScene));assert.deepEqual(newStory(),baseline.story.newStory);assert.equal(hash(newProfile()),baseline.story.newProfile);
 assert.equal(SAVE_KEY,baseline.saveKey);const p=newProfile();p.started=true;p.flags.letter=true;p.flags.edran='freed';p.flags.echo=true;p.level=5;p.marks=517;p.points=3;p.flasks=1;p.killed=['e4'];assert.equal(p.version,baseline.profileVersion);assert.deepEqual(restoreProfile(p),p);
});

test('outgoing and returning reverse waves clear the actual cathedral gates in either facing direction',()=>{
 for(const dir of[-1,1]){
  const{g,e}=scene();g.resetPlayer({x:e.x+dir*220,y:302});g.p.invulnerable=999;const births=[];let checked=0;const spawn=g.spawnShot.bind(g);g.spawnShot=(...args)=>{const result=spawn(...args);births.push({q:g.projectiles.at(-1),origin:{x:args[0],y:args[1]}});return result;};beginNativeBoss(g,e,'reversePeal');
  for(let tick=0;tick<680;tick++){if(e.state==='idle')e.cooldown=9999;g.update(1/120,{});for(const b of births.slice(checked)){const q=b.q;assert.ok(q.life>0,'a scheduled wave must not die inside its birth gate');const touches=solids(g).some(w=>!w.oneway&&q.x+q.radius>w.x&&q.x-q.radius<w.x+w.w&&q.y+q.radius>w.y&&q.y-q.radius<w.y+w.h);assert.equal(touches,false,'the visible wave circle clears real stone');b.tick=tick;}checked=births.length;}
  assert.equal(births.length,2);assert.deepEqual(births.map(b=>b.tick),[166,658]);assert.equal(Math.sign(births[0].q.vx),dir);assert.equal(Math.sign(births[1].q.vx),-dir);assert.ok(births.every(b=>b.origin.y===288));
 }
});

test('the existing phase threshold and transition preserve health, collision and the 1.6 second rest window',()=>{
 const{g,e}=scene();e.hp=e.maxHp*.51;e.pattern=null;e.state='idle';const hp=e.hp,body=[e.w,e.h];g.update(1/120,{});assert.equal(e.phase,2);assert.equal(e.state,'transition');assert.equal(e.hp,hp);assert.equal(g.projectiles.length,0);assert.equal(g.combatFields.length,0);const start=g.clock;
 for(let i=0;i<200&&e.state==='transition';i++){g.update(1/120,{});assert.equal(e.hp,hp);assert.deepEqual([e.w,e.h],body);}
 assert.equal(e.state,'idle');assert.ok(g.clock-start>=1.6&&g.clock-start<=1.62);
});

test('second-phase voice stairs still lead into the airborne choir-shard follow-up through the real controller',()=>{
 const{g,e}=scene(2);beginNativeBoss(g,e,'voiceStairs');let next=null;
 for(let i=0;i<900;i++){g.update(1/120,{});if(e.pattern!=='voiceStairs'){next=e.pattern;break;}}
 assert.equal(next,'choirShards');assert.equal(e.state,'windup');assert.ok(e.y<=171,'the follow-up is conducted from the raised voice ledges');assert.equal(g.arenaPlatforms.length,4);
 const shots=[],spawn=g.spawnShot.bind(g);g.spawnShot=(...args)=>{const result=spawn(...args);shots.push(g.projectiles.at(-1));return result;};for(let i=0;i<200&&shots.length<3;i++)g.update(1/120,{});assert.equal(shots.length,3);assert.ok(shots.every(q=>q.kind==='note'&&q.damage===BOSS_ACTIONS.choirShards.damage));
});

test('both newly drawn saint sheets retain a native 192 pixel grid, one sole and a fixed anatomical reference',()=>{
 assert.deepEqual(Object.keys(MARIE_RIG),['marie-rework','marie-awakened']);for(const[id,r]of Object.entries(MARIE_RIG)){assert.deepEqual([r.cols,r.rows,r.size,r.root,r.foot],[8,8,192,96,180]);const l=MARIE_LAYOUT[id],first=l.cells[0][0];assert.ok(Math.abs((first[5]-first[1])*l.scale-94)<.001,'neutral full-body scale');assert.equal(l.bottom,180);
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){const b=r.bounds[row][col];assert.ok(b.every(Number.isFinite));assert.ok(b[0]>=0&&b[1]>=0&&b[0]+b[2]<=192&&b[1]+b[3]<=192,'native pose ink remains inside the cell');assert.equal(b[1]+b[3],180,'hem/sole does not jump between cells');for(const anchor of[r.hands[row][col],r.bells[row][col]])assert.ok(anchor.every(Number.isFinite));}
 }
});

test('each native cast has its own full-body row and reaches the drawn release pose at the real controller beats',()=>{
 const rows={soundRing:1,choirShards:2,silentGround:3,voiceStairs:4,reversePeal:5};for(const phase of[1,2])for(const pattern of patterns){const e=createBoss('marie');Object.assign(e,{phase,pattern,stagger:0,vx:0});const a=BOSS_ACTIONS[pattern],seen=new Set(),roles=new Set();
  for(const[state,duration]of[['windup',a.windup],['attack',a.active],['recover',.32]])for(let i=0;i<=120;i++){Object.assign(e,{state,t:duration*i/120});const p=bossPose(e);assert.equal(p.marie,true);assert.equal(p.sheet,phase===1?'marie-rework':'marie-awakened');assert.deepEqual([p.size,p.root,p.foot],[192,96,180]);assert.equal(p.row,rows[pattern]);seen.add(p.col);roles.add(p.role);}
  assert.ok(seen.size>=6,pattern+' needs distinct drawn preparation, release and recovery poses; a clipped source pose may be omitted');for(const role of['prepare','accelerate','strike','inertia','recover'])assert.ok(roles.has(role),pattern+' '+role);Object.assign(e,{state:'recover',t:.35});assert.equal(mariePose(e).row,0,'cast hands return to the registered neutral body after recovery');const beats=pattern==='choirShards'?[0,.13/1.2,.26/1.2]:[0];for(const beat of beats){Object.assign(e,{state:'attack',t:marieReleaseAt(pattern)+beat+.004});assert.equal(mariePose(e).role,'strike',pattern+' release');}
 }
});

test('hand and bell anchors mirror at the body root without changing their height or moving the actor',()=>{
 const e=createBoss('marie');Object.assign(e,{phase:1,pattern:'soundRing',state:'attack',t:marieReleaseAt('soundRing')+.005,dir:1});const before={x:e.x,y:e.y,w:e.w,h:e.h},right=marieAnchors(e);e.dir=-1;const left=marieAnchors(e);for(const name of['hand','bell']){assert.ok(Math.abs(right[name].x+left[name].x-e.x*2)<1e-8);assert.equal(right[name].y,left[name].y);assert.ok(Math.abs(right[name].x-e.x)<100);assert.ok(right[name].y<e.y&&right[name].y>e.y-120);}assert.deepEqual({x:e.x,y:e.y,w:e.w,h:e.h},before);
 Object.assign(e,{state:'idle',pattern:null,stagger:0,motionClock:8,marieReturnPoseAt:7.8});assert.equal(mariePose(e).role,'return');Object.assign(e,{state:'windup',pattern:'silentGround',t:.2});assert.equal(mariePose(e).role,'prepare','late return cannot conceal a new attack warning');
});

test('source matte cleanup removes only saturated export fringes and retains ivory, skin and tarnished bell metal',()=>{
 for(const c of[[255,0,0],[231,24,28],[250,234,12]])assert.equal(marieMatte(...c),true);for(const c of[[237,229,200],[218,199,177],[175,143,89],[208,180,104],[41,69,75],[16,28,39]])assert.equal(marieMatte(...c),false,c.join(','));
});
