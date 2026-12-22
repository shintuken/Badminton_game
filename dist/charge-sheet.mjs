import {CHARGE_DEFAULTS,CHARGE_FIELDS,chargeProfile} from './charge-config.mjs';
const KEY='sl-charge-config-v3';
export function getChargeConfig(){try{const cfg=JSON.parse(localStorage.getItem(KEY));return chargeProfile(cfg)}catch{return chargeProfile()}}
function save(data){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch{return false}}
export function chargeSheet(container,{onApply=()=>{},locked=false}={}){
 const config=locked?chargeProfile():getChargeConfig();
 container.innerHTML='<p>Thay đổi áp dụng ngay trong trận offline/Lab, không cần chơi lại. Online luôn dùng mặc định để hai bên công bằng. Thời gian tối đa không có nghĩa phải chờ đầy mới đánh.</p><div class="charge-sheet-fields">'+Object.entries(CHARGE_FIELDS).map(([key,[label,min,max,step]])=>'<label style="display:flex;gap:12px;align-items:center;justify-content:space-between;margin:10px 0">'+label+' <input style="width:90px" type="number" data-charge="'+key+'" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+config[key]+'" '+(locked?'disabled':'')+'></label>').join('')+'</div><div class="modal-actions" style="display:flex;flex-wrap:wrap;gap:6px"><button type="button" data-charge-action="apply" '+(locked?'disabled':'')+'>Áp dụng ngay</button><button type="button" data-charge-action="reset" '+(locked?'disabled':'')+'>Mặc định</button><button type="button" data-charge-action="export">Tải JSON</button><label style="cursor:pointer;border:1px solid #54697c;padding:6px;border-radius:5px">Nạp JSON <input type="file" accept=".json,application/json" data-charge-file style="width:100%;max-width:160px" '+(locked?'disabled':'')+'></label></div><p data-charge-status role="status">'+(locked?'Đang khóa cấu hình Online.':'')+'</p>';
 const status=container.querySelector('[data-charge-status]'),inputs=[...container.querySelectorAll('[data-charge]')];
 const values=()=>chargeProfile(Object.fromEntries(inputs.map(el=>[el.dataset.charge,el.valueAsNumber])));
 const fill=data=>inputs.forEach(el=>el.value=data[el.dataset.charge]);
 const apply=data=>{if(locked)return;fill(data);const persisted=save(data);onApply(data);status.textContent='Đã áp dụng · '+'J '+data.maxSeconds.toFixed(2)+'s / K '+data.smashMaxSeconds.toFixed(2)+'s'+(persisted?' · Đã lưu trên trình duyệt':' · Chỉ lưu phiên hiện tại');};
 container.querySelector('[data-charge-action="apply"]').onclick=()=>apply(values());
 container.querySelector('[data-charge-action="reset"]').onclick=()=>apply(chargeProfile(CHARGE_DEFAULTS));
 container.querySelector('[data-charge-action="export"]').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(values(),null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='charge-attack-config.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 container.querySelector('[data-charge-file]').onchange=async e=>{try{const obj=JSON.parse(await e.target.files[0].text());if(!obj||typeof obj!=='object'||Array.isArray(obj)||!Object.keys(CHARGE_FIELDS).some(k=>Number.isFinite(obj[k])))throw Error();apply(chargeProfile(obj));}catch{status.textContent='JSON không hợp lệ.'}e.target.value='';};
}
