import {getGdConfigSnapshot, applyGdOverrides, resetGdOverrides} from './gd-config.mjs'

const sections = [
  ['FLOW_BALANCE','Flow',['loadingDuration','roundBannerTime','startBannerTime','celebrationDuration']],
  ['DASH_BALANCE','Dash',['cooldown','duration','speedMultiplier']],
  ['SMASH_STAMINA_BALANCE','Smash Chain Stamina',['chainCosts.0','chainCosts.1','chainCosts.2','regenDelay','chainResetSec','minStaminaToSmash']],
  ['RALLY_PACE','Rally Pace',['runSpeed','smashFlightSpeed']],
  ['J_BALANCE','J-Shot',['dropLimit','netRange','tapDepth','dropDepth','midDepth','fullDepth']],
  ['VFX_BALANCE','VFX',['hitStopLight','hitStopCharge','hitStopStrong','hitStopPerfect','shakeSmash','shakePerfect','shakeCharge','smashTrailSpan']],
]
const labels = {
  loadingDuration:'Màn tải (s)',roundBannerTime:'ROUND (s)',startBannerTime:'START (s)',celebrationDuration:'Ăn mừng (s)',
  cooldown:'Hồi lướt (s)',duration:'Thời lượng lướt (s)',speedMultiplier:'Tốc độ lướt (×)',
  'chainCosts.0':'Cú 1','chainCosts.1':'Cú 2','chainCosts.2':'Cú 3+',
  regenDelay:'Ngưng hồi (s)',chainResetSec:'Ngắt chuỗi (s)',minStaminaToSmash:'Thể lực tối thiểu',
  runSpeed:'Tốc độ chạy (×)',smashFlightSpeed:'Tốc độ cầu đập (×)',
  dropLimit:'Ngưỡng bỏ nhỏ',netRange:'Tầm sát lưới',tapDepth:'Độ sâu chạm nhanh',dropDepth:'Độ sâu bỏ nhỏ',
  midDepth:'Độ sâu tầm giữa',fullDepth:'Độ sâu lốp đầy lực',
  hitStopLight:'Dừng hình thường (s)',hitStopCharge:'Dừng hình tích lực (s)',hitStopStrong:'Dừng hình mạnh (s)',
  hitStopPerfect:'Dừng hình Perfect (s)',shakeSmash:'Rung khi đập',shakePerfect:'Rung Perfect',
  shakeCharge:'Rung khi tích lực',smashTrailSpan:'Vệt đập (s)',
}

function balance(root, locked){
  root.innerHTML=`<form class="gd-balance"><div class="gd-fields">${sections.map(([group,title,keys])=>
    `<fieldset><legend>${title}</legend>${keys.map(key=>{
      const min=['smashFlightSpeed','duration','celebrationDuration'].includes(key)?.01:0
      const max=key==='dropLimit'?'.89':key.startsWith('chainCosts')||key==='minStaminaToSmash'?'100':null
      return `<label>${labels[key]}<input type="number" required step="any" min="${min}" ${max?'max="'+max+'"':''}
        data-group="${group}" data-key="${key}" ${locked?'disabled':''}></label>`
    }).join('')}</fieldset>`).join('')}</div>
    <div class="modal-actions"><button class="primary" ${locked?'disabled':''}>Apply</button>
    <button type="button" data-copy>Copy JSON</button><button type="button" data-reset ${locked?'disabled':''}>Reset</button></div>
    <p data-status role="status">${locked?'Cân bằng chỉ chỉnh được ngoài phòng Online.':''}</p></form>`
  const form=root.querySelector('form'), inputs=[...form.querySelectorAll('input')], status=form.querySelector('[data-status]')
  function fill(snapshot){
    inputs.forEach(input=>{
      const {group,key}=input.dataset
      input.value=key.split('.').reduce((value,part)=>value[part],snapshot[group])
    })
  }
  fill(getGdConfigSnapshot())
  form.onsubmit=event=>{
    event.preventDefault()
    if(locked)return
    const overrides={}
    for(const input of inputs){
      const {group,key}=input.dataset
      const values=overrides[group]??={}
      const [field,index]=key.split('.')
      if(index===undefined)values[field]=input.valueAsNumber
      else (values[field]??=[])[index]=input.valueAsNumber
    }
    fill(applyGdOverrides(overrides))
    status.textContent='Đã áp dụng cấu hình.'
  }
  form.querySelector('[data-reset]').onclick=()=>{
    fill(resetGdOverrides())
    status.textContent='Đã khôi phục mặc định.'
  }
  form.querySelector('[data-copy]').onclick=async()=>{
    const json=JSON.stringify(getGdConfigSnapshot(),null,2)
    try{await navigator.clipboard.writeText(json);status.textContent='Đã sao chép JSON.'}
    catch{window.prompt('Copy JSON',json)}
  }
}

function artLab(root){
  root.innerHTML=`<div class="gd-links">
    <a href="?art-review=1">Art Review</a>
    <a href="lab.html">Gameplay Lab</a>
    <a href="?dive-review=1">Diving Save 3D Test</a>
  </div>`
}

export function mountGdHub(root,{locked,charge,sfx,voice,ai,initial=0}){
  const names=['Balance (GD Master)','Charge','SFX','Voice',...(ai?['AI Bot']:[]),'Art & Lab']
  const renderers=[panel=>balance(panel,locked),charge,sfx,voice,...(ai?[ai]:[]),artLab]
  const total=names.length
  root.innerHTML=`<h2>GD Hub</h2><div class="gd-tabs" role="tablist" aria-label="GD Hub">${names.map((name,i)=>
    `<button type="button" role="tab" id="gd-tab-${i}" aria-controls="gd-panel">${name}</button>`).join('')}</div>
    <section id="gd-panel" class="gd-panel" role="tabpanel"></section>`
  const panel=root.querySelector('.gd-panel'), tabs=[...root.querySelectorAll('[role=tab]')]
  function select(index){
    tabs.forEach((tab,i)=>{
      tab.setAttribute('aria-selected',i===index)
      tab.tabIndex=i===index?0:-1
    })
    panel.setAttribute('aria-labelledby',tabs[index].id)
    renderers[index](panel)
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>select(i)
    tab.onkeydown=event=>{
      const next={ArrowLeft:(i+total-1)%total,ArrowRight:(i+1)%total,Home:0,End:total-1}[event.key]
      if(next===undefined)return
      event.preventDefault()
      select(next)
      tabs[next].focus()
    }
  })
  select(initial)
}
