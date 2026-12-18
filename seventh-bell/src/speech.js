import {guideLines} from './narrative.js';
import {dockkeeperScript} from './late-story.js';
export function elmaScript(profile){const f=profile.flags;
 const greeting=f.marie?guideLines(profile)[0]:f.edran==='freed'?'에드란이 내려왔더라. 자기 이름을 대는데 한참 걸렸어.':f.edran==='slain'?'종은 아까도 울렸어. 그런데 골목이 점점 어두워지네.':'문은 아직 안 열렸어. 아래 묘지로 돌아가 봐. 장치가 하나 남아 있을 거야.';
 if(profile.quests.elma==='done')return{lines:[greeting,'납은 잘 썼어. 금 간 데도 다 메웠고. 고맙다. 이제 종을 쳐도 되겠어.'],choice:null};
 if(profile.quests.elma==='active')return f.lead?{lines:['찾았구나. 그 납은 작업대에 놓아 주겠니?'],choice:'deliver'}:{lines:['순례교 위쪽 보급함이야. 무너진 발판을 밟고 올라가면 보일 거야.','난 여기서 손보고 있을게. 발밑 잘 보고.'],choice:null};
 return f.lead?{lines:[greeting,'그거 수리용 납이지? 마침 잘됐다.','내 종에 금이 갔거든. 조금만 나눠 주겠니? 값은 치를게.'],choice:'accept'}:{lines:[greeting,'집 열쇠는 잘 맞니? 전에 고쳐 준 뒤로 통 못 봤네.','이 종도 좀 봐. 금이 갔어. 순례교 보급함에 수리용 납이 남았을 텐데.','가는 길에 찾아다 주겠니? 동전 스무 개는 줄게.'],choice:'accept'};
}
// World-clock timing keeps speech in step with menus and never pauses the game.
export class ProximitySpeech{
 constructor(game){this.g=game;this.visit=null;}
 reset(){this.visit=null;}
 update(visible=true){const g=this.g,npc=g.world.objects.filter(o=>(['salvager','dockkeeper'].includes(o.id)||o.storyGuide)).sort((a,b)=>Math.abs(g.p.x-a.x)-Math.abs(g.p.x-b.x))[0];if(!npc||g.p.dead||g.bossActive||Math.abs(g.p.x-npc.x)>154||Math.abs(g.p.y-npc.y)>115){this.reset();return null;}if(!visible)return null;
 const signature=[npc.id,g.profile.quests.elma,g.profile.flags.lead,g.profile.flags.edran,g.profile.quests.dockkeeper,g.profile.flags.harborLock,g.profile.flags.harborRescue,g.profile.flags.neris,g.profile.flags.marie,g.profile.flags.brag,g.profile.flags.leonel,g.profile.flags.arkein].join(':');const script=()=>npc.id==='dockkeeper'?dockkeeperScript(g.profile):npc.storyGuide?{lines:guideLines(g.profile,+npc.id.split('-').at(-1)),choice:null}:elmaScript(g.profile);if(!this.visit){if(Math.abs(g.p.x-npc.x)>120||Math.abs(g.p.y-npc.y)>90)return null;this.visit={signature,script:script(),index:0,since:g.clock,dismissed:false};}else if(this.visit.signature!==signature)this.visit={signature,script:script(),index:0,since:g.clock,dismissed:false};
 const v=this.visit;if(v.dismissed)return null;let line=v.script.lines[v.index],duration=line.length*.034+2.6;
 while(g.clock-v.since>duration&&v.index<v.script.lines.length-1){v.since+=duration;v.index++;line=v.script.lines[v.index];duration=line.length*.034+2.6;}
 const elapsed=Math.max(0,g.clock-v.since),last=v.index===v.script.lines.length-1,typing=line.length*.034;if(last&&!v.script.choice&&elapsed>typing+5){v.dismissed=true;return null;}
 return{npc,line,text:[...line].slice(0,Math.floor(elapsed/.034)+1).join(''),index:v.index,last,complete:elapsed>=typing,choice:last&&elapsed>=typing+.4?v.script.choice:null};
 }
 advance(){const v=this.visit;if(!v)return;const line=v.script.lines[v.index],elapsed=this.g.clock-v.since;if(elapsed<line.length*.034)v.since=this.g.clock-line.length*.034;else if(v.index<v.script.lines.length-1){v.index++;v.since=this.g.clock;}else if(!v.script.choice)v.dismissed=true;}
 dismiss(){if(this.visit)this.visit.dismissed=true;}
}
export function createSpeechUI({game:g,render,root,workshop}){
 const speech=new ProximitySpeech(g),name=root.querySelector('.speech-name'),copy=root.querySelector('.speech-copy'),text=root.querySelector('.speech-text'),choices=root.querySelector('.speech-choices');let lastChoice='';
 name.textContent='엘마';copy.onclick=()=>{speech.advance();document.querySelector('#world').focus({preventScroll:true});};
 function update(visible){const line=speech.update(visible);root.hidden=!line;if(!line){lastChoice='';choices.replaceChildren();return;}name.textContent=line.npc.id==='dockkeeper'?'도란':'엘마';text.textContent=line.text;copy.setAttribute('aria-label',line.complete?'다음 말':'이 말 끝까지 보기');
 const key=[line.npc.id,line.choice,g.profile.quests.elma,g.profile.flags.lead].join(':');if(key!==lastChoice){lastChoice=key;choices.replaceChildren();if(line.choice){const yes=document.createElement('button');yes.id=line.choice==='dock'?'accept-dock':line.choice==='accept'?'accept-elma':'deliver-elma';yes.className='speech-accept';yes.textContent=line.choice==='dock'||line.choice==='accept'?'부탁을 수락한다':'납을 건넨다';yes.onclick=e=>{e.stopPropagation();line.choice==='dock'?g.acceptDockQuest():line.choice==='accept'?g.acceptQuest():g.help();document.querySelector('#world').focus({preventScroll:true});update(visible);};choices.append(yes);const later=document.createElement('button');later.id=line.npc.id==='dockkeeper'?'later-dock':'later-elma';later.textContent='나중에';later.onclick=e=>{e.stopPropagation();speech.dismiss();root.hidden=true;document.querySelector('#world').focus({preventScroll:true});};choices.append(later);}}
 const bounds=root.parentElement.getBoundingClientRect(),width=Math.min(310,bounds.width-32);root.style.width=width+'px';const anchorX=(line.npc.x-render.x)/render.width*bounds.width,anchorY=(line.npc.y-68-render.y)/render.height*bounds.height;const left=Math.max(16,Math.min(bounds.width-width-16,anchorX-width*.48));const height=root.offsetHeight,top=Math.max(bounds.height<450?72:108,Math.min(bounds.height-height-94,anchorY-height-15));root.style.left=Math.round(left)+'px';root.style.top=Math.round(top)+'px';root.style.setProperty('--tail',Math.max(18,Math.min(width-18,anchorX-left))+'px');
 }
 return{update,model:speech};
}
