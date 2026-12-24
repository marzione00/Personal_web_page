"""Covers of the six themes, cut from the pictures of the objects. Requires Pillow (tools/requirements-geometry.txt).

Run it after tools/render-object-posters.py, from the project folder."""

import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
images = root / 'public/media/images'
themes = json.loads((root / 'content/themes.json').read_text(encoding='utf-8'))['themes']
covers = {theme['id']: theme['cover'] for theme in themes}
(images / 'temi').mkdir(exist_ok=True)
for theme, name in covers.items():
    picture = Image.open(images / 'oggetti' / (name + '.webp')).convert('RGB').resize((640, 427), Image.LANCZOS)
    picture.save(images / 'temi' / (theme + '.webp'), quality=90, method=6)
print(len(covers), 'copertine')
