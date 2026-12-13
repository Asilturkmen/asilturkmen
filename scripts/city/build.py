"""Build the Commit City profile. No network or public server is used."""
import base64
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from markup import TEMPLATES, publish_local

ROOT = Path(__file__).resolve().parents[2]
DEST = ROOT / 'assets' / 'city'
ORIGIN = 'https://city.local/'
TYPES = {'.js':'text/javascript', '.json':'application/json', '.woff2':'font/woff2',
         '.jpg':'image/jpeg', '.png':'image/png', '.webp':'image/webp'}
PAGE = """<!doctype html><meta charset="utf-8"><script type="importmap">
{"imports":{"three":"/node_modules/three/build/three.module.js"}}
</script><script type="module">import {draw} from '/scripts/city/layout.js'
import {district} from '/scripts/city/district.js'
window.district=district; window.draw=draw</script>"""


def local(route):
    url = route.request.url
    if url == ORIGIN:
        return route.fulfill(content_type='text/html', body=PAGE)
    if url.startswith(ORIGIN):
        path = (ROOT / url[len(ORIGIN):]).resolve()
        if ROOT in path.parents and path.is_file() and path.suffix in TYPES:
            return route.fulfill(content_type=TYPES[path.suffix], body=path.read_bytes())
    route.abort()


def build():
    DEST.mkdir(exist_ok=True,parents=True)
    TEMPLATES.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
        page = browser.new_page()
        page.route('**/*', local)
        page.on('pageerror', lambda e: print(e))
        page.on('console', lambda msg: print(msg.text[:500]) if msg.type == 'error' else None)
        page.goto(ORIGIN)
        page.wait_for_function('!!window.draw',timeout=5000)
        if '--projects' not in sys.argv and '--layout' not in sys.argv:
            for time in ('day', 'night', 'dusk', 'dawn'):
                for season in ('winter', 'summer', 'spring', 'autumn'):
                    data = page.evaluate('args=>district(...args)', [time, season])
                    path = TEMPLATES / f'{time}-{season}.webp'
                    path.write_bytes(base64.b64decode(data.split(',')[1]))
                print(time, 'districts rendered', flush=True)
        for theme in ('dark','light'):
            for size in ('desktop','mobile'):
                art = page.evaluate('args=>draw(...args)', [theme, size, '--projects' in sys.argv])
                for filename, value in art.items():
                    data = value.encode() if filename.endswith('.svg') else base64.b64decode(value.split(',')[1])
                    directory = TEMPLATES if filename.startswith('district-') else DEST
                    (directory / filename).write_bytes(data)
                print(theme, size, len(art), flush=True)
        browser.close()
    publish_local()


if __name__ == '__main__':
    build()
