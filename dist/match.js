import { localTraffic, atVehicle, updateService } from './service.js'
import { traffic, drive, carAt } from './traffic.js'
import { hillStops } from './roads.js'
import {
  arm,
  makeLoot,
  nearbyGun,
  dropGun,
  MAX_HP,
  MAX_ARMOR,
  CAPACITY,
  weapons,
  MOD,
  CRITICAL,
} from './arsenal.js'
export { items } from './arsenal.js'
import { stepStance, pace, crawling, crouching, eyeHeight, centerHeight, bodyHeight } from './pose.js'
import { GRAVITY, JUMP_SPEED, move, launch, advanceShots } from './physics.js'
import {
  TAU,
  clamp,
  dist,
  mix,
  face,
  openPoint,
  sees,
  landings,
  randomStream,
  route,
  height,
  trace,
  inside,
  blocked,
  shore,
} from './island.js'
const { sin, cos } = Math
const names = (
  'Kite Cobalt Arrow Nova Raja Echo Zephyr Suri Finch Orbit Rune Wolf Ravi Dash Ace ' +
  'Mithra Bison Reef Chisel Ember Luna Moss Hari Emberfox Rain Fox Vela Rey Bay Sky Surya ' +
  'Vetri Noon Juno Mira Cove Bolt Frost Hazel Cloud Finn Mist Sun Ray Blaze Jade Rogue Atlas Terra'
).split(' ')
// Spread the field between towns. Several rivals land by each selectable drop.
const starts = [
  [-1, 21],
  [25, 34],
  [-44, 18],
  [16, -35],
  [-33, -21],
  [40, -85],
  [-53, -79],
  [-84, 8],
  [-112, -47],
  [86, -29],
  [82, 41],
  [37, 90],
  [-41, 97],
  [-82, 60],
  [7, -108],
  [0, 265],
  [-38, 302],
  [56, 290],
  [0, 381],
  [111, 242],
  [185, 196],
  [153, 172],
  [211, 167],
  [290, 91],
  [257, 22],
  [185, -17],
  [165, -92],
  [237, -162],
  [280, -121],
  [215, -201],
  [106, -212],
  [-137, -295],
  [-219, -221],
  [-185, -134],
  [-146, -34],
  [-255, 79],
  [-278, 53],
  [-278, -111],
  [-123, 134],
  [-154, 230],
  [-78, 182],
  [-10, 198],
  [51, 170],
  [114, 113],
  [12, -154],
  [-237, -149],
  [-169, 43],
  [-230, -19],
  [-298, -164],
]
function actor(x, z, id) {
  const p = openPoint(x, z)
  return {
    ...p,
    id,
    y: height(p.x, p.z),
    name: id ? names[id - 1] : 'You',
    hp: MAX_HP,
    primary: id ? [0, 2, 4, 3][id % 4] : 0,
    low: 0,
    stance: 0,
    armor: 0,
    alive: true,
    kills: 0,
    yaw: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    fire: 0,
    flash: 0,
    scan: 0,
    run: 0,
    walk: 0,
    noise: 0,
    visible: false,
    stuck: 0,
    path: [],
    ttl: 0,
  }
}
export class Match {
  constructor(roam, events = () => {}, seed = Date.now(), landing = 0, sharedLoot = null) {
    this.roam = roam
    this.traffic = roam ? traffic() : null
    this.service = roam ? localTraffic() : null
    this.events = events
    this.rand = randomStream(seed)
    this.projectiles = []
    this.time = 0
    this.groundTime = 0
    const site = landings[landing] || landings[0]
    this.landingPitch = site.pitch
    this.glide = site.glide
    this.me = actor(site.x, site.z, 0)
    this.me.y += 33
    this.descent = true
    this.actors = [this.me]
    if (!roam)
      starts.forEach(([x, z], i) => {
        let p = actor(x + this.rand() * 7 - 3.5, z + this.rand() * 6 - 3, i + 1)
        p.yaw = this.rand() * TAU
        p.scan = this.rand() * 0.3
        p.fire = 0.5 + this.rand()
        this.actors.push(p)
      })
    if (!roam && this.actors.length !== CAPACITY) throw Error('Wrong number of starts')
    this.alive = this.actors.length
    this.result = null
    this.zone = roam ? null : { x: 0, z: 0, r: 425, remaining: 28, shrinking: false, damage: 3 }
    this.circles = [{ x: 0, z: 0, r: 425 }]
    let pt = openPoint(this.rand() * 152 - 76, this.rand() * 158 - 79, 2)
    for (let [k, r] of [
      [0.33, 262],
      [0.62, 144],
      [0.83, 72],
      [1, 29],
      [1, 3],
    ])
      this.circles.push({ x: k * pt.x, z: k * pt.z, r })
    this.loot = sharedLoot || makeLoot(seed)
    this.found = new Set()
    this.swapAt = 0
    Object.assign(this, {
      angle: site.angle,
      pitch: site.name === 'Marthandam' ? -0.86 : -0.42,
      zoom: false,
      assist: true,
      heal: 0,
      kits: 2,
      reload: 0,
      gun: 0,
      mags: [30, 12],
      reserve: 90,
      boost: false,
      out: false,
      shots: 0,
      hits: 0,
    })
    this.cam = { range: 7, fov: 64 }
    this.camera(0, true)
  }
  travel(index, hills = false) {
    const site = (hills ? hillStops : landings)[index]
    if (!this.roam || this.online || !site || !this.active) return false
    const { x, z, angle, pitch } = site
    Object.assign(this.me, {
      x,
      z,
      y: height(x, z),
      yaw: angle,
      vx: 0,
      vy: 0,
      vz: 0,
      run: 0,
      stepX: 0,
      stepY: 0,
      stepZ: 0,
    })
    this.angle = angle
    this.zoom = false
    this.pitch = pitch
    if (this.traffic && carAt(this.traffic, this.me)) this.traffic = traffic()
    if (this.service && atVehicle(this.service, this.me)) this.service = localTraffic()
    this.pin = null
    this.camera(0, true)
    this.notify(site.name)
    return true
  }
  get weapon() {
    return weapons[this.gun ? 1 : this.me.primary]
  }
  get nearby() {
    return nearbyGun(this)
  }
  get active() {
    return !this.result && !this.descent
  }
  notify(msg) {
    this.events('toast', msg)
  }
  action(key) {
    if (this.result) return
    if (key === 'jump' && this.descent) {
      this.fastDrop = true
      return
    }
    if (!this.active) return
    let p = this.me
    if (key === 'loot') {
      const s = this.nearby
      if (!s || this.time < this.swapAt || this.heal) return
      const previous = arm(p.primary, this.mags[0])
      this.zoom = false
      p.primary = s.gunId
      this.mags[0] = s.mag
      this.gun = 0
      this.reload = 0
      this.swapAt = this.time + 0.5
      p.fire = Math.max(0.32, p.fire)
      // Exchange magazines as well as guns. Repeated swaps cannot create ammo.
      Object.assign(s, previous, { air: false, dirty: true })
      this.events('pickup')
      this.found.add(p.primary)
      this.notify(this.weapon.name + ' equipped')
      return
    }
    if ((key === 'crouch' || key === 'prone') && Math.abs(p.vy) < 0.01) {
      const target = key === 'crouch' ? 1 : 2
      p.stance = p.stance === target ? 0 : target
      return
    }
    if (key === 'jump' && (p.stance || p.low > 0.05)) {
      p.stance = 0
      return
    }
    if (key === 'jump' && !this.heal && p.vy === 0 && p.y - height(p.x, p.z, p.y) < 0.04) p.vy = JUMP_SPEED
    if (key === 'aim' && !this.reload && !this.heal && p.alive) {
      this.zoom = !this.zoom
      this.orbit = 0
      // A quick tap followed by fire can happen before the next tick.
      this.camera(0)
    }
    if (['switch', '1', '2'].includes(key)) {
      let dest = key === 'switch' ? 1 - this.gun : Number(key) - 1
      if (dest === this.gun) return
      this.zoom = false
      this.gun = dest
      this.reload = 0
      p.fire = 0.25
      this.events('switch')
    }
    if (key === 'reload' && !this.reload && !this.heal && this.mags[this.gun] < this.weapon.capacity) {
      if (this.gun || this.reserve) {
        this.zoom = false
        this.reload = this.weapon.reload
        this.events('reload')
      } else this.notify('No ammo · Switch to pistol')
    }
    if (key === 'heal' && !this.heal) {
      if (!this.kits) return this.notify('No medkits')
      if (p.hp >= MAX_HP) return this.notify('Health full')
      this.heal = 2
      this.reload = 0
      this.zoom = false
      this.events('heal')
    }
  }
  aim(dx, dy) {
    const gain = this.zoom ? 0.88 / this.weapon.optic : 1
    this.angle += dx * gain
    this.pitch = clamp(this.pitch + dy * gain, -1.12, 0.85)
  }
  updateZone() {
    let z = this.zone,
      t = this.groundTime
    if (!z) return
    const phases = [
      [34, 45],
      [17, 35],
      [12, 29],
      [9, 21],
      [7, 17],
    ]
    for (let i = 0; i < phases.length; i++) {
      const [hold, duration] = phases[i]
      if (t < hold + duration) {
        let a = this.circles[i],
          b = this.circles[i + 1],
          s = clamp((t - hold) / duration, 0, 1)
        z.x = mix(a.x, b.x, s)
        z.z = mix(a.z, b.z, s)
        z.r = mix(a.r, b.r, s)
        z.next = b
        z.remaining = (t >= hold ? hold + duration : hold) - t
        z.shrinking = t >= hold
        z.damage = [4, 7, 10, 14, 21][i]
        return
      }
      t -= hold + duration
    }
    Object.assign(z, this.circles.at(-1), {
      remaining: Math.max(0, 11 - t),
      shrinking: true,
      damage: 32,
      r: 3 * clamp(1 - t / 11, 0, 1),
    })
  }
  camera(dt, immediate = false) {
    const p = this.me,
      c = this.cam,
      fall = this.descent,
      scope = this.zoom && !fall
    let factor = immediate ? 1 : 1 - Math.exp(-dt * 14)
    // Magnification is a ratio of focal lengths, not of FOV angles.
    // Leave the battle and calibrated optic views alone. In exploration,
    // use a wider lens for tall landmarks and narrow interior corridors.
    const normal = this.roam && !scope ? 65.5 : 55.5
    const lens = (2 * Math.atan(Math.tan((normal * Math.PI) / 360) / this.weapon.optic) * 180) / Math.PI
    c.fov = mix(c.fov, fall ? 69 : scope ? lens : normal + p.run * 2.9, factor)
    if (scope) {
      // Use the same line of sight for rendering and the authoritative shot.
      // No shoulder offset or near-wall interpolation inside the optic.
      c.range = 0
      c.x = p.x
      c.y = p.y + eyeHeight(p)
      c.z = p.z
      c.yaw = this.angle
      c.pitch = this.pitch
      return
    }
    const yaw = this.angle,
      pitch = this.pitch,
      s = sin(yaw),
      u = cos(yaw)
    const back = fall ? 8.4 : 3.35 - 0.34 * crouching(p) - 0.16 * crawling(p),
      side = fall ? 0 : 0.576,
      up = fall ? 1.35 : 0.098 + 0.145 * crouching(p) + 0.31 * crawling(p)
    const dx = -s * back * cos(pitch) + u * side,
      dy = this.roam && !fall ? Math.max(-0.12, up - back * sin(pitch)) : up - back * sin(pitch),
      dz = u * back * cos(pitch) + s * side
    const len = Math.hypot(dx, dy, dz),
      eye = p.y + (fall ? 1.63 : eyeHeight(p))
    const safe = fall
      ? len
      : Math.max(0, trace(p.x, eye, p.z, dx / len, dy / len, dz / len, len + 0.22) - 0.22)
    c.range = Math.min(safe, mix(c.range, safe, factor))
    let f = c.range / len
    c.x = p.x + dx * f
    c.y = eye + dy * f
    c.z = p.z + dz * f
    c.yaw = yaw - Math.atan2(side * f, 20 + back * f)
    c.pitch = pitch - Math.atan2(up * f, 20 + back * f)
  }
  harm(p, n, a, storm = false) {
    if (!p.alive || this.result) return
    if (!storm) {
      let absorb = Math.min(p.armor, n * 0.7)
      p.armor -= absorb
      n -= absorb
      if (p === this.me) this.events('hurt', face(p, a) - this.angle)
      else if (a === this.me) {
        p.target = a
        p.visible = sees(a, p)
        p.scan = 0.14
        this.events('hit', Math.ceil(n))
        this.hits++
      }
    }
    p.hp = Math.max(0, p.hp - n)
    if (p.hp > 0) return
    p.alive = false
    this.alive--
    if (a) a.kills++
    if (p === this.me) this.result = { rank: this.alive + 1, win: false, by: storm ? 'the storm' : a.name }
    else {
      dropGun(this, p)
      this.loot.push({ x: p.x, z: p.z, y: p.y, taken: false, kind: this.rand() < 0.48 ? 'kit' : 'ammo' })
      this.events('elimination', { p, attacker: a })
      if (this.alive === 1) this.result = { rank: 1, win: true }
    }
  }
  fire() {
    const m = this.me,
      c = this.cam,
      w = this.weapon
    if (!this.active || m.fire > 0 || this.reload || this.heal) return
    if (!this.mags[this.gun]) {
      this.action(!this.reserve && !this.gun ? 'switch' : 'reload')
      return
    }
    this.mags[this.gun]--
    this.shots += w.pellets || 1
    m.flash = 0.069
    m.fire = w.rate
    m.noise = 1.25
    const dx = sin(c.yaw) * cos(c.pitch),
      dy = sin(c.pitch),
      dz = -cos(c.yaw) * cos(c.pitch)
    let best = null,
      score = Infinity,
      high = false
    for (let t of this.actors) {
      if (t === m || !t.alive || (t.team && t.team === m.team)) continue
      const a = t.x - c.x,
        b = t.y + centerHeight(t) - 0.13 * (1 - crawling(t)) - c.y,
        d = t.z - c.z
      const f = a * dx + b * dy + d * dz
      if (f < 0 || f > 136) continue
      const sx = Math.hypot(a - dx * f, d - dz * f),
        sy = b - dy * f
      const radius = !this.assist
        ? 0
        : this.zoom
          ? clamp((0.013 * f) / w.optic, 0.025, 0.29)
          : clamp(f * 0.056, 0.34, 2.75)
      let off = Math.hypot(Math.max(sx - 0.34, 0), Math.max(Math.abs(sy) - bodyHeight(t) * 0.4, 0)),
        metric = (off + 0.09 * sx) / (f + 1) + f * 0.00006
      if (off > radius || metric >= score || !sees(m, t) || !sees(c, t, 0)) continue
      best = t
      score = metric
      high = sy < -0.47 && sy > -0.99 && sx < 0.34 && !crawling(t)
    }
    let to
    if (best) {
      to = { x: best.x, y: best.y + (high ? bodyHeight(best) - 0.18 : centerHeight(best) + 0.04), z: best.z }
    } else {
      let s = trace(c.x, c.y, c.z, dx, dy, dz, 130)
      to = { x: c.x + s * dx, y: c.y + s * dy, z: c.z + s * dz }
    }
    const speed = w.speed,
      damage = w.power * (!this.gun && this.boost ? MOD : 1) * (high ? CRITICAL : 1)
    const spread = dist(m, to) * (this.zoom ? 0.043 : 0.054)
    for (let i = 0; i < (w.pellets || 1); i++) {
      const a = (i * TAU) / 6
      const point = i
        ? {
            x: to.x + cos(c.yaw) * cos(a) * spread,
            y: to.y + sin(a) * spread * 0.72,
            z: to.z + sin(c.yaw) * cos(a) * spread,
          }
        : to
      this.projectiles.push(launch(m, point, speed, damage, w.range))
    }
    this.events('fire', { from: m, to, struck: !!best, speed })
    if (!this.mags[this.gun] && (this.gun || this.reserve)) this.action('reload')
  }
  take(s) {
    if (s.taken || s.kind === 'gun') return
    let text
    switch (s.kind) {
      case 'kit':
        if (this.kits >= 5) return
        this.kits++
        text = '+1 medkit'
        break
      case 'ammo':
        if (this.reserve >= 240) return
        this.reserve = Math.min(240, this.reserve + 45)
        text = 'Primary ammo'
        break
      case 'vest':
        if (this.me.armor >= MAX_ARMOR) return
        this.me.armor = MAX_ARMOR
        text = 'Armor equipped'
        break
      case 'upgrade':
        if (this.boost) return
        this.boost = true
        text = 'Primary damage +10%'
        break
    }
    s.taken = true
    this.events('pickup')
    this.notify(text)
  }
  control(dt, input) {
    const p = this.me,
      fall = this.descent,
      u = cos(this.angle),
      s = sin(this.angle)
    if (this.reload) {
      this.reload = Math.max(0, this.reload - dt)
      if (!this.reload) {
        const n = Math.min(this.weapon.capacity - this.mags[this.gun], this.gun ? 99 : this.reserve)
        if (!this.gun) this.reserve -= n
        this.mags[this.gun] += n
        this.events('switch')
      }
    }
    if (this.heal) {
      this.heal = Math.max(0, this.heal - dt)
      if (!this.heal) {
        p.hp = Math.min(MAX_HP, p.hp + 80)
        this.kits--
        this.notify('Health restored')
      }
    }
    let a = input.x || 0,
      b = input.z || 0,
      n = Math.max(1, Math.hypot(a, b))
    a /= n
    b /= n
    if (!fall) stepStance(p, dt)
    let speed = fall ? 6.5 : pace(p, this.heal, this.zoom, input.sprint)
    if (fall && !a && !b && this.time <= 2.1) b = this.glide
    const dx = (a * u + b * s) * speed * dt,
      dz = (a * s - b * u) * speed * dt
    p.yaw = this.angle
    if (fall) {
      if (shore(p.x + dx, p.z + dz) > 2) {
        p.x += dx
        p.z += dz
      }
      // Quadratic canopy drag converges to the selected terminal speed.
      const terminal = this.fastDrop ? 26 : 6.8
      this.sink = this.sink || 6.8
      this.sink += dt * GRAVITY * (1 - (this.sink / terminal) ** 2)
      p.y -= this.sink * dt
      const h = height(p.x, p.z),
        house = inside(p.x, p.z)
      if (p.y <= h + (house ? 5.7 : 1.5)) {
        if (house || blocked(p.x, p.z, 0.6, h))
          Object.assign(
            p,
            house ? openPoint(house.x, house.z + house.d * 0.5 + 1.65) : openPoint(p.x, p.z, 0.83),
          )
        p.y = height(p.x, p.z)
        this.descent = false
        this.pitch = this.landingPitch
        this.events('land')
        this.camera(0, true)
      }
      return
    }
    const lastX = p.x,
      lastZ = p.z,
      lastY = p.y
    let mag = move(p, (a * u + b * s) * speed, (a * s - b * u) * speed, dt)
    if (
      this.traffic &&
      ((carAt(this.traffic, p) && !carAt(this.traffic, { x: lastX, y: lastY, z: lastZ })) ||
        (atVehicle(this.service, p) && !atVehicle(this.service, { x: lastX, y: lastY, z: lastZ })))
    ) {
      p.x = lastX
      p.z = lastZ
      p.y = lastY
      p.vx = p.vz = p.stepX = p.stepY = p.stepZ = mag = 0
    }
    p.run = mix(p.run, clamp(mag / Math.max(0.0001, dt * 6.2), 0, 1), 1 - Math.exp(-dt * 16))
    p.walk += mag * (speed > 8 ? 1.81 : 2.08 + 1.24 * crouching(p) + 1.64 * crawling(p))
    for (let s of this.loot)
      if (
        s.kind !== 'gun' &&
        !s.taken &&
        Math.abs(s.y - p.y) < 1.85 &&
        Math.abs(s.x - p.x) < 2.25 &&
        dist(s, p) < 2.25 &&
        sees(p, s)
      )
        this.take(s)
  }
  bot(p, dt) {
    const z = this.zone,
      m = this.me,
      random = this.rand
    p.scan -= dt
    p.ttl -= dt
    if (p.scan <= 0) {
      p.scan = 0.22 + 0.16 * random()
      p.visible = dist(m, p) < 93 && sees(m, p)
      let best = 56,
        target = null
      for (let a of this.actors) {
        if (!a.alive || a === p || (a.team && a.team === p.team)) continue
        if (Math.abs(a.x - p.x) > 54 || Math.abs(a.z - p.z) > 54) continue
        let d = dist(p, a),
          cost = d * (p.target === a ? 0.8 : 1)
        if (cost < best && d < (a.noise ? 54 : 42) && (a === m ? p.visible : sees(p, a))) {
          target = a
          best = cost
        }
      }
      if (target !== p.target) {
        p.fire = Math.max(p.fire, 0.45 + random() * 0.5)
        p.target = target
      }
    }
    const urgent = dist(z, p) > z.r - 5
    let goal = urgent ? z.next : null,
      back = false
    if (p.target?.alive) {
      let t = p.target,
        d = dist(t, p)
      p.yaw = face(p, t)
      if (!urgent && d > 21) goal = t
      if (!urgent && d < 5 && z.r > 8) {
        goal = t
        back = true
      }
      if (p.fire <= 0 && d < 51 && sees(p, t) && !((t === m || t.human) && this.groundTime < 5)) {
        p.fire = 0.46 + random() * 0.46
        p.flash = 0.081
        p.noise = 1.6
        let hit = random() < clamp(0.81 - d * 0.012 - (t === m ? 0.19 + m.run * 0.14 : 0), 0.13, 0.78)
        let to = { x: t.x, y: t.y + centerHeight(t) + 0.04, z: t.z }
        if (!hit) {
          to.x += (random() < 0.5 ? -1 : 1) * (1 + random() * 1.5)
          to.y += 1.6 * random()
          to.z += random() * 2 - 1
        }
        this.events('fire', { from: p, to, struck: hit, speed: 295 })
        this.projectiles.push(launch(p, to, 295, t === m || t.human ? 12 + random() * 5 : 17 + random() * 10))
      }
    } else if (!urgent) {
      if (!p.goal || p.ttl <= 0 || dist(p, p.goal) < 2) {
        let a = random() * TAU,
          r = random() * Math.min(215, z.next.r) * 0.93
        p.goal = openPoint(z.next.x + r * cos(a), z.next.z + r * sin(a))
        p.ttl = 4 + random() * 7
      }
      goal = p.goal
      p.yaw = face(p, goal)
    }
    let moved = 0
    if (goal) {
      if (p.path.length && dist(p, p.path[0]) < 0.2) p.path.shift()
      let dir = p.path.length ? face(p, p.path[0]) : face(p, goal) + (back ? Math.PI : 0)
      const speed = back ? 2.2 : urgent ? 5.9 : p.target ? 3.8 : 3.18
      moved = move(p, speed * sin(dir), -speed * cos(dir), dt)
      if (moved < speed * dt * 0.58) p.stuck += dt
      else p.stuck = Math.max(0, p.stuck - dt * 0.55)
      if (p.stuck > 0.32 && !(p.routeAt > this.time)) {
        p.routeAt = this.time + 1.4
        p.path = route(p, goal)
        p.stuck = 0
      }
    } else moved = move(p, 0, 0, dt)
    p.run = mix(p.run, clamp(moved / (dt * 3.4), 0, 1), 1 - Math.exp(-dt * 11))
    p.walk += moved * 2.06
  }
  tick(dt, input = {}) {
    if (this.result) return
    this.time += dt
    for (let p of this.actors) {
      p.fire = Math.max(0, p.fire - dt)
      p.flash = Math.max(0, p.flash - dt)
      p.noise = Math.max(0, p.noise - dt)
    }
    if (this.traffic && !this.descent) {
      drive(this.traffic, this.me, dt)
      updateService(this.service, this.me, dt)
    }
    this.control(dt, input)
    this.camera(dt)
    if (this.descent) return
    this.groundTime += dt
    this.updateZone()
    if (input.fire) this.fire()
    advanceShots(this, dt)
    if (!this.zone) return
    this.out = dist(this.me, this.zone) > this.zone.r
    for (let p of this.actors) {
      if (!p.alive || this.result) continue
      if (dist(p, this.zone) > this.zone.r) this.harm(p, this.zone.damage * dt, null, true)
      if (p.alive && p.id && !this.result) this.bot(p, dt)
    }
  }
}
