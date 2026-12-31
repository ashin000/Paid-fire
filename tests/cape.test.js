import test from 'node:test'
import assert from 'node:assert/strict'
import { CAPACITY, MAX_HP, weapons, MOD, CRITICAL, makeLoot } from '../dist/arsenal.js'
import { height, landings, houses, blocked, shore, dist, inside } from '../dist/island.js'
import { Match } from '../dist/match.js'
import { advanceShots, launch } from '../dist/physics.js'
import { OnlineMatch } from '../dist/online.js'
import { Arena } from '../server/arena.js'
import { Room } from '../server/room.js'

const names = (n) => Array.from({ length: n }, (_, i) => 'Player ' + i)
function place(p, x, z) {
  Object.assign(p, { x, z, y: height(x, z) })
}
function targetRange(id) {
  const m = new Match(false, () => {}, 31)
  m.actors = m.actors.slice(0, 2)
  m.descent = false
  place(m.me, 0, 305)
  place(m.actors[1], 0, 310)
  m.me.primary = id === 1 ? 0 : id
  m.gun = id === 1 ? 1 : 0
  m.mags[m.gun] = m.weapon.capacity
  m.angle = Math.PI
  m.pitch = -0.06
  m.camera(0, true)
  return m
}
test('At 5 m an unarmored, full-health target survives one shot from every gun, even with the maximum bonus', () => {
  assert.equal(MAX_HP, 200)
  for (const [id, w] of weapons.entries()) {
    const m = targetRange(id),
      p = m.actors[1]
    m.fire()
    for (let i = 0; i < 10; i++) advanceShots(m, 0.02)
    assert.equal(m.hits, w.pellets || 1, w.name)
    assert.equal(p.hp, MAX_HP - w.power * (w.pellets || 1), w.name)
    assert.ok(p.alive)
    const max = w.power * (w.pellets || 1) * MOD * CRITICAL
    assert.ok(2 * max < MAX_HP, w.name + ' must take at least three trigger pulls')
  }
})
test('Each weapon respects cooldown, magazine size, ammo conservation and reload time', () => {
  for (const [id, w] of weapons.entries()) {
    const m = targetRange(id)
    m.fire()
    m.fire()
    assert.equal(m.mags[m.gun], w.capacity - 1)
    m.action('reload')
    assert.equal(m.reload, w.reload)
    for (let i = 0; i < Math.ceil(w.reload * 60) + 2; i++) m.control(1 / 60, {})
    assert.equal(m.mags[m.gun], w.capacity)
    assert.equal(m.reserve, id === 1 ? 90 : 89)
  }
})
test('An identical bullet loses power when it travels beyond effective range', () => {
  const hit = (range) => {
    const m = targetRange(2),
      p = m.actors[1]
    m.projectiles.push(launch(m.me, { ...p, y: p.y + 1.1 }, 335, 16, range))
    advanceShots(m, 0.05)
    return MAX_HP - p.hp
  }
  assert.equal(hit(24), 16)
  assert(hit(3) > 0 && hit(3) < 16)
})
test('Both descent speeds at every landing site offer a visible gun and a reversible swap without free ammo', () => {
  for (const fast of [false, true])
    for (let i = 0; i < landings.length; i++) {
      const m = new Match(true, () => {}, 46, i)
      if (fast) m.action('jump')
      for (let j = 0; j < 360 && m.descent; j++) m.tick(1 / 60)
      assert(!m.descent)
      const drop = m.nearby
      assert(drop?.starter, landings[i].name)
      const offered = drop.gunId
      m.mags[0] = 3
      m.action('reload')
      m.action('loot')
      assert.equal(m.reload, 0)
      assert.equal(m.me.primary, offered)
      assert.equal(drop.mag, 3)
      m.action('loot')
      assert.equal(m.me.primary, offered)
      m.mags[0] = 1
      m.time += 0.6
      m.action('loot')
      assert.equal(m.me.primary, 0)
      assert.equal(m.mags[0], 3)
      assert.equal(drop.mag, 1)
      assert.equal(m.reserve, 90)
      assert.equal(m.mags[1], 12)
    }
})
test('The coastal decks reach both islands and all homes contain a weapon', () => {
  assert(houses.length >= 104)
  const all = makeLoot(255)
  for (const h of houses) assert(all.some((s) => s.kind === 'gun' && inside(s.x, s.z) === h))
  for (let z = 335; z <= 395; z += 0.5) assert(!blocked(0, z))
  for (let x = -29; x < 28; x += 0.5) assert(!blocked(x, 395))
  assert(shore(20, 367) < 0)
  assert(blocked(38, 395) && blocked(-38, 395))
  assert(!blocked(185, 216))
  assert(blocked(194, 216))
})
test('Airdrops are outdoors, locked until arrival and randomized by round', () => {
  const m = new Match(true, () => {}, 42)
  m.descent = false
  const drops = m.loot.filter((s) => s.air)
  assert.equal(drops.length, 9)
  assert.notEqual(drops[0].x, makeLoot(365).find((s) => s.air).x)
  for (const s of drops) {
    assert(!inside(s.x, s.z))
    assert(!blocked(s.x, s.z))
    place(m.me, s.x, s.z)
    m.groundTime = s.unlock - 0.1
    assert.notEqual(m.nearby, s)
    m.groundTime = s.unlock
    assert.equal(m.nearby, s)
    assert.equal(m.nearby.gunId, 5)
  }
})
test('A 50-human room sends every slot its own inventory, verifies swaps and stops at capacity', () => {
  const room = new Room()
  const sockets = names(51).map(() => ({
    send(msg) {
      this.last = JSON.parse(msg)
    },
    close() {},
  }))
  const peers = sockets.slice(0, CAPACITY)
  try {
    sockets.forEach((ws, i) =>
      room.join(ws, { name: 'Scout ' + i, mode: 'royale', code: 'ABC248', create: i === 0 }),
    )
    assert.match(sockets[50].last.message, /full/)
    room.message(peers[0], JSON.stringify({ type: 'start' }))
    assert.equal(room.game.actors.length, CAPACITY)
    assert(room.game.actors.every((p) => p.human))
    const clients = peers.map((ws, i) => {
      assert.equal(ws.last.me, i)
      const client = new OnlineMatch(
        ws.last,
        () => {},
        (data) => room.message(ws, JSON.stringify(data)),
      )
      assert.equal(client.me.name, 'Scout ' + i)
      assert.equal(client.alive, CAPACITY)
      assert.equal(client.me.hp, MAX_HP)
      assert.equal(client.actors[49].id, 49)
      return client
    })
    for (let tick = 0; tick < 80; tick++) room.step()
    for (const [i, ws] of peers.entries()) {
      const c = clients[i]
      c.frame(ws.last)
      assert(c.nearby, 'missing spawn gun for ' + i)
      c.action('loot')
    }
    for (let i = 0; i < 2; i++) room.step()
    for (const [i, ws] of peers.entries()) {
      const c = clients[i]
      c.frame(ws.last)
      assert(c.me.primary >= 2)
      assert.equal(c.me.primary, room.game.players[i].me.primary)
      assert.equal(c.mags[0], c.weapon.capacity)
      assert(c.found.has(c.me.primary))
      assert.equal(c.nearby.gunId, 0)
      c.tick(0.05, { z: 1, fire: true })
    }
    for (let i = 0; i < 12; i++) room.step()
    assert(room.game.players.every((m) => m.shots > 0))
    for (const ws of peers.slice(1)) room.disconnect(ws)
    assert(room.game.over)
    assert.equal(room.game.snapshot().results[0].win, true)
  } finally {
    for (const ws of peers) room.disconnect(ws)
  }
})
test('Two friends and 48 bots cannot win by simply waiting for one friend to die', () => {
  const a = new Arena(names(2), 'royale', 21)
  assert.equal(a.actors.length, 50)
  assert.equal(a.actors.filter((p) => !p.human).length, 48)
  assert(a.actors.every((p) => !blocked(p.x, p.z) && dist(p, a.clock.zone) < a.clock.zone.r))
  const c = new OnlineMatch(
    { me: 0, mode: 'royale', names: a.actors.map((p) => p.name), frame: a.snapshot(), humans: 2 },
    () => {},
    () => {},
  )
  a.harm(a.actors[1], MAX_HP, a.actors[0])
  assert(!a.over)
  c.frame(a.snapshot())
  assert.equal(c.loot.at(-1).gunId, 0)
  assert.equal(c.alive, 49)
  for (const bot of a.actors.filter((p) => !p.human)) a.harm(bot, MAX_HP, a.actors[0])
  c.frame(a.snapshot())
  assert.equal(c.alive, 1)
  assert(c.result.win)
})
