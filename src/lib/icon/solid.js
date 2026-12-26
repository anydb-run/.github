import { camera, matrix, round } from '../projection/camera.js'

// The visible top, side and front of a solid, ordered back to front.
// x goes right, y goes down. The camera is above and to the right.
export function box(yaw, tilt, width, height, depth, face = '') {
  const { plane } = camera(yaw, -tilt)
  const x = width / 2,
    y = height / 2,
    z = depth / 2
  const panel = (m, w, h, id, detail = '') =>
    `<g transform="${matrix(m)}"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="url(#${id})"/>${detail}</g>`
  return (
    panel(plane([0, -y, 0], [1, 0, 0], [0, 0, -1]), width, depth, 'glass') +
    panel(plane([x, 0, 0], [0, 0, -1]), depth, height, 'cobalt') +
    panel(plane([0, 0, z]), width, height, 'azure', face)
  )
}

export function drum(radius, height, tilt) {
  const { point } = camera(0, tilt)
  const r = radius,
    h = round(point([0, height, 0])[1], 10)
  const ry = round(point([0, 0, -r])[1], 10)
  return `<path d="M-${r} 0v${h}a${r} ${ry} 0 0 0 ${2 * r} 0V0" fill="url(#lathe)"/>
    <ellipse rx="${r}" ry="${ry}" fill="url(#glass)"/>
    <circle class="blink" cx="14" cy="${round(ry * 0.8 + h / 2, 10)}" r="1.4" fill="#abffff"/>`
}
