// All distances are in glyph coordinates. The site uses a 3.4% sidewall.
export function assemble(id, width, height, em, delay, pace = 1, { flat = false, glyphScale = 1 } = {}) {
  const n = (x) => Math.round(x * 1000) / 1000
  const depth = flat ? 0 : n(em * .034)
  const face = depth ? `<use href="#${id}" y="${depth}" fill="#0c329c"/>
          <use href="#${id}" y="${depth / 2}" fill="#103d9f"/>
          <use href="#${id}" fill="url(#anydb-face)"/>` : `<use href="#${id}" fill="#1650c2"/>`
  const gap = n(em * .19)
  // The inherited outline is painted before the glyph transform.
  const edge = n(em * .022 / glyphScale)
  const start = (t) => n(delay + t * pace)
  const rect = `x="${-width / 2 - 2}" y="${-height / 2 - 2}" width="${width + 4}" height="${height + 4}"`
  return {
    defs: `<clipPath id="${id}-trace"><rect class="${id}-pen" ${rect}/></clipPath>
      <clipPath id="${id}-fill"><rect class="${id}-level" ${rect}/></clipPath>`,
    css: `.${id}-pen{animation:trace-${id} ${n(.78 * pace)}s ease-out ${delay}s both}
      @keyframes trace-${id}{from{transform:translateX(-${width + 5}px)}to{transform:translateX(0)}}
      .${id}-level{animation:fill-${id} ${n(.68 * pace)}s ease-in-out ${start(.73)}s both}
      @keyframes fill-${id}{from{transform:translateY(${height + 5}px)}to{transform:translateY(0)}}
      .${id}-draft{opacity:0;animation:draft ${n(1.45 * pace)}s linear ${delay}s both}
      .${id}-plate{animation:raise-${id} ${n(1.15 * pace)}s ease-in-out ${start(.33)}s both}
      @keyframes raise-${id}{
        0%,100%{transform:translateY(0)}
        46%{transform:translateY(-${gap}px)}
      }`,
    body: `<g class="${id}-draft" clip-path="url(#${id}-trace)">
        <use href="#${id}" fill="url(#hatch)" stroke="#1650c2" stroke-width="${edge}" opacity=".55"/>
      </g>
      <g class="${id}-plate">
        <g class="${id}-draft" clip-path="url(#${id}-trace)">
          <use href="#${id}" fill="#eef7ff" stroke="#1650c2" stroke-width="${edge}" stroke-linejoin="round"/>
        </g>
        <g clip-path="url(#${id}-fill)">${face}</g>
      </g>`
  }
}
