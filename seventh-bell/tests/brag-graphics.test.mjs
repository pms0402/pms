import test from 'node:test';
import assert from 'node:assert/strict';
import {BRAG_LAYOUT,BRAG_RIG} from '../src/brag-registration.js';
import {bragPose,bragFrame,bragAnchors,bragReleaseAt} from '../src/brag-animation.js';
import {bragCombatSegment} from '../src/brag-contact.js';
import {createBoss} from '../src/bosses.js';
import {BOSS_ACTIONS} from '../src/boss-actions.js';

const sheets=['brag-forged','brag-overheated','brag-reactions','brag-stride'];
const e=()=>({...createBoss('brag'),phase:1,native:true,stagger:0,hit:0,vx:0,state:'idle',pattern:null});

test('four full-body atlases retain one native grid, one sole and a single scale per sheet',()=>{
 assert.deepEqual(Object.keys(BRAG_RIG),sheets);let cells=0;
 for(const[id,r]of Object.entries(BRAG_RIG)){
  assert.deepEqual([r.size,r.root,r.foot],[192,96,180]);
  assert.deepEqual([r.cols,r.rows],id==='brag-forged'||id==='brag-overheated'?[8,8]:[6,4]);
  const l=BRAG_LAYOUT[id],first=l.cells[0][0];assert.ok(Math.abs((first[5]-first[1])*l.scale-116)<.001,id+' neutral body height');
  assert.equal(l.bottom,180);
  for(let row=0;row<r.rows;row++)for(let col=0;col<r.cols;col++){
   const b=r.bounds[row][col];assert.ok(b.every(Number.isFinite));assert.ok(b[0]>=0&&b[1]>=0&&b[0]+b[2]<=192&&b[1]+b[3]<=192,id+' '+row+':'+col);
   assert.ok(Math.abs(b[1]+b[3]-180)<.002,'sole anchor '+id);
   for(const point of[r.hammers[row][col],r.hands[row][col],r.chests[row][col]])assert.ok(point.every(Number.isFinite));cells++;
  }
 }
 assert.equal(cells,176);
});

test('the two clipped source fists cannot be selected by live animation',()=>{
 for(const phase of[1,2]){
  const boss={...e(),phase};const p=bragFrame(boss,4,3,'accelerate');assert.equal(p.col,2);
  assert.ok(BRAG_RIG[p.sheet].sourceMargins[4][3][2]<=1,'the skipped source cell is recorded explicitly');
 }
});

test('the hammer uses sixteen real body drawings and every cast keeps preparation, strike and recovery',()=>{
 for(const phase of[1,2])for(const pattern of['anvilStrike','chainCast','moltenFlow','metalSpray','overheat']){
  const boss={...e(),phase,pattern},a=BOSS_ACTIONS[pattern],drawings=new Set(),roles=new Set();
  for(const[state,duration]of[['windup',a.windup],['attack',a.active],['recover',.333]])for(let i=0;i<200;i++){
   Object.assign(boss,{state,t:duration*i/200});const p=bragPose(boss);assert.equal(p.brag,true);assert.equal(p.sheet,phase===1?'brag-forged':'brag-overheated');
   drawings.add(p.row+':'+p.col);roles.add(p.role);assert.notEqual(p.row===4&&p.col===3,true);
  }
  assert.equal(drawings.size,pattern==='anvilStrike'?16:pattern==='chainCast'?7:8,pattern);
  for(const role of['prepare','accelerate','strike','inertia','recover'])assert.ok(roles.has(role),pattern+' '+role);
  Object.assign(boss,{state:'attack',t:bragReleaseAt(pattern)+.001});assert.equal(bragPose(boss).role,'strike');
 }
});

test('walking uses twenty-four authored poses without changing the body scale or sole',()=>{
 for(const phase of[1,2]){const boss={...e(),phase,vx:40},frames=new Set();
  for(let n=0;n<24;n++){boss.gaitPhase=(n+.1)/24;const p=bragPose(boss);assert.equal(p.sheet,'brag-stride');assert.equal(p.role,'walk');assert.deepEqual([p.size,p.root,p.foot],[192,96,180]);frames.add(p.row+':'+p.col);}
  assert.equal(frames.size,24);
 }
});

test('the drawn hammer contact is within three native pixels of the unchanged collision endpoint',()=>{
 for(const phase of[1,2])for(const dir of[-1,1]){const boss={...e(),phase,dir,x:16010,y:302,state:'attack',pattern:'anvilStrike',t:bragReleaseAt('anvilStrike')+.001};
  const old=structuredClone(boss),point=bragAnchors(boss).hammer,hit=bragCombatSegment(boss,85);assert.ok(Math.hypot(point.x-hit.bx,point.y-hit.by)<3,'hand-drawn hammer vs canonical contact');assert.deepEqual(boss,old);
 }
});

test('quenching, spared and death reactions use one complete reaction body; unknown legacy attacks retain their fallback',()=>{
 const boss={...e(),state:'recover',pattern:'overheat',stagger:1.2,cooledUntil:10,wasHot:false};assert.equal(bragPose(boss).sheet,'brag-reactions');assert.equal(bragPose(boss).row,1);assert.equal(bragPose(boss).role,'parry');
 for(const state of['weakened','freed']){Object.assign(boss,{state,stagger:0});assert.equal(bragPose(boss).row,2);}
 Object.assign(boss,{dead:true,deathT:2});assert.equal(bragPose(boss).row,3);assert.equal(bragPose(boss).col,5);
 assert.equal(bragPose({...e(),pattern:'hammer'}),null);assert.equal(bragPose({...e(),id:'marie'}),null);
});
