import { driving } from './drive.js'
import { junction } from './interchange.js'
import { stops as coastalStops, hillStops } from './roads.js'
import { items, weapons, MAX_HP, MAX_ARMOR } from './arsenal.js'
import { ORIGIN, Friends, OnlineMatch, roomCode } from './online.js'
import { $, icon, silhouette, embers, map, compass, routeMap, routeStop } from './graphics.js'
import { sees, dist, placeAt, clamp, face, diff, landings, MAP_EDGE, openPoint, shore } from './island.js'
import { Match } from './match.js'
import { View } from './view.js'

const q = (s) => document.querySelector(s),
  click = (id, fn) => ($(id).onclick = fn),
  clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
const profile = {
  name: 'Scout',
  xp: 0,
  wins: 0,
  played: 0,
  kills: 0,
  sound: true,
  sensitivity: 1,
  quality: 'high',
  weather: 'dynamic',
  assist: true,
}
try {
  Object.assign(profile, JSON.parse(localStorage.getItem('last-shore.v1') || '{}'))
} catch {}
function save() {
  try {
    localStorage.setItem('last-shore.v1', JSON.stringify(profile))
  } catch {}
  $('username').textContent = profile.name
  $('level').textContent = 'LV. ' + (1 + Math.floor(profile.xp / 500))
  $('xp').style.width = (profile.xp % 500) / 5 + '%'
  $('sound').innerHTML = '<i>' + icon(profile.sound ? 'sound' : 'muted') + '</i>'
  $('sound').setAttribute('aria-label', profile.sound ? 'Mute sounds' : 'Enable sounds')
}
save()
let ac, noise
function enableSound() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)()
      noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.35), ac.sampleRate)
      const ar = noise.getChannelData(0)
      for (let i = 0; i < ar.length; i++) ar[i] = Math.random() * 2 - 1
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {})
  } catch {}
}
function sound(f = 460, length = 0.066, level = 0.06, kind = 'sine', end = 0, offset = 0) {
  if (!profile.sound || !ac) return
  let t = ac.currentTime + offset,
    g = ac.createGain(),
    o
  if (kind === 'noise') {
    o = ac.createBufferSource()
    o.buffer = noise
    let filter = ac.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = f
    o.connect(filter)
    filter.connect(g)
  } else {
    o = ac.createOscillator()
    o.type = kind
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(end || f * 0.61, t + length)
    o.connect(g)
  }
  g.connect(ac.destination)
  g.gain.setValueAtTime(level, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  o.start(t)
  o.stop(t + length + 0.01)
}
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('button')) {
      enableSound()
      sound(630, 0.052, 0.033, 'triangle')
    }
  },
  true,
)
let m = null,
  view = null,
  roam = false,
  page = '',
  playing = false,
  loading = false,
  last = 0,
  noticeTimer
let touch =
  (typeof ANDROID_BUILD !== 'undefined' && ANDROID_BUILD) ||
  matchMedia('(pointer:coarse)').matches ||
  (navigator.maxTouchPoints > 0 && !matchMedia('(pointer:fine)').matches)
function notice(text) {
  $('notice').textContent = text
  $('notice').hidden = false
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => ($('notice').hidden = true), 6200)
}
click('sound', () => {
  profile.sound = !profile.sound
  save()
})
if (!document.fullscreenEnabled) $('fullscreen').hidden = true
click('fullscreen', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notice('Fullscreen unavailable in this browser')
  }
})
document.addEventListener('fullscreenchange', () => {
  const on = !!document.fullscreenElement
  $('fullscreen').innerHTML = '<i>' + icon(on ? 'shrink' : 'expand') + '</i>'
  $('fullscreen').setAttribute('aria-label', on ? 'Exit fullscreen' : 'Enter fullscreen')
  resize()
})
let landing = 0
click('landing', () => chooseSite(false))
function chooseSite(travel) {
  dialog(
    'landingMenu',
    travel ? 'Travel around Kumari' : 'Choose a drop site',
    '<div class="siteGrid">' +
      landings
        .map(({ name, detail }, i) =>
          btn('site' + i, '<span>' + name + '</span><small>' + detail + '</small>', !travel && i === landing),
        )
        .join('') +
      '</div>',
  )
  landings.forEach(({ name }, i) =>
    click('site' + i, () => {
      if (travel) {
        if (m?.travel(i)) view.reset()
        resume()
        return
      }
      landing = i
      set(q('#landing span'), name)
      closeDialog()
    }),
  )
}
function choose(free) {
  roam = free
  $('roam').setAttribute('aria-pressed', String(free))
  $('royale').setAttribute('aria-pressed', String(!free))
  $('countText').textContent = free ? 'No enemies' : '1 + 49 bots'
  q('#play span').textContent = free ? 'Explore Kumari' : 'Start match'
}
click('roam', () => choose(true))
click('royale', () => choose(false))
function dialog(id, title, html) {
  playing = false
  page = id
  $('modal').classList.toggle('tactical', id === 'map')
  $('modal').classList.toggle('aerial', id === 'aerial')
  if (m) $('hud').hidden = id === 'aerial'
  $('modal').classList.toggle('sites', id === 'landingMenu')
  $('modal').classList.toggle('social', id === 'room' || id === 'friends')
  clearInput()
  if (document.pointerLockElement) document.exitPointerLock?.()
  $('dialogTitle').textContent = title
  $('panel').innerHTML = html
  $('close').hidden = id === 'result'
  $('modal').hidden = false
  q('#modal section').scrollTop = 0
}
let drive = null
async function startDrive(link = null) {
  if (loading || drive || playing || m?.online) return
  page = 'drive'
  $('modal').hidden = true
  $('home').hidden = true
  $('hud').hidden = true
  const session = (drive = driving((result) => leaveCity(link, result), link))
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  if (session !== drive) return
  try {
    session.start(profile.quality)
  } catch (error) {
    console.error(error)
    closeDialog()
    notice('Could not load City Drive. Try Performance graphics.')
  }
}
click('cityDrive', () => startDrive())
function leaveCity(link, result) {
  drive?.stop()
  drive = null
  page = ''
  if (m) return mapDialog()
  $('home').hidden = false
  if (!link) return
  friends.close()
  if (result) {
    const won = result.winner === link.names[link.me]
    const message = link.battle
      ? won
        ? 'Victory'
        : result.winner
          ? safe(result.winner) + ' won'
          : 'Draw'
      : 'Drive ended'
    dialog(
      'cityResult',
      message,
      '<p>' +
        (link.battle
          ? 'Eliminations · ' + link.drive.self.kills + ' &nbsp; Hits · ' + link.drive.self.hits
          : 'The other drivers have left the room.') +
        '</p>' +
        btn('meet', 'Play with friends', true) +
        btn('cityHome', 'Home'),
    )
    click('meet', () => openFriends())
    click('cityHome', closeDialog)
  }
}
function closeDialog() {
  if (page === 'drive') return leaveCity(friends.game)
  if (page === 'aerial' || page === 'route') return mapDialog()
  if (page === 'room' || page === 'friends') friends.close()
  if (m?.result) return
  if (page === 'pause' || page === 'map' || (page === 'landingMenu' && m?.roam)) return resume()
  if (m) return pause()
  $('modal').hidden = true
  page = ''
}
click('close', closeDialog)
$('modal').onclick = (e) => {
  if (e.target === $('modal')) closeDialog()
}
const row = (a, b) => '<div class="pair"><span>' + a + '</span><b>' + b + '</b></div>'
const btn = (id, label, primary = false) =>
  '<button class="' + (primary ? 'cta' : 'secondary') + '" id="' + id + '">' + label + '</button>'
