import { weapons } from './arsenal.js'
// Player rig. Each moving part is one indexed mesh, including its straps,
// seams, fittings and fabric folds. Coordinates are in metres, forward is -Z.
import * as T from './three.js'
import { height, clamp, mix, diff, TAU } from './island.js'
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const down = V(0, -1, 0)
const black = 0x101117,
  graphite = 0x363a39,
  shadow = 0x101219,
  cloth = 0x383f41,
  seam = 0x575749,
  skin = 0xb47a56,
  highlight = 0xc89067,
  skinLow = 0x995d44,
  gold = 0xad8554,
  brass = 0xa56723,
  steel = 0x98a5af,
  ice = 0xe7f4fc,
  leather = 0x372d2c,
  sole = 0x16151a
const { sin, cos, PI } = Math

// Sweep elliptical cross-sections. Multiple rings at each joint keep the
// outline rounded without a separate draw call for every individual detail.
class Parts {
  constructor() {
    this.xyz = []
    this.colors = []
    this.index = []
  }
  form(rings, c, x = 0, z = 0, n = 16, fold = 0) {
    const start = this.xyz.length / 3,
      col = new T.Color(c)
    for (let i = 0; i < rings.length; i++) {
      const [y, w, d, shift = 0, side = 0] = rings[i]
      for (let j = 0; j < n; j++) {
        const t = (TAU * j) / n
        const strain = 1 + fold * (sin(5 * t + 0.78 * i) + 0.57 * cos(8 * t + i))
        this.xyz.push(
          x + side + sin(t) * w * strain,
          y + fold * 0.08 * cos(t * 3 + i),
          z + shift + cos(t) * d * strain,
        )
        const shade = 1 + fold * 2 * sin(4 * t + i)
        this.colors.push(col.r * shade, col.g * shade, col.b * shade)
        if (i) {
          const a = start + (i - 1) * n + j,
            b = start + (i - 1) * n + ((j + 1) % n)
          this.index.push(a, b, b + n, a, b + n, a + n)
        }
      }
    }
    return this
  }
  block(x, y, z, w, h, d, c, tilt = 0) {
    const a = this.xyz.length / 3,
      col = new T.Color(c)
    // A rounded rectangle with bevels at both ends.
    const r = Math.min(w, h, d) * 0.22,
      W = w / 2,
      H = h / 2,
      D = d / 2
    let layer = 0
    for (const [v, s] of [
      [-H, 0.55],
      [-H + r, 1],
      [H - r, 1],
      [H, 0.55],
    ]) {
      for (let j = 0; j < 12; j++) {
        const corner = Math.floor(j / 3),
          t = (corner * PI) / 2 + ((j % 3) * PI) / 4
        const u = (corner < 2 ? 1 : -1) * (W - r) + r * sin(t) * s
        const p = (corner === 0 || corner === 3 ? 1 : -1) * (D - r) + r * cos(t) * s
        this.xyz.push(x + u * cos(tilt) - v * sin(tilt), y + u * sin(tilt) + v * cos(tilt), z + p)
        this.colors.push(col.r, col.g, col.b)
        if (layer) {
          const q = a + 12 * (layer - 1) + j,
            b = a + 12 * (layer - 1) + ((j + 1) % 12)
          this.index.push(q, b, b + 12, q, b + 12, q + 12)
        }
      }
      layer++
    }
    for (let j = 1; j < 11; j++) this.index.push(a, a + j + 1, a + j, a + 36, a + 36 + j, a + 37 + j)
    return this
  }
  // Tapered bundles and trim can curve in any direction. Maintain a
  // continuous cross-section frame to keep a strand from twisting.
  tube(points, color, depth = 1, n = 7) {
    const base = this.xyz.length / 3
    let axis = V(0, 0, 1)
    const line = points.map((q) => V(...q))
    for (let i = 0; i < line.length; i++) {
      const dir = line[Math.min(line.length - 1, i + 1)]
        .clone()
        .sub(line[Math.max(0, i - 1)])
        .normalize()
      if (Math.abs(axis.dot(dir)) > 0.975) axis = Math.abs(dir.x) < 0.8 ? V(1, 0, 0) : V(0, 1, 0)
      const side = V().crossVectors(axis, dir).normalize()
      axis = V().crossVectors(dir, side).normalize()
      const r = points[i][3]
      const c = new T.Color(points[i][4] ?? color)
      for (let j = 0; j < n; j++) {
        const t = (j * TAU) / n,
          u = line[i]
            .clone()
            .addScaledVector(side, cos(t) * r)
            .addScaledVector(axis, sin(t) * r * depth)
        this.xyz.push(u.x, u.y, u.z)
        this.colors.push(c.r, c.g, c.b)
        if (i) {
          const a = base + (i - 1) * n + j,
            b = base + (i - 1) * n + ((j + 1) % n)
          this.index.push(a, b, b + n, a, b + n, a + n)
        }
      }
    }
    return this
  }
  mesh(parent, material) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.index)
    g.computeVertexNormals()
    const ob = new T.Mesh(g, material || new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
    parent.add(ob)
    return ob
  }
}
// Sewn canvas bag, webbing, pockets and a rolled collar. These are part
// of the torso mesh and never require another joint or a separate pass.
function fieldPack(b, accent) {
  const canvas = 0x65644e,
    web = 0x47483b,
    edge = 0x34372d
  b.form(
    [
      [0.449, 0.121, 0.103],
      [0.479, 0.139, 0.112],
      [0.533, 0.108, 0.089],
      [0.535, 0.084, 0.079],
    ],
    cloth,
    0,
    0,
    18,
    0.028,
  )
  b.form(
    [
      [0.039, 0.065, 0.039],
      [0.06, 0.132, 0.097],
      [0.1, 0.147, 0.109],
      [0.19, 0.152, 0.11],
      [0.364, 0.145, 0.092],
      [0.428, 0.129, 0.087],
      [0.461, 0.089, 0.061],
      [0.472, 0, 0],
    ],
    canvas,
    0,
    0.173,
    18,
    0.037,
  )
  b.form(
    [
      [0.086, 0.066, 0.032],
      [0.112, 0.116, 0.057],
      [0.236, 0.12, 0.056],
      [0.278, 0.1, 0.041],
      [0.286, 0.038, 0.014],
    ],
    web,
    0,
    0.259,
    16,
    0.026,
  )
  b.block(0, 0.227, 0.306, 0.195, 0.018, 0.019, edge)
  b.block(0.066, 0.219, 0.32, 0.012, 0.033, 0.009, steel)
  b.block(0, 0.358, 0.272, 0.115, 0.054, 0.012, edge)
  b.block(0, 0.357, 0.279, 0.099, 0.037, 0.008, accent)
  for (const s of [-1, 1]) {
    b.tube(
      [
        [s * 0.097, 0.205, -0.109, 0.019],
        [s * 0.12, 0.369, -0.123, 0.036],
        [s * 0.126, 0.485, -0.079, 0.036],
        [s * 0.112, 0.51, 0.01, 0.035],
        [s * 0.104, 0.435, 0.147, 0.037],
        [s * 0.086, 0.39, 0.246, 0.029],
      ],
      web,
      0.49,
      8,
    )
    b.block(s * 0.124, 0.338, -0.132, 0.054, 0.035, 0.02, edge)
    b.block(s * 0.094, 0.329, 0.254, 0.023, 0.163, 0.023, web, s * 0.139)
    b.block(s * 0.092, 0.3, 0.275, 0.037, 0.052, 0.014, edge)
    b.block(s * 0.092, 0.307, 0.286, 0.026, 0.012, 0.011, 0x8d8e78)
    b.form(
      [
        [0.084, 0.033, 0.031],
        [0.098, 0.043, 0.066],
        [0.204, 0.043, 0.065],
        [0.227, 0.036, 0.057],
        [0.237, 0, 0],
      ],
      canvas,
      s * 0.14,
      0.17,
      12,
      0.015,
    )
    b.block(s * 0.175, 0.183, 0.165, 0.024, 0.032, 0.124, web)
  }
  // Rolled weatherproof cover strapped across the lower pack.
  b.tube(
    [
      [-0.184, 0.082, 0.281, 0],
      [-0.183, 0.082, 0.281, 0.052],
      [-0.16, 0.082, 0.281, 0.056],
      [0, 0.082, 0.283, 0.052],
      [0.159, 0.082, 0.281, 0.056],
      [0.183, 0.082, 0.281, 0.052],
      [0.184, 0.082, 0.281, 0],
    ],
    0x84745a,
    1,
    14,
  )
  for (const s of [-1, 1]) {
    b.tube(
      [
        [s * 0.081, 0.082, 0.281, 0.054],
        [s * 0.11, 0.082, 0.281, 0.056],
      ],
      edge,
      1,
      14,
    )
    b.block(s * 0.094, 0.079, 0.338, 0.027, 0.024, 0.006, 0x988868)
    b.block(s * 0.157, 0.037, 0.072, 0.095, 0.117, 0.078, 0x494535)
    b.block(s * 0.157, 0.064, 0.115, 0.099, 0.042, 0.02, edge)
    b.block(s * 0.157, 0.054, 0.126, 0.023, 0.028, 0.006, 0x908267)
  }
  b.tube(
    [
      [0.143, 0.172, 0.202, 0.019],
      [0.16, 0.354, 0.209, 0.018],
      [0.16, 0.396, 0.21, 0.012],
      [0.16, 0.623, 0.22, 0.004],
    ],
    graphite,
  )
  for (const y of [0.144, 0.177]) b.block(0, y, 0.317, 0.184, 0.019, 0.008, canvas)
}
function jacket(root, accent) {
  const b = new Parts()
  b.form(
    [
      [-0.127, 0.055, 0.056],
      [-0.09, 0.16, 0.118],
      [-0.025, 0.181, 0.129],
      [0.056, 0.168, 0.127],
      [0.1, 0.144, 0.101],
    ],
    graphite,
    0,
    0,
    28,
    0.02,
  )
  b.form(
    [
      [-0.06, 0.178, 0.15],
      [-0.048, 0.19, 0.154],
      [-0.019, 0.193, 0.157],
      [0.012, 0.176, 0.133],
      [0.038, 0.184, 0.143],
      [0.068, 0.174, 0.137],
      [0.09, 0.186, 0.146],
      [0.105, 0.172, 0.134],
      [0.14, 0.166, 0.127],
      [0.23, 0.171, 0.126],
      [0.316, 0.191, 0.143],
      [0.384, 0.207, 0.148],
      [0.428, 0.203, 0.128],
      [0.479, 0.17, 0.101],
      [0.503, 0.098, 0.078],
      [0.514, 0.066, 0.076],
    ],
    cloth,
    0,
    0,
    32,
    0.029,
  )
  b.form(
    [
      [-0.053, 0.183, 0.152],
      [-0.04, 0.193, 0.16],
      [-0.022, 0.192, 0.159],
    ],
    shadow,
    0,
    0,
    32,
    0.024,
  )
  b.form(
    [
      [0.458, 0.082, 0.087],
      [0.526, 0.066, 0.075, -0.016],
      [0.618, 0.071, 0.072, -0.032],
    ],
    skin,
    0,
    0,
    20,
  )
  fieldPack(b, accent)
  for (const s of [-1, 1]) {
    b.tube(
      [
        [s * 0.172, 0.468, 0.047, 0.012],
        [s * 0.169, 0.407, 0.115, 0.011],
        [s * 0.166, 0.337, 0.088, 0.01],
        [s * 0.184, 0.312, 0, 0.009],
        [s * 0.161, 0.36, -0.096, 0.008],
        [s * 0.151, 0.468, -0.066, 0.01],
      ],
      0x3c3a3b,
    )
    b.tube(
      [
        [s * 0.06, 0.033, 0.139, 0.008],
        [s * 0.117, 0.158, 0.1, 0.011],
        [s * 0.141, 0.224, 0.084, 0.009],
        [s * 0.15, 0.296, 0.093, 0.004],
      ],
      accent,
    )
    b.tube(
      [
        [s * 0.045, 0.49, -0.095, 0.007],
        [s * 0.05, 0.415, -0.147, 0.005],
        [s * 0.068, 0.304, -0.15, 0.004],
        [s * 0.056, 0.263, -0.149, 0.005],
      ],
      seam,
    )
    b.block(s * 0.056, 0.255, -0.149, 0.01, 0.035, 0.01, accent)
    b.block(s * 0.147, 0.196, -0.075, 0.011, 0.138, 0.026, seam, s * -0.15)
  }
  b.tube(
    [
      [0, 0.018, -0.146, 0.006],
      [0, 0.21, -0.134, 0.004],
      [0, 0.365, -0.151, 0.005],
      [0, 0.48, -0.111, 0.004],
    ],
    0x5d5551,
  )
  b.block(0.104, 0.381, -0.126, 0.06, 0.012, 0.011, accent, 0.57)
  b.block(0.114, 0.368, -0.124, 0.034, 0.008, 0.016, ice, 0.57)
  return b.mesh(root)
}

