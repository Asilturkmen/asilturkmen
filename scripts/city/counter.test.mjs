import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { renderCity } from '../../counter/city.js'
import { calendar, conditions, forecast } from '../../counter/signals.js'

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
          const [, labelX, labelScale] = [
            ...overlay.matchAll(/translate\(([\d.]+) [\d.]+\) scale\(([\d.]+)\)/g),
          ].at(-1)
          const end = Number(labelX) + badge.label.w * labelScale
          const mobile = layout === 'mobile'
          assert.equal(Number(y), mobile ? 139 : 214)
          assert.ok(Number(x) >= (mobile ? 315 : 159))
          assert.ok(svg.includes(mobile ? 'translate(425 25)' : 'translate(980 17)'))
          assert.ok(Number(x) + end * scale <= (mobile ? 425.1 : 395))
        }
      }
    }
  }
})

test('one increment per request, read-only preview and a working city if Redis fails', async (t) => {
  process.env.KV_REST_API_URL = 'https://redis.invalid'
  process.env.KV_REST_API_TOKEN = 'local-test'
  process.env.VIEWS_KEY = 'profile:views'
  process.env.VIEWS_SEED = '0'
  const commands = []
  t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (url !== 'https://redis.invalid') return new Response('', { status: 503 })
    commands.push(JSON.parse(opts.body))
    return Response.json({ result: 125 })
  })
  const { default: handler } = await import('../../counter/api/city.js')
  async function request(query, method = 'GET') {
    let body
    const headers = {}
    const res = {
      setHeader: (key, value) => {
        headers[key] = value
      },
      end: (value) => {
        body = value
      },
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
  assert.deepEqual(commands, [
    ['INCR', 'profile:views'],
    ['GET', 'profile:views'],
    ['GET', 'profile:views'],
  ])
  t.mock.method(console, 'error', () => {})
  globalThis.fetch.mock.mockImplementation(async () => {
    throw new Error('offline')
  })
  assert.equal(await request('light-desktop-still'), renderCity('light-desktop-still', null))
})

test('the public calendar is joined by ID, including singular, zero and thousands', () => {
  const rows = Array.from({ length: 28 }, (_, i) => {
    const date = '2026-02-' + String(i + 1).padStart(2, '0')
    const label = ['No contributions', '1 contribution', '1,222 contributions'][i] || '2 contributions'
    return [
      '<td id="cell' + i + '" data-date="' + date + '"></td>',
      '<tool-tip for="cell' + i + '">' + label + ' on Monday</tool-tip>',
    ]
  })
  const days = calendar(
    rows.map((r) => r[0]).join('') +
      rows
        .reverse()
        .map((r) => r[1])
        .join(''),
  )
  assert.throws(() => calendar('not a calendar'))
  const result = conditions({ days }, new Date('2026-02-28T19:00Z'))
  assert.deepEqual(result.weeks, [1231, 14, 14, 14])
  assert.equal(result.today, 2)
  const midnight = conditions({ days }, new Date('2026-02-28T22:05Z'))
  assert.equal(midnight.time, '00:05')
  assert.equal(midnight.today, null)
  assert.deepEqual(midnight.weeks, result.weeks)
  assert.equal(midnight.season, 'spring')
})

test('Cyprus summer time, sunrise and cloud codes drive weather and light', () => {
  const date = '2026-07-10'
  const weather = forecast({
    current: { time: date + 'T05:00', weather_code: 63, temperature_2m: 23.7 },
    daily: { time: [date], sunrise: [date + 'T05:39'], sunset: [date + 'T20:00'] },
  })
  for (const [utc, phase] of [
    ['02:40', 'dawn'],
    ['07:00', 'day'],
    ['17:20', 'dusk'],
    ['20:15', 'night'],
  ]) {
    const state = conditions({ weather }, new Date(date + 'T' + utc + 'Z'))
    assert.equal(state.phase, phase)
    assert.equal(state.temp, 24)
    assert.equal(state.sky, 'rain')
    assert.equal(state.weeks, null)
    assert.equal(state.season, 'summer')
    assert.equal(state.time.slice(0, 2), String(Number(utc.slice(0, 2)) + 3).padStart(2, '0'))
  }
  assert.equal(conditions({}, new Date(date)).temp, null)
})

test('all sixteen textures are present, rain and moving traffic respect reduced motion', () => {
  for (const phase of ['day', 'dusk', 'night', 'dawn'])
    for (const season of ['winter', 'spring', 'summer', 'autumn']) {
      const state = { ...conditions(), phase, season, sky: 'rain', weeks: [0, 18, 77, 400], today: 37 }
      const svg = renderCity('light-mobile-still', 12, state)
      const markup = svg.replace(/base64,[^"]+/g, '')
      assert.doesNotMatch(markup, /<animate|undefined|NaN|<!--CITY-->|<!--SKY-->/)
      assert.match(svg, /37 contributions today/)
      assert.equal((svg.match(/width="4.2" height="3.8"/g) || []).length, 37)
      assert.equal((svg.match(/data:image\/webp/g) || []).length, 3)
      assert.ok(svg.length < 480000)
    }
})

test('simultaneous requests share public fetches, and weather failure leaves contributions usable', async (t) => {
  const { snapshot } = await import('../../counter/signals.js?isolated')
  const html = Array.from({ length: 28 }, (_, i) => {
    const date = '2026-03-' + String(i + 1).padStart(2, '0')
    return (
      '<td data-date="' +
      date +
      '" id="d' +
      i +
      '"></td><tool-tip for="d' +
      i +
      '">3 contributions on Wednesday</tool-tip>'
    )
  }).join('')
  const requests = []
  t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async (url) => {
    requests.push(url)
    if (url.startsWith('https://github.com/')) return new Response(html)
    throw new Error('weather timeout')
  })
  const results = await Promise.all([snapshot(), snapshot(), snapshot()])
  await snapshot()
  assert.equal(requests.length, 2)
  for (const data of results) {
    const state = conditions(data, new Date('2026-03-28T09:00Z'))
    assert.equal(state.temp, null)
    assert.deepEqual(state.weeks, [21, 21, 21, 21])
  }
  const fallback = renderCity('dark-mobile', 125, null)
  assert.ok(fallback.includes('125 profile views') && fallback.endsWith('</svg>'))
})
