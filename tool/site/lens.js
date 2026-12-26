import { rayTable, WIDTH, HEIGHT, SHADOW, OUTER } from '../../../site/anydb/ui/Logo/js/ray.js'
import { round } from '../../src/lib/projection/camera.js'

// Invert the site's two ray intersections at a fixed orbital radius.
// One row is an impact parameter and one column is the angle in the ray plane.
const data = rayTable()
// Store path coordinates in hundredths. All poses retain the same precision
// and command order without repeating a decimal point at every vertex.
const units = 100
const scale = 1 / units
const widthOf = (width) => Math.round(width * units)
const radius = 6.4
const step = ((OUTER / (HEIGHT - 1)) * radius) / SHADOW
function impact(phi, distance, indirect) {
  const x = (phi / Math.PI) * (WIDTH - 1)
  const col = Math.min(WIDTH - 2, Math.floor(x))
  const u = (row) => {
    const i = (row * WIDTH + col) * 4 + (indirect ? 2 : 0)
    const a = data[i] * 256 + data[i + 1]
    const b = data[i + 4] * 256 + data[i + 5]
    return (a + (b - a) * (x - col)) / 65535
  }
  const target = 1 / distance
  let lo = 0,
    hi = HEIGHT - 1
  while (hi - lo > 1) {
    const mid = (hi + lo) >> 1
    if (u(mid) >= target) lo = mid
    else hi = mid
  }
  return step * (lo + (u(lo) - target) / (u(lo) - u(hi)))
}

// Use the same azimuths in every pose so corresponding points interpolate.
// Sampling on the disk rather than in screen space resolves the narrow limb.
function contour(distance, elevation, indirect) {
  const n = 16,
    sine = Math.sin(elevation)
  const at = (i) => {
    const a = (i * Math.PI * 2) / n
    const angle = a - 0.36 * Math.cos(a)
    const x = Math.cos(angle),
      y = Math.sin(angle) * sine,
      len = Math.hypot(x, y)
    const phi = Math.atan2(sine, (y / len) * Math.cos(elevation))
    const r = impact(phi, distance, indirect) / len
    return [x * r, y * r]
  }
  const points = Array.from({ length: n }, (_, i) => at(i))
  const xy = (p) => p.map((v) => Math.round(v * units)).join(' ')
  const tangent = (i, k) => points[i].map((v, j) => v + (k * (at(i + 0.01)[j] - at(i - 0.01)[j])) / 0.06)
  let d = 'M' + xy(points[0]) + 'C' + xy(tangent(0, 1))
  for (let i = 1; i <= n; i++) {
    d += (i === 1 ? ' ' : i === 2 ? 'S' : ' ') + xy(tangent(i % n, -1)) + ' ' + xy(points[i % n])
  }
  return d.replaceAll(' -', '-') + 'Z'
}

// Pull the final outer contour back to a unit ellipse. Its radial factor
// depends only on sin(azimuth) because the ray table is left/right symmetric.
function sampleRim(distance, elevation) {
  const sin = Math.sin(elevation),
    cos = Math.cos(elevation)
  const side = impact(Math.PI / 2, distance, false)
  const ratio =
    (impact(elevation, distance, false) + impact(Math.PI - elevation, distance, false)) / (2 * side)
  const radial = Array.from({ length: 65 }, (_, i) => {
    const v = i / 32 - 1,
      y = v * ratio
    const length = Math.sqrt(1 - v * v + y * y)
    const phi = Math.atan2(sin, (cos * y) / length)
    return round(impact(phi, distance, false) / (length * side), 10000)
  })
  return { ratio: round(ratio, 10000), radial }
}

