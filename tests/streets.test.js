import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/three.js'
import { View } from '../dist/view.js'
import { canopy } from '../dist/canopy.js'
import { Ranger } from '../dist/ranger.js'
import { linePosts, towns, taxiRanks } from '../dist/district.js'
import { blocked, trace, height, trees, landings } from '../dist/island.js'
import { Match } from '../dist/match.js'
import { nearbyGun } from '../dist/arsenal.js'

test('Parked vehicles, shopfront and overhead lines have usable cover and a clear approach', () => {
  for (const [name, ranks] of Object.entries(taxiRanks)) {
    const t = towns[name]
    for (const [u, v] of ranks) {
      assert(blocked(t.x + u, t.z + v))
      assert(trace(t.x + u, t.y + 1, t.z + v + 2, 0, 0, -1, 4) < 2)
    }
  }
  const { x, z, y } = towns.station
  assert(blocked(x + 10, z + 9))
  for (const u of linePosts) assert(blocked(x + u, z + 14.75))
  for (let dz = 0; dz <= 30; dz += 0.5) {
    assert(!blocked(x, z + dz))
    assert.equal(height(x, z + dz), y)
  }
  const m = new Match(
    false,
    () => {},
    1247,
    landings.findIndex((t) => t.name === 'Vadasery Bus Stand'),
  )
  m.action('jump')
  for (let i = 0; i < 170; i++) m.tick(1 / 60)
  assert(!m.descent && !blocked(m.me.x, m.me.z))
  assert(nearbyGun(m))
})
test('Adaptive rendering recovers from sustained load even at device pixel ratio one', () => {
  for (const quality of ['high', 'auto', 'low']) {
    const changes = []
    const v = {
      quality,
      pixelRatio: 1,
      maxRatio: 1,
      windowTime: 0,
      windowFrames: 0,
      renderer: { isWebGLRenderer: true, setPixelRatio: (r) => changes.push(r) },
    }
    const frame = (dt) => View.prototype.adaptResolution.call(v, dt)
    frame(1)
    frame(0.12)
    assert.equal(changes.length, 0)
    for (let i = 0; i < 180; i++) frame(1 / 20)
    assert(v.pixelRatio >= 0.63 && v.pixelRatio < 1)
    for (let i = 0; i < 900; i++) frame(1 / 60)
    assert(v.pixelRatio > 0.97 && v.pixelRatio <= 1)
    assert(changes.length > 1 && changes.length < 20)
  }
})
test('Foliage uses bounded, reusable buffers as the camera turns and travels', () => {
  const scene = new T.Scene(),
    update = canopy(scene)
  const buffers = scene.children.map((mesh) => mesh.instanceMatrix.array)
  for (const quality of ['high', 'low', 'auto'])
    for (const site of landings) {
      const cam = { x: site.x, z: site.z, yaw: site.angle }
      for (const yaw of [0, Math.PI]) {
        cam.yaw = yaw
        update(1, quality, 0, cam)
        let submitted = 0
        scene.children.forEach((mesh, i) => {
          assert.equal(mesh.instanceMatrix.array, buffers[i])
          assert.equal(mesh.material.type, quality === 'high' ? 'MeshLambertMaterial' : 'MeshBasicMaterial')
          if (quality === 'low' && mesh.castShadow) assert.equal(mesh.count, 0)
          submitted += mesh.count
        })
        assert(submitted > 0 && submitted < trees.length / 2)
      }
    }
})
test('The field outfit stays attached to the player through stance and landing transitions', () => {
  const m = new Match(true, () => {}, 122, 6)
  const ranger = new Ranger(new T.Group())
  const meshes = []
  ranger.root.traverse((node) => {
    if (node.isMesh) meshes.push(node)
  })
  assert.equal(ranger.head.children.length, 0)
  ranger.head.geometry.computeBoundingBox()
  assert(!ranger.head.geometry.boundingBox.isEmpty())
  m.action('jump')
  for (let i = 0; i < 260; i++) {
    if (i === 172) m.action('crouch')
    if (i === 199) m.action('prone')
    m.tick(1 / 60, {})
    if (i === 175) assert.equal(m.me.stance, 1)
    if (i === 203) assert.equal(m.me.stance, 2)
    ranger.update(m.me, m, 1 / 60)
    ranger.root.updateMatrixWorld(true)
    for (const mesh of meshes) assert(mesh.matrixWorld.elements.every(Number.isFinite))
  }
})
