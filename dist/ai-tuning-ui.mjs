// Shuttle Legends — AI Stats Table UI & Server Sync Client (Staging -> Server & Product)
import {AI_LIMITS, AI_PROFILES, aiProfile} from './engine.mjs'

export const AI_FIELDS = [
 ['reaction', 'Phản ứng (giây)', .01, 1, 'Thấp = nhanh'],
 ['speed', 'Tốc độ di chuyển (×)', .01, 1, 'Cao = nhanh'],
 ['error', 'Sai số phán đoán', .01, 1, 'Thấp = chính xác'],
 ['late', 'Tỷ lệ chậm nhịp (%)', .01, 100, 'Cao = dễ bị qua mặt'],
 ['hit', 'Mốc bắt đầu đỡ (% đường bay)', .01, 100, 'Thấp = đỡ sớm'],
 ['smash', 'Ưu tiên đập cầu (%)', .01, 100, 'Khi cầu đủ cao và đủ thể lực'],
 ['drop', 'Ưu tiên bỏ nhỏ (%)', .01, 100, 'Khi đối thủ lùi sâu'],
 ['cross', 'Cầu chéo sân (%)', .01, 100, '0 = đập thẳng'],
 ['charge', 'Mức tích lực tối đa (%)', .01, 100, 'Tùy thời gian đón cầu'],
 ['dash', 'Mức dùng lướt (%)', .01, 100, 'Khi cần cứu cầu'],
 ['ultimate', 'Ưu tiên Ultimate (%)', .01, 100, 'Khi đủ nộ'],
]

const DIFF_LABELS = {easy: 'Dễ', normal: 'Thường', hard: 'Khó'}
const TOKEN_SESSION_KEY = 'sl_ai_admin_token_v1'

let serverConfig = {
 loaded: false,
 env: 'staging',
 version: null,
 updatedAt: null,
 storageMode: 'memory',
 durable: false,
 authRequired: false,
 profiles: {
  easy: {...AI_PROFILES.easy},
  normal: {...AI_PROFILES.normal},
  hard: {...AI_PROFILES.hard},
 },
}

export async function fetchServerAiConfig() {
 if (typeof fetch !== 'function') return serverConfig
 try {
  const res = await fetch('/api/ai-config', {cache: 'no-store'})
  if (!res.ok) return serverConfig
  const data = await res.json()
  if (data?.ok && data.profiles) {
   serverConfig = {
    loaded: true,
    env: data.env || 'staging',
    version: data.version || null,
    updatedAt: data.updatedAt || null,
    storageMode: data.storageMode || 'memory',
    durable: !!data.durable,
    authRequired: !!data.authRequired,
    profiles: {
     easy: aiProfile('easy', data.profiles.easy),
     normal: aiProfile('normal', data.profiles.normal),
     hard: aiProfile('hard', data.profiles.hard),
    },
   }
  }
 } catch {}
 return serverConfig
}

export function getEffectiveAiProfile(difficulty, localOverrides = {}) {
 const d = AI_PROFILES[difficulty] ? difficulty : 'normal'
 const base = serverConfig.profiles[d] || AI_PROFILES[d]
 if (localOverrides && localOverrides[d] && Object.keys(localOverrides[d]).length > 0) {
  return aiProfile(d, {...base, ...localOverrides[d]})
 }
 return aiProfile(d, base)
}

function getSavedToken() {
 try { return sessionStorage.getItem(TOKEN_SESSION_KEY) || '' } catch { return '' }
}
function saveToken(t) {
 try { if (t) sessionStorage.setItem(TOKEN_SESSION_KEY, t); else sessionStorage.removeItem(TOKEN_SESSION_KEY) } catch {}
}

function fmtTime(ts) {
 if (!ts) return 'Mặc định gốc'
 try {
  return new Date(ts).toLocaleString('vi-VN', {timeZone: 'Asia/Ho_Chi_Minh'})
 } catch {
  return new Date(ts).toISOString()
 }
}

