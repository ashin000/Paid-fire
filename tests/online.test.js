import test from 'node:test'
import assert from 'node:assert/strict'
import { Arena, cleanName } from '../server/arena.js'
import { Room } from '../server/room.js'
import { OnlineMatch, roomCode } from '../dist/online.js'
import { Effects } from '../dist/effects.js'
import { Scene } from '../dist/three.js'

test('Both devices get the same combat, individual inventory, and opposing results', () => {
  const arena = new Arena(['Host', 'Guest'], 'versus', 45)
  const frame = arena.snapshot()
  const clients = [0, 1].map(
    (me) =>
      new OnlineMatch(
        { me, frame, round: 1, humans: 2, mode: 'versus', names: ['Host', 'Guest'] },
        () => {},
        () => {},
      ),
  )
  assert.equal(clients[1].me.name, 'Guest')
  assert.equal(clients[0].actors[1].x, clients[1].me.x)
  for (let tick = 0; tick < 125 && !arena.over; tick++) {
    arena.input(0, { fire: true, pitch: -0.02 })
    arena.step()
    const packet = JSON.parse(JSON.stringify(arena.snapshot()))
    for (const client of clients) {
      client.frame(packet)
      client.tick(0.05)
    }
  }
  assert.equal(clients[0].result.win, true)
  assert.equal(clients[1].result.by, 'Host')
  assert.equal(clients[0].me.kills, 1)
  assert.equal(clients[1].me.hp, 0)
  assert.equal(clients[0].hits, 10)
  assert.equal(clients[1].mags[0], 30)
})
test('A guest cannot start or forge hits, stale inputs are ignored, and host migration works', () => {
  const room = new Room()
  const socket = () => ({
    send(s) {
      this.last = JSON.parse(s)
    },
    close() {},
  })
  const a = socket(),
    b = socket(),
    c = socket()
  const opts = { code: 'FA328K', name: 'Scout' }
  try {
    room.join(a, { ...opts, create: true })
    room.join(b, opts)
    room.join(c, opts)
    assert.equal(b.last.names[1], 'Scout 2')
    room.message(b, '{"type":"start"}')
    assert.equal(room.game, null)
    room.disconnect(a)
    assert.equal(b.last.me, 0)
    room.message(b, '{"type":"start"}')
    room.message(c, JSON.stringify({ type: 'input', round: 0, action: 'fire', fire: true }))
    assert.deepEqual(room.game.inputs[1], {})
    room.message(
      c,
      JSON.stringify({
        type: 'input',
        round: 1,
        hp: 900,
        kills: 200,
        x: 100000000,
        gun: 999,
        action: 'damage',
      }),
    )
    assert.equal(room.game.inputs[1].x, 1)
    assert.equal(room.game.players[1].me.hp, 200)
    assert.equal(room.game.players[1].me.kills, 0)
    room.disconnect(c)
    room.step()
    assert.equal(room.game, null)
    assert.deepEqual(b.last.names, ['Scout 2'])
  } finally {
    for (const peer of [a, b, c]) room.disconnect(peer)
  }
})
test('Co-op uses ten bots, shared supplies and a single squad outcome', () => {
  const a = new Arena(['Kai', 'Cat', 'Mo', 'Lee', 'Ali', 'Sam'], 'coop')
  assert.equal(a.actors.length, 16)
  assert.equal(a.players[0].loot, a.players[5].loot)
  const player = a.players[1],
    friend = a.players[2].me
  const bots = a.actors.filter((x) => x.team === 2)
  assert.equal(bots.length, 10)
  a.players[0].me.armor = 75
  a.harm(a.players[0].me, 10, bots[2])
  assert.equal(a.players[0].me.hp, 197)
  assert.equal(friend.team, player.me.team)
  for (const bot of bots) a.harm(bot, 200, player.me)
  assert(a.snapshot().results.every((r) => r.win))
})
test('Bad codes, expired rooms, late joins and a fifty-first player are rejected', () => {
  assert.equal(roomCode('https://example.org/?room=abc234'), 'ABC234')
  assert.equal(roomCode('AB-I097'), '')
  assert.equal(cleanName('<Scout>'), 'Scout')
  const room = new Room()
  const seats = Array.from({ length: 51 }, () => ({
    send(d) {
      this.data = JSON.parse(d)
    },
    close() {},
  }))
  const options = { code: 'ABC234', name: 'Joe' }
  room.join(seats[50], options)
  assert.equal(seats[50].data.type, 'error')
  seats.forEach((s, i) => room.join(s, { ...options, create: i === 0 }))
  assert.match(seats[50].data.message, /full/)
  room.message(seats[0], '{"type":"start"}')
  room.join(seats[50], options)
  assert.match(seats[50].data.message, /progress/)
  seats.forEach((s) => room.disconnect(s))
})
test('Shot particles use bounded geometry and camera recoil returns to rest', () => {
  const scene = new Scene(),
    fx = new Effects(scene)
  const pos = { x: 0, y: 4, z: 0, yaw: 0, id: 0 }
  for (let i = 0; i < 100; i++) fx.impact(pos, true)
  fx.shot(pos, pos)
  fx.update(0.02)
  assert(fx.recoil > 0)
  assert.equal(scene.children.length, 84)
  for (let i = 0; i < 100; i++) fx.update(0.02)
  assert(Math.abs(fx.recoil) < 0.0001)
  assert(scene.children.every((m) => !m.visible))
})
