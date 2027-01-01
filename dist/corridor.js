// Station is distance along the road, positive towards Kuzhithurai. A transverse
// coordinate stays perpendicular to the bends, including the two approach ramps.
export const length = 2808,
  start = -1900,
  end = 3330,
  deck = 8.2,
  ramp = 168,
  market = 1450
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const ease = (x) => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}
export const upper = (s) => deck * ease(Math.min(s, length - s) / ramp)
export function bearing(s) {
  return (
    ease((Math.abs(s - market) - 160) / 115) *
    (0.145 * Math.sin(s / 190) + 0.113 * Math.sin((s + 87) / 117) - 0.07 * Math.cos(s / 98))
  )
}
const X = new Float64Array(end - start + 401),
  Z = new Float64Array(X.length)
const origin = 200 - start
for (let i = 1; i < X.length; i++) {
  const a = bearing(i - origin - 0.5)
  X[i] = X[i - 1] + Math.sin(a)
  Z[i] = Z[i - 1] - Math.cos(a)
}
export function point(x, y, s) {
  const t = clamp(s + origin, 0, X.length - 1.001),
    i = Math.floor(t),
    a = bearing(s)
  return [
    X[i] - X[origin] + (t - i) * (X[i + 1] - X[i]) + x * Math.cos(a),
    y,
    Z[i] - Z[origin] + (t - i) * (Z[i + 1] - Z[i]) + x * Math.sin(a),
  ]
}
// 109 spans. The exact pier stations and the S bends are designed for the game.
export const spans = Array(109).fill(25)
for (const [i, d] of [
  [0, 20],
  [108, 20],
  [27, 28],
  [79, 28],
  [31, 45],
  [55, 50],
  [56, 45],
  [85, 47],
])
  spans[i] = d
