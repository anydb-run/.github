import { expect, test } from 'bun:test'
import {
  arrival,
  charge,
  closed,
  count,
  emission,
  entry,
  trace,
  lift,
  send,
  transit,
  vortex,
  eclipse,
  launch,
  lens,
  turn,
  capture,
  finish,
  still,
  end
} from '../src/lib/time.js'
import { inspiral } from '../src/lib/orbit/inspiral.js'
import { angleAt, cues, rateAt, rotationCss } from '../src/lib/orbit/rotation.js'
import { bend, radial, radiusAt } from '../src/lib/orbit/surface.js'

// Evaluate both derivatives at the join itself. Using rates at two nearby
// instants also measures the intentional acceleration between them.
function slope(angle, t, h) {
  return (-3 * angle(t) + 4 * angle(t + h) - angle(t + 2 * h)) / (2 * h)
}

function expectSmoothJoin(angle, t) {
  expect(slope(angle, t, 0.001)).toBeCloseTo(slope(angle, t, -0.001), 3)
}

test('the drawing unfolds before each service takes power', () => {
  expect(entry(0)).toBeGreaterThan(launch * 0.4)
  for (let i = 0; i < count; i++) {
    if (i) expect(entry(i) - entry(i - 1)).toBeGreaterThanOrEqual(trace)
    expect(entry(i) + trace + lift).toBeLessThan(emission(i))
  }
})

test('each service extends the moving ring and increases its speed', () => {
  expect(launch).toBeLessThan(send)
  expect(angleAt(arrival(0))).toBeGreaterThan(0)
  for (let i = 0; i < count; i++) {
    expect(emission(i) + transit).toBeCloseTo(arrival(i), 5)
    expect(arrival(i)).toBe(emission(i + 1))
    expect(rateAt(arrival(i))).toBeGreaterThan(rateAt(emission(i)))
    const hit = arrival(i)
    const gain = (t) => rateAt(t + 0.1) - rateAt(t)
    expect(gain(hit)).toBeGreaterThan(2 * gain(hit + transit - 0.1))
    expect(radiusAt(arrival(i))).toBeLessThan(radiusAt(emission(i)))
  }
  expect(closed).toBe(arrival(count))
  for (const cue of cues) expectSmoothJoin(angleAt, cue)
  expect(arrival(count - 1) + charge).toBeLessThan(eclipse)
})

test('the shared orbital clock accelerates as the orbit contracts', () => {
  expect(rotationCss).toContain('.revolve{animation:launch-revolve')
  expect(angleAt(launch)).toBe(0)
  const rate = rateAt
  expect(rate(launch)).toBeCloseTo(0, 3)
  for (let t = launch + 1; t <= capture; t++) {
    expect(rate(t)).toBeGreaterThan(rate(t - 1))
    const mid = t - 0.5
    expect(rate(mid)).toBeCloseTo(slope(angleAt, mid, 0.001), 5)
    expect(radiusAt(t)).toBeLessThan(radiusAt(t - 1))
  }
  for (const t of [lens, capture]) expectSmoothJoin(angleAt, t)
  expect(rate(capture)).toBeCloseTo(360 / turn, 3)
  expect(radiusAt(capture)).toBeCloseTo(0.72, 4)
  expect(angleAt(vortex)).toBeGreaterThan(50)
  expect(radiusAt(vortex)).toBeLessThan(0.9)
  expect(still).toBeGreaterThan(finish)
})

test('increasing orbital speed carries the services onto the projected rim', () => {
  expect(bend(launch)).toBe(0)
  expect(bend(closed)).toBeGreaterThan(0)
  expect(bend(closed)).toBeLessThan(bend(eclipse))
  expect(bend(lens)).toBe(1)
  const k = radiusAt(capture) ** -1.5 - 1
  for (let i = 1; i <= 120; i++) {
    const dt = (capture - launch) / 120
    const t = launch + i * dt
    expect(bend(t)).toBeGreaterThanOrEqual(bend(t - dt) - 1e-8)
    expect((radiusAt(t) ** -1.5 - 1) / k).toBeCloseTo((rateAt(t) * turn) / 360, 6)
  }
  expect(radial(-90)).toBeGreaterThan(1)
  expect(radial(90)).toBeLessThan(1)
  expect(radial(0)).toBeCloseTo(1, 4)
  for (let a = 0; a < 360; a += 3) {
    expect(radial(a + 360)).toBeCloseTo(radial(a), 6)
    expect(radial(180 - a)).toBeCloseTo(radial(a), 6)
  }
})

test('the closing shot follows the transition without a long idle orbit', () => {
  expect(lens - eclipse).toBeGreaterThanOrEqual(3.5)
  expect(capture - lens).toBeGreaterThan(0)
  expect(capture - lens).toBeLessThanOrEqual(1)
  expect(end - still).toBeGreaterThanOrEqual(2)
  expect(end).toBeGreaterThan(still)
})

test('inspiral starts at cruising speed and loses angular momentum', () => {
  const step = 0.001
  const rate = (u) =>
    360 / turn + (inspiral(u + step).extra - inspiral(u - step).extra) / (2 * step * (finish - capture))
  expect(inspiral(0)).toEqual({ radius: 1, extra: 0 })
  expect(rate(0)).toBeCloseTo(360 / turn, 3)
  for (const u of [0.2, 0.4, 0.6, 0.8]) {
    const r = inspiral(u).radius
    expect(rate(u)).toBeGreaterThan(rate(u - 0.1))
    expect(rate(u) * r * r).toBeLessThan(rate(u - 0.1) * inspiral(u - 0.1).radius ** 2)
  }
  expect(rate(0.99)).toBeCloseTo(rate(0.9))
  expect(inspiral(1).radius).toBe(0)
})
