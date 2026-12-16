import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ARCHITECTURE_SHEETS,isArchitectureSprite,isArchitectureCell,architectureCellSize,sceneryOpacity} from '../src/architecture-style.js';
import {journeyPropRect} from '../src/journey-renderer.js';

test('static architecture uses its material path without changing actors or masonry tiles',()=>{
 for(const id of ARCHITECTURE_SHEETS)assert.ok(isArchitectureSprite(id));
 for(const id of ['repairman','brag-forged','brag-stride','foes-5','masonry','weathered-stone','cathedral-detail']){
  assert.equal(isArchitectureSprite(id),false,id);assert.equal(isArchitectureCell(id,0,0),false,id);
 }
});

test('mixed prop atlases leave their original walkable floor colours outside material preparation',()=>{
 for(let col=0;col<4;col++)assert.equal(isArchitectureCell('objects',col,0),false);
 for(let col=0;col<3;col++)assert.equal(isArchitectureCell('archive-objects',col,1),false);
 for(let col=0;col<4;col++)assert.equal(isArchitectureCell('late-objects',col,2),false);
 assert.ok(isArchitectureCell('archive-objects',3,1),'archive chest is a prop');
 assert.ok(isArchitectureCell('objects',2,1),'shrine is a prop');
 assert.ok(isArchitectureCell('late-objects',2,0),'beacon is a prop');
 for(let row=0;row<4;row++)for(let col=0;col<6;col++)assert.ok(isArchitectureCell('journey-objects',col,row));
});

test('mixed floor cells keep their original preparation resolution',()=>{
 for(const[id,cols,row]of[['objects',4,0],['archive-objects',3,1],['late-objects',4,2]])for(let col=0;col<cols;col++)assert.equal(architectureCellSize(id,col,row,256),128,id+':'+col+':'+row);
 for(const id of ['architecture-doors','architecture-structures','journey-objects'])assert.equal(architectureCellSize(id,0,0,256),256,id);
 assert.equal(architectureCellSize('masonry',0,0,128),128);
});

test('packed floor pixels and pivots remain byte-identical to 0.24.0',()=>{
 const fixture=JSON.parse(readFileSync(new URL('./fixtures/architecture-floors-0240.json',import.meta.url)));
 const packed=JSON.parse(readFileSync(new URL('../assets/packed/manifest.json',import.meta.url)));
 assert.equal(Object.keys(fixture.cells).length,11);
 for(const[key,original]of Object.entries(fixture.cells))assert.deepEqual(packed.cells[key].slice(3),original,key+' original dimensions, pivot and RGBA SHA-256');
});

test('redrawn doors and large structures use the same prepared pixel materials',()=>{
 for(const[id,cols,rows]of[['architecture-doors',4,3],['architecture-structures',3,3]]){
  assert.ok(isArchitectureSprite(id),id);
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)assert.ok(isArchitectureCell(id,col,row),id+':'+col+':'+row);
 }
});

test('near scenery has readable material contrast while retaining depth',()=>{
 for(const type of ['archiveShelf','dockcargo','beacon','gearwheel','resonator','statue','tree']){
  const alpha=sceneryOpacity(type);assert.ok(alpha>=.6&&alpha<=.8,type);assert.ok(alpha<1,type+' remains behind the player');
 }
 assert.ok(sceneryOpacity('archiveShelf')>sceneryOpacity('statue'),'near furniture reads more clearly than rear stone dressing');
 assert.ok(Number.isFinite(sceneryOpacity('future-scenery')));
});

test('redrawn passage props retain the measured 0.24 destination rectangle and foot anchor',()=>{
 const baseline=JSON.parse(readFileSync(new URL('../review-architecture/journey-footprints-0240.json',import.meta.url)));
 const replaced=[0,2,3,4,5,6,8,9,10,11,12,13,14,15,16,17,21,22,23];
 for(const index of replaced){
  const cell=baseline.cells.find(c=>c.index===index);
  for(const height of [54,120,180,210,220]){
   const x=30980.25,y=302.75,oldWidth=height*cell.ratio;
   // A deliberately different prepared-source ratio must not resize the prop.
   const actual=journeyPropRect(index,x,y,height,{w:201,h:137});
   assert.deepEqual(actual,{x:Math.round(x-oldWidth/2),y:Math.round(y-height),w:Math.round(oldWidth),h:height},'old footprint '+index+' at '+height);
   assert.equal(actual.y+actual.h,Math.round(y),'foot anchor '+index);
   if(height===220)assert.equal(actual.w,cell.widthAt220,'measured width '+index);
  }
 }
 assert.deepEqual(journeyPropRect(1,100,200,120,{w:72,h:71}),{x:Math.round(100-120*72/71/2),y:80,w:Math.round(120*72/71),h:120},'unreplaced cell keeps its existing source-bounds path');
});
