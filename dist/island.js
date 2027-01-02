import {
  buildSites,
  registerRoom,
  foyerHeight,
  marketRooms,
  royalRooms,
  projectArea,
  towerFloor,
  approach,
} from './quarters.js'
import { parvFloor, parvGround, parvSolids, busStops, atParv } from './parv.js'
import { roadSurface } from './roadbed.js'
import { junction, flyoverFloor, span, bend } from './interchange.js'
import { roads, stops, climbs, hillStops } from './roads.js'
export { roads }
import { towns, coast, frontier, deepWater, reserved, sculpt, buildColliders, onDeck } from './district.js'
import { eyeHeight, centerHeight } from './pose.js'
// World coordinates are metres, north is -Z. A single height field feeds movement and rendering.
export const TAU = Math.PI * 2,
  clamp = (n, l, h) => Math.min(h, Math.max(l, n)),
  mix = (a, b, t) => a + (b - a) * t
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  face = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
export const diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
export function randomStream(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const rand = randomStream(7701),
  range = (a, b) => mix(a, b, rand()),
  pick = (a) => a[Math.floor(rand() * a.length)]
const { sin, cos, exp } = Math
export const MAP_EDGE = 434
// Compressed cape. The two reef platforms and the decks are walkable even at high tide.
export { coast }
export function shore(x, z) {
  const c = coast(x, z)
  if (z < 330) return Math.min(c, frontier(x, z))
  return Math.max(
    c,
    4 - Math.abs(x) - Math.max(0, z - 395),
    Math.min(4 - Math.abs(z - 395), 39 - Math.abs(x)),
    20 - Math.hypot(x - 38, z - 395),
    18 - Math.hypot(x + 38, z - 395),
  )
}
export const places = [
  ['Cape Comorin', 0, 319],
  ['Rock Memorial', 38, 395],
  ['Kural Rock', -38, 395],
  ['Vattakottai', 185, 196],
  ['Chinnamuttom', 112, 247],
  ['Sanguthurai', -155, 229],
  ['Suchindram', -16, 146],
  ['Nagercoil', -19, 93],
  ['Colachel', -256, 82],
  ['Muppandal', 245, -153],
  ['Aralvaimozhi', 129, -134],
  ['Marthandam', junction.x, junction.z],
  ['Kuzhithurai', -367, -124],
  ['Thiruvattar', -257, -150],
  ['Kulasekharam', -191, -214],
  ['Padmanabhapuram Palace', -146, -48],
  ['Vadasery Bus Stand', -41, 40],
  ['Mathoor Thotti Palam', -175, -163],
  ['Thiruparappu Falls', -235, -239],
  ['Pechiparai Dam', -146, -310],
  ['Marunthuvazh', 36, 130],
  ['Thuckalay', -178, -26],
  ['Beacon Hill', 26, -106],
].map(([name, x, z]) => ({ name, x, z }))
for (const i of [1, 2, 4, 5, 6, 10]) places.push(stops[i])
// Place labels follow the actual site, including gates, approaches and the
// full length of the aqueduct. A nearby village centre may be closer on the map.
export function placeAt(p) {
  const drop = landings.find((o, i) => i !== 11 && dist(o, p) < 3.05)
  if (drop) return drop.name
  const dx = (t) => Math.abs(p.x - t.x)
  const dz = (t) => p.z - t.z
  const { bridge, station, palace } = towns
  if (dx(bridge) <= 56 && Math.abs(dz(bridge)) <= 9) return 'Mathoor Thotti Palam'
  if (dist(p, stops[5]) < 3.05) return stops[5].name
  if (parvFloor(p.x, p.z) !== null) return 'Parvathipuram'
  if (dx(station) <= station.w && dz(station) >= -station.d && dz(station) <= 34) return 'Vadasery Bus Stand'
  if (
    (dx(palace) <= palace.w && Math.abs(dz(palace)) <= palace.d) ||
    (dx(palace) < 6 && dz(palace) >= 0 && dz(palace) <= 43)
  )
    return 'Padmanabhapuram Palace'
  if (dist(p, stops[1]) < 3.05) return stops[1].name
  if (flyoverFloor(p.x, p.z) !== null) return 'Marthandam'
  for (const t of hillStops) if (dist(p, t) < 12) return t.name
  const building = plot(p.x, p.z, 1)
  if (Math.abs(p.x + 308) < 6.92 && p.z > -143 && p.z < -121) return 'CSI District Church'
  if (Math.abs(p.x + 111) < 19 && p.z > 37 && p.z < 71) return 'St. Xavier’s College'
  if (Math.hypot(p.x + 19, p.z - 93) < 7.65) return 'Manimedai'
  if (busStops.some((t) => Math.hypot(p.x - t.x, p.z - t.z) < 5.9)) return 'Parvathipuram'
  if (building?.name && building.id !== 'store') return building.name
  const place = places.reduce((a, b) => (dist(a, p) < dist(b, p) ? a : b))
  return dist(p, place) < 54 ? place.name : 'Kanyakumari'
}

export const landings = [
  ['Cape Comorin', 'Sea bridge', 0, 303, Math.PI],
  ['Manimedai', 'Nagercoil • Clock tower', -19, 120.8, 0, 0.182],
  ['Vattakottai', 'Fort gates', 185, 232],
  ['Muppandal', 'Wind farm', 245, -116],
  ['Colachel', 'Harbour', -256, 65, Math.PI],
  ['Marthandam', 'Flyover junction', junction.x + 26, junction.z + 1.5, -Math.PI / 2, -0.078],
  ['Vadasery Bus Stand', 'Market road', -34, 69],
  ['Padmanabhapuram Palace', 'Royal courtyard', -146, -10, 0, 0.06],
  ['Mathoor Thotti Palam', 'River valley', -159, -125, 0, 0.102],
  ['Thiruparappu Falls', 'Cascades', -235, -207, 0, 0.018],
  ['Pechiparai Dam', 'Reservoir', -141, -288, 0, -0.09],
  ['Mathoor Walkway', 'On the bridge', -225, -164, Math.PI / 2, -0.09],
  ['St. Xavier’s College', 'Chunkankadai', -106, 31.7, -2.978, 0.178],
  ['CSI District Church', 'Marthandam', -308, -116.55, 0, 0.485],
  ['Parvathipuram', 'Flyover • Bus stops', -95.88, 51, 0.812, -0.017],
  ['Thuckalay', 'Bus stand', -180, -43, -Math.PI / 2, 0.022],
  ['Rajas Mall', 'Nagercoil', -25, 104, -1.703, 0.235],
  ['Nagaraja Temple', 'Nagercoil', 10, 97, 0, 0.219],
  ['Nagercoil Junction', 'Railway station', 18, 94, Math.PI, 0.31],
  ['St. Xavier’s Cathedral', 'Kottar', -24.5, 128, -Math.PI / 2, 0.417],
  ['Kalaivanar Maligai', 'Nagercoil', -4, 94, -3.08, 0.135],
  ['NMCC', 'Marthandam', -319, -136, -0.08, 0.172],
  ['Anand Cinemas', 'Marthandam', -332, -85, Math.PI, 0.045],
  ['New Bus Stand', 'Marthandam', -317, -69, Math.PI, 0.019],
].map(([name, detail, x, z, angle = 0, pitch = -0.082], index) => ({
  name,
  detail,
  x,
  z,
  angle,
  pitch,
  // Land on the selected forecourt. Automatic glide can overshoot short streets.
  glide: index < 12 ? 0.28 : 0,
}))

function natural(x, z) {
  if (z >= 330) {
    const depth = shore(x, z)
    // Smooth the approach to the jetty. The deck itself is drawn separately.
    if ((z > 343 && Math.abs(x) < 4 && z <= 398.5) || (Math.abs(x) < 26 && Math.abs(z - 395) < 4)) return 2.1
    if (z >= 352) return Math.min(2.1, depth * 0.8)
  }
  const edge = coast(x, z)
  if (edge < -4) return -2
  const h = sculpt(x, z)
  const beach = edge < 10 ? edge * 0.155 : mix(1.55, h, Math.min(1, (edge - 10) * 0.047))
  if (z > 330 && Math.abs(x) < 7)
    return mix(beach, 2.1, clamp((z - 330) / 11, 0, 1) * clamp((7 - Math.abs(x)) / 3, 0, 1))
  return beach
}
function raw(x, z) {
  const u = x - junction.x,
    v = z - junction.z
  if (Math.abs(u) <= span + 3 && ((Math.abs(u) <= 66 && Math.abs(v) < 19) || Math.abs(v - bend(u)) < 13))
    return junction.y
  // Preserve the flat footprint under hard-surfaced landmarks.
  if (Math.abs(x + 41) <= 23 && z > 25 && z < 75) return 5.5
  if (Math.abs(x + 175) >= 54 && Math.abs(x + 175) <= 59 && Math.abs(z + 163) <= 3.4) return 21
  let value = parvGround(x, z, roadSurface(x, z, natural(x, z)))
  const level = (distance, base, range) => {
    const f = clamp(distance / range, 0, 1)
    value = base + (value - base) * f * f * (3 - 2 * f)
  }
  if (Math.abs(x + 19) < 21 && Math.abs(z - 93) < 21) level(Math.hypot(x + 19, z - 93) - 13, 4.45, 7)
  if (x < -85 && x > -139 && z > 31 && z < 78) level(Math.max(Math.abs(x + 111) - 21, 39 - z, z - 71), 5.8, 7)
  return value
}
// Only nearby road segments affect traction or surface material.
const segments = new Map()
for (const path of roads)
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1],
      [x, z] = path[i],
      dx = x - a,
      dz = z - b
    const segment = { path, a, b, dx, dz, inv: 1 / (dx * dx + dz * dz) }
    for (let u = Math.floor((Math.min(a, x) - 12) / 32); u <= Math.floor((Math.max(a, x) + 12) / 32); u++)
      for (let v = Math.floor((Math.min(b, z) - 12) / 32); v <= Math.floor((Math.max(b, z) + 12) / 32); v++)
        bucket(segments, u, v, segment)
  }
