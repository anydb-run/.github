import * as C from '../../../site/anydb/ui/Logo/js/const.js'
import mesh, { SCALE, TRACE_MAX } from '../../../site/anydb/ui/Logo/js/mesh.js'
import { ASSEMBLY_ANGLE } from '../../../site/anydb/ui/Logo/js/timing.js'
import { TURN } from '../../../site/anydb/ext/webc/ease/_.js'
import { round } from '../../src/lib/projection/camera.js'

// Read the original mesh's upper edge, including its tracing seam.
function silhouette() {
  const [vertices] = mesh()
  const points = [],
    trace = []
  for (let i = 0; i < vertices.length; i += 4) {
    if (vertices[i + 2] !== -1) continue
    if (vertices[i + 3] === TRACE_MAX) {
      if (!points.length) break
      return { points, trace }
    }
    trace.push(vertices[i + 3] / TRACE_MAX)
    points.push([round((2 * vertices[i]) / SCALE), round((-2 * vertices[i + 1]) / SCALE)])
  }
  throw Error('Missing exterior blade contour')
}

const { points: blade, trace } = silhouette()
const path = (pts) => 'M' + pts.join(' ') + 'Z'
const vanes = [0, 1, 2, 3]
  .map((i) =>
    path(
      blade.map(
        ([x, y]) =>
          [
            [x, y],
            [-y, x],
            [-x, -y],
            [y, -x]
          ][i]
      )
    )
  )
  .join('')
const angle = ASSEMBLY_ANGLE
const normal = Math.atan2(0.56, 0.83)
const hatch = [0, 1, 2, 3].map((i) => round(((angle + (i % 2 ? -normal : normal)) * 360) / TURN - 90 * i))
const colour = (rgb) =>
  '#' +
  rgb
    .map((x) =>
      Math.round(255 * x)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')
const palette = [C.BLADE_TOP, C.BLADE_BOT, C.COBALT_TOP, C.COBALT_BOT, C.HUB_TOP, C.HUB_BOT, C.HUB_WALL].map(
  colour
)
// The website emits eight vertical ribs per blade and twelve on the cap.
const ribs = []
for (let i = 0; i < 4; i++) {
  const a = (i * TURN) / 4 - angle
  for (let j = 0; j < 8; j++) {
    const u = j / 8
    const index = trace.findLastIndex((v) => v <= u)
    const end = trace[index + 1] ?? 1
    const mix = (u - trace[index]) / (end - trace[index])
    const next = blade[(index + 1) % blade.length]
    const [x, y] = blade[index].map((v, k) => v + mix * (next[k] - v))
    ribs.push(
      `M${round(x * Math.cos(a) - y * Math.sin(a), 10)} ${round(y * Math.cos(a) + x * Math.sin(a), 10)}`
    )
  }
}
const hubRibs = Array.from(
  { length: 12 },
  (_, i) => `M${round(18 * Math.cos((i * TURN) / 12), 10)} ${round(18 * Math.sin((i * TURN) / 12), 10)}`
)

export const geometry = { blade: path(blade), vanes, palette, hatch, ribs, hubRibs }
