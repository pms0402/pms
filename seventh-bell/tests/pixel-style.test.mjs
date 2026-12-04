import test from 'node:test';
import assert from 'node:assert/strict';
import {pixelPalette,pixelViewport,RAMPART_PALETTE} from '../src/pixel-style.js';

const ink=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
const palette=new Set(RAMPART_PALETTE.map(s=>ink(s).join(',')));
test('native artwork uses one fixed palette and hard alpha without exposure changes',()=>{
 const data=Uint8ClampedArray.from([58,66,74,0,58,66,74,127,58,66,74,128,58,66,74,255]);
 pixelPalette(data,4,1);assert.deepEqual([data[3],data[7],data[11],data[15]],[0,0,255,255]);assert.deepEqual([...data.slice(0,8)],[0,0,0,0,0,0,0,0]);assert.deepEqual(data.slice(8,12),data.slice(12,16));assert.ok(palette.has([...data.slice(8,11)].join(',')));
 const uniform=new Uint8ClampedArray(7*7*4);for(let i=0;i<uniform.length;i+=4)uniform.set([111,125,129,255],i);pixelPalette(uniform,7,7);const first=uniform.slice();pixelPalette(uniform,7,7);assert.deepEqual(uniform,first);
});
test('one-pixel actor contour keeps the silhouette, internal shading and a narrow feature',()=>{
 const w=9,h=9,data=new Uint8ClampedArray(w*h*4);for(let y=2;y<=6;y++)for(let x=2;x<=6;x++)data.set([160,170,150,255],(y*w+x)*4);
 data.set([160,170,150,255],(4*w+7)*4);const before=Array.from({length:w*h},(_,i)=>data[i*4+3]);pixelPalette(data,w,h,true);
 assert.deepEqual(Array.from({length:w*h},(_,i)=>data[i*4+3]),before);assert.deepEqual([...data.slice((2*w+4)*4,(2*w+4)*4+3)],ink(RAMPART_PALETTE[0]));assert.notDeepEqual([...data.slice((4*w+4)*4,(4*w+4)*4+3)],ink(RAMPART_PALETTE[0]));assert.equal(data[(4*w+7)*4+3],255);
});
test('device pixel scaling stays integral at desktop, iPad, mobile and fractional DPRs',()=>{
 for(const dpr of [1,1.25,2,3])for(const [width,height] of [[1280,720],[1365,767],[1024,768],[768,1024],[844,390],[390,844],[375,812],[320,568]]){
  const v=pixelViewport(width,height,dpr),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${width}×${height}@${dpr}: ${a} ≠ ${b}`);
  assert.ok(Number.isInteger(v.width)&&Number.isInteger(v.height)&&Number.isInteger(v.scale));near(v.cssWidth*dpr/v.width,v.scale);near(v.cssHeight*dpr/v.height,v.scale);near(v.left*dpr,Math.round(v.left*dpr));near(v.top*dpr,Math.round(v.top*dpr));assert.ok(v.cssWidth<=width+1e-8&&v.cssHeight<=height+1e-8);assert.ok(width-v.cssWidth<v.scale/dpr+1e-8&&height-v.cssHeight<v.scale/dpr+1e-8);
 }
});
