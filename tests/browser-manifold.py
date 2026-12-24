"""Standalone Playwright checks for locally generated site assets."""

import json
from playwright.sync_api import sync_playwright, expect
from browser_support import R, setup, offline, launch, fits, decoded

for directory in ['reports', 'anteprime']:
    (R / directory).mkdir(exist_ok=True)
checks = []


def check(name, ok, detail=None):
    checks.append({'name': name, 'passed': bool(ok), **({'detail': detail} if detail is not None else {})})
    print(('PASS ' if ok else 'FAIL ') + name, detail if detail and not ok else '', flush=True)


P = R / 'anteprime'
OUT = R / 'reports'
with sync_playwright() as pw:
    b = launch(pw)
    for lang in ['it', 'en']:
        pre = 'en/' if lang == 'en' else ''
        page = b.new_page(viewport={'width': 1440, 'height': 1000})
        errors, req = setup(page, pre + 'index.html')
        page.wait_for_timeout(400)
        check(lang + ': brand', page.locator('.header .brand-word').first.text_content() == 'Topological Manifolds')
        page.locator('[data-effects-open]').click()
        check(lang + ': UI effects remain muted by default', not page.evaluate('MDCSound.enabled'))
        slider = page.locator('[data-sound-volume]')
        slider.press('Home')
        slider.press('ArrowRight')
        check(lang + ': adjustable volume', page.evaluate('MDCSound.volume===0.01'))
        check(
            lang + ': no background player',
            page.locator('audio, [data-track-controls], [data-music-play]').count() == 0,
        )
        check(lang + ': no media requests', not any('/audio/' in u or '.mp3' in u for u in req))
        page.screenshot(path=str(P / f'preferences-{lang}.png'))
        page.keyboard.press('Escape')
        expect(page.locator('[data-effects-open]')).to_be_focused()
        check(
            lang + ': preferences restores focus',
            page.locator('[data-effects-open]').evaluate('e=>e===document.activeElement'),
        )
        check(lang + ': runtime and CSP', not errors, errors)
        page.close()
    # Direction and visual boundaries under normal motion.
    p = b.new_page(viewport={'width': 2400, 'height': 1200})
    errors, req = setup(p)
    p.wait_for_timeout(450)
    before = p.evaluate('MDCMatrixDebug.streams')
    p.wait_for_timeout(500)
    after = p.evaluate('MDCMatrixDebug.streams')
    period = p.evaluate('MDCMatrixDebug.texturePeriod')
    deltas = [(bb['y'] - aa['y']) % period for aa, bb in zip(before, after)]
    check('all rain columns move downward', len(deltas) > 90 and all(0 < d < period / 2 for d in deltas), deltas[:5])
    check(
        'rain visible on both sides',
        p.evaluate('MDCMatrixDebug.regions.some(r=>r.x===0 && r.w===document.documentElement.clientWidth)'),
    )
    p.wait_for_timeout(3300)
    p.screenshot(path=str(P / 'home-manifold-wide.png'))
    p.locator('[data-reading]').click()
    p.wait_for_timeout(160)
    p.screenshot(path=str(P / 'home-manifold-light.png'))
    p.close()
    # Public editorial pages in each language and responsive view.
    for lang in ['it', 'en']:
        for width in [390, 1440]:
            for name in ['manifold.html', 'licenza.html']:
                p = b.new_page(viewport={'width': width, 'height': 1000}, reduced_motion='reduce')
                err, req = setup(p, ('en/' if lang == 'en' else '') + name)
                decoded(p)
                check(
                    f'{lang}/{width}/{name}: readable', p.locator('main h1').count() == 1 and fits(p) and not err, err
                )
                check(f'{lang}/{width}/{name}: no download of music', not any('.mp3' in u for u in req))
                p.screenshot(path=str(P / f'{name[:-5]}-{lang}-{width}.png'), full_page=True)
                if name == 'manifold.html' and width == 1440:
                    p.locator('.manifold-examples').screenshot(path=str(P / f'manifold-examples-{lang}.png'))
                p.close()
    # The offline viewer keeps the selected preferences and page across routes.
    p = b.new_page(viewport={'width': 1440, 'height': 950})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    offline(p)
    p.locator('[data-effects-open]').click()
    p.locator('[data-sound-volume]').press('Home')
    p.keyboard.press('Escape')
    p.locator('#primary-nav a[href="ricerca.html"]').click()
    expect(p.locator('[data-view="ricerca.html"]')).to_be_visible()
    check(
        'offline brand and page transition',
        p.locator('.header .brand-word').first.text_content() == 'Topological Manifolds'
        and p.url.endswith('#/ricerca.html'),
    )
    check('offline preferences persist', p.evaluate('MDCSound.volume===0'))
    check(
        'offline no embedded player',
        p.evaluate("!('ManifoldEmbeddedMusic' in window) && !document.querySelector('audio, [data-music-play]')"),
    )
    check(
        'offline bilingual link keeps page',
        p.locator('[data-language="en"]').get_attribute('href')
        == 'Topological_Manifolds_preview_EN.html#/ricerca.html',
    )
    check('offline runtime', not errors, errors)
    p.close()
    b.close()
report = {
    'version': json.loads((R / 'content/site.json').read_text())['version'],
    'passed': sum(c['passed'] for c in checks),
    'failed': sum(not c['passed'] for c in checks),
    'checks': checks,
    'method': 'Chromium virtual-origin fixture and offline preview. Verified interface preferences, navigation and absence of embedded playback.',
}
(OUT / 'browser-manifold.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))
print({k: v for k, v in report.items() if k != 'checks'}, flush=True)
raise SystemExit(bool(report['failed']))
