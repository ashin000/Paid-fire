import { motorPool } from './motor.js'
import { crawling, crouching, bodyHeight } from './pose.js'
import { GRAVITY } from './physics.js'
import { Climate } from './weather.js'
import { Ranger } from './ranger.js'
import { Effects } from './effects.js'
import { daylight } from './daylight.js'
import { SoftwareRenderer } from './software.js'
import * as T from './three.js'
import { Batch, buildScenery } from './scenery.js'
import { dist, height, TAU, clamp, trace, mix } from './island.js'
import { items, CAPACITY, weapons } from './arsenal.js'
const coal = 0x152436,
  blue = 0x30475a,
  black = 0x101820,
  metal = 0x687485,
  leather = 0x755039,
  skin = 0xbc7348,
  cream = 0xffeac5,
  orange = 0xff4f12
const group = (parent, x = 0, y = 0, z = 0) => {
  let g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
function part(parent, b, x = 0, y = 0, z = 0) {
  let ob = b.mesh()
  ob.position.set(x, y, z)
  parent.add(ob)
  return ob
}
// One soft contact shadow for all characters, in addition to directional shadows.
function shadowRamp() {
  const size = 64,
    rgba = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const x = (((i % size) + 0.5) * 2) / size - 1,
      y = ((Math.floor(i / size) + 0.5) * 2) / size - 1
    rgba.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - x * x - y * y) ** 2)], i * 4)
  }
  const tex = new T.DataTexture(rgba, size, size)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
