import test from 'node:test'
import assert from 'node:assert/strict'
import { climbs, hillStops } from '../dist/roads.js'
import { height, blocked, placeAt } from '../dist/island.js'
import { junction as j, rise } from '../dist/interchange.js'
import { towns } from '../dist/district.js'
import { Match } from '../dist/match.js'
import { carAt, drive, traffic } from '../dist/traffic.js'

test('Hill roads have a graded surface across the usable width and no obstacles in either lane', () => {
  assert.equal(climbs.length, 12)
  const bridge = towns.bridge
  for (const { points } of climbs) {
    for (let i = 1; i < points.length; i++) {
      const p = points[i],
        q = points[i - 1]
      assert(
        Math.abs(height(p.x, p.z) - height(q.x, q.z)) / (p.d - q.d) < 0.28,
        'Steep step on ' + [p.x, p.z],
      )
      for (let t = 0; t < 1; t += 0.25) {
        const lerp = (key) => p[key] * (1 - t) + q[key] * t
        const x = lerp('x'),
          z = lerp('z'),
          nx = lerp('nx'),
          nz = lerp('nz')
        // The aqueduct's pedestrian lane is between the rails at -2.4 and +1.1.
        const walkway = Math.abs(x - bridge.x) < 59 && Math.abs(z - bridge.z) < 6
        const r = walkway ? 1.2 : 3.1,
          centre = z - (walkway ? 0.65 : 0)
        const left = height(x - nx * r, centre - nz * r),
          right = height(x + nx * r, centre + nz * r)
        assert(Math.abs(left - right) < 0.8, 'Excessive cross slope at ' + [x, z])
        for (let k = -4; k <= 4; k++) {
          const a = x + (nx * r * k) / 4,
            b = centre + (nz * r * k) / 4
          if (blocked(a, b, 0.38)) assert.fail('Blocked lane at ' + [a, b])
        }
      }
    }
  }
})

test('All five hill viewpoints are on the surface and reachable only in local exploration', () => {
  const m = new Match(true, () => {}, 157, 5)
  assert.equal(hillStops.length, 5)
  assert.equal(m.travel(0, true), false)
  m.action('jump')
  for (let i = 0; i < 170; i++) m.tick(1 / 60)
  const weapon = m.weapon
  for (const [index, site] of hillStops.entries()) {
    assert(m.travel(index, true))
    assert.equal(placeAt(m.me), site.name)
    assert.equal(m.me.y, height(site.x, site.z))
    assert(!blocked(site.x, site.z))
    assert.equal(m.weapon, weapon)
  }
  m.online = true
  assert(!m.travel(0, true))
  const royale = new Match(false)
  royale.descent = false
  assert(!royale.travel(1, true))
  assert(!royale.traffic)
})

test('Marthandam traffic queues on the deck and passes over a player on the lower road', () => {
  const deck = { x: j.x, y: j.y + rise, z: j.z - 2.7 }
  const cars = traffic()
  assert.equal(cars.length, 10)
  const lead = cars.filter((c) => c.dir > 0 && c.u < 0).at(-1)
  for (let i = 0; i < 360; i++) {
    drive(cars, deck, 1 / 60)
    assert(!carAt(cars, deck))
  }
  assert(lead.u < 0 && lead.speed < 0.15)
  const lower = { ...deck, y: j.y }
  for (let i = 0; i < 180; i++) {
    drive(cars, lower, 1 / 60)
    assert(!carAt(cars, lower))
  }
  assert(lead.u > 0)
})
