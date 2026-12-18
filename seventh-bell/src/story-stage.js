import {terrainArt} from './terrain-art.js';
import {sheet,sprite,paintSprite,draw,drawBoss,prop,drawCell} from './art.js';
import {BOSS_DEFS} from './bosses.js';
import {ATTACK_RIG} from './attack-registration.js';
const backgrounds=['kingdom','cathedral','foundry','archive','palace','harbor','belltower'];
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
function sister(c,col,row,x,y,alpha=1){
 const rig=ATTACK_RIG['sister-memory'],im=sprite('sister-memory',col,row),size=128,scale=size/192;
 c.save();c.globalAlpha=alpha;c.translate(Math.round(x),Math.round(y));paintSprite(c,im,-rig.root*scale,-rig.foot*scale,size,size);c.restore();
}
function repairer(c,x,y,t,walking=false){const previous=c.pixelStyle;c.pixelStyle=true;try{draw(c,'repairman',walking?Math.floor(t*10)%8:Math.floor(t*3)%8,walking?1:0,x,y,72,72,false,1,true);}finally{c.pixelStyle=previous;}}
export function renderStoryStage(c,shot,{w,h,t,total,reduced=false,camera=null}){
 if(!shot.stage)return false;
 c.fillStyle='#101e29';c.fillRect(0,0,w,h);
 const scale=Math.min(w/640,h*.78/360),left=(w-640*scale)/2,top=Math.max(4,(h*.78-360*scale)/2),chapter=shot.chapter||1,home=shot.setting==='home',progress=clamp(t/Math.max(1,shot.duration));
 c.save();c.translate(left,top);c.scale(scale,scale);c.beginPath();c.rect(0,0,640,360);c.clip();
 const cam=camera||{zoom:1,pan:0,last:total},dt=Math.max(0,Math.min(.1,total-cam.last)),ease=1-Math.exp(-3*dt),target=shot.action==='trace'||shot.action==='letter'?1.075:1.02;cam.last=total;cam.zoom+=(target-cam.zoom)*ease;cam.pan+=((shot.boss&&shot.speaker!=='수리공'?12:-4)-cam.pan)*ease;const zoom=reduced?1:cam.zoom;
 c.translate(320,180);c.scale(zoom,zoom);c.translate(-320-(reduced?0:cam.pan),-180);
 const bg=sheet(backgrounds[chapter-1]);c.drawImage(bg,0,0,bg.width,bg.height,-50,-105,780,439);
 c.fillStyle=shot.memory?'#ac8c4726':'#07132530';c.fillRect(-20,-20,680,400);
 terrainArt({c,x:-128,y:0,width:896,height:430},{x:-128,y:300,w:896,h:128,material:chapter===4?'archive':chapter===6?'harbor':chapter===7?'tower':undefined,skin:chapter-1});
 prop(c,'lantern',85,227,48);prop(c,'shrine',home?477:555,302,home?104:90,.9);
 if(home){
  prop(c,'workshop',376,302,125);prop(c,'letter',401,259,26);
  const a=shot.action,remember=shot.memory;
  if(remember){sister(c,a==='repair'?2:a==='touch'?4:1,0,405,302);repairer(c,309,302,total);}
  else{
   const walking=a==='return'&&t<1.8,x=a==='return'?210+Math.min(1,t/1.8)*99:a==='search'?330+Math.min(1,t/2)*32:330;
   repairer(c,x,302,total,walking);
   if(a==='return'&&t<1.1)sister(c,0,0,405,302,.25*(1-t/1.1));
   if(['deny','trace'].includes(a))prop(c,'npc',482,302,76);
   if(['letter','vow'].includes(a)){prop(c,'letter',365,252,34);c.fillStyle='#b6cfd448';c.fillRect(362,250,2,2);}
  }

 }else{
  const walking=shot.action==='approach'&&t<1.4;repairer(c,walking?190+Math.min(1,t/1.4)*75:265,302,total,walking);
  if(shot.boss){
   const d=BOSS_DEFS[shot.boss],dead=shot.outcome==='slain',freed=shot.outcome==='freed';
   const boss={id:shot.boss,type:shot.boss,boss:true,native:true,x:451,y:302,dir:-1,phase:1,state:dead?'dead':freed?'freed':shot.action==='bar-way'?'windup':'idle',dead,deathT:dead?Math.min(2,t):0,t:shot.action==='bar-way'?.55:total,pattern:shot.action==='bar-way'?({edran:'gateShield',marie:'choirShards',brag:'anvilStrike',leonel:'recordBlades',arkein:'royalGuard',neris:'anchorThrow',carillon:'bellVibration'})[shot.boss]:null,stagger:0,hit:0,vx:0,walk:0,h:d.h||105};
   if(shot.boss==='edran'&&shot.action==='bar-way'){
    if(t<.9){boss.state='idle';boss.x=478-Math.min(1,t/.9)*27;boss.vx=-30;boss.walk=t*30;}
    else{boss.state='windup';boss.t=Math.min(.79,(t-.9)*.75);}
   }
   drawBoss(c,boss);
   if(shot.setting==='aftermath'){
    c.fillStyle=dead?'#020a1d44':'#8cb1a00d';c.fillRect(0,0,640,300);
    if(shot.boss==='marie')for(let n=0;n<4;n++)prop(c,'bellrope',384+n*24,240+Math.sin(total+n)*2,32,.7);
    if(shot.boss==='leonel')prop(c,'lectern',382,302,83);
    if(shot.boss==='brag')prop(c,'workshop',527,302,98);
    if(shot.boss==='carillon'&&t>1)sister(c,1,0,393,302,Math.min(.8,(t-1)*.4));
   }
  }else{
   prop(c,'npc',436,302,76);prop(c,'workshop',501,302,87);
   if(shot.action==='inspect')prop(c,chapter===4?'lectern':chapter===6?'dockcargo':'letter',351,302,chapter===4?85:46);
  }
 }
 c.restore();return true;
}
