// Shuttle Legends — Analytics Dashboard V1.2 HTML & SVG Renderer
// Includes: Custom GMT+7 Date/Time Range, Auto-Refresh, Export JSON/CSV, Period Comparison Deltas,
// Centered SVG Trapezoid Funnel (with Biggest-Bottleneck highlight), Daily DAU/Matches Chart,
// Retention (New/Returning, Rematch), Hero & Bot AI Balance, Tech Health (RTT/SoftwareRenderer),
// and Tutorial 7-Step Onboarding Funnel. Zero fake/demo numbers.

export function renderDashboardHtml(config) {
 return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Shuttle Legends · Analytics Dashboard V1.2</title>
<style>
 :root {
  --bg: #0b1220;
  --panel: #121c2e;
  --panel2: #17243b;
  --line: #283a57;
  --text: #eaf0f8;
  --muted: #98abc4;
  --cyan: #38e8ff;
  --gold: #ffd24c;
  --green: #45e082;
  --coral: #ff6b7a;
  --purple: #b58cff;
 }
 * { box-sizing: border-box; }
 [hidden] { display: none !important; }
 body { margin: 0; background: var(--bg); color: var(--text); font: 14px/1.45 Inter, Segoe UI, system-ui, sans-serif; }
 header {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
  padding: 12px 20px; background: #080e1a; border-bottom: 1px solid var(--line); position: sticky; top: 0; z-index: 10;
 }
 .title { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
 .title h1 { margin: 0; font-size: 17px; letter-spacing: .3px; color: var(--gold); }
 .badge { padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #1c2f4d; color: var(--cyan); border: 1px solid #355887; }
 .badge.warn { color: var(--gold); border-color: #7c621b; background: #2c2410; }
 .badge.ok { color: var(--green); border-color: #1f6b43; background: #102a1e; }
 .filters { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
 .custom-range { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 8px 20px; background: #0d1627; border-bottom: 1px solid var(--line); font-size: 12.5px; color: var(--muted); }
 select, input, button {
  background: var(--panel2); color: var(--text); border: 1px solid var(--line);
  border-radius: 6px; padding: 6px 10px; font: inherit; font-size: 12.5px;
 }
 button { cursor: pointer; font-weight: 600; }
 button.primary { background: var(--gold); color: #111827; border-color: #eab308; font-weight: 800; }
 button:hover { border-color: var(--cyan); }
 main { max-width: 1380px; margin: 0 auto; padding: 16px 20px 48px; display: flex; flex-direction: column; gap: 18px; }
 .banner { padding: 10px 14px; border-radius: 8px; background: #132036; border: 1px solid var(--line); font-size: 12.5px; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; }
 .banner strong { color: var(--text); }
 .empty-box { padding: 28px 20px; text-align: center; background: var(--panel); border: 1px dashed #3f587c; border-radius: 10px; }
 .empty-box h2 { margin: 0 0 6px; font-size: 16px; color: var(--gold); }
 .section-title { margin: 4px 0 0; font-size: 14.5px; font-weight: 800; color: var(--cyan); text-transform: uppercase; letter-spacing: .6px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
 .grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(225px, 1fr)); gap: 12px; }
 .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: 14px; }
 @media (max-width: 600px) { .grid-2 { grid-template-columns: 1fr; } }
 .card { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; }
 .card h3 { margin: 0 0 6px; font-size: 12.5px; color: var(--muted); font-weight: 600; }
 .kpi-row { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
 .kpi { font-size: 25px; font-weight: 800; color: var(--text); font-variant-numeric: tabular-nums; }
 .delta { font-size: 11.5px; font-weight: 700; padding: 2px 6px; border-radius: 999px; }
 .delta.up { background: #103221; color: var(--green); border: 1px solid #1e6c45; }
 .delta.down { background: #36141d; color: var(--coral); border: 1px solid #7c263a; }
 .delta.flat { background: #1a273c; color: var(--muted); border: 1px solid #2e4363; }
 .kpi-sub { font-size: 12px; color: var(--muted); margin-top: 4px; }
 .svg-wrap { width: 100%; overflow-x: auto; margin-top: 8px; }
 table { width: 100%; border-collapse: collapse; font-size: 13px; font-variant-numeric: tabular-nums; }
 th, td { padding: 8px 10px; border-bottom: 1px solid #1e2d47; text-align: left; }
 th { color: var(--muted); font-weight: 600; font-size: 12px; }
 .bar-bg { height: 14px; background: #0c1526; border-radius: 4px; overflow: hidden; border: 1px solid #233654; }
 .win-bar { display: inline-flex; align-items: center; gap: 6px; width: 100%; }
 .win-bar .bar-bg { flex: 1; height: 10px; }
 #authGate { max-width: 420px; margin: 72px auto; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 24px; }
 #authGate h2 { margin: 0 0 8px; color: var(--gold); font-size: 18px; }
 #authGate form { display: flex; flex-direction: column; gap: 10px; margin-top: 14px; }
 .err { color: var(--coral); font-size: 12.5px; min-height: 18px; }
 .legend { display: flex; gap: 16px; font-size: 12px; color: var(--muted); align-items: center; flex-wrap: wrap; }
 .dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 5px; }
 .rules-note { font-size: 12px; color: var(--muted); line-height: 1.55; background: #0e1728; border: 1px solid #1f314d; border-radius: 8px; padding: 10px 14px; }
 .tab-btns { display: inline-flex; gap: 4px; flex-wrap: wrap; }
 .tab-btns button.active { background: var(--cyan); color: #09121e; border-color: var(--cyan); font-weight: 800; }
 .bottleneck-alert { margin-bottom: 10px; padding: 8px 12px; border-radius: 7px; background: #311520; border: 1px solid #8a2c44; color: #ffb3be; font-size: 12.5px; }
</style>
</head>
<body>
<header>
 <div class="title">
  <h1>SHUTTLE LEGENDS · ANALYTICS V1.2</h1>
  <span class="badge" id="envBadge">ENV: ${config.env}</span>
  <span class="badge" id="storageBadge">Đang kiểm tra kho…</span>
 </div>
 <div class="filters" id="filterBar" hidden>
  <select id="fRange" aria-label="Khung thời gian">
   <option value="1h">1 giờ qua</option>
   <option value="today" selected>Hôm nay (GMT+7)</option>
   <option value="yesterday">Hôm qua (GMT+7)</option>
   <option value="24h">24 giờ qua</option>
   <option value="7d">7 ngày qua</option>
   <option value="30d">30 ngày qua</option>
   <option value="custom">Tùy chọn (Custom)</option>
  </select>
  <select id="fEnv" aria-label="Môi trường"><option value="${config.env}">${config.env}</option></select>
  <select id="fBuild" aria-label="Phiên bản build"><option value="all">Tất cả Build</option></select>
  <select id="fPlatform" aria-label="Thiết bị">
   <option value="all">PC + Mobile</option>
   <option value="pc">Chỉ PC</option>
   <option value="mobile">Chỉ Mobile</option>
  </select>
  <select id="fMode" aria-label="Chế độ chơi">
   <option value="all">Tất cả Mode</option>
   <option value="online">Online</option>
   <option value="ai">Đấu Bot</option>
   <option value="training">Luyện tập</option>
  </select>
  <select id="fAutoRefresh" aria-label="Tự làm mới">
   <option value="0">Auto: Tắt</option>
   <option value="15000">Auto: 15s</option>
   <option value="30000">Auto: 30s</option>
   <option value="60000">Auto: 60s</option>
  </select>
  <button class="primary" id="refreshBtn" type="button">Làm mới</button>
  <button id="exportCsvBtn" type="button" title="Tải báo cáo CSV">⬇ CSV</button>
  <button id="exportJsonBtn" type="button" title="Tải dữ liệu JSON">⬇ JSON</button>
  <button id="logoutBtn" type="button">Đăng xuất</button>
 </div>
</header>

<div class="custom-range" id="customRangeBar" hidden>
 <span>Khung tùy chọn (GMT+7):</span>
 <label>Từ <input type="datetime-local" id="fFrom"></label>
 <label>Đến <input type="datetime-local" id="fTo"></label>
 <button class="primary" id="applyCustomBtn" type="button">Áp dụng</button>
 <span id="customErr" style="color:var(--coral)"></span>
</div>

<section id="authGate" hidden>
 <h2>Xác thực Admin Analytics</h2>
 <p style="color:var(--muted);margin:0;font-size:13px">Chỉ quản trị viên được xem Dashboard và API số liệu thực tế.</p>
 <form id="authForm">
  <input id="adminTokenInput" type="password" placeholder="Nhập ANALYTICS_ADMIN_TOKEN" autocomplete="current-password" required>
  <button class="primary" type="submit">Đăng nhập Dashboard</button>
  <div class="err" id="authErr"></div>
 </form>
</section>

<main id="dashMain" hidden>
 <div class="banner" id="metaBanner"></div>
 <div id="emptyNotice" class="empty-box" hidden>
  <h2>Chưa có dữ liệu thật cho bộ lọc này (0 sự kiện)</h2>
  <p style="color:var(--muted);margin:0">Dashboard V1.2 chỉ hiển thị dữ liệu thực tế từ hệ thống ghi nhận sự kiện — tuyệt đối không hiển thị số demo giả làm số thật.</p>
 </div>

 <!-- A. NGƯỜI CHƠI -->
 <div class="section-title"><span>A. Người chơi &amp; Phiên hoạt động</span><small style="color:var(--muted);font-weight:500;text-transform:none" id="ccuNote"></small></div>
 <div class="grid-4" id="playerKpis"></div>
 <div class="grid-2">
  <div class="card">
   <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
    <h3 style="margin:0;color:var(--text);font-size:14px" id="ccuTitle">Biểu đồ CCU ước tính (Asia/Ho_Chi_Minh)</h3>
    <div class="legend">
     <span><i class="dot" style="background:var(--cyan)"></i>Trong game</span>
     <span><i class="dot" style="background:var(--gold)"></i>Trong trận</span>
    </div>
   </div>
   <div class="svg-wrap" id="ccuChart"></div>
  </div>
  <div class="card">
   <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
    <h3 style="margin:0;color:var(--text);font-size:14px">Xu hướng theo ngày (DAU &amp; Tổng trận)</h3>
    <div class="legend">
     <span><i class="dot" style="background:var(--green)"></i>DAU (trình duyệt)</span>
     <span><i class="dot" style="background:var(--purple)"></i>Trận (Online + Bot)</span>
    </div>
   </div>
   <div class="svg-wrap" id="dailyChart"></div>
  </div>
 </div>

 <!-- B. TRẬN ĐẤU -->
 <div class="section-title"><span>B. Trận đấu &amp; Thời lượng thực tế</span></div>
 <div class="grid-4" id="matchKpis"></div>
 <div class="grid-2">
  <div class="card">
   <h3 style="color:var(--text);font-size:14px">Thời lượng trận theo trạng thái kết thúc (không tính Luyện tập &amp; chờ Lobby)</h3>
   <table id="matchReasonTable"></table>
  </div>
  <div class="card">
   <h3 style="color:var(--text);font-size:14px">Số trận / lượt tập theo Chế độ (Online 2 người = 1 trận)</h3>
   <div class="svg-wrap" id="modeChart"></div>
  </div>
 </div>

 <!-- C. ĐIỂM NGHẼN & PHỄU HÌNH THANG -->
 <div class="section-title">
  <span>C. Điểm nghẽn &amp; Phễu chuyển đổi trực quan</span>
  <div class="tab-btns" id="funnelTabs">
   <button type="button" data-f="online" class="active">Phễu Online (6 bước)</button>
   <button type="button" data-f="ai">Phễu Bot (5 bước)</button>
   <button type="button" data-f="training">Phễu Luyện tập (5 bước)</button>
  </div>
 </div>
 <div class="card" id="funnelContainer"></div>
 <div class="grid-4" id="bottleneckKpis"></div>
 <div class="card">
  <h3 style="color:var(--text);font-size:14px">Lỗi vào phòng Online theo nhóm lý do đã ghi nhận (không suy diễn)</h3>
  <table id="roomErrorTable"></table>
 </div>

 <!-- D. GIỮ CHÂN, CÂN BẰNG TƯỚNG & AI, KỸ THUẬT -->
 <div class="section-title"><span>D. Giữ chân (Retention), Cân bằng Tướng / AI &amp; Sức khỏe kỹ thuật</span></div>
 <div class="grid-4" id="retentionTechKpis"></div>
 <div class="grid-2">
  <div class="card">
   <h3 style="color:var(--text);font-size:14px">Pick Rate &amp; Win Rate 5 Tướng (dữ liệu trận thực tế)</h3>
   <table id="heroBalanceTable"></table>
  </div>
  <div class="card">
   <h3 style="color:var(--text);font-size:14px">Tỷ lệ người chơi thắng Bot theo Cấp độ (phục vụ Cân chỉnh AI)</h3>
   <table id="botBalanceTable"></table>
  </div>
 </div>

 <!-- E. PHỄU HƯỚNG DẪN TÂN THỦ -->
 <div class="section-title"><span>E. Phễu Hướng dẫn Tân thủ (7 bài Hướng dẫn vào đời → Tốt nghiệp)</span></div>
 <div class="card" id="tutorialFunnelContainer"></div>

 <div class="rules-note" id="rulesBox"></div>
</main>

<script type="module">
const $ = id => document.getElementById(id)
const HCMC_OFFSET_MS = 7 * 3600 * 1000
let currentSummary = null
let currentStorage = null
let manualFunnel = null
let autoTimer = null

function fmtDur(ms) {
 if (ms === null || ms === undefined || !Number.isFinite(ms)) return '—'
 const sec = Math.round(ms / 1000)
 if (sec < 60) return sec + 's'
 const m = Math.floor(sec / 60), s = sec % 60
 return m + 'm ' + String(s).padStart(2, '0') + 's'
}
function fmtMs(ms) {
 if (ms === null || ms === undefined || !Number.isFinite(ms)) return '—'
 return ms >= 1000 ? (ms / 1000).toFixed(2) + 's' : Math.round(ms) + ' ms'
}
function fmtPct(v) { return v === null || v === undefined ? '—' : v + '%' }
function esc(s) {
 return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}
function deltaBadge(d) {
 if (d === null || d === undefined) return ''
 const cls = d > 0 ? 'up' : d < 0 ? 'down' : 'flat'
 const sign = d > 0 ? '+' : ''
 return '<span class="delta ' + cls + '">' + sign + d + '% vs kỳ trước</span>'
}

function toHcmcInputValue(ts) {
 const d = new Date(ts + HCMC_OFFSET_MS)
 const p = n => String(n).padStart(2, '0')
 return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + 'T' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes())
}
function parseHcmcInputValue(str) {
 if (!str) return NaN
 const m = str.match(/^(\\d{4})-(\\d{2})-(\\d{2})T(\\d{2}):(\\d{2})/)
 if (!m) return NaN
 return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - HCMC_OFFSET_MS
}

// Initialize default custom inputs (last 24h in GMT+7)
const nowInit = Date.now()
$('fFrom').value = toHcmcInputValue(nowInit - 24 * 3600 * 1000)
$('fTo').value = toHcmcInputValue(nowInit)

async function fetchSummary() {
 const range = $('fRange').value
 const params = new URLSearchParams({
  range,
  env: $('fEnv').value || '${config.env}',
  build: $('fBuild').value || 'all',
  platform: $('fPlatform').value,
  mode: $('fMode').value,
 })
 if (range === 'custom') {
  const fromTs = parseHcmcInputValue($('fFrom').value)
  const toTs = parseHcmcInputValue($('fTo').value)
  if (!Number.isFinite(fromTs) || !Number.isFinite(toTs) || toTs <= fromTs) {
   $('customErr').textContent = 'Thời gian "Đến" phải lớn hơn "Từ".'
   return
  }
  $('customErr').textContent = ''
  params.set('fromTs', String(fromTs))
  params.set('toTs', String(toTs))
 }
 const res = await fetch('/api/analytics/summary?' + params.toString(), {credentials: 'same-origin'})
 if (res.status === 401 || res.status === 403 || res.status === 503) {
  let msg = ''
  try { msg = (await res.json()).error || '' } catch {}
  $('dashMain').hidden = true
  $('filterBar').hidden = true
  $('customRangeBar').hidden = true
  $('authGate').hidden = false
  $('storageBadge').textContent = res.status === 503 ? 'Thiếu ANALYTICS_ADMIN_TOKEN trên Render' : 'Yêu cầu đăng nhập Admin'
  $('storageBadge').className = 'badge warn'
  if (res.status === 503) {
   $('authErr').innerHTML = esc(msg) + '<br><span style="color:var(--muted)">Hãy vào Render → Environment → thêm biến <b>ANALYTICS_ADMIN_TOKEN</b> (mật khẩu tự chọn) rồi dùng mật khẩu đó đăng nhập tại đây.</span>'
  }
  return
 }
 const data = await res.json()
 if (!data.ok) return
 $('authGate').hidden = true
 $('filterBar').hidden = false
 $('customRangeBar').hidden = range !== 'custom'
 $('dashMain').hidden = false
 renderAll(data.storage, data.summary)
}

function populateSelect(el, items, selected, allLabel) {
 const prev = selected || el.value
 el.innerHTML = (allLabel ? '<option value="all">' + esc(allLabel) + '</option>' : '') +
  items.map(v => '<option value="' + esc(v) + '">' + esc(v) + '</option>').join('')
 if ([...el.options].some(o => o.value === prev)) el.value = prev
}

function renderCcuSvg(series) {
 if (!series.length) return '<p style="color:var(--muted);margin:8px 0">Chưa có mẫu heartbeat trong khung thời gian này.</p>'
 const W = 640, H = 200, padL = 36, padR = 16, padT = 16, padB = 30
 const plotW = W - padL - padR, plotH = H - padT - padB
 const maxY = Math.max(2, ...series.map(p => Math.max(p.activeInGame, p.activeInMatch)))
 const xAt = i => padL + (series.length === 1 ? plotW / 2 : (i / (series.length - 1)) * plotW)
 const yAt = v => padT + plotH - (v / maxY) * plotH
 const ptsGame = series.map((p, i) => xAt(i).toFixed(1) + ',' + yAt(p.activeInGame).toFixed(1)).join(' ')
 const ptsMatch = series.map((p, i) => xAt(i).toFixed(1) + ',' + yAt(p.activeInMatch).toFixed(1)).join(' ')
 const step = Math.max(1, Math.ceil(series.length / 6))
 const xLabels = series.map((p, i) => i % step === 0 || i === series.length - 1
  ? '<text x="' + xAt(i).toFixed(1) + '" y="' + (H - 8) + '" fill="#8fa4bf" font-size="10" text-anchor="middle">' + esc(p.timeLabel) + '</text>'
  : '').join('')
 const yTicks = [0, Math.ceil(maxY / 2), maxY].map(v =>
  '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yAt(v).toFixed(1) + '" y2="' + yAt(v).toFixed(1) + '" stroke="#1e2f4a" stroke-dasharray="3,3"/>' +
  '<text x="' + (padL - 6) + '" y="' + (yAt(v) + 4).toFixed(1) + '" fill="#8fa4bf" font-size="10" text-anchor="end">' + v + '</text>'
 ).join('')
 const dots = series.length <= 40 ? series.map((p, i) =>
  '<circle cx="' + xAt(i).toFixed(1) + '" cy="' + yAt(p.activeInGame).toFixed(1) + '" r="3" fill="#38e8ff"><title>' + esc(p.label) + ' · Trong game: ' + p.activeInGame + '</title></circle>' +
  '<circle cx="' + xAt(i).toFixed(1) + '" cy="' + yAt(p.activeInMatch).toFixed(1) + '" r="2.8" fill="#ffd24c"><title>' + esc(p.label) + ' · Trong trận: ' + p.activeInMatch + '</title></circle>'
 ).join('') : ''
 return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-height:220px;display:block">' +
  yTicks +
  '<polyline fill="none" stroke="#38e8ff" stroke-width="2.4" points="' + ptsGame + '"/>' +
  '<polyline fill="none" stroke="#ffd24c" stroke-width="2.2" points="' + ptsMatch + '"/>' +
  dots + xLabels + '</svg>'
}

function renderDailySvg(series) {
 if (!series.length) return '<p style="color:var(--muted);margin:8px 0">Chưa có dữ liệu theo ngày trong khung lọc này.</p>'
 const W = 640, H = 200, padL = 36, padR = 16, padT = 16, padB = 30
 const plotW = W - padL - padR, plotH = H - padT - padB
 const maxY = Math.max(2, ...series.map(d => Math.max(d.dau, d.online + d.ai)))
 const slotW = plotW / series.length
 const barW = Math.min(28, Math.max(8, slotW * 0.42))
 const yAt = v => padT + plotH - (v / maxY) * plotH
 const bars = series.map((d, i) => {
  const cx = padL + i * slotW + slotW / 2
  const mTotal = d.online + d.ai
  const hM = plotH - (yAt(mTotal) - padT)
  return '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + yAt(mTotal).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, hM).toFixed(1) + '" rx="3" fill="#b58cff99"><title>' + esc(d.date) + ' · Trận: ' + mTotal + ' (Online ' + d.online + ', Bot ' + d.ai + ')</title></rect>'
 }).join('')
 const ptsDau = series.map((d, i) => (padL + i * slotW + slotW / 2).toFixed(1) + ',' + yAt(d.dau).toFixed(1)).join(' ')
 const dotsDau = series.map((d, i) => {
  const cx = padL + i * slotW + slotW / 2
  return '<circle cx="' + cx.toFixed(1) + '" cy="' + yAt(d.dau).toFixed(1) + '" r="3.5" fill="#45e082"><title>' + esc(d.date) + ' · DAU: ' + d.dau + '</title></circle>'
 }).join('')
 const step = Math.max(1, Math.ceil(series.length / 7))
 const labels = series.map((d, i) => i % step === 0 || i === series.length - 1
  ? '<text x="' + (padL + i * slotW + slotW / 2).toFixed(1) + '" y="' + (H - 8) + '" fill="#8fa4bf" font-size="10" text-anchor="middle">' + esc(d.date.slice(5)) + '</text>'
  : '').join('')
 const yTicks = [0, Math.ceil(maxY / 2), maxY].map(v =>
  '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yAt(v).toFixed(1) + '" y2="' + yAt(v).toFixed(1) + '" stroke="#1e2f4a" stroke-dasharray="3,3"/>' +
  '<text x="' + (padL - 6) + '" y="' + (yAt(v) + 4).toFixed(1) + '" fill="#8fa4bf" font-size="10" text-anchor="end">' + v + '</text>'
 ).join('')
 return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-height:220px;display:block">' +
  yTicks + bars +
  (series.length > 1 ? '<polyline fill="none" stroke="#45e082" stroke-width="2.4" points="' + ptsDau + '"/>' : '') +
  dotsDau + labels + '</svg>'
}

function renderModeBarsSvg(counts) {
 const items = [
  {label: 'Online (trận duy nhất)', value: counts.online, color: '#38e8ff'},
  {label: 'Đấu Bot (đã phát cầu)', value: counts.ai, color: '#45e082'},
  {label: 'Luyện tập (lượt tập riêng)', value: counts.trainingRuns, color: '#b58cff'},
 ]
 const maxV = Math.max(1, ...items.map(i => i.value))
 return '<div style="display:flex;flex-direction:column;gap:12px;margin-top:10px">' +
  items.map(it => {
   const pct = Math.round((it.value / maxV) * 100)
   return '<div><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px"><span>' + esc(it.label) + '</span><strong>' + it.value + '</strong></div>' +
    '<div class="bar-bg"><div style="height:100%;width:' + pct + '%;background:' + it.color + '"></div></div></div>'
  }).join('') + '</div>'
}

// Centered SVG Trapezoid Funnel — true visual funnel with biggest-bottleneck highlight!
function renderTrapezoidFunnel(rows, emptyText) {
 if (!rows.length || rows[0].users === 0) {
  return '<p style="color:var(--muted);margin:4px 0">' + esc(emptyText) + '</p>'
 }
 let worstIdx = -1, worstDrop = 0
 for (let i = 1; i < rows.length; i++) {
  if (rows[i].dropCount > 0 && rows[i].dropRatePct > worstDrop) {
   worstDrop = rows[i].dropRatePct
   worstIdx = i
  }
 }
 const W = 940, stepH = 44, gapH = 12, padT = 10
 const funnelCx = 420, maxBarW = 420, minBarW = 46
 const H = padT + rows.length * (stepH + gapH) + 8
 const widthFor = pct => pct <= 0 ? minBarW : Math.max(minBarW, (pct / 100) * maxBarW)

 let shapes = ''
 for (let i = 0; i < rows.length; i++) {
  const r = rows[i]
  const yTop = padT + i * (stepH + gapH)
  const yBot = yTop + stepH
  const wTop = widthFor(r.overallPct)
  const nextPct = i + 1 < rows.length ? rows[i + 1].overallPct : r.overallPct * 0.88
  const wBot = widthFor(nextPct)
  const isWorst = i === worstIdx
  const fill = isWorst ? 'url(#fnRed)' : 'url(#fnCyan)'
  const stroke = isWorst ? '#ff6b7a' : '#38e8ff88'
  const pts = [
   (funnelCx - wTop / 2).toFixed(1) + ',' + yTop,
   (funnelCx + wTop / 2).toFixed(1) + ',' + yTop,
   (funnelCx + wBot / 2).toFixed(1) + ',' + yBot,
   (funnelCx - wBot / 2).toFixed(1) + ',' + yBot,
  ].join(' ')

  shapes += '<polygon points="' + pts + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.3"/>'
  // Step label on left
  shapes += '<text x="16" y="' + (yTop + 26) + '" fill="' + (isWorst ? '#ff99a5' : '#eaf0f8') + '" font-size="13" font-weight="700">' + esc(r.label) + '</text>'
  // Center count + overall % inside trapezoid
  shapes += '<text x="' + funnelCx + '" y="' + (yTop + 26) + '" fill="#08111f" font-size="12.5" font-weight="900" text-anchor="middle">' + r.users + ' người (' + r.overallPct + '%)</text>'
  // Right-side pass & drop-off indicator
  const rightX = funnelCx + maxBarW / 2 + 24
  if (i === 0) {
   shapes += '<text x="' + rightX + '" y="' + (yTop + 26) + '" fill="#45e082" font-size="12" font-weight="700">100% đầu vào</text>'
  } else {
   const dropColor = isWorst ? '#ff6b7a' : (r.dropCount > 0 ? '#ff9ea8' : '#8fa4bf')
   shapes += '<text x="' + rightX + '" y="' + (yTop + 19) + '" fill="#45e082" font-size="12" font-weight="700">Qua bước: ' + r.passRatePct + '%</text>'
   shapes += '<text x="' + rightX + '" y="' + (yTop + 35) + '" fill="' + dropColor + '" font-size="11.5" font-weight="' + (isWorst ? '800' : '600') + '">↘ Rơi: ' + r.dropCount + ' (' + r.dropRatePct + '%)' + (isWorst ? ' ★ NGHẼN NHẤT' : '') + '</text>'
  }
 }

 const alertHtml = worstIdx > 0
  ? '<div class="bottleneck-alert"><strong>Điểm nghẽn lớn nhất:</strong> Rơi ở bước <strong>' + esc(rows[worstIdx].label) + '</strong> — mất <strong>' + rows[worstIdx].dropCount + '</strong> người (<strong>' + rows[worstIdx].dropRatePct + '%</strong> so với bước trước).</div>'
  : ''

 return alertHtml + '<div class="svg-wrap"><svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-height:390px;display:block">' +
  '<defs>' +
   '<linearGradient id="fnCyan" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#1d8cf8"/><stop offset="100%" stop-color="#38e8ff"/></linearGradient>' +
   '<linearGradient id="fnRed" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#e0435a"/><stop offset="100%" stop-color="#ff8593"/></linearGradient>' +
  '</defs>' + shapes + '</svg></div>'
}

function renderMainFunnel(s) {
 const key = manualFunnel || s.bottlenecks.activeFunnelKey || 'online'
 document.querySelectorAll('#funnelTabs button').forEach(b => b.classList.toggle('active', b.dataset.f === key))
 const rows = s.bottlenecks.funnels[key] || []
 $('funnelContainer').innerHTML = renderTrapezoidFunnel(rows, 'Chưa có người chơi đi qua phễu này trong bộ lọc hiện tại.')
}

function renderAll(storage, s) {
 currentSummary = s
 currentStorage = storage
 $('envBadge').textContent = 'ENV: ' + s.filters.env
 $('storageBadge').textContent = (storage.durable ? 'Kho bền vững: ' : 'Kho tạm RAM: ') + storage.mode
 $('storageBadge').className = 'badge ' + (storage.durable ? 'ok' : 'warn')

 populateSelect($('fEnv'), s.availableEnvs, s.filters.env, null)
 populateSelect($('fBuild'), s.availableBuilds, s.filters.build, 'Tất cả Build')

 $('metaBanner').innerHTML =
  '<span>Khung giờ (GMT+7): <strong>' + esc(s.filters.sinceHcmc) + ' → ' + esc(s.filters.untilHcmc) + '</strong> · Tổng sự kiện: <strong>' + s.totalFilteredEvents + '</strong></span>' +
  '<span>' + esc(storage.note || '') + '</span>'

 $('emptyNotice').hidden = s.hasData
 $('ccuNote').textContent = s.rules.ccuDefinition
 const bucketLabel = s.players.ccuBucketSec >= 3600 ? 'theo giờ' : s.players.ccuBucketSec >= 900 ? 'theo 15 phút' : 'theo phút'
 $('ccuTitle').textContent = 'Biểu đồ CCU ước tính ' + bucketLabel + ' (Asia/Ho_Chi_Minh)'

 const cmp = s.comparison || {}
 $('playerKpis').innerHTML = [
  ['Thời lượng phiên TB (đã chơi & đóng)', fmtDur(s.players.avgSessionDurationMs), cmp.avgSessionDurationDeltaPct, 'Median: ' + fmtDur(s.players.medianSessionDurationMs) + ' · P95: ' + fmtDur(s.players.p95SessionDurationMs)],
  ['Phiên hợp lệ đã đóng', s.players.qualifiedClosedSessions, null, 'Đang mở: ' + s.players.openSessions + ' · Mở web chưa chơi: ' + s.players.bounceNoPlaySessions],
  ['CCU hiện tại (ước tính trình duyệt)', s.players.currentCcu.activeInGame + ' trong game', null, 'Đang trong trận: ' + s.players.currentCcu.activeInMatch + ' (TTL ' + s.rules.heartbeatTtlSec + 's)'],
  ['Peak CCU trong kỳ', s.players.peakCcu.inGame.value + ' trong game', cmp.peakCcuInGameDeltaPct, 'Peak trong trận: ' + s.players.peakCcu.inMatch.value + (s.players.peakCcu.inGame.label ? ' · lúc ' + s.players.peakCcu.inGame.label : '')],
 ].map(([h, v, d, sub]) => '<div class="card"><h3>' + esc(h) + '</h3><div class="kpi-row"><div class="kpi">' + esc(v) + '</div>' + deltaBadge(d) + '</div><div class="kpi-sub">' + esc(sub) + '</div></div>').join('')

 $('ccuChart').innerHTML = renderCcuSvg(s.players.ccuSeries)
 $('dailyChart').innerHTML = renderDailySvg(s.retention.dailySeries)

 const br = s.matches.byEndReason
 $('matchKpis').innerHTML = [
  ['Thời lượng trận TB chung', fmtDur(s.matches.avgMatchDurationMs), cmp.avgMatchDurationDeltaPct, 'Median: ' + fmtDur(s.matches.medianMatchDurationMs) + ' · Đã kết thúc: ' + s.matches.endedMatchesCount + ' trận'],
  ['Hoàn thành trọn trận', br.completed.count + ' trận', cmp.endedMatchesDeltaPct, 'TB: ' + fmtDur(br.completed.avgDurationMs)],
  ['Thoát chủ động giữa trận', br.quit_active.count + ' trận', null, 'TB: ' + fmtDur(br.quit_active.avgDurationMs)],
  ['Mất kết nối (ước tính mốc cuối)', br.disconnect_timeout.count + ' trận', null, 'TB: ' + fmtDur(br.disconnect_timeout.avgDurationMs) + ' (không cộng chờ timeout)'],
 ].map(([h, v, d, sub]) => '<div class="card"><h3>' + esc(h) + '</h3><div class="kpi-row"><div class="kpi">' + esc(v) + '</div>' + deltaBadge(d) + '</div><div class="kpi-sub">' + esc(sub) + '</div></div>').join('')

 $('matchReasonTable').innerHTML =
  '<thead><tr><th>Nhóm kết thúc</th><th>Số trận</th><th>Thời lượng TB</th><th>Cách tính mốc kết thúc</th></tr></thead><tbody>' +
  '<tr><td>Hoàn thành</td><td>' + br.completed.count + '</td><td>' + fmtDur(br.completed.avgDurationMs) + '</td><td>Chính xác (match over)</td></tr>' +
  '<tr><td>Thoát chủ động</td><td>' + br.quit_active.count + '</td><td>' + fmtDur(br.quit_active.avgDurationMs) + '</td><td>Chính xác (rời trận / về sảnh)</td></tr>' +
  '<tr><td>Mất kết nối</td><td>' + br.disconnect_timeout.count + '</td><td>' + fmtDur(br.disconnect_timeout.avgDurationMs) + '</td><td><strong>Ước tính</strong> theo mốc hoạt động cuối (trừ timeout)</td></tr>' +
  '</tbody>'

 $('modeChart').innerHTML = renderModeBarsSvg(s.matches.countsByMode) +
  '<p class="kpi-sub" style="margin-top:10px">Đang diễn ra (chưa tính vào TB): ' + s.matches.inProgressMatchesCount +
  ' · Huỷ trước cú giao đầu: Online ' + s.matches.abortedBeforeFirstServe.online + ', Bot ' + s.matches.abortedBeforeFirstServe.ai + '</p>'

 renderMainFunnel(s)

 const b = s.bottlenecks
 $('bottleneckKpis').innerHTML = [
  ['Thời gian tải game (Mở → Sẵn sàng)', fmtMs(b.gameLoadMs.avgMs), 'P50: ' + fmtMs(b.gameLoadMs.p50Ms) + ' · P95: ' + fmtMs(b.gameLoadMs.p95Ms) + ' (' + b.gameLoadMs.samples + ' mẫu)'],
  ['Thời gian phản hồi vào phòng', fmtMs(b.roomJoinWaitMs.avgMs), 'Chờ đủ 2 người vào trận TB: ' + fmtMs(b.roomLobbyToMatchWaitMs.avgMs) + ' (P95: ' + fmtMs(b.roomLobbyToMatchWaitMs.p95Ms) + ')'],
  ['Tỷ lệ thoát trong 60 giây đầu', fmtPct(b.earlyExit60s.ratePct), b.earlyExit60s.count + ' / ' + b.earlyExit60s.closedSessions + ' phiên đã đóng'],
  ['Tỷ lệ mất kết nối trận đấu', fmtPct(b.disconnects.ratePct), b.disconnects.disconnectedMatches + ' / ' + b.disconnects.endedMatches + ' trận · Reconnect thành công: ' + b.disconnects.successfulReconnects],
 ].map(([h, v, sub]) => '<div class="card"><h3>' + esc(h) + '</h3><div class="kpi">' + esc(v) + '</div><div class="kpi-sub">' + esc(sub) + '</div></div>').join('')

 $('roomErrorTable').innerHTML = b.roomErrorsByReason.length
  ? '<thead><tr><th>Mã lỗi ghi nhận</th><th>Mô tả</th><th>Số lần</th><th>Tỷ trọng</th></tr></thead><tbody>' +
    b.roomErrorsByReason.map(e => '<tr><td><code>' + esc(e.code) + '</code></td><td>' + esc(e.label) + '</td><td>' + e.count + '</td><td>' + e.pct + '%</td></tr>').join('') +
    '</tbody>'
  : '<tbody><tr><td style="color:var(--muted)">0 lỗi vào phòng được ghi nhận trong khung lọc này.</td></tr></tbody>'

 // Section D: Retention, GD Balance & Tech Health
 const ret = s.retention, tech = s.tech
 $('retentionTechKpis').innerHTML = [
  ['Người chơi Mới vs Quay lại', ret.newBrowsers + ' mới / ' + ret.returningBrowsers + ' quay lại', cmp.uniqueBrowsersDeltaPct, 'Tỷ lệ quay lại: ' + fmtPct(ret.returningRatePct)],
  ['Độ cuốn (Trận/Phiên & Tái đấu)', (ret.avgMatchesPerSession ?? '—') + ' trận/phiên', null, 'Tỷ lệ Tái đấu (Rematch): ' + fmtPct(ret.rematchRatePct) + ' (' + ret.rematchMatchesCount + ' trận)'],
  ['Ping Online (RTT) & Rally', fmtMs(tech.onlineRttMs.p95Ms) + ' P95', null, 'RTT TB: ' + fmtMs(tech.onlineRttMs.avgMs) + ' · Rally max TB: ' + (tech.avgMaxRally ?? '—') + ' (đỉnh ' + (tech.peakMaxRally ?? '—') + ')'],
  ['Máy yếu rơi SoftwareRenderer', fmtPct(tech.softwareRendererPct), null, tech.softwareRendererCount + ' / ' + tech.gameReadySamples + ' lượt tải game không có WebGL'],
 ].map(([h, v, d, sub]) => '<div class="card"><h3>' + esc(h) + '</h3><div class="kpi-row"><div class="kpi">' + esc(v) + '</div>' + deltaBadge(d) + '</div><div class="kpi-sub">' + esc(sub) + '</div></div>').join('')

 $('heroBalanceTable').innerHTML =
  '<thead><tr><th>Tướng</th><th>Lượt chọn</th><th>Pick %</th><th>Thắng / Thua</th><th>Win Rate</th></tr></thead><tbody>' +
  s.balance.heroes.map(h => {
   const wr = h.winRatePct
   const barColor = wr === null ? '#4a607a' : wr >= 55 ? '#45e082' : wr <= 45 ? '#ff6b7a' : '#38e8ff'
   return '<tr><td><strong>' + esc(h.name) + '</strong></td><td>' + h.picks + '</td><td>' + h.pickRatePct + '%</td><td>' + h.wins + ' / ' + h.losses + '</td>' +
    '<td><div class="win-bar"><div class="bar-bg"><div style="height:100%;width:' + (wr ?? 0) + '%;background:' + barColor + '"></div></div><strong style="min-width:44px;text-align:right">' + fmtPct(wr) + '</strong></div></td></tr>'
  }).join('') + '</tbody>'

 $('botBalanceTable').innerHTML =
  '<thead><tr><th>Cấp độ Bot</th><th>Số trận</th><th>Người thắng / Bot thắng</th><th>Người thắng %</th><th>Thời lượng TB</th><th>Rally max TB</th></tr></thead><tbody>' +
  s.balance.botDifficulty.map(d =>
   '<tr><td><strong>' + esc(d.label) + '</strong></td><td>' + d.matches + '</td><td>' + d.playerWins + ' / ' + d.botWins + '</td>' +
   '<td><strong>' + fmtPct(d.playerWinRatePct) + '</strong></td><td>' + fmtDur(d.avgDurationMs) + '</td><td>' + (d.avgMaxRally ?? '—') + '</td></tr>'
  ).join('') + '</tbody>'

 // Section E: Tutorial Funnel
 $('tutorialFunnelContainer').innerHTML = renderTrapezoidFunnel(
  s.tutorialFunnel || [],
  'Chưa có người chơi tham gia Hướng dẫn vào đời (Tutorial 7 bước) trong khung lọc này.'
 )

 $('rulesBox').innerHTML =
  '<strong>Quy tắc đo lường đang áp dụng:</strong><br>' +
  '• Ngưỡng không thao tác (Idle cutoff): <strong>' + s.rules.idleThresholdSec + 's</strong> · Ngưỡng tự đóng phiên mất tín hiệu: <strong>' + s.rules.sessionTimeoutSec + 's</strong> · Chu kỳ Heartbeat: <strong>' + s.rules.heartbeatIntervalSec + 's</strong>.<br>' +
  '• ' + esc(s.rules.sessionCloseRule) + '<br>' +
  '• ' + esc(s.rules.matchDurationRule)
}

function downloadFile(filename, content, mime) {
 const blob = new Blob([content], {type: mime})
 const a = document.createElement('a')
 a.href = URL.createObjectURL(blob)
 a.download = filename
 a.click()
 setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

$('exportJsonBtn').onclick = () => {
 if (!currentSummary) return
 downloadFile('shuttle-legends-analytics-' + currentSummary.filters.env + '.json', JSON.stringify({storage: currentStorage, summary: currentSummary}, null, 2), 'application/json')
}

$('exportCsvBtn').onclick = () => {
 if (!currentSummary) return
 const s = currentSummary
 const rows = [
  ['Section', 'Metric', 'Value', 'Detail'],
  ['Meta', 'Env', s.filters.env, s.filters.sinceHcmc + ' -> ' + s.filters.untilHcmc],
  ['Players', 'Unique Browsers', s.players.uniqueBrowsers, 'New: ' + s.retention.newBrowsers + ' / Returning: ' + s.retention.returningBrowsers],
  ['Players', 'Avg Session Duration (ms)', s.players.avgSessionDurationMs ?? '', 'Qualified closed: ' + s.players.qualifiedClosedSessions],
  ['Players', 'Peak CCU In-Game', s.players.peakCcu.inGame.value, s.players.peakCcu.inGame.label || ''],
  ['Players', 'Peak CCU In-Match', s.players.peakCcu.inMatch.value, s.players.peakCcu.inMatch.label || ''],
  ['Matches', 'Ended Matches', s.matches.endedMatchesCount, 'Online: ' + s.matches.countsByMode.online + ' | Bot: ' + s.matches.countsByMode.ai + ' | Training runs: ' + s.matches.countsByMode.trainingRuns],
  ['Matches', 'Avg Match Duration (ms)', s.matches.avgMatchDurationMs ?? '', 'Completed: ' + s.matches.byEndReason.completed.count + ' | Quit: ' + s.matches.byEndReason.quit_active.count + ' | Disconnect: ' + s.matches.byEndReason.disconnect_timeout.count],
  ['Bottlenecks', 'Avg Load Time (ms)', s.bottlenecks.gameLoadMs.avgMs ?? '', 'P95: ' + (s.bottlenecks.gameLoadMs.p95Ms ?? '')],
  ['Bottlenecks', 'Early Exit 60s (%)', s.bottlenecks.earlyExit60s.ratePct ?? '', s.bottlenecks.earlyExit60s.count + '/' + s.bottlenecks.earlyExit60s.closedSessions],
  ['Bottlenecks', 'Disconnect Rate (%)', s.bottlenecks.disconnects.ratePct ?? '', 'Reconnects: ' + s.bottlenecks.disconnects.successfulReconnects],
  ...s.balance.heroes.map(h => ['Hero Balance', h.name, h.picks + ' picks (' + h.pickRatePct + '%)', 'WinRate: ' + (h.winRatePct ?? 'N/A') + '%']),
  ...s.balance.botDifficulty.map(d => ['Bot Balance', d.label, d.matches + ' matches', 'PlayerWinRate: ' + (d.playerWinRatePct ?? 'N/A') + '%']),
 ]
 const csv = rows.map(r => r.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\\n')
 downloadFile('shuttle-legends-analytics-' + s.filters.env + '.csv', '\\uFEFF' + csv, 'text/csv;charset=utf-8')
}

$('authForm').onsubmit = async e => {
 e.preventDefault()
 $('authErr').textContent = ''
 const token = $('adminTokenInput').value.trim()
 const res = await fetch('/api/analytics/auth', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({token}),
  credentials: 'same-origin',
 })
 const data = await res.json().catch(() => ({}))
 if (!res.ok) { $('authErr').textContent = data.error || 'Xác thực thất bại'; return }
 $('adminTokenInput').value = ''
 fetchSummary()
}

$('logoutBtn').onclick = async () => {
 await fetch('/api/analytics/auth', {method: 'DELETE', credentials: 'same-origin'})
 location.reload()
}
$('refreshBtn').onclick = () => fetchSummary()
$('applyCustomBtn').onclick = () => fetchSummary()
$('fAutoRefresh').onchange = () => {
 clearInterval(autoTimer)
 const ms = Number($('fAutoRefresh').value)
 if (ms > 0) autoTimer = setInterval(fetchSummary, ms)
}
for (const id of ['fRange', 'fEnv', 'fBuild', 'fPlatform', 'fMode']) {
 $(id).onchange = () => {
  if (id === 'fMode') manualFunnel = null
  if (id === 'fRange') {
   const isCustom = $('fRange').value === 'custom'
   $('customRangeBar').hidden = !isCustom
   if (isCustom) return
  }
  fetchSummary()
 }
}
document.querySelectorAll('#funnelTabs button').forEach(btn => {
 btn.onclick = () => { manualFunnel = btn.dataset.f; if (currentSummary) renderMainFunnel(currentSummary) }
})

fetchSummary()
</script>
</body>
</html>`
}
