import * as T from './three.js'
import { Ranger } from './ranger.js'
import { point, bearing, deckAt, clamp } from './corridor.js'
import { distTo } from './streets.js'
import { items } from './arsenal.js'
import { cache, crate } from './view.js'

export const paintFor = (i) => [0xeb5931, 0x168cbf, 0xe5bf50, 0x309b6d, 0xa94875, 0x9c93cc][i % 6]
const footHeight = (p) => p.y + 0.09
function actorAt(rig, p, info, d, dt) {
  const yaw = p.yaw + bearing(p.s)
  const [x, y, z] = point(p.x, footHeight(p), p.s)
  // The city has its own elevations, including a second surface under the deck.
  // Sample the slope around the feet in this road's transverse frame.
  const c = Math.cos(bearing(p.s)),
    s = Math.sin(bearing(p.s))
  const surface = (u, v) => {
    if (!p.top) return y
    const h = deckAt(p.s + (u - x) * s - (v - z) * c, p.x + (u - x) * c + (v - z) * s)
    return h == null ? y : h + 0.09
  }
  rig.root.visible = true
  rig.root.position.set(x, y, z)
  rig.root.rotation.y = -yaw
  if (rig.owner !== info.index) {
    rig.reset()
    rig.root.visible = true
    rig.owner = info.index
  }
  rig.update(
    {
      x,
      y,
      z,
      yaw,
      walk: info.stride,
      run: clamp(Math.abs(info.speed) / 4, 0, 1),
      primary: info.gun || 0,
      flash: info.flash || 0,
    },
    {
      time: d.time,
      pitch: info.pitch || 0,
      gun: d.battle ? 0 : 1,
      zoom: info.aim,
      holster: !d.battle,
      reload: (info.reload || 0) / 20,
      surface,
    },
    dt,
  )
}

export class RoadActors {
  constructor(view) {
    this.view = view
    this.drivers = []
    this.rigs = []
    this.fallback = []
    this.loot = new Map()
    this.loose = []
    this.ownIndex = -1
  }
  rig(index) {
    if (!this.rigs[index]) {
      const v = this.view
      const rig = new Ranger(v.scene, index ? 0x23c8ee : 0xff8c40)
      rig.root.traverse((obj) => {
        if (obj.isMesh) obj.castShadow = true
      })
      if (v.gl) {
        const pad = new T.Mesh(
          new T.CircleGeometry(0.46, 16),
          new T.MeshBasicMaterial({ color: 0x0b131d, transparent: true, opacity: 0.29, depthWrite: false }),
        )
        pad.rotation.x = -Math.PI / 2
        pad.scale.y = 0.67
        pad.position.y = 0.04
        rig.root.add(pad)
      }
      this.rigs[index] = rig
    }
    return this.rigs[index]
  }
  draw(d, dt) {
    const v = this.view
    if (d.self && this.ownIndex !== d.self.index) {
      this.ownIndex = d.self.index
      v.hero.visible = false
      v.hero = v.object('car', paintFor(this.ownIndex))
    }
    for (const rig of this.rigs) if (rig) rig.root.visible = false
    for (const list of [this.drivers, this.fallback, this.loose])
      for (const obj of list) if (obj) obj.visible = false
    const onFoot = !!d.car
    v.place(v.hero, d.car || d.player)
    v.hero.visible = (onFoot || d.camera !== 1) && d.self?.hp !== 0
    if (onFoot && !d.aim && d.camera !== 1 && d.self?.hp !== 0)
      actorAt(
        this.rig(0),
        d.player,
        {
          ...d.self,
          index: -1,
          flash: d.flash,
          pitch: d.pitch,
          stride: d.stride,
          speed: d.speed,
          aim: d.aim,
        },
        d,
        dt,
      )
    const people = []
    for (const other of d.others || []) {
      if (!other?.hp) continue
      const p = other.render
      const at = other.car || p
      if (distTo(at, d.player) < 170) {
        let obj = this.drivers[other.index]
        if (!obj) obj = this.drivers[other.index] = v.object('car', paintFor(other.index))
        v.place(obj, at)
        obj.visible = true
      }
      const range = distTo(d.player, p)
      if (other.car && range < 135) people.push({ other, p, range })
    }
    people.sort((a, b) => a.range - b.range)
    let npcs = 0
    for (let i = 0; i < people.length; i++) {
      const { p, other, range } = people[i]
      if (i < (v.gl && v.quality !== 'low' ? 4 : 1) && range < 65) actorAt(this.rig(i + 1), p, other, d, dt)
      else {
        const obj = this.fallback[npcs] || (this.fallback[npcs] = v.object('ped', 0x166779))
        v.place(obj, { ...p, kind: 'ped' })
        obj.visible = true
        npcs++
      }
    }
    let count = 0
    for (const o of d.loot || []) {
      if (o.taken || distTo(o, d.player) > 56) continue
      const id = o.kind === 'gun' ? o.gun : o.kind
      if (!this.loot.has(id))
        this.loot.set(id, o.kind === 'gun' ? cache(o.gun) : crate(o.kind, items[o.kind]))
      const model = this.loot.get(id)
      let obj = this.loose[count]
      if (!obj) {
        obj = this.loose[count] = model.clone()
        v.scene.add(obj)
      }
      obj.geometry = model.geometry
      obj.material = model.material
      obj.visible = true
      obj.position.set(...point(o.x, o.y + 0.105, o.s))
      obj.rotation.y = 0.5 + o.index
      count++
    }
  }
}
export function footCamera(cam, d, pos) {
  const p = d.player,
    yaw = p.yaw + bearing(p.s)
  const forward = Math.sin(yaw),
    right = Math.cos(yaw),
    pitch = d.pitch || 0
  // A shoulder view for walking, with the optic aligned to the server's aim ray.
  const eyes = d.aim || d.camera === 1
  const r = eyes ? 0 : 0.61,
    back = eyes ? 0 : 3.17
  const tilt = d.battle ? pitch : pitch - 0.115
  const height = eyes ? 1.4 : 2.16
  cam.position.set(
    pos.x - back * forward + r * right,
    pos.y + height - back * Math.sin(tilt),
    pos.z + back * right + r * forward,
  )
  const reach = d.aim ? 50 : 19
  cam.lookAt(pos.x + forward * reach, pos.y + 1.4 + Math.tan(tilt) * reach, pos.z - right * reach)
}
