"""Exercise the picture sources in a raw README, then test the local comparison."""
from xml.etree import ElementTree
from playwright.sync_api import sync_playwright
from markup import ROOT, COVERS, PROJECTS, URL, localize

OUT = ROOT / '.preview' / 'city'
SIZES = [(320,238), (390,308), (600,518), (601,519), (768,459), (1024,650), (1280,846)]


def examine(page, theme, mobile, still):
    rows = page.evaluate("""async () => {
        await Promise.all([...document.images].map(i=>i.decode()))
        return [...document.images].map(i=>{
            const {x,y,width,bottom}=i.getBoundingClientRect()
            return [i.currentSrc.split('/').pop(), x, y, width, bottom, i.alt]
        })
    }""")
    assert len(rows)==len(PROJECTS)
    layout = {}
    total = 0
    for file,x,y,width,bottom,alt in rows:
        assert alt and ('-mobile' in file)==mobile and theme in file, file
        assert ('-still' in file) == (still and file.startswith(('district-', 'stack-')))
        path = (OUT if file.startswith('district-') else COVERS) / file
        if file.startswith('district-'):
            assert 'profile views</title>' in path.read_text('utf-8')
        if path.suffix=='.svg':
            ElementTree.parse(path)
            assert ('<animate' in path.read_text('utf-8')) != still
        total += path.stat().st_size
        layout.setdefault(y, []).append((width,bottom))
    assert [len(v) for v in layout.values()]==[1,1,2,2,4,3]
    # Check actual hit targets on each lower cover and both buttons without navigating.
    targets = page.evaluate("""mobile => {
        const imgs = document.images
        return [4, 5].flatMap(index => {
            const rect = imgs[index].getBoundingClientRect()
            const at = (x, y) => document.elementFromPoint(
                rect.x + x * rect.width, rect.y + y * rect.height
            ).closest('a').getAttribute('href')
            const buttonY = mobile ? 133 / 111 : 133 / 102
            return [at(.83, .5), at(mobile ? .34 : .58, buttonY), at(.85, buttonY)]
        })
    }""", mobile)
    links = {name: url for name, _, url, _ in PROJECTS}
    assert targets == [links[key] for name in ('expenses', 'restaurant')
                       for key in (name, name, name + '-code')], targets
    prev=0
    for y, group in layout.items():
        assert abs(prev-y)<.18, (prev,y)
        assert abs(sum(w for w,b in group)-rows[0][3])<.18
        prev = max(b for w,b in group)
    return round(prev), total


def check():
    with sync_playwright() as p:
        browser=p.chromium.launch()
        page=browser.new_page()
        page.route('https://**/*',lambda route:route.abort())
        page.goto((ROOT/'README.md').as_uri())
        body=(ROOT/'README.md').read_text('utf-8')
        assert len(set(URL.findall(body))) == 8
        body=localize(body, '.preview/city/')
        page.set_content('<style>body,p{margin:0}img{max-width:100%}</style><article>'+body+'</article>')
        expected={url for _,_,url,_ in PROJECTS if url}
        assert set(page.locator('a').evaluate_all('els=>els.map(a=>a.getAttribute("href"))'))==expected
        for theme in ('dark','light'):
            for still in (True,False):
                page.emulate_media(color_scheme=theme,reduced_motion='reduce' if still else 'no-preference')
                for vw,width in SIZES:
                    page.set_viewport_size({'width':vw,'height':1400})
                    page.locator('article').evaluate('(el,w)=>el.style.width=w+"px"',width)
                    page.wait_for_timeout(72)
                    height,total=examine(page,theme,vw<=600,still)
                    if vw in (390,1280):
                        print(theme,vw,still,height,total)
                for i in range(2):
                    panel=page.locator('img').nth(i)
                    a=panel.screenshot()
                    page.wait_for_timeout(240)
                    assert (a==panel.screenshot())==still
        page.goto((OUT/'index.html').as_uri())
        for design in ('city','coast'):
            for theme in ('dark','light'):
                for size in ('desktop','mobile'):
                    for value in (design,theme,size):
                        page.locator(f'button[value="{value}"]').click()
                    page.evaluate('async()=>await Promise.all([...document.images].map(i=>i.decode()))')
                    assert page.locator('img').count()==(len(PROJECTS) if design=='city' else 16)
                    first=page.locator('img').first.get_attribute('src')
                    if design=='city':
                        assert f'{theme}-{size}' in first,first
                        page.locator('article').screenshot(path=str(OUT/f'city-{theme}-{size}.png'))
                    print(design,theme,size,page.locator('article').bounding_box()['height'])
        browser.close()


if __name__=='__main__':
    check()
