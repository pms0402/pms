import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,solids,moveBody} from '../src/world.js';
import {Game} from '../src/game.js';
import {OBJECT_PLACEMENTS,applyWorldPlacement} from '../src/world-placement.js';
import {CHECKPOINTS,newProfile,restoreProfile} from '../src/data.js';
import {JOURNEYS,mainChapter} from '../src/journey-data.js';

const object=(w,id)=>{const o=w.objects.find(o=>o.id===id);assert.ok(o,id);return o;};
const permanentAt=(w,x,y)=>w.platforms.find(p=>!p.journey&&!p.ceiling&&!p.echo&&!p.routeMode&&!p.bridge&&x>=p.x&&x<=p.x+p.w&&Math.abs(p.y-y)<.01);
const withoutXY=o=>{const{x,y,...rest}=o;return rest;};

test('authored placement repairs preserve every object key, reward, mechanism and checkpoint',()=>{
 const w=createWorld(),before=structuredClone(w),p=newProfile(),save=structuredClone(p);
 assert.equal(applyWorldPlacement(w),w);
 assert.deepEqual(w,before,'placement is idempotent');
 assert.deepEqual(restoreProfile(save),save,'existing save format remains intact');
 const mechanics=structuredClone({platforms:w.platforms,gates:w.gates,movers:w.movers,lift:w.lift,traps:w.traps,enemies:w.enemies,bosses:w.bosses});
 // Reapply to the same scene with arbitrary stale dressing coordinates. Only
 // authored dressing positions can change; inventory and machinery are opaque.
 for(const[id]of OBJECT_PLACEMENTS)object(w,id).x-=1;
 const keys=w.objects.map(withoutXY),decor=w.scenery.map(withoutXY);
 applyWorldPlacement(w);
 assert.deepEqual(w.objects.map(withoutXY),keys);
 assert.deepEqual(w.scenery.map(withoutXY),decor);
 assert.deepEqual({platforms:w.platforms,gates:w.gates,movers:w.movers,lift:w.lift,traps:w.traps,enemies:w.enemies,bosses:w.bosses},mechanics);
 for(const c of CHECKPOINTS){const shrine=w.objects.find(o=>o.type==='shrine'&&o.checkpoint===c.id);assert.deepEqual([shrine.x,shrine.y],[c.x,c.y]);}
 assert.deepEqual(p,save);
});

test('relocated characters and rewards stand on permanent floors and guides remain in protected arrival bays',()=>{
 const w=createWorld();
 for(const[id]of OBJECT_PLACEMENTS){const o=object(w,id);assert.ok(permanentAt(w,o.x,o.y),id+' needs a permanent landing');}
 for(const o of w.objects.filter(o=>o.storyGuide)){
  assert.ok(w.sanctuaries.some(z=>o.x>=z.x&&o.x<z.x+z.w&&o.y>=z.y&&o.y<z.y+z.h),o.id+' stays inside a protected bay');
  assert.equal(mainChapter(o.x),CHECKPOINTS.find(c=>c.id===o.checkpoint).chapter);
 }
 for(const d of w.scenery){if(!['statue','archiveShelf','dockcargo','beacon','gearwheel'].includes(d.type))continue;assert.ok(permanentAt(w,d.x,d.y),d.type+' '+d.x+' is not suspended in a pit/wall');}
});

test('arrival doors have a separate footprint from guides, dockkeeper and shrine silhouettes',()=>{
 const w=createWorld(),characters=w.objects.filter(o=>o.storyGuide||o.id==='dockkeeper');
 for(const j of JOURNEYS){const door=w.objects.find(o=>o.type==='journey-door'&&o.connection===j.id&&o.side==='east');assert.ok(door);
  // A conservative 220px portal envelope covers the measured ink widths of
  // these source doors; the regular NPC envelope also includes its cane.
  for(const npc of characters.filter(n=>mainChapter(n.x)===j.to&&n.y===door.y))assert.ok(Math.abs(npc.x-door.x)>=145,j.id+' / '+npc.id+' overlap');
 }
 for(const npc of characters)for(const shrine of w.objects.filter(o=>o.type==='shrine'&&o.y===npc.y))assert.ok(Math.abs(npc.x-shrine.x)>=75,npc.id+' covers '+shrine.id);
 for(const npc of characters)for(const station of w.objects.filter(o=>['workshop','journey-call'].includes(o.type)&&o.y===npc.y))assert.ok(Math.abs(npc.x-station.x)>=65,npc.id+' covers '+station.id);
});

