// Only public day totals and local weather enter the renderer. No client data is forwarded.
const calendarURL = 'https://github.com/users/Asilturkmen/contributions'
const weatherURL =
  'https://api.open-meteo.com/v1/forecast?latitude=35.125&longitude=33.95&current=weather_code,temperature_2m&daily=sunrise,sunset&timezone=Asia%2FNicosia&forecast_days=2'
const local = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Nicosia',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function calendar(html) {
  const tips = new Map()
  for (const [, tag, text] of html.matchAll(/<tool-tip\b([^>]*)>([^<]+)/g)) {
    const id = tag.match(/\bfor="([^"]+)"/)?.[1]
    const amount = text.match(/^\s*(No|[\d,]+) contributions? on /i)?.[1]
    if (id && amount) tips.set(id, Number(amount.replaceAll(',', '')) || 0)
  }
  const days = {}
  for (const [cell] of html.matchAll(/<td\b[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date = cell.match(/data-date="(\d{4}-\d\d-\d\d)"/)?.[1]
    const n = tips.get(cell.match(/\bid="([^"]+)"/)?.[1])
    if (date && Number.isSafeInteger(n)) days[date] = n
  }
  const dates = Object.keys(days).sort().slice(-56)
  if (dates.length < 28) throw new Error('Calendar unavailable')
  return Object.fromEntries(dates.map((date) => [date, days[date]]))
}

export function forecast(data) {
  const { weather_code: code, temperature_2m: temp, time } = data.current
  const { time: dates, sunrise, sunset } = data.daily
  if (!Number.isInteger(code) || !Number.isFinite(temp) || !dates.includes(time.slice(0, 10)))
    throw new Error('Missing weather')
  return {
    code,
    temp: Math.round(temp),
    days: dates.map((date, i) => ({
      date,
      rise: sunrise[i].slice(11, 16),
      set: sunset[i].slice(11, 16),
    })),
  }
}

const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
const iso = (ms) => new Date(ms).toISOString().slice(0, 10)

export function conditions({ days = {}, weather } = {}, now = new Date()) {
  const [date, time] = local.format(now).split(' ')
  const month = Number(date.slice(5, 7))
  const season = ['winter', 'spring', 'summer', 'autumn'][Math.floor((month % 12) / 3)]
  const day = weather?.days.find((d) => d.date === date)
  const rise = day ? minutes(day.rise) : 390
  const set = day ? minutes(day.set) : 1080
  const minute = minutes(time)
  const phase =
    Math.abs(minute - rise) <= 45
      ? 'dawn'
      : Math.abs(minute - set) <= 50
        ? 'dusk'
        : minute > rise && minute < set
          ? 'day'
          : 'night'
  const code = day ? weather.code : null
  const sky =
    code === null
      ? 'unknown'
      : code >= 95
        ? 'storm'
        : (code >= 71 && code <= 77) || code === 85 || code === 86
          ? 'snow'
          : code >= 51
            ? 'rain'
            : code >= 45
              ? 'fog'
              : code >= 2
                ? 'cloud'
                : 'clear'
  // Compare four rolling seven-day blocks, using complete dates as published by GitHub.
  const start = Date.parse(date)
  const recent = Array.from({ length: 29 }, (_, i) => days[iso(start - i * 86400000)])
  const today = recent[0] ?? null
  const offset = today === null ? 1 : 0
  const totals = recent.slice(offset, offset + 28)
  const weeks = totals.every(Number.isSafeInteger)
    ? [21, 14, 7, 0].map((i) => totals.slice(i, i + 7).reduce((n, d) => n + d, 0))
    : null
  return { date, time, season, phase, sky, temp: day ? weather.temp : null, today, weeks }
}

// Coalesce simultaneous requests on warm instances. Brief failures reuse only recent data.
function cached(url, parse, ttl) {
  let until = 0,
    fetched = 0,
    last,
    pending
  return async () => {
    if (Date.now() < until) return last
    if (!pending)
      pending = (async () => {
        try {
          const res = await fetch(url, {
            headers: {
              'Accept-Language': 'en',
              'User-Agent': 'Commit-City/1.0 (github.com/Asilturkmen)',
            },
            signal: AbortSignal.timeout(1800),
          })
          if (!res.ok) throw new Error('HTTP ' + res.status)
          last = parse(await res.text())
          fetched = Date.now()
          until = fetched + ttl
        } catch (error) {
          if (Date.now() - fetched > 3600000) last = undefined
          until = Date.now() + 60000
          console.warn('city:', new URL(url).hostname, error.message)
        }
        return last
      })().finally(() => {
        pending = null
      })
    return pending
  }
}

const getDays = cached(calendarURL, calendar, 5 * 60000)
const getWeather = cached(weatherURL, (s) => forecast(JSON.parse(s)), 15 * 60000)

export async function snapshot() {
  const [days, weather] = await Promise.all([getDays(), getWeather()])
  return { days, weather }
}
