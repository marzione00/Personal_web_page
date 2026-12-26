import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import { compactCss, compactHtml, compactJs } from '../scripts/compact.mjs';

test('styles lose comments and layout, never quoted text or meaningful spaces', () => {
  assert.equal(
    compactCss(`/* note */
.a :hover,
.b > .c {
  margin: 0 0.5em;
  width: calc(100% - 2px); /* end */
  content: "a ;  /* kept */ : b";
}
@media (min-width: 40em) and (hover) {
  .d { opacity: 0; }
}
`),
    '.a :hover,.b > .c{margin:0 .5em;width:calc(100% - 2px);content:"a ;  /* kept */ : b"}@media (min-width:40em) and (hover){.d{opacity:0}}',
  );
});
test('scripts lose comments and indentation, never strings, templates or expressions', () => {
  const source = `
/* header
   of the file */
const url = 'https://x.y//z'; // a comment
const pattern = /[/'"]\\/\\/ "/g, half = 10 / 2 / 5;
const text = \`
  // kept, with its spaces
    \${[1, 2].map(n => {
      // dropped
      return \`<b>  \${n}</b>\`;
    }).join('')}\`;
result = [url, String(pattern), half, text]
`;
  const run = code => {
    const box = { result: null };
    vm.runInNewContext(code, box);
    return JSON.stringify(box.result);
  };
  const compact = compactJs(source);
  assert.equal(run(compact), run(source));
  assert.doesNotMatch(compact, /header|a comment|dropped|^\s/);
});
test('every browser script of the site still parses once compacted', () => {
  for (const file of fs.readdirSync(new URL('../src/', import.meta.url)).filter(f => f.endsWith('.js')))
    new vm.Script(compactJs(fs.readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')), { filename: file });
});
test('pages lose the indentation between elements, never a space between words or preformatted text', () => {
  const page = '<div>\n    <a>uno</a>\n    <a>due</a> <b>tre</b>\n    parole\n    a capo\n  </div>';
  assert.equal(compactHtml(page), '<div>\n<a>uno</a>\n<a>due</a> <b>tre</b>\n    parole\n    a capo\n  </div>');
  const kept = '<pre>\n  <i>x</i>\n    <i>y</i></pre><script>\n  a</script>\n<p>';
  assert.equal(compactHtml(kept), kept);
});
