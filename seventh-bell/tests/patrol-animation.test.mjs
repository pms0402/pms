import test from 'node:test';
import assert from 'node:assert/strict';
import {patrolPose,PATROL_CLIP_TIMING,PATROL_WALK_FRAMES} from '../src/patrol-animation.js';
import {ACTOR_RIG} from '../src/actor-registration.js';
import {SPECIES} from '../src/enemy-species.js';

const soldier=extra=>({type:'patrol',state:'idle',vx:0,walk:0,gaitPhase:0,t:0,dead:false,hit:0,stagger:0,...extra});
const cell=p=>p.sheet+':'+p.row+':'+p.col;

test('patrol stepping uses one ordered eight-pose cycle and wraps at contact',()=>{
 const cells=new Set();
 for(let n=0;n<PATROL_WALK_FRAMES;n++){
  const p=patrolPose(soldier({vx:46,shielding:true,gaitPhase:n/PATROL_WALK_FRAMES}));
  assert.equal(p.sheet,'patrol-coherent-play');assert.equal(p.gait,true);assert.equal(p.frame,n);assert.equal(p.role,'walk');assert.equal(p.row,0);cells.add(cell(p));
 }
 assert.equal(cells.size,8);
 assert.equal(cell(patrolPose(soldier({vx:46,gaitPhase:1}))),cell(patrolPose(soldier({vx:46,gaitPhase:0}))));
 assert.equal(patrolPose(soldier({gaitSettling:true,gaitPhase:.31})).gait,true);
});

test('a stopped soldier holds his feet and guard instead of cycling between crouches',()=>{
 for(const shielding of [false,true]){
  const a=patrolPose(soldier({shielding,motionClock:0})),b=patrolPose(soldier({shielding,motionClock:1}));
  assert.equal(a.gait,false);assert.equal(a.role,shielding?'guard':'idle');assert.equal(cell(a),cell(b));
 }
 assert.equal(patrolPose(soldier({state:'guard'})).col,2);
});

test('thrust and low cut each load before contact and keep steel extended while damaging',()=>{
 for(const beat of [0,1]){
  const prep=beat?.48:.76;
  const loaded=patrolPose(soldier({state:'windup',beat,prep,t:prep*.7}));
  assert.equal(loaded.role,'prepare');assert.equal(loaded.col,2);
  assert.equal(patrolPose(soldier({state:'windup',beat,prep,t:prep*.95})).role,'accelerate');
  for(const t of [0,.02,.07,.16,.249]){
   const p=patrolPose(soldier({state:'attack',beat,t}));
   assert.equal(p.row,beat?2:1);assert.ok([4,5].includes(p.col));assert.equal(p.role,beat?'low-strike':'strike');
   const reach=p.steelLength*(1+.09/.815),angle=p.angle*Math.PI/180;
   const tip={x:p.hand[0]-p.root+Math.cos(angle)*reach,y:p.hand[1]-p.foot+Math.sin(angle)*reach};
   assert.ok(Math.abs(tip.x-SPECIES.patrol.reach)<4,'visible contact reaches the unchanged damaging segment');
   assert.ok(Math.abs(tip.y+(beat?17:32))<3,'contact drawing follows the actual attack height');
  }
 }
 assert.equal(patrolPose(soldier({state:'windup',beat:1,prep:.48,t:0})).role,'withdraw');
 const end=patrolPose(soldier({state:'recover',beat:1,t:PATROL_CLIP_TIMING.recovery}));
 assert.equal(end.role,'ready');assert.equal(cell(end),cell(patrolPose(soldier())));
});

test('hurt interrupts an attack and death finishes on the intact prone pose',()=>{
 for(const extra of [{state:'attack',stagger:.32},{state:'attack',hit:.13}])assert.equal(patrolPose(soldier(extra)).role,'hurt');
 const a=patrolPose(soldier({dead:true,state:'attack',stagger:.5,deathT:0})),b=patrolPose(soldier({dead:true,deathT:20}));
 assert.equal(a.row,7);assert.equal(a.col,0);assert.equal(b.col,4);assert.equal(b.role,'death');
 for(let n=0;n<150;n++)assert.notEqual(patrolPose(soldier({dead:true,deathT:n/120})).col,5);
});

test('visual selection never advances AI state or borrows another species animation',()=>{
 for(const state of ['idle','guard','windup','attack','recover'])for(const beat of [0,1])for(const t of [0,.01,.17,.48,.76,1,8]){
  const e=soldier({state,beat,t,prep:.76,shielding:true,vx:state==='idle'?46:0}),before=structuredClone(e),p=patrolPose(e),rig=ACTOR_RIG[p.sheet];
  assert.deepEqual(e,before);assert.ok(p.row>=0&&p.row<rig.rows);assert.ok(p.col>=0&&p.col<rig.cols);
  for(const key of ['size','root','foot','coordinateSize'])assert.ok(Number.isFinite(p[key]),key);
  assert.equal(p.steelLength,44,'weapon length is fixed across every living drawing');
 }
 for(const extra of [{type:'crossbow'},{boss:true},{miniboss:true},{training:true}])assert.equal(patrolPose(soldier(extra)),null);
});
