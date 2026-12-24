"""Generate the Italian and English fragments of the spherical-cow figure.

The face is a single closed Bézier boundary. A cow-shaped prism has area
2A + tP and volume At, with t equal to one third of the width of that face.
The circle in the drawing uses the resulting equal-volume sphere radius.
This script and both generated fragments have no external dependencies.
"""

from math import cos, isclose, pi, radians, sin
from pathlib import Path
import re


ARTICLE_DIR = Path(__file__).resolve().parents[1] / 'src' / 'scientific-articles'
ARTICLE = 'larte-di-semplificare-la-realta'
# Coordinates are in the same arbitrary length unit as the final SVG viewBox.
# Traverse the muzzle, poll, ear, withers, rump, tail, legs and jaw in order.
PROFILE = """
M 15 75
Q 14 71 18 67
Q 27 61 39 48
Q 45 42 50 39
C 46 36 42 30 43 23
Q 47 28 51 30
Q 57 31 60 36
Q 64 35 67 38
C 71 33 77 30 86 31
Q 82 40 73 44
Q 81 47 96 40
Q 119 27 133 29
C 154 30 163 35 184 35
C 209 36 232 28 247 30
C 267 31 276 39 278 53
C 281 69 276 85 282 97
Q 285 103 291 108
C 298 115 295 124 290 129
Q 290 123 284 121
Q 275 117 278 108
C 273 99 271 93 270 82
Q 267 93 261 101
Q 257 107 260 116
L 268 134
Q 270 138 268 145
L 266 158
Q 267 162 264 166
L 251 166
Q 251 163 257 157
L 258 141
L 244 124
Q 240 119 239 114
Q 236 123 229 131
L 223 151
L 222 160
Q 222 163 219 166
L 207 166
Q 207 163 213 157
L 217 140
Q 217 133 221 123
L 224 115
Q 219 116 216 115
L 215 121
Q 214 124 212 122
L 211 116
Q 207 116 205 114
L 204 120
Q 202 122 201 120
L 200 113
Q 193 111 187 110
C 167 116 138 119 114 113
L 113 126
L 120 148
L 120 156
Q 122 159 118 162
L 106 162
Q 106 159 111 154
L 102 132
L 99 118
Q 97 120 97 128
L 94 151
L 94 160
Q 94 164 90 166
L 77 166
Q 78 163 83 157
L 84 128
L 81 109
C 75 102 72 92 66 84
Q 61 76 57 77
L 40 89
Q 32 94 23 90
Q 17 89 15 85
Q 13 83 15 75
Z
""".strip()


def flattened(points, tolerance):
    """Approximate a line or Bézier, bounding chord error by its control polygon."""
    chord = abs(points[-1] - points[0])
    polygon_length = sum(abs(b - a) for a, b in zip(points, points[1:]))
    if polygon_length - chord <= tolerance:
        return [points[-1]]
    levels = [points]
    while len(levels[-1]) > 1:
        row = levels[-1]
        levels.append([(a + b) / 2 for a, b in zip(row, row[1:])])
    left = [row[0] for row in levels]
    right = [row[-1] for row in reversed(levels)]
    return flattened(left, tolerance) + flattened(right, tolerance)


def geometry(tolerance):
    vertices = []
    for line in PROFILE.splitlines():
        command, *args = line.split()
        values = list(map(float, args))
        controls = [complex(x, y) for x, y in zip(values[::2], values[1::2])]
        if command == 'M':
            vertices.extend(controls)
        elif command in ('Q', 'C', 'L'):
            vertices.extend(flattened([vertices[-1], *controls], tolerance))
        elif command == 'Z':
            if vertices[-1] != vertices[0]:
                vertices.append(vertices[0])
        else:
            raise ValueError(f'Unsupported command {command}')
    edges = list(zip(vertices, vertices[1:]))
    cross = [(a.real * b.imag - a.imag * b.real) for a, b in edges]
    signed_area = sum(cross) / 2
    center = sum((a + b) * v for (a, b), v in zip(edges, cross)) / (6 * signed_area)
    width = max(v.real for v in vertices) - min(v.real for v in vertices)
    depth = width / 3
    perimeter = sum(abs(a - b) for a, b in edges)
    face = abs(signed_area)
    volume = face * depth
    radius = (3 * volume / (4 * pi)) ** (1 / 3)
    prism_surface = 2 * face + depth * perimeter
    sphere_surface = 4 * pi * radius**2
    return dict(
        face=face,
        perimeter=perimeter,
        width=width,
        depth=depth,
        volume=volume,
        cx=center.real,
        cy=center.imag,
        radius=radius,
        prism_surface=prism_surface,
        sphere_surface=sphere_surface,
        ratio=prism_surface / sphere_surface,
    )


def n(value):
    return f'{value:.3f}'.rstrip('0').rstrip('.')


