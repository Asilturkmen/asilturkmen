import { reset, rnd, pick, pi, render, coast } from './world.js'
import { flight } from './bands.js'
import { orbit } from './orbit.js'

const paper = '#fff8e9',
  ink = '#102e49',
  coral = '#f34327'
const fonts = [
  [
    'Display',
    '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal',
    '100 800',
  ],
  ['Body', '@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal', '100 900'],
  ['Mono', '@fontsource/space-mono/files/space-mono-latin-700-normal', '700'],
]
const ready = Promise.all(
  fonts.map(async ([family, path, weight]) => {
    const f = await new FontFace(family, 'url(/node_modules/' + path + '.woff2)', { weight }).load()
    document.fonts.add(f)
  }),
)
let c, W, H
function sheet(w, h, base) {
  const el = document.createElement('canvas')
  el.width = w * 2
  el.height = h * 2
  c = el.getContext('2d')
  c.scale(2, 2)
  W = w
  H = h
  c.fillStyle = base
  c.fillRect(0, 0, w, h)
}
function gradient(y, h, stops) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  stops.forEach(([k, col]) => g.addColorStop(k, col))
  c.fillStyle = g
  c.fillRect(0, y, W, h)
}
function oval(x, y, w, h, col) {
  c.fillStyle = col
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, pi * 2)
  c.fill()
}
function line(pts, col, w) {
  c.beginPath()
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.strokeStyle = col
  c.lineWidth = w
  c.stroke()
}
function label(
  str,
  x,
  y,
  size,
  weight = 800,
  color = ink,
  font = 'Display',
  track = -0.045,
  align = 'left',
) {
  c.font = weight + ' ' + size + 'px ' + font
  c.letterSpacing = track * size + 'px'
  c.textAlign = align
  c.fillStyle = color
  c.fillText(str, x, y)
  return c.measureText(str).width
}
function cloud(x, y, s, col, shade) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  oval(0, 0, 96, 7, shade)
  for (const [a, b, r] of [
    [-67, -4, 14],
    [-49, -10, 16],
    [-22, -21, 29],
    [3, -27, 35],
    [35, -13, 19],
    [57, -7, 12],
  ]) {
    oval(a, b, r, r * 0.89, shade)
    oval(a - 2, b - 4, r * 0.95, r * 0.79, col)
  }
  oval(-7, -4, 91, 6, col)
  c.restore()
}
function sea(h, night = false) {
  gradient(
    h,
    H - h,
    night
      ? [
          [0, '#2373a2'],
          [0.4, '#103c70'],
          [1, '#081e44'],
        ]
      : [
          [0, '#278eb0'],
          [0.26, '#13b3bf'],
          [0.72, '#22c6c9'],
          [1, '#099aa9'],
        ],
  )
  for (let j = 0; j < 540; j++) {
    const a = rnd(0, 1),
      x = rnd(0, W)
    oval(
      x,
      h + a * (H - h),
      rnd(2, 42) * (0.55 + a),
      rnd(0.2, 1.1) * (0.6 + a),
      pick(['#fff5d239', '#0c386623', '#35d8e037']),
    )
  }
}
function sparkle(x, y, r, col, t) {
  return `<path transform="translate(${x} ${y})" fill="${col}" d="M0 -${r} Q0 0 ${r * 0.72} 0 Q0 0 0 ${r} Q0 0 -${r * 0.72} 0 Q0 0 0 -${r}"><animate attributeName="opacity" values=".12;1;.12;.12" dur="${t}s" begin="-${rnd(0, 4)}s" repeatCount="indefinite"/></path>`
}
function gull(x, y, s, d) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><g>
    <animateTransform attributeName="transform" type="translate" values="0 0;38 -12;0 0" dur="${d}s" repeatCount="indefinite"/>
    <path fill="#173754" d="M-17 -5Q-8 -7 0 0Q8 -8 17 -6 Q5 -3 0 4 Q-7 -3 -17 -5">
    <animate attributeName="d" values="M-17 -5Q-8 -7 0 0Q8 -8 17 -6 Q5 -3 0 4 Q-7 -3 -17 -5;M-17 4Q-8 -4 0 0Q8 -4 17 4 Q5 0 0 4 Q-7 0 -17 4;M-17 -5Q-8 -7 0 0Q8 -8 17 -6 Q5 -3 0 4 Q-7 -3 -17 -5" dur="${d / 5}s" repeatCount="indefinite"/></path></g></g>`
}
function sail(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><g>
    <animateTransform attributeName="transform" type="translate" values="-14 0;16 1;-14 0" dur="14s" repeatCount="indefinite"/>
    <ellipse rx="38" ry="3" fill="#085271" opacity=".5"/><path d="M-55 3H42M-35 8H15" stroke="#ffffffa0" stroke-width="2"/>
    <g><animateTransform attributeName="transform" type="rotate" values="-3;4;-3" dur="4s" repeatCount="indefinite"/>
    <path fill="#193854" d="M-33 -11 L30 -11 21 0 -22 0Z"/><path fill="#ed4725" d="M-35 -12H31L27 -7H-30Z"/>
    <path d="M4 -10V-78" stroke="#253650" stroke-width="2"/>
    <path d="M1 -73Q-24 -42 -30 -17H1Z" fill="#fffce6"/><path d="M7 -64L29 -17H7Z" fill="#ffd898"/>
    <path d="M4 -78L22 -74L4 -70Z" fill="#ee3c20"/></g></g></g>`
}
function postcard(m) {
  const h = m ? 430 : 370,
    x = m ? 338 : 795,
    y = m ? 388 : 288,
    k = m ? 0.55 : 1
  sheet(m ? 440 : 1000, m ? 526 : 492, paper)
  reset(543)
  gradient(0, h, [
    [0, '#6ac7ee'],
    [0.54, '#b5e7f6'],
    [0.87, '#fff0cc'],
    [1, '#ffe1ad'],
  ])
  oval(x - k * 112, y - 142 * k, k * 75, k * 75, '#fff9cf')
  for (const [a, b, r] of [
    [175, -158, 1.55],
    [-222, -94, 0.98],
    [-138, -102, 0.78],
    [-376, -175, 0.44],
    [114, -107, 1],
  ]) {
    cloud(x + a * k, y + b * k, k * r, '#fffbe8', '#ffe1b6')
  }
  for (let j = 0; j < 3; j++) {
    c.fillStyle = ['#95bbc5', '#5a9db7', '#317da0'][j]
    c.beginPath()
    c.moveTo(0, h + 1)
    for (let i = 0; i <= W + 10; i += 10) {
      const t = i / W
      c.lineTo(
        i,
        h -
          Math.max(
            0,
            Math.max(0.12, Math.min(1, (t - 0.24) * 5)) *
              (16 + Math.sin(i * 0.02 + 2 * j) * 10 + Math.cos(i * 0.045) * 4 + rnd(0, 5) - j * 9),
          ),
      )
    }
    c.lineTo(W, h + 1)
    c.fill()
  }
  sea(h)
  // Clip the foot of the peninsula with a broken surf line
  c.save()
  c.beginPath()
  c.moveTo(0, 0)
  for (let i = 0; i < W + 8; i += 6)
    c.lineTo(i, h + (m ? 10 : 21) + Math.sin(i * 0.05) * k * 5 + rnd(-2, 3))
  c.lineTo(W, 0)
  c.clip()
  render(c, coast, x, y, m ? 360 : 600, m ? 330 : 530, 0.165, k)
  c.restore()
  reset(63)
  for (let i = 0; i < 94; i++) {
    const X = rnd(x - 209 * k, W)
    oval(
      X,
      h + k * rnd(18, 42) + Math.sin(X * 0.05) * k * 5,
      k * rnd(4, 27),
      rnd(0.4, 2) * k,
      pick(['#fff7d6b0', '#93ede9', '#13798f88']),
    )
  }
  const left = m ? 26 : 54
  const sy = m ? 36 : 51
  for (let j = 0; j < 12; j++) {
    const a = (j * pi) / 6
    line(
      [8, 14].map((r) => [left + 14 + Math.sin(a) * r, sy + Math.cos(a) * r]),
      coral,
      2.8,
    )
  }
  oval(left + 14, sy, 6, 6, coral)
  label('CYPRUS   /   35°N  33°E', left + 41, sy + 5, m ? 13 : 16, 700, ink, 'Mono', 0.06)
  const sz = m ? 85 : 114
  label('Asil', left - 4, m ? 124 : 163, sz, 800, ink, 'Display', -0.012)
  const len = label('Türkmen', left - 4, m ? 195 : 256, sz, 800, ink, 'Display', -0.012)
  oval(left + len + sz * 0.103, (m ? 195 : 256) - sz * 0.07, sz * 0.073, sz * 0.073, coral)
  label('Full-stack developer', left, m ? 237 : 306, m ? 24 : 30, 750, ink, 'Body', -0.035)
  label('Software Engineering at EMU', left, m ? 265 : 337, m ? 18 : 22, 540, ink, 'Body', -0.02)
  let motion = sail(m ? 83 : 239, m ? 488 : 445, m ? 0.73 : 1.13) + sail(m ? 175 : 443, h + 21, 0.43)
  for (const [a, b, r, d] of [
    [-226, -188, 0.83, 11],
    [-184, -203, 0.52, 10],
    [-164, -168, 0.61, 9],
    [-273, -214, 0.47, 13],
  ])
    motion += gull(x + k * a - (m ? 75 : 0), y + k * b + (m ? 32 : 0), r * k, d)
  for (let j = 0; j < 38; j++)
    motion += sparkle(rnd(0, W), rnd(h + 36, H), rnd(2, 8), '#fffde8', rnd(2, 5))
  const light = y - 185 * k
  motion += `<defs><radialGradient id="sun"><stop stop-color="white"/><stop offset=".23" stop-color="#fffbb3"/><stop offset="1" stop-color="#ffb738" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${light}" r="${51 * k}" fill="url(#sun)"><animate attributeName="opacity" values=".1;.15;1;.12;.1" keyTimes="0;.65;.76;.9;1" dur="5s" repeatCount="indefinite"/></circle>`
  return motion
}

