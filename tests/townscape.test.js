import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blocked, height, dist, rooms, houses, groundHeight, landings } from '../dist/island.js'
import { makeLoot, nearbyGun } from '../dist/arsenal.js'
import { foyerHeight } from '../dist/quarters.js'
import { atParv, busStops, west, east } from '../dist/parv.js'
import { move } from '../dist/physics.js'
import { Arena } from '../server/arena.js'
import { Batch } from '../dist/scenery.js'
import { renderRoom } from '../dist/facades.js'

test('All public interiors have an open aisle and loot, without overlapping buildings', () => {
  const loot = makeLoot(6)
  assert.equal(rooms.length, 40)
  for (const o of rooms) {
    for (let v = o.depth / 2 + 0.45; v >= -0.12; v -= 0.18) {
      const { x, z } = o.world(0, v)
      assert(!blocked(x, z, 0.38, groundHeight(x, z)), o.name + ' doorway at ' + v)
    }
    assert(
      loot.some((s) => s.kind === 'gun' && dist(o, s) < 2.1 && !s.level),
      o.name,
    )
    for (const b of [...rooms, ...houses]) {
      if (o === b) continue
      assert(
        Math.abs(o.x - b.x) >= (o.w + b.w) * 0.5 || Math.abs(o.z - b.z) >= (o.d + b.d) * 0.5,
        o.name + ' vs ' + (b.name || b.x),
      )
    }
  }
})

test('Landmark geometry and direction boards use finite coordinates', () => {
  const signs = []
  for (const o of rooms) {
    const b = new Batch()
    renderRoom(b, signs, o)
    assert(b.v.length > 0 && b.v.every(Number.isFinite), o.name)
  }
  for (const s of signs) assert(s.position.every(Number.isFinite))
  for (const word of ['MANIMEDAI', 'CSI DISTRICT CHURCH', 'ST. XAVIER', 'THUCKALAY'])
    assert(
      signs.some((s) => s.en.includes(word)),
      word,
    )
})

test('Enter Manimedai, climb and return without taking loot through the gallery floor', () => {
  const loot = makeLoot(6)
  const p = { x: -19, z: 99, y: height(-19, 99), vx: 0, vz: 0, vy: 0, alive: true }
  const gun = () => nearbyGun({ active: true, me: p, loot, groundTime: 1 })
  function walk(x, z) {
    for (let i = 0; i < 190; i++) {
      const u = x - p.x,
        v = z - p.z,
        d = Math.hypot(u, v)
      if (d < 0.04) break
      move(p, (u / Math.max(d, 0.42)) * 3, (v / Math.max(d, 0.42)) * 3, 1 / 60)
    }
    assert(dist(p, { x, z }) < 0.06, 'cannot reach ' + x + ', ' + z)
  }
  const base = p.y
  walk(-19, 95.53)
  assert.equal(gun()?.kind, 'gun')
  assert(!gun().level)
  walk(-16.74, 95.53)
  walk(-16.74, 90.37)
  walk(-20.7, 90.37)
  walk(-20.7, 95)
  assert.equal(gun()?.level, foyerHeight)
  assert(Math.abs(p.y - base - foyerHeight) < 0.1)
  walk(-20.7, 90.37)
  walk(-16.74, 90.37)
  walk(-16.74, 95.53)
  walk(-19, 95.53)
  walk(-19, 99)
  assert(Math.abs(p.y - base) < 0.06)
})

test('Parvathipuram has opposing shelters, continuous ramps and a separate lower road', () => {
  assert.equal(busStops.length, 2)
  assert(busStops[0].r * busStops[1].r < 0)
  for (const k of [-1, 1]) {
    let h
    for (let i = (k > 0 ? west : -east) * 10 - 10; i <= (k > 0 ? east : -west) * 10 + 10; i++) {
      const { x, z } = atParv(i * 0.1 * k, 1.65 * k)
      const y = height(x, z, h)
      if (h != null) assert(Math.abs(y - h) < 0.1)
      assert(!blocked(x, z, 0.38, y), 'deck ' + i)
      if (!i) {
        const low = groundHeight(x, z)
        assert.equal(height(x, z, low), low)
        assert(y - low > 4 && !blocked(x, z, 0.38, low))
      }
      h = y
    }
  }
  for (const s of busStops) {
    const { x, z } = atParv(s.l, s.r - Math.sign(s.r) * 0.74)
    assert(!blocked(x, z, 0.38, groundHeight(x, z)), s.en)
  }
})

test('A six-person co-op team can spawn together at each of the 24 landing sites', () => {
  assert.equal(landings.length, 24)
  for (const [index, site] of landings.entries()) {
    const a = new Arena(['A', 'B', 'C', 'D', 'E', 'F'], 'coop', 55, index)
    const team = a.players.map((m) => m.me)
    for (const p of team) {
      assert(!blocked(p.x, p.z, 0.38, p.y) && dist(p, site) < 16, site.name)
      assert(
        team.every((q) => q === p || dist(p, q) > 1),
        site.name + ' spawn separation',
      )
    }
  }
})
test('Walk from outside through all four entrances of each island house', () => {
  for (const o of houses)
    for (const [u, v] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = o.x + u * (o.w / 2 + 1.38),
        z = o.z + v * (o.d / 2 + 1.38)
      const p = { x, z, y: height(x, z), vx: 0, vz: 0, vy: 0 }
      const path = 'From ' + x + ', ' + z + ' to house ' + o.x + ', ' + o.z
      assert(!blocked(x, z, 0.38, p.y), path)
      for (let i = 0; i < 240 && dist(p, o) > 0.46; i++) move(p, -u * 3, -v * 3, 1 / 60)
      assert(dist(p, o) < 0.52, path)
    }
})
