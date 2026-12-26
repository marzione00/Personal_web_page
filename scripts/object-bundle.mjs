import { readFileSync } from 'node:fs';
import { objectCatalog } from '../src/object-studies.mjs';
import { objectThemes } from '../src/theme-index.mjs';

// The browser runs the same modules used here, joined in one classic script: imports and exports
// are dropped because every name is declared once across the files.
const modules = ['kit', 'spazio', 'sistemi', 'informazione', 'terra', 'quantistica', 'saggi', 'corpo', 'index'];
// `runtime` is the file that only the browser runs, registered in the site build like every script.
export function buildObjects(runtime = 'objects/runtime.js') {
  const read = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
  const joined = modules.map(name => read('objects/' + name + '.mjs')).join('\n');
  const names = [...joined.matchAll(/^(?:export )?(?:async )?(?:function|const|let|class) (\w+)/gm)].map(m => m[1]);
  const twice = names.filter((name, i) => names.indexOf(name) !== i);
  if (twice.length) throw Error('Nome dichiarato due volte negli oggetti 3D: ' + [...new Set(twice)].join(', '));
  const plain = joined.replace(/^import [^;]+;$/gm, '').replace(/^export /gm, '');
  const catalog = objectCatalog.map(({ id, href, it, en }) => ({ id, href, it, en }));
  return [
    '(() => {',
    "'use strict';",
    'const objectThemes = ' + JSON.stringify(objectThemes) + ';',
    plain,
    'const objectCatalog = ' + JSON.stringify(catalog).replace(/</g, '\\u003c') + ';',
    read(runtime),
    '})();',
  ].join('\n');
}

/** The drawing of every solid, in one script: the engine, its painter for the graphics card, the names of the parts. */
export function buildDrawing(browser = ['drawing/solid-gl.js', 'drawing/names.js', 'drawing/runtime.js']) {
  const read = file => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
  return [
    '(() => {',
    "'use strict';",
    read('drawing/solid.mjs').replace(/^export /gm, ''),
    ...browser.map(read),
    '})();',
  ].join('\n');
}
