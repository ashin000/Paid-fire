import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../dist/match.js'
import { houses, dist, height, blocked, sees, face, shore, openPoint, route } from '../dist/island.js'
import * as T from '../dist/three.js'
import { scenery } from '../dist/scenery.js'
function advance(m, time, input = {}) {
  for (let i = 0; i < time * 30 && !m.result; i++) m.tick(1 / 30, input)
}
const land = (roam = true) => {
  let m = new Match(roam, () => {}, 81)
  m.action('jump')
  advance(m, 2.5)
  return m
}
test('Free Roam allows an indefinite match with one player and no storm', () => {
  const m = land()
  advance(m, 240)
  assert(!m.descent)
  assert.equal(m.alive, 1)
  assert.equal(m.zone, null)
  assert.equal(m.result, null)
})
test('Doors pass sightlines, solid walls block movement and shots', () => {
  const h = houses[0],
    p = (x, z) => ({ x, z, y: height(x, z) })
  assert(!sees(p(h.x - 4, h.z + 7), p(h.x - 4, h.z - 7)))
  assert(sees(p(h.x, h.z + 7), p(h.x, h.z - 7)))
  assert(!blocked(h.x, h.z + 4.5))
  assert(blocked(h.x + 3, h.z + 4.5))
})
test('Firing, reloading, weapon swap and healing', () => {
  const m = land()
  advance(m, 0.5, { fire: true })
  assert(m.mags[0] < 30)
  m.action('reload')
  advance(m, 2)
  assert.equal(m.mags[0], 30)
  assert.equal(m.reserve, 90 - m.shots)
  m.action('switch')
  advance(m, 0.5, { fire: true })
  assert(m.mags[1] < 12)
  m.me.hp = 20
  m.action('heal')
  advance(m, 2.1)
  assert.equal(m.me.hp, 100)
  assert.equal(m.kits, 1)
})
test('A supply can only be collected once and armor absorbs damage', () => {
  const m = land(),
    p = m.me,
    s = m.loot.find((o) => o.kind === 'vest')
  Object.assign(p, { x: s.x, y: s.y, z: s.z })
  advance(m, 0.2)
  assert(s.taken)
  assert.equal(p.armor, 100)
  m.harm(p, 10, { x: 0, z: 0 })
  advance(m, 0.1)
  assert.equal(p.hp, 197)
  assert.equal(p.armor, 93)
})
test('Shrinking rings stay nested and end at a reachable point', () => {
  const m = land(false)
  let r = 425
  for (let i = 0; i < 240; i++) {
    m.groundTime = i
    m.updateZone()
    assert(m.zone.r <= r)
    r = m.zone.r
  }
  assert.equal(r, 0)
  assert(!blocked(m.zone.x, m.zone.z))
})
test('Bots can end an unattended round', () => {
  let m = land(false)
  advance(m, 255)
  assert.equal(m.result.win, false)
  assert(m.result.rank > 1)
  assert.equal(m.alive + 1, m.result.rank)
})
test('A survivor can win a complete seeded match with actual movement and weapon input', () => {
  let wins = 0
  for (let seed = 0; seed < 6 && !wins; seed++) {
    let m = new Match(false, () => {}, seed)
    // Use the same route planner as opponents to walk around buildings.
    // All motion and shots still pass through the normal player controls.
    let path = []
    for (let i = 0; i < 30 * 260 && !m.result; i++) {
      let p = m.me,
        bot = m.actors
          .slice(1)
          .filter((a) => a.alive && dist(p, a) < 110 && sees(p, a))
          .sort((a, b) => dist(p, a) - dist(p, b))[0]
      const moving = !m.descent && dist(p, m.zone) > m.zone.r * 0.6
      if (moving && i % 15 === 0) path = route(p, m.zone)
      while (path.length && dist(p, path[0]) < 0.3) path.shift()
      const heading = face(p, path[0] || m.zone)
      m.angle = bot ? face(p, bot) : heading
      m.pitch = bot ? Math.atan2(bot.y - p.y - 0.18, dist(p, bot)) : -0.1
      if (p.hp < 100 && m.kits) m.action('heal')
      m.tick(1 / 30, {
        fire: !!bot,
        sprint: moving,
        x: moving ? Math.sin(heading - m.angle) : 0,
        z: moving ? Math.cos(heading - m.angle) : 0,
      })
      assert(shore(p.x, p.z) > 0)
    }
    if (m.result?.win) {
      assert.equal(m.alive, 1)
      assert(m.hits > 0)
      wins++
    }
  }
  assert(wins > 0)
})
test('Scene generation returns finite geometry', () => {
  const scene = new T.Scene()
  scenery(scene)
  for (const obj of scene.children) assert(obj.geometry.attributes.position.array.every(Number.isFinite))
})
