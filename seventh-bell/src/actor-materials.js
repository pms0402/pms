// Fixed material ramps, independent of pose, exposed skin or frame histogram.
// This source preparation does not affect scenery or terrain palettes.
const iron=[[28,43,53],[44,60,68],[64,83,90],[91,112,117],[126,144,144],[169,180,166]];
const leather=[[48,44,41],[79,65,54],[113,91,67],[149,128,90],[185,165,120]];
const cloth=[[73,53,58],[106,71,69],[146,97,81],[187,137,112]];
export function actorFringe(r,g,b){
 return r>200&&g<70&&b<70||g>100&&g>r*1.4&&g>b*1.6
  ||b>170&&b>r*1.8&&b>g*1.5||r>180&&g>150&&b<60;
}
export function patrolMaterials(data){
 for(let i=0;i<data.length;i+=4)if(data[i+3]){
  const r=data[i],g=data[i+1],b=data[i+2],ramp=r>g*1.35&&r>b*1.3?cloth:r>g*1.04&&g>b*1.06?leather:iron;
  let best=ramp[0],distance=Infinity;
  for(const c of ramp){const d=(r-c[0])**2*2+(g-c[1])**2*3+(b-c[2])**2;if(d<distance){distance=d;best=c;}}
  data[i]=best[0];data[i+1]=best[1];data[i+2]=best[2];
 }
}
