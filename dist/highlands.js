import { climbs } from './roads.js'
import { groundHeight, roadDist, hillEdges } from './island.js'
import { reserved } from './district.js'

// Cross-sections follow the graded surface even on the basic renderer. Paint
// and edging are geometry, so reducing texture detail never removes them.
const tar = 0x35373a,
  paint = 0xefece0,
  ochre = 0xeeb23a,
  steel = 0xa0acaa
export function* hillRoads(at) {
  for (const { path, points } of climbs) {
    yield 'Surfacing passes'
    const sample = (p, t, h) => {
      const x = p.x + p.nx * t,
        z = p.z + p.nz * t
      return [x, groundHeight(x, z) + h, z]
    }
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      if ((a.x < -266 && a.z > -128) || (a.z < -295 && a.x < -135) || (a.x > -48 && a.x < -5 && a.z > 58))
        continue
      const batch = at(a.x, a.z)
      const strip = (l, r, h, c, layer = 0) => {
        batch.layer = layer
        batch.quad(sample(a, l, h), sample(a, r, h), sample(b, r, h), sample(b, l, h), c)
      }
      // Half-width strips match the camber through the crown and curves.
      strip(-3.66, 0, 0.042, tar, 11)
      strip(0, 3.66, 0.042, tar, 11)
      const crossing = roadDist(a.x, a.z, path)
      if (crossing < 5) continue
      if (i % 5 < 3) strip(-0.09, 0.09, 0.084, paint)
      for (const k of [-1, 1]) {
        if (roadDist(a.x + a.nx * 3.65 * k, a.z + a.nz * 3.65 * k, path) < 3.9) continue
        strip(k * 3.66, k * 4.28, 0.042, 0x988674, 3)
        strip(k * 3.24, k * 3.425, 0.084, paint)
        if (i % 8 === 0 && !reserved(a.x, a.z)) {
          const [x, y, z] = sample(a, 3.54 * k, 0.11)
          batch.box(x, y, z, 0.123, 0.06, 0.123, ochre)
        }
      }
    }
  }
  for (const { x, z, y, u, v, h, k, nx, nz, guard, post } of hillEdges) {
    const b = at(x, z)
    b.layer = 0
    if (guard) {
      // A rolled lip on the drop side catches the light.
      b.quad([x, y + 0.47, z], [x, y + 0.81, z], [u, h + 0.81, v], [u, h + 0.47, v], 0x788583)
      b.quad(
        [x, y + 0.81, z],
        [x - nx * k * 0.12, y + 0.83, z - nz * k * 0.12],
        [u - nx * k * 0.12, h + 0.83, v - nz * k * 0.12],
        [u, h + 0.81, v],
        steel,
      )
    }
    if (!post) continue
    b.box(x, y + 0.36, z, 0.159, 0.89, 0.159, guard ? 0x545a5c : paint)
    b.box(x, y + 0.8, z, 0.183, 0.24, 0.183, 0x222427)
    b.box(x, y + 0.93, z, 0.19, 0.108, 0.19, k === 1 ? ochre : 0xeb6138)
  }
}
