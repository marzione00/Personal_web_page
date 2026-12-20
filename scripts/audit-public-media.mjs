/** Scan dist/, an extracted Aruba archive or a standalone preview. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Keep the mathematical terms “spectrum” and “local coordinates” valid in prose.
// The optional interface sounds use AudioContext, with no media elements or files.
const retired = [
  /\bmusic(?:a|al)?\b|(?:Manifold(?:Embedded)?|set)Music|soundtrack|colonna\s+sonora|partitura/i,
  /descending[\s_-]+fields|local[-_]coordinates/i, /\bLocal Coordinates\b/,
  /data-(?:track|spectrum)-|track-(?:controls|seek|download)|spectrum-(?:view|window|heading|title|row|joins|face|ridge|axis|tick|unit|caption)|\bspectrum(?:-[a-f0-9]+)?\.(?:js|css)\b/i,
  /\.(?:mp3|wav|flac|m4a|ogg|oga|opus|aac|mid|midi)\b|\baudio\/|<audio\b|new\s+Audio\s*\(|createElement\(\s*['"]audio['"]/i
];

function checkRetired(name, text){
  for(const pattern of retired){
    const match = pattern.exec(text);
    if(match) throw Error(`Retired media in ${name}: ${match[0]}`);
  }
}

export function checkPublicText(name, text){
  checkRetired(name, text);
  const headers = name === '_headers';
  if(!headers && !/\.html?$/i.test(name)) return;
  const policies = headers
    ? /^\s*Content-Security-Policy:\s*([^\r\n]+)/gim
    : /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/gi;
  const matches = [...text.matchAll(policies)];
  assert.ok(matches.length, 'Missing content security policy in '+name);
  for(const [,policy] of matches){
    const media = policy.replace(/&#39;|&apos;/g,"'").split(';').map(d=>d.trim()).filter(d=>/^media-src\b/i.test(d));
    assert.deepEqual(media, ["media-src 'none'"], 'Media policy in '+name);
  }
}

export function auditPublicMedia(target){
  const directory = fs.statSync(target).isDirectory();
  const files = directory ? fs.readdirSync(target,{recursive:true}) : [path.basename(target)];
  if(directory) assert.ok(files.includes('_headers'), 'Missing _headers in '+target);
  let scanned = 0;
  for(const name of files){
    const relative = name.split(path.sep).join('/');
    const file = directory ? path.join(target,name) : target;
    const stat = fs.lstatSync(file);
    checkRetired(relative, relative+(stat.isDirectory()?'/':''));
    if(stat.isDirectory()) continue;
    assert.ok(stat.isFile(), 'Unexpected path in public output: '+relative);
    assert.ok(!/\.zip$/i.test(relative), 'Extract the archive before auditing '+relative);
    if(/\.pdf$/i.test(relative)&&stat.size>25*1024*1024){
      const fd=fs.openSync(file,'r'),header=Buffer.alloc(8192);
      try{fs.readSync(fd,header,0,header.length,0);}finally{fs.closeSync(fd);}
      if(header.subarray(0,5).toString('ascii')==='%PDF-'&&header.includes(0))continue;
    }
    const bytes = fs.readFileSync(file);
    // Skip only actual binary assets. A stray NUL must not bypass an HTML or CSP check.
    if(/\.(?:bin|pdf|jpe?g|png|webp|gif|woff2?|ico)$/i.test(relative) && bytes.includes(0)) continue;
    checkPublicText(relative, bytes.toString('utf8'));
    scanned++;
  }
  return scanned;
}

if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const targets = process.argv.slice(2);
  assert.ok(targets.length, 'Usage: node scripts/audit-public-media.mjs dist [other directory or preview.html ...]');
  for(const target of targets) console.log(`${target}: ${auditPublicMedia(target)} public text files checked`);
}
