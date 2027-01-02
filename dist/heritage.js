// Local landmark geometry. All the coordinates here face local +Z and share
// the entrance openings in quarters.js. No photographs are bundled.
const sides = [-1, 1],
  chalk = 0xfff5df,
  bronze = 0xa5814a,
  gold = 0xebc064,
  ink = 0x222b32,
  oak = 0x653e2c,
  wine = 0xb12e38
const tau = Math.PI * 2
const ring = (n, fn) => {
  for (let i = 0; i < n; i++) fn((i * tau) / n, i)
}
function coping(g, x, y, z, w, h, col) {
  for (const k of sides) {
    const a = x + (k * w) / 2
    g.quad([a, y, z], [x, y + h, z], [x, y + h + 0.095, z], [a, y + 0.12, z], col)
  }
}

export function towerDetail(g) {
  const { box, cyl, arch, quad, tri } = g
  // A low, segmented island. Keep the central approach and east stair open.
  ring(36, (a, i) => {
    const b = a + tau / 36
    const p = (angle, r, y) => [r * Math.sin(angle), y, r * Math.cos(angle)]
    if (Math.cos(a) > 0.91 || Math.cos(b) > 0.91) return
    const c = i % 3 === 0 ? wine : 0xe0ceac
    quad(p(a, 5.41, 0.02), p(b, 5.41, 0.02), p(b, 5.41, 0.31), p(a, 5.41, 0.31), c)
    quad(p(a, 5.41, 0.31), p(b, 5.41, 0.31), p(b, 5.02, 0.31), p(a, 5.02, 0.31), 0xe6d3af)
    quad(p(a, 5.02, 0.31), p(b, 5.02, 0.31), p(b, 5.02, 0.08), p(a, 5.02, 0.08), wine)
  })
  for (const k of sides) {
    const x = k * 0.696
    // Paired recessed gold lancets on the red body below the clock.
    box(x, 7.81, 2.586, 0.72, 1.26, 0.08, 0xe9ac43)
    box(x, 8.09, 2.644, 0.61, 0.39, 0.06, ink)
    arch(x, 7.215, 2.64, 0.79, 1.44, 0xedce99)
    for (const j of sides) {
      for (const y of [3.1, 4.05, 6.18, 6.45])
        box(k * 3.42, y, j * 3.42, 0.91, 0.118, 0.91, y < 4 ? bronze : chalk)
      for (const y of [7.17, 8.53, 9.18, 12.98]) {
        box(k * 2.29, y, j * 2.29, 0.78, 0.083, 0.78, 0xc59d72)
      }
    }
    // Projecting gallery cornice with carved brackets.
    box(0, 6.52, 3.76 * k, 7.74, 0.24, 0.43, 0x7e2330)
    box(3.76 * k, 6.52, 0, 0.43, 0.24, 7.74, 0x7e2330)
    for (let i = -7; i <= 7; i++) {
      box(i * 0.49, 6.28, 3.69 * k, 0.12, 0.25, 0.26, 0xc59765)
      box(3.69 * k, 6.28, i * 0.49, 0.26, 0.25, 0.12, 0xc59765)
    }
    // Flared metal roof. The slope changes at each rolled seam.
    const sections = [
      [15.39, 3.54],
      [15.7, 2.78],
      [16.37, 1.86],
      [17.53, 1.03],
      [19.9, 0.055],
    ]
    for (let j = 1; j < sections.length; j++) {
      const [y, r] = sections[j - 1],
        [Y, R] = sections[j]
      for (let i = -5; i < 5; i++) {
        const edge = (x, r, y) => [x * 0.2 * r, y, k * r],
          a = edge(i, r, y),
          b = edge(i + 1, r, y),
          c = edge(i + 1, R, Y),
          d = edge(i, R, Y)
        const col = i % 2 ? 0xd8b87d : 0xefdaa6
        quad(a, b, c, d, col)
        quad(...[a, b, c, d].map(([x, y, z]) => [z, y, x]), i % 2 ? 0xc2a170 : 0xd6b981)
      }
    }
    for (let i = -10; i < 11; i++) {
      const v = i * 0.324
      tri([v - 0.14, 15.25, 3.47 * k], [v + 0.14, 15.25, 3.47 * k], [v, 15.01, 3.47 * k], chalk)
      tri([3.47 * k, 15.25, v - 0.14], [3.47 * k, 15.25, v + 0.14], [3.47 * k, 15.01, v], chalk)
    }
  }
  cyl(0, 19.87, 0, 0.175, 0.17, bronze, 12, 0.19)
}

