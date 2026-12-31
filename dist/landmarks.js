import { publicSpaces } from './neighborhoods.js'
import { street } from './street.js'
import { loadTamil } from './tamil.js'
import * as T from './three.js'
import { towns, bays, arches, wings, riverX, lake } from './district.js'
import { randomStream } from './island.js'

const wood = 0x653721,
  dark = 0x382722,
  chalk = 0xf3e6c7,
  iron = 0x344652,
  glass = 0x205067,
  stone = 0xa89c84,
  amber = 0xffbf22,
  green = 0x126749
// Site-local primitives. Keep all opaque pieces in the existing spatial batches.
function builder(at, t, signs) {
  const b = at(t.x, t.z)
  const p = (x, y, z) => [t.x + x, t.y + y, t.z + z]
  const box = (x, y, z, w, h, d, c, layer = 0) => {
    b.layer = layer
    b.box(...p(x, y, z), w, h, d, c)
  }
  const pole = (x, y, z, r, h, c) => b.cyl(...p(x, y, z), r, r, h, c, 8)
  const quad = (a, c, d, e, col, shade = 1) => b.quad(p(...a), p(...c), p(...d), p(...e), col, shade)
  const sign = (x, y, z, w, h, ta, en, bg = green, angle = 0) =>
    signs.push({ position: p(x, y, z), w, h, ta, en, bg, angle })
  return { b, p, box, pole, quad, sign }
}
// The small font subset is included for devices without Tamil system fonts.
const fonts = typeof document === 'undefined' ? null : loadTamil().catch(() => {})
// All bilingual route boards share one texture and draw call.
function lettering(scene, signs) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  // Repeated shop names reuse a single atlas slot on every facade.
  const slots = new Map(),
    columns = 8
  for (const s of signs) {
    const key = s.ta + '|' + s.en + '|' + s.bg
    if (!slots.has(key)) slots.set(key, slots.size)
    s.slot = slots.get(key)
  }
  canvas.width = 2048
  canvas.height = slots.size <= 64 ? 1024 : 2048
  const ctx = canvas.getContext('2d')
  if (!ctx?.fillText) return
  ctx.scale(0.5, 1)
  const xyz = [],
    uv = []
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  function paint(build) {
    signs.forEach(({ position: [x, y, z], w, h, ta, en, bg, angle, slot: i }) => {
      const left = (i % columns) * 512,
        top = Math.floor(i / columns) * 128
      ctx.fillStyle = '#' + bg.toString(16).padStart(6, '0')
      ctx.fillRect(left, top, 512, 128)
      ctx.strokeStyle = '#fff4cf'
      ctx.lineWidth = 3
      ctx.strokeRect(left + 5, top + 5, 502, 118)
      ctx.textAlign = 'center'
      ctx.fillStyle = bg === 0xe9e7dc ? '#773131' : '#f4f4ed'
      ctx.font = '43px RouteTamil, "Noto Sans Tamil", sans-serif'
      ctx.fillText(ta, left + 256, top + 51, 486)
      if (bg === 0xe9e7dc) ctx.fillStyle = '#182f42'
      ctx.font = '50px Cond, sans-serif'
      ctx.fillText(en, left + 256, top + 108, 486)
      if (!build) return
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [1, 1],
        [0, 1],
        [0, 0],
      ]) {
        xyz.push(x + (a - 0.5) * w * Math.cos(angle), y + (0.5 - b) * h, z - (a - 0.5) * w * Math.sin(angle))
        uv.push((left + 2 + a * 508) / (512 * columns), 1 - (top + 2 + b * 124) / canvas.height)
      }
    })
    texture.needsUpdate = true
  }
  paint(true)
  fonts?.then(() => paint(false))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }))
  mesh.name = 'Route boards'
  scene.add(mesh)
}

