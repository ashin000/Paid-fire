import { RoadActors, footCamera } from './road-actors.js'
import * as T from './three.js'
import { Batch, panorama } from './scenery.js'
import { SoftwareRenderer } from './software.js'
import { auto, wheel } from './street.js'
import { compact } from './motor.js'
import { drawBus, lettering } from './landmarks.js'
import { architecture } from './architecture.js'
import {
  length,
  start,
  end,
  market,
  upper,
  shortDeck,
  point,
  bearing,
  fork,
  sites,
  piers,
  crossStreets,
  towns,
  deckAt,
  branchPiers,
  parked,
} from './corridor.js'

const signs = [
  ['உணவகம்', 'MEALS & COFFEE', 0x93462a],
  ['மருந்தகம்', 'PHARMACY', 0x0f635c],
  ['துணிக்கடை', 'TEXTILES', 0x823456],
  ['புத்தக நிலையம்', 'BOOK HOUSE', 0x325886],
  ['பேக்கரி', 'BAKERY', 0xb43d30],
  ['பழக்கடை', 'FRUITS & JUICE', 0x3d6528],
  ['மின் சாதனங்கள்', 'ELECTRICALS', 0x32527b],
  ['நகை மாளிகை', 'JEWELLERS', 0x7a3429],
  ['இருசக்கர வாகனம்', 'MOTOR WORKS', 0x2c3b53],
  ['தேநீர்', 'TEA & SNACKS', 0x125c72],
]
const southShops = [
  ['பூர்விகா', 'POORVIKA MOBILES', 0xde4d15],
  ['தீபா மெட்டல்ஸ்', 'DEEPA METALS', 0x975225],
  ['டார்லிங்', 'DARLING RETAIL • VMK', 0x1c4c99],
]
const white = 0xf7f4df,
  black = 0x202327,
  steel = 0x4b6473,
  silver = 0x9babb1,
  cement = 0xb0ada3,
  amber = 0xf1c042,
  glass = 0x244758
const sides = [-1, 1],
  half = Math.PI / 2
