import { fort, height, TAU } from './island.js'

// Offshore promenade, two reef landmarks and a working fishing harbour.
// These are original, compressed forms. All positions use the physics grid.
export function cape(b) {
  const stone = 0x706969,
    sand = 0xd4aa78,
    white = 0xf6e8cf,
    red = 0xad4733,
    trim = 0x583935,
    gold = 0xffbe49,
    navy = 0x173a4f
  const { cos, sin } = Math
  b.layer = 3
  for (const k of [-1, 1]) {
    const x = k * 38
    for (let i = 0; i < 43; i++) {
      const a = (i * TAU) / 43,
        r = 18 + k + 1.38 * sin(i * 7)
      if (Math.abs(sin(a)) < 0.3 && cos(a) * k < 0) continue
      b.rock(x + cos(a) * r, 0.03, 395 + sin(a) * r, 3.2, 1.45 + 0.64 * sin(i), 2.2, i % 3 ? stone : trim, a)
    }
  }
  // Pillared hall with scalloped eaves and three copper domes.
  b.layer = 1
  for (let i = 0; i < 4; i++)
    b.box(38, 2.25 + i * 0.44, 395, 21 - i * 0.83, 0.53, 16 - i * 0.73, i % 2 ? sand : stone)
  b.box(38, 6.2, 395, 15, 5, 10, red)
  for (let k of [-1, 1]) {
    for (let i = -4; i <= 4; i++) {
      const x = 38 + i * 2.08,
        z = 395 + k * 6.26
      b.box(x, 6.11, z, 0.62, 5, 0.64, white)
      for (const y of [4.1, 8.2]) b.box(x, y, z, 1, 0.65, 0.96, sand)
      if (i !== 4) b.box(x + 1.04, 6.21, z - k * 0.95, 1.45, 3.6, 0.21, trim)
    }
    for (let i = -2; i <= 2; i++) b.box(38 + k * 8.26, 6.1, 395 + i * 2, 0.73, 5, 0.73, white)
  }
  for (let i = 0; i < 4; i++)
    b.box(38, 8.68 + i * 0.46, 395, 20 - i * 1.4, 0.53, 15 - i * 1.2, [trim, red, sand, red][i])
  function dome(x, y, z, r) {
    const rings = [
      [1, 0.91, 0.23, sand],
      [0.91, 0.91, 0.48, red],
      [0.91, 1, 0.1, white],
      [1, 0.93, 0.27, trim],
      [0.93, 0.74, 0.29, red],
      [0.74, 0.42, 0.23, red],
      [0.42, 0.19, 0.12, sand],
      [0.19, 0.06, 0.34, gold],
    ]
    for (const [a, c, h, col] of rings) {
      b.cyl(x, y, z, r * a, r * c, r * h, col, 20)
      y += r * h
    }
  }
  dome(38, 10.1, 395, 4.66)
  for (const k of [-1, 1]) dome(38 + k * 6.34, 10.15, 395, 1.84)
  // Kural Rock. A carved stone book and a rising bronze quill.
  b.layer = 3
  for (let i = 0; i < 7; i++)
    b.box(-38, 2.75 + i * 0.8, 395, 13 - i * 0.85, 0.85, 13 - i * 0.85, i % 2 ? stone : trim)
  b.cyl(-38, 7.68, 395, 4.48, 3.37, 6.3, stone, 12)
  b.cyl(-38, 13.73, 395, 4.35, 4.42, 0.89, sand, 12)
  for (let k of [-1, 1]) {
    b.box(-38 + k * 2.56, 17.2, 395, 4.94, 5.4, 4.8, stone)
    for (let j = 0; j < 6; j++)
      b.box(-38 + k * 2.5, 15.67 + 0.6 * j, 392.53, 3.78 - (j % 3) * 0.45, 0.19, 0.17, sand)
  }
  b.layer = 0
  for (let i = 0; i < 13; i++) {
    const r = sin(((i + 0.5) * Math.PI) / 13) * 3.37
    const x = -39.3 + i * 0.33,
      y = 19.9 + i * 1.56
    b.cyl(x, y, 395, 0.46, 0.39, 1.62, gold, 8, 0.33)
    for (const k of [-1, 1]) b.cyl(x, y, 395, 0.79, 0.44, 2.55, k === 1 ? 0x85644a : 0xc18d57, 7, k * r + 0.6)
  }
  // Glass-coloured walkway over the water, with two steel arches.
  b.box(0, 1.82, 371, 7.4, 0.52, 48, navy)
  b.box(0, 2.09, 371, 6.78, 0.08, 48, 0x53b6c4)
  b.box(0, 1.82, 395, 52, 0.52, 7.4, navy)
  b.box(0, 2.1, 395, 52, 0.08, 6.95, 0x75d4ce)
  for (let k of [-1, 1]) {
    b.box(3.54 * k, 3.03, 370, 0.14, 0.14, 43, white)
    b.box(0, 3.03, 395 + 3.54 * k, 46, 0.14, 0.15, white)
    for (let i = 0; i <= 22; i++) {
      const x = -22 + 2 * i
      b.box(3.56 * k, 2.51, 348 + 2 * i, 0.14, 1.18, 0.14, white)
      b.box(0, 2.15, 348 + 2 * i, 7.2, 0.04, 0.09, white)
      b.box(x, 2.16, 395, 0.08, 0.04, 7.13, white)
      const y = 14.4 - 0.024 * x * x
      b.cyl(x, 2.1, 395 + k * 3.72, 0.073, 0.073, y - 2.07, white, 6)
      if (i < 22) b.cyl(x, y, 395 + k * 3.72, 0.32, 0.32, -0.024 * (4 * x + 4), white, 8, 2)
    }
    for (let i = 0; i < 6; i++) b.cyl(k * 2.94, -1, 350 + 8 * i, 0.5, 0.44, 2.63, stone)
  }
  // Granite sea fort with four entry gates.
  b.layer = 9
  for (const [x, z, w, d] of fort) {
    const y = height(x, z)
    b.box(x, y + 1.2, z, w, 6.84, d, stone)
    b.box(x, y + 4.54, z, w + 0.4, 0.32, d + 0.4, sand)
    b.box(x, y + 0.22, z, w + 0.38, 1.58, d + 0.38, 0x706d55)
    b.box(x, y + 1.1, z, w + 0.29, 0.22, d + 0.29, 0x9d886f)
    if (w > d) {
      const side = Math.sign(x - 185)
      b.box(185 + 3.61 * side, y + 2.18, z, 1.31, 4.44, 3.28, 0x95826c)
      for (let n = 0; n < 3; n++) b.box(185 + 3.61 * side, y + 0.92 + 1.75 * n, z, 1.38, 0.21, 3.48, 0xb3a28d)
    }
    for (let i = 1; i < Math.max(w, d); i += 3)
      b.box(x + (w > d ? i - w / 2 : 0), y + 5.13, z + (d > w ? i - d / 2 : 0), 1.6, 1.15, 1.6, stone)
  }
  // Painted hulls with wheelhouses, outriggers and pennants.
  b.layer = 0
  for (const [x, z, c] of [
    [72, 360, 0x178598],
    [87, 354, red],
    [93, 363, gold],
    [-70, 353, 0x167db1],
    [-93, 348, red],
    [141, 309, red],
    [155, 297, 0x128fbe],
    [-378, 84, 0x168a9a],
  ]) {
    b.box(x, 0.52, z, 10.4, 1.66, 3.6, c)
    b.box(x, 1.41, z, 10.51, 0.24, 3.78, white)
    b.box(x + 1.8, 2.37, z, 4.35, 1.81, 3.04, white)
    b.box(x + 1.8, 2.69, z, 4.43, 0.72, 3.1, navy)
    b.box(x + 1.8, 3.36, z, 5, 0.31, 3.53, c)
    b.cyl(x - 1.7, 1.43, z, 0.12, 0.084, 6.44, trim, 6)
    b.tri([x - 1.7, 7.8, z], [x - 1.7, 6.58, z], [x - 4, 7.4, z - 0.2], red)
    for (const k of [-1, 1]) b.cyl(x - 3, 1.44, z, 0.1, 0.06, 4.2, navy, 6, -1.3, k * 4.6)
  }
}
