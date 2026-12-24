"""Cut the signs that IBM Plex Sans and IBM Plex Mono lack from three open typefaces. Optional authoring tool.

  npm install --prefix /tmp/fonts @ibm/plex-math @fontsource/source-sans-3 @fontsource/iosevka
  python3 tools/subset-signs.py /tmp/fonts/node_modules

It needs Python with fontTools and brotli. Chakra Petch and IBM Plex are the files distributed by Fontsource and by IBM,
unchanged. The cut files carry a name of their own, because the licences reserve the original ones.
The normal Node build uses the checked-in files and needs no Python libraries.
"""

import sys
from pathlib import Path
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
modules = Path(sys.argv[1])
# Mathematics and Greek with its accents; dotted and raised letters; lowered letters.
sources = {
    'segni-matematica': (
        '@ibm/plex-math/fonts/complete/woff2/IBMPlexMath-Regular.woff2',
        [
            (0x20, 0x20),
            (0x2C, 0x2E),
            (0xB7, 0xB7),
            (0x300, 0x308),
            (0x370, 0x3FF),
            (0x1F00, 0x1FFF),
            (0x2016, 0x2016),
            (0x2071, 0x207F),
            (0x208A, 0x208E),
            (0x210B, 0x2124),
            (0x21A6, 0x21A6),
            (0x21CC, 0x21D5),
            (0x2200, 0x228B),
            (0x2295, 0x22A8),
            (0x22C0, 0x22C6),
            (0x2308, 0x230B),
            (0x27E8, 0x27E9),
            (0x2AAF, 0x2AB0),
        ],
    ),
    'segni-lettere': (
        '@fontsource/source-sans-3/files/source-sans-3-latin-ext-400-normal.woff2',
        [(0x1D2C, 0x1D5F), (0x1D9C, 0x1DBF), (0x1E56, 0x1E8F)],
    ),
    'segni-indici': (
        '@fontsource/iosevka/files/iosevka-latin-400-normal.woff2',
        [(0x1D60, 0x1D6A), (0x2090, 0x209C), (0x2C7C, 0x2C7C)],
    ),
}
for name, (source, ranges) in sources.items():
    font = TTFont(modules / source)
    wanted = {c for a, b in ranges for c in range(a, b + 1)} & set(font.getBestCmap())
    options = Options()
    options.flavor = 'woff2'
    options.layout_features = ['kern', 'ccmp', 'mark', 'mkmk']
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    subset = Subsetter(options)
    subset.populate(unicodes=wanted)
    subset.subset(font)
    for record in list(font['name'].names):
        if record.nameID in (1, 3, 4, 6):
            font['name'].setName(name, record.nameID, record.platformID, record.platEncID, record.langID)
    target = root / f'public/assets/fonts/{name}.woff2'
    font.flavor = 'woff2'
    font.save(target)
    print(name, len(wanted), 'characters,', target.stat().st_size, 'bytes')
