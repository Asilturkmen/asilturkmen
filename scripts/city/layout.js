import { district, project } from './district.js'

const fonts = [
  [
    'Heading',
    '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal',
    '100 800',
  ],
  ['Body', '@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal', '100 900'],
  ['Mono', '@fontsource/space-mono/files/space-mono-latin-700-normal', '700'],
]
const ready = Promise.all(
  fonts.map(async ([family, path, weight]) => {
    document.fonts.add(
      await new FontFace(family, 'url(/node_modules/' + path + '.woff2)', { weight }).load(),
    )
  }),
)
const icons = await fetch('/scripts/icons.json').then((r) => r.json())
let light, m, W, c, H, bg, ink, soft, border, accent
const round = (x) => Math.round(x * 100) / 100
const canvas = (w, h) => {
  const a = document.createElement('canvas')
  a.width = w * 2
  a.height = h * 2
  return a
}
function begin(h) {
  H = h
  c = canvas(W, H).getContext('2d')
  c.scale(2, 2)
  c.fillStyle = bg
  c.fillRect(0, 0, W, H)
  c.lineCap = c.lineJoin = 'round'
}
function text(str, x, y, sz, weight, color = ink, font = 'Body', ls = 0, align = 'left') {
  c.font = weight + ' ' + sz + 'px ' + font
  c.fillStyle = color
  c.letterSpacing = ls + 'px'
  c.textAlign = align
  c.fillText(str, x, y)
  return c.measureText(str).width
}
function line(points, color, width = 1) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.stroke()
}
function dot(x, y, r, color) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
}
function arrow(x, y, size, col) {
  line(
    [
      [x - size, y + size],
      [x + size, y - size],
    ],
    col,
    size * 0.34,
  )
  line(
    [
      [x - size * 0.83, y - size],
      [x + size, y - size],
      [x + size, y + size * 0.83],
    ],
    col,
    size * 0.34,
  )
}
function haze(x, y, r, tint) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, tint)
  g.addColorStop(1, tint.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
function icon(key, x, y, sz, color) {
  c.save()
  c.translate(x - sz / 2, y - sz / 2)
  c.scale(sz / 24, sz / 24)
  c.fillStyle = color
  c.fill(new Path2D(icons[key].d))
  c.restore()
}
const forever = 'repeatCount="indefinite"'
function scene() {
  begin(m ? 372 : 331)
  const { city, train } = district(light)
  const x = m ? 231 : 748,
    y = m ? 277 : 194,
    s = m ? 0.728 : 1
  const pt = (a, b, d) => {
    const [u, v] = project(a, b, d)
    return [round(x + s * u), round(y + s * v)]
  }
  haze(x, y - 42, 315 * s, light ? '#9ae9ca88' : '#095342a1')
  haze(x - 140 * s, y - 15, 212 * s, light ? '#b9d8ff99' : '#1645826b')
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  for (let j = -12; j < 14; j++) {
    for (const side of [-1, 1]) {
      line(
        [project(j * 24, 0, -340 * side), project(j * 24, 0, 340 * side)].map(([u, v]) => [u * side, v]),
        light ? '#21807610' : '#51d9ba10',
      )
    }
  }
  c.drawImage(city, -360, -247, 720, 452)
  c.restore()
  // Feather the outlying blocks into the GitHub surface.
  function fade(x1, y1, x2, y2) {
    const g = c.createLinearGradient(x1, y1, x2, y2)
    g.addColorStop(0, bg)
    g.addColorStop(1, bg + '00')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
  }
  fade(0, H, 0, H - (m ? 42 : 36))
  if (m) {
    fade(0, 126, 0, 165)
    fade(0, 0, 28, 0)
  } else {
    fade(402, 0, 564, 0)
    fade(0, 0, 0, 24)
  }
  const left = m ? 15 : 26
  const ty = m ? 25 : 56
  // A compact mark derived from a fork and two commit dots.
  c.save()
  c.translate(left, ty)
  c.scale(m ? 0.76 : 1, m ? 0.76 : 1)
  line(
    [
      [5, -10],
      [5, 10],
    ],
    accent,
    3,
  )
  c.beginPath()
  c.moveTo(5, 5)
  c.bezierCurveTo(5, -3, 22, 4, 22, -7)
  c.stroke()
  for (const [a, b] of [
    [5, -10],
    [5, 10],
    [22, -8],
  ]) {
    dot(a, b, 5, accent)
    dot(a, b, 2, bg)
  }
  c.restore()
  text(
    'FULL-STACK DEVELOPER',
    left + (m ? 31 : 39),
    ty + (m ? 5 : 6),
    m ? 14 : 16,
    700,
    accent,
    'Mono',
    m ? 1.2 : 1.9,
  )
  const end = text(
    'Asil Türkmen',
    left - 2,
    m ? 87 : 147,
    m ? 58 : 72,
    790,
    ink,
    'Heading',
    m ? -0.68 : -0.78,
  )
  dot(left + end + (m ? 5 : 8), m ? 83 : 141, m ? 4.9 : 6.7, accent)
  text('Software Engineering at EMU', left, m ? 118 : 189, m ? 19 : 23, 530, soft, 'Body', -0.4)
  const loc = m ? 145 : 221
  c.save()
  c.translate(left + 9, loc - 6)
  c.scale(0.84, 0.84)
  c.strokeStyle = soft
  c.lineWidth = 2.3
  c.stroke(new Path2D('M0 11 C-3 7 -8 2 -8 -3 A8 8 0 1 1 8 -3 C8 2 3 7 0 11Z'))
  dot(0, -3, 2.6, soft)
  c.restore()
  text('Cyprus', left + 24, loc, m ? 17 : 20, 550, soft)
  const yy = m ? 145 : 282
  const site = m ? 130 : left
  if (m)
    line(
      [
        [109, 132],
        [109, 145],
      ],
      border,
      1.5,
    )
  const width = text('asilturkmen.com', site, yy, m ? 18 : 24, 750, accent, 'Body', -0.35)
  arrow(site + width + 16, yy - (m ? 6 : 8), m ? 5 : 6.7, accent)

  const start = -202,
    endX = 310
  const position = (a) => {
    const [u, v] = pt(a, 19.5, 131)
    return [round(u - 66 * s), round(v - 38 * s)].join(' ')
  }
  let fx = `<g transform="translate(${position(-40)})">
    <animateTransform attributeName="transform" type="translate" values="${position(start)};${position(endX)}" begin="-2.1s" dur="8s" ${forever}/>
    <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.13;.84;.96;1" begin="-2.1s" dur="8s" ${forever}/>
    <image width="${132 * s}" height="${60 * s}" xlink:href="${train.toDataURL('image/webp', 0.97)}"/></g>`
  // A tiny changing sign in the plane of the tower's actual facade.
  const [l, t] = pt(-40.5, 148, 21.95),
    [r, b] = pt(16.5, 148, 21.95),
    [, bottom] = pt(-40.5, 112, 21.95)
  const cells = (rows) =>
    rows.flatMap((row, y) => [...row].map((bit, x) => (bit === '1' ? `M${x} ${y}h1v1h-1Z` : ''))).join('')
  const heart = cells(['01100110', '11111111', '11111111', '01111110', '00111100', '00011000'])
  const initials = cells([
    '0111011111',
    '1001000100',
    '1001000100',
    '1111000100',
    '1001000100',
    '1001000100',
  ])
  fx += `<g transform="matrix(${(r - l) / 57} ${(b - t) / 57} 0 ${(bottom - t) / 36} ${l} ${t})" opacity="0">
    <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;.55;.57;.84;.86;1" dur="14s" ${forever}/>
    <rect width="57" height="36" fill="#8affad"/>
    <path d="${heart}" transform="translate(12.5 6) scale(4)" fill="#072e36">
      <animate attributeName="opacity" calcMode="discrete" values="1;0;1" keyTimes="0;.7;.91" dur="14s" ${forever}/>
    </path>
    <path d="${initials}" transform="translate(8.5 6) scale(4)" fill="#072e36" opacity="0">
      <animate attributeName="opacity" calcMode="discrete" values="0;1;0" keyTimes="0;.7;.91" dur="14s" ${forever}/>
    </path></g>`
  for (const [a, b, d] of [
    [-2, 187, -1],
    [-28, 137, -63],
    [58, 131, -68],
    [56, 107, 7],
  ]) {
    const [u, v] = pt(a, b, d)
    fx += `<g transform="translate(${u} ${v})"><circle r="6" fill="#ff7259" opacity=".27"><animate attributeName="opacity" values=".03;.62;.03;.03" dur="2s" ${forever}/></circle><circle fill="#ff5b60" r="1.6"/></g>`
  }
  // A few floors switch on and off. Project the four pane corners with the camera.
  for (let k = 0; k < 26; k++) {
    const a = -39 + 6 * ((k * 7) % 10),
      b = 99 - 8 * ((k * 3) % 8)
    const corners = [
      [-2, 1.8],
      [2, 1.8],
      [2, -1.8],
      [-2, -1.8],
    ].map(([i, j]) => pt(a + i, b + j, 21.5).join(','))
    fx += `<polygon points="${corners.join(' ')}" fill="${k % 4 ? '#94ffb1' : '#ffdb75'}" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;.51;.54;.81;.84;1" begin="-${round(k * 1.31)}s" dur="${5 + (k % 6)}s" ${forever}/></polygon>`
  }
  return fx
}

// A continuous ribbon in motion, two staggered rows on still mobile layouts.
const stack = [
  ['typescript', '#3395fa'],
  ['react', '#50dafa'],
  ['nextdotjs'],
  ['vuedotjs', '#4fc08d'],
  ['vite', '#9a83ff'],
  ['tailwindcss', '#2cc7ee'],
  ['nodedotjs', '#80cb71'],
  ['laravel', '#ff6e64'],
  ['python', '#6eb4ed'],
  ['flask'],
  ['postgresql', '#89aaff'],
  ['sqlite', '#6dbbdf'],
  ['unity'],
  ['csharp', '#a58aee'],
  ['docker', '#43adff'],
  ['git', '#ff7050'],
  ['vercel'],
]
function tools() {
  begin(m ? 58 : 69)
  const dx = m ? 47 : W / stack.length
  const length = dx * stack.length
  const marks = stack
    .map(([id, col], i) => {
      const mono = !col
      const color = mono ? ink : light ? icons[id].hex : col
      const d = (m ? 25 : 28) * (['react', 'tailwindcss', 'docker'].includes(id) ? 1.13 : 1)
      return `<path transform="translate(${round(dx * (i + 0.5))} ${H / 2}) scale(${round(d / 24)}) translate(-12 -12)" fill="${color}" d="${icons[id].d}"/>`
    })
    .join('')
  return `<defs><g id="tools">${marks}</g><linearGradient id="fade"><stop stop-color="${bg}"/><stop offset="1" stop-color="${bg}" stop-opacity="0"/></linearGradient></defs>
    <g><animateTransform attributeName="transform" type="translate" from="0 0" to="-${length} 0" dur="49s" ${forever}/>
    <use xlink:href="#tools"/><use x="${length}" xlink:href="#tools"/></g>
    <rect width="28" height="${H}" fill="url(#fade)"/><rect transform="translate(${W} 0) scale(-1 1)" width="28" height="${H}" fill="url(#fade)"/>`
}
function staticTools() {
  begin(78)
  stack.forEach(([id, col], i) => {
    const x = (i < 9 ? 28 : 52) + (i % 9) * 48
    icon(id, x, i < 9 ? 20 : 57, 22, !col ? ink : light ? icons[id].hex : col)
  })
}

// Source crop rectangles keep each project's focal point above its title.
const projects = [
  ['dictionary', 'NedirBeo', 'nedirbeo.webp', [487, 398, 1135], [485, 360, 580], '#0c2220', '#72efb0'],
  ['game', 'Wipeout', 'wipeout-course.png', [128, 211, 1242], [287, 158, 909], '#0b1c32', '#91caff'],
  ['expenses', 'HesAppcım', 'hesappcim.jpg', [97, 269, 1175], [295, 245, 801], '#1b1530', '#cfb2ff'],
  [
    'restaurant',
    'Yayla Yemek Evi',
    'yayla-yemek-evi.webp',
    [721, 301, 576],
    [763, 244, 506],
    '#281913',
    '#ffc18a',
  ],
]

function segment(name, x0, x1, y0 = 0, y1 = H) {
  const out = canvas(x1 - x0, y1 - y0)
  out.getContext('2d').drawImage(c.canvas, -x0 * 2, -y0 * 2)
  return { [name + '.webp']: out.toDataURL('image/webp', 0.965) }
}

function action(x, y, w, h, label, color, base) {
  const box = new Path2D()
  box.roundRect(x, y, w, h, m ? 8 : 10)
  const source = label === 'GitHub'
  c.fillStyle = source ? '#101522aa' : color
  c.fill(box)
  const center = y + h / 2
  if (source) {
    c.strokeStyle = '#ffffff55'
    c.lineWidth = 1.3
    c.stroke(box)
    icon('github', x + (m ? w / 2 : 24), center, m ? 22 : 21, '#fff')
    if (!m) text('Repo', x + 44, center + 6, 18, 740, '#ffffff')
    return
  }
  const size = m ? 16 : 18
  const gap = m ? 19 : 23
  c.font = '780 ' + size + 'px Body'
  c.letterSpacing = '0px'
  const left = x + (w - c.measureText(label).width - gap) / 2
  const tw = text(label, left, center + size * 0.34, size, 780, base)
  arrow(left + tw + gap * 0.72, center, m ? 4.8 : 5.8, base)
}

async function cards(i, key) {
  const pair = projects.slice(i, i + 2)
  const covers = await Promise.all(
    pair.map(async ([, , file]) => {
      const image = new Image()
      image.src = '/media/covers/' + file
      await image.decode()
      return image
    }),
  )
  begin(m ? 164 : 176)
  const output = {}
  const pad = m ? 5 : 9
  const half = W / 2
  const w = half - 2 * pad
  const h = H - 2 * pad
  const withCode = i === 2
  // Full-width image slices above the controls keep the entire cover linked to the live project.
  const cut = m ? 111 : 102
  for (const [j, [id, title, , desktop, phone, base, color]] of pair.entries()) {
    const start = j * half
    const end = start + half
    const mask = new Path2D()
    mask.roundRect(0, 0, w, h, m ? 12 : 16)
    c.save()
    c.translate(start + pad, pad)
    c.clip(mask)
    const [sx, sy, sw] = m ? phone : desktop
    c.imageSmoothingQuality = 'high'
    if (id === 'dictionary') {
      // Defocus the definition under Garavolli while keeping the word sharp.
      const edge = ((605 - sy) * w) / sw
      const backdrop = canvas(10, 3)
      const blur = backdrop.getContext('2d')
      blur.imageSmoothingQuality = 'high'
      blur.drawImage(covers[j], sx, 578, sw, 26, 0, 0, backdrop.width, backdrop.height)
      c.drawImage(backdrop, 0, edge * 0.72, w, h - edge * 0.72)
      const focus = canvas(w, h).getContext('2d')
      focus.scale(2, 2)
      focus.drawImage(covers[j], sx, sy, sw, 605 - sy, 0, 0, w, edge)
      const fade = focus.createLinearGradient(0, edge * 0.84, 0, edge)
      fade.addColorStop(0, '#fff')
      fade.addColorStop(1, '#fff0')
      focus.globalCompositeOperation = 'destination-in'
      focus.fillStyle = fade
      focus.fillRect(0, 0, w, h)
      c.drawImage(focus.canvas, 0, 0, w, h)
    } else {
      c.drawImage(covers[j], sx, sy, sw, (sw * h) / w, 0, 0, w, h)
    }
    const pale = id === 'expenses'
    const tint = pale ? '#f8f6ff' : base
    const shade = c.createLinearGradient(0, 0, 0, h)
    shade.addColorStop(m ? 0.4 : 0.55, tint + '00')
    shade.addColorStop(m ? 0.62 : 0.8, tint + (pale ? '88' : '50'))
    shade.addColorStop(1, tint + (pale ? '66' : '34'))
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
    const inset = m ? 11 : 19
    const btnH = m ? 34 : 40
    const btnY = h - btnH - (m ? 9 : 14)
    const codeWidth = m ? 45 : 111
    const codeX = w - codeWidth - inset
    const label = id === 'game' ? 'itch.io' : 'Visit'
    const btnW = m ? (withCode ? codeX - inset - 9 : w - 2 * inset) : withCode ? 88 : 106
    const btnX = m ? inset : (withCode ? codeX - 17 : w - inset) - btnW
    if (withCode) {
      const boundary = half - W * 0.15 - pad
      if (btnX + btnW >= boundary || codeX <= boundary || pad + btnY < cut) {
        throw new Error('The link boundary crosses a button on ' + id)
      }
    }
    const titleY = m ? btnY - 10 : btnY + btnH / 2 + 10
    c.shadowColor = pale ? '#fffd' : '#000c'
    c.shadowBlur = 8
    const maxTitle = m ? w - inset * 2 : btnX - inset - 15
    let font = m ? 22 : 30
    c.letterSpacing = (m ? -0.45 : -0.75) + 'px'
    c.font = '780 ' + font + 'px Heading'
    while (font > 16 && c.measureText(title).width > maxTitle) {
      font -= 0.5
      c.font = '780 ' + font + 'px Heading'
    }
    if (c.measureText(title).width > maxTitle) throw new Error('Title does not fit on ' + id)
    text(title, inset, titleY, font, 780, pale ? base : '#ffffff', 'Heading', m ? -0.45 : -0.75)
    c.shadowBlur = 0
    action(btnX, btnY, btnW, btnH, label, color, base)
    if (withCode) action(codeX, btnY, codeWidth, btnH, 'GitHub')
    c.strokeStyle = '#ffffff30'
    c.lineWidth = 2.4
    c.stroke(mask)
    c.restore()
    if (!withCode) {
      Object.assign(output, segment(key(id), start, end))
    } else {
      Object.assign(output, segment(key(id), start, end, 0, cut))
    }
  }
  if (withCode) {
    for (const [j, [id]] of pair.entries()) {
      const end = (j + 1) * half
      const split = end - W * 0.15
      Object.assign(output, segment(key(id + '-link'), j * half, split, cut))
      Object.assign(output, segment(key(id + '-code'), split, end, cut))
    }
  }
  return output
}

function contact(key) {
  begin(m ? 65 : 76)
  line(
    [
      [m ? 9 : 26, 0.5],
      [W - (m ? 9 : 26), 0.5],
    ],
    border,
  )
  const y = H * 0.55
  const sections = [
    ['linkedin', 'LinkedIn', 0, 0.35],
    ['email', 'Email', 0.35, 0.65],
    ['coffee', m ? 'Coffee' : 'Buy me a coffee', 0.65, 1],
  ]
  const result = {}
  for (const [id, label, start, end] of sections) {
    const size = m ? 17.5 : 20
    c.font = '650 ' + size + 'px Body'
    const width = c.measureText(label).width
    const x = (W * (start + end)) / 2 - width / 2 - size * 0.8
    text(label, x + size * 1.55, y + size * 0.32, size, 650, ink, 'Body', -0.15)
    c.save()
    c.translate(x, y - size * 0.56)
    c.scale(size / 21, size / 21)
    c.fillStyle = accent
    c.strokeStyle = accent
    c.lineWidth = 2.2
    if (id === 'linkedin') text('in', 0, 21, 27, 850, accent, 'Body', -0.8)
    if (id === 'email') {
      c.beginPath()
      c.roundRect(0, 3, 22, 16, 2)
      c.stroke()
      line(
        [
          [0, 4],
          [11, 12],
          [22, 4],
        ],
        accent,
        2,
      )
    }
    if (id === 'coffee') {
      c.beginPath()
      c.roundRect(0, 5, 17, 14, [1, 1, 6, 6])
      c.fill()
      c.beginPath()
      c.arc(17, 11, 4, -Math.PI * 0.5, Math.PI * 0.5)
      c.stroke()
      line(
        [
          [0, 22],
          [19, 22],
        ],
        accent,
        1.8,
      )
    }
    c.restore()
    Object.assign(result, segment(key(id), W * start, W * end))
  }
  return result
}
function output(name, fx = '') {
  const image = c.canvas.toDataURL('image/webp', 0.96)
  if (!fx) return { [name + '.webp']: image }
  const svg = (extra) =>
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><image xlink:href="${image}" width="${W}" height="${H}"/>${extra}</svg>`.replace(
      />\s+</g,
      '><',
    )
  return {
    [name + '.svg']: svg(fx),
    [name + '-still.svg']: svg(fx.replace(/<animate(?:Transform)? [^>]+\/>/g, '')),
  }
}

export async function draw(theme, size, projectsOnly = false) {
  await ready
  m = size === 'mobile'
  light = theme === 'light'
  W = m ? 440 : 1000
  bg = light ? '#ffffff' : '#0d1117'
  ink = light ? '#172332' : '#f0f6fc'
  soft = light ? '#46586a' : '#a5b2c2'
  border = light ? '#d1d9e0' : '#30363d'
  accent = light ? '#14783e' : '#56df91'
  const key = (name) => [name, theme, size].join('-')
  const result = { ...(await cards(0, key)), ...(await cards(2, key)) }
  if (projectsOnly) return result
  Object.assign(result, output(key('district'), scene()))
  Object.assign(result, output(key('stack'), tools()))
  if (m) {
    staticTools()
    delete result[key('stack') + '-still.svg']
    Object.assign(result, output(key('stack') + '-still'))
  }
  return { ...result, ...contact(key) }
}
