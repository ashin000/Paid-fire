import { cityMode } from './streets.js'
import { CityLink } from './city-link.js'
import { arm, makeLoot, stockRoom } from './arsenal.js'
import { pace } from './pose.js'
import { move } from './physics.js'
import { Match } from './match.js'
import { TAU, clamp, diff, dist, mix, sees, height } from './island.js'
export const ORIGIN = 'https://last-shore.ashinravindran4.workers.dev'
export function roomCode(input) {
  let text = (input || '').trim()
  if (text.includes('?')) text = new URLSearchParams(text.split('?')[1]).get('room') || ''
  text = text.toUpperCase().replace(/[ -]/g, '')
  return /^[A-HJ-NP-Z2-9]{6}$/.test(text) ? text : ''
}

// Network slots stay stable across all clients. The renderer expects the
// local character at index zero, so translate slots only at the boundary.
export class OnlineMatch extends Match {
  constructor(setup, events, send) {
    super(false, events, setup.frame.seed)
    Object.assign(this, {
      online: true,
      royale: setup.mode === 'royale',
      round: setup.round,
      send,
      descent: false,
      coop: setup.mode === 'coop',
      slot: setup.me,
      age: 0,
      sinceSend: 1,
      ping: 0,
    })
    const order = [this.slot, ...setup.names.map((_, i) => i).filter((i) => i !== this.slot)]
    this.actors.length = order.length
    this.slots = []
    this.actors.forEach((p, id) => {
      const i = order[id]
      Object.assign(p, {
        slot: i,
        name: setup.names[i],
        ally: this.coop && i < setup.humans && id !== 0,
        human: i < setup.humans,
      })
      this.slots[i] = p
    })
    if (setup.frame.duel) this.loot = makeLoot(setup.frame.seed, true)
    stockRoom(this.loot, setup.frame.starts || [])
    this.frame(setup.frame, true)
    this.camera(0, true)
  }
  transmit(ctrl = {}, action) {
    if (this.result || !this.me.alive) return
    this.sinceSend = 0
    this.send({
      type: 'input',
      round: this.round,
      ...ctrl,
      yaw: this.angle % TAU,
      pitch: this.pitch,
      assist: this.assist,
      action,
    })
  }
  action(action) {
    if (!this.countdown) this.transmit(this.controlState, action)
  }
  fire() {
    this.action('fire')
  }
  stop() {
    this.controlState = {}
    this.transmit()
  }
  frame(packet, initial = false) {
    this.time = packet.t
    this.groundTime = packet.elapsed
    this.age = 0
    this.countdown = Math.max(0, Math.ceil(packet.warmup - packet.t))
    this.zone = packet.zone
    this.alive = 0
    packet.actors.forEach((row, i) => {
      const [
        x,
        y,
        z,
        yaw,
        hp,
        armor,
        kills,
        run,
        walk,
        noise,
        gun,
        pitch,
        reload,
        heal,
        vy,
        low = 0,
        stance = 0,
        aimed = false,
        primary = 0,
      ] = row
      const p = this.slots[i]
      p.pose = { x, y, z, yaw, pitch, run, walk, low }
      if (initial || dist(p, p.pose) > 3.4) Object.assign(p, p.pose)
      Object.assign(p, { primary, hp, armor, kills, noise, gun, reload, heal, stance, aimed, alive: hp > 0 })
      if (p.alive) this.alive++
      if (p === this.me) {
        if (initial) {
          this.angle = yaw
          this.pitch = pitch
        }
        p.vy = vy || 0
        Object.assign(this, { gun, reload, heal })
      }
    })
    const [a, b, reserve, kits, boost, zoom, shots, hits, found] = packet.inventory[this.slot]
    Object.assign(this, { mags: [a, b], reserve, kits, boost, zoom, shots, hits })
    this.found = new Set(found)
    for (const [i, x, z, id, mag, y] of packet.changes) {
      if (!this.loot[i]) this.loot[i] = { x, z, y: y ?? height(x, z), taken: false }
      const s = this.loot[i]
      if (s.gunId !== id || s.mag !== mag || s.air) Object.assign(s, arm(id, mag), { air: false })
    }
    for (const i of packet.taken) this.loot[i].taken = true
    for (const [key, i, value, y, z, struck, speed] of packet.events) {
      const p = this.slots[i]
      if (key === 'impact') this.events('impact', { x: value, y, z, hit: struck })
      else if (key === 'shot') {
        p.flash = 0.077
        this.events('fire', { from: p, to: { x: value, y, z }, struck, speed })
      } else if (key === 'down') this.events('elimination', { p, attacker: this.slots[value], left: y })
      else if (i === this.slot) this.events(key, value)
    }
    this.out = dist(this.me, this.zone) > this.zone.r
    if (packet.results) this.result = packet.results[this.slot]
  }
  tick(dt, ctrl = {}) {
    this.time += dt
    this.sinceSend += dt
    this.age += dt
    this.controlState = ctrl
    const moving = !!(ctrl.x || ctrl.z || ctrl.fire)
    if (this.sinceSend >= (moving || this.moving ? 0.05 : 0.18)) {
      this.transmit(ctrl)
      this.moving = moving
    }
    const me = this.me
    if (me.alive && !this.countdown && this.age < 0.32) {
      const x = ctrl.x || 0,
        z = ctrl.z || 0,
        s = Math.sin(this.angle),
        c = Math.cos(this.angle)
      const d = pace(me, this.heal, this.zoom, ctrl.sprint) / Math.max(1, Math.hypot(x, z))
      move(me, (x * c + z * s) * d, (x * s - z * c) * d, dt)
    }
    for (const p of this.actors) {
      p.flash = Math.max(0, p.flash - dt)
      const target = p.pose,
        t = 1 - Math.exp(-dt * (p === me && (ctrl.x || ctrl.z) ? 5 : 19))
      for (const k of ['x', 'y', 'z', 'walk', 'run', 'pitch', 'low'])
        p[k] = mix(p[k], target[k], k === 'y' ? 1 - Math.exp(-dt * 23) : t)
      p.yaw = p === me ? this.angle : p.yaw + diff(target.yaw, p.yaw) * t
      if (p !== me) p.visible = p.alive && dist(me, p) < 80 && sees(me, p)
    }
    if (!me.alive) {
      const follow = this.actors.find((p) => p.alive && p.ally) || this.actors.find((p) => p.alive)
      if (follow) {
        this.watching = follow.name
        this.angle = follow.yaw
        this.pitch = -0.14
        this.zoom = false
        this.me = follow
        this.camera(dt)
        this.me = me
        return
      }
    }
    this.camera(dt)
  }
}

