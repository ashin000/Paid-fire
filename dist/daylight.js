import { reserved } from './district.js'
import { canopy } from './canopy.js'
import { scanLibrary } from './surfaces.js'
import * as T from './three.js'
import { randomStream, height, shore, roadDist, inside } from './island.js'

// Keep only the cells surrounding the player. Recycle GPU buffers on travel.
function meadow(scene) {
  const cells = new Map()
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  const clock = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = clock
    shader.vertexShader =
      'uniform float breeze;attribute float tip;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    float gust=sin(position.x*.53+position.z*.85+breeze*1.9)+.5*sin(breeze*3.1-position.z*1.77);
    transformed.x+=tip*gust*.055;
    transformed.z+=tip*gust*.026;
    transformed.y-=tip*.35*smoothstep(28.,48.,distance(cameraPosition,position));
   `,
      )
  }
  function build(cx, cz) {
    const random = randomStream(9564 + cx * 2081 + cz)
    const verts = [],
      tints = [],
      tips = []
    if (shore(cx, cz) < -6) return null
    for (let j = 0; j < 62; j++) {
      const x = cx + (random() - 0.5) * 24,
        z = cz + (random() - 0.5) * 24
      if (reserved(x, z) || roadDist(x, z) < 3.5 || shore(x, z) < 13 || inside(x, z)) continue
      const y = height(x, z) - 0.058,
        h = 0.12 + random() * 0.27
      const col = new T.Color([0x708e32, 0x87ab42, 0x889d33, 0x97b143, 0xadb351][j % 5])
      for (let k = 0; k < 4; k++) {
        const a = random() * 6.28,
          dx = Math.cos(a),
          dz = Math.sin(a),
          l = random() * 0.13
        verts.push(
          x + dx * l - dz * 0.035,
          y,
          z + dz * l + dx * 0.035,
          x + dx * l + dz * 0.035,
          y,
          z + dz * l - dx * 0.035,
          x + dx * (l + 0.12),
          y + h * (0.62 + random() * 0.46),
          z + dz * (l + 0.12),
        )
        for (const v of [0.57, 0.72, 1.4]) tints.push(col.r * v, col.g * v, col.b * v)
        tips.push(0, 0, 1)
      }
    }
    if (!verts.length) return null
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
    geo.setAttribute('tip', new T.Float32BufferAttribute(tips, 1))
    geo.computeVertexNormals()
    const grass = new T.Mesh(geo, material)
    grass.receiveShadow = true
    scene.add(grass)
    return grass
  }
  let centerX, centerZ, ring
  return (x, z, t, enabled) => {
    clock.value = t
    const a = Math.round(x / 24),
      b = Math.round(z / 24),
      r = enabled ? 2 : -1
    if (a === centerX && b === centerZ && r === ring) return
    centerX = a
    centerZ = b
    ring = r
    for (const [id, cell] of cells) {
      if (Math.abs(cell.u - a) <= r && Math.abs(cell.v - b) <= r) continue
      if (cell.grass) {
        scene.remove(cell.grass)
        cell.grass.geometry.dispose()
      }
      cells.delete(id)
    }
    for (let u = a - r; u <= a + r; u++)
      for (let v = b - r; v <= b + r; v++) {
        const id = u * 128 + v
        if (!cells.has(id)) cells.set(id, { u, v, grass: build(u * 24, v * 24) })
      }
  }
}

export function daylight(scene, renderer) {
  if (!renderer.isWebGLRenderer) return () => {}
  const light = new T.DirectionalLight(0xffe0b4, 2.03)
  const fill = new T.HemisphereLight(0xe1e9f3, 0xaea69c, 2.27)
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
  const grass = meadow(scene)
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
    light.color.setHex(0xfff5e6).lerp(tint.setHex(0xffa251), dusk).lerp(tint.setHex(0xd0e8ff), rain)
    fill.color.setHex(0xe1e9f3).lerp(tint.setHex(0xb2b1dc), dusk).lerp(tint.setHex(0xbacbdd), rain)
    light.intensity = 1.54 + 0.42 * dusk - 1.12 * rain
    fill.intensity = 2.96 - 0.94 * dusk - 0.84 * rain + flash * 1.8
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
