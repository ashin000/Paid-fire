import * as T from './three.js'
import { TAU, trees, randomStream } from './island.js'
const { sin, cos, abs, pow } = Math

// Cut-out leaf silhouettes avoid drawing thousands of individual leaflets.
function leaves(palm) {
  const width = 256,
    H = 512,
    data = new Uint8Array(width * H * 4)
  const rand = randomStream(243)
  for (let j = 0; j < H; j++)
    for (let i = 0; i < width; i++) {
      const k = (j * width + i) * 4,
        u = (i / width) * 2 - 1,
        v = j / H
      const a = abs(u),
        root = v - a * (0.095 + 0.1 * v) + 0.005 * sin(16 * u)
      const spread = pow(Math.max(0, sin(PI * root)), 0.64)
      let tone, opaque
      if (palm) {
        const t = root * 31 + (u > 0 ? 0.28 : 0)
        const f = t - Math.floor(t),
          size = 0.74 + 0.22 * sin(Math.floor(t) * 8.1)
        const spine = a < 0.03 * (1 - v) + 0.004
        opaque = spine || (root > 0 && a < spread * size && f < 0.998 - 0.48 * a)
        tone = spine ? 1.16 : 0.72 + 0.25 * sin(f * PI) + 0.13 * sin(22 * Math.floor(t)) + 0.09 * rand()
      } else {
        const blade = Math.max(0, sin(PI * v)) ** 0.73
        opaque = a < blade * (0.91 + 0.035 * sin(147 * v))
        tone = 0.67 + 0.16 * cos(u * 3) + 0.14 * abs(sin(root * 47)) + 0.13 * rand() + (a < 0.022 ? 0.14 : 0)
      }
      data[k] = Math.min(255, 205 * tone)
      data[k + 1] = Math.min(255, 237 * tone)
      data[k + 2] = Math.min(255, 176 * tone)
      data[k + 3] = opaque ? 255 : 0
    }
  const texture = new T.DataTexture(data, width, H)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
const PI = Math.PI
function crown(palm) {
  const pos = [],
    uv = [],
    colors = [],
    idx = []
  const rand = randomStream(4592)
  const n = palm ? 16 : 145
  for (let i = 0; i < n; i++) {
    const theta = i * 2.39996,
      r = rand() * 0.31
    const up = palm ? i / n : rand()
    const scale = palm ? 0.53 - up * 0.29 + rand() * 0.064 : 0.174 + rand() * 0.19
    const ax = palm ? 0 : r * cos(theta),
      az = palm ? 0 : r * sin(theta)
    const ay = palm ? 0 : -0.31 + up * 0.38
    const color = new T.Color([0x81af40, 0x658f3b, 0x497437, 0x709336, 0x98b747][i % 5])
    const count = palm ? 7 : 2
    for (let row = 0; row <= count; row++) {
      const f = row / count
      const t = theta + f * 0.14
      const reach = scale * f
      const w = (palm ? 0.076 : 0.098) * (1 - 0.34 * up)
      const y =
        ay +
        (palm
          ? (0.29 + up * 0.32) * f - (0.56 - up * 0.21) * f * f
          : scale * (up - 0.45) * f + 0.052 * sin(f * PI))
      const k = pos.length / 3
      for (const s of [-1, 1]) {
        const offset = s * w
        pos.push(
          ax + cos(t) * reach - sin(t) * offset,
          y + s * 0.028 * sin(theta + f * 2),
          az + sin(t) * reach + cos(t) * offset,
        )
        uv.push(s === -1 ? 0 : 1, f)
        const light = 0.65 + up * 0.28 + f * 0.34
        colors.push(color.r * light, color.g * light, color.b * light)
      }
      if (row) idx.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}
export function canopy(scene) {
  const clock = { value: 0 },
    storm = { value: 0 }
  const groups = []
  for (const palm of [true, false]) {
    const specimens = trees.filter((t) => !!t.palm === palm)
    const mat = new T.MeshLambertMaterial({
      map: leaves(palm),
      side: T.DoubleSide,
      vertexColors: true,
      alphaTest: 0.37,
    })
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { breeze: clock, storm })
      shader.vertexShader =
        'uniform float breeze,storm;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    float phase=instanceMatrix[3].x*.27+instanceMatrix[3].z*.11;
    float bend=uv.y*uv.y*(.012+.026*storm);
    transformed.y+=bend*(sin(breeze*2.7+phase+position.x*6.)+.38*sin(5.5*breeze+position.z*8.));
    transformed.x+=bend*(.8+sin(1.8*breeze+phase));
   `,
        )
    }
    const batch = new T.InstancedMesh(crown(palm), mat, specimens.length)
    const model = new T.Object3D()
    specimens.forEach(({ x, y, z, h, a }, i) => {
      model.position.set(
        x + (palm ? 1.2 * cos(a) : 0),
        y + h * (palm ? 1 : 0.88),
        z + (palm ? 1.2 * sin(a) : 0),
      )
      model.scale.setScalar(h)
      model.rotation.y = a
      model.updateMatrix()
      batch.setMatrixAt(i, model.matrix)
    })
    batch.castShadow = batch.receiveShadow = true
    scene.add(batch)
    groups.push(batch)
  }
  const simple = scene.getObjectByName('crowns')
  return (time, high, rain) => {
    simple.visible = !high
    for (const g of groups) g.visible = high
    clock.value = time
    storm.value = rain
  }
}
