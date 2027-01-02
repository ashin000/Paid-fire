import { junction, flyoverVolumes, spur, span, bend } from './interchange.js'
import { relief } from './relief.js'
// Local site coordinates stay shared by the world mesh, navigation and collisions.
export const towns = {
  market: junction,
  station: { x: -41, z: 40, y: 5.5, w: 23, d: 19 },
  palace: { x: -146, z: -48, y: 6, w: 28, d: 25 },
  bridge: { x: -175, z: -163, y: 21, w: 62, d: 34 },
  falls: { x: -235, z: -239, y: 6, w: 34, d: 29 },
  dam: { x: -146, z: -310, y: 16, w: 51, d: 25 },
}
// Coordinates relative to the landmark origin. Rendering and collision use
// the same parked vehicles and utility supports.
export const taxiRanks = {
  station: [
    [4, 19.6],
    [-12, 13.5],
  ],
  market: [
    [-36, -9.3],
    [9.5, 34],
    [-6.5, 11.8],
    [31, 9.27],
    [36.6, 9.43],
    [-40, -9.83],
    [-15, -10.15],
  ],
}
export const linePosts = [-25.6, -7, 14.7, 18.1]
export const bays = [-17, -12, -7, 7, 12, 17]
export const arches = Array.from({ length: 28 }, (_, i) => (i - 13.5) * 4)
export const wings = [
  [-17, 1, 13, 16, 5],
  [17, 1, 13, 16, 5],
  [-17, -13, 16, 10, 5.8],
  [17, -13, 16, 10, 5.8],
  [0, -13, 14, 12, 9.5],
]
export const lake = [
  [-38, 0],
  [-44, -9],
  [-34, -12],
  [-44, -29],
  [-29, -38],
  [-28, -51],
  [-19, -37],
  [-9, -41],
  [-3, -68],
  [7, -61],
  [3, -43],
  [19, -51],
  [23, -40],
  [11, -28],
  [31, -32],
  [46, -43],
  [44, -27],
  [35, -14],
  [38, 0],
]
export const coastLine = [
  [-432, -70],
  [-388, -33],
  [-353, 5],
  [-340, 31],
  [-320, 60],
  [-295, 70],
  [-274, 111],
  [-239, 129],
  [-201, 181],
  [-175, 203],
  [-164, 232],
  [-140, 255],
  [-80, 294],
  [-57, 325],
  [-23, 343],
  [0, 352],
  [31, 340],
  [63, 302],
  [115, 281],
  [134, 272],
  [185, 249],
  [212, 224],
  [252, 206],
  [296, 166],
  [336, 156],
  [390, 104],
  [432, 82],
]
const border = [
  [-432, 0],
  [-391, -95],
  [-372, -145],
  [-342, -154],
  [-345, -200],
  [-299, -260],
  [-276, -288],
  [-241, -347],
  [-218, -365],
  [-197, -421],
  [-146, -405],
  [-58, -381],
  [-14, -393],
  [26, -351],
  [63, -322],
  [109, -286],
  [132, -247],
  [193, -244],
  [233, -222],
  [279, -192],
  [315, -136],
  [337, -78],
  [374, -31],
  [342, 21],
  [374, 74],
  [432, 88],
]
// Sampled once per metre. The coastal shader uses the same shore profile.
function profile(knots) {
  const table = new Float32Array(865)
  for (let i = 1; i < knots.length; i++) {
    const [a, b] = knots[i - 1],
      [c, d] = knots[i]
    for (let x = a; x <= c; x++) table[x + 432] = b + ((d - b) * (x - a)) / (c - a)
  }
  return (x) => {
    const u = Math.min(863.999, Math.max(0, x + 432)),
      i = Math.floor(u)
    return table[i] + (u - i) * (table[i + 1] - table[i])
  }
}
const north = profile(border),
  south = profile(coastLine)
