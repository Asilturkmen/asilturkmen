import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderCity } from '../../counter/city.js'

const { badge } = JSON.parse(readFileSync(new URL('../../counter/glyphs.json', import.meta.url), 'utf8'))

test('every layout fits the total and respects reduced motion', () => {
  for (const scheme of ['light', 'dark']) {
    for (const layout of ['desktop', 'mobile']) {
      for (const still of ['', '-still']) {
        const variant = scheme + '-' + layout + still
        const base = renderCity(variant, null)
        assert.ok(!base.includes('profile views'))
        for (const count of [0, 125, 9999999, Number.MAX_SAFE_INTEGER]) {
          const svg = renderCity(variant, count)
          assert.ok(svg.includes(count.toLocaleString('en-US') + ' profile views</title>'))
          const overlay = svg.slice(base.lastIndexOf('</svg>'))
          assert.equal(overlay.includes('begin="3s"'), !still)
          assert.ok(!/NaN|undefined/.test(overlay))
          const [, x, y, scale] = overlay.match(/translate\(([\d.]+) (\d+)\) scale\(([\d.]+)\)/)
          const [, labelX, labelScale] = [...overlay.matchAll(/translate\(([\d.]+) [\d.]+\) scale\(([\d.]+)\)/g)].at(-1)
          const end = Number(labelX) + badge.label.w * labelScale
          const mobile = layout === 'mobile'
          assert.equal(Number(y), mobile ? 25 : 214)
          assert.ok(Number(x) >= (mobile ? 270 : 159))
          assert.ok(Number(x) + end * scale <= (mobile ? 425.1 : 395))
        }
      }
    }
  }
})

test('one increment per request, read-only preview and a working city if Redis fails', async t => {
  process.env.KV_REST_API_URL = 'https://redis.invalid'
  process.env.KV_REST_API_TOKEN = 'local-test'
  process.env.VIEWS_KEY = 'profile:views'
  process.env.VIEWS_SEED = '0'
  const commands = []
  t.mock.method(globalThis, 'fetch', async (_, opts) => {
    commands.push(JSON.parse(opts.body))
    return Response.json({ result: 125 })
  })
  const { default: handler } = await import('../../counter/api/city.js')
  async function request(query, method = 'GET') {
    let body
    const headers = {}
    const res = {
      setHeader: (key, value) => { headers[key] = value },
      end: value => { body = value },
    }
    await handler({ url: '/api/city?v=' + query, method }, res)
    assert.equal(res.statusCode, 200)
    assert.match(headers['Content-Type'], /image\/svg\+xml/)
    assert.match(headers['Cache-Control'], /no-store/)
    return body
  }
  assert.equal(await request('light-mobile'), renderCity('light-mobile', 125))
  assert.equal(await request('dark-mobile-still&peek=1'), renderCity('dark-mobile-still', 125))
  assert.equal(await request('unknown', 'HEAD'), renderCity('dark-desktop', 125))
  assert.deepEqual(commands, [['INCR', 'profile:views'], ['GET', 'profile:views'], ['GET', 'profile:views']])
  t.mock.method(console, 'error', () => {})
  globalThis.fetch.mock.mockImplementation(async () => { throw new Error('offline') })
  assert.equal(await request('light-desktop-still'), renderCity('light-desktop-still', null))
})