export const piers = []
let total = 0
spans.forEach((meters, i) => {
  total += meters
  if (i < spans.length - 1) piers.push({ s: total, id: i + 1 })
})
export const fork = (x) => {
  const t = clamp((-x - 5.1) / 32, 0, 1)
  const gap = 20.5 * (1 - t) ** 1.18
  return { gap, width: 5.1 + 8.8 * (1 - t ** 0.4) ** 2, shift: -2.6 * t, level: deck * ease((x + 222) / 185) }
}
export const towns = [
  { id: 'pammam', name: 'Pammam Junction', ta: 'பம்மம்', s: -40, x: 0 },
  { id: 'old', name: 'Old Theatre Junction', ta: 'பழைய தியேட்டர்', s: 791, x: 0 },
  { id: 'main', name: 'Marthandam Main Junction', ta: 'மார்த்தாண்டம்', s: market, x: 0 },
  { id: 'church', name: 'CSI District Church', ta: 'சி.எஸ்.ஐ ஆலயம்', s: market + 52, x: 35 },
  { id: 'north', name: 'North Street', ta: 'வடக்கு தெரு', s: market, x: 93 },
  { id: 'market', name: 'Market Road', ta: 'சந்தை சாலை', s: market, x: -114 },
  { id: 'gandhi', name: 'Gandhi Maithanam Junction', ta: 'காந்தி மைதானம்', s: market, x: -258 },
  { id: 'anand', name: 'Anand Cinemas', ta: 'ஆனந்த் திரையரங்கம்', s: market - 30, x: -288 },
  { id: 'newbus', name: 'Marthandam New Bus Stand', ta: 'புதிய பேருந்து நிலையம்', s: market + 53, x: -381 },
  {
    id: 'nmcc',
    name: 'Nesamony Memorial Christian College',
    ta: 'நேசமணி நினைவு கிறிஸ்தவக் கல்லூரி',
    s: 2060,
    x: 50,
  },
  { id: 'vettu', name: 'Vettuvenni Junction', ta: 'வெட்டுவெந்நி', s: 2351, x: 0 },
  { id: 'river', name: 'Kuzhithurai River Bridge', ta: 'குழித்துறை பாலம்', s: 3100, x: 0 },
  { id: 'thuck', name: 'Thuckalay Bus Stand', ta: 'தக்கலை பேருந்து நிலையம்', s: -593, x: -48 },
  {
    id: 'sxcce',
    name: 'St. Xavier’s Catholic College of Engineering',
    ta: 'புனித சவேரியார் பொறியியல் கல்லூரி',
    s: -928,
    x: 46,
  },
  { id: 'parv', name: 'Parvathipuram Flyover', ta: 'பார்வதிபுரம் மேம்பாலம்', s: -1206, x: 0 },
  { id: 'temple', name: 'Nagaraja Temple', ta: 'நாகராஜா கோவில்', s: -1432, x: -40 },
  { id: 'hall', name: 'Kalaivanar Maligai', ta: 'கலைவாணர் மாளிகை', s: -1476, x: 37 },
  { id: 'clock', name: 'Manimedai', ta: 'மணிமேடை', s: -1550, x: 0 },
  { id: 'mall', name: 'Rajas Mall', ta: 'ராஜாஸ் மால்', s: -1604, x: 38 },
  { id: 'xavier', name: 'St. Xavier’s Cathedral', ta: 'புனித சவேரியார் பேராலயம்', s: -1720, x: 42 },
  { id: 'rail', name: 'Nagercoil Junction Railway Station', ta: 'நாகர்கோவில் சந்திப்பு', s: -1788, x: -51 },
]
export const sites = Object.fromEntries(towns.map((t) => [t.id, t]))
export const crossStreets = [
  -1816,
  -1682,
  -1550,
  -1390,
  -1212.5,
  -958,
  -627,
  -40,
  791,
  market,
  2025,
  2351,
  2840,
  3260,
]
export const shortDeck = (s) => 7.1 * ease((1390 - Math.abs(s)) / 93) * ease((-1030 - s) / 93)
export const stopLine = (s, x) => Math.abs(x) < 14 && crossStreets.some((v) => Math.abs(s - v) < 8)
export const routeStops = [
  {
    id: 'upper',
    name: 'Flyover • 2,808 m',
    ta: 'மார்த்தாண்டம் மேம்பாலம்',
    x: -2.55,
    s: -18,
    top: true,
    yaw: 0,
  },
  { id: 'lower', name: 'Lower road • Pammam', ta: 'பம்மம்', x: -9.25, s: -18, yaw: 0 },
  {
    id: 'fork',
    name: 'Market Road • upper fork',
    ta: 'சந்தை சாலை',
    x: -2.55,
    s: market - 68,
    top: true,
    yaw: 0,
  },
  ...towns.map((t) => {
    const { id, x, s } = t
    const a = {
      ...t,
      landmark: t,
      x: x ? Math.sign(x) * 10 : -8.8,
      s: s - 26,
      yaw: x ? Math.sign(x) * 0.75 : 0,
    }
    if (id === 'clock') Object.assign(a, { x: 0, s: s - 44, yaw: 0 })
    if (id === 'parv') Object.assign(a, { x: -2.55, s: -1400, yaw: 0 })
    if (id === 'thuck') Object.assign(a, { x: -20, s: s - 31, yaw: -0.71 })
    if (id === 'xavier') Object.assign(a, { x: 9, s: s - 38, yaw: 0.67 })
    if (id === 'rail') Object.assign(a, { x: -16, s: s - 28, yaw: -0.75 })
    if (id === 'church') Object.assign(a, { x: 10, s: s - 32, yaw: 0.63 })
    if (id === 'main') Object.assign(a, { x: -9.1, s: s - 38, yaw: 0 })
    if (id === 'north' || id === 'market' || id === 'gandhi')
      Object.assign(a, {
        x: x - (x > 0 ? 45 : -44),
        s: s + (x > 0 ? 3 : -8.8),
        yaw: (Math.sign(x) * Math.PI) / 2,
      })
    if (id === 'anand') Object.assign(a, { x: -262, s: market - 3, yaw: -2.48 })
    if (id === 'newbus') Object.assign(a, { x: -368, s: market + 13, yaw: -0.38 })
    if (id === 'river') Object.assign(a, { x: -3, s: 2954 })
    if (id === 'vettu') Object.assign(a, { x: 9.3, s: s + 46, yaw: Math.PI })
    if (id === 'pammam') Object.assign(a, { x: -2.55, s: -89 })
    return a
  }),
]
const byId = new Map(routeStops.map((t) => [t.id, t]))
export const stopFor = (id) => byId.get(id) || routeStops[0]
export function locality(s, x) {
  let best = Infinity,
    town
  for (const t of towns) {
    const d = Math.hypot(t.x - x, t.s - s)
    if (d < best) {
      best = d
      town = t
    }
  }
  if (best < 115) return town.name
  return s < -1300
    ? 'Nagercoil'
    : s < -820
      ? 'Chunkankadai'
      : s < -200
        ? 'Thuckalay'
        : s > 2808
          ? 'Kuzhithurai'
          : 'Marthandam'
}
export const branchPiers = [-42, -67, -92, -117]
export const parked = [
  [-406, market + 40, Math.PI, 'bus', 0],
  [-356, market + 40, Math.PI, 'bus', 1],
  [-61, -605, Math.PI, 'bus', 5],
  [-33, -605, Math.PI, 'bus', 1],
  [-422, market + 21, Math.PI / 2, 'auto', 0],
  [-422, market + 24, Math.PI / 2, 'auto', 0],
  [-422, market + 27, Math.PI / 2, 'auto', 0],
  [-72, -611, Math.PI / 2, 'auto', 0],
  [-72, -614, Math.PI / 2, 'auto', 0],
]
// Centreline constraints for the optional guided left exit. Each segment
// is traversed by distance. Manual steering immediately releases the guide.
export const exitPath = [
  [-2.55, -68],
  [-2.55, -37],
  [-2.78, -34],
  [-3.54, -31],
  [-5.1, -27.48],
  [-8, -23.1],
  [-12, -19.42],
  [-18, -15.19],
  [-25, -10.79],
  [-30, -8.09],
  [-33, -6.71],
  [-36, -5.54],
  [-40, -5.15],
  [-230, -5.15],
]
function exitStep(guide, p, meters) {
  let x = p.x,
    s = p.s
  while (guide.index < exitPath.length) {
    const [u, v] = exitPath[guide.index]
    const dx = u - x,
      ds = market + v - s,
      n = Math.hypot(dx, ds)
    if (n > meters) return { x: x + (dx * meters) / n, s: s + (ds * meters) / n, yaw: Math.atan2(dx, ds) }
    meters -= n
    x = u
    s = market + v
    guide.index++
  }
  return { x: x - meters, s, yaw: -Math.PI / 2 }
}
export function deckAt(s, x) {
  if (s >= 0 && s <= length && Math.abs(x) < 4.25) return upper(s)
  if (s >= -1390 && s <= -1030 && Math.abs(x) < 4.25) return shortDeck(s)
  if (x < -3.4 && x >= -222) {
    const { gap, width, shift, level } = fork(x),
      d = Math.abs(s - market - shift)
    if (d >= gap - 0.18 && d < gap + width - 0.7) return level
  }
  return null
}
export function streetAt(s, x, walk = false) {
  const pad = walk ? 2.6 : 0
  if (s < start + 4 || s > end - 4) return false
  const width = s >= 2980 && s <= 3220 ? 6.1 : 13.6 + pad
  if (Math.abs(x) <= width) return true
  if (Math.abs(x) < 115 && crossStreets.some((v) => Math.abs(s - v) < (v === market ? 13.6 : 6) + pad))
    return true
  if (x < 0 && x > -433 && Math.abs(s - market) < 13.6 + pad) return true
  if (Math.abs(x + 258) < 6 + pad && Math.abs(s - market) < 106) return true
  if (Math.abs(x + 380) < 44 && s >= market && s < market + 39) return true
  if (Math.abs(x + 42) < 30 && s > -631 && s < -607) return true
  if (Math.abs(x + 45) < 31 && s > -1821 && s < -1801) return true
  if (s > -1590 && s < -1510 && Math.abs(x) < 18) return true
  if (s > 2008 && s < 2045 && x > 0 && x < 65) return true
  return false
}