const safe = (name) => String(name).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
let preferred = 'royale'
const friends = new Friends({
  events,
  room: showParty,
  start: (game) => start(game),
  street: (link) => startDrive(link),
  error: (message) => {
    if (drive) leaveCity(null)
    if (m?.result) {
      $('again').textContent = 'New room'
      return
    }
    lobby()
    openFriends('', message)
  },
})
function openFriends(code = '', error = '') {
  dialog(
    'friends',
    code ? 'Join friends' : 'Play with friends',
    '<p id="socialError" role="alert"></p><div class="partyGrid"><div>' +
      '<label id="socialInput">Call sign<input type="text" id="callsign" autocomplete="off" maxlength="14"></label>' +
      '<div class="socialModes">' +
      btn('royaleRoom', 'Royale') +
      btn('versus', 'Versus') +
      btn('coop', 'Co-op') +
      btn('driveRoom', 'City Drive') +
      btn('clash', 'City Battle') +
      '</div>' +
      '<p class="rule" id="description"></p></div><div>' +
      btn('create', 'Create room', !code) +
      '<p class="rule">Have an invite?</p>' +
      '<div class="inviteRow"><input id="joinCode" aria-label="Room code or link" autocomplete="off" type="text" placeholder="Code or link">' +
      btn('join', 'Join', !!code) +
      '</div>' +
      '<p id="socialMsg" role="status"></p></div></div>',
  )
  $('callsign').value = profile.name
  $('joinCode').value = code
  $('socialError').textContent = error
  function select(mode) {
    preferred = mode
    for (const k of ['royale', 'versus', 'coop', 'drive', 'clash'])
      $(k === 'royale' ? 'royaleRoom' : k === 'drive' ? 'driveRoom' : k).setAttribute(
        'aria-pressed',
        String(mode === k),
      )
    $('description').textContent =
      mode === 'drive'
        ? '2–50 friends. Drive or walk together along the full flyover. Choose a stop to meet up.'
        : mode === 'clash'
          ? '2–50 friends. Fight on foot, take cover and drive to the safe zone. Last player standing wins.'
          : mode === 'royale'
            ? '2–50 players. Bots fill open spots for a 50-player battle.'
            : mode === 'versus'
              ? '2–50 players. Friends only. Last player standing wins.'
              : '2–6 friends vs 10 bots. Fight together to clear the district.'
  }
  click('royaleRoom', () => select('royale'))
  click('driveRoom', () => select('drive'))
  click('clash', () => select('clash'))
  select(preferred)
  for (const k of ['versus', 'coop']) click(k, () => select(k))
  function connect(join) {
    const target = join ? roomCode($('joinCode').value) : ''
    if (join && !target) {
      $('socialError').textContent = 'Enter the six-character code or paste an invite link.'
      return
    }
    profile.name = $('callsign').value.trim() || 'Scout'
    save()
    $('create').disabled = $('join').disabled = true
    $('socialMsg').textContent = join ? 'Joining room…' : 'Creating room…'
    $('socialError').textContent = ''
    try {
      friends.connect(target, preferred, profile.name)
    } catch {
      openFriends(target, 'Could not connect. Please retry.')
    }
  }
  click('create', () => connect(false))
  click('join', () => connect(true))
  $('joinCode').onkeydown = (e) => {
    if (e.key === 'Enter' && !$('join').disabled) connect(true)
  }
}
function showParty({ code, mode, me, names }) {
  preferred = mode
  const host = me === 0,
    ready = names.length >= 2
  dialog(
    'room',
    mode === 'drive'
      ? 'City Drive'
      : mode === 'clash'
        ? 'City Battle'
        : mode === 'coop'
          ? 'Co-op squad'
          : mode === 'royale'
            ? 'Royale room'
            : 'Versus room',
    '<div class="partyGrid"><div><div class="partyHeader"><div>Room code<br><b id="partyCode"></b></div><small id="count"></small></div>' +
      '<div class="inviteRow">' +
      btn('share', 'Invite') +
      btn('copy', 'Copy link') +
      '</div>' +
      '<p class="rule">Share the code or link. Friends can join in their browser or the app.</p>' +
      '<p id="socialMsg" role="status"></p></div><div><div id="roster"></div>' +
      btn(
        'launch',
        host
          ? ready
            ? mode === 'drive'
              ? 'Start drive'
              : 'Start match'
            : 'Waiting for friends'
          : 'Waiting for host',
        true,
      ) +
      '</div></div>',
  )
  $('count').textContent = names.length + (mode === 'coop' ? ' / 6' : ' / 50')
  $('partyCode').textContent = code
  names.forEach((name, i) => {
    const member = document.createElement('div')
    member.className = 'member'
    const user = document.createElement('b'),
      role = document.createElement('span')
    user.textContent = name
    role.textContent = [i === me ? 'You' : '', i === 0 ? 'Host' : ''].filter(Boolean).join(' · ') || 'Ready'
    member.append(user, role)
    $('roster').append(member)
  })
  $('launch').disabled = !host || !ready
  click('launch', () => {
    friends.send({ type: 'start' })
    $('launch').disabled = true
  })
  const url = ORIGIN + '/?room=' + code
  const feedback = (text) => {
    if ($('socialMsg')) $('socialMsg').textContent = text
  }
  async function copy() {
    try {
      if (window.ShoreInvite) window.ShoreInvite.copy(code)
      else await navigator.clipboard.writeText(url)
      feedback('Invite link copied')
    } catch {
      feedback(url)
    }
  }
  click('copy', copy)
  click('share', async () => {
    if (window.ShoreInvite) return window.ShoreInvite.share(code)
    if (!navigator.share) return copy()
    try {
      await navigator.share({ title: 'Last Shore', text: 'Join my Last Shore room · ' + code, url })
    } catch (e) {
      if (e.name !== 'AbortError') copy()
    }
  })
}
click('friends', () => openFriends())

