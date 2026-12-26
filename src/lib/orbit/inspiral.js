import { capture, finish, turn } from '../time.js'

// A stylized, slowly decaying circular orbit. Drag removes angular momentum,
// while the local orbital rate grows as r^(-3/2). Cap the rate near the core.
export const limit = 0.76
export function inspiral(u) {
  const t = Math.min(u, limit)
  const r = 1 - t * t
  // Integral of (1 - t²)^(-3/2), minus the shared circular motion.
  const advance = t / Math.sqrt(r) + (u - t) / r ** 1.5 - u
  return { radius: 1 - u * u, extra: ((360 * (finish - capture)) / turn) * advance }
}
