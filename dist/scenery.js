import * as T from './three.js'
import {height as ground,shore,mix,clamp,randomStream,TAU,props,houses,trees,roadDist} from './island.js'
const {cos,sin}=Math, rand=randomStream(300),range=(a,b)=>mix(a,b,rand())
const palette=new Map()
function color(c){if(!palette.has(c))palette.set(c,new T.Color(c));return palette.get(c)}
const ivory=0xfff2d0,roof=0xe9592e,ink=0x203648
const geom=new T.DodecahedronGeometry(1,0).getAttribute('position')
// Bake face lighting and merge static surfaces so props share draw calls.
export class Batch{
 constructor(){this.v=[];this.c=[]}
 tri(a,b,d,col,light=1){
  const c=color(col);this.v.push(...a,...b,...d)
  let r=c.r*light,g=c.g*light,blue=c.b*(.18+.82*light)
  for(let i=0;i<3;i++)this.c.push(r,g,blue)
 }
 quad(a,b,c,d,col,light=1){this.tri(a,b,c,col,light);this.tri(a,c,d,col,light)}
 box(x,y,z,w,h,d,c){
  const p=[]
  for(let j of [-1,1])for(let [i,k] of [[-1,-1],[1,-1],[1,1],[-1,1]])p.push([x+i*w/2,y+j*h/2,z+k*d/2])
  for(let i=0;i<4;i++){let k=(i+1)%4;this.quad(p[i],p[k],p[k+4],p[i+4],c,[1,.85,.6,.48][i])}
  this.quad(...p.slice(4),c,1.12);this.quad(...p.slice(0,4),c,.4)
 }
 cyl(x,y,z,rb,rt,h,c,n=10,dx=0,dz=0){
  for(let j=0;j<n;j++){
    const a=TAU*j/n,b=TAU*(j+1)/n
    let A=[x+cos(a)*rb,y,z+sin(a)*rb],B=[x+cos(b)*rb,y,z+sin(b)*rb]
    let C=[x+dx+cos(b)*rt,y+h,z+dz+sin(b)*rt],D=[x+dx+cos(a)*rt,y+h,z+dz+sin(a)*rt]
    this.quad(A,B,C,D,c,.72+.34*cos(a+Math.PI/n+.9))
    if(rt)this.tri([x+dx,y+h,z+dz],C,D,c,1.04)
  }
 }
 rock(x,y,z,w,h,d,c,a=0){
  let u=cos(a),v=sin(a)
  for(let i=0;i<geom.count;i+=3){
    let f=[],l=.74
    for(let j=i;j<i+3;j++){
      let X=geom.getX(j)*u-geom.getZ(j)*v,Z=geom.getX(j)*v+geom.getZ(j)*u,Y=geom.getY(j)
      f.push([x+w*X,y+h*Y,z+d*Z]);l+=(X*.55+Y-Z*.42)*.145
    }
    this.tri(...f,c,l)
  }
 }
 mesh(material){
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.v,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  this.v.length=this.c.length=0
  return new T.Mesh(g,material||new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 }
}
function landColor(x,z,h,s){
 if(s<0)return 0x199eaf
 if(s<12+sin(z*.34)+sin(x*.27))return s<2?0xfff0ca:0xeac77c
 const d=roadDist(x,z)
 if(d<2.95)return d<2.1?0xd6aa70:0xbd9757
 if(d<3.6)return 0xbba74e
 const v=.49+.19*cos(x*.24+z*.1)+.19*sin(z*.19-x*.04)+.15*sin(x*.1-z*.12)
 if(h>13)return v<.51?0x969e43:0xadb24f
 return v<.27?0x78a344:v<.54?0x8bb244:v<.78?0x9fba4d:0xb3bf55
}
function terrain(scene){
 const pos=[],colors=[],indices=[],n=218,step=1.7
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   let x=(i-n/2)*step,z=(j-n/2)*step,s=shore(x,z),h=ground(x,z)
   let col=color(landColor(x,z,h,s))
   let light=range(.93,1.05)*clamp(1+(ground(x-1,z)-ground(x+1,z)+ground(x,z+1)-ground(x,z-1))*.24,.58,1.15)
   pos.push(x,h,z);colors.push(col.r*light,col.g*light,col.b*light)
   let k=j*(n+1)+i
   if(i<n&&j<n&&s>-5)indices.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
 }
 const t=new T.BufferGeometry()
 t.setAttribute('position',new T.Float32BufferAttribute(pos,3));t.setAttribute('color',new T.Float32BufferAttribute(colors,3));t.setIndex(indices)
 scene.add(new T.Mesh(t,new T.MeshBasicMaterial({vertexColors:true})))
}
function atmosphere(scene){
 scene.background=new T.Color(0xffeabb);scene.fog=new T.FogExp2(0xbce5e0,.00525)
 const sky=new T.Mesh(new T.SphereGeometry(470,32,18),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 v;
   void main(){
     vec3 d=normalize(v);
     float h=max(0.,d.y),sun=max(0.,dot(d,normalize(vec3(.42,.32,-.83))));
     vec3 c=mix(vec3(.98,.93,.76),vec3(.32,.78,.91),smoothstep(.0,.32,h));
     c=mix(c,vec3(.035,.40,.69),smoothstep(.22,.95,h));
     c+=vec3(.4,.24,.06)*pow(sun,14.)+vec3(.5,.39,.22)*pow(sun,160.)+vec3(1.)*smoothstep(.9988,.9991,sun);
     gl_FragColor=vec4(c,1.);
   }`
 }))
 sky.renderOrder=-2;scene.add(sky)
 const clouds=new Batch()
 for(let i=0;i<30;i++){
   let a=TAU*i/30,r=range(275,340),h=range(34,104)
   for(let j=-3;j<=3;j++){
     let w=range(14,34),X=cos(a)*r+j*16*sin(a),Z=sin(a)*r-j*16*cos(a)
     let s=w*(1-Math.abs(j)*.21)
     clouds.rock(X,h+s*.55,Z,w,s,w,0xfff7df,a)
   }
 }
 let cloud=clouds.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));scene.add(cloud)
 const sea=new T.Mesh(new T.PlaneGeometry(1250,1250),new T.ShaderMaterial({
   uniforms:{time:{value:0}},
   vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
   fragmentShader:`varying vec3 w;uniform float time;
   void main(){
     float s=length(w.xz);float a=atan(w.z,w.x);
     float coast=s-158.-10.*sin(3.*a+1.)-6.*cos(6.*a+.2)-4.*sin(10.*a);
     float k=sin(w.z*2.1+sin(w.x*.51+time)+time*1.5)+sin(w.x*.7+sin(w.z*1.6-time));
     vec3 c=mix(vec3(.15,.833,.79),vec3(.025,.48,.66),smoothstep(0.,48.,coast+k));
     c+=vec3(.14,.16,.13)*smoothstep(1.6,1.72,k);
     c+=vec3(.50,.37,.33)*(1.-smoothstep(.6,1.2,coast+.48*k));
     c+=vec3(.43,.35,.3)*(1.-smoothstep(.05,.4,abs(coast-2.4+sin(time)+k*.34)));
     gl_FragColor=vec4(mix(c,vec3(.8,.92,.89),smoothstep(180.,465.,length(cameraPosition-w))),1.);
   }`
 }))
 sea.rotation.x=-Math.PI/2;sea.position.y=.04;scene.add(sea)
 const storm=new T.Mesh(new T.CylinderGeometry(1,1,80,128,1,true),new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0}},
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float time; varying vec2 v;
   void main(){
     float a=.16+.24*pow(.5+.5*sin(170.*v.y-time*3.+sin(v.x*128.)*.5),16.);
     float k=pow(.5+.5*cos(v.x*628.32+sin(48.*v.y+time*1.9)),30.);
     gl_FragColor=vec4(.18,.72,.99,(a+.27*k)*(1.-smoothstep(.35,.88,v.y)));
   }`
 }))
 scene.add(storm)
 return (time,cam,z)=>{
   sky.position.copy(cam.position);cloud.position.copy(cam.position);cloud.rotation.y=time*.0012;sea.material.uniforms.time.value=time
   storm.visible=!!z
   if(z){storm.scale.set(z.r,1,z.r);storm.position.set(z.x,36,z.z);storm.material.uniforms.time.value=time}
 }
}
export function scenery(scene){
 const sky=atmosphere(scene);terrain(scene)
 const b=new Batch(),sh=new Batch(),wind=[]
 function shadow(x,z,w,d,spin=0){
   let mid=[x,ground(x,z)+.097,z]
   function point(a){
     let X=x+w*cos(a)*cos(spin)-d*sin(a)*sin(spin),Z=z+w*cos(a)*sin(spin)+d*sin(a)*cos(spin)
     return [X,ground(X,Z)+.09,Z]
   }
   for(let i=0;i<9;i++)sh.tri(mid,point(TAU*i/9),point(TAU*(i+1)/9),0x173346)
 }
 for(let {x,y,z,w,d,palette,walls} of houses){
   let wall=[0xffe5ae,0xfffcde,0x80d3cd,0xffcc81,0xf4efcd][palette],trim=[0x136887,0x41888b,0x23627a,0xab4830,0x23577b][palette]
   for(let [xx,zz,ww,dd,lo,hi] of walls){
     b.box(xx,y+(hi+lo)/2,zz,ww,hi-lo,dd,wall)
     if(lo<0)b.box(xx,y-.48,zz,ww+.05,1.9,dd+.05,trim)
   }
   for(let k of [-1,1]){
     let Z=z+d/2*k,X=x+w/2*k
     for(let j of [-1,1]){
       b.box(x+1.46*j,y+1.22,Z,.19,3.9,.43,trim);b.box(X,y+1.74,z+1.48*j,.43,1.67,.15,trim)
       b.box(X,y+.84,z+d/2*j,.41,5.93,.41,ivory)
     }
     b.box(x,y+3.15,Z,3.23,.23,.48,trim);b.box(X,y+.93,z,.57,.18,3.36,ivory)
     b.box(X,y+2.53,z,.48,.18,3.35,trim);b.box(x,y+3.67,Z,w+.6,.18,.42,ivory)
   }
   b.box(x,y+3.88,z,w+1,.28,d+1,ink)
   const e=w/2+.65,l=d/2+.65,t=y+4.02,shingle=palette===3?0x35879a:palette===4?0xd0532b:roof
   for(let k of [-1,1]){
     b.quad([x-e,t,z+k*l],[x+e,t,z+k*l],[x+e-2.1,t+1.85,z],[x-e+2.1,t+1.85,z],shingle,k<0?1:.76)
     b.tri([x+k*e,t,z-l],[x+k*e,t,z+l],[x+k*(e-2.1),t+1.85,z],shingle,k>0?.91:.59)
     b.box(x,t,z+k*l,w+1.38,.2,.19,shingle)
   }
   b.box(x,t+1.83,z,w-2.55,.25,.3,shingle);b.box(x-w*.24,t+1,z+.94,.74,2.55,.69,ivory)
   b.box(x-w*.24,t+2.35,z+.94,.95,.22,.95,trim)
   shadow(x-1,z+1.35,w*.7,d*.72)
 }
 for(let {kind,x,y,z,w,d,h,c} of props){
   shadow(x-.6,z+.55,w*.81,d*.78)
   if(kind==='rock')b.rock(x,y+h*.23,z,w*.66,h*.9,d*.71,[0x888781,0x6f767b,0xa89d85][c],range(-.25,.25))
   if(kind==='crate'){
     b.box(x,y+h*.4,z,w,h*1.2,d,0xb37339)
     for(let k of [-1,1]){
       b.box(x+k*.61,y+h*.4,z,.14,h*1.25,d+.06,0x503d35)
       b.box(x,y+h*.4+k*.54,z,w+.11,.14,d+.11,0xeab55c)
     }
     b.box(x,y+.76,z+.881,.53,.33,.03,ivory)
   }
   if(kind==='container'){
     let tint=[0x1887ab,0xd84c29,0x216276,0xedaa37][c]
     b.box(x,y+h*.43,z,w,h*1.14,d,tint)
     for(let i=-3.9;i<=4;i+=.57)b.box(x+i,y+1.52,z,.14,3.05,d+.125,tint)
     for(let k of [-1,1]){b.box(x,y+1.58+k*1.47,z,w+.15,.22,d+.19,ink);b.box(x,y+1.5,z+k*.89,w+.16,2.88,.13,ivory)}
   }
   if(kind==='wall'){b.box(x,y+.1,z,w,2.2,d,0xa5aca9);b.box(x,y+1.16,z,w+.13,.22,d+.13,ivory)}
   if(kind==='turbine'){
     b.cyl(x,y-.7,z,1.04,.49,h+.7,ivory);b.box(x,y+h,z,1.6,1.25,3.4,ivory)
     const rotor=new Batch();rotor.rock(0,0,0,1,1,1,0xe46537)
     for(let i=0;i<3;i++){
       const a=i*TAU/3,p=(r,s)=>[r*cos(a)-s*sin(a),r*sin(a)+s*cos(a),0]
       rotor.quad(p(.35,.13),p(3,.88),p(11,.18),p(11,-.16),ivory)
       rotor.tri(p(.35,.13),p(11,-.16),p(1,-.47),ivory,.8)
       rotor.tri(p(10,.25),p(11,.1),p(10,-.2),roof)
     }
     let blades=rotor.mesh();blades.position.set(x,y+h,z+2.1);scene.add(blades);wind.push(blades)
   }
 }
 const x=26,z=-106,y=ground(x,z)
 for(let i=0;i<5;i++)b.cyl(x,y-1+i*4.33,z,3.39-.25*i,3.14-.25*i,4.34,i%2?0xef4024:ivory,20)
 b.cyl(x,y+20.6,z,2.45,3.3,1,ink,20);b.cyl(x,y+21.57,z,1.84,1.84,2.85,0xffdc58,16)
 b.cyl(x,y+24.39,z,2.33,.35,1.8,roof,16);b.cyl(x,y+26,z,.16,.1,2.5,ink,8)
 for(let i=0;i<12;i++){
   const a=TAU*i/12
   b.box(x+1.87*cos(a),y+23,z+1.87*sin(a),.13,2.91,.13,ink)
   b.box(x+3.12*cos(a),y+22.08,z+3.12*sin(a),.1,1.08,.1,ink)
 }
 for(let i=0;i<3;i++)b.box(x,y+2.5+6*i,z+3.26-i*.34,.79,1.36,.21,ink)
 shadow(x-4,z+3,9.6,3,-.65)
 for(let {x,y,z,a,h,palm} of trees){
   shadow(x-1.42,z+1.5,h*.64,h*.28,-.91)
   if(palm){
     const u=cos(a)*1.2,v=sin(a)*1.2
     b.cyl(x,y-.4,z,.39,.22,h*.59+.4,0x8b5836,7,u*.22,v*.22)
     b.cyl(x+u*.22,y+.58*h,z+v*.22,.23,.16,.42*h,0x9d6d3b,7,u*.78,v*.78)
     for(let i=0;i<10;i++){
       let t=a+i*TAU/10,l=range(.39,.57)*h,k=i%2?1.6:.76
       let pt=(r,o,s)=>[x+u+r*cos(t)-s*sin(t),y+h+o,z+v+r*sin(t)+s*cos(t)]
       let col=[0x38924b,0x65a62e,0x379750,0x469731,0x9aba33][i%5]
       for(let sign of [-1,1]){
         let p=pt(l*.44,k-.27,sign*.75)
         b.tri(pt(0,0,0),pt(l*.46,k,0),p,col,sign<0?.78:1.09)
         b.tri(p,pt(l*.46,k,0),pt(l,k-2.03,0),col,sign<0?.68:.95)
       }
     }
   }else{
     b.cyl(x,y-.4,z,.48,.28,h*.82,0x68472e,6)
     b.rock(x,y+h*.84,z,h*.52,h*.54,h*.5,0x529338,a)
     b.rock(x+1,y+h*.62,z-1,h*.42,h*.35,h*.47,0x76aa35,a)
   }
 }
 for(let i=0;i<4600;i++){
   let x=range(-160,160),z=range(-160,160)
   if(shore(x,z)<14||roadDist(x,z)<3.4)continue
   const y=ground(x,z)-.1,h=range(.25,.62),col=i%7===0?0xfbe173:i%2?0xb8c83e:0x73972f
   for(let j=-1;j<=1;j++)b.tri([x-.13,y,z+j*.08],[x+.19,y,z-j*.08],[x+j*.38,y+h-.09*Math.abs(j),z],col)
 }
 for(let i=0;i<26;i++){
   const a=range(0,TAU),r=range(265,374),x=r*cos(a),z=r*sin(a),h=range(12,53),w=range(18,63)
   b.rock(x,-7,z,w,h,w*.9,0x657480,a);b.rock(x,1,z,w*.82,h*.91,w*.84,0x648756,a)
 }
 for(let i=0;i<16;i++){
   const a=range(0,TAU),r=range(190,235),x=r*cos(a),z=r*sin(a)
   b.cyl(x,-.33,z,1.07,1.57,1.41,0x904e2e,6);b.box(x,4.1,z,.14,6,.14,ink)
   b.tri([x,7,z],[x,1.6,z],[x+3.3,1.6,z+1.8],ivory)
   b.tri([x-.28,6.48,z],[x-.28,1.84,z],[x-2.67,1.84,z-1.5],roof)
 }
 scene.add(b.mesh(),sh.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1})))
 return (time,cam,zone)=>{sky(time,cam,zone);wind.forEach((t,i)=>t.rotation.z=time*.49+i*.93)}
}
