import {analytics} from './analytics-client.mjs'
import {loadInitial} from './resource-loading.mjs'
const overlay=document.getElementById('initialLoading'),bar=document.getElementById('initialProgress'),status=document.getElementById('initialStatus'),retry=document.getElementById('initialRetry')
const styles=['style.css?v=4.11.3','art.css','ui41.css','ui44.css','ui410.css?v=4.11.3']
const comic=document.getElementById('comicStyle')
function comicReady(){
 return new Promise((resolve,reject)=>{
  const fail=()=>reject(new Error(comic.href))
  if(comic.dataset.state==='loaded')resolve()
  else if(comic.dataset.state==='failed')fail()
  else {comic.addEventListener('load',resolve,{once:true});comic.addEventListener('error',fail,{once:true})}
 })
}
function style(href){return new Promise((resolve,reject)=>{const el=document.createElement('link');el.rel='stylesheet';el.href=href;el.onload=resolve;el.onerror=()=>reject(new Error(href));comic.before(el)})}
function image(src){const img=new Image();img.src=src;return img.decode()}
const files=['art/court3.webp','art/initial-loading.webp']
async function boot(){
 try{
  const tasks=[...styles.map(src=>()=>style(src)),comicReady,...files.map(src=>()=>image(src)),...Array.from(document.querySelectorAll('#mainMenu img'),img=>()=>img.decode()),async()=>{await import(document.getElementById('initialBoot').dataset.game)},async()=>{const font=new FontFace('Sports','url(art/sports-title.ttf)');await font.load();document.fonts.add(font)}]
  let timer;try{await Promise.race([loadInitial(tasks,(done,total)=>{if(!retry.hidden)return;const percent=Math.floor(done/total*100);bar.value=percent;status.textContent='Đang tải tài nguyên… '+percent+'%';overlay.setAttribute('aria-busy','true')}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Timeout')),90000)})])}finally{clearTimeout(timer)}
  status.textContent='Sẵn sàng · 100%'
  document.getElementById('app').inert=false
  overlay.remove();document.dispatchEvent(new Event('sl-initial-ready'))
 }catch(err){analytics.trackBootError();console.error('Initial loading:',err);status.textContent='Không thể tải tài nguyên. Kiểm tra kết nối rồi thử lại.';retry.hidden=false;overlay.setAttribute('aria-busy','false')}
}
retry.onclick=()=>location.reload()
boot()
