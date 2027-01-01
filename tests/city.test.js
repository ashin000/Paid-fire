import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Drive, piers, upper, market } from '../dist/corridor.js'
import { CityLink } from '../dist/city-link.js'
import { clearShot, closeDrop, distTo, decodeActor } from '../dist/streets.js'
import { MAX_HP, weapons } from '../dist/arsenal.js'
import { CityRound } from '../server/city.js'
import { Room } from '../server/room.js'

const players = ['Host', 'Guest']
const battle = () => new CityRound(players, 'clash', 3)
const advance = (game, steps) => {
  for (let i = 0; i < steps; i++) game.step()
}

test('Stop before walking, leave the car parked and return on the same floor', () => {
  const d = new Drive('upper', [])
  d.player = { x: -2.5, s: 1200, y: upper(1200), yaw: 0, top: true }
  d.speed = 3
  assert.equal(d.switchSeat(), false)
  d.speed = 0
  const parked = { ...d.player }
  assert.equal(d.switchSeat(), true)
  assert(d.player.top)
  for (let i = 0; i < 60; i++) d.tick(1 / 60, { gas: 1, sprint: true })
  assert(distTo(d.player, parked) > 7)
  assert.deepEqual(d.car, parked)
  assert.equal(d.switchSeat(), false)
  for (let i = 0; i < 60; i++) d.tick(1 / 60, { gas: -1, sprint: true })
  assert.equal(d.switchSeat(), true)
  assert.deepEqual(d.player, parked)
  assert.equal(d.car, null)
})

test('50 drivers share traffic and receive bounded, acknowledged positions', () => {
  const names = Array.from({ length: 50 }, (_, i) => 'Scout' + i)
  const g = new CityRound(names, 'drive', 1)
  assert.throws(() => new CityRound([...names, 'Extra'], 'drive', 1))
  const start = g.snapshot()
  for (let step = 1; step <= 20; step++) {
    g.actors.forEach((a, i) => {
      assert.equal(a.drive.traffic, g.traffic)
      g.input(i, { seq: step, gas: 400, x: -9000, s: 1e9, hp: -2 })
      g.input(i, { seq: step, gas: -1 })
    })
    g.step()
  }
  const end = JSON.parse(JSON.stringify(g.snapshot()))
  assert.notDeepEqual(end.traffic, start.traffic)
  assert.equal(end.players.length, 50)
  end.players.forEach((row, i) => {
    const a = decodeActor(row),
      b = decodeActor(start.players[i])
    assert.equal(a.sequence, 20)
    assert.equal(a.hp, MAX_HP)
    assert(a.player.s > b.player.s && a.player.s - b.player.s < 15)
    assert.equal(a.player.x, b.player.x)
  })
  advance(g, 11)
  assert.equal(g.actors[0].input.gas, undefined)
})

test('Visiting the same destination avoids stacking drivers and resets a walk', () => {
  const g = new CityRound(players, 'drive', 1)
  g.input(0, { seq: 1, action: 'seat' })
  g.step()
  assert(g.actors[0].drive.car)
  for (let i = 0; i < 2; i++) g.input(i, { seq: 2, action: 'visit', site: 'clock' })
  g.step()
  const [a, b] = g.actors.map((a) => a.drive)
  assert.equal(a.id, 'clock')
  assert.equal(a.car, null)
  assert.equal(b.id, 'clock')
  assert(distTo(a.player, b.player) > 6)
})

test('City Battle honours the countdown, rejects travel and keeps shots on the server', () => {
  const g = battle(),
    [a, b] = g.actors
  const origin = { ...a.drive.player }
  g.input(0, { seq: 1, fire: true, action: 'visit', site: 'clock', gas: 1 })
  advance(g, 139)
  assert.deepEqual(a.drive.player, origin)
  assert.equal(a.shots, 0)
  g.input(0, { seq: 2, fire: true, yaw: 0, pitch: 0, action: 'visit', site: 'clock', damage: 1000 })
  g.step()
  assert.deepEqual(a.drive.player, origin)
  assert.equal(a.hits, 1)
  assert.equal(b.hp, MAX_HP - weapons[0].power)
  assert(b.hp > 0)
  assert.equal(a.ammo, weapons[0].capacity - 1)
  g.input(0, { seq: 3, action: 'reload' })
  advance(g, 35)
  assert.equal(a.ammo, weapons[0].capacity)
  assert(!g.over)
})

