// One material palette, sampled from the original ready stance. Each source
// frame is mapped once when cached, so changing sheets cannot change exposure.
// Pixels keep their local shading order; this never adjusts the world camera.
const light=(r,g,b)=>Math.round(.2126*r+.7152*g+.0722*b);
export function heroMaterial(r,g,b){
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b),chroma=hi-lo;
 if(chroma<8||chroma/Math.max(1,hi)<.08)return 0;
 if(g>r*1.3&&b>r*1.3&&chroma/hi>.55)return -1;
 if(r>g*1.18&&r>b*1.18&&g<b*1.35)return 1;
 if(r>g&&g>=b)return 2;
 return 3;
}
export function heroPalette(pixels){
 const groups=Array.from({length:4},()=>[]);
 for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>=150){const rgb=[pixels[i],pixels[i+1],pixels[i+2]],m=heroMaterial(...rgb);if(m>=0)groups[m].push(rgb);}
 return groups.map(colors=>{
  colors.sort((a,b)=>light(...a)-light(...b));
  return Array.from({length:32},(_,j)=>{
   const sample=colors.slice(Math.floor(j*colors.length/32),Math.max(Math.floor(j*colors.length/32)+1,Math.floor((j+1)*colors.length/32)));
   return [0,1,2].map(k=>Math.round(sample.reduce((sum,c)=>sum+c[k],0)/sample.length));
  });
 });
}
const tables=new WeakMap();
export function matchHeroPalette(pixels,palette){
 // A colour has one meaning across the entire character. The former
 // per-frame histogram promoted dark cloth when the amount of exposed skin
 // or armour changed, making the character brighten during a sword swing.
 let table=tables.get(palette);if(!table){table={ramps:palette.map(r=>[1,6,12,18,24,31].map(i=>r[i])),cache:new Map()};tables.set(palette,table);}
 for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>=150){
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2],m=heroMaterial(r,g,b);
  if(m<0){pixels[i+3]=0;continue;}
  const key=m*32768+(r>>3)*1024+(g>>3)*32+(b>>3);let rgb=table.cache.get(key);
  if(!rgb){const qr=(r>>3)*8+4,qg=(g>>3)*8+4,qb=(b>>3)*8+4;let distance=Infinity;for(const candidate of table.ramps[m]){const d=(qr-candidate[0])**2*2+(qg-candidate[1])**2*3+(qb-candidate[2])**2;if(d<distance){distance=d;rgb=candidate;}}table.cache.set(key,rgb);}
  pixels[i]=rgb[0];pixels[i+1]=rgb[1];pixels[i+2]=rgb[2];
 }
}
