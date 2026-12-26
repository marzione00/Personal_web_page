"""The seven diagrams of the essay «Colpire i nervi del sistema», in Italian and in English.

  python3 tools/render-nervi.py

Requires Playwright with Chromium. The diagrams follow the author's TikZ drawings in source-materials and the labels
translated in docs/sources/colpire-i-nervi/etichette-en.tsv. They are drawn like the names of the solids: plates with two
cut corners, vivid colours, one for each meaning. Coral is the attack, cyan the ordinary course of things, green what
answers or repairs, amber what the reader should look at first."""

import base64
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FONTS = {'T': 'chakra-petch-600-latin', 'S': 'plex-sans-400-latin1', 'M': 'plex-mono-400-latin1'}
# White, the colour of the theme of the article where the attack or the decision is, and a grey for the notes.
WHITE, ACCENT, GREY = '#fdfcf8', '#f0bb52', '#98928a'
WIDTH = 1240

plain = lambda s: re.sub(r'\\textbf\{([^}]*)\}|\\footnotesize |\[4pt\]|[{}]', r'\1', s).replace("'", '’')
pages = {}
for row in (ROOT / 'docs/sources/colpire-i-nervi/etichette-en.tsv').read_text(encoding='utf8').splitlines():
    number, italian, english = row.split('\t')
    pages.setdefault(int(number), []).append({'it': plain(italian), 'en': plain(english)})


def tint(colour, share):
    """The colour of a pane: as in src/drawing/solid.mjs, the weaker channels fall faster, so it stays vivid."""
    k = min(1, 1.45 * share)
    channels = [int(colour[n : n + 2], 16) for n in (1, 3, 5)]
    return 'rgb(%d,%d,%d)' % tuple(round(255 * k * (c / 255) ** (1.9 - 0.9 * k) + 9 * (1 - k)) for c in channels)


class Board:
    def __init__(self, number, lang, height):
        self.height, self.parts = height, []
        self.labels = [label[lang] for label in pages[number]]

    def label(self, i):
        """The lines of label i, in the order of the table."""
        return [line.strip() for line in self.labels[i].split('\\\\')]

    def text(self, x, y, lines, kind='s', colour='#f3ecdb', anchor='middle', step=27):
        for k, line in enumerate(lines):
            self.parts.append(
                f'<text x="{x}" y="{y + k * step}" class="{kind}" fill="{colour}" text-anchor="{anchor}">{line}</text>'
            )

    def plate(self, x, y, w, h, lines, colour, heads=1, share=0.26):
        c = 14
        self.parts.append(
            f'<path d="M{x} {y}h{w - c}l{c} {c}v{h - c}h{c - w}l-{c} -{c}z" fill="{tint(colour, share)}" stroke="{colour}" stroke-width="2"/>'
        )
        top = y + h / 2 - (heads * 28 + (len(lines) - heads) * 24) / 2 + 21
        self.text(x + w / 2, top, lines[:heads], 't', step=28)
        self.text(x + w / 2, top + heads * 28 - 3, lines[heads:], 's', '#d9cfb8', step=24)

    def arrow(self, points, colour, both=False, dash=False, width=2.6, tip=True):
        path = 'M' + 'L'.join(f'{x} {y}' for x, y in points)
        ends = (f' marker-end="url(#a{colour[1:]})"' if tip else '') + (
            f' marker-start="url(#a{colour[1:]})"' if both else ''
        )
        self.parts.append(
            f'<path d="{path}" fill="none" stroke="{colour}" stroke-width="{width}" stroke-linejoin="round"'
            + (' stroke-dasharray="8 7"' if dash else '')
            + ends
            + '/>'
        )

    def raw(self, markup):
        self.parts.append(markup)

    def svg(self):
        tips = ''.join(
            f'<marker id="a{c[1:]}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="13" markerHeight="13" '
            f'markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{c}"/></marker>'
            for c in (WHITE, ACCENT, GREY)
        )
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {self.height}" width="{WIDTH}" '
            f'height="{self.height}"><defs>{tips}</defs>{"".join(self.parts)}</svg>'
        )


def loop(lang):
    b = Board(1, lang, 520)
    b.plate(40, 40, 290, 96, b.label(0), WHITE)
    b.plate(620, 40, 330, 96, b.label(1), ACCENT, share=0.36)
    b.plate(40, 212, 290, 96, b.label(2), WHITE)
    b.plate(500, 212, 270, 96, b.label(3), WHITE)
    b.plate(940, 212, 260, 96, b.label(4), WHITE)
    b.plate(500, 384, 270, 96, b.label(5), WHITE)
    b.arrow([(620, 88), (334, 88)], ACCENT)
    b.arrow([(185, 136), (185, 208)], WHITE)
    b.text(205, 180, b.label(6), 'm', GREY, 'start')
    b.arrow([(330, 260), (496, 260)], WHITE)
    b.text(413, 246, b.label(7), 'm', GREY)
    b.arrow([(770, 260), (936, 260)], WHITE)
    b.text(853, 246, b.label(8), 'm', GREY)
    b.arrow([(1070, 308), (1070, 432), (774, 432)], WHITE)
    b.arrow([(500, 432), (185, 432), (185, 312)], WHITE)
    b.text(342, 462, b.label(9), 'm', GREY)
    b.raw(f'<path d="M930 412v40" stroke="{ACCENT}" stroke-width="3" stroke-dasharray="7 5"/>')
    b.text(1000, 470, b.label(10), 's', ACCENT, step=25)
    return b