export const frontier = (x, z) => Math.min(418 - Math.abs(x), z - north(x))
export const coast = (x, z) =>
  south(x) - z + 2.2 * Math.sin(x * 0.087) * Math.cos(z * 0.093) + 1.6 * Math.sin(0.21 * x)
export const riverX = (z) => 3.6 * Math.sin(z * 0.1)
const smooth = (n) => {
  const t = Math.min(1, Math.max(0, n))
  return t * t * (3 - 2 * t)
}
function reservoir(x, z) {
  if (z > 0 || z < -68 || Math.abs(x) > 46) return false
  let inside = false
  for (let i = 0, j = lake.length - 1; i < lake.length; j = i++) {
    const [a, b] = lake[i],
      [c, d] = lake[j]
    if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) inside = !inside
  }
  return inside
}
export function deepWater(x, z) {
  const d = towns.dam
  return reservoir(x - d.x, z - d.z + 1)
}
const fields = Object.values(towns)
export function reserved(x, z, pad = 0) {
  if (
    Math.abs(x - towns.station.x) < towns.station.w + pad &&
    z >= towns.station.z &&
    z < towns.station.z + 34 + pad
  )
    return true
  const u = x - junction.x,
    v = z - junction.z
  if (Math.abs(u) < span + pad && Math.abs(v - bend(u)) < 5.6 + pad) return true
  if (
    v >= 0 &&
    ((Math.abs(u) < 23 + pad && v <= 60 + pad) || (Math.abs(u) < 11 + pad && v <= spur + 4 + pad))
  )
    return true
  for (const t of fields) if (Math.abs(x - t.x) < t.w + pad && Math.abs(z - t.z) < t.d + pad) return true
  return z < -333 && x > -196 - pad && x < -96 + pad && z > -385 - pad
}
export function sculpt(x, z) {
  let h =
    3.1 + relief(x, z) + 0.58 * Math.sin(x * 0.083) * Math.cos(z * 0.12) + 0.28 * Math.sin((x + z) * 0.145)
  // Keep the beacon ridge and coastal hill as distinctive local silhouettes.
  if (z > 65 && z < 218 && Math.abs(x - 39) < 78) h += 17 * Math.exp(-((x - 39) ** 2 + (z - 142) ** 2) / 1156)
  if (z < -35 && z > -180 && Math.abs(x - 26) < 73) h += 9 * Math.exp(-((x - 26) ** 2 + (z + 107) ** 2) / 961)
  // Grade the central Versus lane so both spawns have a clear line through the windows.
  h += (5.9 - h) * smooth((32 - Math.max(Math.abs(x), Math.abs(z + 53) * 2)) / 12)
  for (const t of fields) {
    const u = x - t.x,
      v = z - t.z
    if (t === towns.dam && v < 0 && v >= -104 && Math.abs(u) < 82) {
      const bank = Math.max(0, Math.abs(u) - 44, -v - 67)
      h +=
        smooth(1 - bank / 36) *
        (16 + Math.sin(u * 0.25) * 0.73 + Math.sin(v * 0.2) * 0.83 + Math.max(0, h - 15) * 0.12 - h)
      if (reservoir(u, v)) return 13.5
    }
    let edge = Math.max(Math.abs(u) - t.w, Math.abs(v) - (t === towns.station && v > 0 ? 34 : t.d))
    if (t === junction) {
      // Blend the ends of the extended carriageways into the surrounding terrain.
      edge = Math.min(edge, Math.max(Math.abs(u) - span - 3, Math.abs(v - bend(u)) - 13))
      if (v >= 0) edge = Math.min(edge, Math.max(Math.abs(u) - 23, v - (spur + 5)))
    }
    // The aqueduct is north of the highway. Keep the northern approach at valley height.
    if (t === junction && v < -23) edge = Math.max(edge, -v - 23)
    if (edge >= 16) continue
    let floor = t.y
    if (t === towns.bridge) {
      const creek = smooth((7 - Math.abs(u - riverX(v))) / 3) * smooth((35 - Math.abs(v)) / 9)
      floor = 4.5 + 16.5 * smooth((Math.abs(u) - 33) / 21) - 1.3 * creek
    }
    if (t === towns.falls) {
      const width = 23 - 0.14 * Math.abs(u)
      floor += 10.2 * smooth((3 - v) / 6) * smooth((31 - Math.abs(u)) / 9)
      floor -= 1.1 * smooth((width - Math.abs(u)) / 4) * smooth((v - 1) / 2) * smooth((15 - v) / 3)
    }
    if (t === towns.dam && v < 0) continue
    if (t === towns.dam)
      floor -= 9 * smooth((v - 1) / 12) * smooth((48 - Math.abs(u)) / 14) * smooth((Math.abs(u - 6) - 4) / 5)
    h += smooth(1 - edge / 16) * (floor - h)
  }
  const u = x - junction.x,
    v = z - junction.z
  if ((Math.abs(u) <= span + 3 && Math.abs(v) < 19) || (Math.abs(u) < 21 && v >= 0 && v <= spur + 2))
    return junction.y
  return h
}
// Feet above the deck land on the pedestrian walkway. Lower actors pass underneath.
export function onDeck(x, z, feet) {
  const t = towns.bridge
  return Math.abs(x - t.x) <= 56 && Math.abs(z - t.z) <= 2.55 && feet >= t.y - 0.65
}
export function buildColliders(add) {
  const { station, palace, bridge, falls, dam } = towns
  function local(t, u, v, w, d, low, high) {
    add(t.x + u, t.z + v, w, d, t.y + low, t.y + high)
  }
  for (const k of [-1, 1]) {
    for (let x = 4; x <= 20; x += 4) local(station, k * x, -7.2, 0.3, 0.3, -1, 3.9)
    for (let u = 2; u <= 18; u += 4) local(palace, k * u, 14, 0.3, 0.3, -1, 3.55)
    local(palace, k * 12, 16, 18, 1, -1, 3.6)
    local(palace, k * 22, 12, 1, 8, -1, 3.6)
  }
  flyoverVolumes(add)
  for (const [site, ranks] of Object.entries(taxiRanks))
    for (const [u, v] of ranks) local(towns[site], u, v, 3.01, 1.4, -0.1, 1.96)
  local(station, 10, 8.6, 15.2, 6.8, -1, 4.6)
  local(station, 12, 13.45, 5.3, 1.52, -0.1, 1.26)
  for (const u of linePosts) local(station, u, 14.75, 0.24, 0.24, -1, 9)
  local(station, 16.4, 14.85, 3.1, 0.18, -1, 2.52)
  local(station, 16.4, 14.75, 3.55, 0.91, 2.84, 4.68)
  for (const u of bays) local(station, u, -2, 2.7, 10.4, -1, 3.3)
  local(station, 0, -14, 43, 6, -1, 5.5)
  local(station, 0, -7.2, 0.3, 0.3, -1, 3.9)
  local(station, 0, -9, 43, 5, 3.85, 4.25)
  local(palace, 0, 14, 11, 6, 3.48, 8)
  local(bridge, 0, 0, 112, 5.1, -1.1, 0)
  for (const z of [-2.4, 1.1, 2.4]) local(bridge, 0, z, 112, 0.18, 0, 1.1)
  for (const x of arches) local(bridge, x, 0, 1.05, 2.4, -18, -1)
  local(falls, 0, -0.1, 47, 6, -1, 10.7)
  for (const k of [-1, 1]) local(dam, k * 25, 0, 24, 0.4, 0, 0.92)
  local(dam, 0, 0, 25, 0.4, 0, 0.92)
  for (const k of [-1, 1]) local(dam, 6 + k * 4.37, 12, 0.2, 20, 0, 0.94)
  for (const u of [-36, -18, 0, 18, 36]) local(dam, u, 0, 1, 1, 0, 3.6)
}
