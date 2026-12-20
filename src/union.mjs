import {readFileSync} from 'node:fs';
import {safeMedia} from './safety.mjs';
const catalog=JSON.parse(readFileSync(new URL('../content/union.json',import.meta.url),'utf8'));
const subjects={
 'union-math':{
  it:['Matematica di base','Dal linguaggio matematico alla geometria, con esercizi e percorsi avanzati di algebra, analisi e probabilità.'],
  en:['Basic mathematics','From mathematical notation to geometry, with exercises and advanced topics in algebra, calculus and probability.']
 },
 'union-phys':{
  it:['Fisica generale e moderna','Dalle prime misure di posizione alle transizioni di fase, con problemi svolti, laboratori e quiz commentati.'],
  en:['General and modern physics','From measuring position to phase transitions, with worked problems, laboratory activities and quizzes with explanations.']
 },
 'union-chem':{
  it:['Chimica generale e astrochimica','Dalle misure in laboratorio alla lettura degli spettri molecolari, passando per le reazioni e la struttura dei materiali.'],
  en:['General chemistry and astrochemistry','From laboratory measurements to molecular spectra, exploring chemical reactions and the structure of materials.']
 }
};

export function unionBooks(data){
 const lang=data.language==='en'?'en':'it';
 return catalog.map(({id,file,bytes,pages})=>{
  const subject=subjects[id],href=safeMedia('media/docs/union/'+file);
  if(!subject||!href)throw Error('Scheda Uni.ON non valida');
  const [title,summary]=subject[lang];
  const authors=id==='union-chem'?'UniON':(lang==='it'?'Marzio De Corato e Danilo Liuzzi':'Marzio De Corato and Danilo Liuzzi');
  return {id,title,summary,authors,pages,bytes,href,keywords:[subject.it[0],subject.en[0],'union uni.on uni on accendi il tuo futuro dispense manuali pdf handouts textbooks',authors].join(' ')};
 });
}
