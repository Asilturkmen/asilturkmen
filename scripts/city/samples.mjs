// Offline by default. --refresh reads public inputs without incrementing the views counter.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { conditions, snapshot } from '../../counter/signals.js'
import { renderCity } from '../../counter/city.js'

const cache = fileURLToPath(new URL('../../.preview/city/', import.meta.url))
const [target, ...args] = process.argv.slice(2)
const directory = target === '--refresh' ? cache : target
const file = join(cache, 'data.json')
const views = join(cache, 'views.txt')
mkdirSync(directory, { recursive: true })
if (target === '--refresh') {
  const data = await snapshot()
  if (!data.days || !data.weather) throw new Error('Snapshot incomplete, retaining previous data')
  writeFileSync(file, JSON.stringify(data))
  const tile = await fetch('https://asilturkmen-views.vercel.app/api/views?peek=1')
  const value = (await tile.text()).match(/([\d,]+) profile views/)
  if (value) writeFileSync(views, value[1].replaceAll(',', ''))
}
const state = conditions(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {})
const count = existsSync(views) ? Number(readFileSync(views, 'utf8')) : 1248
const presets = {
  spring: { phase: 'dawn', season: 'spring', sky: 'clear', time: '06:18', temp: 16 },
  summer: { phase: 'day', season: 'summer', sky: 'clear', time: '13:04', temp: 32 },
  autumn: { phase: 'dusk', season: 'autumn', sky: 'clear', time: '18:29', temp: 23 },
  night: { phase: 'night', season: 'winter', sky: 'clear', time: '23:41', temp: 12 },
  rain: { phase: 'night', season: 'winter', sky: 'rain', time: '20:11', temp: 9 },
  quiet: {
    phase: 'night',
    season: 'winter',
    sky: 'clear',
    time: '23:41',
    temp: 12,
    weeks: [0, 2, 0, 4],
    today: 1,
  },
  busy: {
    phase: 'night',
    season: 'winter',
    sky: 'clear',
    time: '23:41',
    temp: 12,
    weeks: [630, 300, 440, 600],
    today: 96,
  },
}
const scenes = args.includes('--single') ? {} : presets
if (!args.includes('--single')) {
  const stats = Object.fromEntries(
    Object.entries({ now: {}, ...scenes }).map(([id, preset]) => {
      const { weeks, today, date, time } = { ...state, ...preset }
      return [id, { weeks, today, date, time }]
    }),
  )
  writeFileSync(join(directory, 'stats.js'), 'const stats = ' + JSON.stringify(stats))
}
for (const scheme of ['dark', 'light'])
  for (const size of ['desktop', 'mobile'])
    for (const still of ['', '-still']) {
      const variant = scheme + '-' + size + still
      for (const [key, changes] of Object.entries({ now: {}, ...scenes })) {
        const prefix = key === 'now' ? '' : key + '-'
        const svg = renderCity(variant, count, { ...state, ...changes })
        writeFileSync(join(directory, prefix + 'district-' + variant + '.svg'), svg)
      }
    }
console.log('Commit City', state)
