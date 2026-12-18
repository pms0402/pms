import {assertDialogueStructure} from './dialogue-contract.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Game} from '../src/game.js';
import {BOSS_DEFS,BOSS_ORDER,createBoss} from '../src/bosses.js';
import {BOSS_ACTIONS,ACTION_SETS} from '../src/boss-actions.js';
import {BOSS_MOTION,bossPose} from '../src/boss-motion.js';
import {beginNativeBoss} from '../src/boss-runtime.js';
import {fieldActive,fieldTouches} from '../src/combat-fields.js';
import {newProfile,restoreProfile,SAVE_KEY} from '../src/data.js';
import {STORY_ORDER,ENDING_TITLES,newStory,bossStory,endingStory} from '../src/story.js';
import {NARRATIVE_IDS,narrativeScene} from '../src/narrative.js';
import {BRAG_CASES,BRAG_PATTERNS,bragBalance,prepareBrag,stepBrag,bragRecorder,numbers} from './brag-driver.mjs';

const baseline=JSON.parse(await readFile(new URL('fixtures/brag-balance-0240.json',import.meta.url))),hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
function run(scenario){
 const g=new Game(),e=prepareBrag(g,scenario);if(scenario.pattern)beginNativeBoss(g,e,scenario.pattern);
 const rec=bragRecorder(g,e),trace=[],seenStates=new Set();
 for(let i=0;i<5*Math.ceil(scenario.seconds*24);i++){stepBrag(g,e,scenario,i);trace.push(rec.sample());seenStates.add(e.state);for(const q of g.projectiles)if(q.owner==='brag'&&q.tether)seenStates.add(q.returning?'returning-chain':q.hold>0?'held-chain':'outgoing-chain');}
 rec.close();return{g,e,events:rec.events,births:rec.births,traceHash:hash(trace),seenStates};
}

test('Brag keeps published HP, collision body, damage, clocks, movement and action order',()=>{
 assert.deepEqual(bragBalance(),Object.fromEntries(['boss','body','movement','actions','sets'].map(k=>[k,baseline[k]])));
 for(const[key,value]of Object.entries({bossDefs:BOSS_DEFS,actions:BOSS_ACTIONS,sets:ACTION_SETS,movement:BOSS_MOTION}))assert.equal(hash(value),baseline.hashes[key],key+' changed');
});

for(const scenario of BRAG_CASES)test('Brag '+scenario.id+' preserves the original 120Hz gameplay trace and exact releases',()=>{
 const actual=run(scenario),expected=baseline.cases[scenario.id];assert.equal(actual.traceHash,expected.traceHash,'gameplay coordinates/clocks/health/fields/weapon segments changed');assert.deepEqual(actual.events,expected.events);assert.deepEqual(actual.births,expected.births);assert.deepEqual(actual.g.bragFixtureActions,expected.inputs);
});

test('both chain phases travel outward, hold, return, and clear the original anchor state',()=>{
 for(const phase of[1,2]){const r=run(BRAG_CASES.find(s=>s.id==='chainCast-p'+phase));assert.ok(r.seenStates.has('outgoing-chain'));assert.ok(r.seenStates.has('returning-chain'));assert.equal(r.g.projectiles.filter(q=>q.owner==='brag'&&q.tether).length,0);assert.equal(r.e.anchorOut,false);assert.equal(r.births.length,1);assert.equal(r.births[0].destructible,false);assert.equal(r.births[0].kind,'ironWeight');}
});

test('cooling is still a real valve interaction that cancels only heat and leaves the original recovery interval',()=>{
 const scenario=BRAG_CASES.find(s=>s.coolant),g=new Game(),e=prepareBrag(g,scenario);beginNativeBoss(g,e,scenario.pattern);
 for(let n=0;n<240;n++)stepBrag(g,e,scenario,n);assert.ok(e.overheatUntil>g.clock);assert.ok(g.combatFields.some(f=>f.owner==='brag'&&f.kind==='heat'));
 const hp=e.hp,body=[e.w,e.h];stepBrag(g,e,scenario,240);
 assert.equal(g.bragFixtureActions[0].nearest,'arena-coolant');assert.equal(g.bragFixtureActions[0].ok,true);assert.equal(e.overheatUntil,0);assert.equal(e.state,'recover');assert.ok(e.cooledUntil>g.clock+6.9);assert.ok(e.stagger>1.2);assert.equal(e.hp,hp);assert.deepEqual([e.w,e.h],body);assert.equal(g.combatFields.filter(f=>f.owner==='brag'&&f.kind==='heat').length,0);
});

