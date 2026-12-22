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
  assert.match(html,/property="og:image" content="https:\/\/shuttle-legends-play\.onrender\.com\/art\/social-preview\.jpg(?:\?v=\d+)?"/)
  assert.match(html,/name="twitter:card" content="summary_large_image"/)
  const game=await (await fetch(base+'/'+platform+'/game.mjs')).text()
  assert.match(game,/window\.open\('https:\/\/forms\.gle\/xAQgrX1AkqW9BP12A','_blank','noopener,noreferrer'\)/)
  assert.doesNotMatch(game,/Nghe cú đập|Nghe Cheer|Bảng test & chọn SFX/)
  assert.match(game,/ai:product\?(?:undefined|serverAiProfiles\[difficulty\]):/)
  assert.equal((await fetch(base+'/api/ai-config',{method:'HEAD'})).status,200)
  assert.equal((await fetch(base+'/api/keep-alive-status')).status,200)
  assert.equal((await fetch(base+'/admin/analytics')).status,200)
  assert.equal((await fetch(base+'/'+platform+'/analytics-client.mjs',{method:'HEAD'})).status,200)
  assert.equal(game.includes('mountMobileControls'),platform==='mobile')
  for(const path of ['engine.mjs','arena3d.mjs','initial-loading.mjs','ui411-comic.css','art/initial-loading.webp','models/lyra.glb']){
   assert.equal((await fetch(base+'/'+platform+'/'+path,{method:'HEAD'})).status,200,path)
  }
  assert.equal((await fetch(base+'/'+platform+'/lab.html')).status,404)
 }
 assert.equal((await fetch(base+'/?dive-review=1&room=ABCD',{redirect:'manual'})).headers.get('location'),'/?room=ABCD')
 const crawler=await fetch(base+'/',{headers:{'User-Agent':'facebookexternalhit/1.1'}})
 assert.equal(crawler.status,200)
 assert.match(await crawler.text(),/property="og:title" content="SHUTTLE LEGENDS/)
 const preview=await fetch(base+'/art/social-preview.jpg')
 assert.equal(preview.status,200)
 assert.equal(preview.headers.get('content-type'),'image/jpeg')
 assert.deepEqual(Buffer.from(await preview.arrayBuffer()),readFileSync('dist/art/social-preview.jpg'))
 const pc=await (await fetch(base+'/pc/arena3d.mjs')).text(),mobile=await(await fetch(base+'/mobile/arena3d.mjs')).text()
 assert.notEqual(pc,mobile)
 assert.match(readFileSync('dist/gd-config.mjs','utf8'),/dataset.release !== 'product'/)
 console.log('PASS Product desktop/iPhone/Android/iPad routing, shared assets, feedback, fixed balance, staging gates')
}finally{await new Promise(r=>server.close(r))}
