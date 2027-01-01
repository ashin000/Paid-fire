import { CityView } from './city.js'
import { Drive, routeStops, stopFor, locality, length, market, clamp } from './corridor.js'
import { closeDrop, distTo } from './streets.js'
import { weapons } from './arsenal.js'
import { roadMap, roadLabels } from './road-map.js'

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
  shift: 'sprint',
  f: 'fire',
}
export function driving(close, link = null) {
  const panel = document.createElement('section')
  const battle = !!link?.battle
  panel.id = 'drive'
  panel.innerHTML =
    '<canvas aria-label="City Drive"></canvas><div id="routeLabels"></div><nav>' +
    '<button id="leaveRoad">‹ ' +
    (link ? 'Leave' : 'Back') +
    '</button>' +
    '<select id="visit" aria-label="Jump to a location">' +
    routeStops.map((t) => '<option value="' + t.id + '">' + t.name + '</option>').join('') +
    '</select>' +
    '<button id="resetRoad">Reset</button><button id="cameraRoad">View</button><button id="sunRoad">Dusk</button>' +
    '<button id="seatRoad" title="Enter or leave a stopped car (B)">Walk</button></nav>' +
    '<div id="roadInfo"><strong></strong><span></span></div><div id="meter"></div>' +
    '<canvas id="roadRadar" width="192" height="192" aria-label="Street map"></canvas>' +
    '<div id="guideRoad">Loading streets…</div>' +
    '<div class="wheel"><button data-road="left" aria-label="Steer left">‹</button><button data-road="right" aria-label="Steer right">›</button></div>' +
    '<div class="pedals"><button data-road="reverse">REV</button><button data-road="brake">STOP</button><button data-road="gas">GO</button></div>' +
    '<div id="footPad" aria-label="Move on foot" hidden><span></span></div>' +
    '<button id="runRoad" hidden>Sprint</button>' +
    '<div id="roadBattle" hidden><div id="cityLife"></div><div id="cityRing"></div><div id="citySight"></div>' +
    '<div id="battleHand"><button id="aimRoad">Aim</button><button data-road="fire">Fire</button>' +
    '<button id="magRoad"></button></div><button id="streetLoot" hidden></button></div>'
  document.body.appendChild(panel)
  const q = (s) => panel.querySelector(s)
  const visit = q('select'),
    canvas = q('canvas'),
    guide = q('#guideRoad'),
    sun = q('#sunRoad'),
    toggle = q('#seatRoad'),
    run = q('#runRoad'),
    pad = q('#footPad'),
    camera = q('#cameraRoad'),
    aim = q('#aimRoad')
  const d = link?.drive || new Drive()
  const keys = new Set(),
    touches = new Map()
  let view,
    drag,
    last = 0,
    hintUntil = 7,
    stick = null,
    lateral = 0,
    advance = 0,
    sprint = false,
    yaw = d.player.yaw,
    pitch = 0,
    prevMap = -1,
    ended = false
  const update = (o, t) => {
    if (o.textContent !== t) o.textContent = t
  }
  const clear = () => {
    keys.clear()
    touches.clear()
    drag = stick = null
    lateral = advance = 0
    sprint = d.aim = false
    pad.firstChild.style.transform = ''
    if (!link) d.speed = 0
  }
  const changed = () => {
    clear()
    yaw = d.player.yaw
    pitch = d.pitch || 0
    d.changed = false
    hintUntil = d.time + 4
    visit.value = d.id
  }
  const choose = () => {
    clear()
    visit.blur()
    if (battle) return
    if (link) link.input('visit', visit.value)
    else {
      d.visit(visit.value)
      changed()
    }
  }
  const seat = () => {
    if (link) link.input('seat')
    else if (d.switchSeat()) changed()
  }
  const sprintToggle = () => {
    sprint = !sprint
  }
  const aimToggle = () => {
    if (battle && d.car) d.aim = !d.aim
  }
  const selectView = () => {
    if (d.car || battle) d.camera = d.camera === 0 ? 1 : 0
    else d.camera = (d.camera + 1) % 3
  }
  q('#leaveRoad').onclick = () => close()
  visit.onchange = choose
  q('#resetRoad').onclick = choose
  camera.onclick = selectView
  toggle.onclick = seat
  run.onclick = sprintToggle
  aim.onclick = aimToggle
  q('#magRoad').onclick = () => link?.input('reload')
  q('#streetLoot').onclick = () => link?.input('pickup')
  q('#roadBattle').hidden = !battle
  if (battle) {
    visit.hidden = q('#resetRoad').hidden = sun.hidden = true
    panel.classList.add('battle')
  }
  sun.onclick = () => {
    d.night = !d.night
    sun.textContent = d.night ? 'Day' : 'Dusk'
  }
  function moveStick(e) {
    const r = pad.getBoundingClientRect(),
      h = r.width * 0.36
    const dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2
    const max = Math.max(h, Math.hypot(dx, dy))
    lateral = dx / max
    advance = -dy / max
    pad.firstChild.style.transform = 'translate(' + lateral * h + 'px,' + -advance * h + 'px)'
  }
  panel.oncontextmenu = (e) => e.preventDefault()
  panel.addEventListener('pointerdown', (e) => {
    const el = e.target,
      control = el.dataset.road
    if (el === pad || control || el === canvas) {
      visit.blur()
      e.preventDefault()
      el.setPointerCapture?.(e.pointerId)
      if (el === pad) {
        stick = e.pointerId
        moveStick(e)
        return
      }
      if (control) touches.set(e.pointerId, control)
      if (el === canvas && e.pointerType === 'mouse' && battle && d.car) {
        if (e.button === 2) {
          aimToggle()
          return
        }
        if (e.button === 0) touches.set(e.pointerId, 'fire')
      }
      if (!control || control === 'fire') drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: d.orbit }
    }
  })
  const turn = (dx, dy) => {
    const factor = (d.aim ? 1.65 : 4.2) / Math.max(innerWidth, innerHeight)
    yaw += dx * factor
    pitch = clamp(pitch - dy * factor, -0.74, 0.76)
  }
  panel.addEventListener('pointermove', (e) => {
    if (e.pointerId === stick) return moveStick(e)
    if (e.pointerId === drag?.id) {
      if (d.car) {
        turn(e.clientX - drag.x, e.clientY - drag.y)
        drag.x = e.clientX
        drag.y = e.clientY
      } else d.orbit = drag.a + ((drag.x - e.clientX) * 5) / Math.max(innerWidth, innerHeight)
    } else if (d.car && battle && e.target === canvas && e.pointerType === 'mouse')
      turn(e.movementX, e.movementY)
  })
  for (const ev of ['lostpointercapture', 'pointercancel', 'pointerup'])
    panel.addEventListener(ev, (e) => {
      touches.delete(e.pointerId)
      if (e.pointerId === drag?.id) drag = null
      if (e.pointerId === stick) {
        stick = null
        advance = lateral = 0
        pad.firstChild.style.transform = ''
      }
    })
  const key = (e) => {
    const k = e.key.toLowerCase()
    if (e.type === 'keyup') {
      keys.delete(arrows[k])
      keys.delete(k)
      return
    }
    if (e.target === visit || e.ctrlKey || e.metaKey || e.altKey) return
    if (arrows[k]) {
      e.preventDefault()
      keys.add(arrows[k])
      keys.add(k)
    }
    if (e.repeat) return
    if (k === 'c') selectView()
    if (k === 'n' && !sun.hidden) sun.click()
    if (k === 'r') battle ? link.input('reload') : choose()
    if (k === 'b') seat()
    if (k === 'e') aimToggle()
    if (k === 'g' && battle) link.input('pickup')
  }
  const blur = () => {
    clear()
    if (link) {
      link.controls = { brake: true }
      link.input()
    }
  }
  const visibility = () => {
    if (document.hidden) blur()
  }
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  window.addEventListener('blur', blur)
  document.addEventListener('visibilitychange', visibility)
  function hud(now) {
    const { x, s, top } = d.player
    const walking = !!d.car,
      dead = d.self?.hp === 0
    const nearest = walking ? distTo(d.player, d.car) : 0
    const zoneDistance = Math.hypot(x + 8.3, s - market)
    const outside = battle && zoneDistance > d.zone
    const meters =
      top && s >= 0 && s <= length && Math.abs(x) < 6
        ? 'Deck   ' + Math.round(s) + ' / 2,808 m'
        : top
          ? 'Ramp'
          : s >= 0 && s < length && Math.abs(x) < 15
            ? 'Lower road'
            : 'Street'
    update(
      q('#meter'),
      walking ? 'Car · ' + Math.round(nearest) + ' m' : Math.round(Math.abs(d.speed) * 3.6) + ' km/h',
    )
    update(
      q('#roadInfo strong'),
      d.distance < 10 && stopFor(d.id).landmark ? stopFor(d.id).name : locality(s, x),
    )
    update(
      q('#roadInfo span'),
      meters +
        '   •   ' +
        (link
          ? d.alive + (battle ? ' alive' : ' exploring')
          : (d.distance / 1000).toFixed(2) + ' km travelled'),
    )
    update(toggle, walking ? 'Get in' : 'Walk')
    update(camera, walking ? (d.camera ? 'Chase' : 'Eyes') : 'View')
    for (const selector of ['.wheel', '.pedals']) q(selector).hidden = walking || dead
    pad.hidden = run.hidden = !walking || dead
    toggle.disabled = dead
    run.setAttribute('aria-pressed', String(sprint))
    if (now - prevMap > 90 || prevMap < 0) {
      roadMap(q('#roadRadar'), d)
      prevMap = now
    }
    roadLabels(q('#routeLabels'), view.camera, d)
    let tip =
      d.wait > 0
        ? d.block
        : d.time < hintUntil
          ? walking
            ? 'Drag to look  •  Move with the stick or WASD'
            : matchMedia('(pointer:coarse)').matches
              ? 'Hold GO to drive  •  Stop to walk'
              : 'WASD to drive  •  Space to brake  •  B to walk'
          : ''
    if (d.exit) tip = 'Hold GO for Market Road  •  Steer to take control'
    if (!walking && !tip && top && s > market - 125 && s < market - 20 && Math.abs(x) < 5)
      tip = 'Slow down  •  Left for Market Road'
    if (walking && nearest > 3.85 && !battle && !tip) {
      const rel = Math.atan2(d.car.x - x, d.car.s - s) - d.player.yaw
      tip =
        'Car  ' +
        ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round((rel * 4) / Math.PI) + 8) % 8] +
        '  ' +
        Math.round(nearest) +
        ' m'
    }
    if (battle) {
      const me = d.self,
        w = weapons[me.gun]
      const loot = walking && closeDrop(d.player, d.loot)
      q('#streetLoot').hidden = !loot || dead
      if (loot)
        update(
          q('#streetLoot'),
          (loot.kind === 'gun'
            ? weapons[loot.gun].name
            : loot.kind === 'vest'
              ? 'Armour +60'
              : 'Medkit +65') + '  ·  Take',
        )
      q('#battleHand').hidden = !walking || dead
      q('#citySight').hidden = !walking || dead
      panel.classList.toggle('scope', !!d.aim)
      panel.classList.toggle('hit', !!d.hit)
      panel.classList.toggle('hurt', !!d.hurt || outside)
      aim.setAttribute('aria-pressed', String(!!d.aim))
      update(q('#cityLife'), me.hp + ' HP   •   ' + me.armor + ' armour   •   ' + me.kills + ' KOs')
      update(q('#cityRing'), 'Zone ' + d.zone + ' m')
      update(q('#magRoad'), me.reload ? 'Reloading' : w.name + '   ' + me.ammo + ' / ' + w.capacity)
      if (d.warm > 0) tip = 'Battle starts in ' + Math.ceil(d.warm)
      else if (dead) tip = 'Eliminated  •  ' + d.alive + ' remaining'
      else if (outside) {
        const a = Math.atan2(-8.3 - x, market - s) - d.player.yaw
        tip =
          'Safe zone  ' +
          ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round((a * 4) / Math.PI) + 8) % 8] +
          '  ' +
          Math.ceil(zoneDistance - d.zone) +
          ' m'
      } else if (!walking && !tip) tip = 'Stop and get out to fire'
    }
    update(guide, tip)
    guide.hidden = !tip
  }
  return {
    start(quality) {
      view = new CityView(canvas, quality)
      sun.hidden = battle || !view.gl
    },
    stop() {
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', blur)
      document.removeEventListener('visibilitychange', visibility)
      view?.dispose()
      panel.remove()
    },
    frame(now) {
      if (!view || ended || document.hidden) return
      if (link?.result) {
        ended = true
        close(link.result)
        return
      }
      if (innerWidth !== view.width || innerHeight !== view.height) view.resize(view.quality)
      if (last && now - last < 15) return
      const dt = last ? Math.min(0.125, (now - last) / 1000) : 0
      last = now
      if (d.changed) changed()
      const pressed = new Set([...keys, ...touches.values()])
      const walking = !!d.car
      if (walking) {
        yaw += (+keys.has('arrowright') - keys.has('arrowleft')) * dt * 2.17
        pitch = clamp(pitch + (+keys.has('arrowup') - keys.has('arrowdown')) * dt, -0.74, 0.76)
      }
      const input = {
        gas: walking
          ? clamp(+keys.has('w') - keys.has('s') + advance, -1, 1)
          : +pressed.has('gas') - pressed.has('reverse'),
        steer: walking
          ? clamp(+keys.has('d') - keys.has('a') + lateral, -1, 1)
          : +pressed.has('right') - pressed.has('left'),
        brake: pressed.has('brake'),
        look: !!drag,
        sprint: sprint || pressed.has('sprint'),
        yaw,
        pitch,
        fire: walking && pressed.has('fire'),
        aim: !!d.aim,
      }
      if (link) link.tick(dt, input)
      else {
        const n = Math.ceil(dt / 0.018)
        for (let i = 0; i < n; i++) d.tick(dt / n, input)
      }
      view.draw(d, dt)
      hud(now)
    },
  }
}
