import test from 'node:test';
import assert from 'node:assert/strict';
import {patrolPose,PATROL_CLIP_TIMING} from '../src/patrol-animation.js';
import {ACTOR_RIG} from '../src/actor-registration.js';

const soldier=extra=>({type:'patrol',state:'idle',vx:0,walk:0,gaitPhase:0,t:0,dead:false,hit:0,stagger:0,...extra});
const cell=p=>p.row+':'+p.col;

test('a moving patrol keeps 24 distance-driven poses even while holding a shield',()=>{
 const cells=new Set();
 for(let n=0;n<24;n++){
  const p=patrolPose(soldier({vx:46,shielding:true,gaitPhase:n/24}));
  assert.equal(p.sheet,'patrol-coherent');assert.equal(p.gait,true);assert.equal(p.frame,n);assert.equal(p.role,'walk');cells.add(cell(p));
 }
 assert.equal(cells.size,24);
 assert.equal(cell(patrolPose(soldier({vx:46,gaitPhase:1}))),cell(patrolPose(soldier({vx:46,gaitPhase:0}))),'walk wraps at the original contact');
 assert.equal(patrolPose(soldier({gaitSettling:true,gaitPhase:.31})).gait,true,'a braking step can finish');
});

test('a stopped patrol breathes or braces instead of walking in place',()=>{
 for(const shielding of [false,true]){
  const a=patrolPose(soldier({shielding,motionClock:0})),b=patrolPose(soldier({shielding,motionClock:1}));
  assert.equal(a.gait,false);assert.equal(a.row,shielding?5:0);assert.equal(a.role,shielding?'guard':'idle');assert.notEqual(a.col,b.col);
 }
});

test('the active AI state starts with the contact drawing and all 24 authored attack poses are reachable',()=>{
 const prep=.48,cells=new Set(),add=(state,t)=>{const p=patrolPose(soldier({state,t,prep}));cells.add(cell(p));return p;};
 for(let n=0;n<6;n++)assert.equal(add('windup',prep*.8*(n+.5)/6).role,'prepare');
 for(let n=0;n<2;n++)assert.equal(add('windup',prep*(.8+.2*(n+.5)/2)).role,'accelerate');
 const first=add('attack',0);assert.equal(first.row,1);assert.equal(first.col,2);assert.equal(first.role,'strike');
 for(let n=0;n<4;n++)assert.equal(add('attack',PATROL_CLIP_TIMING.active*(n+.5)/4).role,'strike');
 for(let n=0;n<6;n++)assert.equal(add('recover',PATROL_CLIP_TIMING.inertia*(n+.5)/6).role,'inertia');
 for(let n=0;n<6;n++)assert.equal(add('recover',PATROL_CLIP_TIMING.inertia+(PATROL_CLIP_TIMING.recovery-PATROL_CLIP_TIMING.inertia)*(n+.5)/6).role,'recover');
 assert.equal(cells.size,24);
 assert.equal(add('recover',20).col,5,'the completed follow-through holds until the AI returns to idle');
});

test('hurt and death use their own finite cells with precedence over an interrupted attack',()=>{
 for(const extra of [{state:'attack',stagger:.32},{state:'attack',hit:.13}]){
  const p=patrolPose(soldier(extra));assert.equal(p.row,6);assert.equal(p.col,0);assert.equal(p.role,'hurt');
 }
 const a=patrolPose(soldier({dead:true,state:'attack',stagger:.5,deathT:0})),b=patrolPose(soldier({dead:true,deathT:20}));
 assert.equal(a.row,7);assert.equal(a.col,0);assert.equal(b.row,7);assert.equal(b.col,4);assert.equal(b.role,'death');
 for(let n=0;n<150;n++)assert.notEqual(patrolPose(soldier({dead:true,deathT:n/120})).col,5,'the edge-clipped source fall is excluded');
});

test('the existing low second hit uses the lower blade drawings without changing its timer',()=>{
 const e=soldier({state:'attack',beat:1,t:0}),copy=structuredClone(e),p=patrolPose(e);
 assert.equal(p.row,2);assert.equal(p.col,0);assert.equal(p.role,'low-strike');assert.deepEqual(e,copy);
 assert.equal(patrolPose(soldier({state:'recover',beat:1,t:0})).col,4);
});

test('visual selection preserves the AI and keeps every pose inside its measured atlas',()=>{
 for(const state of ['idle','guard','windup','attack','recover'])for(const t of [0,.01,.17,.48,.76,1,8]){
  const e=soldier({state,t,prep:.76,shielding:true,vx:state==='idle'?46:0}),before=structuredClone(e),p=patrolPose(e),rig=ACTOR_RIG[p.sheet];
  assert.deepEqual(e,before);assert.ok(p.row>=0&&p.row<rig.rows);assert.ok(p.col>=0&&p.col<rig.cols);
  for(const key of ['size','root','foot','coordinateSize'])assert.ok(Number.isFinite(p[key]),key);
 }
 for(const extra of [{type:'crossbow'},{boss:true},{miniboss:true},{training:true}])assert.equal(patrolPose(soldier(extra)),null);
});
