import {
  market,
  upper,
  deckAt,
  streetAt,
  piers,
  branchPiers,
  parked,
  point,
  bearing,
  routeStops,
} from './corridor.js'

// City sessions use the same road coordinates as solo drive.
// The labels are identifiers of the pickup in a shared deterministic list.
export const cityMode = (mode) => mode === 'drive' || mode === 'clash'
export const distTo = (a, b) => Math.hypot(a.x - b.x, a.s - b.s, a.y - b.y)
const rounded = (n) => Math.round(n * 1000) / 1000
export function packPose(p) {
  return [rounded(p.x), rounded(p.s), rounded(p.y), rounded(p.yaw), +p.top]
}
export function unpackPose([x, s, y, yaw, top]) {
  return { x, s, y, yaw, top: !!top }
}
export function encodeActor(a) {
  const d = a.drive
  return [
    packPose(d.player),
    d.car ? packPose(d.car) : null,
    rounded(d.speed),
    rounded(d.stride),
    a.hp,
    a.armor,
    a.gun,
    a.ammo,
    Math.ceil(a.loading * 20),
    a.kills,
    a.shots,
    a.hits,
    rounded(d.pitch),
    a.input.aim ? 1 : 0,
    d.id,
    Math.round(d.distance),
    d.wait > 0 ? d.block : '',
    d.exit?.index || 0,
    a.sequence,
  ]
}
export function decodeActor(row) {
  const [
    p,
    car,
    speed,
    stride,
    hp,
    armor,
    gun,
    ammo,
    reload,
    kills,
    shots,
    hits,
    pitch,
    aim,
    id,
    distance,
    block,
    exit,
    sequence,
  ] = row
  return {
    player: unpackPose(p),
    car: car && unpackPose(car),
    speed,
    stride,
    hp,
    armor,
    gun,
    ammo,
    reload,
    kills,
    shots,
    hits,
    pitch,
    aim: !!aim,
    id,
    distance,
    block,
    exit,
    sequence,
  }
}
export function cityLoot() {
  const drops = []
  const add = (x, s, y, kind, gun) => drops.push({ x, s, y, kind, gun, index: drops.length })
  const types = ['gun', 'vest', 'gun', 'kit']
  for (let i = -24; i <= 24; i++) {
    const s = market + i * 52
    for (const side of [-1, 1]) {
      add(side * 12.7, s, 0, types[(i + 24 + (side > 0 ? 1 : 0)) % 4], 2 + (Math.abs(i) % 3))
    }
    add(i % 2 === 0 ? 3.74 : -3.74, s, upper(s), types[(i + 25) % 4], 2 + (Math.abs(i) % 3))
  }
  for (let i = 0; i < 7; i++) add(-46 - i * 53, market - 12, 0, types[i % 4], 2 + (i % 3))
  for (const t of routeStops.filter((t) => t.s < 0 || t.s > 2808)) add(t.x, t.s + 4, 0, 'gun', 2)
  return drops
}
export function closeDrop(p, drops) {
  let best = 2.72,
    match
  for (const o of drops) {
    if (o.taken || Math.abs(o.s - p.s) > best || Math.abs(o.y - p.y) > 0.94) continue
    const gap = distTo(o, p)
    if (gap < best) {
      match = o
      best = gap
    }
  }
  return match
}
// Test the shot at successive points in the local road frame. Keep the two
// decks separate and stop at solid piers, parapets, shop edges and bus bays.
export function clearShot(p, q, cars = []) {
  const gap = distTo(p, q),
    steps = Math.ceil(gap / 0.4)
  for (let i = 1; i < steps; i++) {
    const f = i / steps
    const x = p.x + (q.x - p.x) * f,
      s = p.s + (q.s - p.s) * f
    const y = p.y + 1.39 + (q.y - p.y - 0.12) * f
    if (!streetAt(s, x, true)) return false
    const level = deckAt(s, x)
    if (level != null && y >= level - 1.53 && y <= level + 0.16) return false
    if (Math.abs(x) < 1.15 && piers.some((t) => Math.abs(t.s - s) < 1.1 && y < upper(t.s))) return false
    if (Math.abs(s - market + 2.6) < 1.2 && branchPiers.some((u) => Math.abs(x - u) < 1.25) && y < 8.2)
      return false
    if (
      x < -28 &&
      parked.some(
        ([u, v, , kind]) => kind === 'bus' && y < 3.4 && Math.abs(s - v) < 5.2 && Math.abs(x - u) < 1.4,
      )
    )
      return false
    if (
      Math.abs(Math.abs(x) - 4.87) < 0.24 &&
      y <= upper(s) + 1 &&
      y > upper(s) &&
      (x > 0 || Math.abs(s - market) < 20.5 || Math.abs(s - market) > 34.4)
    )
      return false
    for (const car of cars) {
      if (!car || y < car.y || y > car.y + 1.6 || Math.abs(s - car.s) > 2.5) continue
      const dx = x - car.x,
        ds = s - car.s,
        c = Math.cos(car.yaw),
        b = Math.sin(car.yaw)
      if (Math.abs(dx * c - ds * b) < 0.86 && Math.abs(dx * b + ds * c) < 1.98) return false
    }
  }
  return true
}
export function inSights(p, q, pitch, aim) {
  const [x, , z] = point(p.x, p.y, p.s),
    [u, , v] = point(q.x, q.y, q.s)
  const angle = p.yaw + bearing(p.s)
  const side = (u - x) * Math.cos(angle) + (v - z) * Math.sin(angle)
  const along = (u - x) * Math.sin(angle) - (v - z) * Math.cos(angle)
  return (
    along > 0 &&
    Math.abs(side) < 0.5 + along * (aim ? 0.012 : 0.019) &&
    Math.abs(p.y - q.y + 0.12 + along * Math.tan(pitch)) < 1 + along * 0.019
  )
}
