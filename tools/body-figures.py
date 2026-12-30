"""The figures of the profile: flat silhouettes in two tones, drawn by the body model of the author.

  pip install numpy scipy shapely cairosvg
  git -C ../ars_fabulandi_et_philosophandi worktree add /tmp/body-model 7dcf870^
  python3 tools/body-figures.py /tmp/body-model

The body model belongs to the first edition of https://github.com/marzione00/Ars_Fabulandi_et_Philosophandi, then called
Vinyāsa Vidyā: the present edition has no figures, so the model is taken from its history. The climber is posed here with
the same body. The planet, the
processor with its prompt and the neural network, for the physicist, the computer scientist and the data scientist, follow
the same two tones and gaps.
The āsanas of the profile go to src/body-figures.data.mjs as outlines. The five symbols of the home go to
public/media/images/simboli as pictures whose transparency holds the two tones, because the page stays light: the style
sheet pours the colour of the theme through them. Both are checked in: the Node build needs neither Python nor the other
repository.
"""

import sys
from pathlib import Path

import cairosvg
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(sys.argv[1]).resolve() / 'tools/glifi'))
from body import GAP, Figure  # noqa: E402
from outline import beziers, svg_path  # noqa: E402
from pose import POSES, disegno  # noqa: E402

ASANAS = {
    'chaturanga': 'chaturanga-dandasana',
    'urdhva': 'urdhva-mukha-svanasana',
    'adho': 'adho-mukha-svanasana',
    'triangolo': 'trikonasana',
}


def climber():
    """Seen from behind on a wall: a foot high on a hold, the other leg stretched, an arm reaching for the next hold."""
    b = Figure(
        (-1, 46, 0),
        (-0.12, 1, 0),
        (0.26, 0.96, 0),
        left0=(-1, -0.12, 0),
        left1=(-0.96, 0.26, 0),
        neck=(0.3, 0.95, 0),
        head=(0.4, 0.92, 0),
        face=(0, 0, -1),
    )
    b.leg('R', (24, 40, -4), (0.75, 0.62, 0), (0.86, -0.1, -0.3), (0, -1, 0))
    b.leg('L', (-17, 4, -4), (-0.7, 0.2, 0), (-0.86, -0.1, -0.3), (0, -1, 0))
    b.arm('R', (27, 97, -4), (1, -0.4, 0), (0.3, 0.95, 0), wide=(1, 0, 0))
    b.arm('L', (-27, 83, -4), (-0.5, -0.85, 0), (-0.12, 1, 0), wide=(1, 0, 0))
    order = ['farmL', 'farmR', 'uparmL', 'uparmR', 'shankL', 'shankR', 'thighL', 'thighR', 'head', 'torso']
    near, _ = b.draw(order)
    stones = [(31.5, 109.5, 6.4, 4.4, 24), (-28.4, 95.5, 6.2, 4.2, -14), (31, 33.4, 7.6, 3.6, -8), (-24, -2.6, 7.6, 3.6, 8)]
    holds = unary_union(
        [affinity.rotate(affinity.scale(Point(x, y).buffer(1, 32), w, h), turn) for x, y, w, h, turn in stones]
    )
    return near, holds.difference(near.buffer(1.1))


def planet():
    """The orbit passes behind the planet in the far tone and in front of it with a gap; a moon runs along it."""
    ring = lambda a, b: affinity.rotate(affinity.scale(Point(0, 0).buffer(1, 64), a, b), 24, origin=(0, 0))
    orbit = ring(50, 14.5).difference(ring(45.4, 10.8))
    front = affinity.rotate(box(-60, -60, 60, 0), 24, origin=(0, 0))
    globe, moon = Point(0, 0).buffer(28, 64), affinity.rotate(Point(37.5, -8.2), 24, origin=(0, 0)).buffer(6.6, 32)
    ahead = orbit.intersection(front).difference(moon.buffer(GAP))
    body = globe.difference(ahead.buffer(GAP)).difference(moon.buffer(GAP))
    behind = orbit.difference(front).difference(globe.buffer(GAP)).difference(ahead.buffer(0.1))
    return unary_union([body, ahead, moon]), behind


