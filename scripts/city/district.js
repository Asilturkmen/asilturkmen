import * as T from 'three'
import { RoundedBoxGeometry } from '/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'

// All coordinates are in the same orthographic scene, including the separate train layer.
const yaw = 0.615,
  pitch = 0.49,
  sn = Math.sin(yaw),
  cs = Math.cos(yaw),
  sp = Math.sin(pitch),
  cp = Math.cos(pitch)
export function project(x, y, z) {
  return [x * cs - z * sn, (x * sn + z * cs) * sp - y * cp]
}
const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const materials = new Map(),
  geometries = new Map()
let scene, seed, day, phase, season
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const choose = (a) => a[Math.floor(random() * a.length)]
function shape(id, factory) {
  if (!geometries.has(id)) geometries.set(id, factory())
  return geometries.get(id)
}
function put(g, m, x, y, z) {
  const a = new T.Mesh(g, m)
  a.position.set(x, y, z)
  a.castShadow = a.receiveShadow = !m.isMeshBasicMaterial
  scene.add(a)
  return a
}
function paint(c) {
  if (!materials.has(c)) {
    materials.set(
      c,
      c.startsWith('!')
        ? new T.MeshBasicMaterial({ color: c.slice(1) })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.67, metalness: 0.055 }),
    )
  }
  return materials.get(c)
}
function block(c, x, y, z, w, h, d, r = 0) {
  const geo = r
    ? shape([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 2, r))
    : shape('cube', () => new T.BoxGeometry())
  const a = put(geo, paint(c), x, y, z)
  if (!r) a.scale.set(w, h, d)
  return a
}
function towerTop(c, x, y, z, r, h) {
  const a = put(
    shape('pole', () => new T.CylinderGeometry(1, 1, 1, 10)),
    paint(c),
    x,
    y,
    z,
  )
  a.scale.set(r, h, r)
}
function gem(c, x, y, z, r, h) {
  const a = put(
    shape('crown', () => new T.IcosahedronGeometry(1, 1)),
    paint(c),
    x,
    y,
    z,
  )
  a.scale.set(r, h, r)
  a.rotation.y = random() * 3
}
const mint = '!#6affe1',
  lime = '!#a4ff96',
  cream = '!#ffdd8c',
  aqua = '!#78dafa',
  red = '!#ff675d',
  glass = '#163454'
function drawScene(w, h, ox, oy, model) {
  scene = new T.Scene()
  const cam = new T.OrthographicCamera(-ox, w - ox, oy, oy - h, 1, 3000)
  cam.position.set(sn * cp * 1250, sp * 1250, cs * cp * 1250)
  cam.lookAt(0, 0, 0)
  const [key, fill, sky, strength, ambient] = {
    dawn: [0xffbc80, 0xffbf87, 0xbddaff, 2.9, 1.6],
    day: [0xfff6da, 0xb9f0ff, 0xe0edff, 2.36, 1.94],
    dusk: [0xff975d, 0xff7695, 0xbd9bff, 2.7, 1.15],
    night: [0x80abff, 0x42ffc6, 0xa8baff, 1.6, 1.05],
  }[phase]
  const sun = new T.DirectionalLight(key, strength)
  sun.position.set(phase === 'dusk' ? 430 : -380, day || phase === 'night' ? 590 : 260, 250)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -360,
    right: 360,
    top: 340,
    bottom: -340,
    near: 20,
    far: 1500,
  })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00015
  sun.shadow.normalBias = 0.23
  const rim = new T.DirectionalLight(fill, 2.15)
  rim.position.set(40, 110, -220)
  scene.add(sun, rim, new T.HemisphereLight(sky, 0x6b8bc0, ambient))
  model()
  renderer.setSize(w * 2, h * 2)
  renderer.render(scene, cam)
  const result = document.createElement('canvas')
  result.width = w * 2
  result.height = h * 2
  result.getContext('2d').drawImage(renderer.domElement, 0, 0)
  sun.shadow.dispose()
  for (const o of scene.children)
    if (o.material?.map) {
      o.material.map.dispose()
      o.material.dispose()
    }
  return result
}

// Painted glass signs sit on the walls and pick up the same perspective as the windows.
function sign(x, y, z, w, h, type, side = false) {
  const face = document.createElement('canvas')
  face.width = 384
  face.height = Math.round((384 * h) / w)
  const g = face.getContext('2d')
  g.scale(384 / w, 384 / w)
  g.fillStyle = type === 'code' ? '#8affad' : '#113656'
  g.fillRect(0, 0, w, h)
  g.strokeStyle = type === 'code' ? '#05263a' : '#93e9ff'
  g.lineWidth = w * 0.051
  g.lineCap = 'round'
  g.lineJoin = 'round'
  function line(...points) {
    g.beginPath()
    points.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)))
    g.stroke()
  }
  if (type === 'code') {
    line([0.31, 0.28], [0.13, 0.5], [0.31, 0.72])
    line([0.57, 0.17], [0.43, 0.83])
    line([0.69, 0.28], [0.87, 0.5], [0.69, 0.72])
  } else {
    line([0.33, 0.23], [0.33, 0.76])
    g.beginPath()
    g.moveTo(0.33 * w, 0.67 * h)
    g.bezierCurveTo(0.33 * w, 0.48 * h, 0.72 * w, 0.6 * h, 0.72 * w, 0.35 * h)
    g.stroke()
    for (const [a, b] of [
      [0.33, 0.2],
      [0.33, 0.78],
      [0.72, 0.27],
    ]) {
      g.beginPath()
      g.arc(a * w, b * h, w * 0.082, 0, Math.PI * 2)
      g.fillStyle = '#113656'
      g.fill()
      g.stroke()
    }
  }
  const map = new T.CanvasTexture(face)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const plate = put(
    shape('sign', () => new T.PlaneGeometry()),
    new T.MeshBasicMaterial({ map }),
    x,
    y,
    z,
  )
  plate.scale.set(w, h, 1)
  if (side) plate.rotation.y = Math.PI / 2
}

