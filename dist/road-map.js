import { parked, point, market, crossStreets, fork, length } from './corridor.js'
import { distTo } from './streets.js'
import { Vector3 } from './three.js'

// Heading-up street inset. The same centreline and branch profiles drive the
// inset and the game. Private battle opponents never get a permanent marker.
export function roadMap(canvas, d) {
  const p = d.player,
    c = canvas.getContext('2d')
  if (!c) return
  const factor = d.car ? 1.64 : 0.91
  const box = (x, s, w, h, colour) => {
    c.fillStyle = colour
    c.fillRect(x - w / 2, -s - h / 2, w, h)
  }
  c.save()
  c.fillStyle = '#203f38'
  c.fillRect(0, 0, 192, 192)
  c.translate(96, 96)
  c.scale(factor, factor)
  c.rotate(-p.yaw)
  c.translate(-p.x, p.s)
  box(0, 3100, 1200, 240, '#27607a')
  const street = '#53646a',
    deck = p.top ? '#c9b581' : '#8b9696'
  box(0, 700, 28, 5200, street)
  for (const s of crossStreets) box(0, s, 228, 13, street)
  box(-159, market, 548, 28, street)
  box(-258, market, 13, 214, street)
  box(-380, market + 20, 86, 40, street)
  box(-45, -619, 60, 26, street)
  for (const [x, s] of parked) box(x, s, 3, 7, '#aaa58a')
  box(0, length / 2, 10, length, deck)
  box(0, -1210, 10, 360, deck)
  if (Math.abs(market - p.s) < 220)
    for (let x = -5; x >= -222; x -= 2) {
      const { width, gap, shift } = fork(x)
      for (const k of [-1, 1]) box(x, market + shift + k * (gap + width * 0.5), 2.4, width + 0.46, deck)
    }
  c.lineWidth = 1.4 / factor
  c.strokeStyle = '#edf3ef85'
  c.setLineDash([3, 4])
  c.beginPath()
  c.moveTo(0, -3330)
  c.lineTo(0, 1900)
  c.stroke()
  c.setLineDash([])
  const dot = (o, r, col) => {
    c.fillStyle = col
    c.beginPath()
    c.arc(o.x, -o.s, r / factor, 0, 2 * Math.PI)
    c.fill()
  }
  dot({ x: 0, s: -1550 }, 5, '#f99854')
  if (d.battle) {
    c.strokeStyle = '#82e8fa'
    c.beginPath()
    c.arc(-8.3, -market, d.zone, 0, 2 * Math.PI)
    c.stroke()
    for (const o of d.loot)
      if (!o.taken && distTo(p, o) < 90) dot(o, 2.8, o.kind === 'gun' ? '#f3c354' : '#79f5d5')
  } else for (const a of d.others || []) if (a?.hp) dot(a.render, 5, '#60effb')
  if (d.car) dot(d.car, 5, '#ff9d40')
  c.restore()
  c.fillStyle = '#f2fffa'
  c.strokeStyle = '#112334'
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(96, 83)
  c.lineTo(105, 105)
  c.lineTo(96, 100)
  c.lineTo(87, 105)
  c.closePath()
  c.fill()
  c.stroke()
}
export function roadLabels(layer, cam, d) {
  const list = [],
    mark = (p, title, car) => {
      const gap = distTo(d.player, p)
      if (gap > 140 || gap < 0.65) return
      const v = new Vector3(...point(p.x, p.y + 2.43, p.s)).project(cam)
      if (v.z > 1 || v.z <= 0 || Math.abs(v.x) > 0.92 || Math.abs(v.y) > 0.86) return
      list.push({ gap, title, car, x: (v.x + 1) * 50, y: (1 - v.y) * 50 })
    }
  if (!d.battle) for (const a of d.others || []) if (a?.hp) mark(a.render, a.name, false)
  if (d.car && distTo(d.car, d.player) > 4) mark(d.car, 'Car', true)
  const shown = []
  for (const o of list.sort((a, b) => a.gap - b.gap)) {
    if (shown.length === 5) break
    if (shown.some((a) => Math.abs(a.x - o.x) < 12 && Math.abs(a.y - o.y) < 6)) continue
    let label = layer.children[shown.length]
    if (!label) label = layer.appendChild(document.createElement('span'))
    label.hidden = false
    label.style.left = o.x + '%'
    label.style.top = o.y + '%'
    label.className = o.car ? 'own' : ''
    const t = o.title + ' · ' + Math.round(o.gap) + ' m'
    if (label.textContent !== t) label.textContent = t
    shown.push(o)
  }
  for (let i = shown.length; i < layer.children.length; i++) layer.children[i].hidden = true
}
