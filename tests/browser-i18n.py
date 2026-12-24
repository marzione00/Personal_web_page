"""Bilingual checks using real localStorage and the site's production CSP."""

from browser_support import R, setup, offline, launch, fits, lazy_geometry, geometry_requests, live, decoded
from playwright.sync_api import sync_playwright, expect
import os, re, json

O = R / 'reports'
P = R / 'anteprime'
O.mkdir(exist_ok=True)
P.mkdir(exist_ok=True)
checks = []
checkpoint = O / 'i18n-layout-progress.json'
if os.getenv('RESUME') == '1' and checkpoint.exists():
    checks = json.loads(checkpoint.read_text())
completed = {x['name'] for x in checks}


def check(name, truth, detail=None):
    checks.append({'name': name, 'pass': bool(truth), 'detail': detail})
    if not truth:
        print('FAIL', name, detail, flush=True)


files = sorted(f.relative_to(R / 'dist').as_posix() for f in (R / 'dist').rglob('*.html'))
with sync_playwright() as pw:
    b = launch(pw, webgl=True)
    for width in [320, 390, 768, 1440]:
        print('Layout', width, flush=True)
        for name in files:
            if f'{width}/{name} errors' in completed:
                continue
            p = b.new_page(viewport={'width': width, 'height': 900}, reduced_motion='reduce')
            err, req = setup(p, name)
            decoded(p)
            lang = 'en' if name.startswith('en/') else 'it'
            key = f'{width}/{name}'
            check(key + ' language', p.locator('html').get_attribute('lang') == lang)
            check(key + ' H1', p.locator('main h1').count() == 1)
            check(key + ' overflow', fits(p))
            check(
                key + ' images', p.locator('main img').evaluate_all('(xs)=>xs.every(i=>i.complete&&i.naturalWidth>0)')
            )
            check(key + ' lazy 3D', lazy_geometry(req))
            check(
                key + ' controls',
                p.locator('.language-switch').is_visible() and p.locator('.header-tools [data-reading]').is_visible(),
            )
            check(key + ' errors', not err, err[:2])
            if name.endswith('index.html'):
                source = R / 'content/markdown' / ('en' if lang == 'en' else '') / 'homepage.md'
                role = source.read_text().split('## soprattitolo', 1)[1].split('##', 1)[0].strip()
                roles = p.locator('.terminal-welcome a')
                check(key + ' localised terminal', roles.all_text_contents() == [s.strip() for s in role.split('·')])
                check(
                    key + ' profile links fit',
                    roles.evaluate_all('''links=>links.every(a=>{
      const r=a.getBoundingClientRect(), box=a.parentElement.getBoundingClientRect()
      return r.left>=box.left-1 && r.right<=box.right+1 && r.height>=44
    })'''),
                )
                check(
                    key + ' basalt render',
                    p.locator('.terminal-model img').evaluate('e=>e.naturalWidth===1350 && e.naturalHeight===780'),
                )
            selected = {
                'en/index.html': 'homepage-en',
                'index.html': 'homepage-it',
                'en/didattica.html': 'teaching-en',
                'en/ricerca.html': 'research-en',
                'en/cv.html': 'profile-en',
                'en/blog.html': 'blog-en',
                'en/articolo-colpire-i-nervi-del-sistema.html': 'article-en',
                'en/corso-quantum-post-quantum-computing-2026-2027.html': 'quantum-en',
            }
            if width in [390, 1440] and name in selected:
                suf = 'mobile' if width == 390 else 'desktop'
                p.screenshot(path=str(P / f'{selected[name]}-{suf}.png'))
                if name == 'en/index.html':
                    p.screenshot(path=str(P / f'homepage-en-{suf}-complete.png'), full_page=True)
                    p.locator('.header-tools [data-reading]').click()
                    check(key + ' theme', p.locator('body').evaluate('e=>e.classList.contains("reading-mode")'))
                    p.screenshot(path=str(P / f'homepage-en-{suf}-light.png'))
            p.close()
            checkpoint.write_text(json.dumps(checks, ensure_ascii=False, indent=2))
    (O / 'i18n-layout.json').write_text(json.dumps(checks, ensure_ascii=False, indent=2))
    p = b.new_page(viewport={'width': 1440, 'height': 1000}, reduced_motion='reduce')
    err, req = setup(p, 'en/geometrie.html')
    for g in json.loads((R / 'public/geometry/manifest.json').read_text()):
        p.locator(f'[data-geometry-open="{g["id"]}"]').click()
        live(p)
        check(
            'EN model ' + g['id'],
            p.evaluate('MDCGeometryDebug.viewer.gl.getError()===0 && MDCGeometryDebug.viewer.model.ix.length>0'),
        )
        check('EN formula ' + g['id'], 'Formula or construction' in p.locator('#geometry-dialog').inner_text())
        check(
            'EN status ' + g['id'],
            p.locator('#geometry-dialog [data-geo-status]').inner_text()
            == 'Your system requests reduced motion. Use the orientation controls.',
        )
        if g['id'] == 'gyroid':
            p.screenshot(path=str(P / 'viewer-gyroid-en-desktop.png'))
        p.keyboard.press('Escape')
        expect(p.locator('#geometry-stage canvas')).to_have_count(0)
    check('shared viewer fetched once', len(geometry_requests(req)) == 1)
    check('EN viewer errors', not err, err)
    p.close()
    p = b.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    err, req = setup(p, 'en/corso-quantum-post-quantum-computing-2026-2027.html')
    p.locator('[data-menu]').tap()
    check(
        'mobile EN menu',
        p.locator('#primary-nav').is_visible() and 'Teaching' in p.locator('#primary-nav').inner_text(),
    )
    p.locator('[data-menu]').tap()
    p.locator('[data-open-search]').tap()
    p.locator('#dialog-search').fill('quantum')
    expect(p.locator('#search-dialog [data-search-count]')).to_contain_text(re.compile(r'[1-9]\d* results?'))
    p.locator('[data-close-search]').tap()
    p.locator('[data-geometry-open="bloch-sphere"]').tap()
    live(p)
    angle = p.evaluate('MDCGeometryDebug.viewer.angle[1]')
    p.locator('[data-geo-right]').tap()
    check('EN touch rotate', p.evaluate('MDCGeometryDebug.viewer.angle[1]') != angle)
    check('EN touch no overflow', fits(p))
    p.screenshot(path=str(P / 'viewer-bloch-en-mobile.png'))
    p.close()
    for lang in ['it', 'en']:
        target = 'en' if lang == 'it' else 'it'
        name = ('en/' if lang == 'en' else '') + 'cv.html'
        p = b.new_page()
        err, req = setup(p, name + '#interessi-personali')
        p.evaluate(
            '''()=>document.addEventListener('click',e=>{let a=e.target.closest('[data-language]');if(a){window.chosenLanguageURL=a.href;e.preventDefault();}})'''
        )
        p.locator(f'[data-language="{target}"]').click()
        expected = (
            'https://mdc.test/Personal_web_page/' + ('en/' if target == 'en' else '') + 'cv.html#interessi-personali'
        )
        check(
            lang + ' switch page and anchor',
            p.evaluate('chosenLanguageURL') == expected,
            p.evaluate('chosenLanguageURL'),
        )
        check(lang + ' store preference', p.evaluate('localStorage.getItem("mdc-language")') == target)
        p.locator('.header-tools [data-reading]').click()
        check(lang + ' theme stored', p.evaluate('typeof localStorage.getItem("mdc-reading")==="string"'))
        p.close()
    p = b.new_page(viewport={'width': 1440, 'height': 1000}, reduced_motion='reduce')
    req = []
    err = []
    p.on('request', lambda r: req.append(r.url))
    p.on('pageerror', lambda e: err.append(str(e)))
    offline(p, english=True)
    decoded(p)
    check('offline lang', p.locator('html').get_attribute('lang') == 'en')
    p.locator('#primary-nav a[href="cv.html"]').click()
    expect(p.locator('[data-view="cv.html"]')).to_be_visible()
    check('offline EN profile', p.locator('[data-view="cv.html"] h1').inner_text().strip().startswith('Marzio'))
    p.evaluate(
        '''()=>document.addEventListener('click',e=>{let a=e.target.closest('[data-language]');if(a){window.chosenLanguageURL=a.href;e.preventDefault();}})'''
    )
    p.locator('[data-language="it"]').click()
    check(
        'offline matching IT page',
        p.evaluate('chosenLanguageURL').endswith('Topological_Manifolds_anteprima.html#/cv.html'),
    )
    p.locator('#primary-nav a[href="geometrie.html"]').click()
    p.locator('[data-view="geometrie.html"] [data-geometry-open="gyroid"]').click()
    live(p)
    check('offline model without requests', lazy_geometry(req))
    check('offline no errors', not err, err[:3])
    p.close()
    ctx = b.new_context(java_script_enabled=False)
    p = ctx.new_page()
    err, req = setup(p, 'en/index.html')
    check(
        'noJS English and switch',
        p.locator('h1').count() == 1 and p.locator('[data-language="it"]').get_attribute('href') == '../index.html',
    )
    ctx.close()
    b.close()
failed = [x for x in checks if not x['pass']]
(O / 'i18n-browser-checks.json').write_text(
    json.dumps(
        {'total': len(checks), 'passed': len(checks) - len(failed), 'failed': failed, 'checks': checks},
        ensure_ascii=False,
        indent=2,
    )
)
print('TOTAL', len(checks), 'PASS', len(checks) - len(failed), 'FAIL', len(failed), flush=True)
raise SystemExit(1 if failed else 0)
