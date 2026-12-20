import {createHash} from 'node:crypto';
import {createReadStream,createWriteStream,lstatSync,readFileSync,mkdirSync,copyFileSync,mkdtempSync,renameSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pipeline} from 'node:stream/promises';
import {setTimeout as delay} from 'node:timers/promises';

const releases='https://github.com/marzione00/Personal_web_page/releases/download/';
const filenames=['matematica.pdf','fisica.pdf','chimica.pdf'];
const maxSize=512*1024*1024;

function catalog(root){
 const books=JSON.parse(readFileSync(join(root,'content/union.json'),'utf8'));
 if(books.length!==3||new Set(books.map(b=>b.releaseTag)).size!==1)throw Error('Catalogo Uni.ON incompleto');
 for(const [i,b] of books.entries()){
  if(b.file!==filenames[i]||!/^union-[A-Za-z0-9_-]+$/.test(b.releaseTag)||!/^[a-f0-9]{64}$/.test(b.sha256)
   ||!Number.isSafeInteger(b.bytes)||b.bytes<5||b.bytes>maxSize
   ||Object.keys(b).sort().join(',')!=='bytes,file,id,pages,releaseTag,sha256')throw Error('Catalogo pubblico Uni.ON non valido');
 }
 return books;
}

export async function verifyBook(filename,book){
 const stat=lstatSync(filename);
 if(!stat.isFile()||stat.size!==book.bytes||stat.size>maxSize)throw Error('Dimensione o tipo non valido per '+book.file);
 const hash=createHash('sha256');
 let first=true;
 for await(const part of createReadStream(filename)){
  if(first&&!part.subarray(0,5).equals(Buffer.from('%PDF-')))throw Error('Documento Uni.ON non valido');
  first=false;
  hash.update(part);
 }
 if(hash.digest('hex')!==book.sha256)throw Error('Impronta Uni.ON errata per '+book.file);
}

// Only the fixed public website release can be used by a fresh build. Never
// send credentials and never replace a cached copy before verifying the new one.
async function download(book,to,request){
 const url=releases+book.releaseTag+'/'+book.file;
 const response=await request(url,{credentials:'omit',signal:AbortSignal.timeout(180000)});
 if(response.status!==200||!response.body){
  await response.body?.cancel();
  throw Error('HTTP '+response.status+' — '+book.file);
 }
 let total=0;
 await pipeline(response.body,async function*(chunks){
  for await(const chunk of chunks){
   total+=chunk.length;
   if(total>book.bytes)throw Error('Download troppo grande — '+book.file);
   yield chunk;
  }
 },createWriteStream(to,{flags:'wx',mode:0o600}));
 await verifyBook(to,book);
}

export async function prepareUnion(root,{refresh=false,request=fetch}={}){
 const books=catalog(root),cache=join(root,'.union-cache');
 mkdirSync(cache,{recursive:true,mode:0o700});
 if(!lstatSync(cache).isDirectory())throw Error('Cartella Uni.ON non valida');
 for(const book of books){
  const filename=join(cache,book.file);
  const existing=lstatSync(filename,{throwIfNoEntry:false});
  if(existing&&!existing.isFile())throw Error('Percorso Uni.ON non valido');
  if(existing&&!refresh){
   await verifyBook(filename,book).catch(e=>{throw Error(e.message+'. Per ripristinare la copia pubblicata esegui npm run union:fetch -- --refresh');});
   continue;
  }
  console.log('Uni.ON · '+book.releaseTag+' · '+book.file);
  const temp=mkdtempSync(join(cache,'.download-')),part=join(temp,book.file);
  try{
   for(let attempt=0;;attempt++){
    try{await download(book,part,request);break;}
    catch(e){
     if(attempt>=2||!(/^(HTTP (5\d\d|429)|fetch failed)/.test(e.message)||e.name==='TimeoutError'))throw e;
     rmSync(part,{force:true});
     await delay(1000*2**attempt);
    }
   }
   renameSync(part,filename);
  }finally{rmSync(temp,{recursive:true,force:true});}
 }
 return books;
}

export async function copyUnion(root,out){
 const records=await prepareUnion(root);
 const target=join(out,'media/docs/union');
 mkdirSync(target,{recursive:true});
 for(const book of records)copyFileSync(join(root,'.union-cache',book.file),join(target,book.file));
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 await prepareUnion(fileURLToPath(new URL('../',import.meta.url)),{refresh:process.argv.includes('--refresh')});
 console.log('Tre PDF Uni.ON verificati.');
}
