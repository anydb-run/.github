import { box, drum } from './solid.js'
import { camera, matrix } from '../projection/camera.js'

// Local model units are centered in a 96 x 96 viewport.
const cube = (size) => box(0.76, 0.49, size, size, size)
const at = (x, y, child) => `<g transform="translate(${x} ${y})">${child}</g>`
export const model = {
  s3: () =>
    at(0, 8, box(0.76, 0.49, 44, 23, 44)) +
    at(0, -10, `<g class="bob">${cube(24)}</g>`) +
    `<path d="M-31-2 0 13 31-2V18L0 33-31 18Z" fill="url(#glass)" fill-opacity=".33"/>
     <path d="M0 13v20M-31 4 0 19 31 4" stroke="#a2efff" opacity=".8"/>`,

  db: () => `<defs><g id="tier">${drum(27, 12, 0.36)}</g></defs>
    <use href="#tier" y="11"/>
    <use href="#tier" y="-3"/>
    <g class="bob">
      <use href="#tier" y="-17"/>
      <ellipse cy="-17" rx="18" ry="6" fill="url(#azure)"/>
      <ellipse cy="-17" rx="9" ry="3" fill="#c2faff"/>
    </g>`,

  fn: () =>
    box(
      0.38,
      0.31,
      54,
      48,
      14,
      `
    <path d="M-12-8-20 0-12 8M12-8 20 0 12 8" fill="none" stroke="white" stroke-width="4.4"/>
    <path class="blink" d="M4-14-4 14" stroke="#99ffff" stroke-width="4"/>
    <path class="scan" d="M-23-20H23V20H-23Z" pathLength="100" stroke-dasharray="19 81" stroke-width="2" fill="none"/>`
    ),

  dns: () => {
    const { plane } = camera(0.28, 0.23)
    return `<g transform="rotate(-23)">
      <ellipse rx="38" ry="11" stroke="#2685ec" stroke-width="2.6"/>
      <circle r="26" fill="url(#orb)"/>
      <g stroke="#c4faff" stroke-width="1.4">
        <ellipse rx="12" ry="26"/>
        <circle r="26" transform="${matrix(plane([0, 0, 0], [1, 0, 0], [0, 0, 1]))}"/>
        <path d="M-21-15Q0-4 21-15M-21 15Q0 26 21 15"/>
      </g>
      <path d="M-38 0A38 11 0 0 0 38 0" stroke="white" stroke-width="2.3"/>
      <ellipse rx="38" ry="11" pathLength="100" class="scan" stroke-dasharray=".1 99.9" stroke="#47dcff" stroke-width="7"/>
    </g>`
  },

  mail: () => `<g transform="${matrix(camera(0.32, 0.19).plane([0, 0, 0]))}">
    <path d="M-32-10 0-29 32-10V25H-32Z" fill="url(#cobalt)"/>
    <g class="bob">
      <rect x="-24" y="-22" width="48" height="40" rx="3" fill="url(#glass)"/>
      <path d="M-15-13H13M-15-6H2" stroke="#2885f2" stroke-width="3"/>
    </g>
    <path d="M-32-10 0 9 32-10V25H-32Z" fill="url(#azure)"/>
    <path d="M-32 25-4 5Q0 2 4 5L32 25Z" fill="url(#cobalt)"/>
  </g>`,

  more: () => `<defs><g id="block">${cube(19)}</g></defs>
    <use href="#block" x="-16" y="-15"/>
    <use href="#block" x="-16" y="16"/>
    <use href="#block" x="16" y="16"/>
    ${at(16, -16, `<path class="turn" d="M0-17Q2-2 17 0Q2 2 0 17Q-2 2-17 0Q-2-2 0-17" fill="url(#azure)"/>`)}`
}
