import { junction, span, spur, bend } from './interchange.js'
import { plazas } from './plazas.js'
import { climbs, roads, trunk, stations, mountain } from './roads.js'
import { roadDist, hillEdges } from './island.js'
import { reserved } from './district.js'

// Cross-sections follow the graded surface even on the basic renderer. Paint
// and edging are geometry, so reducing texture detail never removes them.
const tar = 0x35373a,
  paint = 0xefece0,
  ochre = 0xeeb23a,
  steel = 0xa0acaa
// Interpolate the two triangles used by each 2 m terrain cell. Projecting
// onto the mesh avoids the small difference between map samples and physics.
function pavement(grid) {
  const step = Math.sqrt(grid.length),
    origin = (step - 1) / 2
  function surface(x, z) {
    const i = Math.floor(x * 0.5),
      j = Math.floor(z * 0.5)
    const u = x * 0.5 - i,
      v = z * 0.5 - j,
      k = (j + origin) * step + i + origin
    return u + v <= 1
      ? grid[k] * (1 - u - v) + grid[k + 1] * u + grid[k + step] * v
      : grid[k + step + 1] * (u + v - 1) + grid[k + 1] * (1 - v) + grid[k + step] * (1 - u)
  }
  // Clip a curved section against x, z and diagonal grid lines. The resulting
  // polygons are flat because each lies inside a single terrain triangle.
  const axis = (v, k) => (k === 0 ? v[0] : k === 1 ? v[2] : v[0] + v[2])
  function cut(poly, k, h, parts) {
    if (k === 3) {
      parts.push(poly)
      return
    }
    let min = Infinity,
      max = -Infinity
    for (const v of poly) {
      const f = axis(v, k)
      min = Math.min(min, f)
      max = Math.max(max, f)
    }
    const boundary = 2 * Math.ceil((min + 0.00001) * 0.5)
    if (boundary >= max - 0.00001) {
      cut(poly, k + 1, h, parts)
      return
    }
    const left = [],
      right = []
    let a = poly[poly.length - 1],
      da = axis(a, k) - boundary
    for (const b of poly) {
      const db = axis(b, k) - boundary
      if (da * db < 0) {
        const t = da / (da - db),
          x = a[0] + t * (b[0] - a[0]),
          z = a[2] + t * (b[2] - a[2])
        const p = [x, surface(x, z) + h, z]
        left.push(p)
        right.push(p)
      }
      if (db <= 0) left.push(b)
      if (db >= 0) right.push(b)
      a = b
      da = db
    }
    cut(left, k + 1, h, parts)
    cut(right, k, h, parts)
  }
  function patch(batch, a, b, c, h, color) {
    const parts = []
    cut([a, b, c], 0, h, parts)
    // Reuse the original face on straight sections. A 13 mm tolerance
    // preserves separation between the ground, tar and road markings.
    const u = b[0] - a[0],
      v = b[2] - a[2],
      s = c[0] - a[0],
      t = c[2] - a[2]
    const det = u * t - v * s
    const dx = ((b[1] - a[1]) * t - (c[1] - a[1]) * v) / det
    const dz = ((c[1] - a[1]) * u - (b[1] - a[1]) * s) / det
    for (const poly of parts)
      for (const [x, y, z] of poly) {
        if (Math.abs(y - a[1] - (x - a[0]) * dx - (z - a[2]) * dz) <= 0.013) continue
        for (const face of parts)
          for (let i = 2; i < face.length; i++) batch.tri(face[0], face[i - 1], face[i], color)
        return
      }
    batch.tri(a, b, c, color)
  }
  return { surface, patch }
}
export function* hillRoads(at, grid) {
  const { surface, patch } = pavement(grid)
  plazas(at, surface, patch)
  yield 'Paving forecourts'

  const plains = roads.filter((path) => !mountain(path)).map((path) => ({ path, points: stations(path) }))
  for (const { path, points } of [...climbs, ...plains]) {
    const arterial = path === trunk
    const width = arterial ? 4.16 : mountain(path) ? 3.66 : 3.42
    const arc = path.length === 33 && path[0][0] === -19
    const urban = (p) =>
      Math.hypot(p.x + 19, p.z - 93) < 54 ||
      Math.hypot(p.x + 178, p.z + 26) < 32 ||
      Math.hypot(p.x + 76, p.z - 42) < 25 ||
      Math.hypot(p.x, p.z - 296) < 38
    yield 'Surfacing passes'
    const sample = (p, t, h) => {
      const x = p.x + p.nx * t,
        z = p.z + p.nz * t
      return [x, surface(x, z) + h, z]
    }
    for (let i = 1; i < points.length; i++) {
      if (i % 120 === 0) yield 'Laying road markings'
      const a = points[i - 1],
        b = points[i]
      // The interchange has its own surface and both protected service lanes.
      if (
        (Math.abs(a.x - junction.x) < span - 1 &&
          Math.abs(a.z - junction.z - bend(a.x - junction.x)) < 10.3) ||
        (Math.abs(a.x - junction.x) < 10 && a.z > junction.z && a.z < junction.z + spur - 1) ||
        (Math.abs(a.z + 163) < 3.4 && Math.abs(a.x + 175) < 56) ||
        (a.x >= -63 && a.x < -19 && a.z > 24 && a.z < 58) ||
        (Math.abs(a.x) < 6 && a.z > 342) ||
        (a.z < -295 && a.x < -135)
      )
        continue
      const tower = Math.hypot(a.x + 19, a.z - 93)
      if (!arc && tower < 8.72) continue
      const batch = at(a.x, a.z)
      const strip = (l, r, h, c, layer = 0) => {
        batch.layer = layer
        const A = sample(a, l, h),
          B = sample(a, r, h),
          C = sample(b, r, h),
          D = sample(b, l, h)
        patch(batch, A, B, C, h, c)
        patch(batch, A, C, D, h, c)
      }
      // Half-width strips match the camber through the crown and curves.
      const lift = arc ? 0.046 : arterial ? 0.043 : 0.037
      strip(-width, 0, lift, tar, 7)
      strip(0, width, lift, tar, 7)
      const crossing = roadDist(a.x, a.z, path)
      const town = urban(a)
      if (crossing < width + 1 && !arc) continue
      if (!arc && i % 5 < 3) strip(-0.079, 0.079, 0.086, paint)
      if (town && crossing > 6 && crossing < 7.3 && i % 2 === 0) {
        for (let v = -width + 0.44; v < width - 0.53; v += 0.85) strip(v, v + 0.4, 0.085, 0xd6d3c5)
      }
      for (const k of [-1, 1]) {
        if (!arc && roadDist(a.x + a.nx * width * k, a.z + a.nz * width * k, path) < 3.85) continue
        if (arc && k > 0 && Math.min(Math.abs(a.x + 19), Math.abs(a.z - 93)) < 6.2) continue
        strip(k * width, k * (width + 0.59), lift, 0x988674, 3)
        strip(k * (width - 0.38), k * (width - 0.23), 0.085, paint)
        if ((town || arc) && !reserved(a.x, a.z)) {
          const v = k * (width + 0.08),
            edge = k * (width + 0.29),
            color = i % 2 ? 0xe8e0cb : 0x363536
          batch.layer = 0
          batch.quad(sample(a, v, lift), sample(b, v, lift), sample(b, v, 0.189), sample(a, v, 0.189), color)
          batch.quad(
            sample(a, v, 0.189),
            sample(b, v, 0.189),
            sample(b, edge, 0.189),
            sample(a, edge, 0.189),
            color,
          )
          if (!arc && i % 18 === 2 && k === 1 && crossing > 6) {
            const [x, y, z] = sample(a, width + 0.56, 0.05)
            batch.cyl(x, y, z, 0.066, 0.047, 5.8, steel, 6)
            batch.cyl(x, y + 5.77, z, 0.059, 0.047, 0.38, steel, 6, -a.nx * 1.14, -a.nz * 1.14)
            batch.box(x - a.nx * 1.14, y + 6.16, z - a.nz * 1.14, 0.63, 0.11, 0.38, 0x555551)
            batch.box(x - a.nx * 1.14, y + 6.098, z - a.nz * 1.14, 0.57, 0.036, 0.33, 0xffefc9)
          }
        }
        if (i % 8 === 0 && !reserved(a.x, a.z)) {
          const [x, y, z] = sample(a, (width - 0.13) * k, 0.11)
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
