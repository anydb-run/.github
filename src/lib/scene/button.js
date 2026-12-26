import { finish, lockup, closing } from './time.js'

export function button(lang, label, ctaWidth, { w, button }) {
  const cx = w / 2
  const [buttonY, finalY, bw, bh] = button
  const arrowScale = bh / 48
  const gap = bh * .27
  const textX = -(gap + 22 * arrowScale) / 2
  const arrowX = textX + ctaWidth / 2 + gap
  const pill = `<rect x="${-bw / 2}" y="${-bh / 2}" width="${bw}" height="${bh}" rx="${bh / 2}"/>`
  return {
    defs: `<clipPath id="pill">${pill}</clipPath>`,
    css: `.button{animation:lift ${closing} both}
      ${lockup('lift', `transform:translateY(${buttonY - finalY}px)`, 'transform:translateY(0)', 1.25)}
      .sheen{opacity:0;animation:shine 8.5s ease-in-out ${finish + .85}s infinite}
      @keyframes shine{
        0%{opacity:0;transform:translateX(-${bw}px) skewX(-24deg)}
        10%{opacity:.28}
        24%,100%{opacity:0;transform:translateX(${bw}px) skewX(-24deg)}
      }
      .lead{animation:beckon 2.8s ease-in-out infinite}
      .follow{opacity:.6;animation:follow 2.8s ease-in-out infinite}
      @keyframes beckon{
        0%,16%,68%,100%{transform:translateX(0)}
        31%{transform:translateX(6px)}
        48%{transform:translateX(-1px)}
        57%{transform:translateX(1px)}
      }
      @keyframes follow{
        0%,6%,68%,100%{opacity:.55;transform:translateX(0)}
        18%{opacity:1;transform:translateX(2px)}
        34%{opacity:.85;transform:translateX(5px)}
        49%{opacity:.4;transform:translateX(-2px)}
      }`,
    body: `<g transform="translate(${cx} ${finalY})">
    <g class="button">
      <ellipse cy="${bh * .38}" rx="${bw * .64}" ry="${bh * .62}" fill="url(#blue)" opacity=".55"/>
      <g fill="url(#anydb-face)" stroke="url(#rim)" stroke-width="1.6">${pill}</g>
      <g clip-path="url(#pill)"><rect class="sheen" x="-35" y="-50" width="70" height="100" fill="url(#shine)"/></g>
      <g fill="#fff">${label('cta', lang === 'zh' ? 0 : 1, textX)}</g>
      <g transform="translate(${arrowX} ${-8 * arrowScale}) scale(${arrowScale})" stroke="#fff" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round">
        <g class="follow" stroke="#a2faff"><use href="#ch1"/></g>
        <g class="lead"><use href="#ch2"/></g>
      </g>
    </g>
  </g>`
  }
}