test('tower lens, notes and reward are distinct from both fixed call posts and the return lever',()=>{
 const w=createWorld(),ids=['tower-upper-call--1000','route-tower-cache','conductor-notes','tower-lens','tower-return-lever','tower-return-call--1000'];
 // Bounds are measured from actual source ink, with call art cropped to its
 // 54px rendered height rather than mistaking it for a 54px square.
 const extent={chest:[-25.11,25.11],lectern:[-31.58,28.90],towerlens:[-30.25,35.75],'route-lever':[-21.49,25],'journey-call':[-32.76,32.76]};
 const placed=ids.map(id=>object(w,id)).sort((a,b)=>a.x-b.x);
 assert.deepEqual([object(w,ids[0]).x,object(w,ids[5]).x],[36473,36807],'the original lift-call stops stay fixed');
 for(let i=1;i<placed.length;i++){const a=placed[i-1],b=placed[i],gap=b.x+extent[b.type][0]-(a.x+extent[a.type][1]);assert.ok(gap>=6,a.id+' / '+b.id+' need separate silhouettes, got '+gap);}
 for(const id of ['archive-booklift-call--180','route-archive-cache'])assert.equal(object(w,id).y,-180);
 const call=object(w,'archive-booklift-call--180'),cache=object(w,'route-archive-cache');assert.ok(call.x-32.76-(cache.x+25.11)>=10);
});

test('relocated connection-part chest still gives the original reward once and saves the same opened key',()=>{
 const g=new Game();g.storage=null;g.profile.started=true;g.profile.tutorial.state='done';g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.paused=false;
 const o=object(g.world,'ash-cache');g.resetPlayer({x:o.x,y:o.y});const marks=g.profile.marks,points=g.profile.points;
 assert.equal(g.nearest()?.id,'ash-cache');assert.equal(g.interact(),true);
 assert.equal(g.profile.marks,marks+40);assert.equal(g.profile.points,points+1);assert.ok(g.profile.opened.includes('ash-cache'));
 assert.equal(g.interact(),false);assert.equal(g.profile.marks,marks+40);
 assert.ok(restoreProfile(g.profile));
});

test('the tower entrance call post stays on solid ground and recalls the original lift from its upper stop',()=>{
 const g=new Game();g.storage=null;g.profile.started=true;g.profile.tutorial.state='done';g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.paused=false;
 const call=object(g.world,'tower-lower-call-302'),machine=g.world.movers.find(m=>m.id===call.machine),door=object(g.world,'coast-return');
 assert.equal(call.target,302);assert.equal(machine.x,36275);assert.deepEqual([machine.top,machine.bottom,machine.speed],[-120,302,105]);
 assert.ok(permanentAt(g.world,call.x,call.y));assert.ok(door.x-112-(call.x+32.76)>=8,'real arch ink and call-post ink need a visible gap');
 machine.y=-120;machine.target=-120;g.resetPlayer({x:call.x,y:call.y});g.p.grounded=true;g.p.support=permanentAt(g.world,call.x,call.y);
 assert.equal(g.nearest()?.id,call.id);assert.equal(g.interact(),true);assert.equal(machine.target,302);assert.equal(g.profile.machines['tower-lower'].target,302);
});

test('cathedral choir floor joins at one height and the bell rope stands on the real continuous top',()=>{
 const g=new Game(),w=g.world,rope=object(w,'choir-rope'),left=w.platforms.find(p=>p.x===9120&&p.y===188),right=w.platforms.find(p=>p.x===9370&&p.y===188);
 assert.ok(left&&right);assert.equal(left.x+left.w,right.x);assert.equal(rope.y,188);
 g.profile.tutorial.state='done';g.p.x=rope.x;const platform=permanentAt(w,rope.x,rope.y);assert.ok(platform);
 const walker={x:rope.x-15,y:188,w:22,h:48,vx:80,vy:1,grounded:true};
 for(let i=0;i<50;i++){walker.vy+=1100/120;moveBody(walker,1/120,solids(g));assert.equal(walker.y,188);assert.equal(walker.grounded,true);}
 assert.ok(walker.x>right.x,'the old raised seam no longer creates a second top');
});
