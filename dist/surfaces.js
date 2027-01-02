import { districtAtlas } from './occlusion.js'
import * as T from './three.js'
import { roads, trunk } from './roads.js'
import { MAP_EDGE } from './island.js'

// A single local atlas avoids interpolating a distance field across 2 m terrain
// triangles. Red = road bed, green = gravel shoulder, blue = road paint.
function roadMask(renderer) {
  const c = document.createElement('canvas')
  c.width = c.height = Math.min(
    renderer.capabilities.maxTextureSize,
    matchMedia('(pointer:fine)').matches ? 3072 : 2048,
  )
  const ctx = c.getContext('2d', { alpha: false })
  const scale = c.width / (2 * MAP_EDGE)
  ctx.setTransform(scale, 0, 0, scale, c.width / 2, c.height / 2)
  ctx.lineJoin = ctx.lineCap = 'round'
  function stroke(path, width, col, dash = []) {
    ctx.beginPath()
    for (const [x, z] of path) ctx.lineTo(x, z)
    ctx.strokeStyle = col
    ctx.lineWidth = width
    ctx.setLineDash(dash)
    ctx.stroke()
  }
  for (const path of roads) stroke(path, path === trunk ? 10.1 : 7.78, '#006400')
  for (const path of roads) stroke(path, path === trunk ? 8.84 : 6.97, '#00ed00')
  for (const path of roads) stroke(path, path === trunk ? 8.05 : 6.32, '#ffffef')
  for (const path of roads) stroke(path, path === trunk ? 7.58 : 5.92, '#ffff00')
  for (const path of roads) stroke(path, path === trunk ? 7.12 : 5.43, '#e7e700')
  // Keep the atlas under the physical pavement for distant terrain LOD.
  for (const path of roads) stroke(path, path === trunk ? 8.28 : 6.95, '#ffff00')
  const map = new T.CanvasTexture(c)
  map.flipY = false
  map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  return map
}
const textures = [
  'grass',
  'grass-normal',
  'road',
  'road-normal',
  'shore',
  'track',
  'meadow',
  'highland',
  'paving',
  'wall',
  'wall-normal',
  'roof',
  'roof-normal',
  'bark',
  'wood',
  'stone',
  'stone-normal',
  'canvas',
  'canvas-normal',
]
const groups = {
  ground: ['grass', 'grass-normal', 'road', 'road-normal', 'shore', 'track', 'meadow', 'highland', 'paving'],
  scenery: [
    'wall',
    'wall-normal',
    'roof',
    'roof-normal',
    'bark',
    'wood',
    'stone',
    'stone-normal',
    'road',
    'road-normal',
    'paving',
  ],
  fabric: ['canvas', 'canvas-normal'],
}
const key = (s) => 'tex_' + s.replace('-', '_')

