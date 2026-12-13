import { readFileSync } from 'node:fs'

// World coordinates match the orthographic camera in scripts/city/district.js.
const yaw = 0.615,
  pitch = 0.49
const sn = Math.sin(yaw),
  cs = Math.cos(yaw),
  sp = Math.sin(pitch),
  cp = Math.cos(pitch)
const f = (n) => Math.round(n * 1000) / 1000
const xyz = (x, y, z) => `${f(cs * x - sn * z)} ${f(sp * (sn * x + cs * z) - cp * y)}`
const front = (x, y, z) => `matrix(${f(cs)} ${f(sn * sp)} 0 ${f(cp)} ${xyz(x, y, z)})`
const side = (x, y, z) => `matrix(${f(sn)} ${f(-cs * sp)} 0 ${f(cp)} ${xyz(x, y, z)})`
const roof = (x, y, z) => `matrix(${f(cs)} ${f(sn * sp)} ${f(-sn)} ${f(cs * sp)} ${xyz(x, y, z)})`
const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`
const group = (matrix, body) => `<g transform="${matrix}">${body}</g>`
const frames = (dur, attr, values, offset = 0) =>
  `<animate attributeName="${attr}" values="${values}" begin="-${offset}s" dur="${dur}s" repeatCount="indefinite"/>`
const move = (from, to, dur, offset = 0) =>
  `<animateTransform attributeName="transform" type="translate" values="${from};${to}" dur="${dur}s" begin="-${offset}s" repeatCount="indefinite"/>`
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const textures = new Map()
function texture(phase, season) {
  const name = phase + '-' + season
  if (!textures.has(name)) {
    const url = new URL('./city/' + name + '.webp', import.meta.url)
    textures.set(name, readFileSync(url).toString('base64'))
  }
  return textures.get(name)
}

// From left to right: a dictionary, an obstacle course, a wallet and a restaurant.
const lots = [
  [
    -119,
    -9,
    49,
    42,
    '#3ce49d',
    '#126553',
    '#0d4245',
    'M3 5Q8 3 12 6Q16 3 21 5V19Q16 17 12 20Q8 17 3 19Z M12 6V20',
  ],
  [
    -28,
    85,
    39,
    32,
    '#67cdff',
    '#276290',
    '#193c64',
    'M4 15L6 8Q7 5 10 6H14Q17 5 18 8L20 15Q20 21 15 16H9Q4 21 4 15Z M8 9V13M6 11H10M14 11H15M17 9H18',
  ],
  [
    97,
    85,
    36,
    34,
    '#c6a4ff',
    '#645194',
    '#362c60',
    'M20 9V6H5Q3 6 3 9V18Q3 20 5 20H20V16M20 10H15Q11 13 15 16H20Z M5 6L16 3V6',
  ],
  [
    148,
    18,
    36,
    26,
    '#ffbe70',
    '#a25735',
    '#623a34',
    'M3 17H21M5 14C5 5 19 5 19 14ZM12 7V4M10 4H14M6 20H18',
  ],
]
function tower(index, total, dark) {
  const [x, z, w, d, neon, wall, shadow, logo] = lots[index]
  const levels = total == null ? 3 : Math.min(8, Math.floor(Math.sqrt(total) / 3))
  const h = 36 + levels * 6 + (index === 0 ? 9 : 0)
  const left = x - w / 2,
    edge = z + d / 2
  const face = (width, shade, plaque) => {
    const nx = Math.floor((width - 5) / 6)
    const panes = repeat(levels + 4, (row) => {
      if (plaque && row < 4) return ''
      return repeat(nx, (col) => {
        const lit = (index * 19 + row * 23 + col * 13 + (total ?? 0)) % 31 < (dark ? 17 : 9)
        return rect(
          (width - nx * 6) / 2 + col * 6 + 1,
          6 + row * 6,
          4,
          3.1,
          lit ? ((row + col) % 4 ? neon : '#ffdf95') : '#102a43',
        )
      })
    })
    const panel = plaque
      ? `<rect x="3" y="4" width="${width - 6}" height="23" rx="1" fill="#0a2436"/>
      <path transform="translate(${width / 2 - 12} 3)" d="${logo}" fill="none" stroke="${neon}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`
      : ''
    return (
      rect(0, 0, width, h, shade) +
      rect(0, 0, width, 2.3, neon) +
      panes +
      panel +
      rect(0, h - 6, width, 6, '#18293a') +
      rect(width / 2 - 4, h - 6, 8, 5, neon)
    )
  }
  return (
    group(roof(left, 2, z - d / 2), rect(-3, -3, w + 6, d + 6, '#27394e')) +
    group(front(left, h + 2, edge), face(w, wall, true)) +
    group(side(x + w / 2, h + 2, edge), face(d, shadow, false)) +
    group(
      roof(left, h + 2, z - d / 2),
      rect(0, 0, w, d, neon) +
        rect(2, 2, w - 4, d - 4, wall) +
        rect(4, 4, w - 8, d - 8, shadow) +
        rect(6, 6, w - 12, d - 12, wall),
    ) +
    group(front(x - 9, h + 7, z + 5), rect(0, 0, 18, 5, shadow)) +
    group(side(x + 9, h + 7, z + 5), rect(0, 0, 10, 5, '#1b334e')) +
    group(
      roof(x - 9, h + 7, z - 5),
      rect(0, 0, 18, 10, neon) + repeat(3, (i) => rect(2 + i * 5, 2, 3, 6, shadow)),
    )
  )
}

