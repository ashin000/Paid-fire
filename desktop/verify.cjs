// This runs inside the packaged Windows game in CI.
module.exports = async (web) => {
  const passed = await web.executeJavaScript(
    `(async()=>{
  const el=id=>document.getElementById(id)
  const wait=async fn=>{for(let i=0;i<400;i++){if(fn())return;await new Promise(r=>setTimeout(r,75))}throw Error('Timed out waiting for '+fn)}
  const press=key=>{
    window.dispatchEvent(new KeyboardEvent('keydown',{key}))
    window.dispatchEvent(new KeyboardEvent('keyup',{key}))
  }
  await wait(()=>el('logo').classList.contains('ready'))
  el('roam').click()
  el('play').click()
  await wait(()=>!el('hud').hidden)
  press(' ')
  await wait(()=>!el('ongoing').textContent)
  press('e')
  await wait(()=>!el('optic').hidden)
  if(!el('scopePower').textContent.includes('2×'))return false
  press('e')
  await wait(()=>el('optic').hidden)
  press('p')
  await wait(()=>el('resume'))
  return el('world').width>0&&el('world').height>0&&typeof require==='undefined' && !window.process
 })()`,
    true,
  )
  if (!passed) throw Error('Packaged Windows game failed validation')
}
