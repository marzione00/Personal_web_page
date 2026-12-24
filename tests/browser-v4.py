"""4.0 integration checks, run inside browser-revision.py's local HTTP session."""

import json
from struct import unpack_from
from playwright.sync_api import expect
from browser_support import MODULES, STUDIES, fits


def check_study_plan(page, base):
    course = 'corso-quantum-post-quantum-computing-2026-2027.html'
    page.goto(base + course)
    plan = page.locator('[data-study-workbench]')
    rows = page.locator('[data-plan-module]:visible')
    expect(rows).to_have_count(MODULES)
    expect(plan.locator('progress')).to_have_js_property('value', 0)
    rows.first.locator('[data-plan-mark]').check()
    rows.first.locator('[data-plan-done]').check()
    expect(plan.locator('progress')).to_have_js_property('value', 1)
    expect(plan.locator('[data-plan-next]')).to_have_attribute('href', course + '#lezione-quantum-2026-2027-modulo-02')
    page.goto(base + 'en/' + course)
    expect(rows.first.locator('[data-plan-mark]')).to_be_checked()
    expect(rows.first.locator('[data-plan-done]')).to_be_checked()
    expect(plan.locator('[data-plan-saved] a')).to_have_attribute(
        'href', course + '#lezione-quantum-2026-2027-modulo-01'
    )
    plan.locator('[data-plan-search]').fill('onde interferenza')
    anchor = 'argomento-quantum-2026-2027-modulo-01-96'
    target = f'[data-plan-results] a[href$="#{anchor}"]'
    jump = plan.locator(target)
    expect(jump).to_contain_text('Waves and interference')
    expect(plan.locator(target + ' + a')).to_have_attribute('href', page.locator(f'#{anchor} a').get_attribute('href'))
    jump.click()
    expect(page.locator('#' + anchor)).to_be_visible()
    expect(page.locator('.study-map[open] #' + anchor)).to_have_count(1)


def check_publication_map(page, base):
    page.goto(base + 'ricerca.html')
    graph = page.locator('[data-rm-graph]')
    expect(graph).to_be_visible()
    records = page.locator('[data-rm-record]').evaluate_all('nodes => nodes.map(n => JSON.parse(n.dataset.rmRecord))')
    nodes = graph.locator('[data-rm-node]:visible')
    expect(nodes).to_have_count(len(records))
    nodes.nth(1).press('Enter')
    expect(nodes.nth(1)).to_have_attribute('aria-pressed', 'true')
    selected = nodes.nth(1).get_attribute('data-rm-node')
    expect(graph.locator('[data-rm-jump]')).to_have_attribute('href', 'ricerca.html#' + selected)
    transform = nodes.first.get_attribute('transform')
    graph.locator('[data-rm-right]').click()
    expect(nodes.first).not_to_have_attribute('transform', transform)
    topic = graph.locator('[data-rm-topic]')
    topic.select_option(index=1)
    area = topic.input_value()
    matched = [r for r in records if area in r['areas']]
    assert 0 < len(matched) < len(records)
    expect(nodes).to_have_count(len(matched))
    year = matched[0]['year']
    graph.locator(f'[data-rm-year="{year}"]').click()
    expected = sorted(r['id'] for r in matched if r['year'] == year)
    assert sorted(nodes.evaluate_all('ns => ns.map(n => n.dataset.rmNode)')) == expected
    graph.locator('[data-rm-reset]').click()
    expect(nodes).to_have_count(len(records))


def check_glb(page, dialog, depth):
    with page.expect_download(timeout=5000) as pending:
        dialog.locator('[data-mesh-export="glb"]:visible').click()
    download = pending.value
    assert download.suggested_filename == 'vortice.glb'
    raw = download.path().read_bytes()
    magic, version, length, size, kind = unpack_from('<4sIII4s', raw)
    assert (magic, version, length, kind) == (b'glTF', 2, len(raw), b'JSON')
    model = json.loads(raw[20 : 20 + size])
    assert model['nodes'][0]['name'] == 'vortice'
    assert unpack_from('<I4s', raw, 20 + size) == (len(raw) - 28 - size, b'BIN\x00')
    # GLB uses Y up. The centre of the funnel should reflect the live depth.
    accessor = model['accessors'][model['meshes'][0]['primitives'][0]['attributes']['POSITION']]
    assert accessor['type'] == 'VEC3' and accessor['count'] > 3
    assert abs(accessor['min'][1] - (1.4 - float(depth))) < 1e-5


