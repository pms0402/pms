import test from 'node:test';
import assert from 'node:assert/strict';
import {marieFieldEffect,marieProjectile,marieEffect} from '../src/marie-renderer.js';
import {fieldTouches} from '../src/combat-fields.js';
import {bossCastCue} from '../src/boss-cues.js';

function context(){const draws=[];return{draws,save(){},restore(){},beginPath(){},rect(...args){this.clipRect=args;},clip(){},fillRect(...args){draws.push({args,color:this.fillStyle,alpha:this.globalAlpha});}};}

test('Marie ring light stays centred on the actual growing collision band on the world-pixel grid',()=>{
 const f=Object.freeze({owner:'marie',kind:'ring',x:300,y:294,age:.5,warning:0,duration:2.3,speed:222,ry:22,thickness:6}),c=context(),r={c,g:{clock:1}};
 assert.equal(marieFieldEffect(r,f),true);const radius=f.age*f.speed,core=c.draws.filter(p=>p.color==='#ede5c8');assert.ok(core.length>0);
 assert.ok(core.some(p=>p.args[0]===Math.round(f.x-radius)));assert.ok(core.some(p=>p.args[0]===Math.round(f.x+radius)));
 assert.equal(fieldTouches(f,{x:f.x+radius,y:302,w:18,h:43}),true);assert.equal(fieldTouches(f,{x:f.x+radius+45,y:302,w:18,h:43}),false);
 assert.ok(c.draws.every(p=>p.args.every(Number.isInteger)),'every mark uses complete native pixels');
 const xMin=Math.min(...c.draws.map(p=>p.args[0])),xMax=Math.max(...c.draws.map(p=>p.args[0]+p.args[2]));assert.ok(xMin>=f.x-radius-f.thickness-1);assert.ok(xMax<=f.x+radius+f.thickness+2);
});

test('silence art is clipped to its existing ground footprint and rendering does not advance the field',()=>{
 const f=Object.freeze({owner:'marie',kind:'silence',x:340,y:290,w:150,h:12,age:1,warning:.75,duration:4.6}),c=context(),r={c,g:{clock:1}},before={...f};
 assert.equal(marieFieldEffect(r,f),true);assert.deepEqual(c.clipRect,[340,290,150,12]);assert.deepEqual({...f},before);
 assert.equal(fieldTouches(f,{x:380,y:302,w:18,h:43}),true);assert.equal(fieldTouches(f,{x:380,y:270,w:18,h:43}),false,'an airborne player above the real strip remains outside it');
});

test('non-Marie hazards and projectiles continue through their existing renderers',()=>{
 const c=context(),g={clock:0};assert.equal(marieFieldEffect({c,g},{owner:'carillon',kind:'ring'}),false);assert.equal(marieProjectile(c,{owner:'censer',kind:'note'},g),false);assert.equal(marieProjectile(c,{owner:'marie',kind:'sunbolt'},g),false);assert.equal(marieEffect({c,g},{kind:'bossCastBloom',style:'brag'}),false);assert.equal(c.draws.length,0);
});

test('the short cast flash uses a recorded hand point without moving the boss or extending an attack',()=>{
 const c=context(),effect=Object.freeze({kind:'marieCast',x:380.4,y:251.8,life:.09,max:.18}),g=Object.freeze({clock:1}),before={...effect};
 assert.equal(marieEffect({c,g},effect),true);assert.deepEqual({...effect},before);assert.ok(c.draws.every(p=>p.args.every(Number.isInteger)));assert.ok(c.draws.every(p=>Math.abs(p.args[0]-effect.x)<9&&Math.abs(p.args[1]-effect.y)<5),'the flash is only a small accepted clapper/hand cue');
});

test('a delayed reverse bell gets its own cue without consuming the current choir attack cue',()=>{
 const sounds=[],g={effects:[],sound:(name,details)=>sounds.push({name,details})},e={id:'marie',boss:true,phase:1,state:'windup',pattern:'choirShards',attackSerial:12,cueSerial:11,x:300,y:302,dir:1,t:0,stagger:0,marieReturningCue:true};
 bossCastCue(g,e);assert.equal(e.cueSerial,11);assert.equal(g.effects[0].pattern,'reversePeal');assert.equal(g.effects[0].returning,true);assert.equal(sounds[0].name,'marieReverse');
 e.marieReturningCue=false;bossCastCue(g,e);assert.equal(e.cueSerial,12);assert.equal(g.effects[1].pattern,'choirShards');assert.equal(sounds[1].name,'marieShards');bossCastCue(g,e);assert.equal(g.effects.length,2,'the original cast still emits only once');
 const other={id:'brag',boss:true,type:'brag',h:105,x:300,y:302,dir:-1,attackSerial:1,cueSerial:0};bossCastCue(g,other);assert.equal(g.effects.at(-1).kind,'bossCastBloom');assert.equal(sounds.at(-1).name,'bossCast');assert.equal(sounds.at(-1).details.bossStyle,'brag');
});
