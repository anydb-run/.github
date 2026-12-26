import { rim, roll } from '../../el/site.json'
import { timeline } from '../projection/track.js'
import { round } from '../projection/camera.js'
import { angleAt, rateAt } from './rotation.js'
import { inspiral } from './inspiral.js'
import { capture, closed, fall, finish, launch, lens, turn } from '../time.js'

// A finite reference rate keeps the initial radius bounded at rest.
const cruiseRadius = 0.72
const clamp = (x) => Math.max(0, Math.min(1, x))
export function radiusAt(t) {
  const speed = (rateAt(t) * turn) / 360
  return (1 + (cruiseRadius ** -1.5 - 1) * speed) ** (-2 / 3)
}

// Preserve an almost flat drafting view until the first relays light up.
// The smoothstep is art direction, not part of the ray equation.
export function bend(t) {
  const u = clamp((rateAt(t) / rateAt(lens) - 0.22) / 0.78)
  return u * u * (3 - 2 * u)
}

export function radial(angle) {
  const last = rim.radial.length - 1
  const x = ((1 + Math.sin((angle * Math.PI) / 180)) * last) / 2
  const i = Math.min(last - 1, Math.floor(x))
  return rim.radial[i] + (x - i) * (rim.radial[i + 1] - rim.radial[i])
}

// The arc uses its two endpoints as independent axes. Pin one scale to
// unity for each axis, while the spoke and icon use both scales together.
export function surface({ orbit, rimRadius }, nodes) {
  const [rx, ry, , slope] = orbit
  const x = rimRadius / (rx * cruiseRadius)
  const y = (x * rim.ratio * rx) / (ry * slope)
  const motion = timeline(finish)
  const trails = [0.91, 0.82]
  const frame = (t, f) => {
    const project = [roll * f, 1 + (x - 1) * f, 1 + (y - 1) * f]
    motion.put(
      'bank',
      t,
      project,
      [6, 410, 210],
      ([a, x, y]) => `transform:rotate(${round(a)}deg) scale(${round(x, 10000)},${round(y, 10000)})`
    )
    motion.put(
      'unbank',
      t,
      project,
      [6, 410, 210],
      ([a, x, y]) => `transform:scale(${round(1 / x, 10000)},${round(1 / y, 10000)}) rotate(${round(-a)}deg)`
    )
  }
  for (let i = 0; i <= Math.ceil((finish - launch) * 60); i++) {
    const t = Math.min(finish, launch + i / 60)
    const f = bend(t)
    frame(t, f)
    motion.put(
      'shear',
      t,
      [f],
      [80],
      ([v]) => `transform:scaleY(${round(1 + v * 1.85)});opacity:${round(1 - v * 0.55)}`
    )
    const u = Math.max(0, (t - capture) / (finish - capture))
    const phase = angleAt(t) + inspiral(u).extra
    // One revolution advances a hundred path units. Both highlights
    // contract with the leading pair, at distinct orbital frequencies.
    const fade = clamp((t - closed) / 1.5)
    const edge = clamp((t - capture) / fall)
    const r = inspiral(edge).radius
    motion.put(
      'threads',
      t,
      [r, fade * Math.min(1, r * 2)],
      [160, 60],
      ([r, a]) => `transform:scale(${round(r)});opacity:${round(a)}`
    )
    for (const [i, radius] of trails.entries()) {
      motion.scalar(
        'streamline' + i,
        t,
        -phase / (3.6 * radius ** 1.5),
        (v) => `stroke-dashoffset:${round(v, 100)}px`,
        5
      )
    }
    for (const [index, { angle }] of nodes.entries()) {
      const v = 1 + f * (radial(phase + angle) - 1)
      motion.curve('reach' + index, 'radius', t, v, 275)
      // Keep labels upright and nearly constant in size across the far arc.
      motion.curve('read' + index, 'upright', t, 1 / v, 48)
    }
  }
  // A fixed contour in the projection plane lets the light circulate
  // without spinning the apparent far side of the disk around the screen.
  const points = Array.from({ length: 72 }, (_, i) => {
    const a = (i * Math.PI) / 36,
      r = rx * radial(i * 5)
    return [round(r * Math.cos(a), 10), round(r * Math.sin(a), 10)]
  })
  const defs = `<path id="guide-orbit" pathLength="100" d="M${points.join(' ')}Z"/>`
  const body = `<g class="threads" opacity="0" stroke-linecap="round" stroke-linejoin="round">
    ${trails
      .map(
        (r, i) => `<g transform="scale(${r})" class="streamline${i}">
      <use href="#guide-orbit" stroke="#479aff" stroke-width="${i ? 1.7 : 1.15}" opacity="${i ? 0.34 : 0.52}"/>
      <use href="#guide-orbit" stroke="#1badff" stroke-width="${i ? 2 : 2.6}" stroke-dasharray="11 13 4 22" opacity=".76"/>
    </g>`
      )
      .join('')}
  </g>`
  // Fix one axis per arc endpoint. All other anchors scale uniformly.
  const css = `@keyframes radius {
    from{transform:scale(var(--kx,0),var(--ky,0))}
    to{transform:scale(1)}
  }
  @keyframes upright{from{transform:scale(0)}to{transform:scale(1)}}
  ${motion.css()}`
  return { css, defs, body }
}