function roadWorld(scene, gl, lightweight) {
  const boards = [],
    numbers = [],
    lamps = [],
    tiles = [],
    surfaces = []
  for (const name of ['wall', 'road', 'grass']) {
    const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
    if (gl) {
      const tex = new T.TextureLoader().load(name + '.jpg', (m) => {
        m.wrapS = m.wrapT = T.RepeatWrapping
        m.anisotropy = 4
        m.needsUpdate = true
      })
      material.map = tex
      // Use the photograph's local detail without repainting the shop façades.
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          'diffuseColor.rgb *= clamp(0.24 + texture2D(map, vMapUv).rgb * ' +
            (name === 'road' ? '2.86' : name === 'grass' ? '1.76' : '1.26') +
            ',0.55,1.42);',
        )
      }
      material.customProgramCacheKey = () => name
    }
    surfaces.push(material)
  }
  // Cut up the district into frustum-culled strips. Local space is (offset, height, -station).
  let b, r, g
  const begin = () => {
    b = new Batch()
    r = new Batch()
    g = new Batch()
  }
  function finish() {
    for (const [i, batch] of [b, r, g].entries()) {
      if (!batch.v.length) continue
      const v = batch.v,
        uv = gl ? new Float32Array((v.length / 3) * 2) : null
      for (let j = 0, k = 0; j < v.length; j += 3) {
        const x = v[j],
          y = v[j + 1],
          s = -v[j + 2]
        if (gl) {
          uv[k++] = i ? x / 7 : (x + s * 0.74) / 5
          uv[k++] = i ? s / 7 : (y - s * 0.41) / 5
        }
        const p = point(x, y, s)
        v[j] = p[0]
        v[j + 1] = p[1]
        v[j + 2] = p[2]
      }
      const tile = batch.mesh(surfaces[i])
      tile.geometry.deleteAttribute('surface')
      if (gl) {
        tile.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
        tile.geometry.computeVertexNormals()
        // Static attributes only need byte precision. Keep CPU copies small
        // even after a full trip from the station to the river.
        const normals = tile.geometry.getAttribute('normal').array
        const colors = tile.geometry.getAttribute('color').array
        const n = new Int8Array(normals.length),
          c = new Uint8Array(colors.length)
        for (let j = 0; j < n.length; j++) {
          n[j] = Math.round(normals[j] * 127)
          c[j] = Math.min(255, Math.round(colors[j] * 255))
        }
        tile.geometry.setAttribute('normal', new T.BufferAttribute(n, 3, true))
        tile.geometry.setAttribute('color', new T.BufferAttribute(c, 3, true))
      }
      tile.geometry.computeBoundingSphere()
      tile.castShadow = i === 0
      tile.receiveShadow = true
      tile.name = 'scenery'
      tiles.push(tile)
      scene.add(tile)
    }
  }
  function label(x, y, s, w, h, ta, en, bg = 0x095642, angle = 0, where = boards) {
    where.push({ position: [x, y, -s], w, h, ta, en, bg, angle })
  }
  const box = (x, y, s, w, h, d, c) => b.box(x, y, -s, w, h, d, c)
  function plane(m, l, h, s, right, t, col, endH = h) {
    m.quad([l, h, -s], [right, h, -s], [right, endH, -t], [l, endH, -t], col)
  }
  function rail(a, c, d, e, y, h, dir, flip = false) {
    // Continuous edge beam with the high-contrast diagonal parapet markings.
    const normal = flip ? [0, dir * 0.16] : [dir * 0.16, 0]
    function at(t, j, side) {
      return [a + (d - a) * t + side * normal[0], y + (h - y) * t + j, -c + (c - e) * t - side * normal[1]]
    }
    b.quad(at(0, 0.04, 0), at(1, 0.04, 0), at(1, 0.96, 0), at(0, 0.96, 0), black)
    b.quad(at(0, 0.96, 0), at(1, 0.96, 0), at(1, 0.96, 1), at(0, 0.96, 1), white)
    b.quad(at(0, -0.1, 1), at(1, -0.1, 1), at(1, 0.96, 1), at(0, 0.96, 1), cement)
    const n = Math.max(1, Math.round(Math.hypot(d - a, e - c) / 1.48))
    for (let i = 0; i < n; i++) {
      const t = i / n
      b.quad(
        at(t, 0.06, -0.06),
        at(t + 0.46 / n, 0.06, -0.06),
        at(t + 0.78 / n, 0.95, -0.06),
        at(t + 0.32 / n, 0.95, -0.06),
        white,
      )
    }
  }
  function light(x, y, s, dir) {
    b.cyl(x, y, -s, 0.115, 0.07, 7.12, silver, 6)
    box(x + 0.73 * dir, y + 7.12, s, 1.6, 0.101, 0.111, steel)
    box(x + dir * 1.71, y + 7.1, s, 0.92, 0.126, 0.42, 0xfff5ce)
    lamps.push(point(x + dir * 1.71, y + 6.89, s))
  }
  function pier(x, s, y, id, branch = false) {
    if (y < 3.5) return
    const d = y - 1.55
    box(x, 0.31, s, 2.46, 0.62, 2.46, cement)
    box(x, d * 0.5, s, 1.9, d, 1.64, steel)
    for (const k of sides) {
      box(x + k * 0.92, d * 0.5, s, 0.18, d, 2.04, silver)
      box(x, 1.03, s + k * 0.844, 1.87, 0.43, 0.08, amber)
      if (id)
        label(
          x,
          Math.min(d - 0.49, 2.58),
          s + k * 0.86,
          1.68,
          0.94,
          'தூண்',
          'P ' + String(id).padStart(3, '0'),
          0x16426d,
          k > 0 ? Math.PI : 0,
          numbers,
        )
      if (id)
        label(
          x + k * 1.03,
          Math.min(d - 0.49, 2.58),
          s,
          1.62,
          0.94,
          'தூண்',
          'P ' + String(id).padStart(3, '0'),
          0x16426d,
          k * half,
          numbers,
        )
    }
    box(x, d - 0.24, s, branch ? 1.17 : 8.68, 0.64, branch ? 8.68 : 1.17, steel)
    box(x, d + 0.1, s, branch ? 1.26 : 8.89, 0.16, branch ? 8.89 : 1.26, silver)
  }
  function slab(s, t, fn) {
    const y = fn(s) + 0.074,
      h = fn(t) + 0.074
    const sideExit =
      (s >= market - 34.4 - 0.001 && t <= market - 20.5 + 0.001) ||
      (s >= market + 20.5 - 0.001 && t <= market + 34.4 + 0.001)
    plane(r, -5.1, y, s, 5.1, t, 0x585960, h)
    plane(b, -5.1, y - 0.47, s, 5.1, t, cement, h - 0.47)
    const dash = 3.9
    if (Math.floor((s + 0.001) / dash) % 2 === 0) plane(b, -0.082, y + 0.023, s, 0.082, t, white, h + 0.023)
    for (const k of sides) {
      if (!(sideExit && k === -1)) {
        plane(b, 4.38 * k, y + 0.021, s, 4.52 * k, t, white, h + 0.021)
        rail(4.87 * k, s, 4.87 * k, t, y, h, k)
      }
      const girder = (x, depth, col) =>
        b.quad([x, y - 0.015, -s], [x, h - 0.015, -t], [x, h - depth, -t], [x, y - depth, -s], col)
      girder(5.1 * k, 0.5, cement)
      for (const x of [1.54 * k, 3.97 * k]) {
        girder(x, 1.57, steel)
        plane(b, x - 0.26, y - 1.57, s, x + 0.26, t, silver, h - 1.57)
      }
    }
  }
  function palm(x, s, seed) {
    const y = 7 + (seed % 9),
      tilt = 1.18 * Math.sin(seed)
    b.cyl(x, -0.25, -s, 0.32, 0.16, y + 0.25, 0x82634a, 6, tilt)
    x += tilt
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4 + seed,
        l = 3.48 + (i % 3) * 0.6
      const p = (u, h, w = 0) => [
        x + u * Math.cos(a) - w * Math.sin(a),
        y + h,
        -s + u * Math.sin(a) + w * Math.cos(a),
      ]
      const v = i * 0.32 - 1
      for (const k of sides) {
        const side = p(l * 0.51, v + 0.31, k * 0.7),
          rib = p(l * 0.58, v + 0.76)
        const c = [0x56833b, 0x295b35, 0x748537, 0x527932][i % 4]
        b.tri(p(0, 0), rib, side, c)
        b.tri(rib, p(l, v * 1.29 - 1.47), side, c)
      }
    }
  }
  function grove(x, s, seed) {
    const h = 4 + (seed % 6)
    b.cyl(x, -0.3, -s, 0.42, 0.22, h, 0x554638, 6)
    for (let j = 0; j < (lightweight ? 2 : 4); j++) {
      const a = seed + j * 2.4
      b.rock(
        x + Math.cos(a) * 2.35,
        h + (j % 3) * 1.64,
        -s + Math.sin(a) * 2.35,
        4.34,
        3.51,
        4.7,
        [0x415e34, 0x496f38, 0x2f5a3b, 0x48692f][j],
      )
    }
  }
  function shop(x, s, a, seed, brand = null) {
    const paint = [0xc79a74, 0x90bda9, 0xc98966, 0xf2deb5, 0xbab7a9, 0xd1ac78, 0xf6dc94, 0x9bb0bd][seed % 8]
    const w = 12.3 + (seed % 4) * 0.83,
      h = 7.74 + (seed % 3) * 3.34
    const ca = Math.round(Math.cos(a)),
      sa = Math.round(Math.sin(a))
    const X = (u, v) => x + u * ca + v * sa,
      S = (u, v) => s + u * sa - v * ca
    const rect = (u, y, v, l, t, d, c) => box(X(u, v), y, S(u, v), sa ? d : l, t, sa ? l : d, c)
    rect(0, h / 2, -5.5, w, h, 11, paint)
    const top = [0xa6a19a, 0xbfb9a1, 0xcfc1a6, 0x67889c, 0xc4bbaf][seed % 5]
    rect(0, h + 0.15, -5.5, w + 0.35, 0.38, 11.7, top)
    rect(0, h + 0.47, 0.18, w + 0.37, 0.42, 0.24, paint)
    if (!lightweight && seed % 3 !== 1) {
      rect(w * 0.21, h + 1.6, -7.2, 4.9, 2.7, 4.24, paint)
      rect(w * 0.21, h + 2.97, -7.2, 5.1, 0.24, 4.52, top)
      rect(w * 0.21, h + 1.54, -5.05, 1.34, 2.41, 0.12, glass)
    }
    rect(-w * 0.26, h + 1, -6, 2, 1.84, 2, 0x393d3e)
    for (const k of sides) {
      for (let j = 1.6; j < h - 1.3; j += 3.35) {
        rect(k * (w / 2 + 0.015), j, -5, 0.05, 1.51, 6.59, glass)
        rect(k * (w / 2 + 0.06), j, -5, 0.11, 1.68, 0.38, paint)
      }
    }
    rect(0, 1.58, 0.012, w - 0.85, 3.16, 0.16, glass)
    for (let i = -1; i < 2; i++) rect(i * w * 0.31, 1.61, 0.15, 0.18, 3.23, 0.23, cement)
    const [ta, en, bg] = brand || signs[seed % signs.length]
    label(x + sa * 0.42, 4.11, s - ca * 0.42, w - 0.4, 1.98, ta, en, bg, a)
    rect(0, 3.14, 0.89, w + 0.2, 0.2, 2.08, bg)
    if (!lightweight && seed % 3 === 1)
      for (let j = -5; j <= 5; j++) rect((j * w) / 11, 3.17, 1.04, w / 22, 0.19, 1.94, white)
    if (!lightweight && seed % 4 !== 1)
      for (let i = -1; i < 2; i++) {
        rect(i * 3.25, 0.53, 1.12, 3.14, 0.95, 1.35, 0x936743)
        rect(i * 3.25, 1, 1.12, 3.04, 0.16, 1.29, [0xe99723, 0x658436, 0xde573d][i + 1])
      }
    for (let j = 6.45; j < h; j += 3.34) {
      rect(0, j, 0.04, w - 1.6, 1.87, 0.18, glass)
      for (let k = -1; k < 2; k++) rect(k * w * 0.265, j, 0.17, 0.23, 1.91, 0.25, paint)
      rect(0, j - 0.99, 0.44, w - 0.62, 0.18, 0.98, white)
      if (seed % 3 === 1) rect(0, j - 0.39, 0.91, w - 0.65, 0.2, 0.14, steel)
    }
  }
  function crossing(s) {
    const w = s === market ? 14 : 6.5
    plane(r, s === market ? -433 : -115, 0.016, s - w, 115, s + w, 0x686965)
    for (const k of sides) {
      for (let i = 0; i < 15; i++) {
        const t = (16 + i * 6) * k
        plane(b, t, 0.049, s - 0.08, t + k * 3, s + 0.08, white)
      }
      for (let i = -5; i <= 5; i++) {
        const x = k * 17
        plane(b, x, 0.05, s + i * 0.94, x + k * 3, s + i * 0.94 + 0.42, white)
      }
    }
  }
  function board(x, s, h, ta, en, dir = 0) {
    const width = h > 0 ? 4.84 : 3.93
    for (const k of sides)
      box(x + width * k * Math.cos(dir), h + 3.18, s + width * k * Math.sin(dir), 0.14, 6.32, 0.14, silver)
    box(
      x,
      h + 6.34,
      s,
      dir === half || dir === -half ? 0.18 : width * 2,
      0.17,
      dir === half || dir === -half ? width * 2 : 0.18,
      silver,
    )
    label(x + Math.sin(dir) * 0.16, h + 6.34, s - Math.cos(dir) * 0.16, 8.04, 1.86, ta, en, 0x0b563f, dir)
  }
  let seed = 135
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed
  }
  const breaks = [market - 34.4, market - 20.5, market + 20.5, market + 34.4, -1390, -1030, 0, length]
  for (let a = start; a < end; a += 100) {
    begin()
    const z = Math.min(a + 100, end)
    for (let s = a; s < z; ) {
      const t = Math.min(z, s + 4, ...breaks.filter((v) => v > s + 0.00001))
      const mid = (s + t) / 2,
        river = mid >= 2980 && mid < 3220
      if (!river) plane(g, -220, -0.083, s, 220, t, 0x859557)
      else plane(b, -290, -4, s, 290, t, 0x38818c)
      const w = river ? 7.2 : Math.abs(mid + 1550) < 41 ? 18.4 : 14
      plane(r, -w, 0.005, s, w, t, 0x777573)
      if (mid > 2900 && mid < 2980)
        for (const k of sides) {
          const edge = (u) => k * (13.7 - (6.92 * (u - 2900)) / 80)
          b.quad(
            [edge(s), 0.071, -s],
            [edge(t), 0.071, -t],
            [edge(t) + 0.15, 0.071, -t],
            [edge(s) + 0.15, 0.071, -s],
            white,
          )
        }
      const junction = crossStreets.some((u) => Math.abs(u - mid) < (u === market ? 16 : 9))
      if (!junction) {
        for (const k of sides) {
          if (river) rail(k * 7.05, s, k * 7.05, t, 0.015, 0.015, k)
          else {
            plane(b, w * k, 0.14, s, (w + 2.52) * k, t, cement)
            if (!((s >= -633 && s < -606) || (s >= -1824 && s < -1800) || (s > 2010 && s < 2045)))
              plane(b, (w - 0.6) * k, 0.04, s, (w - 0.76) * k, t, white)
          }
        }
        if (Math.floor(mid / 4) % 2 === 0) plane(b, -0.09, 0.04, s, 0.09, t, white)
      }
      if (mid >= 0 && mid < length) slab(s, t, upper)
      if (mid >= -1390 && mid < -1030) slab(s, t, shortDeck)
      s = t
    }
    const inside = (s) => s >= a && s < z
    for (const { s, id } of piers) if (inside(s)) pier(0, s, upper(s), id)
    for (let s = -1325; s <= -1075; s += 25) if (inside(s)) pier(0, s, shortDeck(s))
    for (const s of crossStreets) if (inside(s)) crossing(s)
    for (const k of sides) {
      for (let s = a + 8; s < z; s += 17) {
        const gap = Math.min(...crossStreets.map((t) => Math.abs(t - s)))
        const site = towns.some(
          (t) =>
            Math.sign(t.x) === k &&
            Math.abs(t.x) < 64 &&
            Math.abs(t.s - s) < (t.id === 'rail' || t.id === 'thuck' || t.id === 'nmcc' ? 42 : 32),
        )
        if (s > 2970 && s < 3230) continue
        const v = random()
        if (
          gap > 18 &&
          !site &&
          Math.abs(s - market) > 31 &&
          Math.abs(s + 1550) > 35 &&
          !(k === 1 && Math.abs(s + 620) < 47)
        ) {
          if (v % 6 !== 0 && !(s < -140 && s > -475)) shop(k * (18 + (v % 3)), s, -k * half, v)
          else palm(k * 21, s, v)
        }
        if (!site && gap > 13 && Math.abs(s - market) > 34) palm(k * (33 + (v % 19)), s, v + 1)
        if (gap > 14 && v % 4 === 1 && !site) palm(k * 16.9, s, v + 2)
        if (Math.abs(s - market) > 40 && gap > 14) {
          grove(k * (64 + (v % 23)), s, v)
          if (!lightweight && v % 3 !== 0) {
            const w = 17 + (v % 11),
              h = 7 + (v % 15)
            box(k * 99, h * 0.5, s, w, h, 16, [0xbba592, 0xabaaa0, 0xddc7aa][v % 3])
            for (let y = 2; y < h; y += 3.4) box(k * (99 - w * 0.5), y, s, 0.12, 1.45, 13, glass)
          }
        }
      }
      for (let s = a + 25; s < z; s += 50) {
        if (
          (s > 2970 && s < 3230) ||
          Math.abs(s - market) < 38 ||
          crossStreets.some((u) => Math.abs(u - s) < 10) ||
          Math.abs(s + 1550) < 48
        )
          continue
        light(k * 14.72, 0, s, -k)
        if (((s > 0 && s < length) || shortDeck(s) > 0) && k === 1)
          light(k * 4.94, upper(s) || shortDeck(s), s, -k)
      }
      // Catenary wires are split at bends and kept above the service lanes.
      for (let s = a; s < z; s += 25) {
        if (
          (s > 2960 && s < 3230) ||
          Math.abs(s - market) < 40 ||
          crossStreets.some((u) => Math.abs(u - s) < 13) ||
          Math.abs(s + 1550) < 50
        )
          continue
        const x = k * 16.43
        b.cyl(x, 0, -s, 0.17, 0.12, 8.94, cement, 5)
        box(x, 8.37, s, 2.63, 0.102, 0.1, steel)
        for (let j = -1; j <= 1; j++) box(x + j, 8.58, s, 0.114, 0.39, 0.13, black)
      }
      if (Math.abs(a - 3100) > 160 && Math.abs(a - market) > 180) {
        for (let i = 0; i < 10; i++) {
          const s = a + i * 10,
            t = s + 10
          const h = (u) => 21 + 7 * Math.sin(u / 45) + 14 * Math.cos(u / 78) + 2 * Math.sin(u / 7)
          b.quad([k * 104, -2, -s], [k * 104, -2, -t], [k * 159, h(t), -t], [k * 159, h(s), -s], 0x416440)
        }
      }
    }
    finish()
  }
  begin()
  for (const id of [
    'clock',
    'church',
    'temple',
    'hall',
    'mall',
    'xavier',
    'sxcce',
    'nmcc',
    'anand',
    'newbus',
    'thuck',
    'rail',
  ]) {
    const { x, s } = sites[id]
    const angle = ['clock', 'thuck', 'rail', 'newbus'].includes(id)
      ? 0
      : id === 'anand'
        ? Math.PI
        : -Math.sign(x) * half
    if (['church', 'mall', 'xavier', 'sxcce', 'nmcc', 'temple', 'hall'].includes(id)) {
      const k = Math.sign(x),
        w = id === 'sxcce' || id === 'nmcc' ? 26 : id === 'mall' ? 19 : 16
      plane(r, k * 14, 0.039, s - w, x + k * 15, s + w, 0xb6afa0)
      for (const dir of sides) {
        const u = s + dir * (w + 1)
        grove(x + k * 6, u, Math.abs(s))
        palm(x + k * 13, u - 4, Math.abs(s))
        box(x, 1.13, u, 22, 2.35, 0.39, 0xccb99a)
        box(x, 2.3, u, 22, 0.23, 0.55, white)
      }
    }
    architecture(b, boards, id, x, 0, -s, angle)
    finish()
    begin()
  }
  plane(r, -76, 0.036, -1821, -13, -1801, 0x838078)
  plane(r, -76, 0.036, -634, -13, -600, 0x85827b)
  plane(r, 13, 0.036, 2008, 65, 2045, 0x898580)
  for (let j = 0; j < 3; j++) shop(18, j === 0 ? -605 : j === 1 ? -586 : -651, -half, j + 121, southShops[j])
  for (const t of towns.filter((t) => ['pammam', 'old', 'main', 'vettu', 'parv', 'river'].includes(t.id))) {
    const x = t.id === 'river' ? 0 : -9.69
    board(x, t.id === 'river' ? 2979 : t.s - 18, 0, t.ta, t.name.toUpperCase() + '   ↑')
  }
  board(0, 1393, 8.25, 'சந்தை சாலை     •     குழித்துறை', '← MARKET RD      KUZHITHURAI ↑')
  board(0, 76, upper(76), 'மார்த்தாண்டம்   •   குழித்துறை', 'MARTHANDAM    ↑    KUZHITHURAI')
  board(0, 2660, upper(2660), 'பம்மம்     •     நாகர்கோவில்', 'PAMMAM    ↑    NAGERCOIL', Math.PI)
  board(68, market, 0, sites.north.ta, 'NORTH STREET  ↑', -half)
  board(-241, market - 7.8, 0, sites.gandhi.ta, 'GANDHI MAITHANAM  ↑', half)
  board(-402, market - 6.1, 0, 'பேருந்து நிலையம்', 'BUS STAND  →', half)
  for (const k of sides) {
    for (let i = 0; i < 2; i++) {
      const u = -1550 + (i ? 27 : -27)
      shop(26 * k, u, -half * k, i + (k + 3) * 11)
      palm(k * 22, u + 10, 13 + i)
    }
  }
  for (let u = 0; u < 6; u++) {
    const s = -660 + u * 14
    if (Math.abs(s + 627) > 12) grove(-86, s, u)
    grove(-99, s, 4 + u)
    grove(-94, s - 1195, u)
  }
  for (const [x, s, a] of [
    [-83, -608, half],
    [-77, -593, half],
    [-43, -643, Math.PI],
    [-60, -643, Math.PI],
    [-426, market + 41, half],
    [-430, market + 22, half],
    [-337, market + 49, -half],
    [-322, market + 54, -half],
    [-274, market - 46, -half],
    [-242, market - 37, half],
    [-242, market + 44, half],
    [-274, market + 44, -half],
  ])
    shop(x, s, a, random())
  for (let x = 28; x <= 118; x += 17) {
    for (const k of sides) {
      shop(x, market + k * 18, k === 1 ? 0 : Math.PI, random())
      if (x >= 60) grove(x, market + k * 34, random())
    }
  }
  for (const k of sides)
    for (let i = 0; i < 9; i++) {
      const x = -46 - i * 17
      if (i % 4 === 1) grove(x, market + k * 43, i)
      else shop(x, market + k * (36 + (i % 2) * 3), k === 1 ? 0 : Math.PI, random())
    }
  for (let j = 0; j < 13; j++) {
    const x = -465 + j * 14
    grove(x, market + 70, j)
    palm(x, market + 65, 18 + j)
    grove(x, market - 44, j + 4)
  }
  for (let i = 0; i < 3; i++) shop(39 + i * 16, -1566, Math.PI, 52 + i)
  for (let j = 0; j < 4; j++) shop(-38 - j * 16, -1532, 0, j + 48)
  for (let s = 0; s < 7; s++) {
    for (const k of sides) {
      const x = (29 + 27 * s) * k
      grove(x, 2970, s)
      grove(x, 3233, s + 2)
      palm(x + 6, 3226, s + 19)
    }
  }
  // Suspended utilities and the high-mast ring beside Manimedai.
  b.cyl(4.2, 1, 1550, 0.17, 0.086, 18.9, steel, 7)
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3
    box(4.2 + Math.cos(a) * 0.68, 19.54, -1550 + Math.sin(a) * 0.68, 0.58, 0.48, 0.59, silver)
  }
  for (let s = 3000; s < 3220; s += 20) for (const k of sides) box(k * 5, -2.28, s, 0.93, 4.56, 1.16, cement)
  finish()
  begin()
  plane(g, -542, -0.15, market - 197, -116, market + 197, 0x7d8b52)
  plane(r, -264, 0.023, market - 106, -252, market + 106, 0x787977)
  plane(r, -424, 0.036, market, -336, market + 48, 0x898782)
  for (const k of sides) {
    for (let x = -28; x > -432; x -= 17) {
      if (Math.abs(x + 258) < 21 || (k === -1 && Math.abs(x + 288) < 24) || (k === 1 && x < -328)) continue
      shop(x, market + k * 18, k > 0 ? 0 : Math.PI, random())
      if (x % 3 === 0) palm(x, market + k * 16, random())
    }
    for (let x = -41; x > -425; x -= 48) light(x, 0, market + k * 15.18, 1)
    for (let x = -16; x > -431; x -= 8)
      plane(b, x, 0.059, market + 13 * k, x - 7.96, market + 13.17 * k, white)
  }
  for (const x of branchPiers) pier(x, market - 2.6, fork(x).level, 0, true)
  // Two sweeping arms wrap around an open triangular well at the main junction.
  for (let x = -5.1; x > -222; ) {
    const t = Math.max(-222, x - (x > -38 ? 0.67 : 3.05))
    const a = fork(x),
      c = fork(t),
      y = a.level + 0.074,
      h = c.level + 0.074
    for (const k of sides) {
      const m = market + a.shift + k * a.gap,
        n = market + c.shift + k * c.gap
      const u = m + k * a.width,
        v = n + k * c.width
      const strip = (batch, i, j, l, o, depth, col) =>
        batch.quad([x, y - depth, -i], [x, y - depth, -j], [t, h - depth, -o], [t, h - depth, -l], col)
      strip(r, m, u, n, v, 0, 0x575960)
      strip(b, m, u, n, v, 0.47, cement)
      strip(b, u - 0.59 * k, u - 0.72 * k, v - 0.59 * k, v - 0.72 * k, -0.022, white)
      if (a.gap > 0.02) strip(b, m + 0.29 * k, m + 0.4 * k, n + 0.29 * k, n + 0.4 * k, -0.024, white)
      if (a.gap > 2 && Math.floor(-x / 2.4) % 2) {
        const i = (u + m) / 2,
          j = (v + n) / 2
        strip(b, i - 0.08, i + 0.08, j - 0.08, j + 0.08, -0.024, white)
      }
      for (const d of [u - k * 1.1, u - k * 4.1]) {
        const q = v - (u - d)
        b.quad([x, y - 0.46, -d], [x, y - 1.48, -d], [t, h - 1.48, -q], [t, h - 0.46, -q], steel)
        strip(b, d - 0.15, d + 0.15, q - 0.15, q + 0.15, 1.48, silver)
      }
      rail(x, u, t, v, y, h, k, true)
      if (a.gap > 0.002) rail(x, m, t, n, y, h, -k, true)
      else if (k === 1 && Math.floor(-x / 3) % 2)
        strip(b, m - 0.08, m + 0.08, n - 0.08, n + 0.08, -0.02, white)
    }
    x = t
  }
  finish()
  if (!lightweight)
    for (const k of sides)
      for (let s = start; s < end; s += 25) {
        if (s % 300 === 0) {
          finish()
          begin()
        }
        if ((s > 2940 && s < 3240) || Math.abs(s - market) < 40 || Math.abs(s + 1550) < 50) continue
        for (let j = -1; j <= 1; j++) {
          const x = k * 16.43 + j
          for (let i = 0; i < 4; i++) {
            const y = (t) => 8.78 - 0.96 * Math.sin((Math.PI * t) / 4)
            b.quad(
              [x, y(i), -s - i * 6.25],
              [x, y(i) - 0.038, -s - i * 6.25],
              [x, y(i + 1) - 0.038, -s - (i + 1) * 6.25],
              [x, y(i + 1), -s - (i + 1) * 6.25],
              black,
            )
          }
        }
      }
  finish()
  for (const group of [boards, numbers]) {
    for (const sign of group) {
      const [x, y, z] = sign.position
      sign.angle -= bearing(-z)
      sign.position = point(x, y, -z)
    }
    if (gl) lettering(scene, group)
  }
  return { lamps, tiles }
}