export function floorAt(s, x, wasTop = false, prevY = 0, walk = false) {
  const r = walk ? 0.32 : 1
  if (s < start + 4 || s > end - 4) return null
  const h = deckAt(s, x)
  if (h != null && (wasTop || h < 0.09)) {
    if (wasTop && Math.abs(prevY - h) > 0.8) return null
    return { y: h, top: true }
  }
  if (wasTop && prevY > 0.12) return null
  if (!streetAt(s, x, walk)) return null
  if (h != null && h < 3.5) return null
  if (Math.hypot(x, s + 1550) < r + 5.45) return null
  if (Math.abs(x) < 1.25 + r) {
    if (piers.some((p) => Math.abs(p.s - s) < 1.25 + r && upper(p.s) > 3.5)) return null
    if (s >= -1340 && s <= -1080 && Math.abs(s - 25 * Math.round(s / 25)) < 1.2 + r) return null
  }
  if (Math.abs(s - market + 2.6) < r + 1.1 && branchPiers.some((v) => Math.abs(x - v) < r + 1.1)) return null
  if (x < -28)
    for (const [u, t, , type] of parked) {
      if (
        Math.abs(s - t) < r + (type === 'bus' ? 5.2 : 0.68) &&
        Math.abs(x - u) < r + (type === 'bus' ? 1.39 : 1.6)
      )
        return null
    }
  return { y: 0, top: false }
}

