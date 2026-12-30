"""CI browser smoke tests. Run against the built dist directory, never against production."""

from pathlib import Path
import json
import re
from runpy import run_path
import traceback
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from time import monotonic, sleep
from playwright.sync_api import sync_playwright, expect
from browser_support import OBJECTS, THEMES, launch, fits


# Readiness is a renderer state, not a translated instruction or a motion mode.
# Poll from Python: page-side polling evaluates strings inside the page and
# conflicts with the production CSP. Keep CSP enabled throughout this suite.
def wait_for_renderer(page, predicate, description, timeout=10):
    deadline = monotonic() + timeout
    while True:
        if page.evaluate(predicate):
            return
        if monotonic() >= deadline:
            state = page.locator('#geometry-dialog [data-geo-status]').text_content()
            raise AssertionError(f'{description}; viewer status: {state}')
        sleep(0.05)


def check_menu(browser, url):
    """From 1141 pixels up the bar shows the modules in columns of two, within its margins; below, the open menu fits or scrolls and reaches its last entry."""
    for prefix in ['', 'en/']:
        for width, height in [(1141, 800), (1280, 800), (1366, 768), (1440, 900), (1920, 1080), (1140, 700), (390, 600), (320, 560)]:
            context = browser.new_context(viewport={'width': width, 'height': height}, reduced_motion='reduce')
            page = context.new_page()
            page.goto(url + prefix + 'terra.html')
            # The measures hold for the typeface of the site: the one shown while it loads may be wider.
            page.evaluate('document.fonts.ready.then(() => true)')
            nav = page.locator('#primary-nav')
            if width > 1140:
                expect(page.locator('[data-menu]')).to_be_hidden()
                tops = page.evaluate(
                    "[...document.querySelectorAll('.nav-modules a')].map(a => Math.round(a.getBoundingClientRect().top))"
                )
                assert len(set(tops)) == 2, (prefix, width, tops)
                room = page.evaluate(
                    "(n => n.scrollWidth - n.clientWidth)(document.querySelector('.nav-themes'))"
                )
                assert room <= 0, (prefix, width, room)
            else:
                expect(nav).to_be_hidden()
                page.locator('[data-menu]').click()
                last = nav.locator('.nav-modules a').last
                last.scroll_into_view_if_needed()
                expect(last).to_be_in_viewport()
            expect(nav.locator('[aria-current="page"]')).to_have_count(1)
            assert fits(page), (prefix, width)
            context.close()


def expect_geometry_ready(page, dialog):
    expect(dialog).to_be_visible()
    expect(dialog.locator('#geometry-stage canvas')).to_have_count(1, timeout=15000)
    expect(dialog.locator('#geometry-stage canvas')).to_be_visible()
    wait_for_renderer(
        page,
        """() => {
        const v=window.MDCGeometryDebug?.viewer;
        return Boolean(v?.alive && v.model?.ix?.length &&
            v.host===document.querySelector('#geometry-dialog #geometry-stage'));
    }""",
        'The geometry renderer did not become ready',
    )


def expect_geometry_motion(page, dialog, *, reduced, english=False, auto=True):
    expect_geometry_ready(page, dialog)
    message = (
        (
            'Your system requests reduced motion. Use the orientation controls.'
            if english
            else 'Il sistema richiede movimento ridotto. Usa i controlli di orientamento.'
        )
        if reduced
        else (
            'Drag to explore the model. Use the controls to change its display.'
            if english
            else 'Trascina per esplorare il modello. Usa i controlli per cambiare la visualizzazione.'
        )
    )
    expect(dialog.locator('[data-geo-status]')).to_have_text(message)
    expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-disabled', str(reduced).lower())
    expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-pressed', str(auto and not reduced).lower())
    assert page.evaluate('Boolean(window.MDCGeometryDebug.viewer.auto)') == (auto and not reduced)
    if reduced:
        assert page.evaluate('window.MDCGeometryDebug.viewer.raf') == 0


def expect_manual_orientation(page, dialog):
    before = page.evaluate('window.MDCGeometryDebug.viewer.angle[1]')
    dialog.locator('[data-geo-right]').click()
    assert page.evaluate('window.MDCGeometryDebug.viewer.angle[1]') > before + 0.1
    expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-pressed', 'false')
    assert page.evaluate('window.MDCGeometryDebug.viewer.raf') == 0


def select_geometry_preset(page, dialog, preset):
    """Target the live viewer, not the atlas's hidden source controls."""
    expect_geometry_ready(page, dialog)
    button = dialog.locator(f'[data-geo-presets] [data-geo-preset="{preset}"]')
    expect(button).to_have_count(1)
    expect(button).to_be_visible()
    button.click()
    expect(dialog.locator('#geometry-stage')).to_have_attribute('data-geometry-scene', preset)
    expect(button).to_have_attribute('aria-pressed', 'true')
    expect(dialog.locator('[data-geo-status]')).to_have_text(button.inner_text())
    expect(dialog.locator('[data-geo-preset][aria-pressed="true"]')).to_have_count(1)
    legend = dialog.locator('[data-geo-legend]:visible')
    expect(legend).to_have_count(1)
    expect(legend).to_have_attribute('data-geo-legend', preset)


def wait_for_light_change(page, previous_phase, timeout=10):
    """Poll the renderer from the test process; avoid waitForFunction's page-side eval."""
    deadline = monotonic() + timeout
    while True:
        phase = page.evaluate('window.MDCGeometryDebug?.viewer?.motionTime ?? null')
        if phase is not None and phase > previous_phase:
            return
        if monotonic() >= deadline:
            raise AssertionError(
                f'Geometry light did not advance within {timeout}s: previous={previous_phase}, current={phase}'
            )
        sleep(0.05)


