#!/usr/bin/env python3
"""Playwright visual checks for travel pages and one temporary two-photo diary.
Never writes synthetic entries to the released project.
"""

from pathlib import Path
import json, shutil, tempfile, subprocess
from browser_support import R as ROOT, launch, setup, load, fits
from playwright.sync_api import sync_playwright, expect

REPORT = ROOT / 'reports' / 'browser-travels'
REPORT.mkdir(parents=True, exist_ok=True)
screenshot_files = []
checks = []
with sync_playwright() as engine:
    browser = launch(engine)
    diaries = sorted(f.name for f in (ROOT / 'dist').glob('viaggio-*.html'))
    for lang in ('it', 'en'):
        prefix = 'en/' if lang == 'en' else ''
        for width, height in [(1440, 900), (390, 844), (320, 740)]:
            page = browser.new_page(
                viewport={'width': width, 'height': height}, locale='en-GB' if lang == 'en' else 'it-IT'
            )
            errors, _ = setup(page, prefix + 'viaggi.html')
            assert page.locator('h1').count() == 1
            cards = page.locator('article.travel-card a.travel-card-link')
            assert sorted(cards.evaluate_all("links => links.map(a => a.getAttribute('href'))")) == diaries
            assert page.locator('.travel-empty').count() == int(not diaries)
            if not diaries:
                assert page.locator('.travel-empty p').inner_text().strip()
                assert page.locator('.travel-empty a[href="cv.html#interessi-personali"]').is_visible()
            assert fits(page)
            assert not errors, errors
            if width == 1440:
                dest = REPORT / f'viaggi-{lang}-desktop.png'
                page.screenshot(path=str(dest), full_page=True)
                screenshot_files.append(str(dest))
            elif width == 390:
                dest = REPORT / f'viaggi-{lang}-mobile.png'
                page.screenshot(path=str(dest), full_page=True)
                screenshot_files.append(str(dest))
            checks.append(f'{lang} travel archive {width} ({len(diaries)} published)')
            page.close()
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        setup(page, prefix + 'index.html')
        assert page.locator('footer a[href="viaggi.html"]').is_visible()
        assert page.locator('main a[href="viaggi.html"]').count() == int(bool(diaries))
        load(page, prefix + 'cv.html')
        assert page.locator('main a[href="viaggi.html"]').first.is_visible()
        checks.append(f'{lang} travel links in footer, homepage and profile')
        page.close()
    # Build temporary published album with two untouched copies of existing user-provided images.
    with tempfile.TemporaryDirectory(prefix='mdc-travel-browser-') as td:
        dest = Path(td) / 'mdc'
        shutil.copytree(
            ROOT,
            dest,
            ignore=shutil.ignore_patterns(
                '.git',
                'dist',
                'preview',
                'reports',
                'anteprime',
                'node_modules',
                'Topological_Manifolds_anteprima.html',
                'Topological_Manifolds_preview_EN.html',
            ),
        )
        for folder in ('viaggi', 'en/viaggi'):
            for diary in (dest / 'content/markdown' / folder).glob('*.md'):
                diary.unlink()
        image_dir = dest / 'public/media/images/viaggi/escursione-esempio'
        image_dir.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(dest / 'public/media/images/yoga-in-vetta.jpg', image_dir / 'foto-01.jpg')
        shutil.copyfile(dest / 'public/media/images/arrampicata-parete.jpg', image_dir / 'foto-02.jpg')
        base = '''---\ntitle: Verifica archivio di viaggio\ndate: 2026-11-07\nkind: Escursione\nplace: Luogo di test\nexcerpt: Un esempio tecnico, presente soltanto durante il collaudo.\ndraft: false\n---\n\nQuesto racconto temporaneo verifica il caricamento di un album con due fotografie originali.\n\n## Il percorso\n\nUna seconda sezione narrativa.\n\n## Album\n\n![Fotografia di verifica uno](media/images/viaggi/escursione-esempio/foto-01.jpg)\n![Fotografia di verifica due](media/images/viaggi/escursione-esempio/foto-02.jpg)\n'''
        translated = (
            base.replace('Verifica archivio di viaggio', 'Travel archive validation')
            .replace('Escursione', 'Hike')
            .replace('Luogo di test', 'Test location')
            .replace(
                'Un esempio tecnico, presente soltanto durante il collaudo.',
                'A temporary example used only for verification.',
            )
            .replace(
                'Questo racconto temporaneo verifica il caricamento di un album con due fotografie originali.',
                'A temporary diary verifies that two original pictures can be opened.',
            )
            .replace('Il percorso', 'The route')
            .replace('Una seconda sezione narrativa.', 'Another short section.')
            .replace('Fotografia di verifica uno', 'Original picture one')
            .replace('Fotografia di verifica due', 'Original picture two')
        )
        (dest / 'content/markdown/viaggi/escursione-esempio.md').write_text(base, encoding='utf-8')
        (dest / 'content/markdown/en/viaggi/escursione-esempio.md').write_text(translated, encoding='utf-8')
        proc = subprocess.run(
            ['npm', 'run', 'build'], cwd=dest, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=120
        )
        assert proc.returncode == 0, proc.stdout[-2000:]
        for lang in ('it', 'en'):
            page = browser.new_page(viewport={'width': 390 if lang == 'en' else 1440, 'height': 840})
            setup(page, None, dist=dest / 'dist')
            prefix = 'en/' if lang == 'en' else ''
            load(page, prefix + 'index.html')
            assert page.locator('main a[href="viaggi.html"]').is_visible()
            load(page, prefix + 'viaggi.html')
            assert page.locator('article.travel-card').count() == 1
            assert page.locator('article.travel-card a').get_attribute('href') == 'viaggio-escursione-esempio.html'
            load(page, prefix + 'viaggio-escursione-esempio.html')
            assert page.locator('.travel-gallery [data-travel-photo]').count() == 2
            page.locator('.travel-gallery').scroll_into_view_if_needed()
            page.locator('.travel-gallery img').evaluate_all('images=>Promise.all(images.map(i=>i.decode()))')
            page.locator('.travel-gallery [data-travel-photo]').first.click()
            expect(page.locator('#travel-lightbox')).to_be_visible()
            assert page.locator('#travel-lightbox [data-travel-count]').inner_text() == '1 / 2'
            page.keyboard.press('ArrowRight')
            assert page.locator('#travel-lightbox [data-travel-count]').inner_text() == '2 / 2'
            page.locator('#travel-lightbox [data-travel-large]').evaluate('img=>img.decode()')
            page.keyboard.press('Escape')
            expect(page.locator('#travel-lightbox')).to_be_hidden()
            assert fits(page)
            checks.append(f'{lang} published album with 2 original photos and keyboard lightbox')
            page.close()
    browser.close()
(REPORT / 'browser-travels.json').write_text(
    json.dumps({'passed': len(checks), 'checks': checks, 'screenshots': screenshot_files}, ensure_ascii=False, indent=2)
    + '\n'
)
print(f'Travel browser checks: {len(checks)} passed')
