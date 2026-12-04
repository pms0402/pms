import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {enemy,body,moveBody,solids} from '../src/world.js';
import {SPECIES,makeSpecies,nativeEnemyPose} from '../src/enemy-species.js';
import {enemyHurtbox,enemyHurtCenter} from '../src/enemy-hurtbox.js';
import {ATTACKS,newProfile,restoreProfile} from '../src/data.js';
import {worldBlade,bladeTouches} from '../src/blade.js';
import {resolveAbility,updateAbilities} from '../src/abilities.js';

function scene({state='recover',t=.1,dir=1}={}){
 const g=new Game();g.start();g.profile.tutorial.state='done';g.world.enemies=[];g.world.minibosses=[];g.world.traps=[];g.bossActive=false;g.world.sanctuaries=[];g.world.platforms=[{x:0,y:302,w:2000,h:100}];g.world.gates=[];g.world.routeWalls=[];g.world.movers=[];g.world.waterPlatforms=[];
 const e=makeSpecies(enemy('royal-fixture','watchman',440,302),'royalguard');Object.assign(e,{state,t,dir,shielding:false,stagger:0,vx:0,vy:0,walk:0,gaitPhase:0});g.world.enemies=[e];Object.assign(g.p,{x:540,y:302,dir:-1,grounded:true,vx:0,vy:0});return{g,e};
}
function echo(g,e,y){g.projectiles=[{kind:'echoBlade',friendly:true,x:e.x-40,y,vx:200,vy:0,damage:31,owner:'player',life:1,range:100,distance:0,hit:new Set(),pierce:2}];g.updateProjectiles(.3);}

test('the royal guard leaning recovery can be struck on its visible forward helmet with the actual thrust',()=>{
 const{g,e}=scene(),a={kind:'thrust',t:ATTACKS.thrust.windup+.04,spec:ATTACKS.thrust,air:false,hit:new Set(),serial:1};g.p.action=a;
 const blade=worldBlade(g.p);assert.equal(bladeTouches(blade,body(e)),false,'old collision box misses the forward armour');assert.equal(bladeTouches(blade,enemyHurtbox(e)),true);
 const hp=e.hp;g.resolveAttack(a);assert.ok(e.hp<hp);assert.ok(a.hit.has(e.id));const after=e.hp;g.resolveAttack(a);assert.equal(e.hp,after,'one swing still damages once');
 const spark=g.effects.find(q=>q.kind==='steelContact');assert.ok(spark);assert.ok(spark.x>e.x+e.w/2,'accepted contact stays at the forward armour instead of being clamped back to the old box');
});

test('echo projectiles hit the walking helmet and miss the empty space above a crouched recovery',()=>{
 const walk=scene({state:'idle',t:0});assert.ok(enemyHurtbox(walk.e).y<body(walk.e).y);const hp=walk.e.hp;echo(walk.g,walk.e,walk.e.y-56);assert.equal(walk.e.hp,hp-31);assert.ok(walk.g.effects.some(q=>q.kind==='steelContact'&&q.y<walk.e.y-walk.e.h));
 const crouch=scene(),before=crouch.e.hp;echo(crouch.g,crouch.e,crouch.e.y-50);assert.equal(crouch.e.hp,before,'a ray in the old box above the lowered helmet now misses');
});

test('the new body follows its lean when mirrored without adding cape, sword or shield reach',()=>{
 const{e}=scene();const right=enemyHurtbox(e);e.dir=-1;const left=enemyHurtbox(e);assert.equal(left.w,right.w);assert.equal(left.y,right.y);assert.equal(left.h,right.h);assert.equal(left.x,e.x*2-right.x-right.w);
 Object.assign(e,{state:'idle',t:0,dir:1});const box=enemyHurtbox(e),point=(x,y)=>bladeTouches({ax:e.x+x,ay:e.y+y,bx:e.x+x,by:e.y+y},box,0);
 assert.equal(point(-30,-25),false,'red cape does not create a damage target');assert.equal(point(29,-35),false,'shield edge does not create a body target');assert.equal(point(40,-22),false,'held sword does not create a body target');assert.equal(point(5,-45),true,'silver head and shoulder remain hittable');
});

test('all royal movement and combat poses produce bounded body boxes without changing physics',()=>{
 const{g,e}=scene(),physical=body(e),states=['idle','windup','attack','recover','guard'];
 for(const state of states)for(let i=0;i<24;i++){Object.assign(e,{state,t:i/24*.84,beat:i%3,prep:.86,gaitPhase:i/24,walk:i,vx:state==='idle'?20:0,shielding:state==='guard',stagger:0});const b=enemyHurtbox(e);assert.ok(b.w>=25&&b.w<=40);assert.ok(b.h>=35&&b.h<=60);assert.ok(b.y+b.h<=e.y+.001);assert.ok(Number.isFinite(b.x));assert.deepEqual(body(e),physical);assert.ok(nativeEnemyPose(e));}
 Object.assign(e,{vx:20,vy:0});moveBody(e,.1,solids(g));assert.equal(e.x,442);assert.equal(e.w,25);assert.equal(e.h,52);
});

test('chain and bell pulse aim at the same visible body centre as melee and projectiles',()=>{
 const chain=scene();chain.g.p.x=630;chain.g.p.dir=-1;const at=enemyHurtCenter(chain.e);assert.ok(chain.g.p.x-chain.e.x>180);assert.ok(chain.g.p.x-at.x<180);const hp=chain.e.hp;
 resolveAbility(chain.g,{kind:'blackChain',released:false,spec:{range:180,damage:17,bind:2,curse:4}});assert.equal(chain.e.hp,hp-17);assert.equal(chain.e.boundUntil,chain.g.clock+2);const cast=chain.g.effects.find(q=>q.kind==='chainCast');assert.deepEqual(cast.marks,[at]);
 const pulse=scene();pulse.g.p.x=590;const before=pulse.e.hp;pulse.g.abilityWaves=[{x:590,y:276,age:0,life:.5,range:140,damage:21,hit:new Set(),journey:undefined}];updateAbilities(pulse.g,.28);assert.equal(pulse.e.hp,before-21);
});

test('other species, bosses, minibosses, training, statistics and saved progression retain their existing body rules',()=>{
 for(const id of Object.keys(SPECIES).filter(id=>id!=='royalguard')){const e=makeSpecies(enemy('other','watchman',440,302),id);assert.deepEqual(enemyHurtbox(e),body(e),id);}
 for(const flag of ['boss','miniboss','training']){const{e}=scene();e[flag]=true;assert.deepEqual(enemyHurtbox(e),body(e),flag);}
 const d=SPECIES.royalguard;assert.deepEqual([d.hp,d.w,d.h,d.speed,d.windup,d.combo,d.reach],[210,25,52,65,.86,3,92]);const{e}=scene(),copy=structuredClone(e);enemyHurtbox(Object.freeze(e));assert.deepEqual(e,copy);
 const p=newProfile();p.started=true;p.flags.letter=true;p.tutorial.state='done';assert.deepEqual(restoreProfile(p),p);
});
