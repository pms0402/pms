import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {newProfile,SAVE_KEY,validProfile} from '../src/data.js';
import {body,overlaps,solids} from '../src/world.js';

for(const [key,x]of [['foundryPower',14005],['harborBeacon',34250]])test('a saved body inside shifted '+key+' door moves locally without changing progress',()=>{
 const raw=newProfile();raw.started=true;raw.tutorial.state='done';raw.position={x,y:302};raw.loss={x,y:302,marks:59};raw.hp=47;raw.flasks=1;raw.marks=137;raw.playtime=22;raw.opened=['ash-cache'];raw.routes.wall=true;assert.ok(validProfile(raw));
 const saved=structuredClone(raw),g=new Game({getItem:k=>k===SAVE_KEY?JSON.stringify(raw):null,setItem(){}}),gate=g.world.gates.find(q=>q.key===key);
 assert.ok(g.migrationNotice);assert.ok(g.p.x<gate.x);assert.equal(g.p.grounded,true);assert.ok(!solids(g).some(q=>!q.oneway&&overlaps(body(g.p),q)));assert.ok(g.profile.loss.x<gate.x);
 for(const k of ['hp','flasks','marks','level','points','flags','opened','quests','talents','routes','abilityReady','checkpoint','playtime'])assert.deepEqual(g.profile[k],saved[k],k);
 assert.equal(g.profile.loss.marks,59);
});

test('an unlocked relocated door does not move an otherwise valid saved position',()=>{
 const raw=newProfile();raw.started=true;raw.tutorial.state='done';raw.position={x:14005,y:302};raw.routes.foundryPower=true;
 const g=new Game({getItem:()=>JSON.stringify(raw),setItem(){}});assert.equal(g.migrationNotice,undefined);assert.deepEqual(g.profile.position,raw.position);assert.equal(g.p.x,raw.position.x);
});

test('a save on the former penultimate wall step stands on its adjusted surface with the same coins',()=>{
 const raw=newProfile();raw.started=true;raw.tutorial.state='done';raw.position={x:1815,y:-27};raw.loss={x:1815,y:-27,marks:59};raw.hp=47;raw.flasks=1;raw.marks=137;
 const g=new Game({getItem:()=>JSON.stringify(raw),setItem(){}});assert.equal(g.p.x,1815);assert.equal(g.p.y,-40);assert.equal(g.p.grounded,true);assert.equal(g.profile.loss.y,-40);assert.equal(g.profile.loss.marks,59);
 assert.deepEqual([g.profile.marks,g.p.hp,g.profile.flasks],[137,47,1]);
});
