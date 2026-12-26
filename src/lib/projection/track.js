import { matrix, round } from './camera.js'

// Bound interpolation error in screen units or opacity. Keep changes in
// separate properties in a single animation so CSS never overwrites a track.
function simplify(rows, weights, left, right) {
  const [start, a] = rows[left],
    [end, b] = rows[right]
  let limit = 1,
    split = 0
  for (let i = left + 1; i < right; i++) {
    const [time, v] = rows[i]
    const u = (time - start) / (end - start)
    const error = v.reduce((sum, x, j) => sum + weights[j] * Math.abs(x - a[j] - u * (b[j] - a[j])), 0)
    if (error > limit) {
      limit = error
      split = i
    }
  }
  return split
    ? [...simplify(rows, weights, left, split), ...simplify(rows, weights, split, right)]
    : [rows[left]]
}

export function timeline(duration) {
  const tracks = new Map()
  const put = (name, t, values, weights, rule, animation) => {
    if (!tracks.has(name)) tracks.set(name, { rows: [], weights, rule, animation })
    tracks.get(name).rows.push([t, values])
  }
  const scalar = (name, t, x, rule, weight = 90) =>
    put(name, t, [x], [weight], ([v]) => rule(round(v, 10000)))
  // Store varying scalar samples as easing stops on a shared unit animation.
  const curve = (name, animation, t, value, weight) => put(name, t, [value], [weight], null, animation)
  const opacity = (name, t, v) => scalar(name, t, v, (a) => 'opacity:' + a, 80)
  const plane = (name, t, m) => put(name, t, m, [160, 160, 160, 160, 2, 2], (v) => 'transform:' + matrix(v))
  const draw = (name, t, v) => scalar(name, t, v, (a) => `stroke-dashoffset:${round(100 - 100 * a)}px`, 150)
  function css() {
    let out = ''
    for (const [key, { rows, weights, rule, animation }] of tracks) {
      const end = rows.length - 1
      const kept = [...simplify(rows, weights, 0, end), rows[end]]
      if (animation) {
        // Hold the first sample before launch instead of extrapolating its slope.
        if (kept[0][0] > 0) kept.unshift([0, kept[0][1]])
        const stops = kept.map(([time, [v]]) => `${round(v, 10000)} ${round((time * 100) / duration)}%`)
        out += `.${key}{animation:${animation} ${duration}s linear(${stops.join(',')}) both}\n`
        continue
      }
      const frames = kept.map(([time, v]) => `  ${round((time * 100) / duration)}%{${rule(v)}}`)
      out += `.${key}{animation:s-${key} ${duration}s linear both}\n@keyframes s-${key}{\n${frames.join('\n')}\n}\n`
    }
    return out
  }
  return { scalar, curve, opacity, plane, draw, put, css }
}
