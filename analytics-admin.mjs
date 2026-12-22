// Shuttle Legends Analytics V1 — HTTP Router, Admin Auth, Rate Limiter & Dashboard UI
// Zero external dependencies (Node >= 18).

import {createHmac, randomBytes, timingSafeEqual} from 'node:crypto'
import {renderDashboardHtml} from './analytics-dashboard-html.mjs'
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
 const getAdminToken = () => String(options.adminToken ?? process.env.ANALYTICS_ADMIN_TOKEN ?? process.env.AI_CONFIG_ADMIN_TOKEN ?? '').trim()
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

 function onOnlineMatchStart(room, {isRematch = false} = {}) {
  const now = nowFn()
  // Close previous unfinished match in the same room if any
  if (room.currentMatch && !room.currentMatch.ended) {
   onOnlineMatchEnd(room, 'quit_active')
  }
  const matchId = 'om_' + now.toString(36) + '_' + randomBytes(6).toString('hex')
  const enteredAt = room.host?.enteredAt || now
  const lobbyWaitMs = Math.max(0, now - enteredAt)
  const picks = [room.host?.hero ?? 0, room.guest?.hero ?? 1]
  room.currentMatch = {
   id: matchId,
   startedAt: now,
   firstServeAt: null,
   lastActivityAt: now,
   ended: false,
   picks,
   venue: room.venue ?? 0,
   isRematch: !!isRematch,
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
    picks,
    venue: room.venue ?? 0,
    is_rematch: !!isRematch,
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

 function onOnlineMatchEnd(room, endReason = 'completed', extra = {}) {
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
    picks: m.picks,
    venue: m.venue,
    is_rematch: !!m.isRematch,
    ...(Number.isInteger(extra.winnerSlot) ? {winner_slot: extra.winnerSlot} : {}),
    ...(Number.isFinite(extra.maxRally) ? {max_rally: Math.round(extra.maxRally)} : {}),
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
   const fromTs = parsed.searchParams.get('fromTs')
   const toTs = parsed.searchParams.get('toTs')
   const env = parsed.searchParams.get('env') || config.env
   const build = parsed.searchParams.get('build') || 'all'
   const platform = parsed.searchParams.get('platform') || 'all'
   const mode = parsed.searchParams.get('mode') || 'all'
   try {
    // Query enough history for custom ranges + previous-period comparison + returning-browser detection
    const customStart = Number(fromTs)
    const lookbackStart = Number.isFinite(customStart) && customStart > 0
     ? Math.min(now - 62 * 86_400_000, customStart - 31 * 86_400_000)
     : now - 62 * 86_400_000
    const events = await store.queryEvents({
     sinceTs: Math.max(0, lookbackStart),
     untilTs: now + 300_000,
     env: null,
    })
    const summary = computeDashboardSummary(events, {range, fromTs, toTs, env, build, platform, mode}, config, now)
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
