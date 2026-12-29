#!/usr/bin/env python3
"""The window in which the modules open. The site and the modules are served from their real addresses, the modules as
small pages that behave like the true ones, in the two situations of the published site: same origin on GitHub Pages,
another origin on the domain of the author."""

import re
from html import unescape
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

from browser_support import R, fits, launch

DIST = (R / 'dist').resolve()
MODULES = 'https://marzione00.github.io/'
SITES = {'same origin': MODULES + 'Personal_web_page/', 'other origin': 'https://www.mdctopologicalmanifolds.it/'}
OUTSIDE = 'https://creativecommons.org/licenses/by-nc-sa/4.0/'
# A module whose laboratory starts only when the page around it says that it is the site of the author.
PAGE = """<!doctype html><html lang="it"><title>{title}</title><body><h1>{title}</h1>
<p><a id="next" href="lab.html?modulo=1">Laboratorio</a> <a id="outside" href="{outside}">Licenza</a>
<a id="home" href="{site}blog.html">Sito</a></p><p id="state">fermo</p>
<script>
addEventListener('message', event => {{
  if (event.source === parent && event.data === 'mdc:portal') document.getElementById('state').textContent = event.origin;
}});
for (const origin of {origins}) parent.postMessage('mdc:module', origin);
</script></body></html>"""


def serve(context, site):
    def answer(route):
        url = route.request.url
        if url.startswith(site):
            path = (DIST / unquote(urlsplit(url[len(site) :]).path)).resolve()
            path = path / 'index.html' if path.is_dir() else path
            if path.is_relative_to(DIST) and path.is_file():
                route.fulfill(path=path)
            else:
                route.fulfill(status=404, body='Missing fixture')
        elif url.startswith(MODULES):
            name = urlsplit(url).path.strip('/').split('/')
            title = name[0].replace('_', ' ') + (' — Laboratorio' if name[-1] == 'lab.html' else '')
            origins = [site[: site.index('/', 8)], 'https://esempio.invalid']
            body = PAGE.format(title=title, outside=OUTSIDE, site=MODULES + 'Personal_web_page/', origins=origins)
            route.fulfill(body=body, content_type='text/html; charset=utf-8')
        elif url.startswith(OUTSIDE):
            route.fulfill(body='<!doctype html><title>Licenza</title>', content_type='text/html')
        else:
            route.abort()

    context.route('**/*', answer)


def policy():
    """Every page keeps the same severe policy; only the folders of the modules may appear in a frame."""
    none = 'default-src script-src-attr style-src-attr worker-src manifest-src object-src base-uri form-action media-src'
    for file in DIST.rglob('*.html'):
        content = unescape(re.search(r'Content-Security-Policy" content="([^"]+)"', file.read_text('utf-8'))[1])
        rules = {rule.split()[0]: rule.split()[1:] for rule in content.split(';')}
        for name in none.split():
            assert rules.pop(name) == ["'none'"], (file, name)
        for name in ('img-src', 'font-src', 'connect-src'):
            assert rules.pop(name) == ["'self'"], (file, name)
        assert all(source.startswith("'sha256-") for source in rules.pop('script-src')), file
        assert all(source == "'self'" or source.startswith("'sha256-") for source in rules.pop('style-src')), file
        frames = rules.pop('frame-src')
        assert frames and all(re.fullmatch(MODULES + r'(?!Personal_web_page)\w+/', source) for source in frames), file
        assert not rules, (file, rules)


def opened(page):
    window = page.locator('[data-module-window]')
    expect(window).to_be_visible(timeout=8000)
    expect(window).to_have_class(re.compile('is-ready'), timeout=8000)
    return window, page.frame_locator('[data-window-stage] iframe')


def closed(page, address):
    expect(page.locator('[data-module-window]')).to_be_hidden()
    assert page.url == address, (page.url, address)
    assert page.locator('[data-window-stage] iframe').count() == 0
    assert not page.evaluate("document.documentElement.classList.contains('has-module')")


