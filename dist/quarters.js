// North is -Z. Sites, interiors, cover and step heights are shared with the room server.
import { junction, shops } from './interchange.js'
import { towns, wings } from './district.js'
const half = Math.PI / 2
const specs = [
  ['temple', 'Nagaraja Temple', 11, 83, 12, 10, 0, 10],
  ['hall', 'Kalaivanar Maligai', -5, 110, 12, 9, Math.PI, 6],
  ['rail', 'Nagercoil Junction', 18, 109, 19, 10, Math.PI, 6],
  ['mall', 'Rajas Mall', -41, 106, 11, 17, half, 11],
  ['xavier', 'St. Xavier’s Cathedral', -40, 128, 12, 11, half, 12],
  ['nmcc', 'NMCC', -320, -149, 16, 8, 0, 8],
  ['anand', 'Anand Cinemas', -333, -71, 14, 9, Math.PI, 7],
  ['clock', 'Manimedai', -19, 93, 7.4, 7.4, 0, 21],
  ['thuck', 'Thuckalay Bus Stand', -193, -42, 5.6, 17, half, 4],
  ['newbus', 'Marthandam Bus Stand', -317, -57, 14, 5, Math.PI, 4],
  ['sxcce', 'St. Xavier’s College', -111, 64, 38, 12, Math.PI, 15.5],
  ['church', 'CSI District Church', -308, -135.25, 13.6, 13.5, 0, 19],
]
export function footprint(id, name, x, z, w, d, angle, h, y) {
  const c = Math.round(Math.cos(angle)),
    s = Math.round(Math.sin(angle))
  return {
    id,
    name,
    x,
    z,
    w,
    d,
    h,
    y,
    angle,
    c,
    s,
    width: s ? d : w,
    depth: s ? w : d,
    world(u, v) {
      return { x: x + c * u + s * v, z: z - s * u + c * v }
    },
  }
}
export const buildSites = (raw) =>
  specs.map(([id, name, x, z, w, d, a, h]) =>
    footprint(
      id,
      name,
      x,
      z,
      w,
      d,
      a,
      h,
      id === 'church' ? 7.52 : id === 'sxcce' ? 5.8 : id === 'clock' ? 4.45 : raw(x, z),
    ),
  )
export const marketRooms = shops.map(([x, z, w, d, h, side], i) =>
  footprint(
    'store',
    'Market shop ' + (i + 1),
    junction.x + x,
    junction.z + z,
    w,
    d,
    side === 'highway' ? (z < 0 ? 0 : Math.PI) : -Math.sign(x) * half,
    h,
    junction.y,
  ),
)
export const royalRooms = wings.map(([x, z, w, d, h]) =>
  footprint(
    'palace',
    'Padmanabhapuram Palace',
    towns.palace.x + x,
    towns.palace.z + z,
    w,
    d,
    0,
    h,
    towns.palace.y,
  ),
)
export const foyerHeight = 3.24
const stairStart = 2.32,
  stairEnd = -1.88
