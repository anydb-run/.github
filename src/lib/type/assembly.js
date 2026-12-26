// All distances are in glyph coordinates. The site uses a 3.4% sidewall.
export function assemble(id, width, height, em, delay, pace = 1, { flat = false, glyphScale = 1 } = {}) {
  const n = (x) => Math.round(x * 1000) / 1000
  const depth = flat ? 0 : n(em * 0.034)
  const face = depth
    ? `<use href="#${id}" y="${depth}" fill="#0c329c"/>
          <use href="#${id}" y="${depth / 2}" fill="#103d9f"/>
          <use href="#${id}" fill="url(#anydb-face)"/>`
    : `<use href="#${id}" fill="#1650c2"/>`
  const gap = n(em * 0.19)
  // The inherited outline is painted before the glyph transform.
  const edge = n((em * 0.022) / glyphScale)
  const start = (t) => n(delay + t * pace)
  const rect = `x="${-width / 2 - 2}" y="${-height / 2 - 2}" width="${width + 4}" height="${height + 4}"`
  const pen = flat ? id + '-pen' : 'word-trace'
  const level = flat ? id + '-level' : 'word-fill'
  const draft = flat ? id + '-draft' : 'word-draft'
  const plate = flat ? id + '-plate' : 'word-plate'
  return {
    defs: `<clipPath id="${id}-trace"><rect class="${pen}" ${rect}/></clipPath>
      <clipPath id="${id}-fill"><rect class="${level}" ${rect}/></clipPath>`,
    css: !flat
      ? '.word-draft{opacity:0}'
      : `.${id}-pen{animation:trace-${id} ${n(0.78 * pace)}s ease-out ${delay}s both}
      @keyframes trace-${id}{from{transform:translateX(-${width + 5}px)}to{transform:translateX(0)}}
      .${id}-level{animation:fill-${id} ${n(0.68 * pace)}s ease-in-out ${start(0.73)}s both}
      @keyframes fill-${id}{from{transform:translateY(${height + 5}px)}to{transform:translateY(0)}}
      .${id}-draft{opacity:0;animation:draft ${n(1.45 * pace)}s linear ${delay}s both}
      .${id}-plate{animation:raise-${id} ${n(1.15 * pace)}s ease-in-out ${start(0.33)}s both}
      @keyframes raise-${id}{
        0%,100%{transform:translateY(0)}
        46%{transform:translateY(-${gap}px)}
      }`,
    body: `<g class="${flat ? draft : 'word-hatch'}" clip-path="url(#${id}-trace)">
        <use href="#${id}" fill="url(#hatch)" stroke="#1650c2" stroke-width="${edge}" opacity=".55"/>
      </g>
      <g class="${plate}">
        <g class="${draft}" clip-path="url(#${id}-trace)">
          <use href="#${id}" fill="#eef7ff" stroke="#1650c2" stroke-width="${edge}" stroke-linejoin="round"/>
        </g>
        <g clip-path="url(#${id}-fill)">${face}</g>
      </g>`
  }
}
