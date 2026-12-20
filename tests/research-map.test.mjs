import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadContent} from '../src/content.mjs';
import {publicationData,citationFiles,citationButtons,researchMap} from '../src/research-map.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
for(const language of ['it','en']){
 const data=loadContent(root,{language});
 const record=id=>data.publications.find(w=>w.id===id);
 test(language+' · publication map reflects documented subjects, named contributors and methods',()=>{
  const works=publicationData(data),html=researchMap(data);
  assert.equal(works.length,data.publications.length);
  assert.equal((html.match(/data-rm-record=/g)||[]).length,works.length);
  for(const area of data.research.areas){
   assert.deepEqual(works.filter(w=>w.areas.includes(area.id)).map(w=>w.id).sort(),[...area.publications].sort());
   assert.equal(html.includes('value="'+area.id+'"'),!!area.publications.length);
  }
  for(const w of works){
   assert.ok(!w.authorsInCommon.includes('M. De Corato'));
   assert.ok(!w.authorsInCommon.includes('et al.'));
   assert.ok(html.includes('href="ricerca.html#'+w.id+'"'));
   assert.ok(html.includes('data-rm-year="'+w.year+'"'));
  }
  for(const id of ['pub-03','pub-10','pub-11']){
   assert.ok(works.find(w=>w.id===id).topics.includes(language==='it'?'Modelli grafici':'Graphical models'));
  }
  assert.match(html,/ANNPR 2026 · (?:Atti|Proceedings) 2027/);
  assert.match(html,/<details data-rm-index>/);
  assert.doesNotMatch(html,/<script| on\w+=| style=/i);
 });
 test(language+' · citations preserve original titles, dates, roles and bibliographic identifiers',()=>{
  for(const work of data.publications){
   const {bib,ris}=citationFiles(work);
   assert.ok(ris.includes('TI  - '+work.title+'\r\n'));
   assert.ok(ris.endsWith('ER  - \r\n'));
   assert.ok(bib.includes('year = {'+work.year+'}'));
   assert.ok(!bib.includes('undefined'));
   assert.equal((citationButtons(work,data).match(/data-citation-file=/g)||[]).length,2);
  }
  const annpr=citationFiles(record('pub-09'));
  assert.match(annpr.bib,/@inproceedings\{pub-09,/);
  assert.ok(annpr.bib.includes('doi = {10.1007/978-3-032-39028-8_8}'));
  assert.ok(annpr.bib.includes('pages = {89--101}'));
  assert.match(annpr.ris,/PY  - 2027/);
  assert.match(annpr.ris,/N1  - .*2026/);
  const book=citationFiles(record('pub-01'));
  assert.ok(book.bib.includes('editor = {Bruschi, D. and Ferrara, A. and De Corato, M. and Castano, S.}'));
  assert.match(book.ris,/ED  - De Corato, M\./);
  assert.doesNotMatch(book.ris,/AU  -/);
  assert.match(citationFiles(record('pub-04')).bib,/and others\}/);
  assert.doesNotMatch(citationFiles(record('pub-12')).ris,/DO  -/);
  assert.match(citationFiles(record('pub-08')).ris,/N1  - .*2012/);
 });
}

test('map and downloads quote untrusted content, reject unsafe links and prevent RIS line injection',()=>{
 const data=loadContent(root);
 const title='"><script>1</script>\r\nAU  - fake';
 const work={...data.publications[0],title,plainTitle:title,href:'javascript:alert(1)'};
 const html=researchMap({...data,publications:[work]})+citationButtons(work,data);
 assert.doesNotMatch(html,/<script>|javascript:/i);
 const {bib,ris}=citationFiles(work);
 assert.doesNotMatch(ris,/\nAU  - fake|UR  -/);
 assert.doesNotMatch(bib,/url =/);
});