function person(parent, id, contact) {
  const jacket = id ? [0xcc2645, 0x1d79ac, 0x8b52a1, 0xd73232, 0xe29a17][id % 5] : orange
  const body = group(parent),
    pivot = group(body),
    top = group(pivot, 0, 0.94, 0),
    b = new Batch()
  b.cyl(0, -0.05, 0, 0.224, 0.294, 0.535, jacket, 9)
  b.rock(0, 0.44, 0, 0.36, 0.18, 0.26, jacket)
  b.cyl(0, -0.045, 0, 0.245, 0.254, 0.116, coal)
  b.box(0, 0, -0.25, 0.095, 0.055, 0.042, metal)
  b.box(0, 0.272, 0.235, 0.45, 0.57, 0.23, coal)
  b.rock(0, 0.436, 0.246, 0.264, 0.183, 0.155, blue)
  b.box(0, 0.32, 0.339, 0.382, 0.324, 0.078, 0x243e53)
  b.box(0, 0.077, 0.356, 0.417, 0.135, 0.097, blue)
  b.box(0, 0.13, 0.419, 0.37, 0.015, 0.01, black)
  for (let s of [-1, 1]) {
    b.box(s * 0.206, 0.295, 0.388, 0.046, 0.5, 0.029, leather)
    b.box(s * 0.206, 0.238, 0.41, 0.052, 0.048, 0.025, metal)
    b.box(s * 0.245, 0.153, 0.22, 0.104, 0.26, 0.15, blue)
    b.box(s * 0.235, 0.41, 0.06, 0.06, 0.13, 0.53, coal)
    b.box(s * 0.164, 0.237, -0.211, 0.073, 0.44, 0.056, coal)
    b.box(s * 0.201, 0.015, 0.009, 0.135, 0.16, 0.17, leather)
    b.rock(s * 0.136, 0.555, 0.15, 0.179, 0.118, 0.172, jacket)
    for (let y of [0.29, 0.385])
      b.quad(
        [0, y + 0.049, 0.381],
        [s * 0.114, y - 0.026, 0.381],
        [s * 0.114, y + 0.029, 0.381],
        [0, y + 0.104, 0.381],
        cream,
      )
  }
  b.cyl(0, 0.49, 0, 0.145, 0.127, 0.19, skin, 8)
  b.rock(0, 0.741, -0.031, 0.192, 0.225, 0.186, skin)
  b.rock(0, 0.848, -0.018, 0.214, 0.163, 0.209, black)
  for (let i = 0; i < 6; i++)
    b.rock(
      -0.149 + 0.062 * i,
      0.91 + Math.sin(i * 0.61) * 0.04,
      0.014,
      0.078,
      0.09,
      0.161,
      i % 2 ? coal : black,
      i * 0.2,
    )
  b.rock(0, 0.786, 0.064, 0.188, 0.143, 0.137, black)
  for (let s of [-1, 1]) {
    b.rock(s * 0.165, 0.735, -0.008, 0.045, 0.065, 0.036, skin)
    b.box(s * 0.075, 0.768, -0.199, 0.128, 0.047, 0.032, black)
    b.box(s * 0.075, 0.778, -0.216, 0.072, 0.012, 0.008, metal)
    b.box(s * 0.151, 0.766, -0.117, 0.056, 0.036, 0.135, black)
  }
  b.rock(0, 0.673, -0.126, 0.174, 0.117, 0.113, coal)
  b.cyl(0, 0.49, 0, 0.26, 0.212, 0.106, id ? coal : 0xce3016, 9)
  if (id) b.cyl(0, 0.831, -0.017, 0.213, 0.225, 0.066, 0xff5133, 9)
  part(top, b)
  const arms = group(top, 0, 0.439, -0.033)
  for (let s of [-1, 1]) {
    b.rock(s * 0.315, -0.054, 0.022, 0.137, 0.174, 0.16, jacket)
    b.box(s * 0.309, -0.129, -0.053, 0.178, 0.193, 0.188, jacket)
    b.box(s * 0.31, -0.2, -0.057, 0.182, 0.073, 0.189, coal)
  }
  b.cyl(0.306, -0.241, -0.068, 0.079, 0.077, 0.182, skin, 7, -0.055, -0.224)
  b.cyl(-0.302, -0.226, -0.068, 0.084, 0.063, 0.156, skin, 7, 0.49, -0.526)
  b.rock(0.254, -0.066, -0.319, 0.094, 0.103, 0.104, coal)
  b.rock(0.196, -0.064, -0.593, 0.095, 0.078, 0.115, coal)
  b.box(0.245, 0.035, -0.34, 0.127, 0.133, 0.419, coal)
  b.box(0.246, 0.044, -0.092, 0.116, 0.097, 0.222, black)
  b.box(0.247, 0.116, -0.312, 0.119, 0.032, 0.32, metal)
  b.box(0.247, 0.164, -0.313, 0.083, 0.07, 0.134, black)
  part(arms, b)
  b.box(0, 0, 0, 0.095, 0.216, 0.11, black)
  b.box(0, -0.105, 0, 0.104, 0.023, 0.13, metal)
  const magazine = part(arms, b, 0.244, -0.088, -0.455)
  b.box(0.243, 0.057, -0.654, 0.096, 0.095, 0.29, blue)
  b.box(0.243, 0.051, -0.839, 0.052, 0.058, 0.197, black)
  b.box(0.243, 0.053, -0.968, 0.069, 0.073, 0.106, metal)
  const extension = part(arms, b),
    tip = group(arms, 0.243, 0.056, -1.07)
  b.rock(0, 0, 0, 0.155, 0.156, 0.273, 0xffbd36)
  b.rock(0, 0, -0.13, 0.073, 0.094, 0.241, 0xfff6b2)
  let flash = part(tip, b),
    legs = []
  for (let s of [-1, 1]) {
    let leg = group(pivot, s * 0.133, 0.94, 0.027)
    b.cyl(0, -0.43, 0, 0.105, 0.14, 0.47, blue, 7)
    b.box(s * 0.096, -0.206, 0.019, 0.093, 0.213, 0.177, coal)
    b.box(s * 0.114, -0.152, 0.018, 0.083, 0.048, 0.18, metal)
    b.cyl(0, -0.353, 0, 0.13, 0.131, 0.057, black, 8)
    b.rock(0, -0.44, 0, 0.118, 0.115, 0.127, coal)
    part(leg, b)
    const knee = group(leg, 0, -0.433, 0)
    b.cyl(0, -0.388, 0, 0.089, 0.117, 0.399, coal, 8)
    b.box(0, -0.306, 0, 0.185, 0.151, 0.19, leather)
    b.box(0, -0.418, -0.051, 0.196, 0.14, 0.307, black)
    b.box(0, -0.469, -0.051, 0.201, 0.037, 0.315, metal)
    part(knee, b)
    legs.push({ leg, knee, s })
  }
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.515, 24),
    new T.MeshBasicMaterial({
      map: contact,
      color: 0x132338,
      transparent: true,
      opacity: 0.37,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  parent.add(shadow)
  let previous,
    lean = 0,
    forward = 1,
    compression = 0,
    kick = 0,
    lastStep = 0
  return {
    reset() {
      previous = null
      lean = compression = kick = lastStep = 0
      forward = 1
    },
    body,
    shadow,
    tip,
    update(a, m, dt, fx) {
      const fall = !id && m.descent
      body.visible = a.alive && !!(id || m.cam.range > 0.96) && (!id || dist(a, m.me) < 135)
      shadow.visible = a.alive && !fall && body.visible
      if (!body.visible) return
      const floor = height(a.x, a.z, a.y)
      shadow.position.set(a.x, floor + 0.066, a.z)
      body.position.set(a.x, a.y, a.z)
      body.rotation.y = -a.yaw
      const r = a.run,
        w = a.walk,
        air = a.y > floor + 0.14
      const drift = 1 - Math.exp(-dt * 14)
      const aim = id ? a.pitch || 0 : m.pitch
      const gun = id ? a.gun : m.gun
      const reload = id ? a.reload : m.reload,
        heal = id ? a.heal : m.heal
      const dex = reload
        ? Math.sin(Math.PI * clamp(reload / weapons[gun ? 1 : a.primary || 0].reload, 0, 1))
        : 0
      const sway = Math.sin(w),
        stride = Math.cos(w)
      if (previous && dt > 0) {
        const dx = a.x - previous.x,
          dz = a.z - previous.z,
          len = Math.hypot(dx, dz)
        const s = Math.sin(a.yaw),
          c = Math.cos(a.yaw)
        lean += ((len > 0.0001 ? (dx * c + dz * s) / len : 0) - lean) * drift
        forward += ((len > 0.0001 ? (dx * s - dz * c) / len : 1) - forward) * drift
        if (previous.air && !air) {
          compression = 0.185
          if (!id) fx.dust(a, true)
        }
      }
      previous = { x: a.x, z: a.z, air }
      const step = Math.floor((w + 1.57) / Math.PI)
      if (step !== lastStep && !air && r > 0.5 && (!id || (!fx.low && dist(a, m.me) < 14))) fx.dust(a)
      lastStep = step
      compression *= Math.exp(-dt * 8.5)
      kick = Math.max(a.flash / 0.081, kick * Math.exp(-dt * 20))
      const breath = Math.sin(m.time * 2.7 + id) * 0.012 * (1 - r)
      shadow.scale.setScalar(clamp(1 + (a.y - floor) * 0.22, 1, 1.35))
      shadow.material.opacity = clamp((contact ? 0.49 : 0.2) - (a.y - floor) * 0.27, 0.012, 0.49)
      shadow.rotation.y = -(height(a.x + 0.24, a.z, a.y) - height(a.x - 0.24, a.z, a.y)) / 0.48
      pivot.position.set(sway * r * 0.027, (Math.abs(stride) * 0.07 - 0.04) * r - compression, 0)
      pivot.rotation.z = -lean * 0.115 * r
      const prone = crawling(a),
        kneel = crouching(a) - prone
      pivot.position.y -= 0.347 * kneel + 0.705 * prone
      top.position.y = 0.94 + breath
      top.rotation.y = sway * 0.118 * r + 0.22 * dex
      top.rotation.x = -0.16 * r + aim * 0.19 - (fall ? 0.19 : 0) - compression * 0.87 + kick * 0.042
      top.rotation.z = stride * 0.031 * r
      top.rotation.x -= 0.3 * kneel + 1.34 * prone
      arms.rotation.x = aim * 0.77 + kick * 0.137 - (fall ? 0.67 : 0) - dex * 0.71 - (heal ? 0.8 : 0) + breath
      arms.rotation.x += 0.3 * kneel + 1.34 * prone
      arms.rotation.z = -dex * 0.54
      arms.position.z = -0.033 + kick * 0.09
      magazine.position.y = -0.088 - dex ** 3 * 0.24
      magazine.rotation.x = -dex * 0.3
      magazine.visible = extension.visible = !gun
      tip.position.z = extension.visible ? -1.07 : -0.58
      flash.visible = a.flash > 0
      flash.rotation.z = m.time * 107
      flash.scale.setScalar(0.46 + kick * 0.74)
      for (const { leg, knee, s } of legs) {
        const lift = Math.max(0, stride * s)
        const bend = lift * lift * r
        leg.rotation.x = air
          ? s * 0.41 + 0.22
          : 0.105 + sway * s * r * forward * 0.68 + 0.44 * bend + compression * 2.7
        leg.rotation.z = s * 0.096 + sway * s * lean * r * 0.54 + 0.075 * r * s
        knee.rotation.x = air ? -0.84 : -0.19 - bend * 1.09 - compression * 5
        leg.rotation.x += kneel * 0.91
        knee.rotation.x -= kneel * 1.73
        leg.rotation.x = mix(leg.rotation.x, -1.46 + 0.18 * s * sway * r, prone)
        knee.rotation.x = mix(knee.rotation.x, -0.19, prone)
      }
    },
  }
}
function chute(parent) {
  let b = new Batch()
  for (let i = 0; i < 16; i++) {
    const f = (j, v) => [
      3.19 * v * Math.cos((j * TAU) / 16),
      5.76 - 1.29 * v * v,
      2.41 * v * Math.sin((j * TAU) / 16),
    ]
    let col = i % 3 === 0 ? cream : i % 2 ? orange : 0xdd3418
    b.tri([0, 5.76, 0], f(i, 0.6), f(i + 1, 0.6), col)
    b.quad(f(i, 0.6), f(i, 1), f(i + 1, 1), f(i + 1, 0.6), col, 0.87)
    let a = f(i, 1),
      z = f(i + 1, 1),
      l = [a[0], 4.22, a[2]],
      r = [z[0], 4.22, z[2]]
    b.quad(l, a, z, r, coal)
    b.quad(
      l,
      [a[0] + 0.024, 4.22, a[2] + 0.022],
      [0.28 * Math.sign(a[0]) + 0.026, 1.36, 0],
      [0.28 * Math.sign(a[0]), 1.36, 0],
      coal,
    )
  }
  return part(parent, b)
}
// Small, interrupted footprint around each item keeps it readable on dark floors.
function marker(b, c, w, d) {
  const p = (i, r) => [Math.cos((i * TAU) / 40) * r * w, 0.021, Math.sin((i * TAU) / 40) * r * d]
  for (let i = 0; i < 40; i++) {
    if (i % 10 < 7) b.quad(p(i, 0.969), p(i + 1, 0.969), p(i + 1, 1.012), p(i, 1.012), c)
  }
}
export function crate(kind, c) {
  const b = new Batch()
  marker(b, c, 0.48, 0.41)
  if (kind === 'kit') {
    b.box(0, 0.166, 0, 0.61, 0.29, 0.39, 0x155f49)
    b.box(0, 0.32, 0, 0.59, 0.074, 0.39, 0x1aaa70)
    for (const k of [-1, 1]) {
      b.box(k * 0.218, 0.192, 0, 0.044, 0.35, 0.413, coal)
      b.box(0, 0.195, 0.205 * k, 0.18, 0.055, 0.019, cream)
      b.box(0, 0.195, 0.205 * k, 0.063, 0.173, 0.019, cream)
    }
    b.box(0, 0.36, 0, 0.22, 0.02, 0.07, cream)
    b.box(0, 0.36, 0, 0.07, 0.02, 0.22, cream)
  } else if (kind === 'vest') {
    // A composite vest and a steel-blue half shell mark the armour bundle.
    b.box(0, 0.078, 0, 0.56, 0.146, 0.48, blue)
    for (const k of [-1, 1]) b.box(0.205 * k, 0.115, 0, 0.102, 0.14, 0.55, 0x1a7fa2)
    b.cyl(0, 0.151, 0, 0.244, 0.234, 0.14, 0x193741, 16)
    b.cyl(0, 0.26, 0, 0.25, 0.192, 0.122, 0x1b92b6, 16)
    b.cyl(0, 0.382, 0, 0.192, 0.088, 0.068, c, 16)
    b.box(0, 0.275, 0.208, 0.37, 0.064, 0.151, c)
    b.box(0, 0.219, 0.21, 0.234, 0.076, 0.067, 0x08121a)
  } else if (kind === 'ammo') {
    b.box(0, 0.135, 0, 0.52, 0.25, 0.363, 0x7b5626)
    b.box(0, 0.179, 0, 0.53, 0.12, 0.367, c)
    for (let i = 0; i < 6; i++) {
      b.cyl(i * 0.073 - 0.18, 0.176, 0, 0.032, 0.032, 0.17, 0xf1ba5a, 7)
      b.cyl(i * 0.073 - 0.18, 0.346, 0, 0.032, 0.008, 0.079, 0xb66d39, 7)
    }
  } else {
    b.cyl(0, 0.035, 0, 0.152, 0.152, 0.49, coal, 12)
    for (let i = 0; i < 5; i++) b.cyl(0, 0.083 + 0.085 * i, 0, 0.161, 0.161, 0.042, c, 12)
    b.cyl(0, 0.53, 0, 0.095, 0.095, 0.022, 0x613dbc, 12)
    b.cyl(0, 0.553, 0, 0.058, 0.058, 0.018, black, 12)
  }
  return b.mesh()
}
export function cache(id) {
  const b = new Batch(),
    c = weapons[id].color
  marker(b, c, 0.83, 0.456)
  const gunStart = b.v.length
  // Let the silhouette, scope and magazine identify the weapon before pickup.
  const reach = [0.51, 0.15, 0.32, 0.57, 0.71, 0.62][id]
  b.box(-0.48, 0.81, 0, 0.36, 0.162, 0.125, coal)
  b.box(-0.055, 0.847, 0, 0.53, 0.18, 0.15, black)
  b.box(-0.07, 0.919, 0, 0.53, 0.046, 0.158, 0x535955)
  b.box(-0.61, 0.815, 0, 0.084, 0.2, 0.13, 0x252621)
  b.box(-0.151, 0.872, 0, 0.18, 0.038, 0.158, c)
  b.box(0.117, 0.855, 0, 0.193, 0.081, 0.166, 0x5e605c)
  for (let j = 0; j < 4; j++) b.box(0.051 + j * 0.045, 0.853, 0, 0.014, 0.044, 0.17, black)
  b.box(reach - 0.132, 0.912, 0, 0.033, 0.094, 0.034, black)
  b.box(reach * 0.5 + 0.08, 0.867, 0, reach - 0.12, id === 3 ? 0.14 : 0.086, 0.114, metal)
  b.box(reach, 0.867, 0, 0.144, 0.112, 0.136, black)
  b.box(-0.22, 0.65, 0, 0.11, 0.235, 0.113, coal)
  b.box(0.05, 0.666, 0, id === 5 ? 0.328 : 0.123, id === 3 ? 0.106 : 0.27, 0.13, 0x4c5149)
  b.box(0.05, 0.595, 0, id === 5 ? 0.329 : 0.124, 0.042, 0.133, c)
  if (id === 4) {
    b.box(-0.09, 1.066, 0, 0.31, 0.099, 0.085, black)
    b.box(-0.09, 1, 0, 0.12, 0.084, 0.064, metal)
  }
  if (id === 2) {
    b.box(-0.094, 1.011, 0, 0.113, 0.105, 0.113, black)
    b.box(-0.094, 1.046, 0, 0.118, 0.018, 0.121, c)
    b.box(0.23, 0.735, 0, 0.066, 0.181, 0.079, coal)
  }
  if (id === 3) {
    b.box(0.32, 0.79, 0, 0.274, 0.108, 0.124, 0x98543a)
    for (let j = 0; j < 5; j++) b.box(0.211 + j * 0.055, 0.79, 0, 0.015, 0.119, 0.133, coal)
  }
  for (const k of [-1, 1]) {
    b.box(-0.49, 0.866, k * 0.065, 0.24, 0.028, 0.015, c)
    b.box(-0.215, 0.597, k * 0.059, 0.109, 0.043, 0.014, metal)
    b.box(0.043, 0.682, k * 0.068, 0.081, 0.099, 0.014, c)
    b.box(reach - 0.017, 0.87, k * 0.073, 0.036, 0.089, 0.012, c)
    for (let j = 0; j < 5; j++) b.box(j * 0.048 - 0.21, 0.949, k * 0.042, 0.021, 0.024, 0.037, black)
  }
  for (let i = gunStart; i < b.v.length; i += 3) {
    const y = b.v[i + 1] - 0.807
    b.v[i + 1] = b.v[i + 2] + 0.119
    b.v[i + 2] = -y
  }
  if (id === 5) {
    for (let i = 0; i < 3; i++)
      b.cyl(0, 0.35, 0, 0.097 - i * 0.028, 0.04, 8 + i * 6, i === 2 ? 0xfff6bd : c, 6)
  }
  return b.mesh()
}
export class View {
  // Yield between chunks of world construction so the loading screen,
  // touch input and WebSocket heartbeats can continue on slower handsets.
  static async create(canvas, onProgress) {
    const view = new View(canvas, true)
    const steps = view.build()
    let deadline = performance.now() + 12
    for (const stage of steps) {
      if (view.renderer.isWebGLRenderer && performance.now() >= deadline) {
        onProgress?.(stage)
        await new Promise((resolve) => requestAnimationFrame(resolve))
        deadline = performance.now() + 12
      }
    }
    return view
  }
  constructor(canvas, deferred = false) {
    const settings = { antialias: devicePixelRatio < 1.75, alpha: false, powerPreference: 'high-performance' }
    const gl = canvas.getContext('webgl2', settings) || canvas.getContext('webgl', settings)
    this.renderer = gl
      ? new T.WebGLRenderer({ canvas, context: gl, ...settings })
      : new SoftwareRenderer(canvas)
    this.scene = new T.Scene()
    this.camera = new T.PerspectiveCamera(62, 1, 0.048, 575)
    if (!deferred) {
      const steps = this.build()
      while (!steps.next().done) {}
    }
  }
  *build() {
    const gl = !!this.renderer.isWebGLRenderer
    this.land = yield* buildScenery(this.scene, gl)
    yield 'Preparing squad'
    const contact = gl ? shadowRamp() : null
    this.players = []
    for (let i = 0; i < CAPACITY; i++) {
      this.players.push(person(this.scene, i, contact))
      if (i % 10 === 9) yield 'Preparing squad'
    }
    for (const p of this.players) p.classic = [...p.body.children]
    // Reuse high detail meshes within a limited radius. Faraway actors keep
    // the lighter rig, including during a crowded co-op match.
    this.rigs = gl
      ? [
          new Ranger(this.players[0].body),
          ...[0x526e79, 0x8b5b43, 0x626a4a].map((col) => new Ranger(this.scene, col)),
        ]
      : []
    this.players[0].rig = this.rigs[0]
    this.chute = chute(this.players[0].body)
    this.crates = Object.fromEntries(Object.entries(items).map(([k, o]) => [k, crate(k, o)]))
    this.caches = weapons.map((_, i) => cache(i))
    this.drops = group(this.scene)
    this.traces = []
    for (let i = 0; i < 18; i++) {
      let mesh = new T.Mesh(
        new T.BoxGeometry(0.023, 0.023, 1),
        new T.MeshBasicMaterial({ color: 0xffd369, transparent: true, depthWrite: false }),
      )
      mesh.visible = false
      this.scene.add(mesh)
      this.traces.push({ mesh, ttl: 0 })
    }
    this.temp = new T.Vector3()
    yield 'Lighting streets'
    this.motors = motorPool(this.scene)
    this.light = daylight(this.scene, this.renderer)
    this.fx = new Effects(this.scene)
    this.climate = new Climate(this.scene, !!gl)
  }
  reset() {
    this.fx.reset()
    this.rigs.forEach((rig) => {
      rig.reset()
      rig.owner = null
    })
    this.players.slice(1).forEach((p) => {
      p.rig = null
    })
    this.players.forEach((p) => {
      p.reset()
      p.body.visible = false
      p.shadow.visible = false
    })
    this.drops.clear()
    this.traces.forEach((t) => {
      t.ttl = 0
      t.mesh.visible = false
    })
  }
  resize(quality = 'auto', weather = 'dynamic') {
    if (this.renderer.isWebGLRenderer && quality === 'high') {
      const cap = this.renderer.capabilities
      // The scenery shader needs eleven maps, district atlas, panorama and a shadow sampler.
      if (
        cap.maxTextures < 14 ||
        (!cap.isWebGL2 && !this.renderer.extensions.has('OES_standard_derivatives'))
      )
        quality = 'auto'
    }
    this.climate.mode = weather
    this.quality = quality
    this.fx.low = quality === 'low'
    const desktop = typeof matchMedia === 'function' && matchMedia('(pointer:fine)').matches
    let cap =
      quality === 'low'
        ? 470000
        : quality === 'high'
          ? desktop
            ? 2630000
            : 1450000
          : desktop
            ? 1450000
            : 920000
    let w = innerWidth,
      h = innerHeight
    this.maxRatio = Math.min(devicePixelRatio, Math.sqrt(cap / (w * h)))
    this.pixelRatio = this.maxRatio
    this.windowFrames = this.windowTime = 0
    this.renderer.setPixelRatio(this.pixelRatio)
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }
  adaptResolution(dt) {
    if (!this.renderer.isWebGLRenderer || !dt || dt > 0.25) return
    // Use a stable time window. Avoid oscillation or resizing after a single
    // slow frame while textures compile or the player switches apps.
    this.windowTime += dt
    this.windowFrames++
    if (this.windowTime < 1.25) return
    const fps = this.windowFrames / this.windowTime
    this.windowTime = this.windowFrames = 0
    const ratio = clamp(
      this.pixelRatio * (fps < 27 ? 0.8 : fps < 35 ? 0.9 : fps > 53 ? 1.065 : 1),
      Math.max(Math.min(this.maxRatio, 0.63), 0.55 * this.maxRatio),
      this.maxRatio,
    )
    if (Math.abs(this.pixelRatio - ratio) > 0.02) {
      this.pixelRatio = ratio
      this.renderer.setPixelRatio(ratio)
    }
  }
  animateRigs(m, dt) {
    if (!this.rigs.length) return
    const high = this.quality !== 'low'
    const near = high
      ? m.actors
          .slice(1)
          .filter((p) => p.alive && dist(p, m.me) < (this.players[p.id].rig ? 36 : 31))
          .sort((a, b) => dist(a, m.me) - dist(b, m.me))
          .slice(0, this.rigs.length - 1)
      : []
    for (const rig of this.rigs) {
      if (!rig.owner || near.includes(rig.owner)) continue
      this.players[rig.owner.id].rig = null
      rig.owner = null
      rig.reset()
    }
    for (const p of near) {
      const actor = this.players[p.id]
      if (actor.rig) continue
      const rig = this.rigs.find((r, i) => i > 0 && !r.owner)
      rig.owner = p
      actor.body.add(rig.root)
      actor.rig = rig
    }
    for (const p of m.actors) {
      const { rig, classic } = this.players[p.id]
      const active = !!rig && (high || !p.id)
      for (const child of classic) child.visible = !active
      if (!rig) continue
      rig.root.visible = active
      if (!active) continue
      rig.update(
        p,
        p === m.me
          ? m
          : {
              time: m.time,
              descent: false,
              pitch: p.pitch || 0,
              gun: p.gun,
              zoom: p.aimed || 0,
              reload: p.reload,
              heal: p.heal,
            },
        dt,
      )
    }
  }
  shoot(a, target, speed) {
    const model = this.players[a.id]
    const tip = model.rig?.root.visible ? model.rig.gun.tip : model.tip
    const from = tip.getWorldPosition(new T.Vector3()),
      to = new T.Vector3(target.x, target.y, target.z)
    let t = this.traces.find((o) => o.ttl <= 0) || this.traces[0],
      ob = t.mesh
    this.fx.shot(a, from)
    t.flight = from.distanceTo(to) / (speed || 445)
    t.ttl = t.life = clamp(t.flight, 0.065, 0.65)
    t.from = from
    t.to = to
    t.drop = 0.5 * GRAVITY * t.flight * t.flight

    ob.visible = true
    ob.material.color.set(a.id ? 0xff9e40 : 0xffe7a1)
    ob.position.copy(from).lerp(to, 0.5)
    ob.scale.z = from.distanceTo(to)
    ob.lookAt(to)
  }
  project(p) {
    let v = this.temp.set(p.x, p.y + bodyHeight(p) + 0.4, p.z).project(this.camera)
    if (v.z >= 1 || v.z <= -1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return null
    return [(0.5 + v.x * 0.5) * innerWidth, (0.5 - 0.5 * v.y) * innerHeight]
  }
  draw(m, dt, aerial = null) {
    const cam = this.camera,
      c = aerial || m.cam
    this.fx.update(dt)
    const bob =
      this.renderer.isWebGLRenderer && !m.descent && !m.zoom ? m.me.run * 0.022 * Math.cos(m.me.walk * 2) : 0
    cam.position.set(c.x, m.zoom ? c.y : c.y + bob - this.fx.drop, c.z)
    cam.rotation.set(c.pitch + (m.zoom ? 0 : this.fx.recoil), -c.yaw, m.zoom ? 0 : this.fx.bank, 'YXZ')
    // Orbit the view only. Walking direction and the aim sent to the room
    // are unchanged while the eye button is held.
    const orbit = m.orbit || 0
    if (orbit && !m.descent && !m.zoom && !m.watching) {
      const p = m.me,
        d = clamp(Math.abs(orbit) * 1.9, 0, 1)
      const y = p.y + bodyHeight(p) * 0.51
      const yaw = c.yaw + orbit
      const dx = mix(c.x - p.x, -Math.sin(yaw) * 2.84, d),
        dz = mix(c.z - p.z, Math.cos(yaw) * 2.84, d)
      const dy = mix(c.y - y, 0.244, d)
      const len = Math.hypot(dx, dy, dz) || 0.001
      const f = clamp((trace(p.x, y, p.z, dx / len, dy / len, dz / len, len + 0.16) - 0.16) / len, 0, 1)
      cam.position.set(p.x + dx * f, y + dy * f, p.z + dz * f)
      cam.rotation.set(
        mix(c.pitch, -Math.atan2(dy, Math.hypot(dx, dz)), d),
        -c.yaw - orbit * d,
        this.fx.bank,
        'YXZ',
      )
    }
    if (aerial) {
      cam.position.set(c.x, c.y, c.z)
      cam.rotation.set(c.pitch, -c.yaw, 0, 'YXZ')
    }
    cam.fov = c.fov
    cam.updateProjectionMatrix()
    this.adaptResolution(dt)
    this.animateRigs(m, dt)
    this.climate.update(m, dt, this.quality)
    this.fx.wet = m.weather.rain > 0.4 && !m.weather.sheltered
    this.land(m.time, cam, m.zone, m.weather)
    this.motors(m, cam)
    this.light(m, this.quality, cam)
    this.chute.visible = m.descent
    this.chute.rotation.z = Math.sin(m.time * 1.91) * 0.057
    this.chute.rotation.x = 0.025 * Math.sin(m.time * 2.3)
    this.chute.scale.y = 1 + 0.009 * Math.cos(m.time * 3.5)
    for (let a of m.actors) this.players[a.id].update(a, m, dt, this.fx)
    // Reuse geometry across the field and only allocate a mesh for nearby loot.
    let used = 0
    for (let i = 0; i < m.loot.length; i++) {
      const s = m.loot[i]
      if (
        s.taken ||
        s.unlock > m.groundTime + 7 ||
        Math.abs(s.x - m.me.x) > 174 ||
        dist(s, m.me) > (s.air ? 174 : 61)
      )
        continue
      const prefab = s.kind === 'gun' ? this.caches[s.gunId] : this.crates[s.kind]
      let child = this.drops.children[used++]
      if (!child) {
        child = prefab.clone()
        this.drops.add(child)
      }
      child.geometry = prefab.geometry
      child.material = prefab.material
      child.visible = true
      child.position.set(s.x, s.y + 0.023 + Math.max(0, (s.unlock || 0) - m.groundTime) * 7, s.z)
      child.rotation.y = i * 0.244
      child.scale.setScalar(s.air ? 1 : s.kind === 'gun' ? 1.03 : 1)
    }
    for (let i = used; i < this.drops.children.length; i++) this.drops.children[i].visible = false
    for (let t of this.traces)
      if (t.ttl > 0) {
        const head = clamp(1 - t.ttl / t.life + Math.min(0.3, 0.017 / t.life), 0, 1)
        const tail = Math.max(0, head - Math.min(0.29, 0.018 / t.life))
        const start = t.mesh.position.copy(t.from).lerp(t.to, tail)
        const end = this.temp.copy(t.from).lerp(t.to, head)
        start.y -= t.drop * tail * tail
        end.y -= t.drop * head * head
        t.mesh.scale.z = start.distanceTo(end)
        start.lerp(end, 0.5)
        t.mesh.lookAt(end)
        t.mesh.material.opacity = 0.93 * clamp(t.ttl / 0.043, 0, 1)
        t.ttl -= dt
        t.mesh.visible = true
      } else t.mesh.visible = false
    this.renderer.render(this.scene, cam)
  }
}