export function roadDist(x, z, skip = null) {
  let min = 144
  const near = segments.get(Math.floor(x / 32) * 256 + Math.floor(z / 32))
  if (near)
    for (const { path, a, b, dx, dz, inv } of near) {
      if (path === skip) continue
      const t = clamp(((x - a) * dx + (z - b) * dz) * inv, 0, 1)
      min = Math.min(min, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2)
    }
  return Math.sqrt(min)
}
const layout = [
  [-13, 10, 10, 9],
  [13, 6, 11, 8],
  [-29, 4, 9, 8],
  [32, 0, 8, 11],
  [-12, -9, 11, 8],
  [16, -9, 12, 8],
  [-15, -32, 11, 9],
  [13, -32, 9, 9],
  [32, -34, 11, 10],
  [-34, -37, 9, 10],
  [-49, -5, 10, 9],
  [7, -54, 8, 7],
  [38, -92, 8, 7],
  [10, -105, 9, 8],
  [-44, -86, 9, 8],
  [-106, -12, 13, 10],
  [-78, -19, 9, 8],
  [-110, 19, 10, 9],
  [-78, 19, 8, 7],
  [72, -12, 9, 8],
  [107, -4, 10, 9],
  [62, 13, 8, 8],
  [65, 53, 10, 9],
  [49, 63, 9, 8],
  [-8, 82, 9, 8],
  [11, 84, 9, 8],
  [-6, 109, 11, 9],
  [17, 106, 10, 8],
  [-40, 105, 8, 9],
  [-58, 55, 9, 8],
  [-105, -54, 8, 8],
  [42, 28, 9, 7],
  [-54, 23, 10, 8],
]
// Street frontage, with clear entrances on each side of the promenade.
for (const [cx, cz] of [
  [0, 303],
  [0, 255],
  [-155, 216],
  [-24, 148],
  [-256, 65],
  [-199, -78],
  [-335, -127],
  [-349, -115],
  [-349, -93],
  [-277, -54],
  [-247, -67],
  [-254, 3],
  [-299, -53],
  [-200, -5],
  [-195, -118],
  [-247, -189],
  [-192, -236],
  [-86, -144],
  [-45, -147],
  [120, 37],
  [23, 206],
  [-97, 130],
  [-242, 55],
  [127, 131],
  [191, 89],
  [21, -165],
  [-26, -192],
  [-120, 98],
  [-11, 176],
  [-56, 211],
  [104, -205],
  [245, -141],
  [270, 26],
  [112, 240],
  [144, 108],
  [-245, 106],
  [198, -7],
]) {
  for (const dx of [-16, 16])
    for (const dz of [-22, 0, 22]) {
      const x = cx + dx,
        z = cz + dz
      if (
        shore(x, z) > 14 &&
        roadDist(x, z) > 8 &&
        !layout.some(([a, b]) => Math.abs(x - a) < 17 && Math.abs(z - b) < 17)
      )
        layout.push([x, z, dx > 0 ? 11 : 9, dz ? 9 : 11])
    }
}
// Roof silhouettes are shared by bullet collision, the camera and the renderer.
// Small coastal homes, working shops and concrete town blocks use one playable ground floor.
function building(x, z, i) {
  const town =
    (Math.abs(x) < 66 && Math.abs(z) < 64) ||
    Math.hypot(x + 178, z + 26) < 50 ||
    Math.hypot(x + 16, z - 146) < 42
  const coastTown = z > 218 || x < -286
  if (town) return i % 5 === 1 ? 'terrace' : 'shop'
  if (coastTown) return i % 3 === 1 ? 'tiled' : 'lodge'
  return i % 4 === 0 ? 'terrace' : 'tiled'
}
export const civicSites = buildSites(raw)
export const rooms = [...civicSites, ...marketRooms, ...royalRooms]
const clockBase = civicSites.find((o) => o.id === 'clock').y
const reservedLot = (x, z, pad = 0) =>
  projectArea(x, z) ||
  busStops.some((t) => Math.hypot(x - t.x, z - t.z) < 4.45 + pad) ||
  civicSites.some((o) => approach(o, x, z) < 1.45 + pad)
