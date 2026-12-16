// Art is sampled once onto the game's one-world-pixel grid. The resulting
// bitmap is always painted 1:1; source-sheet pixels are never stretched live.
export const RAMPART_PALETTE = [
 '#101c27','#1c2b35','#2c3c44','#40535a','#5b7075','#7e9090','#a9b4a6','#d4d4b8',
 '#202b2c','#384440','#526053','#74836a','#a1aa80',
 '#302c29','#4f4136','#715b43','#95805a','#b9a578','#ded0a3',
 '#29262c','#49353a','#6a4745','#926151','#bb8970',
 '#182e36','#29454b','#3b6063','#63817a','#94a59a',
 '#252e3b','#3e4d5c','#62727e','#91a0a6','#c4cccb','#ede5c8',
 '#303b40','#424b4c','#5c6665','#7d8480','#a1a598'
];
const rgb=RAMPART_PALETTE.map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)));
const lookup=new Int16Array(32768).fill(-1),cache=new Map(),ids=new WeakMap();
let sequence=0,bytes=0,builds=0,hits=0,evictions=0;
const LIMIT=16*1024*1024;
const closeColors=rgb.map(a=>rgb.map(b=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])<=135));
function color(r,g,b){
 const key=(r>>3)*1024+(g>>3)*32+(b>>3);let best=lookup[key];if(best>=0)return best;
 r=(r>>3)*8+4;g=(g>>3)*8+4;b=(b>>3)*8+4;
 let distance=Infinity;for(let n=0;n<rgb.length;n++){const p=rgb[n],d=(r-p[0])**2*2+(g-p[1])**2*3+(b-p[2])**2;if(d<distance){best=n;distance=d;}}lookup[key]=best;return best;
}
export function pixelPalette(data,width,height,outline=false){
 const mask=outline?new Uint8Array(width*height):null;if(mask)for(let i=0;i<mask.length;i++)mask[i]=data[i*4+3]>=128?1:0;
 const indices=new Uint8Array(width*height).fill(255);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4;if(data[i+3]<128){data[i]=data[i+1]=data[i+2]=data[i+3]=0;continue;}
  const edge=outline&&(x===0||y===0||x===width-1||y===height-1||!mask[y*width+x-1]||!mask[y*width+x+1]||!mask[(y-1)*width+x]||!mask[(y+1)*width+x]);
  const index=edge?0:color(data[i],data[i+1],data[i+2]),p=rgb[index];indices[y*width+x]=index;data[i]=p[0];data[i+1]=p[1];data[i+2]=p[2];data[i+3]=255;
 }
 // Remove isolated texture specks, never a connected edge or a thin feature.
 // No blur, dithering, frame-dependent exposure, or added artificial texture.
 for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
  const n=y*width+x,a=indices[n];if(a===255||a===0)continue;const l=indices[n-1],r=indices[n+1],u=indices[n-width],d=indices[n+width];if(l===a||r===a||u===a||d===a||l===255||r===255||u===255||d===255)continue;
  const b=l===r&&(l===u||l===d)?l:u===d&&(u===l||u===r)?u:-1;if(b<0||!closeColors[a][b])continue;
  const p=rgb[b],i=n*4;data[i]=p[0];data[i+1]=p[1];data[i+2]=p[2];
 }
 return data;
}
function identity(source){if(!ids.has(source))ids.set(source,++sequence);return ids.get(source);}
function raster(source,key,w,h,paint,outline=false){
 key=identity(source)+':'+key;if(cache.has(key)){const c=cache.get(key);cache.delete(key);cache.set(key,c);hits++;return c;}
 const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));const p=c.getContext('2d',{willReadFrequently:true});p.imageSmoothingEnabled=false;paint(p,c.width,c.height);const image=p.getImageData(0,0,c.width,c.height);pixelPalette(image.data,c.width,c.height,outline);
 // Rotated swords otherwise retain a mostly empty 128×128 canvas for every
 // pose. Trim it after rasterization; keep the origin so the wrist never moves.
 let left=c.width,top=c.height,right=-1,bottom=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(image.data[(y*c.width+x)*4+3]){if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;if(y>bottom)bottom=y;}
 if(right<left){left=top=0;right=bottom=0;}c.pixelOffsetX=left;c.pixelOffsetY=top;
 if(left||top||right+1<c.width||bottom+1<c.height){c.width=right-left+1;c.height=bottom-top+1;}p.putImageData(image,-left,-top);builds++;
 const size=c.width*c.height*4;if(size<=LIMIT){while(bytes+size>LIMIT&&cache.size){const[k,old]=cache.entries().next().value;cache.delete(k);bytes-=old.width*old.height*4;old.width=old.height=0;evictions++;}cache.set(key,c);bytes+=size;}
 return c;
}
function stamp(ctx,image,x,y){ctx.drawImage(image,Math.round(x)+image.pixelOffsetX,Math.round(y)+image.pixelOffsetY);}
export function paintNativeSprite(ctx,s,left,top,w,h,dx,dy,dw,dh){
 const outline=left===s.opaqueBounds.x&&top===s.opaqueBounds.y&&w===s.opaqueBounds.w&&h===s.opaqueBounds.h&&/^(edran-remade-(?!gate)|marie-rework|marie-awakened|brag-(forged|overheated|reactions|stride)|repairman|cut-|gait-|motion-extras|swordplay)/.test(s.id||'');
 const native=raster(s,[left,top,w,h,Math.round(dw),Math.round(dh),outline].join(','),dw,dh,(c,nw,nh)=>c.drawImage(s.image,(s.sx||0)+left-s.opaqueBounds.x,(s.sy||0)+top-s.opaqueBounds.y,w,h,0,0,nw,nh),outline);
 stamp(ctx,native,dx,dy);
}
export function paintNativeImage(ctx,image,x,y,w,h){
 const native=raster(image,[w,h].join(','),w,h,(c,nw,nh)=>c.drawImage(image,0,0,nw,nh));stamp(ctx,native,x,y);
}
// Prepare the large, fixed-size battle backdrops while the loading screen is
// still visible; approaching the arena then only rasterizes small pose cells.
export async function preparePixelBackdrops(images){
 for(const image of images){raster(image,'1200,675',1200,675,(c,w,h)=>c.drawImage(image,0,0,w,h));await new Promise(resolve=>setTimeout(resolve,0));}
}
export function paintNativeSteel(ctx,pose,s,length,guard,grip,axis){
 const b=s.opaqueBounds,scale=pose.size/128,w=length/(1-guard),h=w*b.h/b.w/s.sourceAspect*1.35,size=128;
 // The forged asset already has its own dark edge. An extra inset contour
 // would consume a two-pixel cutting bevel and turn the blade into a black bar.
 const native=raster(s,[pose.angle,w,h].join(','),size,size,c=>{c.translate(size/2,size/2);c.rotate(pose.angle*Math.PI/180);c.drawImage(s.image,s.sx||0,s.sy||0,b.w,b.h,-grip*w,-axis*h,w,h);});
 stamp(ctx,native,(pose.hand[0]-pose.root)*scale-size/2,(pose.hand[1]-pose.foot)*scale-size/2);
}
export const pixelStyleStats=()=>({bytes,limit:LIMIT,cached:cache.size,builds,hits,evictions,palette:rgb.length});

// Integer *device* pixels, including Retina and noninteger desktop DPRs.
export function pixelViewport(width,height,dpr=1){
 dpr=Number.isFinite(dpr)&&dpr>0?dpr:1;const nominal=Math.min(4,Math.max(1,Math.floor(Math.min(width/360,height/360))));
 const scale=Math.max(1,Math.round(nominal*dpr)),w=Math.max(1,Math.floor(width*dpr/scale)),h=Math.max(1,Math.floor(height*dpr/scale));
 return{width:w,height:h,scale,cssWidth:w*scale/dpr,cssHeight:h*scale/dpr,left:Math.floor((width*dpr-w*scale)/2)/dpr,top:Math.floor((height*dpr-h*scale)/2)/dpr};
}
