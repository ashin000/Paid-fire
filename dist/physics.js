import { crawling, muzzleHeight, bodyHeight } from './pose.js'
// World distances are metres, time is seconds. These functions are shared by
// the local game and the authoritative room, regardless of render frame rate.
import { clamp, height, roadDist, shore, stepActor, trace } from './island.js'
export const GRAVITY = 9.81
export const JUMP_SPEED = Math.sqrt(2 * GRAVITY * 1.05)

export function move(p, vx, vz, dt) {
  const h = height(p.x, p.z, p.y)
  const onGround = p.y - h < 0.055 && p.vy <= 0
  const speed = Math.hypot(vx, vz)
  let grip = 1
  if (onGround) {
    grip = shore(p.x, p.z) < 10 ? 0.63 : roadDist(p.x, p.z) < 3 ? 1 : 0.87
    if (speed) {
      const grade = (height(p.x + (vx / speed) * 0.55, p.z + (vz / speed) * 0.55, p.y) - h) / 0.55
      const factor = clamp(1 - grade * 0.47, 0.55, 1.16)
      vx *= factor
      vz *= factor
    }
  }
  const ax = vx - p.vx,
    az = vz - p.vz
  const accel = onGround ? (speed ? 35 : 44) * grip : 6.5
  const scale = Math.min(1, (accel * dt) / (Math.hypot(ax, az) || 1))
  const dx = (p.vx + ax * scale * 0.5) * dt,
    dz = (p.vz + az * scale * 0.5) * dt
  p.vx += ax * scale
  p.vz += az * scale
  const x = p.x,
    z = p.z,
    oldY = p.y
  stepActor(p, dx, dz)
  if (Math.abs(p.x - x) < 1e-8) p.vx = 0
  if (Math.abs(p.z - z) < 1e-8) p.vz = 0
  p.y += p.vy * dt - 0.5 * GRAVITY * dt * dt
  p.vy -= GRAVITY * dt
  const end = height(p.x, p.z, p.y)
  if (p.y <= end || (onGround && p.y < end + 0.25)) {
    p.y = end
    p.vy = 0
  }
  p.stepX = p.x - x
  p.stepY = p.y - oldY
  p.stepZ = p.z - z
  return Math.hypot(p.stepX, p.stepZ)
}

// Sweep the entire travelled segment against solid cover and moving bodies.
// A fast round cannot jump through a thin wall in the 20 Hz online simulation.
export function launch(from, target, speed, damage, range = Infinity) {
  const x = from.x,
    y = from.y + muzzleHeight(from),
    z = from.z
  const dx = target.x - x,
    dy = target.y - y,
    dz = target.z - z
  const k = speed / Math.max(0.001, Math.hypot(dx, dy, dz))
  return { from, x, y, z, vx: dx * k, vy: dy * k, vz: dz * k, age: 0, distance: 0, range, damage }
}
export function advanceShots(world, dt) {
  const shots = world.projectiles
  for (let i = shots.length - 1; i >= 0; i--) {
    const b = shots[i]
    const ux = b.vx * dt,
      uy = b.vy * dt - GRAVITY * dt * dt * 0.5,
      uz = b.vz * dt
    const len = Math.hypot(ux, uy, uz) || 0.00001
    const dx = ux / len,
      dy = uy / len,
      dz = uz / len
    let travel = trace(b.x, b.y, b.z, dx, dy, dz, len + 0.00001),
      victim
    for (const p of world.actors) {
      if (!p.alive || p === b.from || (p.team && p.team === b.from.team)) continue
      if (Math.abs(p.x - b.x) > len + 2 || Math.abs(p.z - b.z) > len + 2) continue
      // Solve in the moving target's frame. A strafing target may have
      // crossed the line of fire even if it has already cleared it.
      const sx = p.stepX || 0,
        sy = p.stepY || 0,
        sz = p.stepZ || 0
      // A prone body extends lengthwise along the player's heading.
      // Sweep overlapping cylinders for chest, hips and lower legs.
      const rx = dx - sx / len,
        rz = dz - sz / len,
        axis = rx * rx + rz * rz
      const crawl = crawling(p),
        top = bodyHeight(p)
      const neck = crawl * 0.55,
        radius = 0.36 - 0.087 * crawl
      const sideX = Math.sin(p.yaw || 0) * neck,
        sideZ = -Math.cos(p.yaw || 0) * neck
      const parts = crawl ? 1 : 0
      for (let k = -parts; k <= parts; k++) {
        const x = p.x + k * sideX - sx - b.x,
          z = p.z + k * sideZ - sz - b.z
        const dot = x * rx + z * rz
        const disc = dot * dot - axis * (x * x + z * z - radius * radius)
        if (disc < 0 || axis < 0.00001) continue
        const t = Math.max(0, (dot - Math.sqrt(disc)) / axis)
        if (t >= travel || dot + Math.sqrt(disc) < 0) continue
        const y = b.y + dy * t - p.y + sy * (1 - t / len)
        if (y < 0.03 || y > top - (k < 0 ? 0.23 * crawl : 0)) continue
        travel = t
        victim = p
      }
    }
    const along = Math.min(travel, len)
    b.x += dx * along
    b.y += dy * along
    b.z += dz * along
    b.vy -= GRAVITY * dt
    const drag = Math.exp(-dt * 0.09)
    b.vx *= drag
    b.vz *= drag
    b.vy *= drag
    b.distance += along
    b.age += dt
    if (victim || travel <= len || b.age > 0.85) {
      shots.splice(i, 1)
      if (victim) {
        const scale = clamp(2 - b.distance / b.range, 0.38, 1)
        world.harm(victim, b.damage * scale, b.from)
      }
      if (victim || travel <= len) world.events('impact', { x: b.x, y: b.y, z: b.z, hit: !!victim })
    }
  }
}
