"""Pictures of the theme objects for the atlas. Requires Pillow (tools/requirements-geometry.txt).

Run from the project folder: python3 tools/render-object-posters.py
The drawings come from scripts/object-renders.mjs, the same code the page uses in the browser."""

import hashlib, json, subprocess, tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/media/images/oggetti'
OUT.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as folder:
    subprocess.run(['node', str(ROOT / 'scripts/object-renders.mjs'), folder], check=True)
    sources = sorted(Path(folder).glob('*.png'))
    for old in OUT.glob('*.webp'):
        old.unlink()
    files = {}
    for source in sources:
        target = OUT / (source.stem + '.webp')
        Image.open(source).convert('RGB').save(target, 'WEBP', quality=92, method=6)
        files[target.name] = hashlib.sha256(target.read_bytes()).hexdigest()
    record = {'generators': (Path(folder) / 'fingerprint').read_text(), 'files': files}
(ROOT / 'src/objects/posters.build.json').write_text(json.dumps(record, indent=1) + '\n', encoding='utf8')
print(len(files), 'immagini,', sum((OUT / name).stat().st_size for name in files) // 1000, 'kB')
