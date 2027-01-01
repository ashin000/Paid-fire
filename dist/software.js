// Software 3D path for browsers with WebGL disabled. It consumes the same
// Three.js meshes, camera transforms and colors, with a smaller depth buffer.
import { Matrix4, Frustum } from './three.js'
const pack = (r, g, b) => (255 << 24) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0)
const tint = (r, g, b, t) => pack(r + (187 - r) * t, g + (225 - g) * t, b + (227 - b) * t)
const srgb = (x) =>
  Math.min(255, Math.round(255 * (x < 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)))
const lut = Uint8Array.from({ length: 1025 }, (_, i) => srgb(i / 1024))
const rgb = (c) => lut[Math.min(1024, Math.max(0, (c * 1024) | 0))]
const fog = Float32Array.from({ length: 600 }, (_, i) => 1 - Math.exp(-i * i * 0.0000275))
export class SoftwareRenderer {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })
    this.mv = new Matrix4()
    this.vp = new Matrix4()
    this.frustum = new Frustum()
    this.verts = new Float32Array(0)
    this.clip = new Uint8Array(0)
    this.near = 0.095
    this.cross = new Float64Array(12)
  }
  setPixelRatio(r) {
    this.r = r
  }
  setSize(w, h) {
    let limit = this.r * this.r * w * h,
      scale = Math.min(
        this.r,
        Math.sqrt((limit < 520000 ? 175000 : limit > 1550000 ? 640000 : 360000) / (w * h)),
      )
    this.w = this.canvas.width = Math.max(1, Math.round(w * scale))
    this.h = this.canvas.height = Math.max(1, Math.round(h * scale))
    this.frame = this.ctx.createImageData(this.w, this.h)
    this.pix = new Uint32Array(this.frame.data.buffer)
    this.z = new Float32Array(this.w * this.h)
    this.cacheColor = new Uint32Array(this.w * this.h)
    this.cacheDepth = new Float32Array(this.w * this.h)
    this.saved = null
  }
  background(camera) {
    const { w, h, f, pix, z } = this,
      p = camera.rotation.x,
      s = Math.sin(p),
      c = Math.cos(p)
    for (let j = 0; j < h; j++) {
      const a = s + (c * (h / 2 - j)) / f
      let k = Math.min(1, Math.max(0, a * 2.1)),
        col,
        depth = 0
      if (a > 0) col = pack(251 - 166 * k, 237 - 45 * k, 196 + 38 * k)
      else {
        let d = (camera.position.y - (this.waterLevel ?? 0.03)) / Math.max(0.00001, -a)
        depth = 1 / Math.max(this.near, d)
        let t = Math.min(1, d / 410),
          v = Math.round(6 * Math.sin(d * 1.7))
        col = pack(13 + 196 * t, 173 + 59 * t + v, 184 + 47 * t + v)
      }
      pix.fill(col, j * w, j * w + w)
      z.fill(depth, j * w, j * w + w)
    }
  }
  // Projected reciprocal depth is linear across a screen-space triangle.
  triangle(ax, ay, az, bx, by, bz, cx, cy, cz, col, alpha) {
    const { w, h, z, pix } = this
    if (ay > by) {
      let t = ay
      ay = by
      by = t
      t = ax
      ax = bx
      bx = t
      t = az
      az = bz
      bz = t
    }
    if (by > cy) {
      let t = by
      by = cy
      cy = t
      t = bx
      bx = cx
      cx = t
      t = bz
      bz = cz
      cz = t
    }
    if (ay > by) {
      let t = ay
      ay = by
      by = t
      t = ax
      ax = bx
      bx = t
      t = az
      az = bz
      bz = t
    }
    const y0 = Math.max(0, Math.ceil(ay)),
      y2 = Math.min(h, Math.ceil(cy))
    if (y0 >= y2 || cy - ay < 0.00001) return
    const sx = (cx - ax) / (cy - ay),
      sz = (cz - az) / (cy - ay)
    let left = ax + sx * (y0 - ay),
      zl = az + sz * (y0 - ay)
    const delta = bx - ax - (by - ay) * sx
    if (Math.abs(delta) < 0.00001) return
    const dz = (bz - az - (by - ay) * sz) / delta
    const d1 = (bx - ax) / (by - ay || 1),
      d2 = (cx - bx) / (cy - by || 1)
    for (let y = y0; y < y2; y++, left += sx, zl += sz) {
      const right = y < by ? ax + (y - ay) * d1 : bx + (y - by) * d2
      let x0 = Math.max(0, Math.ceil(Math.min(left, right))),
        x1 = Math.min(w, Math.ceil(Math.max(left, right)))
      let depth = zl + (x0 - left) * dz
      for (let i = y * w + x0, end = y * w + x1; i < end; i++, depth += dz) {
        if (z[i] >= depth) continue
        if (!alpha) {
          pix[i] = col
          z[i] = depth
        } else {
          let prev = pix[i]
          pix[i] = pack(
            (prev & 255) * 0.77 + (col & 255) * 0.23,
            ((prev >>> 8) & 255) * 0.77 + ((col >>> 8) & 255) * 0.23,
            ((prev >>> 16) & 255) * 0.77 + ((col >>> 16) & 255) * 0.23,
          )
        }
      }
    }
  }
  clipped(a, b, c, col, alpha) {
    const v = this.verts,
      near = this.near,
      out = this.cross
    let last = c,
      size = 0
    for (let i of [a, b, c]) {
      const prev = v[last + 2],
        depth = v[i + 2]
      if (prev < near !== depth < near) {
        let k = (near - prev) / (depth - prev)
        out[size++] = this.w * 0.5 + (v[last] + k * (v[i] - v[last])) / near
        out[size++] = this.h * 0.5 + (v[last + 1] + k * (v[i + 1] - v[last + 1])) / near
        out[size++] = 1 / near
      }
      if (depth >= near) {
        out[size++] = this.w * 0.5 + v[i] / depth
        out[size++] = this.h * 0.5 + v[i + 1] / depth
        out[size++] = 1 / depth
      }
      last = i
    }
    for (let i = 6; i < size; i += 3)
      this.triangle(
        out[0],
        out[1],
        out[2],
        out[i - 3],
        out[i - 2],
        out[i - 1],
        out[i],
        out[i + 1],
        out[i + 2],
        col,
        alpha,
      )
  }
  draw(mesh, camera) {
    const geo = mesh.geometry,
      mat = mesh.material
    if (geo.type === 'SphereGeometry' || geo.type === 'PlaneGeometry') return
    if (!this.frustum.intersectsObject(mesh)) return
    const pos = geo.attributes.position.array,
      cols = geo.attributes.color?.array,
      index = geo.index?.array
    let n = pos.length / 3
    if (this.clip.length < n) {
      this.clip = new Uint8Array(n)
      this.verts = new Float32Array(n * 6)
    }
    const { w, h, f, clip, verts: v } = this,
      t = this.mv.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld).elements
    let alpha = (mat.transparent && mat.opacity < 0.55) || mat.isShaderMaterial
    const fixed = mat.isShaderMaterial ? pack(46, 168, 255) : mat.color?.getHex() || 0
    const base = mat.isShaderMaterial ? fixed : pack(fixed >> 16, (fixed >> 8) & 255, fixed & 255)
    for (let j = 0, k = 0; j < n; j++, k += 3) {
      const x = pos[k],
        y = pos[k + 1],
        z = pos[k + 2]
      const d = -t[2] * x - t[6] * y - t[10] * z - t[14],
        X = (t[0] * x + t[4] * y + t[8] * z + t[12]) * f,
        Y = -(t[1] * x + t[5] * y + t[9] * z + t[13]) * f
      const off = j * 6
      v[off] = X
      v[off + 1] = Y
      v[off + 2] = d
      if (d < this.near) {
        clip[j] = 16
        continue
      }
      const inv = 1 / d,
        sx = w * 0.5 + X * inv,
        sy = h * 0.5 + Y * inv
      clip[j] = (sx < 0 ? 1 : sx > w ? 2 : 0) | (sy < 0 ? 4 : sy > h ? 8 : 0)
      v[off + 3] = sx
      v[off + 4] = sy
      v[off + 5] = inv
    }
    for (let i = 0, l = index ? index.length : n; i < l; i += 3) {
      let ia = index ? index[i] : i,
        ib = index ? index[i + 1] : i + 1,
        ic = index ? index[i + 2] : i + 2
      if (clip[ia] & clip[ib] & clip[ic]) continue
      let a = ia * 6,
        b = ib * 6,
        c = ic * 6,
        col = base
      if (cols) {
        const k = ia * 3
        const haze = mat.fog
          ? fog[Math.min(599, Math.max(0, Math.round((v[a + 2] + v[b + 2] + v[c + 2]) / 3)))]
          : 0.34
        col = tint(rgb(cols[k]), rgb(cols[k + 1]), rgb(cols[k + 2]), haze)
      }
      if ((clip[ia] | clip[ib] | clip[ic]) & 16) this.clipped(a, b, c, col, alpha)
      else
        this.triangle(
          v[a + 3],
          v[a + 4],
          v[a + 5],
          v[b + 3],
          v[b + 4],
          v[b + 5],
          v[c + 3],
          v[c + 4],
          v[c + 5],
          col,
          alpha,
        )
    }
  }
  render(scene, camera) {
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(
      this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    this.f = (this.h / 2) * camera.projectionMatrix.elements[5]
    // Reuse the land and sky while a stationary player is aiming or shooting.
    // Avatars, pickups, blades, the storm and tracers still update every frame.
    if (this.saved?.equals(this.vp)) {
      this.pix.set(this.cacheColor)
      this.z.set(this.cacheDepth)
    } else {
      this.background(camera)
      for (const obj of scene.children) if (obj.userData.fixed && obj.visible) this.draw(obj, camera)
      this.cacheColor.set(this.pix)
      this.cacheDepth.set(this.z)
      this.saved = this.vp.clone()
    }
    const translucent = []
    scene.traverseVisible((o) => {
      if (!o.isMesh || o.userData.fixed) return
      if (o.material.transparent) translucent.push(o)
      else this.draw(o, camera)
    })
    for (let o of translucent) this.draw(o, camera)
    this.ctx.putImageData(this.frame, 0, 0)
  }
}
