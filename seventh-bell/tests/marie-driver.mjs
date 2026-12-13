import {Game} from '../src/game.js';
import {BOSS_ACTIONS,ACTION_SETS} from '../src/boss-actions.js';
import {BOSS_DEFS,createBoss} from '../src/bosses.js';
import {BOSS_MOTION,bossPose} from '../src/boss-motion.js';

export const MARIE_PATTERNS=['soundRing','choirShards','silentGround','voiceStairs','reversePeal'];
const durations={soundRing:4,choirShards:3.3,silentGround:7,voiceStairs:5,reversePeal:10};
export const MARIE_CASES=[...MARIE_PATTERNS.flatMap(pattern=>[1,2].map(phase=>({id:pattern+'-p'+phase,pattern,phase,seconds:durations[pattern]}))),{id:'transition',phase:1,seconds:2.6},{id:'glide',phase:1,seconds:2.5},{id:'phaseTwoChain',phase:2,pattern:'voiceStairs',seconds:7,naturalFollowup:true}];

export function marieBalance(){
 const d=BOSS_DEFS.marie,e=createBoss('marie');
 return{boss:{...d},body:{w:e.w,h:e.h,maxHp:e.maxHp},movement:{...BOSS_MOTION.marie},actions:Object.fromEntries(MARIE_PATTERNS.map(id=>[id,{...BOSS_ACTIONS[id]}])),sets:ACTION_SETS.marie.map(a=>[...a])};
}
export function prepareMarie(g,scenario){
 Object.assign(g,new Game());g.storage=null;g.event=()=>{};g.start();g.profile.started=true;g.profile.tutorial.state='done';g.profile.flags.letter=true;g.profile.flags.edran='freed';
 g.profile.story.scenes=['homecoming','arrival-1','parley-edran','arrival-2','parley-marie'];
 g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.world.boss=g.world.bosses.find(e=>e.id==='marie');g.bossActive=true;
 const e=g.world.boss;e.phase=scenario.phase;e.hp=e.maxHp*(scenario.phase===2?.45:1);e.pattern=null;e.state='idle';e.t=0;e.vx=0;e.cooldown=1000;e.dir=-1;
 // Reverse-wave inspection stands on an existing cathedral balcony. A ground
 // player consumes a wave even while invulnerable and hides its full travel.
 g.resetPlayer({x:e.x-(scenario.id==='glide'?310:220),y:scenario.pattern==='reversePeal'?210:302});g.p.invulnerable=999;g.paused=false;
 if(scenario.id==='transition')e.hp=e.maxHp*.45;
 return e;
}
const numbers=(o,keys)=>Object.fromEntries(keys.filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
export function marieRecorder(g,e){
 const seenShots=new WeakSet(),seenFields=new Set(),seenPlatforms=new Set(),events=[],births=[],pendingBirths=[],originalSpawn=g.spawnShot;
 const spawn=function(...args){originalSpawn.apply(this,args);if(args[5]==='marie')pendingBirths.push({at:g.clock,q:this.projectiles.at(-1),x:args[0],y:args[1]});};g.spawnShot=spawn;
 return{
  events,births,close(){if(g.spawnShot===spawn)g.spawnShot=originalSpawn;},
  sample(){
   for(const b of pendingBirths.splice(0))births.push({at:b.at,x:b.x,y:b.y,...numbers(b.q,['kind','vx','vy','damage','radius','range','bossTempo','destructible']),aliveAfterTick:g.projectiles.includes(b.q)&&b.q.life>0});
   for(const q of g.projectiles)if(q.owner==='marie'&&!seenShots.has(q)){seenShots.add(q);events.push({at:g.clock,type:'shot',...numbers(q,['kind','x','y','vx','vy','damage','radius','range','life','bossTempo','destructible'])});}
   for(const f of g.combatFields)if(f.owner==='marie'&&!seenFields.has(f.id)){seenFields.add(f.id);events.push({at:g.clock,type:'field',...numbers(f,['kind','pattern','x','y','w','h','speed','ry','thickness','warning','duration','damage'])});}
   for(const p of g.arenaPlatforms)if(p.owner==='marie'&&!seenPlatforms.has(p.id)){seenPlatforms.add(p.id);events.push({at:g.clock,type:'platform',...numbers(p,['x','y','w','h','oneway','life','style'])});}
   return[g.clock,g.p.x,g.p.y,g.p.hp,e.x,e.y,e.hp,e.phase,e.state,e.pattern,e.t,g.p.silenced||0,g.projectiles.filter(q=>q.owner==='marie').map(q=>numbers(q,['kind','x','y','vx','vy','damage','radius','range','life'])),g.combatFields.filter(f=>f.owner==='marie').map(f=>numbers(f,['kind','x','y','w','h','age','warning','duration','damage','speed','ry'])),g.arenaPlatforms.filter(p=>p.owner==='marie').map(p=>numbers(p,['x','y','w','h','age','life','oneway']))];
  }
 };
}
export function mariePoseRecord(e){const p=bossPose(e);return p?{sheet:p.sheet,col:p.col,row:p.row,frame:p.frame,role:p.role,root:p.root,foot:p.foot,size:p.size,pattern:e.pattern}:null;}
