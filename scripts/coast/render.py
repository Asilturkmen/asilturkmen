"""Build GitHub-ready art locally. Serve modules from disk only, without a listening port."""
import argparse
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ORIGIN = 'https://art.local/'
SECTIONS = ['coast', 'work', 'dictionary', 'game', 'expenses', 'restaurant', 'links', 'night']
TYPES = {'.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json',
         '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png'}
PAGE = """<!doctype html><meta charset="utf-8"><script type="importmap">
{"imports":{"three":"/node_modules/three/build/three.module.js"}}
</script><script type="module">import {draw} from '/scripts/coast/profile.js'; window.draw=draw</script>"""


def serve(route):
    url = route.request.url
    if url == ORIGIN:
        return route.fulfill(content_type='text/html', body=PAGE)
    if url.startswith(ORIGIN):
        path = (ROOT / url[len(ORIGIN):]).resolve()
        if ROOT in path.parents and path.suffix in TYPES and path.is_file():
            return route.fulfill(content_type=TYPES[path.suffix], body=path.read_bytes())
    route.abort()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('sections', nargs='*', default=SECTIONS)
    args = ap.parse_args()
    for section in args.sections:
        if section not in SECTIONS:
            ap.error(f'Unknown section {section!r}. Choose from {", ".join(SECTIONS)}.')
    out = ROOT / 'assets' / 'coast'
    out.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--disable-gpu-watchdog'])
        page = browser.new_page()
        page.route('**/*', serve)
        page.on('pageerror', lambda e: print('ERROR', e))
        page.on('console', lambda m: print(m.text[:800]) if m.type == 'error' else None)
        page.goto(ORIGIN)
        page.wait_for_function('!!window.draw', timeout=5000)
        for name in args.sections:
            for filename, value in page.evaluate('(name)=>window.draw(name)', name).items():
                data = value.encode() if filename.endswith('.svg') else base64.b64decode(value.split(',')[1])
                (out / filename).write_bytes(data)
                print(filename, len(data), flush=True)
        browser.close()


if __name__ == '__main__':
    main()