def mesh_frames(dialog, count, previous=None):
    """Wait for non-uniform renders, or for every linked canvas to change."""
    canvases = dialog.locator('canvas:visible')
    expect(canvases).to_have_count(count)
    deadline = monotonic() + 10
    while True:
        frames = canvases.evaluate_all("""nodes => nodes.map(canvas => {
            const {width, height} = canvas;
            if (!width || !height) return null;
            const rgba = canvas.getContext('2d').getImageData(0, 0, width, height).data;
            const pixels = new Uint32Array(rgba.buffer);
            let hash = 0, changed = 0;
            for (let i = 0; i < pixels.length; i += 37) {
                if (pixels[i] !== pixels[0]) changed++;
                hash = Math.imul(hash ^ pixels[i], 16777619);
            }
            return changed > 5 ? hash : null;
        })""")
        if len(frames) == count and None not in frames:
            if previous is None or all(a != b for a, b in zip(previous, frames)):
                return frames
        if monotonic() >= deadline:
            raise AssertionError(f'Unexpected mesh frames {frames}, previous {previous}')
        sleep(0.05)


def check_mesh_home(page, english):
    roles = page.locator('.terminal-welcome a')
    expect(roles).to_have_count(5)
    expect(roles.nth(1)).to_have_accessible_name('Computer scientist')
    expect(roles.nth(3)).to_have_accessible_name('Yogi' if english else 'Yogin')
    expect(roles.last).to_have_accessible_name('Climber')
    assert roles.evaluate_all("""links => links.every((link, i) => {
        const figure = link.querySelector('.role-figure').getBoundingClientRect(), rect = link.getBoundingClientRect();
        const previous = i && links[i-1].getBoundingClientRect();
        return figure.width > 40 && figure.height > 40 && getComputedStyle(link.querySelector('.role-figure')).maskImage.includes('/simboli/') && rect.height >= 44 &&
            (!i || (previous.right < rect.left && previous.top === rect.top));
    })"""), page.url
    portrait = page.locator('.terminal-home .profile-portrait')
    expect(portrait).to_have_count(1)
    expect(portrait.locator('img')).to_be_visible()
    expect(portrait.locator('figcaption')).to_contain_text('Bharadvājāsana')
    assert portrait.locator('img').evaluate(
        'e => e.naturalWidth > 0 && Math.abs(e.clientWidth/e.clientHeight - 1274/2048) < .01'
    )
    basalt = page.locator('.terminal-model[data-mesh-open="basalto"]')
    image = basalt.locator('img')
    expect(image).to_be_visible()
    expect(image).to_have_js_property('naturalWidth', 1350)
    expect(image).to_have_js_property('naturalHeight', 780)
    expect(basalt.locator('svg')).to_have_count(0)
    expect(page.locator('main [data-carbon-lattice]')).to_have_count(0)
    expect(page.locator('[data-effects-intensity]')).to_have_value('low')
    expect(page.locator('[data-effects-formulas]')).not_to_be_checked()
    basalt.press('Enter')
    dialog = page.locator('#mesh-dialog')
    expect(dialog).to_be_visible()
    expect(dialog).to_have_accessible_name('3D models' if english else 'Modelli 3D')
    expect(dialog.locator('[data-mesh-tool="play"]')).to_be_disabled()
    frames = mesh_frames(dialog, 1)
    dialog.locator('canvas:visible').press('ArrowRight')
    rotated = mesh_frames(dialog, 1, frames)
    dialog.locator('[data-mesh-tool="reset"]').click()
    assert mesh_frames(dialog, 1, rotated) == frames
    page.keyboard.press('Escape')
    expect(dialog).to_be_hidden()
    expect(basalt).to_be_focused()


def check_mesh_gallery(page):
    cards = page.locator('#maglie [data-mesh-open]')
    expect(cards).to_have_count(13)
    assert sorted(cards.evaluate_all('nodes => nodes.map(n => n.dataset.meshOpen)')) == sorted(
        [
            'basalto',
            'cresta',
            'dune',
            'arco',
            'frangente',
            'costa',
            'elicoide',
            'catenoide',
            'trifoglio',
            'interferenza',
            'buca',
            'membrana',
            'vortice',
        ]
    )
    assert fits(page), page.url
    opener = page.locator('#maglie [data-mesh-open="cresta"]')
    opener.click()
    dialog = page.locator('#mesh-dialog')
    expect(dialog).to_be_visible()
    dialog.locator('[data-mesh-tool="next"]').click()
    dialog.locator('[data-mesh-tool="compare"]').click()
    expect(dialog.locator('[data-mesh-pair="0"]')).to_have_value('dune')
    dialog.locator('[data-mesh-pair="1"]').select_option('vortice')
    expect(dialog.locator('[data-mesh-pair="1"]')).to_have_value('vortice')
    expect(dialog.locator('[data-mesh-linked]')).to_be_checked()
    assert fits(page), page.url
    frames = mesh_frames(dialog, 2)
    dialog.locator('canvas:visible').first.press('ArrowLeft')
    mesh_frames(dialog, 2, frames)
    modes = dialog.locator('[data-mesh-style]')
    modes.first.select_option('2')
    expect(modes.last).to_have_value('2')
    dialog.locator('[data-mesh-linked]').uncheck()
    modes.first.select_option('1')
    expect(modes.last).to_have_value('2')
    dialog.locator('[data-mesh-tool="close"]').click()
    expect(dialog).to_be_hidden()
    expect(opener).to_be_focused()


def check_theme_objects(page):
    """Every object opens and draws; motion keeps the resolution of the still picture."""
    cards = page.locator('#oggetti [data-object-mesh]')
    expect(cards).to_have_count(OBJECTS)
    opener = cards.first
    opener.click()
    dialog = page.locator('#mesh-dialog')
    expect(dialog).to_be_visible()
    canvas = dialog.locator('canvas:visible').first
    seen = set()
    for _ in range(OBJECTS):
        seen.add(dialog.locator('h3').inner_text())
        page.wait_for_function("""() => {
            const c = document.querySelector('#mesh-dialog canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let bright = 0; for (let i = 1; i < d.length; i += 4) if (Math.max(d[i-1], d[i], d[i+1]) > 110) bright++;
            return bright > 300; }""")
        dialog.locator('[data-mesh-tool="next"]').click()
    assert len(seen) == OBJECTS, seen
    size = canvas.evaluate('c => [c.width, c.height]')
    play = dialog.locator('[data-mesh-tool="play"]').first
    if play.is_enabled():  # reduced motion keeps the object still until it is dragged
        play.click()
    for _ in range(4):
        page.evaluate('() => new Promise(requestAnimationFrame)')
        assert canvas.evaluate('c => [c.width, c.height]') == size
    page.keyboard.press('Escape')
    expect(dialog).to_be_hidden()
    expect(opener).to_be_focused()