const leaves = {
  spring: ['#42bb61', '#ffa4ce', '#ffe4bd'],
  summer: ['#74df66', '#58b950', '#19d990'],
  autumn: ['#ffc253', '#ed6e37', '#f54642'],
  winter: ['#47ba9a', '#88d4ad', '#2b9a8c'],
}
function tree(x, z, size) {
  towerTop('#604447', x, 5, z, 1.2, 10)
  gem(choose(['#0b8870', '#298350', '#3ba957']), x, size * 0.7 + 4, z, 5.8, size * 0.74)
  gem(choose(leaves[season]), x, size + 5, z, 4.85, size * 0.58)
}
function antenna(x, y, z) {
  towerTop('#294666', x, y + 9, z, 0.85, 20)
  towerTop('#d6efff', x, y + 16, z, 0.45, 15)
  gem(red, x, y + 24, z, 1.87, 1.65)
}
function building(x, z, w, d, h, scheme, kind) {
  const [body, edge, lamp, lit] = scheme
  const top = h + 5
  block('#152433', x, 3, z, w + 4, 6, d + 4, 1.5)
  block(body, x, 5 + h / 2, z, w, h, d, 1.4)
  block(edge, x, top - 1, z, w + 1.6, 3, d + 1.6)
  block(body, x, top + 0.52, z, w - 4, 1, d - 4)
  for (const side of [false, true]) {
    const span = side ? d : w
    const wall = (u, y, a, b, c, t = 0.75) =>
      side
        ? block(c, x + w * 0.5 + 0.14, y, z + u, t, b, a)
        : block(c, x + u, y, z + d * 0.5 + 0.14, a, b, t)
    const cols = Math.floor((span - 5) / 6)
    for (let f = 0; f < Math.floor((h - 9) / 8); f++) {
      const y = top - 6 - f * 8
      if (kind === 'code' && !side && f < 5) continue
      if (kind === 'git' && side && f < 5) continue
      if (kind === 'stripe' && f % 3 === 0) {
        wall(0, y, span - 3, 3.45, lit)
      } else {
        for (let i = 0; i < cols; i++) {
          const wc =
            kind === 'code' && !side
              ? glass
              : random() < (day ? 0.22 : 0.49)
                ? random() > 0.8
                  ? cream
                  : lamp
                : glass
          wall((i - (cols - 1) / 2) * 6, y, 4.1, 3.6, wc)
        }
      }
    }
    for (const k of [-1, 1]) wall(k * (span / 2 - 2), top - h / 2, 1.2, h - 5, edge)
    wall(0, top - 2, span - 1.2, 1.7, lit, 1.2)
    if (h > 85) wall(0, top - 46, span, 2.5, edge, 1.8)
  }
  if (kind === 'code') sign(x, top - 23, z + d / 2 + 0.95, w - 7, 36, 'code')
  if (kind === 'git') sign(x + w / 2 + 0.95, top - 23, z, d - 6, 34, 'git', true)
  for (let i = 0; i < 3; i++) {
    const a = x + 5 + i * 5 - w / 3,
      b = z - d * 0.22
    block(edge, a, top + 3, b, 4.3, 4, 8)
    block('#223747', a, top + 5.1, b, 2, 0.6, 5)
  }
  if (kind === 'code') {
    block(edge, x + 7, top + 5, z + 4, 25, 9, 19, 1)
    block(lime, x + 7, top + 9, z + 4, 26, 1.3, 20)
    antenna(x + 10, top + 10, z + 4)
  } else if (h > 77) antenna(x - 6, top + 1, z + 5)
}
function viaduct() {
  for (let x = -210; x <= 315; x += 43) {
    block('#51657b', x, -11, 131, 7, 53, 10)
    block('#95b5c1', x, 9, 131, 13, 7, 14)
    block('#132940', x, 12, 131, 16, 3, 16)
  }
  block('#24344b', 45, 14, 131, 555, 6, 15)
  block('#7f94a2', 45, 16.5, 131, 555, 1.6, 16)
  block('!#46c998', 45, 14.2, 138.55, 555, 0.88, 1)
  for (const z of [127, 135]) block('#192734', 45, 18, z, 555, 1.4, 1.8)
}

