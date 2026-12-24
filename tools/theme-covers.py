"""Covers of the six themes, cut from the pictures of the objects. Requires Pillow (tools/requirements-geometry.txt).

Run it after tools/render-object-posters.py, from the project folder."""
from pathlib import Path
from PIL import Image

images = Path(__file__).resolve().parents[1] / 'public/media/images'
covers = {'spazio': 'roche', 'sistemi': 'pipeline', 'informazione': 'demone', 'quanti': 'hopf', 'terra': 'daisyworld', 'corpo': 'conca'}
(images / 'temi').mkdir(exist_ok=True)
for theme, name in covers.items():
    picture = Image.open(images / 'oggetti' / (name + '.webp')).convert('RGB').resize((640, 427), Image.LANCZOS)
    picture.save(images / 'temi' / (theme + '.webp'), quality=90, method=6)
print(len(covers), 'copertine')
