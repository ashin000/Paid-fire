// Takes a clean unpacked copy of the pinned Windows runtime.
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const { version } = require('../package.json')
const target = path.resolve(process.argv[2])
const app = path.join(target, 'resources', 'app')
if (!fs.existsSync(path.join(target, 'electron.exe')) || fs.existsSync(app))
  throw Error('Expected a fresh Electron runtime folder')
fs.renameSync(path.join(target, 'electron.exe'), path.join(target, 'LastShore.exe'))
fs.rmSync(path.join(target, 'resources', 'default_app.asar'), { force: true })
fs.mkdirSync(app, { recursive: true })
fs.cpSync(path.join(root, 'dist'), path.join(app, 'dist'), { recursive: true })
for (const name of ['main.cjs', 'verify.cjs'])
  fs.copyFileSync(path.join(__dirname, name), path.join(app, name))
fs.writeFileSync(
  path.join(app, 'package.json'),
  JSON.stringify({ name: 'last-shore', productName: 'Last Shore', version, main: 'main.cjs' }),
)
fs.writeFileSync(
  path.join(target, 'PLAY.txt'),
  [
    'LAST SHORE   /   WINDOWS x64   /   ' + version,
    'Extract the complete ZIP and open LastShore.exe. Keep the folder together.',
    'Solo Royale and Free Roam work offline. Friends mode uses the internet.',
    '',
    'Move with WASD. Hold Shift to sprint. Use Space to jump or drop faster.',
    'Aim with right click or E. Shoot with left click or F. Use G to swap loot.',
    'Use Q to change weapon, R to reload, H for health, C to crouch and Z to go prone.',
    'Open the map with M. Press P to pause. Toggle fullscreen with F11 or Alt + Enter.',
    'If the mouse is unlocked, click the game to capture it.',
    '',
    'Game asset credits and licences are in resources/app/dist.',
  ].join('\r\n'),
)
