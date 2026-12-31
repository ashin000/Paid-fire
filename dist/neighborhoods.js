import { auto, wheel } from './street.js'
import { houses, streetCover } from './island.js'

const cement = 0xaaa394,
  paper = 0xe4dfcc,
  steel = 0x505a5b,
  black = 0x272c2c,
  glass = 0x455351,
  tin = 0x7a827f,
  faded = 0xa29b88,
  ochre = 0xc1944e
const fronts = [
  ['இளநீர்', 'TENDER COCONUT', 0x346746],
  ['தேநீர்', 'CHAI   •   COFFEE', 0x763329],
  ['நுழைவுச் சீட்டு', 'TICKETS', 0x245470],
  ['மலர் கடை', 'FLOWERS', 0x884453],
  ['மீன் சந்தை', 'FISH MARKET', 0x1b6175],
  ['மருந்தகம்', 'PHARMACY', 0x286151],
  ['விடுதி', 'COAST LODGE', 0x344968],
  ['உணவகம்', 'KUMARI MESS', 0x9a4533],
  ['மளிகை', 'GENERAL STORES', 0x365749],
  ['பட்டறை', 'MOTOR WORKS', 0x905630],
]
function truck(draw, paint) {
  const { box, sign, b, p } = draw
  const body = [0x827c56, 0x56747a, 0xb1aa96, 0xb87535][paint]
  box(0, 0.53, 0, 4.27, 0.25, 1.79, black)
  box(-1.18, 0.945, 0, 1.98, 0.66, 1.9, body)
  box(0.968, 0.738, 0, 2.19, 0.23, 1.79, body)
  box(-0.541, 1.62, 0, 1.38, 0.733, 1.77, glass, 8)
  box(-0.52, 2.009, 0, 1.56, 0.126, 1.923, body)
  box(-1.62, 1.28, 0, 1.186, 0.084, 1.87, body)
  box(-2.173, 1, 0, 0.07, 0.362, 1.813, black)
  box(-2.189, 0.644, 0, 0.135, 0.16, 1.901, steel)
  box(2.006, 0.997, 0, 0.119, 0.566, 1.789, body)
  for (const k of [-1, 1]) {
    box(-2.218, 1.113, k * 0.68, 0.057, 0.22, 0.322, paper)
    for (const x of [-1.2, -0.38, 0.12]) box(x, 1.57, k * 0.882, 0.078, 0.819, 0.082, body)
    box(-0.83, 1.391, k * 0.994, 0.304, 0.153, 0.15, black)
    box(-0.53, 1.112, k * 0.954, 0.92, 0.301, 0.024, body)
    box(-0.253, 1.204, k * 0.978, 0.176, 0.044, 0.034, steel)
    for (const x of [0.18, 1.16, 2]) box(x, 1.134, k * 0.883, 0.072, 0.825, 0.089, steel)
    for (let j = 0; j < 3; j++) box(1.09, 0.927 + 0.212 * j, k * 0.88, 2.024, 0.17, 0.072, body)
    for (const x of [-1.412, 1.346]) {
      wheel(draw, x, 0.412, 0.87 * k, 0.406, 0.127)
      box(x, 0.869, k * 0.928, 1.017, 0.077, 0.166, black)
    }
  }
  for (let j = 0; j < 4; j++) box(-2.214, 0.884 + j * 0.073, 0, 0.023, 0.02, 0.941, tin)
  for (let j = 0; j < 2; j++) box(0.65 + 0.88 * j, 1.14, 0, 0.76, 0.662, 1.49, ochre, 4)
}
function kiosk(draw, paint) {
  const { box, sign, b, p, quad } = draw
  const [ta, en, color] = fronts[paint]
  box(0, 0.526, 0, 4.06, 1.157, 2.18, color, 1)
  box(0, 1.101, 0, 4.17, 0.106, 2.27, faded, 4)
  box(0, 1.817, -1.02, 3.9, 1.46, 0.098, black)
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) box(k * 1.94, 1.774, j, 0.132, 2.12, 0.129, steel)
    box(k * 1.896, 1.521, 0, 0.13, 0.76, 1.99, steel)
    box(0, 2.677, k * 1.063, 4.219, 0.648, 0.115, color)
    sign(0, 2.677, k * 1.133, 4.092, 0.588, ta, en, color, k === 1 ? 0 : Math.PI)
    for (let j = 0; j < 8; j++) {
      const x = -2.15 + j * 0.538
      quad(
        [x, 2.399, k * 1.02],
        [x + 0.539, 2.399, k * 1.02],
        [x + 0.539, 2.157, k * 1.436],
        [x, 2.157, k * 1.436],
        j % 2 ? paper : color,
      )
    }
  }
  box(0, 3, 0, 4.39, 0.109, 2.52, tin)
  if (paint === 2) {
    box(0, 1.78, 0.501, 3.71, 1.277, 0.111, glass, 8)
    for (const k of [-1, 0, 1]) box(k * 1.19, 1.71, 0.611, 0.065, 1.22, 0.079, steel)
  } else {
    for (let j = 0; j < 6; j++) {
      const x = -1.5 + j * 0.6
      box(x, 1.271, 0.27, 0.547, 0.247, 0.79, ochre, 4)
      for (let i = 0; i < 3; i++) {
        if (paint === 1)
          b.cyl(...p(x - 0.16 + i * 0.167, 1.395, 0.445), 0.066, 0.057, 0.198, i === 1 ? ochre : paper, 6)
        else
          b.rock(
            ...p(x - 0.16 + i * 0.167, 1.413, 0.57),
            0.124,
            0.127,
            0.184,
            [0x849551, 0xbb7236, 0x9ba754, 0xb94f53, 0x92a5ad][paint],
          )
      }
    }
  }
}
// Recessed glass, concrete balconies, water tanks and faded cloth sunshades.
// Keep all the openings at ground level clear of the collision-free trim.
export function houseDetails(h, draw) {
  const { w, d, palette: i, style } = h
  const { box, quad, pole, sign } = draw
  const front = d / 2,
    side = w / 2
  const business = style === 'shop',
    flat = style !== 'tiled',
    lodge = style === 'lodge'
  const wall = [0xd5c8ae, 0xc6c8ba, 0xacbcb8, 0xcaa78c, 0xc5bfaa][i]
  const paint = [0x335967, 0x49665d, 0x586759, 0x8b5041, 0x43677a][i]
  const identity = Math.abs(h.x * 7 + h.z * 11 + i)
  box(0, 0.002, 0, w, 0.042, d, 0x82755f, flat ? 10 : 4)
  for (const k of [-1, 1]) {
    const z = k * (front + 0.159)
    // Neighbourhood windows and lintels, seen from either direction of approach.
    for (const j of [-1, 1]) {
      const x = j * (side * 0.5 + 0.72)
      box(x, 1.93, z, 1.297, 1.721, 0.053, steel)
      box(x, 1.94, z + 0.039 * k, 1.167, 1.551, 0.064, glass, 8)
      box(x, 1.95, z + 0.078 * k, 0.048, 1.53, 0.032, paint)
      box(x, 2.369, z + 0.074 * k, 1.14, 0.055, 0.044, cement)
      box(x, 2.892, z + 0.126 * k, 1.58, 0.109, 0.639, cement, 1)
      box(x, 1.053, z + 0.07 * k, 1.479, 0.095, 0.339, cement)
    }
    box(k * (side - 0.36), 1.81, z + 0.14 * k, 0.096, 3.713, 0.102, tin)
    if (!flat) continue
    const market = business || lodge
    if (market) {
      const [ta, en, bg] = fronts[lodge ? 6 : 5 + (identity % 5)]
      box(0, 3.433, z + 0.169 * k, w * 0.76, 0.781, 0.139, bg)
      sign(0, 3.435, z + 0.254 * k, w * 0.746, 0.74, ta, en, bg, k === 1 ? 0 : Math.PI)
      for (let n = 0; n < 10; n++) {
        const a = w * (n / 10 - 0.5),
          c = a + w * 0.1
        quad(
          [a, 3.065, z],
          [c, 3.065, z],
          [c, 2.73, z + 1.11 * k],
          [a, 2.73, z + 1.11 * k],
          n % 2 ? wall : paint,
        )
      }
    }
    if (business) {
      for (const j of [-1, 0, 1]) {
        const x = j * w * 0.299
        box(x, 5.63, z, 1.83, 1.948, 0.144, glass, 8)
        box(x, 5.63, z + 0.083 * k, 0.073, 1.98, 0.046, paper)
        box(k * (side + 0.03), 5.66, j * d * 0.28, 0.13, 1.75, 1.43, glass, 8)
      }
      box(0, 4.288, z + 0.281 * k, w * 0.9, 0.19, 1.142, paper, 1)
      box(0, 5.177, z + 0.774 * k, w * 0.89, 0.078, 0.071, steel)
      for (let n = -4; n <= 4; n++) box(n * 0.109 * w, 4.737, z + 0.774 * k, 0.044, 0.91, 0.048, steel)
      box(0, 6.986, z + 0.24 * k, w + 0.24, 0.156, 0.77, paint)
    }
  }
  if (!flat) return
  const roof = business ? 7.261 : 4.045
  if (business) {
    box(0, 5.642, 0, w, 3.252, d, wall, 1)
    box(0, 7.218, 0, w + 0.73, 0.274, d + 0.76, paint)
  }
  for (const k of [-1, 1]) {
    box(0, roof + 0.315, k * front, w, 0.644, 0.193, wall, 1)
    box(k * side, roof + 0.315, 0, 0.204, 0.644, d, wall, 1)
  }
  if (identity % 3) {
    box(w * 0.235, roof + 0.284, 0, 1.659, 0.548, 1.683, cement, 1)
    pole(w * 0.235, roof + 0.538, 0, 0.731, 1.321, black)
    pole(w * 0.235, roof + 1.86, 0, 0.542, 0.118, steel)
    for (let n = 0; n < 3; n++) pole(w * 0.235, roof + 0.81 + n * 0.348, 0, 0.754, 0.059, steel)
  } else {
    box(-w * 0.252, roof + 1, 0, 2.185, 2.022, d * 0.409, wall, 1)
    box(-w * 0.252, roof + 2.054, 0, 2.46, 0.164, d * 0.445, cement)
  }
  pole(-side + 0.6, roof, front - 1.433, 0.031, 2.693, steel)
  box(-side + 0.6, roof + 2.39, front - 1.433, 1.315, 0.029, 0.046, steel)
}

export function* publicSpaces(builder, shadow) {
  for (const o of streetCover) {
    const draw = builder(o)
    if (o.model === 'taxi') auto(draw, 0, 0)
    else if (o.model === 'truck') truck(draw, o.paint)
    else kiosk(draw, o.paint)
    shadow(o.x, o.z, o.w * 0.624, o.d * 0.728)
    shadow(o.x, o.z, o.w * 0.525, o.d * 0.504)
  }
  let count = 0
  for (const h of houses) {
    if (++count % 12 === 0) yield 'Dressing streets'
    houseDetails(h, builder(h))
  }
}
