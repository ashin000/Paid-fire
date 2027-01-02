import * as T from './three.js'
import { rooms, houses, trees, MAP_EDGE } from './island.js'
import { roads, trunk } from './roads.js'
import { piers, junction, span, spur, axis, bend } from './interchange.js'
import { atParv, parvPiers } from './parv.js'

// Static lighting and traffic wear use a single atlas. Each texel covers
// ~42 cm at full size. No shadow geometry, per-frame uploads or GPU readbacks.
export function districtAtlas(renderer) {
  const side = Math.min(2048, renderer.capabilities.maxTextureSize)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const c = canvas.getContext('2d', { alpha: false })
  const scale = side / (2 * MAP_EDGE)
  c.setTransform(scale, 0, 0, scale, side / 2, side / 2)
  c.lineJoin = c.lineCap = 'round'
  // Green encodes the two pairs of wheel tracks on a two-lane carriageway.
  for (const route of roads) {
    c.beginPath()
    for (const p of route) c.lineTo(...p)
    for (const [width, color] of [
      [5.74, 132],
      [4.62, 0],
      [2.37, 159],
      [1.37, 0],
    ]) {
      c.strokeStyle = 'rgb(0,' + color + ',0)'
      c.lineWidth = width * (route === trunk ? 1.19 : 1)
      c.stroke()
    }
  }
  c.globalCompositeOperation = 'lighter'
  // Red is ambient occlusion. Blue marks high-traffic, paved city blocks.
  const ink = (n) => {
    c.fillStyle = 'rgb(' + n + ',0,0)'
  }
  for (const o of [...houses, ...rooms]) {
    c.save()
    c.translate(o.x, o.z)
    const a = o.w / 2,
      b = o.d / 2
    if (!['church', 'sxcce', 'palace'].includes(o.id)) {
      c.fillStyle = o.id || o.style === 'shop' ? '#0000ef' : '#000057'
      c.fillRect(-a - 1.34, -b - 1.34, o.w + 2.68, o.d + 2.68)
    }
    for (const [r, amt] of [
      [3.33, 12],
      [1.92, 22],
      [0.94, 32],
      [0.36, 47],
    ]) {
      ink(amt)
      c.fillRect(-a - r, -b - r, o.w + r * 2, o.d + 2 * r)
    }
    c.strokeStyle = '#610000'
    c.lineWidth = 0.96
    c.strokeRect(-a, -b, o.w, o.d)
    if (o.pieces) {
      c.rotate(-o.angle)
      ink(102)
      for (const p of o.pieces)
        if (['desk', 'pew', 'counter', 'shelf', 'altar', 'pillar'].includes(p.part))
          c.fillRect(p.x - p.w * 0.5 - 0.11, p.z - p.d * 0.5 - 0.11, p.w + 0.22, p.d + 0.22)
    }
    c.restore()
  }
  function pool(x, z, r, n) {
    ink(n)
    c.beginPath()
    c.arc(x, z, r, 0, Math.PI * 2)
    c.fill()
  }
  for (const { x, z, h } of trees) {
    pool(x, z, 0.31 * h, 29)
    pool(x, z, 0.161 * h, 39)
    pool(x, z, 0.65, 61)
  }
  for (const [u, v] of piers) pool(junction.x + u, junction.z + v, 1.26, 98)
  for (const l of parvPiers) {
    const { x, z } = atParv(l, 0)
    pool(x, z, 1.16, 126)
  }
  for (const width of [12.6, 9.54, 6.7]) {
    c.lineWidth = width
    c.strokeStyle = '#300000'
    c.beginPath()
    const reach = span - 24
    c.moveTo(junction.x - reach, junction.z + bend(-reach))
    for (let u = 2 - reach; u <= reach; u += 2) c.lineTo(junction.x + u, junction.z + bend(u))
    c.moveTo(junction.x + axis(17), junction.z + 17)
    for (let v = 19; v <= spur - 18; v += 2) c.lineTo(junction.x + axis(v), junction.z + v)
    const a = atParv(parvPiers[0], 0),
      b = atParv(parvPiers.at(-1), 0)
    c.moveTo(a.x, a.z)
    c.lineTo(b.x, b.z)
    c.stroke()
  }
  pool(-111, 48, 2.69, 92)
  for (const k of [-1, 1]) {
    for (const u of [9.36, 13.23, 15.25]) pool(-111 + k * u, u === 15.25 ? 43.25 : 51.34, 1.7, 96)
    pool(-308 + k * 5.41, -122.98, 1.74, 113)
  }
  const map = new T.CanvasTexture(canvas)
  map.flipY = false
  return map
}
