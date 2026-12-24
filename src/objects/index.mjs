// Every object of the atlas: its generator, the setting it stands in and the share of the frame it fills.
import {potenzialeDiRoche, paraboloideDiFlamm, telescopioSpaziale, asteroide} from './spazio.mjs';
import {pipeline, gerarchiaDiMemoria, camminoNellePagine, reteMultistrato} from './sistemi.mjs';
import {demoneDiMaxwell, capacitaDelCanale, alberoDiHuffman, cuboDiHamming, ipercuboDelleCoalizioni, truccoDelKernel, pseudosferaDiFisher} from './informazione.mjs';
import {daisyworld, pianetaInSezione, attrattoreDiLorenz} from './terra.mjs';
import {fibrazioneDiHopf, doppiaFenditura, moebiusGrafenico} from './quantistica.mjs';
import {scalaDeiPrimi, paesaggioZeta, alberoBronchiale, broccoloRomanesco, aggregatoDLA, concaDellEnergia} from './saggi.mjs';

// 'contact' stands on the floor, 'plinth' floats above it, 'space' has stars and no floor.
const objects = {
  roche: [potenzialeDiRoche, 'plinth'], flamm: [paraboloideDiFlamm, 'space'], telescopio: [telescopioSpaziale, 'space'], asteroide: [asteroide, 'space'],
  pipeline: [pipeline, 'contact'], memoria: [gerarchiaDiMemoria, 'contact'], pagine: [camminoNellePagine, 'contact'], rete: [reteMultistrato, 'plinth'],
  demone: [demoneDiMaxwell, 'contact'], canale: [capacitaDelCanale, 'contact'], huffman: [alberoDiHuffman, 'plinth'], hamming: [cuboDiHamming, 'plinth'],
  coalizioni: [ipercuboDelleCoalizioni, 'plinth'], kernel: [truccoDelKernel, 'plinth'], pseudosfera: [pseudosferaDiFisher, 'contact'],
  daisyworld: [daisyworld, 'space'], pianeta: [pianetaInSezione, 'space'], lorenz: [attrattoreDiLorenz, 'plinth'],
  hopf: [fibrazioneDiHopf, 'space'], fenditura: [doppiaFenditura, 'contact'], moebius: [moebiusGrafenico, 'plinth'],
  primi: [scalaDeiPrimi, 'contact'], zeta: [paesaggioZeta, 'plinth'], bronchi: [alberoBronchiale, 'plinth'], romanesco: [broccoloRomanesco, 'contact'], aggregato: [aggregatoDLA, 'plinth'], conca: [concaDellEnergia, 'plinth']
};
// The theme of each object, as in content/themes.json: it chooses the colour of its lines.
const hueKeys = {
  spazio: 'roche flamm telescopio asteroide', sistemi: 'pipeline memoria pagine rete', quanti: 'hopf fenditura moebius',
  terra: 'daisyworld pianeta lorenz', corpo: 'conca bronchi romanesco aggregato'
};
export const objectHue = key => Object.keys(hueKeys).find(hue => hueKeys[hue].split(' ').includes(key)) || 'informazione';
export const objectPrefix = 'oggetto-';
export const objectIds = Object.keys(objects).map(key => objectPrefix + key);
export function makeObject(id) {
  const key = String(id).slice(objectPrefix.length);
  if (!String(id).startsWith(objectPrefix) || !Object.prototype.hasOwnProperty.call(objects, key)) throw new Error('Oggetto sconosciuto');
  const [create, stage] = objects[key];
  return {...create(), stage, hue: objectHue(key)};
}
