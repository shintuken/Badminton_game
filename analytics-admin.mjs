// Shuttle Legends Analytics V1 — HTTP Router, Admin Auth, Rate Limiter & Dashboard UI
// Zero external dependencies (Node >= 18).

import {createHmac, randomBytes, timingSafeEqual} from 'node:crypto'
import {
 computeDashboardSummary,
 createAnalyticsStore,
 defaultAnalyticsConfig,
 mapServerRoomError,
 validateEvent,
} from './analytics-store.mjs'

const MAX_BODY_BYTES = 65_536
const MAX_BATCH_EVENTS = 50
const COOKIE_NAME = 'sl_analytics_admin'
const COOKIE_TTL_MS = 12 * 3600 * 1000

function safeEqualString(a, b) {
 if (typeof a !== 'string' || typeof b !== 'string') return false
 const bufA = Buffer.from(a, 'utf8')
 const bufB = Buffer.from(b, 'utf8')
 if (bufA.length !== bufB.length || bufA.length === 0) return false
 return timingSafeEqual(bufA, bufB)
}

function parseCookies(header) {
 const out = {}
 if (!header) return out
 for (const part of String(header).split(';')) {
  const idx = part.indexOf('=')
  if (idx <= 0) continue
  const k = part.slice(0, idx).trim()
  const v = part.slice(idx + 1).trim()
  out[k] = decodeURIComponent(v)
 }
 return out
}

function clientIpKey(req) {
 const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
 return xff || req.socket?.remoteAddress || 'local'
}

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
 return new Promise((resolve, reject) => {
  const chunks = []
  let size = 0
  req.on('data', chunk => {
   size += chunk.length
   if (size > maxBytes) {
    reject(Object.assign(new Error('Payload too large'), {status: 413}))
    req.destroy()
    return
   }
   chunks.push(chunk)
  })
  req.on('end', () => {
   try {
    const raw = Buffer.concat(chunks).toString('utf8')
    resolve(raw ? JSON.parse(raw) : {})
   } catch {
    reject(Object.assign(new Error('Invalid JSON'), {status: 400}))
   }
  })
  req.on('error', err => reject(err))
 })
}

function json(res, status, body, extraHeaders = {}) {
 const payload = JSON.stringify(body)
 res.writeHead(status, {
  'Content-Type': 'application/json; charset=utf-8',
  'Content-Length': Buffer.byteLength(payload),
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  ...extraHeaders,
 })
 res.end(payload)
}

