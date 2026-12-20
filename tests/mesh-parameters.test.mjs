import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createMeshes} from '../src/meshes/models.mjs';
import {meshEquation} from '../src/mesh-equations.mjs';

const {ids, makeMesh} = createMeshes();
const code = readFileSync(new URL('../src/meshes/parameters.js',import.meta.url),'utf8');
const {meshParameter, makeParametricMesh:mesh} = runInNewContext(code+
  '\n({meshParameter,makeParametricMesh})', {makeMesh, Math});
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-10, a+' ≠ '+b);
const models = ids.filter(id => id!=='profili');

test('each study has a bilingual control, native maths and finite exportable geometry', () => {
  assert.equal(models.length,13);
  assert.equal(meshParameter('profili'),null);
  for (const id of models) {
    const {min,max,step,value,label} = meshParameter(id);
    assert.ok(min<=value && value<=max && step>0, id);
    close((value-min)/step,Math.round((value-min)/step));
    assert.notEqual(label,meshParameter(id,'en').label);
    const it = meshEquation(id,'it'), en = meshEquation(id,'en');
    assert.match(it,/<math .*<\/math>/);
    assert.match(en,/<math .*<\/math>/);
    assert.notEqual(it,en);
    const original = makeMesh(id);
    const initial = mesh(id,value,0,original);
    assert.deepEqual(initial.verts.slice(0,original.verts.length),original.verts,id);
    const a = mesh(id,min,0,original), b = mesh(id,max,0,original);
    for (const scene of [a,b]) {
      assert.ok(scene.verts.every(v => v.length===3 && v.every(Number.isFinite)),id);
      assert.ok(scene.faces.every(f => f.every(i => scene.verts[i])),id);
      assert.ok(scene.edges.every(([a,b]) => scene.verts[a] && scene.verts[b]),id);
    }
    if (id!=='buca') assert.notDeepEqual(a.verts,b.verts,id);
  }
});

test('the catenoid opens its seam into a helicoid through an isometric associate family', () => {
  const initial = mesh('catenoide',0);
  for (const degree of [1,45,90]) {
    const surface = mesh('catenoide',degree);
    assert.equal(surface.verts.length,53*31);
    assert.equal(surface.faces.length,initial.faces.length);
    const p = surface.verts[15*53], q = surface.verts[16*53-1];
    close(Math.hypot(...p.map((x,i) => x-q[i])), 2*Math.PI*Math.sin(degree*Math.PI/180));
    const a = surface.verts[15*53+10], b = surface.verts[15*53+11];
    const c = Math.cos(degree*Math.PI/180), s = Math.sin(degree*Math.PI/180);
    close(Math.hypot(...a.map((x,i) => x-b[i])), Math.hypot(2*c*Math.sin(Math.PI/52),s*2*Math.PI/52));
  }
});

test('Costa retains three boundaries and Euler characteristic −3 at each resolution', () => {
  let total=0;
  for (let n=4; n<=20; n+=2) {
    const {verts,edges,faces} = mesh('costa',n);
    assert.ok(total<verts.length);
    total=verts.length;
    assert.equal(verts.length-edges.length+faces.length,-3);
    const boundary = new Map(edges.filter(e => e[2]===3).map(([a,b]) => [a,b]));
    for (let ring=0; ring<3; ring++) {
      const first=boundary.keys().next().value;
      let a=first;
      for (let k=0; k<4*n; k++) {
        const b=boundary.get(a);
        assert.ok(boundary.delete(a));
        a=b;
      }
      assert.equal(a,first);
    }
    assert.equal(boundary.size,0);
  }
});

test('wave superposition and fixed membrane modes reverse sign after half a period', () => {
  const one=mesh('interferenza',0), both=mesh('interferenza',100);
  const mid=(one.verts.length-1)/2;
  close(both.verts[mid][2],2*one.verts[mid][2]);
  for (let m=0;m<=6;m++) {
    const shape=mesh('membrana',m);
    assert.equal(Math.abs(shape.verts.at(-1)[2])>.01,m===0);
    for (const v of shape.verts.slice(-65,-1)) close(v[2],0);
    const half=mesh('membrana',m,.5);
    shape.verts.forEach((v,i) => close(v[2],-half.verts[i][2]));
  }
  const half=mesh('interferenza',100,.5);
  both.verts.forEach((v,i) => close(v[2],-half.verts[i][2]));
});

test('the particle crosses both wells, clears the saddle and returns to its starting point', () => {
  for (const [percent,x] of [[0,1.5],[25,0],[50,-1.5],[75,0],[100,1.5]]) {
    const point=mesh('buca',percent).verts.at(-1);
    close(point[0],x);
    close(point[1],0);
    close(point[2],.57*(x*x-1)**2);
  }
});
