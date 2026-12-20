import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {meshCatalog} from '../src/mesh-studies.mjs';

const read=file=>fs.readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
const sandbox={meshCatalog,location:{hash:''},window:{addEventListener(){}},document:{addEventListener(){}}};
vm.runInNewContext(read('meshes/parameters.js')+'\n'+read('mesh-viewer.js'),sandbox);
const parse=sandbox.meshViewState;

test('shared views retain exact cameras, continuous vibration phase, both layers and mix',()=>{
 const hash='#mesh3d=membrana,0.125,-0.4,1.18,1,2,0.42~vortice,-1.25,0.8,1,2,3.85,0~0,1,63,1';
 const state=parse(hash);
 assert.equal(state.shots[0].phase,.42);
 assert.equal(state.shots[0].pitch,-.4);
 assert.equal(state.shots[0].zoom,1.18);
 assert.equal(state.shots[1].style,2);
 assert.equal(state.shots[1].param,3.85);
 assert.equal(state.overlay,1);
 assert.equal(state.linked,0);
 assert.equal(state.mix,63);
 assert.equal(state.active,1);
 assert.deepEqual(parse('#/geometrie.html'+hash),state);
});

test('each catalogue entry accepts the default parameter and valid extrema',()=>{
 for(const item of meshCatalog){
  const spec=sandbox.meshParameter(item.id);
  for(const param of [spec.min,spec.value,spec.max]){
   const hash='#mesh3d='+item.id+',0,0,1,0,'+param+',0';
   assert.equal(parse(hash)?.shots[0].param,param,item.id);
  }
 }
});

test('invalid states never start rendering',()=>{
 const view='basalto,0,0,1,0,100,0',second='cresta,0,0,1,0,100,0';
 for(const invalid of ['','unknown,0,0,1,0,0,0','vortice,1,1,1,0,2.41,0',
  'basalto,NaN,0,1,0,100,0','basalto,0,0,99,0,100,0','basalto,1e999,0,1,0,100,0',
  'basalto,0,0,1,0,999,0','basalto,0,0,1,4,100,0','basalto,0,0,1,0,100,1',
  view+'~'+view+'~1,1,20,1',view+'~'+second+'~1,1,99,0',view+'~'+second,view.repeat(30)]){
  assert.equal(parse('#mesh3d='+invalid),null,invalid);
 }
});