function windows(today) {
  // One window per contribution, in a stable permutation of the 9 x 12 facade.
  const n = Math.min(108, today ?? 0)
  return repeat(n, (i) => {
    const p = (i * 47 + 11) % 108
    const x = -36 + (p % 9) * 6
    const y = 107 - Math.floor(p / 9) * 8
    const color = ['#fff69c', '#91ffd3', '#8cfff8', '#ffc378'][i % 4]
    const twinkle = i >= n - 4 ? frames(3 + (i % 5), 'opacity', '1;.36;1;1', i % 3) : ''
    return group(front(x - 2.1, y + 1.9, 21.6), `<g>${rect(0, 0, 4.2, 3.8, color)}${twinkle}</g>`)
  })
}

function traffic() {
  return ['#ff8754', '#ffda60', '#65f5e5']
    .map((color, i) => {
      const z = i === 1 ? 51 : 41
      const direction = i === 1 ? -1 : 1
      const drive = move(xyz(direction * -139, 2, z), xyz(direction * 123, 2, z), 9 + i, i * 3 + 1)
      return `<g transform="translate(${xyz(i * 66 - 106, 2, z)})">${drive}
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.06;.94;1" dur="${9 + i}s" begin="-${i * 3 + 1}s" repeatCount="indefinite"/>
      ${group(front(-7, 4, 3), rect(0, 0, 14, 4, color) + rect(-0.3, 1, 1.5, 2, '#fff5d9') + rect(12.5, 1, 1.5, 2, '#fff5d9'))}
      ${group(side(7, 4, 3), rect(0, 0, 6, 4, color))}
      ${group(roof(-7, 4, -3), rect(0, 0, 14, 6, color))}
      ${group(front(-4, 7, 3), rect(0, 0, 8, 3, '#16354b'))}
      ${group(roof(-4, 7, -3), rect(0, 0, 8, 6, color))}
    </g>`
    })
    .join('')
}

const colors = {
  dawn: ['#ffa281', '#fecc95', '#ffeda9', '#ffd3a8'],
  day: ['#47b9f8', '#52ddc2', '#ffdf68', '#fff3bb'],
  dusk: ['#ba6be7', '#ff804a', '#ff9b52', '#ffc076'],
  night: ['#275cb7', '#16b692', '#76bcff', '#d3f5ff'],
}

