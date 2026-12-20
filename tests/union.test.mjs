import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../src/content.mjs';
import {renderPages} from '../src/render.mjs';
import {searchEntries} from '../src/search.mjs';
import {unionBooks} from '../src/union.mjs';
import {prepareUnion,verifyBook} from '../scripts/union-assets.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

test('The public Uni.ON catalog contains only the approved edition metadata',()=>{
 const records=JSON.parse(readFileSync('content/union.json','utf8'));
 assert.deepEqual(records.map(x=>x.file),['matematica.pdf','fisica.pdf','chimica.pdf']);
 for(const r of records){
  assert.deepEqual(Object.keys(r).sort(),['bytes','file','id','pages','releaseTag','sha256']);
  assert.match(r.sha256,/^[a-f0-9]{64}$/);assert.match(r.releaseTag,/^union-[a-zA-Z0-9_-]+$/);
  assert.ok(r.pages>0&&r.bytes>0);
 }
});

test('Fresh builds use only public release PDFs, reuse the cache and reject a corrupt refresh',async t=>{
 const root=mkdtempSync(join(tmpdir(),'union-mirror-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(root,'content'));
 const catalog=join(root,'content/union.json'),data=Buffer.from('%PDF-1.6\n%%EOF');
 const records=JSON.parse(readFileSync('content/union.json','utf8')).map(b=>({...b,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')}));
 writeFileSync(catalog,JSON.stringify(records));
 const calls=[],request=async(url,params)=>{calls.push(url);assert.equal(params.credentials,'omit');return new Response(data);};
 await prepareUnion(root,{request});await prepareUnion(root,{request});
 assert.deepEqual(calls,records.map(b=>'https://github.com/marzione00/Personal_web_page/releases/download/'+b.releaseTag+'/'+b.file));
 await assert.rejects(prepareUnion(root,{refresh:true,request:async()=>new Response(data.toString().replace('1.6','1.5'))}),/Impronta/);
 assert.deepEqual(readFileSync(join(root,'.union-cache',records[0].file)),data);
 records[0].repo='private';writeFileSync(catalog,JSON.stringify(records));
 await assert.rejects(prepareUnion(root,{request}),/Catalogo/);
});

test('Bad PDF signature, length and same-size replacement are all rejected',async t=>{
 const folder=mkdtempSync(join(tmpdir(),'union-book-')),file=join(folder,'test.pdf');
 t.after(()=>rmSync(folder,{recursive:true,force:true}));
 const original=Buffer.from('%PDF-1.6\n%%EOF');
 const record={file:'test.pdf',bytes:original.length,sha256:createHash('sha256').update(original).digest('hex')};
 writeFileSync(file,original);await verifyBook(file,record);
 for(const bad of ['%PDF-',original.toString().replace('PDF','XYZ'),original.toString().replace('1.6','1.5')]){
  writeFileSync(file,bad);await assert.rejects(verifyBook(file,record));
 }
});
for(const language of ['it','en'])test('Uni.ON books are linked once and searchable in '+language,()=>{
 const data=loadContent(process.cwd(),{language});
 const pages=Object.fromEntries(renderPages(data).map(p=>[p.file,p.body]));
 const entries=searchEntries(data),teaching=pages['didattica.html'];
 assert.ok(teaching.includes('id="union"'));
 for(const book of unionBooks(data)){
  assert.equal(teaching.split('href="'+book.href+'"').length,2);
  assert.ok(teaching.includes('id="'+book.id+'"'));
  const entry=entries.filter(item=>item.url==='didattica.html#'+book.id);
  assert.equal(entry.length,1);assert.match(entry[0].keywords,/union/i);
  assert.ok(entry[0].title.includes(book.title));
  assert.equal(book.authors,language==='it'?'Marzio De Corato e Danilo Liuzzi':'Marzio De Corato and Danilo Liuzzi');
  assert.ok(teaching.includes(book.authors));
  assert.ok(entry[0].keywords.includes(book.authors));
 }
 for(const name of ['risorse.html','cv.html'])assert.ok(pages[name].includes('href="didattica.html#union"'));
 assert.doesNotMatch(Object.values(pages).join(''),/github\.com\/marzione00\/UniOn_/i);
});