export function createAnalyticsService(options = {}) {
 const config = defaultAnalyticsConfig(options)
 const store = createAnalyticsStore({...options, maxMemoryEvents: config.maxMemoryEvents})
 const getAdminToken = () => String(options.adminToken ?? process.env.ANALYTICS_ADMIN_TOKEN ?? '').trim()
 const cookieSecret = randomBytes(32)
 const nowFn = options.now ?? (() => Date.now())

 // Simple per-IP sliding window rate limiter for public write endpoint
 const ipBuckets = new Map()
 function checkRateLimit(ip, now) {
  let b = ipBuckets.get(ip)
  if (!b || now - b.windowStart >= 60_000) {
   b = {windowStart: now, count: 0}
   ipBuckets.set(ip, b)
   if (ipBuckets.size > 5000) {
    for (const [k, v] of ipBuckets) if (now - v.windowStart >= 60_000) ipBuckets.delete(k)
   }
  }
  b.count++
  return b.count <= config.rateLimitPerMin
 }

 function signSession(expiresAt) {
  const data = 'admin.' + expiresAt
  const sig = createHmac('sha256', cookieSecret).update(data).digest('hex')
  return data + '.' + sig
 }

 function verifySessionCookie(token) {
  if (!token || typeof token !== 'string') return false
  const parts = token.split('.')
  if (parts.length !== 3 || parts[0] !== 'admin') return false
  const exp = Number(parts[1])
  if (!Number.isFinite(exp) || exp <= nowFn()) return false
  const expected = createHmac('sha256', cookieSecret).update('admin.' + exp).digest('hex')
  return safeEqualString(parts[2], expected)
 }

 function checkAdminAuth(req) {
  const configured = getAdminToken()
  if (!configured) return {ok: false, status: 503, error: 'ANALYTICS_ADMIN_TOKEN chưa được cấu hình trên server.'}
  const auth = String(req.headers.authorization || '')
  if (auth.startsWith('Bearer ')) {
   const provided = auth.slice(7).trim()
   if (safeEqualString(provided, configured)) return {ok: true}
   return {ok: false, status: 401, error: 'Token quản trị không hợp lệ.'}
  }
  const cookies = parseCookies(req.headers.cookie)
  if (verifySessionCookie(cookies[COOKIE_NAME])) return {ok: true}
  return {ok: false, status: 401, error: 'Yêu cầu xác thực quản trị viên.'}
 }

 async function recordServerEvent(eventType, fields = {}) {
  if (!config.enabled) return
  try {
   const now = fields.ts ?? nowFn()
   const raw = {
    event_id: fields.event_id || ('srv_' + randomBytes(12).toString('hex')),
    event_type: eventType,
    ts: now,
    anon_id: fields.anon_id || 'srv_system',
    session_id: fields.session_id || null,
    match_id: fields.match_id || null,
    platform: fields.platform || config.defaultPlatform,
    mode: fields.mode || 'online',
    env: fields.env || config.env,
    build: fields.build || config.build,
    props: fields.props || {},
   }
   const v = validateEvent(raw, {...config, allowClientEnv: true}, now, 'server')
   if (v.ok) await store.appendBatch([v.event])
  } catch {}
 }

 // ---- Authoritative Online Room & Match Hooks called from server.mjs ----
 function attachClientMeta(client, data) {
  if (!data || typeof data !== 'object') return
  client.analytics = {
   anon_id: typeof data.anon_id === 'string' ? data.anon_id.slice(0, 80) : null,
   session_id: typeof data.session_id === 'string' ? data.session_id.slice(0, 80) : null,
   platform: ['pc', 'mobile'].includes(data.platform) ? data.platform : config.defaultPlatform,
   build: typeof data.build === 'string' ? data.build.slice(0, 40) : config.build,
  }
 }

 function roomParticipants(room) {
  const participants = []
  const sessions = []
  let platform = config.defaultPlatform
  let build = config.build
  for (const side of ['host', 'guest']) {
   const meta = room?.[side]?.analytics || room?.[side]?.client?.analytics
   if (meta?.anon_id && !participants.includes(meta.anon_id)) participants.push(meta.anon_id)
   if (meta?.session_id && !sessions.includes(meta.session_id)) sessions.push(meta.session_id)
   if (side === 'host' && meta?.platform) platform = meta.platform
   if (side === 'host' && meta?.build) build = meta.build
  }
  return {participants, sessions, platform, build}
 }

 function onRoomAttached(client, room, role, eventKind) {
  const now = nowFn()
  if (client?.analytics) room[role].analytics = {...client.analytics}
  room[role].enteredAt = room[role].enteredAt || now
  const {participants, sessions, platform, build} = roomParticipants(room)
  if (eventKind === 'rejoined') {
   void recordServerEvent('room_reconnect', {
    ts: now,
    anon_id: client?.analytics?.anon_id || 'srv_system',
    session_id: client?.analytics?.session_id || null,
    match_id: room.currentMatch?.id || null,
    platform: client?.analytics?.platform || platform,
    build: client?.analytics?.build || build,
    mode: 'online',
    props: {role, participants, participant_sessions: sessions},
   })
  } else {
   void recordServerEvent('room_enter_success', {
    ts: now,
    anon_id: client?.analytics?.anon_id || 'srv_system',
    session_id: client?.analytics?.session_id || null,
    platform: client?.analytics?.platform || platform,
    build: client?.analytics?.build || build,
    mode: 'online',
    props: {
     role,
     room_action: eventKind === 'room_created' ? 'create' : 'join',
     participants: client?.analytics?.anon_id ? [client.analytics.anon_id] : participants,
     participant_sessions: client?.analytics?.session_id ? [client.analytics.session_id] : sessions,
    },
   })
  }
 }

 function onRoomError(client, messageText, roomAction = 'join') {
  const now = nowFn()
  const code = mapServerRoomError(messageText)
  void recordServerEvent('room_enter_error', {
   ts: now,
   anon_id: client?.analytics?.anon_id || 'srv_system',
   session_id: client?.analytics?.session_id || null,
   platform: client?.analytics?.platform || config.defaultPlatform,
   build: client?.analytics?.build || config.build,
   mode: 'online',
   props: {error_code: code, room_action: roomAction},
  })
 }

 function onOnlineMatchStart(room) {
  const now = nowFn()
  // Close previous unfinished match in the same room if any
  if (room.currentMatch && !room.currentMatch.ended) {
   onOnlineMatchEnd(room, 'quit_active')
  }
  const matchId = 'om_' + now.toString(36) + '_' + randomBytes(6).toString('hex')
  const enteredAt = room.host?.enteredAt || now
  const lobbyWaitMs = Math.max(0, now - enteredAt)
  room.currentMatch = {
   id: matchId,
   startedAt: now,
   firstServeAt: null,
   lastActivityAt: now,
   ended: false,
  }
  const {participants, sessions, platform, build} = roomParticipants(room)
  void recordServerEvent('match_start', {
   ts: now,
   match_id: matchId,
   platform,
   build,
   mode: 'online',
   props: {
    lobby_wait_ms: lobbyWaitMs,
    participants,
    participant_sessions: sessions,
   },
  })
  return matchId
 }

 function onOnlineMatchActivity(room, isFirstRallyHit = false) {
  if (!room?.currentMatch || room.currentMatch.ended) return
  const now = nowFn()
  room.currentMatch.lastActivityAt = now
  if (isFirstRallyHit && room.currentMatch.firstServeAt === null) {
   room.currentMatch.firstServeAt = now
   const {participants, sessions, platform, build} = roomParticipants(room)
   void recordServerEvent('first_valid_serve', {
    ts: now,
    match_id: room.currentMatch.id,
    platform,
    build,
    mode: 'online',
    props: {participants, participant_sessions: sessions},
   })
  }
 }

 function onOnlineMatchEnd(room, endReason = 'completed') {
  if (!room?.currentMatch || room.currentMatch.ended) return
  const m = room.currentMatch
  m.ended = true
  const now = nowFn()
  const isDisconnect = endReason === 'disconnect_timeout'
  const effectiveEndTs = isDisconnect ? m.lastActivityAt : now
  const {participants, sessions, platform, build} = roomParticipants(room)
  void recordServerEvent('match_end', {
   ts: now,
   match_id: m.id,
   platform,
   build,
   mode: 'online',
   props: {
    end_reason: endReason,
    effective_end_ts: effectiveEndTs,
    last_activity_ts: m.lastActivityAt,
    duration_estimated: isDisconnect,
    participants,
    participant_sessions: sessions,
   },
  })
 }

 // ---- HTTP Request Handler (returns true if route was handled) ----
 async function handleHttp(req, res) {
  const parsed = new URL(req.url, 'http://localhost')
  const pathname = parsed.pathname

  // 1. Public Write-Only Event Ingestion
  if (pathname === '/api/analytics/events') {
   if (req.method !== 'POST') {
    res.writeHead(405, {Allow: 'POST'}).end()
    return true
   }
   if (!config.enabled) {
    json(res, 202, {ok: true, enabled: false, inserted: 0})
    return true
   }
   const now = nowFn()
   if (!checkRateLimit(clientIpKey(req), now)) {
    json(res, 429, {ok: false, error: 'rate_limit_exceeded'})
    return true
   }
   let body
   try {
    body = await readJsonBody(req)
   } catch (err) {
    json(res, err.status || 400, {ok: false, error: err.message || 'bad_request'})
    return true
   }
   const list = Array.isArray(body?.events) ? body.events : (body?.event_type ? [body] : null)
   if (!list || list.length === 0 || list.length > MAX_BATCH_EVENTS) {
    json(res, 400, {ok: false, error: 'invalid_events_batch'})
    return true
   }
   const valid = []
   const rejected = []
   for (let i = 0; i < list.length; i++) {
    const check = validateEvent(list[i], config, now, 'client')
    if (check.ok) valid.push(check.event)
    else rejected.push({index: i, error: check.error})
   }
   try {
    const result = valid.length ? await store.appendBatch(valid) : {inserted: 0, duplicates: 0}
    json(res, 200, {ok: true, ...result, rejected: rejected.length})
   } catch {
    json(res, 500, {ok: false, error: 'storage_write_failed'})
   }
   return true
  }

  // 2. Admin Sign-In / Sign-Out Cookie Exchange (avoids putting secret token in URL query string)
  if (pathname === '/api/analytics/auth') {
   if (req.method === 'DELETE') {
    json(res, 200, {ok: true}, {
     'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`,
    })
    return true
   }
   if (req.method !== 'POST') {
    res.writeHead(405, {Allow: 'POST, DELETE'}).end()
    return true
   }
   const configured = getAdminToken()
   if (!configured) {
    json(res, 503, {ok: false, error: 'ANALYTICS_ADMIN_TOKEN chưa được cấu hình trên server.'})
    return true
   }
   let body
   try { body = await readJsonBody(req, 4096) } catch {
    json(res, 400, {ok: false, error: 'invalid_json'})
    return true
   }
   const candidate = String(body?.token ?? '').trim()
   if (!safeEqualString(candidate, configured)) {
    json(res, 401, {ok: false, error: 'Token quản trị không đúng.'})
    return true
   }
   const exp = nowFn() + COOKIE_TTL_MS
   const signed = signSession(exp)
   const secureFlag = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''
   json(res, 200, {ok: true, expiresAt: exp}, {
    'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(signed)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(COOKIE_TTL_MS / 1000)}${secureFlag}`,
   })
   return true
  }

  // 3. Admin-Protected Status API
  if (pathname === '/api/analytics/status') {
   if (req.method !== 'GET') {
    res.writeHead(405, {Allow: 'GET'}).end()
    return true
   }
   const auth = checkAdminAuth(req)
   if (!auth.ok) {
    json(res, auth.status, {ok: false, error: auth.error})
    return true
   }
   json(res, 200, {
    ok: true,
    enabled: config.enabled,
    env: config.env,
    build: config.build,
    defaultPlatform: config.defaultPlatform,
    storage: store.status(),
    config: {
     idleThresholdMs: config.idleThresholdMs,
     sessionTimeoutMs: config.sessionTimeoutMs,
     heartbeatIntervalMs: config.heartbeatIntervalMs,
     heartbeatTtlMs: config.heartbeatTtlMs,
     rateLimitPerMin: config.rateLimitPerMin,
    },
   })
   return true
  }

  // 4. Admin-Protected Dashboard Summary API
  if (pathname === '/api/analytics/summary') {
   if (req.method !== 'GET') {
    res.writeHead(405, {Allow: 'GET'}).end()
    return true
   }
   const auth = checkAdminAuth(req)
   if (!auth.ok) {
    json(res, auth.status, {ok: false, error: auth.error})
    return true
   }
   const now = nowFn()
   const range = parsed.searchParams.get('range') || 'today'
   const env = parsed.searchParams.get('env') || config.env
   const build = parsed.searchParams.get('build') || 'all'
   const platform = parsed.searchParams.get('platform') || 'all'
   const mode = parsed.searchParams.get('mode') || 'all'
   try {
    // Query 31 days buffer so availableEnvs/availableBuilds & range bounds are accurate
    const events = await store.queryEvents({
     sinceTs: now - 31 * 86_400_000,
     untilTs: now + 300_000,
     env: null,
    })
    const summary = computeDashboardSummary(events, {range, env, build, platform, mode}, config, now)
    json(res, 200, {ok: true, storage: store.status(), summary})
   } catch {
    json(res, 500, {ok: false, error: 'storage_query_failed'})
   }
   return true
  }

  // 5. Admin Dashboard V1 Web UI (contains ZERO embedded metrics; loads real JSON only after server auth passes)
  if (pathname === '/admin/analytics' || pathname === '/admin/analytics/') {
   if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {Allow: 'GET, HEAD'}).end()
    return true
   }
   const html = renderDashboardHtml(config)
   res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': Buffer.byteLength(html),
    'Cache-Control': 'no-store',
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
   })
   res.end(req.method === 'HEAD' ? undefined : html)
   return true
  }

  return false
 }

 return {
  config,
  store,
  handleHttp,
  checkAdminAuth,
  attachClientMeta,
  onRoomAttached,
  onRoomError,
  onOnlineMatchStart,
  onOnlineMatchActivity,
  onOnlineMatchEnd,
  recordServerEvent,
 }
}

