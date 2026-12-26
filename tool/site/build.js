// The live site is a build-time dependency only. No WebGPU or script is
// required by the published SVGs.
import { geometry } from './mesh.js'
import motion from '../../../site/anydb/ui/Logo/js/motion.js'
import shader from '../../../site/anydb/ui/Logo/js/shader.wgsl.js'
import word from '../../../site/anydb/ui/Logo/js/word.js'
import * as P from '../../../site/anydb/ui/Logo/js/pose.js'
import * as T from '../../../site/anydb/ui/Logo/js/timing.js'
import * as L from '../../../site/anydb/ext/webc/wgpu/draft/letter.js'
import { ASSEMBLY_YAW, EXTRUDE_START, EXTRUDE_END } from '../../../site/anydb/ext/webc/wgpu/draft/_.js'
import { ramp, TURN, clamp } from '../../../site/anydb/ext/webc/ease/_.js'
import { camera, round } from '../../src/lib/projection/camera.js'
import { disk } from './lens.js'
import { drafting } from './draft.js'
import { timeline } from '../../src/lib/projection/track.js'

function constant(name) {
  const prefix = 'const ' + name + ' = '
  const row = shader.split('\n').find((line) => line.startsWith(prefix))
  if (!row) throw Error('Missing shader constant ' + name)
  return row.slice(prefix.length, -1)
}
const planScale = Number(constant('PLAN_SCALE'))
const thickness = constant('THICKNESS').slice(6, -1).split(',').map(Number)
const duration = round(T.INTRO + T.ACCEL)
const track = timeline(duration)
const drawing = drafting(track, Number(constant('PLAN_RADIUS')), planScale)
const pose = P.poseMake()
const [step] = motion(pose)
const params = L.paramsMake()
const clock = {
  start: T.START,
  build: round(T.INTRO),
  draw: round(T.DRAW_END),
  frame: round(T.drawingTime(T.ICE_FRAME)),
  filled: round(T.drawingTime(T.HUB_END)),
  service: round(T.drawingTime(T.HUB_RIM)),
  lens: duration
}
const views = []
const milestones = [0, 0.18, 0.4, 0.63, 0.83, 0.97]
let last = 0,
  degrees = 0,
  drift = 0,
  previousDrift = 0
const rotation = (v) => `transform:rotate(${v}deg)`
const zoom = (v) => `transform:scale(${v})`
const alpha = (key, t, v) => track.opacity(key, t, clamp(v))

