import site from '../../el/site.json'

// Dim3d measures at runtime. SVG images have no DOM access on GitHub, so
// resolve the sampled readings at each layout's intrinsic logo size.
export function dimensions(scale) {
  const rows = site.labels.map(({ x, y, size, steps }) => {
    const list = steps
      .map(([t, a, value, dx], i) => {
        if (!a) return ''
        const stop = steps[i + 1]?.[0] ?? t + 0.1
        const label = value.replace(/[\d.]+$/, (n) => (+n * scale * 2).toFixed(2))
        return `<text x="${dx}" opacity="${a}" style="animation:readout ${+(stop - t).toFixed(3)}s linear ${t}s">${label}</text>`
      })
      .join('')
    return `<g transform="translate(${x} ${+y.toFixed(3)})" font-size="${size}">${list}</g>`
  })
  return `<g class="dimensions" transform="scale(2)" font-family="ui-monospace,Menlo,monospace" dominant-baseline="central" fill="#1650c2">${rows.join('')}</g>`
}