export const houses = layout
  .filter(([x, z, w, d]) => !reservedLot(x, z, Math.max(w, d) / 2))
  .filter(([x, z, w, d]) => !reserved(x, z, 9) && roadDist(x, z) >= Math.hypot(w, d) * 0.5 + 3.7)
  .map(([x, z, w, d], i) => ({
    x,
    z,
    w,
    d,
    y: raw(x, z),
    style: building(x, z, i),
    palette: i % 5,
    walls: [],
  }))
const zones = new Map(),
  cells = new Map(),
  grid = (v) => Math.floor(v / 8)
function bucket(map, i, j, object) {
  let key = i * 256 + j
  if (!map.has(key)) map.set(key, [])
  map.get(key).push(object)
}
for (let h of [...houses, ...rooms])
  for (let i = grid(h.x - h.w / 2 - 7); i <= grid(h.x + h.w / 2 + 7); i++)
    for (let j = grid(h.z - h.d / 2 - 7); j <= grid(h.z + h.d / 2 + 7); j++) bucket(zones, i, j, h)
function plot(x, z, pad) {
  return zones
    .get(grid(x) * 256 + grid(z))
    ?.find((o) => Math.abs(x - o.x) < o.w / 2 + pad && Math.abs(z - o.z) < o.d / 2 + pad)
}
export function inside(x, z, pad = 0.45) {
  const site = plot(x, z, pad)
  return site
}
export function height(x, z, feet = Infinity) {
  if (onDeck(x, z, feet)) return towns.bridge.y
  return (
    towerFloor(x, z, feet, clockBase) ??
    parvFloor(x, z, feet) ??
    flyoverFloor(x, z, feet) ??
    groundHeight(x, z)
  )
}
export function groundHeight(x, z) {
  if (Math.abs(x + 308) < 7.8 && z >= -143 && z < -121.2 && roadDist(x, z) > 4.3) {
    const f = clamp((-z - 121.2) / 7.3, 0, 1)
    return 6 + 1.52 * f
  }
  const o = plot(x, z, 1) || plot(x, z, 5)
  if (o && o.id === 'church' && roadDist(x, z) > 4.4)
    return mix(raw(x, z), o.y, clamp((4 - approach(o, x, z)) / 4, 0, 1))
  if (o && approach(o, x, z) < 0.51 && roadDist(x, z) > 3.2) return o.y
  if (!o || roadDist(x, z) < 3.2) return raw(x, z)
  let f = Math.max(Math.abs(x - o.x) - o.w / 2, Math.abs(z - o.z) - o.d / 2)
  return f <= 1 ? o.y : mix(raw(x, z), o.y, Math.min((5 - f) / 4, (roadDist(x, z) - 3.2) / 2.6))
}
export const solids = [],
  props = [],
  trees = [],
  supplies = []
