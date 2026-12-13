import * as T from 'three'
import { RoundedBoxGeometry } from '/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'

let seed
export function reset(n = 17) {
  seed = n
}
export function rnd(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return a + ((b - a) * seed) / 4294967296
}
export const pick = (list) => list[Math.floor(rnd(0, list.length))]
export const pi = Math.PI
const vec = ([x, y, z]) => new T.Vector3(x, y, z)
const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const materials = new Map()
const shapes = new Map()
function cache(id, build) {
  if (!shapes.has(id)) shapes.set(id, build())
  return shapes.get(id)
}
function add(parent, obj, x, y, z) {
  obj.position.set(x, y, z)
  parent.add(obj)
  return obj
}
export function group(p, x = 0, y = 0, z = 0, turn = 0) {
  const g = add(p, new T.Group(), x, y, z)
  g.rotation.y = turn
  return g
}
export function mesh(p, geo, color, x, y, z) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.83 }))
  const m = new T.Mesh(geo, materials.get(color))
  m.castShadow = m.receiveShadow = true
  return add(p, m, x, y, z)
}
export function box(p, c, x, y, z, w, h, d, r = 0) {
  const geo = r
    ? cache([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 2, r))
    : cache('cube', () => new T.BoxGeometry())
  const o = mesh(p, geo, c, x, y, z)
  if (!r) o.scale.set(w, h, d)
  return o
}
export function ball(p, c, x, y, z, w, h = w, d = w, detail = 2) {
  const o = mesh(
    p,
    cache('b' + detail, () => new T.IcosahedronGeometry(1, detail)),
    c,
    x,
    y,
    z,
  )
  o.scale.set(w, h, d)
  return o
}
export function cyl(p, c, x, y, z, top, base, h, n = 32) {
  const o = mesh(
    p,
    cache('c' + [top / base, n], () => new T.CylinderGeometry(top / base, 1, 1, n)),
    c,
    x,
    y,
    z,
  )
  o.scale.set(base, h, base)
  return o
}
export function bar(p, c, a, b, r) {
  const v = vec(a),
    u = vec(b),
    mid = v.clone().lerp(u, 0.5)
  const o = cyl(p, c, ...mid, r, r, u.distanceTo(v), 10)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), u.sub(v).normalize())
  return o
}
export function tube(p, c, pts, r, seg = 40) {
  return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(vec)), seg, r, 10), c, 0, 0, 0)
}
export function ring(p, c, x, y, z, r, t) {
  return mesh(p, new T.TorusGeometry(r, t, 8, 64), c, x, y, z)
}

// Orthographic coordinates in design pixels. Origin projects to (cx,cy).
export function render(ctx, model, cx, cy, w, h, tilt = 0.22, scale = 1) {
  const scene = new T.Scene()
  const cam = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 3500)
  cam.position.set(0, 1500 * Math.sin(tilt), 1500 * Math.cos(tilt))
  cam.lookAt(0, 0, 0)
  const key = new T.DirectionalLight(0xffecd1, 2.55)
  key.position.set(-460, 760, 370)
  key.castShadow = true
  const a = Math.max(w, h) * 0.69
  Object.assign(key.shadow.camera, { left: -a, right: a, top: a, bottom: -a, near: 20, far: 2000 })
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.bias = -0.00015
  key.shadow.normalBias = 0.28
  const rim = new T.DirectionalLight(0xffeddf, 1.55)
  rim.position.set(80, 60, -90)
  const g = group(scene)
  g.scale.setScalar(scale)
  model(g)
  scene.add(key, rim, new T.HemisphereLight(0xe1f3ff, 0xffddcc, 1.68))
  renderer.setSize(w * 2, h * 2)
  renderer.render(scene, cam)
  ctx.drawImage(renderer.domElement, cx - w / 2, cy - h / 2, w, h)
  key.shadow.dispose()
  const keep = new Set(shapes.values())
  scene.traverse((o) => {
    if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose()
  })
}

const white = '#fff4db',
  roof = '#eb4826',
  ink = '#173552',
  blue = '#10769a'
