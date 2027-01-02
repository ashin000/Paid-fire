import test from 'node:test'
import assert from 'node:assert/strict'
import { junction as j, span, spur, rise, bend, forkEdges, axis, flyoverFloor } from '../dist/interchange.js'
import { landings, placeAt, blocked, height, groundHeight, trace } from '../dist/island.js'
import { move } from '../dist/physics.js'
import { roads, stops, trunk } from '../dist/roads.js'

// Drive the same actor integrator as the online room, including ramp friction and momentum.
function walk(path, lower = false) {
  const [x, z] = path[0]
  const p = { x, z, y: lower ? groundHeight(x, z) : height(x, z), vx: 0, vy: 0, vz: 0 }
  for (const [tx, tz] of path.slice(1)) {
    for (let i = 0; ; i++) {
      const u = tx - p.x,
        v = tz - p.z,
        d = Math.hypot(u, v)
      if (d < 0.33) break
      assert(i < 450, 'Stuck en route to ' + [tx, tz] + ' at ' + [p.x, p.y, p.z])
      move(p, (5 * u) / d, (5 * v) / d, 1 / 20)
      assert(Math.abs(p.stepY) < 0.45, 'Discontinuous floor at ' + [p.x, p.y, p.z])
      if (lower) assert.equal(p.y, j.y)
    }
  }
  return p
}
const site = (x, z) => [j.x + x, j.z + z]
test('The highway visits all 12 signed stops in order from Marthandam to the Cape', () => {
  assert.deepEqual(
    stops.map((s) => s.name),
    [
      'Marthandam',
      'Swamiyarmadam',
      'Azhagiyamandapam',
      'Thuckalay',
      'Villukuri',
      'Chunkankadai',
      'Parvathipuram',
      'Vadasery Bus Stand',
      'Nagercoil',
      'Suchindram',
      'Kottaram',
      'Kanniyakumari',
    ],
  )
  let i = -1
  for (const { x, z } of stops) {
    const next = trunk.findIndex(([u, v]) => u === x && v === z)
    assert(next > i)
    i = next
  }
  const p = walk(trunk)
  assert(p.z > 350)
})
test('All road centre lines stay open to a player with clearance', () => {
  for (const street of roads)
    for (let i = 1; i < street.length; i++) {
      const [a, b] = street[i - 1],
        [c, d] = street[i]
      const n = Math.ceil(Math.hypot(c - a, d - b) / 0.3)
      for (let k = 0; k <= n; k++) {
        const x = a + ((c - a) * k) / n,
          z = b + ((d - b) * k) / n
        assert(!blocked(x, z, 0.42), 'Blocked road at ' + [x, z])
      }
    }
})
test('Both traffic arms connect Market Road to both ends of the flyover in either direction', () => {
  for (const side of [-1, 1]) {
    const path = [site(0, spur + 2), site(axis(42), 42), site(axis(34) + side * 2, 34)]
    for (let v = 30; v >= 6; v -= 2) {
      const [a, b] = forkEdges(v, side)
      path.push(site((a + b) / 2, v))
    }
    path.push(site(side * 18, 3), site(side * 23, 0))
    for (let u = 26; u <= span + 2; u += 2) path.push(site(side * u, bend(side * u)))
    const deck = walk(path.slice(0, 10))
    assert.equal(deck.y, j.y + rise)
    for (const course of [path, [...path].reverse()]) assert(walk(course).y < j.y + 0.25)
  }
})
test('Street, triangular opening, guard rails and raised deck have distinct collision heights', () => {
  const { x, y, z } = j
  assert.equal(height(x, z, y), y)
  assert.equal(height(x, z, y + rise), y + rise)
  assert.equal(flyoverFloor(x, z + 10), null)
  assert(blocked(x, z + 5, 0.38, y + rise))
  assert(!blocked(x, z + 5, 0.38, y))
  assert(Math.abs(trace(x, y + 10, z, 0, -1, 0, 15) - (10 - rise)) < 0.02)
  assert(trace(x, y + 10, z + 10, 0, -1, 0, 15) > 9.5)
  walk([site(-24, 2), site(24, 2)], true)
})

test('The HUD identifies every landing even at the edges of a long landmark', () => {
  for (const site of landings)
    assert.equal(placeAt(site), site.name === 'Mathoor Walkway' ? 'Mathoor Thotti Palam' : site.name)
  for (const stop of stops)
    assert.equal(placeAt(stop), stop.name === 'Kanniyakumari' ? 'Cape Comorin' : stop.name)
})
