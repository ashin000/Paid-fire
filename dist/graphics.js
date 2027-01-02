import { west, east, atParv, busStops } from './parv.js'
import { carriageways, shops, church } from './interchange.js'
import { trunk, stops, hillStops, climbs, mountain } from './roads.js'
import { towns, coast, frontier, lake, riverX, bays, wings, taxiRanks } from './district.js'
import { relief } from './relief.js'
import {
  randomStream,
  TAU,
  dist,
  MAP_EDGE,
  shore,
  roads,
  places,
  houses,
  civicSites,
  props,
  streetCover,
  clamp,
} from './island.js'
const icons = {
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0ZM9.5 10a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  group:
    'M5.5 8a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 4a4 4 0 0 1 0 8m2 2q4 1 4 6',
  edit: 'm4 15-1 6 6-1L21 8l-5-5Zm9-9 5 5',
  sound: 'M3 9h4l5-5v16l-5-5H3Zm13-1q4 4 0 8m3-11q6 7 0 14',
  muted: 'M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6',
  gear: 'm10 3 .5-1h3L15 5l2 .8 3-.3 1.8 3-2 2.6v2l2 2.4-1.8 3-3-.3-2 .8-1.5 3h-3L9 19l-2-.8-3 .3-1.8-3 2-2.4v-2l-2-2.6 1.8-3 3 .3L9 5ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  expand: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  shrink: 'M9 4v5H4m11-5v5h5M4 15h5v5m6 0v-5h5',
  target: 'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 1v5m0 12v5M1 12h5m12 0h5',
  peaks: 'M2 19 10 5l4 7 3-5 6 12Zm5-9 3 2 3-2',
  play: 'M5 2.5 21 12 5 21.5Z',
  pad: 'M8 6h8q4-1 5 4l1.3 6c.8 4.1-2.5 5.4-5 2.5L15 16H9l-2.3 2.5c-2.5 2.9-5.8 1.6-5-2.5L3 10q1-5 5-4ZM6 11h4m-2-2v4m7-1h.3m2-2h.3',
  pause: 'M7 5h2v14H7Zm8 0h2v14h-2Z',
  clock: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l4 2',
  heart: 'M12 21 3 12C-1 5 8 1 12 7c4-6 13-2 9 5Z',
  shield: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5Z',
  med: 'M2 6h20v15H2ZM9 6V3h6v3m-6 7h6m-3-3v6',
  rifle: 'M1 8h12l2-2h-2V3h9v3h-2l-1 2h13v2h13V8h2v3h5v2H33v2H22l2 7h-5l-2-7h-4l-2 6H7l2-7H5l-4 3Z',
  pistol: 'M12 4h29v7H27l-3 5h-5l-2 7H9l4-13Zm9 7-1 3h3l2-3Z',
  eye: 'M2 12Q12 -2 22 12Q12 26 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  crouch: 'M15 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 7l-4 6 7 1-1 6h3M11 11 6 16l5 4H4m9-12 3 2 5-2M9 6l-3 5',
  prone: 'M16 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0M22 15h-6l-4-2-5 2H2m12-1-1 3H9M1 11l6 4M11 9l-4 2',
  sprint: 'M14 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 12l3-4h5l3 4h4M14 8l-4 6 5 2 1 5M10 14l-3 5H2M2 8h3M1 14h4',
  jump: 'M12 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5 11l4-4 5 2 6-6m-8 6-3 6-6 3m6-3 7-1v7',
  bullets: 'M6 17V8l2.5-5L11 8v9Zm7 0V8l2.5-5L18 8v9ZM6 19h5v2H6zm7 0h5v2h-5z',
  reload: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  close: 'm5 5 14 14M5 19 19 5',
}
export const icon = (k) =>
  '<svg viewBox="0 0 ' +
  (k === 'rifle' || k === 'pistol' ? '53' : '24') +
  ' 24" fill="' +
  (['play', 'pause', 'heart', 'shield', 'rifle', 'pistol', 'bullets'].includes(k) ? 'currentColor' : 'none') +
  '" stroke="currentColor" stroke-width="' +
  (['bullets', 'rifle', 'pistol'].includes(k) ? 0.6 : 2) +
  '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  icons[k] +
  '"/></svg>'
