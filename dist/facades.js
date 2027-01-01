// Original architecture in game metres. Front faces local +Z. The walls and
// cover come directly from the server's plan, including all clear door widths.
const sides = [-1, 1],
  cream = 0xe7d8b9,
  ivory = 0xf3e8d5,
  red = 0xa62835,
  stone = 0x978a77,
  metal = 0x344149,
  oak = 0x805136,
  glass = 0x283e48,
  slate = 0x383c47,
  gold = 0xdcae55,
  blue = 0x13556a
const boards = {
  temple: ['நாகராஜா கோவில்', 'NAGARAJA TEMPLE', 0x992f2d],
  mall: ['ராஜாஸ் மால்', 'RAJAS MALL', 0x254768],
  xavier: ['தூய சவேரியார் பேராலயம்', 'ST. XAVIER’S CATHEDRAL', 0x315272],
  hall: ['கலைவாணர் மாளிகை', 'KALAIVANAR MALIGAI', 0x723539],
  rail: ['நாகர்கோவில் சந்திப்பு', 'NAGERCOIL JUNCTION', 0x734336],
  nmcc: ['நேசமணி கிறிஸ்தவக் கல்லூரி', 'NESAMONY MEMORIAL CHRISTIAN COLLEGE • NMCC', 0x733235],
  anand: ['ஆனந்த் திரையரங்கம்', 'ANAND CINEMAS', 0x8f2c2e],
  newbus: ['மார்த்தாண்டம்', 'MARTHANDAM NEW BUS STAND', 0x125850],
  thuck: ['தக்கலை', 'THUCKALAY BUS STAND', 0x0e595f],
}
function workshop(b, signs, o) {
  const point = (x, y, z) => [o.x + o.c * x + o.s * z, o.y + y, o.z - o.s * x + o.c * z]
  const box = (x, y, z, w, h, d, col, layer = 0) => {
    b.layer = layer
    b.box(...point(x, y, z), o.s ? d : w, h, o.s ? w : d, col)
  }
  const cyl = (x, y, z, r, h, col, n = 10, top = r) => {
    b.layer = 0
    b.cyl(...point(x, y, z), r, top, h, col, n)
  }
  const quad = (a, f, g, h, col, layer = 0) => {
    b.layer = layer
    b.quad(point(...a), point(...f), point(...g), point(...h), col)
  }
  const tri = (a, f, g, col, layer = 0) => {
    b.layer = layer
    b.tri(point(...a), point(...f), point(...g), col)
  }
  const rock = (x, y, z, w, h, d, col) => {
    b.layer = 6
    b.rock(...point(x, y, z), w, h, d, col)
  }
  const sign = (x, y, z, w, h, ta, en, bg, angle = 0) =>
    signs.push({ position: point(x, y, z), w, h, ta, en, bg, angle: o.angle + angle })
  const clock = (x, y, z, r, side = 0) => {
    const p = (a, d, f) => [
      x + Math.cos(side) * Math.sin(a) * d + Math.sin(side) * f,
      y + Math.cos(a) * d,
      z + Math.cos(side) * f - Math.sin(side) * Math.sin(a) * d,
    ]
    for (const [i, c] of [gold, slate, ivory].entries())
      for (let j = 0; j < 40; j++) {
        const rr = r * (1 - i * 0.074),
          a = (Math.PI * j) / 20
        tri(p(0, 0, i * 0.02), p(a, rr, i * 0.02), p(a + 0.158, rr, i * 0.02), c)
      }
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6
      quad(
        p(a - 0.04, r * 0.57, 0.055),
        p(a + 0.04, r * 0.57, 0.055),
        p(a + 0.04, r * 0.81, 0.055),
        p(a - 0.04, r * 0.81, 0.055),
        slate,
      )
    }
    for (const [a, q] of [
      [-1, 0.49],
      [0.95, 0.68],
    ])
      quad(
        p(a - 0.06, q * r, 0.073),
        p(a + 0.06, q * r, 0.073),
        p(a + 1.48, r * 0.052, 0.073),
        p(a - 1.48, r * 0.052, 0.073),
        0x17191d,
      )
  }
  function arch(x, y, z, w, h, col, filled = false) {
    const r = w / 2,
      stem = h - r * 1.3
    if (filled) box(x, y + stem * 0.5, z, w, stem, 0.08, glass, 8)
    for (const k of sides) {
      box(x + k * r, y + stem * 0.5, z + 0.05, 0.15, stem + 0.02, 0.16, col)
      const p = (t, R) => [x + k * R * (1 - t * t), y + stem + R * t * 1.3, z + 0.13]
      for (let i = 0; i < 7; i++) {
        const t = i / 7,
          t2 = (i + 1) / 7
        quad(p(t, r - 0.071), p(t, r + 0.088), p(t2, r + 0.088), p(t2, r - 0.071), col)
        if (filled) tri([x, y + stem, z + 0.04], p(t, r - 0.08), p(t2, r - 0.08), 0x1f282c)
      }
    }
  }
  const pine = (x, y, z, h) => {
    cyl(x, y, z, 0.105, h, oak, 7, 0.058)
    const needles = [0x244331, 0x355c39, 0x506c36, 0x3a552d, 0x324c2b]
    for (let i = 0; i < 12; i++) {
      const t = i / 12,
        Y = y + h * (0.25 + 0.77 * t),
        rad = h * (0.203 - 0.158 * t)
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5 + i * 2.37,
          r = rad * (0.87 + 0.14 * Math.sin(i * 31 + j * 17))
        const tip = (f, q, v) => [x + Math.sin(a + f) * r * q, Y + h * v, z + Math.cos(a + f) * r * q]
        const leaf = tip(0, 1, -0.021 + 0.024 * Math.cos(i + 4 * j)),
          spine = tip(0, 0.53, 0.048)
        for (const k of sides) {
          const edge = tip(k * 0.42, 0.78, -0.034)
          tri(spine, leaf, edge, needles[(i + j + 1) % 5], 6)
          tri(spine, edge, tip(0, 0, 0.081), needles[(i + j + 3) % 5], 6)
          tri(tip(0, 0, 0.081), edge, tip(0, 0, -0.025), needles[(i + j) % 3], 6)
        }
      }
    }
  }
  return { box, cyl, quad, tri, sign, clock, arch, rock, pine }
}
function interior(g, o) {
  const { box, cyl, sign } = g
  const { id, ceiling, width: w, depth: d, door } = o
  const wall = id === 'church' ? stone : id === 'clock' ? 0xb13d3f : id === 'anand' ? 0x9a4334 : cream
  const material = id === 'church' ? 9 : 1
  const color = { floor: 0x9e8366, step: 0x89634d, wall, pillar: ivory, rail: 0x554237 }
  box(0, -0.49, 0, w + 0.27, 1.11, d + 0.27, id === 'palace' ? 0x77533a : 0xb09f8b, id === 'palace' ? 4 : 10)
  for (const { x, z, w: width, d: depth, hi, lo, part } of o.pieces) {
    if (part === 'ceiling') {
      box(0, ceiling + 0.081, 0, w + 0.26, 0.17, d + 0.26, id === 'clock' ? oak : 0xbeb397, 1)
    } else if (part === 'pew' || part === 'desk') {
      for (const k of sides) box(x + k * width * 0.4, 0.28, z, 0.1, 0.55, depth * 0.91, oak, 4)
      if (part === 'pew') {
        box(x, 0.48, z, width, 0.1, depth, oak, 4)
        box(x, 0.723, z + depth * 0.45, width, 0.54, 0.09, 0x60402a, 4)
      } else box(x, 0.78, z, width, 0.13, depth, oak, 4)
    } else if (part === 'shelf') {
      box(x, hi * 0.5, z, width, hi, depth, 0x4c3730, 4)
      for (let i = 0; i < 4; i++) {
        box(x, 0.28 + i * 0.42, z, width + 0.11, 0.057, depth + 0.06, cream)
        for (let j = 0; j < 4; j++)
          box(
            x,
            0.45 + i * 0.42,
            z + (j - 1.5) * depth * 0.23,
            width + 0.04,
            0.26,
            0.43,
            [0x945d33, 0xa69165, 0x7d302f, 0x386364][(i + j) % 4],
          )
      }
    } else {
      box(
        x,
        (hi + lo) / 2,
        z,
        width,
        hi - lo,
        depth,
        color[part] || oak,
        part === 'wall' ? material : part === 'pillar' ? 0 : 4,
      )
      if (part === 'step') box(x, hi + 0.005, z + depth * 0.37, width, 0.026, 0.049, 0xd7b780)
    }
  }
  if (!['newbus', 'thuck'].includes(id)) {
    for (const k of sides) {
      box(k * (door / 2 + 0.085), 1.56, d / 2 + 0.07, 0.165, 3.09, 0.21, id === 'clock' ? cream : oak, 4)
      box(k * (w / 2 - 0.16), 0.27, 0, 0.079, 0.45, d - 0.25, 0x79513e)
      for (let i = 0; i < 2; i++) {
        const f = 1.4 + i * 1.42
        box(k * (w / 2 - 0.165), f, 0, 0.073, 0.1, d - 0.35, wall)
      }
    }
    if (id !== 'church' && id !== 'xavier') box(0, 2.95, d / 2 + 0.06, door + 0.28, 0.21, 0.21, oak, 4)
  }
  if (!['clock', 'church', 'xavier'].includes(id)) {
    for (const k of sides) {
      box(w * 0.24 * k, ceiling - 0.09, 0, 1.65, 0.13, 0.32, metal)
      box(w * 0.24 * k, ceiling - 0.17, 0, 1.55, 0.05, 0.26, 0xfff4c9)
    }
    if (id !== 'palace')
      for (const k of sides) box(k * (w * 0.5 - 0.154), 2.12, d * 0.22, 0.075, 0.8, 1.19, blue)
  }
}
function manimedai(g) {
  const { box, cyl, clock, tri, sign } = g
  // Open lower chamber, side stair, lookout gallery, four clock dials and copper cap.
  cyl(0, -0.1, 0, 5.4, 0.195, 0x9f8874, 48)
  for (const k of sides) {
    for (const j of sides) box(k * 3.42, 3.37, j * 3.42, 0.72, 6.73, 0.72, cream, 1)
    box(k * 3.57, 3.27, 0, 0.41, 0.29, 7.5, gold)
    box(0, 3.27, k * 3.57, 7.5, 0.29, 0.41, gold)
    box(k * 3.42, 3.97, 0, 0.31, 0.18, 7.38, ivory)
    box(0, 3.97, k * 3.42, 7.38, 0.18, 0.31, ivory)
    for (const i of [-1, 1]) {
      box(3.54 * k, 5.32, i * 1.26, 0.22, 2.54, 0.23, cream)
      box(i * 1.26, 5.32, k * 3.54, 0.23, 2.54, 0.22, cream)
    }
  }
  sign(0, 2.65, 3.83, 2.75, 0.78, 'மணிமேடை', 'MANIMEDAI', 0x70322a)
  sign(-1.84, 1.64, -3.409, 2.26, 0.78, 'மேலே', 'STAIRS   ›', 0x245450)
  for (const k of sides) {
    for (const j of sides) {
      box(2.17 * k, 1.41, 3.71 * j, 0.94, 1.93, 0.095, cream, 1)
      box(2.17 * k, 1.41, 3.78 * j, 0.67, 1.68, 0.073, 0x7d3031, 1)
      box(2.17 * k, 2.39, 3.77 * j, 1.01, 0.149, 0.19, gold)
    }
    for (let i = -8; i <= 8; i++) {
      box(i * 0.38, 4.28, 3.58 * k, 0.037, 0.64, 0.036, metal)
      box(3.58 * k, 4.28, i * 0.38, 0.036, 0.64, 0.037, metal)
    }
    box(0, 4.59, 3.58 * k, 6.48, 0.063, 0.07, metal)
    box(3.58 * k, 4.59, 0, 0.07, 0.063, 6.48, metal)
  }
  box(0, 9.83, 0, 5.12, 6.7, 5.12, 0xb6373c, 1)
  for (const k of sides) for (const j of sides) box(k * 2.29, 10.25, j * 2.29, 0.68, 6.93, 0.68, cream, 1)
  for (const h of [6.61, 7, 8.77, 13.39]) {
    box(0, h, 0, 5.92, 0.27, 5.92, 0x752a32)
    box(0, h + 0.2, 0, 5.66, 0.17, 5.66, gold)
  }
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2
    clock(Math.sin(a) * 2.605, 11.17, Math.cos(a) * 2.605, 1.53, a)
  }
  cyl(0, 13.51, 0, 2.58, 1.61, red, 20, 2.81)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    cyl(Math.sin(a) * 2.61, 13.71, Math.cos(a) * 2.61, 0.21, 0.96, 0x4b2930, 8)
  }
  for (const [h, w, col] of [
    [15.14, 6.67, 0x542a25],
    [15.33, 6.94, ivory],
  ])
    box(0, h, 0, w, 0.19, w, col)
  for (const k of sides) {
    tri([-3.43, 15.39, 3.43 * k], [3.43, 15.39, 3.43 * k], [0, 19.89, 0], k === 1 ? 0xe9c086 : 0xaa7844)
    tri([k * 3.43, 15.39, -3.43], [k * 3.43, 15.39, 3.43], [0, 19.89, 0], 0xb4905d)
  }
  cyl(0, 19.54, 0, 0.13, 1.68, metal, 8, 0.019)
  cyl(0, 20.13, 0, 0.29, 0.37, gold, 8, 0.12)
}
function college(g) {
  const { box, cyl, sign, tri, quad, pine, rock } = g
  const ochre = 0xab8d69,
    wine = 0xa9223d,
    shutter = 0x6d4240
  box(0, 8.824, 0, 38, 10.41, 12, cream, 1)
  for (const k of sides) {
    for (const h of [3.7, 7.05, 10.35, 13.77]) {
      box(0, h, 6.18 * k, 38.7, 0.265, 0.75, ivory)
      box(0, h - 0.15, 6.19 * k, 38.45, 0.092, 0.59, ochre)
      box(k * 19.04, h, 0, 0.63, 0.28, 12.67, cream)
    }
    for (let j = -6; j <= 6; j++) {
      const x = j * 2.83
      box(x + 1.4, 7.04, k * 6.08, 0.17, 13.76, 0.19, ivory, 1)
      for (let f = 0; f < 4; f++) {
        if (f === 0 && Math.abs(j) <= 1) continue
        const y = 1.93 + f * 3.29,
          z = 6.17 * k
        box(x, y, z, 1.88, 1.82, 0.16, 0x5a493f)
        box(x, y, z + 0.095 * k, 1.67, 1.58, 0.08, f === 3 || j % 3 === 0 ? shutter : glass, f === 3 ? 0 : 8)
        if (f !== 3)
          for (const u of [-0.49, 0, 0.49]) box(x + u, y, z + 0.158 * k, 0.055, 1.65, 0.05, 0x9c8d72)
        box(x, y + 0.97, z, 2.21, 0.132, 0.43, ivory)
        box(x, y - 0.93, z, 2.08, 0.124, 0.42, ivory)
        tri(
          [x - 1.05, y + 1.04, z + 0.18 * k],
          [x + 1.05, y + 1.04, z + 0.18 * k],
          [x, y + 1.41, z + 0.18 * k],
          ochre,
        )
        tri(
          [x - 0.84, y + 1.03, z + 0.19 * k],
          [x + 0.84, y + 1.03, z + 0.19 * k],
          [x, y + 1.28, z + 0.19 * k],
          cream,
        )
      }
    }
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j < 4; j++) box(k * 19.06, 1.88 + 3.31 * j, i * 2.1, 0.18, 1.82, 1.18, glass, 8)
  }
  box(0, 3.52, 7.22, 11.5, 0.36, 3.1, cream, 1)
  for (const x of [-5.3, -3.48, 3.48, 5.3]) box(x, 1.75, 8.37, 0.45, 3.5, 0.45, ivory, 1)
  box(0, 15.41, 0, 28, 3.12, 11.82, ivory, 1)
  for (let i = -18; i <= 18; i++) box(i * 0.749, 16.44, 5.97, 0.48, 0.77, 0.15, metal)
  quad([-4.8, 17, 5.7], [4.8, 17, 5.7], [0.89, 19.48, 1.1], [-0.89, 19.48, 1.1], 0xc46d48, 2)
  box(0, 16.1, 6.22, 26.8, 1.04, 0.37, ochre)
  sign(0, 16.13, 6.43, 26.62, 1.01, '', 'ST. XAVIER’S CATHOLIC COLLEGE OF ENGINEERING', ochre)
  sign(0, 17.6, 6.58, 12.1, 2.06, '', 'St. XAVIER’S', wine)
  for (const k of sides)
    sign(k * 6.03, 14.44, 6.65, 10.5, 1.6, '', k === -1 ? 'CATHOLIC COLLEGE' : 'OF ENGINEERING', wine)
  box(0, 14.55, 6.31, 1.45, 1.58, 0.41, 0xaeab90)
  box(0, 14.56, 6.58, 1.09, 1.24, 0.12, 0x297b88)
  // Recessed forecourt with a loop around a tiered, blue-tiled fountain.
  box(0, 0.038, 16, 36, 0.13, 19.44, 0x857d72, 10)
  for (const k of sides) {
    box(k * 11.52, 0.137, 17.35, 8.2, 0.08, 11.32, 0x728441)
    for (let i = 0; i < 5; i++) {
      rock(k * 7.87, 0.391, 12.4 + i * 2.27, 0.72, 0.44, 0.94, 0x506329)
      rock(k * 14.44, 0.497, 12.4 + i * 2.27, 0.79, 0.62, 1.24, 0x435c35)
    }
    pine(9.36 * k, 0.18, 12.92, 7.39)
    pine(15.25 * k, 0.18, 20.75, 9.37)
    for (const i of [-1, 1]) box(k * 3.62, 0.127, 16 + i * 5, 1.15, 0.022, 0.086, ivory)
  }
  cyl(0, 0.115, 16, 3.39, 0.05, 0x74873c, 36)
  for (const [h, r] of [
    [0.16, 2.08],
    [1.15, 1.21],
    [2.09, 0.76],
  ]) {
    cyl(0, h, 16, r * 0.81, 0.29, 0xa08554, 24, r)
    cyl(0, h + 0.29, 16, r, 0.087, 0xe4cf97, 24)
    cyl(0, h + 0.38, 16, r * 0.89, 0.042, 0x259cb5, 24)
    cyl(0, h + 0.42, 16, r * 0.17, 0.66, 0xcbb06a, 12)
  }
  cyl(0, 2.56, 16, 0.33, 0.99, 0x2990bb, 10, 0.153)
  cyl(0, 3.41, 16, 0.165, 0.35, ivory, 10, 0.097)
  // Repeated classroom chalkboards and rows of books.
  for (const k of sides)
    for (const x of [7.7, 15]) {
      box(k * x, 1.85, -5.77, 4.55, 1.64, 0.15, oak, 4)
      box(k * x, 1.85, -5.67, 4.33, 1.41, 0.08, 0x204438)
      for (let j = 0; j < 6; j++)
        box(k * x - 0.59 + j * 0.24, 0.89, -3.3, 0.148, 0.18, 0.29, [wine, blue, cream][j % 3])
    }
  sign(0, 2.96, 8.82, 5.87, 0.74, '', 'MAIN BLOCK', 0x334553)
}
function sanctuary(g, o) {
  const { box, cyl, arch, clock, sign, tri, quad, rock, pine } = g
  const w = o.width / 2,
    d = o.depth / 2,
    cat = o.id === 'xavier',
    col = cat ? 0xfff4de : stone,
    layer = cat ? 1 : 9
  const cap = cat ? 0xc59460 : 0xa29479
  const cross = (x, y, z, size) => {
    box(x, y + 0.81 * size, z, 0.16 * size, 1.9 * size, 0.17 * size, 0x6b322f)
    box(x, y + 1.02 * size, z, 1.02 * size, 0.15 * size, 0.18 * size, 0x6b322f)
  }
  for (const k of sides) {
    quad(
      [k * w, 7.86, d + 0.24],
      [k * w, 7.86, -d - 0.28],
      [0, 11.69, -d - 0.28],
      [0, 11.69, d + 0.24],
      slate,
    )
    tri([-w, 7.78, d * k], [w, 7.78, d * k], [0, 11.67, d * k], col, layer)
    for (const j of [-1, 1]) {
      const x = k * (w - 0.39)
      box(x, 4.33, j * (d - 0.29), 0.86, 8.75, 0.86, col, layer)
      cyl(x, 8.6, j * (d - 0.29), 0.48, 1.78, cap, 5, 0.035)
      box(k * (w - 0.45), 4, j * d * 0.41, 0.99, 8, 0.58, col, layer)
    }
    arch(k * w * 0.651, 1.05, d + 0.14, 1.24, 3.76, cap, true)
    for (const z of [-0.62, -0.18, 0.22, 0.69]) {
      box(k * w, 4.32, z * d, 0.114, 3.43, 1.36, 0x283638, 8)
      box(k * w, 4.33, z * d, 0.161, 3.37, 0.068, gold)
      box(k * (w - 0.29), 4.36, z * d, 0.06, 3.4, 1.29, 0x3e6273, 8)
    }
    for (const i of [-1, 1]) cyl(k * 2.65, 0, i * 3.64, 0.143, 7.76, cap, 9)
  }
  arch(0, 0, d + 0.25, 3.58, 5.39, cream)
  arch(0, 0, d + 0.04, 3.99, 5.74, cap)
  for (const k of sides) {
    box(2.31 * k, 4.5, d + 0.06, 0.6, 9.01, 1.06, col, layer)
    for (const y of [0.45, 2.1, 5.85, 8.07]) box(2.31 * k, y, d + 0.06, 0.82, 0.23, 1.23, cap)
  }
  if (!cat) {
    box(0, 10.04, d - 0.84, 4.68, 11.46, 2.87, stone, 9)
    for (const h of [7.68, 10.36, 15.63, 16.08]) box(0, h, d - 0.84, 5.06, 0.21, 3.22, cap, 9)
    clock(0, 9.03, d + 0.688, 0.94)
    for (const k of sides)
      for (const j of sides) {
        box(k * 2.19, 11.91, d - 0.89 + j * 1.46, 0.43, 8.45, 0.45, col, 9)
        cyl(k * 2.19, 15.96, d - 0.89 + j * 1.46, 0.31, 1.94, cap, 5, 0.028)
      }
    for (const x of [-1.14, 0, 1.14]) {
      arch(x, 11.03, d + 0.684, 0.73, 3.74, cap, true)
      box(x, 11.92, d + 0.828, 0.53, 1.7, 0.08, 0xb6b09f)
    }
    cross(0, 16.24, d + 0.56, 1.57)
    for (let i = 0; i < 12; i++) {
      const y = -0.1267 * i,
        z = d + 0.305 + i * 0.6075
      box(0, y - 0.184, z, 4.7, 0.445, 0.61, 0xbdb6a7, 1)
      box(0, y + 0.038, z + 0.268, 4.7, 0.05, 0.048, ivory)
      for (const k of sides) box(2.29 * k, y + 0.18, z, 0.26, 0.743, 0.61, ivory)
    }
    for (const k of sides) {
      pine(5.41 * k, -1.17, d + 5.52, 7.94)
      for (let j = 0; j < 4; j++) {
        const y = -j * 0.35
        rock(k * 3.44, y + 0.36, d + 1 + j * 1.65, 0.91, 0.67, 0.87, 0x536e30)
        cyl(k * 2.29, y + 0.47, d + 0.38 + j * 2.03, 0.086, 0.45, ivory, 7)
        cyl(k * 2.29, y + 0.91, d + 0.38 + j * 2.03, 0.121, 0.135, 0x973734, 8, 0.054)
      }
    }
    sign(-4.87, 5.71, d + 0.18, 3.52, 1.06, 'மார்த்தாண்டம்', 'CSI DISTRICT CHURCH', 0x394847)
  } else {
    for (const k of sides) {
      box(k * 4.61, 7.45, d, 2.02, 6.18, 1.73, ivory, 1)
      cyl(k * 4.61, 10.42, d, 1.44, 4.72, 0x566977, 6, 0.052)
      cross(k * 4.61, 14.92, d, 0.53)
      arch(k * 4.61, 6.23, d + 0.93, 0.96, 2.86, gold, true)
    }
    cross(0, 11.69, 0, 0.87)
    sign(0, 6.81, d + 0.18, 6.57, 1.12, ...boards.xavier)
  }
  for (let i = -2; i <= 2; i++) box(0, 7.45, i * 2.51, w * 2, 0.27, 0.22, oak, 4)
  cross(0, 2.2, -d + 0.31, 1.66)
}