def sphere_grid(radius):
    """Draw front-facing meridians and parallels in an orthographic projection.

    Longitude zero faces the viewer, whose latitude is fourteen degrees.
    Clip at each crossing of the horizon to show the near hemisphere.
    """
    elevation = radians(14)

    def projected(lat, lon):
        x = radius * cos(lat) * sin(lon)
        y = radius * (cos(lat) * cos(lon) * sin(elevation) - sin(lat) * cos(elevation))
        z = cos(lat) * cos(lon) * cos(elevation) + sin(lat) * sin(elevation)
        return x, y, z

    def visible_line(samples):
        path = []
        last = None
        for x, y, z in samples:
            if last:
                x0, y0, z0 = last
                if (z >= 0) != (z0 >= 0):
                    # Interpolate this crossing; samples are at most three degrees apart.
                    u = z0 / (z0 - z)
                    xh, yh = x0 + u * (x - x0), y0 + u * (y - y0)
                    command = 'M' if z >= 0 else 'L'
                    path.append(f'{command}{xh:.1f} {yh:.1f}')
            if z >= 0:
                command = 'M' if not path else 'L'
                path.append(f'{command}{x:.1f} {y:.1f}')
            last = (x, y, z)
        return ''.join(path)

    paths = []
    for latitude in (-40, 0, 40):
        samples = (projected(radians(latitude), radians(lon)) for lon in range(-180, 181, 3))
        paths.append(visible_line(samples))
    for longitude in (-60, 0, 60):
        samples = (projected(radians(lat), radians(longitude)) for lat in range(-90, 91, 3))
        paths.append(visible_line(samples))
    return '\n'.join(f'        <path d="{p}"/>' for p in paths)


# All IDs are language-independent for corresponding deep links on the website.
LABELS = {
    'it': {
        'heading': 'Che cosa abbiamo conservato?',
        'view': 'Vista dei profili',
        'pair': 'Affiancati',
        'overlap': 'Sovrapposti',
        'cow': 'Sagoma bovina',
        'sphere': 'Sfera di pari volume',
        'svgtitle': 'Una mucca geometrica e una sfera dello stesso volume',
        'description': 'La vista laterale della mucca ha un contorno continuo. La sfera ha un contorno tratteggiato. Le due forme sono disegnate alla stessa scala. Nella vista sovrapposta i loro centri di volume coincidono.',
        'caption': 'Il volume. Nel disegno, la sagoma bovina ha uno spessore uniforme pari a un terzo della distanza orizzontale tra le sue estremità. La superficie esterna di questo solido è circa {ratio} volte quella della sfera di uguale volume.',
    },
    'en': {
        'heading': 'What have we kept?',
        'view': 'Profile view',
        'pair': 'Side by side',
        'overlap': 'Overlaid',
        'cow': 'Cow-shaped solid',
        'sphere': 'Equal-volume sphere',
        'svgtitle': 'A geometric cow and a sphere of the same volume',
        'description': 'A solid line traces the side view of the cow. A dashed line traces the sphere. Both shapes are drawn to the same scale. In the overlaid view their volume centroids coincide.',
        'caption': 'The volume. The cow-shaped cutout has a uniform thickness equal to one third of the horizontal distance between its ends. Its outer surface area is about {ratio} times that of the equal-volume sphere.',
    },
}