function metropolis() {
  seed = 5
  const ground = day
    ? ['#d6e7ef', '#d0dee6', '#b0d7d7', '#91afa9']
    : ['#203649', '#182c41', '#264755', '#1c343d']
  const greens = ['#0f7453', '#229d52', '#53ce65', '#49eb85', '#1b9362']
  for (let i = -10; i <= 11; i++)
    for (let j = -8; j <= 7; j++) {
      const x = i * 24,
        z = j * 24
      const core = Math.abs(i) < 7 && Math.abs(j) < 5
      if (!core && random() < 0.29) continue
      const h = core ? -2 : -Math.floor(random() * 4) * 5 - 5
      const c = !core && random() < 0.32 ? choose(greens) : choose(ground)
      block(c, x, h - 8, z, 22.4, 16, 22.4, 1)
      if (!core && random() < 0.21) {
        const a = choose(greens)
        block(a, x, h + 6, z, 19, 12, 19, 1.2)
      }
    }
  // Two crossing boulevards, road paint and four pocket parks.
  block('#243447', 5, 0.4, 46, 385, 2, 21)
  block('#243447', -70, 0.3, -18, 22, 2, 249)
  for (let j = -17; j < 21; j++) if (Math.abs(j + 7) > 1) block('#f4eab0', j * 10, 1.48, 46, 5, 0.18, 0.9)
  for (let i = -13; i < 10; i++)
    if (Math.abs(i - 5) > 1) block('#f4eab0', -70, 1.43, i * 10, 0.9, 0.18, 5)
  for (let i = -3; i <= 3; i++)
    for (const d of [-1, 1]) {
      block('#c9e3da', -70 + i * 2.6, 1.5, 46 + d * 13, 1.4, 0.25, 4)
      block('#c9e3da', -70 + d * 14, 1.5, 46 + i * 2.6, 4, 0.25, 1.4)
    }
  const jade = ['#146752', '#43cb80', mint, lime]
  const slate = [day ? '#7da6bb' : '#285275', '#87bccb', aqua, mint]
  const steel = ['#284360', '#4076a2', cream, aqua]
  const pearl = ['#a4c8d3', '#dfefe1', cream, cream]
  const azure = ['#2a5986', '#5099fe', aqua, aqua]
  building(-137, -64, 38, 42, 70, slate)
  building(-22, -68, 49, 46, 107, azure, 'stripe')
  building(-12, -5, 64, 52, 148, jade, 'code')
  building(64, -73, 40, 37, 101, slate)
  building(122, -25, 47, 49, 73, pearl)
  building(62, 2, 42, 46, 77, steel, 'git')
  // Project towers and moving vehicles are projected onto these lots by the SVG server.
  for (const [x, z] of [
    [-143, 84],
    [23, 82],
    [-128, -121],
    [112, -95],
  ]) {
    block('#12765b', x, 0, z, 46, 4, 42, 3)
    for (let k = 0; k < 7; k++) tree(x + random() * 34 - 17, z + random() * 29 - 15, 9 + random() * 13)
  }
  for (let k = 0; k < 11; k++) tree(-154 + k * 31, 30, 7 + random() * 9)
  for (const x of [-156, 139, 182]) {
    const z = x % 2 ? 51 : 41
    const paint = choose(['#f4b445', '#eeeefd', '#f97968', '#2ac9ac'])
    block(paint, x, 4, z, 13, 4, 6, 1.2)
    block(glass, x - 0.5, 6.5, z, 8, 3, 5.8, 1)
    block(paint, x - 0.5, 8, z, 6, 0.4, 5.8)
    block(cream, x + 6.5, 4, z, 1, 1, 5)
  }
  for (let x = -158; x < 171; x += 39) {
    towerTop('#1d3346', x, 9, 58, 0.65, 18)
    block('#607e93', x, 18, 56, 1, 1, 6)
    block(cream, x, 17.5, 54, 2, 1.6, 4)
  }
  viaduct()
}
function express() {
  for (let i = -1; i <= 1; i++) {
    const x = i * 41
    block('#0a192b', x, 1, 0, 41, 3, 7)
    block('#edefce', x, 7, 0, 40, 11.5, 10.8, 2.6)
    block('#1dcc8a', x, 4.3, 0, 39.5, 3.1, 10.9, 1)
    block('#388995', x, 12.5, 0, 20, 1, 7)
    for (let j = -2; j <= 2; j++) block('#083054', x + j * 6.8, 8, 5.4, 5.5, 3.8, 0.6)
  }
  block('#0c2642', 60.8, 8, 0, 1.1, 6.2, 9, 0.5)
  for (const z of [-3, 3]) block(cream, 61.1, 4, z, 1.3, 1.6, 1.8)
}

export function district(time, foliage) {
  phase = time
  season = foliage
  day = phase === 'day'
  return drawScene(720, 452, 360, 247, metropolis).toDataURL('image/webp', 0.93)
}

export function expressImage() {
  phase = 'day'
  day = true
  return drawScene(132, 60, 66, 38, express)
}