function palm({ cyl, quad, tri }, x, y, z, h, seed) {
  for (let i = 0; i < 9; i++) {
    const r = 0.156 - 0.008 * i
    cyl(x, y + (h * i) / 9, z, r, h / 9 + 0.02, i % 2 ? 0x735743 : 0x987660, 7, r - 0.012)
  }
  ring(13, (a, i) => {
    const az = a + seed,
      dx = Math.sin(az),
      dz = Math.cos(az),
      r = h * (0.29 + 0.057 * Math.cos(i * 24)),
      tilt = Math.sin(13 * i) * 0.17
    const p = (t, f) => [
      x + r * (t * dx + f * dz),
      y + h + r * (0.96 * t - 1.17 * t * t + tilt * t - Math.abs(f) * 0.56),
      z + r * (t * dz - f * dx),
    ]
    for (const k of sides) {
      const col = [0x3b642e, 0x5a792e, 0x42733e, 0x668539][i % 4]
      for (let j = 0; j < 10; j++) {
        const t = j * 0.1,
          v = t + 0.1,
          w = k * (0.024 + 0.107 * Math.sin(Math.PI * t))
        quad(p(t, 0), p(v, 0), p(v, 0.29 * w), p(t, 0.3 * w), col, 6)
        tri(p(t, 0.26 * w), p(v, 0.24 * w), p(v + 0.044, w), col, 6)
      }
    }
  })
}

export function campus(g) {
  const { box, quad, tri, cyl, rock } = g
  for (const k of sides) {
    // Window sunshades, deep reveals and louvres. The entry remains clear.
    for (let j = 0; j <= 6; j++) {
      if (j === 0 && k === -1) continue
      const x = k * j * 2.83
      for (let level = 0; level < 4; level++) {
        if (!level && j < 2) continue
        const y = 1.93 + level * 3.29
        for (const d of sides) {
          box(x + d * 0.96, y, 6.29, 0.126, 1.94, 0.31, 0xf7e9cf)
          box(x + d * 0.86, y, 6.28, 0.071, 1.85, 0.106, 0x8d7258)
        }
        for (let l = -2; l <= 2; l++)
          box(x, y + l * 0.306, 6.341, 1.74, 0.028, 0.042, level === 3 ? 0x803e34 : 0x332a28)
        box(x, y + 0.849, 6.34, 1.88, 0.086, 0.1, 0x604336)
        coping(g, x, y + 1.019, 6.418, 2.25, 0.342, 0x8c745b)
      }
    }
    for (let i = 0; i < 8; i++) box(k * (11.65 + 0.29 * i), 14.74, 6.05, 0.14, 1.36, 0.23, 0xc9b698)
    for (const x of [3.48, 5.3]) {
      box(x * k, 0.36, 8.37, 0.68, 0.58, 0.67, 0x916e56, 1)
      box(x * k, 3.13, 8.37, 0.7, 0.226, 0.69, 0xcdbc98)
    }
    // Parallel paths around the central garden, flower beds and palm rows.
    for (const x of [7.41, 15.69]) box(k * x, 0.196, 17.34, 0.095, 0.136, 11.54, 0xdfc49a)
    for (const z of [11.69, 23.01]) box(11.51 * k, 0.196, z, 8.39, 0.13, 0.14, 0xdfc49a)
    for (let j = 0; j < 9; j++) {
      const x = k * (8.8 + j * 0.718)
      rock(x, 0.432, 22.47, 0.47, 0.34, 0.37, j % 2 ? 0x56812c : 0x475f28)
      for (let i = 0; i < 3; i++)
        rock(
          x + Math.cos(i * 9) * 0.19,
          0.679 + 0.059 * Math.cos(j * 65 + i),
          22.61 + 0.15 * Math.sin(i * 7),
          0.088,
          0.068,
          0.084,
          [0xffb02b, 0xe85458, 0xfff3c4][(i + j) % 3],
        )
    }
    palm(g, 13.23 * k, 0.19, 12.14, 8.62, 0.85 * k)
    palm(g, 17.03 * k, 0.095, 16.28, 6.54, k)
    for (let j = 0; j < 5; j++) box(5.15 * k, 0.117, 10 + j * 3.28, 0.123, 0.024, 1.31, 0xe2d7bd)
    // Fountain statue, white veil and blue mantle.
    tri([0, 3.52, 16.15], [k * 0.49, 3.27, 16.05], [k * 0.325, 2.61, 16.17], 0x409fcb)
    tri([0, 3.52, 16.15], [k * 0.325, 2.61, 16.17], [0, 2.61, 16.37], 0x99dcf1)
    tri([0, 3.68, 16.05], [k * 0.19, 3.57, 16.12], [k * 0.22, 3.37, 16.19], chalk)
  }
  box(0, 3.41, 8.71, 11.69, 0.125, 0.23, 0x9f815d)
  box(0, 3.22, 7.44, 6.26, 0.129, 2.47, 0x4c3b35)
  for (const x of [-2, 0, 2]) box(x, 3.143, 7.6, 0.66, 0.062, 0.13, 0xffe8bb)
  // Each water strip uses the shared clock in surfaces.js, without extra meshes.
  for (const [y, r, R] of [
    [1.52, 1.2, 1.68],
    [2.46, 0.76, 1.01],
  ]) {
    ring(20, (a, i) => {
      const p = (t, b) => [
        Math.sin(a + b) * (r + (R - r) * t),
        y + 0.28 * t - 0.99 * t * t,
        16 + Math.cos(a + b) * (r + (R - r) * t),
      ]
      for (let j = 0; j < 5; j++) {
        const t = j * 0.2,
          u = t + 0.2
        quad(p(t, -0.02), p(t, 0.02), p(u, 0.02), p(u, -0.02), i % 3 ? 0xa7e4ee : 0xf7ffff, 12)
      }
      cyl(Math.sin(a) * (r - 0.07), y - 0.27, 16 + Math.cos(a) * (r - 0.07), 0.064, 0.26, bronze, 6, 0.088)
    })
  }
}

