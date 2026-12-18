import test from 'node:test';import assert from 'node:assert/strict';
import {CameraMotion} from '../src/camera.js';
import {Game} from '../src/game.js';
import {newProfile,validProfile} from '../src/data.js';
import {mapScope} from '../src/kingdom-map.js';
import {JOURNEYS} from '../src/journey-data.js';
import {terrainRow} from '../src/terrain-art.js';
import {combatContact} from '../src/contact-feedback.js';
import {Audio} from '../src/audio.js';
import {SOUNDSCAPES,soundscapeAt} from '../src/soundscape.js';
import {guideLines,NARRATIVE_ORDER} from '../src/narrative.js';
import {FOE_POSES} from '../src/foe-pose-registration.js';
import {SPECIES,nativeEnemyPose} from '../src/enemy-species.js';

test('small jumps keep their landing surface in view, deep falls and lifts remain visible',()=>{
 const cam=new CameraMotion(),p={y:302,vx:0,grounded:true};cam.reset(p);const ground=cam.update(p,1/60,360).y;
 p.grounded=false;p.y=230;assert.equal(cam.update(p,1/60,360).y,ground);
 p.y=90;assert.ok(cam.update(p,1/60,360).y<ground-80);
 p.y=478;assert.ok(cam.update(p,1/60,360).y>ground+80);
 p.grounded=true;p.y=-120;for(let i=0;i<90;i++)cam.update(p,1/60,360);assert.ok(Math.abs(cam.floor+120)<.001);
});
test('camera look-ahead follows real travel and damps reversal without changing physics',()=>{
 const cam=new CameraMotion(),p={x:100,y:302,vx:178,grounded:true};const saved=structuredClone(p);cam.reset(p);
 for(let i=0;i<60;i++)cam.update(p,1/60,360);assert.ok(cam.look>30&&cam.look<=34);assert.deepEqual(p,saved);
 p.vx=-178;const before=cam.look;cam.update(p,1/60,360);assert.ok(cam.look>0&&cam.look<before);
 const x=cam.follow(100,600,1/60);assert.ok(x>100&&x<160);cam.reset({...p,y:478});assert.equal(cam.floor,478);
});
test('regional terrain changes its architecture while physical collider data remains unchanged',()=>{
 for(const[x,row]of[[100,0],[7000,1],[14000,2],[20000,3],[28000,4],[33000,5],[38000,6]]){const q={x,y:302,w:180,h:18},old=structuredClone(q);assert.equal(terrainRow(q),row);assert.deepEqual(q,old);}
 assert.equal(terrainRow({x:7000,y:302,mover:true}),7);assert.equal(terrainRow({x:400,y:302,material:'archive'}),3);
});
test('the existing map focuses on the current region and traversed corridors without revealing later chapters',()=>{
 const g=new Game(),profile=structuredClone(g.profile);assert.equal(mapScope(g).known,1);assert.ok(mapScope(g).right-mapScope(g).left<=1800);
 for(const j of JOURNEYS){g.p.x=j.start+700;const view=mapScope(g);assert.equal(view.left,j.start);assert.equal(view.right,j.end);assert.equal(view.chapter,j.from);}
 assert.deepEqual(g.profile,profile);assert.ok(validProfile(g.profile));
});
test('all 21 species use one anatomical scale and grounded source sole anchors through their existing attacks',()=>{
 for(const d of Object.values(SPECIES)){const rig=FOE_POSES[d.id];assert.equal(rig.rows.flat().length,18);
  for(const state of ['windup','attack','recover']){const e={type:d.id,state,t:.05,prep:d.windup,beat:0,stagger:0},old=structuredClone(e),pose=nativeEnemyPose(e);assert.equal(pose.size,d.id==='patrol'?128:rig.size);if(d.id==='patrol')assert.deepEqual([pose.root,pose.foot],[64,120]);assert.ok(Number.isFinite(pose.root));assert.ok(pose.foot>0&&pose.foot<=128);assert.deepEqual(e,old);}
 }
});
test('steel feedback uses the accepted body contact and exact sound time without modifying health or hitstop',()=>{
 const sounds=[],g={p:{dir:1,hp:73},clock:4,hitstop:.06,effects:[],sound:n=>sounds.push([n,g.clock])},e={x:50,y:100,w:20,h:40,hp:400};
 assert.ok(combatContact(g,e,'light3',{x:40,y:77}));assert.deepEqual([g.effects[0].x,g.effects[0].y,g.effects[0].seed],[40,77,4]);assert.deepEqual(sounds,[['steelSlam',4]]);assert.equal(g.hitstop,.06);assert.equal(g.p.hp,73);assert.equal(e.hp,400);assert.equal(combatContact(g,e,'heavy',{x:NaN,y:1}),false);
});
test('footsteps follow actual grounded contact, stay silent in air and do not mutate the game',()=>{
 const a=new Audio(),played=[];a.noise=(...v)=>played.push(v);a.impact=()=>{};
 const p={x:0,y:302,vx:130,grounded:true,gait:{phase:.45,cycles:0}},g={p,clock:0,paused:false};a.footsteps(g,{from:1});
 p.x=5;p.gait.phase=.55;g.clock=.04;const before=structuredClone(g);a.footsteps(g,{from:1});assert.equal(played.length,1);assert.deepEqual(g,before);
 p.grounded=false;p.x=10;p.gait.phase=.1;p.gait.cycles=1;g.clock=.08;a.footsteps(g,{from:1});assert.equal(played.length,1);
 assert.equal(new Set(SOUNDSCAPES.map(v=>v.notes.join())).size,7);assert.equal(soundscapeAt({from:2,to:3,mix:.4}).t,.4);
});
test('return visits react to the local boss outcome without leaking the later truth',()=>{
 const p=newProfile();p.flags.edran='freed';const early=guideLines(p,2).join();assert.ok(!early.includes('미래'));assert.ok(!early.includes('스스로'));
 p.flags.marie='freed';assert.match(guideLines(p,2)[0],/이름을 말했어/);p.flags.marie='slain';assert.match(guideLines(p,2)[0],/말을 못/);
 for(const id of NARRATIVE_ORDER)p.flags[id]='freed';p.flags.ending='night';assert.match(guideLines(p,2)[0],/집집마다 불/);
});