export function mountAiTuningPanel(root, {
 initialDifficulty = 'easy',
 settings,
 savePrefs,
 onClose = null,
 showHeading = true,
} = {}) {
 let activeDiff = ['easy', 'normal', 'hard'].includes(initialDifficulty) ? initialDifficulty : 'easy'
 let confirmSync = false

 // Draft holds all 3 difficulties so switching tabs keeps edits before saving to server
 const draft = {
  easy: getEffectiveAiProfile('easy', settings?.aiTuning),
  normal: getEffectiveAiProfile('normal', settings?.aiTuning),
  hard: getEffectiveAiProfile('hard', settings?.aiTuning),
 }

 root.innerHTML = `
  ${showHeading ? `<h2 id="aiModalTitle">Cân chỉnh AI · ${DIFF_LABELS[activeDiff]}</h2>` : ''}
  <p style="margin:4px 0 8px;font-size:13px;color:#b8c7da">
   Chỉnh riêng từng cấp độ (Dễ / Thường / Khó), lưu trực tiếp lên <b>Server Staging</b> cho mọi người test hoặc đồng bộ thẳng lên <b>Product</b>.
  </p>
  <div id="aiServerMeta" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;margin-bottom:8px;background:#101d30;border:1px solid #355070;border-radius:6px;font-size:12px;color:#9fc0e6">
   <span id="aiServerSummary">Đang tải cấu hình từ server…</span>
   <button type="button" id="aiToggleToken" style="padding:3px 8px;font-size:11px">🔑 Token Admin</button>
  </div>
  <div id="aiTokenRow" hidden style="margin-bottom:8px;padding:7px 10px;background:#142238;border:1px solid #3f5b82;border-radius:6px">
   <label style="margin:0;font-size:12px;display:flex;gap:8px;align-items:center">
    <span style="white-space:nowrap">Admin Token:</span>
    <input type="password" id="aiAdminToken" placeholder="Nhập ANALYTICS_ADMIN_TOKEN / AI_CONFIG_ADMIN_TOKEN" style="flex:1;padding:5px 8px;background:#0c1524;color:#fff;border:1px solid #48658f;border-radius:4px">
   </label>
  </div>
  <div class="gd-tabs" id="aiDiffTabs" style="display:flex;gap:6px;margin-bottom:10px">
   ${['easy', 'normal', 'hard'].map(d =>
    `<button type="button" data-diff="${d}" aria-selected="${d === activeDiff}" style="flex:1;padding:6px 10px">${DIFF_LABELS[d]}</button>`
   ).join('')}
  </div>
  <div class="ai-tune" id="aiSlidersWrap"></div>
  <p id="aiStatusMsg" role="status" style="min-height:20px;margin:8px 0 4px;font-size:12.5px;font-weight:700;color:#ffe082"></p>
  <div class="modal-actions" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">
   <button type="button" id="aiReset">Khôi phục mặc định</button>
   <button type="button" id="aiSave">Lưu máy này</button>
   <button type="button" id="aiSaveServer" class="primary">💾 Lưu lên Server</button>
   <button type="button" id="aiSyncProduct" style="background:linear-gradient(145deg,#ffd23f,#ff9f1c);color:#090e1a;font-weight:900;border-color:#090e1a">🚀 Đồng bộ lên Product</button>
  </div>
 `

 const statusEl = root.querySelector('#aiStatusMsg')
 const summaryEl = root.querySelector('#aiServerSummary')
 const tokenRow = root.querySelector('#aiTokenRow')
 const tokenInput = root.querySelector('#aiAdminToken')
 const slidersWrap = root.querySelector('#aiSlidersWrap')
 tokenInput.value = getSavedToken()

 function setStatus(msg, color = '#ffe082') {
  statusEl.style.color = color
  statusEl.textContent = msg
 }

 function updateMetaBanner() {
  const storageTag = serverConfig.durable ? 'Kho bền vững' : 'RAM Server'
  const ver = serverConfig.version ? `#${serverConfig.version}` : 'mặc định'
  summaryEl.textContent = `Server (${serverConfig.env}): ${ver} · ${storageTag} · Cập nhật: ${fmtTime(serverConfig.updatedAt)}`
  if (serverConfig.authRequired && !tokenInput.value) tokenRow.hidden = false
 }

 function renderSliders() {
  confirmSync = false
  root.querySelector('#aiSyncProduct').textContent = '🚀 Đồng bộ lên Product'
  const title = root.querySelector('#aiModalTitle')
  if (title) title.textContent = 'Cân chỉnh AI · ' + DIFF_LABELS[activeDiff]
  root.querySelectorAll('#aiDiffTabs button').forEach(btn => {
   const on = btn.dataset.diff === activeDiff
   btn.setAttribute('aria-selected', String(on))
   btn.classList.toggle('on', on)
  })
  const profile = draft[activeDiff]
  slidersWrap.innerHTML = AI_FIELDS.map(([k, l, step, m, h]) =>
   `<label><span>${l}<small style="display:block;color:#93a8c2;font-size:11px">${h}</small></span>` +
   `<input type="range" id="ai-${k}" min="${AI_LIMITS[k][0]}" max="${AI_LIMITS[k][1]}" step="${step}" value="${profile[k]}">` +
   `<output id="ai-out-${k}">${m === 100 ? Math.round(profile[k] * m) + '%' : profile[k].toFixed(2)}</output></label>`
  ).join('')

  for (const [k, , , m] of AI_FIELDS) {
   const input = slidersWrap.querySelector('#ai-' + k)
   const out = slidersWrap.querySelector('#ai-out-' + k)
   input.oninput = e => {
    const val = +e.target.value
    draft[activeDiff][k] = val
    out.textContent = m === 100 ? Math.round(val * m) + '%' : val.toFixed(2)
   }
  }
 }

 root.querySelector('#aiToggleToken').onclick = () => {
  tokenRow.hidden = !tokenRow.hidden
  if (!tokenRow.hidden) tokenInput.focus()
 }
 tokenInput.onchange = () => saveToken(tokenInput.value.trim())

 root.querySelectorAll('#aiDiffTabs button').forEach(btn => {
  btn.onclick = () => {
   activeDiff = btn.dataset.diff
   renderSliders()
  }
 })

 function authHeaders() {
  const t = tokenInput.value.trim()
  saveToken(t)
  const h = {'Content-Type': 'application/json'}
  if (t) h.Authorization = 'Bearer ' + t
  return h
 }

 // 1. Reset current difficulty to engine defaults
 root.querySelector('#aiReset').onclick = () => {
  draft[activeDiff] = {...AI_PROFILES[activeDiff]}
  if (settings?.aiTuning) {
   delete settings.aiTuning[activeDiff]
   savePrefs?.()
  }
  renderSliders()
  setStatus(`Đã khôi phục mặc định cho cấp ${DIFF_LABELS[activeDiff]} (bấm "Lưu lên Server" để áp dụng lên Server).`, '#7de9ff')
 }

 // 2. Save locally only (backwards compatible)
 root.querySelector('#aiSave').onclick = () => {
  if (settings) {
   settings.aiTuning = settings.aiTuning || {}
   settings.aiTuning[activeDiff] = aiProfile(activeDiff, draft[activeDiff])
   savePrefs?.()
  }
  setStatus(`Đã lưu thông số ${DIFF_LABELS[activeDiff]} trên trình duyệt máy này.`, '#45e082')
  if (onClose) setTimeout(onClose, 350)
 }

 // 3. Save all 3 difficulties directly to Staging Server
 root.querySelector('#aiSaveServer').onclick = async () => {
  const btn = root.querySelector('#aiSaveServer')
  btn.disabled = true
  setStatus('Đang lưu bảng chỉ số AI (Dễ / Thường / Khó) lên Server Staging…', '#ffe082')
  try {
   const res = await fetch('/api/ai-config', {
    method: 'PUT',
    headers: authHeaders(),
    credentials: 'same-origin',
    body: JSON.stringify({profiles: draft}),
   })
   const data = await res.json().catch(() => ({}))
   if (!res.ok || !data.ok) {
    if (res.status === 401 || res.status === 503) tokenRow.hidden = false
    setStatus('Lỗi lưu Server: ' + (data.error || `HTTP ${res.status}`), '#ff6b7a')
    return
   }
   serverConfig = {
    ...serverConfig,
    loaded: true,
    env: data.env || serverConfig.env,
    version: data.version,
    updatedAt: data.updatedAt,
    storageMode: data.storageMode,
    durable: !!data.durable,
    profiles: {
     easy: aiProfile('easy', data.profiles.easy),
     normal: aiProfile('normal', data.profiles.normal),
     hard: aiProfile('hard', data.profiles.hard),
    },
   }
   // Clear local overrides so browser uses authoritative server values cleanly
   if (settings?.aiTuning) {
    settings.aiTuning = {}
    savePrefs?.()
   }
   updateMetaBanner()
   const ghNote = data.githubCommit?.commitSha ? ` · GitHub commit ${data.githubCommit.commitSha}` : ''
   setStatus(`✅ Đã lưu lên Server (${serverConfig.env}) thành công! Phiên bản #${data.version}${ghNote}.`, '#45e082')
  } catch (err) {
   setStatus('Không thể kết nối Server: ' + err.message, '#ff6b7a')
  } finally {
   btn.disabled = false
  }
 }

 // 4. Sync directly from Staging Server -> Product
 root.querySelector('#aiSyncProduct').onclick = async () => {
  const btn = root.querySelector('#aiSyncProduct')
  if (!confirmSync) {
   confirmSync = true
   btn.textContent = '⚠️ Xác nhận đẩy lên Product?'
   setStatus('Nhấn lại nút "⚠️ Xác nhận đẩy lên Product?" một lần nữa để lưu Staging và đồng bộ thẳng lên Product.', '#ffd23f')
   return
  }
  confirmSync = false
  btn.textContent = '🚀 Đồng bộ lên Product'
  btn.disabled = true
  setStatus('Đang lưu Staging và đồng bộ bộ chỉ số AI lên Product…', '#ffe082')
  try {
   const res = await fetch('/api/ai-config/sync-product', {
    method: 'POST',
    headers: authHeaders(),
    credentials: 'same-origin',
    body: JSON.stringify({profiles: draft}),
   })
   const data = await res.json().catch(() => ({}))
   if (!res.ok || !data.ok) {
    if (res.status === 401 || res.status === 503) tokenRow.hidden = false
    setStatus('Chưa đồng bộ được lên Product: ' + (data.error || `HTTP ${res.status}`), '#ff6b7a')
    return
   }
   await fetchServerAiConfig()
   updateMetaBanner()
   const targets = (data.syncedTargets || []).join(', ')
   setStatus(`🚀 Đã đồng bộ lên Product thành công! Phiên bản #${data.version} → [${targets}]`, '#45e082')
  } catch (err) {
   setStatus('Lỗi kết nối khi đồng bộ Product: ' + err.message, '#ff6b7a')
  } finally {
   btn.disabled = false
  }
 }

 updateMetaBanner()
 renderSliders()

 // Refresh latest server values asynchronously when modal opens
 fetchServerAiConfig().then(cfg => {
  if (cfg.loaded) {
   for (const d of ['easy', 'normal', 'hard']) {
    if (!settings?.aiTuning?.[d]) draft[d] = {...cfg.profiles[d]}
   }
   updateMetaBanner()
   renderSliders()
  }
 })
}