def check_bench(page, base, english):
    """A theme opens from the home without a reload; its bench draws, turns, changes object and opens the tools."""
    page.goto(base + 'index.html')
    origin = page.evaluate('performance.timeOrigin')
    page.locator('.door-link[href="quanti.html"]').click()
    expect(page.locator('body')).to_have_attribute('data-page', 'quanti.html')
    assert page.evaluate('performance.timeOrigin') == origin
    loaded = set(
        page.evaluate(
            "[...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replaceAll('\"', ''))"
        )
    )
    # "Segni" arrives only with a sign that IBM Plex lacks.
    assert loaded - {'Segni'} == {'Chakra Petch', 'IBM Plex Mono', 'IBM Plex Sans'}, loaded
    current, canvas = page.locator('.bench-object.is-current'), page.locator('.bench-stage canvas')
    expect(canvas).to_be_visible(timeout=20000)
    expect(page.locator('.bench-object:visible')).to_have_count(1)
    picture = """() => { const c = document.querySelector('.bench-stage canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let hash = 0; for (let i = 1; i < d.length; i += 41) hash = Math.imul(hash ^ d[i], 16777619); return hash; }"""
    before = page.evaluate(picture)
    canvas.press('ArrowRight')
    page.wait_for_function(f'before => ({picture})() !== before', arg=before)
    canvas.press('Home')
    page.wait_for_function(f'before => ({picture})() === before', arg=before)
    expect(current.locator('[data-bench-spin]')).to_be_disabled()  # reduced motion
    current.locator('[data-bench-next]').click()
    expect(current).to_have_attribute('data-bench-object', 'oggetto-hopf')
    assert page.url.endswith('#oggetto-hopf'), page.url
    tabs = page.locator('.bench-tabs [role=tab]')
    tabs.first.press('ArrowRight')
    expect(tabs.nth(1)).to_be_focused()
    expect(page.locator('.bench-panel:visible')).to_have_count(1)
    page.locator('.bench-panel:visible a[href$="#oggetto-moebius"]').click()
    expect(current).to_have_attribute('data-bench-object', 'oggetto-moebius')
    tools = current.locator('[data-object-mesh]')
    tools.click()
    dialog = page.locator('#mesh-dialog')
    expect(dialog.locator('h3')).to_have_text('Graphene Möbius ribbon' if english else 'Nastro di Möbius grafenico')
    page.keyboard.press('Escape')
    expect(tools).to_be_focused()
    assert fits(page), page.url
    page.goto(base + 'corpo.html#oggetto-bronchi')
    expect(current).to_have_attribute('data-bench-object', 'oggetto-bronchi')


def check_home_and_search(page, base):
    expect(page.locator('.door-link')).to_have_count(len(THEMES))
    across = page.locator('.across-list a')
    assert across.count() >= 6  # travels add their own row once a diary is published
    # The profile stylesheet must follow a progressive navigation in both languages.
    origin = page.evaluate('performance.timeOrigin')
    across.last.click()
    expect(page.locator('body')).to_have_attribute('data-page', 'cv.html')
    expect(page.locator('.profile-hero-grid')).to_have_css('display', 'grid')
    expect(page.locator('.profile-hero a[href$=".pdf"]').first).to_be_visible()
    assert page.evaluate('performance.timeOrigin') == origin
    page.go_back()
    expect(across.last).to_be_visible()
    expect(page.locator('main link[rel="stylesheet"]')).to_have_count(0)
    expect(page.locator('main [data-mesh-open="basalto"]')).to_be_visible()
    queries = [
        ('email', 'contatti.html'),
        ('curriculum', 'cv.html'),
        ('Marzio De Corato', 'cv.html'),
        ('corsi', 'didattica.html'),
        ('courses', 'didattica.html'),
        ('Vinyasa', 'cv.html#percorso-vinyasa'),
        ('Fabulandi', 'didattica.html#laboratorio-ars-fabulandi'),
        ('Chaturanga Dandasana', 'cv.html#percorso-vinyasa'),
        ('Geology_INFO_Lectures', 'corso-matematica-i-informatica-2026-27.html#geologia-r'),
        ('Uni.ON', 'didattica.html#gaia'),
        ('Fondazione Don Gino Rigoldi', 'didattica.html#gaia'),
        ('GAIA', 'didattica.html#gaia'),
        ('Daisyworld', 'geometrie.html#oggetto-daisyworld'),
    ]
    page.locator('[data-open-search]').click()
    for field, results in [
        ('#dialog-search', '#dialog-results'),
        ('[data-target="search-results"] input', '#search-results'),
    ]:
        for query, href in queries:
            page.locator(field).fill(query)
            expect(page.locator(results + ' a.search-row').first).to_have_attribute('href', href)
            if query in ('corsi', 'courses'):
                expect(page.locator(results + ' a[href^="geometrie.html"]:visible')).to_have_count(0)
        page.locator(field).fill('Vortex' if '/en/' in base else 'Vortice')
        expect(page.locator(results + ' a[href="geometrie.html#maglia-vortice"]')).to_be_visible()
        page.locator(field).fill('Descending Fields')
        expect(page.locator(results + ' a.search-row')).to_have_count(0)
        if field == '#dialog-search':
            page.locator(field).fill('Bloch')
            expect(page.locator('#dialog-results a[href="geometrie.html#bloch-sphere"]')).to_be_visible()
            page.keyboard.press('Escape')
            expect(page.locator('[data-open-search]')).to_be_focused()
            page.goto(base + 'cerca.html')
    page.locator('[data-target="search-results"] [data-reset]').click()
    expect(page.locator('#search-results a').first).to_have_attribute('href', 'index.html')


