/** The sources are written to be read; what the browser receives leaves out comments and layout.
 *  Names, strings and statements stay as they are, so an error in the browser still points to readable code. */

/** Style sheet without comments and without the spaces that carry no meaning. Quoted text is untouched. */
export function compactCss(source) {
  const quoted = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/;
  const comments = new RegExp(quoted.source + String.raw`|\/\*[\s\S]*?\*\/`, 'g');
  return source
    .replace(comments, (_, text) => text ?? '')
    .split(quoted)
    .map((part, i) => {
      if (i % 2) return part;
      return part
        .replace(/\s+/g, ' ')
        .replace(/ ?([{};,]) ?/g, '$1')
        .replace(/: /g, ':')
        .replace(/(^|[\s:,(+-])0\.(\d)/g, '$1.$2');
    })
    .join('')
    .replace(/;}/g, '}')
    .trim();
}

/** Page without the indentation between its elements. A line break stays where there was one, because between two words it
 *  is a space; preformatted text and scripts are untouched. */
export const compactHtml = source =>
  source
    .split(/(<(pre|script|style|textarea)\b[\s\S]*?<\/\2>)/)
    .map((part, i) => (i % 3 === 0 ? part.replace(/>\s*\n\s*(?=<)/g, '>\n') : i % 3 === 1 ? part : ''))
    .join('');

const beforeRegex = /(?:^|[(,=:[!&|?{};+\-*%~^<>]|\b(?:return|typeof|case|in|of|void|delete|do|else))$/;

/** Script without comments, blank lines and indentation. Line breaks stay, because they can end a statement. */
export function compactJs(source) {
  let out = '';
  let at = 0;
  const copy = end => {
    out += source.slice(at, end);
    at = end;
  };
  const quoted = quote => {
    let end = at + 1;
    while (source[end] !== quote) end += source[end] === '\\' ? 2 : 1;
    copy(end + 1);
  };
  const regex = () => {
    let end = at + 1;
    for (let inClass = false; inClass || source[end] !== '/'; end++) {
      if (source[end] === '\\') end++;
      else if (source[end] === '[') inClass = true;
      else if (source[end] === ']') inClass = false;
    }
    copy(end + 1);
  };
  function template() {
    copy(at + 1);
    while (source[at] !== '`') {
      if (source[at] === '\\') copy(at + 2);
      else if (source.startsWith('${', at)) {
        copy(at + 2);
        code('}');
        copy(at + 1);
      } else copy(at + 1);
    }
    copy(at + 1);
  }
  /** Copies code up to the brace that closes a template expression, or to the end of the file. */
  function code(close) {
    let depth = 0;
    while (at < source.length) {
      const char = source[at];
      if (close && char === close && !depth) return;
      if (char === '{') depth++;
      if (char === '}') depth--;
      if (char === '"' || char === "'") quoted(char);
      else if (char === '`') template();
      else if (source.startsWith('//', at)) {
        const end = source.indexOf('\n', at);
        at = end < 0 ? source.length : end;
      } else if (source.startsWith('/*', at)) {
        const end = source.indexOf('*/', at) + 2;
        if (source.slice(at, end).includes('\n')) out += '\n';
        at = end;
      } else if (char === '/' && beforeRegex.test(out.slice(-12).trimEnd())) regex();
      else if (char === '\n') {
        out = out.replace(/[ \t]+$/, '');
        if (out && !out.endsWith('\n')) out += '\n';
        at++;
        while (source[at] === ' ' || source[at] === '\t') at++;
      } else copy(at + 1);
    }
  }
  code();
  return out.trim();
}
