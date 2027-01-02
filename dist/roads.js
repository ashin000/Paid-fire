import { west, east, atParv } from './parv.js'
import { junction, bend, span, spur, axis, split, stopOffset } from './interchange.js'

// Survey-inspired order in a compressed, north-up play space. Named coordinates
// also anchor the in-game itinerary. Never request online tiles during a match.

const highway = []
for (let u = -span; u <= span; u += 2) highway.push([junction.x + u, junction.z + bend(u)])
export const stops = [
  ['Marthandam', junction.x, junction.z],
  ['Swamiyarmadam', junction.x + stopOffset, junction.z + bend(stopOffset)],
  ['Azhagiyamandapam', -191, -89],
  ['Thuckalay', -178, -26],
  ['Villukuri', -123, -8],
  ['Chunkankadai', -101, 24],
  ['Parvathipuram', -76, 42],
  ['Vadasery Bus Stand', -41, 63],
  ['Nagercoil', -27.6, 93],
  ['Suchindram', -16, 146],
  ['Kottaram', 0, 253],
  ['Kanniyakumari', 0, 319],
].map(([name, x, z]) => ({ name, x, z }))
const points = stops.map(({ x, z }) => [x, z])
highway.splice(
  highway.findIndex(([x]) => x > points[1][0]),
  0,
  points[1],
)
const toe = (l) => {
  const { x, z } = atParv(l, 0)
  return [x, z]
}
const westRamp = toe(west),
  eastRamp = toe(east),
  approach = toe(west - 5)
const depotTurn = [-56.5, 61]

