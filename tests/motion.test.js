import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../dist/match.js'
import { Arena } from '../server/arena.js'
import { OnlineMatch } from '../dist/online.js'
import { bodyHeight, eyeHeight, muzzleHeight, pace } from '../dist/pose.js'
import { advanceShots, launch } from '../dist/physics.js'
import { height, houses } from '../dist/island.js'
import { Ranger, sampleStride } from '../dist/ranger.js'
import { Group } from '../dist/three.js'

const advance = (m, seconds, ctrl = {}) => {
  for (let i = 0; i < seconds * 60; i++) m.tick(1 / 60, ctrl)
}
const land = () => {
  const m = new Match(true, () => {}, 21)
  m.action('jump')
  advance(m, 3)
  assert(!m.descent)
  return m
}

test('Standing, crouch and prone share continuous aiming and movement heights', () => {
  const m = land(),
    p = m.me
  const eye0 = m.cam.y - p.y
  m.action('crouch')
  advance(m, 0.08)
  assert(p.low > 0 && p.low < 1)
  advance(m, 0.55)
  const eye1 = m.cam.y - p.y,
    pace1 = pace(p, false, false, true)
  assert.equal(p.low, 1)
  assert(eye1 < eye0)
  m.action('prone')
  advance(m, 0.66)
  assert.equal(p.low, 2)
  assert(m.cam.y - p.y < eye1)
  assert(pace(p, false, false, true) < pace1)
  assert(eyeHeight(p) < bodyHeight(p))
  assert(muzzleHeight(p) < eyeHeight(p))
  m.action('jump')
  advance(m, 0.65)
  assert.equal(p.low, 0)
  assert.equal(p.y, height(p.x, p.z))
  m.action('jump')
  advance(m, 0.2)
  m.action('prone')
  assert.equal(p.stance, 0)
  assert(p.vy > 0)
})
test('Prone is real cover against a standing-height shot, and low rounds hit', () => {
  const h = houses[0]
  for (const [low, high, hit] of [
    [0, 1.4, true],
    [1, 1.62, false],
    [2, 1.4, false],
    [2, 0.31, true],
  ]) {
    const actor = (z) => ({ x: h.x, z, y: height(h.x, z), yaw: 0, alive: true })
    const victim = actor(h.z),
      source = actor(h.z + 2.5)
    victim.low = low
    source.low = low
    const b = launch(source, { ...victim, y: victim.y + high }, 220, 24)
    b.y = victim.y + high
    b.vy = 0
    const world = {
      actors: [victim, source],
      projectiles: [b],
      harm: (p) => {
        world.victim = p
      },
      events: () => {},
    }
    advanceShots(world, 0.019)
    assert.equal(!!world.victim, hit)
  }
})
test('Crouch, prone, stand and weapon aim match on two clients without trusting a client pose', () => {
  const names = ['Host', 'Guest'],
    a = new Arena(names, 'versus', 18)
  for (let i = 0; i < 86; i++) a.step()
  const initial = a.snapshot()
  const clients = names.map(
    (_, me) =>
      new OnlineMatch(
        { round: 1, names, humans: 2, frame: initial, mode: 'versus', me },
        () => {},
        () => {},
      ),
  )
  for (const [command, value] of [
    ['prone', 2],
    ['crouch', 1],
    ['crouch', 0],
    ['aim', 0],
  ]) {
    a.input(1, { action: command, low: 100, stance: 5 })
    for (let j = 0; j < 15; j++) {
      a.step()
      const packet = a.snapshot()
      for (const c of clients) {
        c.frame(packet)
        c.tick(0.05)
      }
    }
    for (const c of clients) {
      assert.equal(c.slots[1].stance, value)
      assert(Math.abs(c.slots[1].low - value) < 0.01)
      assert.equal(c.slots[0].stance, 0)
      if (command === 'aim') assert.equal(c.slots[1].aimed, true)
    }
  }
})
test('Stride loops without a pose pop and sprint has a higher recovery', () => {
  for (const g of [0, 0.45, 1]) {
    let before = sampleStride(0.999999, g),
      after = sampleStride(0.000001, g)
    assert(before.every((v, i) => Math.abs(after[i] - v) < 0.0001))
  }
  assert(sampleStride(0.47, 1)[1] > sampleStride(0.47, 0)[1] + 0.25)
})
test('Rig tracks the body when switching weapons, strafing, landing, crawling and aiming', () => {
  const m = land(),
    rig = new Ranger(new Group())
  for (let i = 0; i < 270; i++) {
    const action = { 8: 'switch', 36: 'jump', 111: 'crouch', 146: 'prone', 199: 'aim', 226: 'prone' }[i]
    if (action) m.action(action)
    m.tick(1 / 60, { x: i < 91 ? 1 : 0, z: i >= 91 ? 1 : 0, sprint: i < 75 })
    rig.update(m.me, m, 1 / 60)
    rig.root.updateMatrixWorld(true)
    assert.equal(rig.gun.long.visible, !m.gun)
    rig.root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)))
  }
})
