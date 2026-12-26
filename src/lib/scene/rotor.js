import { dimensions } from './drawing.js'
import { eclipse, lens } from '../time.js'
import site from '../../el/site.json'
import motion from '../../el/rotor.css' with { type: 'text' }

// The site fills each blade radially from the hub before projecting the plate.
export function rotor(scale, draftY) {
  const layers = [
    ['spacer', 'ice', '#348aff'],
    ['cover', 'blade', '#103d9f']
  ]
  const { clock, palette, hatch } = site
  const [blue, deep, cobalt, dark, top, bottom, wall] = palette
  const stack = (key, count, body) => {
    let svg = ''
    for (let i = 0; i < count; i++) svg = `<g class="slice-${key}">${body}${svg}</g>`
    return svg
  }
  const ribs = (key) => {
    const points = key === 'hub' ? site.hubRibs : site.ribs
    return `<g class="ribs-${key}"><path class="depth-${key}" stroke="#1650c2" stroke-width=".32" d="${points.map((p) => p + 'v40').join('')}"/></g>`
  }
  const eachBlade = (fn) => [0, 1, 2, 3].map((i) => `<g transform="rotate(${90 * i})">${fn(i)}</g>`).join('')
  const sketch = eachBlade(
    (i) => `<use href="#blade-edge" class="sketch-${i}" stroke-dasharray="100 101"/>
    <g clip-path="url(#paper-${i})"><use href="#blade-edge" fill="#eef7ff" stroke="none"/><use href="#blade-edge" fill="url(#section-${i})" stroke="none"/></g>`
  )
  // Accumulate the trailing exposures behind the leading edge.
  const wake = `<g class="wake" fill="url(#blade)">
    ${[0.46, 0.36, 0.28, 0.2, 0.13, 0.07].map((a, i) => `<use href="#vanes" transform="rotate(${-5 * (i + 1)})" opacity="${a}"/>`).join('')}
  </g>`
  const plate = ([key, paint, edge]) => {
    const line = eachBlade(
      () =>
        `<use href="#blade-edge" class="outline-${key}" stroke="#1650c2" stroke-width=".7" stroke-dasharray="100 101"/>`
    )
    return `<g class="r-${key}"><g class="frame-${key}">
      <g class="wall-${key}" opacity=".78"><g class="drive">${line}</g></g>
      ${ribs(key)}
      <g class="drive">${line}</g>
      ${key === 'cover' ? `<g class="drive">${wake}</g>` : ''}
      ${stack(key, 6, `<g clip-path="url(#paint-${key})"><use class="drive" href="#vanes" fill="${edge}"/></g>`)}
      <g clip-path="url(#paint-${key})">
        <g clip-path="url(#plate-face)">
          <path fill="url(#${paint})" d="M-58-58H58V58H-58Z"/>
          ${key === 'cover' ? '<path class="enamel" fill="url(#enamel)" d="M-58-58H58V58H-58Z"/>' : ''}
        </g>
      </g>
    </g></g>`
  }
  const hub = `<g class="r-hub"><g class="frame-hub">
    <g class="hub-shell" stroke="#1650c2" stroke-width=".7" stroke-dasharray="100 101">
      <g class="wall-hub"><use class="outline-hub" href="#cap"/></g>
      <use class="outline-hub" href="#cap"/>
    </g>
    ${ribs('hub')}
    <g class="liquid"><g class="cap-wall" fill="${wall}">${stack('hub', 12, '<use href="#cap"/>')}</g></g>
    <g class="liquid"><g clip-path="url(#paint-hub)">
      <use class="hub-face" href="#cap" fill="url(#core)"/>
      <use class="disc" href="#cap" fill="url(#disc)"/>
    </g></g>
    <g class="sight" stroke="#1650c2" stroke-width=".66">
      <path d="M-4 0H4M0-4V4"/><circle r="14.4" stroke-width=".42"/>
    </g>
  </g></g>`
  return {
    hub: `<g class="reframe"><g class="assembly">${hub}</g></g>`,
    defs: `${site.defs}
      <path id="blade-edge" d="${site.blade}" pathLength="100"/>
      ${[0, 1, 2, 3].map((i) => `<clipPath id="paper-${i}"><circle class="hatch-${i}" r="74"/></clipPath>`).join('')}
      ${hatch.map((angle, i) => `<pattern id="section-${i}" width="3.7" height="3.7" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})"><path d="M0 1.85H3.7" stroke="#1650c2" stroke-width=".7" opacity=".84"/></pattern>`).join('')}
      <linearGradient id="blade" gradientUnits="userSpaceOnUse" x1="-41" y1="-41" x2="41" y2="41">
        <stop stop-color="${blue}"/><stop offset="1" stop-color="${deep}"/>
      </linearGradient>
      <linearGradient id="enamel" gradientUnits="userSpaceOnUse" x1="-41" y1="-41" x2="41" y2="41">
        <stop stop-color="${cobalt}"/><stop offset="1" stop-color="${dark}"/>
      </linearGradient>
      <path id="vanes" d="${site.vanes}"/>
      <clipPath id="plate-face"><use class="drive" href="#vanes"/></clipPath>
      <radialGradient id="density">
        <stop offset=".33" stop-color="white" stop-opacity="0"/>
        <stop offset=".36" stop-color="white"/>
        <stop offset=".73" stop-color="white"/>
        <stop offset=".84" stop-color="white" stop-opacity=".77"/>
        <stop offset=".94" stop-color="white" stop-opacity=".19"/>
        <stop offset="1" stop-color="white" stop-opacity="0"/>
      </radialGradient>
      <mask id="flow-mask" maskUnits="userSpaceOnUse" x="-70" y="-70" width="140" height="140">
        <circle r="68" fill="url(#density)"/>
      </mask>
      <radialGradient id="seam">
        <stop offset=".34" stop-color="#001252"/><stop offset=".48" stop-color="#001a91" stop-opacity=".29"/>
        <stop offset=".8" stop-color="#1437b0" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="vapor" x1="0" y1="0" x2=".9" y2=".85">
        <stop stop-color="#11c2ff"/><stop offset=".49" stop-color="#0969ef"/><stop offset="1" stop-color="#142cba"/>
      </linearGradient>
      <filter id="haze" x="-35%" y="-35%" width="170%" height="170%"><feGaussianBlur stdDeviation="2.1"/></filter>
      <path id="spiral" d="M-68 17C-60-45-10-73 36-43S49 47 5 44C-39 42-43-9-17-23C-41-6-35 40 5 39C47 37 56-20 32-40C-10-70-59-38-68 17Z"/>
      <path id="crest" d="M-75 0C-75-41-39-73 1-72C45-71 76-33 70 10C75-33 43-69 1-70C-38-72-73-40-75 0Z"/>
      <path id="cap" d="M18 0A18 18 0 1 0-18 0A18 18 0 1 0 18 0Z" pathLength="100"/>
      <linearGradient id="disc" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
      <radialGradient id="core">
        <stop class="nucleus" stop-color="#01030c"/>
        <stop class="mantle" offset=".63" stop-color="#01030c"/>
        <stop class="surface" offset="1" stop-color="#01030c"/>
      </radialGradient>
      <clipPath id="paint-spacer"><circle class="level-spacer" r="74"/></clipPath>
      <clipPath id="paint-cover"><circle class="level-cover" r="74"/></clipPath>
      <clipPath id="paint-hub"><circle class="level-hub" r="18"/></clipPath>`,
    css: `${motion}
      @keyframes readout{0%,99.999%{visibility:visible}100%{visibility:hidden}}
      .dimensions text{visibility:hidden}
      .assembly{animation:pullback 1.15s ease-in-out ${clock.build}s both}
      @keyframes pullback{from{transform:scale(1.22)}to{transform:scale(1)}}
      .reframe{animation:reframe 1.15s ease-in-out ${clock.build}s both}
      @keyframes reframe{from{transform:translateY(${(draftY / scale).toFixed(3)}px)}to{transform:translateY(0)}}
      .hub-shell{opacity:0;animation:shell 2.3s ease-in-out ${eclipse}s both}
      @keyframes shell{from{opacity:1}to{opacity:0}}
      .nucleus{animation:nucleus 1.45s ease-in-out ${eclipse - 0.6}s both}
      .mantle{animation:mantle 1.26s ease-in-out ${eclipse}s both}
      .surface{animation:surface 1.2s ease-in-out ${eclipse + 0.2}s both}
      @keyframes nucleus{from{stop-color:#1396f8}to{stop-color:#01030c}}
      @keyframes mantle{from{stop-color:#1662e7}to{stop-color:#01030c}}
      @keyframes surface{0%{stop-color:#1542bc}35%{stop-color:#32b8ff}100%{stop-color:#01030c}}
      .cap-wall,.disc,.ribs-hub,.word-hatch,.sight{opacity:0}
      .sight{animation-name:s-sight,sight-ink;animation-duration:${lens}s,1.4s;animation-delay:0s,${clock.filled - 1.4}s}
      @keyframes sight-ink{from{stroke:#1650c2}to{stroke:#dbf5ff}}
      .rotor{opacity:0;animation:retire ${lens}s linear both}
      .r-plan{stroke:#1650c2;stroke-width:.7}
      @keyframes appear{from{opacity:0}to{opacity:1}}
      .front-wave{fill:none;stroke:#228dff;stroke-width:.8}`,
    body: `<g transform="scale(${scale})"><g class="reframe"><g class="rotor"><g class="assembly">
      ${site.body}
      ${dimensions(scale * 1.22)}
      <g class="r-vanes"><g class="r-plan">
        ${site.plan}
        <g class="drive">${sketch}</g>
      </g>
      ${plate(layers[0])}
      ${plate(layers[1])}
      </g>
      <g class="swirl"><g class="vortex-plane"><g class="r-vortex">
        <g class="front-wave-size"><circle class="front-wave" r="64"/></g>
        <g mask="url(#flow-mask)">
          <circle r="68" fill="url(#vapor)"/><circle r="68" fill="url(#seam)"/>
          <g class="r-drift">
            <g filter="url(#haze)" opacity=".4">
              <use href="#spiral" fill="#011c99"/>
              <use href="#spiral" transform="rotate(180)" fill="#031c96"/>
              <use href="#spiral" transform="rotate(42)" fill="#5cdaff"/>
              <use href="#spiral" transform="rotate(224)" fill="#4eaaff"/>
            </g>
            <g fill="#80edff" opacity=".14">
              <use href="#spiral" transform="rotate(64) scale(.98 .95)"/>
              <use href="#spiral" transform="rotate(244) scale(.96 .97)"/>
            </g>
          </g>
        </g>
        <g class="r-drift" fill="#349aff">
          <use href="#crest" transform="scale(.86)" opacity=".44"/>
          <use href="#crest" transform="rotate(148) scale(.89)" opacity=".37"/>
          <use href="#crest" transform="rotate(236) scale(1.04)" opacity=".15"/>
        </g>
      </g></g></g>
    </g></g></g></g>`
  }
}
