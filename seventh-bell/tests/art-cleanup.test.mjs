import test from 'node:test';import assert from 'node:assert/strict';
import {removeDetachedInk} from '../src/art-cleanup.js';
const mark=(d,w,x,y)=>d.set([140,150,160,255],(y*w+x)*4);
test('clipped neighbour limbs are removed while a held weapon and diagonal outline remain',()=>{
 const w=20,h=12,d=new Uint8ClampedArray(w*h*4);
 for(let y=3;y<10;y++)for(let x=3;x<7;x++)mark(d,w,x,y);
 for(let x=7;x<12;x++)mark(d,w,x,5);
 mark(d,w,13,5);mark(d,w,14,4);mark(d,w,15,3);
 mark(d,w,19,10);mark(d,w,19,11);
 assert.equal(removeDetachedInk(d,w,h),36);
 for(const [x,y]of[[13,5],[14,4],[15,3]])assert.equal(d[(y*w+x)*4+3],255);
 for(const [x,y]of[[19,10],[19,11]])assert.equal(d[(y*w+x)*4+3],0);
});
test('a clean actor retains all original colours and fully transparent cells remain empty',()=>{
 const d=new Uint8ClampedArray(8*8*4);for(let n=1;n<7;n++)mark(d,8,n,n);
 const before=d.slice();assert.equal(removeDetachedInk(d,8,8),6);assert.deepEqual(d,before);
 const empty=new Uint8ClampedArray(8*8*4);assert.equal(removeDetachedInk(empty,8,8),0);assert.ok(empty.every(v=>v===0));
});
