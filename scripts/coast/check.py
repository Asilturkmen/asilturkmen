"""Exercise the actual <picture> markup in Chromium, without network access."""
from pathlib import Path
from xml.etree import ElementTree
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '.preview'
SIZES = [(320, 238), (390, 308), (600, 518), (601, 519), (768, 459), (1024, 650), (1280, 846)]


def check_layout(page, viewport, width, reduced):
    page.set_viewport_size({'width': viewport, 'height': 2800})
    page.emulate_media(reduced_motion='reduce' if reduced else 'no-preference')
    page.locator('article').evaluate('(el,w) => el.style.width=w+"px"', width)
    page.wait_for_timeout(90)
    images = page.evaluate("""async () => {
        await Promise.all([...document.images].map(i=>i.decode()))
        return [...document.images].map(i=>{
            const {x, y, width, bottom} = i.getBoundingClientRect()
            return {file:i.currentSrc.split('/').pop(), x,y,width,bottom,alt:i.alt}
        })
    }""")
    assert len(images) == 16
    heights = {}
    total = 0
    for image in images:
        file = image['file']
        assert image['alt'] and ('-mobile' in file) == (viewport <= 600), file
        path = ROOT / 'assets' / 'coast' / file
        if path.suffix == '.svg':
            svg = ElementTree.parse(path)
            if file.startswith('night'):
                assert len(svg.findall('.//{*}text')) == 17
                translations = [el for el in svg.findall('.//{*}animateTransform')
                                if el.get('type') == 'translate' and el.get('dur') == '44.2s']
                assert len(translations) == (0 if reduced else 17)
            assert ('<animate' in path.read_text(encoding='utf-8')) != reduced, file
        total += path.stat().st_size
        heights.setdefault(image['y'], []).append(image)
    assert [len(row) for row in heights.values()] == [1, 1, 2, 2, 2, 4, 1, 3], heights
    bottom = 0
    for y, row in heights.items():
        assert abs(y - bottom) < 0.15, (y, bottom)
        assert abs(sum(i['width'] for i in row) - width) < .15, row
        bottom = max(i['bottom'] for i in row)
    print(f'{viewport:4} {width:4} reduced={reduced} {total:,} bytes')


def main():
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.route('https://**/*', lambda route: route.abort())
        page.goto((ROOT / 'README.coast.md').as_uri())
        body = (ROOT / 'README.coast.md').read_text(encoding='utf-8')
        page.set_content('<style>body,p {margin:0} img {max-width:100%}</style><article>' + body + '</article>')
        for reduced in (True, False):
            for viewport, width in SIZES:
                check_layout(page, viewport, width, reduced)
        urls = page.locator('article a').evaluate_all('(links) => links.map(a => a.href)')
        assert len(urls) == 15 and len(set(urls)) == 10
        assert all(url.startswith(('mailto:', 'https://')) for url in urls)
        bounds = page.locator('article').bounding_box()
        page.screenshot(path=str(OUT / 'postcard.png'), clip=bounds)
        for name in ('coast', 'work', 'night'):
            region = page.locator(f'img[src="assets/coast/{name}.svg"]')
            before = region.screenshot()
            page.wait_for_timeout(317)
            assert region.screenshot() != before, name
        browser.close()


if __name__ == '__main__':
    main()