function market({ box, pole, sign }) {
  box(0, -0.075, 0, 26, 0.24, 75, 0x656461, 7)
  for (const k of [-1, 1]) {
    box(12.8 * k, 0.085, 0, 1.25, 0.25, 75, stone, 1)
    box(3 * k, 0.05, 0, 0.12, 0.02, 75, chalk)
    for (let i = -17; i <= 17; i++) box(8.8 * k, 0.058, 2.1 * i, 0.09, 0.02, 1.3, chalk)
    for (let j = -3; j <= 3; j++) {
      const z = j * 10,
        h = 7 + (j & 1) * 2
      const c = [0xe8ab73, 0x94d4cd, 0xfaf1c5, 0xbabbd8, 0xf19576, 0x88b4cd, 0xf0d487][j + 3]
      box(k * 18, h / 2, z, 9.5, h, 9.8, c, 1)
      box(k * 17.8, h, z, 10, 0.38, 9.9, chalk)
      for (let u = -1; u <= 1; u++) {
        box(k * 13.17, 5.35, z + 3 * u, 0.2, 1.87, 2.35, glass, 8)
        box(k * 13.06, 5.4, z + 3 * u, 0.09, 1.85, 0.1, iron)
        box(k * 13.19, 1.62, z + 3 * u, 0.2, 2.9, 2.7, [green, glass, iron][u + 1])
      }
      box(k * 12.8, 3.32, z, 1.35, 0.21, 9.8, c)
      box(k * 13.05, 3.89, z, 0.3, 1.05, 9.8, 0x8b2d25)
      box(k * 12.8, 4.51, z, 1.35, 0.14, 9.8, chalk)
      // Cloth sunshades, rolled shutters and steel fittings sit just above head height.
      for (let n = 0; n < 10; n++) {
        const shade = n % 2 ? 0xebd8b7 : [0x984732, 0x33786a, 0x365479][(j + 3) % 3]
        box(k * 12.33, 3.108, z - 4.36 + n * 0.97, 1.92, 0.088, 0.975, shade)
        box(k * 11.39, 3.016, z - 4.36 + n * 0.97, 0.11, 0.24, 0.975, shade)
      }
      for (const u of [-3, 0, 3]) {
        box(k * 13.01, 1.46, z + u, 0.116, 2.61, 2.6, 0x787d73, 4)
        box(k * 12.93, 0.25, z + u, 0.072, 0.135, 2.6, iron)
        box(k * 12.89, 0.42, z + u, 0.113, 0.16, 0.29, stone)
      }
      const [ta, en] = [
        ['குமரி', 'KUMARI SILKS'],
        ['சந்தை', 'FRESH MARKET'],
        ['தேநீர்', 'TEA STALL'],
        ['மலர்', 'MALAR STORES'],
      ][(j + 3) % 4]
      sign(
        k * 12.85,
        3.86,
        z,
        8.8,
        1.05,
        ta,
        en,
        [0x8e3525, green, 0x176092][(j + 3) % 3],
        (-k * Math.PI) / 2,
      )
    }
  }
  for (let j = -3; j <= 3; j++) {
    const z = j * 11
    box(0, 3.15, z, 1.2, 6.3, 2, 0x93a799, 1)
    box(0, 5.95, z, 8.4, 0.54, 2, 0x849d9a)
    box(0, 0.4, z, 1.55, 0.82, 2.28, iron)
    box(0, 0.71, z, 1.58, 0.18, 2.3, amber)
  }
  box(0, 7, 0, 10.4, 0.4, 78, stone)
  for (const k of [-1, 1]) {
    for (const x of [1.9, 4.65]) {
      box(k * x, 6.6, 0, 0.32, 0.61, 78, 0x276785)
      box(k * x, 6.3, 0, 0.58, 0.08, 78, 0x295473)
    }
    box(k * 5, 7.45, 0, 0.4, 0.65, 78, 0xe2ded1)
    for (let j = -18; j <= 18; j++) box(k * 5.22, 7.5, j * 2.08, 0.05, 0.48, 1, iron)
    for (let j = -3; j <= 3; j++) {
      pole(k * 5, 7.8, 11 * j, 0.06, 3.2, iron)
      box(k * 4.35, 11, 11 * j, 1.45, 0.1, 0.14, iron)
      box(k * 3.7, 10.93, 11 * j, 0.64, 0.08, 0.31, chalk)
    }
    pole(k * 11, 0.12, 6, 0.16, 6.18, iron)
  }
  box(0, 6.02, 6, 0.1 + 22, 0.28, 0.31, iron)
  sign(7.5, 5.24, 6.22, 6.55, 1.64, 'மார்த்தாண்டம்', 'MARTHANDAM  ↑')
  sign(-7.5, 5.24, 6.22, 6.55, 1.64, 'நாகர்கோவில்', '←  NAGERCOIL')
}
function station({ b, p, box, pole, sign }) {
  box(0, -0.087, 7.75, 45, 0.24, 52.5, 0x736f6b, 7)
  box(0, 2.71, -14, 43, 5.5, 6, 0xcaaf92, 1)
  box(0, 0.15, -9, 43, 0.38, 5, 0xc0a986, 1)
  box(0, 4.04, -9, 43.5, 0.35, 5.4, 0xffcc6e)
  box(0, 4.4, -6.5, 43.6, 0.55, 0.19, 0x306e83)
  for (let x = -20; x <= 20; x += 4) {
    box(x, 1.7, -10.94, 3.5, 2.8, 0.24, glass, 8)
    box(x, 2, -7.2, 0.3, 3.9, 0.3, chalk)
    box(x, 0.16, -6.4, 2, 0.36, 0.3, iron)
  }
  sign(0, 5.11, -6.3, 17, 2.55, 'வடசேரி பேருந்து நிலையம்', 'VADASERY  •  NAGERCOIL', 0x124e7b)
  bays.forEach((u, i) => {
    const paint = [0xa24136, 0xd4993d, 0xe1ad42, 0xc58c2c, 0xae443d, 0x376685][i]
    for (const k of [-1, 1]) box(u + 2.1 * k, 0.045, -1, 0.09, 0.02, 12, chalk)
    box(u, 0.43, -2, 2.5, 0.36, 10.2, iron)
    box(u, 1.78, -2, 2.7, 2.81, 10.4, paint)
    box(u, 3.22, -2, 2.77, 0.2, 10.5, 0xe6e3d8)
    box(u, 2.28, -2, 2.74, 1.29, 10.43, 0x102933)
    box(u, 1.43, -2, 2.755, 0.29, 10.45, chalk)
    box(u, 1.13, -2, 2.76, 0.1, 10.45, amber)
    for (let z = -6.45; z < 2.7; z += 1.08) {
      box(u, 2.33, z, 2.78, 1.03, 0.94, 0x34596a, 8)
      box(u, 2.3, z, 2.79, 0.05, 0.93, iron)
    }
    box(u, 2.03, 3.24, 2.41, 1.09, 0.09, 0x214456, 8)
    box(u, 2.02, 3.3, 0.065, 1.1, 0.06, iron)
    box(u, 0.58, 3.23, 2.75, 0.33, 0.15, iron)
    box(u, 0.57, 3.32, 0.56, 0.2, 0.03, amber)
    for (let j = 0; j < 4; j++) box(u, 0.85 + j * 0.096, 3.25, 1.39, 0.049, 0.05, dark)
    for (const k of [-1, 1]) {
      box(u + k * 1.02, 1, 3.29, 0.45, 0.23, 0.09, 0xfffbd4)
      box(u + k * 1.39, 2.54, 3, 0.45, 0.045, 0.04, iron)
      box(u + k * 1.54, 2.39, 3, 0.14, 0.39, 0.16, iron)
      for (const z of [-5, 1.44]) {
        b.rock(...p(u + 1.28 * k, 0.54, z), 0.28, 0.57, 0.59, 0x202124)
        b.rock(...p(u + 1.51 * k, 0.54, z), 0.06, 0.29, 0.29, stone)
      }
    }
    const [ta, en] = [
      ['குளச்சல்', 'COLACHEL'],
      ['மார்த்தாண்டம்', 'MARTHANDAM'],
      ['கன்னியாகுமரி', 'KANYAKUMARI'],
      ['தக்கலை', 'THUCKALAY'],
      ['பேச்சிப்பாறை', 'PECHIPARAI'],
      ['நெல்லை', 'NELLAI'],
    ][i]
    sign(u, 2.89, 3.31, 2.34, 0.52, ta, en, 0x14242b)
  })
}
function palace({ b, p, box, pole, quad, sign }) {
  const tile = 0xb8522d
  function roof(x, y, z, w, d, h) {
    const e = w / 2,
      r = d / 2,
      a = Math.max(0.45, e - r * 0.76)
    const left = [x - a, y + h, z],
      right = [x + a, y + h, z]
    b.layer = 2
    for (const k of [-1, 1]) {
      const l = [x - e, y, z + r * k],
        o = [x + e, y, z + r * k]
      quad(l, o, right, left, tile, k === 1 ? 1 : 0.78)
      b.tri(p(x + k * e, y, z - r), p(x + k * e, y, z + r), p(x + k * a, y + h, z), tile, 0.84)
      box(x, y - 0.055, z + k * r, w, 0.19, 0.2, dark, 4)
      box(x + k * e, y - 0.055, z, 0.21, 0.19, d, dark, 4)
      b.layer = 2
    }
    box(x, y + h, z, 2 * a + 0.45, 0.21, 0.29, 0x743827, 2)
  }
  function gable(x, y, z, w, h) {
    const a = [x - w / 2, y, z],
      c = [x + w / 2, y, z],
      d = [x, y + h, z]
    b.layer = 4
    b.tri(p(...a), p(...c), p(...d), wood, 1.2)
    for (let j = -5; j <= 5; j++) {
      const l = (1 - Math.abs(j) / 6) * h
      box(x + (j * w) / 12, y + l * 0.47, z + 0.06, 0.13, l * 0.86, 0.09, dark, 4)
    }
    for (const k of [-1, 1]) {
      const a = x + k * w * 0.55
      quad(
        [x, y + h + 0.21, z + 0.15],
        [a, y - 0.16, z + 0.15],
        [a, y - 0.48, z + 0.15],
        [x, y + h - 0.1, z + 0.15],
        0xc89355,
      )
      quad(
        [x, y + h + 0.21, z + 0.2],
        [a, y - 0.16, z + 0.2],
        [a, y - 0.16, z - 2.65],
        [x, y + h + 0.21, z - 2.65],
        tile,
      )
    }
  }
  box(0, -0.08, 0, 44, 0.21, 36, 0xb99f7b, 1)
  box(0, -0.05, 16, 5, 0.19, 15, 0xc9bda2, 1)
  for (const [x, z, w, d, h] of wings) {
    const f = z + d / 2
    box(x, h / 2, z, w, h, d, chalk, 1)
    box(x, 0.41, z, w + 0.25, 0.82, d + 0.25, 0x716858, 3)
    box(x, 2.95, z, w + 0.55, 0.38, d + 0.55, wood, 4)
    box(x, h - 0.32, z, w + 0.7, 0.67, d + 0.7, dark, 4)
    for (let u = -w / 2 + 0.85; u < w / 2; u += 1.42) {
      box(x + u, 1.95, f, 0.93, 1.37, 0.15, wood, 4)
      box(x + u, 1.95, f + 0.085, 0.75, 1.11, 0.07, dark)
      for (let j = -1; j <= 1; j++) box(x + u + 0.23 * j, 1.95, f + 0.13, 0.04, 1.1, 0.04, 0xb77a47)
      box(x + u, (h + 3) / 2, f + 0.06, 1.38, h - 3, 0.2, wood, 4)
    }
    for (const k of [-1, 1])
      for (let j = -d / 2 + 1; j < d / 2; j += 1.5) box(x + (k * w) / 2, 2, z + j, 0.2, 1.65, 0.92, wood, 4)
    roof(x, h, f - d / 2, w + 2.4, d + 2.8, 3.8)
    gable(x, h - 0.12, f + 1.52, 5.65, 2.15)
  }
  // Tower above the inner courtyard.
  box(-14, 9, -11, 10, 5, 9, 0x754124, 4)
  roof(-14, 11, -11, 13, 12, 3.85)
  box(-14, 14, -11, 6, 3, 5, chalk, 1)
  roof(-14, 15.4, -11, 9, 8, 3.75)
  for (const k of [-1, 1]) {
    box(12 * k, 1.76, 16, 18, 3.6, 1, chalk, 1)
    box(12 * k, 0.44, 16, 18, 0.8, 1.16, stone, 3)
    box(22 * k, 1.75, 12, 1, 3.6, 8, chalk, 1)
    roof(k * 12, 3.55, 16, 18.4, 3, 1.17)
    for (let j = 2; j <= 18; j += 4) {
      box(k * j, 1.8, 14, 0.3, 3.55, 0.3, wood, 4)
      box(k * j, 0.32, 14, 0.54, 0.64, 0.54, stone, 3)
    }
  }
  // The central gate stays open for pedestrians.
  box(0, 3.6, 14, 11, 0.36, 6, wood, 4)
  roof(0, 3.79, 14, 12.8, 8, 2.76)
  box(0, 6.29, 14, 8.5, 2.75, 5.9, wood, 4)
  box(0, 6.21, 17, 8.2, 1.73, 0.11, 0x261c14)
  for (let j = -15; j <= 15; j++) box(j * 0.262, 6.22, 17.11, 0.07, 1.81, 0.16, 0x99582c, 4)
  for (const y of [5.4, 6.15, 7.05]) box(0, y, 17.21, 8.6, 0.12, 0.18, 0x945029, 4)
  roof(0, 7.55, 14, 11, 8, 2.77)
  gable(0, 7.51, 18.03, 5.6, 2.56)
  gable(0, 3.86, 18.04, 4.8, 1.84)
  for (const k of [-1, 1]) {
    const x = 3.35 * k
    box(x, 1.32, 16.64, 0.54, 2.79, 0.33, 0x5b3721, 4)
    for (let j = 0; j < 6; j++) box(x, 0.24 + j * 0.43, 16.84, 0.548, 0.07, 0.12, 0xb5773a)
    pole(x, 2.643, 16.77, 0.28, 0.12, 0xc9903c)
    pole(x, 2.756, 16.77, 0.17, 0.47, 0xffce75)
    pole(x, 3.21, 16.77, 0.26, 0.1, 0x864728)
    pole(x, 3.309, 16.77, 0.073, 0.24, 0xb48147)
    for (let i = 0; i < 5; i++) box(k * (0.48 + i), 7.64, 17.95, 0.133, 0.17, 0.31, 0xb1773c)
  }
  sign(-9, 2.14, 16.55, 8, 1.41, 'பத்மநாபபுரம் அரண்மனை', 'PADMANABHAPURAM', 0x733725)
}

