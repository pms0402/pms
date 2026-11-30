// Original, small Web Audio score. No sampled or third-party music.
const BOSS_VOICES={
 edran:{body:98,edge:1568,air:1900},marie:{body:293.66,edge:1174.66,air:3100},
 brag:{body:65.4,edge:1046.5,air:1150},leonel:{body:220,edge:1760,air:4300},
 arkein:{body:146.83,edge:2349.3,air:2200},neris:{body:110,edge:880,air:1450},
 carillon:{body:73.42,edge:1648,air:1750}
};
export class Audio{
 constructor(){this.ctx=null;this.muted=false;this.regionMix=null;this.next=0;this.step=0;}
 unlock(){if(!this.ctx)this.ctx=new(window.AudioContext||window.webkitAudioContext)();this.ctx.resume();}
 tone(hz,dur,type='sine',volume=.025,delay=0){if(!this.ctx||this.muted)return;const t=this.ctx.currentTime+delay,o=this.ctx.createOscillator(),v=this.ctx.createGain();o.type=type;o.frequency.value=hz;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(volume,t+.025);v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v).connect(this.ctx.destination);o.start(t);o.stop(t+dur+.02);}
 noise(duration,volume,cutoff){if(!this.ctx||this.muted)return;const buffer=this.ctx.createBuffer(1,Math.ceil(this.ctx.sampleRate*duration),this.ctx.sampleRate),data=buffer.getChannelData(0);let seed=43177;for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;data[i]=((seed>>>0)/4294967295*2-1)*(1-i/data.length);}const source=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),gain=this.ctx.createGain();source.buffer=buffer;filter.type='lowpass';filter.frequency.value=cutoff;gain.gain.value=volume;source.connect(filter).connect(gain).connect(this.ctx.destination);source.start();}
 impact(hz,dur,volume){if(!this.ctx||this.muted)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),v=this.ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.64,t+dur);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(volume,t+.002);v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v).connect(this.ctx.destination);o.start(t);o.stop(t+dur+.01);}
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
 play(name,bossStyle){if(['bossPrepare','bossSwing','bossSlam','bossCast'].includes(name)){this.bossSound(name,bossStyle);return;}if(name==='bellPulse'||name==='blackChain'||name==='bellCharge'||name==='chainCharge'){const pulse=name==='bellPulse';this.noise(pulse?.14:.07,pulse?.07:.035,pulse?1100:2200);this.impact(pulse?146.83:name==='blackChain'?587.33:293.66,pulse?.32:.18,pulse?.04:.018);return;}if(name==='cathedralHit'||name==='cathedralSlam'){const heavy=name==='cathedralSlam';this.noise(heavy?.075:.035,heavy?.08:.055,heavy?1250:2400);this.impact(heavy?156:1175,heavy?.105:.06,heavy?.035:.022);return;}if(name==='memory'){this.tone(293.66,1.6,'sine',.008);this.tone(440,1.4,'sine',.004,.12);return;}if(name==='fire'){this.noise(.8,.012,350);return;}if(name==='parryHit'){this.tone(2093,.22,'sine',.028);this.tone(3136,.16,'sine',.014);this.noise(.05,.03,3500);}if(['swing','dash','heavy','hit','slamHit','hurt','land','mechanism','shatter'].includes(name))this.noise(name==='heavy'?.19:name==='slamHit'?.15:.10,['hit','slamHit'].includes(name)?.11:.04,name==='swing'?1800:name==='dash'?1200:500);const s={shatter:[1380,.12,'triangle'],jump:[180,.1,'triangle'],land:[65,.12,'sine'],swing:[240,.1,'triangle'],heavy:[80,.25,'sawtooth'],slamHit:[64,.18,'triangle'],hit:[110,.10,'square'],hurt:[75,.22,'sawtooth'],dash:[260,.12,'triangle'],parry:[780,.15,'sine'],parryHit:[1040,.5,'triangle'],echo:[440,.8,'sine'],heal:[620,.6,'sine'],death:[53,1.6,'triangle'],coin:[880,.2,'sine'],level:[660,.9,'sine'],mechanism:[90,.65,'triangle']};if(name==='bell'){for(const [f,v]of [[146.83,.07],[293.66,.028],[415.3,.014],[587.33,.008]])this.tone(f,3.5,'sine',v);return;}const [hz,dur,type]=s[name]||s.swing;this.tone(hz,dur,type,.025);}
 update(boss,crypt,resolution,environment={from:1,to:1,mix:0}){this.regionMix={...environment};if(!this.ctx||this.muted)return;const now=this.ctx.currentTime;if(now<this.next)return;this.next=now+(boss?.52:1.25);const melody=resolution==='freed'?[146.83,196,220,293.66,220,196,164.81,146.83]:resolution==='slain'?[110,130.81,146.83,138.59,110,98,130.81,82.41]:[146.83,174.61,220,196,146.83,130.81,164.81,110];const keys=[1,.89,.75,1.12,.94,.79,1.33],a=keys[environment.from-1],b=keys[environment.to-1],key=a+(b-a)*environment.mix;this.tone(melody[this.step%8]*key*(crypt?.5:1),boss?1.2:3,'sine',.014);if(this.step%4===0){this.tone(55,4,'triangle',.009);this.tone(82.41,4,'sine',.009);}if(boss)this.tone(this.step%2?73.4:55,.14,'triangle',.035);if(this.step%3===0)this.noise(2.4,.004+environment.mix*.003,350+(environment.from+(environment.to-environment.from)*environment.mix)*130);this.step++;}
}
