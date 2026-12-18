import test from 'node:test';
import assert from 'node:assert/strict';
import {heroAirPose} from '../src/hero-air.js';
import {ACTOR_RIG} from '../src/actor-registration.js';

const player=extra=>({grounded:true,dead:false,hurt:0,land:0,action:null,vy:0,...extra});
test('rise, fall, landing and hurt use the actual 24 measured cells',()=>{
 const cells=new Set();
 for(let n=0;n<6;n++){
  for(const p of [player({grounded:false,vy:-390+(n+.1)/6*390}),player({grounded:false,vy:(n+.1)/6*350}),player({land:.12*(1-(n+.1)/6)}),player({hurt:.32*(1-(n+.1)/6)})]){
   const pose=heroAirPose(p);assert.equal(pose.sheet,'hero-air');cells.add(pose.row+':'+pose.col);assert.equal(pose.coordinateSize,128);assert.equal(pose.size,128);assert.equal(pose.steel,true);assert.ok(pose.hand.every(Number.isFinite));
  }
 }
 assert.equal(cells.size,24);
});
test('air poses keep the crown anchored while the legs tuck inside the body frame',()=>{
 const rig=ACTOR_RIG['hero-air'];
 for(const row of [0,1])for(const crown of rig.crowns[row])assert.ok(Math.abs(crown[1]-60)<.001);
 for(const name of ['patrol-coherent','patrol-coherent-actions','hero-air']){
  const r=ACTOR_RIG[name];assert.equal(r.root,r.coordinateSize/2,'render origin follows compiler centre '+name);
 }
});
test('a jump body never overrides a sword attack, a ground stride or death',()=>{
 for(const p of [player(),player({dead:true,grounded:false}),player({grounded:false,action:{kind:'air'}}),player({land:.1,action:{kind:'light1'}})])assert.equal(heroAirPose(p),null);
 const p=player({grounded:false,vy:200}),copy=structuredClone(p);heroAirPose(p);assert.deepEqual(p,copy);
});
