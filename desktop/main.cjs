const { app, BrowserWindow, Menu, protocol, session } = require('electron')
const { readFile } = require('node:fs/promises')
const { join } = require('node:path')

// Private to this process. No local server, port, CDN, or file permissions.
const origin = 'https://localhost'
const types = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  jpg: 'image/jpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  txt: 'text/plain',
}
const testing = process.argv.includes('--verify-game')
if (testing) app.disableHardwareAcceleration()
const policy =
  "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' wss://last-shore.ashinravindran4.workers.dev; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"
let game
async function serve(request) {
  const url = new URL(request.url)
  const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1)
  const kind = types[file.split('.').pop()]
  if (
    url.origin !== origin ||
    request.method !== 'GET' ||
    !/^[a-z0-9_-]+\.[a-z0-9]+$/i.test(file) ||
    typeof kind !== 'string'
  )
    return new Response(null, { status: 403 })
  try {
    const bytes = await readFile(join(__dirname, 'dist', file))
    return new Response(bytes, {
      headers: {
        'Content-Type': kind,
        'Content-Security-Policy': policy,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}
async function open() {
  protocol.handle('https', serve)
  session.defaultSession.setPermissionRequestHandler((_, kind, answer) =>
    answer(['pointerLock', 'fullscreen', 'clipboard-sanitized-write'].includes(kind)),
  )
  Menu.setApplicationMenu(null)
  game = new BrowserWindow({
    width: testing ? 900 : 1440,
    height: testing ? 560 : 860,
    minWidth: 780,
    minHeight: 460,
    title: 'Last Shore',
    backgroundColor: '#101b25',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      backgroundThrottling: !testing,
    },
  })
  const web = game.webContents
  web.setWindowOpenHandler(() => ({ action: 'deny' }))
  web.on('will-navigate', (e) => e.preventDefault())
  web.on('will-attach-webview', (e) => e.preventDefault())
  web.on('before-input-event', (e, key) => {
    if (
      key.type === 'keyDown' &&
      !key.isAutoRepeat &&
      (key.key === 'F11' || (key.alt && key.key === 'Enter'))
    ) {
      e.preventDefault()
      game.setFullScreen(!game.isFullScreen())
    }
  })
  if (!testing) game.maximize()
  await game.loadURL(origin + '/')
  if (testing) {
    await require('./verify.cjs')(web)
    app.exit(0)
  }
}
app
  .whenReady()
  .then(open)
  .catch((error) => {
    console.error(error)
    app.exit(1)
  })
app.on('window-all-closed', () => app.quit())
if (testing) setTimeout(() => app.exit(2), 100000).unref()
