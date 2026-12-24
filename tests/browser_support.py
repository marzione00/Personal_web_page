"""Common helpers for Playwright checks. Serve only local files, with the original CSP."""

import json
import os
from pathlib import Path
from time import monotonic, sleep
from urllib.parse import unquote, urlsplit
from playwright.sync_api import expect

R = Path(__file__).resolve().parents[1]
# The atlas and the home follow content/themes.json: these totals grow with it.
THEMES = json.loads((R / 'content/themes.json').read_text(encoding='utf-8'))['themes']
OBJECTS = sum(len(theme['objects']) for theme in THEMES)
STUDIES = 13 + OBJECTS
MODULES = len(json.loads((R / 'content/study-guide.json').read_text(encoding='utf-8'))['modules'])
ORIGIN = 'https://mdc.test/Personal_web_page/'


def launch(pw, webgl=False):
    args = ['--disable-dev-shm-usage']
    if webgl:
        args += [
            '--use-angle=swiftshader',
            '--use-gl=angle',
            '--enable-unsafe-swiftshader',
            '--enable-webgl',
            '--ignore-gpu-blocklist',
            '--disable-accelerated-2d-canvas',
        ]
    return pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN'), args=args)


def setup(page, name='index.html', *, dist=R / 'dist', mode='normal', console=True):
    errors, requests = [], []
    dist = dist.resolve()

    def route_local(route):
        url = route.request.url
        requests.append(url)
        if not url.startswith(ORIGIN):
            route.abort()
            return
        path = (dist / unquote(urlsplit(url[len(ORIGIN) :]).path)).resolve()
        if not path.is_relative_to(dist) or not path.is_file():
            route.fulfill(status=404, body='Missing fixture')
        elif path.suffix == '.bin' and mode != 'normal':
            data = path.read_bytes()
            if mode == 'tamper':
                data = data[:-1] + bytes([data[-1] ^ 1])
            elif mode == 'oversize':
                data = b'X' * 300001
            else:
                raise ValueError(mode)
            route.fulfill(body=data, content_type='application/octet-stream')
        else:
            route.fulfill(path=path)

    page.route('**/*', route_local)
    page.on('pageerror', lambda e: errors.append(str(e)))
    if console:
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    if name:
        load(page, name)
    return errors, requests


def load(page, name):
    response = page.goto(ORIGIN + name)
    assert response and response.ok, name


def offline(page, english=False):
    file = R / ('Topological_Manifolds_preview_EN.html' if english else 'Topological_Manifolds_anteprima.html')
    assert file.is_file(), 'Run npm run preview:build before testing the offline edition'
    page.goto(file.as_uri())


def wait_until(page, expression, timeout=10):
    # Playwright's page-side wait_for_function uses eval, disabled by the production CSP.
    deadline = monotonic() + timeout
    while not page.evaluate(expression):
        if monotonic() >= deadline:
            raise AssertionError(f'{page.url} timed out waiting for {expression}')
        sleep(0.05)


def live(page):
    expect(page.locator('#geometry-stage.is-live canvas')).to_be_visible(timeout=12000)
    wait_until(page, 'Boolean(window.MDCGeometryDebug?.viewer?.model?.ix?.length)')


def decoded(page):
    page.evaluate("""async () => {
        await Promise.all([...document.querySelectorAll('main img[src]')].map(async image => {
            image.loading = 'eager';
            try { await image.decode(); } catch {}
        }));
    }""")


def geometry_requests(requests):
    return [u for u in requests if '/geometry-viewer-' in u and u.endswith('.js')]


def lazy_geometry(requests):
    return not geometry_requests(requests) and not any(u.endswith('.bin') for u in requests)


def fits(page):
    # The root can hide horizontal overflow. Inspect interactive overlays too.
    return page.evaluate("""() => {
        const width = document.documentElement.clientWidth;
        return document.documentElement.scrollWidth <= width &&
            [...document.querySelectorAll('body, main, dialog[open]')].every(node => {
                const r = node.getBoundingClientRect();
                return r.left >= -1 && r.right <= width + 1 && node.scrollWidth <= node.clientWidth + 1;
            });
    }""")