const collection = {
  dictionary: [
    'NedirBeo',
    ['A community dictionary for', 'Cypriot Turkish.'],
    ['Cypriot Turkish', 'dictionary'],
    'nedirbeo.webp',
    [0.419, 0.474, 0.302],
    [0.391, 0.479, 0.23],
  ],
  game: [
    'Wipeout',
    ['I built LAN multiplayer for a parkour', 'game played by 50+ people.'],
    ['LAN parkour game', '50+ players'],
    'wipeout-course.png',
    [0.48, 0.424, 0.834],
    [0.49, 0.415, 0.61],
  ],
  expenses: [
    'HesAppcım',
    ['Track shared expenses and see', 'who owes whom.'],
    ['Shared expense', 'tracker'],
    'hesappcim.jpg',
    [0.45, 0.333, 0.504],
    [0.457, 0.335, 0.397],
  ],
  restaurant: [
    'Yayla Yemek Evi',
    ['A village restaurant website for', 'Pamuklu, North Cyprus.'],
    ['Village restaurant', 'in Pamuklu'],
    'yayla-yemek-evi.webp',
    [0.49, 0.486, 0.94],
    [0.474, 0.488, 0.635],
  ],
}

async function cover(file) {
  const img = new Image()
  img.src = '/media/covers/' + file
  await img.decode()
  return img
}

