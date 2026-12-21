import assert from 'node:assert/strict'
import {createServer} from './server.mjs'
import {readFileSync} from 'node:fs'
const server=createServer({product:true})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
try{
 for(const [ua,platform] of [['Mozilla/5.0 (Windows NT 10.0) Chrome/130','pc'],['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile','mobile'],['Mozilla/5.0 (Linux; Android 14)','mobile'],['Mozilla/5.0 (iPad; CPU OS 18_0)','mobile']]){
  const res=await fetch(base+'/?room=ABCD',{headers:{'User-Agent':ua}})
  const html=await res.text()
  assert.equal(res.status,200);assert.match(html,new RegExp('data-platform="'+platform+'"'))
  assert.match(html,new RegExp('<base href="/'+platform+'/">'))
  assert.match(html,/id="feedback"[^>]*background:linear-gradient\(180deg,#ffe77a,#ffc52e\)/);assert.match(html,/id="difficulty"/)
  assert.doesNotMatch(html,/id="(?:gdHub|botTuning)"/)
  assert.match(html,/PRODUCT/)
  const game=await (await fetch(base+'/'+platform+'/game.mjs')).text()
  assert.match(game,/window\.open\('https:\/\/forms\.gle\/xAQgrX1AkqW9BP12A','_blank','noopener,noreferrer'\)/)
  assert.doesNotMatch(game,/Nghe cú đập|Nghe Cheer|Bảng test & chọn SFX/)
  assert.match(game,/ai:product\?undefined:settings.aiTuning/)
  assert.equal(game.includes('mountMobileControls'),platform==='mobile')
  for(const path of ['engine.mjs','arena3d.mjs','initial-loading.mjs','ui411-comic.css','art/initial-loading.webp','models/lyra.glb']){
   assert.equal((await fetch(base+'/'+platform+'/'+path,{method:'HEAD'})).status,200,path)
  }
  assert.equal((await fetch(base+'/'+platform+'/lab.html')).status,404)
 }
 assert.equal((await fetch(base+'/?dive-review=1&room=ABCD',{redirect:'manual'})).headers.get('location'),'/?room=ABCD')
 const pc=await (await fetch(base+'/pc/arena3d.mjs')).text(),mobile=await(await fetch(base+'/mobile/arena3d.mjs')).text()
 assert.notEqual(pc,mobile)
 assert.match(readFileSync('dist/gd-config.mjs','utf8'),/dataset.release !== 'product'/)
 console.log('PASS Product desktop/iPhone/Android/iPad routing, shared assets, feedback, fixed balance, staging gates')
}finally{await new Promise(r=>server.close(r))}