def times(lang):
    b = Board(2, lang, 420)
    b.arrow([(50, 150), (1195, 150)], GREY)
    for i, (x, colour) in enumerate(((130, WHITE), (430, ACCENT), (790, WHITE), (1090, WHITE))):
        b.raw(f'<path d="M{x} 92v58" stroke="{colour}" stroke-width="2"/>')
        b.raw(f'<path d="M{x} 141l9 9l-9 9l-9 -9z" fill="{colour}"/>')
        b.text(x, 46, b.label(i), 't', colour, step=28)
    for x, w, colour, i in ((430, 360, ACCENT, 4), (790, 300, WHITE, 5)):
        b.raw(
            f'<rect x="{x}" y="182" width="{w}" height="22" fill="{tint(colour, 0.5)}" stroke="{colour}" stroke-width="2"/>'
        )
        b.text(x + w / 2, 234, b.label(i), 's', colour, step=25)
    b.raw(f'<path d="M130 312H1090" stroke="#6b5425" stroke-width="2" stroke-dasharray="8 7"/>')
    b.text(610, 350, b.label(6), 's', '#d9cfb8', step=28)
    return b


def two_ways(lang):
    b = Board(3, lang, 430)
    for y, first in ((40, 0), (296, 3)):
        for k, x in enumerate((40, 314, 588)):
            b.plate(x, y, 226, 94, b.label(first + k), WHITE if k else ACCENT, heads=2, share=0.26 if k else 0.36)
        b.arrow([(266, y + 47), (310, y + 47)], ACCENT)
        b.arrow([(540, y + 47), (584, y + 47)], WHITE)
    b.plate(920, 130, 280, 170, b.label(6), WHITE, heads=2)
    b.arrow([(814, 87), (866, 87), (866, 185), (916, 185)], WHITE)
    b.arrow([(814, 343), (866, 343), (866, 245), (916, 245)], WHITE)
    b.text(427, 186, b.label(7), 's', '#d9cfb8')
    b.text(427, 260, b.label(8), 's', '#d9cfb8')
    return b


def manoeuvre(lang):
    b = Board(4, lang, 540)
    b.text(40, 52, b.label(0), 't', WHITE, 'start')
    b.text(790, 52, b.label(7), 't', WHITE, 'start')
    b.raw('<path d="M40 72H700M745 40V500M790 72H1200" stroke="#6b5425" stroke-width="2" fill="none"/>')
    b.raw(f'<circle cx="90" cy="320" r="34" fill="{tint(WHITE, 0.4)}" stroke="{WHITE}" stroke-width="2.5"/>')
    b.text(90, 384, b.label(1), 's', WHITE)
    b.arrow([(130, 320), (268, 320)], WHITE, width=5)
    b.text(196, 262, b.label(2), 's', '#d9cfb8', step=25)
    b.raw(f'<path d="M318 206V442" stroke="{WHITE}" stroke-width="5" stroke-dasharray="34 18"/>')
    b.text(318, 478, b.label(3), 's', WHITE, step=25)
    for x in (410, 464, 518):
        for y in (262, 316, 370):
            b.raw(
                f'<path d="M{x} {y - 11}l11 11l-11 11l-11 -11z" fill="{tint(WHITE, 0.55)}" stroke="{WHITE}" stroke-width="2"/>'
            )
    b.text(464, 418, b.label(4), 's', '#d9cfb8', step=25)
    b.plate(470, 100, 230, 88, b.label(5), WHITE, heads=2)
    b.raw(f'<path d="M560 188L474 244" stroke="{WHITE}" stroke-width="2"/>')
    b.raw(
        f'<path d="M90 282C96 168 190 118 330 126C390 130 430 144 464 144" fill="none" stroke="{ACCENT}" stroke-width="4" marker-end="url(#a{ACCENT[1:]})"/>'
    )
    b.text(262, 172, b.label(6), 's', ACCENT, step=25)
    for y, i, colour in ((108, 8, ACCENT), (246, 9, WHITE), (384, 10, WHITE)):
        b.plate(790, y, 410, 82, b.label(i), colour, share=0.36 if i == 8 else 0.26)
    b.arrow([(995, 190), (995, 242)], ACCENT)
    b.arrow([(995, 328), (995, 380)], WHITE)
    return b