export function disk(frames, duration) {
  let css = ''
  const ring = (name, distance, far = false) => {
    const shapes = frames.map(([time, elevation]) => {
      const d = contour(distance, elevation, far)
      return [round((time * 100) / duration), d]
    })
    // The d attribute is the fully formed fallback for static SVG readers.
    // A referenced <use> can stay at its original geometry while seeking.
    // Put the animation on each painted path and share the CSS track.
    css += `.bend-${name}{animation:bend-${name} ${duration}s linear both}\n@keyframes bend-${name}{\n`
    css += shapes.map(([t, d]) => `  ${t}%{d:path("${d}")}`).join('\n') + '\n}\n'
    return `<path class="bend-${name}" pathLength="100" d="${shapes.at(-1)[1]}"/>`
  }
  const stream = (prefix) => (path, i) => `<g class="${prefix}${i}">${path}</g>`
  const far = [4, 7.2]
    .map((r, i) => ring('sf' + i, r, true))
    .map(stream('sf'))
    .join('')
  const distances = [3.15, 3.55, 4.05, 4.68, 5.38, 6.15, 7.1, 8.3]
  const near = distances.map((r, i) => ring('pf' + i, r))
  const band = (width, opacity, paint) =>
    near
      .map(
        (path, i) =>
          `<g stroke="url(#${paint})" stroke-width="${widthOf(width[i])}" opacity="${opacity[i]}">${path}</g>`
      )
      .join('')
  const gas = band(
    [1.05, 1.5, 1.65, 1.94, 2.5, 2.6, 2.82, 3.25],
    [0.98, 1, 1, 1, 0.95, 0.77, 0.5, 0.2],
    'gas'
  )
  const silk = band(
    [0.12, 0.15, 0.1, 0.19, 0.12, 0.13, 0.1, 0.09],
    [0.57, 0.65, 0.56, 0.73, 0.52, 0.45, 0.35, 0.22],
    'doppler-g'
  )
  const glimmer = near
    .slice(0, 6)
    .map(
      (path, i) => `<g class="pf${i}" transform="scale(1.036)" opacity="${i < 4 ? 0.55 : 0.3}">${path}</g>`
    )
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 -18 52 36" fill="none">
  <title>AnyDB</title>
  <defs>
    <filter id="disk-soft" filterUnits="userSpaceOnUse" x="-28" y="-27" width="56" height="54"><feGaussianBlur stdDeviation=".43"/></filter>
    <linearGradient id="gas" x1="0" y1=".36" x2="1" y2=".64">
      <stop stop-color="#47a9ff"/><stop offset=".28" stop-color="#095af0"/><stop offset=".58" stop-color="#062389"/><stop offset=".88" stop-color="#133dbf"/><stop offset="1" stop-color="#6589e8"/>
    </linearGradient>
    <linearGradient id="doppler-g">
      <stop stop-color="#71dfff"/><stop offset=".23" stop-color="#defaff"/><stop offset=".41" stop-color="#4eefff"/><stop offset=".64" stop-color="#156bfa"/><stop offset="1" stop-color="#16369f"/>
    </linearGradient>
    <radialGradient id="bh-halo">
      <stop offset=".47" stop-color="#020a31"/><stop offset=".58" stop-color="#051951"/><stop offset=".78" stop-color="#0e4cdc" stop-opacity=".72"/><stop offset="1" stop-color="#057cf7" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g id="blackhole-el">
    <circle r="11.8" fill="url(#bh-halo)"/>
    <g stroke="url(#doppler-g)" stroke-width="${widthOf(0.18)}" transform="scale(${scale})" opacity=".8">${far}</g>
    <circle id="bh-core" r="${radius}" fill="#01030c"/>
    <g class="photon"><circle r="6.46" stroke="#2765fb" stroke-width=".78" filter="url(#disk-soft)"/>
    <circle r="6.46" stroke="#87ecff" stroke-width=".16"/></g>
    <g class="r-birth"><g filter="url(#disk-soft)"><g transform="scale(${scale})">${gas}</g></g>
    <g transform="scale(${scale})">${silk}
    <g stroke="url(#doppler-g)" stroke-linecap="round" stroke-width="${widthOf(0.22)}">${near.map(stream('pf')).join('')}</g>
    <g stroke="url(#doppler-g)" stroke-width="${widthOf(0.09)}">${glimmer}</g></g></g>
  </g>
</svg>\n`
  return { css, svg, rim: sampleRim(distances.at(-1), frames.at(-1)[1]) }
}
