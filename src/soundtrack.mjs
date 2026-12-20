import {meshFigure} from './mesh-studies.mjs';
import fs from 'node:fs';
import surface from './spectrum-view.cjs';
import {escapeHtml as e, markdown} from './safety.mjs';

const data = JSON.parse(fs.readFileSync(new URL('../source-materials/music/descending-fields-spectrum.json',import.meta.url)));
const recording = JSON.parse(fs.readFileSync(new URL('../content/music-manifest.json',import.meta.url)));
const levels = Buffer.from(data.levels,'base64');
if (data.audioSha256 !== recording.sha256 || levels.length !== (data.durationSeconds*data.framesPerSecond+1)*data.bands) throw Error('Synchronized soundtrack spectrum is out of date');
const start = 48;
const initialMesh = surface.mesh(levels,data.bands,data.framesPerSecond,start).map(({ridge,face,joins,depth}) =>
 `<g data-spectrum-row=""><path class="spectrum-joins" d="${joins}"/><path class="spectrum-face" d="${face}"/><path class="spectrum-ridge" stroke-opacity="${(.96-.45*depth).toFixed(2)}" d="${ridge}"/></g>`
).join('');
const ticks = [50,200,800,3200].map(hz => {
 const x = surface.frequencyX(hz), y = 302+(x-18)/575*32;
 return `<path class="spectrum-tick" d="M${Math.round(x)},${Math.round(y+3)}v6"/><text x="${Math.round(x)}" y="${Math.round(y+27)}" text-anchor="middle">${hz}</text>`;
}).join('');

export function soundtrackPage(dataPage,en) {
 const a=dataPage, tr=(it,english)=>en?english:it;
 const c=tr('Il reticolo è ricavato dalla registrazione. Da sinistra a destra si passa dai bassi agli acuti. L’altezza indica il livello di ciascuna frequenza, la profondità i dodici secondi successivi.','The mesh is drawn from the recording. Low frequencies lie on the left, high ones on the right. Height shows their relative level. The twelve seconds ahead recede into the distance.');
 return `<header class="page-head soundtrack-hero"><div class="shell"><nav class="breadcrumb" aria-label="${tr('Percorso','Breadcrumb')}"><a href="index.html">Topological Manifolds</a><span aria-hidden="true">/</span><span>${tr('Musica','Music')}</span></nav><div class="soundtrack-layout"><div><h1>${e(a.titolo)}<span class="dot">.</span></h1><p class="lead">${e(a.sottotitolo)}</p>
 <div data-track-controls hidden><button type="button" class="button primary" aria-pressed="false">${tr('Ascolta il brano','Play the track')}</button><label class="track-seek"><span>${tr('Posizione di ascolto','Playback position')}</span><input type="range" min="0" max="${data.durationSeconds}" step="1" value="0" aria-valuetext="0:00"></label><output>0:00 / 4:30</output><p role="status"></p></div><a class="text-link track-download" href="audio/descending-fields.mp3">${tr('Apri il file MP3','Open the MP3 file')} ↗</a></div>
 <figure class="soundtrack-spectrum" data-music-spectrum data-levels="${data.levels}" data-bands="${data.bands}" data-rate="${data.framesPerSecond}"><div class="spectrum-heading"><span>${tr('Spettro del brano','Track spectrum')}</span><span data-spectrum-window>0:48 – 1:00</span></div><svg viewBox="0 0 750 378" role="img" aria-labelledby="spectrum-title" aria-describedby="spectrum-caption"><title id="spectrum-title">${tr('Spettro di Descending Fields','Spectrum of Descending Fields')}</title>${initialMesh}<g class="spectrum-axis">${ticks}</g></svg><p class="spectrum-unit">${tr('Frequenza (Hz)','Frequency (Hz)')}</p><figcaption id="spectrum-caption">${c}</figcaption></figure></div></div></header>
 <div class="shell page-body"><article class="prose identity-prose"><h2>${tr('La composizione','The composition')}</h2>${markdown(a.testo)}<h2>${tr('La partitura in 3D','The score in 3D')}</h2>${meshFigure({language:en?'en':'it'},'partitura')}<h2>${tr('Ascolto','Listening')}</h2>${markdown(a.ascolto)}<button type="button" class="button js-only" data-music-open>${tr('Preferenze audio','Audio preferences')}</button><h2>${tr('Il percorso del brano','Listening guide')}</h2>${markdown(a.percorso)}<p><a href="licenza.html">${tr('Licenza e note di produzione','Licence and production notes')} ↗</a></p></article></div>`;
}
