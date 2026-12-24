/** RELEASE_MANIFEST.json: what a release contains and which checks it passed.
 *  Run `npm run manifest` once per version, after `npm run package:aruba` and before the commit. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const name = 'RELEASE_MANIFEST.json';
const file = (...parts) => path.join(root, ...parts);
const json = (...parts) => JSON.parse(fs.readFileSync(file(...parts), 'utf8'));
const run = (command, ...args) =>
  execFileSync(command, args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const list = text => text.split('\0').filter(Boolean);
const number = (text, pattern) => Number(text.match(pattern)[1]);

const previous = json(name);
const version = json('package.json').version;
if (json('content/site.json').version !== version) throw Error('Versioni diverse in package.json e content/site.json');
const built = json('dist/build-info.json');
if (built.version !== version) throw Error('Esegui prima npm run package:aruba');

/** Entries declared at the end of a ZIP archive. */
function zipEntries(archive) {
  const bytes = fs.readFileSync(archive);
  return bytes.readUInt16LE(bytes.lastIndexOf(Buffer.from('504b0506', 'hex')) + 10);
}
function commonGzip(extension) {
  const asset = fs.readdirSync(file('dist/assets')).find(f => f.startsWith('site-') && f.endsWith(extension));
  return gzipSync(fs.readFileSync(file('dist/assets', asset))).length;
}

const tests = fs.readdirSync(file('tests')).filter(f => f.endsWith('.test.mjs'));
const report = run(process.execPath, '--test', '--test-reporter=tap', ...tests.map(f => path.join('tests', f)));
const checked = run(process.execPath, 'scripts/check-output.mjs');
const { verification } = previous;
verification.unitTests = {
  total: number(report, /^# tests (\d+)/m),
  passed: number(report, /^# pass (\d+)/m),
  failed: number(report, /^# fail (\d+)/m),
};
Object.assign(verification.buildChecks, {
  htmlPages: built.pages,
  pagesPerLanguage: built.pagesPerLanguage,
  localReferences: number(checked, /(\d+) collegamenti locali/),
  imageReferences: number(checked, /(\d+) riferimenti a immagini/),
  geometryModels: built.geometry.length,
  media: built.media,
  gzipBytes: { commonCss: commonGzip('.css'), commonJs: commonGzip('.js') },
  meshModels: built.meshStudies.length,
  profileModels: built.profileModels.length,
});
Object.assign(verification.zipIntegrity.aruba, {
  version,
  files: zipEntries(file('reports', `Topological_Manifolds_v${version}_ARUBA_LINUX_DEPLOY.zip`)),
});

const sources = list(run('git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'))
  .filter(source => fs.existsSync(file(source)))
  .sort();
const files = {};
for (const source of sources) {
  if (source === name) continue;
  const bytes = fs.readFileSync(file(source));
  files[source] = { sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length };
}

const base = run('git', 'merge-base', 'HEAD', 'origin/main');
const before = new Set(list(run('git', 'ls-tree', '-r', '-z', '--name-only', base)));
const changed = list(run('git', 'diff', '--no-renames', '--name-only', '--diff-filter=M', '-z', base));
const manifest = {
  ...previous,
  date: new Date().toISOString().slice(0, 10),
  version,
  packageVersion: version,
  baseCommit: base,
  sourceFiles: sources.length,
  addedSourceFiles: sources.filter(source => !before.has(source)),
  modifiedSourceFiles: changed.filter(source => source !== name).sort(),
  removedSourceFiles: [...before].filter(source => !sources.includes(source)).sort(),
  verification,
  files,
};
fs.writeFileSync(file(name), JSON.stringify(manifest, null, 2) + '\n');
console.log(
  `${name} ${version}: ${sources.length} file, ${verification.unitTests.passed}/${verification.unitTests.total} test.`,
);
