import test from 'node:test'
import assert from 'node:assert/strict'
import { height, houses, openPoint } from '../dist/island.js'
import { move, GRAVITY, JUMP_SPEED, launch, advanceShots } from '../dist/physics.js'
import { conditions } from '../dist/weather.js'
import { Ranger, solveJoint } from '../dist/ranger.js'
import { Group, Vector3 } from '../dist/three.js'
const actor = (x, z) => ({ x, z, y: height(x, z), alive: true, vx: 0, vy: 0, vz: 0 })
const near = (a, b, epsilon = 0.0001) => assert(Math.abs(a - b) < epsilon, `${a} differs from ${b}`)
test('Ballistic jump reaches the same height and lands at 20, 60 and 120 Hz', () => {
  const { x, z } = openPoint(-9, 46, 1)
  for (const hz of [20, 60, 120]) {
    const p = actor(x, z),
      floor = p.y
    p.vy = JUMP_SPEED
    let max = 0
    for (let i = 0; i < hz; i++) {
      move(p, 0, 0, 1 / hz)
      max = Math.max(max, p.y - floor)
      assert(p.y >= floor)
    }
    near(max, 1.05, 0.004)
    assert.equal(p.y, floor)
    assert.equal(p.vy, 0)
  }
})
test('Momentum and braking depend on ground contact', () => {
  const { x, z } = openPoint(-9, 46, 1)
  const p = actor(x, z),
    air = actor(x, z)
  air.y += 1
  move(p, 5, 0, 0.05)
  move(air, 5, 0, 0.05)
  assert(p.vx > air.vx && p.vx < 5 && air.vx > 0)
  const end = p.x
  move(p, 0, 0, 0.05)
  assert(p.x > end)
  near(p.vx, 0)
})
function shot(offset, speed = 445) {
  const h = houses[0]
  const source = actor(h.x + offset, h.z + 7),
    target = actor(h.x + offset, h.z - 7)
  const b = launch(source, { ...target, y: target.y + 1.35 }, speed, 30)
  const world = {
    actors: [source, target],
    projectiles: [b],
    events: (name, data) => {
      world.impact = data
    },
    harm: (p, amount, from) => {
      assert.equal(p, target)
      assert.equal(from, source)
      world.damage = amount
    },
  }
  return { b, source, target, world }
}
test('A projectile takes time to reach the target and loses speed and height', () => {
  const { b, world } = shot(0, 235)
  const { y, vy, vz } = b
  const dt = 1 / 60
  advanceShots(world, dt)
  assert.equal(world.damage, undefined)
  near(b.y, y + vy * dt - (GRAVITY * dt ** 2) / 2)
  assert(Math.abs(b.vz) < Math.abs(vz))
  for (let i = 0; i < 5; i++) advanceShots(world, dt)
  assert.equal(world.damage, 30)
  assert(world.impact.hit)
  assert.equal(world.projectiles.length, 0)
})
test('At 20 Hz a single segment crosses an open door but stops at a solid wall', () => {
  for (const offset of [-4, 0]) {
    const { world, target } = shot(offset)
    advanceShots(world, 0.05)
    assert.equal(world.impact.hit, offset === 0)
    assert.equal(world.damage, offset === 0 ? 30 : undefined)
    assert(world.impact.z > target.z)
    assert.equal(world.projectiles.length, 0)
  }
})
test('A player moving off the trajectory before impact avoids the shot', () => {
  const { target, world } = shot(0, 235)
  advanceShots(world, 0.025)
  target.x += 1
  advanceShots(world, 0.04)
  assert.equal(world.damage, undefined)
})
test('The weather cycle leaves surfaces wet after rain, and a manual choice stays fixed', () => {
  assert.equal(conditions(0).rain, 0)
  assert.equal(conditions(50).dusk, 1)
  assert.equal(conditions(95).rain, 1)
  assert(conditions(136).wet > 0 && conditions(136).rain === 0)
  assert.equal(conditions(151).wet, 0)
  assert.equal(conditions(95, 'clear').rain, 0)
  assert.equal(conditions(15, 'rain').rain, 1)
  assert.equal(conditions(95, 'sunset').dusk, 1)
})
test('Knees preserve segment lengths and bend toward the pole on a slope', () => {
  const hip = new Vector3(0, 0.91, 0),
    ankle = new Vector3(0.09, 0.18, 0.08)
  const knee = solveJoint(hip, ankle, new Vector3(0, 0, -1), 0.433, 0.426)
  near(knee.distanceTo(hip), 0.433)
  near(knee.distanceTo(ankle), 0.426)
  assert(knee.z < 0)
})
test('A sprint crossing the flight path during an online tick registers at the time of contact', () => {
  const { world, target } = shot(0, 445)
  target.x += 0.47
  target.stepX = 0.5
  advanceShots(world, 0.05)
  assert(world.impact.hit)
  assert.equal(world.damage, 30)
})
test('Detailed character keeps finite transforms through drop, landing, running, aiming and reload', () => {
  const root = new Group()
  const rig = new Ranger(root)
  const model = { ...actor(-8, 52), yaw: 0, walk: 0, run: 0, flash: 0 }
  const game = { time: 0, gun: 0, pitch: -0.12, zoom: 0, heal: 0, reload: 0, descent: true }
  for (let i = 0; i < 70; i++) {
    game.time = i / 30
    game.descent = i < 8
    game.zoom = i > 24 ? 1 : 0
    game.gun = i > 42 ? 1 : 0
    game.reload = i > 42 ? 1 - (i - 42) / 30 : 0
    model.run = i < 8 ? 0 : 1
    model.walk = i * 0.28
    model.flash = i === 29 ? 0.075 : 0
    model.z -= 0.1 * model.run
    model.y = height(model.x, model.z) + (game.descent ? 2 : 0)
    rig.update(model, game, 1 / 30)
    root.updateMatrixWorld(true)
    assert.equal(rig.gun.grip.visible, !game.descent)
    root.traverse((obj) => assert(obj.matrixWorld.elements.every(Number.isFinite)))
  }
})