function solid(x, z, w, d, lo, hi, deck = false) {
  let o = { deck, x, z, l: x - w / 2, r: x + w / 2, t: z - d / 2, b: z + d / 2, lo, hi }
  solids.push(o)
  for (let i = grid(o.l); i <= grid(o.r); i++)
    for (let j = grid(o.t); j <= grid(o.b); j++) bucket(cells, i, j, o)
}
// Keep barriers outside the usable lane, with breaks at road junctions.
export const hillEdges = []
for (const { path, points } of climbs) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    if (a.d < 6 || b.remaining < 6 || roadDist(a.x, a.z, path) < 8 || reserved(a.x, a.z, 3)) continue
    for (const k of [-1, 1]) {
      const outer = (p) => [p.x + p.nx * 4.35 * k, p.z + p.nz * 4.35 * k]
      const [x, z] = outer(a),
        [u, v] = outer(b),
        y = groundHeight(x, z),
        h = groundHeight(u, v)
      if (roadDist(x, z, path) < 5 || inside(x, z, 1.5)) continue
      const drop = y - groundHeight(x + a.nx * 6 * k, z + a.nz * 6 * k)
      const guard = drop > 1.35
      // Split diagonal rails so their box corners stay out of the lane.
      if (guard)
        for (const t of [0.25, 0.75])
          solid(
            x + (u - x) * t,
            z + (v - z) * t,
            Math.abs(x - u) * 0.5 + 0.12,
            Math.abs(z - v) * 0.5 + 0.12,
            Math.min(y, h),
            Math.max(y, h) + 0.81,
          )
      if (guard || i % 7 === 0)
        hillEdges.push({ x, z, y, u, v, h, k, guard, post: i % (guard ? 3 : 7) === 0, nx: a.nx, nz: a.nz })
    }
  }
}
// Landmark footprints block both movement and bullets.
buildColliders(solid)
solid(38, 395, 19, 14, -1, 20)
solid(-38, 395, 12, 12, -1, 43)
export const fort = []
for (const k of [-1, 1]) {
  fort.push([185 + k * 20, 196, 2.6, 44])
  for (const side of [-1, 1]) fort.push([185 + side * 11, 196 + k * 20, 16, 2.6])
}
for (const [x, z, w, d] of fort) solid(x, z, w, d, -2, height(x, z) + 4.6)
let index = 0
function region(l, t, r, b, fn) {
  let k = ++index
  for (let i = grid(l); i <= grid(r); i++)
    for (let j = grid(t); j <= grid(b); j++) {
      const list = cells.get(i * 256 + j)
      if (list)
        for (let o of list)
          if (o.check !== k) {
            o.check = k
            if (fn(o)) return true
          }
    }
  return false
}
export function blocked(x, z, r = 0.43, y = height(x, z)) {
  return (
    shore(x, z) < 0.75 ||
    deepWater(x, z) ||
    region(
      x - r,
      z - r,
      x + r,
      z + r,
      (o) =>
        o.hi > y + (o.deck ? 0.58 : 0.15) &&
        o.lo < y + 1.9 &&
        x + r > o.l &&
        x - r < o.r &&
        z + r > o.t &&
        z - r < o.b,
    )
  )
}
export function openPoint(x, z, r = 0.7, outdoor = false) {
  for (let i = 0; i < 800; i++) {
    const a = i * 2.4,
      s = Math.sqrt(i) * 0.75,
      X = x + cos(a) * s,
      Z = z + sin(a) * s
    if ((!outdoor || !inside(X, Z, 1.5)) && !blocked(X, Z, r)) return { x: X, z: Z }
  }
  return { x: 0, z: 0 }
}
export function stepActor(p, dx, dz) {
  if (!blocked(p.x + dx, p.z, 0.38, p.y)) p.x += dx
  if (!blocked(p.x, p.z + dz, 0.38, p.y)) p.z += dz
}
// Slab tests use world-space distances for cover, line of sight, weapons and camera.
export function trace(x, y, z, dx, dy, dz, max) {
  let near = max,
    fx = x + dx * max,
    fz = z + dz * max,
    ix = 1 / (dx || 1e-10),
    iy = 1 / (dy || 1e-10),
    iz = 1 / (dz || 1e-10)
  region(Math.min(x, fx), Math.min(z, fz), Math.max(x, fx), Math.max(z, fz), (o) => {
    let a = (o.l - x) * ix,
      b = (o.r - x) * ix,
      c = (o.t - z) * iz,
      d = (o.b - z) * iz
    let start = Math.max(0, Math.min(a, b), Math.min(c, d)),
      end = Math.min(near, Math.max(a, b), Math.max(c, d))
    if (start > end) return
    let e = (o.lo - y) * iy,
      f = (o.hi - y) * iy
    start = Math.max(start, Math.min(e, f))
    if (start <= Math.min(end, Math.max(e, f))) near = start
  })
  let inc = max < 6 ? 0.14 : 1.05
  for (let t = inc; t < near; t += inc) if (y + t * dy < groundHeight(x + t * dx, z + t * dz) + 0.08) return t
  return near
}
export function sees(a, b, eye = eyeHeight(a) - 0.03) {
  let dx = b.x - a.x,
    dy = b.y + centerHeight(b) - a.y - eye,
    dz = b.z - a.z,
    d = Math.hypot(dx, dy, dz) || 0.01
  return trace(a.x, a.y + eye, a.z, dx / d, dy / d, dz / d, d) >= d - 0.04
}
for (const o of rooms) registerRoom(o, solid)
parvSolids(solid)
// The fountain sits off the campus entrance lane. Walk around the basin.
solid(-111, 48, 4.05, 4.05, 5.55, 6.53)
solid(-111, 48, 0.82, 0.82, 6.53, 9.15)
for (let house of houses) {
  let { x, y, z, w, d } = house
  function wall(xx, zz, ww, dd, lo = -1, hi = 3.9) {
    house.walls.push([xx, zz, ww, dd, lo, hi])
    solid(xx, zz, ww, dd, y + lo, y + hi)
  }
  for (const k of [-1, 1]) {
    const a = (w - 2.8) / 2,
      b = (d - 2.9) / 2
    for (const s of [-1, 1]) {
      wall(x + (1.4 + a / 2) * s, z + (k * d) / 2, a, 0.28)
      wall(x + (k * w) / 2, z + (1.45 + b / 2) * s, 0.28, b)
    }
    wall(x, z + (k * d) / 2, 2.8, 0.28, 3.15)
    wall(x + (k * w) / 2, z, 0.28, 2.9, 2.5)
  }
  const top = house.style === 'shop' ? 7.85 : house.style === 'tiled' ? 5.6 : 4.73
  solid(x, z, w + 1, d + 1, y + 3.82, y + top)
}
solid(26, -106, 5.8, 5.8, 0, height(26, -106) + 26)
// Keep a full approach lane outside each doorway. A rock can be clear of
// the footprint and still block an entire entrance once the player has volume.
function coversEntrance(o, x, z, w, d) {
  const dx = Math.abs(x - o.x) - w / 2,
    dz = Math.abs(z - o.z) - d / 2
  return (dx < 1.56 && dz < o.d / 2 + 2.08) || (dz < 1.56 && dx < o.w / 2 + 2.08)
}
function prop(kind, x, z, w, d, h, c = 0) {
  if (
    reservedLot(x, z, Math.max(w, d) / 2) ||
    reserved(x, z, Math.max(w, d) / 2 + 1) ||
    shore(x, z) < 1 ||
    roadDist(x, z) < 3.5 + Math.hypot(w, d) * 0.5 ||
    houses.some((o) => coversEntrance(o, x, z, w, d)) ||
    [...houses, ...civicSites].some(
      (h) => Math.abs(x - h.x) < (w + h.w) / 2 && Math.abs(z - h.z) < (d + h.d) / 2,
    )
  )
    return
  let y = height(x, z)
  props.push({ kind, x, y, z, w, d, h, c })
  solid(x, z, w, d, y - 1.1, y + h)
}
for (let [x, z] of [
  [231, -174],
  [212, -183],
  [259, -197],
  [278, -122],
  [221, -110],
  [299, -145],
  [198, -156],
  [258, -99],
  [80, -53],
  [111, -39],
  [117, 21],
  [92, 57],
  [-57, -101],
  [-74, -88],
])
  prop('turbine', x, z, 1.8, 1.8, 23)