// Materials start with the original vertex colors while the scans stream in.
// Each group becomes visible together so a missing normal never turns a surface black.
export function scanLibrary(renderer, clouds) {
  const maps = {},
    ready = {},
    wet = { value: 0 },
    clock = { value: 0 }
  for (const file of textures) maps[file] = { value: null }
  for (const tag in groups) ready[tag] = { value: 0 }
  const shared = new Map(),
    uploads = []
  const asphalt = { value: null },
    district = { value: null }
  let started = false
  function load() {
    if (started) return
    started = true
    asphalt.value = roadMask(renderer)
    district.value = districtAtlas(renderer)
    const loader = new T.TextureLoader()
    const aniso = Math.min(2, renderer.capabilities.getMaxAnisotropy())
    let cursor = 0
    function next() {
      if (cursor === textures.length) return
      const name = textures[cursor++]
      loader.load(
        name + '.jpg',
        (tex) => {
          tex.wrapS = tex.wrapT = T.RepeatWrapping
          tex.anisotropy = aniso
          tex.colorSpace = name.endsWith('normal') ? T.NoColorSpace : T.SRGBColorSpace
          uploads.push([name, tex])
          next()
        },
        undefined,
        () => {
          console.warn('Surface unavailable', name)
          next()
        },
      )
    }
    next()
    next()
  }
  return {
    load,
    // Upload at most one mip chain per frame, even on a cached restart.
    pump() {
      if (!uploads.length) return
      const [name, tex] = uploads.shift()
      renderer.initTexture(tex)
      maps[name].value = tex
      for (const tag in groups) ready[tag].value = groups[tag].every((k) => maps[k].value) ? 1 : 0
    },
    ready,
    wet,
    clock,
    material(mesh, tag) {
      if (!mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals()
      mesh.castShadow = tag !== 'ground'
      mesh.receiveShadow = true
      const id = tag + mesh.material.side
      if (shared.has(id)) return shared.get(id)
      const mat = new T.MeshStandardMaterial({
        vertexColors: true,
        side: mesh.material.side,
        roughness: 0.84,
        metalness: 0,
      })
      shared.set(id, mat)
      mat.shadowSide = T.DoubleSide
      mat.customProgramCacheKey = () => tag
      mat.onBeforeCompile = (shader) => {
        let vars = groups[tag].map((k) => 'uniform sampler2D ' + key(k) + ';').join('\n')
        if (tag !== 'fabric') {
          shader.uniforms.districtAtlas = district
          vars += '\nuniform sampler2D districtAtlas;'
        }
        if (tag === 'ground') {
          shader.uniforms.roadAtlas = asphalt
          vars += '\nuniform sampler2D roadAtlas;'
        }
        if (tag === 'scenery') {
          shader.uniforms.reflectedSky = clouds
          vars += '\nuniform sampler2D reflectedSky;'
        }
        for (const k of groups[tag]) shader.uniforms[key(k)] = maps[k]
        Object.assign(shader.uniforms, { scans: ready[tag], wet, clock })
        const attrs =
          tag === 'ground' ? 'attribute vec2 coverage;' : tag === 'scenery' ? 'attribute float surface;' : ''
        const varying = 'varying vec3 sPos; varying vec3 sNorm; varying vec2 sCoverage;'
        const init =
          tag === 'ground'
            ? 'sCoverage=coverage;'
            : tag === 'scenery'
              ? 'sCoverage=vec2(surface,0.);'
              : 'sCoverage=vec2(0.);'
        shader.vertexShader =
          attrs +
          '\n' +
          varying +
          '\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
    #include <begin_vertex>
    sPos=position;sNorm=normal;${init}
   `,
          )
        shader.fragmentShader =
          vars + '\n' + varying + '\nuniform float scans,wet,clock;\n' + shader.fragmentShader
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
    #include <color_fragment>
    vec3 scanNormal=vec3(0.,0.,1.);
    vec2 scanUV=sPos.xz;
    float film=wet;
    if(scans>.5){
      ${tag === 'ground' ? ground : tag === 'scenery' ? scenery : fabric}
    }
   `,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `
    #include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.19,film);
    diffuseColor.rgb*=1.-film*.23;
   `,
          )
          .replace(
            '#include <normal_fragment_maps>',
            `
    #include <normal_fragment_maps>
    vec3 pu=dFdx(-vViewPosition),pv=dFdy(-vViewPosition);
    vec2 du=dFdx(scanUV),dv=dFdy(scanUV);
    vec3 tangent=cross(pv,normal)*du.x+cross(normal,pu)*dv.x;
    vec3 bitangent=cross(pv,normal)*du.y+cross(normal,pu)*dv.y;
    float inv=inversesqrt(max(1.e-14,max(dot(tangent,tangent),dot(bitangent,bitangent))));
    normal=normalize(normal*max(.3,scanNormal.z)+inv*(tangent*scanNormal.x+bitangent*scanNormal.y));
   `,
          )
      }
      return mat
    },
  }
}

