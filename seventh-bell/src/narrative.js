// Only earned scene IDs are saved. Notebook entries are assembled from earned
// events, never from the complete plot or the currently loaded map.
export const NARRATIVE_ORDER=['edran','marie','brag','leonel','arkein','neris','carillon'];
const regions=['잊힌 성벽','침묵의 대성당','불 꺼진 제철도시','뒤집힌 서고','왕관 없는 궁전','멎은 항구','일곱 번째 종탑'];
const people=['에드란','마리에','브라그','레오넬','아르케인','네리스','카리온'];
const entrances=[
 ['같은 수리 번호가 있네. 문지기한테 물어봐. 저 문을 드나드는 사람은 전부 적어 두거든.','빗장이 바깥쪽에도 달렸어.','나가려는 사람도 막는대. 아래 묘지로 돌아가 봐. 장치가 아직 남아 있을 거야.'],
 ['명부에 찍힌 도장이 여기 거야. 네 누나가 남긴 종이도 이 성당에서 썼고.','아무도 말을 안 해. 기도하는 사람들까지.','성녀가 목소리를 맡아 둔다더라. 왜 돌려주지 않는지 직접 물어봐.'],
 ['성당에 보낸 종고리는 여기서 만들었어. 납품 장부에 연료실 주소가 적혀 있네.','저 불 앞에서 손을 비비고 있어. 추운 건가?','안쪽 밸브는 브라그가 잠갔대. 아무도 들이지 말라고 했다던데.'],
 ['브라그의 장부는 비용란이 비어 있었지. 원본을 여기서 찾아봐야겠어.','누나 이름도 원본에는 남아 있을까.','글씨가 겹쳐 보여. 지운 자리도 그냥 넘기지 마.'],
 ['종을 울리라는 명령에도, 네 누나의 입탑 기록에도 왕실 인장이 찍혀 있어.','왕은 알고 있었겠지. 누나가 어디 있는지도.','종이 처음 울리던 겨울을 기억해. 그땐 다들 살았다고 울었지.'],
 ['왕의 지도에도 그 장치 번호가 있어. 등대를 거쳐 종탑까지 이어지는 선이야.','등대는 계속 손봤네. 항구엔 배 한 척 없는데.','등대지기한테 돌아오겠다고 한 선원들이 있대. 저 불에 손대면 가만있지 않을 거야.'],
 ['등대에서 본 선이 여기까지 왔어. 이 표기도 네 누나가 쓴 거지?','정작 만나면 무슨 말부터 하지.','네가 왔다고 해. 나머지는 만나서 얘기하고.']
];
const parleys=[
 [['수리공','이 명부에 누나 이름이 있었어요. 누나가 이 종을 고쳤거든요.'],['에드란','명부를 봤다면 알 텐데. 이 문은 봉쇄됐다.'],['수리공','전 밖으로 나가려는 게 아니에요. 누나가 안에 있어요.'],['에드란','나간 자는 돌아오지 않았다. 안으로 들여보낸 자도 마찬가지다.'],['수리공','그래도 가야 해요. 여기선 누나가 있었다는 말도 안 믿어요.'],['에드란','살아서 기다려라. 더는 내 손으로 아무도 보내지 않겠다.']],
 [['수리공','누나가 왔었죠? 그 종에서 사람 목소리가 나요.'],['마리에','조금만 작게. 이제 겨우 잠들었어.'],['수리공','다들 말을 못 해요. 돌려줄 수는 없어요?'],['마리에','못 돌려줘. 내가 놓으면 종이 다시 가져가. 이번엔 목소리로 끝날지 몰라.']],
 [['수리공','성당에서 이 고리를 봤어요. 납품 장부에 연료실이라고 쓰여 있던데.'],['브라그','그 장부 덮고 나가. 밸브엔 손대지 말고.'],['수리공','밸브를 잠갔다면서요. 그런데 불은 왜 계속 타요?'],['브라그','내가 서 있어야 아무도 못 들어가. 자리 비우면 저놈들은 사람도 밀어 넣어.']],
 [['수리공','입탑 명부를 찾으러 왔어요. 누나 이름이 지워지기 전 기록이요.'],['레오넬','입탑 명부는 안쪽이다. 이름 말고도 읽을 것이 많을 텐데.'],['수리공','누가 지웠는지만 알면 돼요. 나머지는 제가 보고 판단할게요.'],['레오넬','종을 멈추겠다고 나설 거라면, 그 뒤의 밤도 네 몫이다.']],
 [['수리공','기록을 봤습니다. 종이 뭘 가져가는지 아셨죠.'],['아르케인','알았다. 첫 종이 울리고 나서야 아이에게 먹일 빵이 생겼지.'],['수리공','살려 둔 다음엔요. 그 아이가 뭘 하고 살지는 묻지 않으셨습니까?'],['아르케인','묻지 않았다. 그날은 죽게 둘 수 없었고, 오늘도 손을 놓지 못하겠구나. 더 가려거든 나를 물러서게 해라.']],
 [['수리공','그 연결함은 누나가 고친 겁니다. 종탑까지 가야 해요.'],['네리스','거기서 손 떼. 그 선 끊으면 등대도 꺼져.'],['수리공','배가 안 들어온 지 오래라면서요. 누굴 위해 켜 두는 거예요?'],['네리스','늦어도 불 보고 들어올 거야. 네 사정 때문에 항구를 깜깜하게 둘 순 없어.']],
 [['수리공','누나를 찾으러 왔어. 문 좀 열어 줘.'],['카리온','안 돼. 끄면 안 돼.'],['수리공','한 사람 목소리가 아니야. 다들 여기 갇힌 거야?'],['카리온','아직… 우리 차례 안 왔어.']]
];
const shot=(chapter,speaker,text,action='speak',extra={})=>({stage:'world',chapter,speaker,text,action,duration:Math.max(4.5,text.length*.065+1.8),focus:[.5,.5],zoom:1,...extra});
export const NARRATIVE_IDS=['homecoming',...NARRATIVE_ORDER.flatMap((id,i)=>['arrival-'+(i+1),'parley-'+id])];
export function narrativeState(p){p.story.scenes??=[];p.story.scenePending??=null;return p.story;}
export function narrativeAvailable(p,id){
 if(id==='homecoming')return true;
 const arrival=/^arrival-(\d)$/.exec(id);if(arrival)return +arrival[1]===1||!!p.flags[NARRATIVE_ORDER[+arrival[1]-2]];
 const i=NARRATIVE_ORDER.indexOf(id.replace('parley-',''));return i>=0&&(i===0||!!p.flags[NARRATIVE_ORDER[i-1]]);
}
export function narrativeScene(id){
 if(id==='homecoming')return{id,title:'남아 있는 자리',kind:'scene',cue:'memory',shots:[
  shot(1,'누나','그쪽 좀 잡아 줘. 내가 종을 돌릴게.','repair',{setting:'home',memory:true}),
  shot(1,'수리공','이제 안 걸려. 다시 쳐 볼까?','repair',{setting:'home',memory:true}),
  shot(1,'누나','응. 이번엔 네가 해.','touch',{setting:'home',memory:true}),
  shot(1,'수리공','누나? 나 왔어.','return',{setting:'home',next:'집 안을 살펴본다'}),
  shot(1,'수리공','수리하러 나갔나? 공구를 두고 갈 리가 없는데.','search',{setting:'home',next:'엘마에게 묻는다'}),
  shot(1,'엘마','누나? 너 혼자 살았잖아. 무슨 소리니.','deny',{setting:'home'}),
  shot(1,'수리공','아니야. 이 글씨 봐. 누나가 종 안쪽에 새긴 거야.','trace',{setting:'home',next:'종 안쪽의 종이를 꺼낸다'}),
  shot(1,'누나의 편지','종을 부수지 마. 종이 무엇을 지키는지 먼저 알아내. 그리고 일곱 번째 종 앞에서 내 이름을 불러줘.','letter',{setting:'home'}),
  shot(1,'수리공','이 번호부터 찾아보자. 누나가 고친 종부터.','vow',{setting:'home',next:'누나의 편지를 챙긴다'})
 ]};
 const n=/^arrival-(\d)$/.exec(id);
 if(n){const chapter=+n[1],lines=entrances[chapter-1];return{id,title:regions[chapter-1],kind:'scene',cue:'memory',shots:lines.map((text,i)=>shot(chapter,i===1?'수리공':'엘마',text,i===0?'approach':i===1?'inspect':'guide'))};}
 const index=NARRATIVE_ORDER.indexOf(id.replace('parley-',''));
 if(index>=0)return{id,title:people[index]+' 앞에서',kind:'scene',cue:'memory',shots:parleys[index].map(([speaker,text],i)=>shot(index+1,speaker,text,i===0?'approach':i===parleys[index].length-1?'bar-way':'speak',{boss:NARRATIVE_ORDER[index]}))};
 return null;
}
export function recordNarrative(p,id){if(!NARRATIVE_IDS.includes(id)||!narrativeAvailable(p,id))return false;const s=narrativeState(p);if(!s.scenes.includes(id))s.scenes.push(id);if(s.scenePending===id)s.scenePending=null;return true;}
export function arrivalNeeded(p,chapter){return !p.flags[NARRATIVE_ORDER[chapter-1]]&&!(p.story.scenes||[]).includes('arrival-'+chapter)&&narrativeAvailable(p,'arrival-'+chapter);}
export function storyPurpose(p){
 const i=NARRATIVE_ORDER.findIndex(id=>!p.flags[id]);
 if(i<0)return p.flags.ending?'내가 고른 종의 미래를 지켜본다.':'빈 종 안에서 누나를 만나, 종을 어떻게 할지 결정한다.';
 return ['누나가 수리한 첫 종을 찾고, 문지기에게 누나의 행방을 묻는다.','성당의 명부에서 누나가 지나간 흔적을 찾는다.','종고리 납품 장부를 따라 제철소의 연료실을 조사한다.','서고의 원본 기록에서 지워진 이름과 종의 대가를 확인한다.','왕에게 종의 대가와 누나의 입탑 기록을 묻는다.','누나가 고친 연결선을 따라 등대에서 종탑으로 간다.','누나가 남긴 장치를 연결하고 일곱 번째 종 안으로 들어간다.'][i];
}
export function knownFacts(p){
 const s=p.story.scenes||[],f=p.flags,out=[];
 if(s.includes('homecoming')||f.letter)out.push('나는 종 수리공이다. 누나와 함께 종을 고쳤지만, 돌아온 뒤 사람들은 누나를 기억하지 못했다.','누나는 종을 부수기 전에 무엇을 지키는지 알아보라고 편지를 남겼다.');
 if(f.edran)out.push('에드란은 들어오는 사람뿐 아니라 왕국을 떠나려는 사람도 막고 있었다. 성당 명부에 누나의 단서가 있다.');
 if(f.marie)out.push('마리에는 종에 빼앗길 목소리를 맡아 두고 있었다. 종고리의 납품처는 제철도시다.');
 if(f.brag)out.push('브라그는 사람을 화로에 들이지 못하게 밸브를 막았다. 연료의 대가는 서고 장부에 적혀 있다.');
 if(f.leonel||f.chronology)out.push('종은 사람들이 될 수 있었던 미래를 빛으로 바꾼다. 왕국은 살아남았지만 사람들이 가진 가능성은 줄고 있다.');
 if(f.sister)out.push('누나의 이름이 일곱 번째 종탑 입탑 기록에 남아 있다.');
 if(f.arkein)out.push('왕은 종의 대가를 알고 있었다. 종을 멈춘 뒤에 올 밤을 두려워했다. 왕궁 뒤 연결선은 항구로 이어진다.');
 if(f.neris)out.push('누나는 등대 연결함을 고쳤다. 그 배선이 마지막 종탑까지 이어진다.');
 if(f.carillon)out.push('누나는 종을 다른 방식으로 잇기 위해 스스로 종탑에 들어갔다. 그 과정에서 사람들의 기억에서 지워졌다.');
 return out;
}
export const guideLines=(p,localChapter=null)=>{const chapter=NARRATIVE_ORDER.findIndex(id=>!p.flags[id]);if(chapter<0)return[p.flags.ending==='night'?'종이 멎고 한동안 아무도 안 나왔어. 그러다 집집마다 불을 켜더라.':p.flags.ending==='dawn'?'길이 어두워서 등불을 더 달았어. 아까는 일하던 사람이 노래를 하더라.':'누나는 만났니? 앉아서 좀 쉬어. 얘기는 천천히 하고.','손볼 건 이쪽에 놓아. 서두를 일은 없잖니.'];if(localChapter&&p.flags[NARRATIVE_ORDER[localChapter-1]]){
 const repaired=p.flags[NARRATIVE_ORDER[localChapter-1]]==='freed';
 const changed=[
  ['에드란이 빗장을 열어 뒀어. 한동안 문 앞에 서 있더라.','문은 열렸는데 다들 멀리서 보기만 해. 나가겠다는 사람은 아직 없고.'],
  ['아까 한 사람이 자기 이름을 말했어. 그러고는 울더라.','종들이 한꺼번에 울리더니 잠잠해졌어. 사람들은 아직 말을 못 하고.'],
  ['브라그가 장갑을 벗고 한참 손을 비볐어. 손이 따뜻하대.','불은 약해졌어. 그런데 밸브 소리는 아직 나. 들어갈 때 조심해.'],
  ['레오넬이 지운 줄을 다시 적고 있어. 자기 이름도 있더라.','기록은 챙겨 뒀어. 젖은 장은 펴서 말려야겠더라.'],
  ['왕이 처음으로 옥좌에서 내려왔어. 무릎이 아프다고 하더라.','왕은 없는데 종은 울려. 누가 밧줄을 잡고 있는지 모르겠어.'],
  ['네리스가 등불을 부두 쪽으로 돌렸어. 남은 사람들 발밑이라도 비추겠대.','등불은 가져왔어. 바람이 좀 잦아들면 불 꺼진 집에 갖다주려고.'],
  ['들어가 봐. 난 여기 있을게. 누나한테 내가 기다린다고 전해 주고.','안쪽에서 소리가 나. 마지막 종까지 가 봐.']
 ];return[changed[localChapter-1][repaired?0:1],'검은 이쪽에 놓아. 나가기 전에 손볼 데가 있는지 볼게.'];
 }
 const lines=entrances[(localChapter?localChapter-1:chapter)];return[lines[0],lines[2]];};
