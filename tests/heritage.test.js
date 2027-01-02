import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/three.js'
import { blocked, civicSites, groundHeight, landings } from '../dist/island.js'
import { renderRoom } from '../dist/facades.js'
import { Batch } from '../dist/scenery.js'
import { Match } from '../dist/match.js'
import { junction, piers, rise } from '../dist/interchange.js'
import { market } from '../dist/marthandam.js'
import { courtyards, inCourtyard } from '../dist/plazas.js'
import { serviceEnd, lane, localTraffic, updateService, atVehicle } from '../dist/service.js'

test('All twelve landmark front doors remain clear in the rendered mesh and collision model', () => {
  assert.equal(civicSites.length, 12)
  for (const o of civicSites) {
    const batch = new Batch()
    renderRoom(batch, [], o)
    assert(batch.kinds.includes(13), o.name)
    if (o.id === 'sxcce') assert(batch.kinds.includes(12))
    const mesh = batch.mesh()
    const ray = new T.Raycaster()
    for (const u of [-0.52, 0, 0.52]) {
      const start = o.world(u, o.depth / 2 + 1.11)
      const dir = new T.Vector3(-o.s, 0, -o.c)
      for (const h of [0.53, 1.22, 1.84]) {
        ray.set(new T.Vector3(start.x, o.y + h, start.z), dir)
        ray.far = 2.27
        assert.equal(ray.intersectObject(mesh).length, 0, o.name + ' entry at ' + u + ' height ' + h)
      }
      for (let j = 0; j <= 12; j++) {
        const x = start.x + dir.x * j * 0.18,
          z = start.z + dir.z * j * 0.18
        assert(!blocked(x, z, 0.38, groundHeight(x, z)), o.name)
      }
    }
  }
})

test('Paved approaches avoid planting grass in the middle of the entrance', () => {
  for (const { o, w, from, length } of courtyards) {
    for (const u of [-0.47 * w, 0, 0.47 * w]) {
      for (const t of [0.05, 0.5, 0.95]) {
        const p = o.world(u, from + t * length)
        assert(inCourtyard(p.x, p.z), o.name)
      }
    }
  }
  assert(!inCourtyard(0, 0))
})

test('All flyover piers have a numbered plate facing each of the four approaches', () => {
  const b = new Batch(),
    labels = new Map()
  market({
    b,
    p: (...v) => v,
    box: (...a) => b.box(...a),
    quad: (...a) => b.quad(...a),
    pole: () => {},
    sign: (x, y, z, w, h, ta, en, bg, angle = 0) => {
      if (!en.startsWith('P–')) return
      if (!labels.has(en)) labels.set(en, new Set())
      labels.get(en).add(angle)
    },
  })
  assert.equal(labels.size, piers.length)
  for (const angles of labels.values()) assert.equal(angles.size, 4)
  assert(b.v.every(Number.isFinite))
})

test('Both lower lanes clear the parked vehicles, bus, piers and ramp ends', () => {
  for (const dir of [-1, 1]) {
    for (let j = -serviceEnd * 10; j <= serviceEnd * 10; j++) {
      const u = j / 10
      const angle = Math.atan2(lane(u + 0.9, dir) - lane(u - 0.9, dir), 1.8)
      for (const offset of [-3.1, -1.55, 0, 1.55, 3.1]) {
        const x = junction.x + u + offset * Math.cos(angle)
        const z = junction.z + lane(u, dir) + offset * Math.sin(angle)
        assert(!blocked(x, z, 1.18, junction.y + 0.11), 'Service lane at ' + u + ' direction ' + dir)
      }
    }
  }
})

test('Local buses and motorcycles queue below the flyover and ignore a player on the deck', () => {
  for (const dir of [-1, 1]) {
    const stream = localTraffic()
    const p = { x: junction.x, z: junction.z + lane(0, dir), y: junction.y }
    for (let t = 0; t < 2100; t++) {
      updateService(stream, p, 1 / 60)
      assert(!atVehicle(stream, p))
    }
    const waiting = stream.filter((c) => c.dir === dir)
    assert(waiting.every((c) => c.speed < 0.02))
    p.y += rise
    for (let t = 0; t < 240; t++) updateService(stream, p, 1 / 60)
    assert(waiting.every((c) => c.speed > 1))
  }
  assert(!new Match(false, () => {}, 117, 5).service)
  const m = new Match(true, () => {}, 117, 5)
  assert.deepEqual(new Set(m.service.map((c) => c.kind)), new Set(['auto', 'bike', 'bus']))
  m.descent = false
  for (let i = 0; i < landings.length; i++) {
    assert(m.travel(i))
    assert(!atVehicle(m.service, m.me))
  }
})
