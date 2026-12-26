// Orthographic camera in SVG axes. A positive z points towards the viewer.
// Project a local plane as one affine matrix, keeping curves in model space.
export function camera(yaw, tilt, zoom = 1) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw)
  const ct = Math.cos(tilt),
    st = Math.sin(tilt)
  const point = ([x, y, z]) => [zoom * (cy * x - sy * z), zoom * (ct * y - st * (sy * x + cy * z))]
  const plane = (origin, right = [1, 0, 0], down = [0, 1, 0]) => [
    ...point(right),
    ...point(down),
    ...point(origin)
  ]
  return { point, plane }
}

export const round = (n, factor = 1000) => Math.round(n * factor) / factor
export const matrix = (v) => `matrix(${v.map((n, i) => round(n, i < 4 ? 1000 : 10))})`
