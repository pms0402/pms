import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld} from '../src/world.js';
import {worldLamps} from '../src/world-lighting.js';
import {CHECKPOINTS,newProfile,restoreProfile} from '../src/data.js';
import {ROUTE_GATES} from '../src/route-data.js';
import {JOURNEYS} from '../src/journey-data.js';

test('high routes end on one clear landing instead of a second inset floor',()=>{
 const w=createWorld();
 for(const [left,right,y]of [[1825,2185,-100],[19050,19410,-180],[26420,26760,-120],[33910,34130,-180]]){
  const ending=w.platforms.filter(p=>p.oneway&&p.x<right&&p.x+p.w>left&&Math.abs(p.y-y)<28);
  assert.equal(ending.length,1,'double floor at '+left);assert.equal(ending[0].y,y);
 }
 const choir=w.platforms.filter(p=>p.x>=9120&&p.x<9480&&p.y===188);
 assert.equal(choir.length,2);assert.equal(choir[0].x+choir[0].w,choir[1].x);
});

test('route barriers stand outside checkpoint equipment and their boss arenas',()=>{
 const w=createWorld();
 for(const gate of w.gates.filter(g=>g.route)){
  assert.ok(w.platforms.some(p=>!p.oneway&&p.y===gate.y+gate.h&&p.x<=gate.x&&p.x+p.w>=gate.x+gate.w));
  for(const c of CHECKPOINTS)assert.ok(c.x<gate.x-45||c.x>gate.x+gate.w+45,gate.id+' overlaps '+c.id);
 }
 assert.equal(ROUTE_GATES.find(g=>g.key==='foundryPower').x,13990);
 assert.equal(ROUTE_GATES.find(g=>g.key==='harborBeacon').x,34240);
});

test('return doors leave an unoccupied permanent landing beside the tower lift',()=>{
 const w=createWorld(),j=JOURNEYS.find(j=>j.id==='coast'),door=w.objects.find(o=>o.id==='coast-return');
 assert.equal(door.x,j.east);assert.equal(j.east,36555);
 const call=w.objects.find(o=>o.id==='tower-lower-call-302');
 assert.ok(door.x-112>call.x+34+8);
 assert.ok(w.platforms.some(p=>p.y===302&&!p.oneway&&p.x<door.x-112&&p.x+p.w>door.x+112));
});

test('every hanging lamp attaches to real permanent masonry with headroom below',()=>{
 const w=createWorld(),lamps=worldLamps(w);assert.ok(lamps.length>12&&lamps.length<50);assert.strictEqual(worldLamps(w),lamps);
 for(const l of lamps){
  assert.ok(w.platforms.includes(l.roof));assert.equal(l.anchor,l.roof.y+l.roof.h);
  assert.ok(l.x>l.roof.x&&l.x<l.roof.x+l.roof.w);assert.equal(l.y-l.anchor,44);
  assert.ok(!l.roof.echo&&!l.roof.bridge&&!l.roof.routeMode&&!l.roof.journey);
  const floor=w.platforms.filter(q=>!q.ceiling&&!q.echo&&q.x<=l.x&&q.x+q.w>=l.x&&q.y>=l.anchor).sort((a,b)=>a.y-b.y)[0];
  assert.ok(floor&&floor.y-l.y>=64,'lamp at head height '+l.x);
 }
});

test('layout changes preserve a valid existing position, progression and scarce resources',()=>{
 const p=newProfile();p.started=true;p.tutorial.state='done';p.position={x:36580,y:302};p.hp=47;p.flasks=1;p.marks=137;p.flags.edran='freed';p.flags.marie='slain';p.routes.wall=true;p.opened=['ash-cache'];
 const prior=structuredClone(p),restored=restoreProfile(p);assert.deepEqual(restored,prior);
});