// Clip tight corners with tangent quadratic sections. At split points retain
// exact junctions so that both the road mask and map stay connected.
// Mountain waypoints carry a third coordinate, the designed road elevation.
// Round both the alignment and height together using tangent quadratics.
export function mountain(path) {
  return path[0].length === 3
}
function smooth(path, lock = []) {
  const line = [path[0]]
  for (let i = 1; i < path.length - 1; i++) {
    const [x, z] = path[i]
    if (lock.includes(path[i])) {
      line.push(path[i])
      continue
    }
    const [a, b] = path[i - 1],
      [c, d] = path[i + 1]
    const limit = mountain(path) ? 0.46 : 0.32
    const r = Math.min(
      mountain(path) ? 23 : 7,
      limit * Math.hypot(x - a, z - b),
      limit * Math.hypot(x - c, z - d),
    )
    if (r < 1) {
      line.push(path[i])
      continue
    }
    const l = r / Math.hypot(x - a, z - b),
      h = r / Math.hypot(x - c, z - d)
    const cuts = mountain(path) ? Math.max(6, Math.ceil(r * 0.78)) : 5
    for (let n = 0; n <= cuts; n++) {
      const t = n / cuts,
        m = (1 - t) ** 2 * l,
        p = t * t * h
      line.push(path[i].map((y, j) => y + (path[i - 1][j] - y) * m + (path[i + 1][j] - y) * p))
    }
  }
  line.push(path.at(-1))
  return line
}
// The four roads reach the kerb of Tower Junction. Their centre lines
// follow the roundabout instead of cutting through the clock chamber.
const circle = Array.from({ length: 33 }, (_, i) => {
  const a = (Math.PI * i) / 16
  return i === 8 ? points[8] : [-19 - 8.6 * Math.sin(a), 93 - 8.6 * Math.cos(a)]
})
export const trunk = smooth(
  [
    ...highway,
    [-199, -100],
    points[2],
    [-192, -75],
    [-183, -59],
    [-181, -37],
    points[3],
    [-157, -20],
    [-146, -20],
    [-137, -16],
    points[4],
    [-115, 2],
    approach,
    westRamp,
    points[5],
    [-89, 32.64],
    points[6],
    eastRamp,
    depotTurn,
    points[7],
    [-26, 63],
    [-18, 64],
    [-13, 71],
    ...circle.slice(0, 17),
    [-20, 111],
    [-16, 124],
    points[9],
    [-11, 161],
    [-12, 188],
    [-5, 217],
    [0, 234],
    points[10],
    [0, 271],
    [0, 293],
    points[11],
    [0, 351],
  ],
  [...points, approach, westRamp, eastRamp, highway[0], highway.at(-1)],
)
export const marketArm = Array.from({ length: 12 }, (_, i) => {
  const v = split + 1.5 + ((spur - split - 1.5) * i) / 11
  return [junction.x + axis(v), junction.z + v]
})
export const roads = [
  trunk,
  smooth([
    ...marketArm,
    [-286, -40],
    [-300, -19],
    [-291, 8],
    [-268, 29],
    [-260, 50],
    [-256, 82],
    [-258, 105],
  ]),
  smooth([
    [-256, 82],
    [-224, 108],
    [-208, 141],
    [-174, 179],
    [-155, 224],
    [-118, 235],
    [-69, 256],
    [0, 293],
  ]),
  smooth([[-155, 224], [-155, 205], [-125, 186], [-84, 171], [-47, 157], points[9]]),
  smooth([
    [-69, 256],
    [-39, 229],
    [-12, 188],
  ]),
  smooth([
    [0, 293],
    [19, 292],
    [73, 264],
    [111, 242],
    [164, 229],
    [185, 225],
    [185, 165],
    [145, 127],
    [83, 53],
  ]),
  smooth([
    [63, 79, 5],
    [55, 110, 8],
    [53, 145, 12],
    [55, 167, 11],
    [82, 200, 6],
    [112, 244, 3.8],
  ]),
  smooth([
    [136, -5, 9],
    [198, 62, 6],
    [270, 12, 5.5],
    [245, -149, 9],
    [245, -175, 10],
    [208, -196, 13],
    [173, -210, 17],
    [150, -231, 21],
    [126, -242, 26],
    [104, -229, 30],
    [104, -212, 33],
    [85, -197, 30],
    [60, -192, 26],
    [48, -178, 23],
    [68, -163, 19],
    [56, -142, 15],
    [26, -118, 12],
  ]),
  smooth([[-256, 82], [-227, 61], [-211, 18], [-189, -2], points[3]]),
  smooth([
    highway.at(-1),
    [-205.5, -95],
    [-225, -67],
    [-224, -32],
    [-211, 18],
    [-161, 32],
    [-127, 33],
    [-113, 26],
    [-116, 18],
    approach,
  ]),
  [
    [-146, -20],
    [-146, -30],
  ],
  [
    [-41, 63],
    [-41, 38],
  ],
  // The two bridge abutments are 21 m above datum. The western approach
  // winds uphill before it joins the deck. The falls are down in the valley.
  smooth([
    [-276, -118, 6],
    [-276, -136, 6],
    [-302, -149, 11],
    [-304, -168, 14.3],
    [-277, -177, 18],
    [-250, -163, 21],
    [-240, -163, 21],
    [-231, -163, 21],
  ]),
  smooth([
    [-119, -163, 21],
    [-108, -163, 21],
    [-103, -144, 20],
    [-109, -87, 14],
    [-118, -48, 8],
    [-116, 1, 6],
  ]),
  smooth([
    [-246, -163, 21],
    [-241, -180, 18.2],
    [-263, -195, 13],
    [-258, -209, 10.4],
    [-235, -211, 6.6],
    [-235, -220, 6],
  ]),
  smooth([
    [-235, -211, 6.6],
    [-191, -214, 7],
    [-180, -270, 11],
    [-140, -282, 15.5],
    [-140, -303, 16],
  ]),
  smooth([
    [-277, -175, 18],
    [-282, -216, 12],
    [-274, -256, 10],
    [-242, -279, 11],
    [-180, -270, 11],
  ]),
  // Ridge road. Follow the contours, leaving a cut bank above the road
  // and a clear view down the valley on the other side of each bend.
  smooth([
    [-180, -270, 11],
    [-142, -251, 10],
    [-104, -263, 14],
    [-75, -238, 12],
    [-42, -243, 15],
    [-10, -261, 20],
    [14, -250, 24],
    [3, -225, 27],
    [28, -214, 30],
    [58, -235, 33],
    [81, -217, 34],
    [104, -212, 33],
  ]),
  smooth([
    [-109, -87, 14],
    [-84, -99, 14],
    [-53, -111, 9],
    [-25, -116, 8],
    [26, -118, 12],
    [85, -127, 9],
    [111, -141, 12],
    [134, -126, 16],
    [169, -136, 15],
    [196, -142, 11],
    [245, -148, 9],
  ]),
  smooth([
    [270, 12],
    [290, 98],
    [215, 145],
    [185, 165],
  ]),
  smooth([
    [-18, 64, 5.5],
    [-8, 52, 5],
    [-8, 43, 5],
    [0, 23, 5],
    [0, -46, 5.9],
    [-2, -57, 5.9],
    [14, -70, 8],
    [18, -88, 10],
    [16, -107, 12],
    [26, -118, 12],
  ]),
  smooth([
    [-116, 1, 6],
    [-103, 1, 6],
    [-91, 1, 7],
    [-73, -3, 9],
    [-57, -13, 7],
    [-41, -20, 5.5],
    [48, -20, 5.5],
    [66, -27, 6],
    [105, -27, 6],
    [136, -5, 9],
  ]),
  smooth([
    depotTurn,
    [-40, 89],
    points[8],
    ...circle.slice(9, 25),
    [30, 95],
    [63, 79],
    [83, 53],
    [84, 21],
    [91, -27],
  ]),
  smooth([
    [-91, 1, 7],
    [-93, -29, 9],
    [-79, -48, 12],
    [-61, -57, 10],
    [-32, -60, 6],
    [14, -70, 8],
    [42, -83, 12],
    [66, -61, 10],
    [90, -27, 6],
  ]),
  circle,
  smooth([
    [-113, 26],
    [-108, 27],
    [-107, 36],
    [-111, 44],
  ]),
  [[-374, -127], [-367, -124], highway[0]],
]

