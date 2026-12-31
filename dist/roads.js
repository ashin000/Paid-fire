import { junction, bend, span, spur } from './interchange.js'

// Survey-inspired order in a compressed, north-up play space. Named coordinates
// also anchor the in-game itinerary. Never request online tiles during a match.

const highway = []
for (let u = -span; u <= span; u += 2) highway.push([junction.x + u, junction.z + bend(u)])
export const stops = [
  ['Marthandam', junction.x, junction.z],
  ['Swamiyarmadam', -224, -106],
  ['Azhagiyamandapam', -191, -89],
  ['Thuckalay', -178, -26],
  ['Villukuri', -123, -8],
  ['Chunkankadai', -101, 24],
  ['Parvathipuram', -76, 42],
  ['Vadasery Bus Stand', -41, 63],
  ['Nagercoil', -19, 93],
  ['Suchindram', -16, 146],
  ['Kottaram', 0, 253],
  ['Kanniyakumari', 0, 319],
].map(([name, x, z]) => ({ name, x, z }))
const points = stops.map(({ x, z }) => [x, z])
// Clip tight corners with tangent quadratic sections. At split points retain
// exact junctions so that both the road mask and map stay connected.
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
    const r = Math.min(7, 0.32 * Math.hypot(x - a, z - b), 0.32 * Math.hypot(x - c, z - d))
    if (r < 1) {
      line.push(path[i])
      continue
    }
    const l = r / Math.hypot(x - a, z - b),
      h = r / Math.hypot(x - c, z - d)
    for (let n = 0; n <= 5; n++) {
      const t = n / 5,
        m = (1 - t) ** 2 * l,
        p = t * t * h
      line.push([x + (a - x) * m + (c - x) * p, z + (b - z) * m + (d - z) * p])
    }
  }
  line.push(path.at(-1))
  return line
}
export const trunk = smooth(
  [
    ...highway,
    points[1],
    [-211, -103],
    [-200, -107],
    points[2],
    [-192, -75],
    [-183, -59],
    [-181, -37],
    points[3],
    [-157, -20],
    [-146, -20],
    [-137, -16],
    points[4],
    [-116, 1],
    [-105, 7],
    points[5],
    [-89, 33],
    points[6],
    [-63, 61],
    points[7],
    [-26, 63],
    [-18, 64],
    [-13, 71],
    [-19, 85],
    points[8],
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
  points,
)
export const marketArm = [
  [junction.x, junction.z + 20],
  [junction.x, junction.z + spur],
]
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
    [63, 79],
    [56, 165],
    [112, 244],
  ]),
  smooth([
    [136, -5],
    [198, 62],
    [270, 12],
    [245, -149],
    [245, -175],
    [151, -219],
    [104, -212],
    [26, -118],
  ]),
  smooth([[-256, 82], [-227, 61], [-211, 18], [-189, -2], points[3]]),
  smooth([[-217, -104], [-225, -67], [-224, -32], [-211, 18], [-161, 32], [-127, 33], [-110, 31], points[5]]),
  [
    [-146, -20],
    [-146, -30],
  ],
  [
    [-41, 63],
    [-41, 38],
  ],
  // Northern spur to Thiruvattar, the aqueduct, falls and reservoir.
  smooth([
    [-273, -118],
    [-273, -144],
    [-257, -150],
    [-240, -163],
    [-231, -163],
  ]),
  smooth([
    [-119, -163],
    [-107, -146],
    [-109, -87],
    [-117, -59],
    [-118, -31],
    [-116, 1],
  ]),
  smooth([
    [-240, -163],
    [-235, -211],
    [-235, -220],
  ]),
  smooth([
    [-235, -211],
    [-191, -214],
    [-180, -270],
    [-141, -283],
    [-141, -303],
  ]),
  smooth([
    [-273, -144],
    [-275, -187],
    [-279, -216],
    [-274, -256],
    [-242, -279],
    [-180, -270],
  ]),
  smooth([
    [-180, -270],
    [-83, -244],
    [12, -227],
    [104, -212],
  ]),
  smooth([
    [-109, -87],
    [-56, -111],
    [26, -118],
    [129, -134],
    [245, -148],
  ]),
  smooth([
    [270, 12],
    [290, 98],
    [215, 145],
    [185, 165],
  ]),
  smooth([
    [-18, 64],
    [-8, 52],
    [-8, 43],
    [0, 23],
    [0, -46],
    [-2, -57],
    [14, -70],
    [18, -88],
    [18, -107],
    [26, -118],
  ]),
  smooth([
    [-116, 1],
    [-103, 1],
    [-82, 1],
    [-57, -13],
    [-41, -20],
    [48, -20],
    [66, -27],
    [105, -27],
    [136, -5],
  ]),
  smooth([
    [-103, 1],
    [-84, 37],
    [-73, 59],
    [-40, 87],
    points[8],
    [30, 95],
    [63, 79],
    [83, 53],
    [84, 21],
    [91, -27],
  ]),
  smooth([
    [-91, 1],
    [-93, -29],
    [-61, -53],
    [-32, -60],
    [14, -70],
    [52, -74],
    [70, -49],
    [90, -27],
  ]),
  [[-367, -124], [-358, -120], highway[0]],
]
