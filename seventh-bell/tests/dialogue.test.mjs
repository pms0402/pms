import test from 'node:test';
import assert from 'node:assert/strict';
import {NARRATIVE_IDS,narrativeScene} from '../src/narrative.js';
import {STORY_ORDER,bossStory,ENDING_TITLES,endingStory} from '../src/story.js';
import {assertDialogueStructure} from './dialogue-contract.mjs';

const narratives=NARRATIVE_IDS.map(narrativeScene),bosses=STORY_ORDER.flatMap(id=>['freed','slain'].map(outcome=>bossStory(id,outcome))),endings=Object.keys(ENDING_TITLES).map(endingStory);
test('dialogue editing preserves every existing scene and both boss outcomes',()=>{
 assertDialogueStructure('narrative',narratives);assertDialogueStructure('boss',bosses);assertDialogueStructure('endings',endings);
});
test('the sister letter and final question retain their original wording',()=>{
 assert.equal(narrativeScene('homecoming').shots.find(s=>s.action==='letter').text,'종을 부수지 마. 종이 무엇을 지키는지 먼저 알아내. 그리고 일곱 번째 종 앞에서 내 이름을 불러줘.');
 assert.equal(endingStory('today').shots.find(s=>s.speaker==='아이').text,'엄마, 내일은 뭐가 달라져?');
});
test('dialogue stays finite and readable without revealing the later answer in early conversations',()=>{
 for(const scene of [...narratives,...bosses,...endings])for(const shot of scene.shots){assert.equal(typeof shot.text,'string');assert.ok(shot.text.trim().length>0);assert.ok(shot.text.length<=150,scene.id+' unbroken exposition');assert.ok(Number.isFinite(shot.duration)&&shot.duration>=4.5&&shot.duration<=16,scene.id+' reading time');}
 const early=['homecoming','arrival-1','arrival-2','arrival-3','parley-edran','parley-marie','parley-brag'].flatMap(id=>narrativeScene(id).shots.map(s=>s.text)).join(' ');
 assert.doesNotMatch(early,/미래를 빛|미래 가능성|스스로 종탑|기억에서 지워/);
});
