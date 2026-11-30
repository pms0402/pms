import {sprite,paintSprite} from './art.js';

export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const BOSS_INKS={
 edran:['#f3eed9','#bba37b','#5b6b71','#24343d'],
 marie:['#edfff2','#9cded4','#527f97','#24394e'],
 brag:['#fff1b4','#f3a45e','#a55343','#392b36'],
 leonel:['#f5e6ff','#c0a4e2','#796294','#30263f'],
 arkein:['#fff5d4','#e7c785','#ab8455','#3b333a'],
 neris:['#e4f5ee','#9bcece','#608694','#283d4d'],
 carillon:['#fff1d3','#b9dcd3','#9c86ad','#343448']
};
const kin={rook:'edran',censer:'marie',slag:'brag',folio:'leonel',seren:'arkein',ballast:'neris',pendulum:'carillon'};
export const bossStyle=e=>kin[e.type]||e.id||e.owner||'carillon';
export const inks=e=>BOSS_INKS[typeof e==='string'?(kin[e]||e):bossStyle(e)]||BOSS_INKS.carillon;
export function ink(c,color,alpha=1){c.fillStyle=color;c.globalAlpha=alpha;}
export function pixel(c,x,y,w=1,h=w){c.fillRect(Math.round(x),Math.round(y),w,h);}
export function stroke(c,ax,ay,bx,by,width=1){
 ax=Math.round(ax);ay=Math.round(ay);bx=Math.round(bx);by=Math.round(by);
 const half=Math.floor(width/2);
 if(ay===by){c.fillRect(Math.min(ax,bx)-half,ay-half,Math.abs(bx-ax)+width,width);return;}
 if(ax===bx){c.fillRect(ax-half,Math.min(ay,by)-half,width,Math.abs(by-ay)+width);return;}
 const dx=Math.abs(bx-ax),sx=ax<bx?1:-1,dy=-Math.abs(by-ay),sy=ay<by?1:-1;let err=dx+dy;
 for(let n=0;n<2400;n++){
  pixel(c,ax-Math.floor(width/2),ay-Math.floor(width/2),width);
  if(ax===bx&&ay===by)break;
  const twice=err*2;if(twice>=dy){err+=dy;ax+=sx;}if(twice<=dx){err+=dx;ay+=sy;}
 }
}
// Scanline fills keep diagonal spell silhouettes on the sprite's pixel grid.
export function polygon(c,points){
 const top=Math.ceil(Math.min(...points.map(p=>p.y))),bottom=Math.floor(Math.max(...points.map(p=>p.y)));
 for(let y=top;y<=bottom;y++){
  const cuts=[];
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const a=points[j],b=points[i];if((a.y<=y&&b.y>y)||(b.y<=y&&a.y>y))cuts.push(a.x+(y-a.y)/(b.y-a.y)*(b.x-a.x));
  }
  cuts.sort((a,b)=>a-b);
  for(let i=0;i+1<cuts.length;i+=2){const x=Math.ceil(cuts[i]),end=Math.floor(cuts[i+1]);if(end>=x)c.fillRect(x,y,end-x+1,1);}
 }
}
export function arc(c,x,y,rx,ry,start=0,end=Math.PI*2){
 const count=Math.max(8,Math.min(96,Math.ceil(Math.abs(end-start)*Math.max(rx,ry)*.45)));let last=null;
 for(let n=0;n<=count;n++){const t=start+(end-start)*n/count,p={x:x+Math.cos(t)*rx,y:y+Math.sin(t)*ry};if(last)stroke(c,last.x,last.y,p.x,p.y);last=p;}
}
export function stamp(c,col,row,x,y,w,h){const im=sprite('combat-atlas',col,row),b=im.opaqueBounds;paintSprite(c,im,b.x,b.y,b.w,b.h,Math.round(x-w/2),Math.round(y-h/2),Math.round(w),Math.round(h));}
export function spark(c,x,y,p,size=5,alpha=1){
 ink(c,p[3],alpha*.7);stroke(c,x-size,y,x+size,y,3);stroke(c,x,y-size,x,y+size,3);
 ink(c,p[1],alpha*.85);stroke(c,x-size,y,x+size,y);stroke(c,x,y-size,x,y+size);
 ink(c,p[0],alpha);stroke(c,x-2,y,x+2,y);stroke(c,x,y-2,x,y+2);
}
export function mote(c,x,y,p,n,alpha=1){
 ink(c,p[2],alpha);polygon(c,[{x:x-2,y},{x,y:y-2},{x:x+3,y:y+1},{x,y:y+3}]);
 ink(c,p[n%2],alpha);stroke(c,x-1,y,x+1,y-1);pixel(c,x,y+1);
}
export function page(c,x,y,p,size=6,tilt=0){
 const a={x:x-size,y:y-size*.7},b={x:x+size,y:y-size*.7+tilt},d={x:x-size+tilt,y:y+size*.7},e={x:x+size+tilt,y:y+size*.7+tilt};
 ink(c,p[3],.9);polygon(c,[a,b,e,d]);
 ink(c,p[0],.85);polygon(c,[{x:a.x+1,y:a.y+1},{x:b.x-1,y:b.y+1},{x:e.x-1,y:e.y-1},{x:d.x+1,y:d.y-1}]);
 ink(c,p[2],.95);for(let k=0;k<3;k++)stroke(c,x-size*.5+k*.4,y-2+k*2,x+size*.5,y-2+k*2+tilt*.4);
}
export function seal(c,x,y,p,style,size=9,alpha=1){
 ink(c,p[1],alpha);
 if(style==='arkein'){
  polygon(c,[{x:x-size,y:y+3},{x:x-size,y:y-size*.35},{x:x-size*.4,y},{x,y:y-size},{x:x+size*.4,y},{x:x+size,y:y-size*.35},{x:x+size,y:y+3}]);
  ink(c,p[0],alpha);stroke(c,x-size+2,y+1,x+size-2,y+1);pixel(c,x,y-size+2);
 }else if(style==='leonel')page(c,x,y,p,size*.75,2);
 else if(style==='neris'){
  arc(c,x,y-size*.7,size*.2,size*.2);stroke(c,x,y-size*.5,x,y+size*.65,2);stroke(c,x-size*.6,y-size*.15,x+size*.6,y-size*.15);
  arc(c,x,y,size*.8,size*.8,.15,Math.PI-.15);stroke(c,x-size*.8,y+1,x-size*.65,y-size*.3);stroke(c,x+size*.8,y+1,x+size*.65,y-size*.3);
 }else if(style==='carillon'){
  arc(c,x,y,size*.65,size*.65);arc(c,x,y,size*.3,size*.3);
  for(let n=0;n<8;n++){const a=n*Math.PI/4;stroke(c,x+Math.cos(a)*size*.65,y+Math.sin(a)*size*.65,x+Math.cos(a)*size,y+Math.sin(a)*size,2);}
 }else if(style==='brag'){
  polygon(c,[{x:x-size,y:y-2},{x:x+size,y:y-2},{x:x+size*.6,y:y+2},{x:x+3,y:y+3},{x:x+size*.5,y:y+6},{x:x-size*.5,y:y+6},{x:x-2,y:y+2}]);
  ink(c,p[0],alpha);stroke(c,x-size+1,y-2,x+size-1,y-2);
 }else if(style==='edran'){
  stroke(c,x-size*.6,y-size*.7,x+size*.6,y-size*.7);stroke(c,x-size*.6,y-size*.7,x-size*.5,y+size*.3);stroke(c,x+size*.6,y-size*.7,x+size*.5,y+size*.3);
  stroke(c,x-size*.5,y+size*.3,x,y+size);stroke(c,x,y+size,x+size*.5,y+size*.3);stroke(c,x,y-size*.4,x,y+size*.4);
 }else{
  arc(c,x,y-size*.3,size*.55,size*.4,Math.PI,Math.PI*2);stroke(c,x-size*.55,y-size*.3,x-size*.85,y+size*.55);stroke(c,x+size*.55,y-size*.3,x+size*.85,y+size*.55);
  stroke(c,x-size*.85,y+size*.55,x+size*.85,y+size*.55);pixel(c,x-1,y+size*.75,3,2);
 }
}