export function cypress(p, x, y, z, h) {
  const g = group(p, x, y, z)
  cyl(g, '#633631', 0, h * 0.22, 0, 1, 2, h * 0.44, 7)
  for (let j = 0; j < 4; j++) {
    const r = h * (0.12 - j * 0.017)
    ball(
      g,
      ['#114044', '#125049', '#196047', '#35744b'][j],
      rnd(-1, 1),
      h * (0.36 + j * 0.145),
      0,
      r,
      h * 0.235,
      r,
      1,
    )
  }
}
function flowers(p, x, y, z, s) {
  for (let i = 0; i < 24; i++) {
    const a = rnd(0, pi * 2),
      r = rnd(0, s)
    ball(
      p,
      pick(['#f23b62', '#e63271', '#ff7a80', '#a81b57']),
      x + r * Math.cos(a),
      y + rnd(0, s * 0.8),
      z + r * Math.sin(a),
      s * rnd(0.14, 0.42),
      undefined,
      undefined,
      1,
    )
  }
}
export function home(p, x, y, z, w, h, d, angle = 0, shop = false) {
  const g = group(p, x, y, z, angle)
  box(g, white, 0, h / 2, 0, w, h, d)
  const rise = d * 0.26
  // Gabled limewashed walls and individual clay roof tiles
  const wall = new T.Shape()
  wall.moveTo(-d / 2, 0)
  wall.lineTo(0, rise)
  wall.lineTo(d / 2, 0)
  const ends = new T.ExtrudeGeometry(wall, { depth: w, bevelEnabled: false })
  mesh(g, ends, white, -w / 2, h, 0).rotation.y = pi / 2
  for (const side of [-1, 1]) {
    const slope = group(g, 0, h + rise / 2, side * d * 0.25)
    slope.rotation.x = side * 0.48
    box(slope, '#ab3423', 0, 0, 0, w + 6, 2, d * 0.65)
    const n = Math.ceil(w / 4)
    for (let i = 0; i <= n; i++) {
      cyl(
        slope,
        pick(['#f25725', '#e2431d', '#ff7340', '#cd3b21']),
        -w / 2 - 1 + ((w + 2) * i) / n,
        1,
        0,
        1.75,
        1.75,
        d * 0.65,
        7,
      ).rotation.x = pi / 2
    }
  }
  cyl(g, roof, 0, h + rise + 1, 0, 2.3, 2.3, w + 7, 12).rotation.z = pi / 2
  box(g, white, w * 0.29, h + rise, 0, 7, 23, 7)
  box(g, roof, w * 0.29, h + rise + 12, 0, 9, 3, 9)
  const door = shop ? 22 : 11
  box(g, blue, 0, h * 0.34, d / 2, door, h * 0.68, 2)
  for (const side of [-1, 1]) {
    const x = side * w * 0.31
    const ww = shop ? 23 : 8
    box(g, ink, x, h * 0.47, d / 2, ww, h * 0.34, 2)
    box(g, '#ffc265', x, h * 0.47, d / 2 + 1, ww * 0.7, h * 0.27, 1)
    for (const i of [-1, 1]) box(g, blue, x + i * ww * 0.69, h * 0.47, d / 2 + 1, ww * 0.32, h * 0.36, 2)
    box(g, blue, x, h * 0.47, d / 2 + 2, 1, h * 0.33, 1)
    box(g, white, x, h * 0.28, d / 2 + 1, ww * 1.55, 2, 4)
    box(g, blue, (side * w) / 2, h * 0.48, 0, 2, h * 0.33, d * 0.24)
  }
  if (shop) {
    for (let j = -6; j <= 6; j++) {
      const col = j % 2 ? white : '#f33822'
      box(g, col, j * 11, h * 0.8, d / 2 + 14, 11, 2, 33).rotation.x = 0.33
      box(g, col, j * 11, h * 0.8 - 7, d / 2 + 29, 11, 6, 2)
      cyl(g, col, j * 11, h * 0.8 - 10, d / 2 + 29, 5.5, 5.5, 2).rotation.x = pi / 2
    }
    for (const k of [-1, 1]) {
      cyl(g, '#804226', k * 67, 23, d / 2 + 26, 1.6, 1.6, 46)
      const tub = group(g, k * 57, 0, d / 2 + 10)
      cyl(tub, '#d75029', 0, 7, 0, 10, 7, 14)
      flowers(tub, 0, 15, 0, 12)
    }
  }
}