// Apply projection.js with a stationary pointer, two SVG units per model unit.
// Only level the central disk as it becomes the README's circular horizon.
function project(t) {
  const ink = pose[P.INK],
    lens = pose[P.LENS],
    blur = pose[P.BLUR]
  const yaw = ASSEMBLY_YAW * (1 - ink)
  const tilt = pose[P.TILT] + ASSEMBLY_YAW * pose[P.PRESSURE]
  const { plane, point } = camera(yaw, tilt, 1 + (planScale - 1) * ink)
  track.plane('vortex-plane', t, plane([0, 0, 2 * (pose[P.TOP] + 0.05)]))
  const spin = -pose[P.SPIN]
  if (t < T.START) degrees = (-T.ASSEMBLY_ANGLE * 360) / TURN
  else if (t < T.INTRO) degrees = (spin * 360) / TURN
  else degrees += ((((spin - last + 3 * Math.PI) % TURN) - Math.PI) * 360) / TURN
  last = spin
  track.scalar('drive', t, degrees, rotation, 2)
  const phase = pose[P.DRIFT]
  drift += ((((phase - previousDrift + 3 * Math.PI) % TURN) - Math.PI) * 360) / TURN
  previousDrift = phase
  track.scalar('r-drift', t, drift, rotation, 2)
  const roll = (-pose[P.ROLL] * 360) / TURN
  track.scalar('disk-roll', t, roll, rotation, 3)
  const elevation = 1.02 + lens * (pose[P.INCLINE] - 1.02)
  if ((lens > 0 && lens >= milestones[views.length]) || t === duration) views.push([t, elevation])
  const shadow = ramp(lens, 0, 0.52)
  alpha('photon', t, shadow)
  alpha('disc', t, 1 - ramp(lens, 0, 0.48))
  alpha('front-wave', t, ramp(pose[P.PRESSURE], 0, 0.17) * (1 - ramp(pose[P.PRESSURE], 0.19, 0.62)))
  track.scalar('front-wave-size', t, (24 + 32 * pose[P.PRESSURE]) / 32, zoom)
  const widen = 1 + lens * 0.34
  track.put(
    'swirl',
    t,
    [roll, widen, widen * Math.cos(lens * 1.22)],
    [2, 160, 160],
    ([a, x, y]) => `transform:rotate(${round(a)}deg) scale(${round(x)},${round(y)})`
  )

  alpha('r-vanes', t, 1 - ramp(blur, 0.24, 1))
  alpha('r-vortex', t, ramp(blur, 0, 0.84) * (1 - ramp(lens, 0.12, 0.92)))
  alpha('r-birth', t, lens)
  alpha('wake', t, blur * (1 - ramp(blur, 0.24, 1)) * 1.6)
  alpha('sight', t, pose[P.SIGHT] * pose[P.CAP])
  alpha('enamel', t, 0.76 * pose[P.OPEN])
  alpha('cap-wall', t, ramp(pose[P.HUB], 0, 0.32) * (1 - lens))
  if (lens > 0 && !clock.eclipse) clock.eclipse = round(t)
  if (blur > 0 && !clock.vortex) clock.vortex = round(t)
  for (const [key, z, frame, part] of [
    ['cover', P.TOP, P.COVER_WIRE, 0],
    ['spacer', P.MIDDLE, P.ICE_WIRE, 1],
    ['plan', P.BASE, P.PAPER, 2],
    ['hub', P.HEIGHT, P.HUB_WIRE, 3]
  ]) {
    const f = pose[frame],
      height = thickness[part] * ramp(f, EXTRUDE_START, EXTRUDE_END)
    const h = pose[z] - (part === 2 ? 0 : thickness[part] - height)
    const m = plane([0, 0, 2 * h])
    if (part === 3) {
      const level = ramp(lens, 0, 0.85)
      for (let j = 0; j < m.length; j++) m[j] += level * (+(j === 0 || j === 3) - m[j])
    }
    track.plane('r-' + key, t, m)
    if (part === 2) continue
    const [x, y] = point([0, 0, -2 * height])
    const det = m[0] * m[3] - m[1] * m[2]
    const depth = [(m[3] * x - m[2] * y) / det, (m[0] * y - m[1] * x) / det]
    track.put('wall-' + key, t, depth, [3, 3], ([x, y]) => `transform:translate(${round(x)}px,${round(y)}px)`)
    track.scalar('depth-' + key, t, Math.max(0, depth[1]), (v) => `stroke-dasharray:${v}px 40px`, 3)
    track.draw('outline-' + key, t, ramp(f, 0, 0.45))
    alpha('frame-' + key, t, ramp(f, 0, 0.04))
    const fill = pose[P.COVER + part]
    // Repeated shallow slices form the projected side walls without raster frames.
    const portions = part === 3 ? 12 : 6
    const slice = depth.map((value) => (value * (part === 3 ? fill : 1)) / portions)
    track.put(
      'slice-' + key,
      t,
      slice,
      [portions * 3, portions * 3],
      ([x, y]) => `transform:translate(${round(x)}px,${round(y)}px)`
    )
    alpha('ribs-' + key, t, 0.72 * ramp(f, 0.4, 1) * (1 - ramp(fill, 0, 0.8)))
    if (part === 3) {
      track.scalar('level-hub', t, ramp(fill, 0, 0.32), zoom)
      track.scalar('liquid', t, depth[1] * (1 - fill), (v) => `transform:translateY(${v}px)`)
    } else track.scalar('level-' + key, t, (9.9 + 27 * fill) / 37, zoom, 150)
  }
  for (let n = 0; n < 4; n++) {
    const f = (pose[P.DRAW] - T.PAPER_START - T.PAPER_STEP * n) / T.PAPER_SPAN
    track.draw('sketch-' + n, t, ramp(f, 0, 0.45))
    track.scalar('hatch-' + n, t, (9.9 + 27 * ramp(f, T.PAPER_FLOW_START, 1)) / 37, zoom, 150)
  }
  word(params, pose)
  track.scalar(
    'word-trace',
    t,
    params[L.FORM],
    (v) => `transform:translateX(${round((v - 1) * 51.264)}px)`,
    260
  )
  track.scalar(
    'word-fill',
    t,
    params[L.FILL],
    (v) => `transform:translateY(${round((1 - v) * 19.046)}px)`,
    120
  )
  track.scalar('word-plate', t, params[L.LAYER], (v) => `transform:translateY(${round(-2.57 * v)}px)`, 40)
  alpha('word-hatch', t, params[L.HATCH] * (1 - params[L.FILL]))
  alpha('word-draft', t, 1 - ramp(params[L.FILL], 0.92, 1))
}

const fps = 60
let previous = 0
for (let i = 0; i <= Math.ceil(duration * fps); i++) {
  const t = Math.min(duration, i / fps)
  step(t - previous, false)
  previous = t
  drawing.sample(pose, t, i)
  project(t)
}
if (pose[P.LENS] !== 1 || !clock.eclipse || !clock.vortex) throw Error('Incomplete website motion')
const { css, svg, rim } = disk(views, duration)
const snapshot = { clock, rim, roll: round((-pose[P.ROLL] * 360) / TURN), ...geometry, ...drawing }
await Bun.write(new URL('../../src/el/site.json', import.meta.url), JSON.stringify(snapshot, null, 2) + '\n')
await Bun.write(new URL('../../src/el/rotor.css', import.meta.url), track.css() + css)
await Bun.write(new URL('../../src/el/blackhole.svg', import.meta.url), svg)
console.log(clock)
