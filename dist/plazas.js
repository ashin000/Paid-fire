import { civicSites } from './island.js'

// Width across the entrance, distance to the kerb. Clip the plazas against
// the height grid so the station slope cannot bury the paving or the steps.
const apron = {
  temple: [13.6, 3.58],
  hall: [12.72, 6.7],
  rail: [19.87, 6.57],
  mall: [18.32, 11.12],
  xavier: [13.31, 11.94],
  nmcc: [16.28, 7.48],
  anand: [14.51, 8.42],
  newbus: [18.5, 10.1],
  thuck: [19.71, 6.46],
  sxcce: [25.2, 7.01, 19.48],
}
export const courtyards = civicSites
  .filter((s) => apron[s.id])
  .map((o) => {
    const [w, length, setback = 0] = apron[o.id]
    const from = o.depth / 2 + setback
    return { o, w, length, from, center: o.world(0, from + length / 2) }
  })
export const inCourtyard = (x, z) =>
  courtyards.some(
    ({ center, o, w, length }) =>
      Math.abs(x - center.x) < (o.s ? length : w) * 0.5 + 0.15 &&
      Math.abs(z - center.z) < (o.s ? w : length) * 0.5 + 0.15,
  )
export function plazas(at, surface, patch) {
  for (const { o, w, length, from } of courtyards) {
    const b = at(o.x, o.z),
      bay = o.id === 'thuck' || o.id === 'newbus'
    function rect(l, r, a, t, layer, col, h) {
      const point = (u, v) => {
        const { x, z } = o.world(u, v + from)
        return [x, surface(x, z) + h, z]
      }
      b.layer = layer
      const A = point(l, a),
        B = point(r, a),
        C = point(r, t),
        D = point(l, t)
      patch(b, A, B, C, h, col)
      patch(b, A, C, D, h, col)
    }
    const R = w / 2
    rect(-R, R, 0, length, bay ? 7 : 10, bay ? 0x67676a : 0xb3a795, 0.025)
    if (bay) {
      rect(-R, R, 0, 1.93, 10, 0xbaaa96, 0.055)
      for (let j = -2; j <= 2; j++) {
        const mid = j * o.width * 0.19
        const r = o.width * 0.092
        rect(mid - r, mid + r, 2.17, 2.31, 0, 0xf7cc6a, 0.065)
        rect(mid - r, mid - r + 0.104, 2.32, length - 0.39, 0, 0xeee8d9, 0.061)
      }
    } else {
      for (const k of [-1, 1]) {
        const x = k * (R - 0.18)
        rect(x - 0.13, x + 0.13, 0.04, length - 0.04, 0, 0x796251, 0.059)
      }
      if (o.id === 'rail') {
        // Broad striped entry on the incline. The central route is smooth.
        for (let j = 0; j < 13; j++) {
          const v = 0.53 + 0.461 * j
          rect(-2.36, 2.36, v, v + 0.081, 0, 0xe0ceb0, 0.061)
        }
      }
      if (o.id === 'mall' || o.id === 'xavier') {
        for (const k of [-1, 1]) {
          const mid = k * (R - 1.88)
          for (let j = 0; j < 4; j++)
            rect(mid - 1.45, mid + 1.45, 1.92 + j * 2.35, 2.01 + j * 2.35, 0, 0xdfd5b8, 0.061)
        }
      }
    }
    b.layer = 0
  }
}
