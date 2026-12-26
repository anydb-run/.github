import { expect, test } from 'bun:test'
import { camera } from '../src/lib/projection/camera.js'
import { launch, lens } from '../src/lib/time.js'

test('projected planes preserve the shared edges of a solid', () => {
  const { plane, point } = camera(0.76, -0.49, 1.25)
  const [a, b, c, d, e, f] = plane([0, -12, 0], [1, 0, 0], [0, 0, -1])
  for (const x of [-12, 12]) {
    const [u, v] = point([x, -12, 12])
    expect(a * x - c * 12 + e).toBeCloseTo(u, 6)
    expect(b * x - d * 12 + f).toBeCloseTo(v, 6)
  }
})

test('the generated rotor follows the official clock and unwrapped spin', async () => {
  const css = await Bun.file('src/el/rotor.css').text()
  const drive = css.split('@keyframes s-drive{')[1].split('\n}')[0]
  const frames = [...drive.matchAll(/([.\d]+)%\{transform:rotate\(([-.\d]+)deg/g)].map(([, at, angle]) => [
    (Number(at) * lens) / 100,
    Number(angle)
  ])
  expect(frames.at(-1)[1]).toBeGreaterThan(20 * 360)
  expect(frames[0][1]).toBeLessThan(0)
  expect(css).not.toMatch(/NaN|Infinity/)
  const site = new URL('../../site/anydb/ui/Logo/js/', import.meta.url)
  if (!(await Bun.file(new URL('timing.js', site)).exists())) return
  const timing = await import(new URL('timing.js', site).href)
  const { acceleration, distance } = await import(new URL('spin.js', site).href)
  expect(launch).toBeCloseTo(timing.INTRO, 5)
  expect(lens).toBeCloseTo(timing.INTRO + timing.ACCEL, 5)
  for (let i = 1; i < frames.length; i++) {
    const [ta, a] = frames[i - 1],
      [tb, b] = frames[i]
    for (let t = Math.max(ta, launch); t < tb; t += 1 / 60) {
      const age = t - launch
      const actual = a + ((b - a) * (t - ta)) / (tb - ta)
      const expected = (distance(age, acceleration(age)) * 180) / Math.PI
      expect(Math.abs(actual - expected)).toBeLessThan(1.1)
    }
  }
})

test('the projected wake advances across a full turn without rewinding', async () => {
  const css = await Bun.file('src/el/rotor.css').text()
  const drift = css.split('@keyframes s-r-drift{')[1].split('\n}')[0]
  const angles = [...drift.matchAll(/rotate\(([-.\d]+)deg/g)].map(([, angle]) => Number(angle))
  expect(angles.at(-1)).toBeGreaterThan(360)
  for (let i = 1; i < angles.length; i++) expect(angles[i]).toBeGreaterThanOrEqual(angles[i - 1])
})

test('each lensed contour keeps its topology and settles on the static path', async () => {
  const css = await Bun.file('src/el/rotor.css').text()
  const svg = await Bun.file('src/el/blackhole.svg').text()

  const paths = [...svg.matchAll(/class="bend-(\w+)" pathLength="100" d="([^"]+)"/g)]
  expect(new Set(paths.map(([, id]) => id)).size).toBeGreaterThan(1)
  const tested = new Set()
  for (const [, id, path] of paths) {
    if (tested.has(id)) continue
    tested.add(id)
    const track = css.split('@keyframes bend-' + id + '{')[1].split('\n}')[0]
    const contours = [...track.matchAll(/d:path\("([^"]+)"\)/g)].map(([, d]) => d)
    expect(contours.at(-1)).toBe(path)
    expect(contours[0]).not.toBe(path)
    const shape = (d) => d.replace(/-?[\d.]+/g, 'n').replaceAll(' ', '')
    for (const d of contours) expect(shape(d)).toBe(shape(path))
  }
})
