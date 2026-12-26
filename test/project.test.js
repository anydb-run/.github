import { expect, test } from 'bun:test'
import { camera } from '../tool/project/camera.js'
import { icon, standalone } from '../tool/project/icon.js'
import { arrival, build, charge, closed, count, emission, feed, send, transit, drive, full, eclipse, launch, lens, turn, capture, fall, stagger, finish, still, end } from '../src/lib/scene/time.js'
import { inspiral } from '../src/lib/scene/inspiral.js'
import { angleAt, bladeAngle, cues, rateAt, rotationCss } from '../src/lib/scene/rotation.js'
import { radiusAt } from '../src/lib/scene/orbit.js'
import wide from '../src/ppt/wide/conf.js'
import mobile from '../src/ppt/mobile/conf.js'

test('projected planes preserve the shared edges of a solid', () => {
  const { plane, point } = camera(.76, -.49, 1.25)
  const [a,b,c,d,e,f] = plane([0,-12,0], [1,0,0], [0,0,-1])
  for (const x of [-12, 12]) {
    const [u,v] = point([x, -12, 12])
    expect(a*x - c*12 + e).toBeCloseTo(u, 6)
    expect(b*x - d*12 + f).toBeCloseTo(v, 6)
  }
})

// Evaluate both derivatives at the join itself. Using rates at two nearby
// instants also measures the intentional acceleration between them.
function slope(angle, t, h) {
  return (-3 * angle(t) + 4 * angle(t + h) - angle(t + 2 * h)) / (2 * h)
}

function expectSmoothJoin(angle, t) {
  expect(slope(angle, t, .001)).toBeCloseTo(slope(angle, t, -.001), 3)
}

test('each service extends the moving ring and increases its speed', () => {
  expect(launch).toBe(feed)
  expect(feed).toBeLessThan(send)
  expect(build).toBeLessThanOrEqual(send)
  expect(drive).toBe(arrival(0))
  expect(angleAt(arrival(0))).toBeGreaterThan(0)
  for (let i = 0; i < count; i++) {
    expect(emission(i) + transit).toBeCloseTo(arrival(i), 5)
    expect(arrival(i)).toBe(emission(i + 1))
    expect(rateAt(arrival(i))).toBeGreaterThan(rateAt(emission(i)))
    const hit = arrival(i)
    const gain = t => rateAt(t + .1) - rateAt(t)
    expect(gain(hit)).toBeGreaterThan(2 * gain(hit + transit - .1))
    expect(radiusAt(arrival(i))).toBeLessThan(radiusAt(emission(i)))
  }
  expect(closed).toBe(arrival(count))
  for (const cue of cues) expectSmoothJoin(angleAt, cue)
  expect(arrival(count - 1) + charge).toBeLessThan(full)
})

test('the shared orbital clock accelerates as the orbit contracts', () => {
  expect(rotationCss).toContain('.r-wheel,.r-drift,.revolve{animation:launch-revolve')
  expect(angleAt(launch)).toBe(0)
  const rate = rateAt
  expect(rate(launch)).toBeCloseTo(0, 3)
  for (let t = launch + 1; t <= capture; t++) {
    expect(rate(t)).toBeGreaterThan(rate(t - 1))
    const mid = t - .5
    expect(rate(mid)).toBeCloseTo(slope(angleAt, mid, .001), 5)
    expect(radiusAt(t)).toBeLessThan(radiusAt(t - 1))
  }
  for (const t of [lens, capture]) expectSmoothJoin(angleAt, t)
  expect(rate(capture)).toBeCloseTo(360 / turn, 3)
  expect(radiusAt(capture)).toBeCloseTo(.72, 4)
  expect(angleAt(full)).toBeGreaterThan(50)
  expect(radiusAt(full)).toBeLessThan(.9)
  expect(still).toBeGreaterThan(finish)
})

test('the blades accelerate continuously and stay fast as the hub darkens', () => {
  const rate = t => (bladeAngle(t + .001) - bladeAngle(t - .001)) / .002
  for (const t of [launch, drive - 1, drive]) expect(bladeAngle(t)).toEqual(angleAt(t))
  for (const t of [drive, (full + drive) / 2, full]) {
    expectSmoothJoin(bladeAngle, t)
  }
  for (let t = drive + 1; t <= full; t++) expect(rate(t)).toBeGreaterThan(rate(t - 1))
  expect(rate(eclipse) / 360).toBeGreaterThan(5)
  expect(rate(eclipse) / 360).toBeLessThan(6)
  const extra = t => bladeAngle(t) - angleAt(t)
  expect(extra(lens + 1)).toBeCloseTo(extra(lens), 6)
  const start = full - 1.5
  expect((bladeAngle(start + 4) - bladeAngle(start)) / 360).toBeGreaterThan(20)
})

