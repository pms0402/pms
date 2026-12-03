// A source-tool matte is not game scenery. Remove only border-connected light
// background; enclosed ivory fur highlights remain part of the illustration.
export function clearEdranBackdrop(data,width,height){
 const seen=new Uint8Array(width*height),queue=new Int32Array(width*height);let head=0,tail=0;
 function offer(x,y){if(x<0||y<0||x>=width||y>=height)return;const at=y*width+x;if(seen[at])return;seen[at]=1;const i=at*4,r=data[i],g=data[i+1],b=data[i+2];if(data[i+3]>=150&&(Math.min(r,g,b)<=208||Math.max(r,g,b)-Math.min(r,g,b)>=25))return;queue[tail++]=at;}
 for(let x=0;x<width;x++){offer(x,0);offer(x,height-1);}for(let y=0;y<height;y++){offer(0,y);offer(width-1,y);}
 while(head<tail){const at=queue[head++],x=at%width,y=Math.floor(at/width);data[at*4+3]=0;offer(x+1,y);offer(x-1,y);offer(x,y+1);offer(x,y-1);}
}
