import test from 'node:test';
import assert from 'node:assert/strict';
import {bragFieldEffect,bragProjectile,bragEffect,bragPreparation,bragSteelEffect} from '../src/brag-renderer.js';
import {bragCutCue,bragCastCue} from '../src/brag-feedback.js';
import {fieldTouches} from '../src/combat-fields.js';
import {RAMPART_PALETTE} from '../src/pixel-style.js';

function context(){return{draws:[],save(){},restore(){},beginPath(){},rect(...args){this.clipRect=args;},clip(){},fillRect(...args){this.draws.push({args,color:this.fillStyle,alpha:this.globalAlpha});}};}

for(const [kind,w,h]of[['metal',84,11],['lava',230,47],['heat',106,74]])test('Brag '+kind+' keeps warning and active art within its real footprint without advancing the hazard',()=>{
 for(const age of[.4,1.2]){const f=Object.freeze({owner:'brag',kind,x:100,y:200,w,h,age,warning:.75,duration:4,damage:31}),before={...f},c=context();
  assert.equal(bragFieldEffect({c,g:{clock:2}},f),true);assert.deepEqual(c.clipRect,[100,200,w,h]);assert.deepEqual({...f},before);
  assert.ok(c.draws.length>0);assert.ok(c.draws.every(d=>d.args.every(Number.isInteger)),'effects stay on complete native pixels');assert.ok(c.draws.every(d=>RAMPART_PALETTE.includes(d.color)),'same native material ramps');
  assert.equal(fieldTouches(f,{x:130,y:200+h,w:18,h:43}),true);assert.equal(fieldTouches(f,{x:100+w+20,y:200+h,w:18,h:43}),false);
 }
});

test('unrelated bosses and unhandled effects keep their own presentation',()=>{
 const c=context(),r={c,g:{clock:1}};
 assert.equal(bragFieldEffect(r,{owner:'slag',kind:'lava'}),false);assert.equal(bragProjectile(c,{owner:'neris',kind:'ironWeight'},r.g),false);assert.equal(bragProjectile(c,{owner:'brag',kind:'arrow'},r.g),false);
 assert.equal(bragEffect(r,{kind:'bossCastBloom',style:'brag'}),false);assert.equal(bragPreparation(r,{id:'marie',boss:true,state:'windup'}),false);assert.equal(bragSteelEffect(r,{id:'slag',miniboss:true}),false);assert.equal(c.draws.length,0);
});

test('only an accepted hammer contact gets the short impact; a miss adds no pause or camera kick',()=>{
 const sounds=[],g={effects:[],hitstop:.06,shake:3.5,sound:n=>sounds.push(n)},e={id:'brag',boss:true,dir:-1},segment={ax:300,ay:259,bx:251.43,by:274.38};
 assert.equal(bragCutCue(g,e,segment,{x:256,y:270}),true);assert.deepEqual(g.effects[0],{kind:'bragContact',x:256,y:270,dir:-1,life:.18,max:.18});assert.equal(sounds[0],'bragHammer');assert.deepEqual([g.hitstop,g.shake],[.06,3.5]);
 g.hitstop=0;g.shake=0;assert.equal(bragCutCue(g,e,segment,null),true);assert.equal(g.effects[1].kind,'bragMiss');assert.deepEqual([g.effects[1].x,g.effects[1].y],[segment.bx,segment.by]);assert.equal(sounds[1],'bragHammerMiss');assert.deepEqual([g.hitstop,g.shake],[0,0]);
 assert.equal(bragCutCue(g,{id:'edran',boss:true},segment,null),false);assert.equal(g.effects.length,2);
});

test('each Brag cast starts at the hand or chest of the current pose and leaves gameplay values intact',()=>{
 const names={moltenFlow:'bragPour',chainCast:'bragChain',metalSpray:'bragShards',overheat:'bragHeat'};
 for(const [pattern,sound]of Object.entries(names)){
  const e=Object.freeze({id:'brag',boss:true,phase:1,state:'attack',pattern,t:.1,x:300,y:302,dir:1,hp:1700,stagger:0}),sounds=[],g={effects:[],sound:n=>sounds.push(n)},before={...e};
  assert.equal(bragCastCue(g,e),true);assert.equal(g.effects[0].kind,'bragCast');assert.ok(Number.isFinite(g.effects[0].x)&&Number.isFinite(g.effects[0].y));assert.equal(sounds[0],sound);assert.deepEqual({...e},before);
 }
});

test('short contact and miss marks keep the body visible without drawing a second boss',()=>{
 for(const kind of['bragContact','bragMiss','bragCast']){const c=context(),e=Object.freeze({kind,pattern:'metalSpray',x:200.4,y:274.2,dir:1,life:.08,max:.18}),copy={...e};
  assert.equal(bragEffect({c,g:{clock:1}},e),true);assert.deepEqual({...e},copy);assert.ok(c.draws.length<24);assert.ok(c.draws.every(d=>d.args.every(Number.isInteger)));assert.ok(c.draws.every(d=>Math.abs(d.args[0]-e.x)<20&&Math.abs(d.args[1]-e.y)<12));
 }
});
