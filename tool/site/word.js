import mesh, { UNIT } from '../../../site/anydb/ext/webc/Word3d/js/mesh.js'
import { DX, DY } from '../../../site/anydb/ext/webc/Word3d/js/projection.js'
import { TITLE_DRAW } from '../../../site/anydb/ui/Logo/js/timing.js'
import { OUTLINE, RULE_FADE_START, RULE_FADE_END } from '../../../site/anydb/ext/webc/Word3d/js/timing.js'
import { writingSpan } from '../../../site/anydb/ext/webc/wgpu/geo/pen.js'
import { contourSpans } from '../../../site/anydb/ext/webc/wgpu/geo/svgPath.js'
import { ramp } from '../../../site/anydb/ext/webc/ease/_.js'
import { round } from '../../src/lib/projection/camera.js'
import { box, outline } from '../../src/lib/type/mark.js'

// Recover each letter's horizontal extent from the site's packed mesh.
const [vertices, , contours] = mesh(outline.join(''), box)
const glyphs = new Map()
for (let i = 0; i < vertices.length; i += 4) {
  const x = vertices[i] / UNIT,
    center = vertices[i + 3] / UNIT
  if (!glyphs.has(center)) glyphs.set(center, { left: x, right: x, count: 0 })
  const glyph = glyphs.get(center)
  glyph.left = Math.min(glyph.left, x)
  glyph.right = Math.max(glyph.right, x)
}
for (const [, center] of contours) glyphs.get(center).count++
// FORM advances linearly from OUTLINE to the end of TITLE_DRAW. Keep exact
// endpoints so keyframe simplification cannot expose the next stroke early.
const at = (u) => round(TITLE_DRAW * (OUTLINE + u * (1 - OUTLINE)))
export const pen = Array.from(glyphs.values()).flatMap(({ left, right, count }) => {
  const [start, width] = writingSpan(left, right)
  return contourSpans(count).map(([from, portion]) => [
    at(start + from * width),
    at(start + (from + portion) * width)
  ])
})

export function traceWord(track, t, form, rise, fill) {
  track.scalar(
    'word-fill',
    t,
    fill,
    (v) => 'transform:translateY(' + round((1 - v) * (box[3] + 5)) + 'px)',
    120
  )
  track.scalar('word-rule', t, Math.min(1, form / RULE_FADE_START), (v) => 'transform:scaleX(' + v + ')', 260)
  track.opacity('rule-fade', t, 0.78 * (1 - ramp(form, RULE_FADE_START, RULE_FADE_END)))
  const depth = box[3] * rise
  track.scalar(
    'word-back',
    t,
    depth,
    (v) => 'transform:translate(' + round(-DX * v) + 'px,' + round(DY * v) + 'px)'
  )
  track.opacity('word-depth', t, 0.45 * rise)
}
