// Set the official Simple Icons paths against the evening sky. The pale
// overrides keep dark glyphs visible all the way round the ellipse.
const items = [
  ['react', 'React'],
  ['nextdotjs', 'Next.js', '#ffffff'],
  ['vuedotjs', 'Vue'],
  ['vite', 'Vite', '#948aff'],
  ['tailwindcss', 'Tailwind CSS', '#3bdffb'],
  ['nodedotjs', 'Node.js', '#93dd70'],
  ['laravel', 'Laravel', '#ff7467'],
  ['python', 'Python', '#72bffd'],
  ['flask', 'Flask', '#ffffff'],
  ['postgresql', 'PostgreSQL', '#93c1ff'],
  ['sqlite', 'SQLite', '#74d2ff'],
  ['unity', 'Unity', '#ffffff'],
  ['csharp', 'C#', '#bc9bff'],
  ['docker', 'Docker', '#51bfff'],
  ['git', 'Git', '#ff795a'],
  ['vercel', 'Vercel', '#ffffff'],
  ['typescript', 'TypeScript', '#459cff'],
]
const step = 2.6
const duration = step * items.length
const fmt = (n) => Number(n.toFixed(3))

export function orbit(icons, m) {
  const cx = m ? 220 : 500,
    cy = m ? 147 : 186
  const rx = m ? 186 : 424,
    ry = m ? 104 : 127
  const size = m ? 26 : 39
  const at = (t) => {
    const a = t * Math.PI * 2
    const z = (1 + Math.cos(a)) / 2
    return {
      xy: fmt(cx - rx * Math.sin(a)) + ' ' + fmt(cy + ry * Math.cos(a)),
      scale: fmt((size / 24) * (0.65 + 0.35 * z ** 2)),
      opacity: fmt(0.61 + 0.39 * z),
    }
  }
  const samples = Array.from({ length: 103 }, (_, i) => at(i / 102))
  const values = (key) => samples.map((s) => s[key]).join(';')
  const path = values('xy'),
    scale = values('scale'),
    opacity = values('opacity')
  // Every element starts at the same phase in its sub-animations. Negative
  // delays put all 17 technologies in position as soon as the image loads.
  const layer = items
    .map(([id, title, col], i) => {
      const timing = `begin="-${fmt(((items.length - i) % items.length) * step)}s" dur="${fmt(duration)}s" repeatCount="indefinite"`
      const still = at(-i / items.length)
      const small = ['typescript', 'vercel', 'nextdotjs'].includes(id) ? 0.9 : 1
      return `<g transform="translate(${still.xy})" opacity="${still.opacity}">
      <animateTransform attributeName="transform" type="translate" values="${path}" ${timing}/>
      <animate attributeName="opacity" values="${opacity}" ${timing}/>
      <g transform="scale(${still.scale})">
        <animateTransform attributeName="transform" type="scale" values="${scale}" ${timing}/>
        <circle r="18" fill="url(#glow)"/>
        <path transform="scale(${small}) translate(-12 -12)" fill="${col || icons[id].hex}" d="${icons[id].d}"/>
      </g>
    </g>
    <text x="${cx}" y="${cy + ry + (m ? 38 : 50)}" font-family="Arial,sans-serif" font-size="${m ? 16 : 21}" font-weight="600" text-anchor="middle" fill="#fff2cf" opacity="${i === 0 ? 1 : 0}">${title}<animate attributeName="opacity" values="1;1;0;0;1;1" keyTimes="0;.018;.028;.972;.982;1" ${timing}/></text>`
    })
    .join('')
  return `<defs><radialGradient id="glow"><stop offset=".45" stop-color="#0a234c"/><stop offset="1" stop-color="#0a234c" stop-opacity="0"/></radialGradient></defs><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#ffd396" stroke-width="1.3" stroke-opacity=".59" stroke-dasharray="2 6"/>${layer}`
}
