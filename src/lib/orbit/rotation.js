import { arrival, capture, closed, count, launch, ramp, send, transit, turn } from '../time.js'

// Each connection adds a share of the angular velocity before the next hop.
// Integrate those ramps so neither the angle nor its derivative ever jumps.
const speed = 360 / turn
const hits = [send, ...Array.from({ length: count }, (_, i) => arrival(i))]
const kick = transit * 0.65
const share = 0.36 / hits.length
export function rateAt(t) {
  const u = Math.min(1, Math.max(0, (t - launch) / ramp))
  const active = hits.reduce((sum, hit) => sum + Math.min(1, Math.max(0, (t - hit) / kick)), 0)
  return speed * (u * (0.48 + 0.16 * u) + share * active)
}
export function angleAt(t) {
  const time = Math.min(capture, Math.max(launch, t))
  const u = (time - launch) / ramp
  const relay = hits.reduce((sum, hit) => {
    const dt = Math.max(0, time - hit)
    return sum + (dt < kick ? (dt * dt) / (2 * kick) : dt - kick / 2)
  }, 0)
  return speed * (ramp * (0.24 * u ** 2 + (0.16 * u ** 3) / 3) + share * relay + Math.max(0, t - capture))
}

export const cues = [launch, ...hits.flatMap((hit) => [hit, hit + kick]), closed, capture]
const round = (x) => +x.toFixed(6)

// Convert the endpoint velocities of each cubic to CSS Bézier controls.
function rotation(selector, key, sign) {
  const rotate = (a) => `transform:rotate(${round(sign * a)}deg)`
  const frames = cues
    .map((t, i) => {
      const next = cues[i + 1]
      let easing = ''
      if (next !== undefined) {
        const factor = (next - t) / (3 * (angleAt(next) - angleAt(t)))
        easing = `;animation-timing-function:cubic-bezier(.33333333,${round(rateAt(t) * factor)},.66666667,${round(1 - rateAt(next) * factor)})`
      }
      return `${round((100 * (t - launch)) / ramp)}%{${rotate(angleAt(t))}${easing}}`
    })
    .join('')
  const arrive = angleAt(capture)
  return `${selector}{animation:launch-${key} ${ramp}s linear ${launch}s both,${key} ${turn}s linear ${capture}s infinite}
    @keyframes launch-${key}{${frames}}
    @keyframes ${key}{from{${rotate(arrive)}}to{${rotate(arrive + 360)}}}`
}
export const rotationCss = rotation('.revolve', 'revolve', 1) + rotation('.counter', 'counter', -1)