// Water runs along the channel on the south side. Leave the northern lane open.
function aqueduct({ box, quad, sign, pole }, water) {
  for (const x of arches) {
    box(x, -9.7, 0, 1.05, 17.25, 2.4, 0xa58469, 1)
    box(x, -16.96, 0, 1.96, 2.4, 3.33, 0x615f49, 9)
    box(x, -15.72, 0, 1.82, 0.28, 3.13, 0x888270, 9)
    box(x, -6.22, 0, 1.44, 0.28, 2.79, 0x806857, 1)
    box(x, -1.72, 0, 1.87, 0.21, 3.97, 0x786752, 1)
    box(x, -12.4, 0, 1.28, 12.2, 2.58, 0x97765c, 1)
    box(x, -1.35, 0, 1.65, 0.65, 3.85, stone, 1)
    for (const k of [-1, 1])
      quad(
        [x + 0.45, -2.9, k * 1.21],
        [x + 1.8, -1, k * 1.21],
        [x - 1.8, -1, k * 1.21],
        [x - 0.45, -2.9, k * 1.21],
        0x93735d,
      )
  }
  box(0, -0.65, 0, 112, 0.86, 4.75, 0x9d8062, 1)
  box(0, -0.11, 0, 112, 0.22, 5.1, stone, 1)
  for (const z of [-2.4, 1.1, 2.4]) {
    box(0, 0.19, z, 112, 0.37, 0.22, 0xb67c53, 1)
    box(0, 1.03, z, 112, 0.13, 0.17, 0x74462b, 4)
    box(0, 0.64, z, 112, 0.1, 0.1, 0x925a38, 4)
    for (let i = -28; i <= 28; i++) box(i * 2, 0.58, z, 0.15, 1.14, 0.16, 0xb5744e, 1)
  }
  for (let x = -48; x <= 48; x += 16) {
    pole(x, 1, -2.4, 0.065, 2.73, iron)
    box(x, 3.69, -2.048, 0.087, 0.082, 0.78, iron)
    box(x, 3.63, -1.64, 0.35, 0.12, 0.44, 0x635c51)
    box(x, 3.56, -1.64, 0.29, 0.04, 0.36, 0xf6dfac)
    box(x, 0.83, 1.1, 0.33, 0.39, 0.26, 0xe3d4bb, 1)
    box(x, 0.81, 1.1, 0.337, 0.103, 0.29, 0x9c512c)
  }
  water.quad([-56, 0.22, 1.18], [56, 0.22, 1.18], [56, 0.22, 2.34], [-56, 0.22, 2.34], 0x478579)
  for (let z = -30; z < 30; z += 2) {
    const left = (v) => [riverX(v) - 6, -17.25, v],
      right = (v) => [riverX(v) + 6, -17.25, v]
    water.quad(left(z), right(z), right(z + 2), left(z + 2), 0x37756e)
  }
  sign(0, -0.61, 2.42, 10, 1.02, 'மாத்தூர் தொட்டிப் பாலம்', 'MATHOOR AQUEDUCT', 0x754531)
}
function waterfall({ box, b, p, sign }, water, random) {
  function rock(x, y, z, w, h, d) {
    b.layer = 3
    b.rock(...p(x, y, z), w, h, d, random() > 0.6 ? 0x645646 : 0x42423d, random() * Math.PI)
  }
  box(0, 4.35, -0.2, 46, 9.4, 5.5, 0x544936, 3)
  for (let i = 0; i < 58; i++) {
    const x = random() * 45 - 22.5
    rock(x, random() * 2.6 - 0.33, 3.6 + random() * 0.94, 1.6, 1.56, 1.2)
    if (i % 2 === 0) rock(x, 9.24 + random() * 0.34, 1, 1.98, 1.66, 2.24)
  }
  for (let j = 0; j < 9; j++) rock(-19 + random() * 38, 0.03, 7 + random() * 6, 1.33, 0.34, 1.02)
  water.quad([-21, 10.28, -17], [21, 10.28, -17], [21, 10.28, 2.7], [-21, 10.28, 2.7], 0x3e897a)
  water.quad([-22, -0.28, 1], [22, -0.28, 1], [22, -0.28, 16], [-22, -0.28, 16], 0x38847e)
  for (let j = -12; j <= 12; j++) {
    const x = j * 1.8,
      gap = j === -8 || j === -9 || j === 4 || j === 10 || j === -3 || j === 11
    const y = 8.72 + random() * 1.66
    rock(x, 7.6, 0.94, 2.51, 2.76, 2.24)
    rock(x, 2.1, 1.8, 2.36, 3.92, gap ? 3.78 : 1.36)
    if (gap) {
      rock(x, 6.67, 2.44, 1.61, 4.08, 1.7)
      rock(x, 4.4, 3.6, 1.88, 1.6, 1.55)
      rock(x, 1, 5.1, 2.17, 1.45, 1.24)
      b.layer = 0
      b.rock(...p(x, 6.01, 4.36), 1.32, 0.36, 0.5, 0x4d712f)
      continue
    }
    for (let n = 0; n < 3; n++) {
      const u = x - 0.93 + 0.63 * n,
        v = 2.8 + random() * 0.68,
        end = v + 1.63 + random() * 1.67
      const c = [0xa2d0d4, 0xf6fafa, 0xd9ebea][n]
      water.quad([u, 10.28, 1], [u + 0.7, 10.28, 1], [u + 0.73, y, v], [u, y, v], c, 1)
      water.quad(
        [u, y, v],
        [u + 0.73, y, v],
        [u + 0.86, y * 0.61, v + 1.21],
        [u - 0.12, y * 0.61, v + 1.21],
        c,
        1,
      )
      water.quad(
        [u - 0.12, y * 0.61, v + 1.21],
        [u + 0.86, y * 0.61, v + 1.21],
        [u + 1.08, -0.24, end],
        [u - 0.22, -0.24, end],
        c,
        1,
      )
      water.foam(u, end, random)
    }
  }
  for (const k of [-1, 1])
    for (let i = 0; i < 11; i++)
      rock(k * (20 + random() * 4), 0.1, 3 + i, 1.3 + random(), 0.55 + random(), 1.6)
  box(-12, 1, 17, 0.17, 2, 0.17, wood)
  sign(-12, 2.1, 17.21, 6.7, 1.18, 'திற்பரப்பு அருவி', 'THIRUPARAPPU FALLS')
}
function reservoir({ b, p, box, sign }, water, random) {
  const points = lake.map(([x, z]) => new T.Vector2(x, z))
  for (const tri of T.ShapeUtils.triangulateShape(points, [])) {
    water.tri(...tri.map((i) => [lake[i][0], -1, lake[i][1]]), 0x337887)
  }
  box(0, -5.2, 0, 79, 10, 3.6, stone, 9)
  // Gate housings and painted depth marks along the reservoir wall.
  for (const x of [-27, -9, 9, 27]) {
    box(x, -4.45, 1.86, 9.16, 8.64, 0.28, 0x3c6662, 4)
    for (let j = 1; j < 8; j++) box(x, -j, 2.061, 9.19, 0.11, 0.21, iron)
    for (const k of [-1, 1]) {
      box(x + 4.68 * k, -4.31, 2.16, 0.68, 8.7, 0.87, 0xaaa08b, 1)
      for (let j = 0; j < 15; j++)
        box(x + 4.68 * k, -0.24 - j * 0.51, 2.603, 0.37, 0.18, 0.052, j % 2 ? 0xe8d59e : 0xb35a3c)
    }
    box(x, 0.954, 0, 5.5, 0.24, 0.84, 0x765c47, 4)
    box(x, 1.34, 0, 0.94, 0.56, 0.68, 0x52665c, 4)
    box(x, 1.673, 0, 1.15, 0.12, 0.86, 0x975e37, 2)
  }
  box(6, -0.09, 12, 9, 0.23, 23, 0x968e7b, 1)
  for (const k of [-1, 1]) {
    const x = 6 + k * 4.37
    for (let i = 0; i <= 8; i++) box(x, 0.48, 2 + 2.5 * i, 0.22, 0.96, 0.22, 0xaa8167, 1)
    for (const y of [0.42, 0.94]) box(x, y, 12, 0.16, 0.15, 20.3, 0x8d543b, 4)
  }
  box(0, -0.05, 0, 79, 0.21, 3.86, 0xa89978, 1)
  box(0, 0.43, 0, 76, 0.85, 0.42, 0xb27552, 1)
  for (const x of [-36, -18, 0, 18, 36]) {
    box(x, 1.8, 0, 1, 3.6, 1, 0xe5dab5, 1)
    box(x, 3.6, 0, 1.45, 0.33, 1.45, 0x874931, 2)
  }
  for (const k of [-1, 1]) {
    const x = 6 + 6 * k
    for (let i = 0; i < 11; i++) {
      const z = 2 + i
      box(x, -9.1, z, 0.38, 19.9 - 18 * (i / 10) ** 1.6, 1.1, stone, 1)
    }
    for (let j = 0; j < 3; j++) {
      const u = k * (16 + j * 6)
      box(u, -0.56, 1.65, 6, 2, 0.45, iron)
      box(u, -1.12, 1.93, 5.6, 1.3, 0.21, 0x19354b)
      for (let i = 0; i < 6; i++) {
        const x = u - 2.76 + i * 0.91
        const c = i % 2 ? 0xb8e0db : 0x8fbabe
        let v = 2,
          h = -0.68
        for (const [z, y] of [
          [5, -1.75],
          [8, -4.49],
          [13, -8.9],
        ]) {
          water.quad([x, h, v], [x + 1, h, v], [x + 1.11, y, z], [x - 0.1, y, z], c, 1)
          v = z
          h = y
        }
        water.foam(x, 13, random, -8.93)
      }
    }
    water.quad([k * 12, -8.86, 13], [k * 32, -8.86, 13], [k * 31, -8.86, 22], [k * 12, -8.86, 22], 0x508c87)
  }
  box(-9, 1.3, 0, 0.21, 1.3, 0.24, iron)
  sign(-9, 1.62, 0.33, 9, 1.49, 'பேச்சிப்பாறை அணை', 'PECHIPARAI DAM', 0x27566b)
}
function stream(scene, t, clock) {
  const pos = [],
    colors = [],
    flow = []
  function tri(a, b, c, col, motion = 0) {
    const tint = new T.Color(col)
    for (const [x, y, z] of [a, b, c]) {
      pos.push(t.x + x, t.y + y, t.z + z)
      flow.push(motion)
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  const quad = (a, b, c, d, col, motion) => {
    tri(a, b, c, col, motion)
    tri(a, c, d, col, motion)
  }
  return {
    tri,
    quad,
    foam(x, z, rand, y = -0.15) {
      for (let j = 0; j < 4; j++) {
        const u = x + rand() * 0.81,
          v = z + rand() * 1.77
        quad(
          [u - 0.88, y, v],
          [u + 0.88, y, v],
          [u + 0.46, y + 0.18 + rand() * 0.62, v + 0.36],
          [u - 0.49, y + 0.23, v + 0.64],
          0xe4f6f2,
          2,
        )
      }
    },
    finish() {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      g.setAttribute('flow', new T.Float32BufferAttribute(flow, 1))
      const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
      mat.onBeforeCompile = (s) => {
        s.uniforms.tide = clock
        s.vertexShader =
          'uniform float tide;attribute float flow;varying float kind;varying vec3 location;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `
  #include <begin_vertex>
  kind=flow;location=position;
  if(flow>1.5)transformed.y+=.19*sin(tide*6.+position.x*11.+position.z*5.);
  else if (flow>.5)transformed.z+=.07*sin(tide*3.2+position.y*3.+position.x);
  else transformed.y+=.029*sin(position.z*4.+tide*2.1+position.x*.5);
  `,
          )
        s.fragmentShader =
          'uniform float tide;varying float kind;varying vec3 location;\n' +
          s.fragmentShader.replace(
            '#include <color_fragment>',
            `
  #include <color_fragment>
  vec3 p=location;
  float runoff=sin((p.y-p.z*.58+tide*5.)*4.+sin(p.x*11.)*3.5);
  float streak=sin((p.y+tide*6.4)*1.5+sin(23.*p.x)*2.);
  float spray=.5+.5*sin(1.8*p.x+sin(p.z*2.1))*sin(.72*p.y+sin(p.x*3.));
  float eddy=sin(16.*p.z+tide*2.2+sin(5.*p.x+2.6*p.z)*1.75);
  float shine=smoothstep(.76,1.,eddy*sin(p.z*4.6+sin(p.x*4.8+tide)));
  if(kind>.5){
    float thread=sin(51.*p.x+sin(9.*p.x+p.y)+.77*sin(p.y*3.3+12.*tide));
    float foam=smoothstep(.25,.96,streak*runoff+.21*thread);
    diffuseColor.rgb=mix(diffuseColor.rgb*(.38+.15*runoff+.11*streak+.48*spray+.085*thread),vec3(.87,.93,.92),foam*.62);
  }
  else diffuseColor.rgb+=vec3(.09,.12,.13)*(.32+.27*eddy+shine*2.3);
  `,
          )
      }
      const mesh = new T.Mesh(g, mat)
      mesh.name = 'Flowing water'
      scene.add(mesh)
    },
  }
}
export function* landmarks(scene, at, gl, shadow) {
  const signs = [],
    clock = { value: 0 },
    random = randomStream(854)
  for (const [key, render] of Object.entries({
    market,
    station,
    palace,
    bridge: aqueduct,
    falls: waterfall,
    dam: reservoir,
  })) {
    const site = towns[key],
      draw = builder(at, site, signs)
    const water = ['bridge', 'falls', 'dam'].includes(key) ? stream(scene, site, clock) : null
    render(draw, water, random)
    if (key === 'station' || key === 'market') street(draw, key)
    draw.b.layer = 0
    water?.finish()
  }
  yield* publicSpaces((t) => builder(at, t, signs), shadow)
  if (gl) lettering(scene, signs)
  return (time) => {
    clock.value = time
  }
}
