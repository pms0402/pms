import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {ATTACKS,SAVE_KEY} from '../src/data.js';

const tick=(g,t,input={})=>{for(let i=0;i<Math.ceil(t*120);i++)g.update(1/120,input);};
function scene({gap=38,moving=false,seam=false,solid=false}={}){
 const saved=new Map(),storage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},g=new Game(storage);g.start();
 const top={x:500,y:200,w:160,h:18,oneway:!solid},lower={x:480,y:200+gap,w:200,h:18,oneway:true};
 Object.assign(g.world,{platforms:seam?[{...top,w:60},{...top,x:560,w:100},lower]:[top,lower],enemies:[],minibosses:[],traps:[],gates:[],objects:[],movers:[],waterAreas:[],waterPlatforms:[],routeWalls:[],lift:{x:-500,y:500,w:60,h:12,target:500}});
 if(moving){g.world.platforms=g.world.platforms.filter(q=>q!==top);Object.assign(top,{id:'test-drop-lift',oneway:true,mover:true,bottom:300,top:100,target:300,speed:90,phase:0});g.world.movers.push(top);}
 g.resetPlayer({x:560,y:200});return{g,top,lower,saved,storage};
}

test('down plus jump leaves only the current ledge and lands on a closely stacked lower ledge',()=>{
 for(const gap of [12,38,100]){
  const{g,lower}=scene({gap}),hp=g.p.hp,stamina=g.p.stamina;
  assert.ok(g.press('jump',{down:true}));g.update(1/120,{down:true,jump:true});
  assert.equal(g.p.grounded,false);assert.ok(g.p.y>200&&g.p.vy>0);assert.equal(g.p.coyote,0);assert.equal(g.p.jumpBuffer,0);assert.equal(g.p.action,null);
  tick(g,.8,{down:true,jump:true});assert.equal(g.p.y,lower.y);assert.equal(g.p.support,lower);assert.equal(g.p.grounded,true);assert.equal(g.p.hp,hp);assert.equal(g.p.stamina,stamina);
 }
});
test('a split ledge seam cannot catch the feet during a drop',()=>{
 const{g,lower}=scene({seam:true});assert.ok(g.p.support.oneway);g.press('jump',{down:true});tick(g,.5,{jump:true,down:true});assert.equal(g.p.support,lower);assert.equal(g.p.y,lower.y);
 const running=scene({seam:true}).g;running.resetPlayer({x:550,y:200});running.p.vx=178;
 running.press('jump',{down:true});tick(running,.04,{right:true,down:true,jump:true});assert.equal(running.p.grounded,false);assert.ok(running.p.x>550);assert.ok(running.p.y>200);
});
test('solid floors stay solid even when a one-way ledge overlaps them',()=>{
 const{g,top}=scene();const floor={...top,oneway:false};g.world.platforms.push(floor);
 g.press('jump',{down:true});tick(g,.2,{down:true,jump:true});assert.equal(g.p.y,200);assert.equal(g.p.support,floor);assert.equal(g.p.grounded,true);
 const solid=scene({solid:true}).g;solid.press('jump',{down:true});tick(solid,.04,{jump:true,down:true});assert.ok(solid.p.vy<0);assert.ok(solid.p.y<200);assert.equal(solid.p.dropThrough,null);
});
test('moving lifts release their rider and do not recapture it on the next frame',()=>{
 const{g,top,lower}=scene({gap:100,moving:true});assert.equal(g.p.support,top);
 g.press('jump',{down:true});tick(g,.5,{jump:true,down:true});assert.equal(g.p.support,lower);assert.equal(g.p.y,lower.y);assert.equal(g.p.grounded,true);assert.ok(top.y>200);
});
test('normal jumping, air jumps and down plus attack keep their existing behavior',()=>{
 const{g}=scene();g.press('jump');tick(g,.08,{jump:true});assert.ok(g.p.y<200);assert.ok(g.p.vy<0);assert.equal(g.p.dropThrough,null);
 g.profile.flags.echo=true;g.press('jump',{down:true});g.update(1/120,{jump:true,down:true});assert.equal(g.p.jumps,2);assert.ok(g.p.vy<0);assert.equal(g.p.dropThrough,null);
 assert.ok(g.press('attack',{down:true}));assert.equal(g.p.action.kind,'plunge');
});
test('active attacks and healing block dropping, while attack recovery can be cancelled',()=>{
 for(const kind of ['attack','heal']){
  const{g}=scene();if(kind==='heal')g.p.hp=30;assert.ok(g.press(kind));
  if(kind==='attack')tick(g,ATTACKS.light1.windup+.01);
  g.press('jump',{down:true});g.update(1/120,{jump:true,down:true});assert.equal(g.p.y,200);assert.equal(g.p.grounded,true);assert.equal(g.p.dropThrough,null);
 }
 const{g}=scene();g.press('attack');tick(g,ATTACKS.light1.end+.01);assert.ok(g.canRecover());g.press('jump',{down:true});g.update(1/120,{jump:true});assert.equal(g.p.action,null);assert.ok(g.p.y>200);
});
test('a dropped ledge can be landed on again after an air jump',()=>{
 const{g,top}=scene({gap:100});g.profile.flags.echo=true;g.press('jump',{down:true});tick(g,.09);assert.ok(g.p.y>200);
 g.press('jump');tick(g,.8,{jump:true});assert.equal(g.p.support,top);assert.equal(g.p.y,top.y);assert.equal(g.p.dropThrough,null);
});
test('drop collision exclusions are transient and reset on respawn, reload and travel',()=>{
 const{g,storage,saved}=scene();g.press('jump',{down:true});g.update(1/120);assert.ok(g.p.dropThrough);g.save();assert.ok(!saved.get(SAVE_KEY).includes('dropThrough'));
 const restored=new Game(storage);assert.equal(restored.p.dropThrough,null);assert.equal(restored.p.jumpDown,false);
 g.respawn();assert.equal(g.p.dropThrough,null);assert.equal(g.p.jumpDown,false);
 g.world.enemies=[];g.world.minibosses=[];const station=g.world.objects.find(o=>o.type==='workshop');g.resetPlayer(station);g.profile.rested.push('gate');g.profile.marks=100;
 g.p.dropThrough={surfaces:[],time:.45};g.p.jumpDown=true;assert.equal(g.travelReason('gate'),null);assert.ok(g.travel('gate'));assert.equal(g.p.dropThrough,null);assert.equal(g.p.jumpDown,false);
});
