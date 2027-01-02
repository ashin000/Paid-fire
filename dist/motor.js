import { routes } from './service.js'
import { drawBus } from './landmarks.js'
import * as T from './three.js'
import { paints } from './traffic.js'
import { junction, bend, mainLevel, span } from './interchange.js'
import { auto, wheel, cycle } from './street.js'
import { Batch } from './scenery.js'

export function compact(draw, paint) {
  const { b, box } = draw,
    glass = 0x283f48,
    dark = 0x232526
  // Body panels from sill to roof, including the sloped rear glass.
  const slices = [
    [-2.04, 0.76, 0.77],
    [-1.77, 0.94, 0.87],
    [-1.38, 1.51, 0.73],
    [0.36, 1.54, 0.7],
    [1.11, 0.94, 0.83],
    [1.91, 0.82, 0.8],
    [2.02, 0.64, 0.73],
  ]
  box(0, 0.49, 0, 4.01, 0.43, 1.61, paint)
  for (let i = 1; i < slices.length; i++) {
    const [a, h, w] = slices[i - 1],
      [x, y, z] = slices[i]
    b.quad([a, h, -w], [a, h, w], [x, y, z], [x, y, -z], i === 4 || i === 2 ? glass : paint)
    for (const k of [-1, 1])
      b.quad([a, h, k * w], [x, y, k * z], [x, 0.56, k * 0.82], [a, 0.56, k * 0.82], paint, 0.87)
  }
  for (const k of [-1, 1]) {
    const q = (x, y) => [x, y, k * (0.885 - 0.155 * (y - 0.97))]
    b.quad(q(-1.58, 0.99), q(-1.33, 1.43), q(-0.56, 1.43), q(-0.56, 0.99), glass)
    b.quad(q(-0.48, 0.99), q(-0.48, 1.43), q(0.32, 1.43), q(0.93, 0.99), glass)
    box(0.79, 1.062, k * 0.939, 0.24, 0.128, 0.214, dark)
    box(-2.025, 0.72, k * 0.57, 0.083, 0.19, 0.353, 0xe13220)
    box(1.988, 0.645, k * 0.59, 0.13, 0.153, 0.331, 0xfff4ce)
    box(1.997 * k, 0.31, 0, 0.101, 0.141, 1.573, dark)
    box(k * 2.05, 0.508, 0, 0.044, 0.147, 0.49, 0xf7d77e)
    box(k * 1.07, 1.554, 0, 0.041, 0.026, 1.23, 0x576565)
    for (const x of [-1.28, 1.32]) wheel(draw, x, 0.327, k * 0.801, 0.323, 0.108)
  }
  box(-2.03, 0.9, 0, 0.04, 0.45, 1.51, glass)
  box(2.02, 0.662, 0, 0.06, 0.18, 0.745, dark)
  box(-1.09, 1.545, 0, 1.38, 0.03, 1.28, paint)
}
export function motorPool(scene) {
  const pool = paints.map((paint) => {
    const b = new Batch()
    const draw = { b, p: (...a) => a, box: (...a) => b.box(...a) }
    if (paint) compact(draw, paint)
    else auto(draw, 0, 0)
    const car = b.mesh()
    car.name = 'scenery'
    scene.add(car)
    car.visible = false
    return car
  })
  const service = routes.map((kind, i) => {
    const b = new Batch()
    const draw = {
      b,
      p: (...p) => p,
      box: (x, y, z, w, h, d, c, layer = 0) => {
        b.layer = layer
        b.box(x, y, z, w, h, d, c)
      },
      sign: () => {},
    }
    if (kind === 'bus') {
      drawBus(draw, 0, i)
      // Rotate the model from depot coordinates to the road's local +X.
      for (let j = 0; j < b.v.length; j += 3) {
        const x = b.v[j]
        b.v[j] = (b.v[j + 2] + 2) * 0.78
        b.v[j + 1] *= 0.805
        b.v[j + 2] = -x * 0.78
      }
    } else if (kind === 'bike') {
      cycle(draw, 0, 0, i)
      b.rock(-0.16, 1.044, 0, 0.214, 0.316, 0.205, i === 2 ? 0x3e686e : 0xb85739)
      b.rock(-0.063, 1.456, 0, 0.163, 0.19, 0.163, 0x252b33)
      b.rock(0.028, 1.45, 0, 0.088, 0.107, 0.166, 0x426278)
      for (const k of [-1, 1]) {
        b.cyl(0.375, 1.023, k * 0.182, 0.059, 0.081, 0.174, 0x734832, 7, -0.481)
        b.cyl(0.213, 0.367, k * 0.202, 0.079, 0.113, 0.443, 0x2f394a, 7, -0.342)
      }
    } else auto(draw, 0, 0)
    const entity = b.mesh()
    entity.name = 'scenery'
    entity.visible = false
    scene.add(entity)
    return entity
  })
  const walkers = sidewalks(scene)
  return (m, cam) => {
    const near =
      m.traffic && Math.abs(cam.position.x - junction.x) < 151 && Math.abs(cam.position.z - junction.z) < 135
    walkers(near, m.time, cam.position)
    for (const [i, obj] of service.entries()) {
      const c = m.service?.[i]
      obj.visible = !!(near && c && !c.hidden)
      if (!obj.visible) continue
      const eye = cam.position
      // Avoid showing the inside of a bus while backing the camera past it.
      if (
        Math.abs(eye.y - c.y) < c.height + 0.23 &&
        Math.abs(eye.x - c.x) < c.length + 0.39 &&
        Math.abs(eye.z - c.z) < c.width + Math.abs(Math.sin(c.yaw)) * c.length + 0.23
      ) {
        obj.visible = false
        continue
      }
      obj.position.set(c.x, c.y, c.z)
      obj.rotation.set(0, (c.dir < 0 ? Math.PI : 0) - c.yaw, 0)
    }
    for (const [i, car] of pool.entries()) {
      car.visible = !!near
      if (!near) continue
      const { x, y, z, u, dir } = m.traffic[i]
      const yaw = Math.atan2(bend(u + 0.8) - bend(u - 0.8), 1.6)
      const slope = Math.atan2(mainLevel(u + 1) - mainLevel(u - 1), 2)
      car.position.set(x, y + 0.029, z)
      car.rotation.set(0, (dir < 0 ? Math.PI : 0) - yaw, slope * dir, 'YXZ')
      // The ends are hidden below the crest from the junction.
      car.visible =
        Math.abs(u) < span - 1.95 &&
        !(
          Math.abs(cam.position.x - x) < 2.28 &&
          Math.abs(cam.position.z - z) < 1.37 &&
          Math.abs(cam.position.y - y) < 2.06
        )
    }
  }
}

