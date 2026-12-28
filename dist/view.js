import * as T from './three.js'
import {Batch,scenery} from './scenery.js'
import {dist,height,TAU,clamp} from './island.js'
import {items} from './match.js'
const coal=0x152436,blue=0x30475a,black=0x101820,metal=0x687485,leather=0x755039,skin=0xbc7348,cream=0xffeac5,orange=0xff4f12
const group=(parent,x=0,y=0,z=0)=>{let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
function part(parent,b,x=0,y=0,z=0){let ob=b.mesh();ob.position.set(x,y,z);parent.add(ob);return ob}
function person(parent,id){
 const jacket=id?[0xcc2645,0x1d79ac,0x8b52a1,0xd73232,0xe29a17][id%5]:orange
 const body=group(parent),pivot=group(body),top=group(pivot,0,.94,0),b=new Batch()
 b.cyl(0,-.05,0,.224,.294,.535,jacket,9);b.rock(0,.44,0,.36,.18,.26,jacket)
 b.cyl(0,-.045,0,.245,.254,.116,coal);b.box(0,0,-.25,.095,.055,.042,metal)
 b.box(0,.272,.235,.45,.57,.23,coal);b.rock(0,.436,.246,.264,.183,.155,blue)
 b.box(0,.32,.339,.382,.324,.078,0x243e53);b.box(0,.077,.356,.417,.135,.097,blue);b.box(0,.13,.419,.37,.015,.01,black)
 for(let s of [-1,1]){
   b.box(s*.206,.295,.388,.046,.50,.029,leather);b.box(s*.206,.238,.41,.052,.048,.025,metal)
   b.box(s*.245,.153,.22,.104,.26,.15,blue);b.box(s*.235,.41,.06,.06,.13,.53,coal)
   b.box(s*.164,.237,-.211,.073,.44,.056,coal);b.box(s*.201,.015,.009,.135,.16,.17,leather)
   b.rock(s*.136,.555,.15,.179,.118,.172,jacket)
   for(let y of [.29,.385])b.quad([0,y+.049,.381],[s*.114,y-.026,.381],[s*.114,y+.029,.381],[0,y+.104,.381],cream)
 }
 b.cyl(0,.49,0,.145,.127,.19,skin,8);b.rock(0,.741,-.031,.192,.225,.186,skin)
 b.rock(0,.848,-.018,.214,.163,.209,black)
 for(let i=0;i<6;i++)b.rock(-.149+.062*i,.91+Math.sin(i*.61)*.04,.014,.078,.09,.161,i%2?coal:black,i*.2)
 b.rock(0,.786,.064,.188,.143,.137,black)
 for(let s of [-1,1]){
   b.rock(s*.165,.735,-.008,.045,.065,.036,skin)
   b.box(s*.075,.768,-.199,.128,.047,.032,black);b.box(s*.075,.778,-.216,.072,.012,.008,metal)
   b.box(s*.151,.766,-.117,.056,.036,.135,black)
 }
 b.rock(0,.673,-.126,.174,.117,.113,coal);b.cyl(0,.49,0,.26,.212,.106,id?coal:0xce3016,9)
 if(id)b.cyl(0,.831,-.017,.213,.225,.066,0xff5133,9)
 part(top,b)
 const arms=group(top,0,.439,-.033)
 for(let s of [-1,1]){
   b.rock(s*.315,-.054,.022,.137,.174,.16,jacket);b.box(s*.309,-.129,-.053,.178,.193,.188,jacket)
   b.box(s*.31,-.2,-.057,.182,.073,.189,coal)
 }
 b.cyl(.306,-.241,-.068,.079,.077,.182,skin,7,-.055,-.224)
 b.cyl(-.302,-.226,-.068,.084,.063,.156,skin,7,.49,-.526)
 b.rock(.254,-.066,-.319,.094,.103,.104,coal);b.rock(.196,-.064,-.593,.095,.078,.115,coal)
 b.box(.245,.035,-.34,.127,.133,.419,coal);b.box(.246,.044,-.092,.116,.097,.222,black)
 b.box(.247,.116,-.312,.119,.032,.32,metal);b.box(.247,.164,-.313,.083,.07,.134,black)
 b.box(.244,-.088,-.455,.091,.188,.103,black);part(arms,b)
 b.box(.243,.057,-.654,.096,.095,.29,blue);b.box(.243,.051,-.839,.052,.058,.197,black);b.box(.243,.053,-.968,.069,.073,.106,metal)
 const extension=part(arms,b),tip=group(arms,.243,.056,-1.07)
 b.rock(0,0,0,.155,.156,.273,0xffbd36);b.rock(0,0,-.13,.073,.094,.241,0xfff6b2)
 let flash=part(tip,b),legs=[]
 for(let s of [-1,1]){
   let leg=group(pivot,s*.133,.94,.027)
   b.cyl(0,-.43,0,.105,.14,.47,blue,7);b.box(s*.096,-.206,.019,.093,.213,.177,coal)
   b.box(s*.114,-.152,.018,.083,.048,.18,metal);b.cyl(0,-.353,0,.13,.131,.057,black,8)
   b.rock(0,-.44,0,.118,.115,.127,coal);part(leg,b)
   const knee=group(leg,0,-.433,0)
   b.cyl(0,-.388,0,.089,.117,.399,coal,8);b.box(0,-.306,0,.185,.151,.19,leather)
   b.box(0,-.418,-.051,.196,.14,.307,black);b.box(0,-.469,-.051,.201,.037,.315,metal)
   part(knee,b);legs.push({leg,knee,s})
 }
 const shadow=new T.Mesh(new T.CircleGeometry(.44,12),new T.MeshBasicMaterial({color:0x132338,transparent:true,opacity:.37,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;parent.add(shadow)
 return {body,shadow,tip,update(a,m){
   let fall=!id&&m.descent,floor=height(a.x,a.z)
   body.visible=a.alive&&!!(id||m.cam.range>.96)&&(!id||dist(a,m.me)<135)
   shadow.visible=a.alive&&!fall&&body.visible
   if(!body.visible)return
   shadow.position.set(a.x,floor+.11,a.z);body.position.set(a.x,a.y,a.z);body.rotation.y=-a.yaw
   const r=a.run,w=a.walk,air=a.y>floor+.19
   pivot.position.y=(Math.abs(Math.cos(w))*.063-.021)*r;top.rotation.y=Math.sin(w)*.087*r
   top.rotation.x=-.13*r+(id?0:m.pitch*.19)+(fall?-.19:0)
   arms.rotation.x=(id?0:m.pitch*.77)+(a.flash>0?.119:0)-(fall?.67:0)-(!id&&(m.reload||m.heal)?.72:0)
   extension.visible=id!==0||!m.gun;tip.position.z=extension.visible?-1.07:-.58
   flash.visible=a.flash>0
   for(let {leg,knee,s} of legs){
     leg.rotation.x=air?s*.38+.21:Math.sin(w)*s*r*.72+.1;leg.rotation.z=s*(.087+.027*r)
     knee.rotation.x=air?-.8:-.17-r*Math.max(0,Math.cos(w)*s)*.84
   }
 }}
}
function chute(parent){
 let b=new Batch()
 for(let i=0;i<16;i++){
  const f=(j,v)=>[3.19*v*Math.cos(j*TAU/16),5.76-1.29*v*v,2.41*v*Math.sin(j*TAU/16)]
  let col=i%3===0?cream:i%2?orange:0xdd3418
  b.tri([0,5.76,0],f(i,.6),f(i+1,.6),col);b.quad(f(i,.6),f(i,1),f(i+1,1),f(i+1,.6),col,.87)
  let a=f(i,1),z=f(i+1,1),l=[a[0],4.22,a[2]],r=[z[0],4.22,z[2]]
  b.quad(l,a,z,r,coal);b.quad(l,[a[0]+.024,4.22,a[2]+.022],[.28*Math.sign(a[0])+.026,1.36,0],[.28*Math.sign(a[0]),1.36,0],coal)
 }
 return part(parent,b)
}
function crate(c){
 const b=new Batch();b.box(0,.19,0,.78,.43,.58,coal);b.box(0,.408,0,.84,.104,.62,c)
 for(let s of [-1,1]){b.box(.262*s,.207,0,.056,.46,.62,metal);b.box(0,.173,s*.293,.157,.108,.017,c)}
 b.rock(0,.819,0,.161,.174,.161,c);b.box(0,1.23,0,.023,.469,.023,c)
 return b.mesh()
}
export class View{
 constructor(canvas){
  this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(62,1,.048,575)
  this.land=scenery(this.scene);this.players=Array.from({length:16},(_,i)=>person(this.scene,i));this.chute=chute(this.players[0].body)
  this.crates=Object.fromEntries(Object.entries(items).map(([k,o])=>[k,crate(o)]));this.drops=group(this.scene)
  this.traces=[]
  for(let i=0;i<18;i++){
    let mesh=new T.Mesh(new T.BoxGeometry(.023,.023,1),new T.MeshBasicMaterial({color:0xffd369,transparent:true,depthWrite:false}))
    mesh.visible=false;this.scene.add(mesh);this.traces.push({mesh,ttl:0})
  }
  this.temp=new T.Vector3()
 }
 reset(){
  this.players.forEach(p=>{p.body.visible=false;p.shadow.visible=false})
  this.drops.clear();this.traces.forEach(t=>{t.ttl=0;t.mesh.visible=false})
 }
 resize(quality='auto'){
  let cap=quality==='low'?470000:quality==='high'?2600000:1220000
  let w=innerWidth,h=innerHeight
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(cap/(w*h))));this.renderer.setSize(w,h,false)
  this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
 }
 shoot(a,target){
  const from=this.players[a.id].tip.getWorldPosition(new T.Vector3()),to=new T.Vector3(target.x,target.y,target.z)
  let t=this.traces.find(o=>o.ttl<=0)||this.traces[0],ob=t.mesh
  t.ttl=.092;ob.visible=true;ob.material.color.set(a.id?0xff9e40:0xffe7a1)
  ob.position.copy(from).lerp(to,.5);ob.scale.z=from.distanceTo(to);ob.lookAt(to)
 }
 project(p){
  let v=this.temp.set(p.x,p.y+2.3,p.z).project(this.camera)
  if(v.z>=1||v.z<=-1||Math.abs(v.x)>1||Math.abs(v.y)>1)return null
  return [(.5+v.x*.5)*innerWidth,(.5-.5*v.y)*innerHeight]
 }
 draw(m,dt){
  const cam=this.camera,c=m.cam
  cam.position.set(c.x,c.y,c.z);cam.rotation.set(c.pitch,-c.yaw,0,'YXZ')
  cam.fov=c.fov;cam.updateProjectionMatrix();this.land(m.time,cam,m.zone)
  this.chute.visible=m.descent
  for(let a of m.actors)this.players[a.id].update(a,m)
  while(this.drops.children.length<m.loot.length){
    let s=m.loot[this.drops.children.length],model=this.crates[s.kind].clone()
    model.position.set(s.x,s.y+.084,s.z);this.drops.add(model)
  }
  for(let i=0;i<m.loot.length;i++){
    let s=m.loot[i],child=this.drops.children[i]
    child.visible=!s.taken&&dist(s,m.me)<66
    if(child.visible)child.rotation.y=i*.244+.47*m.time
  }
  for(let t of this.traces)if(t.ttl>0){
    t.mesh.material.opacity=clamp(t.ttl/.1,0,.87);t.ttl-=dt;t.mesh.visible=t.ttl>0
  }
  this.renderer.render(this.scene,cam)
 }
}
