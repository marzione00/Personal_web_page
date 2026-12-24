import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { inspectTree, validateSourceBoundary, validatePublicBoundary } from '../src/security.mjs';
import { markdown, safeMedia, safeExternal } from '../src/safety.mjs';
import { validateMediaBuffer } from '../src/media.mjs';
import { flat } from './flat.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  read = p => fs.readFileSync(path.join(root, p), 'utf8');
function tmp(fn) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'manifold-test-'));
  try {
    fn(d);
  } finally {
    fs.rmSync(d, { recursive: true, force: true });
  }
}
function fixture(d) {
  fs.mkdirSync(path.join(d, 'public/geometry'), { recursive: true });
  fs.writeFileSync(
    path.join(d, 'public/geometry/manifest.json'),
    JSON.stringify([
      { id: 'test', file: 'test.webp', scene: 'scenes/test.bin', sha256: 'a'.repeat(64), sceneSha256: 'b'.repeat(64) },
    ]),
  );
}
test('source and public boundaries accept the reviewed resource types', () => {
  assert.ok(validateSourceBoundary(root).files);
  assert.ok(validatePublicBoundary(root).files);
});
test('public artifacts reject arbitrary scripts, HTML and secrets files', () => {
  for (const file of ['unexpected.js', 'payload.html', '.env'])
    tmp(d => {
      fixture(d);
      fs.writeFileSync(path.join(d, 'public', file), 'x');
      assert.throws(() => validatePublicBoundary(d));
    });
});
test('symbolic links cannot escape artifact boundaries', () =>
  tmp(d => {
    fs.mkdirSync(path.join(d, 'tree'));
    fs.writeFileSync(path.join(d, 'secret'), 'secret');
    fs.symlinkSync(path.join(d, 'secret'), path.join(d, 'tree', 'x.md'));
    assert.throws(() => inspectTree(path.join(d, 'tree')));
  }));
test('file sizes, count and total bytes are bounded', () =>
  tmp(d => {
    fs.writeFileSync(path.join(d, 'x'), '1234');
    for (const limits of [{ maxFile: 3 }, { maxTotal: 3 }, { maxFiles: 0 }])
      assert.throws(() => inspectTree(d, limits));
  }));
test('unlisted geometry assets cannot be published', () =>
  tmp(d => {
    fixture(d);
    fs.writeFileSync(path.join(d, 'public/geometry/rogue.webp'), 'RIFF');
    assert.throws(() => validatePublicBoundary(d));
  }));
test('CSP authorises hashes rather than all same-origin scripts', () => {
  const s = read('scripts/build.mjs');
  assert.doesNotMatch(s, /script-src 'self'/);
  for (const x of [
    "script-src-attr 'none'",
    "style-src-attr 'none'",
    "worker-src 'none'",
    "object-src 'none'",
    'hash(viewer)',
  ])
    assert.ok(s.includes(x));
});
test('geometry fetch bounds streamed bytes and validates SHA256 before caching', () => {
  const s = flat('geometry-loader.js');
  for (const x of [
    'reader.read()',
    'total>limit',
    'hash!==digest',
    "crypto.subtle.digest('SHA-256',buffer)",
    'pending.size>=4',
    "redirect:'error'",
  ])
    assert.ok(s.includes(x));
  assert.ok(s.indexOf('hash!==digest') < s.indexOf('cache.set(key,buffer)'));
});
test('renderer and loader have valid syntax and bounded camera parameters', () => {
  for (const name of ['src/geometry-loader.js', 'public/assets/geometry-viewer.js'])
    assert.doesNotThrow(() => new vm.Script(read(name)));
  assert.match(read('public/assets/geometry-viewer.js'), /Number.isFinite/);
  assert.match(read('public/assets/geometry-viewer.js'), /flags>3/);
});
test('PDF name hex escapes cannot bypass active-content indicators', () => {
  for (const x of ['/J#61vaScript', '/J#53', '/L#61unch', '/SubmitForm', '/ImportData', '/XFA'])
    assert.throws(() => validateMediaBuffer('test.pdf', Buffer.from('%PDF-1.7\n1 0 obj <<' + x + '>>endobj')));
});
test('hostile Markdown, schemes and media paths remain inert', () => {
  for (const x of [
    '<svg onload=alert(1)>',
    '<script>alert(1)</script>',
    '[x](javascript:alert)',
    '[x](data:text/html,x)',
  ])
    assert.doesNotMatch(markdown(x), /<(?:svg|script|iframe|object)\b|href="(?:javascript|data):/i);
  for (const x of ['/media/docs/../x.pdf', '/media/docs/%2e%2e/x.pdf', '/media/images/x.svg'])
    assert.equal(safeMedia(x), null);
  assert.equal(safeExternal('https://u:p@example.com'), null);
});
test('deployment is constrained to main and immutable action references', () => {
  const s = read('.github/workflows/validate-deploy.yml');
  assert.ok(s.includes("github.ref == 'refs/heads/main'"));
  assert.match(s, /persist-credentials: false/);
  assert.doesNotMatch(s, /pull_request_target|write-all/);
  for (const m of s.matchAll(/uses:\s*(\S+)/g)) assert.match(m[1], /@[a-f0-9]{40}$/);
});
test('editorial revision keeps the quotation and diagrams and removes the dense opening', () => {
  for (const lang of ['', 'en/']) {
    const s = read('content/markdown/' + lang + 'posts/colpire-i-nervi-del-sistema.md');
    assert.ok(s.startsWith('> '));
    assert.equal((s.match(/!\[/g) || []).length, 7);
    assert.doesNotMatch(s, /The line foregrounds|La battuta porta in primo piano/);
  }
  assert.match(read('content/markdown/homepage.md'), /Conoscenza, realtà, esperienza/);
  assert.match(read('content/markdown/en/homepage.md'), /Knowledge, reality, experience/);
});
