import { camera, matrix } from '../projection/camera.js'

// Keep strokes as paths: SVG optimizers can drop pathLength on primitives.
const line = (d, start, span) =>
  `<path class="ink" pathLength="100" style="--at:${+start.toFixed(3)}s;--span:${span}s" d="${d}"/>`
const rect = (w, h, start, span) => line(`M${-w / 2} ${-h / 2}h${w}v${h}h-${w}Z`, start, span)
const ring = (r, start, span) =>
  line(`M0-${r}a${r} ${r} 0 1 1 0 ${r * 2}a${r} ${r} 0 1 1 0 -${r * 2}Z`, start, span)
const move = (x, y, body) => `<g transform="translate(${x} ${y})">${body}</g>`
const layer = (from, to, body) =>
  `<g class="project" style="--flat:${matrix(from)};--space:${matrix(to)}">${body}</g>`
const front = camera(0, 0)
const depth = [0, 0, -1]
const right = [1, 0, 0]

// The first stroke outlines the front. Fold out the other faces only
// after tracing it, so no back edge can reveal a later stroke early.
function block(w, h, d, start, span, detail = '', yaw = 0.76, tilt = 0.49) {
  const view = camera(yaw, -tilt)
  const plane = (z, at) =>
    layer(front.plane([0, 0, 0]), view.plane([0, 0, z]), rect(w, h, at, span) + (z > 0 ? detail : ''))
  const edge = (y, t) =>
    layer([1, 0, 0, 0.02, 0, y], view.plane([0, y, 0], right, depth), rect(w, d, t, 0.38))
  const back = 0.85 + start * 0.5
  return `<g class="hiddenEdge">${plane(-d / 2, back)}</g>${edge(-h / 2, back + 0.08)}${edge(h / 2, back + 0.21)}${plane(d / 2, start)}`
}

const plans = {
  s3: () => move(0, 8, block(44, 23, 44, 0.1, 0.42)) + move(0, -10, block(24, 24, 24, 0.48, 0.38)),
  db: () =>
    [-17, -3, 11]
      .map((y, i) => {
        const t = 0.1 + i * 0.25
        const disc = (dy, at) =>
          layer([1, 0, 0, 0.08, 0, dy], camera(0, -0.36).plane([0, dy, 0], right, depth), ring(27, at, 0.32))
        return move(
          0,
          y,
          disc(0, t) +
            line('M-27 0v11', t + 0.16, 0.15) +
            line('M27 0v11', t + 0.25, 0.15) +
            disc(12, t + 0.32)
        )
      })
      .join(''),
  fn: () =>
    block(
      54,
      48,
      14,
      0.08,
      0.48,
      line('M-12-8-20 0-12 8', 0.49, 0.2) +
        line('M4-14-4 14', 0.64, 0.2) +
        line('M12-8 20 0 12 8', 0.78, 0.2),
      0.38,
      0.31
    ),
  dns: () => {
    const view = camera(0.28, -0.29)
    const lat = layer(
      [1, 0, 0, 0.045, 0, 0],
      view.plane([0, 0, 0], right, depth),
      ring(26, 0.54, 0.28) + ring(38, 0.76, 0.36)
    )
    const lon = layer(
      [0.05, 0, 0, 1, 0, 0],
      camera(0.49, -0.23).plane([0, 0, 0], depth),
      ring(26, 0.36, 0.33)
    )
    return `<g class="axis">${ring(26, 0.08, 0.46)}${lon}${lat}</g>`
  },
  mail: () => {
    const sheet = (z, body) => layer(front.plane([0, 0, 0]), camera(0.32, 0.19).plane([0, 0, z]), body)
    return (
      sheet(-6, line('M-32-10 0-29 32-10V25H-32Z', 0.08, 0.5)) +
      sheet(
        0,
        line('M-24 1V-22H24V1', 0.42, 0.29) + line('M-15-13H13', 0.65, 0.18) + line('M-15-6H2', 0.77, 0.14)
      ) +
      sheet(
        6,
        line('M-32-10 0 9 32-10V25H-32Z', 0.54, 0.43) +
          line('M-32 25-4 6', 0.83, 0.2) +
          line('M32 25 4 6', 0.94, 0.2)
      )
    )
  },
  more: () =>
    move(-16, -15, block(19, 19, 19, 0.08, 0.3)) +
    move(-16, 16, block(19, 19, 19, 0.29, 0.3)) +
    move(16, 16, block(19, 19, 19, 0.49, 0.3)) +
    line('M16-33Q18-18 33-16Q18-14 16 1Q14-14-1-16Q14-18 16-33', 0.7, 0.36)
}

export function blueprint(id, solid) {
  return `<g class="draft">
    <g class="guide" stroke-width=".75">
      ${line('M-41 0H41', 0, 0.38)}${line('M0-41V41', 0.1, 0.38)}
    </g>
    ${plans[id]()}
  </g>
  <clipPath id="pour-${id}"><rect class="pour" x="-48" y="-48" width="96" height="96"/></clipPath>
  <g clip-path="url(#pour-${id})">${solid}</g>`
}
