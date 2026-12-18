import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import surface from '../src/spectrum-view.cjs';
import {soundtrackPage} from '../src/soundtrack.mjs';

const data=JSON.parse(fs.readFileSync(new URL('../source-materials/music/descending-fields-spectrum.json',import.meta.url)));
test('the initial and final twelve-second views use the track data without wrapping past the last frame',()=>{
 const levels=Buffer.from(data.levels,'base64');
 const view=time=>surface.mesh(levels,data.bands,data.framesPerSecond,time);
 assert.notDeepEqual(view(48),view(78));
 assert.equal(levels.length,(270*data.framesPerSecond+1)*data.bands);
 const silence=surface.mesh(new Uint8Array(levels.length),data.bands,data.framesPerSecond,270);
 assert.deepEqual(view(270).slice(0,-1),silence.slice(0,-1));
});
test('both languages provide a drawn spectrum, a native seek range and a direct MP3 fallback',()=>{
 for(const en of [false,true]){
  const h=soundtrackPage({titolo:'Descending Fields',sottotitolo:'',testo:'',ascolto:'',percorso:''},en);
  assert.equal((h.match(/data-spectrum-row=/g)||[]).length,25);
  assert.match(h,/data-track-controls hidden/);
  assert.match(h,/type="range" min="0" max="270"/);
  assert.match(h,/href="audio\/descending-fields\.mp3"/);
  assert.ok(h.includes(en?'Track spectrum':'Spettro del brano'));
 }
});

import vm from 'node:vm';
const browserCode=fs.readFileSync(new URL('../src/spectrum-view.cjs',import.meta.url),'utf8');

function domView({reduced=false,portable=false}={}){
 function element(){
  const events=new Map(),attributes=new Map();
  return {events,attributes,dataset:{},hidden:false,
   addEventListener(key,fn){events.set(key,fn);},removeEventListener(key){events.delete(key);},
   setAttribute(key,v){attributes.set(key,v);}};
 }
 const play=element(),range=Object.assign(element(),{max:'270',value:'0'}),clock=element(),feedback=element(),interval=element();
 const controls=Object.assign(element(),{hidden:true,querySelector(key){return {button:play,input:range,output:clock,'[role=status]':feedback}[key];}});
 const groups=Array.from({length:25},()=>({children:[element(),element(),element()]}));
 const figure={dataset:{levels:data.levels,bands:data.bands,rate:data.framesPerSecond},querySelectorAll:()=>groups,querySelector:()=>interval};
 const active={querySelector:key=>key==='[data-music-spectrum]'?figure:controls};
 const document=Object.assign(element(),{hidden:false,body:{dataset:{portable:String(portable)}},documentElement:{lang:'en'}});
 let onMusic=!portable;
 document.querySelector=key=>key==='[data-view]:not([hidden])'?(onMusic?active:{querySelector:()=>null}):active.querySelector(key);
 const callbacks=new Set();
 const player={loaded:false,playing:false,position:0,subscribe(fn){callbacks.add(fn);return ()=>callbacks.delete(fn);},
  seek(t){this.position=t;for(const fn of callbacks)fn();}};
 const window=Object.assign(element(),{ManifoldMusic:player,MDCEffects:{reduced,subscribe:()=>()=>{}}});
 vm.runInNewContext(browserCode,{document,window,atob});
 return {controls,groups,player,range,clock,interval,callbacks,
  route(toMusic){onMusic=toMusic;window.events.get('mdc:content-change')();},
  tick(t){player.playing=true;player.seek(t);},scrub(t){range.value=String(t);range.events.get('input')();}};
}
test('reduced motion freezes the mesh during playback, allows intentional scrubbing and refreshes on pause',()=>{
 const view=domView({reduced:true});
 const ridge=view.groups[0].children[2];
 view.tick(2);
 assert.equal(ridge.attributes.has('d'),false);
 assert.equal(view.clock.textContent,'0:02 / 4:30');
 view.scrub(75);
 assert.equal(view.interval.textContent,'1:15 – 1:27');
 const pausedDrawing=ridge.attributes.get('d');
 view.tick(82);
 assert.equal(ridge.attributes.get('d'),pausedDrawing);
 view.player.playing=false;view.player.seek(82);
 assert.notEqual(ridge.attributes.get('d'),pausedDrawing);
});
test('portable navigation subscribes only while the music view is visible',()=>{
 const view=domView({portable:true});
 assert.equal(view.callbacks.size,0);
 view.route(true);assert.equal(view.callbacks.size,1);
 view.tick(33);assert.equal(view.interval.textContent,'0:33 – 0:45');
 view.route(false);assert.equal(view.callbacks.size,0);
 view.tick(61);assert.equal(view.interval.textContent,'0:33 – 0:45');
 view.route(true);assert.equal(view.callbacks.size,1);
 assert.equal(view.interval.textContent,'1:01 – 1:13');
});
