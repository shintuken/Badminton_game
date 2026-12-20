import {PHYSICS_FIELDS,PHYSICS_DEFAULT,sanitizePhysics,physicalShot,classifyTrajectory} from './physics-balance.mjs'
import {flightPosition} from './engine.mjs'
const KEY='shuttle-physics-v48',PRESETS=KEY+'-presets'
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
const put=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
export const loadPhysics=()=>sanitizePhysics(read(KEY,PHYSICS_DEFAULT))
export const debugPhysics=()=>read(KEY+'-debug',false)===true
const titles={global:'Sân & vật lý',clear:'Phông / bỏ nhỏ',smash:'Đập cầu',timing:'Tích lực & timing',contact:'Tiếp xúc',hero:'Tướng & nộ',ai:'Bot'}
const labels={NET:'CHẠM LƯỚI',SHORT:'KHÔNG QUA LƯỚI',OUT:'CẦU NGOÀI'}
export function physicsSheet(modal,apply,width=1.45){
 let cfg=loadPhysics(),presets=read(PRESETS,{})
 if(!presets||typeof presets!=='object'||Array.isArray(presets))presets={}
 modal('<h2>Physics Sheet · V4.8</h2><p>Chỉnh thử offline, không ảnh hưởng Online. Lưu để áp dụng từ cú đánh sau; chỉ số biên/lưới thay đổi vùng tính lỗi. Đơn vị theo world unit.</p><div id="physicsFields" style="max-height:42vh;overflow:auto"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0"><button id="phySave" class="primary">Áp dụng & lưu</button><button id="phyReset">Mặc định</button><button id="phyExport">Export JSON</button><button id="phyImport">Import JSON</button><input type="file" id="phyFile" accept=".json,application/json" hidden></div><div style="display:flex;gap:6px;flex-wrap:wrap"><input id="phyName" placeholder="Tên preset" maxlength="60"><button id="phyPresetSave">Lưu preset</button><select id="phyPresets"></select><button id="phyPresetLoad">Nạp preset</button></div><label>Debug trong trận <input id="phyDebug" type="checkbox"></label><h3>Test quỹ đạo</h3><label>Đòn <select id="phyType"><option value="clear">H · Phông/bỏ nhỏ</option><option value="smash">J · Đập</option></select></label><label>Lực % <input id="phyCharge" type="number" min="0" max="100" value="80"></label><label>Khoảng cách lưới <input id="phyZ" type="number" min=".65" max="7.37" step=".1" value="4"></label><label>Độ cao tiếp xúc <input id="phyY" type="number" min=".08" max="3.25" step=".1" value="2"></label><pre id="phyPreview" style="white-space:pre-wrap"></pre><p id="phyStatus" role="status"></p>')
 const $=id=>document.getElementById(id),status=s=>$('phyStatus').textContent=s
 const fields=$('physicsFields')
 for(const [g,rows] of Object.entries(PHYSICS_FIELDS)){
  const heading=document.createElement('h3');heading.textContent=titles[g];fields.append(heading)
  for(const [key,label,def,min,max,step] of rows){const row=document.createElement('label');row.textContent=label+' (gốc '+def+')';const input=document.createElement('input');Object.assign(input,{type:'number',id:'phy-'+key,min,max,step,value:cfg[key]});input.style.width='100px';row.append(input);fields.append(row);input.oninput=preview}
 }
 function current(){return sanitizePhysics(Object.fromEntries(Object.values(PHYSICS_FIELDS).flat().map(([k])=>[k,$('phy-'+k).valueAsNumber])))}
 function show(c){cfg=sanitizePhysics(c);for(const [k,v] of Object.entries(cfg))$('phy-'+k).value=v;preview()}
 function preview(){const c=current(),charge=Math.max(0,Math.min(1,(+$('phyCharge').value||0)/100)),sz=Math.max(.65,Math.min(7.37,+$('phyZ').value||4)),sy=Math.max(.08,Math.min(3.25,+$('phyY').value||2)),type=$('phyType').value==='smash'?'smash':charge<=c.dropThreshold?(sz<2.2?'net':'drop'):'clear';const shot=physicalShot(c,{type,charge,sx:0,sz,sy,tx:0,side:-1});const b={type,from:0,sx:0,sz,sy,...shot};const p=classifyTrajectory(b,c,width,flightPosition);$('phyPreview').textContent=(labels[p.fault]||'HỢP LỆ')+' · '+type+' | Biên rơi: '+p.z.toFixed(2)+' | Cao qua lưới: '+(p.netHeight?.toFixed(2)??'—')+' / '+c.netHeight.toFixed(2)+'\nCung: '+shot.arc.toFixed(2)+' · Giá trị số chưa thay thế kiểm thử thực tế.'}
 function list(){const el=$('phyPresets');el.replaceChildren();for(const name of Object.keys(presets)){const opt=document.createElement('option');opt.value=name;opt.textContent=name;el.append(opt)}}
 $('phySave').onclick=()=>{const c=current(),ok=put(KEY,c);apply(c);status(ok?'Đã áp dụng & lưu trên trình duyệt.':'Đã áp dụng phiên hiện tại; bộ lưu bị chặn.');show(c)}
 $('phyReset').onclick=()=>{show(PHYSICS_DEFAULT);status('Thông số mặc định đã nạp; bấm Áp dụng & lưu để xác nhận.')}
 $('phyExport').onclick=()=>{const blob=new Blob([JSON.stringify({version:'4.8',physics:current()},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='shuttle-physics-v48.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 $('phyImport').onclick=()=>$('phyFile').click()
 $('phyFile').onchange=async e=>{try{const file=e.target.files[0];if(!file||file.size>100000)throw Error();const raw=JSON.parse(await file.text()),v=raw.physics??raw;if(!v||!Object.keys(PHYSICS_DEFAULT).some(k=>typeof v[k]==='number'))throw Error();show(v);status('Đã nạp JSON; bấm Áp dụng & lưu để xác nhận.')}catch{status('JSON không hợp lệ.')}e.target.value=''}
 $('phyPresetSave').onclick=()=>{const name=$('phyName').value.trim();if(!name||['__proto__','constructor','prototype'].includes(name))return status('Nhập tên preset hợp lệ.');presets={...presets,[name]:current()};list();$('phyPresets').value=name;status(put(PRESETS,presets)?'Đã lưu preset.':'Không lưu được preset.')}
 $('phyPresetLoad').onclick=()=>{const name=$('phyPresets').value;if(Object.hasOwn(presets,name)){show(presets[name]);status('Đã nạp preset; bấm Áp dụng & lưu.')}}
 $('phyDebug').checked=debugPhysics();$('phyDebug').onchange=e=>put(KEY+'-debug',e.target.checked)
 for(const id of ['phyType','phyCharge','phyZ','phyY'])$(id).oninput=preview
 list();preview()
}
