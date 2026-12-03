// Only earned scene IDs are saved. Notebook entries are assembled from earned
// events, never from the complete plot or the currently loaded map.
export const NARRATIVE_ORDER=['edran','marie','brag','leonel','arkein','neris','carillon'];
const regions=['잊힌 성벽','침묵의 대성당','불 꺼진 제철도시','뒤집힌 서고','왕관 없는 궁전','멎은 항구','일곱 번째 종탑'];
const people=['에드란','마리에','브라그','레오넬','아르케인','네리스','카리온'];
const entrances=[
 ['누나가 고친 종의 번호가 이 성벽에도 있어. 마지막으로 드나든 사람은 문지기가 기억할 거야.','왜 문을 밖에서도 잠갔지?','문밖으로 나가려던 사람들이 있었대. 묘지 장치를 찾으면 초소까지 갈 수 있어.'],
 ['에드란의 명부에 이 성당 도장이 찍혀 있어. 누나가 남긴 종이도 같은 거고.','기도하는데 아무 소리도 안 나.','목에 종을 단 여자가 목소리를 맡고 있대. 먼저 왜 그러는지 들어 보자.'],
 ['성당의 종고리는 여기서 만들었어. 납품 장부에 연료실 주소가 있어.','저렇게 불이 센데, 저 사람 손 좀 봐. 계속 떨잖아.','브라그가 안쪽 밸브를 잠갔대. 누가 들어가는 걸 막으려는 것 같아.'],
 ['브라그의 장부엔 비용이 비어 있어. 원본은 이 서고에 보관한다더라.','누나 이름만 긁어 놓은 이유도 여기 있겠지.','읽기 전엔 장을 찢지 마. 뭘 지워 둔 건지부터 확인해야 해.'],
 ['종을 울리라고 명령한 사람은 왕이야. 누나의 입탑 기록에도 왕실 인장이 있어.','사람들이 뭘 잃는지 알고도 울렸다면… 직접 들어야겠어.','나도 왕이 밉긴 해. 그런데 첫 겨울에 우리를 살린 것도 그 종이었어.'],
 ['왕의 지도에서 누나가 적은 장치 번호를 찾았어. 이 등대를 지나 종탑으로 이어져.','수리는 계속했는데 배는 한 척도 없네.','등대지기한테 돌아온다고 약속한 사람들이 있대. 불부터 끄려고 들진 마.'],
 ['등대 연결선이 여기까지 왔어. 누나가 쓰던 배선 표기와 같아.','이제 정말 만날 수 있겠지. 무슨 말을 해야 할지도 모르겠어.','찾았다는 말부터 해. 그다음은 만나서 생각해도 돼.']
];
const parleys=[
 [['수리공','누나가 이 종을 고쳤어. 명부에 이름이 있었는데 지워졌어.'],['에드란','명부는 두고 가라. 이 문은 열지 않는다.'],['수리공','누나는 안쪽에 있어. 밖으로 나가려는 게 아니야.'],['에드란','안으로 들어간 사람도, 밖으로 나간 사람도 돌아오지 않았다.'],['수리공','그래서 여기서 기다리라고? 없는 사람 취급을 받는데?'],['에드란','…살아 있는 동안은 기다릴 수 있다. 물러서라.']],
 [['수리공','누나가 여기 왔지? 네 종에서 사람 목소리가 들려.'],['마리에','작게 말해. 겨우 잠들었어.'],['수리공','이 사람들 목소리를 왜 가져갔어?'],['마리에','내가 안 맡으면 종이 다른 걸 가져가. 이걸 깨면 무슨 일이 생기는지 알아?']],
 [['수리공','성당에 보낸 고리, 네가 만들었지? 연료실을 봐야겠어.'],['브라그','돌아가. 여긴 일할 곳이 아니야.'],['수리공','그럼 왜 아직 불을 때고 있어?'],['브라그','내가 멈추면 다른 놈이 밸브를 연다. 그때는 사람부터 집어넣을 거야.']],
 [['수리공','지워진 입탑 명부를 찾으러 왔어. 누나 이름이 있어야 해.'],['레오넬','이름만 읽고 나갈 수는 없다.'],['수리공','왜 다들 내가 모르는 게 낫다고 하는 거야?'],['레오넬','알고 나면 종을 그대로 두기 힘들 테니까. 그 뒤의 밤까지 네가 맡을 수 있나?']],
 [['수리공','종이 뭘 태우는지 봤어. 누나는 그걸 멈추려 했겠지.'],['아르케인','처음 종을 울린 날, 나는 죽어 가던 아이에게 빵을 건넸다.'],['수리공','그 아이가 어떤 사람이 될지는 빼앗아도 됐어?'],['아르케인','아니. 그래도 오늘 죽게 둘 수는 없었다. 네가 종을 멈추려면, 내 손부터 놓게 해라.']],
 [['수리공','이 연결함은 누나가 고친 거야. 종탑으로 가야겠어.'],['네리스','기다려. 저 불은 건드리지 마.'],['수리공','배는 더 안 온다며. 누구를 기다리는 거야?'],['네리스','그 선이 등대도 살려. 네가 종탑을 건드리게 그냥 보낼 순 없어.']],
 [['수리공','이 안에 누나가 있어. 종을 점검하러 왔어.'],['카리온','아직 끄지 마.'],['수리공','누구 목소리야? 너희도 돌아갈 곳이 있어?'],['카리온','우리는… 아직 시작하지도 못했어.']]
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
  shot(1,'누나','손에 힘 빼. 종이 비뚤어진 거야. 네가 약한 게 아니고.','repair',{setting:'home',memory:true}),
  shot(1,'수리공','맞췄다. 이번엔 같은 소리야.','repair',{setting:'home',memory:true}),
  shot(1,'누나','그러네. 다음엔 네가 먼저 듣겠지.','touch',{setting:'home',memory:true}),
  shot(1,'수리공','누나? 나 왔어.','return',{setting:'home',next:'집 안을 살펴본다'}),
  shot(1,'수리공','공구도 그대로고… 왜 짐을 하나도 안 챙겼지?','search',{setting:'home',next:'엘마에게 묻는다'}),
  shot(1,'엘마','누나? 그 집엔 너 혼자 살았잖아. 열쇠도 하나였고.','deny',{setting:'home'}),
  shot(1,'수리공','아니야. 여기, 종에 새긴 글씨는 누나가 쓴 거야.','trace',{setting:'home',next:'종 안쪽의 종이를 꺼낸다'}),
  shot(1,'누나의 편지','종을 부수지 마. 종이 무엇을 지키는지 먼저 알아내. 그리고 일곱 번째 종 앞에서 내 이름을 불러줘.','letter',{setting:'home'}),
  shot(1,'수리공','남들은 잊어도 나는 기억해. 네가 고친 종부터 찾아볼게.','vow',{setting:'home',next:'누나의 편지를 챙긴다'})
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
export const guideLines=(p,localChapter=null)=>{const chapter=NARRATIVE_ORDER.findIndex(id=>!p.flags[id]);if(chapter<0)return[p.flags.ending==='night'?'종은 멎었어. 사람들은 겁을 내면서도 자기 불을 켜더라.':p.flags.ending==='dawn'?'빛은 전보다 약해. 그런데 골목에서 새 노래가 들려.':'안쪽에서 누나를 만났니? 무슨 말을 나눴는지는 네가 말하고 싶을 때 들을게.','장비는 이쪽에 놓아. 오늘 할 일은 네가 골라.'];if(localChapter&&p.flags[NARRATIVE_ORDER[localChapter-1]]){
 const repaired=p.flags[NARRATIVE_ORDER[localChapter-1]]==='freed';
 const changed=[
  ['문지기가 내려왔더라. 문고리를 한참 만지다 가던데.','문은 열렸어. 그런데 밖으로 나가는 사람은 아직 없어.'],
  ['아까 한 사람이 자기 이름을 말했어. 소리가 나니까 본인도 놀라더라.','목에 찬 종들이 한꺼번에 울렸어. 사람들은 아직 입을 열지 못해.'],
  ['브라그가 장갑부터 벗었어. 손바닥에 온기가 남았는지 보려는 것 같더라.','불은 약해졌는데 밸브는 멎지 않아. 아직 안에서 누가 돌리는 걸까.'],
  ['레오넬이 지웠던 줄을 다시 쓰고 있어. 자기 이름부터 적더라.','기록은 남았어. 이제 그걸 읽고 기억할 사람이 필요하겠지.'],
  ['왕이 처음으로 옥좌에서 내려왔어. 무릎이 아프다고 하더라.','옥좌는 비었는데 종은 울려. 누군가 계속 맡고 있겠지.'],
  ['네리스가 등불을 부두 쪽으로 돌려놨어. 이번엔 기다리려는 게 아니래.','등불은 남았어. 바람이 잦아들면, 불 꺼진 집에도 나눠 주려고.'],
  ['이제 네 목소리로 불러 봐. 나는 여기서 들을게.','마지막 종 안쪽으로 가 봐. 아직 누군가 기다리는 것 같아.']
 ];return[changed[localChapter-1][repaired?0:1],'검은 이쪽에 놓아. 나가기 전에 손볼 데가 있는지 볼게.'];
 }
 const lines=entrances[(localChapter?localChapter-1:chapter)];return[lines[0],lines[2]];};
