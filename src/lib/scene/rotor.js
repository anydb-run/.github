import { driveCss } from './rotation.js'
import { drive, eclipse, full, lens, opening } from './time.js'
import motion from '../../el/rotor.css' with { type: 'text' }

// The site fills each blade radially from the hub before projecting the plate.
export function rotor(scale) {
  const layers = [
    ['spacer', 2.54, 1.12, 'ice', '#348aff'],
    ['cover', 2.84, 1.25, 'blade', '#103d9f']
  ]
  const blades = [1, 2, 3, 4].map(i => `<use href="#p${i}"/>`).join('')
  // Short angular exposures soften the four identical gaps at high speed.
  // The uneven rim highlights retain a visible direction of travel.
  const wake = `<g class="wake" fill="url(#blade)">
    <use href="#vanes" transform="rotate(-9)" opacity=".46"/>
    <use href="#vanes" transform="rotate(-18)" opacity=".32"/>
    <use href="#vanes" transform="rotate(-27)" opacity=".2"/>
    <g fill="none" stroke-linecap="round">
      <circle r="61" stroke="url(#eddy)" stroke-width="2.6" stroke-dasharray="67 19 24 72 110 92"/>
      <circle r="64" stroke="#2bbdff" stroke-width="1.3" stroke-dasharray="36 15 8 344"/>
      <path d="M-37-39Q-32-48-18-50L7-53" stroke="#95ffff" stroke-width="2.5"/>
    </g>
  </g>`
  const plate = ([key,,, paint, edge]) => {
    return `<g class="r-${key}"><g><g class="r-wheel"><g class="drive">
      <use href="#vanes" fill="#eef7ff" fill-opacity=".75" stroke="#1650c2" stroke-width=".88"/>
      <g clip-path="url(#paint-${key})">
        <use href="#vanes" y="3" fill="${edge}"/>
        <use href="#vanes" y="1.5" fill="${edge}"/>
        <use href="#vanes" fill="url(#${paint})" stroke="#94e3ff" stroke-width=".85"/>
      </g>
      ${key === 'cover' ? wake : ''}
    </g></g></g></g>`
  }
  // The central face stays in the scene. Darken it radially while its
  // sidewall recedes and its outer edge grows into the photon ring.
  const hub = `<g class="r-hub"><g>
    <g class="hub-shell">
      <use href="#cap" fill="#eef7ff" stroke="#1650c2" stroke-width=".88"/>
      <g clip-path="url(#paint-hub)"><use href="#cap" y="3" fill="#0c329c"/></g>
    </g>
    <g clip-path="url(#paint-hub)">
      <use class="hub-face" href="#cap" fill="url(#core)"/>
      <use class="hub-shell" href="#cap" stroke="#94e3ff" stroke-width=".85"/>
    </g>
  </g></g>`
  return {
    hub,
    defs: `<linearGradient id="blade" x2="0" y2="1">
        <stop stop-color="#09b0fa"/><stop offset="1" stop-color="#1f4ae3"/>
      </linearGradient>
      <g id="vanes" transform="translate(-64 -64)">${blades}</g>
      <linearGradient id="eddy" x2=".3" y2="1">
        <stop stop-color="#67e5ff"/><stop offset=".45" stop-color="#0b8af2"/>
        <stop offset="1" stop-color="#123ab5"/>
      </linearGradient>
      <path id="curl" d="M-56-5C-50-45-4-66 29-41C-3-54-39-34-39-9Q-40 8-25 16C-44 12-48-10-37-27Q-51-19-56-5" fill="url(#eddy)"/>
      <circle id="cap" r="18"/>
      <radialGradient id="core">
        <stop class="nucleus" stop-color="#01030c"/>
        <stop class="mantle" offset=".63" stop-color="#01030c"/>
        <stop class="surface" offset="1" stop-color="#01030c"/>
      </radialGradient>
      <clipPath id="paint-spacer"><circle class="level-spacer" r="74"/></clipPath>
      <clipPath id="paint-cover"><circle class="level-cover" r="74"/></clipPath>
      <clipPath id="paint-hub"><rect class="level-hub" x="-20" y="-20" width="40" height="44"/></clipPath>`,
    css: `${motion}
      ${driveCss}
      .wake{opacity:0;animation:wake ${full - drive}s linear ${drive}s both}
      @keyframes wake{0%,25%{opacity:0}60%{opacity:.42}100%{opacity:.86}}
      .level-hub{animation:fillHub ${opening(1.28)}s ease-in-out ${opening(3.15)}s both}
      .hub-shell{opacity:0;animation:shell 2.3s ease-in-out ${eclipse}s both}
      @keyframes shell{from{opacity:1}to{opacity:0}}
      .nucleus{animation:nucleus 1.45s ease-in-out ${eclipse - .6}s both}
      .mantle{animation:mantle 1.65s ease-in-out ${eclipse + .05}s both}
      .surface{animation:surface 1.85s ease-in-out ${eclipse + .6}s both}
      @keyframes nucleus{from{stop-color:#1396f8}to{stop-color:#01030c}}
      @keyframes mantle{from{stop-color:#1662e7}to{stop-color:#01030c}}
      @keyframes surface{0%{stop-color:#1542bc}35%{stop-color:#32b8ff}100%{stop-color:#01030c}}
      .rotor{opacity:0;animation:retire ${lens}s linear both}
      .seed{animation:seed ${opening(1.25)}s ease-out both}
      @keyframes seed{from{transform:scale(.45);opacity:1}to{transform:scale(1.16);opacity:0}}
      .guides{animation:guides ${opening(5.35)}s ease-in-out both}
      @keyframes guides{0%{transform:scale(.42);opacity:.75}13%,81%{transform:scale(1);opacity:1}100%{opacity:0}}
      .r-plan{stroke:#1650c2;stroke-width:1.1}
      .sketch{stroke-dasharray:200;animation:draw ${opening(1.04)}s ease-in-out ${opening(.15)}s both}
      @keyframes draw{from{stroke-dashoffset:200}to{stroke-dashoffset:0}}
      .paper{animation:appear ${opening(.58)}s ease-out ${opening(.72)}s both}
      .rails{animation:rails ${opening(5.02)}s ease both}
      @keyframes rails{0%,30%,100%{opacity:0}44%,83%{opacity:.74}}
      .r-spacer>g{animation:appear ${opening(.52)}s ease-out ${opening(1.39)}s both}
      .r-cover>g{animation:appear ${opening(.52)}s ease-out ${opening(1.74)}s both}
      .r-hub>g{animation:appear ${opening(.52)}s ease-out ${opening(2.01)}s both}
      @keyframes appear{from{opacity:0}to{opacity:1}}
      ${layers.map(([key, delay, duration]) =>
        `.level-${key}{animation:fillBlade ${opening(duration)}s ease-in-out ${opening(delay)}s both}`
      ).join('')}
      @keyframes fillBlade{from{transform:scale(.2676)}to{transform:scale(1)}}
      @keyframes fillHub{from{transform:translateY(42px)}to{transform:translateY(0)}}
      .flatten{animation:flatten ${lens - eclipse}s ease-in-out ${eclipse}s both}
      @keyframes flatten{from{transform:rotate(0) scale(1,1)}to{transform:rotate(-16deg) scale(1.58,.38)}}
      .unfold{animation:unfold ${lens - eclipse}s ease-in-out ${eclipse}s both}
      @keyframes unfold{from{transform:scale(.72)}to{transform:scale(1)}}`,
    body: `<g transform="scale(${scale})"><g class="rotor">
      <g class="seed">
        <circle r="58" fill="url(#blue)"/>
        <circle r="15" stroke="#158af0" fill="url(#ice)" stroke-width="1.2"/>
        <circle r="8" fill="url(#anydb-face)"/>
      </g>
      <g class="flatten"><g class="r-vanes"><g class="r-plan">
        <g class="guides" stroke-width=".75">
          <circle r="62" stroke-dasharray="2 3" opacity=".6"/>
          <circle r="21"/>
          <path d="M-77 0H77M0-72V69" stroke-dasharray="5 3" opacity=".5"/>
          <path d="M-64-54v-10h10M54-64h10v10M64 54v10H54M-54 64h-10V54"/>
          <circle r="3" fill="#1650c2"/>
        </g>
        <g class="r-wheel"><g class="drive">
          <use class="paper" href="#vanes" fill="url(#hatch)" stroke="none"/>
          <use class="sketch" href="#vanes"/>
        </g></g>
      </g>
      <path class="rails" stroke="#158af0" stroke-width=".75" stroke-dasharray="2 2" d="M-52 30V-28M52 30V-28M0 30V-71"/>
      ${plate(layers[0])}
      ${plate(layers[1])}
      </g>
      <g class="r-vortex">
        <circle r="41" stroke="url(#blade)" stroke-width="35"/>
        <circle r="23" stroke="#1c48c9" stroke-width="3"/>
        <g class="r-drift">
          <use href="#curl"/><use href="#curl" transform="rotate(180)"/>
          <g stroke-linecap="round">
            <circle r="58" stroke="url(#eddy)" stroke-width="4" stroke-dasharray="66 25.1"/>
            <circle r="64" stroke="#54b8ff" stroke-width="1.4" stroke-dasharray="36 12 7 12"/>
            <circle r="32" stroke="#83efff" stroke-width="1.6" stroke-dasharray="36 14.3"/>
            <path d="M-59 1A59 59 0 0 1 0-59M40 2A40 40 0 0 1 0 40" stroke="white" stroke-width="2"/>
          </g>
        </g>
      </g></g>
    </g></g>`
  }
}
