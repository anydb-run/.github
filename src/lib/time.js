import site from '../el/site.json'

export const { clock } = site

// Seconds. The last frame holds while the disk and call to action stay alive.
export const slow = (seconds) => Math.round(seconds * 900) / 1000
export const { build: launch, lens, eclipse, vortex } = clock
export const count = 6
export const transit = 0.68
export const send = +(launch + transit).toFixed(2)
export const charge = 0.74
// Let services enter between the complete wireframe and the final press.
export const entry = (index) =>
  +(clock.service + (index * (clock.draw - clock.service)) / (count - 1)).toFixed(3)
export const trace = 1.12
export const lift = 1.65
export const emission = (index) => +(send + index * transit).toFixed(2)
export const arrival = (index) => emission(index + 1)
export const closed = arrival(count)
export const turn = 5
export const capture = +(lens + 0.5).toFixed(2)
export const ramp = capture - launch
export const fall = 4.9
export const stagger = 0.8
export const finish = +(capture + fall + 2 * stagger).toFixed(2)
export const still = finish + 2
export const end = still + 2
export const pct = (u) => Math.round(u * 10000) / 100 + '%'

export function lockup(name, from, to, lead = 2, settle = 0.9) {
  const at = (t) => pct((3 + t) / 6)
  return `@keyframes ${name}{
    0%,${at(-lead)}{${from}}
    ${at(settle)},100%{${to}}
  }`
}
export const closing = `${slow(6)}s ease-in-out ${finish - slow(3)}s`
