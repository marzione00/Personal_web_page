"""Render catalogue posters with the site's WebGL viewer (Playwright and Pillow).

Run after regenerating a scene. Julia is a planar scalar field and keeps its
own analytical image. All other posters use the same camera and linework as
the first frame of the interactive viewer.
"""

import base64
import hashlib
import io
import json
import os
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root / 'public/geometry'
registry = json.loads((out / 'manifest.json').read_text())
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get('CHROMIUM_BIN') or None,
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    )
    page = browser.new_page(viewport={'width': 800, 'height': 640})
    page.set_content('<style>body{margin:0}canvas{display:block;width:100%;height:100%}</style><div id="stage"></div>')
    page.add_script_tag(path=str(root / 'public/assets/geometry-viewer.js'))
    page.evaluate("window.view = new MDCGeometry.Viewer(); view.attach(document.querySelector('#stage'))")
    for item in registry:
        if item['id'] == 'julia':
            continue
        payload = base64.b64encode((out / item['scene']).read_bytes()).decode()
        w, h = item['width'], item['height']
        png = page.evaluate(
            """([id, w, h, encoded]) => {
            const stage = document.querySelector('#stage');
            stage.style.width = w + 'px'; stage.style.height = h + 'px';
            view.load(Uint8Array.from(atob(encoded), c=>c.charCodeAt(0)).buffer, id);
            view.setMode('glow');
            return view.canvas.toDataURL('image/png').split(',')[1];
        }""",
            [item['id'], w, h, payload],
        )
        target = out / item['file']
        image = Image.open(io.BytesIO(base64.b64decode(png)))
        image.save(target, 'WEBP', quality=79, alpha_quality=78, method=6)
        image_data = target.read_bytes()
        item.update(bytes=len(image_data), sha256=hashlib.sha256(image_data).hexdigest())
        for preset in item.get('views', []):
            if preset.get('file') == item['file']:
                preset.update({k: item[k] for k in ('width', 'height', 'bytes', 'sha256')})
    browser.close()
(out / 'manifest.json').write_text(json.dumps(registry, ensure_ascii=False, indent=2) + '\n')
