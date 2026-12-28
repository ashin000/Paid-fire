const fs=require('node:fs'),esbuild=require('esbuild')
const src='dist/',dst='build/assets/'
const read=f=>fs.readFileSync(src+f,'utf8')
for (const file of fs.readdirSync(src)) if(/(mark\.svg|kumari\.png|\.jpg|LICENSE\.txt)$/.test(file))fs.copyFileSync(src+file,dst+file)
let css=read('game.css')
for (const font of ['anton','barlow','condensed']){
 const data=fs.readFileSync(src+font+'.woff2').toString('base64')
 css=css.replace('url('+font+'.woff2)','url("data:font/woff2;base64,'+data+'") format("woff2")')
}
css+=`
#fullscreen {display:none!important}
#hud {
 --in:max(3.5vw,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px),14px);
 --top:max(14px,env(safe-area-inset-top,0px),env(safe-area-inset-bottom,0px));
}
#home header {left:max(4.4vw,env(safe-area-inset-left,0px));right:max(4.4vw,env(safe-area-inset-right,0px))}
#home footer {right:max(4.4vw,env(safe-area-inset-right,0px))}
#modal section {max-height:90vh; -webkit-overflow-scrolling:touch}
#move {touch-action:none;}
#hud.mobile #ongoing.descent {top:78%}
@media (max-height:350px){#hud.mobile #ongoing.descent{top:69%}}
@media (orientation:portrait) {#home footer{right:0}}
@media (orientation:landscape) and (min-aspect-ratio:2/1) {
 .art{background-position:50% 12%}
}
`
fs.writeFileSync(dst+'game.css',css)
let html=read('index.html').replace(/\s*<link rel="preload" href="[a-z]+[.]woff2".*?>/g,'').replace('<script type="module" src="app.js">','<script src="game.js">')
html=html.replace('<meta charset="utf-8" />',`<meta charset="utf-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src data:; connect-src wss://last-shore.ashinravindran4.workers.dev; frame-src 'none'; object-src 'none'; base-uri 'none'">`)
fs.writeFileSync(dst+'index.html',html)
let js=read('app.js').replace(/let touch = .*?\n/, 'let touch = true\n')
js+=`
window.lastShorePause=()=>{if(playing)pause()}
window.lastShoreBack=()=>{
 if(loading)return true
 if(page==='result'){lobby();return true}
 if(page){closeDialog();return true}
 if(playing){pause();return true}
 return false
}
`
esbuild.buildSync({stdin:{contents:js,sourcefile:'app.js',resolveDir:require('node:path').resolve(src),loader:'js'},bundle:true,platform:'browser',format:'iife',legalComments:'inline',target:['chrome80'],minify:true,outfile:dst+'game.js',banner:{js:`if(!Array.prototype.at) Object.defineProperty(Array.prototype,'at',{value:function(i){i=Math.trunc(i)||0;return this[i<0?this.length+i:i]},writable:true,configurable:true});`}})
