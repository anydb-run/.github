import { clock } from '../../el/site.json'
import { finish, lockup, closing } from '../time.js'

export function button(label, ctaWidth, { w, button }, rtl) {
  const cx = w / 2
  const [buttonY, finalY, bw, bh] = button
  const arrowScale = bh / 48
  const arrowStroke = 2.9
  const gap = bh * 0.24
  // Center the resting pair including the round line caps.
  const rightEdge = 19.7 + arrowStroke / 2
  const dir = rtl ? -1 : 1
  const textX = -(gap + rightEdge * arrowScale) / 2
  const arrowX = textX + ctaWidth / 2 + gap
  const pill = `<rect x="${-bw / 2}" y="${-bh / 2}" width="${bw}" height="${bh}" rx="${bh / 2}"/>`
  const start = clock.start
  const r = bh / 2,
    x = (bw - bh) / 2
  const outline = `M0 -${r}H${x}a${r} ${r} 0 0 1 0 ${bh}H-${x}a${r} ${r} 0 0 1 0 -${bh}Z`
  let i = 0
  const letters = label('cta', 0, dir * textX, (count) => +(i++ * Math.min(0.1, 0.6 / count)).toFixed(3))
  const arrows = `translate(${dir * arrowX} ${-8 * arrowScale}) scale(${dir * arrowScale} ${arrowScale})`
  return {
    defs: `<clipPath id="pill">${pill}</clipPath>
      <clipPath id="button-wipe"><rect class="button-wipe" x="-${bw / 2 + 2}" y="-${bh / 2 + 2}" width="${bw + 4}" height="${bh + 4}"/></clipPath>`,
    css: `.button{animation:lift ${closing} both}
      ${lockup('lift', `transform:translateY(${buttonY - finalY}px)`, 'transform:translateY(0)', 1.25)}
      .button-outline{animation:pen 1.37s ease-in-out ${start}s both;stroke-dasharray:100 101}
      .button-type{paint-order:stroke fill}
      .button-type use{animation:write .58s ease-out calc(${start + 0.51}s + var(--letter)) both}
      .button-arrows use{stroke-dasharray:20 21;animation:arrow .34s ease-in-out ${start + 1.43}s both}
      .button-arrows use+use{animation-delay:${start + 1.63}s}
      @keyframes arrow{from{opacity:0;stroke-dashoffset:20px}8%{opacity:1}to{opacity:1;stroke-dashoffset:0}}
      .button-wipe{animation:wipe .91s ease-in-out ${start + 2}s both}
      @keyframes wipe{from{transform:translateX(${-dir * (bw + 5)}px)}to{transform:translateX(0)}}
      .button-shadow{animation:appear .77s ease-out ${start + 2.3}s both}
      .button-sketch{animation:erase .15s linear ${start + 2.86}s both}
      @keyframes erase{from{opacity:1}to{opacity:0}}
      .sheen{opacity:0;animation:shine 8.5s ease-in-out ${finish + 0.1}s infinite}
      @keyframes shine{
        0%{opacity:0;transform:translateX(-${bw}px) skewX(-24deg)}
        10%{opacity:.17}
        21%,100%{opacity:0;transform:translateX(${bw}px) skewX(-24deg)}
      }
      .lead{animation:beckon 2.8s ease-in-out infinite}
      .follow{opacity:.6;animation:follow 2.8s ease-in-out infinite}
      @keyframes beckon{
        0%,16%,63%,100%{transform:translateX(0)}
        31%{transform:translateX(5px)}
        49%{transform:translateX(-.65px)}
      }
      @keyframes follow{
        0%,6%,68%,100%{opacity:.68;transform:translateX(0)}
        18%{opacity:1;transform:translateX(2px)}
        34%{opacity:.85;transform:translateX(5px)}
        49%{opacity:.56;transform:translateX(-1px)}
      }`,
    body: `<g transform="translate(${cx} ${finalY})">
    <g class="button">
      <g class="intro button-sketch" stroke-linejoin="round">
        <path class="button-outline" d="${outline}" pathLength="100" stroke="#1650c2" stroke-width="1.4"/>
        <g class="button-type" fill="#1650c2">${letters}</g>
        <g class="button-arrows" transform="${arrows}" stroke="#1650c2" stroke-width="2.5" stroke-linecap="round">
          <use href="#ch1"/><use href="#ch2"/>
        </g>
      </g>
      <g class="button-shadow"><ellipse cy="${bh * 0.38}" rx="${bw * 0.58}" ry="${bh * 0.56}" fill="url(#blue)" opacity=".48"/></g>
      <g clip-path="url(#button-wipe)">
      <g fill="url(#anydb-face)" stroke="url(#rim)" stroke-width="1.35">${pill}</g>
      <g clip-path="url(#pill)"><rect class="sheen" x="-35" y="-50" width="70" height="100" fill="url(#shine)"/></g>
      <g fill="#fff">${letters}</g>
      <g transform="${arrows}" stroke="#fff" stroke-width="${arrowStroke}" stroke-linecap="round" stroke-linejoin="round">
        <g class="follow" stroke="#a2faff"><use href="#ch1"/></g>
        <g class="lead"><use href="#ch2"/></g>
      </g></g>
    </g>
  </g>`
  }
}
