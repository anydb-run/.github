import { blackhole } from './scene/blackhole.js'
import { button } from './scene/button.js'
import { rotationCss } from './orbit/rotation.js'
import { finish, launch, lockup, closing, slow } from './time.js'
import { assemble } from './type/assembly.js'
import { lettering } from './type/textPath.js'
import { rotor } from './scene/rotor.js'
import { renderOrbit } from './orbit/index.js'

export function renderPpt(lang, copy, el, cfg) {
  const {
    w,
    h,
    cy,
    mark,
    button: [, buttonY, , buttonHeight]
  } = cfg
  const [startY, endY, startScale, width] = mark
  const markWidth = 46.264,
    markHeight = 14.046
  const endScale = width / markWidth
  // Center the caption in the visible gap, excluding the button glow.
  const markBottom = endY + (markHeight * endScale) / 2
  const captionY = (markBottom + buttonY - buttonHeight / 2) / 2
  const [, , offset, , flightY] = cfg.orbit
  const cx = w / 2
  const { defs, label, caption, size, ctaWidth } = lettering(lang, copy, cfg)
  const title = assemble('title-path', markWidth, markHeight, 13.53, 0)
  const intro = rotor(cfg.rotorScale, cfg.draftY)
  const disk = blackhole(el, cfg, intro.hub)
  const brief = assemble('brief-path', caption.width, caption.height, size, finish + slow(0.1), slow(1.28), {
    flat: true,
    glyphScale: caption.glyphScale
  })
  const orbit = renderOrbit(cfg, copy, label)
  const cta = button(label, ctaWidth, cfg)

  return `<svg id="still" xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" lang="${lang}">
  <title>AnyDB · ${copy.caption.replaceAll('\n', ' ')}</title>
  ${el.blackholeDefs}
  <defs>
    ${intro.defs}
    ${el.wordmarkDefs}
    ${el.chevronDefs}
    <g id="title-path"><use href="#anydb-type" transform="translate(-66.132 -20.125)"/></g>
    ${defs}
    ${orbit.defs}
    <g id="brief-path">${caption.body}</g>
    <pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse">
      <path d="M0 3 3 0" stroke="#1650c2" stroke-width=".45"/>
    </pattern>
    ${title.defs}
    ${brief.defs}
    <style>
      ${rotationCss}
      ${intro.css}
      ${title.css}
      ${brief.css}
      @keyframes draft{0%,77%{opacity:1}100%{opacity:0}}
      ${orbit.css}
      @keyframes retire{0%,98%{opacity:1}100%{opacity:0;visibility:hidden}}
      .approach{animation:approach 1.15s ease-in-out ${launch}s both,center ${closing} forwards}
      @keyframes approach{
        from{transform:translateY(${offset}px)}
        to{transform:translateY(${flightY - cy}px)}
      }
      ${lockup('center', `transform:translateY(${flightY - cy}px)`, 'transform:translateY(0)', 3)}
      .framing{animation:framing 1.15s ease-in-out ${launch}s both}
      @keyframes framing{to{transform:scale(${cfg.orbit[5]})}}
      ${disk.css}
      .brand{animation:focus ${closing} both}
      ${lockup('focus', `transform:translateY(${startY - endY}px) scale(${(startScale / endScale).toFixed(4)})`, 'transform:translateY(0) scale(1)', 1.4)}
      .caption{animation:caption ${closing} both}
      ${lockup('caption', 'opacity:0', 'opacity:1', 0.15, 0.6)}
      ${cta.css}
      svg:target *{animation:none!important}
      svg:target .intro{display:none}
      @media (prefers-reduced-motion:reduce){*{animation:none!important}}
    </style>
    <radialGradient id="blue">
      <stop stop-color="#009dff" stop-opacity=".55"/>
      <stop offset=".44" stop-color="#126afa" stop-opacity=".24"/>
      <stop offset="1" stop-color="#163ebc" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="light">
      <stop stop-color="#fff"/>
      <stop offset=".12" stop-color="#7dfaff" stop-opacity=".85"/>
      <stop offset=".42" stop-color="#209eff" stop-opacity=".28"/>
      <stop offset="1" stop-color="#006eff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ice" x2=".15" y2="1">
      <stop stop-color="#eef7ff"/>
      <stop offset=".58" stop-color="#a9dcff"/>
      <stop offset="1" stop-color="#519efa"/>
    </linearGradient>
    <linearGradient id="rim" x2="0" y2="1">
      <stop stop-color="#b9e6ff"/>
      <stop offset=".5" stop-color="#158af0"/>
      <stop offset="1" stop-color="#103d9f"/>
    </linearGradient>
    <linearGradient id="shine">
      <stop stop-color="#fff" stop-opacity="0"/>
      <stop offset=".5" stop-color="#fff"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    ${cta.defs}
  </defs>
  <rect width="${w}" height="${h}" fill="#fff"/>
  <g transform="translate(${cx} ${cy})">
    <g class="approach">
      ${orbit.tracks}
      <g class="framing">${intro.body}</g>
      ${disk.body}
      ${orbit.spark}
      ${orbit.body}
    </g>
  </g>
  <g transform="translate(${cx} 0)">
    <g transform="translate(0 ${endY})"><g class="brand">
      <g transform="scale(${endScale})">${title.body}</g>
    </g></g>
    <g class="caption" transform="translate(0 ${captionY}) scale(${width / caption.width})">${brief.body}</g>
  </g>
  ${cta.body}
</svg>`
}
