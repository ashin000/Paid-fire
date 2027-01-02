// Street elevations for the civic buildings, in local metres. The shell and
// furniture are shared with the simulation. Decorations never span a doorway.
const cream = 0xfff3d8,
  dark = 0x293038,
  gold = 0xd5a359,
  wood = 0x70432c,
  white = 0xf5f2ee
const both = [-1, 1]
export function templeGate({ box, quad, tri, cyl, sign }, o, label) {
  const f = o.depth / 2
  // Tiled hipped roof, a small timber pediment and a striped compound gate.
  box(0, 4.09, 0, 12.08, 1.03, 10.08, cream, 1)
  for (const k of both) {
    for (let j = 0; j < 6; j++) {
      const x = k * (2.01 + j * 0.724)
      box(x, 1.86, f + 0.081, 0.336, 3.77, 0.143, 0xaf362e)
      box(x, 1.86, -f - 0.081, 0.336, 3.77, 0.143, 0xaf362e)
    }
    for (let j = 0; j < 13; j++) box(6.059 * k, 1.86, (j - 6) * 0.783, 0.139, 3.77, 0.34, 0xab3a30)
    box(k * 1.81, 2.19, f + 0.218, 0.208, 4.39, 0.39, wood, 4)
    box(k * 1.81, 2.19, -f - 0.216, 0.208, 4.39, 0.39, wood, 4)
    box(k * 2.07, 0.21, f + 0.21, 0.59, 0.42, 0.46, dark, 9)
    for (let j = 0; j < 14; j++) box(k * (0.23 + j * 0.46), 4.62, f + 0.34, 0.26, 0.59, 0.78, wood, 4)
    quad(
      [-6.95, 4.88, 6 * k],
      [6.95, 4.88, 6 * k],
      [3.94, 7.12, 0.02 * k],
      [-3.94, 7.12, 0.02 * k],
      0xc25635,
      2,
    )
    tri([k * 6.95, 4.88, -6], [k * 6.95, 4.88, 6], [k * 3.94, 7.12, 0], 0xa84924, 2)
    for (const j of both) cyl(k * (3.83 + j * 1.34), j === 1 ? 6.12 : 7.12, 0.01, 0.14, 0.63, gold, 7, 0.021)
    box(0, 4.85, 5.97 * k, 13.98, 0.19, 0.19, wood)
    box(0, 4.34, 5.32 * k, 12.73, 0.18, 0.29, wood)
  }
  box(0, 7.15, 0, 8.08, 0.22, 0.31, wood, 2)
  tri([-1.13, 5.24, 5.18], [1.13, 5.24, 5.18], [0, 6.83, 5.18], wood, 4)
  tri([-0.81, 5.33, 5.2], [0.81, 5.33, 5.2], [0, 6.51, 5.2], dark)
  for (let i = -2; i <= 2; i++) box(0.22 * i, 5.54, 5.216, 0.115, 0.45, 0.067, gold)
  sign(0, 3.92, 5.77, 6.21, 0.924, label[0], label[1], 0xe9e7dc)
}
function glassWall({ box }, x, y, z, w, h, columns, rows, col, trim) {
  box(x, y, z, w, h, 0.148, col, 8)
  for (let j = 0; j <= columns; j++) box(x - w / 2 + (j * w) / columns, y, z + 0.094, 0.046, h, 0.044, trim)
  for (let j = 0; j <= rows; j++) box(x, y - h / 2 + (j * h) / rows, z + 0.094, w, 0.043, 0.042, trim)
}
function cinema({ box, quad, sign }, f, label) {
  const arc = (x, y, z = 0) => [x, y, f + 1.33 - x * x * 0.022 + z]
  for (let i = -12; i < 12; i++) {
    const a = (i * 7) / 12,
      b = ((i + 1) * 7) / 12
    for (const [y, h, z, c] of [
      [3.05, 0.7, 0.2, 0xb52133],
      [3.75, 1.46, 0.12, white],
      [5.21, 1.38, 0.05, 0x9d2631],
      [6.59, 1.44, 0.19, white],
    ]) {
      quad(arc(a, y, z), arc(b, y, z), arc(b, y + h, z), arc(a, y + h, z), c)
      quad(arc(a, y, z), arc(b, y, z), [b, y, f], [a, y, f], 0x594d4a)
      if (y > 6) quad(arc(a, y + h, z), arc(b, y + h, z), [b, y + h, f], [a, y + h, f], white)
    }
    if (i % 4 !== 0)
      quad(
        arc(a, 5.55, 0.077),
        arc(b - 0.041, 5.55, 0.077),
        arc(b - 0.041, 6.43, 0.077),
        arc(a, 6.43, 0.077),
        dark,
        8,
      )
  }
  sign(0, 4.46, f + 1.5, 5, 1.01, label[0], label[1], 0xe9e7dc)
  sign(-4.19, 3.37, f + 1.41, 3.59, 0.526, '', 'BOX OFFICE', 0x862330)
  for (let i = -3; i <= 3; i++) box(i * 0.58, 3.01, f + 0.88, 0.19, 0.058, 0.166, 0xffdda0)
}
export function streetFront(g, o, label) {
  const { box, cyl, sign, tri } = g,
    { id, h, width: w } = o,
    f = o.depth / 2
  if (id === 'mall') {
    // Deep grey frame around a single blue curtain wall. The grid continues
    // across the floor lines. Two vertical inserts step down from the parapet.
    box(0, 7.29, f + 0.39, w + 0.15, 7.42, 0.39, 0x626b73)
    glassWall(g, 0, 7.033, f + 0.66, 11.83, 6.25, 11, 5, 0x3686b0, 0x265571)
    for (const k of both) {
      for (let j = 0; j < 5; j++) {
        box(7.19 * k, 4.36 + 1.47 * j, f + 0.64, 2.41, 1.44, 0.29, 0x657179)
        if (j % 2 === 0 && j < 4) box(7.19 * k, 4.36 + 1.47 * j, f + 0.81, 1.89, 0.98, 0.12, 0x36556c, 8)
      }
      box(
        0.84 * k,
        10.19 - (k === 1 ? 1.33 : 1.87),
        f + 0.875,
        0.279,
        k === 1 ? 2.66 : 3.74,
        0.251,
        k === 1 ? 0x242d34 : 0xf8c44f,
      )
      box(7.76 * k, 1.78, f + 0.58, 0.722, 3.47, 0.57, 0x535f64)
      box(7.76 * k, 0.29, f + 0.6, 0.875, 0.57, 0.77, 0x38383c)
    }
    box(0, 3.38, f + 0.84, 16.97, 0.64, 1.21, 0x373d43)
    sign(4.86, 10.89, f + 0.906, 6.41, 1.32, '', 'Rajas Mall', 0xe9e7dc)
    sign(-5.43, 10.77, f + 0.917, 4.36, 0.87, '', 'CINEMAS', 0x244370)
    sign(0, 3.7, f + 1.48, 5.89, 0.98, ...label)
    for (const [j, text] of ['FASHION', 'DINING'].entries())
      sign((j ? 1 : -1) * 5.02, 3.41, f + 1.48, 3.12, 0.54, '', text, j ? 0xa68036 : 0xb92b39)
  } else if (id === 'rail') {
    // Coral station with full height piers, a deep slab roof and a row of
    // blue travel panels hung between the columns.
    box(0, 5.32, f + 0.26, w, 3.08, 0.4, 0xc2886e, 1)
    box(0, 7.73, f + 0.71, w + 0.96, 0.58, 2.46, 0xeac8ac)
    box(0, 8.08, f + 0.76, w + 1.21, 0.17, 2.51, cream)
    for (const k of both) {
      for (let i = 0; i < 5; i++) {
        const x = k * (2.21 + 1.707 * i)
        box(x, 3.61, f + 1.31, 0.295, 7.24, 0.51, 0xf1dec0, 1)
        box(x, 7.2, f + 1.31, 0.561, 0.45, 0.82, cream)
        box(x, 0.33, f + 1.31, 0.476, 0.66, 0.69, 0x8e644b)
        if (i === 4) continue
        box(x + 0.854 * k, 4.99, f + 1.093, 1.31, 3.41, 0.066, white)
        box(x + 0.854 * k, 5.61, f + 1.14, 0.932, 0.33, 0.04, 0x284368)
        box(x + 0.854 * k, 4.29, f + 1.14, 1.18, 1.68, 0.052, [0x527d77, 0x72919c, 0x5a727d, 0x577858][i], 8)
      }
      sign(6.34 * k, 8.44, f + 0.9, 4.52, 0.782, '', k < 0 ? 'SOUTHERN RAILWAY' : 'NAGERCOIL JN', 0x74362f)
    }
    g.clock(0, 6.27, f + 0.621, 0.973)
    sign(0, 4.2, f + 1.67, 4.24, 1.446, ...label)
  } else if (id === 'nmcc') {
    box(0, 6.18, f + 0.26, w, 4.83, 0.31, 0xe9d5a2, 1)
    for (const k of both) {
      for (const y of [1.96, 4.41, 6.96]) {
        for (let i = 0; i < 3; i++) {
          const x = k * (3.51 + i * 1.696)
          box(x, y, f + 0.51, 1.29, 1.49, 0.168, 0x663e2c, 4)
          box(x, y, f + 0.63, 0.93, 1.28, 0.085, dark, 8)
          box(x, y - 0.811, f + 0.59, 1.37, 0.123, 0.346, cream)
        }
        box(k * 5.28, y + 0.98, f + 0.47, 5.5, 0.157, 0.51, 0xb19161)
      }
      box(k * 2.65, 4.34, f + 0.78, 0.41, 8.68, 0.69, cream)
      box(k * 1.81, 4.36, f + 0.52, 0.265, 8.72, 0.84, cream)
      glassWall(g, 1.94 * k, 5.59, f + 1.15, 0.92, 5.24, 2, 5, 0x327782, cream)
      box(k * 1.88, 9.18, f + 0.62, 0.079, 1.42, 0.08, dark)
    }
    box(0, 5.97, f + 0.86, 2.85, 4.55, 0.57, 0x3b7767)
    box(0, 8.49, f + 0.34, 5.81, 0.32, 2.32, 0xdfcfae)
    tri([-2.9, 8.61, f + 1.44], [2.9, 8.61, f + 1.44], [0, 9.14, f + 1.44], 0xe1b46c)
    sign(0, 9.84, f + 0.78, 4.62, 0.976, '', 'N M C C', 0x723037)
    sign(0, 3.71, f + 1.39, 6.34, 1.202, ...label)
  } else if (id === 'hall') {
    for (const k of both) {
      for (const i of [-1, 0, 1]) {
        const side = k * (w / 2 + 0.052)
        for (const h of [1.88, 4.61]) {
          box(side, h, i * 2.76, 0.12, 1.76, 1.94, 0x43535f, 8)
          box(side + 0.084 * k, h, i * 2.76, 0.08, 1.79, 0.067, cream)
          box(side + 0.118 * k, h + 0.94, i * 2.76, 0.47, 0.127, 2.28, white)
        }
      }
      box(k * (w / 2 + 0.04), 3.17, 0, 0.47, 0.24, o.depth + 0.21, white)
    }
    box(0, 4.86, f + 0.56, w, 2.53, 0.26, 0xe3e3de, 1)
    for (const k of both) {
      box(4.57 * k, 4.79, f + 0.802, 2.51, 1.09, 0.33, 0x37415b, 8)
      for (const x of [1.96, 2.51]) {
        cyl(k * x, 0, f + 1.56, 0.143, 3.716, white, 9)
        cyl(k * x, 0.14, f + 1.56, 0.201, 0.45, 0xa0998e, 8)
      }
      box(k * 3.14, 3.37, f + 0.593, 0.198, 6.74, 0.722, 0x939399)
      cyl(3.14 * k, 6.73, f + 0.593, 0.153, 0.511, 0x9b958c, 8, 0.039)
    }
    box(0, 3.54, f + 1.09, 6.86, 0.32, 2.2, white)
    box(0, 5.28, f + 0.51, 5.58, 2.97, 0.99, 0xe8bd67, 1)
    tri([-3.08, 6.71, f + 1.06], [3.08, 6.71, f + 1.06], [0, 7.6, f + 1.06], 0xada2a3)
    sign(0, 5.33, f + 1.12, 4.96, 1.11, ...label)
  } else if (id === 'anand') cinema(g, f, label)
}
export function busBays({ box }, o) {
  const f = o.depth / 2,
    w = o.width,
    mar = o.id === 'newbus'
  const color = mar ? 0x457669 : 0xb4a488
  box(0, 3.88, f + 1.46, w + 0.9, 0.237, 1.27, color)
  for (let i = -2; i <= 2; i++) {
    const x = i * w * 0.19
    for (let j = -2; j <= 2; j++) box(x + j * 0.42, 3.235, f + 1.9, 0.058, 0.198, 0.072, cream)
    box(x, 3.03, f + 1.1, 0.847, 0.07, 0.236, 0xfff7d5)
    for (const k of both) box(x + k * w * 0.083, 0.115, f + 0.831, 0.098, 0.019, 1.42, 0xf6cb64)
    if (!mar) {
      box(x, 4.54, f + 0.7, 2.81, 1.12, 0.11, 0x443f39)
      box(x, 4.54, f + 0.79, 2.62, 1.02, 0.08, [0x4c6972, 0xbc7347, 0x783f54, 0x847257, 0x47817c][i + 2])
      for (const j of [-1, 0, 1])
        box(x - 0.54, 4.53 + j * 0.21, f + 0.862, 1.26 - Math.abs(j) * 0.29, 0.079, 0.036, cream)
      box(x + 0.74, 4.54, f + 0.858, 0.693, 0.741, 0.056, 0xffdda5)
    }
  }
  for (const k of both) {
    box(k * (w / 2 - 0.064), 1.416, f + 1.68, 0.31, 2.83, 0.321, cream, 1)
    box(k * (w / 2 - 0.064), 0.44, f + 1.68, 0.342, 0.881, 0.351, color)
  }
}
