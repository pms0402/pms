import {soundscapeAt,stepSurface} from './soundscape.js';
import {attackSeconds} from './boss-tempo.js';
// Original Web Audio score and Foley; no third-party samples.
const BOSS_VOICES={
 edran:{body:98,edge:1568,air:1900},marie:{body:293.66,edge:1174.66,air:3100},
 brag:{body:65.4,edge:1046.5,air:1150},leonel:{body:220,edge:1760,air:4300},
 arkein:{body:146.83,edge:2349.3,air:2200},neris:{body:110,edge:880,air:1450},
 carillon:{body:73.42,edge:1648,air:1750}
};
export class Audio{
 constructor(){this.ctx=null;this.muted=false;this.regionMix=null;this.next=0;this.step=0;this.buffers=new Map();this.foot={player:null,phase:0,cycles:0,x:0};this.ambienceTarget=1;}
 unlock(){if(!this.ctx){this.ctx=new(window.AudioContext||window.webkitAudioContext)();this.master=this.ctx.createGain();this.ambience=this.ctx.createGain();this.ambience.gain.value=this.ambienceTarget;this.ambience.connect(this.master);this.limiter=this.ctx.createDynamicsCompressor();this.limiter.threshold.value=-12;this.limiter.knee.value=12;this.limiter.ratio.value=5;this.limiter.attack.value=.003;this.limiter.release.value=.2;this.master.connect(this.limiter).connect(this.ctx.destination);this.master.gain.value=this.muted?0:.8;}this.ctx.resume();}
 setMuted(value){this.muted=value;if(this.ctx)this.master.gain.setTargetAtTime(value?0:.8,this.ctx.currentTime,.03);}
 footsteps(g,environment){
  this.marieAcoustics(g);
  const p=g.p,old=this.foot,phase=p.gait?.phase||0,cycles=p.gait?.cycles||0;
  if(old.player===p&&g.clock>old.clock&&!g.paused&&!p.dead&&p.grounded&&!p.action&&!p.hurt&&Math.abs(p.x-old.x)>0&&Math.abs(p.vx)>30&&Math.abs(p.x-old.x)<30&&Math.floor((cycles+phase)*2)!==Math.floor((old.cycles+old.phase)*2)){
   const material=stepSurface(environment,p);this.noise(.035,.016,material==='wood'?550:material==='iron'?1800:1100);this.impact(material==='wood'?105:material==='iron'?185:85,.045,.008);
  }
  this.foot={player:p,phase,cycles,x:p.x,clock:g.clock};
 }
 // The silence spell hushes the cathedral score, not readable combat cues.
 marieAcoustics(g){
  const silent=!!(g.bossActive&&g.world?.boss?.id==='marie'&&!g.world.boss.dead&&(g.combatFields||[]).some(f=>f.owner==='marie'&&f.kind==='silence'&&f.age>=f.warning&&f.age<f.warning+f.duration));
  const target=silent?.3:1;if(target===this.ambienceTarget)return;this.ambienceTarget=target;
  if(this.ctx&&this.ambience)this.ambience.gain.setTargetAtTime(target,this.ctx.currentTime,silent?.09:.32);
 }
 output(ambient=false){return ambient&&this.ambience?this.ambience:this.master||this.ctx.destination;}
 tone(hz,dur,type='sine',volume=.025,delay=0,ambient=false){if(!this.ctx||this.muted)return;const t=this.ctx.currentTime+delay,o=this.ctx.createOscillator(),v=this.ctx.createGain();o.type=type;o.frequency.value=hz;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(volume,t+.025);v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v).connect(this.output(ambient));o.start(t);o.stop(t+dur+.02);}
 noise(duration,volume,cutoff,ambient=false){if(!this.ctx||this.muted)return;const key=duration+':'+this.ctx.sampleRate;let buffer=this.buffers.get(key);if(!buffer){buffer=this.ctx.createBuffer(1,Math.ceil(this.ctx.sampleRate*duration),this.ctx.sampleRate);const data=buffer.getChannelData(0);let seed=43177;for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;data[i]=((seed>>>0)/4294967295*2-1)*(1-i/data.length);}if(this.buffers.size>=24)this.buffers.delete(this.buffers.keys().next().value);this.buffers.set(key,buffer);}const source=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),gain=this.ctx.createGain();source.buffer=buffer;filter.type='lowpass';filter.frequency.value=cutoff;gain.gain.value=volume;source.connect(filter).connect(gain).connect(this.output(ambient));source.start();}
 impact(hz,dur,volume,ambient=false){if(!this.ctx||this.muted)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),v=this.ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.64,t+dur);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(volume,t+.002);v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v).connect(this.output(ambient));o.start(t);o.stop(t+dur+.01);}
 bossSound(name,style){
  const p=BOSS_VOICES[style]||BOSS_VOICES.carillon;
  if(name==='bossPrepare'){
   this.tone(p.body*2,.24,'sine',.009);this.impact(p.edge,.065,.006);return;
  }
  if(name==='bossSwing'){
   this.noise(.085,.046,p.air);this.impact(p.body,.11,.022);this.impact(p.edge,.055,.011);return;
  }
  if(name==='bossSlam'){
   this.noise(.14,.07,p.air*.7);this.impact(p.body*.7,.22,.032);
   this.tone(p.edge,.22,'sine',.011);this.tone(p.edge*1.48,.16,'sine',.005,.025);return;
  }
  this.noise(style==='leonel'?.06:.09,.023,p.air);
  this.tone(p.body*2,.3,'sine',.014);this.tone(p.edge,.23,'sine',.009);
  if(['marie','carillon'].includes(style))this.tone(p.edge*1.5,.36,'sine',.005,.035);
  if(style==='brag'||style==='neris')this.impact(p.body,.14,.019);
 }
 // Small bells and two close sine voices keep Marie fragile and distinct
 // from armour blows. These are original synthesis, without recorded samples.
 marieSound(name){
  if(name==='marieRing'){
   this.tone(293.66,.86,'sine',.018);this.tone(587.33,.62,'sine',.008);
   this.tone(879.5,.48,'sine',.004,.012);this.impact(1174.66,.055,.004);return;
  }
  if(name==='marieShards'){
   for(const[i,hz]of[587.33,698.46,880].entries()){
    const delay=attackSeconds(i*.13);this.tone(hz,.28,'sine',.011,delay);this.tone(hz*1.003,.32,'sine',.0035,delay);
   }return;
  }
  if(name==='marieSilence'){
   this.tone(293.66,.26,'sine',.008);this.tone(146.83,.44,'sine',.006,.045);this.tone(220,.36,'sine',.002,.08);return;
  }
  if(name==='marieStairs'){
   for(const[i,hz]of[293.66,440,587.33,659.25].entries())this.tone(hz,.42,'sine',.007-i*.0007,attackSeconds(i*.035));return;
  }
  if(name==='marieReverse'){
   this.swellBell(293.66,.42,.013);this.swellBell(587.33,.39,.006,.025);
   this.tone(1174.66,.26,'sine',.004,.36);return;
  }
 }
 swellBell(hz,dur,volume,delay=0){
  if(!this.ctx||this.muted)return;const t=this.ctx.currentTime+delay,o=this.ctx.createOscillator(),v=this.ctx.createGain();o.type='sine';o.frequency.value=hz;
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(volume,t+dur*.78);v.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(v).connect(this.output());o.start(t);o.stop(t+dur+.02);
 }
 // Weighty iron, dry links and a low furnace roar are original synthesis.
 // These cues are invoked only by Brag's own accepted presentation events.
 bragSound(name){
  if(name==='bragHammer'){
   this.noise(.085,.055,1700);this.impact(82.4,.2,.028);this.tone(622.25,.15,'triangle',.007,.014);return;
  }
  if(name==='bragHammerMiss'){
   this.noise(.105,.03,900);this.impact(70,.06,.005);return;
  }
  if(name==='bragChain'){
   this.noise(.07,.018,2900);this.impact(180,.1,.009);
   for(const[i,hz]of[1450,1234,1760].entries())this.tone(hz,.055+i*.005,'triangle',.008-i*.002,i*.045);return;
  }
  if(name==='bragPour'){
   this.noise(.36,.027,850);this.impact(50,.2,.012);this.tone(98,.45,'sine',.005);return;
  }
  if(name==='bragShards'){
   this.noise(.04,.035,3400);this.impact(225,.055,.008);this.tone(1046,.08,'triangle',.008);this.tone(1568,.065,'triangle',.004,.01);return;
  }
  if(name==='bragHeat'){
   this.noise(.45,.02,500);this.impact(55,.35,.012);this.tone(73.4,.58,'sine',.006,.06);return;
  }
 }
 edranSound(name){
  if(name==='edranStep'){this.noise(.045,.018,700);this.impact(72,.065,.009);return;}
  if(name==='edranShield'||name==='edranBash'){this.noise(.065,.048,1300);this.impact(105,.14,.029);this.tone(392,.18,'sine',.01);this.tone(659,.1,'sine',.004,.018);return;}
  if(name==='edranArmor'){this.noise(.028,.026,2600);this.impact(185,.07,.013);this.tone(1175,.1,'sine',.009);return;}
  if(name==='edranGround'||name==='edranDrop'){this.noise(.16,.065,820);this.impact(65,.22,.036);this.tone(311,.2,'sine',.008);return;}
  this.noise(.09,.052,1700);this.impact(115,.12,.024);this.tone(784,.085,'sine',.008);
 }
 play(name,bossStyle){if(['bragHammer','bragHammerMiss','bragChain','bragPour','bragShards','bragHeat'].includes(name)){this.bragSound(name);return;}if(['marieRing','marieShards','marieSilence','marieStairs','marieReverse'].includes(name)){this.marieSound(name);return;}if(name.startsWith('edran')){this.edranSound(name);return;}if(name==='steelHit'||name==='steelSlam'){const heavy=name==='steelSlam';this.noise(heavy?.065:.03,heavy?.055:.035,heavy?1300:2600);this.impact(heavy?145:950,heavy?.12:.06,heavy?.026:.014);this.tone(heavy?587:1760,heavy?.15:.08,'sine',.006);return;}if(['bossPrepare','bossSwing','bossSlam','bossCast'].includes(name)){this.bossSound(name,bossStyle);return;}if(name==='bellPulse'||name==='blackChain'||name==='bellCharge'||name==='chainCharge'){const pulse=name==='bellPulse';this.noise(pulse?.14:.07,pulse?.07:.035,pulse?1100:2200);this.impact(pulse?146.83:name==='blackChain'?587.33:293.66,pulse?.32:.18,pulse?.04:.018);return;}if(name==='cathedralHit'||name==='cathedralSlam'){const heavy=name==='cathedralSlam';this.noise(heavy?.075:.035,heavy?.08:.055,heavy?1250:2400);this.impact(heavy?156:1175,heavy?.105:.06,heavy?.035:.022);return;}if(name==='memory'){this.tone(293.66,1.6,'sine',.008);this.tone(440,1.4,'sine',.004,.12);return;}if(name==='fire'){this.noise(.8,.012,350);return;}if(name==='parryHit'){this.tone(2093,.22,'sine',.028);this.tone(3136,.16,'sine',.014);this.noise(.05,.03,3500);}if(['swing','dash','heavy','hit','slamHit','hurt','land','mechanism','shatter'].includes(name))this.noise(name==='heavy'?.19:name==='slamHit'?.15:.10,['hit','slamHit'].includes(name)?.11:.04,name==='swing'?1800:name==='dash'?1200:500);const s={shatter:[1380,.12,'triangle'],jump:[180,.1,'triangle'],land:[65,.12,'sine'],swing:[240,.1,'triangle'],heavy:[80,.25,'sawtooth'],slamHit:[64,.18,'triangle'],hit:[110,.10,'square'],hurt:[75,.22,'sawtooth'],dash:[260,.12,'triangle'],parry:[780,.15,'sine'],parryHit:[1040,.5,'triangle'],echo:[440,.8,'sine'],heal:[620,.6,'sine'],death:[53,1.6,'triangle'],coin:[880,.2,'sine'],level:[660,.9,'sine'],mechanism:[90,.65,'triangle']};if(name==='bell'){for(const [f,v]of [[146.83,.07],[293.66,.028],[415.3,.014],[587.33,.008]])this.tone(f,3.5,'sine',v);return;}const [hz,dur,type]=s[name]||s.swing;this.tone(hz,dur,type,.025);}
 update(boss,crypt,resolution,environment={from:1,to:1,mix:0}){
  this.regionMix={...environment};if(!this.ctx||this.muted)return;
  const now=this.ctx.currentTime;if(now<this.next)return;this.next=now+(boss?.58:1.4);
  const {a,b,t}=soundscapeAt(environment),peace=resolution==='freed'?1:resolution==='slain'?.75:1,lower=crypt?.5:1;
  for(const [voice,weight]of [[a,1-t],[b,t]]){if(weight<.01)continue;
   const hz=voice.notes[this.step%voice.notes.length]*lower*peace;
   this.tone(hz,boss?1:2.8,'sine',.011*weight,0,true);
   if(this.step%4===0){this.tone(voice.drone*lower,4,'triangle',.004*weight,0,true);this.tone(voice.drone*1.5,3,'sine',.004*weight,0,true);}
   if(this.step%3===0)this.noise(1.8,voice.air*weight,voice.cutoff,true);
   if(voice.kind==='choir'&&this.step%4===2)this.tone(hz*1.5,2.4,'sine',.004*weight,0,true);
   if(voice.kind==='forge'&&this.step%2===0)this.impact(82.4,.15,.006*weight,true);
   if(voice.kind==='sea'&&this.step%3===1)this.noise(.7,.005*weight,650,true);
   if(voice.kind==='paper'&&this.step%4===1)this.noise(.12,.004*weight,2300,true);
   if(voice.kind==='clock'&&this.step%2===1)this.impact(440,.045,.004*weight,true);
  }
  if(boss)this.impact(this.step%2?73.4:55,.12,.016,true);this.step++;
 }
}
