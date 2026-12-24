"""Local Chromium and software WebGL tests with production CSP."""

from browser_support import (
    R,
    STUDIES,
    THEMES,
    setup,
    offline,
    launch,
    wait_until,
    fits,
    lazy_geometry,
    geometry_requests,
    live,
    decoded,
)
from playwright.sync_api import sync_playwright, expect
import json, os

OUT = R / 'reports'
P = R / 'anteprime'
P.mkdir(exist_ok=True)
OUT.mkdir(exist_ok=True)
checks = []
errors = []


def check(name, truth, details=None):
    checks.append({'name': name, 'pass': bool(truth), **({'details': details} if details is not None else {})})
    if not truth:
        print('FAIL', name, details, flush=True)


files = sorted(p.name for p in (R / 'dist').glob('*.html'))
with sync_playwright() as pw:
    browser = launch(pw, webgl=True)
    if os.getenv('MDC_SKIP_LAYOUT') == '1':
        print('Skipping layout by request')
    for width in [] if os.getenv('MDC_SKIP_LAYOUT') == '1' else [320, 390, 768, 1440]:
        print('layout', width, flush=True)
        for name in files:
            page = browser.new_page(viewport={'width': width, 'height': 900}, reduced_motion='reduce')
            errs, req = setup(page, name)
            decoded(page)
            check(f'{width}/{name}: H1', page.locator('main h1').count() == 1)
            check(f'{width}/{name}: no overflow', fits(page))
            check(
                f'{width}/{name}: all images decoded',
                page.locator('main img').evaluate_all('(xs)=>xs.every(i=>i.complete&&i.naturalWidth>0)'),
            )
            check(f'{width}/{name}: no premature 3D download', lazy_geometry(req))
            check(f'{width}/{name}: no JS/CSP errors', not errs, errs[:2])
            errors.extend(errs)
            if name == 'index.html':
                vals = page.locator('.terminal-model img').evaluate('e=>[e.naturalWidth,e.naturalHeight]')
                check(f'{width}: basalt render', vals == [1350, 780], vals)
                check(
                    f'{width}: direct entry',
                    page.locator('.door-link').count() == len(THEMES)
                    and page.locator('.door-link').first.is_visible()
                    and page.locator('dialog[open]').count() == 0,
                )
            if name == 'manifold.html':
                q = page.locator('.epigraph-card blockquote').all_text_contents()
                check(
                    f'{width}: full epigraphs',
                    len(q) == 3
                    and 'spiegazione immateriali' in q[1]
                    and 'anni più appassionati della sua vita' in q[2]
                    and '[...]' not in ''.join(q),
                )
            if width in [390, 1440] and name in [
                'index.html',
                'didattica.html',
                'ricerca.html',
                'geometrie.html',
                'cv.html',
                'blog.html',
                'articolo-colpire-i-nervi-del-sistema.html',
                'corso-quantum-post-quantum-computing-2026-2027.html',
            ]:
                stem = {
                    'index.html': 'home',
                    'geometrie.html': 'atlante',
                    'cv.html': 'profilo',
                    'corso-quantum-post-quantum-computing-2026-2027.html': 'quantum',
                    'articolo-colpire-i-nervi-del-sistema.html': 'articolo',
                }.get(name, name[:-5])
                suffix = 'mobile' if width == 390 else 'desktop'
                page.screenshot(path=str(P / f'{stem}-{suffix}.png'))
                if name == 'index.html':
                    page.screenshot(path=str(P / f'home-{suffix}-completa.png'), full_page=True)
                    page.locator('.doors').screenshot(path=str(P / f'temi-{suffix}.png'))
                    page.locator('.header-tools [data-reading]').click()
                    check(
                        f'{width}: light reading mode',
                        page.locator('body').evaluate('e=>e.classList.contains("reading-mode")'),
                    )
                    page.evaluate('scrollTo(0,0)')
                    page.screenshot(path=str(P / f'home-{suffix}-chiara.png'))
            page.close()
    (OUT / 'layout-checks.json').write_text(json.dumps(checks, ensure_ascii=False, indent=2))
    # Hover: load only after deliberate intent; follow pointer; stop outside.
    page = browser.new_page(viewport={'width': 1440, 'height': 1000})
    errs, req = setup(page, 'geometrie.html')
    # Julia uses deliberate hover. Other cards have automatic viewport previews.
    page.locator('[data-atlas-filter] [name=model]').fill('julia')
    expect(page.locator('.atlas-card:visible')).to_have_count(1)
    a = page.locator('[data-geometry-open="julia"]')
    a.hover()
    expect(a.locator('canvas')).to_be_visible(timeout=10000)
    check('hover: single active canvas', page.locator('canvas.geometry-canvas').count() == 1)
    check('hover: one renderer request', len(geometry_requests(req)) == 1)
    check('hover: one requested model', len([r for r in req if r.endswith('.bin')]) == 1)
    rect = a.bounding_box()
    before = page.evaluate('MDCGeometryDebug.viewer.angle.slice()')
    page.mouse.move(rect['x'] + rect['width'] * 0.80, rect['y'] + rect['height'] * 0.65)
    page.wait_for_timeout(500)
    check('hover: orientation follows pointer', page.evaluate('MDCGeometryDebug.viewer.angle') != before)
    page.mouse.move(10, 10)
    expect(a.locator('canvas')).to_have_count(0)
    check(
        'hover: scene detaches when pointer leaves',
        page.locator('canvas.geometry-canvas').count() == 0 and page.evaluate('MDCGeometryDebug.viewer.raf===0'),
    )
    # Modal with normal interaction.
    a.click()
    live(page)
    check('click: dialog opens', page.locator('#geometry-dialog').is_visible())
    check('click: single context reused', page.locator('canvas.geometry-canvas').count() == 1)
    n = page.evaluate('MDCGeometryDebug.viewer.angle[1]')
    page.locator('[data-geo-right]').click()
    check('rotate button changes actual camera', abs(page.evaluate('MDCGeometryDebug.viewer.angle[1]') - n) > 0.1)
    z = page.evaluate('MDCGeometryDebug.viewer.zoom')
    page.locator('[data-geo-in]').click()
    check('zoom button changes projection', page.evaluate('MDCGeometryDebug.viewer.zoom') > z)
    page.locator('[data-geo-reset]').click()
    check('reset restores zoom', page.evaluate('MDCGeometryDebug.viewer.zoom') == 1)
    stage = page.locator('#geometry-stage')
    stage.focus()
    a0 = page.evaluate('MDCGeometryDebug.viewer.angle[0]')
    page.keyboard.press('ArrowUp')
    check('keyboard rotates', page.evaluate('MDCGeometryDebug.viewer.angle[0]') < a0 - 0.1)
    page.locator('[data-geo-spin]').click()
    frames = page.evaluate('MDCGeometryDebug.viewer.frames')
    wait_until(page, f'MDCGeometryDebug.viewer.frames>{frames}')
    check('requested autoplay animates', page.evaluate('MDCGeometryDebug.viewer.frames') > frames)
    page.locator('[data-geo-spin]').click()
    page.wait_for_timeout(80)
    check('pause stops RAF', page.evaluate('MDCGeometryDebug.viewer.raf') == 0)
    check('modal displays formula', page.locator('#geometry-dialog [role=math]').count() == 1)
    page.screenshot(path=str(P / 'visualizzatore-grafo-desktop.png'))
    page.keyboard.press('Escape')
    expect(a).to_be_focused()
    check(
        'Escape closes dialog and restores focus',
        not page.locator('#geometry-dialog').is_visible() and a.evaluate('(e)=>e===document.activeElement'),
    )
    check('closed viewer has no active animation', page.evaluate('MDCGeometryDebug.viewer.raf===0'))
    errors.extend(errs)
    page.close()
    # Atlas: every binary actually decodes and draws. No copy of a static image counts as 3D.
    page = browser.new_page(viewport={'width': 1440, 'height': 1000}, reduced_motion='reduce')
    errs, req = setup(page, 'geometrie.html')
    ids = json.loads((R / 'public/geometry/manifest.json').read_text())
    for g in ids:
        page.locator(f'[data-geometry-open="{g["id"]}"]').click()
        live(page)
        page.wait_for_timeout(60)
        check(
            '3D draw: ' + g['id'],
            page.evaluate('MDCGeometryDebug.viewer.gl.getError()===0 && MDCGeometryDebug.viewer.model.ix.length>0'),
        )
        check('descriptive formula: ' + g['id'], page.locator('#geometry-dialog [role=math]').count() == 1)
        check('bounded cache: ' + g['id'], page.evaluate('MDCGeometryDebug.cacheSize') <= 5)
        if g['id'] in ['gyroid', 'bloch-sphere', 'julia']:
            page.screenshot(path=str(P / f'visualizzatore-{g["id"]}-desktop.png'))
        page.keyboard.press('Escape')
        expect(page.locator('#geometry-stage canvas')).to_have_count(0)
    check('atlas does not allocate multiple canvas contexts', page.locator('canvas.geometry-canvas').count() == 0)
    errors.extend(errs)
    page.close()
    # Reduced motion blocks hover startup, not user-driven exploration.
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
    errs, req = setup(page, 'geometrie.html')
    page.locator('[data-geometry-open="julia"]').hover()
    page.wait_for_timeout(500)
    check('reduced motion prevents hover download', lazy_geometry(req))
    page.locator('[data-geometry-open="gyroid"]').click()
    live(page)
    check(
        'reduced motion blocks autoplay',
        page.locator('[data-geo-spin]').is_disabled() and page.evaluate('!MDCGeometryDebug.viewer.auto'),
    )
    errors.extend(errs)
    page.close()
    # Touch + small dialog.
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    errs, req = setup(page, 'corso-quantum-post-quantum-computing-2026-2027.html')
    page.locator('[data-geometry-open="bloch-sphere"]').tap()
    live(page)
    check('touch tap opens real model', page.locator('#geometry-dialog').is_visible())
    check('mobile dialog stays inside viewport', fits(page))
    page.screenshot(path=str(P / 'visualizzatore-mobile.png'))
    st = page.locator('#geometry-stage')
    ang = page.evaluate('MDCGeometryDebug.viewer.angle.slice()')
    box = st.bounding_box()
    x = box['x'] + box['width'] * 0.45
    y = box['y'] + box['height'] * 0.45
    cdp = page.context.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y, 'id': 0}]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + 48, 'y': y + 22, 'id': 0}]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    check('mobile: real emulated touch drag changes camera', page.evaluate('MDCGeometryDebug.viewer.angle') != ang)
    page.locator('[data-geo-right]').click()
    check('mobile accessible camera controls', page.evaluate('MDCGeometryDebug.viewer.angle') != ang)
    errors.extend(errs)
    page.close()
    # WebGL unavailable: content and static image are retained.
    page = browser.new_page(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    errs, req = setup(page, 'geometrie.html')
    page.evaluate("HTMLCanvasElement.prototype.getContext=function(){return null}")
    page.locator('[data-geometry-open="gyroid"]').click()
    expect(page.locator('[data-geo-status]')).to_contain_text('non è disponibile')
    check('WebGL fallback preserves text', page.locator('#geometry-dialog .geometry-explanation').is_visible())
    check(
        'WebGL fallback preserves preview',
        page.locator('[data-geo-fallback]').evaluate('(e)=>e.complete&&e.naturalWidth>0'),
    )
    check('WebGL failure reported', 'non è disponibile' in page.locator('[data-geo-status]').inner_text())
    errors.extend(errs)
    page.close()
    # No JavaScript: content, formula details and normal links still exist.
    ctx = browser.new_context(java_script_enabled=False, viewport={'width': 390, 'height': 844})
    page = ctx.new_page()
    errs, req = setup(page, 'geometrie.html')
    check(
        'no JS: all mathematical descriptions present',
        page.locator('.atlas-card details [data-geometry-detail-source]').count() == 28
        and page.locator('.mesh-study > details').count() == STUDIES,
    )
    page.locator('.atlas-card details summary').first.click()
    check('no JS: details open natively', page.locator('.atlas-card details').first.get_attribute('open') is not None)
    ctx.close()
    # Offline monofile contains exact image and PDF bytes and an embedded scene fallback.
    page = browser.new_page(viewport={'width': 1440, 'height': 1000}, reduced_motion='reduce')
    offline(page)
    page.locator('#primary-nav a[href="geometrie.html"]').click()
    page.locator('[data-view="geometrie.html"] [data-geometry-open="gyroid"]').click()
    live(page)
    check(
        'offline preview has working 3D without a server',
        page.locator('canvas.geometry-canvas').count() == 1
        and page.locator('#geometry-dialog [role=math]').count() == 1,
    )
    page.keyboard.press('Escape')
    page.evaluate('location.hash="/geometrie.html"')
    page.wait_for_timeout(100)
    check('offline atlas navigation', page.locator('[data-view="geometrie.html"]').is_visible())
    page.close()
    browser.close()
check('no runtime errors in normal paths', not errors, errors[:8])
report = {
    'version': json.loads((R / 'content/site.json').read_text())['version'],
    'method': 'Chromium, SwiftShader WebGL, virtual subdirectory origin and intercepted package resources. Unmodified production CSP, not a deployment or mobile-device GPU certification.',
    'passed': sum(c['pass'] for c in checks),
    'failed': sum(not c['pass'] for c in checks),
    'checks': checks,
}
(OUT / 'browser-checks.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({k: v for k, v in report.items() if k != 'checks'}, indent=2))
raise SystemExit(bool(report['failed']))
