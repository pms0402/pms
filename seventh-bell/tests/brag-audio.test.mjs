import test from 'node:test';
import assert from 'node:assert/strict';
import {Audio} from '../src/audio.js';

const CUES=['bragHammer','bragHammerMiss','bragChain','bragPour','bragShards','bragHeat'];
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
function unlocked(fn){const previous=globalThis.window;globalThis.window={AudioContext:Context};try{const a=new Audio();a.unlock();return fn(a);}finally{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;}}

test('Brag audio is safe before user unlock and does not allocate audio data before a context exists',()=>{
 const a=new Audio();for(const cue of CUES)assert.doesNotThrow(()=>a.play(cue));
 assert.equal(a.ctx,null);assert.equal(a.buffers.size,0);
});

test('mute blocks all new Brag voices and unmute resumes their normal combat output',()=>unlocked(a=>{
 a.setMuted(true);const before=a.ctx.nodes.length;
 for(const cue of CUES)a.play(cue);
 assert.equal(a.ctx.nodes.length,before);assert.deepEqual(a.master.gain.events.at(-1),['target',0,2,.03]);
 a.setMuted(false);assert.deepEqual(a.master.gain.events.at(-1),['target',.8,2,.03]);
 for(const cue of CUES){
  const index=a.ctx.nodes.length;a.play(cue);const gains=a.ctx.nodes.slice(index).filter(n=>n.kind==='gain');
  assert.ok(gains.length>0,cue+' should schedule sound after unmute');
  assert.ok(gains.every(n=>n.connections.includes(a.master)),cue+' must retain readable combat routing');
 }
}));

test('hammer, missed swing, chain, pour, shards and heat have distinct phrases without falling through to generic swings',()=>{
 const a=new Audio(),phrases=[];
 a.bossSound=()=>assert.fail('Brag-specific event must not also play a generic boss voice');
 for(const cue of CUES){
  const phrase=[];for(const primitive of ['noise','impact','tone'])a[primitive]=(...args)=>phrase.push([primitive,...args]);
  a.play(cue);assert.ok(phrase.length>=2,cue+' has a complete material cue');phrases.push(JSON.stringify(phrase));
 }
 assert.equal(new Set(phrases).size,CUES.length);
});

test('existing boss events still reach their original voice with the same style argument',()=>{
 const a=new Audio(),calls=[];a.bossSound=(...args)=>calls.push(args);
 for(const style of ['edran','marie','brag','leonel','arkein','neris','carillon'])for(const event of ['bossPrepare','bossSwing','bossSlam','bossCast'])a.play(event,style);
 assert.equal(calls.length,28);
 assert.deepEqual(calls, ['edran','marie','brag','leonel','arkein','neris','carillon'].flatMap(style=>['bossPrepare','bossSwing','bossSlam','bossCast'].map(event=>[event,style])));
});

test('Brag cues do not alter the current score, master level, or the ambience-only silence state',()=>unlocked(a=>{
 const g={bossActive:true,world:{boss:{id:'marie',dead:false}},combatFields:[{owner:'marie',kind:'silence',age:1,warning:.75,duration:2}]};
 a.marieAcoustics(g);const state=structuredClone(g),master=[...a.master.gain.events],ambience=[...a.ambience.gain.events];
 assert.equal(a.ambienceTarget,.3);
 for(const cue of CUES)a.play(cue);
 assert.equal(a.ambienceTarget,.3);assert.deepEqual(a.master.gain.events,master);assert.deepEqual(a.ambience.gain.events,ambience);assert.deepEqual(g,state);
}));