function portrait(parent) {
  const b = new Parts()
  b.form(
    [
      [-0.028, 0.023, 0.023, -0.091],
      [-0.021, 0.047, 0.058, -0.062],
      [0.003, 0.071, 0.079, -0.044],
      [0.021, 0.082, 0.096, -0.033],
      [0.049, 0.09, 0.103, -0.029],
      [0.076, 0.098, 0.11, -0.022],
      [0.107, 0.097, 0.106, -0.014],
      [0.13, 0.101, 0.117, -0.008],
      [0.161, 0.1, 0.111],
      [0.194, 0.08, 0.093],
      [0.215, 0.039, 0.048],
      [0.218, 0, 0],
    ],
    skin,
    0,
    0,
    28,
  )
  b.form(
    [
      [0.046, 0.011, 0.008, -0.131],
      [0.059, 0.022, 0.024, -0.136],
      [0.069, 0.015, 0.022, -0.135],
      [0.11, 0.009, 0.015, -0.112],
    ],
    skin,
    0,
    0,
    12,
  )
  b.tube(
    [
      [-0.032, 0.023, -0.123, 0.001],
      [0, 0.024, -0.131, 0.004],
      [0.031, 0.026, -0.124, 0.001],
    ],
    0x6b3730,
  )
  b.tube(
    [
      [-0.023, 0.017, -0.124, 0.001],
      [0, 0.016, -0.13, 0.003],
      [0.023, 0.018, -0.124, 0.001],
    ],
    skinLow,
  )
  for (const s of [-1, 1]) {
    b.form(
      [
        [0.036, 0.01, 0.01],
        [0.057, 0.019, 0.023],
        [0.092, 0.022, 0.026],
        [0.11, 0.013, 0.017],
        [0.114, 0, 0],
      ],
      skin,
      s * 0.094,
      -0.001,
      12,
    )
    b.block(s * 0.113, 0.065, -0.006, 0.007, 0.028, 0.014, skinLow)
    b.block(s * 0.109, 0.044, -0.014, 0.012, 0.016, 0.012, gold)
    const face = (y, z, r, c, angle = 0) =>
      b.tube(
        [
          [s * 0.014, y, -0.123 + z, 0.001],
          [s * 0.038, y + angle, -0.119 + z, r],
          [s * 0.068, y + angle * 1.3, -0.098 + z, 0.001],
        ],
        c,
        0.78,
      )
    face(0.084, -0.003, 0.008, 0xefd5bd, 0.004)
    face(0.09, -0.005, 0.004, 0x4f281e, 0.005)
    face(0.106, -0.004, 0.009, 0x281a19, 0.008)
    b.block(s * 0.039, 0.088, -0.125, 0.012, 0.013, 0.009, 0x251818)
    b.block(s * 0.036, 0.091, -0.13, 0.003, 0.003, 0.002, ice)
    b.tube(
      [
        [s * 0.087, 0.081, -0.048, 0.006],
        [s * 0.085, 0.051, -0.057, 0.008],
        [s * 0.061, 0.009, -0.099, 0.007],
        [s * 0.026, -0.014, -0.119, 0.008],
        [0, -0.016, -0.123, 0.006],
      ],
      0x50312a,
      0.59,
    )
  }
  // Short hair at the nape, close-fitting cap and a curved, stitched peak.
  const hair = 0x261e1b,
    cap = 0x3c403d,
    piping = 0x595d56
  b.form(
    [
      [0.018, 0.043, 0.028, 0.051],
      [0.044, 0.081, 0.062, 0.042],
      [0.104, 0.105, 0.094, 0.022],
      [0.154, 0.102, 0.103, 0.009],
      [0.19, 0.071, 0.062],
    ],
    hair,
    0,
    0,
    20,
    0.024,
  )
  b.form(
    [
      [0.117, 0.099, 0.115],
      [0.126, 0.111, 0.13],
      [0.155, 0.113, 0.132],
      [0.193, 0.1, 0.12],
      [0.226, 0.069, 0.084],
      [0.242, 0.024, 0.031],
      [0.243, 0, 0],
    ],
    cap,
    0,
    -0.004,
    24,
    0.012,
  )
  b.form(
    [
      [0.117, 0.108, 0.127],
      [0.128, 0.113, 0.133],
      [0.137, 0.113, 0.132],
    ],
    0x2b302e,
    0,
    -0.004,
    24,
  )
  b.block(0, 0.128, 0.129, 0.102, 0.022, 0.012, piping)
  b.block(0.032, 0.128, 0.136, 0.023, 0.024, 0.008, brass)
  for (let i = -5; i <= 5; i++) {
    const t = i / 5,
      y = 0.137 - 0.023 * t * t,
      z = -0.224 + 0.076 * t * t
    b.tube(
      [
        [t * 0.084, y + 0.005, -0.074, 0.012],
        [t * 0.101, y, z + 0.026, 0.012],
        [t * 0.099, y - 0.002, z, 0.011],
      ],
      cap,
      0.37,
      6,
    )
  }
  for (const s of [-1, 1]) {
    b.tube(
      [
        [s * 0.06, 0.135, 0.107, 0.002],
        [s * 0.056, 0.201, 0.089, 0.002],
        [s * 0.036, 0.232, 0.051, 0.002],
        [0, 0.244, 0, 0.002],
      ],
      piping,
      1,
      4,
    )
    b.tube(
      [
        [s * 0.1, 0.134, -0.029, 0.013],
        [s * 0.098, 0.099, -0.035, 0.008],
        [s * 0.097, 0.071, -0.038, 0.004],
      ],
      hair,
    )
    b.tube(
      [
        [s * 0.006, 0.088, -0.145, 0.009],
        [s * 0.039, 0.089, -0.134, 0.024],
        [s * 0.076, 0.094, -0.107, 0.021],
        [s * 0.086, 0.098, -0.082, 0.008],
      ],
      0x212a2c,
      0.56,
      10,
    )
    b.tube(
      [
        [s * 0.082, 0.094, -0.097, 0.006],
        [s * 0.102, 0.103, -0.045, 0.005],
        [s * 0.107, 0.098, 0.003, 0.004],
      ],
      graphite,
    )
  }
  b.block(0, 0.094, -0.141, 0.034, 0.007, 0.009, steel)
  return b.mesh(parent)
}