function help() {
  let tips = touch
    ? row('Move', 'Left joystick') +
      row('Sprint', 'Tap to run · Tap again to stop') +
      row('Turn', 'Drag on the right') +
      row('Shoot & steer', 'Hold and drag fire') +
      row('Scope / Jump', 'Scope ring / Jump icon') +
      row('Crouch / Prone', 'Tap pose again to stand') +
      row('Free look', 'Drag the eye button') +
      row('Loot gun', 'Tap the weapon card') +
      row('Switch guns', 'Tap ammo panel') +
      row('Heal / Reload', 'Medkit / Circle button') +
      row('View district', 'Tap the map')
    : row('Move / Sprint', 'WASD / Shift') +
      row('Look', 'Mouse or drag · Arrows') +
      row('Crouch / Prone', 'C / Z') +
      row('Look around', 'Hold V and move mouse') +
      row('Fire / Scope', 'Left click or F / Right click or E') +
      row('Jump / Fast drop', 'Space') +
      row('Reload / Medkit', 'R / H') +
      row('Loot gun', 'G') +
      row('Switch guns', 'Q or 1 / 2') +
      row('Map / Pause', 'M / Esc or P')
  dialog(
    'help',
    'How to play',
    '<p><b>Solo Royale</b> pits you against 49 bots. Stay inside the white circle and survive. The dotted ring marks the next safe zone. Red dots show nearby threats.</p><p><b>Free Roam</b> lets you explore without enemies or a time limit. After landing, open the map and choose Travel to a landmark to visit another site.</p><p><b>City Drive</b> works offline or in a private room. Pick a street in the top menu. Hold GO or W to accelerate, steer with the arrows and tap View or press C for a bird’s-eye view. Use Reset or R to return to the start of that stop. Stop and choose Walk or press B. Return to the orange car marker to get back in. Dusk uses hardware graphics.</p><p><b>City Battle</b> is for 2–50 friends. Drag to look, hold fire to shoot, tap Aim to zoom and tap the ammo card to reload. On PC use arrows to aim, F to shoot, E for the optic, R to reload and G to pick up gear. Stay inside the shrinking circle. Cars give some protection.</p><p><b>Play with friends</b> supports up to 50 players in Royale or Versus. Invite by link or code. Co-op supports 2–6 friends. Online matches continue while you open the menu.</p><h3>' +
      (touch ? 'Touch controls' : 'Desktop controls') +
      '</h3>' +
      tips +
      '<h3>Supplies</h3><p>Tap a weapon card to trade your primary gun. Find two different new guns for 60 bonus XP per battle. Gold diamonds mark Monsoon airdrops. Supplies collect automatically as you walk over them. The pistol has unlimited spare ammo.</p><p style="color:#46ceff">Blue · Armor</p><p style="color:#58eda8">Green · Medkit</p><p style="color:#ffca49">Gold · Primary ammo</p><p style="color:#c991ff">Purple · Damage +10%</p>' +
      '<h3>Terrain</h3><p>District distances and elevations are compressed. Terrain Tiles by Mapzen via AWS Open Data. SRTM and GMTED2010 courtesy of the U.S. Geological Survey. ETOPO1 by NOAA.</p>' +
      btn('done', 'Got it', true),
  )
  click('done', closeDialog)
}
click('how', help)
function settings() {
  dialog(
    'settings',
    'Settings',
    '<label>Sound effects<input id="sfx" type="checkbox"></label><label>Aim assist<input id="assist" type="checkbox"></label><label>Look sensitivity<input id="sense" type="range" min="0.35" max="2.2" step="0.05"></label><label>Graphics<select id="quality"><option value="auto">Balanced</option><option value="low">Performance</option><option value="high">Ultra · HD</option></select></label><label>Weather<select id="weather"><option value="dynamic">Dynamic</option><option value="clear">Sunny</option><option value="overcast">Overcast</option><option value="sunset">Sunset</option><option value="rain">Monsoon</option></select></label>' +
      btn('done', 'Done', true),
  )
  $('sfx').checked = profile.sound
  $('assist').checked = profile.assist
  $('sense').value = profile.sensitivity
  $('quality').value = profile.quality
  $('weather').value = profile.weather
  $('weather').onchange = (e) => {
    profile.weather = e.target.value
    save()
    resize()
  }
  $('sfx').onchange = (e) => {
    profile.sound = e.target.checked
    save()
    sound()
  }
  $('assist').onchange = (e) => {
    profile.assist = e.target.checked
    if (m) m.assist = profile.assist
    save()
  }
  $('sense').oninput = (e) => {
    profile.sensitivity = Number(e.target.value)
    save()
  }
  $('quality').onchange = (e) => {
    profile.quality = e.target.value
    save()
    resize()
  }
  click('done', closeDialog)
}
click('settings', settings)
const stat = (n, s) => '<span><b>' + n + '</b>' + s + '</span>'
click('profile', () => {
  dialog(
    'profile',
    'Player record',
    '<p>Call sign</p><input id="name" type="text" aria-label="Call sign" autocomplete="off" maxlength="14"><div class="summary">' +
      stat(profile.played, 'Matches') +
      stat(profile.wins, 'Wins') +
      stat(profile.kills, 'Eliminations') +
      '</div><p>Level ' +
      (1 + Math.floor(profile.xp / 500)) +
      ' · ' +
      (profile.xp % 500) +
      ' / 500 XP</p><p>Finish a match for 25 XP, plus 30 per elimination and 100 per win. Progress stays in this browser.</p>' +
      btn('done', 'Save', true),
  )
  $('name').value = profile.name
  click('done', () => {
    profile.name = $('name').value.trim() || profile.name
    save()
    closeDialog()
  })
  $('name').onkeydown = (e) => {
    if (e.key === 'Enter') $('done').click()
  }
})
function pause() {
  if (!m || m.result) return
  dialog(
    'pause',
    m.online ? 'Match continues' : 'Paused',
    '<p>Kanyakumari · ' +
      (m.online
        ? m.coop
          ? 'Online Co-op'
          : m.royale
            ? 'Online Royale'
            : 'Online Versus'
        : roam
          ? 'Free Roam'
          : 'Solo Royale') +
      ' · ' +
      clock(m.time) +
      '</p>' +
      btn('resume', 'Resume', true) +
      btn('config', 'Settings') +
      btn('guide', 'How to play') +
      btn('leave', 'Return to lobby'),
  )
  click('resume', resume)
  click('config', settings)
  click('guide', help)
  click('leave', lobby)
}
click('pause', pause)
function roadGuide(hills = false) {
  const stops = hills ? hillStops : coastalStops
  const visit = hills && m.roam && !m.online && m.active
  dialog(
    'map',
    hills ? 'Hill roads' : 'Coastal route',
    '<canvas width="1024" height="1024" id="bigmap"></canvas><div id="mapGuide"><p>' +
      (hills ? 'Select a mountain viewpoint' : 'Marthandam to Kanniyakumari') +
      '</p>' +
      '<select id="routeChoice" aria-label="Route stop">' +
      stops.map((s, i) => '<option value="' + i + '">' + (i + 1) + ' · ' + s.name + '</option>').join('') +
      '</select><p id="roadDistance"></p>' +
      (visit
        ? btn('visitHill', 'Travel here', true) + btn('pinRoad', 'Mark stop')
        : btn('pinRoad', 'Mark stop', true)) +
      btn('done', 'Back to map') +
      '</div>',
  )
  page = 'route'
  const choice = $('routeChoice'),
    full = $('bigmap')
  const pin = m.pin || m.me
  choice.value = String(stops.indexOf(stops.reduce((a, b) => (dist(a, pin) < dist(b, pin) ? a : b))))
  if (visit) {
    choice.value = '0'
    click('visitHill', () => {
      if (m.travel(+choice.value, true)) view.reset()
      resume()
    })
  }
  function redraw() {
    const target = stops[+choice.value]
    routeMap(full, target, hills)
    set($('roadDistance'), Math.round(dist(m.me, target)) + ' m away · game distance')
  }
  full.onclick = (e) => {
    const r = full.getBoundingClientRect()
    const hit = routeStop((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, hills)
    if (hit) {
      choice.value = String(stops.indexOf(hit))
      redraw()
    }
  }
  choice.onchange = redraw
  redraw()
  click('pinRoad', () => {
    const t = stops[+choice.value]
    m.pin = { x: t.x, z: t.z }
    resume()
  })
  click('done', mapDialog)
}
let photoView = 0
function aerial() {
  if (!m?.roam || m.online || !m.active) return
  dialog(
    'aerial',
    'Aerial view',
    btn('angle', 'Change angle') + btn('toMap', 'Map') + btn('done', 'Resume', true),
  )
  photoView = 0
  click('angle', () => {
    photoView = (photoView + 1) % 4
  })
  click('toMap', mapDialog)
  click('done', resume)
}
function aerialFrame() {
  const p = m.me,
    fly = dist(p, junction) < 63
  const focus = fly ? junction : p
  const u = focus.x,
    v = focus.z + (fly ? 14.8 : 0)
  const yaw = photoView === 0 ? Math.PI : 1.31 + ((photoView - 1) * Math.PI * 2) / 3
  const top = photoView === 0,
    d = top ? 0 : 43
  // Free Roam is paused. This camera never changes a shot, position or the server state.
  const framing = clamp((1.7 * innerHeight) / innerWidth, 1, 1.9)
  if (fly && photoView === 1) {
    view.draw(m, 0, {
      x: focus.x + 61,
      y: focus.y + 29.5,
      z: focus.z + 5,
      yaw: -1.535,
      pitch: -0.323,
      fov: 37 * framing,
    })
    return
  }
  view.draw(m, 0, {
    x: u - Math.sin(yaw) * d,
    y: focus.y + (top ? (fly ? 59 : 78) * framing : 39 * framing),
    z: v + Math.cos(yaw) * d,
    yaw,
    pitch: top ? -1.569 : -Math.atan2(34 * framing, d),
    fov: top && fly ? 54 : 57,
  })
}
function mapDialog() {
  if (!m || m.result) return
  dialog(
    'map',
    'Kanyakumari',
    '<canvas width="1024" height="1024" id="bigmap"></canvas><div id="mapGuide">' +
      '<div class="mapkey"><span>Weapons</span><span>Airdrops</span></div>' +
      (roam ? '' : '<p>Stay in the white ring. The dashed ring is the next zone.</p>') +
      '<p id="routeTip"></p>' +
      '<div class="viewTools"><button id="highway">Road guide</button><button id="passes">Hill roads</button>' +
      (m.roam && !m.online && m.active
        ? '<button id="airView">Aerial view</button><button id="cityTrip">City Drive</button>'
        : '') +
      '</div>' +
      (roam
        ? ''
        : '<p class="challenge">Find 2 new guns · ' + Math.min(2, discoveries()) + '/2 · +60 XP</p>') +
      (m.roam && !m.online && m.active ? btn('travel', 'Travel to a landmark', true) : '') +
      btn('done', 'Resume', !m.roam) +
      '</div>',
  )
  if ($('cityTrip')) click('cityTrip', () => startDrive())
  if ($('travel')) click('travel', () => chooseSite(true))
  click('highway', () => roadGuide())
  click('passes', () => roadGuide(true))
  if ($('airView')) click('airView', aerial)
  const full = $('bigmap')
  function redraw() {
    map(full, m, true)
    set(
      $('routeTip'),
      m.pin
        ? 'Pin · ' + Math.round(dist(m.pin, m.me)) + ' m away. Tap the sea to clear.'
        : 'Tap a destination to mark it.',
    )
  }
  redraw()
  full.onclick = (e) => {
    const r = full.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width - 0.5) * MAP_EDGE * 2,
      z = ((e.clientY - r.top) / r.height - 0.5) * MAP_EDGE * 2
    m.pin = shore(x, z) < 1 || (m.pin && dist(m.pin, { x, z }) < 21) ? null : openPoint(x, z)
    redraw()
  }
  click('done', resume)
}
click('mini', mapDialog)
function finished() {
  const res = m.result,
    reward = 25 + (discoveries() >= 2 ? 60 : 0) + 30 * m.me.kills + (res.win ? 100 : 0)
  profile.played++
  profile.xp += reward
  profile.kills += m.me.kills
  if (res.win) profile.wins++
  save()
  sound(res.win ? 360 : 155, 0.62, 0.11, 'triangle', res.win ? 1080 : 42)
  dialog(
    'result',
    res.win ? (m.coop ? 'Squad victory' : 'Victory') : m.coop ? 'Squad down' : 'Eliminated',
    '<p>' +
      (res.win
        ? m.coop
          ? 'Your squad cleared the district.'
          : 'You’re the last survivor on Kanyakumari.'
        : 'Taken out by ' + safe(res.by)) +
      '</p><div class="summary">' +
      stat('#' + res.rank, 'Place') +
      stat(m.me.kills, 'Eliminations') +
      stat(clock(m.time), 'Time') +
      '</div><p>+' +
      reward +
      ' XP · ' +
      (m.shots ? Math.round((100 * m.hits) / m.shots) : 0) +
      '% accuracy</p>' +
      (discoveries() >= 2 ? '<p>Arsenal challenge complete · 60 bonus XP included</p>' : '') +
      btn('again', m.online ? 'Back to room' : 'Play again', true) +
      btn('leave', 'Return to lobby'),
  )
  click('again', () => {
    if (!m.online) return start()
    friends.game = null
    lobby(true)
    if (friends.room) showParty(friends.room)
    else openFriends()
  })
  click('leave', lobby)
}
function lobby(keepRoom = false) {
  if (keepRoom !== true) friends.close()
  playing = false
  page = ''
  m = null
  clearInput()
  $('modal').hidden = true
  $('hud').hidden = true
  $('world').hidden = true
  $('home').hidden = false
  if (document.pointerLockElement) document.exitPointerLock?.()
}
function resume() {
  $('hud').hidden = false
  page = ''
  $('modal').hidden = true
  playing = true
  last = performance.now()
  lockMouse()
}
async function start(game) {
  if (loading) return
  loading = true
  $('play').disabled = true
  q('#play span').textContent = 'Loading Kumari…'
  $('notice').hidden = true
  enableSound()
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  try {
    if (game instanceof OnlineMatch && game !== friends.game) return
    if (!view) {
      view = await View.create($('world'), (stage) => {
        q('#play span').textContent = stage + '…'
      })
      if (game instanceof OnlineMatch && game !== friends.game) return
    }
    view.reset()
    m = game instanceof OnlineMatch ? game : new Match(roam, events, Date.now(), landing)
    if (m.online) roam = false
    m.assist = profile.assist
    page = ''
    clearInput()
    hitTime = hurtTime = msgTime = lastMap = 0
    feed = []
    info = ''
    $('home').hidden = true
    $('hud').hidden = false
    $('world').hidden = false
    $('modal').hidden = true
    $('hud').classList.toggle('mobile', touch)
    resize()
    playing = true
    last = performance.now()
    lockMouse()
  } catch (e) {
    console.error(e)
    lobby()
    notice('Could not start the renderer. Reload the page and try again.')
  } finally {
    loading = false
    $('play').disabled = false
    choose(roam)
  }
}
click('play', start)
function resize() {
  if (contextLost) return
  if (view) view.resize(profile.quality, profile.weather)
  $('marks').width = innerWidth
  $('marks').height = innerHeight
  if (m && view) {
    view.draw(m, 0)
    drawHud()
  }
}
// A mobile browser can discard the GPU context while the app is in the
// background. Keep the match and its inputs separate from the lost renderer.
let contextLost = false
$('world').addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  contextLost = true
  if (m && playing) pause()
})
$('world').addEventListener('webglcontextrestored', () => {
  // Three reinstates its caches in its own listener on the same event.
  requestAnimationFrame(() => {
    contextLost = false
    if (!view) return
    view.renderer.shadowMap.needsUpdate = true
    resize()
    last = performance.now()
  })
})
let pendingResize = 0
addEventListener('resize', () => {
  cancelAnimationFrame(pendingResize)
  pendingResize = requestAnimationFrame(resize)
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) pause()
})
window.addEventListener('blur', () => {
  if (playing) pause()
})
const held = new Set(),
  looks = new Map()
