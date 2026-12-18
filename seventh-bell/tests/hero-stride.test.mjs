import test from 'node:test';
import assert from 'node:assert/strict';
import {locomotionPose,newGait} from '../src/locomotion.js';
import {ACTOR_RIG} from '../src/actor-registration.js';

test('armed walk and run use alternating contact cycles and hold the sword near the hip',()=>{
 for(const style of ['walk','run']){
  const poses=[];
  for(let n=0;n<8;n++){
   const p={grounded:true,vx:style==='run'?178:90,hurt:0,land:0,dead:false,action:null,gait:{...newGait(),state:'stride',style,phase:n/8}},copy=structuredClone(p),pose=locomotionPose(p);
   assert.deepEqual(p,copy);assert.equal(pose.sheet,'hero-stride');assert.equal(pose.row,style==='run'?1:0);assert.equal(pose.col,n);assert.equal(pose.steel,true);assert.equal(pose.size,128);poses.push(pose);
   assert.ok(pose.hand[1]>82,'the weapon hand stays at the hip instead of rising to the chest');
  }
  for(let n=0;n<8;n++){
   const a=poses[n].hand,b=poses[(n+1)%8].hand;
   assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<5,'the hilt does not jump across the body or loop seam');
  }
  const rig=ACTOR_RIG['hero-stride'];assert.ok(rig.sourceMargins.flat().every(m=>Math.min(...m)>2),'no clipped gait drawing');
 }
});
