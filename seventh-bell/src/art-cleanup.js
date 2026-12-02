// Atlas cells may contain a clipped tip from a neighbouring drawing. Keep the
// connected actor, including diagonals and tiny gaps in its pixel outline.
// This runs only in the offline source compiler, never during packed loading.
export function removeDetachedInk(data,width,height){
 const labels=new Int32Array(width*height),queue=new Int32Array(width*height);
 let label=0,largest=0,largestSize=0;
 for(let start=0;start<labels.length;start++){
  if(labels[start]||!data[start*4+3])continue;
  label++;let head=0,tail=1;queue[0]=start;labels[start]=label;
  while(head<tail){const p=queue[head++],x=p%width,y=Math.floor(p/width);
   for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    const nx=x+dx,ny=y+dy;if(nx<0||nx>=width||ny<0||ny>=height)continue;
    const n=ny*width+nx;if(!labels[n]&&data[n*4+3]){labels[n]=label;queue[tail++]=n;}
   }
  }
  if(tail>largestSize){largestSize=tail;largest=label;}
 }
 for(let p=0;p<labels.length;p++)if(labels[p]!==largest)data[p*4+3]=0;
 return largestSize;
}