let orbitPointer = null,
  orbitX = 0
let stickId = null,
  shootId = null,
  joyX = 0,
  joyZ = 0,
  mouseFire = false,
  wasLocked = false
let sprintLocked = false
let running = false
function toggleSprint() {
  if (!playing || !m.active || !m.me.alive || m.countdown || m.heal || m.reload) return
  sprintLocked = !sprintLocked
  if (!sprintLocked) return
  if (m.zoom) m.action('aim')
  if (m.me.stance) m.action(m.me.stance === 2 ? 'prone' : 'crouch')
}
click('sprint', toggleSprint)
function act(action) {
  if (action !== 'jump') sprintLocked = false
  m.action(action)
}
function clearInput() {
  sprintLocked = running = false
  if (m?.online) m.stop()
  held.clear()
  looks.clear()
  orbitPointer = null
  if (m) m.orbit = 0
  stickId = shootId = null
  mouseFire = false
  joyX = joyZ = 0
  q('#stick b').style.transform = ''
  $('fire').classList.remove('active')
}
function lockMouse() {
  if (touch || document.pointerLockElement || !$('world').requestPointerLock) return
  try {
    $('world')
      .requestPointerLock()
      ?.catch(() => {})
  } catch {}
}
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && wasLocked && playing && !page) pause()
  wasLocked = !!document.pointerLockElement
})
document.oncontextmenu = (e) => {
  if (m) e.preventDefault()
}
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
    if (e.key === 'Escape') closeDialog()
    return
  }
  let key = e.key.toLowerCase()
  if (key === 'escape' || key === 'p') {
    if (e.repeat) return
    if (page) closeDialog()
    else if (playing) pause()
    return
  }
  if (key === 'm' && page === 'map') {
    resume()
    return
  }
  if (!playing || e.ctrlKey || e.altKey || e.metaKey) return
  e.preventDefault()
  held.add(key)
  if (e.repeat) return
  if (key === 'm') {
    mapDialog()
    return
  }
  const action = {
    c: 'crouch',
    z: 'prone',
    ' ': 'jump',
    q: 'switch',
    g: 'loot',
    r: 'reload',
    h: 'heal',
    1: '1',
    2: '2',
    e: 'aim',
  }[key]
  if (action) act(action)
})
window.addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()))
function stick(e) {
  let r = $('stick').getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2
  let limit = r.width * 0.42,
    l = Math.max(limit, Math.hypot(x, y))
  joyX = x / l
  joyZ = -y / l
  q('#stick b').style.transform = 'translate(' + joyX * limit + 'px,' + -joyZ * limit + 'px)'
}
window.addEventListener('pointerdown', (e) => {
  if (!playing) return
  const button = e.target.closest('button')
  if (button?.id === 'look' && !m.zoom) {
    orbitPointer = e.pointerId
    orbitX = e.clientX
    button.setPointerCapture?.(e.pointerId)
    return
  }
  if (button && button.id !== 'fire') return
  if (button?.id === 'fire' || (e.button === 0 && e.pointerType === 'mouse')) m.orbit = 0
  const mobile = e.pointerType === 'touch' || e.pointerType === 'pen'
  if (mobile && !touch) {
    touch = true
    $('hud').classList.add('mobile')
  }
  if (!mobile && button?.id !== 'fire') {
    if (e.button === 2) {
      act('aim')
      return
    }
    if (e.button === 0) {
      mouseFire = true
      lockMouse()
      m.fire()
    }
    if (document.pointerLockElement) return
  }
  if (e.target.closest('#move') && stickId === null) {
    stickId = e.pointerId
    stick(e)
  } else {
    if (button?.id === 'fire') {
      shootId = e.pointerId
      $('fire').classList.add('active')
      m.fire()
    }
    looks.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  try {
    e.target.setPointerCapture(e.pointerId)
  } catch {}
})
function orbitBy(dx) {
  if (m.zoom) return
  m.orbit = clamp((m.orbit || 0) - (dx * 5.8) / Math.max(330, Math.min(innerHeight, 700)), -Math.PI, Math.PI)
}
document.addEventListener('mousemove', (e) => {
  if (playing && !m.zoom && document.pointerLockElement && held.has('v')) {
    orbitBy(e.movementX)
    return
  }
  if (playing && document.pointerLockElement)
    m.aim(
      clamp(e.movementX, -160, 160) * 0.0026 * profile.sensitivity,
      -clamp(e.movementY, -160, 160) * 0.0026 * profile.sensitivity,
    )
})
window.addEventListener('pointermove', (e) => {
  if (!playing || document.pointerLockElement) return
  if (e.pointerId === orbitPointer) {
    orbitBy(e.clientX - orbitX)
    orbitX = e.clientX
    return
  }
  if (stickId === e.pointerId) return stick(e)
  const old = looks.get(e.pointerId)
  if (old) {
    const scale = (3.05 / Math.max(350, Math.min(innerHeight, 640))) * profile.sensitivity
    m.aim((e.clientX - old.x) * scale, (old.y - e.clientY) * scale)
    old.x = e.clientX
    old.y = e.clientY
  }
})
function pointerEnd(e) {
  if (e.pointerId === orbitPointer) orbitPointer = null
  if (e.pointerType === 'mouse' && e.button !== 2) mouseFire = false
  if (e.pointerId === stickId) {
    joyX = joyZ = 0
    stickId = null
    q('#stick b').style.transform = ''
  }
  if (e.pointerId === shootId) {
    shootId = null
    $('fire').classList.remove('active')
  }
  looks.delete(e.pointerId)
}
for (const k of ['pointerup', 'pointercancel']) window.addEventListener(k, pointerEnd)
for (let id of ['loot', 'jump', 'aim', 'heal', 'reload', 'weapon', 'crouch', 'prone'])
  click(id, () => {
    if (playing) act(id === 'weapon' ? 'switch' : id)
  })
function input(dt) {
  const k = (key) => (held.has(key) ? 1 : 0)
  if (orbitPointer === null && !k('v') && m.orbit) {
    m.orbit *= Math.exp(-dt * 13)
    if (Math.abs(m.orbit) < 0.002) m.orbit = 0
  }
  if (k('v')) orbitBy((k('arrowright') - k('arrowleft')) * dt * 255)
  else m.aim((k('arrowright') - k('arrowleft')) * dt * 1.93, (k('arrowup') - k('arrowdown')) * dt * 1.24)
  const fire = !!(mouseFire || shootId !== null || k('f'))
  const x = joyX + k('d') - k('a')
  let z = joyZ + k('w') - k('s')
  if (fire || m.zoom) m.orbit = 0
  if (fire || z < -0.18 || !m.me.alive || m.descent || m.countdown || m.heal || m.reload) sprintLocked = false
  if (sprintLocked) z = 1
  running = !!(
    !m.descent &&
    m.me.alive &&
    !m.countdown &&
    !m.zoom &&
    !m.me.stance &&
    !m.heal &&
    !fire &&
    (sprintLocked || (k('shift') && (x || z)) || joyZ > 0.94)
  )
  return { x, z, sprint: running, fire }
}
let lastStep = 0,
  feed = [],
  msgTime = 0,
  hitTime = 0,
  hurtTime = 0,
  hurtDir = 0,
  lastMap = 0,
  info = ''
function events(key, data) {
  if (!m || !view) return
  const t = m.time
  switch (key) {
    case 'toast':
      info = data
      msgTime = t + 1.65
      break
    case 'elimination': {
      const from = data.left ? 'Left' : data.attacker?.name || 'Storm',
        to = data.p.name
      if (data.attacker === m.me) {
        info = 'Eliminated ' + to
        msgTime = t + 2
        sound(960, 0.18, 0.08, 'triangle', 1570)
      }
      feed.unshift({ html: safe(from) + ' &nbsp; <b>×</b> &nbsp; ' + safe(to), time: t })
      feed.length = Math.min(feed.length, 3)
      break
    }
    case 'impact':
      if (dist(data, m.me) < 86) view.fx.impact(data, data.hit)
      break
    case 'fire': {
      let range = dist(data.from, m.me)
      if (range > 78) return
      view.shoot(data.from, data.to, data.speed)
      let volume = data.from.id ? 0.115 / (1 + range * 0.06) : 0.37
      const pistol = data.from === m.me ? m.gun : data.from.gun
      sound(
        pistol ? 3850 : [2700, 3850, 3350, 1400, 2150, 1860][data.from.primary || 0],
        pistol ? 0.112 : data.from.primary === 3 ? 0.295 : 0.173,
        volume,
        'noise',
      )
      sound(900, 0.18, volume * 0.19, 'noise', 0, 0.092)
      if (!data.from.id) sound(4800, 0.085, 0.032, 'noise', 0, 0.224)
      sound(141, 0.14, volume * 0.56, 'triangle', 44)
      break
    }
    case 'hit':
      hitTime = t + 0.24
      $('points').textContent = data
      sound(945, 0.08, 0.07, 'square')
      break
    case 'hurt':
      hurtTime = t + 0.49
      hurtDir = data
      sound(170, 0.21, 0.14, 'sawtooth', 46)
      break
    case 'land':
      sound(440, 0.32, 0.24, 'noise')
      break
    case 'pickup':
      sound(515, 0.18, 0.09, 'sine', 1130)
      break
    case 'switch':
      sound(1800, 0.11, 0.19, 'noise')
      break
    case 'heal':
      sound(324, 0.26, 0.063, 'sine', 800)
      break
    case 'reload':
      sound(2700, 0.16, 0.155, 'noise')
      sound(1750, 0.17, 0.19, 'noise', 0, 0.15)
      break
  }
}
function set(el, str) {
  str = String(str)
  if (el.textContent !== str) el.textContent = str
}
function discoveries() {
  return [...m.found].filter((id) => id > 1).length
}
const pickups = {
  vest: ['Armor', 'shield'],
  kit: ['Medkit', 'med'],
  ammo: ['Ammo', 'bullets'],
  upgrade: ['Power', 'target'],
}
function nearbyItems(p, swap) {
  const tray = $('nearLoot')
  if (!m.active || m.descent || m.heal || !p.alive) {
    tray.hidden = true
    return
  }
  const near = []
  for (const o of m.loot) {
    if (o.taken || o.unlock > m.groundTime || Math.abs(o.x - p.x) > 6 || Math.abs(o.z - p.z) > 6) continue
    const d = dist(p, o)
    if (d > 6 || !sees(p, o)) continue
    near.push({ o, d: o === swap ? 0 : d })
  }
  near.sort((a, b) => a.d - b.d)
  const html = near
    .slice(0, 3)
    .map(({ o, d }) => {
      const w = o.kind === 'gun' ? weapons[o.gunId] : null
      const [name, picture] = w
        ? [w.name, silhouette(o.gunId)]
        : [pickups[o.kind][0], icon(pickups[o.kind][1])]
      const colour = (w ? w.color : items[o.kind]).toString(16).padStart(6, '0')
      const tag = o === swap ? 'button' : 'span'
      const readout = o === swap ? 'Swap' : Math.ceil(d) + ' m'
      return (
        '<' +
        tag +
        ' style="--tint:#' +
        colour +
        '"><small>' +
        readout +
        '</small><i>' +
        picture +
        '</i><b>' +
        name +
        '</b></' +
        tag +
        '>'
      )
    })
    .join('')
  if (tray.dataset.items !== html) {
    tray.innerHTML = html
    tray.dataset.items = html
  }
  tray.hidden = !html
}
click('nearLoot', (e) => {
  if (playing && e.target.closest('button') && m.nearby && !m.heal) act('loot')
})
function lootHud(p) {
  const s = m.nearby
  nearbyItems(p, s)
  $('loot').hidden = !s || !!m.heal
  if (s) {
    const w = weapons[s.gunId]
    if (q('#loot i').dataset.name !== w.name) {
      q('#loot i').innerHTML = silhouette(s.gunId)
      q('#loot i').dataset.name = w.name
    }
    set($('find'), w.name + ' · ' + w.type)
    set(
      $('spec'),
      (w.pellets ? w.pellets + '×' : '') + w.power + ' DMG  /  ' + w.range + ' m  /  ' + s.mag + ' rounds',
    )
    set($('swapKey'), touch ? 'SWAP' : 'G')
    $('loot').style.setProperty('--loot', '#' + w.color.toString(16).padStart(6, '0'))
  }
  if (m.pin && dist(p, m.pin) < 5) m.pin = null
  const drops = m.loot.filter(
    (s) => s.air && s.unlock <= m.groundTime + 7 && (!m.zone || dist(m.zone, s) < m.zone.r),
  )
  const closest = drops.sort((a, b) => dist(p, a) - dist(p, b))[0]
  const target = m.pin || closest
  const n = discoveries()
  let hint = ''
  if (target) {
    const bearing = (Math.round((face(p, target) * 4) / Math.PI) + 8) % 8
    hint =
      (m.pin ? 'PIN' : 'DROP') +
      '  ' +
      Math.round(dist(p, target)) +
      ' m  ' +
      ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][bearing]
  } else if (!m.roam && m.groundTime < 17)
    hint = n >= 2 ? 'ARSENAL  +60 XP' : 'FIND GUNS  ' + n + '/2   +60 XP'
  $('objective').hidden = !hint || m.descent || !p.alive
  set($('objective'), hint)
}
function drawHud() {
  const t = m.time,
    p = m.me,
    z = m.zone
  if (t - lastMap > 0.094 || !lastMap) {
    lootHud(p)
    map($('radar'), m)
    lastMap = t
    set($('place'), placeAt(p))
    if (z) {
      $('zone').classList.toggle('warn', m.out)
      set(
        q('#zone span'),
        m.out
          ? 'Move inside · ' + Math.ceil(dist(p, z) - z.r) + ' m'
          : (z.shrinking ? 'Closing  ' : 'Zone in  ') + clock(Math.ceil(z.remaining)),
      )
    } else {
      set(q('#zone span'), 'Free Roam')
      $('zone').classList.remove('warn')
    }
    set(q('#alive b'), m.alive)
    set(q('#kills b'), p.kills)
    $('alive').hidden = $('kills').hidden = roam
    feed = feed.filter((o) => t - o.time < 3.85)
    $('feed').innerHTML = feed.map((o) => '<div>' + o.html + '</div>').join('')
  }
  const foot = Math.floor((p.walk + 1.57) / Math.PI)
  if (lastStep !== foot && p.run > 0.6 && !m.descent && p.alive && Math.abs(p.vy) < 1.3) {
    sound(540 + (foot % 2) * 85, 0.095, 0.079, 'noise')
    sound(108, 0.075, 0.034, 'sine', 53)
  }
  lastStep = foot
  compass(m.angle)
  set($('hp'), Math.ceil(p.hp))
  set($('armor'), Math.ceil(p.armor))
  set($('kits'), m.kits)
  q('.hp span').style.width = (p.hp * 100) / MAX_HP + '%'
  q('.hp span').style.background = p.hp < 60 ? '#ff574c' : '#f1fffc'
  q('.armor span').style.width = (p.armor * 100) / MAX_ARMOR + '%'
  let weapon = m.weapon.name + (m.gun === 0 && m.boost ? ' +' : '')
  if ($('gun').textContent !== weapon) {
    set($('gun'), weapon)
    q('#weapon i').innerHTML = silhouette(m.gun ? 1 : p.primary || 0)
    q('#weapon i').style.color = '#' + m.weapon.color.toString(16).padStart(6, '0')
  }
  set($('rounds'), m.mags[m.gun])
  set($('backup'), '/ ' + (m.gun ? '∞' : m.reserve))
  const scoped = m.zoom && p.alive && !m.descent
  $('hud').classList.toggle('scoped', scoped)
  $('optic').hidden = !scoped
  $('aim').hidden = m.descent || !p.alive
  $('aim').setAttribute('aria-pressed', String(scoped))
  set($('opticPower'), m.weapon.optic + '×')
  if (scoped) set($('scopePower'), m.weapon.optic + '×  ' + m.weapon.name)
  $('sprint').hidden = m.descent || !p.alive || !!m.countdown
  $('sprint').setAttribute('aria-pressed', String(sprintLocked))
  $('sprint').classList.toggle('running', running)
  set(q('#sprint small'), sprintLocked ? 'STOP' : 'SPRINT')
  for (const [id, v] of [
    ['crouch', 1],
    ['prone', 2],
  ]) {
    $(id).hidden = m.descent
    $(id).setAttribute('aria-pressed', String(p.stance === v))
  }
  $('look').hidden = m.descent || scoped
  $('look').classList.toggle('active', orbitPointer !== null)
  $('cross').hidden = m.descent || scoped || !!m.orbit
  $('cross').style.transform = 'translate(-50%,-50%) scale(' + (p.flash ? 1.21 : m.zoom ? 0.8 : 1) + ')'
  $('hitmark').style.opacity = clamp((hitTime - t) * 9, 0, 1)
  $('points').style.opacity = clamp((hitTime - t) * 6, 0, 1)
  $('danger').style.opacity = Math.max(m.out ? 0.54 : 0, clamp((hurtTime - t) * 2.1, 0, 1))
  set(
    $('callout'),
    m.countdown
      ? 'Match starts in ' + m.countdown
      : m.watching
        ? 'Watching ' + m.watching
        : t < msgTime
          ? info
          : '',
  )
  $('signal').hidden = !m.online
  if (m.online)
    set(
      $('signal'),
      (m.coop ? 'CO-OP' : m.royale ? 'ROYALE' : 'VERSUS') + (m.ping ? ' · ' + m.ping + ' ms' : ''),
    )
  $('ongoing').classList.toggle('descent', m.descent)
  set(
    $('ongoing'),
    m.descent
      ? touch
        ? 'Steer · Tap jump for fast drop'
        : 'Steer with WASD · Space to drop'
      : m.heal
        ? 'Healing ' + m.heal.toFixed(1)
        : m.reload
          ? 'Reloading ' + m.reload.toFixed(1)
          : '',
  )
  set(
    $('tip'),
    t < 13 && !m.descent ? 'WASD move · Shift sprint · C crouch · Z prone · V look around · P pause' : '',
  )
  const ctx = $('marks').getContext('2d'),
    w = innerWidth,
    h = innerHeight
  ctx.clearRect(0, 0, w, h)
  for (let a of m.actors)
    if (a.id && a.visible && a.alive && dist(a, p) < (a.hp < MAX_HP ? 80 : 50)) {
      let xy = view.project(a)
      if (!xy) continue
      let [x, y] = xy
      if (scoped && Math.hypot(x - w * 0.5, y - h * 0.5) > Math.min(w, h) * 0.41) continue
      if (m.online && a.human) {
        ctx.font = '16px Cond'
        ctx.textAlign = 'center'
        ctx.lineWidth = 3
        ctx.strokeStyle = '#071926'
        ctx.strokeText(a.name, x, y - 20)
        ctx.fillStyle = a.ally ? '#80ffe6' : '#fff'
        ctx.fillText(a.name, x, y - 20)
      }
      ctx.fillStyle = a.ally ? '#56ffe3' : '#ff4734'
      ctx.strokeStyle = '#651d13'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x - 5.5, y - 6)
      ctx.lineTo(x + 5.5, y - 6)
      ctx.lineTo(x, y + 2)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      if (a.hp < MAX_HP) {
        ctx.fillStyle = '#061a2c'
        ctx.fillRect(x - 17, y - 14, 34, 5)
        ctx.fillStyle = a.ally ? '#5eedd6' : '#ff493a'
        ctx.fillRect(x - 16, y - 13, (32 * a.hp) / MAX_HP, 3)
        if (!a.ally) {
          ctx.font = '14px Cond'
          ctx.textAlign = 'left'
          ctx.lineWidth = 3
          const hp = Math.ceil(a.hp) + ' HP'
          ctx.strokeStyle = '#051629'
          ctx.strokeText(hp, x + 20, y - 7)
          ctx.fillStyle = '#fff'
          ctx.fillText(hp, x + 20, y - 7)
        }
      }
    }
  if (t < hurtTime || m.out) {
    ctx.save()
    ctx.translate(w / 2, h / 2)
    ctx.rotate(t < hurtTime ? hurtDir : diff(face(p, z), m.angle))
    let r = Math.min(w, h) * 0.17
    ctx.beginPath()
    ctx.moveTo(0, -r - 10)
    ctx.lineTo(13, -r + 4)
    ctx.lineTo(0, -r)
    ctx.lineTo(-13, -r + 4)
    ctx.closePath()
    ctx.fillStyle = t < hurtTime ? '#ff372e' : '#ffe440'
    ctx.fill()
    ctx.restore()
  }
}
let ambient,
  nextRumble = 0