def processor():
    """A processor seen from above, open at a prompt: the sign and the cursor are cut out of its surface."""
    half, cut = 27, 6
    corners = [(-half + cut, -half), (half - cut, -half), (half, -half + cut), (half, half - cut)]
    chip = Polygon(corners + [(-x, -y) for x, y in corners]).buffer(1.2, 16)
    pins = [box(t - 2.3, half + 4, t + 2.3, half + 13) for t in (-16.5, -5.5, 5.5, 16.5)]
    pins = unary_union([affinity.rotate(p, turn, origin=(0, 0)) for p in pins for turn in (0, 90, 180, 270)])
    sign = LineString([(-15, 12), (-3, 1), (-15, -10)]).buffer(2.9, 16, join_style='mitre')
    cursor = LineString([(2, -10.5), (16, -10.5)]).buffer(2.9, cap_style='flat')
    return chip.difference(sign).difference(cursor), pins


def network():
    """A neural network: three inputs, four units and two outputs, joined by lines that stop short of the nodes."""
    layers = [[(36 * (i - 1), 24 * ((n - 1) / 2 - j)) for j in range(n)] for i, n in enumerate((3, 4, 2))]
    nodes = unary_union([Point(p).buffer(8.6, 32) for layer in layers for p in layer])
    links = [LineString([a, b]).buffer(0.05) for m, n in zip(layers, layers[1:]) for a in m for b in n]
    return nodes, unary_union(links).difference(nodes.buffer(GAP))


def lotus():
    return disegno(*POSES['padmasana'][1]())


SYMBOLS = {'pianeta': planet, 'processore': processor, 'rete': network, 'loto': lotus, 'scalata': climber}


def shape(name):
    if name in SYMBOLS:
        near, far = SYMBOLS[name]()
        fine = []
    else:
        body, order, back = POSES[ASANAS[name]][1]()
        near, far = disegno(body, order, back)
        fine = body.fine()
    whole = near if far is None else near.union(far)
    x0, y0, x1, y1 = whole.bounds
    place = lambda g: affinity.translate(g, -x0, -y1)
    fine = [(x - x0, y - y1, r) for x, y, r in fine]
    paths = [svg_path(beziers(place(g), fine=fine)) if g is not None else '' for g in (near, far)]
    print(name, f'{x1 - x0:.1f} × {y1 - y0:.1f},', sum(map(len, paths)), 'characters')
    return round(x1 - x0, 1), round(y1 - y0, 1), *paths


def symbol(name):
    """A square picture, 256 pixels wide: a full outline around a half transparent pane, fainter in the far parts."""
    w, h, near, far = shape(name)
    side = max(w, h)
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{(w - side) / 2 - 1.5} {(h - side) / 2 - 1.5} {side + 3} {side + 3}">'
        f'<g fill="#fff" stroke="#fff" stroke-width="{side * 0.022:.2f}" stroke-linejoin="round">'
        f'<path fill-opacity=".22" d="{far}"/><path fill-opacity=".45" d="{near}"/></g></svg>'
    )
    folder = root / 'public/media/images/simboli'
    folder.mkdir(exist_ok=True)
    cairosvg.svg2png(svg.encode(), write_to=str(folder / f'{name}.png'), output_width=256, output_height=256)


if __name__ == '__main__':
    lines = [
        '// Written by tools/body-figures.py with the body model of the first edition of',
        '// https://github.com/marzione00/Ars_Fabulandi_et_Philosophandi, by the same author.',
        '// Width, height, the near parts and the far ones. A hundred units are the height of the standing body.',
        'export const bodyFigures = {',
        *["  {}: [{}, {}, '{}', '{}'],".format(name, *shape(name)) for name in ASANAS],
        '};',
    ]
    (root / 'src/body-figures.data.mjs').write_text('\n'.join(lines) + '\n', 'utf8')
    for name in SYMBOLS:
        symbol(name)
