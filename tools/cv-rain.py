"""The rain of the site for the margins of the CV: outlines only, so that no reader or search engine takes it for text.

  pip install cairosvg fonttools pypdf
  python3 tools/cv-rain.py source-materials/cv/cascata.pdf [IBMPlexMono-Regular.otf]

The glyphs come from IBM Plex Mono, found by default where TeX Live keeps it. Two pages, for the odd and the even ones.
"""

import io
import random
import sys

import cairosvg
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from pypdf import PdfReader, PdfWriter

PLEX = '/usr/share/texlive/texmf-dist/fonts/opentype/ibm/plex/IBMPlexMono-Regular.otf'
FONT = TTFont(sys.argv[2] if len(sys.argv) > 2 else PLEX)
G = FONT.getGlyphSet()
C = FONT.getBestCmap()
FORM = [
    'H=−Σplog₂p',
    'E≥kTln2',
    '|ψ⟩=α|0⟩+β|1⟩',
    'C=Blog₂(1+S/N)',
    'T=(k+n−1)τ',
    'ds²=g(θ)dθ²',
    'χ=V−E+F',
    'p(x|θ)',
    'iħ∂ψ/∂t=Hψ',
    '∇²φ=0',
    'K≥0',
    'λ₁≥λ₂',
    'softmax(QKᵀ)',
    'P(A|B)',
    'O(nlogn)',
    'xₜ₊₁=f(xₜ)',
    '∮KdA=2πχ',
    'σ(z)',
]
W, H = 595.276, 841.89


def mix(a):
    """From the background of the site to the colour of its rain."""
    return '#' + bytes(round(b + (i - b) * a) for b, i in zip((12, 11, 9), (196, 186, 162))).hex()


def page(seed):
    r = random.Random(seed)
    out = []
    m = 17 * 72 / 25.4
    for x0 in (5, 16, 27, 38, W - m + 4, W - m + 15, W - m + 26, W - m + 37):
        y = r.uniform(-60, 60)
        while y < H:
            text = ''.join(r.choice(FORM) for _ in range(3))
            n = r.randint(9, 26)
            size = r.choice([6.2, 7, 7, 8.4])
            x = x0 + r.uniform(-1.5, 1.5)
            peak = r.uniform(0.09, 0.2)
            for i, ch in enumerate(text[:n]):
                g = C.get(ord(ch))
                if not g:
                    continue
                pen = SVGPathPen(G)
                G[g].draw(pen)
                d = pen.getCommands()
                if d:
                    out.append(
                        f'<path fill="{mix(peak * ((i + 1) / n) ** 1.3)}" transform="translate({x:.2f} {y + i * size * 1.45:.2f}) scale({size / 1000:.5f} {-size / 1000:.5f})" d="{d}"/>'
                    )
            y += n * size * 1.45 + r.uniform(30, 150)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}pt" height="{H}pt" viewBox="0 0 {W} {H}">{"".join(out)}</svg>'


w = PdfWriter()
for s in (3, 8):
    w.add_page(PdfReader(io.BytesIO(cairosvg.svg2pdf(page(s).encode()))).pages[0])
w.write(sys.argv[1])
