import { renderTextPaths } from './textPath.js'

export const WIDE_LAYOUT = {
  w: 1600,
  h: 780,
  tIntro: 29.5,
  cx: 800,
  cy: 315,
  rx: 545,
  ry: 215,
  orbOutRx: 630,
  orbOutRy: 248,
  orbInRx: 345,
  orbInRy: 136,
  perspAmp: 0.1,
  linkStart: 516,
  linkEnd: 66,
  linkCtrlX: 290,
  linkCtrlY: -42,
  apexY: 286,
  apexDy: -104,
  rotorScale: 0.95,
  turbineScale: 1,
  bhBaseScale: 3.7,
  bhMid1Scale: 1.06,
  bhMid2Scale: 1.56,
  bhFinalScale: 2.12,
  wmY: 376,
  wmDy: 6,
  wmBaseScale: 3.45,
  wmFinalScale: 1.98,
  iconScale: 1.65,
  labelSizeZh: 22.5,
  labelSizeEn: 20.5,
  labelY1: 68,
  labelY2: [62, 86],
  ctaY: 708,
  ctaDy: -106,
  ctaH: 58,
  ctaFinalScale: 1.65,
  ctaFontSize: 22
}

const NUM = (v) => {
  const n = Math.round(v * 10) / 10
  return Number.isInteger(n) ? String(n) : String(n)
}
const NUM3 = (v) => {
  const n = Math.round(v * 1000) / 1000
  return Number.isInteger(n) ? String(n) : String(n)
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const smoothstep = (u) => {
  const c = clamp(u, 0, 1)
  return c * c * (3 - 2 * c)
}
const deg2rad = (d) => (d * Math.PI) / 180

const ellipsePath = (rx, ry) =>
  `M ${-rx} 0 A ${rx} ${ry} 0 1 1 ${rx} 0 A ${rx} ${ry} 0 1 1 ${-rx} 0`

// Exact travel integral from site/anydb/ui/Logo/js/spin.js (vel = u^4 * (5 - 4u))
const normTravel = (u) => {
  const c = clamp(u, 0, 1)
  return 3 * Math.pow(c, 5) * (1 - (2 * c) / 3)
}

// Unified 16s orbital contraction curve (1.0 -> 0.12)
const orbitScale = (sec) => {
  if (sec <= 12.5) return 1.0
  if (sec < 28.5) return 1.0 - 0.88 * smoothstep((sec - 12.5) / 16.0)
  return 0.12
}

// Smooth orbital angular velocity (deg/s): calm 10 deg/s, softly ramps to 30 deg/s
const orbitOmega = (sec) => {
  if (sec <= 6.5) return 10
  const w = clamp((sec - 6.5) / 18.0, 0, 1)
  return 10 + 20 * w * w
}
const deltaTheta = (sec) => {
  if (sec <= 6.5) return 10 * sec
  if (sec <= 24.5) {
    const w = (sec - 6.5) / 18.0
    return 10 * sec + ((20 * 18.0) / 3) * w * w * w
  }
  return 10 * sec + (20 * 18.0) / 3 + 20 * (sec - 24.5)
}
const orbitTheta = (i, sec) => 200 + i * 60 + deltaTheta(sec)

const FONT_FALLBACK =
  "-apple-system,BlinkMacSystemFont,'SF Pro Rounded','PingFang SC','Hiragino Sans GB','Segoe UI',sans-serif"

const renderFlatLabel = (key, text, y, size, paths) => {
  const g = paths[key]
  if (g && g.d) {
    return `<path class="lbl-top" d="${g.d}" transform="translate(0 ${y})" />`
  }
  const dy = Math.round(size * 0.34)
  return `<text class="lbl-top" x="0" y="${y + dy}" text-anchor="middle" font-family="${FONT_FALLBACK}" font-size="${size}" font-weight="600">${text}</text>`
}

export const renderPpt = (lang, t, el, layout = WIDE_LAYOUT) => {
  const cfg = { ...WIDE_LAYOUT, ...layout }
  const W = cfg.w
  const H = cfg.h
  const T = cfg.tIntro
  const CX = cfg.cx
  const CY = cfg.cy
  const RX = cfg.rx
  const RY = cfg.ry
  const ASPECT = RY / RX
  const APEX_Y = cfg.apexY
  const WM_Y = cfg.wmY
  const CTA_Y = cfg.ctaY
  const hubR = 18 * cfg.rotorScale
  const bhStartScale = NUM3(hubR / (cfg.bhBaseScale * 6.4))

  const PCT = (sec) => `${((sec / T) * 100).toFixed(2)}%`

  const orbitState = (thetaDeg, R = 1) => {
    const rad = deg2rad(thetaDeg)
    const persp = 0.98 + cfg.perspAmp * Math.sin(rad)
    return {
      x: RX * R * Math.cos(rad),
      y: RY * R * Math.sin(rad),
      persp,
      sc: persp * (0.35 + 0.65 * R)
    }
  }

  const apexDyAt = (sec) => {
    if (sec <= 18.5) return 0
    if (sec < 29.0) return cfg.apexDy * smoothstep((sec - 18.5) / 10.5)
    return cfg.apexDy
  }

  // Blades accelerate cleanly over ACCEL = 12s to 2160 deg/s (6 rev/s, 8640 deg = 24 turns)
  const buildBladesSpinKeyframes = () => {
    const times = [
      0, 1.5, 3.0, 4.2, 5.2, 6.0, 6.8, 7.5, 8.1, 8.7, 9.2, 9.7, 10.2, 10.7, 11.2, 11.6, 12.0, 12.6
    ]
    const stops = times.map((t) => {
      const deg = t <= 12 ? 8640 * normTravel(t / 12) : 8640 + 2160 * (t - 12)
      return `${PCT(t)} { transform: rotate(${NUM(deg)}deg); }`
    })
    return `
      @keyframes blades-spin {
        ${stops.join('\n        ')}
        100% { transform: rotate(${NUM(8640 + 2160 * 0.6)}deg); }
      }`
  }

  const buildOrbitScaleKeyframes = () => {
    const times = [12.5, 14.5, 16.5, 18.5, 20.5, 22.5, 24.5, 26.5, 28.5]
    const stops = times.map((t) => {
      const r = orbitScale(t)
      const op = t <= 26.8 ? 1 : t >= 28.5 ? 0 : 1 - (t - 26.8) / 1.7
      return `${PCT(t)} { opacity: ${NUM(op)}; transform: scale(${NUM3(r)}); }`
    })
    return `
      @keyframes orbit-scale {
        0%, ${stops[0]}
        ${stops.slice(1).join('\n        ')}
        100% { opacity: 0; transform: scale(0.12); }
      }`
  }

  // Exact 1:1 hub-matched scale: bhStartScale * bhBaseScale * 6.4 == hubR (18 * rotorScale)
  const buildBhLifeKeyframes = () => {
    return `
      @keyframes bh-life {
        0%, ${PCT(16.5)} { opacity: 0; transform: scale(${bhStartScale}); }
        ${PCT(19.8)} { opacity: 1; transform: scale(${bhStartScale}); }
        ${PCT(22.6)} { opacity: 1; transform: scale(${NUM3(cfg.bhMid1Scale)}); }
        ${PCT(25.8)} { opacity: 1; transform: scale(${NUM3(cfg.bhMid2Scale)}); }
        ${PCT(29.0)}, 100% { opacity: 1; transform: scale(${NUM3(cfg.bhFinalScale)}); }
      }`
  }

  const buildItemAndLinkKeyframes = (i) => {
    const enter = 0.6 + i * 0.7
    const suck = 13.0 + i * 2.2
    const dur = 3.8
    const wStart = orbitOmega(suck)
    const thStart = orbitTheta(i, suck)

    const itemLines = []
    const linkLines = []

    const e0 = orbitState(orbitTheta(i, enter), orbitScale(enter))
    const eOverT = enter + 0.48
    const eOver = orbitState(orbitTheta(i, eOverT), orbitScale(eOverT))
    const eSettleT = enter + 0.75
    const eSettle = orbitState(orbitTheta(i, eSettleT), orbitScale(eSettleT))

    itemLines.push(
      `0%, ${PCT(enter)} { opacity: 0; transform: translate(${NUM(e0.x)}px, ${NUM(e0.y)}px) scale(${NUM(e0.sc * 0.72)}) rotate(0deg); }`,
      `${PCT(eOverT)} { opacity: 1; transform: translate(${NUM(eOver.x)}px, ${NUM(eOver.y)}px) scale(${NUM(eOver.sc * 1.04)}) rotate(0deg); }`,
      `${PCT(eSettleT)} { opacity: 1; transform: translate(${NUM(eSettle.x)}px, ${NUM(eSettle.y)}px) scale(${NUM(eSettle.sc)}) rotate(0deg); }`
    )

    linkLines.push(
      `0%, ${PCT(enter)} { opacity: 0; transform: rotate(${NUM(orbitTheta(i, enter))}deg) scale(0.15); }`,
      `${PCT(enter + 0.65)} { opacity: 1; transform: rotate(${NUM(orbitTheta(i, enter + 0.65))}deg) scale(${NUM3(orbitScale(enter + 0.65))}); }`
    )

    for (let t = eSettleT + 1.1; t < suck - 0.35; t += 1.1) {
      const st = orbitState(orbitTheta(i, t), orbitScale(t))
      itemLines.push(
        `${PCT(t)} { opacity: 1; transform: translate(${NUM(st.x)}px, ${NUM(st.y)}px) scale(${NUM(st.sc)}) rotate(0deg); }`
      )
    }
    for (let t = enter + 2.25; t < suck - 0.5; t += 1.6) {
      linkLines.push(
        `${PCT(t)} { opacity: 1; transform: rotate(${NUM(orbitTheta(i, t))}deg) scale(${NUM3(orbitScale(t))}); }`
      )
    }

    const sStart = orbitState(thStart, orbitScale(suck))
    itemLines.push(
      `${PCT(suck)} { opacity: 1; transform: translate(${NUM(sStart.x)}px, ${NUM(sStart.y)}px) scale(${NUM(sStart.sc)}) rotate(0deg); }`
    )
    linkLines.push(
      `${PCT(suck)} { opacity: 1; transform: rotate(${NUM(thStart)}deg) scale(${NUM3(orbitScale(suck))}); }`
    )

    const steps = 10
    for (let k = 1; k <= steps; k++) {
      const u = k / steps
      const t = suck + dur * u
      const r = orbitScale(t) * Math.pow(Math.max(0.015, 1 - u * u), 1.15)
      const th = thStart + wStart * dur * u * 0.85 - 52 * Math.log(Math.max(0.04, 1 - 0.92 * u * u))
      const rad = deg2rad(th)
      const bhOffY = APEX_Y + apexDyAt(t) - CY
      const x = RX * r * Math.cos(rad)
      const y = bhOffY * u + RY * r * Math.sin(rad)
      const sc = k === steps ? 0.04 : sStart.sc * (1 - u * 0.92)
      const rot = u > 0.45 ? 65 * ((u - 0.45) / 0.55) : 0
      const op = u < 0.72 ? 1 : k === steps ? 0 : Math.max(0.15, 1 - ((u - 0.72) / 0.28) * 0.85)
      const suf = k === steps ? ', 100%' : ''
      itemLines.push(
        `${PCT(t)}${suf} { opacity: ${NUM(op)}; transform: translate(${NUM(x)}px, ${NUM(y)}px) scale(${NUM(sc)}) rotate(${NUM(rot)}deg); }`
      )
      const linkOp = u < 0.62 ? 1 : u >= 0.88 ? 0 : 1 - (u - 0.62) / 0.26
      linkLines.push(
        `${PCT(t)}${suf} { opacity: ${NUM(linkOp)}; transform: rotate(${NUM(th)}deg) scale(${NUM3(k === steps ? 0.04 : r)}); }`
      )
    }

    return `
      @keyframes item-${i} {
        ${itemLines.join('\n        ')}
      }
      @keyframes link-${i} {
        ${linkLines.join('\n        ')}
      }
      @keyframes wire-${i} {
        0%, ${PCT(enter)} { stroke-dashoffset: 100; opacity: 0; }
        ${PCT(enter + 0.08)} { opacity: 0.95; }
        ${PCT(enter + 0.95)} { stroke-dashoffset: 0; opacity: 0.95; }
        ${PCT(enter + 1.65)}, 100% { stroke-dashoffset: 0; opacity: 0; }
      }
      @keyframes solid-${i} {
        0%, ${PCT(enter + 0.72)} { opacity: 0; }
        ${PCT(enter + 1.5)}, 100% { opacity: 1; }
      }
      @keyframes lbl-${i} {
        0%, ${PCT(enter + 0.65)} { opacity: 0; }
        ${PCT(enter + 1.3)}, ${PCT(suck)} { opacity: 1; }
        ${PCT(suck + 1.45)}, 100% { opacity: 0; }
      }`
  }

  const buildApexMoveKeyframes = () => {
    const times = [18.5, 20.2, 22.0, 23.8, 25.6, 27.4, 29.0]
    const stops = times.map((t) => `${PCT(t)} { transform: translate(0px, ${NUM(apexDyAt(t))}px); }`)
    return `
      @keyframes apex-move {
        0%, ${stops[0]}
        ${stops.slice(1, -1).join('\n        ')}
        ${PCT(29.0)}, 100% { transform: translate(0px, ${NUM(cfg.apexDy)}px); }
      }`
  }

  const buildWmMoveKeyframes = () => {
    const times = [18.5, 20.2, 22.0, 23.8, 25.6, 27.4, 29.0]
    const stops = times.map((t) => {
      const s = smoothstep((t - 18.5) / 10.5)
      return `${PCT(t)} { transform: translate(0px, ${NUM(cfg.wmDy * s)}px) scale(${NUM3(1 + (cfg.wmFinalScale - 1) * s)}); }`
    })
    return `
      @keyframes wm-move {
        0%, ${stops[0]}
        ${stops.slice(1, -1).join('\n        ')}
        ${PCT(29.0)}, 100% { transform: translate(0px, ${NUM(cfg.wmDy)}px) scale(${NUM3(cfg.wmFinalScale)}); }
      }`
  }

  const buildCtaMoveKeyframes = () => {
    const times = [18.8, 20.5, 22.2, 23.9, 25.6, 27.3, 29.0]
    const stops = times.map((t) => {
      const s = smoothstep((t - 18.8) / 10.2)
      return `${PCT(t)} { transform: translate(0px, ${NUM(cfg.ctaDy * s)}px) scale(${NUM3(1 + (cfg.ctaFinalScale - 1) * s)}); }`
    })
    return `
      @keyframes cta-move {
        0%, ${stops[0]}
        ${stops.slice(1, -1).join('\n        ')}
        ${PCT(29.0)}, 100% { transform: translate(0px, ${NUM(cfg.ctaDy)}px) scale(${NUM3(cfg.ctaFinalScale)}); }
      }`
  }

  const labelSize = lang === 'zh' ? cfg.labelSizeZh : cfg.labelSizeEn
  const labelWeight = 600
  const labelTracking = lang === 'zh' ? 0.04 : 0.015

  const specs = []
  t.items.forEach((item, i) => {
    item.lines.forEach((line, li) => {
      specs.push({
        key: `cap_${i}_${li}`,
        text: line,
        lang,
        size: labelSize,
        weight: labelWeight,
        tracking: labelTracking
      })
    })
  })
  specs.push({
    key: 'cta',
    text: t.cta,
    lang,
    size: cfg.ctaFontSize,
    weight: lang === 'zh' ? 600 : 650,
    tracking: lang === 'zh' ? 0.06 : 0.02
  })

  const paths = renderTextPaths(specs)

  const ctaW = t.ctaWidth || (lang === 'zh' ? 284 : 272)
  const ctaH = cfg.ctaH
  const ctaTextWidth = paths.cta?.width || (lang === 'zh' ? 104 : 96)
  const chevW = 24
  const ctaGap = 14
  const contentW = ctaTextWidth + ctaGap + chevW
  const ctaTextCenterX = -contentW / 2 + ctaTextWidth / 2
  const ctaChevX = -contentW / 2 + ctaTextWidth + ctaGap

  const linkD = `M ${cfg.linkStart} 0 Q ${cfg.linkCtrlX} ${cfg.linkCtrlY} ${cfg.linkEnd} 0`
  const linkMarkup = t.items
    .map(
      (_, i) => `    <g class="link-arm la${i}">
      <path class="link-rail" vector-effect="non-scaling-stroke" d="${linkD}" fill="none" stroke-width="1.35" stroke-dasharray="4 6" stroke-linecap="round" />
      <path class="link-pulse lp${i}" vector-effect="non-scaling-stroke" pathLength="100" d="${linkD}" fill="none" stroke-width="2.5" stroke-linecap="round" />
    </g>`
    )
    .join('\n')

  const iconOff = NUM(-40 * cfg.iconScale)
  const itemMarkup = t.items
    .map((item, i) => {
      const icName = item.id.replace(/^ic-/, '')
      const iconBody = el.icons[icName]
      if (!iconBody) throw new Error(`Missing icon body for ${icName}`)
      const lines = item.lines
        .map((line, li) => {
          const y = item.lines.length === 1 ? cfg.labelY1 : cfg.labelY2[li]
          return `          ${renderFlatLabel(`cap_${i}_${li}`, line, y, labelSize, paths)}`
        })
        .join('\n')
      return `    <g class="cap-item c${i}">
      <g transform="translate(${iconOff} ${iconOff}) scale(${NUM3(cfg.iconScale)})">
        ${iconBody}
      </g>
      <g class="cap-lbl l${i}">
${lines}
      </g>
    </g>`
    })
    .join('\n')

  const itemCss = t.items
    .map(
      (_, i) => `${buildItemAndLinkKeyframes(i)}
      .c${i} { transform-origin: 0px 0px; animation: item-${i} ${T}s linear 1 forwards; }
      .c${i} .ic-wire .s-wire { stroke-dasharray: 100; animation: wire-${i} ${T}s ease-in-out 1 forwards; }
      .c${i} .ic-solid { animation: solid-${i} ${T}s ease-in-out 1 forwards; }
      .la${i} { transform-origin: 0px 0px; animation: link-${i} ${T}s linear 1 forwards; }
      .lp${i} { stroke-dasharray: 14 86; animation: link-stream 2.0s linear ${(-i * 0.33).toFixed(2)}s infinite; }
      .l${i} { animation: lbl-${i} ${T}s linear 1 forwards; }`
    )
    .join('\n')

  const ctaLabelNode = paths.cta?.d
    ? `<path d="${paths.cta.d}" fill="#FFFFFF" transform="translate(${NUM(ctaTextCenterX)} 0)" />`
    : `<text x="${NUM(ctaTextCenterX)}" y="8" text-anchor="middle" font-family="${FONT_FALLBACK}" font-size="${cfg.ctaFontSize}" font-weight="600" fill="#FFFFFF">${t.cta}</text>`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
  <title>AnyDB</title>
  <defs>
    <style>
      .layer-intro { animation: intro-retire ${T}s linear 1 forwards; }
      .orbit-scale { transform-origin: 0px 0px; animation: orbit-scale ${T}s linear 1 forwards; }
      .orb-main { stroke: #1650C2; stroke-opacity: 0.24; }
      .orb-sub { stroke: #0EA5E9; stroke-opacity: 0.22; }
      .orb-dash { stroke: #0EA5E9; stroke-opacity: 0.32; animation: orb-flow 5.6s linear infinite, orb-dash-life ${T}s ease-in-out 1 forwards; }
      .orb-draw-in { stroke-dasharray: 100; animation: orb-draw-in ${T}s ease-in-out 1 forwards; }
      .orb-draw-main { stroke-dasharray: 100; animation: orb-draw-main ${T}s ease-in-out 1 forwards; }
      .orb-draw-out { stroke-dasharray: 100; animation: orb-draw-out ${T}s ease-in-out 1 forwards; }

      .link-rail { stroke: #1650C2; stroke-opacity: 0.24; }
      .link-pulse { stroke: #0EA5E9; stroke-opacity: 0.92; }

      .apex-move { transform-origin: 0px 0px; animation: apex-move ${T}s linear 1 forwards; }
      .wm-move { transform-origin: 0px 0px; animation: wm-move ${T}s linear 1 forwards; }
      .cta-move { transform-origin: 0px 0px; animation: cta-move ${T}s linear 1 forwards; }

      .blades-life { transform-origin: 0px 0px; animation: blades-life ${T}s ease-in-out 1 forwards; }
      .blades-spin { transform-origin: 0px 0px; animation: blades-spin ${T}s linear 1 forwards; }
      .hub-life { transform-origin: 0px 0px; animation: hub-life ${T}s ease-in-out 1 forwards; }
      .hub-dark { transform-origin: 0px 0px; animation: hub-dark ${T}s ease-in-out 1 forwards; }
      .hub-rim { stroke: #52D6FF; transform-origin: 0px 0px; animation: hub-rim ${T}s ease-in-out 1 forwards; }
      .brand-rotor { fill: url(#logo-g-light); }

      .turbine-life { transform-origin: 0px 0px; animation: turbine-life ${T}s ease-in-out 1 forwards; }
      .turb-ring { stroke: url(#turb-ring-light); }
      .turb-fast { transform-origin: 0px 0px; animation: spin-cw 0.22s linear infinite; }
      .turb-spiral { transform-origin: 0px 0px; animation: spin-cw 0.36s linear infinite; }
      .turb-wake { transform-origin: 0px 0px; animation: spin-cw 0.52s linear infinite; }
      .turb-hi { stroke: #7DD3FC; }
      .turb-mid { stroke: #0EA5E9; }
      .turb-deep { stroke: #2563EB; }

      .bh-life { transform-origin: 0px 0px; animation: bh-life ${T}s ease-in-out 1 forwards; }
      .bh-tilt { transform-origin: 0px 0px; transform: rotate(-16deg); animation: tilt 9s ease-in-out infinite; }
      .bh-orbit-glint { transform-origin: 0px 0px; animation: spin-cw 3.6s linear infinite; }
      .photon-ring { animation: pbreathe 3.2s ease-in-out infinite; }

      .wm-top { fill: url(#wm-top-light); }
      .wm-depth { fill: url(#wm-depth-light); }
      .wm-sheen { opacity: 0; animation: wm-sheen 5.4s ease-in-out 29.4s infinite both; }
      .lbl-top { fill: url(#lbl-top-light); }

      .f-paper { fill: url(#g-paper-light); }
      .f-frost { fill: url(#g-frost-light); }
      .f-shade { fill: url(#g-shade-light); }
      .f-accent { fill: url(#g-accent-light); }
      .f-accent-hi { fill: #7DD3FC; }
      .f-white { fill: #FFFFFF; }
      .s-seam { stroke: #38BDF8; stroke-opacity: 0.58; stroke-linecap: round; stroke-linejoin: round; }
      .s-rim { stroke: #FFFFFF; stroke-opacity: 0.92; stroke-linecap: round; stroke-linejoin: round; }
      .s-wire { stroke: #1650C2; stroke-linecap: round; stroke-linejoin: round; }

      .cta-sheen { opacity: 0; animation: cta-sheen 5.4s ease-in-out 30.8s infinite both; }
      .cta-rim { animation: cta-rim 5.4s ease-in-out 30.8s infinite both; }
      .chev-1 { animation: chev-push 1.6s ease-in-out -0.64s infinite; }
      .chev-2 { animation: chev-push 1.6s ease-in-out -0.28s infinite; }

      @media (prefers-color-scheme: dark) {
        .orb-main { stroke: #38BDF8; stroke-opacity: 0.28; }
        .orb-sub { stroke: #60A5FA; stroke-opacity: 0.22; }
        .orb-dash { stroke: #7DD3FC; stroke-opacity: 0.36; }
        .link-rail { stroke: #38BDF8; stroke-opacity: 0.28; }
        .link-pulse { stroke: #7DD3FC; stroke-opacity: 0.96; }
        .brand-rotor { fill: url(#logo-g-dark); }
        .turb-ring { stroke: url(#turb-ring-dark); }
        .turb-hi { stroke: #E0F2FE; }
        .turb-mid { stroke: #38BDF8; }
        .turb-deep { stroke: #60A5FA; }
        .hub-rim { stroke: #7DD3FC; }
        .wm-top { fill: url(#wm-top-dark); }
        .wm-depth { fill: url(#wm-depth-dark); }
        .lbl-top { fill: url(#lbl-top-dark); }
        .f-paper { fill: #F0F9FF; fill-opacity: 0.94; }
        .f-frost { fill: #BAE6FD; fill-opacity: 0.34; }
        .f-shade { fill: #38BDF8; fill-opacity: 0.2; }
        .f-accent { fill: url(#g-accent-dark); }
        .f-accent-hi { fill: #E0F2FE; }
        .s-seam { stroke: #7DD3FC; stroke-opacity: 0.62; }
        .s-wire { stroke: #7DD3FC; }
      }

      .pf0 { stroke-dasharray: 6.6 3.8 3.2 2.2; animation: flow0 1.1s linear infinite; }
      .pf1 { stroke-dasharray: 7.8 4.5 3.7 2.6; animation: flow1 1.49s linear infinite; }
      .pf2 { stroke-dasharray: 9.0 5.1 4.3 3.0; animation: flow2 1.9s linear infinite; }
      .pf3 { stroke-dasharray: 10.3 5.9 4.9 3.4; animation: flow3 2.4s linear infinite; }
      .pf4 { stroke-dasharray: 11.9 6.8 5.7 4.0; animation: flow4 3.04s linear infinite; }
      .pf5 { stroke-dasharray: 13.6 7.8 6.5 4.5; animation: flow5 3.79s linear infinite; }
      .sf0 { stroke-dasharray: 11.8 10.9; animation: sflow0 1.19s linear infinite; }
      .sf1 { stroke-dasharray: 12.4 11.4; animation: sflow1 1.8s linear infinite; }
      @keyframes flow0 { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -47.5px; } }
      @keyframes flow1 { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -55.7px; } }
      @keyframes flow2 { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -63.9px; } }
      @keyframes flow3 { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -73.3px; } }
      @keyframes flow4 { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -84.8px; } }
      @keyframes flow5 { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -97.3px; } }
      @keyframes sflow0 { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -45.4px; } }
      @keyframes sflow1 { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -47.6px; } }

      @keyframes orb-flow { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -36px; } }
      @keyframes link-stream { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -100; } }
      @keyframes intro-retire {
        0%, ${PCT(28.8)} { opacity: 1; }
        ${PCT(29.5)}, 100% { opacity: 0; }
      }
      @keyframes orb-draw-in {
        0% { stroke-dashoffset: 100; }
        ${PCT(1.8)}, 100% { stroke-dashoffset: 0; }
      }
      @keyframes orb-draw-main {
        0%, ${PCT(0.4)} { stroke-dashoffset: 100; }
        ${PCT(2.8)}, 100% { stroke-dashoffset: 0; }
      }
      @keyframes orb-draw-out {
        0%, ${PCT(1.0)} { stroke-dashoffset: 100; }
        ${PCT(3.6)}, 100% { stroke-dashoffset: 0; }
      }
      @keyframes orb-dash-life {
        0%, ${PCT(2.4)} { opacity: 0; }
        ${PCT(3.8)}, ${PCT(26.8)} { opacity: 1; }
        ${PCT(28.6)}, 100% { opacity: 0; }
      }

      @keyframes spin-cw { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes tilt {
        0%, 100% { transform: rotate(-15deg); }
        50% { transform: rotate(-20deg); }
      }
      @keyframes pbreathe {
        0%, 100% { opacity: 0.88; }
        50% { opacity: 1; }
      }
      @keyframes chev-push {
        0%, 100% { opacity: 0.68; transform: translateX(-1.5px); }
        45% { opacity: 1; transform: translateX(2px); }
      }

      ${buildOrbitScaleKeyframes()}
      ${buildApexMoveKeyframes()}
      ${buildWmMoveKeyframes()}
      ${buildCtaMoveKeyframes()}
      ${buildBladesSpinKeyframes()}
      ${buildBhLifeKeyframes()}

      @keyframes blades-life {
        0%, ${PCT(8.2)} { opacity: 1; transform: scale(1); }
        ${PCT(11.8)}, 100% { opacity: 0; transform: scale(0.94); }
      }
      @keyframes hub-life {
        0%, ${PCT(17.6)} { opacity: 1; }
        ${PCT(19.6)}, 100% { opacity: 0; }
      }
      @keyframes hub-dark {
        0%, ${PCT(14.8)} { opacity: 0; }
        ${PCT(17.8)}, ${PCT(19.6)} { opacity: 1; }
        ${PCT(20.6)}, 100% { opacity: 0; }
      }
      @keyframes hub-rim {
        0%, ${PCT(15.4)} { opacity: 0; }
        ${PCT(17.8)} { opacity: 0.92; }
        ${PCT(20.2)}, 100% { opacity: 0; }
      }
      @keyframes turbine-life {
        0%, ${PCT(7.8)} { opacity: 0; transform: scale(0.92); }
        ${PCT(11.4)} { opacity: 1; transform: scale(1); }
        ${PCT(16.5)} { opacity: 1; transform: scale(1.03); }
        ${PCT(20.8)}, 100% { opacity: 0; transform: rotate(-16deg) scaleX(1.04) scaleY(0.6); }
      }
      @keyframes wm-sheen {
        0% { transform: translateX(0px) skewX(-22deg); opacity: 0; }
        6% { opacity: 0.88; }
        24%, 100% { transform: translateX(76px) skewX(-22deg); opacity: 0; }
      }
      @keyframes cta-sheen {
        0% { transform: translateX(${NUM(-ctaW / 2 - 90)}px) skewX(-22deg); opacity: 0; }
        6% { opacity: 0.62; }
        24%, 100% { transform: translateX(${NUM(ctaW / 2 + 90)}px) skewX(-22deg); opacity: 0; }
      }
      @keyframes cta-rim {
        0%, 30%, 100% { stroke-opacity: 0.24; }
        12% { stroke-opacity: 0.64; }
      }
${itemCss}
${el.iconStyles}

      @media (prefers-reduced-motion: reduce) {
        .layer-intro, .orbit-scale, .orb-main, .orb-sub, .orb-dash, .link-arm, .link-pulse,
        .apex-move, .wm-move, .cta-move,
        .blades-life, .blades-spin, .hub-life, .hub-dark, .hub-rim,
        .turbine-life, .turb-fast, .turb-spiral, .turb-wake,
        .bh-life, .bh-tilt, .bh-orbit-glint, .photon-ring,
        .pf0, .pf1, .pf2, .pf3, .pf4, .pf5, .sf0, .sf1,
        .cap-item, .cap-lbl, .ic-wire .s-wire, .ic-solid,
        .wm-sheen, .cta-sheen, .cta-rim, .chev-1, .chev-2,
        [class*="ic-"] {
          animation: none !important;
        }
        .layer-intro, .orbit-scale, .data-links, .blades-life, .hub-life, .hub-dark, .hub-rim,
        .turbine-life, .cap-item, .bh-orbit-glint, .wm-sheen, .cta-sheen { opacity: 0; }
        .apex-move { transform: translate(0px, ${NUM(cfg.apexDy)}px); }
        .bh-life { opacity: 1; transform: scale(${NUM3(cfg.bhFinalScale)}); }
        .wm-move { transform: translate(0px, ${NUM(cfg.wmDy)}px) scale(${NUM3(cfg.wmFinalScale)}); }
        .cta-move { transform: translate(0px, ${NUM(cfg.ctaDy)}px) scale(${NUM3(cfg.ctaFinalScale)}); }
      }
    </style>

    <clipPath id="cta-clip">
      <rect x="${NUM(-ctaW / 2)}" y="${NUM(-ctaH / 2)}" width="${ctaW}" height="${ctaH}" rx="${ctaH / 2}" />
    </clipPath>
    <clipPath id="wm-clip">
      ${el.wordmarkPaths}
    </clipPath>

    <linearGradient id="logo-g-light" x1="10" y1="10" x2="118" y2="118" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0EA5E9" />
      <stop offset="100%" stop-color="#2563EB" />
    </linearGradient>
    <linearGradient id="logo-g-dark" x1="10" y1="10" x2="118" y2="118" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#3B82F6" />
    </linearGradient>

    <radialGradient id="turb-ring-light" cx="0" cy="0" r="51" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0EA5E9" stop-opacity="0" />
      <stop offset="33%" stop-color="#0EA5E9" stop-opacity="0" />
      <stop offset="38%" stop-color="#0EA5E9" stop-opacity="0.72" />
      <stop offset="65%" stop-color="#2563EB" stop-opacity="0.56" />
      <stop offset="90%" stop-color="#0EA5E9" stop-opacity="0.24" />
      <stop offset="100%" stop-color="#0EA5E9" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="turb-ring-dark" cx="0" cy="0" r="51" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0" />
      <stop offset="33%" stop-color="#38BDF8" stop-opacity="0" />
      <stop offset="38%" stop-color="#38BDF8" stop-opacity="0.78" />
      <stop offset="65%" stop-color="#3B82F6" stop-opacity="0.60" />
      <stop offset="90%" stop-color="#7DD3FC" stop-opacity="0.26" />
      <stop offset="100%" stop-color="#7DD3FC" stop-opacity="0" />
    </radialGradient>

    <linearGradient id="g-paper-light" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="100%" stop-color="#F0F9FF" />
    </linearGradient>
    <linearGradient id="g-frost-light" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#E0F2FE" />
      <stop offset="100%" stop-color="#BAE6FD" />
    </linearGradient>
    <linearGradient id="g-shade-light" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#BAE6FD" />
      <stop offset="100%" stop-color="#7DD3FC" />
    </linearGradient>
    <linearGradient id="g-accent-light" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#2563EB" />
    </linearGradient>
    <linearGradient id="g-accent-dark" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#7DD3FC" />
      <stop offset="100%" stop-color="#38BDF8" />
    </linearGradient>

    <linearGradient id="wm-top-light" x1="43" y1="13" x2="88" y2="24" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0EA5E9" />
      <stop offset="100%" stop-color="#2563EB" />
    </linearGradient>
    <linearGradient id="wm-depth-light" x1="43" y1="13" x2="88" y2="24" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0369A1" />
      <stop offset="100%" stop-color="#1E3A8A" />
    </linearGradient>
    <linearGradient id="wm-top-dark" x1="43" y1="13" x2="88" y2="24" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#60A5FA" />
    </linearGradient>
    <linearGradient id="wm-depth-dark" x1="43" y1="13" x2="88" y2="24" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0284C7" />
      <stop offset="100%" stop-color="#1D4ED8" />
    </linearGradient>

    <linearGradient id="lbl-top-light" x1="0" y1="0" x2="1" y2="0.4">
      <stop offset="0%" stop-color="#0EA5E9" />
      <stop offset="100%" stop-color="#2563EB" />
    </linearGradient>
    <linearGradient id="lbl-top-dark" x1="0" y1="0" x2="1" y2="0.4">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#60A5FA" />
    </linearGradient>

    <linearGradient id="cta-g" x1="${NUM(-ctaW / 2)}" y1="${NUM(-ctaH / 2)}" x2="${NUM(ctaW / 2)}" y2="${NUM(ctaH / 2)}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0EA5E9" />
      <stop offset="55%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#1D4ED8" />
    </linearGradient>
    <linearGradient id="cta-sheen-g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0" />
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.58" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="wm-sheen-g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0" />
      <stop offset="35%" stop-color="#E0F2FE" stop-opacity="0.45" />
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.92" />
      <stop offset="65%" stop-color="#E0F2FE" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="bh-glint-g" x1="-7" y1="-7" x2="7" y2="7" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="1" />
      <stop offset="55%" stop-color="#7DD3FC" stop-opacity="0.85" />
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.15" />
    </linearGradient>

    <filter id="bh-glow" filterUnits="userSpaceOnUse" x="-26" y="-22" width="52" height="44">
      <feGaussianBlur stdDeviation="0.62" result="g" />
      <feMerge>
        <feMergeNode in="g" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="disk-soft" filterUnits="userSpaceOnUse" x="-26" y="-22" width="52" height="44">
      <feGaussianBlur stdDeviation="0.52" />
    </filter>
    <radialGradient id="bh-halo" cx="0" cy="0" r="10.2" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#020617" stop-opacity="0.78" />
      <stop offset="58%" stop-color="#020617" stop-opacity="0.55" />
      <stop offset="74%" stop-color="#1D4ED8" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#2563EB" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="photon-g" x1="-7" y1="0" x2="7" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#DBFAFF" stop-opacity="1" />
      <stop offset="35%" stop-color="#52D6FF" stop-opacity="0.98" />
      <stop offset="70%" stop-color="#1CC7FF" stop-opacity="0.88" />
      <stop offset="100%" stop-color="#0A4AF0" stop-opacity="0.78" />
    </linearGradient>
    <linearGradient id="doppler-fill" x1="-21" y1="-2" x2="21" y2="2" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1CC7FF" stop-opacity="0.20" />
      <stop offset="20%" stop-color="#1CC7FF" stop-opacity="0.86" />
      <stop offset="42%" stop-color="#0A4AF0" stop-opacity="0.80" />
      <stop offset="72%" stop-color="#1D4ED8" stop-opacity="0.62" />
      <stop offset="92%" stop-color="#1E3A8A" stop-opacity="0.36" />
      <stop offset="100%" stop-color="#1E3A8A" stop-opacity="0.08" />
    </linearGradient>
    <linearGradient id="doppler-g" x1="-21" y1="-2" x2="21" y2="2" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1CC7FF" stop-opacity="0.55" />
      <stop offset="22%" stop-color="#E0FAFF" stop-opacity="1" />
      <stop offset="42%" stop-color="#1CC7FF" stop-opacity="0.98" />
      <stop offset="68%" stop-color="#2563EB" stop-opacity="0.90" />
      <stop offset="100%" stop-color="#1E3A8A" stop-opacity="0.68" />
    </linearGradient>
    <linearGradient id="doppler-sec" x1="-9" y1="0" x2="9" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1CC7FF" stop-opacity="0.96" />
      <stop offset="48%" stop-color="#0A4AF0" stop-opacity="0.84" />
      <stop offset="100%" stop-color="#1E3A8A" stop-opacity="0.50" />
    </linearGradient>

    ${el.rotorDefs}
    ${el.wordmarkDefs}
    ${el.chevronDefs}
    ${el.iconDefs}
  </defs>

  <svg id="layer-intro-orbit" class="layer-intro" x="0" y="0" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" overflow="visible">
    <g transform="translate(${CX} ${CY})">
      <g class="orbit-scale" fill="none">
        <path class="orb-sub orb-draw-out" vector-effect="non-scaling-stroke" pathLength="100" d="${ellipsePath(cfg.orbOutRx, cfg.orbOutRy)}" stroke-width="0.9" stroke-linecap="round" />
        <path class="orb-main orb-draw-main" vector-effect="non-scaling-stroke" pathLength="100" d="${ellipsePath(RX, RY)}" stroke-width="1.2" stroke-linecap="round" />
        <ellipse class="orb-dash" vector-effect="non-scaling-stroke" cx="0" cy="0" rx="${RX}" ry="${RY}" stroke-width="1.4" stroke-dasharray="10 8" stroke-linecap="round" />
        <path class="orb-sub orb-draw-in" vector-effect="non-scaling-stroke" pathLength="100" d="${ellipsePath(cfg.orbInRx, cfg.orbInRy)}" stroke-width="1" stroke-linecap="round" />
      </g>
    </g>

    <g class="data-links" transform="translate(${CX} ${CY}) scale(1 ${NUM3(ASPECT)})">
${linkMarkup}
    </g>

    <g id="capabilities" transform="translate(${CX} ${CY})">
${itemMarkup}
    </g>
  </svg>

  <svg id="layer-intro-rotor" class="layer-intro" x="0" y="0" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" overflow="visible">
    <g transform="translate(${CX} ${APEX_Y})">
      <g class="apex-move">
        <g class="turbine-life">
          <g transform="scale(${NUM3(cfg.turbineScale)})">
            <circle class="turb-ring" cx="0" cy="0" r="35" fill="none" stroke-width="32" />
            <g class="turb-fast" fill="none" stroke-linecap="round">
              <path class="turb-hi" d="M 30 0 A 30 30 0 0 1 9 29" stroke-width="4.6" stroke-opacity="0.88" />
              <path class="turb-mid" d="M 0 36 A 36 36 0 0 1 -34 12" stroke-width="5.2" stroke-opacity="0.82" />
              <path class="turb-hi" d="M -30 0 A 30 30 0 0 1 -9 -29" stroke-width="4.6" stroke-opacity="0.88" />
              <path class="turb-mid" d="M 0 -36 A 36 36 0 0 1 34 -12" stroke-width="5.2" stroke-opacity="0.82" />
            </g>
            <g class="turb-spiral" fill="none" stroke-linecap="round">
              <path class="turb-hi" d="M 51 0 C 46 28, 22 36, 12 15" stroke-width="2.6" stroke-opacity="0.84" />
              <path class="turb-deep" d="M 0 51 C -28 46, -36 22, -15 12" stroke-width="2.4" stroke-opacity="0.72" />
              <path class="turb-hi" d="M -51 0 C -46 -28, -22 -36, -12 -15" stroke-width="2.6" stroke-opacity="0.84" />
              <path class="turb-deep" d="M 0 -51 C 28 -46, 36 -22, 15 -12" stroke-width="2.4" stroke-opacity="0.72" />
            </g>
            <g class="turb-wake" fill="none" stroke-linecap="round">
              <path class="turb-mid" d="M 56 -10 A 57 57 0 0 1 28 50" stroke-width="1.6" stroke-opacity="0.54" />
              <path class="turb-hi" d="M -22 54 A 58 58 0 0 1 -57 12" stroke-width="1.6" stroke-opacity="0.48" />
              <path class="turb-mid" d="M -56 10 A 57 57 0 0 1 -28 -50" stroke-width="1.6" stroke-opacity="0.54" />
              <path class="turb-hi" d="M 22 -54 A 58 58 0 0 1 57 -12" stroke-width="1.6" stroke-opacity="0.48" />
            </g>
          </g>
        </g>
        <g class="blades-life">
          <g class="blades-spin">
            <g class="brand-rotor" transform="scale(${NUM3(cfg.rotorScale)}) translate(-64 -64)">
              <use href="#p1"/><use href="#p2"/><use href="#p3"/><use href="#p4"/>
            </g>
          </g>
        </g>
        <g class="hub-life">
          <g class="brand-rotor" transform="scale(${NUM3(cfg.rotorScale)}) translate(-64 -64)">
            <use href="#hc"/>
          </g>
        </g>
        <circle class="hub-dark" cx="0" cy="0" r="${NUM(hubR)}" fill="#01030C" />
        <circle class="hub-rim" cx="0" cy="0" r="${NUM(hubR + 0.4)}" fill="none" stroke-width="1.5" />
      </g>
    </g>
  </svg>

  <svg id="layer-hero-blackhole" class="layer-hero" x="0" y="0" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" overflow="visible">
    <g transform="translate(${CX} ${APEX_Y})">
      <g class="apex-move">
        <g class="bh-life">
          <g class="bh-tilt">
            <g transform="scale(${NUM3(cfg.bhBaseScale)})">
              ${el.blackholeInner}
              <circle class="bh-orbit-glint" cx="0" cy="0" r="6.62" fill="none" stroke="url(#bh-glint-g)" stroke-width="0.62" stroke-linecap="round" stroke-dasharray="9.5 32.1" filter="url(#bh-glow)" />
            </g>
          </g>
        </g>
      </g>
    </g>
  </svg>

  <svg id="layer-hero-wordmark" class="layer-hero" x="0" y="0" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" overflow="visible">
    <g transform="translate(${CX} ${WM_Y})">
      <g class="wm-move">
        <g transform="scale(${NUM3(cfg.wmBaseScale)}) translate(-65.36 -19.4)">
          <use class="wm-depth" href="#wm-paths" transform="translate(0.46 0.80)" />
          <use class="wm-top" href="#wm-paths" />
          <g clip-path="url(#wm-clip)">
            <rect class="wm-sheen" x="28" y="12" width="12" height="16" fill="url(#wm-sheen-g)" />
          </g>
        </g>
      </g>
    </g>
  </svg>

  <svg id="layer-hero-cta" class="layer-hero" x="0" y="0" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" overflow="visible">
    <g transform="translate(${CX} ${CTA_Y})">
      <g class="cta-move">
        <rect x="${NUM(-ctaW / 2)}" y="${NUM(-ctaH / 2)}" width="${ctaW}" height="${ctaH}" rx="${ctaH / 2}" fill="url(#cta-g)" />
        <g clip-path="url(#cta-clip)">
          <rect class="cta-sheen" x="-36" y="${NUM(-ctaH / 2 - 8)}" width="72" height="${ctaH + 16}" fill="url(#cta-sheen-g)" />
        </g>
        <rect class="cta-rim" x="${NUM(-ctaW / 2 + 0.75)}" y="${NUM(-ctaH / 2 + 0.75)}" width="${ctaW - 1.5}" height="${ctaH - 1.5}" rx="${NUM((ctaH - 1.5) / 2)}" fill="none" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="1.2" />
        ${ctaLabelNode}
        <g transform="translate(${NUM(ctaChevX)} -8.4) scale(1.05)" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <g class="chev-1"><use href="#ch1" /></g>
          <g class="chev-2"><use href="#ch2" /></g>
        </g>
      </g>
    </g>
  </svg>
</svg>`
}
