import { muzzleHeight } from './pose.js'
import * as T from './three.js'
import { clamp, height, TAU } from './island.js'
const random = Math.random
// Fixed pool shared by dust, sparks, smoke and tumbling casings. No new
// meshes or GPU buffers are created by a shot or a footstep.
export class Effects {
  constructor(scene) {
    const shape = new T.IcosahedronGeometry(1, 0)
    this.pool = Array.from({ length: 84 }, () => {
      const mesh = new T.Mesh(shape, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }))
      scene.add(mesh)
      return { mesh }
    })
    this.reset()
  }
  reset() {
    this.recoil = this.kick = this.bank = this.drop = this.fallSpeed = 0
    this.cursor = 0
    this.pool.forEach((p) => (p.mesh.visible = false))
  }
  emit(x, y, z, vx, vy, vz, size, life, kind, color) {
    const p = this.pool[this.cursor++ % (this.low ? 26 : this.pool.length)],
      ob = p.mesh
    Object.assign(p, { vx, vy, vz, size, life, kind, age: 0, bounce: 0 })
    ob.position.set(x, y, z)
    ob.rotation.set(random() * 3, random() * 3, random() * 3)
    ob.visible = true
    ob.material.color.setHex(color)
    ob.material.opacity = 0.55
    ob.scale.setScalar(size)
  }
  dust(a, hard = false) {
    const n = hard ? (this.low ? 4 : 13) : 2
    for (let i = 0; i < n; i++) {
      const angle = random() * TAU,
        v = (hard ? 1.7 : 0.61) * (0.4 + random())
      const x = Math.cos(angle),
        z = Math.sin(angle)
      this.emit(
        a.x + x * 0.18,
        a.y + 0.035,
        a.z + z * 0.18,
        x * v,
        this.wet ? 0.4 + random() * 1.22 : 0.24 + random() * 0.5,
        z * v,
        (hard ? 0.038 : 0.017) + random() * 0.031,
        0.23 + random() * 0.18,
        'dust',
        this.wet ? 0xb7d9ed : 0xdac493,
      )
    }
    if (hard) this.drop = 0.125
  }
  shot(a, from) {
    if (!a.id) {
      this.kick += 0.62
      this.bank = (random() - 0.5) * 0.018
    }
    if (this.low && a.id) return
    const s = Math.sin(a.yaw),
      c = Math.cos(a.yaw)
    this.emit(
      a.x + 0.32 * c + 0.38 * s,
      a.y + muzzleHeight(a),
      a.z + 0.32 * s - 0.38 * c,
      c * 2.6,
      1.9 + random(),
      s * 2.6,
      0.024,
      1.05,
      'shell',
      0xffc15b,
    )
    for (let i = 0; i < (this.low ? 1 : 3); i++)
      this.emit(
        from.x,
        from.y,
        from.z,
        s * (0.3 + random()),
        0.48 + random() * 0.59,
        -c * (0.3 + random()),
        0.043,
        0.16 + 0.17 * random(),
        'smoke',
        0xe3ddcd,
      )
  }
  impact(p, hit) {
    const ground = p.y <= height(p.x, p.z) + 0.32
    for (let i = 0; i < (this.low ? 3 : hit ? 8 : 6); i++) {
      const a = random() * TAU,
        s = 0.5 + random() * 3.6,
        spark = hit || (!ground && i < 3)
      this.emit(
        p.x,
        p.y,
        p.z,
        Math.cos(a) * s,
        0.8 + random() * 2.7,
        Math.sin(a) * s,
        spark ? 0.026 : 0.055,
        spark ? 0.14 + random() * 0.17 : 0.28 + random() * 0.26,
        spark ? 'spark' : 'dust',
        spark ? (i % 2 ? 0xffad36 : 0xfff6c1) : 0xcfb486,
      )
    }
  }
  update(dt) {
    // Integrate the camera spring in small steps, even on low frame rates.
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120)
      this.kick -= h * (450 * this.recoil + 34 * this.kick)
      this.recoil += this.kick * h
    }
    this.bank *= Math.exp(-dt * 15)
    this.drop *= Math.exp(-dt * 9)
    for (const p of this.pool) {
      const o = p.mesh
      if (!o.visible) continue
      p.age += dt
      const f = p.age / p.life
      if (f >= 1) {
        o.visible = false
        continue
      }
      const shell = p.kind === 'shell',
        spark = p.kind === 'spark'
      if (spark || shell) p.vy -= dt * 9.81
      else {
        p.vx *= Math.exp(-dt * 4)
        p.vz *= Math.exp(-dt * 4)
      }
      const v = o.position
      v.x += p.vx * dt
      v.y += p.vy * dt
      v.z += p.vz * dt
      if (shell || spark) {
        const floor = height(v.x, v.z)
        if (v.y < floor && p.vy < 0) {
          if (!shell || p.bounce++) {
            o.visible = false
            continue
          }
          v.y = floor + 0.02
          p.vy *= -0.34
          p.vx *= 0.5
          p.vz *= 0.5
        }
        if (spark) o.lookAt(v.x + p.vx, v.y + p.vy, v.z + p.vz)
        else {
          o.rotation.x += dt * 21
          o.rotation.z += dt * 14
        }
        const r = p.size * (shell ? 1 : 1 - f * 0.85)
        o.scale.set(r * 0.68, r * 0.68, r * (spark ? 4.5 : 2.1))
        o.material.opacity = 1 - f * f
      } else {
        const r = p.size * (1 + f * 2.75)
        o.scale.set(r * 1.23, r * 0.83, r)
        o.material.opacity = (p.kind === 'smoke' ? 0.28 : 0.39) * (1 - f) ** 2
      }
    }
  }
}