test('the closing shot follows the transition without a long idle orbit', () => {
  expect(lens - eclipse).toBeGreaterThanOrEqual(3.5)
  expect(capture - lens).toBeGreaterThan(0)
  expect(capture - lens).toBeLessThanOrEqual(1)
  expect(end - still).toBeGreaterThanOrEqual(2)
  expect(end).toBeLessThanOrEqual(25)
})

function checkSvg(svg) {
  const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(m => m[1])
  const defined = new Set(ids)
  expect(defined.size).toBe(ids.length)
  for (const [,id] of svg.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) expect(defined.has(id)).toBe(true)
  expect(svg).toContain('prefers-reduced-motion')
  expect(svg).not.toMatch(/<script|<image|<foreignObject/)
}

test('published icons match the individual exports', async () => {
  for (const id of Object.keys(icon)) {
    const svg = await Bun.file(new URL(`../src/el/ic/${id}.svg`, import.meta.url)).text()
    expect(svg).toBe(standalone(id))
    expect(svg).toContain('class="draft"')
    expect(svg).toContain('class="project"')
    expect(svg).toContain('class="pour"')
    checkSvg(svg)
  }
})

for (const [layout, { ver, copy }] of Object.entries({ wide, mobile })) {
  for (const [lang, { caption }] of Object.entries(copy)) {
    test(`${layout} ${lang} references are self-contained and current`, async () => {
      const path = `out/ppt/${layout}/${ver}/${lang}.svg`
      const readme = lang === 'zh' ? 'README.md' : 'profile/README.md'
      const page = await Bun.file(readme).text()
      expect(page).toContain(path + '"')
      expect(page).toContain(path + '#still"')
      const svg = await Bun.file(path).text()
      expect(svg).toContain(caption.replaceAll('\n', ' '))
      expect(svg.match(/class="label"/g)).toHaveLength(6)
      expect(svg.match(/class="wire"/g)).toHaveLength(1 + 2 * count)
      expect(svg.match(/class="spoke"/g)).toHaveLength(count)
      expect(svg.match(/class="arc"/g)).toHaveLength(count)
      expect(svg.match(/class="pickup"/g)).toHaveLength(6)
      const hits = [...svg.matchAll(/--hit:([\d.]+)s/g)].map(([, t]) => Number(t))
      expect(hits).toEqual(Array.from({ length: count }, (_, i) => arrival(i)))
      expect(svg.match(/class="slot"/g)).toHaveLength(6)
      expect(svg.match(/class="hub-face"/g)).toHaveLength(1)
      expect(svg.match(/class="drive"/g)).toHaveLength(3)
      expect(svg).not.toContain('class="r-dark"')
      const face = svg.indexOf('class="hub-face"')
      expect(svg.indexOf('class="sf0"')).toBeLessThan(face)
      expect(svg.indexOf('class="pf0"')).toBeGreaterThan(face)
      expect(svg).not.toContain('@keyframes hide')
      const arrivals = [...svg.matchAll(/--hit:[\d.]+s;--start:([\d.]+)s/g)].map(([, t]) => Number(t) + fall)
      expect(arrivals).toHaveLength(6)
      for (let i = 0; i < 3; i++) {
        expect(arrivals[i]).toBe(arrivals[i+3])
        expect(arrivals.filter(t => Math.abs(t - finish + i * stagger) < .001)).toHaveLength(2)
      }
      expect(svg).toContain('transform:scale(0);opacity:0;visibility:hidden')
      checkSvg(svg)
    })
  }
}

test('inspiral starts at cruising speed and loses angular momentum', () => {
  const step = .001
  const rate = u => 360 / turn + (inspiral(u + step).extra - inspiral(u - step).extra) / (2 * step * (finish - capture))
  expect(inspiral(0)).toEqual({ radius: 1, extra: 0 })
  expect(rate(0)).toBeCloseTo(360 / turn, 3)
  for (const u of [.2, .4, .6, .8]) {
    const r = inspiral(u).radius
    expect(rate(u)).toBeGreaterThan(rate(u - .1))
    expect(rate(u) * r * r).toBeLessThan(rate(u - .1) * inspiral(u - .1).radius ** 2)
  }
  expect(rate(.99)).toBeCloseTo(rate(.9))
  expect(inspiral(1).radius).toBe(0)
})
