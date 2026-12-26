import * as C from '../../../site/anydb/ui/Logo/js/const.js'
import * as P from '../../../site/anydb/ui/Logo/js/pose.js'
import callout from '../../../site/anydb/ui/Logo/js/callout.js'
import { ramp, mix } from '../../../site/anydb/ext/webc/ease/_.js'
import { round } from '../../src/lib/projection/camera.js'

// Capture the site's own Dim3d overlay without a browser. Record changes
// only, and reuse the settled reading on the way back down.
function dimensions() {
  const labels = []
  const previous = globalThis.document
  globalThis.document = {
    createElementNS(_, tag) {
      const el = {
        style: {},
        setAttribute(k, v) {
          this[k] = v
        },
        append() {},
        remove() {}
      }
      if (tag === 'text') labels.push(el)
      return el
    }
  }
  try {
    const [update] = callout({ append() {} })
    const readings = labels.map(({ x, y, 'font-size': size }) => ({ x, y, size, steps: [] }))
    function sample(pose, time) {
      update(pose, { width: P.MARK })
      labels.forEach((label, i) => {
        const { steps } = readings[i]
        const alpha = +label.style.opacity
        const value = label.textContent || ''
        const prev = steps.at(-1)
        if ((!alpha && !prev) || (prev && prev[1] === alpha && prev[2] === value)) return
        const dx = parseFloat(label.transform?.slice(10)) || 0
        steps.push([round(time), alpha, value, dx])
      })
    }
    return { readings, sample }
  } finally {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  }
}

// Each line occupies 16 progress units. Offsetting the dash phase lets
// the entire zigzag grid draw and retract on one sampled clock.
function grid() {
  const paths = []
  for (let n = 0; n * C.GRID_STEP < C.GRID_EXTENT; n++) {
    const d = n * C.GRID_STEP
    const half = round(Math.sqrt(C.GRID_EXTENT ** 2 - d ** 2) * (n % 2 ? -1 : 1))
    for (const v of [0, 1]) {
      const phase = round(Math.min(84, (84 * d) / C.GRID_EXTENT + v * 6))
      const line = v ? `M${d} ${-half}V${half}` : `M${-half} ${d}H${half}`
      paths.push(`<path class="grid-pen" style="--phase:${phase}px" pathLength="15.094" d="${line}"/>`)
    }
  }
  return paths.join('')
}

const heights = [C.DIM_Y0, C.DIM_Y1, C.DIM_Y2, C.DIM_Y3]
const leaders = [C.LEADER_X0, C.LEADER_X1, C.LEADER_X2, C.LEADER_X3]
const marks = [
  [2.8, 3.9],
  [3.56, 4.18],
  [4.35, 5.02],
  [5.31, 6.01]
]
const steps = [5.56, 5.92, 6.14, 6.4]
const path = (key, d) => `<path class="${key}" d="${d}" pathLength="100" stroke-dasharray="100 101"/>`
function gauge() {
  const lines = []
  for (let i = 0; i < heights.length; i++) {
    const y = heights[i]
    lines.push(path('bar' + i, `M${i === 3 ? 11 : 29} ${y}H${C.DIM_BAR_END}`))
    for (const sign of [-1, 1]) {
      if (i + sign < 0 || i + sign >= heights.length) continue
      lines.push(
        `<path class="tip-${i}" fill="currentColor" stroke="none" d="M${C.DIM_X} ${y}l-.544 ${1.6 * sign}h1.088Z"/>`
      )
    }
    if (i < 3)
      lines.push(
        path(
          'lead' + i,
          `M${leaders[i]} ${i < 2 ? C.DIM_Y3 : C.LEADER_Y}L${leaders[i + 1]} ${i < 1 ? C.DIM_Y3 : C.LEADER_Y}`
        )
      )
  }
  let ticks = ''
  for (let y = Math.ceil(C.DIM_Y0 / 5) * 5; y <= C.DIM_Y3; y += 5) ticks += `M${C.DIM_X - 1.1} ${y}h1.1`
  return `<g clip-path="url(#rise-mask)">
    <path d="M${C.DIM_X} ${C.DIM_Y0}V${C.DIM_Y3}"/>
    <path d="${ticks}" stroke-width=".22"/>
    <path d="M-30 ${C.DIM_Y0}V${C.DIM_Y2}M30 ${C.DIM_Y0}V${C.DIM_Y2}M-8.42 ${C.DIM_Y0}V${C.DIM_Y3}M8.42 ${C.DIM_Y0}V${C.DIM_Y3}" stroke-dasharray="1.14 .86" opacity=".52"/>
  </g>${lines.join('')}`
}

