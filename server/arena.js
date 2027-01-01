import { CAPACITY, dropGun, makeLoot, stockRoom } from '../dist/arsenal.js'
import { advanceShots } from '../dist/physics.js'
import { Match } from '../dist/match.js'
import { clamp, dist, face, height, landings, openPoint, randomStream, sees, TAU } from '../dist/island.js'

export const MAX_PLAYERS = CAPACITY
export const limitFor = (mode) => (mode === 'coop' ? 6 : MAX_PLAYERS)
const actions = new Set([
  'loot',
  'jump',
  'heal',
  'reload',
  'switch',
  '1',
  '2',
  'aim',
  'fire',
  'crouch',
  'prone',
])
const finite = (x, max) => (Number.isFinite(x) ? clamp(x, -max, max) : 0)
const round = (x) => Math.round(x * 1000) / 1000
export const cleanName = (name) =>
  String(name || '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N} _.-]/gu, '')
    .trim()
    .slice(0, 14) || 'Scout'

// One inventory and camera per player. The storm, actors, health and crates
// belong to this simulation. Clients may submit controls only.
export class Arena {
  constructor(names, mode, seed = Date.now(), landing = null) {
    if (names.length < 2 || names.length > limitFor(mode)) throw new Error('Invalid team size')
    this.coop = mode === 'coop'
    this.royale = mode === 'royale'
    this.seed = seed
    this.large = this.royale || names.length > 6
    this.pace = this.large ? 1 : this.coop ? 1.15 : 1.65
    this.clock = new Match(false, (k, v) => this.event(-1, k, v), seed)
    this.duel = !this.large && !this.coop
    if (this.duel) this.clock.loot = makeLoot(seed, true)
    this.time = 0
    this.warmup = 4
    this.over = false
    this.events = []
    this.inputs = names.map(() => ({}))
    this.queued = names.map(() => [])
    // Keep the first two friends near the same district. Use the rest of
    // the field for other players and bot backfill, without double booking.
    const starts = this.clock.actors.slice()
    ;[starts[1], starts[16]] = [starts[16], starts[1]]
    // Squad spawns use the host's selected landmark. Offsets follow the front
    // of the building, so everyone approaches the same door after joining.
    const meetup = this.coop && Number.isInteger(landing) ? landings[landing] : null
    const group = []
    const meetingPoint = (i) => {
      if (!meetup) return openPoint(-9 + 3.6 * i, 46, 1)
      const { x, z, angle } = meetup
      for (let k = 0; k < 85; k++) {
        const dx = 1.64 * [0, -1, 1, -2, 2][k % 5],
          row = Math.floor(k / 5),
          back = Math.ceil(row / 2) * (row % 2 ? 1.62 : -1.62)
        const p = openPoint(
          x + Math.cos(angle) * dx - Math.sin(angle) * back,
          z + Math.sin(angle) * dx + Math.cos(angle) * back,
          0.68,
          true,
        )
        if (group.some((q) => dist(p, q) < 1.36)) continue
        if (Math.abs(height(p.x, p.z) - height(x, z)) > 1.75) continue
        group.push(p)
        return p
      }
      return openPoint(x, z, 1, true)
    }
    this.players = names.map((name, i) => {
      const m = new Match(true, (k, v) => this.event(i, k, v), seed + i, 0, this.clock.loot)
      const a = (TAU * i) / names.length
      const pos = this.large
        ? { x: starts[i].x, z: starts[i].z }
        : this.coop
          ? meetingPoint(i)
          : openPoint(18 * Math.cos(a), -53 + 18 * Math.sin(a), 1)
      Object.assign(m.me, pos, {
        id: i,
        name: cleanName(name),
        y: height(pos.x, pos.z),
        team: this.coop ? 1 : 0,
        human: true,
      })
      m.angle = m.me.yaw = this.coop ? meetup?.angle || 0 : face(pos, { x: 0, z: this.large ? 0 : -53 })
      m.descent = false
      m.pitch = this.coop ? (meetup?.pitch ?? -0.07) : -0.025

      m.camera(0, true)
      return m
    })
    const random = randomStream(seed ^ 0xb311)
    this.starts = this.players.map(({ me: p, angle }) => {
      const { x, z } = openPoint(
        p.x + 1.65 * Math.sin(angle) + 1.14 * Math.cos(angle),
        p.z - 1.65 * Math.cos(angle) + 1.14 * Math.sin(angle),
      )
      const id = 2 + Math.floor(random() * 3)
      if (Math.abs(height(x, z) - p.y) > 1.75 || dist(p, { x, z }) > 3 || !sees(p, { x, z, y: height(x, z) }))
        return [p.x, p.z, id]
      return [x, z, id]
    })
    stockRoom(this.clock.loot, this.starts)
    this.actors = this.players.map((m) => m.me)
    if (this.royale) {
      for (const bot of starts.slice(names.length))
        this.actors.push(Object.assign(bot, { id: this.actors.length, name: 'Bot ' + bot.name }))
    } else if (this.coop) {
      for (const bot of this.clock.actors.slice(1, 11)) {
        Object.assign(bot, { id: this.actors.length, team: 2, name: 'Bot ' + bot.name })
        this.actors.push(bot)
      }
    } else if (!this.large) {
      this.clock.circles = [
        [0, -53, 72],
        [0, -47, 53],
        [0, -42, 35],
        [1, -42, 21],
        [0, -42, 10],
        [0, -42, 3],
      ].map(([x, z, r]) => ({ x, z, r }))
    }
    this.clock.updateZone()
    for (const m of [this.clock, ...this.players]) {
      m.projectiles = this.clock.projectiles
      m.actors = this.actors
      m.harm = (...args) => this.harm(...args)
    }
    this.clock.me = this.actors[0]
  }
  event(i, key, value) {
    if (key === 'impact') {
      this.events.push(['impact', -1, round(value.x), round(value.y), round(value.z), value.hit])
      return
    }
    if (key === 'fire') {
      const { from, to, struck } = value
      this.events.push(['shot', from.id, round(to.x), round(to.y), round(to.z), !!struck, value.speed])
    } else this.events.push([key, i, value])
  }
  input(i, data) {
    const m = this.players[i]
    if (this.over || !m?.me.alive || !data || typeof data !== 'object') return
    this.inputs[i] = {
      x: finite(data.x, 1),
      z: finite(data.z, 1),
      sprint: !!data.sprint,
      fire: !!data.fire,
      until: this.time + 0.7,
    }
    if (Number.isFinite(data.yaw)) m.angle = finite(data.yaw, TAU)
    if (Number.isFinite(data.pitch)) m.pitch = clamp(data.pitch, -1.12, 0.85)
    m.assist = data.assist !== false
    if (this.time >= this.warmup && actions.has(data.action) && this.queued[i].length < 4)
      this.queued[i].push(data.action)
  }
  harm(p, n, a, storm = false, quit = false) {
    if (!p.alive || this.over) return
    if (!storm && !quit) {
      const absorb = Math.min(p.armor, n * 0.7)
      p.armor -= absorb
      n -= absorb
      if (a?.human) {
        this.players[a.id].hits++
        this.events.push(['hit', a.id, Math.ceil(n)])
      }
      if (p.human) this.events.push(['hurt', p.id, face(p, a) - p.yaw])
      else {
        p.target = a
        p.scan = 0.35
      }
    }
    p.hp = Math.max(0, p.hp - n)
    if (p.hp > 0) return
    p.alive = false
    if (!quit) dropGun(this.clock, p, p.human ? this.players[p.id].mags[0] : undefined)
    if (a) a.kills++
    p.by = quit ? 'disconnect' : a?.name || 'the storm'
    p.rank = 1 + this.actors.filter((x) => x.alive).length
    this.events.push(['down', p.id, a?.id ?? -1, quit])
    const humans = this.players.filter((m) => m.me.alive).length
    this.over = this.coop
      ? !humans || !this.actors.some((x) => x.team === 2 && x.alive)
      : !humans || p.rank <= 2
  }
  leave(i) {
    if (this.players[i]) this.harm(this.players[i].me, 1000, null, false, true)
  }
  step() {
    if (this.over) return
    const dt = 0.05
    this.time = round(this.time + dt)
    for (const p of this.actors) {
      p.fire = Math.max(0, p.fire - dt)
      p.flash = Math.max(0, p.flash - dt)
      p.noise = Math.max(0, p.noise - dt)
    }
    if (this.time < this.warmup) return
    const world = this.clock
    world.time = this.time
    world.groundTime = (this.time - this.warmup) * this.pace
    world.updateZone()
    // Rotate priority for simultaneous inputs and contested loot.
    const n = this.players.length,
      first = Math.round(this.time / dt) % n
    for (let j = 0; j < n && !this.over; j++) {
      const i = (j + first) % n,
        m = this.players[i]
      if (!m.me.alive) continue
      m.time = this.time
      m.groundTime = world.groundTime
      const state = this.inputs[i],
        req = state.until >= this.time ? state : {}
      const queue = this.queued[i].splice(0)
      for (const key of queue) if (key !== 'fire') m.action(key)
      m.control(dt, req)
      m.camera(dt)
      if (req.fire || queue.includes('fire')) m.fire()
    }
    advanceShots(world, dt)
    if (this.coop) world.me = this.actors.find((p) => p.human && p.alive) || world.me
    for (const p of this.actors) {
      if (!p.alive || this.over) continue
      if (dist(p, world.zone) > world.zone.r) this.harm(p, world.zone.damage * dt, null, true)
      if (!p.human && p.alive && !this.over) world.bot(p, dt)
    }
  }
  snapshot() {
    const actors = this.actors.map((p) => {
      const m = p.human ? this.players[p.id] : null
      return [
        round(p.x),
        round(p.y),
        round(p.z),
        round(p.yaw),
        Math.ceil(p.hp),
        Math.ceil(p.armor),
        p.kills,
        round(p.run),
        round(p.walk),
        p.noise > 0 ? 1 : 0,
        m?.gun || 0,
        round(m?.pitch || 0),
        round(m?.reload || 0),
        round(m?.heal || 0),
        round(p.vy),
        round(p.low),
        p.stance,
        !!m?.zoom,
        p.primary,
      ]
    })
    const inventory = this.players.map((m) => [
      m.mags[0],
      m.mags[1],
      m.reserve,
      m.kits,
      m.boost,
      m.zoom,
      m.shots,
      m.hits,
      [...m.found],
    ])
    const z = this.clock.zone
    const zone = { ...z, remaining: z.remaining / this.pace }
    const taken = [],
      changes = []
    this.clock.loot.forEach((s, i) => {
      if (s.taken) taken.push(i)
      // WebSockets deliver every frame in order. Broadcast a weapon exchange
      // once, even late in a match with dozens of looted caches.
      if (s.dirty) {
        changes.push([i, round(s.x), round(s.z), s.gunId, s.mag, round(s.y)])
        s.dirty = false
      }
    })
    const packet = {
      type: 'frame',
      seed: this.seed,
      starts: this.time === 0 ? this.starts : undefined,
      duel: this.duel,
      elapsed: this.clock.groundTime,
      changes,
      t: this.time,
      warmup: this.warmup,
      actors,
      inventory,
      zone,
      taken,
      events: this.events.splice(0),
    }
    if (this.over) {
      const survivors = this.players.some((m) => m.me.alive)
      packet.results = this.players.map(({ me: p }) => {
        const win = this.coop ? survivors : p.alive
        return { win, rank: win ? 1 : p.rank, by: p.by || 'the storm' }
      })
    }
    return packet
  }
}
