// Stable six-tile shuffle: no save field or frame-dependent randomness.
// Swapping only the first two entries keeps the last entry unchanged, so a
// neighbouring bag can avoid it without recursion or a world-wide generator.
const bags=new Map();
function hash(n){n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return(n^(n>>>16))>>>0;}
function rawBag(x,y){
 const values=[0,1,2,3,4,5];let seed=hash(Math.imul(x,0x1f123bb5)^Math.imul(y,0x5f356495)^0x7be11);
 for(let i=5;i>0;i--){seed=hash(seed+i);const j=seed%(i+1);[values[i],values[j]]=[values[j],values[i]];}
 return values;
}
export function terrainVariant(tileX,tileY){
 const block=Math.floor(tileX/6),key=block+','+tileY;let values=bags.get(key);
 if(!values){values=rawBag(block,tileY);if(values[0]===rawBag(block-1,tileY)[5])[values[0],values[1]]=[values[1],values[0]];
  if(bags.size>=256)bags.delete(bags.keys().next().value);bags.set(key,values);
 }
 return values[tileX-block*6];
}