const wrap = (v, n) => ((v % n) + n) % n
export function commuters() {
  const list = []
  for (const direction of [-1, 1]) {
    for (const [level, count] of [
      ['upper', 14],
      ['service', 19],
      ['town', 8],
      ['thuck', 6],
      ['market', 4],
      ['foot', 55],
      ['platform', 9],
    ]) {
      const first = list.length
      for (let i = 0; i < count; i++) {
        const kind =
          level === 'foot' || level === 'platform'
            ? 'ped'
            : level === 'market' && i === 0
              ? 'bus'
              : level === 'upper'
                ? i % 6 === 0
                  ? 'bus'
                  : i % 4 === 1
                    ? 'bike'
                    : 'car'
                : ['bus', 'auto', 'bike', 'car', 'auto', 'car'][i % 6]
        const [min, max] =
          level === 'thuck'
            ? [-985, -110]
            : level === 'town'
              ? [-1870, -1320]
              : level === 'foot'
                ? [-1785, 2900]
                : level === 'platform'
                  ? [0, 83]
                  : level === 'market'
                    ? [0, 393]
                    : level === 'service'
                      ? [-40, 2890]
                      : [-75, 2930]
        const speed =
          kind === 'ped'
            ? 0.92 + (i % 4) * 0.11
            : level === 'upper'
              ? 17
              : level === 'town'
                ? 8
                : level === 'market'
                  ? 7
                  : 11
        const p = {
          level,
          kind,
          dir: direction,
          index: i,
          min,
          max,
          pace: speed,
          speed,
          phase: ((i + 0.29 + (direction > 0 ? 0.18 : 0)) * (max - min)) / count + min,
        }
        locate(p, p.phase)
        list.push(p)
      }
      for (let i = 0; i < count; i++) list[first + i].next = first + wrap(i + direction, count)
    }
  }
  return list
}
export function locate(c, t) {
  const { level, dir } = c
  c.y = 0
  c.s = t
  c.yaw = dir > 0 ? 0 : Math.PI
  if (level === 'market') {
    c.x = -t
    c.s = market - dir * 9.3
    c.yaw = dir > 0 ? -Math.PI / 2 : Math.PI / 2
    // Buses turn off Market Road and pull into the terminal, clear of the ramp.
    if (c.kind === 'bus' && t > 319) {
      const f = clamp((t - 319) / 37, 0, 1)
      c.s += ease(f) * 28
      c.yaw += Math.atan((28 * 6 * f * (1 - f)) / 37)
    }
  } else if (level === 'thuck' && dir === 1 && c.kind === 'bus') {
    const f = clamp((t + 632) / 10, 0, 1),
      g = clamp((t + 620) / 12, 0, 1)
    c.x = -9.4 - 17 * (ease(f) - ease(g))
    c.yaw = Math.atan(-17 * 6 * ((f * (1 - f)) / 10 - (g * (1 - g)) / 12))
  } else if (level === 'upper') {
    c.x = -2.5 * dir
    c.y = upper(t)
  } else if (level === 'foot') {
    c.x = dir * 15.4
  } else if (level === 'platform') {
    c.s = dir > 0 ? market + 36 : -604
    c.x = (dir > 0 ? -422 : -78) + t * 0.8
    c.yaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2
  } else c.x = dir * (level === 'town' ? -9 : -9.4)
}
export function movingTraffic(d, dt, obstacles) {
  for (const c of d.traffic) {
    const { min, max, dir } = c
    const body = c.kind === 'bus' ? 5.2 : 2.1
    let target = c.pace
    if (c.kind !== 'ped')
      for (const p of obstacles) {
        const along = c.level === 'market' ? c.x - p.x : p.s - c.s
        const ahead = dir * along
        if (ahead <= 0 || ahead > 34) continue
        const side = c.level === 'market' ? c.s - p.s : c.x - p.x
        if (Math.abs(p.y - c.y) < 2.5 && Math.abs(side) < 2.75)
          target = Math.min(target, clamp((ahead - body - 3) * 0.92, 0, c.pace))
      }
    if (c.kind === 'bus' && c.level === 'thuck' && dir > 0 && c.phase > -639 && c.phase < -602)
      target = Math.min(target, 2.1)
    if (c.kind === 'bus' && c.level === 'market' && c.phase > 358 && c.phase < 375)
      target = Math.min(target, 1.6)
    if (c.kind !== 'ped') {
      const other = d.traffic[c.next]
      const gap = wrap((other.phase - c.phase) * dir, max - min)
      if (gap < 33)
        target = Math.min(target, Math.max(0, (gap - body - (other.kind === 'bus' ? 7 : 4)) * 0.95))
    }
    c.speed += clamp(target - c.speed, -dt * 11, dt * 2.8)
    c.phase = min + wrap(c.phase - min + dt * c.speed * dir, max - min)
    locate(c, c.phase)
  }
}
function touchesTraffic(c, x, s, y) {
  if (Math.abs(c.y - y) > 2.1 || Math.abs(c.s - s) > 6 || Math.abs(c.x - x) > 6) return false
  const co = Math.cos(c.yaw),
    si = Math.sin(c.yaw),
    dx = x - c.x,
    ds = s - c.s
  const w = c.kind === 'bus' ? 1.7 : c.kind === 'ped' ? 0.53 : c.kind === 'bike' ? 0.71 : 1.26
  const l = c.kind === 'bus' ? 5.55 : c.kind === 'ped' ? 0.53 : c.kind === 'bike' ? 1.33 : 2.42
  return Math.abs(dx * co - ds * si) < w && Math.abs(dx * si + ds * co) < l
}
export class Drive {
  constructor(id = 'upper', traffic = commuters()) {
    this.time = 0
    this.night = false
    this.camera = 0
    this.traffic = traffic
    this.visit(id)
  }
  visit(id) {
    const a = stopFor(id)
    const floor = floorAt(a.s, a.x, !!a.top, a.top ? upper(a.s) : 0)
    this.car = null
    this.pitch = 0
    this.stride = 0
    this.id = a.id
    this.exit = a.id === 'fork' ? { index: 1 } : null
    this.player = { ...floor, x: a.x, s: a.s, yaw: a.yaw }
    this.speed = 0
    this.orbit = 0
    this.wait = 0
    this.block = ''
    this.distance = 0
    for (const c of this.traffic) {
      if (Math.hypot(c.x - a.x, c.s - a.s) < 11) {
        c.phase = c.min + wrap(c.phase - c.min + 20, c.max - c.min)
        locate(c, c.phase)
      }
    }
  }
  warn(reason) {
    this.wait = 1.4
    this.block = reason
    return false
  }
  switchSeat() {
    const p = this.player
    if (this.car) {
      if (Math.abs(this.car.y - p.y) > 1.1 || Math.hypot(this.car.x - p.x, this.car.s - p.s) > 3.85)
        return this.warn('Walk back to your car')
      this.player = this.car
      this.car = null
    } else {
      if (Math.abs(this.speed) > 0.85) return this.warn('Stop before getting out')
      let next
      for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
        const r = Math.abs(a) === Math.PI / 2 ? 1.8 : 2.85
        const x = p.x + r * Math.sin(p.yaw + a),
          s = p.s + r * Math.cos(p.yaw + a)
        const f = floorAt(s, x, p.top, p.y, true)
        if (!f || Math.abs(f.y - p.y) > 0.68 || this.traffic.some((c) => touchesTraffic(c, x, s, f.y)))
          continue
        next = { ...f, x, s, yaw: p.yaw }
        break
      }
      if (!next) return this.warn('No space to get out here')
      this.car = p
      this.player = next
    }
    this.speed = this.wait = this.pitch = this.orbit = this.camera = 0
    this.exit = null
    this.block = ''
    return true
  }
  walk(dt, input) {
    const p = this.player
    if (Number.isFinite(input.yaw)) p.yaw = input.yaw
    this.pitch = clamp(input.pitch || 0, -0.85, 0.85)
    const gas = input.gas || 0,
      side = input.steer || 0,
      len = Math.hypot(gas, side)
    const pace = ((input.aim ? 2.2 : input.sprint ? 7.35 : 4.1) * dt) / Math.max(1, len)
    const sin = Math.sin(p.yaw),
      cos = Math.cos(p.yaw)
    const x0 = p.x,
      s0 = p.s
    const move = (x, s) => {
      const f = floorAt(s, x, p.top, p.y, true)
      if (!f || this.traffic.some((c) => touchesTraffic(c, x, s, f.y) && !touchesTraffic(c, p.x, p.s, p.y)))
        return
      const dx = x - this.car.x,
        ds = s - this.car.s,
        co = Math.cos(this.car.yaw),
        si = Math.sin(this.car.yaw)
      if (
        Math.abs(this.car.y - f.y) < 2 &&
        Math.abs(dx * co - ds * si) < 1.16 &&
        Math.abs(dx * si + ds * co) < 2.32
      )
        return
      Object.assign(p, { x, s, ...f })
    }
    if (len) {
      move(p.x + pace * (gas * sin + side * cos), p.s)
      move(p.x, p.s + pace * (gas * cos - side * sin))
    }
    const dist = Math.hypot(p.x - x0, p.s - s0)
    this.distance += dist
    this.stride += dist * 2.15
    this.speed = dt ? dist / dt : 0
  }
  tick(dt, input = {}, shared = false) {
    this.time += dt
    if (!shared) movingTraffic(this, dt, this.car ? [this.player, this.car] : [this.player])
    if (this.wait > 0) this.wait -= dt
    if (this.car) return this.walk(dt, input)
    const { gas = 0, steer = 0, brake = false } = input
    const p = this.player
    const accel = brake ? 18 : gas === 0 ? 3.6 : Math.sign(this.speed) === -Math.sign(gas) ? 11 : 5.9
    if (steer || gas < 0) this.exit = null
    const goal = brake ? 0 : gas * (gas < 0 ? 7 : this.exit ? 10.5 : 24)
    this.speed += clamp(goal - this.speed, -dt * accel, dt * accel)
    const speed = this.speed
    const yaw = p.yaw
    // At road speeds the steering ratio decreases. A gentle heading hold
    // follows the bend while the wheel is centred.
    const q = Math.round(yaw / (Math.PI / 2)) * (Math.PI / 2)
    if (steer) p.yaw += (steer * dt * clamp(speed / 2, -1, 1) * 1.67) / (1 + (speed / 9) ** 2)
    else if (Math.abs(q - yaw) < 0.48) p.yaw += (q - yaw) * Math.min(1, dt * 5.2)
    if (!input.look) this.orbit *= Math.exp(-dt * 3)
    if (!speed) return
    const ds = Math.cos(p.yaw) * speed * dt,
      dx = Math.sin(p.yaw) * speed * dt
    let blocked = ''
    const valid = (x, s) => {
      const f = floorAt(s, x, p.top, p.y)
      if (!f) {
        blocked = 'Road edge'
        return null
      }
      for (const c of this.traffic) {
        if (Math.abs(c.y - f.y) > 2.3 || Math.abs(c.s - s) > 9 || Math.abs(c.x - x) > 9) continue
        const len = c.kind === 'bus' ? 5.1 : c.kind === 'ped' ? 0.34 : c.kind === 'bike' ? 1 : 2.12
        const a = Math.abs(Math.sin(c.yaw)),
          b = Math.abs(Math.cos(c.yaw))
        const w = c.kind === 'ped' ? 0.32 : c.kind === 'bike' ? 0.44 : 0.93
        const longitudinal = Math.abs(Math.cos(p.yaw))
        const near = (u, v) =>
          Math.abs(u - c.x) < a * len + b * w + 0.94 + Math.abs(Math.sin(p.yaw)) &&
          Math.abs(v - c.s) < b * len + a * w + 0.94 + longitudinal
        if (near(x, s) && !near(p.x, p.s)) {
          blocked = c.kind === 'ped' ? 'Pedestrian' : 'Traffic'
          return null
        }
      }
      return f
    }
    let x = p.x + dx,
      s = p.s + ds
    let route
    if (this.exit) {
      route = { index: this.exit.index }
      const next = exitStep(route, p, speed * dt)
      x = next.x
      s = next.s
      p.yaw += Math.atan2(Math.sin(next.yaw - p.yaw), Math.cos(next.yaw - p.yaw)) * Math.min(1, dt * 10)
    }
    // Funnel the service lane towards the narrower river crossing.
    if (!steer && s > 2900 && s < 2980 && speed > 0 && Math.cos(p.yaw) > 0.8) {
      const edge = 13.6 - 8.2 * ease((s - 2900) / 80)
      x = clamp(x, -edge, edge)
    }
    let f = valid(x, s)
    if (!f && blocked === 'Road edge') {
      if (Math.abs(ds) > Math.abs(dx) && Math.abs(Math.sin(p.yaw)) < 0.8) {
        x = p.x
        f = valid(x, s)
      } else if (Math.abs(dx) > Math.abs(ds) && Math.abs(Math.cos(p.yaw)) < 0.8) {
        s = p.s
        f = valid(x, s)
      }
    }
    if (!f) {
      this.speed = 0
      this.wait = 0.6
      this.block = blocked
      return
    }
    if (route) this.exit = route.index < exitPath.length ? route : null
    this.distance += Math.hypot(x - p.x, s - p.s)
    Object.assign(p, { s, x, ...f })
  }
}
