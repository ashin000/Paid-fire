import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../dist/match.js'
import {
  blocked,
  height,
  groundHeight,
  landings,
  roads,
  shore,
  trace,
  supplies,
  houses,
  props,
} from '../dist/island.js'
import { deepWater, arches, towns } from '../dist/district.js'
import { relief } from '../dist/relief.js'
import { move } from '../dist/physics.js'
import { dropGun } from '../dist/arsenal.js'
import { OnlineMatch } from '../dist/online.js'
import { Arena } from '../server/arena.js'

function walk(x, z, dx, dz, length) {
  const a = { x, z, y: height(x, z), vx: 0, vy: 0, vz: 0 }
  for (let t = 0; t < length * 10; t++) move(a, dx * 6, dz * 6, 1 / 60)
  return a
}
test('District heights cover the whole map and rise inland from Cape Comorin', () => {
  for (let x = -432; x <= 432; x += 8)
    for (let z = -432; z <= 432; z += 8) {
      const y = relief(x, z)
      assert(Number.isFinite(y) && y >= 0 && y < 80)
    }
  assert(relief(-90, -372) > relief(0, 303) + 40)
  assert(towns.market.x < towns.palace.x && towns.palace.x < towns.station.x)
  assert(towns.dam.z < towns.falls.z && towns.falls.z < towns.bridge.z)
  assert(deepWater(-146, -325) && blocked(-146, -325))
  assert(!blocked(-141, -308))
})
test('Mathoor has separate, traversable levels and a deck that stops projectiles', () => {
  const { x, z, y } = towns.bridge
  assert.equal(arches.length, 28)
  assert.equal(height(x, z), y)
  assert(groundHeight(x, z) < y - 15)
  const top = walk(x - 58, z - 1, 1, 0, 122)
  assert(top.x > x + 57 && top.y > y - 1)
  const below = walk(x, z + 31, 0, -1, 56)
  assert(below.z < z - 22 && below.y < y - 15)
  assert(blocked(x + arches[13], z, 0.4, groundHeight(x, z)))
  assert(!blocked(x, z, 0.4, groundHeight(x, z)))
  assert.equal(trace(x, y + 3, z, 0, -1, 0, 10), 3)
  assert(trace(x, 6, z + 4, 0, 0, -1, 8) === 8)
  const m = new Match(true, () => {}, 23)
  dropGun(m, { x, z, y: groundHeight(x, z), primary: 0 }, 9)
  assert.equal(m.loot.at(-1).y, groundHeight(x, z))
})
test('All entrances are reachable and buses, walls, the reservoir and the flyover supports block movement', () => {
  assert(walk(-146, -16, 0, -1, 34).z < -48)
  assert(walk(-41, 59, 0, -1, 19).z < 42)
  // The old north-south slab is now an east-west deck over Market Road.
  assert(walk(towns.market.x + 14, towns.market.z - 9, 0, -1, 28).z < towns.market.z - 32)
  assert(walk(-141, -288, 0, -1, 20).z < -306)
  assert(walk(-235, -207, 0, -1, 24).z < -229)
  for (const [x, z] of [
    [towns.market.x + 7, towns.market.z],
    [-34, 38],
    [-122.65, -47],
    [-235, -239],
    [-141, -320],
  ])
    assert(blocked(x, z, 0.4, groundHeight(x, z)), [x, z].join())
})
test('Loot is reachable and props do not intersect house interiors', () => {
  for (const s of supplies) assert(!blocked(s.x, s.z), JSON.stringify(s))
  for (const p of props)
    for (const h of houses) {
      assert(
        Math.abs(p.x - h.x) >= (p.w + h.w) / 2 || Math.abs(p.z - h.z) >= (p.d + h.d) / 2,
        p.kind + ' by ' + h.x + ',' + h.z,
      )
    }
})
test('Travel keeps the Free Roam inventory and is disabled during a drop, in battle and online', () => {
  const m = new Match(true, () => {}, 38)
  assert.equal(landings.length, 24)
  assert.equal(m.travel(2), false)
  m.action('jump')
  for (let i = 0; i < 180; i++) m.tick(1 / 60)
  m.action('loot')
  const rounds = m.mags.slice(),
    gun = m.me.primary,
    elapsed = m.time
  for (const [i, s] of landings.entries()) {
    assert(m.travel(i), s.name)
    assert.equal(m.me.x, s.x)
    assert.equal(m.me.z, s.z)
    assert.equal(m.me.y, height(s.x, s.z))
    assert(!blocked(m.me.x, m.me.z))
    assert.equal(m.time, elapsed)
    assert.equal(m.me.primary, gun)
    assert.deepEqual(m.mags, rounds)
  }
  assert(!m.travel(landings.length))
  const solo = new Match(false, () => {}, 21)
  solo.descent = false
  assert(!solo.travel(3))
  const arena = new Arena(['One', 'Two'], 'royale', 21)
  const c = new OnlineMatch(
    { me: 0, frame: arena.snapshot(), names: arena.actors.map((a) => a.name), mode: 'royale', humans: 2 },
    () => {},
    () => {},
  )
  assert(!c.travel(7))
})
test('All 50 starters fit the safe area for every drop site across several round seeds', () => {
  for (let i = 0; i < landings.length * 4; i++) {
    const m = new Match(false, () => {}, i, i % landings.length)
    assert.equal(m.actors.length, 50)
    for (const p of m.actors) {
      assert(!blocked(p.x, p.z))
      assert(Math.hypot(p.x, p.z) < m.zone.r)
      assert(p.x !== 0 || p.z !== 0, 'No exhausted spawn searches')
    }
  }
})

test('Coastal routes stay on the mainland between road junctions', () => {
  for (const road of roads)
    for (let i = 1; i < road.length; i++) {
      const [x, z] = road[i - 1],
        [u, v] = road[i]
      for (let j = 0; j <= 40; j++) {
        const k = j / 40
        assert(shore(x + (u - x) * k, z + (v - z) * k) > 0.75, JSON.stringify(road[i]))
      }
    }
})