async function project(name, m) {
  const i = Object.keys(collection).indexOf(name)
  const [title, lines, short, file, desktop, mobile] = collection[name]
  const image = await cover(file)
  const half = m ? 220 : 500,
    pad = m ? 21 : 49,
    gap = m ? 7 : 14
  const x = i % 2 ? gap : pad,
    w = half - pad - gap,
    h = m ? 137 : 242
  sheet(half, h + (m ? 87 : 119), paper)
  c.save()
  const frame = new Path2D()
  frame.roundRect(x, 0, w, h, m ? 10 : 18)
  c.clip(frame)
  c.imageSmoothingQuality = 'high'
  // Keep the original aspect ratio, framing the subject separately on phones.
  const [cx, cy, fraction] = m ? mobile : desktop
  const { naturalWidth: iw, naturalHeight: ih } = image
  const sw = Math.min(iw * fraction, (ih * w) / h)
  const sh = (sw * h) / w
  const sx = Math.max(0, Math.min(iw - sw, cx * iw - sw / 2))
  const sy = Math.max(0, Math.min(ih - sh, cy * ih - sh / 2))
  c.drawImage(image, sx, sy, sw, sh, x, 0, w, h)
  c.strokeStyle = '#0e274229'
  c.lineWidth = 2
  c.stroke(frame)
  c.restore()
  label(title, x, h + (m ? 32 : 44), m ? 21 : 34, 780, ink, 'Display', -0.014)
  const rows = m ? short : lines
  rows.forEach((txt, j) =>
    label(txt, x, h + (m ? 55 : 76) + j * (m ? 19 : 26), m ? 16 : 21, 500, '#345269', 'Body', -0.014),
  )
}
function arrow(x, y, r, col) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  line(
    [
      [-0.7, 0.7],
      [0.7, -0.7],
    ],
    col,
    0.27,
  )
  line(
    [
      [-0.6, -0.7],
      [0.7, -0.7],
      [0.7, 0.6],
    ],
    col,
    0.27,
  )
  c.restore()
}
function work(m) {
  sheet(m ? 440 : 1000, m ? 94 : 142, paper)
  label('Selected work', m ? 20 : 48, m ? 58 : 92, m ? 30 : 56, 800, ink, 'Display', -0.01)
  return flight(c, W, H, m)
}
const icons = fetch('/scripts/icons.json').then((r) => r.json())
function icon(data, key, x, y, size, col) {
  const path = data[key]
  c.save()
  c.translate(x - size / 2, y - size / 2)
  c.scale(size / 24, size / 24)
  c.fillStyle = col || path.hex
  c.fill(new Path2D(path.d))
  c.restore()
}
function links(m, data) {
  const files = {}
  for (const [i, name] of Object.keys(collection).entries()) {
    const code = i >= 2,
      x = i % 2 ? (m ? 7 : 14) : m ? 21 : 49
    const half = m ? 220 : 500
    const width = code ? half * 0.5 : half
    const y = m ? 19 : 22
    const h = m ? 67 : 91
    const file = (key) => Object.assign(files, save(key + (m ? '-mobile' : '')))
    sheet(width, h, paper)
    const action = m
      ? ['Visit site', 'Get game', 'Live', 'Live'][i]
      : ['Visit website', 'Download game', 'Open app', 'Visit website'][i]
    const col = '#be321a'
    const length = label(action, x, y + 6, m ? 17 : 22, 800, col, 'Body', -0.015)
    arrow(x + length + (m ? 13 : 18), y, m ? 7 : 9, col)
    file(name + '-visit')
    if (code) {
      sheet(width, h, paper)
      const left = m ? 10 : 21
      icon(data, 'github', left + 10, y, m ? 19 : 24, ink)
      label('Code', left + (m ? 26 : 32), y + 6, m ? 17 : 22, 750, ink, 'Body', -0.02)
      file(name + '-code')
    }
  }
  const labels = ['LinkedIn', 'Email', m ? 'Coffee' : 'Buy me a coffee']
  for (const [i, key] of ['linkedin', 'mail', 'coffee'].entries()) {
    const widths = [0.35, 0.3, 0.35]
    sheet((m ? 440 : 1000) * widths[i], m ? 76 : 98, '#081e44')
    const x = W / 2 + (m ? 1 : 0),
      y = H * 0.45
    const size = m ? 17 : 22
    const w = label(
      labels[i],
      x + size * 0.76,
      y + size * 0.34,
      size,
      700,
      paper,
      'Body',
      -0.01,
      'center',
    )
    c.save()
    c.translate(x - w * 0.5 - size * 0.66, y - 0.55 * size)
    c.scale(size / 24, size / 24)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    if (!i) label('in', 0, 23, 30, 800, '#ffbe61', 'Body', -0.045)
    if (i === 1) {
      c.beginPath()
      c.roundRect(0, 4, 25, 18, 2)
      c.lineWidth = 2.5
      c.strokeStyle = '#ffbe61'
      c.stroke()
      line(
        [
          [1, 5],
          [12, 14],
          [24, 5],
        ],
        '#ffbe61',
        2.5,
      )
    }
    if (i === 2) {
      c.fillStyle = '#ffbe61'
      c.beginPath()
      c.roundRect(0, 6, 20, 16, [1, 1, 7, 7])
      c.fill()
      c.beginPath()
      c.arc(21, 12, 5, -pi * 0.5, pi * 0.5)
      c.strokeStyle = '#ffbe61'
      c.lineWidth = 2.6
      c.stroke()
      line(
        [
          [-1, 25],
          [22, 25],
        ],
        '#ffbe61',
        2,
      )
    }
    c.restore()
    Object.assign(files, save(key + (m ? '-mobile' : '')))
  }
  return files
}
function night(m, data) {
  const h = m ? 332 : 408
  reset(757)
  sheet(m ? 440 : 1000, m ? 396 : 496, '#081e44')
  gradient(0, h, [
    [0, '#081e44'],
    [0.62, '#102a54'],
    [0.78, '#1e477c'],
    [0.92, '#896eb0'],
    [1, '#fda48c'],
  ])
  let fx = ''
  for (let i = 0; i < 125; i++) {
    const x = rnd(0, W),
      y = rnd(0, h * 0.92)
    if (x > W * 0.11 && x < W * 0.89 && y > h * 0.22 && y < h * 0.78) continue
    if (i % 6 === 0) fx += sparkle(x, y, rnd(4, 9), '#ffe786', rnd(1.6, 4.8))
    else oval(x, y, rnd(0.5, 1.7), 1, '#fff8eaad')
  }
  const mx = m ? 366 : 842,
    my = h - (m ? 49 : 70)
  oval(mx, my, m ? 14 : 24, m ? 14 : 24, '#ffeabb')
  for (let j = 0; j < 3; j++) {
    c.fillStyle = ['#495187', '#253b68', '#0d2953'][j]
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= W + 10; x += 10) {
      const t = Math.abs(x / W - 0.5) * 2
      c.lineTo(x, h - Math.max(0, t ** 2 * (48 + Math.cos(x * 0.039 + j * 4) * 12 + rnd(0, 6)) - j * 12))
    }
    c.lineTo(W, h)
    c.fill()
  }
  sea(h, true)
  for (let j = 0; j < 65; j++) {
    const a = rnd(0, 1)
    oval(mx + rnd(-1, 1) * (25 + 31 * a), h + 3 + a * (H - h) * 0.88, rnd(2, 18), 1, '#ffeab45c')
  }
  const cy = m ? 147 : 186
  label(
    'MORE ABOUT MY WORK',
    W / 2,
    cy - (m ? 37 : 54),
    m ? 12 : 16,
    700,
    '#ffcd83',
    'Mono',
    0.15,
    'center',
  )
  label(
    'asilturkmen.com',
    W / 2 - (m ? 15 : 28),
    cy + (m ? 8 : 15),
    m ? 33 : 64,
    780,
    paper,
    'Display',
    -0.006,
    'center',
  )
  arrow(W / 2 + (m ? 137 : 262), cy - (m ? 4 : 7), m ? 12 : 23, '#ffcb76')
  label(
    'Projects  ·  Case studies  ·  CV',
    W / 2,
    cy + (m ? 39 : 60),
    m ? 16 : 23,
    550,
    '#c1d6ee',
    'Body',
    -0.01,
    'center',
  )
  fx += orbit(data, m)
  for (let i = 0; i < 19; i++)
    fx += sparkle(rnd(0, W), rnd(h + 8, H - 4), rnd(2, 6), '#ffebba', rnd(2, 6))
  fx += sail(m ? 100 : 210, h + 34, 0.49)
  fx += `<g opacity="0"><animate attributeName="opacity" dur="8s" values="0;1;0;0" keyTimes="0;.048;.12;1" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" dur="8s" values="${W * 0.78} -10;${W * 0.58} 42;${W * 0.58} 42" keyTimes="0;.12;1" repeatCount="indefinite"/><path d="M0 0l77 -29L2 3Z" fill="#ffe4ad"/></g>`
  return fx
}
function save(name, overlay = '', quality = 0.94) {
  const data = c.canvas.toDataURL('image/webp', quality)
  if (!overlay) return { [name + '.webp']: data }
  const wrap = (fx) =>
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><image xlink:href="${data}" width="${W}" height="${H}"/>${fx}</svg>`
  return {
    [name + '.svg']: wrap(overlay),
    [name + '-still.svg']: wrap(overlay.replace(/<animate(?:Transform)? [^>]+\/>/g, '').replace(/>\s+</g, '><')),
  }
}
export async function draw(name) {
  await ready
  const files = {}
  for (const m of [false, true]) {
    const id = name + (m ? '-mobile' : '')
    if (name === 'coast') Object.assign(files, save(id, postcard(m)))
    if (name === 'night') Object.assign(files, save(id, night(m, await icons)))
    if (name === 'work') Object.assign(files, save(id, work(m)))
    if (name === 'links') Object.assign(files, links(m, await icons))
    if (Object.hasOwn(collection, name)) {
      await project(name, m)
      Object.assign(files, save(id))
    }
  }
  return files
}