test('A deck, a steel pier and a parked vehicle each block a shot', () => {
  const p = { x: -2.5, s: 1265, y: upper(1265) }
  assert(!clearShot(p, { ...p, y: 0, s: 1280 }))
  const s = piers.find((p) => p.s > 1000).s
  assert(!clearShot({ x: -6, s, y: 0 }, { x: 6, s, y: 0 }))
  const a = { x: -8.3, s: market - 23, y: 0 },
    b = { ...a, s: market + 23 }
  assert(clearShot(a, b))
  assert(!clearShot(a, b, [{ ...a, s: market, yaw: 0 }]))
})

test('Two simultaneous pickups give one player the weapon, with no cross-floor grabs', () => {
  const g = battle()
  advance(g, 141)
  const drop = g.loot.find((o) => o.kind === 'gun' && o.y === 0 && o.s === market)
  assert(drop)
  assert.equal(closeDrop({ ...drop, y: 8.2 }, [drop]), undefined)
  g.actors.forEach(({ drive }, i) => {
    drive.player = { x: drop.x, y: drop.y, s: drop.s, top: false, yaw: 0 }
    g.input(i, { seq: 1, action: 'pickup' })
  })
  g.step()
  assert.deepEqual(g.taken, [drop.index])
  assert.equal(g.actors[0].gun, drop.gun)
  assert.equal(g.actors[1].gun, 0)
  assert.equal(closeDrop(drop, g.loot), undefined)
})

test('A predicted client accepts the server result and ignores old snapshots', () => {
  const g = battle(),
    frame = g.snapshot()
  const link = new CityLink({ names: players, me: 0, round: g.round, frame, mode: 'clash' }, (msg) =>
    g.input(0, msg),
  )
  for (let i = 0; i < 220 && !g.over; i++) {
    link.tick(0.05, { fire: true, yaw: 0, pitch: 0 })
    g.step()
    if (i % 2 || g.over) link.frame(g.snapshot())
  }
  assert.equal(link.result?.winner, 'Host')
  assert.equal(link.drive.alive, 1)
  assert.equal(link.drive.self.hits, Math.ceil(MAX_HP / weapons[0].power))
  assert.equal(link.drive.self.kills, 1)
  link.frame(frame)
  assert.equal(link.drive.others[1].hp, 0)
})

test('The ring shrinks to finish idle rounds even without firing', () => {
  const g = battle(),
    initial = g.radius
  advance(g, 800)
  assert(g.radius < initial)
  advance(g, 3000)
  assert(g.over)
  assert.equal(g.actors.filter((a) => a.hp).length, 0)
})

test('District rooms reject previous clients and stop sending after the last disconnect', () => {
  const r = new Room()
  const peer = () => ({
    data: [],
    send(message) {
      this.data.push(JSON.parse(message))
    },
    close() {
      this.closed = true
    },
  })
  const a = peer(),
    b = peer(),
    old = peer()
  try {
    r.join(a, { code: 'ABC234', name: 'Host', create: true, mode: 'versus' })
    r.join(old, { name: 'Legacy', protocol: 8 })
    assert(old.closed)
    assert.match(old.data.at(-1).message, /Update/)
    r.join(b, { name: 'Guest' })
    r.message(b, '{"type":"start"}')
    assert.equal(r.game, null)
    r.message(a, '{"type":"start"}')
    assert(r.game.duel)
    assert.equal(a.data.at(-1).frame.type, 'frame')
    r.disconnect(a)
    for (let i = 0; i < 140 && r.game; i++) r.step()
    assert.equal(r.game, null)
    assert.equal(b.data.at(-2).results[1].win, true)
    assert.deepEqual(b.data.at(-1).names, ['Guest'])
  } finally {
    for (const ws of [...r.members.keys()]) r.disconnect(ws)
  }
  assert.equal(r.members.size, 0)
})
