import { CityView } from './city.js'
import { Drive, routeStops, stopFor, locality, length, market } from './corridor.js'

const arrows = {
  a: 'left',
  arrowleft: 'left',
  d: 'right',
  arrowright: 'right',
  s: 'reverse',
  arrowdown: 'reverse',
  w: 'gas',
  arrowup: 'gas',
  ' ': 'brake',
}
export function driving(close) {
  const panel = document.createElement('section')
  panel.id = 'drive'
  panel.innerHTML =
    '<canvas aria-label="City Drive"></canvas><nav><button id="leaveRoad">‹ Back</button>' +
    '<select id="visit" aria-label="Jump to a location">' +
    routeStops.map((t) => '<option value="' + t.id + '">' + t.name + '</option>').join('') +
    '</select>' +
    '<button id="resetRoad">Reset</button><button id="cameraRoad">View</button><button id="sunRoad">Dusk</button></nav>' +
    '<div id="roadInfo"><strong></strong><span></span></div><div id="meter"></div>' +
    '<div id="guideRoad">Loading streets…</div><div class="wheel"><button data-road="left" aria-label="Steer left">‹</button><button data-road="right" aria-label="Steer right">›</button></div>' +
    '<div class="pedals"><button data-road="reverse">REV</button><button data-road="brake">STOP</button><button data-road="gas">GO</button></div>'
  document.body.appendChild(panel)
  const q = (s) => panel.querySelector(s)
  const visit = q('select'),
    canvas = q('canvas'),
    guide = q('#guideRoad'),
    sun = q('#sunRoad')
  const d = new Drive(),
    keys = new Set(),
    touches = new Map()
  let view,
    drag,
    last = 0,
    hintUntil = 7
  const clear = () => {
    keys.clear()
    touches.clear()
    drag = null
    d.speed = 0
  }
  const choose = () => {
    clear()
    d.visit(visit.value)
    visit.blur()
    hintUntil = d.time + 4
  }
  q('#leaveRoad').onclick = close
  visit.onchange = choose
  q('#resetRoad').onclick = choose
  q('#cameraRoad').onclick = () => (d.camera = (d.camera + 1) % 3)
  sun.onclick = () => {
    d.night = !d.night
    sun.textContent = d.night ? 'Day' : 'Dusk'
  }
  panel.addEventListener('pointerdown', (e) => {
    const action = e.target.dataset.road
    if (action || e.target === canvas) {
      visit.blur()
      e.preventDefault()
      e.target.setPointerCapture?.(e.pointerId)
      if (action) touches.set(e.pointerId, action)
      else drag = { id: e.pointerId, x: e.clientX, a: d.orbit }
    }
  })
  panel.addEventListener('pointermove', (e) => {
    if (e.pointerId === drag?.id)
      d.orbit = drag.a + ((drag.x - e.clientX) * 5) / Math.max(innerWidth, innerHeight)
  })
  for (const ev of ['lostpointercapture', 'pointercancel', 'pointerup'])
    panel.addEventListener(ev, (e) => {
      touches.delete(e.pointerId)
      if (e.pointerId === drag?.id) drag = null
    })
  const key = (e) => {
    if (e.target === visit || e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.toLowerCase()
    if (e.type === 'keyup') {
      keys.delete(arrows[k])
      return
    }
    if (arrows[k]) {
      e.preventDefault()
      keys.add(arrows[k])
    }
    if (e.repeat) return
    if (k === 'c') q('#cameraRoad').click()
    if (k === 'n') sun.click()
    if (k === 'r') choose()
  }
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  window.addEventListener('blur', clear)
  const update = (o, t) => {
    if (o.textContent !== t) o.textContent = t
  }
  return {
    start(quality) {
      view = new CityView(canvas, quality)
      sun.hidden = !view.gl
    },
    stop() {
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', clear)
      view?.dispose()
      panel.remove()
    },
    frame(now) {
      if (!view || document.hidden) return
      if (innerWidth !== view.width || innerHeight !== view.height) view.resize(view.quality)
      if (last && now - last < 15) return
      const dt = last ? Math.min(0.125, (now - last) / 1000) : 0
      last = now
      const pressed = new Set([...keys, ...touches.values()])
      const input = {
        gas: +pressed.has('gas') - pressed.has('reverse'),
        steer: +pressed.has('right') - pressed.has('left'),
        brake: pressed.has('brake'),
        look: !!drag,
      }
      const n = Math.ceil(dt / 0.018)
      for (let i = 0; i < n; i++) d.tick(dt / n, input)
      view.draw(d)
      const { x, s, top } = d.player
      const meters =
        top && s >= 0 && s <= length && Math.abs(x) < 6
          ? 'Deck   ' + Math.round(s) + ' / 2,808 m'
          : top
            ? 'Ramp'
            : s >= 0 && s < length && Math.abs(x) < 15
              ? 'Lower road'
              : 'Street'
      update(q('#meter'), Math.round(Math.abs(d.speed) * 3.6) + ' km/h')
      update(
        q('#roadInfo strong'),
        d.distance < 10 && stopFor(d.id).landmark ? stopFor(d.id).name : locality(s, x),
      )
      update(q('#roadInfo span'), meters + '   •   ' + (d.distance / 1000).toFixed(2) + ' km travelled')
      let tip =
        d.wait > 0
          ? d.block + '  •  Reverse or steer away'
          : d.time < hintUntil
            ? matchMedia('(pointer:coarse)').matches
              ? 'Hold GO to drive  •  Drag to look around'
              : 'WASD to drive  •  Space to brake  •  C for view'
            : ''
      if (d.exit) tip = 'Hold GO for Market Road  •  Steer to take control'
      if (!tip && top && s > market - 125 && s < market - 20 && Math.abs(x) < 5)
        tip = 'Slow down  •  Left for Market Road'
      update(guide, tip)
      guide.hidden = !tip
    },
  }
}
