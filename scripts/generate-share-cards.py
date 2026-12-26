"""Rebuild the exact-text social cards. Optional authoring tool: Python + Pillow + fontTools + brotli.
The normal Node build uses the checked-in PNG files and needs no Python libraries.
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import io, math, random

root = Path(__file__).resolve().parents[1]


def font(name, size):
    # Pillow does not read WOFF2: fontTools unpacks the typefaces of the site in memory.
    from fontTools.ttLib import TTFont

    face = TTFont(root / 'public/assets/fonts' / (name + '.woff2'))
    face.flavor = None
    data = io.BytesIO()
    face.save(data)
    data.seek(0)
    return ImageFont.truetype(data, size)


mono = font('plex-mono-400-latin1', 20)
signs = font('segni-matematica', 20)
small = font('plex-sans-400-latin1', 26)
title = font('chakra-petch-600-latin', 66)
brand = font('chakra-petch-600-latin', 27)
sections = {
    'home': ('Ricerca. Didattica.\nIdee in movimento.', 'Research. Teaching.\nIdeas in motion.'),
    'teaching': ('Dal concetto\nall’esperimento.', 'From a concept\nto an experiment.'),
    'research': ('Problemi, metodi,\nrisultati.', 'Questions, methods,\nresults.'),
    'writing': ('Scrittura\ne riflessioni.', 'Writing\nand reflections.'),
    'travel': ('Luoghi, percorsi,\nprospettive.', 'Places, journeys,\nperspectives.'),
    'profile': ('Un percorso\nfra discipline.', 'A path\nacross disciplines.'),
}
labels = {
    'home': ('SITO PERSONALE', 'PERSONAL WEBSITE'),
    'teaching': ('DIDATTICA · LABORATORI', 'TEACHING · LABORATORIES'),
    'research': ('RICERCA · PUBBLICAZIONI', 'RESEARCH · PUBLICATIONS'),
    'writing': ('QUADERNO', 'JOURNAL'),
    'travel': ('VIAGGI', 'TRAVEL'),
    'profile': ('PROFILO', 'PROFILE'),
}
out = root / 'public/media/images/share'
out.mkdir(parents=True, exist_ok=True)
for kind, copies in sections.items():
    for i, lang in enumerate(['it', 'en']):
        im = Image.new('RGB', (1200, 630), '#0c0b09')
        d = ImageDraw.Draw(im)
        rng = random.Random(35)
        for x in range(790, 1180, 26):
            for y in range(-10, 620, 28):
                lum = rng.randint(19, 55)
                sign = rng.choice('01ψφ∇λΣπ')
                face = mono if sign.isascii() else signs
                d.text((x, y), sign, font=face, fill=(12 + lum, 11 + lum * 9 // 10, 9 + lum * 3 // 4))
        # Geometric contour: one consistent visual identity, no invented scientific result.
        for j in range(9):
            pts = []
            for t in range(201):
                a = t * math.tau / 200
                pts.append((990 + (94 + j * 8) * math.cos(a), 314 + (115 + j * 5) * math.sin(a) * math.cos(a * 0.5)))
            d.line(pts, fill=(96 + j * 11, 90 + j * 11, 76 + j * 10), width=1)
        d.line((64, 70, 64, 108), fill='#f3ecdb', width=3)
        d.text((82, 73), 'Topological Manifolds', font=brand, fill='#ece3cf')
        d.text((64, 179), labels[kind][i], font=mono, fill='#f3ecdb')
        d.multiline_text((60, 238), copies[i], font=title, fill='#ece3cf', spacing=16)
        d.line((64, 516, 1136, 516), fill='#3b362b', width=1)
        d.text((64, 550), 'Marzio De Corato', font=small, fill='#d0c9b9')
        d.text((1007, 553), lang.upper() + ' / MDC', font=mono, fill='#f3ecdb')
        im.save(out / f'{kind}-{lang}.png', optimize=True)
print('12 social cards generated, 1200 × 630 px.')
