import { roads, mountain } from './roads.js'
// Bake a cut-and-fill profile on the terrain grid once per world. The client
// and server use the same triangles for movement, sight tests and placement.
const step = 2,
  edge = 434,
  stride = 435,
  count = stride * stride,
  reach = 33
function raster() {
  const bed = new Float32Array(count),
    blend = new Float32Array(count)
  const radiusSquared = reach * reach
  const nearest = new Float32Array(count),
    altitude = new Float32Array(count)
  const weight = new Float32Array(count)
  const touched = []
  for (const road of roads) {
    if (!mountain(road)) continue
    nearest.fill(radiusSquared)
    touched.length = 0
    for (let k = 1; k < road.length; k++) {
      const [a, b, h] = road[k - 1],
        [c, d, y] = road[k],
        u = c - a,
        v = d - b
      const inv = 1 / (u * u + v * v)
      const first = Math.ceil((Math.min(a, c) - reach + edge) / step),
        last = Math.floor((Math.max(a, c) + reach + edge) / step)
      const start = Math.ceil((Math.min(b, d) - reach + edge) / step),
        end = Math.floor((Math.max(b, d) + reach + edge) / step)
      for (let j = start; j <= end; j++)
        for (let i = first; i <= last; i++) {
          const x = i * step - edge - a,
            z = j * step - edge - b
          const t = Math.min(1, Math.max(0, (x * u + z * v) * inv)),
            r = (x - u * t) ** 2 + (z - v * t) ** 2
          const key = j * stride + i
          if (r >= nearest[key]) continue
          if (nearest[key] === radiusSquared) touched.push(key)
          nearest[key] = r
          altitude[key] = h + (y - h) * t
        }
    }
    for (const key of touched) {
      const distance = Math.sqrt(nearest[key])
      // Blend the side slopes into the hills outside the tar and hard shoulders.
      // A wider cut on the high eastern ridge keeps houses above a sloping bank.
      const x = (key % stride) * step - edge,
        z = Math.floor(key / stride) * step - edge
      const ridge = Math.min(1, Math.max(0, Math.min((x + 84) / 64, (-z - 120) / 52)))
      const width = 16 + (reach - 16) * ridge
      if (distance >= width) continue
      const t = Math.min(1, (width - distance) / (width - 5.8))
      const fade = t * t * (3 - 2 * t)
      // Keep the original narrow weighting at intersections. The wider banks
      // must not drag the running surface toward a parallel road.
      const f = Math.max(0, Math.min(1, (16 - distance) / 10.2))
      const w = ((f * f * (3 - 2 * f)) ** 3 + 0.002 * fade ** 3) / (6 + nearest[key])
      blend[key] = Math.max(blend[key], fade)
      bed[key] += w * altitude[key]
      weight[key] += w
    }
  }
  for (let i = 0; i < count; i++) if (weight[i]) bed[i] = (bed[i] / weight[i]) * blend[i]
  return { bed, blend }
}
const { bed, blend } = raster()
export function roadSurface(x, z, base) {
  if (x <= -edge || z <= -edge || x >= edge || z >= edge) return base
  const u = (x + edge) / step,
    v = (z + edge) / step,
    i = Math.floor(u),
    j = Math.floor(v)
  const k = j * stride + i,
    du = u - i,
    dv = v - j
  if (!blend[k] && !blend[k + 1] && !blend[k + stride] && !blend[k + stride + 1]) return base
  const a = du + dv <= 1 ? k : k + stride + 1,
    b = k + 1,
    c = k + stride
  const p = du + dv <= 1 ? du : 1 - dv,
    q = du + dv <= 1 ? dv : 1 - du,
    r = 1 - p - q
  return base * (1 - blend[a] * r - blend[b] * p - blend[c] * q) + bed[a] * r + bed[b] * p + bed[c] * q
}