for (let [x, z] of [
  [122, 259],
  [110, 264],
  [111, 254],
  [-268, 55],
  [-267, 100],
  [-251, 97],
  [-246, 63],
  [-135, -6],
  [-127, -19],
  [-118, -21],
  [-94, 6],
  [-89, 15],
  [-84, -5],
  [-83, -9],
  [-69, 5],
  [44, -37],
  [51, -43],
  [59, -33],
  [28, 21],
  [-65, 31],
])
  prop('container', x, z, 8.4, 3.45, 3.15, pick([0, 1, 2, 3]))
for (let [x, z, w, d] of [
  [-6, 24, 4, 0.6],
  [10, 20, 6, 0.6],
  [23, 11, 0.6, 6],
  [-24, -4, 0.6, 8],
  [-6, -25, 5, 0.55],
  [8, -15, 6, 0.55],
  [-35, 16, 7, 0.55],
  [9, -43, 0.55, 5],
  [-18, 75, 5, 0.6],
  [48, -12, 6, 0.5],
])
  prop('wall', x, z, w, d, 1.2)
for (let i = 0; i < 174; i++) {
  let h = pick(houses),
    x = h.x + pick([-1, 1]) * (h.w / 2 + range(2, 6)),
    z = h.z + range(-7, 7)
  if (
    !landings.some((t) => Math.hypot(x - t.x, z - t.z) < 9) &&
    !reservedLot(x, z, 1) &&
    !blocked(x, z, 1.5) &&
    roadDist(x, z) > 4.4 &&
    !reserved(x, z, 1.5)
  )
    prop('crate', x, z, 1.75, 1.75, 1.52)
}
for (let i = 0; i < 608; i++) {
  let x = range(-380, 380),
    z = range(-350, 346),
    w = range(2.4, 5.6)
  if (
    landings.some((t) => Math.hypot(x - t.x, z - t.z) < 9) ||
    reserved(x, z, w) ||
    roadDist(x, z) < w * 0.6 + 3 ||
    reservedLot(x, z) ||
    blocked(x, z, w * 0.62) ||
    inside(x, z, 2)
  )
    continue
  prop('rock', x, z, w, w * 0.81, w * range(0.36, 0.68), pick([0, 1, 2]))
}
for (const x of [-8, 8])
  for (let z = 278; z <= 341; z += 12) {
    if (roadDist(x, z) < 3.4) continue
    trees.push({ x, z, y: height(x, z), palm: true, h: 8 + rand() * 2, a: rand() * TAU })
    solid(x, z, 0.68, 0.68, -2, height(x, z) + 4.2)
  }
