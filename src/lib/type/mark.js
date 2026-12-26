import site from '../../el/site.json'
import raw from '../../el/wordmark.svg' with { type: 'text' }
import { round } from '../projection/camera.js'

export const box = raw
  .match(/viewBox="([^"]+)"/)[1]
  .split(' ')
  .map(Number)
const defs = raw.match(/<defs>(.*?)<\/defs>/s)[1]
export const outline = defs.match(/<path id="anydb-type"[^>]* d="([^"]+)"/)[1].match(/M[^Z]+Z/g)

export function wordmark() {
  const [left, top, width, height] = box
  const center = `translate(${round(-left - width / 2)} ${round(-top - height / 2)})`
  const depth = round(13.53 * 0.034)
  // A compound path would restart the dash at every move, drawing all letters at once.
  if (site.pen.length !== outline.length) throw Error('Wordmark changed. Run bun run rotor.')
  const strokes = outline
    .map((d, i) => {
      const [start, end] = site.pen[i]
      return `<path class="word-pen" pathLength="100" style="animation:write-mark ${round(end - start)}s linear ${start}s both" d="${d}"/>`
    })
    .join('')
  return {
    defs: `${defs}
      <g id="title-path"><use href="#anydb-type" transform="${center}"/></g>
      <clipPath id="title-fill"><rect class="word-fill" x="${-width / 2 - 2}" y="${-height / 2 - 2}" width="${width + 4}" height="${height + 4}"/></clipPath>`,
    css: `@keyframes write-mark {
      0%{opacity:0;stroke-dashoffset:100}
      1%{opacity:1}
      99.9%{stroke-dasharray:100 101}
      100%{opacity:1;stroke-dashoffset:0;stroke-dasharray:none}
    }`,
    body: `<g class="word-hatch" opacity="0">
        <use href="#title-path" fill="url(#hatch)" stroke="#1650c2" stroke-width=".18" opacity=".31"/>
      </g>
      <g class="word-plate">
        <g class="word-draft" opacity="0" stroke="#1650c2" stroke-linejoin="round">
          <g transform="${center}">
            <g class="rule-fade" transform="translate(${left} ${round(top + height * 1.035)})">
              <rect class="word-rule" width="${width}" height="${round(height * 0.052)}" rx="${round(height * 0.026)}" stroke-width=".14"/>
            </g>
            <g class="word-depth" opacity="0"><g class="word-back"><use href="#anydb-type" stroke-width=".18"/></g></g>
            <g stroke-linecap="round" stroke-width=".235" stroke-dasharray="100 101">${strokes}</g>
          </g>
        </g>
        <g clip-path="url(#title-fill)">
          <use href="#title-path" y="${depth}" fill="#0c329c"/>
          <use href="#title-path" y="${depth / 2}" fill="#103d9f"/>
          <use href="#title-path" fill="url(#anydb-face)"/>
        </g>
      </g>`
  }
}
