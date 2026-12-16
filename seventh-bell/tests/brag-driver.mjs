import {Game} from '../src/game.js';
import {BOSS_ACTIONS,ACTION_SETS} from '../src/boss-actions.js';
import {BOSS_DEFS,createBoss} from '../src/bosses.js';
import {BOSS_MOTION,bossPose} from '../src/boss-motion.js';

export const BRAG_PATTERNS=['anvilStrike','chainCast','moltenFlow','metalSpray','overheat'];
const seconds={anvilStrike:4,chainCast:7,moltenFlow:8.5,metalSpray:5,overheat:8.5};
export const BRAG_CASES=[
 ...BRAG_PATTERNS.flatMap(pattern=>[1,2].map(phase=>({id:pattern+'-p'+phase,pattern,phase,seconds:seconds[pattern]}))),
 {id:'transition',phase:1,seconds:2.6},
 {id:'walk-p1',phase:1,seconds:3.2},{id:'walk-p2',phase:2,seconds:3.2},
 {id:'coolant',phase:2,pattern:'overheat',seconds:5,coolant:true},
 {id:'phaseTwoChain',phase:2,pattern:'chainCast',seconds:6,naturalFollowup:true}
];
export const numbers=(o,keys)=>Object.fromEntries(keys.filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
export function bragBalance(){
 const d=BOSS_DEFS.brag,e=createBoss('brag');
 return{boss:{...d},body:numbers(e,['x','y','w','h','maxHp']),movement:{...BOSS_MOTION.brag},actions:Object.fromEntries(BRAG_PATTERNS.map(id=>[id,{...BOSS_ACTIONS[id]}])),sets:ACTION_SETS.brag.map(a=>[...a])};
}
export function prepareBrag(g,scenario){
 Object.assign(g,new Game());g.storage=null;g.event=()=>{};g.start();g.profile.started=true;g.profile.tutorial.state='done';g.profile.flags.letter=true;
 g.profile.flags.edran='freed';g.profile.flags.marie='freed';g.profile.flags.echo=true;g.profile.flags.voice=true;
 g.profile.story.scenes=['homecoming','arrival-1','parley-edran','arrival-2','parley-marie','arrival-3','parley-brag'];
 g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.world.boss=g.world.bosses.find(e=>e.id==='brag');g.bossActive=true;
 const e=g.world.boss;Object.assign(e,{phase:scenario.phase,hp:e.maxHp*(scenario.phase===2?.45:1),pattern:null,state:'idle',t:0,vx:0,cooldown:1000,dir:-1});
 const right=scenario.pattern==='chainCast'||scenario.id.startsWith('walk');
 const x=scenario.coolant?g.world.objects.find(o=>o.id==='arena-coolant').x:e.x+(right?310:-110);
 g.resetPlayer({x,y:302});g.p.invulnerable=999;g.paused=false;g.bragFixtureActions=[];
 if(scenario.id==='transition')e.hp=e.maxHp*.45;
 return e;
}
export function stepBrag(g,e,scenario,tick){
 g.paused=false;
 if(scenario.coolant&&tick===240){const nearest=g.nearest()?.id,ok=g.press('interact');g.bragFixtureActions.push({tick,type:'interact',nearest,ok});}
 if(!scenario.naturalFollowup&&e.state==='idle')e.cooldown=1000;
 g.update(1/120,{});
}
export function bragRecorder(g,e){
 const events=[],births=[],pending=[],shots=new WeakSet(),fields=new Set(),steels=new Set(),originalSpawn=g.spawnShot;
 const spawn=function(...args){const result=originalSpawn.apply(this,args);if(args[5]==='brag')pending.push({at:g.clock,q:this.projectiles.at(-1),x:args[0],y:args[1]});return result;};g.spawnShot=spawn;
 return{events,births,close(){if(g.spawnShot===spawn)g.spawnShot=originalSpawn;},sample(){
  for(const b of pending.splice(0))births.push({at:b.at,x:b.x,y:b.y,...numbers(b.q,['kind','vx','vy','damage','radius','range','bossTempo','destructible']),aliveAfterTick:g.projectiles.includes(b.q)&&b.q.life>0});
  for(const q of g.projectiles)if(q.owner==='brag'&&!shots.has(q)){shots.add(q);events.push({at:g.clock,type:'shot',...numbers(q,['kind','x','y','vx','vy','damage','radius','range','life','bossTempo','destructible','tether','outRange','returnSpeed','holdTime'])});}
  for(const f of g.combatFields)if(f.owner==='brag'&&!fields.has(f.id)){fields.add(f.id);events.push({at:g.clock,type:'field',...numbers(f,['kind','pattern','x','y','w','h','warning','duration','damage','flow','limit','follow'])});}
  if(e.steel&&!steels.has(e.steel.at)){steels.add(e.steel.at);events.push({at:g.clock,type:'steel',...numbers(e.steel,['ax','ay','bx','by','radius','kind','max'])});}
  return[g.clock,g.p.x,g.p.y,g.p.hp,e.x,e.y,e.hp,e.phase,e.state,e.pattern,e.t,e.stagger,e.overheatUntil||0,e.cooledUntil||0,e.exhaustedUntil||0,!!e.anchorOut,e.followup||null,e.steel?numbers(e.steel,['ax','ay','bx','by','life','at','radius','kind']):null,
   g.projectiles.filter(q=>q.owner==='brag').map(q=>numbers(q,['kind','x','y','vx','vy','damage','radius','range','life','hold','returning','stuck','distance'])),g.combatFields.filter(f=>f.owner==='brag').map(f=>numbers(f,['kind','x','y','w','h','age','warning','duration','damage','flow','limit','follow']))];
 }};
}
export function bragPoseRecord(e){const p=bossPose(e);return p?{sheet:p.sheet,col:p.col,row:p.row,frame:p.frame,role:p.role,root:p.root,foot:p.foot,size:p.size,pattern:e.pattern}:null;}