function outfit(parent, s, accent) {
  const upper = new Parts(),
    lower = new Parts()
  upper.form(
    [
      [-0.333, 0.022, 0.024],
      [-0.308, 0.046, 0.052],
      [-0.265, 0.049, 0.051],
      [-0.213, 0.055, 0.061, -0.002],
      [-0.164, 0.059, 0.074, -0.008],
      [-0.116, 0.062, 0.069, 0.001],
      [-0.079, 0.079, 0.078],
      [0.005, 0.079, 0.083],
      [0.044, 0.067, 0.076],
      [0.068, 0.044, 0.055],
      [0.079, 0.006, 0.018],
    ],
    skin,
    0,
    0,
    22,
  )
  // Fabric sits over the shoulder and ends in a double rolled sleeve.
  upper.form(
    [
      [-0.204, 0.062, 0.064],
      [-0.196, 0.076, 0.078],
      [-0.184, 0.08, 0.087],
      [-0.163, 0.073, 0.084],
      [-0.113, 0.082, 0.086],
      [-0.058, 0.092, 0.097],
      [0.004, 0.093, 0.095],
      [0.052, 0.077, 0.082],
      [0.081, 0.046, 0.049],
      [0.088, 0, 0],
    ],
    0x535747,
    0,
    -0.004,
    18,
    0.033,
  )
  upper.form(
    [
      [-0.203, 0.073, 0.08],
      [-0.186, 0.081, 0.089],
    ],
    seam,
    0,
    -0.004,
    18,
  )
  upper.block(s * 0.088, -0.074, 0, 0.012, 0.083, 0.085, graphite)
  upper.block(s * 0.096, -0.065, 0, 0.009, 0.012, 0.064, accent)
  upper.block(s * 0.096, -0.086, 0, 0.009, 0.008, 0.043, 0xc3b49a)
  lower.form(
    [
      [-0.279, 0.036, 0.034],
      [-0.211, 0.039, 0.042],
      [-0.14, 0.047, 0.054],
      [-0.069, 0.058, 0.059, 0.004],
      [-0.018, 0.052, 0.05],
      [0.023, 0.042, 0.041],
      [0.048, 0, 0],
    ],
    skin,
    0,
    0,
    20,
  )
  lower.form(
    [
      [-0.278, 0.044, 0.043],
      [-0.238, 0.047, 0.05],
      [-0.216, 0.048, 0.046],
      [-0.157, 0.052, 0.057],
      [-0.148, 0.049, 0.057],
    ],
    cloth,
  )
  lower.form(
    [
      [-0.185, 0.055, 0.058],
      [-0.171, 0.056, 0.06],
    ],
    accent,
  )
  lower.form(
    [
      [-0.248, 0.052, 0.053],
      [-0.226, 0.054, 0.056],
    ],
    seam,
  )
  lower.block(0.044 * s, -0.202, 0.002, 0.022, 0.064, 0.065, black)
  lower.block(0.057 * s, -0.2, 0.002, 0.012, 0.044, 0.042, s < 0 ? steel : brass)
  lower.form(
    [
      [-0.329, 0.024, 0.025],
      [-0.316, 0.046, 0.049],
      [-0.279, 0.045, 0.056],
      [-0.255, 0.038, 0.036],
    ],
    shadow,
  )
  for (let i = 0; i < 4; i++)
    lower.block(
      0.012 * s,
      -0.321,
      0.029 - 0.019 * i,
      0.053,
      0.042,
      0.018,
      i === 3 ? skinLow : leather,
      s * 0.24,
    )
  lower.block(-s * 0.037, -0.288, -0.01, 0.024, 0.061, 0.026, skin, s * 0.58)
  const thigh = new Parts()
  thigh.form(
    [
      [-0.461, 0.067, 0.073],
      [-0.411, 0.083, 0.089],
      [-0.389, 0.083, 0.087],
      [-0.366, 0.094, 0.093],
      [-0.358, 0.082, 0.08],
      [-0.31, 0.089, 0.085],
      [-0.287, 0.093, 0.093],
      [-0.267, 0.086, 0.092],
      [-0.203, 0.092, 0.106],
      [-0.123, 0.101, 0.121],
      [-0.031, 0.103, 0.125],
      [0.022, 0.095, 0.115],
    ],
    graphite,
    0,
    0,
    22,
    0.03,
  )
  thigh.form(
    [
      [-0.281, 0.099, 0.104],
      [-0.255, 0.098, 0.107],
    ],
    shadow,
  )
  thigh.form(
    [
      [-0.175, 0.104, 0.119],
      [-0.156, 0.109, 0.124],
    ],
    shadow,
  )
  thigh.block(0.09 * s, -0.207, 0.019, 0.055, 0.151, 0.162, 0x2a2c32, s * 0.052)
  thigh.block(0.111 * s, -0.169, 0.018, 0.039, 0.059, 0.167, cloth)
  thigh.block(0.093 * s, -0.167, 0.104, 0.034, 0.024, 0.012, s > 0 ? accent : seam)
  thigh.tube(
    [
      [0.084 * s, -0.104, 0.082, 0.004],
      [0.071 * s, -0.22, 0.091, 0.004],
      [0.064 * s, -0.36, 0.066, 0.003],
    ],
    seam,
  )
  const shin = new Parts()
  shin.form(
    [
      [-0.407, 0.063, 0.068],
      [-0.322, 0.06, 0.077, 0.012],
      [-0.308, 0.073, 0.079, 0.013],
      [-0.264, 0.068, 0.071, 0.014],
      [-0.25, 0.08, 0.085, 0.012],
      [-0.22, 0.074, 0.085, 0.013],
      [-0.183, 0.072, 0.08, 0.011],
      [-0.104, 0.082, 0.089, 0.007],
      [-0.068, 0.077, 0.084],
      [-0.043, 0.087, 0.09],
      [-0.016, 0.081, 0.084],
      [0.03, 0.075, 0.082],
      [0.057, 0.04, 0.051],
    ],
    graphite,
    0,
    0,
    20,
    0.045,
  )
  shin.form(
    [
      [-0.111, 0.083, 0.091],
      [-0.103, 0.089, 0.098],
      [-0.062, 0.085, 0.095],
    ],
    black,
  )
  shin.block(0, -0.019, -0.081, 0.118, 0.138, 0.059, 0x232325)
  shin.form(
    [
      [-0.432, 0.064, 0.075],
      [-0.353, 0.072, 0.078],
      [-0.337, 0.079, 0.084],
      [-0.276, 0.077, 0.083],
      [-0.264, 0.075, 0.086],
    ],
    leather,
  )
  for (let i = 0; i < 3; i++) {
    shin.block(0, -0.289 - i * 0.041, -0.081, 0.099, 0.012, 0.014, 0x695340, 0.12 * (i - 1))
    shin.block(0, -0.289 - i * 0.041, 0.081, 0.103, 0.017, 0.017, black)
  }
  const boot = new Parts()
  boot.form(
    [
      [-0.113, 0, 0, -0.054],
      [-0.112, 0.061, 0.132, -0.054],
      [-0.089, 0.071, 0.149, -0.057],
      [-0.073, 0.074, 0.151, -0.057],
    ],
    sole,
    0,
    0,
    22,
  )
  boot.form(
    [
      [-0.074, 0.071, 0.149, -0.057],
      [-0.035, 0.071, 0.14, -0.052],
      [-0.022, 0.07, 0.128, -0.04],
      [0.008, 0.065, 0.096, -0.013],
      [0.043, 0.065, 0.078],
      [0.082, 0.066, 0.077],
    ],
    leather,
    0,
    0,
    24,
  )
  boot.block(0, -0.044, 0.077, 0.105, 0.046, 0.017, sole)
  boot.block(0, -0.021, 0.085, 0.066, 0.011, 0.009, accent)
  return {
    s,
    upper: upper.mesh(parent),
    lower: lower.mesh(parent),
    thigh: thigh.mesh(parent),
    shin: shin.mesh(parent),
    boot: boot.mesh(parent),
  }
}
// Analytic two-bone inverse kinematics. The pole specifies the bend direction,
// so elbows fold outwards and feet can follow uneven terrain during a stride.
export function solveJoint(a, b, pole, l1, l2) {
  const dir = b.clone().sub(a),
    d = clamp(dir.length(), Math.abs(l1 - l2) + 0.0001, l1 + l2 - 0.0001)
  dir.normalize()
  const side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize()
  const projection = (d * d + l1 * l1 - l2 * l2) / (2 * d)
  return a
    .clone()
    .addScaledVector(dir, projection)
    .addScaledVector(side, Math.sqrt(Math.max(0, l1 * l1 - projection * projection)))
}
function place(bone, a, b, length) {
  const d = b.clone().sub(a)
  bone.position.copy(a)
  bone.scale.y = d.length() / length
  bone.quaternion.setFromUnitVectors(down, d.normalize())
}
function weapon(root) {
  const b = new Parts()
  b.block(0, 0.017, -0.22, 0.089, 0.088, 0.371, 0x212c32)
  b.block(0, 0.018, 0.031, 0.071, 0.121, 0.199, black)
  b.block(0, 0.109, -0.206, 0.063, 0.085, 0.127, 0x455056)
  b.block(0, 0.067, -0.254, 0.062, 0.026, 0.286, steel)
  b.block(0, -0.047, -0.137, 0.073, 0.133, 0.078, black)
  const grip = b.mesh(root)
  const long = new Parts()
  long.block(0, 0.023, -0.472, 0.071, 0.077, 0.248, graphite)
  long.block(0, 0.023, -0.675, 0.037, 0.042, 0.163, black)
  long.block(0, 0.023, -0.76, 0.06, 0.063, 0.088, steel)
  for (let i = 0; i < 6; i++) long.block(0, 0.023, -0.38 - i * 0.034, 0.079, 0.084, 0.015, black)
  long.block(0, 0.024, 0.145, 0.039, 0.064, 0.189, graphite)
  long.block(0, 0.021, 0.228, 0.062, 0.118, 0.054, black)
  long.block(0, 0.064, -0.203, 0.087, 0.014, 0.21, brass)
  long.block(0, 0.022, -0.657, 0.052, 0.049, 0.022, gold)
  for (const k of [-1, 1]) {
    long.block(k * 0.041, 0.036, -0.497, 0.011, 0.024, 0.189, 0xc8432c)
    long.block(k * 0.032, 0.043, 0.197, 0.008, 0.061, 0.082, 0x329abb)
  }
  const tip = new T.Group()
  grip.add(tip)
  const mag = new Parts().block(0, 0, 0, 0.06, 0.155, 0.074, black).mesh(grip)
  const flame = new Parts()
  flame.tube(
    [
      [0, 0, 0.012, 0.012],
      [0, 0, -0.024, 0.035],
      [0, 0, -0.094, 0.018, gold],
      [0, 0, -0.151, 0.001, 0xbf4803],
    ],
    0xfff5ce,
    1,
    9,
  )
  for (let i = 0; i < 7; i++) {
    const t = (i * TAU) / 7,
      x = sin(t),
      y = cos(t),
      length = 0.066 + 0.026 * sin(i * 11)
    flame.tube(
      [
        [0, 0, -0.016, 0.008],
        [x * 0.026, y * 0.026, -0.045, 0.016, gold],
        [x * length, y * length, -0.058 - i * 0.01, 0.0001, 0xb83a01],
      ],
      0xfff7c3,
      0.74,
      5,
    )
  }
  const flare = flame.mesh(
    tip,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const optic = new Parts()
  optic.block(0, 0.094, -0.203, 0.052, 0.082, 0.09, black)
  optic.block(0, 0.155, -0.203, 0.078, 0.078, 0.26, steel)
  optic.block(0, 0.155, -0.065, 0.084, 0.084, 0.04, graphite)
  optic.block(0, 0.155, -0.039, 0.055, 0.055, 0.02, brass)
  return { grip, long: long.mesh(grip), mag, tip, flare, optic: optic.mesh(grip) }
}
// Contact, loaded knee, toe-off, passing, recovery, heel strike.
// Each row is [phase, forward travel, clearance, toe angle]. Shorter contact
// and greater heel recovery distinguish the running gait from walking.
const walkCycle = [
  [0, 0.31, 0, 0.14],
  [0.18, 0.085, 0, 0],
  [0.43, -0.26, 0.009, -0.08],
  [0.54, -0.31, 0.058, -0.46],
  [0.72, -0.037, 0.116, -0.37],
  [0.92, 0.29, 0.041, 0.14],
  [1, 0.31, 0, 0.14],
]
const runCycle = [
  [0, 0.367, 0.006, 0.06],
  [0.085, 0.126, 0, 0],
  [0.218, -0.296, 0.011, -0.18],
  [0.325, -0.474, 0.17, -0.91],
  [0.471, -0.378, 0.392, -1.14],
  [0.636, 0.026, 0.301, -0.56],
  [0.825, 0.401, 0.174, -0.01],
  [0.932, 0.42, 0.079, 0.076],
  [1, 0.367, 0.006, 0.06],
]
export function sampleStride(t, run) {
  t = ((t % 1) + 1) % 1
  const channel = (rows, k) => {
    let j = 1
    while (rows[j][0] < t) j++
    const a = rows[j - 1],
      b = rows[j],
      prev = rows[j - 2] || rows[rows.length - 2],
      next = rows[j + 1] || rows[1]
    const span = b[0] - a[0],
      u = (t - a[0]) / span
    const m0 = ((b[k] - prev[k]) * span) / (b[0] - prev[0] + (j === 1 ? 1 : 0))
    const m1 = ((next[k] - a[k]) * span) / (next[0] - a[0] + (j === rows.length - 1 ? 1 : 0))
    return mix(a[k], b[k], u * u * (3 - 2 * u)) + u * (1 - u) * ((1 - u) * m0 - u * m1)
  }
  return [1, 2, 3].map((k) => mix(channel(walkCycle, k), channel(runCycle, k), run))
}

export class Ranger {
  constructor(parent, accent = gold) {
    this.root = new T.Group()
    parent.add(this.root)
    this.chest = jacket(this.root, accent)
    this.chest.scale.set(1.067, 1, 1.032)
    this.head = portrait(this.chest)
    this.arms = [-1, 1].map((s) => outfit(this.root, s, accent))
    this.gun = weapon(this.root)
    // Keep the primary on the pack when the sidearm is drawn.
    const stowed = (this.stowed = weapon(this.chest))
    stowed.grip.position.set(-0.144, 0.132, 0.326)
    stowed.grip.rotation.set(1.57, 0, -0.64, 'ZXY')
    stowed.mag.position.set(0, -0.082, -0.286)
    stowed.flare.visible = false
    stowed.grip.visible = false
    this.reset()
  }
  reset() {
    this.root.visible = false
    this.forward = 1
    this.side =
      this.bank =
      this.impact =
      this.recoil =
      this.speed =
      this.sprint =
      this.aim =
      this.air =
      this.ready =
      this.swap =
        0
    this.last = null
  }
  update(p, m, dt) {
    const w = p.walk,
      c = cos(p.yaw),
      s = sin(p.yaw)
    const low = clamp(p.low || 0, 0, 1),
      prone = clamp((p.low || 0) - 1, 0, 1),
      crouch = low - prone
    const surface = m.surface || height
    const airborne = m.descent || p.y - surface(p.x, p.z, p.y) > 0.065
    const blend = (rate) => (this.last ? 1 - Math.exp(-dt * rate) : 1)
    let velocity = 0,
      vertical = p.vy || 0
    if (this.last && dt > 0) {
      const dx = p.x - this.last.x,
        dz = p.z - this.last.z,
        len = Math.hypot(dx, dz)
      velocity = Math.min(10, len / dt)
      if (!p.vy) vertical = (p.y - this.last.y) / dt
      if (len > 0.00002) {
        this.forward = mix(this.forward, (dx * s - dz * c) / len, blend(16))
        this.side = mix(this.side, (dx * c + dz * s) / len, blend(16))
      }
      this.bank = mix(this.bank, clamp(diff(p.yaw, this.last.yaw) / dt, -3, 3), blend(12))
      if (!airborne && this.last.airborne) this.impact = 0.183
      if (this.last.gun !== m.gun) this.swap = 1
    }
    if (p.flash > 0.001) this.ready = 0.46
    this.ready = Math.max(0, this.ready - dt)
    const gait = clamp(p.run * (1 + 1.4 * crouch + 3 * prone), 0, 1)
    this.speed = mix(this.speed, gait, blend(17))
    this.sprint = mix(this.sprint, clamp((velocity - 4.1) / 3.6, 0, 1), blend(10))
    this.aim = mix(this.aim, +(!!m.zoom || this.ready > 0), blend(23))
    this.air = mix(this.air, Number(airborne), blend(23))
    this.last = { x: p.x, z: p.z, y: p.y, airborne, yaw: p.yaw, gun: m.gun }
    this.swap = Math.max(0, this.swap - dt * 3.9)
    this.impact *= Math.exp(-dt * 8)
    this.recoil = Math.max(this.recoil * Math.exp(-dt * 22), (p.flash || 0) / 0.081)
    const gun = this.gun,
      aim = this.aim,
      air = this.air,
      sprint = this.sprint
    const r = this.speed * (1 - air),
      stride = sin(w),
      pulse = cos(2 * w + 0.6),
      breath = sin(m.time * 2.17)
    const fall = clamp(-vertical / 4, -1, 1),
      sway = r * stride,
      turn = this.bank
    const chest = this.chest
    const gaitDip = (0.018 + 0.027 * sprint) * pulse * r
    const hip =
      0.954 +
      (-0.055 * r + gaitDip) * (1 - prone) -
      0.033 * air -
      this.impact -
      0.355 * crouch -
      (0.804 + 0.009 * pulse * r) * prone
    const timer = clamp(1 - (m.reload || 0) / weapons[m.gun ? 1 : p.primary || 0].reload, 0, 1)
    const reload = sin(PI * timer),
      handOff = sin(PI * clamp((timer - 0.16) / 0.68, 0, 1)) ** 2
    const switchGun = sin(this.swap * PI),
      heal = m.heal ? sin((PI * m.heal) / 2) : 0
    const yaw =
      -(0.55 - 0.38 * r - 0.28 * aim) * (1 - prone) + 0.139 * sway + reload * 0.28 + 0.075 * this.side * r
    const pitch =
      -0.057 - 0.198 * r * (1 - prone) - 0.85 * this.impact - 0.344 * crouch - 1.319 * prone - 0.14 * air
    chest.position.set(
      0.029 * sway + 0.009 * breath * (1 - r),
      hip + 0.006 * breath,
      0.019 * air + 0.046 * crouch,
    )
    chest.rotation.set(
      pitch + 0.04 * this.recoil,
      yaw,
      -0.086 * this.side * r - 0.026 * turn + 0.041 * sway - 0.06 * reload,
      'YXZ',
    )
    this.head.position.set(0.003, 0.59, -0.027)
    this.head.rotation.set(
      -pitch * 0.75 + 0.51 * m.pitch + 0.018 * breath,
      -yaw * 0.81 - 0.06 * turn,
      -0.029 * sway - 0.016 * turn,
    )
    // Low ready to shoulder. Keep the weapon independent from hip rotation,
    // then solve each arm toward its own grip or the ejected magazine.
    const carry = (1 - aim) * (1 - prone),
      lunge = sin(w + 0.4) * r
    gun.grip.position.set(
      0.147 + 0.033 * carry + 0.032 * lunge * carry - 0.06 * reload,
      hip +
        0.465 -
        0.149 * carry +
        0.019 * r * pulse +
        0.033 * aim -
        0.107 * crouch -
        0.297 * prone -
        0.074 * switchGun,
      -0.194 - 0.073 * carry - 0.108 * crouch - 0.497 * prone + 0.043 * this.recoil + 0.04 * sway,
    )
    gun.grip.rotation.set(
      m.pitch * (0.2 + 0.8 * aim) -
        carry * (0.43 + 0.207 * sprint + 0.053 * lunge) +
        0.126 * this.recoil +
        0.238 * reload -
        0.96 * switchGun -
        0.82 * heal,
      carry * (0.716 + 0.21 * sprint - 0.112 * sway) + 0.27 * reload,
      -0.05 + 0.08 * lunge + 0.76 * reload + 0.29 * switchGun,
      'YXZ',
    )
    gun.long.visible = gun.mag.visible = !m.gun
    const primary = p.primary || 0,
      barrel = [1, 1, 0.78, 1.08, 1.26, 1.13][primary]
    this.stowed.grip.visible = !!m.gun
    this.stowed.long.scale.z = barrel
    this.stowed.optic.visible = primary === 4
    this.stowed.mag.scale.x = primary === 5 ? 1.97 : 1
    gun.long.scale.set(primary === 3 ? 1.28 : 1, primary === 5 ? 1.18 : 1, barrel)
    gun.mag.scale.set(primary === 5 ? 1.97 : 1, primary === 3 ? 0.47 : 1, primary === 5 ? 1.68 : 1)
    gun.optic.visible = !m.gun && primary === 4
    gun.tip.position.set(0, 0.023, m.gun ? -0.425 : -0.83 * barrel)
    gun.mag.position.set(0, -0.08 - 0.164 * handOff, -0.288 + 0.066 * handOff)
    gun.mag.rotation.x = -0.29 * handOff
    gun.flare.visible = p.flash > 0
    gun.flare.scale.set(0.79 + 0.25 * this.recoil, 0.93, 0.88 + 0.66 * this.recoil)
    gun.flare.rotation.z = m.time * 143
    gun.flare.material.opacity = clamp(0.08 + this.recoil, 0, 1)
    gun.grip.visible = !m.descent && !m.holster
    for (const part of this.arms) {
      const sign = part.s
      const joint = V(
        sign * 0.102 + chest.position.x,
        hip,
        sign * 0.049 * (1 - r) * (1 - prone) + sign * 0.034 * sway,
      )
      const phase = w / TAU + 0.25 + (sign < 0 ? 0.5 : 0)
      const [step, lift, toe] = sampleStride(phase, sprint)
      const reach = step * r * (1 - 0.36 * crouch)
      let x = 0.143 * sign + this.side * reach,
        z = sign * (0.126 + 0.08 * crouch) * (1 - r) - this.forward * reach + 0.103 * crouch
      // The leading knee tucks on takeoff. Extend both legs before landing.
      const lead = sign < 0 ? 1 : -1,
        tuck = (1 - fall) * 0.5
      x = mix(x, 0.154 * sign, air)
      z = mix(z, m.descent ? 0.2 - lead * 0.122 : 0.075 - lead * (0.104 + 0.19 * tuck), air)
      x = mix(x, sign * (0.226 + 0.044 * sway), prone)
      z = mix(z, 0.817 - 0.1 * sway * sign, prone)
      const fx = p.x + x * c - z * s,
        fz = p.z + x * s + z * c
      const floor = clamp(surface(fx, fz, p.y) - p.y, -0.2, 0.2)
      const groundY = 0.113 + floor + Math.max(0, lift * r) * (1 - 0.55 * crouch)
      const anky = mix(groundY, m.descent ? 0.212 + 0.068 * lead : 0.146 + (0.18 + 0.082 * lead) * tuck, air)
      const ankle = V(x, mix(anky, 0.207 + floor + 0.044 * Math.max(0, sign * sway), prone), z)
      const pole = V(sign * (0.159 + 0.255 * crouch + 0.66 * prone), 0.05 - 0.29 * prone, -1 + 0.83 * prone)
      const knee = solveJoint(joint, ankle, pole, 0.445, 0.436)
      place(part.thigh, joint, knee, 0.445)
      place(part.shin, knee, ankle, 0.436)
      part.boot.position.copy(ankle)
      const rise = surface(fx + s * 0.13, fz - c * 0.13, p.y) - surface(fx - s * 0.13, fz + c * 0.13, p.y)
      part.boot.rotation.set(
        mix(mix(Math.atan2(rise, 0.26) + toe * r, -0.529, air), -1.45, prone),
        -0.11 * sign - prone * sign * 0.73,
        sign * 0.31 * prone,
      )
      const shoulder = V(sign * 0.218, 0.428, -0.004)
        .applyQuaternion(chest.quaternion)
        .add(chest.position)
      const hand = V(0, sign > 0 ? -0.054 : -0.036, sign > 0 ? -0.123 : m.gun ? -0.208 : -0.402)
      if (sign < 0) {
        hand.z += handOff * 0.171
        hand.y -= handOff * 0.15
        hand.x -= 0.052 * handOff
      }
      hand.applyQuaternion(gun.grip.quaternion).add(gun.grip.position)
      if (sign < 0) {
        hand.lerp(
          V(-0.293 + 0.014 * lunge, hip + 0.156 - 0.089 * sway, 0.255 * sway - 0.164),
          sprint * carry * (1 - reload),
        )
        hand.lerp(V(0.047, hip + 0.29, -0.182), heal)
      }
      if (sign < 0) {
        // Brace the support hand, then pull the torso past it as the knee moves.
        const support = prone * r * (1 - aim)
        hand.lerp(V(-0.264, 0.095, -0.807 - 0.193 * sway), support)
      }
      if (m.holster)
        hand.set(
          sign * 0.28,
          hip + 0.015 + 0.11 * sprint + 0.035 * r * pulse,
          sign * 0.245 * sway - 0.062 - 0.125 * sprint,
        )
      if (m.descent) hand.set(sign * 0.363, 1.681, -0.108)
      const elbow = solveJoint(
        shoulder,
        hand,
        V((0.62 + 0.53 * prone) * sign, -1 + 0.38 * prone, 0.62 - 0.5 * prone),
        0.315,
        0.308,
      )
      place(part.upper, shoulder, elbow, 0.315)
      place(part.lower, elbow, hand, 0.308)
    }
  }
}
