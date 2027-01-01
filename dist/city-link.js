import { Drive, commuters, locate, movingTraffic, clamp } from './corridor.js'
import { cityLoot, decodeActor, distTo } from './streets.js'

const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
function between(p, q, f, keepFacing = false) {
  const out = { ...q }
  if (!p || distTo(p, q) > 9) return out
  for (const key of ['x', 's', 'y']) out[key] = p[key] + (q[key] - p[key]) * f
  if (!keepFacing) out.yaw = p.yaw + angle(p.yaw, q.yaw) * f
  return out
}
// A local driver advances between snapshots. Only unacknowledged controls
// are replayed, with a small correction over the next few rendered frames.
export class CityLink {
  constructor(start, send) {
    this.names = start.names
    this.round = start.round
    this.me = start.me
    this.send = send
    this.battle = start.mode === 'clash'
    this.drive = new Drive('upper', this.battle ? [] : commuters())
    this.drive.battle = this.battle
    this.drive.others = []
    this.drive.loot = this.battle ? cityLoot() : []
    this.seq = 0
    this.age = 1
    this.queue = []
    this.controls = {}
    this.frame(start.frame)
  }
  input(action, site) {
    if (this.result) return
    const seq = ++this.seq
    this.send({ type: 'input', round: this.round, seq, ...this.controls, action, site })
    this.age = 0
  }
  frame(data) {
    if (data.round !== this.round || this.result || data.t <= this.time) return
    this.time = data.t
    const d = this.drive
    if (data.traffic)
      data.traffic.forEach(([phase, speed], i) => {
        const c = d.traffic[i]
        c.speed = speed / 10
        c.phase = phase / 10
        locate(c, c.phase)
      })
    d.warm = data.warm
    d.zone = data.zone
    for (const i of data.taken) d.loot[i].taken = true
    let alive = 0
    for (let i = 0; i < data.players.length; i++) {
      const a = decodeActor(data.players[i])
      a.name = this.names[i]
      a.index = i
      if (a.hp > 0) alive++
      if (i !== this.me) {
        const prev = d.others[i]
        if (!prev || !!prev.car !== !!a.car || distTo(prev.player, a.player) > 9) {
          a.render = { ...a.player }
          a.flash = 0
        } else {
          a.render = prev.render
          a.flash = prev.shots !== a.shots ? 0.15 : prev.flash
        }
        d.others[i] = a
        continue
      }
      const old = d.self,
        p = d.player
      const fresh =
        !old ||
        !!old.car !== !!a.car ||
        a.id !== d.id ||
        distTo(p, a.player) > 8 ||
        (old.hp > 0 && !a.hp) ||
        a.distance + 2 < old.distance
      if (old && a.hits > old.hits) d.hit = 0.18
      if (old && a.hp < old.hp) d.hurt = 0.25
      if (old && a.shots > old.shots) d.flash = 0.12
      d.self = a
      d.player = { ...a.player }
      d.car = a.car && { ...a.car }
      d.id = a.id
      d.speed = a.speed
      d.distance = a.distance
      d.stride = a.stride
      d.exit = a.exit ? { index: a.exit } : null
      d.block = a.block
      d.wait = a.block ? 0.35 : 0
      d.time = data.t
      if (fresh) {
        this.queue = []
        this.controls = {}
        this.facing = a.player.yaw
        this.tilt = a.pitch
        d.orbit = 0
        d.camera = 0
        d.pitch = a.pitch
        d.changed = true
      } else if (!data.warm && a.hp) {
        this.queue = this.queue.filter((e) => e.seq > a.sequence)
        for (const e of this.queue) d.tick(e.dt, e.input, true)
        d.player = between(p, d.player, 0.48, !!d.car)
      }
    }
    d.alive = alive
    if (data.results) this.result = data.results
  }
  tick(dt, controls) {
    const d = this.drive
    this.controls = controls
    this.age += dt
    if (this.age >= 0.05 || controls.fire !== this.fired) {
      this.input()
      this.fired = controls.fire
    }
    for (const a of d.others) {
      if (!a) continue
      a.render = between(a.render, a.player, 1 - Math.exp(-dt * 16))
      a.flash = Math.max(0, a.flash - dt)
    }
    const n = Math.ceil(dt / 0.017)
    const obstacles = d.traffic.length
      ? [d.player, ...d.others.filter((a) => a?.hp).map((a) => a.player)]
      : []
    for (let i = 0; i < n; i++) {
      if (d.traffic.length) movingTraffic(d, dt / n, obstacles)
      if (d.warm || !d.self.hp) continue
      d.tick(dt / n, controls, true)
      this.queue.push({ seq: this.seq, dt: dt / n, input: controls })
    }
    if (this.queue.length > 24) this.queue.splice(0, this.queue.length - 24)
    for (const f of ['flash', 'hit', 'hurt']) d[f] = clamp((d[f] || 0) - dt, 0, 1)
  }
}
