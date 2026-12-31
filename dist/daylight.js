import { reserved } from './district.js'
import { canopy } from './canopy.js'
import { scanLibrary } from './surfaces.js'
import * as T from './three.js'
import { randomStream, height, shore, roadDist, inside } from './island.js'

// Sparse clumps are generated once per terrain cell. Only nearby cells draw.
function meadow(scene) {
  const random = randomStream(9564),
    cells = []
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
  for (let cx = -408; cx <= 408; cx += 24)
    for (let cz = -360; cz <= 360; cz += 24) {
      const verts = [],
        tints = [],
        tips = []
      if (shore(cx, cz) < -6) continue
      for (let j = 0; j < 90; j++) {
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
      if (!verts.length) continue
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
      geo.setAttribute('tip', new T.Float32BufferAttribute(tips, 1))
      geo.computeVertexNormals()
      const grass = new T.Mesh(geo, material)
      grass.receiveShadow = true
      grass.visible = false
      scene.add(grass)
      cells.push({ grass, cx, cz })
    }
  return (x, z, t, enabled) => {
    clock.value = t
    for (const cell of cells) cell.grass.visible = enabled && Math.hypot(cell.cx - x, cell.cz - z) < 56
  }
}

export function daylight(scene, renderer) {
  if (!renderer.isWebGLRenderer) return () => {}
  const light = new T.DirectionalLight(0xffe0b4, 2.03)
  const fill = new T.HemisphereLight(0xe1f1ff, 0xbda987, 2.27)
  scene.add(fill, light, light.target)
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -31, right: 31, bottom: -31, top: 31, near: 0.2, far: 154 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.mapSize.set(1536, 1536)
  light.shadow.bias = -0.00025
  light.shadow.normalBias = 0.038
  light.shadow.radius = 2
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scans = scanLibrary(renderer),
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
  return (m, quality) => {
    const high = quality === 'high'
    scans.clock.value = m.time
    scans.wet.value = m.weather?.wet || 0
    if (quality !== current) {
      if (high) scans.load()
      renderer.shadowMap.enabled = high
      light.visible = fill.visible = high
      for (const [obj, base, lit] of pairs) obj.material = high ? lit : base
      if (shade) shade.material.opacity = high ? 0.095 : 0.24
      current = quality
    }
    const cam = m.cam
    const x = Math.round((cam.x + Math.sin(cam.yaw) * 8) * 8) / 8
    const z = Math.round((cam.z - Math.cos(cam.yaw) * 8) * 8) / 8
    const y = height(x, z)
    light.target.position.set(x, y, z)
    const { rain, dusk, flash } = m.weather
    light.color.setHex(0xffe6c7).lerp(tint.setHex(0xffa251), dusk).lerp(tint.setHex(0xd0e8ff), rain)
    fill.color.setHex(0xe1f1ff).lerp(tint.setHex(0xb2b1dc), dusk).lerp(tint.setHex(0xbacbdd), rain)
    light.intensity = 2.22 - 0.33 * dusk - 1.77 * rain
    fill.intensity = 2.26 - 0.52 * dusk - 0.36 * rain + flash * 1.8
    light.position.set(x + 36, y + 49 - dusk * 36, z - 56)
    grass(cam.x, cam.z, m.time, high)
    trees(m.time, high, m.weather?.wet || 0)
  }
}
