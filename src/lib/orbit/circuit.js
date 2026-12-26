import {
  arrival,
  charge,
  closed,
  emission,
  fall,
  finish,
  launch,
  lift,
  send,
  trace,
  transit
} from '../time.js'

// Draw the connection once. Only its leading pulse fades on arrival.
function wire(id, start) {
  return `<g class="wire" style="--send:${start}s;--travel:${transit}s">
    <use class="link aura" href="#${id}"/>
    <use class="link" href="#${id}"/>
    <g class="current">
      <use href="#${id}" stroke="#3fcfff" stroke-width="11" opacity=".26"/>
      <use href="#${id}" stroke="#1368f5" stroke-width="5"/>
      <use href="#${id}" stroke="#74faff" stroke-width="2.5"/>
    </g>
    <use class="tip" href="#${id}" stroke="#00adff" stroke-width="9"/>
    <use class="tip" href="#${id}" stroke="white" stroke-width="4"/>
  </g>`
}

// Use the two neighboring radii as basis vectors. Scaling each axis on
// its own schedule keeps both ends of the arc attached during infall.
export function circuit({ orbit, mark, cy }, nodes, shrink) {
  const [rx, ry, offset, , flightY] = orbit
  const start = Math.round(mark[0] - cy - offset - mark[2] * 6.8)
  const weight = Math.max(1, rx / ry / 1.7)
  const spokes = nodes
    .map(
      ({ angle, sinkAt }, i) =>
        `<g transform="rotate(${angle})" style="--start:${sinkAt}s">
      <g class="reach${i}"><g class="spoke"><g class="shear">
        ${wire('ray', emission(i))}
        <use href="#ray" class="outbound" style="--flow:${(closed + 0.18 * (i % 3)).toFixed(2)}s"/>
      </g></g></g>
    </g>`
    )
    .join('')
  const arcs = nodes
    .map(({ angle, sinkAt }, i) => {
      const next = nodes[(i + 1) % nodes.length]
      return `<g transform="rotate(${angle})" style="--start:${sinkAt}s;--next:${next.sinkAt}s;--phase:${(i % 3) * 100}px">
      <g transform="matrix(1 0 .5 .8660254 0 0)">
        <g class="arc-x"><g class="arc-y">
          <g class="reach${i}" style="--ky:1"><g class="reach${(i + 1) % nodes.length}" style="--kx:1;--ky:initial">
          <g class="arc" transform="matrix(1 0 -.57735027 1.15470054 0 0)">
            ${wire('sector', arrival(i))}
            <use href="#sector" class="relay"/>
          </g>
        </g></g></g></g>
      </g>
    </g>`
    })
    .join('')
  return {
    defs: `<path id="ray" pathLength="100" d="M0 0C${rx * 0.21} ${rx * 0.13} ${rx * 0.74} ${rx * 0.11} ${rx} 0"/>
      <path id="sector" pathLength="100" d="M${rx} 0A${rx} ${rx} 0 0 1 ${rx / 2} ${((rx * Math.sqrt(3)) / 2).toFixed(4)}"/>
      <path id="source-line" pathLength="100" d="M0 ${start}V0"/>`,
    lines: `<g class="network" stroke-linecap="round">${spokes}${arcs}</g>`,
    stem: `<g class="intro"><g class="stem">
      ${wire('source-line', launch)}
      <g class="terminal">
        <circle cy="${start}" r="5" fill="white" stroke="#68c5fc" stroke-width="1.2"/>
        <circle cy="${start}" r="2.6" fill="#107aff"/>
      </g>
    </g></g>`,
    spark: `<g class="intro">
      <circle class="ignition" r="52" fill="url(#light)"/>
      <circle class="shock" r="86" stroke="#38bcff" stroke-width="1.5"/>
    </g>`,
    css: `
      .terminal{animation:appear .2s ease-out ${launch}s both}
      .stem{animation:stem 1.15s ease-in-out ${launch}s both,retract 1.1s ease-in ${finish - 1.1}s forwards}
      @keyframes stem{from{transform:scaleY(1)}to{transform:scaleY(${(start + cy + offset - flightY) / start})}}
      @keyframes retract{to{transform:scaleY(0);opacity:0}}
      .wire{animation:appear .04s linear var(--send) both}
      .link{stroke:#63aaff;stroke-width:${(2 * weight).toFixed(2)};stroke-dasharray:100 101;animation:connect var(--travel) linear var(--send) both}
      .spoke{animation:sink ${fall}s linear var(--start) forwards}
      .spoke .link{stroke:#60b4fa;opacity:.82}
      .arc .link{stroke:#3697ff;stroke-width:${(2.9 * weight).toFixed(2)}}
      .stem .link{stroke-width:1.15;opacity:.6}
      .wire .link.aura{opacity:.14;stroke:#5fdcff;stroke-width:${(8 * weight).toFixed(2)}}
      .stem .link.aura{stroke-width:5}
      @keyframes connect{from{stroke-dashoffset:100px}to{stroke-dashoffset:0}}
      .arc-x{animation:arcX ${fall}s linear var(--start) forwards}
      .arc-y{animation:arcY ${fall}s linear var(--next) forwards}
      @keyframes arcX{${shrink('scaleX')}}
      @keyframes arcY{${shrink('scaleY')}}
      .current,.tip{animation:conduct var(--travel) linear var(--send) both;stroke-dasharray:22 150}
      .tip{stroke-dasharray:.1 150;animation-name:leadPulse}
      @keyframes conduct{0%{stroke-dashoffset:22px;opacity:0}10%,82%{opacity:1}100%{stroke-dashoffset:-78px;opacity:0}}
      @keyframes leadPulse{0%{stroke-dashoffset:.1px;opacity:0}8%,97%{opacity:1}100%{stroke-dashoffset:-99.9px;opacity:0}}
      .relay,.outbound{stroke:#06cffb;stroke-linecap:round}
      .relay{stroke-width:${(5 * weight).toFixed(2)};stroke-dasharray:18 282;animation:online .28s ease ${closed}s both,relay 2.1s linear ${closed}s infinite}
      @keyframes relay{from{stroke-dashoffset:var(--phase)}to{stroke-dashoffset:calc(var(--phase) - 300px)}}
      .outbound{stroke-width:${(4.4 * weight).toFixed(2)};stroke-dasharray:13 87;animation:online .28s ease var(--flow) both,outbound 1.55s linear var(--flow) infinite}
      @keyframes outbound{to{stroke-dashoffset:-100px}}
      @keyframes online{from{opacity:0}to{opacity:.85}}
      .ignition{opacity:0;animation:ignite .8s ease-out ${send - 0.12}s both}
      @keyframes ignite{0%,100%{opacity:0}20%{opacity:1}}
      .shock,.pickup{opacity:0;animation:ripple .7s ease-out ${send}s both}
      .pickup{animation-delay:var(--hit)}
      @keyframes ripple{0%{opacity:0;transform:scale(.15)}20%{opacity:1}100%{opacity:0;transform:scale(1.28)}}
      .slot .draft{opacity:1;animation:discharge ${charge}s ease-in-out var(--hit) forwards}
      @keyframes discharge{0%{opacity:1;stroke:#1650c2}24%{opacity:1;stroke:#00bfff}100%{opacity:0}}
      .slot .project,.slot .axis{animation-duration:${lift}s;animation-delay:calc(var(--entry) + ${trace}s)}
      .slot .pour{animation:energize ${charge}s ease-in-out var(--hit) both}
      @keyframes energize{from{transform:scale(0)}to{transform:scale(1)}}`
  }
}