for (let i = 0; i < 2950; i++) {
  let x = range(-390, 390),
    z = range(-352, 344)
  if (
    shore(x, z) < 2 ||
    reserved(x, z, 1.6) ||
    inside(x, z, 2.5) ||
    roadDist(x, z) < 5.65 ||
    reservedLot(x, z) ||
    blocked(x, z, 1.9) ||
    landings.some((t) => Math.hypot(t.x - x, t.z - z) < 8) ||
    Math.hypot(x + 8, z - 44) < 9
  )
    continue
  let palm = coast(x, z) < 34 || rand() > (z < -190 ? 0.73 : 0.38)
  trees.push({ x, z, y: height(x, z), palm, h: palm ? range(5.5, 10) : range(4, 7), a: range(0, TAU) })
  solid(x, z, 0.68, 0.68, -2, height(x, z) + 4.2)
}
// Irregular groves frame the gorge and the cascades. Keep the river and sight lines clear.
const grove = randomStream(372)
function plant(x, z, palm, scale) {
  if (
    reservedLot(x, z) ||
    blocked(x, z, 0.9) ||
    deepWater(x, z) ||
    inside(x, z, 2) ||
    roadDist(x, z) < 5.25 ||
    landings.some((t) => Math.hypot(t.x - x, t.z - z) < 8)
  )
    return
  const y = groundHeight(x, z)
  trees.push({ x, z, y, palm, h: scale + grove() * 3, a: grove() * TAU })
  solid(x, z, 0.68, 0.68, y - 2, y + scale * 0.8)
}
for (let i = 0; i < 230; i++) {
  const side = i % 2 ? 1 : -1
  if (i < 65) plant(-235 + side * (23 + grove() * 12), -260 + grove() * 42, grove() > 0.33, 7)
  else if (i < 95) plant(-263 + grove() * 56, -246 - grove() * 8, grove() > 0.58, 8)
  else if (i < 153) plant(-175 + side * (12 + grove() * 29), -171 - grove() * 19, grove() > 0.36, 9)
  else if (i < 182) plant(-175 + side * (28 + grove() * 13), -156 + grove() * 27, true, 8)
  else plant(-146 + side * (31 + grove() * 21), -317 - grove() * 42, false, 7)
}
// Coconut palms along the rear yards and the service-road corners.
for (const k of [-1, 1]) {
  for (const [x, z] of [
    [22.6, 19.5],
    [25, 24],
    [30, 26],
    [48, 27],
    [55, 26],
    [62, 20],
    [24, 35],
    [26, 48],
    [20, 57],
    [4, -25],
    [30, -25],
    [47, -27],
    [60, -24],
  ])
    plant(junction.x + k * x, junction.z + z, true, 9.2)
}
for (const k of [-1, 1]) {
  for (const dz of [21, 29, 35]) plant(-146 + 12 * k, -48 + dz, true, 9)
  for (const dz of [5, 12]) plant(-41 + 21 * k, 40 + dz, true, 7)
}
// Fill the far side of the town with layered palm crowns.
for (let i = 0; i < 83; i++) {
  const x = -376 + grove() * 107,
    z = -149 + grove() * 87
  if (!reserved(x, z, 1.8)) plant(x, z, grove() > 0.27, 8 + grove() * 5)
}
// Keep the lake's banks forested without planting any trees in its water.
for (let i = 0; i < 155; i++) {
  const x = -146 + (grove() - 0.5) * 129,
    z = -317 - grove() * 79
  if (!deepWater(x, z) && groundHeight(x, z) > 15.9) plant(x, z, grove() < 0.12, 5)
}
// Dense tree cover behind the junction rather than trunks through the overpass.
for (let i = 0; i < 55; i++) {
  const u = (i % 2 ? 1 : -1) * (23 + grove() * 37)
  plant(junction.x + u, junction.z + 25 + grove() * 21, grove() < 0.64, 7)
}
for (const { x, z, angle, glide } of landings) {
  const ahead = glide ? 6 : 2.23
  supplies.push({
    x: x + 1.5 * cos(angle) + sin(angle) * ahead,
    z: z - cos(angle) * ahead + sin(angle) * 0.85,
    kind: 'gun',
    starter: true,
  })
}
for (const [x, z] of [
  [junction.x - 14, junction.z + 1],
  [-41, 36],
  [-146, -48],
  [-175, -164],
  [-235, -229],
  [-140, -308],
  [0, 395],
  [38, 383],
  [-38, 406],
  [185, 196],
  [112, 244],
  [245, -175],
  [-256, 82],
  [-155, 229],
]) {
  supplies.push({ ...openPoint(x, z), kind: 'gun', rare: true })
}
for (const { x, z, w, d, angle } of civicSites) {
  const dx = Math.round(Math.sin(angle)),
    dz = Math.round(Math.cos(angle))
  supplies.push({ ...openPoint(x + dx * (w / 2 + 2), z + dz * (d / 2 + 2)), kind: 'gun' })
  supplies.push({
    ...openPoint(x + dx * (w / 2 + 2) + dz * 1.8, z + dz * (d / 2 + 2) + dx * 1.8),
    kind: pick(['vest', 'kit', 'ammo', 'upgrade']),
  })
}
supplies.push({ x: -20.68, z: 94.9, kind: 'gun', rare: true, level: foyerHeight })
for (const o of rooms) {
  const pt = o.world(o.id === 'clock' ? -1.06 : 0, o.id === 'clock' ? 0.67 : 0)
  supplies.push({ ...pt, kind: 'gun', rare: o.id === 'sxcce' || o.id === 'church' })
  const extra = o.world(-0.88, Math.max(0.38, o.depth / 2 - 1.25))
  if (!blocked(extra.x, extra.z)) supplies.push({ ...extra, kind: 'vest' })
}
for (let h of houses) supplies.push({ x: h.x, z: h.z + 2, kind: 'gun' })
for (let h of houses) supplies.push({ x: h.x, z: h.z, kind: pick(['vest', 'kit', 'ammo', 'upgrade']) })
for (let i = 0; i < 275; i++) {
  let x = range(-352, 338),
    z = range(-352, 338)
  if (!reserved(x, z, 1) && shore(x, z) > 4 && !blocked(x, z, 0.8) && !inside(x, z))
    supplies.push({ x, z, kind: pick(['ammo', 'vest', 'kit', 'upgrade']) })
}
supplies.push(
  { x: -8, z: 39, kind: 'vest' },
  { x: -4, z: 33, kind: 'upgrade' },
  { x: 0, z: 15, kind: 'ammo' },
)
// Street cover is placed after the seeded world, preserving the loot sequence.
// Each entry is [x, z, width, depth, height, model, paint index].
export const streetCover = [
  [-11, 313, 4.1, 2.24, 2.93, 'kiosk', 0],
  [9, 317, 4.38, 1.95, 2.05, 'truck', 1],
  [-14, 38, 4.38, 1.95, 2.05, 'truck', 2],
  [4, 42, 4.1, 2.24, 2.93, 'kiosk', 1],
  [-14, 26, 4.1, 2.24, 2.93, 'kiosk', 3],
  [6, 26, 3.02, 1.4, 1.96, 'taxi', 0],
  [195, 222, 4.1, 2.24, 2.93, 'kiosk', 2],
  [179, 206, 4.38, 1.95, 2.05, 'truck', 0],
  [236, -126, 4.38, 1.95, 2.05, 'truck', 3],
  [255, -130, 4.1, 2.24, 2.93, 'kiosk', 1],
  [-267, 77, 4.1, 2.24, 2.93, 'kiosk', 4],
  [-244, 85, 4.38, 1.95, 2.05, 'truck', 1],
  [-152, -28, 3.02, 1.4, 1.96, 'taxi', 0],
  [-130, -27, 4.1, 2.24, 2.93, 'kiosk', 2],
  [93, 229, 4.38, 1.95, 2.05, 'truck', 2],
  [119, 231, 4.1, 2.24, 2.93, 'kiosk', 4],
  [-148, 211, 4.1, 2.24, 2.93, 'kiosk', 0],
  [-143, 208, 4.38, 1.95, 2.05, 'truck', 1],
  [-24, 136, 3.02, 1.4, 1.96, 'taxi', 0],
  [-9, 134, 4.1, 2.24, 2.93, 'kiosk', 1],
  [89, -238, 4.38, 1.95, 2.05, 'truck', 3],
  [-213, -76, 4.1, 2.24, 2.93, 'kiosk', 3],
  [-201, -92, 3.02, 1.4, 1.96, 'taxi', 0],
].map(([x, z, w, d, h, model, paint]) => ({ x, z, w, d, h, y: groundHeight(x, z), model, paint }))
for (const o of streetCover) solid(o.x, o.z, o.w, o.d, o.y - 0.55, o.y + o.h)
// A short local breadth-first route lets bots take doors and paths around obstacles.
export function route(p, goal) {
  const n = 33,
    c = 16,
    k = c * n + c,
    step = 1.12,
    seen = new Int16Array(n * n),
    queue = [k]
  const point = (i) => ({ x: p.x + ((i % n) - c) * step, z: p.z + (Math.floor(i / n) - c) * step })
  seen[k] = -1
  let best = k,
    score = dist(p, goal)
  for (let j = 0; j < queue.length && score > 1; j++) {
    let i = queue[j],
      a = i % n,
      b = Math.floor(i / n)
    if (!a || !b || a === n - 1 || b === n - 1) continue
    for (const t of [i - 1, i + 1, i - n, i + n]) {
      if (seen[t]) continue
      let q = point(t),
        prev = point(i)
      if (blocked(q.x, q.z) || blocked((q.x + prev.x) / 2, (q.z + prev.z) / 2)) continue
      seen[t] = i
      queue.push(t)
      const d = dist(q, goal)
      if (d < score) {
        score = d
        best = t
      }
    }
  }
  const path = []
  for (let i = best; i !== k; i = seen[i]) path.push(point(i))
  return path.reverse().slice(0, 12)
}