export const steps = 18
export const treads = Array.from({ length: steps }, (_, i) => ({
  z: stairStart - ((i + 0.5) * (stairStart - stairEnd)) / steps,
  h: ((i + 1) * foyerHeight) / steps,
  depth: (stairStart - stairEnd) / steps,
}))
export function towerFloor(x, z, feet, base) {
  const u = x + 19,
    v = z - 93
  if (Math.abs(u) > 3.7 || Math.abs(v) > 3.7) return null
  if (u >= 1.03 && v > stairEnd) {
    const height = foyerHeight * Math.min(1, Math.max(0, (stairStart - v) / (stairStart - stairEnd)))
    return base + height
  }
  if (Number.isFinite(feet) && feet >= base + foyerHeight - 0.39) return base + foyerHeight
  return base
}
// All boxes are stored relative to the front of each site. The same boxes feed
// both the triangle batch and the spatial hash used by movement and ray tests.
export function plan(site) {
  const { id, width: w, depth: d } = site,
    a = w / 2,
    b = d / 2
  const pieces = []
  function add(x, z, w, d, lo, hi, part = 'wall', deck = false) {
    pieces.push({ x, z, w, d, lo, hi, part, deck })
  }
  const hall = id === 'church' || id === 'xavier'
  const bay = id === 'newbus' || id === 'thuck'
  const ceiling = id === 'clock' ? 6.56 : hall ? 7.8 : id === 'palace' ? 2.79 : id === 'store' ? 3.14 : 3.62
  const door = id === 'clock' ? 2.45 : id === 'sxcce' ? 5.6 : id === 'store' ? 3.1 : Math.min(w * 0.46, 3.4)
  const side = (w - door) / 2
  const high = id === 'clock' ? 3.08 : hall ? 4.3 : Math.min(ceiling, 3.08)
  const rise = id === 'clock' ? foyerHeight : 0
  for (const k of [-1, 1]) {
    if (id === 'clock') {
      // A viewing gallery with open windows around the clockworks.
      add(k * (a - 0.12), 0, 0.24, d, -0.4, 4.12)
      add(0, k * (b - 0.12), w, 0.24, 3.14, 4.12)
      for (const j of [-1, 1]) add(k * (a - 0.32), j * (b - 0.32), 0.64, 0.64, 4.12, ceiling)
    } else if (bay) {
      add(k * (a - 0.15), 0, 0.3, d, -0.5, ceiling)
    } else {
      add(k * (a - 0.13), 0, 0.26, d, -0.48, ceiling)
    }
    const z = k * (b - 0.13)
    if (bay && k > 0) {
      for (const f of [-0.5, 0.5]) add(f * a, z, 0.22, 0.25, 0, ceiling, 'pillar')
    } else if (k < 0 && ['store', 'church', 'xavier', 'thuck', 'newbus', 'clock'].includes(id)) {
      add(0, z, w, 0.26, -0.4, rise || ceiling)
    } else {
      for (const j of [-1, 1]) add((j * (door + side)) / 2, z, side, 0.26, -0.45, rise || ceiling)
      if (high < ceiling) add(0, z, door, 0.26, high, rise || ceiling)
    }
  }
  if (id === 'clock') {
    add(-1.335, 0, 4.73, 7.4, 3.05, 3.24, 'floor', true)
    add(2.365, -2.79, 2.67, 1.82, 3.05, 3.24, 'floor', true)
    add(1.03, 0.05, 0.13, 3.76, 0, 4.08, 'rail')
    for (const t of treads) add(2.31, t.z, 2.46, t.depth + 0.005, -0.04, t.h, 'step', true)
  } else if (hall) {
    for (const j of [-1, 1])
      for (let i = -1; i <= 1; i++) add(j * w * 0.252, i * d * 0.215, w * 0.239, 0.52, 0, 0.96, 'pew')
    add(0, -b + 1.32, 3.55, 0.84, 0, 0.99, 'altar')
  } else if (id === 'sxcce') {
    for (const k of [-1, 1]) {
      add(k * 4.25, -1.45, 0.32, 8.7, 0, ceiling)
      add(k * 11.4, -2.61, 0.24, 6.6, 0, ceiling)
      for (const x of [7.8, 15]) for (const z of [-3.3, -0.61]) add(k * x, z, 3.6, 0.9, 0, 0.82, 'desk')
    }
  } else if (id === 'store' || bay) {
    add(a * 0.48, -b + 0.98, a * 0.79, 0.77, 0, 1.03, 'counter')
    add(-a + 0.53, -0.54, 0.64, Math.min(3.3, d * 0.52), 0, 1.91, 'shelf')
  } else {
    for (const k of [-1, 1]) {
      add(k * (a - 1.1), -0.8, 0.84, Math.min(d * 0.45, 3.5), 0, 1.55, id === 'mall' ? 'shelf' : 'desk')
      if (w > 10 && !['palace', 'temple'].includes(id))
        add(k * a * 0.64, b - 1.4, 0.38, 0.38, 0, ceiling, 'pillar')
    }
  }
  add(0, 0, w, d, ceiling, Math.max(ceiling + 0.19, site.h), 'ceiling')
  return { pieces, door, ceiling }
}
export function registerRoom(o, solid) {
  const layout = plan(o)
  Object.assign(o, layout)
  for (const p of o.pieces) {
    const { x, z } = o.world(p.x, p.z)
    solid(x, z, o.s ? p.d : p.w, o.s ? p.w : p.d, o.y + p.lo, o.y + p.hi, p.deck)
  }
}
export const approach = (site, x, z) =>
  Math.max(Math.abs(x - site.x) - site.w / 2, Math.abs(z - site.z) - site.d / 2)
export function projectArea(x, z) {
  return (
    (Math.abs(x + 111) < 22 && z > 35 && z < 71) ||
    (Math.abs(x + 308) < 7.9 && z > -144 && z < -121.4) ||
    Math.hypot(x + 19, z - 93) < 12
  )
}