function ambience() {
  if (!ac || !profile.sound || !playing || !m?.weather) {
    if (ambient) ambient.gain.gain.setTargetAtTime(0, ac.currentTime, 0.08)
    return
  }
  const { rain, sheltered, flash } = m.weather
  if (!ambient) {
    const source = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      gain = ac.createGain()
    source.buffer = noise
    source.loop = true
    filter.type = 'lowpass'
    gain.gain.value = 0
    source.connect(filter)
    filter.connect(gain)
    gain.connect(ac.destination)
    source.start()
    ambient = { filter, gain }
  }
  if (ac.currentTime < (ambient.next || 0)) return
  ambient.next = ac.currentTime + 0.1
  ambient.filter.frequency.setTargetAtTime(sheltered ? 670 : 450 + rain * 2900, ac.currentTime, 0.08)
  ambient.gain.gain.setTargetAtTime(
    (sheltered ? 0.32 : 1) * (0.016 + rain * 0.094 + (m.descent ? 0.08 : 0)),
    ac.currentTime,
    0.15,
  )
  if (flash > 0.22 && ac.currentTime > nextRumble) {
    nextRumble = ac.currentTime + 6
    for (let i = 0; i < 6; i++) sound(145 + i * 9, 0.34, 0.37 / (1 + i * 0.33), 'noise', 0, 0.62 + i * 0.167)
  }
}
function loop(stamp) {
  requestAnimationFrame(loop)
  if (drive) return drive.frame(stamp)
  if (!playing && ambient && !ambient.muted) {
    ambience()
    ambient.muted = true
  }
  if (!m) {
    if (!loading) embers(stamp * 0.001)
    return
  }
  if (m.online && m.result && page !== 'result') {
    finished()
    return
  }
  if (page === 'aerial' && !contextLost) {
    if (stamp - last >= 85) {
      aerialFrame()
      last = stamp
    }
    return
  }
  if (!playing || contextLost) return
  let elapsed = Math.min(0.12, Math.max(0, (stamp - last) / 1000))
  last = stamp
  if (!elapsed) return
  const n = Math.min(4, Math.ceil(elapsed * 60)),
    delta = elapsed / n
  for (let i = 0; i < n && !m.result; i++) m.tick(delta, input(delta))
  view.draw(m, elapsed)
  ambience()
  if (ambient) ambient.muted = false
  drawHud()
  if (m.result) finished()
}
requestAnimationFrame(loop)

if (friends.link) openFriends(friends.link)