// A stone pointed arch in the plane of a vertical transverse rib.
function rib({ quad }, x, y, z, r, h, width, color) {
  for (const k of sides) {
    const p = (t, f) => [x + k * (r + f) * (1 - t * t), y + (h + f) * t, z]
    for (let j = 0; j < 9; j++) {
      const t = j / 9,
        u = (j + 1) / 9
      quad(p(t, 0), p(u, 0), p(u, width), p(t, width), color)
    }
  }
}
function rose(g, x, y, z, r) {
  const p = (a, f, d) => [x + Math.sin(a) * r * f, y + Math.cos(a) * r * f, z + d]
  ring(16, (a, i) => {
    const b = a + tau / 16
    g.tri([x, y, z], p(a, 0.92, 0), p(b, 0.92, 0), i % 2 ? 0x335574 : 0x588795, 8)
    g.quad(p(a, 0.91, 0.01), p(a, 1, 0.01), p(b, 1, 0.01), p(b, 0.91, 0.01), bronze)
    g.tri(p(a, 0.08, 0.018), p(a - 0.042, 0.96, 0.018), p(a + 0.042, 0.96, 0.018), chalk)
    g.quad(p(a, 0.53, 0.025), p(b, 0.53, 0.025), p(b, 0.58, 0.025), p(a, 0.58, 0.025), chalk)
  })
}
export function nave(g, o) {
  const { box, quad, tri, arch, cyl } = g
  const w = o.width / 2,
    d = o.depth / 2
  // Pale plaster within the stone shell, rose glass and a high timber ceiling.
  box(0, 3.875, -d + 0.276, o.width - 0.53, 7.7, 0.029, 0xf2e5d4, 1)
  box(0, 0.077, 0.43, 2.13, 0.019, o.depth - 1.24, 0x832f3b)
  for (const k of sides) {
    box(k * 1.008, 0.089, 0.43, 0.075, 0.012, o.depth - 1.26, 0xcbaa67)
    box(k * (w - 0.27), 4.04, 0, 0.021, 7.45, o.depth - 0.4, 0xebe3d7, 1)
    arch(2.82 * k, 1.47, -d + 0.34, 1.36, 4.25, 0xc5af83, true)
    for (let i = 0; i < 5; i++) {
      const h = 1.87 + i * 0.62
      box(2.82 * k, h, -d + 0.41, 1.2, 0.04, 0.046, gold)
      box(2.82 * k, h, -d + 0.414, 0.034, 0.67, 0.039, 0xf4cb8e)
    }
    for (const z of [-0.62, -0.18, 0.22, 0.69]) {
      box(k * (w - 0.326), 4.36, z * d, 0.06, 3.4, 1.29, 0x4f8191, 8)
      for (let i = -2; i <= 2; i++) box(k * (w - 0.373), 4.36 + i * 0.62, z * d, 0.039, 0.04, 1.32, 0xdab972)
      for (const i of [-0.24, 0.24]) box(k * (w - 0.373), 4.36, z * d + i, 0.04, 3.42, 0.043, 0xf4dbad)
    }
    // Short candlesticks on the existing altar.
    for (const x of [1.24, 1.48]) {
      cyl(x * k, 0.99, -d + 1.31, 0.096, 0.37, bronze, 7, 0.044)
      cyl(x * k, 1.36, -d + 1.31, 0.05, 0.16, chalk, 6)
    }
    for (const z of [-3.64, 3.64]) {
      for (const h of [0.18, 0.45, 3.96, 4.23]) cyl(k * 2.65, h, z, 0.241, 0.14, 0xa69071, 10, 0.26)
      box(k * 2.65, 5.87, z, 0.376, 3.02, 0.3, chalk)
      rib(g, (k * (w + 2.65)) / 2, 4.2, z, (w - 2.65) / 2, 2.61, 0.21, chalk)
    }
    quad([0, 7.74, -d], [0, 7.74, d], [k * w, 6.89, d], [k * w, 6.89, -d], 0x583524, 4)
  }
  for (const z of [-3.64, 3.64]) {
    rib(g, 0, 4.21, z, 2.54, 2.86, 0.26, chalk)
    rib(g, 0, 4.21, z + 0.01, 2.5, 2.82, 0.059, bronze)
  }
  rose(g, 0, 6.13, -d + 0.33, 0.82)
  for (let j = -1; j <= 1; j++) {
    cyl(0, 5.95, j * 3, 0.031, 1.72, bronze, 6)
    cyl(0, 5.88, j * 3, 0.38, 0.14, bronze, 10, 0.14)
    cyl(0, 5.68, j * 3, 0.179, 0.199, 0xffedc4, 9, 0.29)
  }
}