const silhouettes = [
  icons.rifle,
  icons.pistol,
  'M5 10h9l3-3h4V4h7v3h8v2h7v4h-9l-1 3h-3l-1-3h-5l1 9h-5l-1-9h-2l-2 6h-4l2-6H9l-4 3Z',
  'M2 12l11-3h6V7h29V5h2v6H39v3H25l-3-2h-4l-4 3H9l-7 5Z',
  'M1 11h9l5-2h4V6h-5V2h5v1h7V2h5v4h-7v3h11v1h13V9h5v4H31v1h-5v5h-6v-5h-5l-2 6h-3l1-6H8l-7 4Z',
  'M1 9h13V6h4V3h9v3h-4v2h12v2h9V7h2v3h6v3H34l3 7h-3l-4-7h-2v9H17v-9h-3l-2 7H8l2-8H5l-4 4Z',
]
export const silhouette = (id) =>
  '<svg aria-hidden="true" viewBox="0 0 54 24" fill="currentColor"><path d="' + silhouettes[id] + '"/></svg>'
export const $ = (id) => document.getElementById(id)
document.querySelectorAll('[data-icon]').forEach((i) => (i.innerHTML = icon(i.dataset.icon)))
for (const face of ['16px Cond', '16px Barlow']) document.fonts.load(face).catch(() => {})
const random = randomStream(4561)
function title() {
  let c = $('logo').getContext('2d')
  c.translate(126, 38)
  c.transform(1, -0.037, -0.155, 1, 0, 0)
  function word(w, y, width, base, end) {
    c.save()
    c.font = '420px Anton'
    let m = c.measureText(w),
      grad = c.createLinearGradient(0, -330, 0, 0)
    grad.addColorStop(0, base)
    grad.addColorStop(1, end)
    c.fillStyle = grad
    c.translate(0, y)
    c.scale(width / m.width, 358 / m.actualBoundingBoxAscent)
    c.fillText(w, 0, 0)
    c.restore()
  }
  word('LAST', 367, 792, '#ffffff', '#f4f1df')
  word('SHORE', 754, 1028, '#ffe14a', '#ffb912')
  c.fillStyle = '#ffd329'
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    let x = 797 + i * 61
    c.moveTo(x, 352)
    c.lineTo(x + 43, 352)
    c.lineTo(x + 74, 153)
    c.lineTo(x + 31, 153)
    c.fill()
  }
  const letters = c
  const mask = document.createElement('canvas')
  mask.width = $('logo').width
  mask.height = $('logo').height
  c = mask.getContext('2d')
  c.translate(126, 38)
  c.transform(1, -0.037, -0.155, 1, 0, 0)
  for (let i = 0; i < 15200; i++) {
    let x = random() * 1080,
      y = random() * 795,
      v = random() ** 6
    c.fillStyle = 'rgba(0,0,0,' + (0.06 + 0.86 * random()) + ')'
    c.fillRect(x, y, 0.7 + v * 7, 0.9 + random() * 3.6)
  }
  for (let j = 0; j < 84; j++) {
    let x = random() * 1050,
      y = random() * 880,
      w = random() ** 3 * 124 + 12
    c.fillStyle = 'rgba(0,0,0,' + (0.22 + 0.7 * random()) + ')'
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + w, y - w * 0.19)
    c.lineTo(x + random() * w * 0.31, y + random() * 5)
    c.fill()
  }
  letters.setTransform(1, 0, 0, 1, 0, 0)
  letters.globalCompositeOperation = 'destination-out'
  letters.drawImage(mask, 0, 0)
  $('logo').classList.add('ready')
}
// A failed font request should leave the text title usable, including offline.
document.fonts.load('420px Anton').then(title, () => {})
const sparks = Array.from({ length: 46 }, () => ({
  x: random(),
  y: random(),
  speed: random() * 0.044 + 0.015,
  len: random() * 4 + 1,
}))
let lastSpark = 0
export function embers(time) {
  if (time - lastSpark < 0.041) return
  lastSpark = time
  let c = $('embers'),
    ctx = c.getContext('2d')
  if (c.width !== innerWidth || c.height !== innerHeight) {
    c.width = innerWidth
    c.height = innerHeight
  }
  ctx.clearRect(0, 0, c.width, c.height)
  for (let p of sparks) {
    let t = (p.y + p.speed * time) % 1,
      x = (p.x + t * 0.17) * c.width,
      y = (1 - t * 0.65) * c.height
    ctx.fillStyle = 'rgba(255,144,29,' + Math.sin(t * 3.14) * 0.92 + ')'
    ctx.beginPath()
    ctx.ellipse(x, y, p.len, p.len * 0.26, -0.56 + 0.32 * Math.sin(time + p.x * 17), 0, TAU)
    ctx.fill()
  }
}
let base
function atlas() {
  base = document.createElement('canvas')
  base.width = base.height = MAP_EDGE * 2
  const c = base.getContext('2d')
  c.translate(MAP_EDGE, MAP_EDGE)
  // One pixel per 2 m sample. Fill a typed array once and scale it in a
  // single blit instead of parsing a CSS colour for every point on first drop.
  const reliefMap = document.createElement('canvas')
  reliefMap.width = reliefMap.height = MAP_EDGE
  const g = reliefMap.getContext('2d'),
    image = g.createImageData(MAP_EDGE, MAP_EDGE)
  let i = 0
  for (let z = -MAP_EDGE; z < MAP_EDGE; z += 2)
    for (let x = -MAP_EDGE; x < MAP_EDGE; x += 2) {
      const s = z < 330 ? coast(x, z) : shore(x, z)
      let color = s < -9 ? 0x126781 : s < 0 ? 0x39a9aa : s < 10 ? 0xd6bb75 : frontier(x, z) < 0 ? 0x1e4147 : 0
      if (!color) {
        const e = relief(x, z),
          slope = relief(x - 3, z - 3) - e
        const light = clamp(
          43 + 4 * Math.sin(x * 0.08 + z * 0.095) + 2 * Math.cos(z * 0.16) - 3 * slope - 0.18 * e,
          22,
          66,
        )
        const a = Math.min(light, 100 - light) * 0.3
        const channel = (n) => {
          const k = (n + (96 + Math.min(e, 38)) / 30) % 12
          return Math.round(2.55 * (light - a * clamp(Math.min(k - 3, 9 - k), -1, 1)))
        }
        color = (channel(0) << 16) | (channel(8) << 8) | channel(4)
      }
      image.data[i++] = color >> 16
      image.data[i++] = (color >> 8) & 255
      image.data[i++] = color & 255
      image.data[i++] = 255
    }
  g.putImageData(image, 0, 0)
  c.drawImage(reliefMap, -MAP_EDGE, -MAP_EDGE, MAP_EDGE * 2, MAP_EDGE * 2)
  c.lineJoin = 'round'
  for (let path of roads) {
    c.beginPath()
    path.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)))
    c.strokeStyle = path === trunk ? '#f6c153' : mountain(path) ? '#e5e4c3' : '#cfb481'
    c.lineWidth = path === trunk ? 6.4 : mountain(path) ? 5.4 : 4
    c.stroke()
  }
  // Keep the reservoir shape and deck location in step with the 3D models.
  const { market, station, palace, bridge, falls, dam } = towns
  c.fillStyle = '#359bbc'
  c.beginPath()
  lake.forEach(([x, z], i) => (i ? c.lineTo(dam.x + x, dam.z + z) : c.moveTo(dam.x + x, dam.z + z)))
  c.closePath()
  c.fill()
  c.fillRect(falls.x - 20, falls.z - 16, 40, 30)
  c.beginPath()
  for (let z = -30; z <= 30; z += 2) c.lineTo(bridge.x + riverX(z), bridge.z + z)
  c.lineWidth = 9
  c.strokeStyle = '#359bbc'
  c.stroke()
  c.fillStyle = '#ead4af'
  c.fillRect(bridge.x - 56, bridge.z - 2.5, 112, 5)
  c.fillRect(dam.x - 40, dam.z - 2, 80, 4)
  for (const [x, z, w, d] of wings) c.fillRect(palace.x + x - w / 2, palace.z + z - d / 2, w, d)
  c.fillRect(station.x - 21, station.z - 14, 42, 7)
  c.fillRect(station.x + 2.4, station.z + 5.2, 15.2, 6.8)
  for (const [site, ranks] of Object.entries(taxiRanks))
    for (const [x, z] of ranks) c.fillRect(towns[site].x + x - 1.5, towns[site].z + z - 0.7, 3, 1.4)
  for (const u of bays) c.fillRect(station.x + u - 1.5, station.z - 7, 3, 10)
  for (const [x, z, w, d] of [...shops, church]) c.fillRect(market.x + x - w / 2, market.z + z - d / 2, w, d)
  for (const path of carriageways) {
    c.beginPath()
    for (const [a] of path) c.lineTo(market.x + a[0], market.z + a[2])
    for (let i = path.length - 1; i >= 0; i--) {
      const b = path[i][1]
      c.lineTo(market.x + b[0], market.z + b[2])
    }
    c.closePath()
    c.fillStyle = '#475363'
    c.fill()
    c.strokeStyle = '#e5e6df'
    c.lineWidth = 1.5
    c.stroke()
  }
  // Project the full deck and shelter pads onto the same road map as the junction.
  c.beginPath()
  for (const [l, r] of [
    [west, -3.5],
    [east, -3.5],
    [east, 3.5],
    [west, 3.5],
  ]) {
    const { x, z } = atParv(l, r)
    c.lineTo(x, z)
  }
  c.closePath()
  c.fill()
  c.stroke()
  c.fillStyle = '#68b2dc'
  for (const { x, z } of busStops) c.fillRect(x - 1.5, z - 1.5, 3, 3)
  for (let h of [...houses, ...civicSites, ...streetCover, ...props]) {
    if (['rock', 'crate', 'wall'].includes(h.kind)) continue
    c.fillStyle = h.id ? '#e29a47' : h.kind ? '#547282' : '#f4d7ad'
    c.fillRect(h.x - h.w / 2, h.z - h.d / 2, h.w, h.d)
    c.lineWidth = 0.9
    c.strokeStyle = '#253b45'
    c.strokeRect(h.x - h.w / 2, h.z - h.d / 2, h.w, h.d)
  }
}
export function map(canvas, m, big = false) {
  if (!base) atlas()
  let c = canvas.getContext('2d'),
    w = canvas.width,
    z = m.zone,
    p = m.me
  let zoom = big ? w / (MAP_EDGE * 2) : w / 152,
    X = big ? 0 : p.x,
    Z = big ? 0 : p.z
  c.save()
  c.fillStyle = '#146a86'
  c.fillRect(0, 0, w, w)
  c.translate(w / 2, w / 2)
  c.scale(zoom, zoom)
  c.translate(-X, -Z)
  c.drawImage(base, -MAP_EDGE, -MAP_EDGE, MAP_EDGE * 2, MAP_EDGE * 2)
  if (z) {
    c.beginPath()
    c.rect(-600, -600, 1200, 1200)
    c.arc(z.x, z.z, z.r, 0, TAU)
    c.fillStyle = '#187de38c'
    c.fill('evenodd')
    c.beginPath()
    c.arc(z.x, z.z, z.r, 0, TAU)
    c.lineWidth = 1.5
    c.strokeStyle = '#fff'
    c.stroke()
    if (z.next) {
      c.beginPath()
      c.arc(z.next.x, z.next.z, z.next.r, 0, TAU)
      c.strokeStyle = '#ffec9d'
      c.lineWidth = 1.1
      c.setLineDash([3.5, 2])
      c.stroke()
      c.setLineDash([])
    }
    if (m.out) {
      c.beginPath()
      c.moveTo(p.x, p.z)
      c.lineTo(z.x, z.z)
      c.strokeStyle = '#ffe633'
      c.lineWidth = 1.1
      c.stroke()
    }
  }
  for (const slot of m.loot) {
    if (slot.kind !== 'gun' || slot.taken || slot.unlock > m.groundTime + 7) continue
    if (!big && dist(p, slot) > 85) continue
    const r = slot.air ? (big ? 10 : 4) : big ? 3.5 : 2.4
    c.save()
    c.translate(slot.x, slot.z)
    c.rotate(Math.PI / 4)
    c.fillStyle = slot.air ? '#ffb327' : '#6fffe6'
    c.strokeStyle = slot.air ? '#fff6d1' : '#0a3444'
    c.lineWidth = big ? 1.55 : 0.8
    c.fillRect(-r, -r, 2 * r, 2 * r)
    c.strokeRect(-r, -r, 2 * r, 2 * r)
    c.restore()
  }
  if (m.pin) {
    c.beginPath()
    c.moveTo(p.x, p.z)
    c.lineTo(m.pin.x, m.pin.z)
    c.lineWidth = big ? 3 : 1.2
    c.strokeStyle = '#ff7ee2'
    c.stroke()
    c.beginPath()
    c.arc(m.pin.x, m.pin.z, big ? 11 : 4, 0, TAU)
    c.fillStyle = '#fb59c7'
    c.fill()
    c.strokeStyle = '#fff'
    c.stroke()
  }
  if (big) {
    c.shadowColor = '#08121d'
    c.shadowBlur = 4
    c.shadowOffsetY = 2
    c.fillStyle = 'white'
    c.textAlign = 'center'
    const offset = {
      Marthandam: [-18, 16],
      Kuzhithurai: [8, -28],
      Thuckalay: [-54, 22],
      'Mathoor Thotti Palam': [32, -10],
      'Thiruparappu Falls': [-12, -5],
      'Pechiparai Dam': [0, 11],
      'Padmanabhapuram Palace': [26, 7],
      Nagercoil: [3, 13],
      'Vadasery Bus Stand': [9, 7],
      Suchindram: [-49, 9],
      Marunthuvazh: [33, 0],
      'Rock Memorial': [91, 3],
      'Kural Rock': [-83, 3],
      Chinnamuttom: [13, 13],
      Vattakottai: [17, -9],
    }
    for (const t of places) {
      if (
        [
          'Thiruvattar',
          'Kuzhithurai',
          'Swamiyarmadam',
          'Azhagiyamandapam',
          'Villukuri',
          'Parvathipuram',
          'Chunkankadai',
        ].includes(t.name)
      )
        continue
      const [dx, dz] = offset[t.name] || [0, 0]
      const x = t.x + dx,
        z = t.z + dz - 9
      const special = [
        'Marthandam',
        'Vadasery Bus Stand',
        'Padmanabhapuram Palace',
        'Mathoor Thotti Palam',
        'Pechiparai Dam',
        'Thiruparappu Falls',
      ].includes(t.name)
      c.font = (special ? 24 : 21) + 'px Cond'
      c.fillStyle = special ? '#ffdf81' : '#f1faff'
      c.lineWidth = 5
      c.strokeStyle = '#0c2931'
      const label = t.name.toUpperCase()
      c.strokeText(label, x, z, 242)
      c.fillText(label, x, z, 242)
    }
    c.shadowBlur = c.shadowOffsetY = 0
  }
  for (let a of m.actors)
    if (a.id && a.alive && (a.ally || (dist(a, p) < (a.noise ? 64 : 32) && (a.visible || a.noise)))) {
      c.fillStyle = a.ally ? '#53fbe4' : '#ff453e'
      c.beginPath()
      c.arc(a.x, a.z, big ? 6.4 : 2.65, 0, TAU)
      c.fill()
      c.lineWidth = 0.65
      c.strokeStyle = '#ffeac9'
      c.stroke()
    }
  c.translate(p.x, p.z)
  c.rotate(m.angle)
  if (big) c.scale(2, 2)
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, 35, -2.12, -1.03)
  c.fillStyle = '#fffabe4f'
  c.fill()
  c.beginPath()
  c.moveTo(0, -9)
  c.lineTo(-6, 6)
  c.lineTo(0, 3.5)
  c.lineTo(6, 6)
  c.closePath()
  c.fillStyle = '#ffdb2a'
  c.lineWidth = 1.3
  c.strokeStyle = '#13222c'
  c.fill()
  c.stroke()
  c.restore()
  c.fillStyle = '#061b26aa'
  c.fillRect(5, 5, 27, 29)
  c.fillStyle = '#fff'
  c.font = '21px Cond'
  c.textAlign = 'center'
  c.fillText('N', 19, 27)
}
export function compass(a) {
  const c = $('compass').getContext('2d')
  c.clearRect(0, 0, 740, 87)
  c.textAlign = 'center'
  c.fillStyle = 'white'
  c.shadowColor = '#011321'
  c.shadowBlur = 5
  c.shadowOffsetY = 2
  const head = ((((a * 360) / TAU) % 360) + 360) % 360
  for (let i = -11; i <= 11; i++) {
    let ang = Math.round(head / 5) * 5 + i * 5,
      x = 370 + (ang - head) * 7,
      d = (ang + 360) % 360
    c.globalAlpha = clamp((367 - Math.abs(x - 370)) / 100, 0, 1)
    c.fillRect(x, 12, 2, d % 15 ? 10 : 18)
    if (d % 15 === 0) {
      c.font = (d % 45 ? '24' : '30') + 'px Cond'
      c.fillText(d % 45 ? d : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][d / 45], x, 59)
    }
  }
  c.globalAlpha = 1
  c.fillStyle = '#ffda26'
  c.beginPath()
  c.moveTo(359, 1)
  c.lineTo(381, 1)
  c.lineTo(370, 19)
  c.fill()
}