function lighthouse(p) {
  const g = group(p, 0, 0, 0, 0.24)
  cyl(g, '#d9b394', 0, 6, 0, 39, 42, 12)
  for (let i = 0; i < 5; i++) {
    cyl(g, i % 2 ? roof : white, 0, 24 + 30 * i, 0, 32 - i * 2.4, 34.4 - i * 2.4, 30)
    if (i % 2 === 0)
      for (const a of [0, -1.48, 1.48]) {
        const win = group(g, 0, 24 + 30 * i, 0, a)
        box(win, ink, 0, 0, 33 - i * 2.4, 6, 13, 2, 0.8)
        box(win, white, 0, -7, 34 - i * 2.4, 9, 2, 3)
      }
  }
  cyl(g, white, 0, 162, 0, 32, 22, 10)
  cyl(g, ink, 0, 168, 0, 33, 33, 3)
  for (let i = 0; i < 20; i++) {
    const a = (i * pi) / 10
    cyl(g, ink, 31 * Math.cos(a), 175, 31 * Math.sin(a), 0.7, 0.7, 14, 8)
    if (i % 2 === 0) cyl(g, ink, 18 * Math.cos(a), 186, 18 * Math.sin(a), 1.3, 1.3, 31)
  }
  for (const h of [176, 182]) ring(g, ink, 0, h, 0, 31, 1).rotation.x = pi / 2
  cyl(g, '#ffa52c', 0, 187, 0, 17, 17, 24, 10)
  cyl(g, '#fff7b0', 0, 187, 0, 17.2, 17.2, 11, 10)
  for (const h of [171, 200]) cyl(g, ink, 0, h, 0, 21, 21, 5)
  cyl(g, roof, 0, 211, 0, 3, 25, 18)
  ball(g, roof, 0, 220, 0, 4)
  cyl(g, ink, 0, 229, 0, 0.7, 1, 20)
  ball(g, '#ffc136', 0, 239, 0, 2.4)
  box(g, roof, 11, 234, 0, 20, 9, 1).rotation.z = -0.09
}

export function coast(g) {
  reset(128)
  // Long limestone headland, offset to the right of the masthead
  const rock = ['#c57853', '#e99e62', '#f7bf77', '#ab6450', '#d88853']
  function cliff(x, y, z, w, h, d) {
    const a = group(g, x, y, z, rnd(-0.3, 0.3))
    const r = cyl(a, pick(rock), 0, -h / 2, 0, w, w * 1.28, h, 7)
    r.scale.z = d * 1.28
    r.rotation.z = rnd(-0.1, 0.1)
    ball(a, pick(['#89a739', '#adbc46', '#699d40']), 0, 0, 0, w * 1.1, 8, d * 1.1, 1)
  }
  for (let i = 0; i < 18; i++) {
    const x = -155 + i * 25
    cliff(x, Math.min(-16, -66 + i * 10) + rnd(-7, 6), -45, 53, 80, 68)
  }
  cliff(0, -3, 0, 88, 90, 65)
  for (let i = 0; i < 19; i++) {
    const x = -183 + i * 25
    cliff(x, Math.min(-31, -85 + i * 9) + rnd(-12, 5), 57 + Math.sin(i) * 13, 29, 63, 30)
  }
  for (let i = 0; i < 50; i++) {
    const x = rnd(-190, 226),
      y = rnd(-80, -56)
    const size = rnd(10, 34)
    ball(g, pick(rock), x, y, 102 + rnd(-6, 22), size, size * 0.8, size, 0)
  }
  lighthouse(g)
  home(g, -79, -19, 4, 62, 43, 45, -0.39)
  home(g, 112, -15, -11, 90, 51, 55, 0.37)
  home(g, 189, -19, 21, 53, 38, 41, 0.28)
  for (const [x, h, z] of [
    [-149, 51, 4],
    [-129, 80, 3],
    [-110, 49, 28],
    [-53, 95, -23],
    [56, 109, -5],
    [77, 77, 22],
    [164, 96, -30],
    [206, 130, -10],
    [224, 155, 11],
  ])
    cypress(g, x, -21, z, h)
  for (let i = 0; i < 92; i++) {
    const x = rnd(-190, 245),
      z = rnd(47, 95)
    ball(
      g,
      pick(['#175546', '#277942', '#71a434', '#aeb934']),
      x,
      Math.min(-29, -67 + (x + 190) * 0.4) + rnd(-7, 3),
      z,
      rnd(8, 20),
      rnd(8, 18),
      14,
      1,
    )
  }
  for (const x of [-152, -120, -111, 39, 52, 140, 168, 184, 207])
    flowers(g, x, x < -130 ? -47 : -26, 82, 15)
}
