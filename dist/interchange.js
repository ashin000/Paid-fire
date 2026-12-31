// Local east/south metres. One cross-section model drives the mesh, the map,
// the bot and player floors, ray tests and the authoritative multiplayer room.
export const junction = { x: -287, z: -111, y: 6, w: 66, d: 29 }
export const span = 62,
  spur = 55,
  rise = 6.4
const roadLevel = 0.096
const bound = (n) => Math.min(1, Math.max(0, n))
export const bend = (u) => Math.sign(u) * 5 * bound((Math.abs(u) - 25) / 37) ** 2
function elevation(s) {
  const t = bound(s)
  return roadLevel + (rise - roadLevel) * t * t * (3 - 2 * t)
}
export const mainLevel = (u) => elevation((span - Math.abs(u)) / 33)
export const sideLevel = (v) => elevation((spur - v) / 31)
export function forkWidth(v) {
  const t = bound((v - 5) / 20) ** (1 / 1.46)
  return [Math.max(0, 19 - v), 4.8 + 20 * (1 - t) ** 1.46]
}
export function flyoverFloor(x, z, feet = Infinity) {
  const u = x - junction.x,
    v = z - junction.z
  if (u < -span || u > span || v < -10 || v > spur) return null
  let height
  if (Math.abs(v - bend(u)) <= 5) height = mainLevel(u)
  else if (v >= 5) {
    const [a, b] = forkWidth(v)
    if (Math.abs(u) < a || Math.abs(u) > b) return null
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
  carriageways[0].push([[u, y, z - 5], [u, y, z + 5], true, Math.abs(u + 0.25) > 24.8])
}
for (const k of [-1, 1]) {
  const path = []
  for (let i = 0; i < 100; i++) {
    const v = 5 + i / 5,
      y = sideLevel(v),
      [a, b] = forkWidth(v)
    path.push([[k * a, y, v], [k * b, y, v], v < 19, true])
  }
  for (let v = 25; v <= spur; v += 0.5)
    path.push([[0, sideLevel(v), v], [k * 4.8, sideLevel(v), v], false, true])
  carriageways.push(path)
}
export const piers = []
for (const u of [-40, -29, -18, -7, 7, 18, 29, 40]) piers.push([u, bend(u), 1.66, 1.28, mainLevel(u)])
for (const k of [-1, 1]) piers.push([k * 11, 11.6, 1.32, 1.32, rise])
for (const v of [23, 34]) piers.push([0, v, 1.28, 1.6, sideLevel(v)])
export const shops = []
for (const k of [-1, 1]) {
  for (let i = -5; i <= 5; i++) {
    if ((k > 0 && Math.abs(i) < 3) || (k < 0 && (i === 1 || i === -2))) continue
    const x = i * 10.6
    shops.push([
      x,
      bend(x) + k * (16.5 + (Math.abs(i) % 3) * 0.6),
      10.3,
      9,
      7.4 + (((i + 5) * 7 + (k + 1)) % 4) * 2.62,
      'highway',
    ])
  }
  for (let i = 0; i < 3; i++)
    shops.push([k * (15.4 + i * 0.65), 29 + i * 10.2, 9.2, 9.8, 7.6 + ((i + 3 * k + 5) % 3) * 2.9, 'market'])
}
export const church = [-21, -18.3, 10.9, 13.4, 10.6]
export const marketBus = { x: -3.25, z: 10.85 }
export function flyoverVolumes(add) {
  const { x, z, y } = junction
  for (const [u, v, w, d, h] of [...piers, ...shops, church])
    add(x + u, z + v, w, d, y - 0.7, y + (h > rise ? h : h - 0.7))
  add(x + marketBus.x, z + marketBus.z, 2.8, 10.45, y, y + 3.41)
  add(x - 21, z - 13.7, 3.96, 4.1, y + 8, y + 20.9)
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
  add(x, z + 5, 28, 0.32, y + rise - 0.1, y + rise + 0.86)
}
