// Every object of the atlas: its generator and the setting it stands in.
import { objectThemes } from '../theme-index.mjs';
import { potenzialeDiRoche, paraboloideDiFlamm, telescopioSpaziale, asteroide } from './spazio.mjs';
import { pipeline, gerarchiaDiMemoria, camminoNellePagine, reteMultistrato, seiLivelli } from './sistemi.mjs';
import {
  demoneDiMaxwell,
  capacitaDelCanale,
  alberoDiHuffman,
  cuboDiHamming,
  ipercuboDelleCoalizioni,
  truccoDelKernel,
  pseudosferaDiFisher,
} from './informazione.mjs';
import { daisyworld, pianetaInSezione, attrattoreDiLorenz, terrenoStimato } from './terra.mjs';
import { fibrazioneDiHopf, doppiaFenditura, moebiusGrafenico, sferaDiBloch } from './quantistica.mjs';
import {
  scalaDeiPrimi,
  paesaggioZeta,
  alberoBronchiale,
  broccoloRomanesco,
  aggregatoDLA,
  concaDellEnergia,
} from './saggi.mjs';
import { coronaDelRespiro } from './corpo.mjs';

// 'contact' stands on the floor, 'plinth' floats above it, 'space' has stars and no floor.
const objects = {
  pipeline: [pipeline, 'contact'],
  memoria: [gerarchiaDiMemoria, 'contact'],
  pagine: [camminoNellePagine, 'contact'],
  rete: [reteMultistrato, 'plinth'],
  livelli: [seiLivelli, 'plinth'],
  demone: [demoneDiMaxwell, 'contact'],
  canale: [capacitaDelCanale, 'contact'],
  huffman: [alberoDiHuffman, 'plinth'],
  hamming: [cuboDiHamming, 'plinth'],
  coalizioni: [ipercuboDelleCoalizioni, 'plinth'],
  kernel: [truccoDelKernel, 'plinth'],
  pseudosfera: [pseudosferaDiFisher, 'contact'],
  hopf: [fibrazioneDiHopf, 'space'],
  fenditura: [doppiaFenditura, 'contact'],
  moebius: [moebiusGrafenico, 'plinth'],
  bloch: [sferaDiBloch, 'plinth'],
  daisyworld: [daisyworld, 'space'],
  pianeta: [pianetaInSezione, 'space'],
  lorenz: [attrattoreDiLorenz, 'plinth'],
  terreno: [terrenoStimato, 'plinth'],
  primi: [scalaDeiPrimi, 'contact'],
  zeta: [paesaggioZeta, 'plinth'],
  bronchi: [alberoBronchiale, 'plinth'],
  romanesco: [broccoloRomanesco, 'contact'],
  aggregato: [aggregatoDLA, 'plinth'],
  conca: [concaDellEnergia, 'plinth'],
  roche: [potenzialeDiRoche, 'plinth'],
  flamm: [paraboloideDiFlamm, 'space'],
  telescopio: [telescopioSpaziale, 'space'],
  asteroide: [asteroide, 'space'],
  respiro: [coronaDelRespiro, 'contact'],
};
// The theme of an object, in content/themes.json, chooses the colour of its lines.
export const objectHue = key => objectThemes[key] || 'informazione';
export const objectPrefix = 'oggetto-';
export const objectIds = Object.keys(objects).map(key => objectPrefix + key);
export function makeObject(id) {
  const key = String(id).slice(objectPrefix.length);
  if (!String(id).startsWith(objectPrefix) || !Object.prototype.hasOwnProperty.call(objects, key))
    throw new Error('Oggetto sconosciuto');
  const [create, stage] = objects[key];
  return { ...create(), stage, hue: objectHue(key) };
}