function publicHall(g, o) {
  const { box, sign, cyl, quad, tri } = g
  const { id, width: w, depth: d, h } = o,
    f = d / 2,
    side = w / 2
  const accent = boards[id][2]
  if (id === 'newbus' || id === 'thuck') {
    box(0, 3.86, 0.86, w + 0.8, 0.42, d + 2.32, cream)
    box(0, 3.51, f + 1.84, w + 0.71, 0.97, 0.12, accent)
    sign(0, 3.51, f + 1.92, w * 0.84, 0.96, ...boards[id])
    for (const k of sides) box(side * k, 1.79, f + 1.64, 0.21, 3.58, 0.21, steelColor)
    for (let i = -2; i <= 2; i++) sign(i * w * 0.19, 2.91, f + 0.48, 1.29, 0.58, '', '0' + (i + 3), blue)
    if (id === 'thuck') {
      for (const [i, name] of ['POORVIKA', 'DEEPA METALS', 'DARLING RETAIL'].entries()) {
        const x = (i - 1) * 4.74
        sign(x, 2.16, -f + 0.34, 4.21, 0.84, '', name, [0xcd5120, 0x2e5d69, red][i])
        box(x, 0.71, -f + 0.2, 4.27, 1.32, 0.26, 0x4d433d, 4)
      }
    }
    return
  }
  if (id === 'temple') {
    for (const k of sides) {
      for (let i = 0; i < 5; i++) box((2.17 + i * 0.82) * k, 1.79, f + 0.023, 0.4, 3.63, 0.09, red)
      cyl(k * 1.96, 0.13, f + 0.28, 0.18, 3.52, cream)
      const r = 6.7 * k
      quad([r, 4.16, f + 0.96], [r, 4.16, -f - 0.96], [0, 6.93, -f - 0.66], [0, 6.93, f + 0.66], 0xae512d, 2)
      tri([-6, 3.7, f * k], [6, 3.7, f * k], [0, 6.89, f * k], ivory)
      for (let j = 0; j < 8; j++) box((j + 0.5) * 0.78 * k, 4.09, f + 0.31, 0.18, 0.22, 0.81, oak)
    }
    for (let i = 0; i < 4; i++) {
      box(0, 6.04 + i * 0.77, f - 0.71, 4.61 - i * 0.92, 0.79, 3.2 - i * 0.47, 0xd6b978, 1)
      box(0, 6.41 + i * 0.77, f - 0.71, 4.94 - i * 0.92, 0.15, 3.5 - i * 0.47, 0x813b2a)
    }
    cyl(0, 8.97, f - 0.71, 0.31, 0.71, gold, 8, 0.084)
    sign(0, 3.72, f + 1.06, 5.83, 0.9, ...boards[id])
    return
  }
  const palette = id === 'anand' ? red : id === 'nmcc' ? 0xa45e3c : cream
  box(0, (h + 3.68) / 2, 0, w, h - 3.68, d, palette, 1)
  box(0, h, 0, w + 0.63, 0.28, d + 0.53, ivory)
  box(0, 3.42, f + 0.47, w + 0.15, 0.28, 1.39, accent)
  for (const k of sides) {
    if (['mall', 'nmcc', 'hall', 'anand'].includes(id)) {
      const pane = (side - 2.72) * 0.86,
        x = k * (side + 1.2) * 0.5
      for (const j of sides) {
        box(x, 1.87, j * (f + 0.04), pane, 1.84, 0.11, glass, 8)
        box(x, 0.93, j * (f + 0.16), pane + 0.17, 0.15, 0.32, ivory)
        for (let i = -2; i <= 2; i++)
          box(x + (i * pane) / 4, 1.87, j * (f + 0.113), 0.071, 1.86, 0.065, accent)
      }
    }
    const n = id === 'mall' ? 3 : 1
    for (let i = 0; i < n; i++) {
      const y = 4.98 + i * 2.38
      box(0, y, k * (f + 0.04), w - 0.54, 1.87, 0.17, glass, 8)
      for (let j = -4; j <= 4; j++) box((j * (w - 0.74)) / 9, y, k * (f + 0.131), 0.11, 2.14, 0.12, ivory)
      box(0, y - 0.99, k * (f + 0.28), w, 0.15, 0.55, ivory)
      box(k * (side + 0.02), y, 0, 0.15, 1.83, d - 0.97, glass, 8)
    }
    box(k * (side - 0.46), h / 2, f, 0.61, h, 0.63, palette, 1)
  }
  if (id === 'anand')
    for (const k of sides)
      for (let i = 0; i < 7; i++) box(k * (4 + i * 0.4), 3.55, f + 0.27, 0.16, 6.97, 0.21, ivory)
  if (id === 'rail') {
    box(0, 6.48, 0, 6.32, 2.76, d - 0.1, cream, 1)
    g.clock(0, 6.72, f + 0.02, 0.94)
    for (const i of [-1, 1])
      for (let j = 0; j < 5; j++) box(i * (2.4 + j * 1.37), 1.97, f + 0.12, 0.17, 3.8, 0.35, accent)
  }
  if (id === 'nmcc')
    for (const k of sides) {
      box(2.26 * k, 2.22, 4.87, 0.81, 4.5, 0.78, palette, 1)
      box(2.26 * k, 4.53, 4.87, 1.11, 0.28, 1.12, cream)
    }
  sign(0, id === 'rail' ? 4.39 : id === 'nmcc' ? 6.67 : h - 0.96, f + 0.5, w * 0.84, 1.38, ...boards[id])
}
const steelColor = 0x4b6066
export function renderRoom(batch, signs, o) {
  const g = workshop(batch, signs, o)
  interior(g, o)
  if (o.id === 'clock') manimedai(g)
  else if (o.id === 'sxcce') college(g)
  else if (o.id === 'church' || o.id === 'xavier') sanctuary(g, o)
  else if (o.id !== 'store' && o.id !== 'palace') publicHall(g, o)
  batch.layer = 0
}
