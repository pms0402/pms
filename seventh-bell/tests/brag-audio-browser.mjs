import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {launchBrowser,engine} from './browser-engine.mjs';

// A fixed published baseline prevents a later commit from comparing itself.
// Manual replay needs this repository's a748923 (0.24.0) in local git history.
const BASELINE='a74892397414ddec4d354adb4211500cebb969e9';
const run=promisify(execFile),base=process.env.BASE_URL||'http://127.0.0.1:4191/',out=new URL('../test-results/brag-audio/',import.meta.url);
await mkdir(out,{recursive:true});
const {stdout:beforeSource}=await run('git',['show',BASELINE+':seventh-bell/src/audio.js'],{cwd:new URL('../',import.meta.url).pathname,maxBuffer:128*1024});
function wave(samples,rate){
 const b=Buffer.alloc(44+samples.length*2);b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(samples.length*2,40);
 for(let i=0;i<samples.length;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),44+i*2);return b;
}
const browser=await launchBrowser(),errors=[];
try{
 const p=await browser.newPage();p.on('pageerror',e=>errors.push(e.message));
 await p.exposeFunction('saveBragAudio',async({name,rate,samples})=>writeFile(new URL(engine+'-'+name+'.wav',out),wave(samples,rate)));
 await p.route('**/brag-audio-fixture.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><title>Brag original Web Audio verification</title>'}));
 // Keeping the baseline module under /src preserves its original imports.
 await p.route('**/src/brag-audio-baseline.js',r=>r.fulfill({contentType:'text/javascript',body:beforeSource}));
 await p.goto(base+'brag-audio-fixture.html');
 const result=await p.evaluate(async()=>{
  const {Audio:After}=await import('./src/audio.js'),{Audio:Before}=await import('./src/brag-audio-baseline.js');
  const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext,rate=22050,seconds=1.2;
  const rms=(data,from,to)=>{const start=Math.floor(from*rate),end=Math.floor(to*rate);let energy=0;for(let i=start;i<end;i++)energy+=data[i]*data[i];return Math.sqrt(energy/Math.max(1,end-start));};
  async function render(Implementation,name,style,{muted=false,duck=false}={}){
   const ctx=new Offline(1,Math.round(rate*seconds),rate),a=new Implementation();a.ctx=ctx;a.master=ctx.createGain();a.master.gain.value=.8;a.master.connect(ctx.destination);a.ambience=ctx.createGain();a.ambience.gain.value=1;a.ambience.connect(a.master);a.muted=muted;
   if(duck)a.marieAcoustics({bossActive:true,world:{boss:{id:'marie',dead:false}},combatFields:[{owner:'marie',kind:'silence',age:1,warning:.75,duration:2}]});
   a.play(name,style);const buffer=await ctx.startRendering(),samples=buffer.getChannelData(0);
   const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',samples))].map(v=>v.toString(16).padStart(2,'0')).join('');let peak=0,low=0,lowEnergy=0;const coefficient=1-Math.exp(-2*Math.PI*180/rate);
   for(const value of samples){peak=Math.max(peak,Math.abs(value));low+=coefficient*(value-low);lowEnergy+=low*low;}
   return{samples,hash,peak,rms:rms(samples,0,seconds),lowBandRms:Math.sqrt(lowEnergy/samples.length),early:rms(samples,0,.06),tail:rms(samples,.12,.28)};
  }
  const cues=[];for(const name of ['bragHammer','bragHammerMiss','bragChain','bragPour','bragShards','bragHeat']){
   const data=await render(After,name);await window.saveBragAudio({name,rate,samples:Array.from(data.samples)});const {samples,...metrics}=data;cues.push({name,...metrics});
  }
  const baseline=[];
  const legacy=[['edranBlade'],['edranGround'],['edranArmor'],['marieRing'],['marieReverse'],['bossPrepare','leonel'],['bossSwing','arkein'],['bossSlam','neris'],['bossCast','carillon'],['bossSlam','brag'],['swing'],['jump'],['hurt'],['parryHit'],['bellPulse']];
  for(const[name,style]of legacy){
   const before=await render(Before,name,style),after=await render(After,name,style);let maxDelta=0;
   for(let i=0;i<before.samples.length;i++)maxDelta=Math.max(maxDelta,Math.abs(before.samples[i]-after.samples[i]));
   baseline.push({name,style:style||null,beforeHash:before.hash,afterHash:after.hash,hashEqual:before.hash===after.hash,maxDelta,rmsBefore:before.rms,rmsAfter:after.rms});
  }
  const muted=[];for(const name of cues.map(c=>c.name)){const data=await render(After,name,undefined,{muted:true});muted.push({name,peak:data.peak});}
  const normal=await render(After,'bragHammer'),ducked=await render(After,'bragHammer',undefined,{duck:true});let duckDelta=0;for(let i=0;i<normal.samples.length;i++)duckDelta=Math.max(duckDelta,Math.abs(normal.samples[i]-ducked.samples[i]));
  return{rate,seconds,cues,baseline,muted,duckDelta,fixture:{offlineSynthesis:true,masterGain:.8,limiterBypassedForWaveformComparison:true,physicalSpeakerListening:false}};
 });
 assert.equal(result.cues.length,6);assert.equal(new Set(result.cues.map(c=>c.hash)).size,6);
 assert.ok(result.cues.every(c=>Number.isFinite(c.peak)&&c.peak>.002&&c.peak<.15&&c.early>0),'six audible, non-clipping waveforms');
 const hammer=result.cues.find(c=>c.name==='bragHammer'),miss=result.cues.find(c=>c.name==='bragHammerMiss');assert.ok(hammer.peak>miss.peak*1.2&&hammer.lowBandRms>miss.lowBandRms*2&&hammer.tail>miss.tail*2,'an accepted hammer impact carries more low-frequency body and tail than a missed swing');
 assert.ok(result.baseline.every(c=>c.maxDelta<1e-7&&Math.abs(c.rmsBefore-c.rmsAfter)<1e-8),'existing cue waveforms remain unchanged within render precision');
 assert.ok(result.muted.every(c=>c.peak===0),'mute silences every new cue');assert.ok(result.duckDelta<1e-7,'ambience silence never attenuates Brag combat cues');assert.deepEqual(errors,[]);
 await writeFile(new URL(engine+'.json',out),JSON.stringify({baselineCommit:BASELINE,...result},null,2));
 console.log('PASS',engine,'six real Brag waveforms, impact/miss contrast, muted silence, unattenuated combat bus and 15 unchanged legacy cues',JSON.stringify({peaks:result.cues.map(c=>[c.name,c.peak]),baselineExact:result.baseline.filter(c=>c.hashEqual).length,baselineCount:result.baseline.length,duckDelta:result.duckDelta}));
}finally{await browser.close();}
