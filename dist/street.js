import { taxiRanks, linePosts } from './district.js'

// Local dimensions in metres. All the street furniture is part of the
// landmark batch, including the tyre sidewalls and the overhead lines.
const rubber = 0x1c1f21,
  steel = 0x6d7678,
  cream = 0xe7e5da,
  enamel = 0xda8416,
  trim = 0x303537
export function wheel({ p, b }, x, y, z, r, w, bike = false) {
  const steps = bike ? 10 : 16,
    outer = bike ? 0.73 : 0.57
  const point = (i, radius, side) =>
    p(
      x + r * radius * Math.cos((i * 2 * Math.PI) / steps),
      y + r * radius * Math.sin((i * 2 * Math.PI) / steps),
      z + w * side,
    )
  b.layer = 0
  for (let i = 0; i < steps; i++) {
    b.quad(point(i, 1, -1), point(i + 1, 1, -1), point(i + 1, 1, 1), point(i, 1, 1), rubber)
    for (const side of [-1, 1]) {
      b.quad(
        point(i, 1, side),
        point(i + 1, 1, side),
        point(i + 1, outer, side),
        point(i, outer, side),
        rubber,
      )
      b.quad(
        point(i, outer, side),
        point(i + 1, outer, side),
        point(i + 1, outer - 0.12, side),
        point(i, outer - 0.12, side),
        0x999a98,
      )
      if (!bike || !(i % 2))
        b.tri(
          point(i, outer - 0.12, side),
          point(i + 1, outer - 0.12, side),
          point(i, 0, side * 1.3),
          i % 2 ? 0x666763 : 0x404342,
        )
    }
  }
}
export function auto(draw, u, v) {
  const { b, p } = draw
  const block = (x, y, z, ...args) => draw.box(u + x, y, v + z, ...args)
  const q = (x, y, z) => p(u + x, y, v + z)
  const panel = (a, c, d, e, col, shade) => b.quad(q(...a), q(...c), q(...d), q(...e), col, shade)
  block(-0.17, 0.354, 0, 2.54, 0.18, 1.29, rubber)
  block(-0.17, 0.45, 0, 2.53, 0.075, 1.34, enamel)
  block(-0.98, 0.68, 0, 0.96, 0.48, 1.36, enamel)
  block(-1.46, 0.84, 0, 0.044, 0.71, 1.34, enamel)
  block(-0.73, 0.94, 0, 0.44, 0.11, 1.22, 0x503e32)
  block(-0.96, 1.07, 0, 0.15, 0.38, 1.22, 0x493b32)
  block(0.15, 0.6, 0, 0.52, 0.31, 0.63, 0x7b3520)
  block(0.17, 0.775, 0, 0.55, 0.11, 0.69, 0x36271f)
  block(-0.066, 0.94, 0, 0.12, 0.39, 0.65, 0x36271f)
  block(1.026, 0.81, 0, 0.28, 0.64, 1.23, enamel)
  block(1.18, 0.785, 0, 0.07, 0.23, 0.76, rubber)
  block(1.225, 0.81, 0, 0.06, 0.16, 0.47, 0xe6d6ad)
  block(1.195, 0.58, 0, 0.43, 0.092, 0.39, trim)
  block(0.8, 0.903, 0, 0.08, 0.65, 0.08, trim)
  block(0.81, 1.213, 0, 0.053, 0.045, 0.79, rubber)
  // Curved rain hood, exposed passenger doorway and canted windscreen.
  const roof = [
    [-1.44, 1.66],
    [-1.34, 1.824],
    [-1.065, 1.894],
    [0.49, 1.91],
    [0.799, 1.83],
    [0.865, 1.769],
  ]
  for (let j = 1; j < roof.length; j++) {
    const [x, y] = roof[j - 1],
      [X, Y] = roof[j]
    panel([x, y, -0.72], [X, Y, -0.72], [X, Y, 0.72], [x, y, 0.72], rubber, 1 + 0.23 * j)
    for (const k of [-0.72, 0.72]) panel([x, y, k], [X, Y, k], [X, 1.68, k], [x, 1.68, k], trim)
  }
  panel([-1.46, 0.92, -0.69], [-1.44, 1.69, -0.72], [-1.44, 1.69, 0.72], [-1.46, 0.92, 0.69], rubber)
  panel([0.858, 1.77, -0.668], [0.858, 1.77, 0.668], [1.153, 1.12, 0.611], [1.153, 1.12, -0.611], 0x465459)
  panel([0.88, 1.722, -0.649], [0.88, 1.722, 0.649], [0.947, 1.58, 0.629], [0.947, 1.58, -0.629], 0x7d8989)
  for (const k of [-1, 1]) {
    const side = k * 0.698
    panel([-1.46, 0.907, side], [-1.437, 1.7, side], [-0.51, 1.703, side], [-0.5, 0.91, side], 0x232727)
    panel([1.09, 1.12, 0.6 * k], [0.77, 1.77, 0.67 * k], [0.875, 1.77, 0.67 * k], [1.19, 1.12, 0.6 * k], trim)
    block(-0.1, 1.286, side, 0.045, 0.827, 0.051, rubber)
    block(-0.308, 0.79, side, 0.425, 0.64, 0.044, enamel)
    for (const y of [0.59, 0.788, 1.02]) block(-0.31, y, side * 1.041, 0.387, 0.045, 0.029, steel)
    block(-0.983, 0.915, side, 1.025, 0.027, 0.036, 0xa99d80)
    block(-1.34, 0.72, side, 0.084, 0.203, 0.024, 0x993221)
    block(-0.945, 0.528, side, 0.73, 0.095, 0.092, trim)
    block(0.92, 1.265, k * 0.737, 0.068, 0.041, 0.324, steel)
    block(0.935, 1.331, k * 0.876, 0.13, 0.164, 0.057, rubber)
    block(1.155, 1.005, k * 0.433, 0.06, 0.171, 0.21, 0xe4e2ca)
    block(0.918, 0.721, k * 0.58, 0.26, 0.53, 0.16, enamel)
    wheel(draw, u - 0.944, 0.307, v + 0.615 * k, 0.269, 0.101)
  }
  wheel(draw, u + 1.235, 0.305, v, 0.267, 0.103)
  block(-1.487, 0.803, 0, 0.03, 0.17, 0.507, 0xe1a42f)
  for (let j = 0; j < 5; j++) block(-1.488, 0.541 + j * 0.032, 0, 0.028, 0.016, 0.858, trim)
}
export function cycle(draw, x, z, i) {
  const { box, p, b } = draw
  wheel(draw, x - 0.51, 0.315, z, 0.27, 0.07, true)
  wheel(draw, x + 0.62, 0.315, z, 0.27, 0.065, true)
  box(x, 0.47, z, 0.94, 0.31, 0.28, trim)
  box(x - 0.32, 0.76, z, 0.92, 0.099, 0.34, rubber)
  b.rock(...p(x + 0.19, 0.729, z), 0.286, 0.193, 0.201, [0x4c575d, 0x663330, 0x2f393e][i % 3])
  box(x + 0.481, 0.838, z, 0.21, 0.19, 0.269, 0xb1b7af)
  for (const s of [-1, 1]) {
    b.cyl(...p(x + 0.62, 0.306, z + s * 0.084), 0.029, 0.022, 0.714, steel, 5, -0.229)
    box(x + 0.44, 1.035, z + s * 0.228, 0.061, 0.036, 0.44, rubber)
    box(x - 0.34, 0.341, z + s * 0.153, 0.724, 0.094, 0.07, steel)
  }
}
function facade({ box, pole, quad, sign }) {
  const wall = 0xdad7c9
  box(10, 2.175, 8.6, 15.2, 4.44, 6.8, wall, 1)
  box(10, 4.428, 8.6, 15.51, 0.16, 7.04, 0xbdbcae, 1)
  box(10, 4.65, 11.9, 15.36, 0.48, 0.23, wall, 1)
  box(10, 0.178, 12, 15.26, 0.279, 1.27, 0x97928b, 1)
  for (let i = 0; i < 5; i++) {
    const x = 4 + i * 3
    box(x, 1.543, 12.03, 2.718, 2.51, 0.091, 0x313a39)
    for (let j = 0; j < 4; j++) {
      box(
        x - 1 + j * 0.665,
        1.573,
        12.084,
        0.626,
        2.27,
        0.058,
        [0x42524f, 0x444b49, 0x263332, 0x243133, 0x293637][i],
        8,
      )
      box(x - 1 + j * 0.665, 2.37, 12.116, 0.641, 0.38, 0.027, 0x51605c, 8)
    }
    box(x, 2.128, 12.141, 2.731, 0.038, 0.05, trim)
    box(x, 1.046, 12.123, 2.74, 0.098, 0.062, steel)
    box(x - 1.44, 2.34, 12.052, 0.236, 4.589, 0.239, wall, 1)
  }
  box(10, 2.84, 12.106, 15.24, 0.106, 0.428, 0xbcb9ae)
  sign(5.477, 3.788, 12.236, 5.63, 1.023, 'குமரி உணவகம்', 'KUMARI  •  MEALS', 0xe9e7dc)
  sign(9.813, 3.795, 12.236, 2.413, 0.887, 'பயணங்கள்', 'TRAVELS', 0x264869)
  sign(14.376, 3.784, 12.236, 5.92, 1.212, 'ஹோட்டல் ஆரியாஸ்', 'HOTEL  ARIYAAS', 0xe9e7dc)
  sign(10.012, 1.89, 12.267, 1.68, 1.621, 'நாகர்கோவில்', 'NAGERCOIL', 0x833635)
  for (const [x, w, blue] of [
    [4.1, 3.31, false],
    [14.495, 6.868, true],
  ]) {
    for (let i = 0; i < 16; i++) {
      const u = x - w / 2 + (i * w) / 16,
        c = blue ? (i % 2 ? 0x365d80 : 0x2d5776) : i % 2 ? 0x9a4130 : cream
      quad([u, 2.906, 12.15], [u + w / 16, 2.906, 12.15], [u + w / 16, 2.6, 13.124], [u, 2.6, 13.124], c)
      box(u + w / 32, 2.53, 13.112, w / 16, 0.153, 0.045, c)
    }
  }
  for (const x of [5.89, 11.75]) {
    box(x, 4.676, 8.85, 1.624, 0.42, 1.651, 0x8b8982, 1)
    pole(x, 4.796, 8.85, 0.72, 1.5, 0x262c2b)
    for (let j = 0; j < 5; j++) pole(x, 4.92 + j * 0.296, 8.85, 0.747, 0.063, trim)
    pole(x, 6.3, 8.85, 0.432, 0.104, 0x1a201f)
    pole(x + 0.84, 4.488, 8.88, 0.039, 2.17, steel)
  }
  for (let i = 0; i < 9; i++) box(14.64 + i * 0.29, 5.132, 7.23, 0.029, 1.28, 0.031, 0x7a5742)
}
function utilities({ box, pole, quad }) {
  const patina = 0x566056,
    insulator = 0x272f32,
    z = 14.75
  for (const x of linePosts) {
    box(x, 4.426, z, 0.216, 8.918, 0.226, 0x888d82, 1)
    for (let j = 0; j < 2; j++) {
      box(x, 8.416 - j * 0.873, z, 1.77, 0.093, 0.121, patina)
      for (const k of [-1, 1]) {
        const u = x + 0.72 * k,
          y = 8.416 - j * 0.873
        pole(u, y, z, 0.045, 0.33, insulator)
        for (let i = 0; i < 3; i++) pole(u, y + 0.09 + 0.086 * i, z, 0.088, 0.041, insulator)
      }
    }
  }
  for (let i = 0; i < linePosts.length - 1; i++) {
    for (let j = 0; j < 6; j++) {
      const x = linePosts[i],
        end = linePosts[i + 1],
        h = [8.74, 8.74, 7.88, 7.88, 6.31, 6.04][j],
        off = j % 2 ? -0.72 : 0.72
      const path = (t) => [
        x + off + (end - x) * t,
        h - (end - x) * (0.121 + 0.019 * (j % 3)) * t * (1 - t),
        z - 0.06 * j,
      ]
      for (let a = 0; a < 8; a++) {
        const v = path(a / 8),
          w = path((a + 1) / 8),
          width = j < 4 ? 0.024 : 0.043
        quad(v, w, [w[0], w[1] + width, w[2]], [v[0], v[1] + width, v[2]], 0x272824)
      }
    }
  }
  box(16.4, 2.917, z, 3.633, 0.199, 1.072, patina)
  box(16.4, 3.686, z, 2.069, 1.401, 0.842, 0x4a544c)
  box(16.4, 4.4, z, 2.28, 0.101, 0.987, 0x59695e)
  for (let i = 0; i < 13; i++) box(15.54 + i * 0.145, 3.71, z + 0.42, 0.071, 1.231, 0.259, trim)
  for (const x of [15.6, 16.15, 16.7, 17.25]) {
    pole(x, 4.43, z, 0.075, 0.271, insulator)
    pole(x, 4.69, z, 0.016, 2.888, trim)
  }
  box(16.4, 1.755, z + 0.1, 2.9, 1.526, 0.108, 0x33423e)
  for (const x of [14.9, 17.9]) box(x, 1.07, z + 0.1, 0.075, 2.186, 0.079, trim)
}
export function street(draw, site) {
  const { box, sign } = draw
  for (const [x, z] of taxiRanks[site]) auto(draw, x, z)
  if (site !== 'station') return
  facade(draw)
  for (let i = 0; i < 4; i++) cycle(draw, 10.5 + i, 13.11 + (i % 2) * 0.652, i)
  utilities(draw)
  sign(16.412, 1.748, 14.923, 2.6, 1.365, 'வடசேரி', 'VADASERY', 0x244a52)
  // Worn edge lines, centre dashes and the open bus exit lane.
  for (const side of [-1, 1]) {
    // Leave a break where the Parvathipuram ramp meets the forecourt.
    box(side < 0 ? -7 : 12, 0.043, 17.76, side < 0 ? 10 : 20, 0.012, 0.094, 0xddd9cd)
    box(side * 12, 0.043, 29.7, 20, 0.012, 0.089, 0xddd9cd)
    for (let j = 0; j < (side < 0 ? 7 : 14); j++)
      box(side * (3.68 + j * 1.312), 0.095, 15.835, 1.31, 0.149, 0.266, j % 2 ? 0x484c4c : 0xc5baa6, 1)
  }
  for (let j = -4; j < 5; j++) box(j * 5, 0.045, 23.02, 2.13, 0.013, 0.106, 0xe8e6db)
}