function renderDashboardHtml(config) {
 return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Shuttle Legends · Analytics Dashboard V1</title>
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
 body { margin: 0; background: var(--bg); color: var(--text); font: 14px/1.45 Inter, Segoe UI, system-ui, sans-serif; }
 header {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 22px; background: #080e1a; border-bottom: 1px solid var(--line); position: sticky; top: 0; z-index: 10;
 }
 .title { display: flex; align-items: center; gap: 10px; }
 .title h1 { margin: 0; font-size: 18px; letter-spacing: .3px; color: var(--gold); }
 .badge { padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #1c2f4d; color: var(--cyan); border: 1px solid #355887; }
 .badge.warn { color: var(--gold); border-color: #7c621b; background: #2c2410; }
 .badge.ok { color: var(--green); border-color: #1f6b43; background: #102a1e; }
 .filters { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
 select, input, button {
  background: var(--panel2); color: var(--text); border: 1px solid var(--line);
  border-radius: 6px; padding: 7px 11px; font: inherit; font-size: 13px;
 }
 button { cursor: pointer; font-weight: 600; }
 button.primary { background: var(--gold); color: #111827; border-color: #eab308; font-weight: 800; }
 button:hover { border-color: var(--cyan); }
 main { max-width: 1360px; margin: 0 auto; padding: 18px 22px 44px; display: flex; flex-direction: column; gap: 18px; }
 .banner { padding: 11px 15px; border-radius: 8px; background: #132036; border: 1px solid var(--line); font-size: 12.5px; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; }
 .banner strong { color: var(--text); }
 .empty-box { padding: 32px 20px; text-align: center; background: var(--panel); border: 1px dashed #3f587c; border-radius: 10px; }
 .empty-box h2 { margin: 0 0 6px; font-size: 17px; color: var(--gold); }
 .section-title { margin: 4px 0 0; font-size: 15px; font-weight: 800; color: var(--cyan); text-transform: uppercase; letter-spacing: .6px; display: flex; align-items: center; justify-content: space-between; }
 .grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
 .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: 14px; }
 @media (max-width: 600px) { .grid-2 { grid-template-columns: 1fr; } }
 .card { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; }
 .card h3 { margin: 0 0 6px; font-size: 12.5px; color: var(--muted); font-weight: 600; }
 .kpi { font-size: 26px; font-weight: 800; color: var(--text); font-variant-numeric: tabular-nums; }
 .kpi-sub { font-size: 12px; color: var(--muted); margin-top: 4px; }
 .svg-wrap { width: 100%; overflow-x: auto; margin-top: 8px; }
 table { width: 100%; border-collapse: collapse; font-size: 13px; font-variant-numeric: tabular-nums; }
 th, td { padding: 8px 10px; border-bottom: 1px solid #1e2d47; text-align: left; }
 th { color: var(--muted); font-weight: 600; font-size: 12px; }
 .funnel-row { display: grid; grid-template-columns: 185px 1fr 210px; gap: 10px; align-items: center; padding: 7px 0; border-bottom: 1px solid #1c2a42; }
 @media (max-width: 720px) { .funnel-row { grid-template-columns: 1fr; gap: 4px; } }
 .bar-bg { height: 16px; background: #0c1526; border-radius: 4px; overflow: hidden; border: 1px solid #233654; }
 .bar-fill { height: 100%; background: linear-gradient(90deg, #1d8cf8, #38e8ff); border-radius: 3px; }
 .drop-tag { color: var(--coral); font-size: 12px; }
 .pass-tag { color: var(--green); font-weight: 700; }
 #authGate { max-width: 420px; margin: 72px auto; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 24px; }
 #authGate h2 { margin: 0 0 8px; color: var(--gold); font-size: 18px; }
 #authGate form { display: flex; flex-direction: column; gap: 10px; margin-top: 14px; }
 .err { color: var(--coral); font-size: 12.5px; min-height: 18px; }
 .legend { display: flex; gap: 16px; font-size: 12px; color: var(--muted); align-items: center; }
 .dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 5px; }
 .rules-note { font-size: 12px; color: var(--muted); line-height: 1.55; background: #0e1728; border: 1px solid #1f314d; border-radius: 8px; padding: 10px 14px; }
 .tab-btns { display: inline-flex; gap: 4px; }
 .tab-btns button.active { background: var(--cyan); color: #09121e; border-color: var(--cyan); font-weight: 800; }
</style>
</head>
<body>
<header>
 <div class="title">
  <h1>SHUTTLE LEGENDS · ANALYTICS V1</h1>
  <span class="badge" id="envBadge">ENV: ${config.env}</span>
  <span class="badge" id="storageBadge">Đang kiểm tra kho…</span>
 </div>
 <div class="filters" id="filterBar" hidden>
  <select id="fRange" aria-label="Khung thời gian">
   <option value="today">Hôm nay (GMT+7)</option>
   <option value="7d">7 ngày qua</option>
   <option value="30d">30 ngày qua</option>
  </select>
  <select id="fEnv" aria-label="Môi trường"></select>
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
  <button class="primary" id="refreshBtn" type="button">Làm mới</button>
  <button id="logoutBtn" type="button">Đăng xuất</button>
 </div>
</header>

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
  <p style="color:var(--muted);margin:0">Dashboard V1 chỉ hiển thị dữ liệu thực tế từ hệ thống ghi nhận sự kiện — tuyệt đối không hiển thị số demo giả làm số thật.</p>
 </div>

 <!-- A. NGƯỜI CHƠI -->
 <div class="section-title"><span>A. Người chơi &amp; Phiên hoạt động</span><small style="color:var(--muted);font-weight:500;text-transform:none" id="ccuNote"></small></div>
 <div class="grid-4" id="playerKpis"></div>
 <div class="card">
  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
   <h3 style="margin:0;color:var(--text);font-size:14px">Biểu đồ CCU ước tính theo phút (Asia/Ho_Chi_Minh)</h3>
   <div class="legend">
    <span><i class="dot" style="background:var(--cyan)"></i>Đang hoạt động trong game</span>
    <span><i class="dot" style="background:var(--gold)"></i>Đang trong trận</span>
   </div>
  </div>
  <div class="svg-wrap" id="ccuChart"></div>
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

 <!-- C. ĐIỂM NGHẼN -->
 <div class="section-title">
  <span>C. Điểm nghẽn &amp; Phễu chuyển đổi</span>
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
 <div class="rules-note" id="rulesBox"></div>
</main>

<script type="module">
const $ = id => document.getElementById(id)
let currentSummary = null
let manualFunnel = null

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
function fmtPct(v) {
 return v === null || v === undefined ? '—' : v + '%'
}
function esc(s) {
 return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}

async function fetchSummary() {
 const params = new URLSearchParams({
  range: $('fRange').value,
  env: $('fEnv').value || '${config.env}',
  build: $('fBuild').value || 'all',
  platform: $('fPlatform').value,
  mode: $('fMode').value,
 })
 const res = await fetch('/api/analytics/summary?' + params.toString(), {credentials: 'same-origin'})
 if (res.status === 401 || res.status === 403 || res.status === 503) {
  let msg = ''
  try { msg = (await res.json()).error || '' } catch {}
  $('dashMain').hidden = true
  $('filterBar').hidden = true
  $('authGate').hidden = false
  if (res.status === 503) $('authErr').textContent = msg
  return
 }
 const data = await res.json()
 if (!data.ok) return
 $('authGate').hidden = true
 $('filterBar').hidden = false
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
 const W = 880, H = 210, padL = 40, padR = 18, padT = 18, padB = 32
 const plotW = W - padL - padR, plotH = H - padT - padB
 const maxY = Math.max(2, ...series.map(p => Math.max(p.activeInGame, p.activeInMatch)))
 const xAt = i => padL + (series.length === 1 ? plotW / 2 : (i / (series.length - 1)) * plotW)
 const yAt = v => padT + plotH - (v / maxY) * plotH
 const ptsGame = series.map((p, i) => xAt(i).toFixed(1) + ',' + yAt(p.activeInGame).toFixed(1)).join(' ')
 const ptsMatch = series.map((p, i) => xAt(i).toFixed(1) + ',' + yAt(p.activeInMatch).toFixed(1)).join(' ')
 const step = Math.max(1, Math.ceil(series.length / 8))
 const xLabels = series.map((p, i) => i % step === 0 || i === series.length - 1
  ? '<text x="' + xAt(i).toFixed(1) + '" y="' + (H - 8) + '" fill="#8fa4bf" font-size="10" text-anchor="middle">' + esc(p.timeLabel) + '</text>'
  : '').join('')
 const yTicks = [0, Math.ceil(maxY / 2), maxY].map(v =>
  '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yAt(v).toFixed(1) + '" y2="' + yAt(v).toFixed(1) + '" stroke="#1e2f4a" stroke-dasharray="3,3"/>' +
  '<text x="' + (padL - 6) + '" y="' + (yAt(v) + 4).toFixed(1) + '" fill="#8fa4bf" font-size="10" text-anchor="end">' + v + '</text>'
 ).join('')
 const dots = series.length <= 45 ? series.map((p, i) =>
  '<circle cx="' + xAt(i).toFixed(1) + '" cy="' + yAt(p.activeInGame).toFixed(1) + '" r="3" fill="#38e8ff"><title>' + esc(p.label) + ' · Trong game: ' + p.activeInGame + '</title></circle>' +
  '<circle cx="' + xAt(i).toFixed(1) + '" cy="' + yAt(p.activeInMatch).toFixed(1) + '" r="2.8" fill="#ffd24c"><title>' + esc(p.label) + ' · Trong trận: ' + p.activeInMatch + '</title></circle>'
 ).join('') : ''
 return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-height:230px;display:block">' +
  yTicks +
  '<polyline fill="none" stroke="#38e8ff" stroke-width="2.4" points="' + ptsGame + '"/>' +
  '<polyline fill="none" stroke="#ffd24c" stroke-width="2.2" points="' + ptsMatch + '"/>' +
  dots + xLabels + '</svg>'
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

function renderFunnel(s) {
 const key = manualFunnel || s.bottlenecks.activeFunnelKey || 'online'
 document.querySelectorAll('#funnelTabs button').forEach(b => b.classList.toggle('active', b.dataset.f === key))
 const rows = s.bottlenecks.funnels[key] || []
 if (!rows.length || rows[0].users === 0) {
  $('funnelContainer').innerHTML = '<p style="color:var(--muted);margin:4px 0">Chưa có người chơi đi qua phễu này trong bộ lọc hiện tại.</p>'
  return
 }
 $('funnelContainer').innerHTML = rows.map((r, idx) =>
  '<div class="funnel-row">' +
   '<div><strong>' + esc(r.label) + '</strong></div>' +
   '<div class="bar-bg"><div class="bar-fill" style="width:' + r.overallPct + '%"></div></div>' +
   '<div style="text-align:right;font-size:12.5px">' +
    '<strong>' + r.users + '</strong> người · <span class="pass-tag">' + r.passRatePct + '% qua</span>' +
    (idx > 0 ? ' · <span class="drop-tag">rơi ' + r.dropCount + ' (' + r.dropRatePct + '%)</span>' : '') +
   '</div>' +
  '</div>'
 ).join('')
}

function renderAll(storage, s) {
 currentSummary = s
 $('envBadge').textContent = 'ENV: ' + s.filters.env
 $('storageBadge').textContent = (storage.durable ? 'Kho bền vững: ' : 'Kho tạm RAM: ') + storage.mode
 $('storageBadge').className = 'badge ' + (storage.durable ? 'ok' : 'warn')

 populateSelect($('fEnv'), s.availableEnvs, s.filters.env, null)
 populateSelect($('fBuild'), s.availableBuilds, s.filters.build, 'Tất cả Build')

 $('metaBanner').innerHTML =
  '<span>Khung giờ (GMT+7): <strong>' + esc(s.filters.sinceHcmc) + ' → ' + esc(s.filters.untilHcmc) + '</strong> · Tổng sự kiện khớp lọc: <strong>' + s.totalFilteredEvents + '</strong></span>' +
  '<span>' + esc(storage.note || '') + '</span>'

 $('emptyNotice').hidden = s.hasData
 $('ccuNote').textContent = s.rules.ccuDefinition

 $('playerKpis').innerHTML = [
  ['Thời lượng phiên TB (đã chơi & đóng)', fmtDur(s.players.avgSessionDurationMs), 'Median: ' + fmtDur(s.players.medianSessionDurationMs) + ' · P95: ' + fmtDur(s.players.p95SessionDurationMs)],
  ['Phiên hợp lệ đã đóng', s.players.qualifiedClosedSessions, 'Đang mở: ' + s.players.openSessions + ' · Mở web không chơi: ' + s.players.bounceNoPlaySessions],
  ['CCU hiện tại (ước tính trình duyệt)', s.players.currentCcu.activeInGame + ' trong game', 'Đang trong trận: ' + s.players.currentCcu.activeInMatch + ' (TTL ' + s.rules.heartbeatTtlSec + 's)'],
  ['Peak CCU trong kỳ', s.players.peakCcu.inGame.value + ' trong game', 'Peak trong trận: ' + s.players.peakCcu.inMatch.value + (s.players.peakCcu.inGame.label ? ' · lúc ' + s.players.peakCcu.inGame.label : '')],
 ].map(([h, v, sub]) => '<div class="card"><h3>' + esc(h) + '</h3><div class="kpi">' + esc(v) + '</div><div class="kpi-sub">' + esc(sub) + '</div></div>').join('')

 $('ccuChart').innerHTML = renderCcuSvg(s.players.ccuSeries)

 const br = s.matches.byEndReason
 $('matchKpis').innerHTML = [
  ['Thời lượng trận TB chung', fmtDur(s.matches.avgMatchDurationMs), 'Median: ' + fmtDur(s.matches.medianMatchDurationMs) + ' · Đã kết thúc: ' + s.matches.endedMatchesCount + ' trận'],
  ['Hoàn thành trọn trận', br.completed.count + ' trận', 'TB: ' + fmtDur(br.completed.avgDurationMs)],
  ['Thoát chủ động giữa trận', br.quit_active.count + ' trận', 'TB: ' + fmtDur(br.quit_active.avgDurationMs)],
  ['Mất kết nối (ước tính mốc cuối)', br.disconnect_timeout.count + ' trận', 'TB: ' + fmtDur(br.disconnect_timeout.avgDurationMs) + ' (không cộng chờ timeout)'],
 ].map(([h, v, sub]) => '<div class="card"><h3>' + esc(h) + '</h3><div class="kpi">' + esc(v) + '</div><div class="kpi-sub">' + esc(sub) + '</div></div>').join('')

 $('matchReasonTable').innerHTML =
  '<thead><tr><th>Nhóm kết thúc</th><th>Số trận</th><th>Thời lượng TB</th><th>Cách tính mốc kết thúc</th></tr></thead><tbody>' +
  '<tr><td>Hoàn thành</td><td>' + br.completed.count + '</td><td>' + fmtDur(br.completed.avgDurationMs) + '</td><td>Chính xác (match over)</td></tr>' +
  '<tr><td>Thoát chủ động</td><td>' + br.quit_active.count + '</td><td>' + fmtDur(br.quit_active.avgDurationMs) + '</td><td>Chính xác (rời trận / về sảnh)</td></tr>' +
  '<tr><td>Mất kết nối</td><td>' + br.disconnect_timeout.count + '</td><td>' + fmtDur(br.disconnect_timeout.avgDurationMs) + '</td><td><strong>Ước tính</strong> theo mốc hoạt động cuối (trừ timeout)</td></tr>' +
  '</tbody>'

 $('modeChart').innerHTML = renderModeBarsSvg(s.matches.countsByMode) +
  '<p class="kpi-sub" style="margin-top:10px">Đang diễn ra (chưa tính vào TB): ' + s.matches.inProgressMatchesCount +
  ' · Huỷ trước cú giao đầu: Online ' + s.matches.abortedBeforeFirstServe.online + ', Bot ' + s.matches.abortedBeforeFirstServe.ai + '</p>'

 renderFunnel(s)

 const b = s.bottlenecks
 $('bottleneckKpis').innerHTML = [
  ['Thời gian tải game (Mở → Sẵn sàng)', fmtMs(b.gameLoadMs.avgMs), 'P50: ' + fmtMs(b.gameLoadMs.p50Ms) + ' · P95: ' + fmtMs(b.gameLoadMs.p95Ms) + ' (' + b.gameLoadMs.samples + ' mẫu)'],
  ['Thời gian phản hồi vào phòng', fmtMs(b.roomJoinWaitMs.avgMs), 'Chờ đủ 2 người vào trận TB: ' + fmtMs(b.roomLobbyToMatchWaitMs.avgMs) + ' (P95: ' + fmtMs(b.roomLobbyToMatchWaitMs.p95Ms) + ')'],
  ['Tỷ lệ thoát trong 60 giây đầu', fmtPct(b.earlyExit60s.ratePct), b.earlyExit60s.count + ' / ' + b.earlyExit60s.closedSessions + ' phiên đã đóng'],
  ['Tỷ lệ mất kết nối trận đấu', fmtPct(b.disconnects.ratePct), b.disconnects.disconnectedMatches + ' / ' + b.disconnects.endedMatches + ' trận · Kết nối lại thành công: ' + b.disconnects.successfulReconnects],
 ].map(([h, v, sub]) => '<div class="card"><h3>' + esc(h) + '</h3><div class="kpi">' + esc(v) + '</div><div class="kpi-sub">' + esc(sub) + '</div></div>').join('')

 $('roomErrorTable').innerHTML = b.roomErrorsByReason.length
  ? '<thead><tr><th>Mã lỗi ghi nhận</th><th>Mô tả</th><th>Số lần</th><th>Tỷ trọng</th></tr></thead><tbody>' +
    b.roomErrorsByReason.map(e => '<tr><td><code>' + esc(e.code) + '</code></td><td>' + esc(e.label) + '</td><td>' + e.count + '</td><td>' + e.pct + '%</td></tr>').join('') +
    '</tbody>'
  : '<tbody><tr><td style="color:var(--muted)">0 lỗi vào phòng được ghi nhận trong khung lọc này.</td></tr></tbody>'

 $('rulesBox').innerHTML =
  '<strong>Quy tắc đo lường đang áp dụng:</strong><br>' +
  '• Ngưỡng không thao tác (Idle cutoff): <strong>' + s.rules.idleThresholdSec + 's</strong> · Ngưỡng tự đóng phiên mất tín hiệu: <strong>' + s.rules.sessionTimeoutSec + 's</strong> · Chu kỳ Heartbeat: <strong>' + s.rules.heartbeatIntervalSec + 's</strong>.<br>' +
  '• ' + esc(s.rules.sessionCloseRule) + '<br>' +
  '• ' + esc(s.rules.matchDurationRule)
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
for (const id of ['fRange', 'fEnv', 'fBuild', 'fPlatform', 'fMode']) {
 $(id).onchange = () => { if (id === 'fMode') manualFunnel = null; fetchSummary() }
}
document.querySelectorAll('#funnelTabs button').forEach(btn => {
 btn.onclick = () => { manualFunnel = btn.dataset.f; if (currentSummary) renderFunnel(currentSummary) }
})

fetchSummary()
</script>
</body>
</html>`
}
