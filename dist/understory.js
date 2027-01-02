import { inCourtyard } from './plazas.js'
import * as T from './three.js'
import { randomStream, groundHeight, inside, trees, houses, roadDist, shore, TAU } from './island.js'
import { reserved, towns, riverX } from './district.js'

// Generate one cutout for each layer. Wind moves the tips, leaving roots in place.
function leaves(bush) {
  const r = randomStream(bush ? 871 : 751)
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 192
  const ctx = c.getContext('2d')
  const gradient = ctx.createLinearGradient(0, 16, 0, 192)
  gradient.addColorStop(0, '#b6b86f')
  gradient.addColorStop(0.56, '#909646')
  gradient.addColorStop(1, '#505426')
  for (let i = 0; i < (bush ? 48 : 122); i++) {
    const ox = 128 + (r() - 0.5) * (bush ? 66 : 198),
      tx = bush ? 14 + r() * 228 : ox + (r() - 0.5) * 58
    const ty = 173 - (0.25 + r() * 0.75) * (160 - Math.abs(tx - 128) * 0.65)
    const mx = (ox + tx) * 0.5,
      my = (180 + ty) * 0.5 - 20 - r() * 13
    ctx.beginPath()
    ctx.moveTo(ox, 194)
    ctx.quadraticCurveTo(mx, my, tx, ty)
    ctx.quadraticCurveTo(mx + 1 + r() * 2, my + 3, ox + 1.7, 194)
    ctx.fillStyle = bush ? '#59442d' : gradient
    ctx.fill()
    if (!bush) continue
    for (let j = 0; j < 17; j++) {
      const t = 1 - j / 22,
        a = 1 - t,
        dir = j % 2 ? 1 : -1
      const x = a * a * ox + 2 * a * t * mx + t * t * tx + dir * 6
      const y = a * a * 194 + 2 * a * t * my + t * t * ty
      const v = Math.round(31 + r() * 28 - y * 0.09)
      ctx.beginPath()
      ctx.ellipse(x, y, 6 + r() * 9, 2.4 + r() * 3.2, dir * (r() - 0.75), 0, TAU)
      ctx.fillStyle = 'hsl(' + (80 + 24 * r()) + ' 39% ' + v + '%)'
      ctx.fill()
    }
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
function patch(scene, bush, clock) {
  const Material = bush ? T.MeshBasicMaterial : T.MeshLambertMaterial
  const material = new Material({ map: leaves(bush), alphaTest: 0.34, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = clock
    shader.vertexShader =
      'uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vec3 root=instanceMatrix[3].xyz;
    float gust=sin(root.x*.71+root.z*.87+breeze*1.9)+.5*sin(breeze*3.1-root.z*1.77);
    transformed.x+=position.y*gust*.055;
    transformed.y*=1.-smoothstep(31.,48.,distance(cameraPosition.xz,root.xz));`,
      )
  }
  const mesh = new T.InstancedMesh(new T.PlaneGeometry().translate(0, 0.5, 0), material, bush ? 2200 : 4200)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.receiveShadow = !bush
  mesh.count = 0
  scene.add(mesh)
  const dummy = new T.Object3D()
  return {
    mesh,
    add(x, y, z, h, a) {
      dummy.position.set(x, y - 0.052, z)
      dummy.scale.set(h * (bush ? 1.86 : 1.66), h, 1)
      for (let i = 0; i < 2 && mesh.count < mesh.instanceMatrix.count; i++) {
        dummy.rotation.y = a + (i * Math.PI) / 2
        dummy.updateMatrix()
        mesh.setMatrixAt(mesh.count++, dummy.matrix)
      }
    },
  }
}
export function understory(scene) {
  const clock = { value: 0 },
    low = patch(scene, false, clock),
    bushes = patch(scene, true, clock)
  const cells = new Map(),
    step = 16,
    key = (x, z) => x * 256 + z
  const random = randomStream(39210)
  // Only plant in the margins. Shrubs are soft cover, not obstacles.
  function seed(x, z, h) {
    if (inCourtyard(x, z)) return
    const id = key(Math.floor(x / step), Math.floor(z / step))
    if (!cells.has(id)) cells.set(id, [])
    cells.get(id).push([x, groundHeight(x, z), z, h, random() * TAU])
  }
  for (const { x, z } of trees) {
    if (random() < 0.32) continue
    for (let i = 0; i < 4; i++) seed(x + random() * 2 - 1, z + random() * 2 - 1, 0.25 + random() * 0.63)
  }
  for (const { x, z, w, d } of houses) {
    const side = random() > 0.5 ? 1 : -1
    for (let i = 0; i < 5; i++)
      seed(x + side * (w * 0.5 + 0.3 + random() * 0.22), z + d * 0.5 - i * 0.57, 0.43 + random() * 0.35)
  }
  const { bridge, falls, dam, palace } = towns
  for (const k of [-1, 1]) {
    for (let i = 0; i < 132; i++) {
      const v = random() * 56 - 28
      seed(bridge.x + riverX(v) + k * (6.58 + random() * 6), bridge.z + v, 0.31 + random() * 0.78)
      seed(falls.x + k * (21 + random() * 8), falls.z + random() * 37 - 11, 0.35 + random() * 0.92)
      seed(dam.x + 6 + k * (9 + random() * 15), dam.z + 4 + random() * 19, 0.37 + random() * 0.64)
    }
    for (let i = 0; i < 23; i++)
      seed(palace.x + k * (4 + random() * 0.7), palace.z + 17 + i * 0.38, 0.47 + random() * 0.2)
    for (let i = 0; i < 57; i++)
      seed(185 + k * (4 + random() * 4), 211 + random() * 18, 0.32 + random() * 0.44)
  }
  const cache = new Map()
  function field(u, v) {
    const r = randomStream(94675 + u * 2081 + v),
      list = []
    for (let i = 0; i < 48; i++) {
      const x = (u + r()) * step,
        z = (v + r()) * step
      if (reserved(x, z) || roadDist(x, z) < 3.8 || inside(x, z) || inCourtyard(x, z) || shore(x, z) < 12)
        continue
      list.push([x, groundHeight(x, z), z, 0.18 + r() * 0.23, r() * TAU])
    }
    return list
  }
  let lastX, lastZ, enabled
  return (x, z, time, high) => {
    clock.value = time
    const cx = Math.floor(x / step),
      cz = Math.floor(z / step)
    if (lastX === cx && lastZ === cz && enabled === high) return
    lastX = cx
    lastZ = cz
    enabled = high
    low.mesh.visible = high
    low.mesh.count = bushes.mesh.count = 0
    const keep = new Set()
    const r = high ? 3 : 2
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        const id = key(cx + i, cz + j)
        const row = cells.get(id)
        if (row) for (const entry of row) bushes.add(...entry)
        if (!high) continue
        keep.add(id)
        if (!cache.has(id)) cache.set(id, field(cx + i, cz + j))
        for (const entry of cache.get(id)) low.add(...entry)
      }
    for (const id of cache.keys()) if (!keep.has(id)) cache.delete(id)
    bushes.mesh.instanceMatrix.needsUpdate = true
    low.mesh.instanceMatrix.needsUpdate = high
  }
}
