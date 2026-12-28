import * as T from './three.js'
import { randomStream, height, shore, roadDist, inside } from './island.js'

// A repeatable tile packs fine grit, broad mottling and wind noise in three
// channels. Mip maps keep the distant terrain stable during the parachute drop.
function surfaceTile() {
  const random = randomStream(1543),
    n = 256,
    pixels = new Uint8Array(n * n * 4)
  const grid = Float32Array.from({ length: 32 * 32 }, random)
  function noise(x, y) {
    const i = x | 0,
      j = y | 0,
      at = (a, b) => grid[(a & 31) + 32 * (b & 31)]
    const a = x - i,
      b = y - j
    return (
      ((1 - a) * at(i, j) + a * at(i + 1, j)) * (1 - b) + ((1 - a) * at(i, j + 1) + a * at(i + 1, j + 1)) * b
    )
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 4
      pixels[k] = random() * 255
      pixels[k + 1] = noise(i * 0.125, j * 0.125) * 255
      pixels[k + 2] = noise(i * 0.25, j * 0.5) * 255
      pixels[k + 3] = 255
    }
  const map = new T.DataTexture(pixels, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 2
  map.needsUpdate = true
  return map
}

function sunlit(mesh, tile, terrain) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: mesh.material.side })
  if (!mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals()
  mat.shadowSide = T.DoubleSide
  if (tile) {
    mat.customProgramCacheKey = () => (terrain ? 'dunes' : 'island')
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.grit = { value: tile }
      shader.vertexShader =
        'varying vec3 worldPoint;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nworldPoint=position;',
        )
      shader.fragmentShader =
        'varying vec3 worldPoint;uniform sampler2D grit;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec2 st=worldPoint.xz+worldPoint.y*vec2(.73,.32);
    vec3 grain=texture2D(grit,st*.088).rgb-.5;
    vec3 tint=texture2D(grit,st*.013).rgb-.5;
    ${
      terrain
        ? `
    float green=smoothstep(-.02,.11,diffuseColor.g-diffuseColor.r);
    float mottled=1.+grain.r*.34+grain.b*.21+tint.g*.29+tint.b*.18;
    diffuseColor.rgb*=mottled*mix(vec3(1.,.94,.90),vec3(.76,.89,.84),green);
    diffuseColor.rgb+=vec3(.052,.036,.006)*green*tint.g;
    `
        : `
    diffuseColor.rgb*=1.+grain.r*.13+grain.b*.085+tint.g*.10;
    `
    }
   `,
        )
    }
  }
  mesh.castShadow = !terrain
  mesh.receiveShadow = true
  return mat
}

// Sparse clumps are generated once per terrain cell. Only nearby cells draw.
function meadow(scene) {
  const random = randomStream(9564),
    cells = []
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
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
  for (let cx = -144; cx <= 144; cx += 24)
    for (let cz = -144; cz <= 144; cz += 24) {
      const verts = [],
        tints = [],
        tips = []
      if (shore(cx, cz) < -6) continue
      for (let j = 0; j < 140; j++) {
        const x = cx + (random() - 0.5) * 24,
          z = cz + (random() - 0.5) * 24
        if (roadDist(x, z) < 3.5 || shore(x, z) < 13 || inside(x, z)) continue
        const y = height(x, z) - 0.058,
          h = 0.12 + random() * 0.27
        const col = new T.Color([0x708e32, 0x87ab42, 0xb0b94b, 0xa1bb43, 0xc9c451][j % 5])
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
      const grass = new T.Mesh(geo, material)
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
  const tile = surfaceTile(),
    pairs = []
  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.material.vertexColors || obj.material.transparent || !obj.material.fog) return
    const terrain = obj.name === 'ground'
    const prop = terrain || obj.name === 'scenery'
    pairs.push([obj, obj.material, sunlit(obj, prop ? tile : null, terrain)])
  })
  const grass = meadow(scene)
  const shade = scene.getObjectByName('shade')
  let current
  return (m, quality) => {
    const high = quality === 'high'
    if (quality !== current) {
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
    light.position.set(x + 36, y + 59, z - 50)
    grass(cam.x, cam.z, m.time, high)
  }
}
