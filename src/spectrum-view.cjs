/* One projection serves the initial HTML and the playback view. */
(() => {
 'use strict';
 const secondsShown = 12;
 const rows = 25;
 const frequencyX = hz => 18 + 575 * Math.log(hz / 40) / Math.log(100);
 function mesh(levels, bands, rate, start) {
  const maxFrame = levels.length / bands - 1;
  const lines = [];
  let previous;
  for (let row = rows - 1; row >= 0; row--) {
   const depth = row / (rows - 1);
   const frame = Math.round((start + depth * secondsShown) * rate);
   const points = [];
   const joins = [];
   for (let band = 0; band < bands; band++) {
    const u = band / (bands - 1);
    const value = frame <= maxFrame ? levels[frame * bands + band] / 255 : 0;
    const point = Math.round(18 + 575*u + 130*depth) + ',' + Math.round(302 + 32*u - 146*depth - 146*value);
    points.push(point);
    if (previous && band % 2 === 0) joins.push('M' + point + 'L' + previous[band]);
   }
   const ridge = 'M' + points.join('L');
   const floor = Math.round(18+130*depth) + ',' + Math.round(302-146*depth);
   const floorRight = Math.round(593+130*depth) + ',' + Math.round(334-146*depth);
   lines.push({ridge, face:ridge+'L'+floorRight+'L'+floor+'Z', joins:joins.join(''), depth});
   previous = points;
  }
  return lines;
 }
 if (typeof module !== 'undefined' && module.exports) {
  module.exports = {mesh, frequencyX, secondsShown};
  return;
 }

 let detach;
 function mount() {
  detach?.();
  detach = null;
  const scope = document.body.dataset.portable === 'true' ? document.querySelector('[data-view]:not([hidden])') : document;
  const figure = scope?.querySelector('[data-music-spectrum]');
  if (!figure || !window.ManifoldMusic) return;
  const player = window.ManifoldMusic;
  const en = document.documentElement.lang === 'en';
  const levels = Uint8Array.from(atob(figure.dataset.levels), c => c.charCodeAt(0));
  const bands = Number(figure.dataset.bands), rate = Number(figure.dataset.rate);
  const elements = Array.from(figure.querySelectorAll('[data-spectrum-row]'), g => g.children);
  const controls = scope.querySelector('[data-track-controls]');
  const play = controls.querySelector('button');
  const range = controls.querySelector('input');
  const clock = controls.querySelector('output');
  const feedback = controls.querySelector('[role=status]');
  const interval = figure.querySelector('[data-spectrum-window]');
  const format = s => Math.floor(s/60) + ':' + String(Math.floor(s%60)).padStart(2,'0');
  let lastFrame = Number(figure.dataset.frame ?? 48 * rate), used = player.loaded, pending = false;
  function paint(time) {
   const frame = Math.round(time * rate);
   if (lastFrame === frame) return;
   lastFrame = frame;
   figure.dataset.frame = String(frame);
   const start = frame / rate;
   const surface = mesh(levels, bands, rate, start);
   surface.forEach((s,i) => {
    elements[i][0].setAttribute('d',s.joins);
    elements[i][1].setAttribute('d',s.face);
    elements[i][2].setAttribute('d',s.ridge);
   });
   interval.textContent = format(start) + ' – ' + format(Math.min(Number(range.max),start+secondsShown));
  }
  function update(force=false) {
   const time = Math.min(Number(range.max),player.position);
   if (!Number.isFinite(time)) return;
   const fixed = window.MDCEffects?.reduced || window.MDCEffects?.paused || window.MDCEffects?.quality==='fixed';
   if (player.playing || time > 0) used = true;
   play.textContent = player.playing ? (en?'Pause':'Pausa') : time>0 ? (en?'Resume':'Riprendi') : (en?'Play the track':'Ascolta il brano');
   play.setAttribute('aria-pressed',String(player.playing));
   range.value = String(Math.floor(time));
   range.setAttribute('aria-valuetext',format(time));
   clock.textContent = format(time)+' / 4:30';
   if (used && !document.hidden && (force || !player.playing || !fixed)) paint(time);
  }
  const toggle = async () => {
   if (player.playing) { player.pause(true); return; }
   if (pending) return;
   pending = true;
   feedback.textContent = '';
   try {
    if (!await player.start() && !player.playing) feedback.textContent = en?'Playback unavailable. You can open the MP3 below.':'Ascolto non disponibile. Puoi aprire il file MP3 qui sotto.';
   } finally { pending = false; }
  };
  const seek = () => { used = true; player.seek(Number(range.value)); update(true); };
  const refresh = () => update(true);
  play.addEventListener('click',toggle);
  range.addEventListener('input',seek);
  document.addEventListener('visibilitychange',refresh);
  const unsubscribe = player.subscribe(update);
  const offEffects = window.MDCEffects?.subscribe(refresh);
  controls.hidden = false;
  update();
  detach = () => {
   unsubscribe(); offEffects?.();
   play.removeEventListener('click',toggle);
   range.removeEventListener('input',seek);
   document.removeEventListener('visibilitychange',refresh);
  };
 }
 window.addEventListener('mdc:content-change',mount);
 window.addEventListener('mdc:before-content-change',()=>{detach?.();detach=null;});
 mount();
})();