function vehicle(kind, paint, gl) {
  const b = new Batch()
  const bus = kind === 'bus',
    person = kind === 'ped',
    bike = kind === 'bike'
  const p = (x, y, z) => [x, y, z + (bus ? 2 : 0)]
  const box = (x, y, z, ...rest) => b.box(...p(x, y, z), ...rest)
  const draw = { p, b, box, sign: () => {} }
  if (bus) drawBus(draw, 0, paint)
  else if (kind === 'auto') auto(draw, 0, 0)
  else if (person || bike) {
    if (bike) {
      for (const i of sides) wheel(draw, i * 0.68, 0.31, 0, 0.3, 0.084, true)
      box(-0.12, 0.59, 0, 1.41, 0.35, 0.45, black)
      box(0.23, 0.82, 0, 0.57, 0.24, 0.42, 0xa43827)
      box(0.57, 0.95, 0, 0.08, 0.58, 0.098, silver)
      box(0.57, 1.19, 0, 0.09, 0.07, 0.76, black)
      box(0.68, 0.98, 0, 0.14, 0.21, 0.19, white)
    }
    box(0, 1.14, 0, 0.29, 0.65, 0.46, paint)
    b.rock(0, 1.63, 0, 0.158, 0.211, 0.158, bike ? black : 0x925735)
    if (!bike) b.rock(0, 1.774, 0, 0.171, 0.112, 0.163, black)
    for (const k of sides) {
      box(
        k * 0.062,
        bike ? 0.62 : 0.431,
        k * (bike ? 0.26 : 0.123),
        0.19,
        bike ? 0.45 : 0.88,
        0.156,
        0x263553,
      )
      box(
        bike ? 0.29 : 0.01,
        bike ? 1.24 : 1.07,
        k * 0.278,
        bike ? 0.62 : 0.135,
        bike ? 0.12 : 0.65,
        0.12,
        0xa5684b,
      )
    }
  } else {
    compact(draw, paint)
    // Spaced tail lamps, licence surround, roof spoiler and hatch moulding.
    box(-2.07, 0.594, 0, 0.068, 0.207, 1.045, 0x242d32)
    box(-2.109, 0.597, 0, 0.018, 0.143, 0.552, 0xfff0ce)
    for (let j = -4; j < 5; j++) box(-2.121, 0.599, j * 0.046, 0.008, 0.067, 0.018, 0x293333)
    box(-2.07, 0.87, 0, 0.031, 0.039, 1.51, silver)
    box(-2.062, 0.974, -0.12, 0.026, 0.031, 0.68, black)
    box(-1.54, 1.514, 0, 0.35, 0.065, 1.52, paint)
    box(-1.716, 1.512, 0, 0.021, 0.049, 0.49, 0xf12920)
    for (const k of sides) {
      box(-2.073, 0.719, k * 0.61, 0.04, 0.196, 0.362, 0x951e1a)
      box(-2.098, 0.767, k * 0.61, 0.018, 0.063, 0.318, 0xff4219)
      box(-2.099, 0.68, k * 0.53, 0.019, 0.049, 0.16, white)
      box(-1.97, 0.205, k * 0.64, 0.26, 0.11, 0.14, steel)
    }
  }
  const mesh = b.mesh(gl ? new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }) : null)
  mesh.geometry.computeVertexNormals()
  mesh.name = 'commuter'
  mesh.castShadow = mesh.receiveShadow = true
  if (gl) {
    const shadow = new T.Mesh(
      new T.CircleGeometry(1, 18),
      new T.MeshBasicMaterial({ color: 0x131d27, transparent: true, opacity: 0.32, depthWrite: false }),
    )
    shadow.rotation.x = -half
    shadow.scale.set(
      person ? 0.39 : bus ? 1.68 : bike ? 1.08 : kind === 'auto' ? 1.71 : 2.4,
      person ? 0.28 : bus ? 5.55 : bike ? 0.41 : 1,
      1,
    )
    shadow.position.y = 0.023
    mesh.add(shadow)
  }
  return mesh
}

