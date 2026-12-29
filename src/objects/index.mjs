// Every object of the atlas: its generator and the setting it stands in.
import { objectThemes } from '../theme-index.mjs';
import { potenzialeDiRoche, paraboloideDiFlamm, telescopioSpaziale, asteroide } from './spazio.mjs';
import {
  pipeline,
  gerarchiaDiMemoria,
  camminoNellePagine,
  reteMultistrato,
  seiLivelli,
  contagioInRete,
  attaccoDiLowe,
} from './sistemi.mjs';
import {
  demoneDiMaxwell,
  capacitaDelCanale,
  alberoDiHuffman,
  cuboDiHamming,
  ipercuboDelleCoalizioni,
  truccoDelKernel,
  pseudosferaDiFisher,
  attenzione,
  dueLaghi,
} from './informazione.mjs';
import { daisyworld, regolatoreDiWatt, pianetaInSezione, attrattoreDiLorenz, terrenoStimato } from './terra.mjs';
import { fibrazioneDiHopf, doppiaFenditura, moebiusGrafenico, sferaDiBloch } from './quantistica.mjs';
import {
  scalaDeiPrimi,
  paesaggioZeta,
  alberoBronchiale,
  broccoloRomanesco,
  aggregatoDLA,
  concaDellEnergia,
} from './saggi.mjs';
import { coronaDelRespiro, fusoDiNecessita } from './corpo.mjs';

// 'floor' puts a grid under the object, 'free' leaves it in the dark.
const objects = {
  pipeline: [pipeline, 'free'],
  memoria: [gerarchiaDiMemoria, 'free'],
  pagine: [camminoNellePagine, 'floor'],
  rete: [reteMultistrato, 'free'],
  livelli: [seiLivelli, 'free'],
  contagio: [contagioInRete, 'free'],
  lowe: [attaccoDiLowe, 'free'],
  demone: [demoneDiMaxwell, 'free'],
  canale: [capacitaDelCanale, 'floor'],
  huffman: [alberoDiHuffman, 'floor'],
  hamming: [cuboDiHamming, 'floor'],
  coalizioni: [ipercuboDelleCoalizioni, 'floor'],
  kernel: [truccoDelKernel, 'free'],
  pseudosfera: [pseudosferaDiFisher, 'floor'],
  attenzione: [attenzione, 'free'],
  laghi: [dueLaghi, 'floor'],
  hopf: [fibrazioneDiHopf, 'free'],
  fenditura: [doppiaFenditura, 'free'],
  moebius: [moebiusGrafenico, 'floor'],
  bloch: [sferaDiBloch, 'floor'],
  daisyworld: [daisyworld, 'free'],
  regolatore: [regolatoreDiWatt, 'free'],
  pianeta: [pianetaInSezione, 'free'],
  lorenz: [attrattoreDiLorenz, 'floor'],
  terreno: [terrenoStimato, 'free'],
  primi: [scalaDeiPrimi, 'floor'],
  zeta: [paesaggioZeta, 'free'],
  bronchi: [alberoBronchiale, 'floor'],
  romanesco: [broccoloRomanesco, 'floor'],
  aggregato: [aggregatoDLA, 'floor'],
  conca: [concaDellEnergia, 'floor'],
  roche: [potenzialeDiRoche, 'free'],
  flamm: [paraboloideDiFlamm, 'free'],
  telescopio: [telescopioSpaziale, 'free'],
  asteroide: [asteroide, 'free'],
  respiro: [coronaDelRespiro, 'floor'],
  fuso: [fusoDiNecessita, 'free'],
};
// The theme of an object, in content/themes.json, chooses the colour of its lines.
export const objectHue = key => objectThemes[key] || 'informazione';
const objectPrefix = 'oggetto-';
export const objectIds = Object.keys(objects).map(key => objectPrefix + key);
export function makeObject(id) {
  const key = String(id).slice(objectPrefix.length);
  if (!String(id).startsWith(objectPrefix) || !Object.prototype.hasOwnProperty.call(objects, key))
    throw new Error('Oggetto sconosciuto');
  const [create, setting] = objects[key];
  return { floor: setting === 'floor', ...create(), hue: objectHue(key) };
}