// The route card is a zoomed view of the same cached north-up map, with
// the minor loot icons suppressed so labels remain legible on a phone.
const coastalCard = { x: -128, z: 96, size: 516 }
const hillCard = { x: -72, z: -141, size: 551 }
export function routeStop(u, v, hills = false) {
  const card = hills ? hillCard : coastalCard
  const x = card.x + (u - 0.5) * card.size,
    z = card.z + (v - 0.5) * card.size
  const nearest = (hills ? hillStops : stops).reduce((a, b) =>
    dist(a, { x, z }) < dist(b, { x, z }) ? a : b,
  )
  return dist(nearest, { x, z }) < 21 ? nearest : null
}
export function routeMap(canvas, selected, hills = false) {
  const card = hills ? hillCard : coastalCard
  if (!base) atlas()
  const c = canvas.getContext('2d'),
    w = canvas.width
  c.save()
  c.translate(w / 2, w / 2)
  c.scale(w / card.size, w / card.size)
  c.translate(-card.x, -card.z)
  c.drawImage(base, -MAP_EDGE, -MAP_EDGE, MAP_EDGE * 2, MAP_EDGE * 2)
  c.fillStyle = '#071c2b7d'
  c.fillRect(-MAP_EDGE, -MAP_EDGE, MAP_EDGE * 2, MAP_EDGE * 2)
  c.beginPath()
  let start = false
  if (hills) {
    for (const { path } of climbs) {
      c.moveTo(path[0][0], path[0][1])
      for (const [x, z] of path) c.lineTo(x, z)
    }
  } else
    for (const [x, z] of trunk) {
      if (x === stops[0].x) start = true
      if (start) c.lineTo(x, z)
      if (z === stops.at(-1).z) break
    }
  c.lineJoin = c.lineCap = 'round'
  c.lineWidth = 9
  c.strokeStyle = '#112739'
  c.stroke()
  c.strokeStyle = '#ffbc43'
  c.lineWidth = 4.45
  c.stroke()
  const labels = hills
    ? [
        [2, -34],
        [-29, 28],
        [23, -32],
        [20, 43],
        [22, -27],
      ]
    : [
        [-6, -21],
        [18, -34],
        [45, -7],
        [48, -18],
        [47, -7],
        [-29, -2],
        [47, -16],
        [32, -7],
        [-34, 11],
        [25, 4],
        [-32, 4],
        [-36, 7],
      ]
  for (const [i, t] of (hills ? hillStops : stops).entries()) {
    const [dx, dz] = labels[i]
    const lit = selected === t,
      color = lit ? '#63fff3' : '#ffd47c'
    const x = t.x + dx,
      z = t.z + dz
    c.beginPath()
    c.moveTo(t.x, t.z)
    c.lineTo(x, z)
    c.lineWidth = 1.1
    c.strokeStyle = color
    c.stroke()
    c.beginPath()
    c.arc(t.x, t.z, lit ? 11 : 8.7, 0, TAU)
    c.fillStyle = color
    c.fill()
    c.strokeStyle = '#132533'
    c.lineWidth = 1.6
    c.stroke()
    c.textAlign = 'center'
    c.font = 'bold 12px Cond'
    c.fillStyle = '#14202b'
    c.fillText(i + 1, t.x, t.z + 4.1)
    c.textAlign = i === 0 ? 'center' : dx < 0 ? 'right' : 'left'
    c.font = '17px Cond'
    c.strokeStyle = '#071822'
    c.lineWidth = 4.6
    c.strokeText(t.name, x, z + 5)
    c.fillStyle = lit ? '#78ffea' : 'white'
    c.fillText(t.name, x, z + 5)
  }
  c.restore()
}
