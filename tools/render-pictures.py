"""Every still picture of the solids of the site. Requires Pillow (tools/requirements-geometry.txt).

Run from the project folder: python3 tools/render-pictures.py
The drawings come from scripts/picture-renders.mjs, the same code the pages use in the browser. The covers of the six
themes are cut from the pictures of the objects. The Julia set is a plane figure and keeps the size in its manifest."""

import hashlib
import json
import math
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public'
IMAGES = PUBLIC / 'media/images'
digest = lambda file: hashlib.sha256(file.read_bytes()).hexdigest()


def save(image, target, size=None):
    target.parent.mkdir(parents=True, exist_ok=True)
    if size:
        image = image.resize(size, Image.Resampling.LANCZOS)
    image.convert('RGB').save(target, 'WEBP', quality=90, method=6)


def julia(target, width, height):
    """The iteration count of z² + c, from the dark of the page to the green of the solids and to the amber."""
    scale, stops = 2, ((20, 18, 14), (70, 170, 96), (242, 182, 72))
    image = Image.new('RGB', (width * scale, height * scale))
    points = image.load()
    for j in range(image.height):
        for i in range(image.width):
            x, y = (i / image.width - 0.5) * 3.3, (j / image.height - 0.5) * 3.3 * height / width
            level = 0.09
            for n in range(180):
                x, y = x * x - y * y - 0.74543, 2 * x * y + 0.11301
                if x * x + y * y > 100:
                    count = n + 1 - math.log2(math.log2(math.hypot(x, y)))
                    level = min(1, count / 25) * (0.24 + 0.76 * (0.5 + 0.5 * math.cos(count * 0.53)))
                    break
            low, high, t = (*stops[:2], level / 0.6) if level < 0.6 else (*stops[1:], (level - 0.6) / 0.4)
            points[i, j] = tuple(round(a + (b - a) * t) for a, b in zip(low, high))
    save(image, target, (width, height))


with tempfile.TemporaryDirectory() as folder:
    subprocess.run(['node', str(ROOT / 'scripts/picture-renders.mjs'), folder], check=True)
    files = {}
    for source in sorted(Path(folder).rglob('*.png')):
        target = (PUBLIC / source.relative_to(folder)).with_suffix('.webp')
        image = Image.open(source)
        save(image, target, (image.width // 2, image.height // 2))
        files[str(target.relative_to(PUBLIC))] = target
    wanted = {target.name for name, target in files.items() if '/oggetti/' in name}
    for old in (IMAGES / 'oggetti').glob('*.webp'):
        if old.name not in wanted:
            old.unlink()
    fingerprint = (Path(folder) / 'fingerprint').read_text()

registry = PUBLIC / 'geometry/manifest.json'
items = json.loads(registry.read_text())
for item in items:
    target = PUBLIC / 'geometry' / item['file']
    if item['id'] == 'julia':
        julia(target, item['width'], item['height'])
    item.update(bytes=target.stat().st_size, sha256=digest(target))
    for preset in item.get('views', []):
        if preset.get('file') == item['file']:
            preset.update({k: item[k] for k in ('width', 'height', 'bytes', 'sha256')})
registry.write_text(json.dumps(items, ensure_ascii=False, indent=2) + '\n')

with Image.open(IMAGES / 'rendered/schwarzite-pori.webp') as image:
    save(image, IMAGES / 'rendered/schwarzite-pori-480.webp', (480, 289))
for theme in json.loads((ROOT / 'content/themes.json').read_text(encoding='utf-8'))['themes']:
    with Image.open(IMAGES / 'oggetti' / (theme['cover'] + '.webp')) as image:
        save(image, IMAGES / 'temi' / (theme['id'] + '.webp'), (640, 427))

record = {'generators': fingerprint, 'files': {name: digest(target) for name, target in files.items()}}
(ROOT / 'src/objects/pictures.build.json').write_text(json.dumps(record, indent=1) + '\n', encoding='utf8')
print(len(files), 'immagini,', sum(target.stat().st_size for target in files.values()) // 1000, 'kB')