def check_teaching_features(page, base):
    page.goto(base + 'didattica.html')
    total = page.locator('#courses .course-card').count()
    page.locator('.teaching-links a[href="didattica.html#gaia"]').click()
    expect(page).to_have_url(base + 'didattica.html#gaia')
    feature = page.locator('#gaia')
    expect(feature.locator('h2')).to_be_in_viewport()
    expect(feature.locator('.actions a')).to_have_count(2)
    expect(feature.locator('.eyebrow')).to_have_text('Uni.ON – Accendi il tuo futuro')
    credits = feature.locator('.feature-programme')
    expect(credits.locator('a')).to_have_text(['Fondazione Don Gino Rigoldi', 'UniCredit Foundation'])
    expect(credits).to_contain_text('funded by' if '/en/' in base else 'finanziato da')
    atlas = 'https://marzione00.github.io/Gaia_UNION/' + ('en/' if '/en/' in base else '')
    expect(feature.locator('a.primary')).to_have_attribute('href', atlas)
    expect(feature.locator('a.text-link')).to_have_attribute('href', atlas + '#/lab?unit=biology-25&model=daisyworld')
    expect(feature.locator('img')).to_have_js_property('naturalWidth', 880)
    href = 'corso-matematica-i-informatica-2026-27.html#geologia-r'
    wording = 'Course for the University of Milan' if '/en/' in base else 'Corso per l’Università degli Studi di Milano'
    expect(page.locator('.teaching-feature')).to_have_count(1)
    assert page.locator('.course-card .tag').filter(has_text=wording).count() >= 3
    expect(page.locator('#materials a[href="' + href + '"]')).to_have_count(1)
    filters = page.locator('[data-target="courses"]')
    rows = page.locator('#courses .course-card:visible')
    filters.locator('select[name="university"]').select_option('UniMI')
    filters.locator('select[name="year"]').select_option('2026/2027')
    filters.locator('select[name="materials"]').select_option('yes')
    expect(rows).to_have_count(2)
    for query in ['Geologia e R', 'Geology and R', 'GeoStat Lab', 'RStudio']:
        filters.locator('input').fill(query)
        expect(rows).to_have_count(1)
        expect(rows.locator('footer a')).to_have_attribute('href', href)
    filters.locator('input').fill('zzzz-no-course')
    expect(page.locator('#courses [data-empty]')).to_be_visible()
    expect(feature).to_be_visible()
    filters.locator('[data-reset]').click()
    expect(rows).to_have_count(total)
    page.locator('.teaching-links a[href="' + href + '"]').click()
    expect(page).to_have_url(base + href)
    geology = page.locator('.module-library #geologia-r')
    expect(geology.locator('h3')).to_be_in_viewport()
    expect(geology.locator('.eyebrow')).to_have_text(wording)
    expect(page.locator('.module-library .empty')).to_have_count(0)
    expect(geology.locator('img')).to_have_js_property('naturalWidth', 880)
    repo = 'https://github.com/marzione00/Geology_INFO_Lectures'
    expect(geology.locator('a')).to_have_count(3)
    for i, destination in enumerate([repo, repo + '/tree/main/Progetto', 'https://marzione00.github.io/Ars_Programmandi/' + ('en/' if '/en/' in base else '') + 'r.html']):
        expect(geology.locator('a').nth(i)).to_have_attribute('href', destination)
    assert fits(page), page.url
    page.goto(base + 'risorse.html')
    links = page.locator('.resource-links')
    expect(links.locator('a')).to_have_count(3)
    for target in [href, 'didattica.html#gaia', 'corso-quantum-post-quantum-computing-2026-2027.html']:
        expect(links.locator('a[href="' + target + '"]')).to_be_visible()
    assert fits(page), page.url


def check_lab_models(page):
    # Every panel shows its object; the diagrams work through native, keyboard-accessible controls.
    panels = page.locator('.lab-panel')
    assert panels.count() == page.locator('.lab-panel [data-object-mesh]').count() > 0
    for model_id, state in [('quantum', 'plus'), ('geostat', 'surface'), ('systems', 'miss')]:
        panel = panels.filter(has=page.locator('[data-lab-model="' + model_id + '"]'))
        expect(panel).to_have_count(1)
        panel.locator('summary').click()
        model = panel.locator('[data-lab-model]')
        select = model.locator('select')
        select.select_option(state)
        expect(select).to_have_value(state)
        expect(model.locator('.lab-model-note .lab-model-state:visible')).to_have_count(1)
        expect(model.locator('.lab-model-note .state-' + state)).to_be_visible()
        expect(model.locator('svg .state-' + state)).to_be_visible()
    assert fits(page), page.url
    panels.first.locator('[data-object-mesh]').click()
    expect(page.locator('dialog[open] canvas').first).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('dialog[open]')).to_have_count(0)


def monitor_retired_assets(page, errors):
    def on_request(request):
        if request.resource_type == 'media' or re.search(
            r'/audio/|/musica\.html|\.mp3(?:$|[?#])|/partitura\.png|/(?:spectrum|music)(?:-|\.)', request.url, re.I
        ):
            errors.append('Retired asset requested: ' + request.url)

    page.on('request', on_request)


def check_no_player(page):
    expect(
        page.locator(
            'audio, [data-music-play], [data-track-controls], [data-spectrum-window], '
            'a[href*="musica.html"], [data-mesh-open="partitura"], .music-panel'
        )
    ).to_have_count(0)
    assert page.evaluate("""() => !('ManifoldMusic' in window) &&
        !('ManifoldEmbeddedMusic' in window) &&
        !('setMusic' in window.MDCSound)""")
    assert page.evaluate("""() => localStorage.getItem('manifold-music-volume') === null &&
        localStorage.getItem('manifold-music-loop') === null &&
        sessionStorage.getItem('manifold-music-position-v2') === null""")


def check_preferences(page, english):
    check_no_player(page)
    expect(page.locator('[data-sound-toggle]')).to_have_attribute('aria-pressed', 'false')
    opener = page.locator('[data-effects-open]')
    expect(opener).to_have_accessible_name('Appearance and sound effects' if english else 'Aspetto ed effetti sonori')
    opener.click()
    expect(page.locator('[data-sound-volume]')).to_have_value('37')
    expect(page.locator('[data-sound-volume-value]')).to_have_text('37%')
    expect(page.locator('#effects-dialog')).not_to_contain_text(re.compile('music|colonna sonora', re.I))
    page.keyboard.press('Escape')
    expect(opener).to_be_focused()


