const assert=require("node:assert/strict")
const fs=require("fs")
const {JSDOM}=require("jsdom")
const {createCanvas}=require("@napi-rs/canvas")
const root='build/check/assets/'
const read=f=>fs.readFileSync(root+f,'utf8')
const env=new JSDOM(read('index.html'),{url:'https://last-shore.ashinravindran4.workers.dev/bundle/index.html',runScripts:'outside-only',pretendToBeVisual:true})
const w=env.window,d=w.document,el=id=>d.getElementById(id)
const errors=[]
w.addEventListener('error',e=>errors.push(e.message))
w.fetch=()=>{throw Error('unexpected network fetch')}
w.innerWidth=800;w.innerHeight=360;w.devicePixelRatio=1
w.matchMedia=()=>({matches:true})
let frames=[],clock=0
w.requestAnimationFrame=fn=>{frames.push(fn);return frames.length}
w.cancelAnimationFrame=()=>{}
w.performance.now=()=>clock
d.fonts={load:()=>Promise.resolve([])}
const canvases=new WeakMap()
for(const dim of ['width','height']){
 const proto=w.HTMLCanvasElement.prototype
 const attr=Object.getOwnPropertyDescriptor(proto,dim)
 Object.defineProperty(proto,dim,{...attr,set(value){attr.set.call(this,value);if(canvases.has(this))canvases.get(this)[dim]=value}})
}
w.HTMLCanvasElement.prototype.getContext=function(type){
 if(type!=='2d')return null
 let surface=canvases.get(this)
 if(!surface||surface.width!==this.width||surface.height!==this.height){
   surface=createCanvas(this.width||1,this.height||1);canvases.set(this,surface)
   const ctx=surface.getContext('2d'),real=ctx.drawImage.bind(ctx)
   ctx.drawImage=(n,...args)=>real(canvases.get(n)||n,...args)
 }
 return surface.getContext('2d')
}
async function tick(n){
 for(let i=0;i<n;i++){
   let jobs=frames;frames=[];clock+=102
   for(const cb of jobs)cb(clock)
   await new Promise(r=>setImmediate(r))
 }
}
function touch(id,event,pointerId=1,x=220,y=120) {
 let a=new w.Event(event,{bubbles:true})
 Object.assign(a,{pointerType:'touch',pointerId,clientX:x,clientY:y})
 el(id).dispatchEvent(a)
}
async function fastDrop(){
 assert(el('ongoing').textContent.includes('fast drop'))
 el('jump').click()
 for(let i=0;i<29&&el('ongoing').textContent;i++)await tick(1)
 assert.equal(el('ongoing').textContent,'','Fast drop must land within three seconds')
}
async function check(){
 const refs=Array.from(d.querySelectorAll('[href],[src]'),n=>n.getAttribute('href')||n.getAttribute('src'))
 for(const ref of refs)assert(fs.existsSync(root+ref),'missing '+ref)
 assert(!read('index.html').includes('type="module"'))
 assert(read('game.css').includes('data:font/woff2;base64,'))
 assert(!read('game.css').match(/url\(https?:/))
 const photos=fs.readdirSync(root).filter(n=>n.endsWith('.jpg'))
 assert.equal(photos.length,16)
 for(const image of photos) assert(fs.readFileSync(root+image).equals(fs.readFileSync('dist/'+image)),image)
 assert(read('materials-LICENSE.txt').includes('Poly Haven'))
 console.log('All 16 surface and sky maps and credits are bundled offline')
 const fn = new Function("window","document","navigator","innerWidth","innerHeight","devicePixelRatio","addEventListener","matchMedia","requestAnimationFrame","localStorage","self","performance",read('game.js'))
 fn(w,d,w.navigator,w.innerWidth,w.innerHeight,1,w.addEventListener.bind(w),w.matchMedia,w.requestAnimationFrame,{getItem:()=>null,setItem:()=>{}},w,w.performance)
 await tick(2)
 assert.equal(w.lastShoreBack(),false)
 assert(read('index.html').includes('connect-src wss://last-shore.ashinravindran4.workers.dev;'))
 el('settings').click()
 assert.equal(el('quality').value,'high')
 assert.equal(el('weather').value,'dynamic')
 assert.deepEqual(Array.from(el('weather').options,o=>o.value),['dynamic','clear','sunset','rain'])
 el('done').click()
 el('friends').click()
 assert(el('create') && el('join'))
 el('coop').click()
 assert(el('description').textContent.includes('10 bots'))
 assert(w.lastShoreBack())
 el('how').click()
 assert(el('panel').textContent.includes('Touch controls'))
 assert(w.lastShoreBack())
 el('landing').click()
 assert.equal(d.querySelectorAll('.siteGrid button').length,12)
 el('site7').click()
 assert.match(el('landing').textContent,/Padmanabhapuram Palace/)
 el('roam').click()
 assert.equal(el('roam').getAttribute('aria-pressed'),'true')
 el('play').click();await tick(5)
 assert(!el('hud').hidden&&el('hud').classList.contains('mobile'),el('notice').textContent)
 await fastDrop()
 let raster=canvases.get(el('world'))
 console.log("native buffer",raster.width,raster.height,el("world").width,el("world").height)
 let pixels=raster.getContext('2d').getImageData(0,0,raster.width,raster.height).data
 let colors=new Set(new Uint32Array(pixels.buffer)).size
 assert(colors>120);assert(raster.width===el("world").width && raster.height===el("world").height && raster.width>=620 && Math.abs(raster.width/raster.height-800/360)<0.01);assert(el('logo').classList.contains('ready'))
 console.log('Offline Free Roam, fast drop and rendered frame',raster.width,raster.height,colors,'colors')
 el('crouch').click();await tick(3)
 assert.equal(el('crouch').getAttribute('aria-pressed'),'true')
 el('prone').click();await tick(4)
 assert.equal(el('prone').getAttribute('aria-pressed'),'true')
 assert.equal(el('crouch').getAttribute('aria-pressed'),'false')
 el('prone').click();await tick(6)
 assert.equal(el('prone').getAttribute('aria-pressed'),'false')
 touch('look','pointerdown',3,566,180);touch('look','pointermove',3,300,180);await tick(2)
 assert(el('cross').hidden,'Free look should leave aim and hide the reticle')
 touch('look','pointerup',3);await tick(8)
 assert(!el('cross').hidden,'Aiming should return after free look')
 console.log('Touch crouch, prone, stand, free look and camera recovery passed')
 touch('fire','pointerdown');await tick(4);touch('fire','pointerup')
 assert(Number(el('rounds').textContent)<30)
 el('reload').click();await tick(16)
 assert.equal(el('rounds').textContent,'30')
 el('weapon').click();await tick(2);assert.equal(el('gun').textContent,'Kestrel')
 el('mini').click()
 el('travel').click()
 el('site11').click()
 await tick(4)
 assert(el('modal').hidden)
 assert.match(el('place').textContent,/Mathoor/)
 assert.equal(el('gun').textContent,'Kestrel')
 console.log('Free Roam palace landing, map travel to the aqueduct and inventory preservation passed')
 w.lastShorePause();assert.equal(el('dialogTitle').textContent,'Paused')
 el('resume').click();await tick(1)
 assert(w.lastShoreBack());assert.equal(el('dialogTitle').textContent,'Paused')
 el('leave').click()
 console.log('Touch fire, reload, weapon swap, activity pause, Android Back and lobby return passed')
 el('landing').click();el('site0').click()
 el('royale').click();el('play').click();await tick(6)
 assert.equal(el('alive').textContent.trim(),'50')
 assert(!el('alive').hidden)
 await fastDrop()
 assert(!el('world').hidden&&el('zone').textContent.includes('Zone'))
 await tick(2)
 assert.equal(el('hp').textContent,'200')
 assert(!el('loot').hidden)
 el('loot').click();await tick(2)
 assert.match(el('gun').textContent,/Torrent|Breaker|Osprey/)
 el('mini').click();assert.equal(el('dialogTitle').textContent,'Kanyakumari');assert(!el('travel'))
 assert(w.lastShoreBack());assert(el('modal').hidden)
 assert.deepEqual(errors,[])
 console.log('Offline Solo Royale, 50 participants, zone timer and map passed')
 env.window.close()
}
check().catch(e=>{console.error(String(e).slice(-500));console.error(e.stack?.split('\n').slice(-7).join('\n').slice(-900));console.error(errors);process.exit(1)})