export function districtChurch(g, o) {
  const { box, tri, quad, rock, cyl } = g
  const d = o.depth / 2
  // Deeply recessed porch with a pitched archivolt, weather courses and belfry.
  const ash = 0xb1a28c,
    trim = 0xd8c5a7
  for (const k of sides) {
    const x = 2.29 * k
    tri([0, 5.72, d + 0.668], [0, 7.27, d + 0.668], [x, 4.07, d + 0.668], ash, 9)
    tri([0, 5.72, d + 0.668], [x, 4.07, d + 0.668], [x, 5.73, d + 0.668], ash, 9)
    quad([x, 4.22, d + 0.697], [x, 4.49, d + 0.697], [0, 7.62, d + 0.697], [0, 7.31, d + 0.697], trim)
    box(x, 3.64, d + 0.497, 0.51, 7.25, 0.48, ash, 9)
    for (const i of [0, 1, 2]) {
      const r = 1.741 + i * 0.124
      cyl(k * r, 0, d + 0.65, 0.078, 3.16, trim, 8)
      rib(g, 0, 3.15, d + 0.76 - i * 0.038, r, 2.37 + i * 0.19, 0.094, i % 2 ? 0x9a836b : trim)
    }
    for (const v of [0, 1]) {
      const u = k * (v ? 6.37 : 2.18),
        y = v ? 8.62 : 16.05
      box(u, y - 1.12, d + 0.58, 0.42, 2.25, 0.44, 0x968978, 9)
      for (const f of [-0.97, -0.15, 0.06]) box(u, y + f, d + 0.58, 0.56, 0.12, 0.58, trim)
      cyl(u, y + 0.12, d + 0.58, 0.287, 1.52, ash, 6, 0.015)
    }
    for (let j = 0; j < 4; j++) {
      const x = k * (2.82 + j * 1.08),
        y = 11.64 - Math.abs(x) * 0.551
      box(x, y - 0.18, d + 0.19, 1.14, 0.16, 0.23, ash, 9)
    }
    // Rising hedges and lamps along the steps.
    for (let j = 0; j < 7; j++) {
      const z = d + 0.69 + j * 0.997,
        y = -0.207 * j
      box(4.67 * k, y + 0.09, z, 3.95, 0.29, 1.01, 0x67823c, 6)
      rock(k * 4.18, y + 0.47, z, 0.43, 0.43, 0.69, 0x53772c)
      for (let t = 0; t < 3; t++)
        rock(
          k * (2.77 + 0.16 * Math.sin(t * 7)),
          y + 0.29,
          z + 0.29 * t,
          0.088,
          0.093,
          0.101,
          j % 2 ? 0xffbc47 : 0xe35856,
        )
    }
    for (const j of [1.07, 5.47]) {
      const y = -j * 0.207
      cyl(k * 3.03, y, d + j, 0.056, 2.01, 0x616462, 7)
      cyl(k * 3.03, y + 2, d + j, 0.22, 0.093, 0x293633, 8, 0.14)
      cyl(k * 3.03, y + 2.09, d + j, 0.129, 0.281, 0xffedcd, 8, 0.185)
      cyl(k * 3.03, y + 2.37, d + j, 0.211, 0.148, 0x323d3b, 8, 0.02)
    }
  }
  for (let j = -3; j <= 3; j++) rose(g, 0.557 * j, 15.87, d + 0.823, 0.202)
  for (const x of [-1.14, 0, 1.14]) {
    for (const k of sides) box(x + k * 0.259, 12.74, d + 0.869, 0.057, 2.96, 0.07, trim)
    for (let j = 0; j < 4; j++) box(x, 11.36 + 0.319 * j, d + 0.885, 0.44, 0.071, 0.052, ash)
  }
}
export function kottar(g, o) {
  const { box, quad, tri, cyl, arch } = g
  const d = o.depth / 2,
    w = o.width / 2
  for (const k of sides) {
    // The long, red-roofed white church has a single tall campanile.
    quad(
      [k * (w + 0.08), 7.9, d + 0.28],
      [k * (w + 0.08), 7.9, -d - 0.3],
      [0, 11.77, -d - 0.3],
      [0, 11.77, d + 0.28],
      0xc45732,
      2,
    )
    for (let i = -2; i <= 2; i++) {
      const z = i * 2.32
      box(k * w, 4.39, z, 0.53, 8.6, 0.42, chalk, 1)
      cyl(k * w, 8.67, z, 0.42, 1.31, chalk, 6, 0.037)
    }
    for (const h of [7.55, 7.88]) box(0, h, d + 0.35, 11.77, 0.15, 0.37, chalk)
    for (let i = 0; i < 3; i++) {
      const x = k * (2.94 + i * 1.19)
      box(x, 5.28, d + 0.28, 0.19, 5.12, 0.23, chalk)
      cyl(x, 7.83, d + 0.28, 0.243, 1.22, chalk, 5, 0.013)
    }
    if (k > 0) {
      box(4.52, 2.11, d + 0.515, 2.18, 4.24, 2.18, chalk, 1)
      arch(4.52, 0.7, d + 1.64, 1.21, 3.03, bronze, true)
    }
    // Scalloped front parapet.
    for (let j = 0; j < 9; j++) {
      const p = (t, y) => [k * t * 3.1, y + 0.52 * Math.sin(t * 3.14) - 1.86 * t, d + 0.43]
      const t = j / 9,
        u = t + 1 / 9
      quad(p(t, 9.38), p(u, 9.38), p(u, 11.96), p(t, 11.96), chalk)
      quad(p(t, 11.96), p(u, 11.96), p(u, 12.09), p(t, 12.09), 0xe4be82)
    }
  }
  rose(g, 0, 10.02, d + 0.47, 1.06)
  const x = 4.52
  for (let j = 0; j < 3; j++) {
    const y = 4.13 + j * 3.74,
      r = 1.09 - 0.11 * j
    box(x, y + 1.81, d + 0.51, r * 2, 3.74, r * 2, chalk, 1)
    box(x, y + 3.69, d + 0.51, r * 2 + 0.27, 0.246, r * 2 + 0.27, 0xffedb8)
    arch(x, y + 0.43, d + 0.59 + r, r, 2.86, bronze, true)
    for (const k of sides) box(x + k * r * 0.91, y + 1.81, d + 0.49 + r, 0.21, 3.6, 0.28, chalk)
  }
  cyl(x, 15.34, d + 0.49, 1.01, 2.88, chalk, 8, 0.16)
  for (const [u, y, z] of [
    [x, 18.28, d + 0.49],
    [0, 12.02, d + 0.37],
  ]) {
    box(u, y + 0.49, z, 0.092, 1.21, 0.1, bronze)
    box(u, y + 0.73, z, 0.79, 0.092, 0.1, bronze)
  }
}