test('hammer sparks and lava retain the exact warned damaging area rather than extra decorative reach',()=>{
 for(const phase of[1,2]){const scenario=BRAG_CASES.find(s=>s.id==='anvilStrike-p'+phase),g=new Game(),e=prepareBrag(g,scenario);beginNativeBoss(g,e,scenario.pattern);for(let n=0;n<175;n++)stepBrag(g,e,scenario,n);const f=g.combatFields.find(f=>f.kind==='metal');assert.ok(f);assert.equal(f.damage,phase===2?31:24);assert.equal(f.w,84);assert.equal(f.h,11);assert.equal(f.warning,.75);assert.equal(fieldActive(f),false);f.age=f.warning+.01;assert.equal(fieldTouches(f,{x:f.x+42,y:302,w:18,h:43}),true);assert.equal(fieldTouches(f,{x:f.x-20,y:302,w:18,h:43}),false);}
});

test('the second phase still follows the returning chain with an anvil strike selected by the controller',()=>{
 const r=run(BRAG_CASES.find(s=>s.id==='phaseTwoChain'));assert.ok(r.events.some(x=>x.kind==='ironWeight'));assert.ok(r.events.some(x=>x.type==='steel'));assert.equal(r.e.history[0],'chainCast');assert.equal(r.e.history[1],'anvilStrike');
});

test('Brag keeps the existing threshold, phase transition duration and unreplenished health',()=>{
 const scenario=BRAG_CASES.find(s=>s.id==='transition'),g=new Game(),e=prepareBrag(g,scenario),hp=e.hp;stepBrag(g,e,scenario,0);assert.equal(e.phase,2);assert.equal(e.state,'transition');const start=g.clock;
 for(let i=1;i<200&&e.state==='transition';i++){stepBrag(g,e,scenario,i);assert.equal(e.hp,hp);assert.deepEqual([e.w,e.h],[58,105]);}
 assert.equal(e.state,'idle');assert.ok(g.clock-start>=1.6&&g.clock-start<=1.62);
});

test('other bosses retain their existing poses while story structure, endings and save keys remain intact',()=>{
 const other={};for(const id of BOSS_ORDER.filter(id=>id!=='brag'))for(const phase of[1,2])for(const state of['idle','windup','attack','recover','transition','weakened','dead']){const e={...BOSS_DEFS[id],id,type:id,boss:true,native:true,x:BOSS_DEFS[id].x,y:302};Object.assign(e,{phase,state,t:state==='attack'?.16:.25,pattern:Object.keys(BOSS_ACTIONS).find(k=>BOSS_ACTIONS[k].owner===id),dead:state==='dead',deathT:.3,stagger:0,hit:0,vx:state==='idle'?20:0,walk:15,gaitPhase:.3,beat:0});const p=bossPose(e);other[id+'-'+phase+'-'+state]=p?numbers(p,['sheet','row','col','frame','role','size','root','foot']):null;}assert.deepEqual(other,baseline.otherPoses);
 assertDialogueStructure('boss',STORY_ORDER.flatMap(id=>['freed','slain'].map(outcome=>bossStory(id,outcome))));assertDialogueStructure('endings',Object.keys(ENDING_TITLES).map(endingStory));assertDialogueStructure('narrative',NARRATIVE_IDS.map(narrativeScene));assert.deepEqual(newStory(),baseline.story.newStory);assert.equal(hash(newProfile()),baseline.story.newProfile);assert.equal(SAVE_KEY,baseline.saveKey);
 const p=newProfile();p.started=true;p.tutorial.state='done';p.flags.letter=true;p.flags.edran='freed';p.flags.marie='slain';p.flags.echo=true;p.level=5;p.points=3;p.marks=517;p.flasks=1;p.opened=['ash-cache'];assert.equal(p.version,baseline.profileVersion);assert.deepEqual(restoreProfile(p),p);
});