// Resample by arc length. The same normals define paint, crash barriers,
// camera stops and the width checked by the movement tests.
export function stations(path) {
  const distances = [0]
  let total = 0
  for (let i = 1; i < path.length; i++) {
    total += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])
    distances.push(total)
  }
  let at = 1
  const steps = Math.ceil(total / 1.3),
    points = []
  for (let n = 0; n <= steps; n++) {
    const d = total * (n / steps)
    while (at < path.length - 1 && distances[at] < d) at++
    const t = (d - distances[at - 1]) / (distances[at] - distances[at - 1])
    const [x, z] = path[at].map((f, j) => f * t + path[at - 1][j] * (1 - t))
    points.push({ x, z, d, remaining: total - d })
  }
  for (const [i, p] of points.entries()) {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(steps, i + 1)]
    const r = Math.hypot(b.x - a.x, b.z - a.z)
    p.nx = (a.z - b.z) / r
    p.nz = (b.x - a.x) / r
  }
  return points
}
export const climbs = roads.filter(mountain).map((path) => ({ path, points: stations(path) }))
export const hillStops = [
  ['Western Ghats', -10, -261, 7],
  ['Ridge bends', 104, -212, 1],
  ['Pechiparai approach', -178, -268, 5],
  ['Mathoor climb', -302, -149, 2],
  ['Thiruparappu road', -241, -181, 4],
].map(([name, x, z, routeIndex]) => {
  const route = climbs[routeIndex].points
  const ds = (p) => (p.x - x) ** 2 + (p.z - z) ** 2
  const p = route.reduce((a, b) => (ds(a) < ds(b) ? a : b))
  const t = route[Math.min(route.length - 1, route.indexOf(p) + 7)]
  return { name, x: p.x, z: p.z, angle: Math.atan2(t.x - p.x, p.z - t.z), pitch: -0.15 }
})
