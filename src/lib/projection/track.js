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
  const put = (name, t, values, weights, rule) => {
    if (!tracks.has(name)) tracks.set(name, { rows: [], weights, rule })
    tracks.get(name).rows.push([t, values])
  }
  const scalar = (name, t, x, rule, weight = 90) =>
    put(name, t, [x], [weight], ([v]) => rule(round(v, 10000)))
  const opacity = (name, t, v) => scalar(name, t, v, (a) => 'opacity:' + a, 80)
  const plane = (name, t, m) => put(name, t, m, [160, 160, 160, 160, 2, 2], (v) => 'transform:' + matrix(v))
  const draw = (name, t, v) => scalar(name, t, v, (a) => `stroke-dashoffset:${round(100 - 100 * a)}px`, 150)
  function css() {
    let out = ''
    for (const [key, { rows, weights, rule }] of tracks) {
      const end = rows.length - 1
      const kept = [...simplify(rows, weights, 0, end), rows[end]]
      const frames = kept.map(([time, v]) => `  ${round((time * 100) / duration)}%{${rule(v)}}`)
      out += `.${key}{animation:s-${key} ${duration}s linear both}\n@keyframes s-${key}{\n${frames.join('\n')}\n}\n`
    }
    return out
  }
  return { scalar, opacity, plane, draw, put, css }
}
