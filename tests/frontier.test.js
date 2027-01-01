import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../dist/match.js'
import { weapons } from '../dist/arsenal.js'
import { eyeHeight } from '../dist/pose.js'
import { blocked, houses, landings, streetCover, trace } from '../dist/island.js'

function landed(site = 6, events = () => {}) {
  const m = new Match(true, events, 1247, site)
  m.action('aim')
  assert(!m.zoom)
  m.action('jump')
  for (let i = 0; i < 170; i++) m.tick(1 / 60)
  assert(m.active)
  return m
}

test('Optics change focal length and turn speed, stay centred in each stance and fire down the sight', () => {
  let shot
  const m = landed(6, (key, meta) => {
    if (key === 'fire') shot = meta
  })
  assert.deepEqual(
    weapons.map((w) => w.optic),
    [2, 1.5, 1.5, 1.5, 4, 2],
  )
  for (const [id, w] of weapons.entries()) {
    m.me.primary = id === 1 ? 0 : id
    m.gun = id === 1 ? 1 : 0
    m.action('aim')
    const before = m.angle
    m.aim(0.04, -0.021)
    assert(Math.abs(m.angle - before - (0.04 * 0.88) / w.optic) < 1e-7)
    for (const stance of [0, 1, 2]) {
      m.me.low = m.me.stance = stance
      m.camera(0, true)
      const c = m.cam
      const gain = Math.tan((55.5 * Math.PI) / 360) / Math.tan((c.fov * Math.PI) / 360)
      assert(Math.abs(gain - w.optic) < 1e-6)
      assert.equal(c.range, 0)
      assert.equal(c.x, m.me.x)
      assert.equal(c.y, m.me.y + eyeHeight(m.me))
      assert.equal(c.z, m.me.z)
      assert.equal(c.yaw, m.angle)
      assert.equal(c.pitch, m.pitch)
    }
    shot = null
    m.me.fire = 0
    m.fire()
    assert(shot && !shot.struck)
    const { x, y, z } = m.cam
    const { to } = shot
    assert(Math.abs(Math.atan2(to.x - x, z - to.z) - m.angle) < 1e-6)
    assert(Math.abs(Math.atan2(to.y - y, Math.hypot(to.x - x, to.z - z)) - m.pitch) < 1e-6)
    m.action('aim')
    m.camera(0, true)
    assert(!m.zoom && m.cam.range > 0)
  }
})

test('Switching, swapping loot, healing and reloading exit scope and cannot open one mid-action', () => {
  for (const key of ['switch', 'loot', 'heal', 'reload']) {
    const m = landed()
    if (key === 'loot') assert(m.nearby)
    m.me.hp = 120
    m.kits = 1
    m.mags[0]--
    m.action('aim')
    assert(m.zoom)
    m.action(key)
    assert.equal(m.zoom, false, key)
    if (key === 'heal' || key === 'reload') {
      m.action('aim')
      assert.equal(m.zoom, false)
    }
  }
})

test('All landing routes stay open and new street cover blocks movement and shots', () => {
  assert.deepEqual([...new Set(houses.map((h) => h.style))].sort(), ['lodge', 'shop', 'terrace', 'tiled'])
  assert.equal(landings.length, 24)
  for (let i = 0; i < landings.length; i++) {
    const { me } = landed(i)
    assert(!blocked(me.x, me.z, 0.43, me.y), landings[i].name)
  }
  for (const { x, y, z, w } of streetCover) {
    assert(blocked(x, z, 0.43, y))
    assert(trace(x - w / 2 - 1, y + 1, z, 1, 0, 0, 3) <= 1.1)
  }
})
