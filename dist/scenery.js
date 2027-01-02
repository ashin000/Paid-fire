import { hillRoads } from './highlands.js'
import { landmarks } from './landmarks.js'
import { reserved, coastLine, coast, towns, taxiRanks } from './district.js'
import { cape } from './cape.js'
import * as T from './three.js'
import {
  groundHeight as ground,
  shore,
  mix,
  clamp,
  randomStream,
  TAU,
  props,
  houses,
  trees,
  roadDist,
} from './island.js'
const { cos, sin } = Math,
  rand = randomStream(300),
  range = (a, b) => mix(a, b, rand())
const palette = new Map()
function color(c) {
  if (!palette.has(c)) palette.set(c, new T.Color(c))
  return palette.get(c)
}
const ivory = 0xfff2d0,
  roof = 0xe9592e,
  ink = 0x203648
const geom = new T.DodecahedronGeometry(1, 0).getAttribute('position')
// Bake face lighting and merge static surfaces so props share draw calls.
export class Batch {
  constructor() {
    this.v = []
    this.c = []
    this.kinds = []
    this.layer = 0
  }
  tri(a, b, d, col, light = 1) {
    const c = color(col)
    this.v.push(...a, ...b, ...d)
    this.kinds.push(this.layer, this.layer, this.layer)
    let r = c.r * light,
      g = c.g * light,
      blue = c.b * (0.18 + 0.82 * light)
    for (let i = 0; i < 3; i++) this.c.push(r, g, blue)
  }
  quad(a, b, c, d, col, light = 1) {
    this.tri(a, b, c, col, light)
    this.tri(a, c, d, col, light)
  }
  box(x, y, z, w, h, d, c) {
    const p = []
    for (let j of [-1, 1])
      for (let [i, k] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        p.push([x + (i * w) / 2, y + (j * h) / 2, z + (k * d) / 2])
    for (let i = 0; i < 4; i++) {
      let k = (i + 1) % 4
      this.quad(p[i], p[i + 4], p[k + 4], p[k], c, [0.85, 0.78, 0.83, 0.67][i])
    }
    this.quad(p[4], p[7], p[6], p[5], c, 1.12)
    this.quad(p[0], p[1], p[2], p[3], c, 0.4)
  }
  cyl(x, y, z, rb, rt, h, c, n = 10, dx = 0, dz = 0) {
    for (let j = 0; j < n; j++) {
      const a = (TAU * j) / n,
        b = (TAU * (j + 1)) / n
      let A = [x + cos(a) * rb, y, z + sin(a) * rb],
        B = [x + cos(b) * rb, y, z + sin(b) * rb]
      let C = [x + dx + cos(b) * rt, y + h, z + dz + sin(b) * rt],
        D = [x + dx + cos(a) * rt, y + h, z + dz + sin(a) * rt]
      this.quad(A, B, C, D, c, 0.72 + 0.34 * cos(a + Math.PI / n + 0.9))
      if (rt) this.tri([x + dx, y + h, z + dz], C, D, c, 1.04)
    }
  }
  rock(x, y, z, w, h, d, c, a = 0) {
    let u = cos(a),
      v = sin(a)
    for (let i = 0; i < geom.count; i += 3) {
      let f = [],
        l = 0.74
      for (let j = i; j < i + 3; j++) {
        let X = geom.getX(j) * u - geom.getZ(j) * v,
          Z = geom.getX(j) * v + geom.getZ(j) * u,
          Y = geom.getY(j)
        f.push([x + w * X, y + h * Y, z + d * Z])
        l += (X * 0.55 + Y - Z * 0.42) * 0.145
      }
      this.tri(...f, c, l)
    }
  }
  mesh(material) {
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.v, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    g.setAttribute('surface', new T.Float32BufferAttribute(this.kinds, 1))
    this.v.length = this.c.length = this.kinds.length = 0
    return new T.Mesh(g, material || new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  }
}
function landColor(x, z, h, s, d) {
  if (s < 0) return 0x199eaf
  if (s < 12 + sin(z * 0.34) + sin(x * 0.27)) return s < 2 ? 0xfff0ca : 0xeac77c
  if (d < 2.95) return d < 2.1 ? 0x797a79 : 0x858381
  if (d < 3.6) return 0x94856d
  const v =
    0.49 + 0.19 * cos(x * 0.24 + z * 0.1) + 0.19 * sin(z * 0.19 - x * 0.04) + 0.15 * sin(x * 0.1 - z * 0.12)
  if (h > 13) return v < 0.51 ? 0x969e43 : 0xadb24f
  return v < 0.27 ? 0x78a344 : v < 0.54 ? 0x8bb244 : v < 0.78 ? 0x9fba4d : 0xb3bf55
}
function* terrain(scene, heights) {
  // Reuse the same samples at seams and for baked slope lighting.
  const stride = Math.sqrt(heights.length),
    cells = []
  for (let j = 0; j < stride; j++) {
    for (let i = 0; i < stride; i++) heights[j * stride + i] = ground((i - 217) * 2, (j - 217) * 2)
    if (j % 8 === 7) yield 'Mapping hills'
  }
  for (let row = -4; row < 4; row++)
    for (let tile = -4; tile < 4; tile++) {
      yield 'Laying roads'
      const pos = [],
        colors = [],
        coverage = [],
        indices = [],
        coarse = [],
        n = 54,
        step = 2
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          let x = (i + n * tile) * step,
            z = (j + n * row) * step,
            s = z > 330 ? shore(x, z) : coast(x, z),
            key = (z / 2 + 217) * stride + x / 2 + 217,
            d = roadDist(x, z),
            h = heights[key]
          if (z > 348 && Math.hypot(Math.abs(x) - 38, z - 395) > 19) h = -2
          let col = color(landColor(x, z, h, s, d))
          let light =
            range(0.93, 1.05) *
            clamp(
              1 +
                (heights[key - 1] - heights[key + 1] + heights[key + stride] - heights[key - stride]) * 0.12,
              0.58,
              1.15,
            )
          pos.push(x, h, z)
          coverage.push(Math.min(15, d), s)
          colors.push(col.r * light, col.g * light, col.b * light)
          let k = j * (n + 1) + i
          // Far tiles keep every edge sample so joins with full detail stay sealed.
          if (i % 3 === 0 && j % 3 === 0 && i < n && j < n && s > -9) {
            const w = n + 1,
              bl = k + w * 3,
              tr = k + 3,
              br = bl + 3
            if (d < 11) {
              for (let r = 0; r < 3; r++)
                for (let q = 0; q < 3; q++) {
                  const a = k + r * w + q
                  coarse.push(a, a + w, a + 1, a + 1, a + w, a + w + 1)
                }
            } else {
              // Stitch to every sample on a fine neighbour's shared edge.
              const left = i === 0 || roadDist(x - 6, z) < 11,
                bottom = j === n - 3 || roadDist(x, z + 6) < 11,
                right = i === n - 3 || roadDist(x + 6, z) < 11,
                top = j === 0 || roadDist(x, z - 6) < 11
              if (left || bottom || right || top) {
                const rim = [
                  k,
                  ...(left ? [k + w, k + w * 2] : []),
                  bl,
                  ...(bottom ? [bl + 1, bl + 2] : []),
                  br,
                  ...(right ? [tr + w * 2, tr + w] : []),
                  tr,
                  ...(top ? [k + 2, k + 1] : []),
                  k,
                ]
                for (let r = 1; r < rim.length; r++) coarse.push(k + w + 1, rim[r - 1], rim[r])
              } else coarse.push(k, bl, tr, tr, bl, br)
            }
          }
          if (i < n && j < n && s > -5) indices.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2)
        }
      if (!indices.length) continue
      const t = new T.BufferGeometry()
      t.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      t.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      t.setAttribute('coverage', new T.Float32BufferAttribute(coverage, 2))
      t.setIndex(indices)
      const floor = new T.Mesh(t, new T.MeshBasicMaterial({ vertexColors: true }))
      floor.name = 'ground'
      floor.userData.fixed = true
      scene.add(floor)
      cells.push({
        floor,
        full: t.index,
        far: new T.Uint16BufferAttribute(coarse, 1),
        x: (tile + 0.5) * 108,
        z: (row + 0.5) * 108,
      })
    }
  return (x, z) => {
    for (const cell of cells) {
      const d = (x - cell.x) ** 2 + (z - cell.z) ** 2
      cell.floor.visible = d < 302 * 302
      cell.floor.geometry.index = d < 123 * 123 ? cell.full : cell.far
    }
  }
}
// Interpolate the coastal trace per vertex, then add the same small ripples as the physics surface.
const waterline = coastLine
  .slice(1)
  .map(([x, z], i) => {
    const [a, b] = coastLine[i]
    return 'edge+=' + Number(z - b).toFixed(1) + '*clamp((w.x-(' + a + '.))/' + (x - a) + '.,0.,1.);'
  })
  .join('\n')