function sky(state, light) {
  const { phase, sky } = state
  const [upper, lower, glow, disc] = colors[phase]
  const wet = ['rain', 'snow', 'storm', 'fog'].includes(sky)
  const night = phase === 'night'
  const x = phase === 'dawn' ? -145 : 139
  const y = phase === 'day' || night ? -128 : -103
  const haze = (id, tint) =>
    `<radialGradient id="${id}"><stop stop-color="${tint}"/><stop offset="1" stop-color="${tint}" stop-opacity="0"/></radialGradient>`
  let body = `<defs>${haze('blue', wet ? '#7289be' : upper)}${haze('horizon', wet ? '#77a1ba' : lower)}${haze('halo', glow)}
    <linearGradient id="sun" x2="0" y2="1"><stop stop-color="${disc}"/><stop offset="1" stop-color="${glow}"/></linearGradient>
    <linearGradient id="fadeY" x2="0" y2="1"><stop stop-color="white" stop-opacity="0"/><stop offset=".155" stop-color="white"/><stop offset=".86" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
    <linearGradient id="fadeX"><stop stop-color="white" stop-opacity="0"/><stop offset=".24" stop-color="white"/><stop offset=".89" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
    <mask id="mx" maskUnits="userSpaceOnUse" x="-310" y="-196" width="595" height="333">${rect(-310, -196, 595, 333, 'url(#fadeX)')}</mask>
    <mask id="my" maskUnits="userSpaceOnUse" x="-310" y="-196" width="595" height="316">${rect(-310, -196, 595, 316, 'url(#fadeY)')}</mask>
  </defs>
  <ellipse cx="0" cy="-74" rx="356" ry="195" fill="url(#blue)" opacity="${light ? 0.68 : 0.54}"/>
  <ellipse cx="33" cy="-45" rx="306" ry="121" fill="url(#horizon)" opacity=".82"/>`
  body +=
    `<g stroke="${light ? '#1d5873' : '#89ffd5'}" fill="none" opacity=".09" stroke-width=".8">` +
    repeat(26, (i) => `<path d="M${i * 24 - 425} -158l495 290M${i * 24 - 425} 132l495 -290"/>`) +
    '</g>'
  if (night && !wet) {
    body += repeat(
      46,
      (i) =>
        `<circle cx="${((i * 173) % 439) - 218}" cy="${-163 + ((i * 79) % 110)}" r="${i % 5 === 0 ? 1.5 : 0.85}" fill="${light ? '#4788be' : '#cff8ff'}" opacity=".8">${i % 3 ? '' : frames(3 + (i % 4), 'opacity', '.3;1;.3', i)}</circle>`,
    )
    body += `<g opacity="0">${move('-213 -185', '-47 -85', 12, 3)}<animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;.4;.44;.5;1" dur="12s" begin="-3s" repeatCount="indefinite"/><path d="M-50 -30L0 0" stroke="#bdeeff"/><circle r="2" fill="white"/></g>`
  }
  if (!wet) {
    body += `<g transform="translate(${x} ${y})">
      <circle r="91" fill="url(#halo)" opacity=".7"/>
      <circle r="31" fill="none" stroke="${glow}" opacity=".43"/>
      <circle r="38" fill="none" stroke="${glow}" opacity=".22"/>
      ${
        night
          ? '<path d="M8 -21A23 23 0 1 0 22 8A20 20 0 0 1 8 -21Z" fill="#e0f8ff"/>'
          : '<circle r="23" fill="url(#sun)"/><path d="M-23 6H23M-20 12H20M-16 18H16" stroke="' +
            upper +
            '" opacity=".43" stroke-width="2"/>'
      }
    </g>`
  }
  const clouds = wet ? 7 : sky === 'cloud' ? 5 : night ? 0 : 3
  for (let i = 0; i < clouds; i++) {
    const u = [-161, 91, 189, -63, 126, -180, 15][i],
      v = [-102, -86, -123, -140, -114, -135, -94][i]
    body += `<g transform="translate(${u} ${v}) scale(${wet ? 1.4 : 0.85})" opacity="${wet ? 0.62 : 0.49}">
      <g>${frames(23 + i, 'opacity', '.7;1;.7', i)}<animateTransform attributeName="transform" type="translate" values="-17 0;16 0;-17 0" dur="${26 + i}s" begin="-${i * 6}s" repeatCount="indefinite"/>
      <path d="M-46 4h13v-6h12v-6h11v-8H8v5h11v8h15v5h10v6h-90Z" fill="${wet ? '#94aec5' : '#fff8ed'}"/>
      <path d="M-56 12h29m44 0h38" stroke="${wet ? '#b3cadc' : '#fff3d5'}" stroke-width="2"/></g></g>`
  }
  if (!night && !wet)
    body += `<g stroke="${light ? '#294156' : '#d1fbff'}" stroke-width="1.7" stroke-linecap="round" opacity=".85" fill="none">
    <path d="M-146 -131l5 3 5 -4m10 9 4 2 4 -3m-44 4 4 2 4 -3"/></g>`
  return body
}

