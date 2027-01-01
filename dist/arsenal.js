import { dist, height, openPoint, randomStream, supplies, sees } from './island.js'

export const MAX_HP = 200,
  MAX_ARMOR = 100,
  CAPACITY = 50
export const weapons = [
  {
    name: 'AR-7',
    type: 'Rifle',
    optic: 2,
    capacity: 30,
    rate: 0.15,
    reload: 1.55,
    power: 22,
    range: 65,
    speed: 445,
    color: 0x98d1cd,
  },
  {
    name: 'Kestrel',
    type: 'Sidearm',
    optic: 1.5,
    capacity: 12,
    rate: 0.245,
    reload: 1,
    power: 18,
    range: 30,
    speed: 235,
    color: 0xf2eee8,
  },
  {
    name: 'Torrent',
    type: 'SMG',
    optic: 1.5,
    capacity: 36,
    rate: 0.09,
    reload: 1.28,
    power: 16,
    range: 24,
    speed: 328,
    color: 0x41e6b1,
  },
  {
    name: 'Breaker',
    type: 'Shotgun',
    optic: 1.5,
    capacity: 6,
    rate: 0.78,
    reload: 2.05,
    power: 9,
    pellets: 7,
    range: 12,
    speed: 270,
    color: 0xff8b55,
  },
  {
    name: 'Osprey',
    type: 'DMR',
    optic: 4,
    capacity: 12,
    rate: 0.44,
    reload: 1.82,
    power: 41,
    range: 97,
    speed: 580,
    color: 0xb398ff,
  },
  {
    name: 'Monsoon',
    type: 'LMG',
    optic: 2,
    capacity: 65,
    rate: 0.135,
    reload: 3.2,
    power: 24,
    range: 72,
    speed: 495,
    color: 0xffcd4e,
  },
]
export const items = { vest: 0x32c8ff, kit: 0x44f098, ammo: 0xffc13e, upgrade: 0xc492ff }
export const MOD = 1.1,
  CRITICAL = 1.4
export function arm(id, mag = weapons[id].capacity) {
  return { kind: 'gun', gunId: id, mag }
}
export function makeLoot(seed, duel = false) {
  const random = randomStream(seed ^ 0x39b3)
  const loot = supplies.map((s) => {
    const slot = { ...s, y: height(s.x, s.z) + (s.level || 0), taken: false }
    if (s.kind === 'gun') {
      const roll = random()
      Object.assign(slot, arm(s.rare ? 4 : roll < 0.4 ? 2 : roll < 0.76 ? 3 : 4))
    }
    return slot
  })
  // Gold drops arrive in waves, progressively closer to the centre. Both
  // client and server can reconstruct the initial list from the room seed.
  for (const [unlock, radius, count] of [
    [24, 242, 4],
    [78, 128, 3],
    [133, 38, 2],
  ]) {
    const spin = random() * Math.PI * 2,
      r = duel ? radius * 0.17 : radius
    for (let i = 0; i < count; i++) {
      const a = spin + (i * Math.PI * 2) / count
      const { x, z } = openPoint(Math.cos(a) * r, Math.sin(a) * r - (duel ? 47 : 0), 1, true)
      loot.push({ x, z, y: height(x, z), ...arm(5), unlock, air: true, taken: false })
    }
  }
  return loot
}

export function nearbyGun(m) {
  if (!m.active || !m.me.alive || m.countdown) return null
  let closest = null,
    best = 3.65
  for (const s of m.loot) {
    if (
      s.kind !== 'gun' ||
      s.taken ||
      Math.abs(s.y - m.me.y) > 1.85 ||
      Math.abs(s.x - m.me.x) > best ||
      s.unlock > m.groundTime
    )
      continue
    const d = dist(m.me, s)
    if (d < best && sees(m.me, s)) {
      best = d
      closest = s
    }
  }
  return closest
}
export function dropGun(world, p, mag) {
  const slot = arm(p.primary, mag)
  world.loot.push({ ...slot, x: p.x, y: height(p.x, p.z, p.y), z: p.z, dirty: true, taken: false })
}

// Initial stock is sent once in the room start message. Subsequent swaps
// reference the same cache by index just like any other weapon.
export function stockRoom(loot, starts) {
  for (const [x, z, id] of starts) loot.push({ ...arm(id), x, z, y: height(x, z), taken: false })
}
