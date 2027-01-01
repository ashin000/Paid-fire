// All façades face local +Z. The same silhouettes are scaled into the island
// and the larger road districts. The buildings use geometry and local materials.
const ivory = 0xffefc9,
  clay = 0xa24d32,
  iron = 0x303b43,
  gold = 0xe9b247,
  glass = 0x285166,
  red = 0xa53537,
  stone = 0xb08c66,
  ink = 0x1e2e3a,
  cream = 0xeee2bf,
  white = 0xf7f3e9
const sides = [-1, 1],
  tau = 2 * Math.PI
export function architecture(b, signs, id, x, y, z, angle = 0, scale = 1) {
  const begin = b.v.length
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  const pos = (u, v, w) => [x + (u * cos + w * sin) * scale, y + v * scale, z + (w * cos - u * sin) * scale]
  function label(u, v, w, width, height, ta, en, bg = 0x224d53, dir = 0) {
    signs.push({
      position: pos(u, v, w),
      w: width * scale,
      h: height * scale,
      ta,
      en,
      bg,
      angle: angle + dir,
    })
  }
  const box = (...args) => b.box(...args)
  const cyl = (...args) => b.cyl(...args)
  const trim = (cy, w, d, c, h = 0.22) => box(0, cy, 0, w, h, d, c)
  function roof(cx, cy, cz, w, d, h, c, r = 0.56) {
    const pt = (i, j, t) => [
      cx + w * 0.5 * i * (t ? r : 1),
      cy + h * t,
      cz + d * 0.5 * j * (t ? r * 0.39 : 1),
    ]
    for (const k of sides) {
      b.quad(pt(-1, k, 0), pt(1, k, 0), pt(1, k, 1), pt(-1, k, 1), c, k > 0 ? 1 : 0.7)
      b.quad(pt(k, -1, 0), pt(k, 1, 0), pt(k, 1, 1), pt(k, -1, 1), c, 0.81)
    }
    box(cx, cy + h, cz, w * r + 0.1, 0.14, d * r * 0.39 + 0.11, c)
  }
  function disc(cx, cy, cz, r, c, at = 0) {
    const p = (a, e) => [
      cx + Math.cos(a) * e * Math.cos(at),
      cy + Math.sin(a) * e,
      cz - Math.cos(a) * e * Math.sin(at),
    ]
    for (let i = 0; i < 32; i++) b.tri(p(0, 0), p((i * tau) / 32, r), p(((i + 1) * tau) / 32, r), c)
  }
  function clock(cy, depth, r, all = false) {
    for (const a of all ? [0, tau * 0.25, tau * 0.5, tau * 0.75] : [0]) {
      const p = (u, v, d) => [u * Math.cos(a) + d * Math.sin(a), cy + v, d * Math.cos(a) - u * Math.sin(a)]
      for (const [depthOffset, m, c] of [
        [0, 1.13, iron],
        [0.04, 1.065, gold],
        [0.08, 0.96, ivory],
        [0.11, 0.77, iron],
        [0.14, 0.72, white],
      ])
        disc(...p(0, 0, depth + depthOffset), r * m, c, a)
      function hand(t, d0, d1, w, c, h) {
        const v = (u, l) =>
          p(r * (Math.sin(t) * l + Math.cos(t) * u), r * (Math.cos(t) * l - Math.sin(t) * u), depth + h)
        b.quad(v(-w, d0), v(w, d0), v(w, d1), v(-w, d1), c)
      }
      for (let i = 0; i < 12; i++) hand((i * tau) / 12, 0.76, 0.94, 0.033, ink, 0.17)
      hand(-1.02, -0.12, 0.54, 0.055, ink, 0.21)
      hand(1.02, -0.17, 0.78, 0.032, ink, 0.215)
      disc(...p(0, 0, depth + 0.24), r * 0.106, gold, a)
    }
  }
  function arch(u, v, w, width, h, edge = cream) {
    const r = width * 0.5,
      cy = v + h - r
    box(u, v + (h - r) / 2, w, width, h - r, 0.14, ink)
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * i) / 12,
        t = (Math.PI * (i + 1)) / 12,
        p = (a, l) => [u + l * Math.cos(a), cy + l * Math.sin(a), w + 0.089]
      b.tri([u, cy, w + 0.09], p(a, r), p(t, r), ink)
      b.quad(p(a, r), p(t, r), p(t, r + 0.17), p(a, r + 0.17), edge)
    }
    for (const k of sides) box(u + k * (r + 0.08), v + (h - r) / 2, w + 0.08, 0.17, h - r, 0.19, edge)
  }
  function cross(u, v, w, r, c = ivory) {
    box(u, v, w, 0.14 * r, 1.36 * r, 0.14 * r, c)
    box(u, v + 0.16 * r, w, 0.93 * r, 0.14 * r, 0.14 * r, c)
  }
  function windows(w, d, fl, spacing = 3, trim = cream) {
    for (let i = 0; i < fl; i++)
      for (let u = -w / 2 + spacing / 2; u < w / 2 - 0.45; u += spacing) {
        box(u, 2.2 + i * 3.45, d / 2 + 0.04, spacing * 0.63, 1.81, 0.18, glass)
        box(u, 2.2 + i * 3.45, d / 2 + 0.15, 0.082, 1.81, 0.07, trim)
        box(u, 1.28 + i * 3.45, d / 2 + 0.13, spacing * 0.78, 0.13, 0.48, trim)
      }
  }
  b.layer = 0
  if (id === 'clock') {
    cyl(0, -0.13, 0, 5.35, 5.35, 0.85, 0xb09079, 32)
    cyl(0, 0.72, 0, 5.36, 5.31, 0.17, ivory, 32)
    cyl(0, 0.89, 0, 5.12, 5.12, 0.14, 0x577541, 32)
    for (let i = 0; i < 20; i++)
      box(5.29 * Math.cos((i * tau) / 20), 0.42, 5.29 * Math.sin((i * tau) / 20), 0.18, 0.89, 0.18, red)
    box(0, 7.16, 0, 4.08, 12.7, 4.08, 0xb43338)
    for (const k of sides) for (const j of sides) box(k * 1.78, 7.04, j * 1.78, 0.71, 12.9, 0.71, 0xf5d09e)
    for (const v of [1.18, 4.88, 9.23, 13.31]) {
      trim(v, 4.72, 4.72, 0x672830, 0.32)
      trim(v + 0.22, 4.9, 4.9, 0xd59857, 0.16)
      trim(v - 0.29, 4.42, 4.42, ivory, 0.18)
    }
    arch(0, 1.17, 2.14, 1.62, 2.95)
    box(0, 2.12, 2.25, 1.44, 1.91, 0.13, 0x5c3828)
    for (const k of sides) {
      arch(k * 0.66, 5.88, 2.09, 0.64, 2.09)
      box(k * 0.66, 6.65, 2.21, 0.52, 1.5, 0.1, 0xde9a28)
      box(k * 2.06, 6.94, 0, 0.14, 1.94, 1.01, 0x623035)
    }
    box(0, 4.78, 2.62, 4.28, 0.31, 1.27, red)
    for (let i = -7; i <= 7; i++) box(i * 0.28, 5.34, 3.17, 0.056, 0.94, 0.06, iron)
    box(0, 5.8, 3.17, 4.24, 0.068, 0.08, iron)
    clock(11.34, 2.19, 1.29, true)
    cyl(0, 13.54, 0, 2.35, 2.41, 1.92, 0xc64939, 16)
    for (let i = 0; i < 12; i++)
      cyl(
        Math.sin((i * tau) / 12) * 2.32,
        13.91,
        Math.cos((i * tau) / 12) * 2.32,
        0.22,
        0.18,
        0.93,
        0x482729,
        8,
      )
    cyl(0, 15.36, 0, 2.57, 2.62, 0.24, gold, 20)
    trim(15.72, 6.34, 6.34, 0x502d37, 0.25)
    for (let i = -9; i <= 9; i++)
      for (const k of sides) {
        box(k * 3.11, 15.65, i * 0.331, 0.085, 0.29, 0.09, ivory)
        box(i * 0.331, 15.65, k * 3.11, 0.09, 0.29, 0.085, ivory)
      }
    roof(0, 15.86, 0, 6.44, 6.44, 4.2, 0xf0bf6a, 0.014)
    cyl(0, 19.88, 0, 0.12, 0.035, 1.45, iron, 8)
    cyl(0, 20.18, 0, 0.26, 0.21, 0.36, ivory, 8)
  } else if (id === 'temple') {
    for (const k of sides) {
      box(11.74 * k, 1.52, 0, 11.8, 3.24, 1.2, white)
      for (let i = 0; i < 9; i++) box((6.55 + i * 1.28) * k, 1.52, 0.61, 0.64, 3.21, 0.09, 0x982c28)
      box(k * 5.26, 4.25, 0, 4.72, 8.58, 4.42, white)
      for (let i = 0; i < 4; i++) box(k * (3.23 + i * 1.19), 4.26, 2.24, 0.6, 8.59, 0.12, red)
      box(k * 4.1, 2.31, 2.6, 1.17, 4.6, 0.28, iron)
    }
    box(0, 8.36, 0, 15.36, 0.98, 4.64, 0x874332)
    label(0, 8.48, 2.4, 9.91, 1.36, 'நாகராஜா திருக்கோவில்', 'NAGARAJA TEMPLE', 0xe9e7dc)
    for (let i = -12; i <= 12; i++) box(i * 0.68, 9, 0, 0.23, 0.42, 6.81, 0x673925)
    roof(0, 9.24, 0, 18.66, 7.42, 3.71, clay, 0.69)
    roof(0, 10.43, 2.67, 4.74, 3, 2.42, 0x642f24, 0.08)
    for (let i = -2; i <= 2; i++) cyl(i * 3, 12.98, 0, 0.18, 0.016, 1, gold, 7)
    box(0, 3, -11, 23, 6, 9, 0xe6c99b)
    roof(0, 6, -11, 26, 12, 4, clay)
  } else if (id === 'church') {
    box(0, 5.7, -4, 16, 11.6, 19, stone)
    roof(0, 11.4, -4, 17.6, 20.5, 5.8, 0x514039, 0.05)
    box(0, 11.2, 5.44, 6.95, 22.4, 5, 0xc19973)
    for (const k of sides) {
      for (const u of [3.34, 7.6]) {
        const front = u === 3.34 ? 7.92 : 5.52,
          h = u === 3.34 ? 22.5 : 12.3
        box(k * u, h / 2, front, 0.64, h, 0.99, 0xb3906c)
        cyl(k * u, h, front, 0.53, 0.04, 2.5, stone, 4)
      }
      arch(k * 5.5, 0.47, 5.64, 1.71, 5.49, 0xebcb9c)
      for (let j = 0; j < 5; j++) box(k * 8.1, 5.49, -12 + j * 3.5, 0.8, 11.3, 0.6, 0xdcb986)
    }
    for (let i = 0; i < 32; i++) box(0, 0.49 + 0.68 * i, 7.957, 6.18, 0.038, 0.07, 0x89674f)
    for (const h of [1.23, 10.87, 15.38, 21.56]) box(0, h, 5.46, 7.85, 0.34, 5.42, 0xe3be90)
    arch(0, 0.43, 8.12, 3.39, 6.79, 0xf4d3a4)
    for (let j = -1; j <= 1; j++) arch(j * 1.79, 16.28, 8.03, 1.05, 4.35, 0xecd1a5)
    for (let i = 0; i < 4; i++) box(0, 0.1 + i * 0.14, 9.54 - i * 0.37, 5.54 - i * 0.29, 0.25, 2.35, 0xbdac91)
    clock(13.04, 8.17, 1.47)
    cross(0, 23.6, 5.3, 2.2, red)
    label(0, 8.88, 8.33, 5.9, 1.32, 'சி.எஸ்.ஐ ஆலயம்', 'CSI DISTRICT CHURCH', 0x653932)
  } else if (id === 'mall') {
    box(0, 9, 0, 33, 18.1, 14, 0x565b62)
    box(0, 10.24, 7.09, 25, 12.21, 0.26, 0x499cc1)
    for (let i = -6; i <= 6; i++) box(2 * i, 10.24, 7.28, 0.066, 12.26, 0.12, 0x224b62)
    for (let i = 0; i < 7; i++) box(0, 4.26 + 2 * i, 7.3, 25, 0.071, 0.13, 0x27506a)
    for (let i = -1; i <= 1; i++)
      box(1.29 * i, 12.91 + Math.abs(i), 7.46, 0.32, 6.87 - 2 * Math.abs(i), 0.26, 0xf1bf60)
    for (const k of sides) {
      box(k * 14.41, 8.6, 7.25, 3.6, 16.9, 0.6, 0x737578)
      for (let i = 0; i < 3; i++) box(k * 14.41, 3.4 + i * 4.1, 7.6, 3.49, 2.47, 0.18, 0x283a47)
    }
    box(0, 1.95, 7.13, 18, 3.89, 0.29, glass)
    box(0, 3.85, 8.26, 19, 0.38, 3.13, iron)
    label(8.58, 17.48, 7.6, 14.8, 2.16, 'ராஜாஸ் மால்', 'RAJAS MALL', 0xe9e7dc)
    label(0, 3.4, 9.85, 9, 1.82, 'ராஜாஸ் மால்', 'RAJAS MALL', 0x67452b)
  } else if (id === 'xavier') {
    box(0, 6, 0, 23, 12, 20, white)
    roof(0, 12, 0, 19, 21, 5, clay, 0.03)
    for (const k of sides) {
      const u = k * 9.7
      for (let i = 0; i < 3; i++) {
        box(u, 3.2 + i * 6.3, 9, 5.6 - i * 0.37, 6.4, 6.2, ivory)
        trimTower(u, 6.3 + i * 6.3, 9, 6.2 - i * 0.37)
        arch(u, 0.62 + 6.3 * i, 12.16, 2.25, 4.6, stone)
      }
      cyl(u, 18.9, 9, 3.2, 0.16, 6.1, white, 8)
      cross(u, 25.7, 9, 1.65, gold)
      for (const j of sides) box(u + j * 2.43, 9.6, 12.2, 0.39, 19.2, 0.35, white)
      arch(k * 4.27, 0.1, 10.15, 2.4, 5, stone)
    }
    function trimTower(u, v, w, d) {
      box(u, v, w, d, 0.4, 6.9, white)
    }
    b.tri([-7.4, 12, 10.23], [7.4, 12, 10.23], [0, 17.4, 10.23], white)
    for (const v of [6, 11.9]) box(0, v, 10.15, 15, 0.37, 0.92, stone)
    arch(0, 0.1, 10.1, 4.1, 5.5, stone)
    disc(0, 9.16, 10.18, 2.12, stone)
    disc(0, 9.16, 10.2, 1.82, glass)
    for (let i = 0; i < 12; i++)
      disc(1.2 * Math.cos((i * tau) / 12), 9.16 + 1.2 * Math.sin((i * tau) / 12), 10.24, 0.31, ivory)
    cross(0, 17.52, 10.28, 2.46, gold)
    label(0, 6.28, 10.68, 12, 1.35, 'புனித சவேரியார் பேராலயம்', 'ST. XAVIER’S CATHEDRAL • KOTTAR', 0x754535)
  } else if (id === 'sxcce' || id === 'nmcc') {
    const nm = id === 'nmcc',
      paint = nm ? 0xdbaa77 : 0xe5cbb0
    box(0, 6.7, -6, 48, 13.4, 12, paint)
    for (let j = 0; j < 4; j++) {
      const v = j * 3.28
      for (let i = -7; i <= 7; i++) {
        if (nm) arch(i * 3.1, v + 0.2, 0.25, 2.32, 2.76)
        else box(i * 3.1, v + 1.86, 0.18, 2.5, 1.9, 0.2, glass)
      }
      box(0, v + 3.24, 0.6, 49, 0.31, 2.21, cream)
    }
    for (const k of sides) {
      box(k * 20, 4.97, 6, 9, 9.95, 14, paint)
      roof(20 * k, 10, 6, 10, 15, 2.5, clay)
      for (let i = 0; i < 3; i++) box(k * 20, i * 3.3 + 1.68, 13.04, 7.1, 1.84, 0.21, glass)
      box(k * 7, 2.7, 18, 1.64, 5.4, 1.61, paint)
      box(k * 16, 1, 18, 16, 2, 1, cream)
      for (let i = 0; i < 10; i++) box(k * (8.4 + i * 1.61), 2.24, 18, 0.13, 1.55, 0.13, iron)
    }
    roof(0, 13.33, -6, 50, 13, 2.3, clay, 0.82)
    box(0, 6.24, 18, 17, 2.23, 1.83, nm ? red : iron)
    label(
      0,
      6.24,
      18.96,
      16.63,
      2.13,
      nm ? 'நேசமணி நினைவு கிறிஸ்தவக் கல்லூரி' : 'புனித சவேரியார் பொறியியல் கல்லூரி',
      nm ? 'NMCC • NESAMONY MEMORIAL CHRISTIAN COLLEGE' : 'ST. XAVIER’S CATHOLIC COLLEGE OF ENGINEERING',
      nm ? 0x8e3428 : 0x204974,
    )
    cross(0, 16.35, -6, 2.1)
  } else if (id === 'newbus' || id === 'thuck') {
    const south = id === 'thuck',
      n = south ? 4 : 6
    box(0, 3, -2, n * 10, 6, 7, 0xe3cca2)
    box(0, 0.18, 3, n * 10, 0.39, 5, stone)
    box(0, 4.35, 4, n * 10 + 1, 0.45, 6.6, ivory)
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * 10
      box(u, 2, 1.61, 8.4, 3.34, 0.3, glass)
      for (const k of sides) {
        box(u + k * 4.6, 2.1, 5.8, 0.37, 4.22, 0.43, 0x187782)
        box(u + k * 3.4, 0.077, 12, 0.17, 0.024, 12, white)
      }
      box(u, 4.13, 6.88, 2.8, 1, 0.2, iron)
      label(u, 4.13, 7.02, 2.83, 1.1, 'தடம்', 'BAY 0' + (i + 1), 0x165668)
      box(u, 1.2, 3.93, 3.5, 0.22, 0.82, ivory)
    }
    label(
      0,
      6.12,
      7.31,
      n * 6,
      2.87,
      south ? 'தக்கலை பேருந்து நிலையம்' : 'மார்த்தாண்டம் புதிய பேருந்து நிலையம்',
      south ? 'THUCKALAY BUS STAND' : 'MARTHANDAM NEW BUS STAND',
      0x104876,
    )
  } else if (id === 'anand') {
    box(0, 6.5, 0, 30, 13, 17, 0x363842)
    for (let i = -10; i <= 10; i++) box(i * 1.38, 8.5, 8.6, 0.38, 8.86, 0.53, i % 3 === 0 ? gold : 0xaf523d)
    box(0, 4.18, 10, 28, 0.92, 4.6, red)
    for (let i = -8; i <= 8; i++) box(i * 1.55, 4.17, 12.32, 0.33, 0.28, 0.12, ivory)
    for (const k of sides) {
      box(k * 5, 1.87, 8.63, 7, 3.7, 0.32, glass)
      box(k * 11, 2.02, 8.8, 3.28, 3.11, 0.3, 0xe7a443)
    }
    label(0, 9.2, 9.12, 20, 4.61, 'ஆனந்த் திரையரங்கம்', 'ANAND CINEMAS', 0x792632)
  } else if (id === 'hall') {
    box(0, 5, 0, 29, 10, 16, 0xf1dba8)
    windows(28, 16, 2, 3.5)
    for (const k of sides) for (let j = 0; j < 3; j++) box(k * (3.3 + 2 * j), 4, 10, 0.8, 8, 0.8, ivory)
    box(0, 8.56, 9.64, 18, 1.24, 4.25, stone)
    trim(10, 30, 17, cream, 0.55)
    label(0, 8.57, 11.81, 17.4, 2.16, 'கலைவாணர் மாளிகை', 'KALAIVANAR MALIGAI', 0x86322a)
  } else if (id === 'rail') {
    box(0, 3.45, 0, 55, 6.9, 14, cream)
    windows(54, 14, 2, 4.5)
    for (let i = -5; i <= 5; i++) box(i * 5, 2, 10, 0.46, 4, 0.48, red)
    box(0, 4.04, 9, 55, 0.35, 5.72, 0x415c7d)
    box(0, 5, 6.41, 14, 10, 3.1, clay)
    arch(0, 0, 8.07, 5, 6.6)
    clock(8.23, 8.06, 1.23)
    label(0, 5.38, 11.91, 21, 2.42, 'நாகர்கோவில் சந்திப்பு', 'NAGERCOIL JUNCTION  •  NCJ', 0x21447d)
    for (const k of sides) box(0, 0.09, -13 + k * 0.81, 84, 0.19, 0.15, iron)
    for (let i = -40; i <= 40; i += 1.2) box(i, 0.016, -13, 0.26, 0.11, 2.54, 0x594838)
    for (let i = -1; i <= 1; i++) {
      box(i * 18, 2, -13, 17.35, 3.6, 3.4, 0x41709b)
      box(i * 18, 3.78, -13, 17.49, 0.36, 3.5, white)
      for (let j = -4; j <= 4; j++) box(i * 18 + j * 1.72, 2.51, -13, 1.29, 1.05, 3.48, ink)
    }
  }
  for (let i = begin; i < b.v.length; i += 3) {
    const [u, v, w] = pos(b.v[i], b.v[i + 1], b.v[i + 2])
    b.v[i] = u
    b.v[i + 1] = v
    b.v[i + 2] = w
  }
}