const ground = `
 scanUV=sPos.xz*.21;
 // Distinct inland, coastal and highland soils. Large-scale coverage is
 // independent of the close tiling so even distant hills break up naturally.
 vec2 world=sPos.xz;
 float edge=texture2D(tex_grass,scanUV*.23).g;
 float patchiness=texture2D(tex_highland,world*.023).r;
 vec3 stripe=texture2D(roadAtlas,world/${(2 * MAP_EDGE).toFixed(1)}+.5).rgb;
 float path=smoothstep(.09,.94,stripe.r+(edge-.15)*.44);
 float verge=max(stripe.g,1.-smoothstep(3.52,6.2,sCoverage.x+1.65*patchiness));
 float beach=1.-smoothstep(7.6,16.,sCoverage.y+2.9*patchiness);
 vec3 grass=texture2D(tex_grass,scanUV).rgb;
 vec3 gravel=texture2D(tex_road,scanUV*.93).rgb;
 vec3 sand=texture2D(tex_shore,scanUV*1.16).rgb;
 vec3 turf=texture2D(tex_meadow,vec2(world.x+world.y,world.x-world.y)*.088).rgb;
 vec3 footpath=texture2D(tex_track,world*.274).rgb;
 vec3 gn=texture2D(tex_grass_normal,scanUV).xyz*2.-1.;
 vec3 rn=texture2D(tex_road_normal,scanUV*.93).xyz*2.-1.;
 scanNormal=mix(gn,rn,max(path,beach));
 scanNormal.xy*=.81;
 float highland=smoothstep(10.,30.,sPos.y);
 float arid=smoothstep(105.,237.,world.x)*(1.-smoothstep(-70.,100.,world.y));
 float crag=smoothstep(.112,.51,1.-abs(sNorm.y));
 vec3 meadow=mix(grass*vec3(.83,1.18,.73),turf*vec3(2.10,2.83,1.97),.52+highland*.24);
 meadow=mix(meadow,texture2D(tex_highland,world*.064).rgb*vec3(1.,1.29,.86),.64*arid+.24*highland);
 meadow=mix(meadow,footpath*vec3(.82,.86,.74),max(crag,verge*.75));
 float tarStain=texture2D(tex_road,world*.046).r;
 vec3 track=gravel*vec3(1.03,1.08,1.19)*(.86+2.4*tarStain);
 // Faded paint follows the geometry of every curved road.
 float paint=mix(smoothstep(.225,.54,stripe.b),clamp(stripe.b*1.35,0.,1.),smoothstep(13.,32.,length(vViewPosition)));
 float line=paint*(1.-smoothstep(32.,108.,length(vViewPosition)));
 track=mix(track,vec3(.68,.662,.555),line*clamp(.61+footpath.r-tarStain,.3,.93));
 vec3 base=mix(mix(meadow,track,path),sand*vec3(2.15,2.06,1.88),beach*(1.-path));
 vec2 court=abs(world-vec2(-146.,-42.));
 vec3 lots=texture2D(districtAtlas,world/${(2 * MAP_EDGE).toFixed(1)}+.5).rgb;
 float walk=1.-smoothstep(2.28,2.71,abs(world.x+146.));
 float square=1.-smoothstep(0.,.42,max(court.x-20.,court.y-10.));
 float tiled=max(square,walk*step(-44.,world.y)*step(world.y,-11.));
 tiled=max(tiled,(1.-path)*lots.b);
 if(tiled>.001)base=mix(base,texture2D(tex_paving,world*.35).rgb*1.28,tiled);
 base*=1.-.64*lots.r;
 float variation=.835+.055*sin(.41*world.x+.14*world.y)+edge*.24+.42*patchiness;
 float puddles=smoothstep(.09,.28,texture2D(tex_road,scanUV*.13).g)*path;
 film*=mix(.22,.96,puddles);
 vec2 ripple=fract(sPos.xz*1.32)-.5;
 float wave=sin(49.*length(ripple)-clock*13.);
 scanNormal.xy=mix(scanNormal.xy,ripple*wave*.15,film*film);
 diffuseColor.rgb=mix(base*variation,diffuseColor.rgb*vec3(.58,.75,.57),.05+.18*smoothstep(38.,140.,length(vViewPosition)));
`
const scenery = `
 vec3 an=abs(sNorm);
 vec2 uv=an.y>.62?sPos.xz:(an.x>an.z?sPos.zy:sPos.xy);
 float kind=sCoverage.x;
 scanUV=uv*.26;
 if(kind>.5&&kind<1.5){
  vec3 plaster=texture2D(tex_wall,scanUV).rgb;
  float stain=texture2D(tex_wall,uv*vec2(.129,.064)).g;
 float runoff=texture2D(tex_wall,uv*vec2(.72,.081)).r;
 diffuseColor.rgb*=(.31+2.46*plaster)*clamp(.62+.7*stain+.56*runoff,.52,1.19);
  scanNormal=texture2D(tex_wall_normal,scanUV).xyz*2.-1.;
 }else if(kind>=1.5&&kind<2.5){
  scanUV=sPos.xz*.208;
  vec3 tile=texture2D(tex_roof,scanUV).rgb;
  diffuseColor.rgb=mix(tile*1.62,diffuseColor.rgb,.28);
  scanNormal=texture2D(tex_roof_normal,scanUV).xyz*2.-1.;
 }else if(kind>=2.5&&kind<3.5){
  diffuseColor.rgb=mix(texture2D(tex_stone,scanUV).rgb*1.23,diffuseColor.rgb,.23);
  scanNormal=texture2D(tex_stone_normal,scanUV).xyz*2.-1.;
 }else if(kind>=3.5&&kind<4.5){
  diffuseColor.rgb=mix(texture2D(tex_wood,uv*.74).rgb*1.48,diffuseColor.rgb,.32);
 }else if(kind>=4.5&&kind<5.5){
  diffuseColor.rgb=mix(texture2D(tex_bark,uv*vec2(.48,.56)).rgb*1.6,diffuseColor.rgb,.14);
 }else if(kind>12.5){
   // Polished indoor tile. A fine grout line and a subtle stone vein
   // replace the outdoor cobbles on the floors of the public buildings.
   vec2 grid=abs(fract(uv*1.58)-.5);
   float seam=smoothstep(.474,.499,max(grid.x,grid.y));
   float grain=texture2D(tex_stone,uv*.28).g;
   vec3 tint=mix(vec3(.461,.394,.302),vec3(.78,.736,.66),smoothstep(.055,.43,grain));
   float ao=texture2D(districtAtlas,sPos.xz/${(2 * MAP_EDGE).toFixed(1)}+.5).r;
   diffuseColor.rgb=mix(diffuseColor.rgb*.81,tint*(1.-.52*seam)*(1.-.66*ao),an.y);
   film=.55;
 }else if(kind>11.5){
   float bead=.5+.5*sin(47.*sPos.y+clock*18.+sPos.x*4.);
   diffuseColor.rgb=mix(vec3(.095,.54,.72),vec3(.86,.97,1.),bead*bead);
   film=1.;
 }else if(kind>10.5){
   scanUV=uv*.29;
   vec3 tar=texture2D(tex_road,scanUV).rgb;
   float wear=texture2D(tex_wall,uv*.062).r;
   diffuseColor.rgb=tar*vec3(.64,.72,.84)*(.93+.75*wear)+.009;
   scanNormal=texture2D(tex_road_normal,scanUV).xyz*2.-1.;
   scanNormal.xy*=1.33;
 }else if(kind>9.5){
   scanUV=uv*.32;
   vec3 pebble=texture2D(tex_paving,scanUV).rgb;
   diffuseColor.rgb=mix(diffuseColor.rgb,pebble*1.24,.84);
   scanNormal=texture2D(tex_stone_normal,scanUV).xyz*2.-1.;
 }else if(kind>8.5){
   scanUV=uv*vec2(.16,.24);
   vec3 rock=texture2D(tex_stone,scanUV).rgb;
   float course=floor(uv.y*2.1);
   vec2 joint=abs(fract(uv*vec2(.94,2.1)+vec2(.45*mod(course,2.),0.))-.5);
   float mortar=smoothstep(.44,.5,max(joint.y,joint.x));
   diffuseColor.rgb=mix(diffuseColor.rgb,rock*vec3(.86,.95,.93),.81)*(.95+.13*sin(course*27.)-.32*mortar);
   scanNormal=texture2D(tex_stone_normal,scanUV).xyz*2.-1.;
 }else if(kind>7.5){
  // Project the same sky onto glass without rendering another camera.
  vec3 viewRay=normalize(sPos-cameraPosition);
  vec3 ray=reflect(viewRay,normalize(sNorm));
  vec2 lookup=vec2(.54+atan(ray.z,ray.x)*.159155+clock*.00028,.045+.62*asin(clamp(ray.y,0.,1.)));
  vec3 reflected=texture2D(reflectedSky,lookup).rgb;
  float grime=texture2D(tex_wall,uv*.42).r;
  float grazing=1.-abs(dot(viewRay,normalize(sNorm)));
  float sheen=.08+.31*smoothstep(-.16,.27,ray.y)+.33*grazing*grazing;
  vec3 skyTone=mix(vec3(.046,.085,.121),reflected,smoothstep(-.14,.12,ray.y));
  diffuseColor.rgb=diffuseColor.rgb*.68+skyTone*sheen*(.85+grime*.4);
  diffuseColor.rgb+=vec3(.028,.072,.096)*smoothstep(.0,.39,ray.y);
  film=.79;
 }else if(kind>6.5){
  scanUV=uv*.22;
  vec3 tar=texture2D(tex_road,scanUV).rgb;
  float wear=texture2D(tex_wall,uv*.046).g;
  diffuseColor.rgb=tar*(1.88+wear*.95)+diffuseColor.rgb*.20;
  scanNormal=texture2D(tex_road_normal,scanUV).xyz*2.-1.;
  scanNormal.xy*=1.6;
 }else if(kind>5.5){
  diffuseColor.rgb*=vec3(.61,.82,.72);
 }
 if((kind>6.5&&kind<7.5)||(kind>9.5&&kind<10.5)){
   vec3 lots=texture2D(districtAtlas,sPos.xz/${(2 * MAP_EDGE).toFixed(1)}+.5).rgb;
   diffuseColor.rgb*=1.-.624*lots.r;
   if(kind<7.5){
      float track=smoothstep(.04,.62,lots.g);
      diffuseColor.rgb*=.85-.31*track;
      film=mix(film,.59,.35*track);
   }
 }
 scanNormal.xy*=.6;
 film*=.35+.47*an.y;
`
const fabric = `
 vec3 n=abs(sNorm);
 scanUV=(n.y>.65?sPos.xz:(n.x>n.z?sPos.zy:sPos.xy))*3.8;
 vec3 cloth=texture2D(tex_canvas,scanUV).rgb;
 // Preserve the skin and polished fittings. Pattern follows the local fabric as the joints move.
 float textile=(1.-smoothstep(.16,.28,diffuseColor.r))*smoothstep(.7,.95,diffuseColor.g/max(.001,diffuseColor.r));
 float folds=sin(117.*sPos.y+sin(sPos.x*28.+sPos.z*18.)*2.);
 vec2 camo=scanUV*.85+vec2(.033*folds,.06*sin(sPos.z*23.));
 float dye=texture2D(tex_canvas,camo*.57).g;
 float patchTone=smoothstep(.12,.29,dye+.041*sin(17.*camo.x+sin(13.*camo.y)));
 diffuseColor.rgb*=mix(vec3(.95),(.67+clamp(cloth.g*2.8,.08,.87)+.043*folds)*mix(vec3(.76,.82,.75),vec3(1.14,1.1,.96),patchTone),textile);
 scanNormal=texture2D(tex_canvas_normal,scanUV).xyz*2.-1.;
 scanNormal.xy*=.08+.22*textile;
 film*=.24;
`