def figure(lang, data):
    text = LABELS[lang]
    ratio = f'{data["ratio"]:.1f}'
    if lang == 'it':
        ratio = ratio.replace('.', ',')
    caption = text['caption'].format(ratio=ratio)
    radius = n(data['radius'])
    shape = ' '.join(PROFILE.split())
    return f'''<figure id="mucca-sferica" class="science-figure mdc-shapes" aria-labelledby="mucca-sferica-titolo">
  <div class="mdc-shapes__tools">
    <fieldset class="mdc-shapes__modes">
      <legend>{text['view']}</legend>
      <label><input id="mucca-sferica-affiancati" type="radio" name="mucca-sferica-vista" value="side-by-side" aria-controls="mucca-sferica-disegno" checked><span>{text['pair']}</span></label>
      <label><input id="mucca-sferica-sovrapposti" class="mdc-shapes__overlay" type="radio" name="mucca-sferica-vista" value="overlay" aria-controls="mucca-sferica-disegno"><span>{text['overlap']}</span></label>
    </fieldset>
  </div>
  <div class="mdc-shapes__plate">
    <svg id="mucca-sferica-disegno" class="mdc-shapes__svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 193" role="img" focusable="false" aria-labelledby="mucca-sferica-svg-titolo mucca-sferica-svg-desc" fill="none">
      <title id="mucca-sferica-svg-titolo">{text['svgtitle']}</title>
      <desc id="mucca-sferica-svg-desc">{text['description']}</desc>
      <defs>
        <path id="mucca-sferica-profilo" d="{shape}"/>
        <clipPath id="mucca-sferica-mantello"><use href="#mucca-sferica-profilo"/></clipPath>
      </defs>
      <g class="mdc-shapes__cow" transform="translate(166 88)">
        <g transform="translate(-{n(data['cx'])} -{n(data['cy'])})" stroke-linecap="round" stroke-linejoin="round">
          <use href="#mucca-sferica-profilo" class="mdc-shapes__coat" fill="#e6d9ba"/>
          <g clip-path="url(#mucca-sferica-mantello)">
            <g class="mdc-shapes__spots" fill="#6b7561">
              <path d="M77 37Q100 30 123 22C132 32 138 42 132 51C128 58 116 58 117 70C118 78 108 88 102 83C96 78 98 68 90 64C81 59 82 50 77 48Z"/>
              <path d="M154 24C173 35 193 32 210 24L230 25C222 34 211 37 210 47C209 58 194 59 186 63C174 70 159 66 160 56C162 45 152 43 150 36Z"/>
              <path d="M233 93C241 84 240 74 245 68C252 61 257 66 265 59L280 49L285 86L273 122L251 117C248 109 231 111 233 100Z"/>
              <path d="M127 124C131 116 130 106 137 101C145 94 146 84 158 85C168 84 169 91 179 93C190 95 194 109 198 119Z"/>
              <path d="M21 57L39 42Q46 35 58 37Q63 43 62 48Q57 54 53 62Q47 67 42 61Q33 58 28 66Z"/>
            </g>
            <g class="mdc-shapes__warm" fill="#caa78c">
              <path d="M6 74Q23 70 28 66Q32 65 34 69L38 78Q37 84 30 92L13 98Z"/>
              <path d="M189 108Q198 107 202 103Q210 99 219 102Q225 104 231 106Q225 112 225 119L220 130L194 130Z"/>
            </g>
            <g class="mdc-shapes__details" stroke="#484c39" stroke-width="1.7" fill="none">
              <path d="M65 45Q75 34 81 33M69 52Q64 56 63 64M39 80Q49 78 56 70M18 84Q23 87 30 83M32 68Q35 72 35 76"/>
              <path d="M83 106Q92 111 96 113M111 100Q112 106 114 113M198 110Q207 110 214 106M229 105Q230 110 225 115M243 100Q239 108 239 115"/>
              <path d="M21 74L24 72M82 157Q88 159 93 157M109 154L119 155M212 157Q218 159 222 157M256 157Q262 159 267 157"/>
            </g>
            <path class="mdc-shapes__eye" d="M47 54Q50 49 55 51Q54 56 49 56Z" fill="#263a30"/>
            <circle cx="52.1" cy="52.5" r=".8" fill="#f2e7cb"/>
          </g>
          <use href="#mucca-sferica-profilo" class="mdc-shapes__cow-edge" stroke="#5d5841" stroke-width="2.25"/>
        </g>
      </g>
      <path class="mdc-shapes__arrow" d="M316 88H350M344 83L350 88L344 93" stroke="#899a8d" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
      <g class="mdc-shapes__sphere" transform="translate(463 88)">
        <circle class="mdc-shapes__sphere-fill" r="{radius}" fill="#61b39c" fill-opacity=".12"/>
        <g class="mdc-shapes__mesh" transform="rotate(-13)" stroke="#5fa28e" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
{sphere_grid(data['radius'])}
        </g>
        <circle class="mdc-shapes__halo" r="{radius}" stroke="#18392e" stroke-width="5.8" stroke-dasharray="6 3.5" opacity="0"/>
        <circle class="mdc-shapes__sphere-edge" r="{radius}" stroke="#227861" stroke-width="2.4" stroke-dasharray="6 3.5"/>
      </g>
    </svg>
    <div class="mdc-shapes__key" aria-hidden="true"><span class="mdc-shapes__cow-key">{text['cow']}</span><span class="mdc-shapes__sphere-key">{text['sphere']}</span></div>
  </div>
  <figcaption id="mucca-sferica-caption"><strong id="mucca-sferica-titolo">{text['heading']}</strong> {caption}</figcaption>
</figure>
'''


if __name__ == '__main__':
    data = geometry(1e-8)
    finer = geometry(1e-9)
    if not all(isclose(value, finer[key], rel_tol=8e-7) for key, value in data.items()):
        raise ValueError('The geometry failed to converge to the displayed precision')
    if not isclose(4 * pi * finer['radius'] ** 3 / 3, finer['volume'], rel_tol=1e-12):
        raise ValueError('The two volumes must agree')
    # Both languages share the geometry and already contain the edited article.
    pending = {}
    for lang, suffix in [('it', ''), ('en', '.en')]:
        path = ARTICLE_DIR / (ARTICLE + suffix + '.html')
        body = path.read_text(encoding='utf-8')
        pattern = r'<figure id="mucca-sferica"[^>]*>.*?</figure>'
        rendered = figure(lang, finer).strip()
        updated, count = re.subn(pattern, lambda _: rendered, body, flags=re.DOTALL)
        if count != 1:
            raise ValueError(f'Expected one spherical-cow figure in {path.name}, found {count}')
        if body != updated:
            pending[path] = updated
    for path, body in pending.items():
        path.write_text(body, encoding='utf-8')
    for key, value in finer.items():
        print(f'{key}: {value:.6f}')
