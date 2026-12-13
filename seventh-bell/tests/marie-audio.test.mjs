import test from 'node:test';
import assert from 'node:assert/strict';
import {Audio} from '../src/audio.js';
import {attackSeconds} from '../src/boss-tempo.js';

const parameter=()=>({value:0,events:[],setValueAtTime(v,t){this.events.push(['set',v,t]);},linearRampToValueAtTime(v,t){this.events.push(['linear',v,t]);},exponentialRampToValueAtTime(v,t){this.events.push(['exponential',v,t]);},setTargetAtTime(v,t,tau){this.events.push(['target',v,t,tau]);}});
class Context{
 constructor(){this.currentTime=2;this.sampleRate=1000;this.nodes=[];this.destination=this.node('destination');}
 node(kind){const n={kind,connections:[],connect(next){this.connections.push(next);return next;},start(t){this.started=t??0;},stop(t){this.stopped=t;}};this.nodes.push(n);return n;}
 createGain(){return Object.assign(this.node('gain'),{gain:parameter()});}
 createDynamicsCompressor(){return Object.assign(this.node('compressor'),Object.fromEntries(['threshold','knee','ratio','attack','release'].map(k=>[k,parameter()])));}
 createOscillator(){return Object.assign(this.node('oscillator'),{frequency:parameter()});}
 createBiquadFilter(){return Object.assign(this.node('filter'),{frequency:parameter()});}
 createBufferSource(){return this.node('buffer-source');}
 createBuffer(channels,length){const samples=new Float32Array(length);return{getChannelData:()=>samples};}
 resume(){this.resumed=true;}
}
function withAudio(fn){const old=globalThis.window;globalThis.window={AudioContext:Context};try{const a=new Audio();a.unlock();return fn(a);}finally{if(old===undefined)delete globalThis.window;else globalThis.window=old;}}
function game(age=.75){return{p:{x:0,y:302,vx:0,grounded:true,gait:{phase:0,cycles:0}},clock:1,paused:false,bossActive:true,world:{boss:{id:'marie',dead:false}},combatFields:[{owner:'marie',kind:'silence',age,warning:.75,duration:2}]};}

test('Marie silence ducks only the ambience bus at its real field lifetime and leaves combat routing intact',()=>withAudio(a=>{
 const g=game(.749),master=a.master,ambience=a.ambience;assert.equal(master.gain.value,.8);assert.deepEqual(ambience.connections,[master]);
 a.footsteps(g,{from:2});assert.equal(a.ambienceTarget,1);g.combatFields[0].age=.75;const state=structuredClone(g);a.footsteps(g,{from:2});assert.equal(a.ambienceTarget,.3);assert.deepEqual(g,state);assert.deepEqual(ambience.gain.events.at(-1),['target',.3,2,.09]);assert.deepEqual(master.gain.events,[]);
 const count=ambience.gain.events.length;a.footsteps(g,{from:2});assert.equal(ambience.gain.events.length,count,'steady silence does not reschedule the envelope every frame');
 const before=a.ctx.nodes.length;a.play('marieRing');const emitted=a.ctx.nodes.slice(before).filter(n=>n.kind==='gain');assert.ok(emitted.length>=3);assert.ok(emitted.every(n=>n.connections.includes(master)),'readable attack cue bypasses the hushed score bus');
 g.combatFields[0].age=2.75;a.footsteps(g,{from:2});assert.equal(a.ambienceTarget,1);assert.deepEqual(ambience.gain.events.at(-1),['target',1,2,.32]);
}));

test('existing score layers use unity ambience routing while Foley, other bosses and mute retain their master output',()=>withAudio(a=>{
 let first=a.ctx.nodes.length;a.update(true,false,null,{from:2,to:2,mix:0});let emitted=a.ctx.nodes.slice(first).filter(n=>n.kind==='gain');assert.ok(emitted.length>=3);assert.ok(emitted.every(n=>n.connections.includes(a.ambience)));assert.equal(a.ambience.gain.value,1);
 first=a.ctx.nodes.length;a.play('bossSlam','brag');emitted=a.ctx.nodes.slice(first).filter(n=>n.kind==='gain');assert.ok(emitted.length>=3);assert.ok(emitted.every(n=>n.connections.includes(a.master)));
 const g=game();g.world.boss.id='leonel';a.footsteps(g,{from:4});assert.equal(a.ambienceTarget,1,'an unrelated boss does not adopt Marie acoustics');
 a.setMuted(true);assert.deepEqual(a.master.gain.events.at(-1),['target',0,2,.03]);first=a.ctx.nodes.length;a.play('marieReverse');assert.equal(a.ctx.nodes.length,first,'mute blocks every new Marie oscillator');a.setMuted(false);assert.deepEqual(a.master.gain.events.at(-1),['target',.8,2,.03]);assert.equal(a.ambience.gain.value,1);
}));

test('the five Marie casts have distinct quiet phrases and choir tones follow the existing three projectile beats',()=>{
 const a=new Audio(),phrases=new Map();for(const name of ['marieRing','marieShards','marieSilence','marieStairs','marieReverse']){const calls=[];a.tone=(...args)=>calls.push(['tone',...args]);a.noise=()=>assert.fail('Marie casts should not fall through to generic swing noise');a.impact=(...args)=>calls.push(['impact',...args]);a.swellBell=(...args)=>calls.push(['swell',...args]);a.play(name);assert.ok(calls.length>=2);phrases.set(name,calls);}
 assert.equal(new Set([...phrases.values()].map(v=>JSON.stringify(v))).size,5);const notes=phrases.get('marieShards').filter(c=>c[0]==='tone'&&c[4]===.011);assert.deepEqual(notes.map(c=>c[5]),[0,attackSeconds(.13),attackSeconds(.26)]);assert.deepEqual(notes.map(c=>c[1]),[587.33,698.46,880]);
});

test('Marie audio is safe before unlock and a live silence field survives unlock without changing the game',()=>{
 const a=new Audio(),g=game();Object.freeze(g.combatFields[0]);Object.freeze(g.combatFields);Object.freeze(g.world.boss);Object.freeze(g.world);Object.freeze(g.p.gait);Object.freeze(g.p);Object.freeze(g);a.footsteps(g,{from:2});assert.equal(a.ambienceTarget,.3);for(const name of ['marieRing','marieShards','marieSilence','marieStairs','marieReverse'])assert.doesNotThrow(()=>a.play(name));
 const old=globalThis.window;globalThis.window={AudioContext:Context};try{a.unlock();assert.equal(a.ambience.gain.value,.3);assert.equal(a.master.gain.value,.8);}finally{if(old===undefined)delete globalThis.window;else globalThis.window=old;}
});
