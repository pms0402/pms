import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,body,overlaps} from '../src/world.js';
import {JOURNEYS} from '../src/journey-data.js';
import {Game} from '../src/game.js';
import {enterJourney} from '../src/journey-world.js';

const journey=id=>JOURNEYS.find(j=>j.id===id);
const propAt=(world,id,dx)=>world.journeyScenery.find(d=>d.journey===id&&d.x===journey(id).start+dx);
const supports=(world,o)=>world.platforms.filter(p=>p.journey===o.journey&&!p.ceiling&&p.x<=o.x&&p.x+p.w>o.x&&Math.abs(p.y-o.y)<.001);

test('passage monuments, mine supports and lighthouse stand on their actual stair tread',()=>{
 const world=createWorld();
 for(const[id,dx,expected]of[['pilgrim',780,422],['undermine',550,434],['undermine',790,434],['coast',680,122],['postern',530,482],['postern',1695,482]]){
  const d=propAt(world,id,dx);assert.ok(d,`${id} ${dx}`);assert.equal(d.y,expected,`${id} ${dx} ground anchor`);assert.ok(supports(world,d).length);
 }
 for(const d of world.journeyScenery)assert.ok(supports(world,d).length,`${d.journey} prop ${d.x} floats above or sinks below a surface`);
});

test('wide mine frames and the lighthouse occupy level bays clear of stairs and the hoist shaft',()=>{
 const world=createWorld(),mine=journey('undermine'),frames=world.journeyScenery.filter(d=>d.journey===mine.id&&d.art===21),hoist=world.movers.find(m=>m.id==='journey-mine-hoist');assert.equal(frames.length,3);
 for(const d of frames){assert.ok(supports(world,d).some(p=>p.x<=d.x-80&&p.x+p.w>=d.x+80));assert.ok(d.x+80<hoist.x);}
 for(const[id,dx]of[['pilgrim',780],['coast',680]]){const d=propAt(world,id,dx);assert.ok(supports(world,d).some(p=>p.x<=d.x-35&&p.x+p.w>=d.x+35));}
 assert.equal(world.journeyScenery.some(d=>d.journey==='coast'&&d.art===15&&d.x<journey('coast').start+540),false);
});

test('all three large cliff masses support the deck from behind while retaining the real floor anchor',()=>{
 const world=createWorld(),rocks=world.journeyScenery.filter(d=>d.art===12);
 assert.equal(rocks.length,3);assert.ok(rocks.every(d=>d.belowDeck&&supports(world,d).length));
 assert.deepEqual(rocks.map(d=>[d.journey,d.x-journey(d.journey).start,d.y]),[['postern',530,482],['postern',1070,482],['coast',1440,302]]);
 assert.ok(world.journeyScenery.filter(d=>d.belowDeck).every(d=>d.art===12));
 const bridge=world.platforms.find(q=>q.journey==='postern'&&q.x===journey('postern').start+790);assert.deepEqual([bridge.y,bridge.w,bridge.h],[482,660,28]);
});

test('freight repair bridge has one readable deck, grounded rail fragments and a reachable return latch',()=>{
 const world=createWorld(),j=journey('freight'),bridge=world.platforms.find(p=>p.journey===j.id&&p.x===j.start+670&&p.oneway),rails=world.journeyScenery.filter(d=>d.journey===j.id&&d.art===7),rail=propAt(world,j.id,710),latch=world.objects.find(o=>o.id==='freight-rail-latch-return');
 assert.equal(bridge.y,280);assert.equal(bridge.w,110);assert.equal(rail.y,bridge.y);assert.ok(rails.every(d=>d.size<=36&&supports(world,d).length));
 assert.equal(latch.y,bridge.y);assert.ok(latch.x>=bridge.x+18&&latch.x<=bridge.x+bridge.w-18);assert.ok(supports(world,latch).length);
 // Existing cart has a 52px block at its wheels. Its base remains on the
 // lower floor instead of incorrectly snapping on top of its own collider.
 assert.equal(propAt(world,j.id,485).y,302);
});

test('cliff east doorway and its return spawn share the permanent 482px landing',()=>{
 const g=new Game(),j=journey('postern');g.profile.tutorial.state='done';g.profile.flags.arkein='freed';g.profile.flags.letter=true;g.profile.story.seen=[];g.bossActive=false;
 const door=g.world.objects.find(o=>o.id==='postern-leave-east');assert.equal(door.y,482);assert.ok(supports(g.world,door).length);
 assert.equal(enterJourney(g,j,'east'),true);assert.equal(g.p.y,482);assert.equal(g.p.grounded,true);assert.equal(g.p.lastSafe.y,482);
 assert.equal(g.world.platforms.some(q=>q.journey===j.id&&q.mapBoundary&&overlaps(body(g.p),q)),false);
 assert.ok(Math.abs(door.x-g.p.x)<90);assert.equal(g.profile.journeys.postern,false);
});

test('each passage still has exactly two usable exits, embedded in its existing end walls',()=>{
 const world=createWorld();
 for(const j of JOURNEYS){
  const doors=world.objects.filter(o=>o.journey===j.id&&o.type==='journey-exit');assert.equal(doors.length,2);
  for(const side of['west','east']){
   const door=doors.find(o=>o.side===side),wall=world.platforms.find(q=>q.journey===j.id&&q.boundarySide===side);assert.ok(wall);assert.ok(door.x>=wall.x&&door.x<=wall.x+wall.w);
   const x=side==='west'?wall.x+wall.w+9:wall.x-9;
   assert.ok(Math.abs(door.x-x)<60,`${j.id} ${side} doorway cannot be reached from the wall face`);assert.ok(supports(world,door).length);
  }
 }
});
