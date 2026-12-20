import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {escapeHtml} from '../src/safety.mjs';
import {loadContent} from '../src/content.mjs';import {renderPages,shellHtml} from '../src/render.mjs';
const root=new URL('../',import.meta.url).pathname,read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('home opens directly with a bilingual terminal, a static geometric model and native links',()=>{
 for(const language of ['it','en']){
  const data=loadContent(root,{language});
  const pages=renderPages(data);
  const html=shellHtml({data,page:pages[0],css:'',js:'',csp:"default-src 'none'"});
  const role=html.match(/<p class="terminal-welcome">[\s\S]*?<\/span>\s*([^<]+)<\/p>/)[1];
  assert.equal(role,escapeHtml(data.home.soprattitolo));
  const actions=html.match(/<div class="terminal-actions">([\s\S]*?)<figure class="terminal-ribbon">/)[1];
  const links=[...actions.matchAll(/<a [^>]*href="([^"]+)">([^<]+)/g)].map(([,href,label])=>[href,label.trim()]);
  assert.deepEqual(links,[
   ['cv.html',language==='en'?'Profile and CV':'Profilo e CV'],
   ['ricerca.html#bibliografia',language==='en'?'Publications':'Pubblicazioni'],
   ['contatti.html',language==='en'?'Contact':'Contatti']
  ]);
  assert.match(html,/<div class="reading-links"><a href="cv\.html">/);
  for(const name of ['didattica','ricerca','blog'])assert.match(html,new RegExp('class="shell terminal-routes"[\\s\\S]*?href="'+name+'\\.html"'));
  assert.ok(html.includes('media/images/mobius-home.webp'));
  assert.doesNotMatch(html,/data-entry-(dialog|replay)|hero-portrait/);
  const css=read('src/home-ribbon.css');
  const path=css.match(/d:path\("([^"]+)"\)/)[1];
  const visible=css.match(/stroke-dasharray:([^}]+)/)[1];
  assert.ok(path.startsWith('M')&&path.endsWith('Z'));
  assert.ok(Math.abs(visible.split(' ').map(Number).reduce((a,b)=>a+b,0)-100)<.01);
 }
});
test('wireframe contains unique real mesh edges, without degenerate lines',()=>{
 const window={};vm.runInNewContext(read('public/assets/geometry-viewer.js'),{window,Uint16Array});
 const result=Array.from(window.MDCGeometry.edgeIndices(new Uint16Array([0,1,2,2,1,3,3,3,0])));
 const pairs=[];for(let i=0;i<result.length;i+=2){assert.ok(result[i]<result[i+1]);pairs.push(result[i]+','+result[i+1]);}
 assert.equal(new Set(pairs).size,pairs.length);assert.deepEqual(pairs,['0,1','1,2','0,2','1,3','2,3','0,3']);
});
test('all 24 models can provide bounded nonempty wireframes without modifying geometry',()=>{
 const window={};vm.runInNewContext(read('public/assets/geometry-viewer.js'),{window,ArrayBuffer,DataView,Float32Array,Int16Array,Uint16Array,Uint8Array,Math});
 const manifest=JSON.parse(read('public/geometry/manifest.json'));
 for(const g of manifest){const b=fs.readFileSync(new URL('../public/geometry/'+g.scene,import.meta.url));const m=window.MDCGeometry.decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),edges=window.MDCGeometry.edgeIndices(m.ix);assert.ok(edges.length>0&&edges.length<=m.ix.length*2);assert.ok(edges.every(n=>n<m.p.length/3));}
});
test('geometry controls remain bilingual and explicit in immersive mode',()=>{
 for(const language of ['it','en']){const d=loadContent(root,{language}),p=renderPages(d).find(p=>p.file==='geometrie.html'),h=shellHtml({data:d,page:p,css:'',js:'',csp:"default-src 'none'"});for(const control of ['data-geo-style','data-geo-expand','data-geo-close','data-geo-spin'])assert.ok(h.includes(control));assert.ok(h.includes(language==='en'?'Triangle mesh':'Maglia triangolare'));assert.ok(h.includes(language==='en'?'Immersive view':'Vista immersiva'));}
});
test('all models render with Canvas 2D when WebGL is unavailable, with bounded zoom and cleanup',()=>{
 const calls={fill:0,stroke:0,image:0},frames=new Map();let next=0;
 const ctx={setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){calls.fill++;},stroke(){calls.stroke++;},drawImage(){calls.image++;},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(){}};
 const canvas=()=>({width:0,height:0,setAttribute(){},getContext(type){return type==='2d'?ctx:null;},remove(){}});
 const document={hidden:false,createElement:canvas},window={devicePixelRatio:3};
 vm.runInNewContext(read('public/assets/geometry-viewer.js'),{document,window,performance,ResizeObserver:class{observe(){}unobserve(){}disconnect(){}},requestAnimationFrame(fn){frames.set(++next,fn);return next;},cancelAnimationFrame(id){frames.delete(id);},ArrayBuffer,DataView,Float32Array,Int16Array,Uint16Array,Uint8Array,Math});
 const v=new window.MDCGeometry.Viewer();assert.ok(v.software);
 const host={classList:{add(){},remove(){}},append(){},getBoundingClientRect(){return {width:1600,height:1200};}};v.attach(host);
 for(const g of JSON.parse(read('public/geometry/manifest.json'))){const b=fs.readFileSync(new URL('../public/geometry/'+g.scene,import.meta.url));v.load(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));for(const mode of ['glow','surface','wire'])v.setMode(mode);assert.ok(v.projected.every(Number.isFinite));assert.ok(v.canvas.width<=1400&&v.canvas.height<=1100);}
 assert.ok(calls.fill&&calls.stroke&&calls.image);v.setZoom(99);assert.equal(v.zoom,2.4);v.setZoom(-1);assert.equal(v.zoom,.65);v.auto=true;v.start();v.start();assert.equal(frames.size,1);v.detach();assert.equal(frames.size,0);assert.equal(v.host,null);assert.equal(v.auto,false);v.dispose();assert.equal(v.alive,false);
});
test('asynchronous geometry labels are translated after interactions',()=>{
 const window={},document={documentElement:{lang:'en'},addEventListener(){}};vm.runInNewContext(read('src/i18n-client.js'),{window,document});
 for(const [it,en] of [['Ferma rotazione','Stop rotation'],['Avvia rotazione','Start rotation'],['Mostra spiegazione','Show explanation'],['Vista immersiva','Immersive view'],['Disattiva le animazioni automatiche','Disable automatic animations']])assert.equal(window.MDCTranslate(it),en);
});
