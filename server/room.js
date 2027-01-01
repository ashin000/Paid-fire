import { CityRound } from './city.js'
import { cityMode } from '../dist/streets.js'
import { Arena, cleanName, limitFor } from './arena.js'

const selectMode = (mode) => (['royale', 'coop', 'drive', 'clash'].includes(mode) ? mode : 'versus')
// A room lasts for the lifetime of its sockets. No accounts or chat history.
export class Room {
  constructor() {
    this.members = new Map()
    this.mode = 'versus'
    this.game = null
    this.round = 0
  }
  send(ws, payload) {
    try {
      ws.send(typeof payload === 'string' ? payload : JSON.stringify(payload))
    } catch {
      this.disconnect(ws)
    }
  }
  reject(ws, message) {
    this.send(ws, { type: 'error', message })
    try {
      ws.close(4000, message)
    } catch {}
  }
  join(ws, { code, create, name, mode, protocol = 9 }) {
    if (create && this.members.size) return this.reject(ws, 'Code taken. Please create a new room.')
    if (!create && !this.members.size)
      return this.reject(ws, 'Room not found. Check the code or ask for a new invite.')
    if (cityMode(create ? mode : this.mode) && protocol < 9)
      return this.reject(ws, 'Update to Last Shore Roadside to join city rooms.')
    if (this.game) return this.reject(ws, 'Match in progress. Join after this round.')
    if (this.members.size >= limitFor(this.mode)) return this.reject(ws, 'This room is full.')
    if (create) {
      this.code = code
      this.mode = selectMode(mode)
    }
    const base = cleanName(name)
    let unique = base
    for (let i = 2; [...this.members.values()].some((m) => m.name === unique); i++)
      unique = base.slice(0, 11) + ' ' + i
    this.members.set(ws, {
      protocol,
      name: unique,
      last: Date.now(),
      count: 0,
      window: Date.now(),
      index: -1,
    })
    this.lobby()
  }
  lobby() {
    if (this.game) return
    const names = [...this.members.values()].map((m) => m.name)
    let me = 0
    for (const ws of this.members.keys())
      this.send(ws, { type: 'room', code: this.code, names, me: me++, mode: this.mode })
  }
  message(ws, raw) {
    const member = this.members.get(ws)
    if (!member) return
    const now = Date.now()
    if (now - member.window > 1000) {
      member.window = now
      member.count = 0
    }
    if (++member.count > 75 || typeof raw !== 'string' || raw.length > 512) {
      this.reject(ws, 'Too many inputs. Please reconnect.')
      this.disconnect(ws)
      return
    }
    let msg
    try {
      msg = JSON.parse(raw)
    } catch {
      return
    }
    if (!msg || typeof msg !== 'object') return
    member.last = now
    if (msg.type === 'ping') {
      this.send(ws, { type: 'pong', t: Number.isFinite(msg.t) ? msg.t : 0 })
      return
    }
    if (this.game) {
      if (msg.type === 'input' && msg.round === this.round) this.game.input(member.index, msg)
      return
    }
    if (ws !== this.members.keys().next().value) return
    if (msg.type === 'mode') {
      if (cityMode(msg.mode) && [...this.members.values()].some((a) => a.protocol < 9)) return
      if (this.members.size <= limitFor(msg.mode)) this.mode = selectMode(msg.mode)
      this.lobby()
    }
    if (msg.type === 'start' && this.members.size >= 2) {
      this.round++
      const roster = [...this.members.values()].map((m) => m.name)
      this.game = cityMode(this.mode)
        ? new CityRound(roster, this.mode, this.round)
        : new Arena(roster, this.mode)
      const names = this.game.actors.map((p) => p.name),
        frame = this.game.snapshot()
      let i = 0
      for (const [peer, user] of this.members) {
        user.index = i++
        this.send(peer, {
          type: 'start',
          round: this.round,
          mode: this.mode,
          me: user.index,
          humans: this.members.size,
          names,
          frame,
        })
      }
      this.counter = 0
      this.loop = setInterval(() => this.step(), 50)
    }
  }
  step() {
    if (!this.game) return
    this.game.step()
    if (++this.counter % 2 && !this.game.over) return
    const frame = this.game.snapshot()
    const encoded = JSON.stringify(frame)
    for (const ws of this.members.keys()) this.send(ws, encoded)
    if (frame.results) {
      clearInterval(this.loop)
      this.game = null
      this.lobby()
    }
  }
  disconnect(ws) {
    const m = this.members.get(ws)
    if (!m) return
    this.members.delete(ws)
    if (this.game) this.game.leave(m.index)
    if (!this.members.size) {
      clearInterval(this.loop)
      this.game = null
    } else if (!this.game) this.lobby()
  }
  expire() {
    for (const [ws, m] of this.members)
      if (Date.now() - m.last > (this.game ? 45000 : 180000)) {
        this.reject(ws, 'Connection timed out. Join the room again.')
        this.disconnect(ws)
      }
  }
}