// Vector equivalent of seedInk, elevation and plan. Use the shader's
// model units with positive Y up. The blueprint stays in screen space.
export function drafting(track, radius, scale) {
  const dim = dimensions()
  const bound = radius * scale
  const ink = `rgb(${C.INK.map((v) => Math.round(255 * v)).join(',')})`
  const stroke = round(2 * C.LINE_AXIS)
  const axes = `<path clip-path="url(#extent-x)" d="M0 0H${C.AXIS_X}M0 0H-${C.AXIS_X}"/>
    <path clip-path="url(#extent-y)" d="M0 0V${C.AXIS_Y}M0 0V-${C.AXIS_Y}"/>`
  // Explicit arc paths keep pathLength intact through SVG optimization.
  const circle = (r) => `M${r} 0A${r} ${r} 0 1 1 -${r} 0A${r} ${r} 0 1 1 ${r} 0Z`
  const defs = `<mask id="rim-pattern"><path d="${circle(2 * (radius - 1.2))}" stroke="white" stroke-width="2" pathLength="92" stroke-dasharray=".56 .44" stroke-dashoffset="-.44"/></mask>
    <radialGradient id="grid-fade"><stop offset="${round(C.GRID_INNER / C.GRID_EXTENT)}" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
    <mask id="edge-mask"><circle r="${C.GRID_EXTENT}" fill="url(#grid-fade)"/></mask>
    <clipPath id="extent-x"><rect class="reach-x" x="-${C.AXIS_X}" width="${2 * C.AXIS_X}" y="-1" height="2"/></clipPath>
    <clipPath id="extent-y"><rect class="reach-y" y="-${C.AXIS_Y}" height="${2 * C.AXIS_Y}" x="-1" width="2"/></clipPath>
    <clipPath id="rise-mask"><rect class="rise" x="-32" y="${C.DIM_Y0}" width="76" height="${C.DIM_Y3 - C.DIM_Y0}"/></clipPath>`
  const body = `<g transform="scale(2 -2)" color="${ink}" stroke="currentColor" stroke-width="${stroke}">
    <g mask="url(#edge-mask)" opacity="${C.GRID_ALPHA}" stroke-width="${2 * C.LINE_GRID}" stroke-dasharray="101 201">
      ${grid()}<g transform="scale(-1 -1)">${grid()}</g>
    </g>
    <g class="solid-axis">${axes}</g>
    <g class="dash-axis" stroke-dasharray="${round(0.62 * C.AXIS_DASH)} ${round(0.38 * C.AXIS_DASH)}" stroke-dashoffset="${round(0.12 * C.AXIS_DASH)}">${axes}</g>
    <circle class="origin" fill="currentColor" stroke="none" r="${C.DOT_RADIUS}"/>
    <g transform="rotate(90) scale(1 -1)">
      <path class="origin-ring" d="${circle(bound)}" pathLength="100" stroke-dasharray="100 101" stroke-width="${2 * C.LINE_RIM}"/>
      <circle class="echo" r="1" stroke="#0f8cff"/>
    </g>
    <g opacity=".32">
      <path class="bound-y" d="M-${bound} -35V35M${bound}-35V35"/>
      <path class="bound-x" d="M-35 ${bound}H35M-35-${bound}H35"/>
    </g>
    ${gauge()}
  </g>`
  const plan = `<g class="plan-ink" transform="rotate(-90)" stroke="${ink}">
    <circle r="${2 * radius}" stroke-width="${4 * C.LINE_RIM}"/>
    <path class="bore" d="${circle(2 * C.HUB_RADIUS)}" stroke-width="${4 * C.LINE_INNER}" pathLength="100" stroke-dasharray="100 101"/>
    <path class="divider" d="${circle(2 * (radius - 1.2))}" stroke-width=".4" pathLength="100" opacity=".55" stroke-dasharray="100 101" mask="url(#rim-pattern)"/>
  </g>`
  function sample(p, t, i) {
    const seed = p[P.CORE] > 0
    const age = p[P.DRAW],
      sheet = p[P.SHEET],
      rise = p[P.RISE]
    const e = seed ? p[P.EXPAND] : 1
    const u = mix(p[P.SEED_BLOOM], 1, e)
    const r = mix(7.15 * p[P.RING], bound, e)
    const base = r + 3.65 * p[P.TICK]
    const dash = ramp(e, 0.15, 0.9)
    const alpha = mix(0.72, C.AXIS_ALPHA, dash)
    track.opacity('solid-axis', t, alpha * (1 - dash))
    track.opacity('dash-axis', t, alpha * dash)
    for (const [key, size, len] of [
      ['x', C.AXIS_X, seed ? ramp(u, 0.18, 1) : ramp(sheet, 0, 0.92)],
      ['y', C.AXIS_Y, seed ? ramp(u, 0.26, 1) : ramp(sheet, 0.08, 1)]
    ]) {
      track.scalar(
        'reach-' + key,
        t,
        (len * mix(base, size, e)) / size,
        (v) => `transform:scale${key.toUpperCase()}(${v})`,
        180
      )
    }
    track.put(
      'origin',
      t,
      [mix(0.56, C.DOT_RADIUS, e) / C.DOT_RADIUS, ramp(u, 0, 0.14) * (1 - rise)],
      [10, 50],
      ([a, b]) => `transform:scale(${round(a)});opacity:${round(b)}`
    )
    const ring = mix(p[P.SEED_OUTLINE], 1, e)
    track.put(
      'origin-ring',
      t,
      [r / bound, ring, seed ? ramp(ring, 0, 0.04) : 0],
      [140, 180, 40],
      ([a, b, c]) =>
        `transform:scale(${round(a)});stroke-width:${round(stroke / a)};stroke-dashoffset:${round(100 - 100 * b)}px;opacity:${round(c)}`
    )
    const wave = p[P.WAVE]
    track.put(
      'echo',
      t,
      [
        r + 16 * wave * (2 - wave),
        0.31 * ramp(wave, 0, 0.19) * (1 - ramp(wave, 0.19, 1)) * (1 - ramp(e, 0, 0.22))
      ],
      [1, 55],
      ([a, b]) => `transform:scale(${round(a)});stroke-width:${round(0.28 / a, 10000)};opacity:${round(b)}`
    )
    track.scalar(
      'grid-pen',
      t,
      ramp(age, 0.05, 1.35) * ramp(sheet, 0.28, 1),
      (v) => `stroke-dashoffset:calc(${round(101 - 100 * v)}px + var(--phase))`,
      220
    )
    const guide = 1 - ramp(rise, 0, 0.65)
    track.scalar('bound-x', t, guide * ramp(age, 0.34, 1.42), (v) => `transform:scaleX(${v});opacity:${+!!v}`)
    track.scalar('bound-y', t, guide * ramp(age, 0.22, 1.24), (v) => `transform:scaleY(${v});opacity:${+!!v}`)
    const rule = rise < 0.65 ? 0 : p[P.RULE]
    track.scalar('rise', t, rule, (v) => `transform:translateY(${round((1 - v) * C.DIM_Y0)}px) scaleY(${v})`)
    const mark = Math.min(age, 2.8 + 3.6 * rule)
    marks.forEach(([a, b], n) => {
      const f = ramp(mark, a, b) * (n ? 1 : ramp(rise, 0.65, 1))
      track.draw('bar' + n, t, f)
      track.opacity('tip-' + n, t, ramp(f, 0.82, 1))
      if (n < 3) track.draw('lead' + n, t, ramp(mark, steps[n], steps[n + 1]))
    })
    track.opacity('plan-ink', t, seed ? 0 : p[P.INK])
    track.draw('bore', t, ramp(age, 0.87, 1.65) * p[P.INK])
    track.draw('divider', t, ramp(age, 0.43, 1.58) * p[P.INK])
    if (i % 6 === 0) dim.sample(p, t)
  }
  return { sample, defs, body, plan, labels: dim.readings }
}