function precipitation({ sky, season }) {
  if (sky === 'fog')
    return '<ellipse cx="0" cy="30" rx="274" ry="111" fill="url(#horizon)" opacity=".43"/>'
  const rain = sky === 'rain' || sky === 'storm'
  const snow = sky === 'snow'
  const petals = season === 'spring' || season === 'autumn'
  if (!rain && !snow && !petals) return ''
  const size = rain ? 84 : snow ? 43 : 13
  const color = season === 'autumn' ? '#ffad46' : '#ffd0ee'
  return repeat(size, (i) => {
    const x = ((i * 137) % 459) - 206
    const y = ((i * 73) % 239) - 137
    const particle = rain
      ? '<path d="M0 0l-3 10" stroke="#c0ebff" stroke-width="1.2"/>'
      : snow
        ? '<circle r="1.9" fill="white"/>'
        : `<path d="M0 0q1 -5 6 -3q-1 5 -6 3" fill="${color}"/>`
    const from = `${x} ${rain || snow ? -144 : -32}`
    const to = `${x - (rain ? 75 : 55)} 125`
    return `<g opacity="${rain ? 0.58 : 0.88}" transform="translate(${x} ${petals && !rain && !snow ? y / 2 + 31 : y})">
    ${move(from, to, (rain ? 0.8 : snow ? 6 : 8) + (i % 5) * 0.1, f(i * 0.37))}${particle}</g>`
  })
}

function status(state, mobile, light) {
  const { time, temp, sky, phase } = state
  const ink = light ? '#46586a' : '#a5b2c2'
  const cloudy = ['cloud', 'rain', 'snow', 'storm', 'fog'].includes(sky)
  const sym = cloudy
    ? '<path d="M-10 4a5 5 0 0 1 4-8A7 7 0 0 1 7-3a4 4 0 0 1 1 8H-8z"/>'
    : phase === 'night'
      ? '<path d="M2-10A10 10 0 1 0 10 2A9 9 0 0 1 2-10z"/>'
      : '<circle r="5"/>' +
        repeat(
          8,
          (i) =>
            `<path transform="rotate(${45 * i})" d="M0 7V10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
        )
  const label = temp == null ? time : `${time}  ${temp}°`
  const right = mobile ? 425 : 980
  const iconX = -12 - label.length * 9
  return `<a xlink:href="https://open-meteo.com/"><title>Cyprus time · Weather by Open-Meteo</title>
    <g transform="translate(${right} ${mobile ? 25 : 17})" color="${ink}" fill="currentColor">
      <g transform="translate(${iconX} 0) scale(.67)">${sym}</g>
      <text y="5" text-anchor="end" xml:space="preserve" font-family="monospace" font-size="15" font-weight="500">${label}</text>
    </g></a>`
}

export function landscape(variant, state) {
  const mobile = variant.includes('mobile'),
    light = variant.startsWith('light')
  const pos = mobile ? 'translate(231 266) scale(.68)' : 'translate(748 182) scale(.95)'
  const inScene = (body) => group(pos, `<g mask="url(#mx)"><g mask="url(#my)">${body}</g></g>`)
  const art = texture(state.phase, state.season)
  const body =
    sky(state, light) +
    `<image x="-360" y="-247" width="720" height="452" xlink:href="data:image/webp;base64,${art}"/>` +
    windows(state.today) +
    traffic() +
    repeat(4, (i) => tower(i, state.weeks?.[i], state.phase !== 'day'))
  const withoutMotion = (html) =>
    variant.endsWith('-still') ? html.replace(/<animate(?:Transform)?\s[^>]*\/>/g, '') : html
  return {
    city: withoutMotion(inScene(body)),
    sky: withoutMotion(inScene(precipitation(state))) + status(state, mobile, light),
  }
}