// Walkers are ambient, have no hit boxes, and are absent in competitive play.
// Reuse the four joint pairs and five meshes as the camera moves across town.
function sidewalks(scene) {
  const plans = [
    [-36, -20, -1, 0xc58c46],
    [-14, 4, -1, 0x3c7779],
    [18, 39, -1, 0xb56356],
    [28, 44, 1, 0xb2aca6],
    [-43, -29, 1, 0x6a76ab],
  ]
  const people = plans.map(([a, b, k, color], i) => {
    const root = new T.Group()
    root.visible = false
    scene.add(root)
    const mesh = (batch, x, y, z) => {
      const m = batch.mesh()
      m.name = 'scenery'
      m.position.set(x, y, z)
      root.add(m)
      return m
    }
    const torso = new Batch(),
      skin = 0xa77250,
      trousers = i % 2 ? 0x2d3740 : 0x574b40
    torso.cyl(0, 0.78, 0, 0.176, 0.201, 0.541, color, 8)
    torso.rock(0, 1.291, 0, 0.243, 0.112, 0.149, color)
    torso.cyl(0, 1.32, 0, 0.076, 0.076, 0.152, skin, 7)
    torso.rock(0, 1.532, 0, 0.137, 0.174, 0.14, skin)
    torso.rock(-0.026, 1.614, 0, 0.129, 0.102, 0.146, 0x312523)
    const shirt = mesh(torso, 0, 0, 0)
    const limbs = []
    for (const side of [-1, 1]) {
      const leg = new Batch(),
        arm = new Batch()
      leg.cyl(0, -0.735, 0, 0.071, 0.104, 0.758, trousers, 7)
      leg.rock(0.052, -0.753, 0, 0.142, 0.065, 0.077, 0x282521)
      arm.cyl(0, -0.291, 0, 0.069, 0.085, 0.32, color, 8)
      arm.cyl(0.072, -0.557, 0, 0.044, 0.065, 0.288, skin, 7, -0.072)
      arm.rock(0.072, -0.574, 0, 0.059, 0.087, 0.057, skin)
      limbs.push({ side, leg: mesh(leg, 0, 0.825, side * 0.105), arm: mesh(arm, 0, 1.282, side * 0.222) })
    }
    return { root, shirt, limbs, a, b, k }
  })
  return (enabled, time, eye) => {
    for (const [i, o] of people.entries()) {
      const { root, limbs, a, b, k, shirt } = o
      const d = b - a,
        t = (time * (1.16 + 0.1 * (i % 3)) + i * 7.7) % (d * 2)
      const u = a + Math.min(t, 2 * d - t),
        x = junction.x + u,
        z = junction.z + k * 11.25 + bend(u)
      root.visible = !!enabled && (x - eye.x) ** 2 + (z - eye.z) ** 2 < 48 ** 2
      if (!root.visible) continue
      root.position.set(x, junction.y + 0.113, z)
      root.rotation.y = t >= d ? Math.PI : 0
      const stride = Math.sin((u - a) * 4.53)
      shirt.position.y = -0.032 * stride * stride
      for (const { side, leg, arm } of limbs) {
        leg.rotation.z = side * 0.353 * stride
        arm.rotation.z = -side * 0.38 * stride
      }
    }
  }
}
