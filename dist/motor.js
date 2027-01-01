import { paints } from './traffic.js'
import { junction, bend, mainLevel, span } from './interchange.js'
import { auto, wheel } from './street.js'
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
  return (m, cam) => {
    const near =
      m.traffic && Math.abs(cam.position.x - junction.x) < 151 && Math.abs(cam.position.z - junction.z) < 135
    for (const [i, car] of pool.entries()) {
      car.visible = !!near
      if (!near) continue
      const { x, y, z, u, dir } = m.traffic[i]
      const yaw = Math.atan2(bend(u + 0.8) - bend(u - 0.8), 1.6)
      const slope = Math.atan2(mainLevel(u + 1) - mainLevel(u - 1), 2)
      car.position.set(x, y + 0.029, z)
      car.rotation.set(0, (dir < 0 ? Math.PI : 0) - yaw, slope * dir, 'YXZ')
      // The ends are hidden below the crest from the junction.
      car.visible = Math.abs(u) < span - 1.95
    }
  }
}
