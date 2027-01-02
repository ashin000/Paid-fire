// Local east/south metres. One cross-section model drives the mesh, the map,
// the bot and player floors, ray tests and the authoritative multiplayer room.
// Station offsets from the centre of the fork. The east arm passes the
// Swamiyarmadam marker before the regional road splits at the new toe.
export const span = 78,
  spur = 67,
  rise = 6.4
export const junction = { x: -287, z: -111, y: 6, w: 66, d: 29 }
export const crest = 40,
  sideCrest = 34,
  stopOffset = 63
export const deckLightLimit = span - 14
const roadLevel = 0.096
const bound = (n) => Math.min(1, Math.max(0, n))
export function bend(u) {
  const x = Math.min(span, Math.abs(u))
  const t = bound((x - 31) / (stopOffset - 31))
  if (u >= 0) return 5 * t * t + Math.max(0, x - stopOffset) * 0.24
  // Continue the west curve towards Kuzhithurai with a tangent tail.
  return -5 * t * t - Math.max(0, x - stopOffset) * 0.397
}
function elevation(s) {
  const t = bound(s)
  return roadLevel + (rise - roadLevel) * t * t * (3 - 2 * t)
}
export const mainLevel = (u) => elevation((span - Math.abs(u)) / (span - crest))
// The two ramp mouths have different radii. The gore sits to the east
// of the centreline, with a shallow S bend back into Market Road.
export const mouth = [-30, 27],
  gore = [-16.5, 16.5],
  split = 27.5
export const sideLevel = (v) => elevation((spur - v) / (spur - sideCrest))
export const axis = (v) => {
  const t = bound((v - split) / (spur - split))
  return 2.8 * (1 - t * t * (3 - 2 * t))
}
export function forkEdges(v, k) {
  const side = k === 1 ? 1 : 0
  const t = bound((v - 5) / (split - 5))
  const a = axis(v) + (gore[side] - 2.8) * (1 - t) ** 1.19
  // Width compensates for the angle of the lane through the curve.
  const b =
    a +
    k *
      (4.8 +
        (Math.abs(mouth[side] - gore[side]) - 4.8) * (1 - t ** 0.43) ** 1.55 +
        1.76 * Math.sin(Math.PI * t) * (1 - t))
  return [a, b]
}
export function flyoverFloor(x, z, feet = Infinity) {
  const u = x - junction.x,
    v = z - junction.z
  if (u < -span || u > span || v < bend(-span) - 5 || v > spur) return null
  let height
  if (Math.abs(v - bend(u)) <= 5) height = mainLevel(u)
  else if (v >= 5) {
    const k = u >= axis(v) ? 1 : -1
    const [a, b] = forkEdges(v, k)
    if (k * (u - a) < -1e-8 || k * (u - b) > 1e-8) return null
    height = sideLevel(v)
  } else return null
  const top = height + junction.y
  return feet >= top - 0.58 ? top : null
}
// Each section has two edges. The last two flags describe the parapets up to the next section.
export const carriageways = [[]]
for (let i = -span * 2; i <= span * 2; i++) {
  const u = i / 2,
    y = mainLevel(u),
    z = bend(u)
  carriageways[0].push([[u, y, z - 5], [u, y, z + 5], true, u + 0.25 < mouth[0] || u + 0.25 > mouth[1]])
}
for (const k of [-1, 1]) {
  const path = []
  for (let v = 5; v <= spur; v += v < split ? 0.25 : 0.5) {
    const y = sideLevel(v),
      [a, b] = forkEdges(v, k)
    path.push([[a, y, v], [b, y, v], v < split, true])
  }
  carriageways.push(path)
}
export const piers = []
for (const u of [-52, -41, -30, -19, -7, 7, 19, 30, 41, 52])
  piers.push([u, bend(u), 1.66, 1.28, mainLevel(u)])
for (const k of [-1, 1])
  for (const v of [9.5, 19]) {
    const [a, b] = forkEdges(v, k)
    piers.push([(a + b) / 2, v, 1.38, 1.38, rise])
  }
for (const v of [29, 39, 49]) piers.push([axis(v), v, 1.38, 1.6, sideLevel(v)])
export const shops = []
for (const k of [-1, 1]) {
  for (let i = -5; i <= 5; i++) {
    if ((k > 0 && Math.abs(i) < 3) || (k < 0 && (i === 1 || i === -2))) continue
    const x = i * 10.6
    shops.push([
      x,
      bend(x) + k * (16.5 + (Math.abs(i) % 3) * 0.6),
      k < 0 && (i === -3 || i === -1) ? 7.01 : 10.3,
      9,
      7.4 + (((i + 5) * 7 + (k + 1)) % 4) * 2.62,
      'highway',
    ])
  }
  for (let i = 0; i < 3; i++)
    shops.push([k * (15.4 + i * 0.65), 29 + i * 10.2, 9.2, 9.8, 7.6 + ((i + 3 * k + 5) % 3) * 2.9, 'market'])
}
// Recessed businesses around the slip roads, leaving both sightlines clear.
shops.push([-22.7, 17.95, 7.5, 8.8, 8.3, 'highway'], [22.48, 18.8, 7.5, 8.8, 10.3, 'highway'])
export const church = [-21, -18.3, 10.9, 13.4, 10.6]
export const marketBus = { x: 4.5, z: 12.15 }
export function flyoverVolumes(add) {
  const { x, z, y } = junction
  for (const [u, v, w, d, h] of piers) add(x + u, z + v, w, d, y - 0.7, y + (h > rise ? h : h - 0.7))
  add(x + marketBus.x, z + marketBus.z, 2.8, 10.45, y, y + 3.41)
  for (const path of carriageways) {
    for (let i = 1; i < path.length; i++) {
      const [a, b, left, right] = path[i - 1],
        [c, d] = path[i]
      const ax = x + (a[0] + c[0]) / 2,
        bx = x + (b[0] + d[0]) / 2
      const az = z + (a[2] + c[2]) / 2,
        bz = z + (b[2] + d[2]) / 2
      const h = y + (a[1] + c[1]) / 2
      const along = path === carriageways[0]
      add(
        (ax + bx) / 2,
        (az + bz) / 2,
        along ? 0.501 : Math.abs(ax - bx),
        along ? 10 : Math.abs(c[2] - a[2]) + 0.001,
        h - 0.75,
        h,
        true,
      )
      for (const [p, q, rail] of [
        [a, c, left],
        [b, d, right],
      ]) {
        if (!rail) continue
        add(
          x + (p[0] + q[0]) / 2,
          z + (p[2] + q[2]) / 2,
          Math.abs(p[0] - q[0]) + 0.28,
          Math.abs(p[2] - q[2]) + 0.28,
          h - 0.24,
          h + 0.87,
        )
      }
    }
  }
  // Inner edge of the triangular opening.
  add(x, z + 5, gore[1] - gore[0], 0.32, y + rise - 0.1, y + rise + 0.86)
}
