import {
  carriageways,
  mainLevel,
  bend,
  rise,
  piers,
  axis,
  sideLevel,
  forkEdges,
  gore,
  split,
  shops,
  church,
} from './interchange.js'
const steel = 0x43494a,
  white = 0xf1ebdb,
  rail = 0x242825,
  blue = 0x345764,
  brass = 0xc28d3a
const tint = [0xe2d7bb, 0xba8264, 0xb0c2bd, 0xcfa34c, 0x448d7f, 0xafa899, 0xc8bbaa]
const boards = [
  ['துணிக்கடை', 'KUMARI SILKS', 0x9b3425],
  ['பேக்கரி', 'FRESH BAKES', 0x344939],
  ['நகை மாளிகை', 'GOLD HOUSE', 0x803c45],
  ['மருந்தகம்', 'PHARMACY', 0x156f62],
  ['மார்த்தாண்டம்', 'CENTRAL STORES', 0x254a76],
  ['உணவகம்', 'MEALS & TIFFIN', 0x9a462e],
  ['வணிக வளாகம்', 'MARKET PLAZA', 0x31656b],
]
const offset = ([x, y, z], h) => [x, y + h, z]
const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
function spanMesh({ b, quad, box, pole, p, sign }) {
  // Stripe phase is measured along each outside edge, including the turns.
  function barrier(a, c, phase) {
    const dx = c[0] - a[0],
      dz = c[2] - a[2],
      length = Math.hypot(dx, dz)
    const u = (0.205 * dz) / length,
      v = (-0.205 * dx) / length
    const edge = (q, s, h) => [q[0] + s * u, q[1] + h, q[2] + s * v]
    b.layer = 0
    let start = 0
    while (start < length - 1e-6) {
      const stripe = Math.floor((phase + start + 1e-6) / 0.82)
      const end = Math.min(length, (stripe + 1) * 0.82 - phase)
      const from = lerp(a, c, start / length),
        to = lerp(a, c, end / length)
      const paint = stripe % 2 === 0 ? white : rail
      for (const k of [-1, 1]) {
        const bottom = edge(from, k, 0.012),
          top = edge(from, k, 0.856)
        const skew = 0.405
        top[0] += (skew * dx) / length
        top[2] += (skew * dz) / length
        const other = edge(to, k, 0.856)
        other[0] += (skew * dx) / length
        other[2] += (skew * dz) / length
        quad(bottom, top, other, edge(to, k, 0.012), paint, k === 1 ? 0.95 : 0.74)
      }
      quad(edge(from, 1, 0.86), edge(to, 1, 0.86), edge(to, -1, 0.86), edge(from, -1, 0.86), paint)
      quad(edge(from, 1, 0.87), edge(to, 1, 0.87), edge(to, 0.67, 0.87), edge(from, 0.67, 0.87), white)
      start = end
    }
    return phase + length
  }
  for (const path of carriageways) {
    let phases = [0, 0]
    for (let j = 1; j < path.length; j++) {
      const [a, c, l, r] = path[j - 1],
        [d, e] = path[j]
      b.layer = 11
      quad(a, c, e, d, 0x3c3d3d)
      b.layer = 0
      quad(offset(d, -0.75), offset(e, -0.75), offset(c, -0.75), offset(a, -0.75), 0x484744)
      for (const [i, top, next, opposite, far, guard] of [
        [0, a, d, c, e, l],
        [1, c, e, a, d, r],
      ]) {
        if (!guard) continue
        quad(offset(top, -0.75), offset(next, -0.75), next, top, blue)
        quad(offset(top, -0.26), offset(next, -0.26), next, top, 0xd4cebd)
        phases[i] = barrier(top, next, phases[i])
        const mark = (q, h, t) =>
          offset(lerp(q, h, t / Math.max(1, Math.hypot(q[0] - h[0], q[2] - h[2]))), 0.024)
        quad(
          mark(top, opposite, 0.42),
          mark(top, opposite, 0.53),
          mark(next, far, 0.53),
          mark(next, far, 0.42),
          white,
        )
      }
    }
  }
  barrier([gore[0], rise, 5], [gore[1], rise, 5], 0)
  box(0, rise + 0.022, 4.56, 33, 0.02, 0.135, white)
  // Close the vertical face of the open triangular well.
  quad([-16.5, rise - 0.75, 5], [16.5, rise - 0.75, 5], [16.5, rise, 5], [-16.5, rise, 5], blue)
  const top = (u, v, y = 0.025) => [u, mainLevel(u) + y, bend(u) + v]
  // Reflectors, dashed centre marking, stop bars and hatched merge areas.
  for (let u = -61; u < 61; u += 0.5) {
    if ((u + 61) % 5 < 2.5)
      quad(top(u, -0.073), top(u, 0.073), top(u + 0.5, 0.073), top(u + 0.5, -0.073), white)
    if (Number.isInteger(u / 4)) {
      box(u, mainLevel(u) + 0.04, bend(u), 0.17, 0.06, 0.14, 0xf5be44)
      if (Math.abs(u) > 25)
        for (const k of [-1, 1]) box(u, mainLevel(u) + 0.67, bend(u) + k * 4.83, 0.2, 0.107, 0.055, 0xe0b14c)
    }
  }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      box(k * (30.9 - i * 0.42), rise + 0.034, -0.02, i === 0 ? 0.31 : 0.16, 0.018, 8.95, 0xc4c1b3)
    for (const u of [8, 19]) {
      const x = u * k,
        z = bend(x) + k * 2.29

      box(x, rise + 0.03, z, 1.86, 0.021, 0.13, white)
      b.tri(
        ...[
          [x - k * 1.6, z],
          [x - k * 0.45, z - 0.43],
          [x - k * 0.45, z + 0.43],
        ].map(([a, v]) => p(a, rise + 0.043, v)),
        white,
      )
    }
    for (let u = -48; u <= 48; u += 16) {
      if (k > 0 && Math.abs(u) < 31) continue
      const y = mainLevel(u),
        z = bend(u) + k * 5
      b.layer = 0
      pole(u, y + 0.82, z, 0.067, 4.85, steel)
      box(u, y + 5.62, z - k * 0.96, 0.096, 0.104, 2.03, steel)
      box(u, y + 5.56, z - k * 2, 0.52, 0.144, 0.82, 0x6a7070)
      box(u, y + 5.49, z - k * 2, 0.43, 0.044, 0.74, 0xf2e4b0)
    }
  }
  for (const [x, z, w, d, h] of piers) {
    const side = z > 6
    box(x, (h - 0.75) / 2, z, w, h - 0.75, d, 0x969693, 1)
    box(x, h - 1.113, z, side ? 5.8 : 2, 0.75, side ? 2 : 8.7, 0x9e9d95, 1)
    for (const y of [0.23, 0.64]) box(x, y, z, w + 0.09, 0.36, d + 0.12, y < 0.5 ? rail : 0xe5bb57)
  }
  // Side-road centre follows the bend rather than the world axis.
  for (let v = split + 0.25; v < 54.75; v += 0.25) {
    const q = (v, u) => [axis(v) + u, sideLevel(v) + 0.032, v]
    if ((v - 0.5) % 4 < 2) quad(q(v, -0.07), q(v, 0.07), q(v + 0.25, 0.07), q(v + 0.25, -0.07), white)
    if (v % 4 === 0) box(axis(v), sideLevel(v) + 0.05, v, 0.2, 0.07, 0.15, brass)
  }
  // Broken give-way line across the two side entries.
  for (const k of [-1, 1]) {
    for (let i = 0; i < 6; i++) box(k * (17.6 + i * 1.53), rise + 0.033, 4.78, 0.91, 0.027, 0.155, white)
    for (const v of [15, 22, 30, 40]) {
      const [a, c] = forkEdges(v, k)
      box(c - k * 0.34, sideLevel(v) + 0.59, v, 0.095, 0.16, 0.19, 0xffb51d)
    }
  }
  // Steel gantry on the approach, with destination boards facing traffic.
  for (const s of [-1, 1]) pole(-31, rise + 0.83, 5 * s, 0.092, 4.54, steel)
  box(-31, rise + 5.32, 0, 0.23, 0.2, 10.24, steel)
  sign(-31.145, rise + 4.8, -2.21, 4.24, 1.23, 'நாகர்கோவில்', 'NAGERCOIL ↑', 0x205b42, -Math.PI / 2)
  sign(-31.145, rise + 4.8, 2.23, 4.24, 1.23, 'சந்தை சாலை', 'MARKET RD →', 0x205b42, -Math.PI / 2)
  sign(-30.86, rise + 4.8, 0, 7.26, 1.43, 'குழித்துறை', 'KUZHITHURAI ↑', 0x205b42, Math.PI / 2)
}
function cathedral({ b, box, pole, p, sign }) {
  const [x, z, w, d, h] = church
  const bone = 0xd9c8a5,
    ochre = 0xa99171,
    smoke = 0x484436
  box(x, h * 0.5, z, w, h, d, bone, 1)
  box(x, 10.59, z, w + 0.36, 0.35, d + 0.38, 0x755b48, 2)
  // The pitched nave remains visible behind the bell tower.
  for (const side of [-1, 1]) {
    const peak = p(x, 15.45, z - 7)
    b.layer = 1
    if (side === 1) b.tri(peak, p(x - w / 2, 10.5, z - 7), p(x + w / 2, 10.5, z - 7), bone)
    b.layer = 2
    b.quad(
      peak,
      p(x, 15.45, z + 4),
      p(x + side * (w / 2 + 0.28), 10.58, z + 4),
      p(x + side * (w / 2 + 0.28), 10.58, z - 7),
      smoke,
    )
    for (let i = -3; i <= 2; i++) {
      const u = x + side * 5.48,
        v = z + 1.73 * i
      box(u, 6.96, v, 0.13, 3.26, 0.92, 0x374044, 8)
      box(u + side * 0.06, 6.62, v, 0.08, 3.83, 0.107, ochre)
      box(u, 4.01, v + 0.8, 0.53, 8.45, 0.31, bone, 1)
    }
  }
  const front = z + 4.6
  box(x, 9, front, 3.94, 18, 4.11, bone, 1)
  for (let i = 0; i < 4; i++) {
    const y = 4.05 + i * 4.57
    box(x, y, front, 4.25, 0.33, 4.43, ochre, 1)
    for (const k of [-1, 1]) {
      box(x + 0.62 * k, y - 1.8, front + 2.078, 0.6, 2.33, 0.16, smoke)
      box(x + 2 * k, y - 1.8, front, 0.08, 2.38, 0.77, smoke)
      box(x + k * 1.72, 9.79, front + 2.1, 0.28, 18.1, 0.32, 0xf6e4bc, 1)
    }
  }
  for (const k of [-1, 1])
    for (const j of [-1, 1]) {
      const u = x + k * 1.74,
        v = front + j * 1.82
      box(u, 18.39, v, 0.56, 2.12, 0.54, bone)
      b.cyl(...p(u, 19.42, v), 0.57, 0.035, 2.21, ochre, 4)
    }
  for (const k of [-1, 1])
    for (const i of [2.87, 4.33]) {
      box(x + i * k, 5.6, z + d * 0.5, 0.81, 5, 0.088, smoke)
      box(x + i * k, 5.6, z + d * 0.5 + 0.077, 0.074, 5, 0.04, bone)
    }
  pole(x, 18.32, front, 0.058, 3.74, 0x61432d)
  box(x, 21.21, front, 1.49, 0.093, 0.096, 0x61432d)
  sign(x, 3.56, front + 2.2, 3.48, 0.92, 'மார்த்தாண்டம்', 'CSI CHURCH', 0x734431)
}
function shopRow({ b, box, pole, sign, p }) {
  for (const [i, [x, z, w, d, h, street]] of shops.entries()) {
    const along = street === 'highway',
      dir = -Math.sign(along ? z : x)
    const c = tint[(i * 3 + 1) % tint.length],
      accent = boards[i % boards.length]
    const front = (a, y, f, l, hh, depth, col, layer = 0) =>
      along
        ? box(x + a, y, z + dir * (d / 2 + f), l, hh, depth, col, layer)
        : box(x + dir * (w / 2 + f), y, z + a, depth, hh, l, col, layer)
    box(x, h / 2, z, w, h, d, c, 1)
    box(x, h, z, w + 0.47, 0.34, d + 0.53, white, 1)
    box(x, h + 0.26, z, w, 0.35, d, 0x847c6b, 1)
    for (const k of [-1, 1]) {
      box(x, h + 0.6, z + k * (d - 0.18) * 0.5, w, 0.46, 0.19, c, 1)
      box(x + k * (w - 0.18) * 0.5, h + 0.6, z, 0.19, 0.46, d, c, 1)
      if (i % 3 === 1) box(x + 2.49, h + 0.58, z + k * 0.94, 3.57, 0.14, 1.84, 0x384d5b, 8)
      front(k * 2.28, 1.48, 0.04, 4.25, 2.8, 0.14, i % 3 ? 0x4f5754 : 0x343b3e, i % 3 ? 4 : 8)
      front(k * 4.76, 1.83, 0.07, 0.25, 3.66, 0.23, white, 1)
    }
    front(0, 3.24, 0.54, 10, 0.17, 1.35, accent[2])
    front(0, 3.9, 0.24, 9.82, 1.21, 0.28, accent[2])
    sign(
      along ? x : x + dir * (w * 0.5 + 0.41),
      3.88,
      along ? z + dir * (d * 0.5 + 0.41) : z,
      8.74,
      1.12,
      ...accent,
      along ? (dir === 1 ? 0 : Math.PI) : (dir * Math.PI) / 2,
    )
    for (let f = 5.72; f < h - 0.91; f += 2.63) {
      front(0, f - 0.95, 0.255, 10, 0.21, 0.68, 0xd5cab2, 1)
      for (const u of [-3.29, 0, 3.29]) {
        front(u, f, 0.046, 2.44, 1.62, 0.16, 0x354f56, 8)
        front(u, f, 0.17, 0.09, 1.69, 0.048, 0xbdb5a9)
        front(u, f + 0.3, 0.16, 2.42, 0.07, 0.048, 0x9f9f91)
      }
      // Stairwell windows at the ends of blocks and service balconies.
      const side = along ? (x > 0 ? -1 : 1) : -1
      const wall = (a, y, o, l, hh, depth, color) =>
        along
          ? box(x + side * (w / 2 + o), y, z + a, depth, hh, l, color)
          : box(x + a, y, z + side * (d / 2 + o), l, hh, depth, color)
      for (const a of [-2.83, -0.7, 2.35]) {
        wall(a, f, 0.04, 1.24, 1.41, 0.09, 0x354644)
        wall(a, f + 0.75, 0.19, 1.66, 0.13, 0.5, 0xc1b499)
      }
      wall(2.35, f - 0.86, 0.21, 1.08, 0.46, 0.45, 0xcac6b8)
      wall(2.51, f - 0.86, 0.44, 0.62, 0.34, 0.034, 0x616566)
      if (i % 3 === 0) {
        front(0, f - 0.86, 0.63, 9.93, 0.2, 1.41, 0x928071)
        front(0, f + 0.07, 1.26, 9.96, 0.084, 0.075, steel)
        for (let j = -4; j <= 4; j++) front(j, f - 0.39, 1.26, 0.044, 1.02, 0.053, steel)
      }
    }
    if (i % 2) {
      b.layer = 0
      b.cyl(...p(x - 2, h + 0.44, z - 0.87), 0.88, 0.86, 1.47, 0x393f3d, 12)
      b.cyl(...p(x - 2, h + 1.91, z - 0.87), 0.54, 0.54, 0.09, steel, 12)
      pole(x + 2.55, h + 0.39, z, 0.031, 3.36, steel)
      box(x + 2.55, h + 3.52, z, 1.22, 0.035, 0.048, steel)
    } else box(x - 1.3, h + 0.96, z - 0.7, 3.78, 1.66, 4.11, 0xbaad98, 1)
    if ([1, 4, 6, 13].includes(i) && along) {
      front(0, h + 1.72, 0.02, 8.4, 2.83, 0.23, steel)
      const poster = boards[(i + 3) % boards.length]
      sign(x, h + 1.73, z + dir * (d / 2 + 0.17), 8.3, 2.76, ...poster, dir === 1 ? 0 : Math.PI)
    }
  }
}
export function market(draw) {
  const { box, b, quad, p } = draw
  // Service lanes taper into the regional roads on all three approaches.
  const width = (t) => 10.8 - 5.9 * Math.max(0, (Math.abs(t) - 49) / 13)
  for (let u = -62; u < 62; u += 2) {
    const ground = (x, k, offset = 0, y = 0.04) => [x, y, bend(x) + k * (width(x) - offset)]
    b.layer = 7
    quad(ground(u, -1), ground(u, 1), ground(u + 2, 1), ground(u + 2, -1), 0x5a5a58)
    for (const k of [-1, 1]) {
      if ((k === 1 && Math.abs(u) < 12) || (k === -1 && u >= 8 && u <= 18)) continue
      b.layer = 0
      quad(
        ground(u, k, 0.88, 0.064),
        ground(u, k, 0.77, 0.064),
        ground(u + 2, k, 0.77, 0.064),
        ground(u + 2, k, 0.88, 0.064),
        white,
      )
      if (Math.abs(u) > 48) continue
      b.layer = 10
      quad(
        ground(u, k, 0, 0.095),
        ground(u, k, -1.18, 0.095),
        ground(u + 2, k, -1.18, 0.095),
        ground(u + 2, k, 0, 0.095),
        0x8b857c,
      )
    }
  }
  const side = (v, k, offset = 0, y = 0.051) => [
    k * (10.19 - 5.5 * Math.max(0, (v - 43) / 12) - offset),
    y,
    v,
  ]
  for (let v = 1; v < 55; v += 2) {
    b.layer = 7
    quad(side(v, -1), side(v, 1), side(v + 2, 1), side(v + 2, -1), 0x625f56)
    if (v >= 15)
      for (const k of [-1, 1]) {
        b.layer = 0
        quad(
          side(v, k, 0.5, 0.071),
          side(v, k, 0.61, 0.071),
          side(v + 2, k, 0.61, 0.071),
          side(v + 2, k, 0.5, 0.071),
          white,
        )
      }
  }
  box(11, 0.015, -15, 8.5, 0.078, 30, 0x494b49, 7)
  // Pave the market apron around the depot and both off-ramps.
  for (const k of [-1, 1]) {
    b.layer = 10
    quad([k * 10, 0.062, 10.8], [k * 28, 0.062, 10.8], [k * 28, 0.062, 25], [k * 10, 0.062, 25], 0x967f6b)
  }
  // Fill the curved, off-centre well at street level, not on the deck.
  for (let v = 5; v < split; v += 0.5) {
    const point = (k, v, inset, y) => [forkEdges(v, k)[0] - k * inset, y, v]
    b.layer = 0
    quad(
      point(-1, v, 0, 0.087),
      point(1, v, 0, 0.087),
      point(1, v + 0.5, 0, 0.087),
      point(-1, v + 0.5, 0, 0.087),
      v < 8 ? 0x85694f : 0x9e8159,
    )
    for (const k of [-1, 1])
      quad(
        point(k, v, 0, 0.14),
        point(k, v, 0.25, 0.14),
        point(k, v + 0.5, 0.25, 0.14),
        point(k, v + 0.5, 0, 0.14),
        white,
      )
  }
  box(0, 0.094, 5.38, 32.1, 0.052, 0.22, white)
  for (let i = 0; i < 3; i++) box(-5.7 + i * 2.3, 0.108, 10.9, 0.114, 0.022, 7.5, 0xc4bd99)
  // Painted facias and corrugated roof sheets in the side-street blocks.
  for (const [i, [x, z, w, d, h]] of shops.entries()) {
    if (i % 3 !== 1) {
      const col = [0x418e96, 0xb45b38, 0x526a68, 0x71a49e, 0x667985][i % 5]
      box(x + 1.8, h + 0.97, z + 0.2, 4.56, 0.22, 7.94, col)
      for (let j = 0; j < 9; j++) box(x - 0.32 + j * 0.53, h + 1.1, z + 0.2, 0.066, 0.055, 7.89, 0x94a7a1)
    }
  }
  shopRow(draw)
  cathedral(draw)
  // Crossarms, insulators and three slack power lines on the service road.
  for (const k of [-1, 1]) {
    const z = (u) => k * 10.55 + bend(u)
    for (let u = -54; u <= 54; u += 18) {
      if ((k === 1 && Math.abs(u) < 31) || (k < 0 && u === -18)) continue
      draw.pole(u, 0, z(u), 0.091, 10.7, steel)
      box(u, 10.4, z(u), 0.13, 0.114, 2.21, steel)
      for (const t of [-0.85, 0, 0.85]) draw.pole(u, 10.4, z(u) + t, 0.055, 0.41, white)
    }
    for (const [start, end] of k > 0
      ? [
          [-54, -36],
          [36, 54],
        ]
      : [
          [-54, -36],
          [-36, 0],
          [0, 18],
          [18, 36],
          [36, 54],
        ]) {
      for (const q of [-0.85, 0, 0.85])
        for (let i = 0; i < 6; i++) {
          const wire = (n, d) => [
            start + ((end - start) * n) / 6,
            10.81 - 0.91 * Math.sin((n * Math.PI) / 6) + d,
            z(start) + ((z(end) - z(start)) * n) / 6 + q,
          ]
          b.layer = 0
          quad(wire(i, 0), wire(i, 0.038), wire(i + 1, 0.038), wire(i + 1, 0), 0x343c40)
        }
    }
  }
  spanMesh(draw)
}
