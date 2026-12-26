"""Standalone Playwright checks for locally generated site assets."""

import json
from playwright.sync_api import sync_playwright, expect
from browser_support import R, setup, launch, wait_until, live

for directory in ['reports', 'anteprime']:
    (R / directory).mkdir(exist_ok=True)
checks = []


def check(name, ok):
    checks.append({'name': name, 'passed': bool(ok)})


with sync_playwright() as pw:
    b = launch(pw, webgl=True)
    page = b.new_page(viewport={'width': 1440, 'height': 950})
    # The software graphics card of the tests is slow, and the drawing leaves slow cards alone: here it takes this one.
    page.add_init_script("""const context = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, options) {
            return context.call(this, type, options && {...options, failIfMajorPerformanceCaveat: false});
        };
        const extension = WebGL2RenderingContext.prototype.getExtension;
        WebGL2RenderingContext.prototype.getExtension = function (name) {
            return name === 'WEBGL_debug_renderer_info' ? null : extension.call(this, name);
        };""")
    errors, req = setup(page, 'geometrie.html')
    a = page.locator('[data-geometry-open="markov-network"]')
    a.scroll_into_view_if_needed()
    expect(a).to_have_attribute('data-geometry-motion', 'running', timeout=10000)
    check(
        'ambient 2D and WebGL both exist',
        a.locator('canvas.geometry-canvas').count() == 1 and page.locator('canvas.matrix-ambient').count() == 1,
    )
    a.click()
    live(page)
    check('3D modal pauses ambient', not page.evaluate('MDCMatrixDebug.active'))
    angle = page.evaluate('MDCGeometryDebug.viewer.angle[1]')
    page.locator('[data-geo-right]').click()
    check('3D rotation controls remain effective', page.evaluate('MDCGeometryDebug.viewer.angle[1]') != angle)
    check('the drawing uses the graphics card', page.evaluate('MDCDrawing.accelerated'))
    lit = """MDCDrawing.pixels(
        MDCGeometryDebug.viewer.scenes.solid, {w: 300, h: 200, yaw: 0.4, pitch: 0.5}
    ).filter((v, i) => i % 4 === 1 && v > 100).length"""
    check('the graphics card draws the model', page.evaluate(lit) > 300)
    page.keyboard.press('Escape')
    wait_until(page, 'MDCMatrixDebug.active')
    check('closing 3D resumes ambient', page.evaluate('MDCMatrixDebug.active'))
    check('no runtime errors', not errors)
    b.close()
report = {
    'passed': sum(x['passed'] for x in checks),
    'failed': sum(not x['passed'] for x in checks),
    'checks': checks,
    'method': 'Headless Chromium + SwiftShader. 2D acceleration disabled in the test process only.',
}
(R / 'reports/browser-ambient-webgl.json').write_text(json.dumps(report, indent=2) + '\n')
print(report)
raise SystemExit(bool(report['failed']))