def check_stable_first_paint(browser, base):
    """The compact header and the atlas filter are in place before the shared bundle runs."""
    observer = """window.layoutShift=0;
        new PerformanceObserver(list => {
            for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.layoutShift+=entry.value;
        }).observe({type:'layout-shift',buffered:true});"""

    def late(route):
        sleep(0.4)
        route.continue_()

    for path in ('index.html', 'en/index.html', 'geometrie.html', 'blog.html'):
        context = browser.new_context(viewport={'width': 412, 'height': 823}, reduced_motion='reduce')
        page = context.new_page()
        page.add_init_script(observer)
        page.route(re.compile(r'/assets/site-[a-f0-9]{12}\.js$'), late)
        page.goto(base + path, wait_until='networkidle')
        shift = page.evaluate('() => window.layoutShift')
        assert shift < 0.05, f'{path}: layout shift {shift:.3f} while the page starts'
        expect(page.locator('html')).to_have_class(re.compile(r'(^|\s)js(\s|$)'))
        context.close()


def check_blog_filters(browser, base):
    """Choosing a theme narrows the list, hides the empty years and updates the count."""
    context = browser.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(base + 'blog.html', wait_until='networkidle')
    items = page.locator('[data-blog-item]')
    total = items.count()
    theme = page.locator('#blog-theme')
    expect(theme).to_be_visible()
    value = theme.locator('option').nth(1).get_attribute('value')
    matching = page.locator(f'[data-blog-item][data-theme="{value}"]').count()
    assert 0 < matching < total, (matching, total)
    theme.select_option(value)
    expect(page.locator('[data-blog-item]:visible')).to_have_count(matching)
    expect(page.locator('[data-blog-count]')).to_contain_text(str(matching))
    theme.select_option('')
    expect(page.locator('[data-blog-item]:visible')).to_have_count(total)
    expect(page.locator('[data-blog-empty]')).to_be_hidden()
    assert not errors, errors
    context.close()


def report_failure(page):
    try:
        details = page.evaluate("""() => {
            const d=document.querySelector('#geometry-dialog');
            const v=window.MDCGeometryDebug?.viewer;
            return {url:location.href,language:document.documentElement.lang,
                viewport:{width:innerWidth,height:innerHeight},
                reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,
                status:d?.querySelector('[data-geo-status]')?.textContent,
                scene:d?.querySelector('#geometry-stage')?.dataset.geometryScene,
                canvasCount:d?.querySelectorAll('#geometry-stage canvas').length,
                meshPanels:[...document.querySelectorAll('#mesh-dialog canvas')].map(c => ({
                    name:c.getAttribute('aria-label'), width:c.width,height:c.height
                })),
                spin:{pressed:d?.querySelector('[data-geo-spin]')?.getAttribute('aria-pressed'),
                    disabled:d?.querySelector('[data-geo-spin]')?.getAttribute('aria-disabled')},
                renderer:{alive:v?.alive,model:!!v?.model,auto:v?.auto,raf:v?.raf},
                effectsPaused:window.MDCEffects?.paused};
        }""")
        details['traceback'] = traceback.format_exc()
        print('BROWSER FAILURE STATE\n' + json.dumps(details, ensure_ascii=False, indent=2), flush=True)
        output = root / 'reports' / 'browser-revision'
        output.mkdir(parents=True, exist_ok=True)
        (output / 'failure.json').write_text(json.dumps(details, ensure_ascii=False, indent=2))
        page.screenshot(path=str(output / 'failure.png'), full_page=True)
    except Exception as error:
        print(f'Could not capture extra browser diagnostics: {error}', flush=True)


root = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(root / 'dist')))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
try:
    with sync_playwright() as p:
        browser = launch(p)
        page = None
        try:
            check_stable_first_paint(browser, url)
            check_blog_filters(browser, url)
            check_menu(browser, url)
            for width, height in [(1440, 900), (390, 844)]:
                context = browser.new_context(viewport={'width': width, 'height': height}, reduced_motion='reduce')
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                dialog = page.locator('#geometry-dialog')
                monitor_retired_assets(page, errors)
                # Reproduce an upgrade while preserving the independent UI setting.
                page.add_init_script("""if (location.pathname.endsWith('/index.html')) {
                    localStorage.setItem('manifold-music-volume', '0.5');
                    localStorage.setItem('manifold-music-loop', 'off');
                    sessionStorage.setItem('manifold-music-position-v2', '68');
                    localStorage.setItem('mdc-sound-volume', '0.37');
                }""")
                for prefix in ['', 'en/']:
                    print(f'Reduced motion: {width}x{height}, {prefix or "it"}', flush=True)
                    page.goto(url + prefix + 'index.html')
                    expect(page.locator('h1')).to_be_visible()
                    assert fits(page), page.url
                    check_preferences(page, bool(prefix))
                    check_mesh_home(page, bool(prefix))
                    check_bench(page, url + prefix, bool(prefix))
                    page.goto(url + prefix + 'index.html')
                    check_home_and_search(page, url + prefix)
                    page.goto(url + prefix + 'esperimenti.html')
                    for slider in page.locator('[data-experiment] input[type=range]').all():
                        slider.focus()
                        slider.press('ArrowRight')
                    expect(page.locator('[data-experiment]')).to_have_count(3)
                    expect(page.locator('#decision [data-plot-lines] path').first).to_be_attached()
                    page.locator('#decision-threshold').press('End')
                    expect(page.locator('#decision [data-experiment-result]')).to_contain_text(
                        'Class 0' if prefix else 'Classe 0'
                    )
                    check_teaching_features(page, url + prefix)
                    page.goto(url + prefix + 'laboratori.html')
                    check_lab_models(page)
                    check_no_player(page)
                    page.goto(url + prefix + 'articolo-la-liberta-dei-rami.html')
                    expect(page.locator('.coast-figure')).to_be_visible()
                    expect(page.locator('.coast-figure .coast-key')).to_have_count(2)
                    assert fits(page), page.url
                    page.goto(url + prefix + 'geometrie.html')
                    check_mesh_gallery(page)
                    check_theme_objects(page)
                    check_no_player(page)
                    page.locator('[data-carbon-lattice]').first.scroll_into_view_if_needed()
                    expect(page.locator('[data-carbon-lattice] canvas')).to_have_count(0)
                    expect(page.locator('[data-geometry-open]')).to_have_count(28)
                    for card in page.locator('[data-geometry-open]').all():
                        model = card.get_attribute('data-geometry-open')
                        print(f'  Reduced geometry: {model}', flush=True)
                        card.click()
                        expect_geometry_motion(page, dialog, reduced=True, english=bool(prefix))
                        expect_manual_orientation(page, dialog)
                        dialog.locator('[data-geo-close]').click()
                        expect(card).to_be_focused()
                    # The atlas retains hidden preset sources while the dialog owns the active controls.
                    schwarzite = page.locator('[data-geometry-open="schwarzite-neck"]')
                    schwarzite.click()
                    expect_geometry_motion(page, dialog, reduced=True, english=bool(prefix))
                    for preset in ['schwarzite-sections', 'schwarzite-lattice', 'schwarzite-neck']:
                        select_geometry_preset(page, dialog, preset)
                        expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-disabled', 'true')
                        expect_manual_orientation(page, dialog)
                    dialog.locator('[data-geo-close]').click()
                    expect(schwarzite).to_be_focused()
                    # Reopening replaces the live controls rather than accumulating another set.
                    schwarzite.click()
                    expect_geometry_motion(page, dialog, reduced=True, english=bool(prefix))
                    expect(dialog.locator('[data-geo-presets]')).to_have_count(1)
                    expect(dialog.locator('[data-geo-preset]')).to_have_count(3)
                    select_geometry_preset(page, dialog, 'schwarzite-sections')
                    dialog.locator('[data-geo-close]').click()
                    # A new opening follows the current media preference, in both languages.
                    page.emulate_media(reduced_motion='no-preference')
                    schwarzite.click()
                    expect_geometry_motion(page, dialog, reduced=False, english=bool(prefix))
                    for preset in ['schwarzite-sections', 'schwarzite-lattice', 'schwarzite-neck']:
                        select_geometry_preset(page, dialog, preset)
                    expect_manual_orientation(page, dialog)
                    dialog.locator('[data-geo-close]').click()
                    page.emulate_media(reduced_motion='reduce')
                    page.goto(url + prefix + 'tema-cybersecurity.html')
                    graph = page.locator('[data-cyber-open]')
                    expect(graph).to_have_count(1)
                    expect(graph.locator('.cyber-node')).to_have_count(96)
                    assert graph.locator('.cyber-node.is-hit').count() > 0
                    assert graph.locator('.cyber-node:not(.is-hit)').count() > 0
                    assert graph.locator('svg text, input, select, button').count() == 0
                    assert fits(page), page.url
                    graph.click()
                    expect(page.locator('#cyber-dialog')).to_be_visible()
                    expect(page.locator('#cyber-title')).to_have_text(
                        'Graph theory and cyber-attacks' if prefix else 'Teoria dei grafi e cyber-attacchi'
                    )
                    page.keyboard.press('Escape')
                    expect(graph).to_be_focused()
                    page.goto(
                        url
                        + prefix
                        + 'corso-quantum-post-quantum-computing-2026-2027.html#argomento-quantum-2026-2027-modulo-01-96'
                    )
                    expect(page.locator('#argomento-quantum-2026-2027-modulo-01-96')).to_be_visible()
                    assert fits(page), page.url
                    # The scientific viewer exports models without loading the mesh catalogue.
                    wait_for_renderer(page, '() => typeof window.MDCSaveMeshFile === "function"', 'Missing exporter')
                    expect(page.locator('script[src*="/mesh-viewer-"]')).to_have_count(0)
                    expect(page.locator('script[src*="/profile-models-"]')).to_have_count(0)
                    page.goto(url + prefix + 'cv.html')
                    if width == 390:
                        menu = page.locator('[data-menu]')
                        menu.press('Enter')
                        expect(page.locator('#primary-nav a').first).to_be_focused()
                        page.keyboard.press('Tab')
                        expect(page.locator('#primary-nav a').nth(1)).to_be_focused()
                        page.keyboard.press('Escape')
                        expect(menu).to_be_focused()
                    figures = page.locator('[data-profile-mesh]')
                    assert figures.count() > 1
                    assert fits(page), page.url
                    flow = page.locator('#percorso-vinyasa .asana-figure')
                    expect(flow).to_have_count(3)
                    expect(flow.first).to_have_attribute(
                        'href', re.compile(('/en/' if prefix else 'Philosophandi/') + '#asana-chaturanga-dandasana$')
                    )
                    # The three figures stand on one line and keep one scale.
                    boxes = [flow.nth(i).locator('svg').bounding_box() for i in range(3)]
                    assert len({round(b['width']) for b in boxes}) == 1, boxes
                    wait_for_renderer(page, '() => Boolean(window.MDCProfileMeshes)', 'Profile models failed to load')
                    for runtime in ['mesh-export', 'mesh-viewer', 'profile-models']:
                        expect(page.locator('script[src*="/' + runtime + '-"]')).to_have_count(1)
                    board = page.locator('#sicurezza-sistemi [data-profile-mesh="profilo-calcolatore"]')
                    board.click()
                    viewer = page.locator('#mesh-dialog')
                    expect(viewer.locator('.mesh-details h3')).to_have_text(
                        'Computer architecture' if prefix else 'Architettura di un calcolatore'
                    )
                    mesh_frames(viewer, 1)
                    bounds = viewer.bounding_box()
                    assert bounds and bounds['y'] >= -1 and bounds['y'] + bounds['height'] <= height + 1, bounds
                    page.keyboard.press('Escape')
                    expect(board).to_be_focused()
                    figures.first.click()
                    expect(viewer).to_be_visible()
                    expect(viewer.locator('[data-mesh-export="stl"]')).to_have_text(
                        'STL · surfaces only' if prefix else 'STL · solo superfici'
                    )
                    title = viewer.locator('.mesh-details h3').inner_text()
                    first = mesh_frames(viewer, 1)
                    viewer.locator('[data-mesh-tool="next"]').click()
                    expect(viewer.locator('.mesh-details h3')).not_to_have_text(title)
                    second = mesh_frames(viewer, 1, first)
                    viewer.locator('canvas:visible').press('ArrowRight')
                    mesh_frames(viewer, 1, second)
                    page.keyboard.press('Escape')
                    expect(figures.first).to_be_focused()
                    gallery = page.locator('.profile-practice-photos [data-travel-photo]')
                    expect(gallery).to_have_count(2)
                    first_photo = page.locator('.profile-practice-photos figure').first
                    expect(first_photo.locator('svg')).to_have_count(0)
                    caption = first_photo.locator('figcaption').inner_text()
                    gallery.first.click()
                    lightbox = page.locator('#travel-lightbox')
                    expect(lightbox.locator('[data-travel-caption]')).to_have_text(caption)
                    expect(lightbox.locator('[data-travel-count]')).to_have_text('1 / 2')
                    lightbox.locator('[data-travel-next]').click()
                    expect(lightbox.locator('[data-travel-large]')).to_have_attribute(
                        'src', re.compile('yoga-estensione-studio.jpg$')
                    )
                    page.keyboard.press('Escape')
                    expect(gallery.first).to_be_focused()
                    page.locator('[data-open-search]').click()
                    page.locator('#dialog-search').fill('LaSalle')
                    result = page.locator('#dialog-results a[href*="tappetino.html#capitolo-"]').first
                    expect(result).to_be_visible()
                    result.click()
                    expect(page.locator('.science-figure')).to_have_count(44)
                    expect(page.locator('body > [role="status"]')).to_have_text(
                        'Balance on the Mat' if prefix else 'L’equilibrio sul tappetino'
                    )
                    page.locator('#figura-27 [data-science-figure]').click()
                    lightbox.locator('[data-travel-zoom]').click()
                    expect(lightbox.locator('figure')).to_be_focused()
                    page.keyboard.press('Escape')
                    expect(lightbox).to_be_hidden()
                    page.goto(url + prefix + 'cv.html')
                    page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
                    expect(page.locator('main details:not([open])')).to_have_count(0)
                    page.evaluate("window.dispatchEvent(new Event('afterprint'))")
                    check_no_player(page)
                if width == 1440:
                    run_path(str(root / 'tests' / 'browser-v4.py'))['check_v4'](page, url, mesh_frames)
                    check_no_player(page)
                    for retired in (
                        'musica.html',
                        'en/musica.html',
                        'audio/local-coordinates.mp3',
                        'audio/descending-fields.mp3',
                        'media/images/maglie/partitura.png',
                    ):
                        assert context.request.head(url + retired).status == 404, retired
                assert not errors, errors
                context.close()
        except Exception:
            if page is not None and not page.is_closed():
                report_failure(page)
            raise
        finally:
            browser.close()
