import { group, box, ball, cyl, bar, pi, render } from './world.js'

export function biplane(p, turn) {
  const g = group(p, 0, 0, 0, -0.52)
  g.rotation.z = 0.14
  const red = '#ff3915',
    white = '#fff6cc',
    navy = '#103259'
  ball(g, red, 0, 0, 0, 53, 14, 13, 5)
  ball(g, red, -38, 1, 0, 29, 9, 8)
  ball(g, red, -54, 11, 0, 9, 17, 2).rotation.z = 0.27
  ball(g, white, -54, 11, 0, 2, 16, 2.3).rotation.z = 0.27
  ball(g, red, -53, 2, 0, 11, 2, 23)
  ball(g, navy, -4, 11, 0, 12, 7, 9)
  ball(g, '#47c0dc', 1, 14, 0, 7, 7, 8)
  for (const y of [21, -9]) {
    box(g, red, 12, y, 0, 25, 3, 126, 1.5)
    for (const d of [-1, 1]) {
      box(g, white, 12, y, d * 50, 25.3, 3.3, 8, 1.5)
      ball(g, red, 12, y, d * 62, 12.5, 1.54, 7)
    }
  }
  for (const d of [-1, 1]) {
    for (const x of [3, 21]) bar(g, navy, [x, 21, d * 43], [x, -9, d * 39], 1)
    bar(g, navy, [3, -9, d * 39], [21, 21, d * 43], 0.6)
    bar(g, navy, [15, -6, 0], [19, -22, d * 10], 1.5)
    cyl(g, navy, 19, -22, d * 10, 6, 6, 5).rotation.x = pi / 2
    cyl(g, white, 19, -22, d * 13, 2, 2, 1).rotation.x = pi / 2
  }
  for (const [x, r, t, c] of [
    [37, 12, 10, white],
    [44, 11, 5, navy],
  ])
    cyl(g, c, x, 0, 0, r, r, t).rotation.z = pi / 2
  ball(g, red, 50, 0, 0, 7, 6, 6)
  const prop = group(g, 49, 0, 0)
  prop.rotation.x = turn
  for (const d of [-1, 1]) {
    ball(prop, navy, 0, d * 15, 0, 1.6, 13, 3)
    ball(prop, '#ffbf23', 0, d * 26, 0, 1.6, 3, 2)
  }
}

// Eight real propeller poses in a single texture. Only the plane moves.
export function flight(ctx, width, height, m) {
  const x = width - (m ? 71 : 132),
    y = height * 0.51
  const size = m ? 0.74 : 1.19
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  ctx.lineWidth = 2.1
  ctx.strokeStyle = '#e15734'
  ctx.setLineDash([6, 6])
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-62, 9)
  ctx.bezierCurveTo(-115, 48, -163, -6, -137, -18)
  ctx.bezierCurveTo(-110, -30, -119, 34, m ? -174 : -200, 10)
  if (!m) ctx.bezierCurveTo(-259, -6, -276, -27, -327, -11)
  ctx.stroke()
  ctx.restore()
  const atlas = document.createElement('canvas')
  atlas.width = 8 * 320
  atlas.height = 208
  const pen = atlas.getContext('2d')
  pen.scale(2, 2)
  for (let j = 0; j < 8; j++)
    render(pen, (p) => biplane(p, (j * pi) / 8), 80 + j * 160, 52, 160, 104, 0.31)
  return `<g transform="translate(${x} ${y}) scale(${size})"><g>
    <animateTransform attributeName="transform" type="translate" values="0 0;3 -5;0 0;-3 4;0 0" dur="6s" repeatCount="indefinite"/>
    <svg x="-80" y="-52" width="160" height="104" overflow="hidden">
    <image width="1280" height="104" xlink:href="${atlas.toDataURL('image/webp', 0.95)}">
    <animate attributeName="x" calcMode="discrete" values="0;-160;-320;-480;-640;-800;-960;-1120" dur=".52s" repeatCount="indefinite"/>
    </image></svg></g></g>`
}
