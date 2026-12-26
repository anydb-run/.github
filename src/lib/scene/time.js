// Seconds. The last frame holds while the disk and call to action stay alive.
export const slow = seconds => Math.round(seconds * 900) / 1000
export const opening = seconds => Math.round(seconds * 600) / 1000
export const build = opening(5.75)
export const feed = 3.05
export const send = 3.55
export const count = 6
export const transit = .46
export const charge = .56
export const emission = index => +(send + index * transit).toFixed(2)
export const arrival = index => emission(index + 1)
export const closed = arrival(count)
export const launch = feed
export const drive = arrival(0)
export const full = 9.5
export const eclipse = full + .75
export const lens = 14
export const run = lens - build
export const turn = 5
export const capture = lens + .5
export const ramp = capture - launch
export const fall = 4.9
export const stagger = .8
export const finish = +(capture + fall + 2 * stagger).toFixed(2)
export const still = finish + 2
export const end = still + 2
export const pct = u => Math.round(u * 10000) / 100 + '%'

export function lockup(name, from, to, lead = 2, settle = .9) {
  const at = t => pct((3 + t) / 6)
  return `@keyframes ${name}{
    0%,${at(-lead)}{${from}}
    ${at(settle)},100%{${to}}
  }`
}
export const closing = `${slow(6)}s ease-in-out ${finish - slow(3)}s`