def ooda(lang):
    b = Board(5, lang, 560)
    for k, x in enumerate((88, 392, 696)):
        b.plate(x, 36, 250, 92, b.label(k), WHITE, heads=2)
    b.plate(40, 246, 226, 108, b.label(3), WHITE)
    b.plate(370, 226, 300, 148, b.label(4), ACCENT, share=0.36)
    b.plate(740, 246, 200, 108, b.label(5), WHITE)
    b.plate(1000, 246, 180, 108, b.label(6), WHITE)
    b.arrow([(213, 128), (213, 176), (440, 176), (440, 222)], WHITE)
    b.arrow([(517, 128), (517, 222)], WHITE)
    b.arrow([(821, 128), (821, 176), (600, 176), (600, 222)], WHITE)
    b.arrow([(266, 300), (366, 300)], WHITE)
    b.arrow([(670, 300), (736, 300)], ACCENT)
    b.arrow([(940, 300), (996, 300)], WHITE)
    b.arrow([(410, 374), (410, 420), (153, 420), (153, 358)], ACCENT, dash=True)
    b.arrow([(630, 374), (630, 420), (1090, 420), (1090, 358)], ACCENT, dash=True)
    b.text(282, 446, b.label(7), 'm', ACCENT)
    b.text(860, 446, b.label(7), 'm', ACCENT)
    b.arrow([(1180, 300), (1212, 300), (1212, 500), (16, 500), (16, 300), (36, 300)], WHITE)
    b.text(620, 532, b.label(8), 's', WHITE)
    return b


def load(lang):
    b = Board(6, lang, 540)
    b.text(40, 48, b.label(0), 't', WHITE, 'start')
    b.arrow([(40, 98), (1200, 98)], GREY)
    for x in (60, 430, 800):
        b.arrow([(x, 66), (x, 94)], WHITE)
        b.raw(
            f'<rect x="{x}" y="118" width="330" height="30" fill="{tint(WHITE, 0.42)}" stroke="{WHITE}" stroke-width="2"/>'
        )
        b.text(x + 165, 176, b.label(1), 's', WHITE)
    b.text(620, 216, b.label(2), 's', '#d9cfb8')
    b.raw('<path d="M40 240H1200" stroke="#6b5425" stroke-width="2"/>')
    b.text(40, 280, b.label(3), 't', ACCENT, 'start')
    b.arrow([(40, 330), (1200, 330)], GREY)
    for k, x in enumerate((60, 206, 352, 498)):
        b.raw(f'<path d="M{x} 334V{352 + 40 * k}" stroke="{ACCENT}" stroke-width="1.5" stroke-dasharray="4 5"/>')
        b.arrow([(x, 298), (x, 326)], ACCENT)
        b.raw(
            f'<rect x="{x}" y="{352 + 40 * k}" width="340" height="28" fill="{tint(ACCENT, 0.45)}" stroke="{ACCENT}" stroke-width="2"/>'
        )
    b.text(1020, 412, b.label(4), 't', ACCENT, step=28)
    b.text(1200, 520, [b.label(5)[0].split(' $')[0] + ' →'], 'm', GREY, 'end')
    return b


def relations(lang):
    b = Board(7, lang, 520)
    b.raw(
        '<path d="M200 66C330 26 910 26 1040 66M200 184C200 330 300 408 456 408M1040 184C1040 330 940 408 784 408" '
        f'fill="none" stroke="{tint(ACCENT, 0.6)}" stroke-width="2.5"/>'
    )
    b.plate(40, 66, 320, 118, b.label(0), WHITE)
    b.plate(880, 66, 320, 118, b.label(1), WHITE)
    b.plate(456, 350, 328, 118, b.label(2), WHITE)
    b.raw(f'<circle cx="620" cy="190" r="88" fill="{tint(ACCENT, 0.34)}" stroke="{ACCENT}" stroke-width="2.5"/>')
    b.text(620, 184, b.label(3), 't', step=30)
    b.arrow([(364, 138), (530, 180)], WHITE, both=True)
    b.arrow([(876, 138), (710, 180)], WHITE, both=True)
    b.arrow([(620, 282), (620, 346)], WHITE, both=True)
    b.text(150, 318, b.label(4), 's', ACCENT, step=25)
    b.text(1090, 318, b.label(5), 's', ACCENT, step=25)
    return b


faces = ''.join(
    f'@font-face{{font-family:{name};src:url(data:font/woff2;base64,'
    + base64.b64encode((ROOT / f'public/assets/fonts/{file}.woff2').read_bytes()).decode()
    + ')}'
    for name, file in FONTS.items()
)
style = faces + 'body{margin:0}svg{display:block}.t{font:600 22px T}.s{font:18.5px S}.m{font:16.5px M}'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(device_scale_factor=1.5)
    for number, draw in enumerate((loop, times, two_ways, manoeuvre, ooda, load, relations), 1):
        for lang, suffix in (('it', ''), ('en', '-en')):
            board = draw(lang)
            page.set_viewport_size({'width': WIDTH, 'height': board.height})
            page.set_content(f'<style>{style}</style>{board.svg()}')
            page.evaluate('document.fonts.ready')
            target = ROOT / f'public/media/images/colpire-nervi-fig-{number:02}{suffix}.png'
            page.screenshot(path=target, omit_background=True)
    browser.close()
print('14 immagini')