export class Friends {
  constructor(ui) {
    this.ui = ui
    this.link = roomCode(new URLSearchParams(window.location?.search || '').get('room'))
  }
  send(data) {
    if (this.ws?.readyState === 1 && this.ws.bufferedAmount < 32000) this.ws.send(JSON.stringify(data))
  }
  close() {
    const ws = this.ws
    this.ws = this.game = this.room = null
    clearInterval(this.heartbeat)
    clearTimeout(this.timeout)
    ws?.close()
  }
  connect(code, mode, name) {
    this.close()
    const url =
      ORIGIN.replace('https:', 'wss:') +
      '/rooms/' +
      (code || 'new') +
      '?' +
      new URLSearchParams({ name, mode, v: '9' })
    const ws = (this.ws = new WebSocket(url))
    const fail = (message) => {
      if (this.ws === ws) {
        this.close()
        this.ui.error(message)
      }
    }
    this.timeout = setTimeout(() => fail('Server timeout. Check your internet and try again.'), 16000)
    ws.onclose = () => fail('Disconnected. Join again with the same room code.')
    ws.onerror = () => fail('Cannot connect to the server. Check your internet.')
    ws.onopen = () => {
      if (this.ws !== ws) return
      this.heartbeat = setInterval(() => {
        if (Date.now() - this.last > 30000) return fail('Connection lost. Rejoin with the room code.')
        this.send({ type: 'ping', t: Date.now() })
      }, 5000)
    }
    ws.onmessage = (e) => {
      if (this.ws !== ws) return
      clearTimeout(this.timeout)
      this.last = Date.now()
      const d = JSON.parse(e.data)
      switch (d.type) {
        case 'error':
          fail(d.message)
          break
        case 'room':
          this.room = d
          if (!this.game) this.ui.room(d)
          break
        case 'start':
          if (cityMode(d.mode)) {
            this.game = new CityLink(d, (p) => this.send(p))
            this.ui.street(this.game)
            break
          }
          this.game = new OnlineMatch(d, this.ui.events, (p) => this.send(p))
          this.ui.start(this.game)
          break
        case 'street':
          if (this.game instanceof CityLink) this.game.frame(d)
          break
        case 'frame':
          if (this.game && !this.game.result) this.game.frame(d)
          break
        case 'pong':
          if (this.game) this.game.ping = clamp(Date.now() - d.t, 0, 9999)
          break
      }
    }
  }
}
