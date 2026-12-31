import { landmarks } from './landmarks.js'
import { reserved, coastLine, coast } from './district.js'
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
      this.quad(p[i], p[k], p[k + 4], p[i + 4], c, [1, 0.85, 0.6, 0.48][i])
    }
    this.quad(...p.slice(4), c, 1.12)
    this.quad(...p.slice(0, 4), c, 0.4)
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
function landColor(x, z, h, s) {
  if (s < 0) return 0x199eaf
  if (s < 12 + sin(z * 0.34) + sin(x * 0.27)) return s < 2 ? 0xfff0ca : 0xeac77c
  const d = roadDist(x, z)
  if (d < 2.95) return d < 2.1 ? 0xd6aa70 : 0xbd9757
  if (d < 3.6) return 0xbba74e
  const v =
    0.49 + 0.19 * cos(x * 0.24 + z * 0.1) + 0.19 * sin(z * 0.19 - x * 0.04) + 0.15 * sin(x * 0.1 - z * 0.12)
  if (h > 13) return v < 0.51 ? 0x969e43 : 0xadb24f
  return v < 0.27 ? 0x78a344 : v < 0.54 ? 0x8bb244 : v < 0.78 ? 0x9fba4d : 0xb3bf55
}
function terrain(scene) {
  for (let row = -4; row < 4; row++)
    for (let tile = -4; tile < 4; tile++) {
      const pos = [],
        colors = [],
        coverage = [],
        indices = [],
        n = 54,
        step = 2
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          let x = (i + n * tile) * step,
            z = (j + n * row) * step,
            s = z > 330 ? shore(x, z) : coast(x, z),
            h = ground(x, z)
          if (z > 348 && Math.hypot(Math.abs(x) - 38, z - 395) > 19) h = -2
          let col = color(landColor(x, z, h, s))
          let light =
            range(0.93, 1.05) *
            clamp(
              1 + (ground(x - 1, z) - ground(x + 1, z) + ground(x, z + 1) - ground(x, z - 1)) * 0.24,
              0.58,
              1.15,
            )
          pos.push(x, h, z)
          coverage.push(Math.min(15, roadDist(x, z)), s)
          colors.push(col.r * light, col.g * light, col.b * light)
          let k = j * (n + 1) + i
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
function atmosphere(scene) {
  scene.background = new T.Color(0xffeabb)
  scene.fog = new T.FogExp2(0xbce5e0, 0.00525)
  const sky = new T.Mesh(
    new T.SphereGeometry(470, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      uniforms: { t: { value: 0 }, rain: { value: 0 }, dusk: { value: 0 }, flash: { value: 0 } },
      fragmentShader: `varying vec3 v;
uniform float t,rain,dusk,flash;
float hash(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 f=fract(p);f=f*f*(3.-2.*f);
 vec2 i=floor(p);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float clouds(vec2 uv){
 return noise(uv)*.55+noise(uv*2.17)*.26+noise(uv*4.38)*.13+noise(uv*8.73)*.06;
}
void main(){
 vec3 d=normalize(v);
 float h=max(0.,d.y);
 vec3 sunDir=normalize(vec3(.42,.38-dusk*.28,-.83));
 float sun=max(0.,dot(d,sunDir));
 vec3 sky=mix(vec3(1.,.89,.71),vec3(.38,.76,.89),smoothstep(.0,.32,h));
 sky=mix(sky,vec3(.076,.36,.68),smoothstep(.19,.93,h));
 sky=mix(sky,mix(vec3(1.,.56,.28),vec3(.12,.18,.39),smoothstep(.005,.61,h)),dusk);
 sky+=vec3(.34,.18,.045)*pow(sun,10.)+vec3(.40,.33,.22)*pow(sun,120.);
 vec2 uv=(d.xz/(.09+h))*2.4+vec2(.009*t,.004*t);
 float cloud=clouds(uv);
 float edge=smoothstep(.45,.66,cloud)*smoothstep(.015,.16,h);
 vec3 mist=mix(vec3(1.,.967,.87),vec3(.70,.78,.85),smoothstep(.53,.8,cloud));
 mist+=vec3(.19,.11,.055)*pow(sun,8.);
 sky=mix(sky,mix(mist,vec3(.91,.55,.42),dusk*.62),edge*.91);
 sky+=vec3(.65,.58,.41)*pow(sun,700.)+vec3(1.)*smoothstep(.9994,.9996,sun);
 sky=mix(sky,mix(vec3(.55,.66,.73),vec3(.095,.16,.26),h*.45+cloud*.69)+flash*.35,rain*.98);
 gl_FragColor=vec4(sky,1.);
}
`,
    }),
  )
  sky.userData.fixed = true
  sky.renderOrder = -2
  scene.add(sky)
  const sea = new T.Mesh(
    new T.PlaneGeometry(1750, 1750, 192, 192),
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
     vec3 c=mix(vec3(.15,.833,.79),vec3(.025,.48,.66),smoothstep(0.,48.,coast+k));
     float ripples=sin(w.x*4.3+time*1.8+sin(w.z*2.9))*sin(w.z*5.7-time*1.5+k);
     vec3 n=normalize(vec3(k*.06,1.,ripples*.21));
     vec3 eye=normalize(cameraPosition-w);
     float shine=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(.42,.38-dusk*.28,-.83)))),44.);
     c+=vec3(.92,.77,.48)*shine+vec3(.12,.14,.12)*smoothstep(1.55,1.76,k+ripples*.3);
     c=mix(c,vec3(.42,.74,.85),pow(1.-max(eye.y,0.),4.)*.6);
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
export function scenery(scene, gl = false) {
  const sky = atmosphere(scene)
  terrain(scene)
  // Group fixed geometry by world tile so a handset only submits visible districts.
  const tiles = new Map()
  function at(x, z) {
    const key = Math.floor(x / 110) * 32 + Math.floor(z / 110)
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
  for (let { x, y, z, w, d, palette, walls } of houses) {
    const b = at(x, z)
    b.layer = 1
    let wall = [0xffe5ae, 0xfffcde, 0x80d3cd, 0xffcc81, 0xf4efcd][palette],
      trim = [0x136887, 0x41888b, 0x23627a, 0xab4830, 0x23577b][palette]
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
      b.box(X, y + 0.93, z, 0.57, 0.18, 3.36, ivory)
      b.box(X, y + 2.53, z, 0.48, 0.18, 3.35, trim)
      b.box(x, y + 3.67, Z, w + 0.6, 0.18, 0.42, ivory)
    }
    b.box(x, y + 3.88, z, w + 1, 0.28, d + 1, ink)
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
      // Thin overlapping ridges break up the sunlit roof slopes.
      for (let row = 1; row < 9; row++) {
        const f = row / 9
        b.box(x, t + f * 1.85 + 0.012, z + k * l * (1 - f), 2 * (e - f * 2.1), 0.044, 0.065, shingle)
      }
      for (let side of [-1, 1]) {
        const wx = x + k * (w * 0.5 + 0.255),
          wz = z + side * 1.91
        b.box(wx, y + 1.73, wz, 0.087, 0.16 + 1.43, 0.68, trim)
        for (let slat = 0; slat < 6; slat++)
          b.box(wx + k * 0.065, y + 1.1 + slat * 0.23, wz, 0.065, 0.055, 0.6, ivory)
      }
      b.box(x, t, z + k * l, w + 1.38, 0.2, 0.19, shingle)
    }
    b.box(x, t + 1.83, z, w - 2.55, 0.25, 0.3, shingle)
    b.layer = 1
    b.box(x - w * 0.24, t + 1, z + 0.94, 0.74, 2.55, 0.69, ivory)
    b.box(x - w * 0.24, t + 2.35, z + 0.94, 0.95, 0.22, 0.95, trim)
    shadow(x - 1, z + 1.35, w * 0.7, d * 0.72)
  }
  for (let { kind, x, y, z, w, d, h, c } of props) {
    const b = at(x, z)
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
    const b = at(x, z)
    shadow(x - 1.42, z + 1.5, h * 0.64, h * 0.28, -0.91)
    b.layer = 5
    if (palm) {
      const u = cos(a) * 1.2,
        v = sin(a) * 1.2
      b.cyl(x, y - 0.4, z, 0.39, 0.22, h * 0.59 + 0.4, 0x8b5836, 7, u * 0.22, v * 0.22)
      b.cyl(x + u * 0.22, y + 0.58 * h, z + v * 0.22, 0.23, 0.16, 0.42 * h, 0x9d6d3b, 7, u * 0.78, v * 0.78)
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
      b.layer = 6
      basicLeaves.rock(x, y + h * 0.84, z, h * 0.52, h * 0.54, h * 0.5, 0x529338, a)
      basicLeaves.rock(x + 1, y + h * 0.62, z - 1, h * 0.42, h * 0.35, h * 0.47, 0x76aa35, a)
    }
  }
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
  const flow = landmarks(scene, at, gl)
  cape(at(0, 395))
  for (const tile of [b, ...tiles.values()]) {
    const mesh = tile.mesh()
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
    sky(time, cam, zone, weather)
    flow(time)
    wind.forEach((t, i) => (t.rotation.z = time * 0.49 + i * 0.93))
  }
}
