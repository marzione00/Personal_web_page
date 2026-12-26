"""Standalone Playwright checks for locally generated site assets."""

import json, os
from playwright.sync_api import sync_playwright, expect
from browser_support import R, THEMES, setup, offline, launch, wait_until, fits, lazy_geometry, decoded

for directory in ['reports', 'anteprime']:
    (R / directory).mkdir(exist_ok=True)
checks = []


def check(name, ok, detail=None):
    checks.append(dict(name=name, passed=bool(ok), **({'detail': detail} if detail is not None else {})))
    if not ok:
        print('FAIL', name, detail, flush=True)


P = R / 'anteprime'
OUT = R / 'reports'
with sync_playwright() as pw:
    b = launch(pw)
    files = sorted(str(p.relative_to(R / 'dist')) for p in (R / 'dist').rglob('*.html'))
    for width in json.loads(os.getenv('MDC_AMBIENT_WIDTHS', '[320,390,1024,1440]')):
        print('layout', width, flush=True)
        for name in files:
            page = b.new_page(viewport={'width': width, 'height': 900}, reduced_motion='reduce')
            errors, req = setup(page, name)
            decoded(page)
            check(f'{width}/{name}: H1', page.locator('main h1').count() == 1)
            check(f'{width}/{name}: no overflow', fits(page))
            check(
                f'{width}/{name}: images',
                page.locator('main img').evaluate_all('(is)=>is.every(i=>i.complete&&i.naturalWidth>0)'),
            )
            check(f'{width}/{name}: settings', page.locator('[data-effects-open]').count() == 1)
            check(f'{width}/{name}: lazy 3D', lazy_geometry(req))
            check(f'{width}/{name}: runtime', not errors, errors[:3])
            check(f'{width}/{name}: reduced motion', page.evaluate('!MDCMatrixDebug.active'))
            if name in ['index.html', 'en/index.html'] and width in [390, 1440]:
                page.screenshot(path=str(P / f'home-{name.startswith("en/") and "en" or "it"}-{width}.png'))
            page.close()
        (OUT / f'layout-ambient-{width}.json').write_text(json.dumps(checks, ensure_ascii=False, indent=2))
    print('wide matrix', flush=True)
    page = b.new_page(viewport={'width': 2160, 'height': 1080})
    errors, req = setup(page)
    page.wait_for_timeout(4700)
    regions = page.evaluate('MDCMatrixDebug.regions')
    check('full viewport', len(regions) == 1 and regions[0]['x'] == 0 and regions[0]['w'] == 2160, regions)
    check('three depth layers', page.evaluate('MDCMatrixDebug.layers===3 && MDCMatrixDebug.columns>95'))
    check(
        'light cascade by default',
        page.evaluate("MDCMatrixDebug.intensity==='low' && MDCMatrixDebug.formulaIds.length===0"),
    )
    painted = page.evaluate(
        """()=>{const c=document.querySelector('.matrix-ambient'),d=c.width/innerWidth;const p=c.getContext('2d').getImageData(Math.floor(innerWidth*.35*d),100,Math.floor(innerWidth*.3*d),Math.floor(c.height-200)).data;let n=0;for(let k=3;k<p.length;k+=4)if(p[k])n++;return n}"""
    )
    check('center contains the scientific cascade', painted > 1000, painted)
    check(
        'ambient is noninteractive',
        page.locator('.matrix-ambient').evaluate('e=>getComputedStyle(e).pointerEvents') == 'none',
    )
    check('header remains sticky', page.locator('.header').evaluate('e=>getComputedStyle(e).position') == 'sticky')
    page.screenshot(path=str(P / 'home-wide-dark.png'))
    page.evaluate('scrollTo(0,1400)')
    page.wait_for_timeout(300)
    page.screenshot(path=str(P / 'matrix-scrolled.png'))
    check('scrolled rain', page.evaluate('MDCMatrixDebug.active'))
    page.evaluate('scrollTo(0,0)')
    lit = "getComputedStyle(document.querySelector('main h1')).backgroundImage != 'none'"
    check('the lamp passes on the ivory title', page.evaluate(lit))
    page.locator('[data-reading]').click()
    page.wait_for_timeout(300)
    check('the dark title on paper keeps its full ink', not page.evaluate(lit))
    page.screenshot(path=str(P / 'home-wide-light.png'))
    page.locator('[data-effects-open]').click()
    page.wait_for_timeout(100)
    check('dialog pauses rain', page.evaluate('!MDCMatrixDebug.active'))
    page.locator('[data-effects-ambient]').select_option('static')
    page.keyboard.press('Escape')
    page.wait_for_timeout(100)
    f = page.evaluate('MDCMatrixDebug.frames')
    page.wait_for_timeout(150)
    check('static has no frame loop', page.evaluate('MDCMatrixDebug.frames') == f)
    page.locator('[data-effects-open]').click()
    page.locator('[data-effects-ambient]').select_option('off')
    page.keyboard.press('Escape')
    check('off hides canvas', page.locator('.matrix-ambient').is_hidden())
    page.locator('[data-effects-open]').click()
    page.locator('[data-effects-preset]').select_option('cinema')
    page.keyboard.press('Escape')
    wait_until(page, 'MDCMatrixDebug.formulaIds.length>=1', timeout=30)
    check(
        'cinema preset',
        page.evaluate("MDCMatrixDebug.intensity==='cinema' && MDCEffects.transitions && MDCEffects.formulas"),
    )
    check(
        'formulas fit without truncation',
        page.evaluate('MDCMatrixDebug.formulaBoxes.every(f=>f.x>=0&&f.x+f.w<=innerWidth)'),
    )
    page.locator('[data-effects-open]').click()
    page.locator('[data-effects-formulas]').uncheck()
    page.keyboard.press('Escape')
    page.wait_for_timeout(100)
    check('formula opt-out', page.evaluate('MDCMatrixDebug.formulaIds.length===0'))
    page.locator('[data-effects-open]').click()
    page.screenshot(path=str(P / 'preferences.png'))
    page.locator('[data-formulas-open]').click()
    check('120 accessible formula entries', page.locator('[data-formula-record]').count() == 120)
    page.locator('[data-formula-family]').select_option('quantum')
    check('subject filter', page.locator('[data-formula-record]:visible').count() == 10)
    page.screenshot(path=str(P / 'formulas-catalog.png'))
    page.keyboard.press('Escape')
    expect(page.locator('[data-effects-open]')).to_be_focused()
    check('focus restoration', page.locator('[data-effects-open]').evaluate('e=>e===document.activeElement'))
    page.evaluate(
        "Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))"
    )
    check('visibility hides loop', page.evaluate('!MDCMatrixDebug.active'))
    page.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
    check('visibility restores loop', page.evaluate('MDCMatrixDebug.active'))
    page.set_viewport_size({'width': 3840, 'height': 2160})
    page.wait_for_timeout(350)
    check('raster memory budget', page.locator('.matrix-ambient').evaluate('e=>e.width*e.height') < 6010000)
    page.set_viewport_size({'width': 390, 'height': 844})
    page.wait_for_timeout(350)
    check(
        'mobile full-screen animated cascade',
        page.locator('.matrix-ambient').is_visible()
        and page.evaluate(
            'MDCMatrixDebug.active && MDCMatrixDebug.regions.length===1 && MDCMatrixDebug.regions[0].w===390'
        ),
    )
    check('wide runtime', not errors, errors)
    page.close()
    print('audio', flush=True)
    for lang in ['it', 'en']:
        page = b.new_page(viewport={'width': 1440, 'height': 950})
        errors, req = setup(page, ('en/' if lang == 'en' else '') + 'index.html')
        page.wait_for_timeout(150)
        check(
            lang + ' audio default muted', not page.evaluate('MDCSound.enabled') and not page.evaluate('MDCSound.ready')
        )
        page.locator('[data-sound-toggle]').click()
        wait_until(page, 'MDCSound.ready', timeout=5)
        check(lang + ' audio gesture activation', page.evaluate('MDCSound.enabled&&MDCSound.ready'))
        # Motion over plain background stays silent. Intentional hover and clicks are independent.
        for y in range(220, 430, 10):
            page.mouse.move(1, y)
        check(
            lang + ' movement alone is silent', page.evaluate('MDCSound.counts.hover===0 && MDCSound.counts.link===0')
        )
        page.locator('#primary-nav a[href="ricerca.html"]').hover()
        wait_until(page, 'MDCSound.counts.hover>0')
        page.locator('[data-reading]').click()
        check(lang + ' click voice', page.evaluate('MDCSound.counts.link') > 0)
        for i in range(30):
            page.mouse.move(400 + i * 9, 350)
        check(lang + ' bounded voices', page.evaluate('MDCSound.activeVoices<=3'))
        # The reader scrolls: a soft note where a section begins, none when the page moves by itself.
        page.evaluate('scrollTo({top: 900, behavior: "instant"})')
        page.wait_for_timeout(1700)
        page.evaluate('scrollTo({top: document.body.scrollHeight, behavior: "instant"})')
        page.wait_for_timeout(400)
        check(lang + ' scripted scrolling is silent', page.evaluate('MDCSound.counts.section') == 0)
        page.mouse.move(700, 500)
        for _ in range(12):
            page.mouse.wheel(0, -500)
            page.wait_for_timeout(170)
        notes = page.evaluate('MDCSound.counts.section')
        check(lang + ' sections are heard while scrolling', 0 < notes <= 5, notes)
        page.locator('[data-effects-open]').click()
        menu = page.locator('[data-effects-intensity]')
        for key, kind in [
            ('Space', 'open'),
            ('Escape', 'close'),
            ('Space', 'open'),
            ('ArrowDown', None),
            ('Enter', 'choose'),
        ]:
            menu.focus() if kind == 'open' else None
            was = page.evaluate('MDCSound.counts')
            page.keyboard.press(key)
            page.wait_for_timeout(420)
            now = page.evaluate('MDCSound.counts')
            if kind:
                check(f'{lang} drop-down {kind}', now[kind] == was[kind] + 1, (was, now))
        page.locator('[data-effects-close]').click()
        page.wait_for_timeout(400)
        page.locator('[data-sound-toggle]').click()
        before = page.evaluate('MDCSound.counts')
        page.mouse.move(100, 100)
        page.wait_for_timeout(300)
        check(
            lang + ' mute stops events',
            page.evaluate('MDCSound.counts') == before and not page.evaluate('MDCSound.enabled'),
        )
        page.locator('[data-effects-open]').click()
        check(
            lang + ' localised settings',
            page.locator('#effects-title').inner_text()
            == ('Interface preferences' if lang == 'en' else 'Preferenze dell’interfaccia'),
        )
        page.locator('[data-formulas-open]').click()
        check(
            lang + ' localised formula',
            page.locator('[data-formula-record]').first.locator('h3').inner_text()
            == ('Newton’s second law' if lang == 'en' else 'Seconda legge di Newton'),
        )
        page.keyboard.press('Escape')
        check(lang + ' audio runtime', not errors, errors)
        page.close()
    print('offline transitions', flush=True)
    page = b.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    offline(page)
    initial = page.evaluate('MDCOpening.stats.arrivals')
    page.locator('[data-sound-toggle]').click()
    page.wait_for_timeout(140)
    page.locator('#primary-nav a[href="ricerca.html"]').click()
    expect(page.locator('[data-view="ricerca.html"]')).to_be_visible()
    check('offline navigation has its own sound', page.evaluate('MDCSound.counts.page + MDCSound.counts.drawing') == 1)
    check('offline runs one transition', page.evaluate('MDCOpening.stats.arrivals') == initial + 1)
    check('offline research visible', page.locator('[data-view="ricerca.html"]').is_visible())
    page.locator('[data-effects-open]').click()
    page.locator('[data-effects-transitions]').uncheck()
    page.keyboard.press('Escape')
    n = page.evaluate('MDCOpening.stats.arrivals')
    page.locator('#primary-nav a[href="blog.html"]').click()
    expect(page.locator('[data-view="blog.html"]')).to_be_visible()
    check(
        'transitions can be disabled',
        page.evaluate('MDCOpening.stats.arrivals') == n and page.locator('[data-view="blog.html"]').is_visible(),
    )
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_timeout(150)
    check('reduced motion disables both', page.evaluate('!MDCEffects.transitions&&!MDCMatrixDebug.active'))
    check('offline runtime', not errors, errors)
    page.close()
    ctx = b.new_context(java_script_enabled=False, viewport={'width': 390, 'height': 844})
    page = ctx.new_page()
    errors, req = setup(page)
    menu = json.loads((R / 'content/themes.json').read_text())['themes']
    modules = sum(len(theme['labs']) + len(theme.get('more', [])) for theme in menu)
    check('no-JS navigation preserved', page.locator('#primary-nav a').count() == 5 + len(THEMES) + modules)
    check('no-JS hides unused controls', page.locator('[data-effects-open]').is_hidden())
    ctx.close()
    b.close()
report = {
    'version': json.loads((R / 'package.json').read_text())['version'],
    'passed': sum(x['passed'] for x in checks),
    'failed': sum(not x['passed'] for x in checks),
    'checks': checks,
    'method': 'Chromium with local routes, Web Audio and offline transitions.',
}
(OUT / 'browser-ambient.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print({k: v for k, v in report.items() if k != 'checks'})
raise SystemExit(bool(report['failed']))