def check(browser, site, english, same):
    context = browser.new_context(viewport={'width': 1440, 'height': 900})
    serve(context, site)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    base = site + ('en/' if english else '')
    start = base + 'laboratori.html'
    page.goto(start)
    entries = page.locator('.nav-modules a')
    names = entries.all_text_contents()
    assert len(names) == page.locator('.nav-modules a[data-launch-id]').count() > 0

    # Every entry of the menu opens in the window, with its name and its colour, and leaves nothing behind.
    for i, name in enumerate(names):
        entries.nth(i).click()
        window, inside = opened(page)
        module = entries.nth(i).get_attribute('data-launch-id')
        assert page.url == f'{start}#modulo-{module}'
        assert window.get_attribute('aria-label') == name
        assert window.get_attribute('data-hue') == entries.nth(i).evaluate("a => a.closest('[data-hue]').dataset.hue")
        assert page.title().startswith(name)
        expect(inside.locator('#state')).to_have_text(site[: site.index('/', 8)])
        page.locator('[data-window-close]').click()
        closed(page, start)
    assert len(context.pages) == 1

    # The history of the module is walked by the arrows and by the browser; the way out skips it in one step.
    entries.first.click()
    window, inside = opened(page)
    inside.locator('#next').click()
    expect(inside.locator('h1')).to_contain_text('Laboratorio')
    expect(page.locator('[data-window-page]')).to_have_text('Archittetura PUB' if same else '')
    page.locator('[data-window-back]').click()
    expect(inside.locator('h1')).not_to_contain_text('Laboratorio')
    page.locator('[data-window-forward]').click()
    expect(inside.locator('h1')).to_contain_text('Laboratorio')
    page.locator('[data-window-close]').click()
    closed(page, start)
    expect(entries.first).to_be_focused()
    entries.first.click()
    opened(page)
    page.go_back()
    closed(page, start)
    page.go_forward()
    opened(page)
    page.locator('[data-window-close]').focus()
    page.keyboard.press('Escape')
    closed(page, start)

    # A link that leaves the module never takes the reader away.
    entries.first.click()
    window, inside = opened(page)
    if same:
        with context.expect_page() as other:
            inside.locator('#outside').click()
        assert other.value.url == OUTSIDE
        other.value.close()
        expect(inside.locator('h1')).to_be_visible()
        inside.locator('#home').click()
        page.wait_for_url(site + 'blog.html')
        page.goto(start)
    else:
        inside.locator('#outside').click()
        expect(page.locator('[data-window-note]')).to_contain_text('creativecommons.org')
        expect(inside.locator('h1')).to_be_visible(timeout=8000)
        page.locator('[data-window-close]').click()
        closed(page, start)

    # The starting points of the panels and the lessons of a course open at their own address, in the same window.
    route = page.locator('.lab-panel-routes a').first
    route.click()
    opened(page)
    assert page.locator('[data-window-stage] iframe').get_attribute('src') == route.evaluate('a => a.href')
    page.reload()
    opened(page)
    assert page.locator('[data-window-stage] iframe').get_attribute('src') == route.evaluate('a => a.href')
    course = base + 'corso-quantum-post-quantum-computing-2026-2027.html'
    page.goto(course)
    lesson = page.locator('.study-bridge a.text-link').first
    lesson.click()
    opened(page)
    assert page.locator('[data-window-stage] iframe').get_attribute('src') == lesson.evaluate('a => a.href')
    assert len(context.pages) == 1

    # An address with the name of a module opens it; an unknown one opens the page alone.
    page.goto(base + 'index.html#modulo-ars-inferendi')
    opened(page)
    page.goto(base + 'blog.html#modulo-inesistente')
    expect(page.locator('[data-module-window]')).to_be_hidden()
    # Neither does an entry of the history that somebody has rewritten.
    for forged in ('https://esempio.invalid/', 'javascript:parent.taken=1', MODULES + 'Altro/', MODULES + 'Personal_web_page/'):
        page.evaluate("url => history.replaceState({module: {id: 'x', name: 'x', url}}, '', '#modulo-x')", forged)
        page.reload()
        expect(page.locator('[data-module-window]')).to_be_hidden()
        assert page.locator('[data-window-stage] iframe').count() == 0, forged
    assert not errors, errors
    context.close()

    # On a telephone the window is the whole screen and the way out is always in sight.
    for width, height in [(390, 844), (320, 560)]:
        context = browser.new_context(
            viewport={'width': width, 'height': height}, is_mobile=True, has_touch=True, reduced_motion='reduce'
        )
        serve(context, site)
        page = context.new_page()
        page.goto(start)
        page.locator('.lab-panel .button.primary').first.click()
        window, inside = opened(page)
        box = window.bounding_box()
        assert (round(box['width']), round(box['height'])) == (width, height), box
        expect(page.locator('[data-window-close]')).to_be_in_viewport(ratio=1)
        expect(page.locator('[data-window-direct]')).to_be_in_viewport(ratio=1)
        assert fits(page)
        context.close()


policy()
print('PASS policy')
with sync_playwright() as playwright:
    chromium = launch(playwright)
    for situation, address in SITES.items():
        for in_english in (False, True):
            check(chromium, address, in_english, situation == 'same origin')
            print('PASS', situation, 'EN' if in_english else 'IT')
    chromium.close()
