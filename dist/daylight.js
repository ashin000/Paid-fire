import { understory } from './understory.js'
import { canopy } from './canopy.js'
import { scanLibrary } from './surfaces.js'
import * as T from './three.js'
import { height } from './island.js'

export function daylight(scene, renderer) {
  if (!renderer.isWebGLRenderer) return () => {}
  const light = new T.DirectionalLight(0xffe0b4, 2.03)
  const fill = new T.HemisphereLight(0xdcecf6, 0xaea69c, 2.27)
  scene.add(fill, light, light.target)
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -24, right: 24, bottom: -24, top: 24, near: 0.2, far: 154 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.mapSize.set(768, 768)
  light.shadow.bias = -0.00044
  light.shadow.normalBias = 0.023
  light.shadow.radius = 2
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  let nextShadow = 0,
    lastX = Infinity,
    lastZ = Infinity
  const scans = scanLibrary(renderer, scene.getObjectByName('Cloud panorama').material.uniforms.clouds),
    pairs = []
  scene.traverse((obj) => {
    if (
      obj.name === 'Flowing water' ||
      !obj.isMesh ||
      !obj.material.vertexColors ||
      obj.material.transparent ||
      !obj.material.fog
    )
      return
    const terrain = obj.name === 'ground'

    pairs.push([
      obj,
      obj.material,
      scans.material(obj, terrain ? 'ground' : obj.name === 'scenery' ? 'scenery' : 'fabric'),
    ])
  })
  const trees = canopy(scene)
  const grass = understory(scene)
  const shade = scene.getObjectByName('shade')
  const tint = new T.Color()
  let current
  const eye = { x: 0, z: 0, yaw: 0 }
  return (m, quality, camera) => {
    const high = quality === 'high'
    scans.pump()
    scans.clock.value = m.time
    scans.wet.value = m.weather?.wet || 0
    if (quality !== current) {
      if (high) scans.load()
      renderer.shadowMap.enabled = high
      nextShadow = 0
      light.visible = fill.visible = high
      for (const [obj, base, lit] of pairs) obj.material = high ? lit : base
      if (shade) shade.material.opacity = high ? 0.16 : 0.23
      current = quality
    }
    const cam = camera ? eye : m.cam
    if (camera) {
      eye.x = camera.position.x
      eye.z = camera.position.z
      eye.yaw = -camera.rotation.y
    }
    const x = Math.round((cam.x + Math.sin(cam.yaw) * 8) * 8) / 8
    const z = Math.round((cam.z - Math.cos(cam.yaw) * 8) * 8) / 8

    const { rain, dusk, flash } = m.weather
    light.color.setHex(0xffedd0).lerp(tint.setHex(0xffa251), dusk).lerp(tint.setHex(0xd0e8ff), rain)
    fill.color.setHex(0xdcecf6).lerp(tint.setHex(0xb2b1dc), dusk).lerp(tint.setHex(0xbacbdd), rain)
    light.intensity = 2.62 - 1.08 * m.weather.cloud - 0.71 * dusk - 1.12 * rain
    fill.intensity = 2.46 + 0.5 * m.weather.cloud - 0.54 * dusk - 0.84 * rain + flash * 1.8
    // Keep both the light camera and its depth map unchanged between updates.
    if (
      high &&
      (m.time >= nextShadow || nextShadow - m.time > 0.15 || (x - lastX) ** 2 + (z - lastZ) ** 2 > 9)
    ) {
      lastX = x
      lastZ = z
      nextShadow = m.time + 0.083
      renderer.shadowMap.needsUpdate = true
      const y = height(x, z)
      light.target.position.set(x, y, z)
      light.position.set(x + 36, y + 49 - dusk * 36, z - 56)
    }
    grass(cam.x, cam.z, m.time, high)
    trees(m.time, quality, m.weather?.wet || 0, cam)
  }
}
