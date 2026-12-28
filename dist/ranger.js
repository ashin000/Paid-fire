// Player rig. Each moving part is one indexed mesh, including its straps,
// seams, fittings and fabric folds. Coordinates are in metres, forward is -Z.
import * as T from './three.js'
import { height, clamp, mix, diff, TAU } from './island.js'
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const down = V(0, -1, 0)
const black = 0x151d22,
  belt = 0x292f2b,
  web = 0x57533e,
  trim = 0x958360,
  steel = 0x809296,
  navy = 0x304052,
  pack = 0x384743,
  skin = 0xa76645,
  orange = 0xe55117,
  amber = 0xffb432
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
  mesh(parent) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.index)
    g.computeVertexNormals()
    const ob = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
    parent.add(ob)
    return ob
  }
}
function torso(root, color) {
  const b = new Parts()
  b.form(
    [
      [-0.125, 0.04, 0.04],
      [-0.1, 0.165, 0.113],
      [-0.025, 0.184, 0.14],
      [0.04, 0.175, 0.12],
      [0.11, 0.153, 0.12],
    ],
    navy,
  )
  b.form(
    [
      [0.002, 0.167, 0.12],
      [0.035, 0.18, 0.14],
      [0.076, 0.17, 0.13],
      [0.112, 0.184, 0.141],
      [0.143, 0.168, 0.12],
      [0.29, 0.192, 0.14],
      [0.37, 0.222, 0.144],
      [0.434, 0.222, 0.114],
      [0.48, 0.163, 0.113],
      [0.506, 0.078, 0.082],
    ],
    color,
    0,
    0,
    24,
    0.034,
  )
  b.form(
    [
      [0.005, 0.179, 0.14],
      [0.067, 0.18, 0.147],
    ],
    belt,
  )
  b.block(0, 0.035, -0.154, 0.096, 0.065, 0.025, steel)
  b.form(
    [
      [0.415, 0.139, 0.13],
      [0.465, 0.208, 0.193, 0.026],
      [0.507, 0.185, 0.164, 0.038],
      [0.53, 0.129, 0.13, 0.009],
    ],
    0xb72e0b,
    0,
    0,
    24,
    0.045,
  )
  b.form(
    [
      [0.476, 0.074, 0.074],
      [0.608, 0.075, 0.07, -0.028],
    ],
    skin,
  )
  for (const s of [-1, 1]) {
    b.block(s * 0.143, 0.31, 0.023, 0.054, 0.322, 0.308, black, s * 0.094)
    b.block(s * 0.146, 0.316, -0.136, 0.044, 0.23, 0.023, web, s * 0.094)
    b.block(s * 0.186, 0.053, 0.012, 0.073, 0.147, 0.163, web)
    b.block(s * 0.209, 0.08, 0.012, 0.051, 0.066, 0.176, belt)
    b.block(s * 0.162, 0.16, 0.1, 0.098, 0.058, 0.115, black)
  }
  return b.mesh(root)
}
function head(parent) {
  const b = new Parts()
  b.form(
    [
      [-0.026, 0.051, 0.055, -0.043],
      [0.002, 0.087, 0.091, -0.027],
      [0.08, 0.101, 0.111, -0.013],
      [0.155, 0.108, 0.105],
      [0.2, 0.054, 0.073],
    ],
    skin,
  )
  b.form(
    [
      [-0.038, 0.055, 0.055, -0.051],
      [0.004, 0.091, 0.11, -0.025],
      [0.064, 0.106, 0.121, -0.018],
      [0.082, 0.108, 0.114],
    ],
    0x243135,
  )
  b.block(0, 0.098, -0.115, 0.194, 0.061, 0.044, black)
  for (const s of [-1, 1]) b.block(s * 0.05, 0.098, -0.14, 0.086, 0.038, 0.009, 0x477779, s * 0.09)
  b.form(
    [
      [0.101, 0.119, 0.128],
      [0.122, 0.13, 0.154],
      [0.166, 0.133, 0.149],
      [0.215, 0.11, 0.127],
      [0.241, 0.075, 0.093],
      [0.253, 0, 0],
    ],
    pack,
    0,
    0.005,
    28,
  )
  b.form(
    [
      [0.111, 0.129, 0.154],
      [0.131, 0.136, 0.157],
    ],
    black,
  )
  b.form(
    [
      [0.151, 0.136, 0.158],
      [0.177, 0.133, 0.154],
    ],
    web,
  )
  b.block(0, 0.15, 0.155, 0.086, 0.044, 0.015, black)
  b.block(0, 0.151, 0.166, 0.064, 0.013, 0.008, amber)
  b.block(0, 0.115, -0.138, 0.172, 0.019, 0.084, black)
  for (const s of [-1, 1]) {
    b.block(s * 0.115, 0.078, 0.004, 0.042, 0.112, 0.091, belt)
    b.block(s * 0.138, 0.078, 0.004, 0.022, 0.087, 0.066, web)
    b.block(s * 0.119, 0.148, 0.008, 0.035, 0.092, 0.029, black)
    b.block(s * 0.095, 0.167, 0.108, 0.026, 0.067, 0.02, trim, s * 0.22)
  }
  return b.mesh(parent)
}
function rucksack(parent) {
  const b = new Parts()
  b.form(
    [
      [-0.215, 0.1, 0.053],
      [-0.19, 0.162, 0.087],
      [-0.14, 0.173, 0.097],
      [0.09, 0.174, 0.096],
      [0.163, 0.153, 0.087],
      [0.202, 0.104, 0.062],
      [0.214, 0, 0],
    ],
    pack,
    0,
    0,
    24,
    0.018,
  )
  b.block(0, 0.105, 0.077, 0.266, 0.144, 0.088, 0x485753)
  b.block(0, 0.143, 0.119, 0.245, 0.034, 0.019, black)
  b.block(0, 0.145, 0.132, 0.084, 0.014, 0.007, amber)
  b.block(0, -0.065, 0.088, 0.288, 0.177, 0.088, pack)
  for (let k = 0; k < 3; k++) b.block(0, -0.012 - k * 0.047, 0.137, 0.272, 0.024, 0.013, belt)
  for (const s of [-1, 1]) {
    b.block(s * 0.126, 0, 0.101, 0.035, 0.344, 0.036, belt, s * 0.042)
    b.block(s * 0.126, 0.066, 0.124, 0.047, 0.063, 0.018, trim)
    b.block(s * 0.126, 0.065, 0.136, 0.032, 0.036, 0.009, black)
    b.block(s * 0.169, -0.045, 0.018, 0.068, 0.183, 0.105, web)
    b.block(s * 0.173, 0.016, 0.014, 0.066, 0.043, 0.121, belt)
    for (let k = 0; k < 3; k++) b.block(s * (0.038 + k * 0.025), -0.06, 0.148, 0.008, 0.122, 0.01, web)
    for (let k = 0; k < 2; k++)
      b.block(s * 0.021, 0.052 + k * 0.025, 0.135, 0.05, 0.014, 0.009, 0xf1d49d, -s * 0.52)
  }
  b.block(-0.149, 0.156, 0.036, 0.045, 0.119, 0.074, black)
  b.block(-0.153, 0.248, 0.03, 0.009, 0.102, 0.01, black)
  b.block(0, -0.179, 0.086, 0.263, 0.046, 0.076, web)
  return b.mesh(parent)
}
function limb(parent, s, color) {
  const upper = new Parts()
  upper.form(
    [
      [-0.315, 0.041, 0.045],
      [-0.283, 0.065, 0.068],
      [-0.25, 0.073, 0.071],
      [-0.21, 0.062, 0.064],
      [-0.175, 0.079, 0.079],
      [-0.074, 0.094, 0.089],
      [0.013, 0.091, 0.081],
      [0.059, 0.07, 0.065],
      [0.079, 0, 0],
    ],
    color,
    0,
    0,
    18,
    0.04,
  )
  upper.form(
    [
      [-0.244, 0.076, 0.08],
      [-0.199, 0.075, 0.079],
    ],
    belt,
  )
  upper.block(s * 0.081, -0.103, 0, 0.025, 0.111, 0.107, navy)
  upper.block(s * 0.095, -0.092, 0, 0.008, 0.019, 0.08, amber)
  const lower = new Parts()
  lower.form(
    [
      [-0.284, 0.042, 0.043],
      [-0.191, 0.048, 0.048],
      [-0.103, 0.066, 0.07],
      [0, 0.058, 0.055],
      [0.042, 0, 0],
    ],
    skin,
  )
  lower.form(
    [
      [-0.264, 0.048, 0.05],
      [-0.215, 0.054, 0.056],
    ],
    belt,
  )
  lower.form(
    [
      [-0.327, 0, 0],
      [-0.304, 0.049, 0.055],
      [-0.256, 0.05, 0.064],
      [-0.24, 0.039, 0.05],
    ],
    black,
  )
  lower.block(0, -0.03, 0.046, 0.099, 0.113, 0.046, navy)
  const thigh = new Parts()
  thigh.form(
    [
      [-0.46, 0.068, 0.065],
      [-0.383, 0.086, 0.082],
      [-0.346, 0.084, 0.088],
      [-0.307, 0.093, 0.089],
      [-0.18, 0.103, 0.109],
      [-0.065, 0.107, 0.113],
      [0.031, 0.103, 0.093],
    ],
    navy,
    0,
    0,
    20,
    0.027,
  )
  thigh.block(0.09 * s, -0.206, 0, 0.055, 0.199, 0.156, 0x344754)
  thigh.block(0.11 * s, -0.158, 0, 0.038, 0.066, 0.16, belt)
  thigh.form(
    [
      [-0.345, 0.097, 0.094],
      [-0.305, 0.097, 0.096],
    ],
    belt,
  )
  const shin = new Parts()
  shin.form(
    [
      [-0.445, 0.056, 0.058],
      [-0.302, 0.062, 0.067, 0.01],
      [-0.249, 0.075, 0.081, 0.014],
      [-0.17, 0.071, 0.083, 0.017],
      [-0.088, 0.085, 0.091],
      [0, 0.07, 0.081],
      [0.038, 0.036, 0.039],
    ],
    navy,
    0,
    0,
    18,
    0.035,
  )
  shin.block(0, -0.008, -0.074, 0.122, 0.136, 0.055, black)
  shin.block(0, -0.008, -0.104, 0.101, 0.097, 0.025, web)
  shin.form(
    [
      [-0.423, 0.074, 0.08],
      [-0.33, 0.071, 0.085],
      [-0.277, 0.075, 0.084],
    ],
    0x443c34,
  )
  for (let i = 0; i < 3; i++) shin.block(0, -0.32 - i * 0.039, 0.081, 0.084, 0.014, 0.017, belt)
  const boot = new Parts()
  boot.block(0, -0.051, -0.047, 0.142, 0.101, 0.268, 0x4d4035)
  boot.block(0, -0.098, -0.049, 0.146, 0.034, 0.278, black)
  boot.block(0, -0.02, -0.116, 0.138, 0.034, 0.115, belt)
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
  long.block(0, 0.023, -0.472, 0.071, 0.077, 0.248, web)
  long.block(0, 0.023, -0.675, 0.037, 0.042, 0.163, black)
  long.block(0, 0.023, -0.76, 0.06, 0.063, 0.088, steel)
  for (let i = 0; i < 6; i++) long.block(0, 0.023, -0.38 - i * 0.034, 0.079, 0.084, 0.015, black)
  const tip = new T.Group()
  grip.add(tip)
  const mag = new Parts().block(0, 0, 0, 0.06, 0.155, 0.074, black).mesh(grip)
  const flare = new T.Mesh(
    new T.OctahedronGeometry(0.092),
    new T.MeshBasicMaterial({
      color: 0xffe198,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  tip.add(flare)
  return { grip, long: long.mesh(grip), mag, tip, flare }
}
export class Ranger {
  constructor(parent, color = orange) {
    this.root = new T.Group()
    parent.add(this.root)
    this.chest = torso(this.root, color)
    this.head = head(this.chest)
    this.pack = rucksack(this.chest)
    this.arms = [-1, 1].map((s) => limb(this.root, s, color))
    this.gun = weapon(this.root)
    this.reset()
  }
  reset() {
    this.root.visible = false
    this.forward = 1
    this.side = this.bank = this.impact = this.recoil = 0
    this.last = null
  }
  update(p, m, dt) {
    const w = p.walk,
      r = p.run,
      air = m.descent || p.y > height(p.x, p.z) + 0.13
    const c = cos(p.yaw),
      s = sin(p.yaw),
      blend = 1 - Math.exp(-dt * 13)
    if (this.last && dt > 0) {
      const x = p.x - this.last.x,
        z = p.z - this.last.z,
        len = Math.hypot(x, z)
      this.forward = mix(this.forward, len > 0.0001 ? (x * s - z * c) / len : 1, blend)
      this.side = mix(this.side, len > 0.0001 ? (x * c + z * s) / len : 0, blend)
      this.bank = mix(this.bank, clamp(diff(p.yaw, this.last.yaw) / dt, -3, 3), blend)
      if (!air && this.last.air) this.impact = 0.19
    }
    this.last = { x: p.x, z: p.z, yaw: p.yaw, air }
    this.impact *= Math.exp(-dt * 7)
    this.recoil = Math.max(this.recoil * Math.exp(-dt * 22), p.flash / 0.075)
    const chest = this.chest,
      lean = sin(w) * r,
      breath = sin(m.time * 2.9) * 0.008
    const hip = 0.917 - 0.05 * r + 0.041 * r * cos(2 * w) - this.impact
    const reload = m.reload ? sin((PI * m.reload) / (m.gun ? 1 : 1.45)) : 0
    chest.position.set(0.028 * lean, hip + breath, 0)
    chest.rotation.set(
      -0.087 - 0.21 * r - 0.78 * this.impact + (m.descent ? -0.17 : 0),
      -0.21 + lean * 0.14 + reload * 0.36,
      -0.11 * this.side - 0.025 * this.bank + 0.028 * lean,
    )
    this.head.position.set(0.013, 0.529, -0.042)
    this.head.rotation.set(0.057 + m.pitch * 0.5, 0.22 - 0.105 * lean, -0.04 * lean)
    this.pack.position.set(0.008 * lean, 0.255 + 0.013 * r * sin(2 * w - 0.4), 0.204 + breath)
    this.pack.rotation.z = 0.046 * lean + 0.021 * this.bank
    const gun = this.gun
    gun.grip.position.set(
      0.157 - 0.034 * m.zoom,
      hip + 0.419 + 0.06 * m.zoom + 0.016 * lean,
      -0.24 - 0.09 * r + this.recoil * 0.057,
    )
    gun.grip.rotation.set(
      m.pitch + 0.1 * this.recoil - reload * 0.68 - (m.heal ? 0.86 : 0) - (m.descent ? 0.85 : 0),
      -0.05 + reload * 0.42,
      0.08 + reload * 0.67,
    )
    gun.long.visible = gun.mag.visible = !m.gun
    gun.tip.position.set(0, 0.023, m.gun ? -0.425 : -0.83)
    gun.mag.position.set(0, -0.082 - 0.166 * reload ** 3, -0.288)
    gun.flare.visible = p.flash > 0
    gun.flare.scale.set(0.77, 0.94, 1.1 + this.recoil)
    for (const part of this.arms) {
      const sign = part.s
      const joint = V(sign * 0.104 + chest.position.x, hip, 0)
      const phase = w + (sign < 0 ? PI : 0)
      const swing = clamp(cos(phase) * 1.55, 0, 1)
      const step = sin(phase) * r * 0.33
      const x = 0.134 * sign + this.side * step,
        z = (sign > 0 ? 0.1 : -0.103) * (1 - r) - this.forward * step
      const fx = p.x + x * c - z * s,
        fz = p.z + x * s + z * c
      const floor = clamp(height(fx, fz) - p.y, -0.18, 0.2)
      const ankle = V(
        x,
        air ? 0.22 + sign * 0.08 : 0.113 + floor + 0.212 * swing * r,
        air ? 0.17 - sign * 0.184 : z,
      )
      const knee = solveJoint(joint, ankle, V(sign * 0.14, 0.03, -1), 0.433, 0.426)
      place(part.thigh, joint, knee, 0.433)
      place(part.shin, knee, ankle, 0.426)
      part.boot.position.copy(ankle)
      const rise = height(fx + s * 0.13, fz - c * 0.13) - height(fx - s * 0.13, fz + c * 0.13)
      part.boot.rotation.set(air ? -0.53 : Math.atan2(rise, 0.26) - 0.48 * swing * r, -sign * 0.11, 0)
      const shoulder = V(sign * 0.215, 0.394, -0.005)
        .applyQuaternion(chest.quaternion)
        .add(chest.position)
      const hand = V(0, sign > 0 ? -0.054 : -0.036, sign > 0 ? -0.127 : m.gun ? -0.216 : -0.451)
      if (sign < 0) {
        hand.z += reload * 0.17
        hand.y -= reload * 0.164
      }
      hand.applyQuaternion(gun.grip.quaternion).add(gun.grip.position)
      if (m.descent) hand.set(sign * 0.326, 1.663, -0.144)
      const elbow = solveJoint(shoulder, hand, V(0.56 * sign, -1, 0.72), 0.305, 0.286)
      place(part.upper, shoulder, elbow, 0.305)
      place(part.lower, elbow, hand, 0.286)
    }
    gun.grip.visible = !m.descent
  }
}
