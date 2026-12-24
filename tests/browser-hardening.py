"""Local Chromium integrity checks against the unchanged production CSP."""

from browser_support import R, setup, launch, fits, decoded, live
from playwright.sync_api import sync_playwright, expect
import json

O = R / 'reports'
P = R / 'anteprime'
O.mkdir(exist_ok=True)
P.mkdir(exist_ok=True)
checks = []


def check(name, value, details=None):
    checks.append({'name': name, 'pass': bool(value), 'details': details})
    if not value:
        print('FAIL', name, details, flush=True)


files = sorted(str(p.relative_to(R / 'dist')) for p in (R / 'dist').rglob('*.html'))
with sync_playwright() as pw:
    browser = launch(pw, webgl=True)
    for w in [390, 1440]:
        print('layout', w, flush=True)
        for f in files:
            page = browser.new_page(viewport={'width': w, 'height': 1000}, reduced_motion='reduce')
            errs, _ = setup(page, f)
            decoded(page)
            check(f'{w}/{f}: heading', page.locator('main h1').count() == 1)
            check(f'{w}/{f}: width', fits(page))
            check(
                f'{w}/{f}: image decode',
                page.locator('main img').evaluate_all('(imgs)=>imgs.every(i=>i.complete&&i.naturalWidth>0)'),
            )
            check(f'{w}/{f}: runtime', not errs, errs)
            check(f'{w}/{f}: no early 3D', page.locator('canvas.geometry-canvas').count() == 0)
            if f.endswith('articolo-colpire-i-nervi-del-sistema.html'):
                lang = 'en' if f.startswith('en/') else 'it'
                text = page.locator('main').inner_text()
                check(
                    f'{w}/{f}: revised opening',
                    ('Cosmo describes a war' if lang == 'en' else 'Cosmo parla di una guerra') in text,
                )
                check(
                    f'{w}/{f}: stale opening absent',
                    'The line foregrounds' not in text and 'La battuta porta in primo piano' not in text,
                )
                page.screenshot(path=str(P / f'article-{lang}-{w}.png'))
            if f == 'manifold.html' and w == 1440:
                page.locator('.epigraphs').screenshot(path=str(P / 'citazioni-nuovo-titolo.png'))
            if f.endswith('cv.html'):
                check(f'{w}/{f}: download', page.locator('a[download="Marzio_De_Corato_CV.pdf"]').count() == 1)
            page.close()
    # CSP probes use DOM API without eval in the delivered application.
    page = browser.new_page()
    errs, _ = setup(page, console=False)
    page.evaluate(
        '''()=>{window.__probe=0;const s=document.createElement('script');s.textContent='window.__probe=1';document.body.append(s);const b=document.createElement('button');b.setAttribute('onclick','window.__probe=2');document.body.append(b);b.click();const x=document.createElement('script');x.src='https://mdc.test/Personal_web_page/evil.js';document.body.append(x);}'''
    )
    page.wait_for_timeout(100)
    check('unapproved inline and event handler blocked', page.evaluate('()=>window.__probe') == 0)
    page.close()
    for mode in ['normal', 'tamper', 'oversize']:
        page = browser.new_page(viewport={'width': 1440, 'height': 1000}, reduced_motion='reduce')
        errs, _ = setup(page, 'geometrie.html', mode=mode)
        page.locator('[data-geometry-open="gyroid"]').click()
        if mode == 'normal':
            try:
                live(page)
                ok = True
            except Exception:
                ok = False
            check('verified model renders with hash-authorised external renderer', ok, errs)
        else:
            expect(page.locator('[data-geo-status]')).to_have_text(
                'Modello non valido.' if mode == 'tamper' else 'Modello troppo grande.'
            )
            check(mode + ': no live model', page.locator('#geometry-stage.is-live').count() == 0)
            check(mode + ': explanation retained', page.locator('#geometry-dialog .geometry-explanation').is_visible())
        check(mode + ': no unhandled exception', not errs, errs)
        page.close()
    browser.close()
report = {
    'version': json.loads((R / 'content/site.json').read_text())['version'],
    'passed': sum(x['pass'] for x in checks),
    'failed': sum(not x['pass'] for x in checks),
    'scope': 'Local Chromium/SwiftShader with original CSP, native crypto.subtle and isolated scene fixtures.',
    'checks': checks,
}
(O / 'browser-hardening.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))
print(report['passed'], report['failed'], flush=True)
raise SystemExit(bool(report['failed']))