export class CityView {
  constructor(canvas, quality) {
    this.canvas = canvas
    const gl =
      canvas.getContext('webgl2', { antialias: quality === 'high', alpha: false }) ||
      canvas.getContext('webgl')
    const renderer = (this.renderer = gl
      ? new T.WebGLRenderer({ canvas, context: gl })
      : new SoftwareRenderer(canvas))
    const scene = (this.scene = new T.Scene())
    if (!gl) renderer.waterLevel = -5
    const cam = (this.camera = new T.PerspectiveCamera(56, 1, 0.11, 508))
    cam.rotation.order = 'YXZ'
    if (gl) this.sky = panorama(scene, true)
    scene.background = new T.Color(0xbddeeb)
    scene.fog = new T.Fog(0xc5dce2, 62, 258)
    this.sun = new T.DirectionalLight(0xffe5c7, 2.48)
    this.fill = new T.HemisphereLight(0xe7f1ff, 0xb7a994, 2.67)
    const sun = this.sun
    scene.add(sun, sun.target, this.fill)
    if (gl) {
      sun.castShadow = true
      Object.assign(sun.shadow.camera, { left: -48, right: 48, bottom: -48, top: 48, near: 1, far: 200 })
      sun.shadow.camera.updateProjectionMatrix()
      sun.shadow.mapSize.set(1024, 1024)
      sun.shadow.bias = -0.00035
      sun.shadow.normalBias = 0.04
      renderer.shadowMap.type = T.PCFSoftShadowMap
    }
    this.lights = []
    for (let i = 0; i < 5; i++) {
      const lamp = new T.PointLight(0xffcf84, 0, 27, 1.5)
      scene.add(lamp)
      this.lights.push(lamp)
    }
    const { tiles, lamps } = roadWorld(scene, gl, !gl || quality === 'low')
    this.tiles = tiles
    this.lamps = lamps.map((v) => new T.Vector3(...v))
    this.models = new Map()
    this.pool = []
    this.parked = []
    this.gl = !!gl
    this.people = new RoadActors(this)
    this.hero = this.object('car', 0xe44a29)
    for (const [x, s, yaw, kind, i] of parked) {
      const car = this.object(kind, i)
      this.place(car, { x, s, y: 0, yaw, kind })
      this.parked.push(car)
    }
    this.resize(quality)
  }
  resize(quality) {
    const w = (this.width = innerWidth),
      h = (this.height = innerHeight)
    this.quality = quality
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    const max = quality === 'high' ? 2000000 : quality === 'low' ? 480000 : 950000
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Math.sqrt(max / (w * h)), 1.65))
    this.renderer.setSize(w, h, false)
    if (this.gl) this.renderer.shadowMap.enabled = quality !== 'low'
  }
  object(kind, paint) {
    const id = kind + paint
    if (!this.models.has(id)) this.models.set(id, vehicle(kind, paint, this.gl))
    const car = this.models.get(id).clone()
    this.scene.add(car)
    return car
  }
  place(car, p) {
    const { s, x, y, yaw, kind } = p
    const slope =
      y > 0
        ? Math.atan2(
            (deckAt(s + Math.cos(yaw), x + Math.sin(yaw)) ?? y) -
              (deckAt(s - Math.cos(yaw), x - Math.sin(yaw)) ?? y),
            2,
          )
        : 0
    car.position.set(...point(x, y + (y > 0.001 ? 0.105 : 0.071), s))
    const bus = kind === 'bus'
    car.rotation.set(bus ? -slope : 0, (bus ? Math.PI : half) - yaw - bearing(s), bus ? 0 : slope, 'YXZ')
  }
  draw(d, dt = 1 / 60) {
    const p = d.player,
      cam = this.camera
    const { s, x, y } = p
    this.people.draw(d, dt)
    const fov = d.car && d.aim ? 26 : 56
    if (cam.fov !== fov) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }
    const beneath =
      y < 0.2 &&
      (((upper(s) || shortDeck(s)) > 3.25 && Math.abs(x) < 8) ||
        (Math.abs(s - market) < 31 && x < 0 && x > -156))
    const aerial = d.camera === 2,
      hood = d.camera === 1
    const atFork = aerial && d.id === 'main' && d.distance < 4
    const yaw = (atFork ? -half : p.yaw) + d.orbit + bearing(s)
    const forward = Math.sin(yaw),
      z = -Math.cos(yaw)
    const back = aerial ? (atFork ? 4 : 32) : hood ? -1.23 : beneath ? 6.1 : 7.68
    const high = aerial ? (atFork ? 82 : 93) : hood ? 1.93 : beneath ? 2.92 : 4.13
    const pos = d.car
      ? new T.Vector3(...point(p.x, p.y + 0.09, p.s))
      : atFork
        ? new T.Vector3(...point(-22, 0, market))
        : this.hero.position
    cam.position.set(pos.x - forward * back, pos.y + high, pos.z - z * back)
    const inspecting =
      d.distance < 6 &&
      [
        'clock',
        'church',
        'hall',
        'mall',
        'xavier',
        'nmcc',
        'rail',
        'sxcce',
        'temple',
        'anand',
        'thuck',
        'newbus',
      ].includes(d.id)
    const lift =
      inspecting && !hood
        ? Math.max(0, 1 - d.distance / 6) * (['xavier', 'church'].includes(d.id) ? 3.48 : 2.38)
        : 0
    cam.lookAt(
      pos.x + forward * (aerial ? 2 : 9),
      pos.y + (aerial ? 0 : hood ? 1.63 : 1.09 + lift),
      pos.z + z * (aerial ? 2 : 9),
    )
    if (d.car) footCamera(cam, d, pos)
    const night = d.night && this.gl
    if (this.sky) {
      this.sky.position.copy(cam.position)
      const u = this.sky.material.uniforms
      u.dusk.value = night ? 1 : 0
      u.t.value = d.time
    }
    this.fill.color.setHex(night ? 0x91acee : 0xe7f1ff)
    this.fill.intensity = night ? 1.27 : 2.68
    this.scene.fog.color.setHex(night ? 0xab8479 : 0xc5dce2)
    this.sun.intensity = night ? 0.58 : 2.36
    this.sun.target.position.copy(pos)
    this.sun.position.set(pos.x - 54, pos.y + 84, pos.z + 33)
    if (night) {
      const close = this.lamps.filter((l) => l.distanceToSquared(pos) < 75 * 75)
      close.sort((a, b) => a.distanceToSquared(pos) - b.distanceToSquared(pos))
      this.lights.forEach((l, i) => {
        l.intensity = close[i] ? 96 : 0
        if (close[i]) l.position.copy(close[i])
      })
    } else for (const l of this.lights) l.intensity = 0
    for (const tile of this.tiles) {
      const sphere = tile.geometry.boundingSphere
      tile.visible = pos.distanceToSquared(sphere.center) < (sphere.radius + (this.gl ? 252 : 130)) ** 2
      tile.userData.fixed = !this.gl
    }
    const colours = [0x2d6492, 0xefdfc0, 0xa9493c, 0x388274, 0xe8a34c]
    for (const [i, c] of d.traffic.entries()) {
      let car = this.pool[i]
      const visible = Math.abs(c.x - x) < 165 && Math.abs(c.s - s) < 165
      if (visible) {
        if (!car) {
          car = this.pool[i] = this.object(
            c.kind,
            c.kind === 'bus' ? i % 6 : c.kind === 'car' || c.kind === 'ped' ? colours[i % 5] : 0,
          )
        }
        this.place(car, c)
        if (c.kind === 'ped') car.rotation.z = Math.sin(d.time * 7 + i) * 0.046
      }
      if (car) car.visible = visible
    }
    this.renderer.render(this.scene, cam)
  }
  dispose() {
    const resources = new Set()
    this.scene.traverse((o) => {
      if (o.geometry) resources.add(o.geometry)
      if (o.material) resources.add(o.material)
      if (o.material?.map) resources.add(o.material.map)
      if (o.material?.uniforms)
        for (const u of Object.values(o.material.uniforms)) if (u.value?.isTexture) resources.add(u.value)
    })
    for (const r of resources) r.dispose()
    this.sun.shadow.dispose?.()
    this.renderer.dispose?.()
    if (this.gl) this.renderer.forceContextLoss?.()
  }
}
