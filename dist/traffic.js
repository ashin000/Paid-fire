import { junction, bend, span, mainLevel } from './interchange.js'

// Free Roam only. The two streams use left-hand traffic. Distances are
// relative to the deck centre, so a player under the deck cannot stop a car.
export const paints = [0xf6f2e3, 0x842d31, 0x497d95, 0xabc0c5, 0, 0xddd9c8, 0x314153, 0xd0ad79, 0, 0xcfc9b4]
function position(c) {
  const u = c.u
  c.x = junction.x + u
  c.y = junction.y + mainLevel(u)
  c.z = junction.z + bend(u) - c.dir * 2.7
}
export function traffic() {
  return paints.map((color, i) => {
    const dir = i % 2 === 0 ? 1 : -1
    const c = {
      dir,
      u: ((Math.floor(i / 2) - 2) * 2 * span) / 5 + (dir > 0 ? -6 : 10),
      speed: 5.5,
      length: color ? 2.18 : 1.6,
    }
    position(c)
    return c
  })
}
export function carAt(cars, p) {
  return cars.some(
    (c) => Math.abs(c.x - p.x) < c.length + 0.32 && Math.abs(c.z - p.z) < 1.24 && Math.abs(p.y - c.y) < 1.62,
  )
}
export function drive(cars, p, dt) {
  for (const c of cars) {
    let gap = 2 * span
    for (const other of cars) {
      if (other === c || other.dir !== c.dir) continue
      const lead = ((other.u - c.u) * c.dir + 2 * span) % (2 * span)
      gap = Math.min(gap, lead - other.length - c.length - 1.75)
    }
    const side = p.z - junction.z - bend(p.x - junction.x) + c.dir * 2.7
    const ahead = (p.x - c.x) * c.dir
    if (
      ahead >= 0 &&
      Math.abs(side) < 1.85 &&
      p.y > junction.y + mainLevel(p.x - junction.x) - 1.45 &&
      p.y < c.y + 8
    )
      gap = Math.min(gap, ahead - c.length - 1.8)
    const target = Math.max(0, Math.min(6.4, gap * 0.85))
    c.speed += Math.max(-dt * 6, Math.min(dt * 2.8, target - c.speed))
    c.u += c.dir * Math.max(0, Math.min(gap, c.speed * dt))
    if (Math.abs(c.u) > span) c.u -= c.dir * 2 * span
    position(c)
  }
}
