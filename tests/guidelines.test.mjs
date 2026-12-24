import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The part of docs/LINEE_GUIDA.md that a machine can check.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const exists = file => fs.existsSync(path.join(root, file));
const guides = ['LINEE_GUIDA', 'TEMI', 'BLOG', 'GEOMETRIE', 'PUBBLICAZIONE', 'RIPRESA_E_MANUTENZIONE'].map(
  name => `docs/${name}.md`,
);
const generated = /^(?:dist|preview|reports|anteprime)\//;

test('the guides mention only files and commands that exist', () => {
  const { scripts } = JSON.parse(read('package.json'));
  for (const guide of [...guides, 'README.md', 'AGENTS.md']) {
    const text = read(guide);
    for (const [, command] of text.matchAll(/npm run ([\w:]+)/g)) assert.ok(scripts[command], `${guide}: ${command}`);
    for (const [, file] of text.matchAll(/`((?:content|src|scripts|tools|tests|docs|public|examples)\/[\w./-]+)`/g))
      if (!generated.test(file)) assert.ok(exists(file), `${guide}: ${file}`);
    for (const [, link] of text.matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)[^)]*\)/g)) {
      const target = path.posix.join(path.posix.dirname(guide), link);
      if (!/^[^/]*percorso|media\//.test(link)) assert.ok(exists(target), `${guide}: ${link}`);
    }
  }
});

test('reports of a single version stay in docs/storico', () => {
  // SECURITY.md refers to this one by its address.
  const kept = ['COLLAUDO_v3.3.md'];
  const versioned = fs.readdirSync(path.join(root, 'docs')).filter(name => /[_-]v\d/.test(name));
  assert.deepEqual(versioned, kept);
});

test('the version is the same wherever it is written', () => {
  const { version } = JSON.parse(read('package.json'));
  assert.equal(JSON.parse(read('content/site.json')).version, version);
  assert.equal(read('CHANGELOG.md').match(/^## (\d+\.\d+\.\d+)/m)[1], version);
  assert.ok(read('LEGGIMI_PRIMA_DI_CARICARE.md').startsWith(`# Topological Manifolds · GitHub ${version}\n`));
});
