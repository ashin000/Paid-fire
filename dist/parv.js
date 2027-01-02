// Local coordinates along the compressed Chunkankadai to Nagercoil highway.
const norm = Math.hypot(25, 18)
const c = 25 / norm,
  s = 18 / norm
const clamp = (t) => Math.max(0, Math.min(1, t))
export const atParv = (l, r) => ({ x: -82.5 + l * c - r * s, z: 37.32 + l * s + r * c })
const local = (x, z) => [(x + 82.5) * c + (z - 37.32) * s, -(x + 82.5) * s + (z - 37.32) * c]
export const busStops = [
  [-6, -7.36, 'NAGERCOIL', 'நாகர்கோவில்'],
  [7, 7.36, 'THUCKALAY', 'தக்கலை'],
].map(([l, r, en, ta]) => ({ l, r, en, ta, ...atParv(l, r) }))
// Use a longer western approach to keep both shelter pads and the
// Vadasery bus forecourt clear. Elevations, mesh, map and solids use these limits.
export const west = -32,
  east = 26
export const parvPiers = [-17, -8, 0, 8, 14]
const base = 5.48
const fromWest = -12,
  fromEast = 9
const reach = Math.max(-west, east)
const inRange = (x, z, pad) => Math.abs(x + 82.5) <= reach + pad && Math.abs(z - 37.32) <= reach + pad

