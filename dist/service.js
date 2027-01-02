// Ambient vehicles on Marthandam's two service lanes in Free Roam. The
// southbound offset narrows around the stationary bus in the fork.
import { junction, bend, span } from './interchange.js'

export const routes = ['bus', 'bus', 'bike', 'bike', 'auto', 'auto']
export const serviceEnd = span - 13
export function lane(u, dir) {
  const t = Math.min(1, Math.max(0, (Math.abs(u - 4.5) - 6) / 15))
  const outside = Math.max(0, Math.min(1, (Math.abs(u) - 37) / 11))
  const offset = 6.86 + 0.68 * outside * outside * (3 - 2 * outside)
  return bend(u) + (dir > 0 ? -offset : 5.09 + (offset - 5.09) * t * t * (3 - 2 * t))
}
function place(c) {
  c.x = junction.x + c.u
  c.z = junction.z + lane(c.u, c.dir)
  c.y = junction.y + 0.064
  c.yaw = Math.atan2(lane(c.u + 0.9, c.dir) - lane(c.u - 0.9, c.dir), 1.8)
}
export function localTraffic() {
  return routes.map((kind, i) => {
    const c = {
      kind,
      u: [-6, 26, 32, -16, -42, -48][i],
      dir: i % 2 ? -1 : 1,
      speed: 3.7,
      length: kind === 'bus' ? 4.23 : kind === 'bike' ? 1.02 : 1.57,
      width: kind === 'bus' ? 1.23 : kind === 'bike' ? 0.46 : 0.81,
      height: kind === 'bus' ? 2.72 : 1.89,
    }
    place(c)
    return c
  })
}
export function atVehicle(stream, p) {
  return stream.some((c) => {
    if (c.hidden || p.y >= c.y + c.height || p.y < c.y - 1.76) return false
    const dx = p.x - c.x,
      dz = p.z - c.z
    const a = Math.cos(c.yaw),
      b = Math.sin(c.yaw)
    return Math.abs(dx * a + dz * b) < c.length + 0.34 && Math.abs(dz * a - dx * b) < c.width + 0.34
  })
}
export function updateService(stream, p, dt) {
  for (const c of stream) {
    let free = 2 * serviceEnd
    for (const other of stream) {
      if (other === c || c.dir !== other.dir) continue
      const gap = ((other.u - c.u) * c.dir + 2 * serviceEnd) % (2 * serviceEnd)
      free = Math.min(free, gap - other.length - c.length - 1.77)
    }
    const u = p.x - junction.x
    if (
      p.y > c.y - 1.8 &&
      p.y < c.y + c.height &&
      Math.abs(p.z - junction.z - lane(u, c.dir)) < c.width + 0.83
    ) {
      const ahead = (u - c.u) * c.dir
      if (ahead >= 0) free = Math.min(free, ahead - c.length - 1.21)
    }
    const desired = Math.max(
      0,
      Math.min(c.kind === 'bus' ? 4.46 : c.kind === 'auto' ? 5.13 : 5.92, free * 0.88),
    )
    c.speed += Math.max(-dt * 5, Math.min(dt * 2.67, desired - c.speed))
    c.u += Math.max(0, Math.min(c.speed * dt, free)) * c.dir
    if (Math.abs(c.u) > serviceEnd) {
      c.u -= 2 * serviceEnd * c.dir
      // Don't materialise around a player waiting at the loop boundary.
      c.hidden = Math.abs(c.u - u) < c.length + 1.76
    }
    if (c.hidden && Math.abs(c.u - u) > c.length + 1.76) c.hidden = false
    place(c)
  }
}
