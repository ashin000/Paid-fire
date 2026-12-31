import { muzzleHeight } from './pose.js'
import * as T from './three.js'
import { height, inside, randomStream, clamp, mix } from './island.js'

// The automatic cycle is a function of match time, including for spectators.
// A player can lock a look in the graphics settings without changing collision.
export function conditions(time, mode = 'dynamic') {
  const t = time % 150
  const smooth = (x) => {
    const f = clamp(x, 0, 1)
    return f * f * (3 - 2 * f)
  }
  const window = (a, b, c, d) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)))
  const dusk = mode === 'sunset' ? 1 : mode === 'dynamic' ? window(11, 42, 58, 85) : 0
  const rain = mode === 'rain' ? 1 : mode === 'dynamic' ? window(68, 87, 110, 136) : 0
  const wet = mode === 'rain' ? 1 : mode === 'dynamic' ? window(71, 97, 119, 149) : 0
  const flash = rain ** 3 * Math.exp(-((time + 8) % 17.7) * 6)
  const cloud = mode === 'overcast' ? 1 : mode === 'dynamic' ? window(58, 79, 119, 148) : rain
  return { dusk, rain, wet, flash, cloud }
}

export class Climate {
  constructor(scene, gl) {
    this.scene = scene
    this.gl = gl
    this.tint = new T.Color()
    this.mode = 'dynamic'
    if (!gl) return
    const rng = randomStream(5732),
      pos = []
    for (let i = 0; i < 1800; i++) {
      const x = rng() * 24 - 12,
        z = rng() * 24 - 12,
        y = rng() * 16 - 8
      pos.push(x, y, z, x, y, z)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute(
      'endOfDrop',
      new T.Float32BufferAttribute(
        Array.from({ length: 3600 }, (_, i) => i % 2),
        1,
      ),
    )
    const streak = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock: { value: 0 }, intensity: { value: 0 } },
      vertexShader: `uniform float clock;attribute float endOfDrop;varying float opacity;
   void main(){
    vec3 speed=vec3(2.5,-13.5,.62);
    vec3 unwrapped=position+speed*clock;
    vec3 box=vec3(24.,16.,24.);
    vec3 p=mod(unwrapped-cameraPosition+.5*box,box)-box*.5;
    float nearFade=smoothstep(.45,2.6,length(p));
    opacity=nearFade*(1.-smoothstep(6.,12.,length(p)))*(.22+.52*endOfDrop);
    gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p+speed*.026*endOfDrop,1.);
   }`,
      fragmentShader: `uniform float intensity;varying float opacity;
   void main(){gl_FragColor=vec4(.82,.9,1.,opacity*intensity*.66);}`,
    })
    this.drops = new T.LineSegments(geo, streak)
    this.drops.frustumCulled = false
    scene.add(this.drops)
    this.rings = new T.InstancedMesh(
      new T.RingGeometry(0.77, 1, 12),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.24,
        side: T.DoubleSide,
        depthWrite: false,
        color: 0xc1e8fd,
      }),
      100,
    )
    this.rings.frustumCulled = false
    this.dummy = new T.Object3D()
    this.dummy.rotation.x = -Math.PI / 2
    this.impacts = Array.from({ length: 100 }, () => ({ target: new T.Vector3(), life: 0 }))
    scene.add(this.rings)
    this.muzzle = new T.PointLight(0xff9933, 0, 3.5, 1.8)
    scene.add(this.muzzle)
  }
  update(m, dt, quality) {
    const s = conditions(m.time, this.mode)
    const p = m.me,
      house = inside(p.x, p.z, -0.2)
    s.sheltered = !!house && p.y < house.y + 3.6
    m.weather = s
    if (!this.gl) return
    this.scene.fog.density = 0.0078 + s.rain * 0.0063 + s.dusk * 0.0015
    this.scene.fog.color
      .setHex(0xb1d5e4)
      .lerp(this.tint.setHex(0xc0cbd2), s.cloud)
      .lerp(this.tint.setHex(0xffc18c), s.dusk)
      .lerp(this.tint.setHex(0x92a7b2), s.rain)
    this.muzzle.intensity = quality === 'high' ? p.flash * 55 : 0
    this.muzzle.position.set(
      p.x + Math.sin(m.angle) * 0.92,
      p.y + muzzleHeight(p),
      p.z - Math.cos(m.angle) * 0.92,
    )
    const rain = s.sheltered ? 0 : s.rain
    this.drops.visible = rain > 0.01
    this.rings.visible = this.drops.visible && quality === 'high'
    this.drops.geometry.setDrawRange(0, quality === 'low' ? 880 : 3600)
    this.drops.material.uniforms.clock.value = m.time
    this.drops.material.uniforms.intensity.value = rain
    if (!this.rings.visible) return
    const n = this.rings.count
    this.rings.material.opacity = rain * 0.26
    for (let i = 0; i < n; i++) {
      const entry = this.impacts[i]
      entry.life -= dt
      if (entry.life <= 0) {
        const x = p.x + (Math.random() - 0.5) * 14,
          z = p.z + (Math.random() - 0.5) * 14
        entry.target.set(x, height(x, z) + 0.032, z)
        entry.life = Math.random() * 0.34
        entry.hidden = !!inside(x, z)
      }
      this.dummy.position.copy(entry.target)
      this.dummy.scale.setScalar(entry.hidden ? 0 : 0.12 * mix(1, 0.15, entry.life / 0.34))
      this.dummy.updateMatrix()
      this.rings.setMatrixAt(i, this.dummy.matrix)
    }
    this.rings.instanceMatrix.needsUpdate = true
  }
}
