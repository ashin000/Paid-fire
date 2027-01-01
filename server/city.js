import { Drive, commuters, movingTraffic, market, clamp, routeStops, floorAt } from '../dist/corridor.js'
import { encodeActor, cityLoot, closeDrop, distTo, clearShot, inSights } from '../dist/streets.js'
import { weapons, MAX_HP, MAX_ARMOR, CAPACITY } from '../dist/arsenal.js'

const signed = (n, max = 1) => (Number.isFinite(n) ? clamp(n, -max, max) : 0)
const state = (name, drive) => ({
  name,
  drive,
  input: {},
  hp: MAX_HP,
  armor: 0,
  gun: 0,
  ammo: weapons[0].capacity,
  shots: 0,
  hits: 0,
  kills: 0,
  loading: 0,
  cool: 0,
  sequence: 0,
  expires: 0,
  seatAt: 0,
  visitAt: 0,
})
const actionSet = new Set(['seat', 'pickup', 'reload', 'visit'])
function parkAt(a, x, s, yaw) {
  const d = a.drive,
    foot = floorAt(s, x)
  d.player = { ...foot, s, x, yaw }
  d.id = 'main'
  d.car = { ...foot, s, x: x - 1.9, yaw }
  d.exit = null
}
export class CityRound {
  constructor(names, mode, round) {
    if (names.length < 2 || names.length > CAPACITY) throw Error('Invalid city party')
    this.round = round
    this.battle = mode === 'clash'
    this.time = 0
    this.steps = 0
    this.over = false
    this.traffic = this.battle ? [] : commuters()
    this.actors = names.map((name, i) => {
      const a = state(name, new Drive('upper', this.traffic))
      if (this.battle) {
        // Pairs start facing one another on the same level with a car to their left.
        const dir = i % 2 ? -1 : 1
        parkAt(a, -8.3, market - dir * (23 + Math.floor(i / 2) * 52), dir > 0 ? 0 : Math.PI)
      } else a.drive.player.s -= i * 6.8
      return a
    })
    this.loot = this.battle ? cityLoot() : []
    this.taken = []
    this.warmup = this.battle ? 7 : 0
    this.initialRadius = Math.min(1500, Math.max(115, Math.ceil(this.actors.length / 2) * 52 + 90))
    this.radius = this.initialRadius
  }
  input(i, msg) {
    const a = this.actors[i]
    if (!a?.hp) return
    const seq = msg.seq
    if (!Number.isSafeInteger(seq) || seq <= a.sequence || seq > 1e9) return
    a.sequence = seq
    const yaw = Number.isFinite(msg.yaw)
      ? Math.atan2(Math.sin(msg.yaw), Math.cos(msg.yaw))
      : a.drive.player.yaw
    a.input = {
      gas: signed(msg.gas),
      steer: signed(msg.steer),
      brake: !!msg.brake,
      yaw,
      pitch: signed(msg.pitch, 0.85),
      sprint: !!msg.sprint,
      fire: !!msg.fire,
      aim: !!msg.aim,
    }
    a.expires = this.time + 0.48
    if (actionSet.has(msg.action) && !a.pending) a.pending = { action: msg.action, site: msg.site }
  }
  act(a) {
    if (!a.pending) return
    const { action, site } = a.pending,
      d = a.drive
    a.pending = null
    if (
      action === 'visit' &&
      !this.battle &&
      a.visitAt <= this.time &&
      routeStops.some((t) => t.id === site)
    ) {
      d.visit(site)
      a.input = {}
      a.visitAt = this.time + 0.35
      const origin = d.player
      // Separate drivers arriving at the same stop, without putting cars on a different floor.
      for (let n = 0; n < this.actors.length * 2; n++) {
        const s = origin.s - 6.4 * n * Math.cos(origin.yaw),
          x = origin.x - 6.4 * n * Math.sin(origin.yaw)
        const f = floorAt(s, x, origin.top, origin.y)
        if (
          !f ||
          f.top !== origin.top ||
          this.actors.some(
            (peer) =>
              peer !== a && peer.hp > 0 && distTo({ x, s, y: f.y }, peer.drive.car || peer.drive.player) < 5,
          )
        )
          continue
        d.player = { ...origin, ...f, x, s }
        if (n) d.exit = null
        break
      }
    }
    if (action === 'seat' && a.seatAt <= this.time) {
      if (d.switchSeat()) {
        a.seatAt = this.time + 0.25
        a.input = {}
        a.loading = 0
      }
    }
    if (!this.battle || !d.car) return
    if (action === 'reload' && a.loading === 0 && a.ammo < weapons[a.gun].capacity)
      a.loading = weapons[a.gun].reload
    if (action !== 'pickup') return
    const o = closeDrop(d.player, this.loot)
    if (!o) return
    if (o.kind === 'kit') {
      if (a.hp === MAX_HP) return
      a.hp = Math.min(MAX_HP, a.hp + 65)
    } else if (o.kind === 'vest') {
      if (a.armor === MAX_ARMOR) return
      a.armor = Math.min(MAX_ARMOR, a.armor + 60)
    } else {
      a.gun = o.gun
      a.ammo = weapons[a.gun].capacity
      a.loading = 0
    }
    o.taken = true
    this.taken.push(o.index)
  }
  fight(a) {
    const d = a.drive
    if (!a.hp || !d.car) return
    const w = weapons[a.gun]
    a.cool = Math.max(0, a.cool - 0.05)
    if (a.loading > 0) {
      a.loading = Math.max(0, a.loading - 0.05)
      if (a.loading === 0) a.ammo = w.capacity
      return
    }
    if (!a.input.fire || a.cool > 1e-6) return
    if (!a.ammo) {
      a.loading = w.reload
      return
    }
    a.cool = w.rate
    a.shots++
    a.ammo--
    let target = null,
      best = w.range
    for (const b of this.actors) {
      if (a === b || !b.hp) continue
      const p = d.player,
        q = b.drive.player,
        gap = distTo(p, q)
      if (gap > best || !inSights(p, q, d.pitch, a.input.aim)) continue
      if (
        !clearShot(
          p,
          q,
          this.actors.map((c) => (c === b || !c.hp ? null : c.drive.car || c.drive.player)),
        )
      )
        continue
      target = b
      best = gap
    }
    if (!target) return
    a.hits++
    const raw = w.power * (w.pellets || 1)
    const damage = target.drive.car ? raw : Math.ceil(raw * 0.6)
    const absorbed = Math.min(target.armor, Math.round(damage * 0.65))
    target.armor -= absorbed
    target.hp = Math.max(0, target.hp - damage + absorbed)
    if (!target.hp) a.kills++
  }
  step() {
    if (this.over) return
    this.steps++
    this.time = this.steps / 20
    if (this.time >= this.warmup) {
      const active = this.actors.filter((a) => a.hp)
      for (const a of active) {
        if (this.time > a.expires) {
          a.input = {}
          a.pending = null
        }
        this.act(a)
      }
      const traffic = this.traffic
      const obstacles = traffic.length
        ? active.flatMap(({ drive: d }) => (d.car ? [d.player, d.car] : [d.player]))
        : []
      for (let k = 0; k < 3; k++) {
        if (traffic.length) movingTraffic(this, 1 / 60, obstacles)
        for (const a of active) a.drive.tick(1 / 60, a.input, true)
      }
      if (this.battle) {
        const t = this.time - this.warmup
        const initial = this.initialRadius
        this.radius = Math.max(0, initial * (1 - Math.max(t - 25, 0) / Math.min(265, 85 + initial * 0.15)))
        for (const a of active) {
          if (this.steps % 10 === 0) {
            const p = a.drive.player
            if (Math.hypot(p.x + 8.3, p.s - market) > this.radius || !this.radius)
              a.hp = Math.max(0, a.hp - (this.radius === 0 ? 22 : 6))
          }
          this.fight(a)
        }
      }
    }
    const alive = this.actors.filter((a) => a.hp > 0)
    // No rematch timer or unattended loop once only one friend remains.
    if (alive.length < 2) {
      this.over = true
      this.winner = alive[0]?.name || ''
    }
  }
  leave(i) {
    const a = this.actors[i]
    if (a) a.hp = 0
  }
  snapshot() {
    return {
      type: 'street',
      round: this.round,
      t: this.time,
      warm: Math.max(0, this.warmup - this.time),
      players: this.actors.map(encodeActor),
      taken: this.taken,
      zone: Math.round(this.radius),
      // Vehicles and pedestrians are simulated once for the entire room. Compact
      // corrections every second keep all device clocks on the same street.
      traffic:
        this.steps % 20 === 0
          ? this.traffic.map((o) => [Math.round(o.phase * 10), Math.round(o.speed * 10)])
          : undefined,
      results: this.over ? { winner: this.winner } : undefined,
    }
  }
}
