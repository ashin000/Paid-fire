import test from 'node:test'
import assert from 'node:assert/strict'
import {
  length,
  market,
  point,
  spans,
  piers,
  upper,
  shortDeck,
  deck,
  routeStops,
  floorAt,
  Drive,
  fork,
  branchPiers,
  crossStreets,
  parked,
} from '../dist/corridor.js'
import { architecture } from '../dist/architecture.js'
import { Batch } from '../dist/scenery.js'
import { civicSites, houses, blocked } from '../dist/island.js'

test('Marthandam centreline has 2,808 one-metre steps, smooth ramps and steel support stations', () => {
  assert.equal(length, 2808)
  assert.equal(spans.length, 109)
  assert.equal(
    spans.reduce((s, n) => s + n),
    length,
  )
  assert.equal(piers.length, 108)
  assert.equal(Math.min(...spans), 20)
  assert.equal(Math.max(...spans), 50)
  for (let i = 1; i <= length; i++) {
    const a = point(0, 0, i - 1),
      b = point(0, 0, i)
    assert(Math.abs(Math.hypot(a[0] - b[0], a[2] - b[2]) - 1) < 1e-8)
    assert(Math.abs(upper(i) - upper(i - 1)) < 0.075)
  }
  for (const s of [0, length]) assert.equal(upper(s), 0)
  assert.equal(upper(market), deck)
  assert(shortDeck(-1200) > 7)
  assert.equal(shortDeck(-1030), 0)
  for (const p of piers.filter((p) => upper(p.s) > 3.5)) {
    assert.equal(floorAt(p.s, 0), null)
    assert.equal(floorAt(p.s, 0, true, upper(p.s)).y, upper(p.s))
    assert.equal(floorAt(p.s, -9).y, 0)
  }
  for (const x of branchPiers) assert.equal(floorAt(market - 2.6, x), null)
})
test('Every stop has a valid start and the junctions have clear turning space on the lower road', () => {
  const d = new Drive()
  assert.equal(new Set(routeStops.map((t) => t.id)).size, 24)
  for (const t of routeStops) {
    d.visit(t.id)
    assert(Number.isFinite(d.player.y), t.id)
    assert.equal(d.speed, 0)
  }
  for (const s of crossStreets.filter((s) => s > 0 && s < 2808)) {
    for (let x = -110; x <= 110; x += 0.5) assert.equal(floorAt(s, x)?.y, 0, 'crossing ' + [x, s])
  }
  for (const [x, s] of parked) assert.equal(floorAt(s, x), null)
})
test('With traffic running, both roads reach the river and the guided fork reaches the bus stand', () => {
  for (const id of ['upper', 'lower', 'fork']) {
    const d = new Drive(id)
    let highest = 0
    for (let i = 0; i < 60 * 320; i++) {
      const before = d.player.y
      d.tick(1 / 60, { gas: 1 })
      assert(Math.abs(d.player.y - before) < 0.06)
      highest = Math.max(highest, d.player.y)
      if (id === 'fork' ? d.player.x < -385 : d.player.s > 3221) break
    }
    assert.equal(highest, id === 'lower' ? 0 : deck)
    assert.equal(d.player.y, 0)
    assert(id === 'fork' ? d.player.x < -385 : d.player.s > 3221, id)
  }
})
test('Both branches have a continuous path from the lower road up to the deck', () => {
  for (const k of [-1, 1]) {
    let f = { top: false, y: 0 }
    for (let x = -223; x <= -4; x += 0.125) {
      const { gap, width, shift } = fork(x)
      f = floorAt(market + shift + k * (gap + width / 2), x, f.top, f.y)
      assert(f, 'branch ' + [k, x])
    }
    assert.equal(f.y, deck)
  }
  const d = new Drive('fork')
  d.tick(1 / 60, { gas: 1, steer: 1 })
  assert.equal(d.exit, null)
})
test('District models replace compact housing with open ground floors and bilingual signs', () => {
  const signs = []
  for (const site of [...civicSites, { id: 'sxcce' }, { id: 'church' }]) {
    const b = new Batch()
    architecture(b, signs, site.id, 0, 0, 0)
    assert(b.v.length > 400 && b.v.every(Number.isFinite), site.id)
    if (site.x === undefined) continue
    assert(!houses.some((h) => h.x === site.x && h.z === site.z))
    assert(!blocked(site.x, site.z), site.id)
    const wall = site.world(site.width / 2 - 0.15, 0)
    assert(blocked(wall.x, wall.z), site.id)
  }
  assert(signs.some((s) => s.en.includes('NMCC')))
  assert(signs.every((s) => s.ta && s.en))
})
test('Traffic includes buses, autos, bikes and people and yields to a stationary car', () => {
  const d = new Drive('lower')
  const modes = new Set(d.traffic.map((c) => c.kind))
  for (const kind of ['bus', 'auto', 'bike', 'ped']) assert(modes.has(kind))
  const car = d.traffic.find((c) => c.level === 'service' && c.dir === 1)
  d.player.s = car.s + 37
  for (let i = 0; i < 900; i++) d.tick(1 / 60)
  assert(car.s < d.player.s - 6 && car.speed < 0.15)
})
