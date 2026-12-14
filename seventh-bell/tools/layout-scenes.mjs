export const LAYOUT_SCENES=[
 {id:'wall-camp',name:'성벽 · 병영 쉼터',chapter:1,x:2440,y:302,left:2080,top:0},
 {id:'wall-landing',name:'성벽 · 순찰로 도착층',chapter:1,x:1970,y:-100,left:1570,top:-450,unlocked:true},
 {id:'choir-entry',name:'성당 · 문과 안내인',chapter:2,x:6410,y:302,left:6100,top:0},
 {id:'choir-balcony',name:'성당 · 성가대석 연결',chapter:2,x:9270,y:188,left:8870,top:-120},
 {id:'foundry-pit',name:'제철도시 · 운반 구덩이',chapter:3,x:12600,y:302,left:12220,top:120},
 {id:'foundry-controls',name:'제철도시 · 상층 정비 장치',chapter:3,x:13680,y:114,left:13280,top:-170,unlocked:true},
 {id:'foundry-camp',name:'제철도시 · 문과 기록의 종',chapter:3,x:14100,y:302,left:13740,top:0},
 {id:'archive-entry',name:'서고 · 문턱과 안내인',chapter:4,x:17310,y:302,left:16960,top:0},
 {id:'archive-upper',name:'서고 · 상층 보상과 호출기',chapter:4,x:19270,y:-180,left:18870,top:-460,unlocked:true},
 {id:'archive-lower',name:'서고 · 내려앉은 서가',chapter:4,x:20300,y:430,left:19900,top:150},
 {id:'palace-gallery',name:'왕궁 · 무기고 회랑 도착층',chapter:5,x:26520,y:-120,left:26120,top:-420,unlocked:true},
 {id:'palace-entry',name:'왕궁 · 지하 회랑 출구',chapter:5,x:23960,y:302,left:23570,top:0},
 {id:'harbor-entry',name:'항구 · 선착장 출입구',chapter:6,x:31000,y:302,left:30560,top:0},
 {id:'drydock',name:'항구 · 화물과 정비대',chapter:6,x:32720,y:302,left:32320,top:0},
 {id:'harbor-upper',name:'항구 · 등대 계단 도착층',chapter:6,x:34000,y:-180,left:33600,top:-480,unlocked:true},
 {id:'beacon',name:'항구 · 등대와 봉쇄문',chapter:6,x:34100,y:302,left:33700,top:0},
 {id:'tower-entry',name:'종탑 · 출입구와 승강장',chapter:7,x:36550,y:302,left:36180,top:0},
 {id:'tower-top',name:'종탑 · 렌즈와 귀환 장치',chapter:7,x:36650,y:-1000,left:36250,top:-1300,unlocked:true},
 {id:'heart',name:'종탑 · 마지막 쉼터',chapter:7,x:39770,y:302,left:39370,top:0},
 ...[
  ['pilgrim',1,43720,422,43320,120],['undermine',2,45520,434,45120,130],
  ['freight',3,47330,280,46930,0],['undercroft',4,49170,434,48770,130],
  ['postern',5,51300,482,50900,180],['coast',6,53150,122,52750,-180]
 ].map(([journey,chapter,x,y,left,top])=>({id:'passage-'+journey,name:({pilgrim:'순례길',undermine:'성당 아래 폐광',freight:'운반 철도',undercroft:'왕궁 아래 회랑',postern:'절벽 계단',coast:'해안 오르막'})[journey],chapter,x,y,left,top,journey}))
];