def check_atlas(page, base, mesh_frames):
    page.goto(base + 'geometrie.html')
    filters = page.locator('[data-atlas-filter]')
    cards = page.locator('.mesh-study:visible')
    filters.locator('[name=family]').select_option('mesh')
    expect(cards).to_have_count(STUDIES)
    expect(page.locator('[data-geometry-open]:visible')).to_have_count(0)
    filters.locator('[name=discipline]').select_option('spazio')
    expect(cards).to_have_count(4)
    expect(page.locator('.object-opening')).to_be_hidden()
    filters.locator('[name=discipline]').select_option('fisica')
    expect(page.locator('#maglia-basalto')).to_be_hidden()
    expect(cards).to_have_count(4)
    filters.locator('[name=model]').fill('vortice')
    expect(cards).to_have_count(1)
    expect(cards).to_have_attribute('id', 'maglia-vortice')
    page.locator('#maglia-vortice [data-mesh-open]').click()
    dialog = page.locator('#mesh-dialog')
    expect(dialog).to_be_visible()
    slider = dialog.locator('[data-mesh-parameter]:visible')
    style = dialog.locator('[data-mesh-style]:visible')
    before = mesh_frames(dialog, 1)
    old = slider.input_value()
    slider.press('End')
    depth = slider.input_value()
    assert depth != old and depth == slider.get_attribute('max')
    mesh_frames(dialog, 1, before)
    check_glb(page, dialog, depth)
    style.select_option('2')
    dialog.locator('canvas:visible').press('ArrowRight')
    dialog.locator('[data-mesh-tool="share"]').click()
    link = dialog.locator('[data-mesh-link]')
    expect(link).to_be_visible()
    share = link.input_value()
    assert share.startswith(base + 'geometrie.html#mesh3d=vortice,')
    # Open a fresh document. A hash-only navigation could retain a live viewer.
    page.goto('about:blank')
    page.goto(share)
    expect(dialog).to_be_visible()
    expect(slider).to_have_value(depth)
    expect(style).to_have_value('2')
    mesh_frames(dialog, 1)
    dialog.locator('[data-mesh-tool="share"]').click()
    expect(link).to_have_value(share)
    dialog.locator('[data-mesh-tool="close"]').click()
    return share


def check_repeat_navigation(page, base, share):
    # A model shared on a route with no inline meshes must load on its own.
    page.set_viewport_size({'width': 320, 'height': 740})
    page.goto(base + 'licenza.html#' + share.split('#')[1])
    dialog = page.locator('#mesh-dialog')
    expect(dialog).to_be_visible()
    expect(dialog.locator('[data-mesh-style]:visible')).to_have_value('2')
    assert fits(page), page.url
    dialog.locator('[data-mesh-tool="close"]').click()
    expect(dialog.locator('canvas')).to_have_count(0)
    origin = page.evaluate('performance.timeOrigin')
    visits = page.evaluate('MDCNavigation.stats.visits')
    overlays = page.locator('dialog').evaluate_all('ds => ds.map(d=>d.id)')
    for _ in range(2):
        for route, style in [('geometrie', 'atlas-studies'), ('esperimenti', 'experiments'), ('contatti', None)]:
            file = route + '.html'
            page.locator(f'.footer a[href="{file}"]').click()
            expect(page.locator('body')).to_have_attribute('data-page', file)
            visits += 1
            assert page.evaluate('performance.timeOrigin') == origin
            assert page.evaluate('MDCNavigation.stats.visits') == visits
            assert page.locator('dialog').evaluate_all('ds => ds.map(d=>d.id)') == overlays
            expect(page.locator('dialog[open], dialog canvas, main canvas.geometry-canvas')).to_have_count(0)
            styles = page.locator('main link[rel="stylesheet"]')
            expect(styles).to_have_count(int(bool(style)))
            if style:
                expect(page.locator(f'main link[href*="assets/{style}-"]')).to_have_count(1)
            assert page.evaluate('''() => {
                const scripts = [...document.scripts].filter(s => s.src).map(s => s.src);
                const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
                return scripts.length === new Set(scripts).size && ids.length === new Set(ids).size;
            }''')
            if route == 'geometrie':
                form = page.locator('[data-atlas-filter]')
                expect(form).to_be_visible()
                expect(form).to_have_css('display', 'grid')
                expect(form.locator('[name=model]')).to_have_value('')
                expect(page.locator('.mesh-study:visible')).to_have_count(STUDIES)
                form.locator('[name=model]').fill('vortice')
                expect(page.locator('.mesh-study:visible')).to_have_count(1)
            if route == 'esperimenti':
                expect(page.locator('#vortice')).to_have_css('display', 'grid')
                page.locator('#vortice [data-mesh-open]').click()
                expect(page.locator('dialog[open]')).to_have_count(1)
                expect(dialog.locator('canvas')).to_have_count(1)
                dialog.locator('[data-mesh-tool="compare"]').click()
                expect(dialog.locator('canvas:visible')).to_have_count(2)
                page.keyboard.press('Escape')
                expect(dialog.locator('canvas')).to_have_count(0)
            assert fits(page), page.url
    assert page.evaluate('MDCNavigation.stats.fallbacks') == 0


def check_v4(page, base, mesh_frames):
    check_study_plan(page, base)
    check_publication_map(page, base)
    share = check_atlas(page, base, mesh_frames)
    check_repeat_navigation(page, base, share)
    print('Study plan, publication map, atlas filters, GLB and shared mesh view passed.', flush=True)