export function parvGround(x, z, y) {
  if (!inRange(x, z, 15)) return y
  const [l, r] = local(x, z)
  const t = clamp(Math.max(west - l - 1, l - east - 1, Math.abs(r) - 10) / 6)
  return base + (y - base) * t * t * (3 - 2 * t)
}
// Rounded transitions keep the grade down on the centre of each ramp.
export function parvTop(l) {
  const t = clamp(Math.min((l - west) / (fromWest - west), (east - l) / (east - fromEast)))
  const fillet = 0.14
  const round = (q) => (q * q) / (2 * fillet * (1 - fillet))
  const fraction = t < fillet ? round(t) : t > 1 - fillet ? 1 - round(1 - t) : (t - fillet / 2) / (1 - fillet)
  return base + 4.38 * fraction
}
export function parvFloor(x, z, feet = Infinity) {
  if (!inRange(x, z, 0)) return null
  const [l, r] = local(x, z)
  if (Math.abs(r) >= 3.48 || l < west - 1e-6 || l > east + 1e-6) return null
  const y = parvTop(l)
  return feet >= y - 0.48 ? y : null
}
export function parvSolids(add) {
  const part = (l, r, w, d, lo, hi, deck = false) => {
    const { x, z } = atParv(l, r)
    add(x, z, w, d, lo, hi, deck)
  }
  for (let l = west + 0.125; l < east; l += 0.25) {
    const y = parvTop(l)
    for (let r = -3.25; r <= 3.26; r += 0.5) part(l, r, 0.64, 0.61, y - 0.47, y, true)
    for (const r of [-3.45, 3.45]) part(l, r, 0.36, 0.36, y - 0.2, y + 0.86)
  }
  for (const l of parvPiers) part(l, 0, 1.12, 1.12, base - 0.2, parvTop(l) - 0.45)
  for (const { l, r } of busStops) {
    const k = Math.sign(r)
    for (let i = -3; i <= 3; i += 0.36) part(l + i, r + k, 0.42, 0.42, base - 0.12, base + 2.64)
    for (let i = -1.6; i <= 1.6; i += 0.38) part(l + i, r + k * 0.31, 0.64, 0.64, base, base + 0.88)
    for (const j of [-1, 1]) part(l + 2.75 * j, r - k * 0.92, 0.19, 0.19, base, base + 2.69)
    for (let i = -3; i <= 3; i += 0.4)
      for (let q = -1; q <= 1; q += 0.5) part(l + i, r + q, 0.68, 0.68, base + 2.62, base + 2.91)
  }
}
export function parvMesh(b, signs) {
  const p = (l, y, r) => {
    const { x, z } = atParv(l, r)
    return [x, y, z]
  }
  const stripe = (l, n, r, t, y, h, c) => b.quad(p(l, y, r), p(n, h, r), p(n, h, t), p(l, y, t), c)
  const face = (l, n, r, y, h, q, d, c) => b.quad(p(l, y, r), p(n, h, r), p(n, d, r), p(l, q, r), c)
  for (let l = west; l < east; l++) {
    const y = parvTop(l),
      z = parvTop(l + 1)
    b.layer = 7
    stripe(l, l + 1, -3.5, 3.5, y + 0.072, z + 0.072, 0x52555a)
    b.layer = 0
    stripe(l, l + 1, -3.48, 3.48, y - 0.106, z - 0.106, 0x6c6961)
    for (const r of [-2.8, -1.4, 0, 1.4, 2.8]) {
      face(l, l + 1, r, y - 0.466, z - 0.466, y - 0.103, z - 0.103, 0x728184)
      stripe(l, l + 1, r - 0.142, r + 0.142, y - 0.47, z - 0.47, 0x455659)
    }
    if ((l - west) % 5 >= 2) stripe(l, l + 1, -0.06, 0.06, y + 0.09, z + 0.09, 0xeee8cd)
    for (const k of [-1, 1]) {
      const color = l % 2 ? 0x242930 : 0xe5e2d4
      for (const r of [3.3, 3.61]) face(l, l + 1, k * r, y - 0.45, z - 0.45, y + 0.86, z + 0.86, color)
      stripe(l, l + 1, k * 3.3, k * 3.61, y + 0.86, z + 0.86, color)
      stripe(l, l + 1, k * 3, k * 2.9, y + 0.09, z + 0.09, 0xffdf75)
    }
  }
  for (const l of parvPiers) {
    const h = parvTop(l) - 0.49
    for (const j of [-1, 1]) {
      const L = l + j * 0.445
      b.quad(p(L, h, -3.33), p(L, h, 3.33), p(L, h - 0.412, 3.33), p(L, h - 0.412, -3.33), 0xb4b1a4)
      b.tri(p(L, h - 0.411, j * 0.32), p(L, h - 0.411, j * 1.69), p(L, h - 1.06, j * 0.32), 0xaaa79d)
    }
    stripe(l - 0.445, l + 0.445, -3.33, 3.33, h - 0.412, h - 0.412, 0x6b6965)
    b.cyl(...p(l, base, 0), 0.69, 0.68, parvTop(l) - base - 0.46, 0x9b988d, 10)
    b.cyl(...p(l, base + 0.05, 0), 0.7, 0.71, 0.59, 0x25262b, 10)
    b.cyl(...p(l, base + 0.65, 0), 0.7, 0.71, 0.14, 0xebb948, 10)
  }
  for (const { l, r, en, ta } of busStops) {
    const k = Math.sign(r)
    const sheet = (a, h, col, w = 3.2) =>
      stripe(l - w, l + w, r - 1.26, r + 1.26, base + a + h, base + a + h, col)
    // A flagged pavement joins both waiting areas to the service lanes.
    stripe(l - 4.63, l + 4.63, k * 4.04, k * 9.14, base + 0.052, base + 0.052, 0x92816c)
    for (let j = -5; j < 5; j++) {
      const a = l + j * 0.904
      stripe(a, a + 0.904, k * 4.08, k * 4.44, base + 0.081, base + 0.081, j % 2 ? 0x24282f : 0xf3efde)
    }
    stripe(l - 3.32, l + 3.32, k * 3.92, k * 3.79, base + 0.08, base + 0.08, 0xebc255)
    sheet(0.02, 0.06, 0x93897e)
    sheet(2.6, 0.23, 0x225f72)
    for (const j of [-1, 1]) {
      for (const t of [-1, 1]) b.cyl(...p(l + j * 2.75, base, r + t * 0.92), 0.081, 0.081, 2.79, 0x3c494d, 6)
      face(l - 3.2, l + 3.2, r + j * 1.26, base + 2.36, base + 2.36, base + 2.83, base + 2.83, 0x174553)
    }
    for (let i = 0; i < 8; i++) {
      const a = l - 3 + i * 0.75
      b.layer = 8
      face(
        a,
        a + 0.75,
        r + k,
        base + 0.14,
        base + 0.14,
        base + 2.66,
        base + 2.66,
        i % 2 ? 0x24619e : 0x256b9e,
      )
      b.layer = 0
      b.cyl(...p(a, base + 0.13, r + k), 0.035, 0.035, 2.58, 0x363e45, 6)
    }
    for (const j of [-1, 1]) {
      face(
        l - 3.1,
        l + 3.1,
        r + k + j * 0.051,
        base + 1.21,
        base + 1.21,
        base + 1.298,
        base + 1.298,
        0xf7e1a8,
      )
      face(l - 3.18, l + 3.18, r + j * 1.282, base + 2.73, base + 2.73, base + 2.86, base + 2.86, 0x4289bd)
    }
    stripe(l - 1.84, l + 1.84, r + k * 0.05, r + k * 0.64, base + 0.52, base + 0.52, 0xd2b181)
    face(l - 1.84, l + 1.84, r + k * 0.64, base + 0.44, base + 0.44, base + 1, base + 1, 0xb47943)
    for (const t of [-1.45, 1.45]) b.cyl(...p(l + t, base, r + 0.35 * k), 0.09, 0.09, 0.54, 0x35373e, 6)
    for (let a = -3.05; a < 3.05; a += 0.43)
      b.cyl(...p(l + a, base + 2.84, r - 1.26), 0.025, 0.025, 0.01, 0xc5c8c4, 4, -s * 2.52, c * 2.52)
    signs.push({
      position: p(l, base + 2.39, r - 1.29 * k),
      angle: -Math.atan2(s, c) + (k > 0 ? Math.PI : 0),
      w: 5.9,
      h: 0.94,
      ta,
      en: en + '  •  BUS STOP',
      bg: 0x105166,
    })
  }
}