finally:
    server.shutdown()
    server.server_close()
print('Desktop/mobile IT/EN search, experiments, reduced motion, focus, deep links and print passed.')

# Progressive routing must preserve opt-in preferences and reinitialise page controls.
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(root / 'dist')))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
try:
    with sync_playwright() as p:
        browser = launch(p)
        page = None
        try:
            context = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='no-preference')
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            dialog = page.locator('#geometry-dialog')
            monitor_retired_assets(page, errors)
            page.goto(url)
            expect(page.locator('dialog[open]')).to_have_count(0)
            expect(page.locator('.door-link').first).to_be_visible()
            expect(page.locator('.terminal-model img')).to_be_visible()
            check_no_player(page)
            assert page.evaluate('!window.MDCSound.enabled && !window.MDCSound.ready')
            toggle = page.locator('[data-sound-toggle]')
            toggle.click()
            expect(toggle).to_have_attribute('aria-pressed', 'true')
            page.locator('[data-effects-open]').click()
            slider = page.locator('[data-sound-volume]')
            slider.press('Home')
            slider.press('ArrowRight')
            expect(page.locator('[data-sound-volume-value]')).to_have_text('1%')
            page.locator('[data-effects-close]').click()
            origin = page.evaluate('performance.timeOrigin')
            page.locator('[data-menu]').click()
            page.locator('#primary-nav a[href="didattica.html"]').click()
            expect(page.locator('body')).to_have_attribute('data-page', 'didattica.html')
            assert page.evaluate('performance.timeOrigin') == origin
            check_no_player(page)
            assert page.evaluate('window.MDCSound.enabled && window.MDCSound.volume === 0.01')
            page.locator('.footer a[href="esperimenti.html"]').click()
            expect(page.locator('body')).to_have_attribute('data-page', 'esperimenti.html')
            expect(page.locator('#decision [data-plot-lines] path').first).to_be_attached()
            page.locator('#decision-threshold').press('End')
            expect(page.locator('#decision [data-experiment-result]')).to_contain_text('Classe 0')
            page.go_back()
            expect(page.locator('body')).to_have_attribute('data-page', 'didattica.html')
            page.go_forward()
            expect(page.locator('body')).to_have_attribute('data-page', 'esperimenti.html')
            assert page.evaluate('performance.timeOrigin') == origin
            page.locator('.footer a[href="geometrie.html"]').click()
            expect(page.locator('body')).to_have_attribute('data-page', 'geometrie.html')
            page.locator('[data-geometry-open]').first.click()
            expect(page.locator('#geometry-dialog')).to_be_visible()
            expect_geometry_motion(page, dialog, reduced=False)
            dialog.locator('[data-geo-close]').click()
            page.locator('.brand').first.click()
            expect(page.locator('body')).to_have_attribute('data-page', 'index.html')
            expect(page.locator('dialog[open]')).to_have_count(0)
            expect(page.locator('html.opening, html.reopening')).to_have_count(0, timeout=10000)
            check_no_player(page)
            assert page.evaluate('window.MDCSound.enabled && window.MDCSound.volume === 0.01')
            assert page.evaluate('window.MDCNavigation.stats.visits') >= 6
            assert page.evaluate('window.MDCNavigation.stats.fallbacks') == 0
            ids = page.locator('[id]').evaluate_all('(nodes)=>nodes.map(n=>n.id)')
            assert len(ids) == len(set(ids))
            assert fits(page), page.url
            page.locator('[data-open-search]').click()
            page.locator('#dialog-search').fill('ransomware')
            page.locator('#dialog-results .search-row').first.click()
            expect(page.locator('body')).to_have_attribute('data-page', 'ricerca.html')
            expect(page.locator('#pub-03')).to_be_focused()
            page.locator('.brand').first.click()
            expect(page.locator('body')).to_have_attribute('data-page', 'index.html')
            # The persistent preferences remain usable after progressive navigation.
            page.locator('[data-effects-open]').click()
            expect(slider).to_have_value('1')
            expect(page.locator('[data-sound-volume-value]')).to_have_text('1%')
            page.locator('[data-effects-close]').click()
            toggle.click()
            check_no_player(page)
            expect(page.locator('[data-sound-toggle]')).to_have_attribute('aria-pressed', 'false')
            # The scientific models live in the atlas. Check autoplay after progressive navigation.
            page.locator('.footer a[href="geometrie.html"]').click()
            expect(page.locator('body')).to_have_attribute('data-page', 'geometrie.html')
            carbon = page.locator('[data-geometry-open="fullerene-cage"]')
            carbon.scroll_into_view_if_needed()
            expect(carbon).to_have_attribute('data-geometry-motion', 'running')
            carbon.click()
            expect_geometry_motion(page, dialog, reduced=False)
            page.emulate_media(reduced_motion='reduce')
            expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-disabled', 'true')
            expect_manual_orientation(page, dialog)
            page.emulate_media(reduced_motion='no-preference')
            expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-disabled', 'false')
            expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-pressed', 'false')
            dialog.locator('[data-geo-spin]').click()
            expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-pressed', 'true')
            phase = page.evaluate('MDCGeometryDebug.viewer.motionTime')
            wait_for_light_change(page, phase)
            dialog.locator('[data-geo-right]').click()
            expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-pressed', 'false')
            assert page.evaluate('MDCGeometryDebug.viewer.raf===0')
            dialog.locator('[data-geo-close]').click()
            expect(carbon).to_have_attribute('data-geometry-motion', 'running')
            page.emulate_media(reduced_motion='reduce')
            expect(carbon).to_have_attribute('data-geometry-motion', 'paused')
            page.emulate_media(reduced_motion='no-preference')
            expect(carbon).to_have_attribute('data-geometry-motion', 'running')
            page.locator('#maglie [data-mesh-open="cresta"]').scroll_into_view_if_needed()
            expect(page.locator('[data-carbon-lattice] canvas')).to_have_count(0)
            page.locator('[data-menu]').click()
            page.locator('#primary-nav a[href="ricerca.html"]').click()
            expect(page.locator('body')).to_have_attribute('data-page', 'ricerca.html')
            expect(page.locator('main [data-mesh-open="costa"]')).to_be_visible()
            print('Animated geometry catalogue: IT, 390x844', flush=True)
            # Every volumetric family uses the same bounded preview pool and modal renderer.
            page.locator('.footer a[href="geometrie.html"]').click()
            expect(page.locator('body')).to_have_attribute('data-page', 'geometrie.html')
            bilayer = page.locator('[data-geometry-open="bilayer-nanoflake"]')
            bilayer.scroll_into_view_if_needed()
            expect(bilayer).to_have_attribute('data-geometry-motion', 'running')
            for model in [
                'markov-network',
                'program-flow',
                'decision-surface',
                'entropy-trace',
                'gyroid',
                'schwarz-p',
                'schwarz-d',
                'vibrational-mode',
                'schwarz-network',
                'bloch-sphere',
                'interference',
                'quantum-circuit',
                'lattice',
                'stochastic-paths',
                'gaussian-density',
                'covariance',
                'sierpinski',
                'menger',
                'mobius',
                'helicoid',
                'catenoid',
                'torus',
            ]:
                print(f'  Geometry: {model}', flush=True)
                card = page.locator(f'[data-geometry-open="{model}"]')
                card.scroll_into_view_if_needed()
                expect(card).to_have_attribute('data-geometry-motion', 'running', timeout=10000)
                assert page.locator('[data-geometry-ambient] canvas').count() <= 3
                card.click()
                expect(page.locator('#geometry-dialog')).to_be_visible()
                assert page.locator('#geometry-dialog').evaluate('(dialog)=>dialog.scrollTop') == 0
                expect_geometry_motion(page, dialog, reduced=False)
                expect(dialog.locator('#geometry-stage canvas')).to_have_count(1)
                expect(dialog.locator('[data-geo-legend]:visible')).to_have_count(1)
                expect(dialog.locator('h2')).to_have_count(1)
                expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-pressed', 'true')
                dialog.locator('[data-geo-right]').click()
                expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-pressed', 'false')
                dialog.locator('[data-geo-close]').click()
            page.locator('[data-geometry-open="julia"]').click()
            expect_geometry_motion(page, dialog, reduced=False, auto=False)
            expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-pressed', 'false')
            dialog.locator('[data-geo-view="side"]').click()
            dialog.locator('[data-geo-view="front"]').click()
            expect(dialog.locator('[data-geo-spin]')).to_have_attribute('aria-pressed', 'false')
            dialog.locator('[data-geo-close]').click()
            page.locator('[data-geometry-open="schwarzite-neck"]').click()
            expect_geometry_motion(page, dialog, reduced=False)
            for preset in ['schwarzite-sections', 'schwarzite-lattice', 'schwarzite-neck']:
                select_geometry_preset(page, dialog, preset)
            dialog.locator('[data-geo-style]').select_option('wire')
            expect(dialog.locator('.geometry-legend')).to_be_hidden()
            expect(dialog.locator('[data-geo-style-help]')).to_contain_text('suddivisione del modello')
            dialog.locator('[data-geo-style]').select_option('surface')
            expect(dialog.locator('[data-geo-legend]:visible')).to_have_count(1)
            dialog.locator('[data-geo-close]').click()
            assert not errors, errors
            context.close()
        except Exception:
            if page is not None and not page.is_closed():
                report_failure(page)
            raise
        finally:
            browser.close()
finally:
    server.shutdown()
    server.server_close()
print(
    'Entry, opt-in effects, retired asset cleanup, navigation/history, carbon/security autoplay and motion preferences passed.'
)
