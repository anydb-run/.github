import { camera, matrix } from './camera.js'

// Each moving plane has a flat pose and a projected pose. Preserve shared
// corners by interpolating the projected basis vectors, including depth.
const rect = (w, h) => `<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}"/>`
const move = (x, y, body) => `<g transform="translate(${x} ${y})">${body}</g>`
const layer = (from, to, body) =>
  `<g class="project" style="--flat:${matrix(from)};--space:${matrix(to)}">${body}</g>`
const front = camera(0, 0)
const depth = [0,0,-1]
const right = [1,0,0]

// The front, rear and four depth edges unfold from the same drawing.
// Use a thin nonzero initial basis for edge-on faces.
function block(w,h,d,detail='',yaw=.76,tilt=.49) {
  const view = camera(yaw,-tilt)
  const plane = z => layer(front.plane([0,0,0]), view.plane([0,0,z]),
    rect(w,h) + (z > 0 ? detail : ''))
  const edge = y => layer([1,0,0,.02,0,y],view.plane([0,y,0],right,depth),rect(w,d))
  return `<g class="hiddenEdge">${plane(-d/2)}</g>${edge(-h/2)}${edge(h/2)}${plane(d/2)}`
}

const plans = {
  s3: () => move(0,8,block(44,23,44)) + move(0,-10,block(24,24,24)),
  db: () => [-17,-3,11].map(y => {
    const ring = `<circle r="27"/>`
    const disc = dy => layer([1,0,0,.08,0,dy],camera(0,-.36).plane([0,dy,0],right,depth),ring)
    return move(0,y,disc(0) + disc(12) + '<path d="M-27 0v11M27 0v11"/>')
  }).join(''),
  fn: () => block(54,48,14,'<path d="M-12-8-20 0-12 8M12-8 20 0 12 8M4-14-4 14"/>',.38,.31),
  dns: () => {
    const view = camera(.28,-.29)
    const lat = layer([1,0,0,.045,0,0],view.plane([0,0,0],right,depth),'<circle r="26"/><circle r="38"/>')
    const lon = layer([.05,0,0,1,0,0],camera(.49,-.23).plane([0,0,0],depth),'<circle r="26"/>')
    return `<g class="axis"><circle r="26"/>${lon}${lat}</g>`
  },
  mail: () => {
    const sheet = (z, d) => layer(front.plane([0,0,0]),camera(.32,.19).plane([0,0,z]),`<path d="${d}"/>`)
    return sheet(-6,'M-32-10 0-29 32-10V25H-32Z') +
      sheet(0,'M-24 1V-22H24V1M-15-13H13M-15-6H2') +
      sheet(6,'M-32-10 0 9 32-10V25H-32ZM-32 25-4 6M32 25 4 6')
  },
  more: () => {
    const tile = block(19,19,19)
    return `<defs><g id="tile">${tile}</g></defs><use href="#tile" x="-16" y="-15"/>
      <use href="#tile" x="-16" y="16"/><use href="#tile" x="16" y="16"/>
      <path d="M16-33Q18-18 33-16Q18-14 16 1Q14-14-1-16Q14-18 16-33"/>`
  }
}

export function blueprint(id, solid) {
  return `<g class="draft">
    <path stroke-width=".8" stroke-dasharray="3 3" opacity=".7" d="M-43 0H43M0-43V43M-37-29V-37H-29M29-37H37V-29M37 29V37H29M-29 37H-37V29"/>
    ${plans[id]()}
  </g>
  <clipPath id="pour-${id}"><rect class="pour" x="-48" y="-48" width="96" height="96"/></clipPath>
  <g clip-path="url(#pour-${id})">${solid}</g>`
}
