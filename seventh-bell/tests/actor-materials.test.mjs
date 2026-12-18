import test from 'node:test';
import assert from 'node:assert/strict';
import {matchHeroPalette} from '../src/hero-palette.js';
import {actorFringe,patrolMaterials} from '../src/actor-materials.js';
const palette=Array.from({length:4},(_,m)=>Array.from({length:32},(_,n)=>[20+n*5+m,18+n*4,16+n*3]));
test('the same cloth pixel keeps its colour when a pose exposes more skin or armour',()=>{
 const a=new Uint8ClampedArray([70,55,40,255,80,60,40,255]);
 const b=new Uint8ClampedArray([70,55,40,255,...Array.from({length:100},()=>[210,160,130,255]).flat()]);
 matchHeroPalette(a,palette);matchHeroPalette(b,palette);
 assert.deepEqual([...a.slice(0,4)],[...b.slice(0,4)]);
 const c=new Uint8ClampedArray([70,55,40,255]);matchHeroPalette(c,palette,true);assert.deepEqual([...c],[...a.slice(0,4)],'walking does not introduce a second exposure rule');
});
test('hero colour preparation has a bounded fixed ramp and removes saturated export cyan',()=>{
 const data=new Uint8ClampedArray(Array.from({length:256},(_,n)=>[n,n*.8,n*.6,255]).flat());
 matchHeroPalette(data,palette);const colors=new Set();for(let i=0;i<data.length;i+=4)if(data[i+3])colors.add([...data.slice(i,i+3)].join(','));assert.ok(colors.size<=24);
 const cyan=new Uint8ClampedArray([0,220,240,255]);matchHeroPalette(cyan,palette);assert.equal(cyan[3],0);
});
test('export fringe removal keeps the soldier’s red scarf, brown leather and grey iron',()=>{
 for(const c of [[240,15,10],[0,220,30],[15,30,240],[240,220,10]])assert.equal(actorFringe(...c),true,c.join(','));
 for(const c of [[180,65,48],[113,91,67],[126,144,144],[32,43,53]])assert.equal(actorFringe(...c),false,c.join(','));
});
test('patrol material preparation retains alpha and avoids frame-dependent highlights',()=>{
 const a=new Uint8ClampedArray([220,220,220,255,180,65,48,255,113,91,67,0]),b=a.slice();
 patrolMaterials(a);patrolMaterials(b);assert.deepEqual(a,b);assert.ok(a[0]<=169&&a[1]<=180&&a[2]<=166);assert.equal(a[3],255);assert.equal(a[11],0);
});
