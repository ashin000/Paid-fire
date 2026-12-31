import test from 'node:test'
import assert from 'node:assert/strict'
import { View } from '../dist/view.js'
import { Match } from '../dist/match.js'
import { SoftwareRenderer } from '../dist/software.js'
import { readFile, access } from 'node:fs/promises'
test('Every asset used in the launch screen is bundled locally', async () => {
  const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
  const css = await readFile(new URL('../dist/game.css', import.meta.url), 'utf8')
  const paths = [...html.matchAll(/(?:href|src)="([^"]+)"/g), ...css.matchAll(/url\(([^)]+)\)/g)]
  assert(paths.length >= 8)
  for (const [, path] of paths) {
    assert(!path.includes('://'))
    await access(new URL('../dist/' + path, import.meta.url))
  }
})
test('When WebGL is unavailable, render actual geometry in both orientations and clear the scene on replay', () => {
  Object.assign(globalThis, { innerWidth: 680, innerHeight: 360, devicePixelRatio: 1 })
  let frame
  const canvas = {
    getContext(type) {
      if (type === '2d')
        return {
          createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData(data) {
            frame = data.data.slice()
          },
        }
    },
  }
  const view = new View(canvas),
    m = new Match(false, () => {}, 8)
  assert(view.renderer instanceof SoftwareRenderer)
  view.resize('low')
  view.draw(m, 0)
  const airborne = frame
  assert(new Set(new Uint32Array(frame.buffer)).size > 120)
  m.action('jump')
  for (let i = 0; i < 80; i++) m.tick(1 / 30, {})
  view.draw(m, 0.033)
  assert(!m.descent)
  assert(!view.chute.visible)
  assert(!Buffer.from(airborne).equals(Buffer.from(frame)))
  assert(view.players[16].body.visible)
  assert(!view.players[1].body.visible)
  view.draw(m, 0.033)
  assert(view.renderer.saved.equals(view.renderer.vp))
  Object.assign(globalThis, { innerWidth: 360, innerHeight: 680 })
  view.reset()
  view.resize()
  view.draw(new Match(true), 0)
  assert(!view.players[16].body.visible)
  assert(!view.players[1].body.visible)
  assert(view.chute.visible)
  assert(canvas.height > canvas.width)
  assert(new Set(new Uint32Array(frame.buffer)).size > 120)
})