export function panorama(scene, gl) {
  const clouds = { value: null },
    clear = { value: null },
    ready = { value: 0 },
    fair = { value: 0 }
  if (gl) {
    const loader = new T.TextureLoader()
    for (const [file, slot, flag] of [
      ['sunlit', clear, fair],
      ['overcast', clouds, ready],
    ]) {
      loader.load(file + '.jpg', (tex) => {
        tex.wrapS = T.RepeatWrapping
        slot.value = tex
        flag.value = 1
      })
    }
  }
  scene.background = new T.Color(0xffeabb)
  scene.fog = new T.FogExp2(0xbce5e0, 0.00525)
  const sky = new T.Mesh(
    new T.SphereGeometry(470, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      uniforms: {
        clouds,
        clear,
        fair,
        skyCover: { value: 0 },
        ready,
        t: { value: 0 },
        rain: { value: 0 },
        dusk: { value: 0 },
        flash: { value: 0 },
      },
      fragmentShader: `varying vec3 v;
uniform float t,rain,dusk,flash,ready;
uniform sampler2D clouds,clear;
uniform float fair,skyCover;
// Distant gneiss outcrop seen beyond the college. It belongs to the sky
// only. Parallax shifts its profile as the camera crosses the forecourt.
float ridgeNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec4 q=fract(sin(dot(i,vec2(71.1,137.5))+vec4(0.,71.1,137.5,208.6))*41523.354);
 return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);
}
void main(){
 vec3 d=normalize(v);
 float h=clamp(d.y,0.,1.);
 vec2 uv=vec2(.54+atan(d.z,d.x)*.159155+t*.00028, .025+.62*asin(h));
 vec3 photo=texture2D(clouds,uv).rgb;
 vec3 horizon=mix(vec3(.706,.843,.895),vec3(.756,.798,.825),skyCover);
 vec3 base=mix(horizon,vec3(.213,.57,.795),smoothstep(.0,.64,h));
 vec3 high=texture2D(clear,uv).rgb;
 float sunlight=smoothstep(.49,.94,high.r);
 vec3 daylight=mix(base*vec3(.78,.88,1.)+high*.135,high*vec3(.98,1.,1.04),sunlight);
 vec3 sky=mix(base,daylight,fair*smoothstep(.0,.08,h));
 sky=mix(sky,photo*vec3(.984,1.025,1.073)+vec3(.075,.081,.10),ready*skyCover*smoothstep(0.,.085,h));
 float campus=(1.-smoothstep(24.,68.,abs(cameraPosition.x+111.)))*(1.-smoothstep(14.,44.,abs(cameraPosition.z-32.)));
 if(campus>.001&&d.z>.234&&d.y>0.){
    vec2 slopes=d.xy/d.z;
    vec2 q=slopes*(1.-(cameraPosition.z-32.)*.0067)+vec2((cameraPosition.x+111.)*.007,(cameraPosition.y-8.)*.011);
    float w=q.x-.32;
    float jag=ridgeNoise(vec2(w*6.3,5.))* .063 +ridgeNoise(vec2(w*39.2,1.))*.026+ridgeNoise(vec2(w*122.,6.))*.012;
    float rim=.633-.41*smoothstep(.18,1.68,abs(w))+jag;
    float hill=(1.-smoothstep(rim-.004,rim,q.y))*smoothstep(.04,.13,h);
    vec2 uv2=vec2(q.x*1.92+.34*q.y,q.y*.71);
    float crag=ridgeNoise(uv2*7.)*.54+ridgeNoise(uv2*21.)*.29+ridgeNoise(uv2*107.)*.17;
    float canopy=ridgeNoise(q*69.)*.61+ridgeNoise(q*213.)*.39;
    vec3 rock=mix(vec3(.194,.196,.225),vec3(.519,.463,.418),smoothstep(.19,.91,crag));
    vec3 ridge=mix(rock,vec3(.089,.141,.094)+canopy*vec3(.178,.251,.103),1.-smoothstep(.516,.742,q.y+canopy*.227+crag*.071));
    ridge=mix(ridge,horizon,.17+.33*(1.-smoothstep(.14,.6,h)));
    sky=mix(sky,ridge,hill*campus);
 }
 float sun=max(0.,dot(d,normalize(vec3(.42,.116,-.83))));
 sky=mix(sky,sky*mix(vec3(1.2,.79,.54),vec3(.41,.48,.71),smoothstep(.0,.52,h))+
   vec3(.64,.38,.17)*pow(sun,63.)+smoothstep(.9992,.99965,sun),dusk);
 sky=mix(sky,sky*vec3(.53,.61,.7)+.065+flash*.35,rain);
 gl_FragColor=vec4(sky,1.);
}
`,
    }),
  )
  sky.name = 'Cloud panorama'
  sky.userData.fixed = true
  sky.renderOrder = -2
  scene.add(sky)
  return sky
}
function atmosphere(scene, gl) {
  const sky = panorama(scene, gl)
  const sea = new T.Mesh(
    new T.PlaneGeometry(1750, 1750, 80, 80),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, dusk: { value: 0 }, rain: { value: 0 } },
      vertexShader: `varying vec3 w;varying float edge;uniform float time,rain;void main(){
      w=(modelMatrix*vec4(position,1.)).xyz;
      edge=${coastLine[0][1]}.;
      ${waterline}
      float swell=sin(w.x*.22+w.z*.18+time*1.5)+.6*cos(w.z*.26-time*1.14);
      w.y+=swell*(.16+.38*rain)*smoothstep(310.,378.,length(w.xz));
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying vec3 w;varying float edge;uniform float time,dusk,rain;
   void main(){
     float coast=w.z-edge-2.2*sin(w.x*.087)*cos(w.z*.093)-1.6*sin(w.x*.21);
     coast=min(coast,length(vec2(abs(w.x)-38.,w.z-395.))-19.);
     float k=sin(w.z*2.1+sin(w.x*.51+time)+time*1.5)+sin(w.x*.7+sin(w.z*1.6-time));
     vec3 c=mix(vec3(.17,.654,.619),vec3(.041,.343,.472),smoothstep(0.,48.,coast+k));
     float ripples=sin(w.x*4.3+time*1.8+sin(w.z*2.9))*sin(w.z*5.7-time*1.5+k);
     vec3 n=normalize(vec3(k*.06,1.,ripples*.21));
     vec3 eye=normalize(cameraPosition-w);
     float shine=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(.42,.38-dusk*.28,-.83)))),44.);
     c+=vec3(.92,.77,.48)*shine+vec3(.12,.14,.12)*smoothstep(1.55,1.76,k+ripples*.3);
     c=mix(c,vec3(.51,.73,.83),pow(1.-max(eye.y,0.),4.)*.63);
     c+=vec3(.50,.37,.33)*(1.-smoothstep(.6,1.2,coast+.48*k));
     c+=vec3(.43,.35,.3)*(1.-smoothstep(.05,.4,abs(coast-2.4+sin(time)+k*.34)));
     c=mix(c,c*vec3(.99,.6,.59)+vec3(1.,.57,.19)*shine,dusk);
     c=mix(c,c*vec3(.45,.53,.59),rain);
     gl_FragColor=vec4(mix(c,vec3(.8,.92,.89),smoothstep(180.,465.,length(cameraPosition-w))),1.);
   }`,
    }),
  )
  sea.rotation.x = -Math.PI / 2
  sea.position.y = 0.04
  sea.userData.fixed = true
  scene.add(sea)
  const storm = new T.Mesh(
    new T.CylinderGeometry(1, 1, 80, 128, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { time: { value: 0 } },
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float time; varying vec2 v;
   void main(){
     float a=.16+.24*pow(.5+.5*sin(170.*v.y-time*3.+sin(v.x*128.)*.5),16.);
     float k=pow(.5+.5*cos(v.x*628.32+sin(48.*v.y+time*1.9)),30.);
     gl_FragColor=vec4(.18,.72,.99,(a+.27*k)*(1.-smoothstep(.35,.88,v.y)));
   }`,
    }),
  )
  scene.add(storm)
  return (time, cam, z, weather = { rain: 0, dusk: 0, flash: 0 }) => {
    for (const k of ['rain', 'dusk', 'flash']) sky.material.uniforms[k].value = weather[k]
    for (const k of ['rain', 'dusk']) sea.material.uniforms[k].value = weather[k]
    sea.visible = coast(cam.position.x, cam.position.z) < 225
    sky.material.uniforms.skyCover.value = weather.cloud ?? weather.rain
    sky.position.copy(cam.position)
    sky.material.uniforms.t.value = time
    sea.material.uniforms.time.value = time
    storm.visible = !!z
    if (z) {
      storm.scale.set(z.r, 1, z.r)
      storm.position.set(z.x, 36, z.z)
      storm.material.uniforms.time.value = time
    }
  }
}
// Software rendering and tests can also build synchronously.
export function scenery(scene, gl = false) {
  const steps = buildScenery(scene, gl)
  let result
  do result = steps.next()
  while (!result.done)
  return result.value
}
export function* buildScenery(scene, gl = false) {
  const sky = atmosphere(scene, gl)
  const heights = new Float32Array(435 * 435)
  const groundLod = yield* terrain(scene, heights)
  const fixed = []
  let budget = 0
  // Group fixed geometry by world tile so a handset only submits visible districts.
  const tiles = new Map()
  function at(x, z) {
    const key = Math.floor(x / 78) * 32 + Math.floor(z / 78)
    if (!tiles.has(key)) tiles.set(key, new Batch())
    return tiles.get(key)
  }
  const b = new Batch(),
    sh = new Batch(),
    wind = []
  function shadow(x, z, w, d, spin = 0) {
    let mid = [x, ground(x, z) + 0.097, z]
    function point(a) {
      let X = x + w * cos(a) * cos(spin) - d * sin(a) * sin(spin),
        Z = z + w * cos(a) * sin(spin) + d * sin(a) * cos(spin)
      return [X, ground(X, Z) + 0.09, Z]
    }
    for (let i = 0; i < 9; i++) sh.tri(mid, point((TAU * i) / 9), point((TAU * (i + 1)) / 9), 0x173346)
  }
  for (let { x, y, z, w, d, palette, walls, style } of houses) {
    if (++budget % 20 === 0) yield 'Building towns'
    const b = at(x, z)
    b.layer = 1
    let wall = [0xdbcbb1, 0xdddace, 0xa2bebb, 0xd4b497, 0xcacabc][palette],
      trim = [0x46565c, 0x526862, 0x39616c, 0x855041, 0x535e64][palette]
    for (let [xx, zz, ww, dd, lo, hi] of walls) {
      b.box(xx, y + (hi + lo) / 2, zz, ww, hi - lo, dd, wall)
      if (lo < 0) b.box(xx, y - 0.48, zz, ww + 0.05, 1.9, dd + 0.05, trim)
    }
    for (let k of [-1, 1]) {
      let Z = z + (d / 2) * k,
        X = x + (w / 2) * k
      for (let j of [-1, 1]) {
        b.box(x + 1.46 * j, y + 1.22, Z, 0.19, 3.9, 0.43, trim)
        b.box(X, y + 1.74, z + 1.48 * j, 0.43, 1.67, 0.15, trim)
        b.box(X, y + 0.84, z + (d / 2) * j, 0.41, 5.93, 0.41, ivory)
      }
      b.box(x, y + 3.15, Z, 3.23, 0.23, 0.48, trim)
      b.box(X, y + 2.53, z, 0.48, 0.18, 3.35, trim)
      b.box(x, y + 3.67, Z, w + 0.6, 0.18, 0.42, ivory)
    }
    // Use the same floor elevation as the collision model. Inset panels leave
    // all four doorways open and are thin enough to stay within the jambs.
    b.layer = style === 'tiled' ? 4 : 10
    b.box(x, y - 0.049, z, w - 0.08, 0.18, d - 0.08, style === 'tiled' ? 0xa17855 : 0xbeb7a7)
    for (const k of [-1, 1]) {
      const windowX = x + k * (w / 4 + 0.7)
      const pane = (w - 2.8) / 2 - 0.64
      for (const j of [-1, 1]) {
        const Z = z + d * 0.5 * j
        b.layer = 8
        b.box(windowX, y + 1.94, Z, pane, 1.46, 0.337, 0x324957)
        b.layer = 1
        b.box(windowX, y + 1.17, Z, pane + 0.23, 0.105, 0.54, ivory)
        b.box(windowX, y + 2.72, Z, pane + 0.31, 0.11, 0.57, trim)
        b.box(windowX, y + 1.94, Z, 0.076, 1.47, 0.382, ivory)
      }
      b.layer = 4
      b.box(x + k * (w / 2 - 0.164), y + 2.12, z + k * (d / 4 + 0.72), 0.063, 1.28, 1.42, trim)
      b.layer = 0
      b.box(x + k * (w / 2 - 0.2), y + 2.12, z + k * (d / 4 + 0.72), 0.025, 1.12, 1.26, wall)
    }
    b.layer = 0
    b.box(x, y + 3.676, z, 1.82, 0.124, 0.38, trim)
    b.box(x, y + 3.606, z, 1.69, 0.048, 0.27, 0xfff0c3)
    b.layer = 1
    b.box(x, y + 3.88, z, w + 1, 0.28, d + 1, ink)
    if (style !== 'tiled') {
      shadow(x - 1, z + 1.35, w * 0.7, d * 0.72)
      continue
    }
    b.layer = 2
    const e = w / 2 + 0.65,
      l = d / 2 + 0.65,
      t = y + 4.02,
      shingle = palette === 3 ? 0x35879a : palette === 4 ? 0xd0532b : roof
    for (let k of [-1, 1]) {
      b.quad(
        [x - e, t, z + k * l],
        [x + e, t, z + k * l],
        [x + e - 2.1, t + 1.85, z],
        [x - e + 2.1, t + 1.85, z],
        shingle,
        k < 0 ? 1 : 0.76,
      )
      b.tri(
        [x + k * e, t, z - l],
        [x + k * e, t, z + l],
        [x + k * (e - 2.1), t + 1.85, z],
        shingle,
        k > 0 ? 0.91 : 0.59,
      )
      // Baked roof courses and simple timber shutters save the per-slat geometry.
      b.layer = 4
      for (const side of [-1, 1])
        b.box(x + k * (w * 0.5 + 0.198), y + 1.73, z + side * 1.91, 0.087, 1.59, 0.684, trim)
      b.layer = 2
      b.box(x, t, z + k * l, w + 1.38, 0.2, 0.19, shingle)
    }
    b.box(x, t + 1.83, z, w - 2.55, 0.25, 0.3, shingle)
    b.layer = 1
    b.box(x - w * 0.24, t + 1, z + 0.94, 0.74, 2.55, 0.69, ivory)
    b.box(x - w * 0.24, t + 2.35, z + 0.94, 0.95, 0.22, 0.95, trim)
    shadow(x - 1, z + 1.35, w * 0.7, d * 0.72)
  }
  for (let { kind, x, y, z, w, d, h, c } of props) {
    if (++budget % 100 === 0) yield 'Building towns'
    const b = at(x, z)
    // Use embedded stone for hillside cover. A flat box at this elevation
    // would hang out of a cut bank. Keep the original collision footprint.
    if (
      kind === 'crate' &&
      [-1, 1].some((u) => [-1, 1].some((v) => Math.abs(ground(x + (u * w) / 2, z + (v * d) / 2) - y) > 0.45))
    ) {
      b.layer = 3
      b.rock(x, y + 0.14, z, w * 0.62, 1.48, d * 0.62, 0x857f77, x * 0.5)
      continue
    }
    b.layer = kind === 'rock' ? 3 : kind === 'crate' ? 4 : kind === 'wall' ? 1 : 0
    shadow(x - 0.6, z + 0.55, w * 0.81, d * 0.78)
    if (kind === 'rock')
      b.rock(
        x,
        y + h * 0.23,
        z,
        w * 0.66,
        h * 0.9,
        d * 0.71,
        [0x888781, 0x6f767b, 0xa89d85][c],
        range(-0.25, 0.25),
      )
    if (kind === 'crate') {
      b.box(x, y + h * 0.4, z, w, h * 1.2, d, 0xb37339)
      for (let k of [-1, 1]) {
        b.box(x + k * 0.61, y + h * 0.4, z, 0.14, h * 1.25, d + 0.06, 0x503d35)
        b.box(x, y + h * 0.4 + k * 0.54, z, w + 0.11, 0.14, d + 0.11, 0xeab55c)
      }
      b.box(x, y + 0.76, z + 0.881, 0.53, 0.33, 0.03, ivory)
    }
    if (kind === 'container') {
      let tint = [0x1887ab, 0xd84c29, 0x216276, 0xedaa37][c]
      b.box(x, y + h * 0.43, z, w, h * 1.14, d, tint)
      for (let i = -3.9; i <= 4; i += 0.57) b.box(x + i, y + 1.52, z, 0.14, 3.05, d + 0.125, tint)
      for (let k of [-1, 1]) {
        b.box(x, y + 1.58 + k * 1.47, z, w + 0.15, 0.22, d + 0.19, ink)
        b.box(x, y + 1.5, z + k * 0.89, w + 0.16, 2.88, 0.13, ivory)
      }
    }
    if (kind === 'wall') {
      b.box(x, y + 0.1, z, w, 2.2, d, 0xa5aca9)
      b.box(x, y + 1.16, z, w + 0.13, 0.22, d + 0.13, ivory)
    }
    if (kind === 'turbine') {
      b.cyl(x, y - 0.7, z, 1.04, 0.49, h + 0.7, ivory)
      b.cyl(x, y - 0.17, z, 1.36, 1.27, 0.55, 0x949187, 12)
      b.box(x, y + 1.49, z + 0.91, 0.9, 2.25, 0.3, 0x626b63)
      b.box(x, y + 1.46, z + 1.086, 0.74, 2.05, 0.07, 0xb9c1b2)
      b.box(x, y + 1.96, z + 1.134, 0.35, 0.23, 0.034, 0xb57322)
      for (let j = 1; j <= 2; j++)
        b.cyl(x, y + (h * j) / 3, z, 1.038 - j * 0.18, 1.038 - j * 0.18, 0.14, 0x999788, 12)
      b.box(x, y + h, z, 1.6, 1.25, 3.4, ivory)
      const rotor = new Batch()
      rotor.rock(0, 0, 0, 1, 1, 1, 0xe46537)
      for (let i = 0; i < 3; i++) {
        const a = (i * TAU) / 3,
          p = (r, s) => [r * cos(a) - s * sin(a), r * sin(a) + s * cos(a), 0]
        rotor.quad(p(0.35, 0.13), p(3, 0.88), p(11, 0.18), p(11, -0.16), ivory)
        rotor.tri(p(0.35, 0.13), p(11, -0.16), p(1, -0.47), ivory, 0.8)
        rotor.tri(p(10, 0.25), p(11, 0.1), p(10, -0.2), roof)
      }
      let blades = rotor.mesh()
      blades.position.set(x, y + h, z + 2.1)
      scene.add(blades)
      wind.push(blades)
    }
  }
  b.layer = 1
  const x = 26,
    z = -106,
    y = ground(x, z)
  for (let i = 0; i < 5; i++)
    b.cyl(x, y - 1 + i * 4.33, z, 3.39 - 0.25 * i, 3.14 - 0.25 * i, 4.34, i % 2 ? 0xef4024 : ivory, 20)
  b.cyl(x, y + 20.6, z, 2.45, 3.3, 1, ink, 20)
  b.cyl(x, y + 21.57, z, 1.84, 1.84, 2.85, 0xffdc58, 16)
  b.cyl(x, y + 24.39, z, 2.33, 0.35, 1.8, roof, 16)
  b.cyl(x, y + 26, z, 0.16, 0.1, 2.5, ink, 8)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    b.box(x + 1.87 * cos(a), y + 23, z + 1.87 * sin(a), 0.13, 2.91, 0.13, ink)
    b.box(x + 3.12 * cos(a), y + 22.08, z + 3.12 * sin(a), 0.1, 1.08, 0.1, ink)
  }
  for (let i = 0; i < 3; i++) b.box(x, y + 2.5 + 6 * i, z + 3.26 - i * 0.34, 0.79, 1.36, 0.21, ink)
  shadow(x - 4, z + 3, 9.6, 3, -0.65)
  const basicLeaves = new Batch()
  for (let { x, y, z, a, h, palm } of trees) {
    if (++budget % 100 === 0) yield 'Planting palms'
    const b = at(x, z)
    shadow(x - 1.42, z + 1.5, h * 0.64, h * 0.28, -0.91)
    b.layer = 5
    if (palm) {
      const u = cos(a) * 1.2,
        v = sin(a) * 1.2
      b.cyl(x, y - 0.4, z, 0.39, 0.22, h * 0.59 + 0.4, 0x8b5836, 7, u * 0.22, v * 0.22)
      b.cyl(x + u * 0.22, y + 0.58 * h, z + v * 0.22, 0.23, 0.16, 0.42 * h, 0x9d6d3b, 7, u * 0.78, v * 0.78)
      if (gl) {
        if (h > 8.45) {
          b.layer = 0
          b.cyl(x + u * 0.94, y + h - 0.37, z + v * 0.94, 0.22, 0.37, 0.36, 0x5a6a31, 6)
        }
        continue
      }
      b.layer = 6
      for (let i = 0; i < 10; i++) {
        let t = a + (i * TAU) / 10,
          l = range(0.39, 0.57) * h,
          k = i % 2 ? 1.6 : 0.76
        let pt = (r, o, s) => [x + u + r * cos(t) - s * sin(t), y + h + o, z + v + r * sin(t) + s * cos(t)]
        let col = [0x38924b, 0x65a62e, 0x379750, 0x469731, 0x9aba33][i % 5]
        for (let sign of [-1, 1]) {
          let p = pt(l * 0.44, k - 0.27, sign * 0.75)
          basicLeaves.tri(pt(0, 0, 0), pt(l * 0.46, k, 0), p, col, sign < 0 ? 0.78 : 1.09)
          basicLeaves.tri(p, pt(l * 0.46, k, 0), pt(l, k - 2.03, 0), col, sign < 0 ? 0.68 : 0.95)
        }
      }
    } else {
      b.cyl(x, y - 0.4, z, 0.48, 0.28, h * 0.82, 0x68472e, 6)
      if (gl) continue
      b.layer = 6
      basicLeaves.rock(x, y + h * 0.84, z, h * 0.52, h * 0.54, h * 0.5, 0x529338, a)
      basicLeaves.rock(x + 1, y + h * 0.62, z - 1, h * 0.42, h * 0.35, h * 0.47, 0x76aa35, a)
    }
  }
  if (!gl) {
    for (let i = 0; i < 4600; i++) {
      let x = range(-370, 345),
        z = range(-370, 345)
      if (reserved(x, z) || shore(x, z) < 14 || roadDist(x, z) < 3.4) continue
      const y = ground(x, z) - 0.1,
        h = range(0.25, 0.62),
        col = i % 7 === 0 ? 0xfbe173 : i % 2 ? 0xb8c83e : 0x73972f
      for (let j = -1; j <= 1; j++)
        basicLeaves.tri(
          [x - 0.13, y, z + j * 0.08],
          [x + 0.19, y, z - j * 0.08],
          [x + j * 0.38, y + h - 0.09 * Math.abs(j), z],
          col,
        )
    }
    const crowns = basicLeaves.mesh()
    crowns.name = 'crowns'
    crowns.userData.fixed = true
    scene.add(crowns)
  }
  b.layer = 3
  for (let i = 0; i < 26; i++) {
    const a = range(0, TAU),
      r = range(478, 556),
      x = r * cos(a),
      z = r * sin(a),
      h = range(12, 53),
      w = range(18, 63)
    if (z > -140) continue
    b.rock(x, -7, z, w, h, w * 0.9, 0x657480, a)
    b.rock(x, 1, z, w * 0.82, h * 0.91, w * 0.84, 0x648756, a)
  }
  b.layer = 0
  for (let i = 0; i < 16; i++) {
    const a = range(0, TAU),
      r = range(424, 469),
      x = r * cos(a),
      z = r * sin(a)
    if (coast(x, z) > -8) continue
    b.cyl(x, -0.33, z, 1.07, 1.57, 1.41, 0x904e2e, 6)
    b.box(x, 4.1, z, 0.14, 6, 0.14, ink)
    b.tri([x, 7, z], [x, 1.6, z], [x + 3.3, 1.6, z + 1.8], ivory)
    b.tri([x - 0.28, 6.48, z], [x - 0.28, 1.84, z], [x - 2.67, 1.84, z - 1.5], roof)
  }
  for (const [site, ranks] of Object.entries(taxiRanks)) {
    for (const [x, z] of ranks) {
      const X = towns[site].x + x,
        Z = towns[site].z + z
      shadow(X, Z, 1.82, 0.89)
      shadow(X - 0.25, Z, 1.51, 0.655)
      for (const k of [-1, 1]) shadow(X - 0.944, Z + 0.615 * k, 0.286, 0.164)
      shadow(X + 1.235, Z, 0.273, 0.167)
    }
  }
  shadow(-31, 52, 8.8, 1.59)
  shadow(-29, 53.46, 3.33, 0.978)
  yield* hillRoads(at, heights)
  const flow = yield* landmarks(scene, at, gl, shadow)
  cape(at(0, 395))
  for (const tile of [b, ...tiles.values()]) {
    if (++budget % 8 === 0) yield 'Finishing streets'
    const mesh = tile.mesh()
    if (tile !== b && gl) {
      mesh.geometry.computeBoundingSphere()
      fixed.push(mesh)
    }
    mesh.name = 'scenery'
    mesh.userData.fixed = true
    scene.add(mesh)
  }
  const sunShadows = sh.mesh(
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  )
  sunShadows.name = 'shade'
  sunShadows.userData.fixed = true
  scene.add(sunShadows)
  return (time, cam, zone, weather) => {
    if (gl) {
      const { x, z } = cam.position
      groundLod(x, z)
      for (const mesh of fixed) {
        const { center, radius } = mesh.geometry.boundingSphere
        mesh.visible = (x - center.x) ** 2 + (z - center.z) ** 2 < (172 + radius) ** 2
      }
    }
    sky(time, cam, zone, weather)
    flow(time)
    wind.forEach((t, i) => (t.rotation.z = time * 0.49 + i * 0.93))
  }
}
