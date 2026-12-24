"""Cut Iosevka to the characters of the site. Optional authoring tool: Python + fontTools + brotli.

  npm install --prefix /tmp/fonts @fontsource/iosevka
  python3 tools/subset-iosevka.py /tmp/fonts/node_modules/@fontsource/iosevka/files/iosevka-latin-400-normal.woff2

The other typefaces in public/assets/fonts are the files distributed by Fontsource, unchanged.
The normal Node build uses the checked-in files and needs no Python libraries.
"""

import sys
from pathlib import Path
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
# Latin, Sanskrit transliteration, combining marks, Greek, sub- and superscripts, arrows and mathematical operators.
ranges = [
    (0x20, 0x7E),
    (0xA0, 0x17F),
    (0x300, 0x30C),
    (0x323, 0x323),
    (0x391, 0x3C9),
    (0x1E40, 0x1E6D),
    (0x2010, 0x2027),
    (0x2030, 0x203A),
    (0x2070, 0x209C),
    (0x2190, 0x2199),
    (0x21A6, 0x21A6),
    (0x21D0, 0x21D4),
    (0x2200, 0x222B),
    (0x2243, 0x2265),
    (0x2282, 0x2287),
    (0x2295, 0x2299),
    (0x27E8, 0x27E9),
    (0x1D62, 0x1D6A),
]
used = {
    ord(c)
    for folder in ('content', 'src')
    for p in (root / folder).rglob('*')
    if p.suffix in {'.md', '.json', '.mjs', '.js'}
    for c in p.read_text('utf8')
}
font = TTFont(sys.argv[1])
wanted = ({c for a, b in ranges for c in range(a, b + 1)} | {c for c in used if c > 31}) & set(font.getBestCmap())
options = Options()
options.flavor = 'woff2'
options.layout_features = ['kern', 'ccmp', 'mark', 'mkmk', 'locl']
subset = Subsetter(options)
subset.populate(unicodes=wanted)
subset.subset(font)
target = root / 'public/assets/fonts/iosevka-400.woff2'
font.flavor = 'woff2'
font.save(target)
print(len(wanted), 'characters,', target.stat().st_size, 'bytes')
