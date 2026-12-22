// Shuttle Legends Analytics V1 — Storage Adapters, Event Validation & Aggregation Engine
// Zero external dependencies (Node >= 18). Never writes long-term data to Render ephemeral disk.

import {appendFileSync, existsSync, mkdirSync, readFileSync} from 'node:fs'
import {dirname, resolve} from 'node:path'

export const HCMC_OFFSET_MS = 7 * 3600 * 1000 // Asia/Ho_Chi_Minh (UTC+7, no DST)

export const EVENT_TYPES = new Set([
 'web_open',
 'game_ready',
 'boot_error',
 'session_start',
 'heartbeat',
 'session_end',
 'mode_select',
 'room_attempt',
 'room_enter_success',
 'room_enter_error',
 'room_reconnect',
 'match_start',
 'first_valid_serve',
 'match_activity',
 'match_end',
 'rematch_click',
 'tutorial_step',
])

export const HERO_NAMES = ['Lyra', 'Kael', 'Zephyr', 'Titan', 'Volt']

const PLATFORMS = new Set(['pc', 'mobile'])
const MODES = new Set(['lobby', 'online', 'ai', 'training', 'duo'])
const END_REASONS = new Set(['completed', 'quit_active', 'disconnect_timeout'])
const ROOM_ERROR_CODES = new Set([
 'room_not_found',
 'room_full',
 'already_in_room',
 'session_expired',
 'pool_exhausted',
 'ws_connect_failed',
 'invalid_code',
 'unknown_recorded',
])

const ID_RE = /^[A-Za-z0-9_.:-]{4,96}$/
const BUILD_RE = /^[A-Za-z0-9_.-]{1,40}$/
const ENV_RE = /^[A-Za-z0-9_.-]{2,32}$/

export function defaultAnalyticsConfig(overrides = {}) {
 const enabledRaw = String(overrides.enabled ?? process.env.ANALYTICS_ENABLED ?? 'true').toLowerCase()
 return {
  enabled: !['0', 'false', 'off', 'no'].includes(enabledRaw),
  env: sanitizeToken(overrides.env ?? process.env.ANALYTICS_ENV ?? 'stg-pc', ENV_RE, 'stg-pc'),
  build: sanitizeToken(overrides.build ?? process.env.ANALYTICS_BUILD ?? '4.11.4', BUILD_RE, 'unknown'),
  defaultPlatform: PLATFORMS.has(overrides.defaultPlatform) ? overrides.defaultPlatform : 'pc',
  idleThresholdMs: clampInt(overrides.idleThresholdMs ?? process.env.ANALYTICS_IDLE_THRESHOLD_MS, 15_000, 1800_000, 120_000),
  sessionTimeoutMs: clampInt(overrides.sessionTimeoutMs ?? process.env.ANALYTICS_SESSION_TIMEOUT_MS, 30_000, 3600_000, 180_000),
  heartbeatIntervalMs: clampInt(overrides.heartbeatIntervalMs ?? process.env.ANALYTICS_HEARTBEAT_MS, 5_000, 120_000, 15_000),
  heartbeatTtlMs: clampInt(overrides.heartbeatTtlMs ?? process.env.ANALYTICS_HEARTBEAT_TTL_MS, 15_000, 300_000, 45_000),
  maxMemoryEvents: clampInt(overrides.maxMemoryEvents ?? process.env.ANALYTICS_MAX_MEMORY_EVENTS, 1_000, 500_000, 150_000),
  rateLimitPerMin: clampInt(overrides.rateLimitPerMin ?? process.env.ANALYTICS_RATE_LIMIT_PER_MIN, 10, 5_000, 120),
  allowClientEnv: !!overrides.allowClientEnv,
 }
}

function clampInt(val, min, max, fallback) {
 const n = Number(val)
 return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : fallback
}

function sanitizeToken(val, regex, fallback) {
 const s = String(val ?? '').trim()
 return regex.test(s) ? s : fallback
}

export function mapServerRoomError(message) {
 const msg = String(message ?? '')
 if (msg.includes('Không tìm thấy phòng')) return 'room_not_found'
 if (msg.includes('Phòng đã đầy')) return 'room_full'
 if (msg.includes('đã ở trong phòng')) return 'already_in_room'
 if (msg.includes('hết hạn')) return 'session_expired'
 if (msg.includes('hết mã phòng')) return 'pool_exhausted'
 return 'unknown_recorded'
}

// Strict privacy-safe whitelist sanitizer: strips any unexpected or PII-like properties.
function sanitizeProps(type, raw) {
 if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
 const out = {}
 if (Number.isFinite(raw.load_ms) && raw.load_ms >= 0 && raw.load_ms <= 600_000) out.load_ms = Math.round(raw.load_ms)
 if (Number.isFinite(raw.room_wait_ms) && raw.room_wait_ms >= 0 && raw.room_wait_ms <= 600_000) out.room_wait_ms = Math.round(raw.room_wait_ms)
 if (Number.isFinite(raw.lobby_wait_ms) && raw.lobby_wait_ms >= 0 && raw.lobby_wait_ms <= 3600_000) out.lobby_wait_ms = Math.round(raw.lobby_wait_ms)
 if (Number.isFinite(raw.active_delta_ms) && raw.active_delta_ms >= 0 && raw.active_delta_ms <= 120_000) out.active_delta_ms = Math.round(raw.active_delta_ms)
 if (Number.isFinite(raw.effective_end_ts) && raw.effective_end_ts > 0) out.effective_end_ts = Math.round(raw.effective_end_ts)
 if (Number.isFinite(raw.last_activity_ts) && raw.last_activity_ts > 0) out.last_activity_ts = Math.round(raw.last_activity_ts)
 if (typeof raw.visible === 'boolean') out.visible = raw.visible
 if (typeof raw.idle === 'boolean') out.idle = raw.idle
 if (typeof raw.in_match === 'boolean') out.in_match = raw.in_match
 if (typeof raw.duration_estimated === 'boolean') out.duration_estimated = raw.duration_estimated
 if (typeof raw.tab_id === 'string' && ID_RE.test(raw.tab_id)) out.tab_id = raw.tab_id
 if (typeof raw.end_reason === 'string' && END_REASONS.has(raw.end_reason)) out.end_reason = raw.end_reason
 if (typeof raw.error_code === 'string' && ROOM_ERROR_CODES.has(raw.error_code)) out.error_code = raw.error_code
 if (typeof raw.room_action === 'string' && ['create', 'join', 'rejoin'].includes(raw.room_action)) out.room_action = raw.room_action
 if (typeof raw.submode === 'string' && ['match', 'tutorial', 'practice'].includes(raw.submode)) out.submode = raw.submode
 if (typeof raw.role === 'string' && ['host', 'guest'].includes(raw.role)) out.role = raw.role
 if (Number.isInteger(raw.hero_id) && raw.hero_id >= 0 && raw.hero_id < 5) out.hero_id = raw.hero_id
 if (Number.isInteger(raw.opp_hero_id) && raw.opp_hero_id >= 0 && raw.opp_hero_id < 5) out.opp_hero_id = raw.opp_hero_id
 if (typeof raw.difficulty === 'string' && ['easy', 'normal', 'hard'].includes(raw.difficulty)) out.difficulty = raw.difficulty
 if (Number.isInteger(raw.venue) && raw.venue >= 0 && raw.venue < 4) out.venue = raw.venue
 if (Number.isInteger(raw.winner_slot) && (raw.winner_slot === 0 || raw.winner_slot === 1)) out.winner_slot = raw.winner_slot
 if (typeof raw.player_won === 'boolean') out.player_won = raw.player_won
 if (Number.isFinite(raw.max_rally) && raw.max_rally >= 0 && raw.max_rally <= 500) out.max_rally = Math.round(raw.max_rally)
 if (Number.isFinite(raw.rtt_ms) && raw.rtt_ms >= 0 && raw.rtt_ms <= 15_000) out.rtt_ms = Math.round(raw.rtt_ms)
 if (typeof raw.software_renderer === 'boolean') out.software_renderer = raw.software_renderer
 if (typeof raw.is_rematch === 'boolean') out.is_rematch = raw.is_rematch
 if (Number.isInteger(raw.lesson) && raw.lesson >= 0 && raw.lesson <= 8) out.lesson = raw.lesson
 if (typeof raw.step_status === 'string' && ['start', 'pass', 'fail', 'graduate'].includes(raw.step_status)) out.step_status = raw.step_status
 if (Array.isArray(raw.picks) && raw.picks.length === 2 && raw.picks.every(h => Number.isInteger(h) && h >= 0 && h < 5)) {
  out.picks = [...raw.picks]
 }
 if (Array.isArray(raw.participants)) {
  out.participants = raw.participants.filter(id => typeof id === 'string' && ID_RE.test(id)).slice(0, 2)
 }
 if (Array.isArray(raw.participant_sessions)) {
  out.participant_sessions = raw.participant_sessions.filter(id => typeof id === 'string' && ID_RE.test(id)).slice(0, 2)
 }
 if (type === 'session_end' && typeof raw.close_reason === 'string' &&
     ['pagehide', 'idle_timeout', 'heartbeat_timeout', 'manual'].includes(raw.close_reason)) {
  out.close_reason = raw.close_reason
 }
 return out
}

export function validateEvent(raw, config, serverNow = Date.now(), defaultSource = 'client') {
 if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {ok: false, error: 'invalid_object'}
 const event_id = String(raw.event_id ?? '').trim()
 if (!ID_RE.test(event_id)) return {ok: false, error: 'invalid_event_id'}
 const event_type = String(raw.event_type ?? '').trim()
 if (!EVENT_TYPES.has(event_type)) return {ok: false, error: 'invalid_event_type'}
 const source = defaultSource === 'server' ? 'server' : 'client'
 const anon_id = String(raw.anon_id ?? (source === 'server' ? 'srv_system' : '')).trim()
 if (!ID_RE.test(anon_id)) return {ok: false, error: 'invalid_anon_id'}
 const session_id = raw.session_id ? String(raw.session_id).trim() : null
 if (session_id !== null && !ID_RE.test(session_id)) return {ok: false, error: 'invalid_session_id'}
 if (source === 'client' && !session_id) return {ok: false, error: 'missing_session_id'}
 const match_id = raw.match_id ? String(raw.match_id).trim() : null
 if (match_id !== null && !ID_RE.test(match_id)) return {ok: false, error: 'invalid_match_id'}

 let ts = Number(raw.ts)
 // Reject absurd future timestamps (> +5 minutes ahead of server clock); clamp minor clock skew.
 if (!Number.isFinite(ts) || ts <= 1_600_000_000_000) ts = serverNow
 else if (ts > serverNow + 5 * 60_000) ts = serverNow

 const platform = PLATFORMS.has(raw.platform) ? raw.platform : config.defaultPlatform
 const mode = MODES.has(raw.mode) ? raw.mode : 'lobby'
 // Client cannot spoof environment into mixing STG with PROD unless server explicitly allows multi-env test ingestion.
 const env = config.allowClientEnv && ENV_RE.test(String(raw.env ?? ''))
  ? String(raw.env)
  : config.env
 const build = BUILD_RE.test(String(raw.build ?? '')) ? String(raw.build) : config.build
 const props = sanitizeProps(event_type, raw.props)

 return {
  ok: true,
  event: {
   event_id,
   event_type,
   ts: Math.round(ts),
   received_at: serverNow,
   anon_id,
   session_id,
   match_id,
   platform,
   mode,
   env,
   build,
   source,
   props,
  },
 }
}

// ---------------------------------------------------------------------------
// Pluggable Storage Backends (Memory, Local NDJSON for non-Render, Supabase REST, Neon HTTPS SQL)
// ---------------------------------------------------------------------------

export class MemoryAnalyticsStore {
 constructor({maxEvents = 150_000, modeLabel = 'memory_ephemeral'} = {}) {
  this.maxEvents = maxEvents
  this.mode = modeLabel
  this.durable = false
  this.seenIds = new Set()
  this.events = []
 }
 async appendBatch(validEvents) {
  let inserted = 0, duplicates = 0
  for (const ev of validEvents) {
   if (this.seenIds.has(ev.event_id)) { duplicates++; continue }
   this.seenIds.add(ev.event_id)
   this.events.push(ev)
   inserted++
  }
  if (this.events.length > this.maxEvents) {
   const dropCount = this.events.length - this.maxEvents
   const dropped = this.events.splice(0, dropCount)
   for (const d of dropped) this.seenIds.delete(d.event_id)
  }
  return {inserted, duplicates}
 }
 async queryEvents({sinceTs = 0, untilTs = Infinity, env = null} = {}) {
  return this.events.filter(e =>
   e.ts >= sinceTs && e.ts <= untilTs && (!env || env === 'all' || e.env === env)
  )
 }
 status() {
  return {
   mode: this.mode,
   durable: this.durable,
   totalCachedEvents: this.events.length,
   note: this.mode === 'render_ephemeral_blocked_memory_only'
    ? 'Đang chạy trên Render chưa gắn DB bền vững: KHÔNG ghi ổ tạm Render (tránh mất dữ liệu ngầm). Cấu hình ANALYTICS_SUPABASE_URL hoặc ANALYTICS_NEON_HTTP_URL để lưu bền vững.'
    : 'Lưu trong bộ nhớ RAM của tiến trình (phù hợp dev/smoke test).',
  }
 }
}

export class NdjsonFileStore extends MemoryAnalyticsStore {
 constructor({filePath, maxEvents = 150_000}) {
  super({maxEvents, modeLabel: 'ndjson_persistent_file'})
  this.filePath = resolve(filePath)
  this.durable = true
  mkdirSync(dirname(this.filePath), {recursive: true})
  if (existsSync(this.filePath)) {
   const lines = readFileSync(this.filePath, 'utf8').split('\n')
   for (const line of lines) {
    if (!line.trim()) continue
    try {
     const ev = JSON.parse(line)
     if (ev?.event_id && !this.seenIds.has(ev.event_id)) {
      this.seenIds.add(ev.event_id)
      this.events.push(ev)
     }
    } catch {}
   }
  }
 }
 async appendBatch(validEvents) {
  const fresh = []
  let duplicates = 0
  for (const ev of validEvents) {
   if (this.seenIds.has(ev.event_id)) { duplicates++; continue }
   this.seenIds.add(ev.event_id)
   this.events.push(ev)
   fresh.push(ev)
  }
  if (fresh.length) {
   appendFileSync(this.filePath, fresh.map(e => JSON.stringify(e)).join('\n') + '\n', 'utf8')
  }
  return {inserted: fresh.length, duplicates}
 }
 status() {
  return {
   mode: this.mode,
   durable: true,
   totalCachedEvents: this.events.length,
   note: 'Lưu file NDJSON bền vững (local / persistent disk đã mount).',
  }
 }
}

// Zero-dependency Supabase PostgREST durable adapter ($0 Free Tier Postgres over HTTPS)
export class SupabasePostgrestStore {
 constructor({url, apiKey, table = 'sl_analytics_events', fetcher = globalThis.fetch}) {
  this.baseUrl = url.replace(/\/+$/, '') + '/rest/v1/' + table
  this.apiKey = apiKey
  this.fetcher = fetcher
  this.mode = 'supabase_postgrest_postgres'
  this.durable = true
 }
 headers(extra = {}) {
  return {
   apikey: this.apiKey,
   Authorization: 'Bearer ' + this.apiKey,
   'Content-Type': 'application/json',
   ...extra,
  }
 }
 async appendBatch(validEvents) {
  if (!validEvents.length) return {inserted: 0, duplicates: 0}
  const res = await this.fetcher(this.baseUrl + '?on_conflict=event_id', {
   method: 'POST',
   headers: this.headers({Prefer: 'resolution=ignore-duplicates,return=minimal'}),
   body: JSON.stringify(validEvents),
   signal: AbortSignal.timeout(8_000),
  })
  if (!res.ok) throw new Error('Supabase insert failed: HTTP ' + res.status)
  return {inserted: validEvents.length, duplicates: 0}
 }
 async queryEvents({sinceTs = 0, untilTs = Date.now(), env = null} = {}) {
  const params = new URLSearchParams()
  params.set('select', '*')
  params.append('ts', 'gte.' + Math.floor(sinceTs))
  params.append('ts', 'lte.' + Math.ceil(untilTs))
  if (env && env !== 'all') params.set('env', 'eq.' + env)
  params.set('order', 'ts.asc')
  params.set('limit', '100000')
  const res = await this.fetcher(this.baseUrl + '?' + params.toString(), {
   method: 'GET',
   headers: this.headers(),
   signal: AbortSignal.timeout(12_000),
  })
  if (!res.ok) throw new Error('Supabase query failed: HTTP ' + res.status)
  return await res.json()
 }
 status() {
  return {
   mode: this.mode,
   durable: true,
   note: 'Kết nối kho Postgres bền vững qua Supabase PostgREST HTTPS.',
  }
 }
}

// Zero-dependency Neon Serverless Postgres HTTPS SQL adapter ($0 Free Tier Postgres over HTTPS)
export class NeonHttpSqlStore {
 constructor({httpUrl, connectionString, fetcher = globalThis.fetch}) {
  this.httpUrl = httpUrl
  this.connectionString = connectionString
  this.fetcher = fetcher
  this.mode = 'neon_http_postgres'
  this.durable = true
  this.initialized = false
 }
 async sql(query, params = []) {
  const res = await this.fetcher(this.httpUrl, {
   method: 'POST',
   headers: {
    'Content-Type': 'application/json',
    'Neon-Connection-String': this.connectionString,
   },
   body: JSON.stringify({query, params}),
   signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error('Neon HTTP SQL failed: HTTP ' + res.status)
  return await res.json()
 }
 async ensureSchema() {
  if (this.initialized) return
  await this.sql(
   `CREATE TABLE IF NOT EXISTS sl_analytics_events (
     event_id TEXT PRIMARY KEY,
     event_type TEXT NOT NULL,
     ts BIGINT NOT NULL,
     received_at BIGINT NOT NULL,
     anon_id TEXT NOT NULL,
     session_id TEXT,
     match_id TEXT,
     platform TEXT NOT NULL,
     mode TEXT NOT NULL,
     env TEXT NOT NULL,
     build TEXT NOT NULL,
     source TEXT NOT NULL,
     props JSONB NOT NULL DEFAULT '{}'::jsonb
    );`
  )
  await this.sql(`CREATE INDEX IF NOT EXISTS idx_sl_analytics_env_ts ON sl_analytics_events (env, ts);`)
  this.initialized = true
 }
 async appendBatch(validEvents) {
  if (!validEvents.length) return {inserted: 0, duplicates: 0}
  await this.ensureSchema()
  let inserted = 0
  for (const e of validEvents) {
   const r = await this.sql(
    `INSERT INTO sl_analytics_events
     (event_id,event_type,ts,received_at,anon_id,session_id,match_id,platform,mode,env,build,source,props)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb)
     ON CONFLICT (event_id) DO NOTHING`,
    [e.event_id, e.event_type, e.ts, e.received_at, e.anon_id, e.session_id, e.match_id, e.platform, e.mode, e.env, e.build, e.source, JSON.stringify(e.props)]
   )
   inserted += Number(r?.rowCount ?? 0)
  }
  return {inserted, duplicates: validEvents.length - inserted}
 }
 async queryEvents({sinceTs = 0, untilTs = Date.now(), env = null} = {}) {
  await this.ensureSchema()
  const hasEnv = env && env !== 'all'
  const r = await this.sql(
   hasEnv
    ? `SELECT event_id,event_type,ts,received_at,anon_id,session_id,match_id,platform,mode,env,build,source,props
       FROM sl_analytics_events WHERE env = $1 AND ts >= $2 AND ts <= $3 ORDER BY ts ASC LIMIT 100000`
    : `SELECT event_id,event_type,ts,received_at,anon_id,session_id,match_id,platform,mode,env,build,source,props
       FROM sl_analytics_events WHERE ts >= $1 AND ts <= $2 ORDER BY ts ASC LIMIT 100000`,
   hasEnv ? [env, Math.floor(sinceTs), Math.ceil(untilTs)] : [Math.floor(sinceTs), Math.ceil(untilTs)]
  )
  return (r?.rows ?? []).map(row => ({
   ...row,
   ts: Number(row.ts),
   received_at: Number(row.received_at),
   props: typeof row.props === 'string' ? JSON.parse(row.props) : (row.props || {}),
  }))
 }
 status() {
  return {
   mode: this.mode,
   durable: true,
   note: 'Kết nối kho Postgres bền vững qua Neon Serverless HTTPS SQL.',
  }
 }
}

export function createAnalyticsStore(options = {}) {
 if (options.store) return options.store
 const supaUrl = options.supabaseUrl ?? process.env.ANALYTICS_SUPABASE_URL
 const supaKey = options.supabaseKey ?? process.env.ANALYTICS_SUPABASE_KEY
 if (supaUrl && supaKey) {
  return new SupabasePostgrestStore({url: supaUrl, apiKey: supaKey, fetcher: options.fetcher})
 }
 const neonHttp = options.neonHttpUrl ?? process.env.ANALYTICS_NEON_HTTP_URL
 const neonConn = options.databaseUrl ?? process.env.ANALYTICS_DATABASE_URL
 if (neonHttp && neonConn) {
  return new NeonHttpSqlStore({httpUrl: neonHttp, connectionString: neonConn, fetcher: options.fetcher})
 }
 const isRender = String(options.isRender ?? process.env.RENDER ?? '').toLowerCase() === 'true'
 const persistentMounted = String(options.persistentMounted ?? process.env.ANALYTICS_PERSISTENT_DISK_MOUNTED ?? '').toLowerCase() === 'true'
 const filePath = options.filePath ?? process.env.ANALYTICS_FILE_PATH
 // Hard guard: NEVER write long-term analytics onto Render's ephemeral container filesystem.
 if (filePath && (!isRender || persistentMounted)) {
  return new NdjsonFileStore({filePath, maxEvents: options.maxMemoryEvents})
 }
 return new MemoryAnalyticsStore({
  maxEvents: options.maxMemoryEvents,
  modeLabel: isRender ? 'render_ephemeral_blocked_memory_only' : 'memory_ephemeral',
 })
}

// ---------------------------------------------------------------------------
// Timezone Helpers (Asia/Ho_Chi_Minh = UTC+7)
// ---------------------------------------------------------------------------

export function formatHcmcDateTime(ts) {
 const d = new Date(ts + HCMC_OFFSET_MS)
 const pad = n => String(n).padStart(2, '0')
 return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

export function formatHcmcDate(ts) {
 return formatHcmcDateTime(ts).slice(0, 10)
}

export function formatHcmcTime(ts) {
 return formatHcmcDateTime(ts).slice(11, 16)
}

export function resolveWindowBounds(range, nowMs = Date.now(), customFrom = null, customTo = null) {
 const shifted = new Date(nowMs + HCMC_OFFSET_MS)
 const startOfTodayHcmcUtc = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - HCMC_OFFSET_MS
 if (range === 'custom' && Number.isFinite(customFrom) && Number.isFinite(customTo) && customTo > customFrom) {
  return {range: 'custom', sinceTs: Math.round(customFrom), untilTs: Math.round(customTo)}
 }
 if (range === '1h') return {range: '1h', sinceTs: nowMs - 3600_000, untilTs: nowMs}
 if (range === '24h') return {range: '24h', sinceTs: nowMs - 86_400_000, untilTs: nowMs}
 if (range === 'yesterday') {
  return {range: 'yesterday', sinceTs: startOfTodayHcmcUtc - 86_400_000, untilTs: startOfTodayHcmcUtc - 1}
 }
 const daysBack = range === '30d' ? 29 : range === '7d' ? 6 : 0
 return {
  range: ['today', '7d', '30d'].includes(range) ? range : 'today',
  sinceTs: startOfTodayHcmcUtc - daysBack * 86_400_000,
  untilTs: nowMs,
 }
}

function percentile(sortedNums, p) {
 if (!sortedNums.length) return null
 const idx = Math.min(sortedNums.length - 1, Math.max(0, Math.ceil((p / 100) * sortedNums.length) - 1))
 return sortedNums[idx]
}

function average(nums) {
 if (!nums.length) return null
 return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length)
}

// ---------------------------------------------------------------------------
// Core Dashboard V1 Aggregation Engine
// ---------------------------------------------------------------------------

export function computeDashboardSummary(allEvents, filters = {}, config = defaultAnalyticsConfig(), nowMs = Date.now(), _skipComparison = false) {
 const customFrom = Number(filters.fromTs)
 const customTo = Number(filters.toTs)
 const rangeInfo = resolveWindowBounds(
  filters.range || 'today',
  nowMs,
  Number.isFinite(customFrom) ? customFrom : null,
  Number.isFinite(customTo) ? customTo : null
 )
 const targetEnv = filters.env || config.env
 const targetBuild = filters.build || 'all'
 const targetPlatform = ['pc', 'mobile'].includes(filters.platform) ? filters.platform : 'all'
 const targetMode = ['online', 'ai', 'training'].includes(filters.mode) ? filters.mode : 'all'

 const availableEnvs = new Set([config.env])
 const availableBuilds = new Set([config.build])
 for (const ev of allEvents) {
  if (ev.env) availableEnvs.add(ev.env)
  if (ev.build) availableBuilds.add(ev.build)
 }

 // Strict environment & build isolation (never mix STG with PROD)
 const scoped = allEvents
  .filter(e =>
   e.ts >= rangeInfo.sinceTs &&
   e.ts <= rangeInfo.untilTs &&
   e.env === targetEnv &&
   (targetBuild === 'all' || e.build === targetBuild)
  )
  .sort((a, b) => a.ts - b.ts)

 // Map anon_id -> platform so server-emitted online match events inherit participant platforms
 const anonPlatform = new Map()
 const sessionPlatform = new Map()
 for (const e of scoped) {
  if (e.source === 'client' && e.anon_id) anonPlatform.set(e.anon_id, e.platform)
  if (e.source === 'client' && e.session_id) sessionPlatform.set(e.session_id, e.platform)
 }

 const matchesPlatform = e => {
  if (targetPlatform === 'all') return true
  if (e.source === 'client') return e.platform === targetPlatform
  const parts = e.props?.participants || []
  if (parts.length) return parts.some(id => (anonPlatform.get(id) || e.platform) === targetPlatform)
  return e.platform === targetPlatform
 }

 const filtered = scoped.filter(matchesPlatform)

 // 1. Reconstruct Matches (Online server-authoritative by match_id; Bot/Training from client)
 const matches = new Map()
 const sessionPlayedModes = new Map() // session_id -> Set<mode>
 const anonPlayedOnlineServed = new Set()
 const anonEndedOnline = new Set()
 const anonEndedAi = new Set()

 function markSessionPlayed(sid, mode) {
  if (!sid) return
  if (!sessionPlayedModes.has(sid)) sessionPlayedModes.set(sid, new Set())
  sessionPlayedModes.get(sid).add(mode)
 }

 for (const e of filtered) {
  if (!['match_start', 'first_valid_serve', 'match_activity', 'match_end'].includes(e.event_type)) continue
  if (!e.match_id) continue
  let m = matches.get(e.match_id)
  if (!m) {
   m = {
    match_id: e.match_id,
    mode: e.mode,
    submode: e.props?.submode || 'match',
    start_ts: null,
    first_serve_ts: null,
    last_activity_ts: e.ts,
    end_ts: null,
    effective_end_ts: null,
    end_reason: null,
    duration_estimated: false,
    has_server_source: false,
    participants: new Set(),
    sessions: new Set(),
    hero_id: null,
    opp_hero_id: null,
    picks: null,
    difficulty: null,
    venue: null,
    winner_slot: null,
    player_won: null,
    max_rally: null,
    is_rematch: false,
   }
   matches.set(e.match_id, m)
  }
  if ( MODES.has(e.mode) && e.mode !== 'lobby') m.mode = e.mode
  if (e.props?.submode) m.submode = e.props.submode
  if (Number.isInteger(e.props?.hero_id)) m.hero_id = e.props.hero_id
  if (Number.isInteger(e.props?.opp_hero_id)) m.opp_hero_id = e.props.opp_hero_id
  if (Array.isArray(e.props?.picks)) m.picks = e.props.picks
  if (e.props?.difficulty) m.difficulty = e.props.difficulty
  if (Number.isInteger(e.props?.venue)) m.venue = e.props.venue
  if (Number.isInteger(e.props?.winner_slot)) m.winner_slot = e.props.winner_slot
  if (typeof e.props?.player_won === 'boolean') m.player_won = e.props.player_won
  if (Number.isFinite(e.props?.max_rally)) m.max_rally = Math.max(m.max_rally ?? 0, e.props.max_rally)
  if (e.props?.is_rematch) m.is_rematch = true
  if (e.source === 'server') m.has_server_source = true
  if (e.anon_id && e.anon_id !== 'srv_system') m.participants.add(e.anon_id)
  if (e.session_id) m.sessions.add(e.session_id)
  for (const pid of e.props?.participants || []) m.participants.add(pid)
  for (const sid of e.props?.participant_sessions || []) m.sessions.add(sid)

  if (e.event_type === 'match_start') {
   if (m.start_ts === null || e.source === 'server') m.start_ts = m.start_ts === null ? e.ts : Math.min(m.start_ts, e.ts)
   m.last_activity_ts = Math.max(m.last_activity_ts, e.ts)
   if (m.mode === 'training') {
    for (const sid of m.sessions) markSessionPlayed(sid, 'training')
   }
  } else if (e.event_type === 'first_valid_serve') {
   // Prefer server timestamp for Online; otherwise earliest valid serve
   if (m.first_serve_ts === null || (m.mode === 'online' && e.source === 'server')) {
    m.first_serve_ts = e.ts
   }
   m.last_activity_ts = Math.max(m.last_activity_ts, e.ts)
   for (const sid of m.sessions) markSessionPlayed(sid, m.mode)
   if (m.mode === 'online') {
    for (const pid of m.participants) anonPlayedOnlineServed.add(pid)
   }
  } else if (e.event_type === 'match_activity') {
   m.last_activity_ts = Math.max(m.last_activity_ts, e.props?.last_activity_ts || e.ts)
  } else if (e.event_type === 'match_end') {
   // For Online matches, server match_end is authoritative over client fallback
   if (m.end_ts !== null && m.mode === 'online' && m.end_from_server && e.source !== 'server') continue
   m.end_from_server = e.source === 'server'
   m.end_ts = e.ts
   m.end_reason = e.props?.end_reason || 'completed'
   if (m.end_reason === 'disconnect_timeout') {
    const lastAct = e.props?.effective_end_ts || e.props?.last_activity_ts || m.last_activity_ts
    m.effective_end_ts = Math.max(m.first_serve_ts ?? m.start_ts ?? lastAct, lastAct)
    m.duration_estimated = true
   } else {
    m.effective_end_ts = e.props?.effective_end_ts || e.ts
    m.duration_estimated = !!e.props?.duration_estimated
   }
  }
 }

 // Also let heartbeats update last_activity_ts of open matches
 for (const e of filtered) {
  if (e.event_type === 'heartbeat' && e.match_id && matches.has(e.match_id)) {
   const m = matches.get(e.match_id)
   if (e.anon_id) m.participants.add(e.anon_id)
   if (e.session_id) m.sessions.add(e.session_id)
   if (m.end_ts === null) m.last_activity_ts = Math.max(m.last_activity_ts, e.ts)
  }
 }

 // Finalize match states (infer disconnect_timeout if abandoned without match_end past sessionTimeoutMs)
 const endedMatches = [] // Only Online + Bot (and Duo if present), NEVER Training!
 const inProgressMatches = []
 let trainingRunsCount = 0
 let botAbortedBeforeServe = 0
 let onlineAbortedBeforeServe = 0
 const modeTotals = {online: 0, ai: 0, training: 0}
 const modeByDay = new Map() // YYYY-MM-DD (GMT+7) -> {online, ai, training}

 function bumpModeDay(ts, modeKey) {
  const day = formatHcmcDate(ts)
  if (!modeByDay.has(day)) modeByDay.set(day, {date: day, online: 0, ai: 0, training: 0})
  modeByDay.get(day)[modeKey]++
 }

 for (const m of matches.values()) {
  if (m.first_serve_ts !== null) {
   for (const sid of m.sessions) markSessionPlayed(sid, m.mode)
   if (m.mode === 'online') for (const pid of m.participants) anonPlayedOnlineServed.add(pid)
  }
  if (m.mode === 'training') {
   // Training counted by run once started / served, NEVER mixed into match duration average
   if (m.first_serve_ts !== null || m.start_ts !== null) {
    trainingRunsCount++
    modeTotals.training++
    bumpModeDay(m.first_serve_ts ?? m.start_ts, 'training')
   }
   continue
  }

  // Online & Bot: must have first_valid_serve to count as an actual played match
  if (m.first_serve_ts === null) {
   if (m.mode === 'ai') botAbortedBeforeServe++
   if (m.mode === 'online') onlineAbortedBeforeServe++
   continue
  }

  if (m.mode === 'online' || m.mode === 'ai') {
   modeTotals[m.mode]++
   bumpModeDay(m.first_serve_ts, m.mode)
  }

  if (m.end_ts === null) {
   if (nowMs - m.last_activity_ts >= config.sessionTimeoutMs) {
    m.end_reason = 'disconnect_timeout'
    m.effective_end_ts = Math.max(m.first_serve_ts, m.last_activity_ts)
    m.end_ts = m.effective_end_ts
    m.duration_estimated = true
   } else {
    inProgressMatches.push(m)
    continue
   }
  }

  if (m.mode === 'online') {
   for (const pid of m.participants) anonEndedOnline.add(pid)
  }
  if (m.mode === 'ai') {
   for (const pid of m.participants) anonEndedAi.add(pid)
  }
  if (targetMode !== 'all' && m.mode !== targetMode) continue

  const durationMs = Math.max(0, m.effective_end_ts - m.first_serve_ts)
  endedMatches.push({...m, duration_ms: durationMs})
 }

 // 2. Reconstruct Player Sessions (Section A)
 const sessions = new Map()
 for (const e of filtered) {
  if (e.source !== 'client' || !e.session_id) continue
  let s = sessions.get(e.session_id)
  if (!s) {
   s = {
    session_id: e.session_id,
    anon_id: e.anon_id,
    platform: e.platform,
    first_ts: e.ts,
    last_seen_ts: e.ts,
    explicit_end_ts: null,
    close_reason: null,
    active_ms: 0,
    modes_selected: new Set(),
   }
   sessions.set(e.session_id, s)
  }
  s.first_ts = Math.min(s.first_ts, e.ts)
  if (e.event_type === 'session_end') {
   s.explicit_end_ts = e.ts
   s.close_reason = e.props?.close_reason || 'pagehide'
   s.last_seen_ts = Math.max(s.last_seen_ts, e.ts)
  } else {
   // If subsequent events arrive after a transient pagehide (e.g. refresh or reconnect), keep session alive!
   if (s.explicit_end_ts !== null && e.ts > s.explicit_end_ts) {
    s.explicit_end_ts = null
    s.close_reason = null
   }
   s.last_seen_ts = Math.max(s.last_seen_ts, e.ts)
  }
  if (Number.isFinite(e.props?.active_delta_ms) && e.props.active_delta_ms > 0) {
   s.active_ms += e.props.active_delta_ms
  }
  if (e.mode && e.mode !== 'lobby') s.modes_selected.add(e.mode)
 }

 const qualifiedDurations = []
 let openSessionsCount = 0
 let closedSessionsCount = 0
 let bounceNoPlayClosedCount = 0
 let earlyExit60sCount = 0

 for (const s of sessions.values()) {
  const playedModes = sessionPlayedModes.get(s.session_id)
  const hasPlayed = !!playedModes && playedModes.size > 0
  const matchesModeFilter = targetMode === 'all' || (playedModes?.has(targetMode) || s.modes_selected.has(targetMode))
  if (!matchesModeFilter && targetMode !== 'all') continue

  const timedOut = nowMs - s.last_seen_ts >= config.sessionTimeoutMs
  const isClosed = s.explicit_end_ts !== null || timedOut
  const closeTs = s.explicit_end_ts ?? s.last_seen_ts
  // Cap active_ms by physical wall-clock elapsed time + 1s rounding tolerance
  const wallMs = Math.max(0, closeTs - s.first_ts)
  const activeMs = Math.min(s.active_ms, wallMs + 1000)

  if (!isClosed) {
   openSessionsCount++
   continue
  }
  closedSessionsCount++
  if (wallMs <= 60_000) earlyExit60sCount++

  if (hasPlayed && (targetMode === 'all' || playedModes.has(targetMode))) {
   qualifiedDurations.push(activeMs)
  } else {
   bounceNoPlayClosedCount++
  }
 }
 qualifiedDurations.sort((a, b) => a - b)

 // 3. True 1-Minute CCU & Multi-Tab Deduplication (Section A.2)
 // Always compute true 1-minute concurrency (deduplicated by anon_id); for >24h charts,
 // downsample display points by taking MAX 1-minute CCU per bucket so Peak CCU is never inflated!
 const windowSpanMs = Math.max(60_000, rangeInfo.untilTs - rangeInfo.sinceTs)
 const ccuBucketMs = windowSpanMs <= 24 * 3600_000 ? 60_000 : windowSpanMs <= 7 * 86_400_000 ? 15 * 60_000 : 3600_000
 const minuteBuckets = new Map() // 1-minute epochMs -> Map<anon_id, {inMatch: boolean}>
 const currentLiveMap = new Map() // anon_id -> {inMatch: boolean}
 const dauByDay = new Map() // YYYY-MM-DD (GMT+7) -> Set<anon_id>

 for (const e of filtered) {
  if (e.source !== 'client' || !e.anon_id) continue
  const dayKey = formatHcmcDate(e.ts)
  if (!dauByDay.has(dayKey)) dauByDay.set(dayKey, new Set())
  dauByDay.get(dayKey).add(e.anon_id)
  if (targetMode !== 'all' && e.mode !== targetMode && e.event_type === 'heartbeat' && e.props?.in_match) continue
  const isLiveness =
   (e.event_type === 'heartbeat' && e.props?.visible !== false && e.props?.idle !== true) ||
   ['web_open', 'game_ready', 'mode_select', 'room_enter_success', 'match_start', 'first_valid_serve'].includes(e.event_type)
  if (!isLiveness) continue

  const inMatch = !!(e.props?.in_match || ['first_valid_serve'].includes(e.event_type))
  const minuteTs = Math.floor(e.ts / 60_000) * 60_000
  let b = minuteBuckets.get(minuteTs)
  if (!b) { b = new Map(); minuteBuckets.set(minuteTs, b) }
  const prev = b.get(e.anon_id)
  b.set(e.anon_id, {inMatch: !!(prev?.inMatch || inMatch)})

  if (nowMs - e.ts <= config.heartbeatTtlMs) {
   const cur = currentLiveMap.get(e.anon_id)
   currentLiveMap.set(e.anon_id, {inMatch: !!(cur?.inMatch || inMatch)})
  }
 }

 const sortedMinutes = [...minuteBuckets.keys()].sort((a, b) => a - b)
 let peakInGame = {value: 0, ts: null, label: null}
 let peakInMatch = {value: 0, ts: null, label: null}
 const displayBuckets = new Map()
 for (const mTs of sortedMinutes) {
  const map = minuteBuckets.get(mTs)
  const inGame = map.size
  let inMatch = 0
  for (const v of map.values()) if (v.inMatch) inMatch++
  const label = formatHcmcDateTime(mTs)
  if (inGame > peakInGame.value) peakInGame = {value: inGame, ts: mTs, label}
  if (inMatch > peakInMatch.value) peakInMatch = {value: inMatch, ts: mTs, label}
  const dTs = Math.floor(mTs / ccuBucketMs) * ccuBucketMs
  const existing = displayBuckets.get(dTs)
  if (!existing) {
   const dLabel = formatHcmcDateTime(dTs)
   displayBuckets.set(dTs, {
    ts: dTs,
    label: dLabel,
    timeLabel: ccuBucketMs >= 3600_000 ? dLabel.slice(5, 16) : formatHcmcTime(dTs),
    activeInGame: inGame,
    activeInMatch: inMatch,
   })
  } else {
   existing.activeInGame = Math.max(existing.activeInGame, inGame)
   existing.activeInMatch = Math.max(existing.activeInMatch, inMatch)
  }
 }
 const ccuSeries = [...displayBuckets.values()].sort((a, b) => a.ts - b.ts)

 let currentInMatch = 0
 for (const v of currentLiveMap.values()) if (v.inMatch) currentInMatch++

 // 4. Match Duration Breakdown (Section B.1)
 const byReason = {
  completed: [],
  quit_active: [],
  disconnect_timeout: [],
 }
 let estimatedMatchCount = 0
 for (const m of endedMatches) {
  const r = END_REASONS.has(m.end_reason) ? m.end_reason : 'completed'
  byReason[r].push(m.duration_ms)
  if (m.duration_estimated) estimatedMatchCount++
 }
 const allMatchDurations = endedMatches.map(m => m.duration_ms).sort((a, b) => a - b)

 // 5. Bottlenecks & Funnels (Section C)
 const stepSets = {
  web_open: new Set(),
  game_ready: new Set(),
  mode_online: new Set(),
  room_enter: new Set(),
  serve_online: new Set(anonPlayedOnlineServed),
  end_online: new Set(anonEndedOnline),
  mode_ai: new Set(),
  serve_ai: new Set(),
  end_ai: new Set(anonEndedAi),
  mode_training: new Set(),
  serve_training: new Set(),
  end_training: new Set(),
 }

 const loadTimes = []
 const roomJoinWaitTimes = []
 const roomLobbyWaitTimes = []
 const roomErrors = new Map()
 let onlineReconnectCount = 0

 for (const e of filtered) {
  const aid = e.anon_id
  if (e.source === 'client' && aid) {
   if (e.event_type === 'web_open') stepSets.web_open.add(aid)
   if (e.event_type === 'game_ready') {
    stepSets.game_ready.add(aid)
    if (Number.isFinite(e.props?.load_ms)) loadTimes.push(e.props.load_ms)
   }
   if (e.event_type === 'mode_select') {
    if (e.mode === 'online') stepSets.mode_online.add(aid)
    if (e.mode === 'ai') stepSets.mode_ai.add(aid)
    if (e.mode === 'training') stepSets.mode_training.add(aid)
   }
   if (e.event_type === 'room_enter_success') {
    stepSets.room_enter.add(aid)
    if (Number.isFinite(e.props?.room_wait_ms)) roomJoinWaitTimes.push(e.props.room_wait_ms)
   }
   if (e.event_type === 'first_valid_serve') {
    if (e.mode === 'online') stepSets.serve_online.add(aid)
    if (e.mode === 'ai') stepSets.serve_ai.add(aid)
    if (e.mode === 'training') stepSets.serve_training.add(aid)
   }
   if (e.event_type === 'match_end') {
    if (e.mode === 'online') stepSets.end_online.add(aid)
    if (e.mode === 'ai') stepSets.end_ai.add(aid)
    if (e.mode === 'training') stepSets.end_training.add(aid)
   }
  }
  if (e.event_type === 'room_enter_success' && e.source === 'server') {
   for (const pid of e.props?.participants || []) stepSets.room_enter.add(pid)
  }
  if (e.event_type === 'match_start' && Number.isFinite(e.props?.lobby_wait_ms)) {
   roomLobbyWaitTimes.push(e.props.lobby_wait_ms)
  }
  if (e.event_type === 'room_enter_error') {
   const code = e.props?.error_code || 'unknown_recorded'
   roomErrors.set(code, (roomErrors.get(code) || 0) + 1)
  }
  if (e.event_type === 'room_reconnect') onlineReconnectCount++
 }

 // Sequential cohort intersection so funnel step k is strictly a subset of step k-1
 function buildFunnel(stepsDef) {
  let cohort = null
  const out = []
  let prevCount = 0
  let topCount = 0
  for (let i = 0; i < stepsDef.length; i++) {
   const {id, label, set} = stepsDef[i]
   if (i === 0) {
    cohort = new Set(set)
    topCount = cohort.size
   } else {
    const nextCohort = new Set()
    for (const idVal of cohort) if (set.has(idVal)) nextCohort.add(idVal)
    cohort = nextCohort
   }
   const count = cohort.size
   const passRatePct = i === 0 ? (count > 0 ? 100 : 0) : (prevCount > 0 ? +((count / prevCount) * 100).toFixed(1) : 0)
   const dropCount = i === 0 ? 0 : Math.max(0, prevCount - count)
   const dropRatePct = i === 0 ? 0 : (prevCount > 0 ? +((dropCount / prevCount) * 100).toFixed(1) : 0)
   const overallPct = topCount > 0 ? +((count / topCount) * 100).toFixed(1) : 0
   out.push({step: i + 1, id, label, users: count, passRatePct, dropCount, dropRatePct, overallPct})
   prevCount = count
  }
  return out
 }

 const funnels = {
  online: buildFunnel([
   {id: 'web_open', label: '1. Mở web', set: stepSets.web_open},
   {id: 'game_ready', label: '2. Game sẵn sàng', set: stepSets.game_ready},
   {id: 'mode_online', label: '3. Chọn Online', set: stepSets.mode_online},
   {id: 'room_enter', label: '4. Vào phòng thành công', set: stepSets.room_enter},
   {id: 'first_serve', label: '5. Giao cầu đầu tiên', set: stepSets.serve_online},
   {id: 'match_end', label: '6. Kết thúc trận', set: stepSets.end_online},
  ]),
  ai: buildFunnel([
   {id: 'web_open', label: '1. Mở web', set: stepSets.web_open},
   {id: 'game_ready', label: '2. Game sẵn sàng', set: stepSets.game_ready},
   {id: 'mode_ai', label: '3. Chọn Đấu Bot', set: stepSets.mode_ai},
   {id: 'first_serve', label: '4. Giao cầu đầu tiên', set: stepSets.serve_ai},
   {id: 'match_end', label: '5. Kết thúc trận', set: stepSets.end_ai},
  ]),
  training: buildFunnel([
   {id: 'web_open', label: '1. Mở web', set: stepSets.web_open},
   {id: 'game_ready', label: '2. Game sẵn sàng', set: stepSets.game_ready},
   {id: 'mode_training', label: '3. Chọn Luyện tập', set: stepSets.mode_training},
   {id: 'first_serve', label: '4. Bắt đầu lượt tập', set: stepSets.serve_training},
   {id: 'match_end', label: '5. Kết thúc lượt tập', set: stepSets.end_training},
  ]),
 }

 loadTimes.sort((a, b) => a - b)
 roomJoinWaitTimes.sort((a, b) => a - b)
 roomLobbyWaitTimes.sort((a, b) => a - b)

 const totalRoomErrors = [...roomErrors.values()].reduce((a, b) => a + b, 0)
 const errorLabels = {
  room_not_found: 'Không tìm thấy mã phòng',
  room_full: 'Phòng đã đầy (2/2)',
  already_in_room: 'Đang ở trong phòng khác',
  session_expired: 'Phiên kết nối lại đã hết hạn (>15s)',
  pool_exhausted: 'Hết kho mã phòng',
  ws_connect_failed: 'Lỗi kết nối WebSocket tới server',
  invalid_code: 'Mã phòng không hợp lệ',
  unknown_recorded: 'Lỗi khác (đã ghi nhận từ server)',
 }
 const roomErrorsByReason = [...roomErrors.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([code, count]) => ({
   code,
   label: errorLabels[code] || code,
   count,
   pct: totalRoomErrors > 0 ? +((count / totalRoomErrors) * 100).toFixed(1) : 0,
  }))

 const disconnectMatchesCount = byReason.disconnect_timeout.length
 const disconnectRatePct = endedMatches.length > 0
  ? +((disconnectMatchesCount / endedMatches.length) * 100).toFixed(1)
  : null

 const earlyExit60sRatePct = closedSessionsCount > 0
  ? +((earlyExit60sCount / closedSessionsCount) * 100).toFixed(1)
  : null

 // 6. V1.1 & V1.2: Retention (New vs Returning, Rematch, Daily DAU), GD Balance (Heroes & Bot Difficulty), Tech Health & Tutorial Funnel
 const activeBrowserSet = new Set(filtered.filter(e => e.source === 'client').map(e => e.anon_id))
 const priorBrowserSet = new Set()
 for (const ev of allEvents) {
  if (ev.source === 'client' && ev.env === targetEnv && ev.ts < rangeInfo.sinceTs && ev.anon_id) {
   priorBrowserSet.add(ev.anon_id)
  }
 }
 let newBrowsers = 0, returningBrowsers = 0
 for (const aid of activeBrowserSet) {
  if (priorBrowserSet.has(aid)) returningBrowsers++
  else newBrowsers++
 }
 const returningRatePct = activeBrowserSet.size > 0
  ? +((returningBrowsers / activeBrowserSet.size) * 100).toFixed(1)
  : null

 const heroStats = HERO_NAMES.map((name, id) => ({id, name, picks: 0, wins: 0, losses: 0, pickRatePct: 0, winRatePct: null}))
 const botDiffStats = {
  easy: {key: 'easy', label: 'Dễ', matches: 0, playerWins: 0, botWins: 0, durations: [], rallies: []},
  normal: {key: 'normal', label: 'Thường', matches: 0, playerWins: 0, botWins: 0, durations: [], rallies: []},
  hard: {key: 'hard', label: 'Khó', matches: 0, playerWins: 0, botWins: 0, durations: [], rallies: []},
 }
 const allRallies = []
 let rematchMatchesCount = 0
 let rematchClicksCount = 0
 let gameReadyCount = 0
 let softwareRendererCount = 0
 const rttSamples = []
 const tutorialStepSets = Array.from({length: 8}, () => new Set()) // 0..6 = Bài 1..7, 7 = Tốt nghiệp

 for (const e of filtered) {
  if (e.event_type === 'rematch_click') rematchClicksCount++
  if (e.event_type === 'game_ready') {
   gameReadyCount++
   if (e.props?.software_renderer === true) softwareRendererCount++
  }
  if (Number.isFinite(e.props?.rtt_ms)) rttSamples.push(e.props.rtt_ms)
  if (e.event_type === 'tutorial_step' && e.anon_id && Number.isInteger(e.props?.lesson)) {
   const idx = e.props.step_status === 'graduate' ? 7 : Math.min(7, Math.max(0, e.props.lesson))
   tutorialStepSets[idx].add(e.anon_id)
  }
 }

 let totalHeroPicks = 0
 for (const m of endedMatches) {
  if (m.is_rematch) rematchMatchesCount++
  if (Number.isFinite(m.max_rally) && m.max_rally > 0) allRallies.push(m.max_rally)
  if (m.mode === 'online' && Array.isArray(m.picks)) {
   for (let slot = 0; slot < 2; slot++) {
    const hid = m.picks[slot]
    if (heroStats[hid]) {
     heroStats[hid].picks++
     totalHeroPicks++
     if (m.end_reason === 'completed' && Number.isInteger(m.winner_slot)) {
      if (m.winner_slot === slot) heroStats[hid].wins++
      else heroStats[hid].losses++
     }
    }
   }
  } else if (m.mode === 'ai') {
   if (Number.isInteger(m.hero_id) && heroStats[m.hero_id]) {
    heroStats[m.hero_id].picks++
    totalHeroPicks++
    if (m.end_reason === 'completed' && typeof m.player_won === 'boolean') {
     if (m.player_won) heroStats[m.hero_id].wins++
     else heroStats[m.hero_id].losses++
    }
   }
   const diffKey = botDiffStats[m.difficulty] ? m.difficulty : 'normal'
   const bd = botDiffStats[diffKey]
   bd.matches++
   bd.durations.push(m.duration_ms)
   if (Number.isFinite(m.max_rally)) bd.rallies.push(m.max_rally)
   if (m.end_reason === 'completed' && typeof m.player_won === 'boolean') {
    if (m.player_won) bd.playerWins++
    else bd.botWins++
   }
  }
 }

 for (const h of heroStats) {
  h.pickRatePct = totalHeroPicks > 0 ? +((h.picks / totalHeroPicks) * 100).toFixed(1) : 0
  const decided = h.wins + h.losses
  h.winRatePct = decided > 0 ? +((h.wins / decided) * 100).toFixed(1) : null
 }

 const botBalance = Object.values(botDiffStats).map(b => {
  const decided = b.playerWins + b.botWins
  return {
   key: b.key,
   label: b.label,
   matches: b.matches,
   playerWins: b.playerWins,
   botWins: b.botWins,
   playerWinRatePct: decided > 0 ? +((b.playerWins / decided) * 100).toFixed(1) : null,
   avgDurationMs: average(b.durations),
   avgMaxRally: b.rallies.length ? +(b.rallies.reduce((a, c) => a + c, 0) / b.rallies.length).toFixed(1) : null,
  }
 })

 rttSamples.sort((a, b) => a - b)
 const dailyKeys = new Set([...dauByDay.keys(), ...modeByDay.keys()])
 const dailySeries = [...dailyKeys].sort().map(date => {
  const md = modeByDay.get(date) || {online: 0, ai: 0, training: 0}
  return {
   date,
   dau: dauByDay.get(date)?.size || 0,
   online: md.online,
   ai: md.ai,
   training: md.training,
  }
 })

 const tutorialLabels = ['Bài 1: Di chuyển', 'Bài 2: Giao cầu', 'Bài 3: Bỏ nhỏ', 'Bài 4: Phông sâu', 'Bài 5: Đập cầu', 'Bài 6: Lướt cứu cầu', 'Bài 7: Tuyệt kỹ', 'Tốt nghiệp']
 const tutorialFunnel = buildFunnel(tutorialLabels.map((label, idx) => ({
  id: 'tut_' + idx,
  label,
  set: tutorialStepSets[idx],
 })))

 const totalPlayedMatches = (targetMode === 'all' || targetMode === 'online' ? modeTotals.online : 0) +
  (targetMode === 'all' || targetMode === 'ai' ? modeTotals.ai : 0)
 const avgMatchesPerSession = qualifiedDurations.length > 0
  ? +(totalPlayedMatches / qualifiedDurations.length).toFixed(2)
  : null
 const completedMatchesCount = byReason.completed.length
 const rematchRatePct = completedMatchesCount > 0
  ? +((Math.max(rematchMatchesCount, rematchClicksCount) / completedMatchesCount) * 100).toFixed(1)
  : null

 // Period-over-period comparison against the immediately preceding equal-length window
 let comparison = null
 if (!_skipComparison) {
  const prevUntil = rangeInfo.sinceTs - 1
  const prevSince = prevUntil - windowSpanMs
  const prev = computeDashboardSummary(
   allEvents,
   {...filters, range: 'custom', fromTs: prevSince, toTs: prevUntil},
   config,
   prevUntil,
   true
  )
  const pctDelta = (cur, old) => (cur === null || old === null || old === 0) ? null : +(((cur - old) / old) * 100).toFixed(1)
  comparison = {
   prevSinceHcmc: formatHcmcDateTime(prevSince),
   prevUntilHcmc: formatHcmcDateTime(prevUntil),
   uniqueBrowsersDeltaPct: pctDelta(activeBrowserSet.size, prev.players.uniqueBrowsers),
   avgSessionDurationDeltaPct: pctDelta(average(qualifiedDurations), prev.players.avgSessionDurationMs),
   peakCcuInGameDeltaPct: pctDelta(peakInGame.value, prev.players.peakCcu.inGame.value),
   endedMatchesDeltaPct: pctDelta(endedMatches.length, prev.matches.endedMatchesCount),
   avgMatchDurationDeltaPct: pctDelta(average(allMatchDurations), prev.matches.avgMatchDurationMs),
  }
 }

 return {
  generatedAt: nowMs,
  generatedAtHcmc: formatHcmcDateTime(nowMs) + ' (GMT+7)',
  timezone: 'Asia/Ho_Chi_Minh',
  hasData: filtered.length > 0,
  totalFilteredEvents: filtered.length,
  filters: {
   range: rangeInfo.range,
   sinceTs: rangeInfo.sinceTs,
   untilTs: rangeInfo.untilTs,
   sinceHcmc: formatHcmcDateTime(rangeInfo.sinceTs),
   untilHcmc: formatHcmcDateTime(rangeInfo.untilTs),
   env: targetEnv,
   build: targetBuild,
   platform: targetPlatform,
   mode: targetMode,
  },
  availableEnvs: [...availableEnvs].sort(),
  availableBuilds: [...availableBuilds].sort(),
  rules: {
   idleThresholdSec: Math.round(config.idleThresholdMs / 1000),
   sessionTimeoutSec: Math.round(config.sessionTimeoutMs / 1000),
   heartbeatIntervalSec: Math.round(config.heartbeatIntervalMs / 1000),
   heartbeatTtlSec: Math.round(config.heartbeatTtlMs / 1000),
   ccuDefinition: 'CCU ước tính theo trình duyệt ẩn danh (khử trùng lặp đa tab bằng anon_id; chưa có hệ thống tài khoản đăng nhập).',
   sessionCloseRule: 'Phiên đóng khi nhận session_end (không có heartbeat nối tiếp) HOẶC quá ngưỡng không có tín hiệu (sessionTimeoutSec). Chỉ tính trung bình trên phiên đã đóng và có ít nhất 1 trận/lượt tập thực tế.',
   matchDurationRule: 'Thời lượng trận = effective_end_ts − first_valid_serve_ts. Không tính chờ lobby, trận đang diễn ra hoặc chế độ Luyện tập. Mất kết nối lấy mốc hoạt động cuối (không cộng thời gian chờ timeout) và gắn nhãn ước tính.',
  },
  players: {
   uniqueBrowsers: new Set(filtered.filter(e => e.source === 'client').map(e => e.anon_id)).size,
   qualifiedClosedSessions: qualifiedDurations.length,
   openSessions: openSessionsCount,
   closedSessionsTotal: closedSessionsCount,
   bounceNoPlaySessions: bounceNoPlayClosedCount,
   avgSessionDurationMs: average(qualifiedDurations),
   medianSessionDurationMs: percentile(qualifiedDurations, 50),
   p95SessionDurationMs: percentile(qualifiedDurations, 95),
   currentCcu: {
    activeInGame: currentLiveMap.size,
    activeInMatch: currentInMatch,
   },
   peakCcu: {
    inGame: peakInGame,
    inMatch: peakInMatch,
   },
   ccuBucketSec: Math.round(ccuBucketMs / 1000),
   ccuSeries,
  },
  comparison,
  retention: {
   newBrowsers,
   returningBrowsers,
   returningRatePct,
   avgMatchesPerSession,
   rematchMatchesCount,
   rematchClicksCount,
   rematchRatePct,
   dailySeries,
  },
  balance: {
   heroes: heroStats,
   botDifficulty: botBalance,
  },
  tech: {
   gameReadySamples: gameReadyCount,
   softwareRendererCount,
   softwareRendererPct: gameReadyCount > 0 ? +((softwareRendererCount / gameReadyCount) * 100).toFixed(1) : null,
   onlineRttMs: {
    samples: rttSamples.length,
    avgMs: average(rttSamples),
    p50Ms: percentile(rttSamples, 50),
    p95Ms: percentile(rttSamples, 95),
   },
   avgMaxRally: allRallies.length ? +(allRallies.reduce((a, b) => a + b, 0) / allRallies.length).toFixed(1) : null,
   peakMaxRally: allRallies.length ? Math.max(...allRallies) : null,
  },
  tutorialFunnel,
  matches: {
   endedMatchesCount: endedMatches.length,
   inProgressMatchesCount: inProgressMatches.length,
   estimatedDurationMatchesCount: estimatedMatchCount,
   avgMatchDurationMs: average(allMatchDurations),
   medianMatchDurationMs: percentile(allMatchDurations, 50),
   byEndReason: {
    completed: {
     count: byReason.completed.length,
     avgDurationMs: average(byReason.completed),
     estimated: false,
    },
    quit_active: {
     count: byReason.quit_active.length,
     avgDurationMs: average(byReason.quit_active),
     estimated: false,
    },
    disconnect_timeout: {
     count: byReason.disconnect_timeout.length,
     avgDurationMs: average(byReason.disconnect_timeout),
     estimated: true,
    },
   },
   countsByMode: {
    online: targetMode === 'all' || targetMode === 'online' ? modeTotals.online : 0,
    ai: targetMode === 'all' || targetMode === 'ai' ? modeTotals.ai : 0,
    trainingRuns: targetMode === 'all' || targetMode === 'training' ? trainingRunsCount : 0,
   },
   abortedBeforeFirstServe: {
    online: onlineAbortedBeforeServe,
    ai: botAbortedBeforeServe,
   },
   seriesByDay: [...modeByDay.values()].sort((a, b) => a.date.localeCompare(b.date)),
  },
  bottlenecks: {
   activeFunnelKey: targetMode === 'ai' ? 'ai' : targetMode === 'training' ? 'training' : 'online',
   funnels,
   gameLoadMs: {
    samples: loadTimes.length,
    avgMs: average(loadTimes),
    p50Ms: percentile(loadTimes, 50),
    p95Ms: percentile(loadTimes, 95),
   },
   roomJoinWaitMs: {
    samples: roomJoinWaitTimes.length,
    avgMs: average(roomJoinWaitTimes),
    p50Ms: percentile(roomJoinWaitTimes, 50),
    p95Ms: percentile(roomJoinWaitTimes, 95),
   },
   roomLobbyToMatchWaitMs: {
    samples: roomLobbyWaitTimes.length,
    avgMs: average(roomLobbyWaitTimes),
    p50Ms: percentile(roomLobbyWaitTimes, 50),
    p95Ms: percentile(roomLobbyWaitTimes, 95),
   },
   roomErrorsTotal: totalRoomErrors,
   roomErrorsByReason,
   earlyExit60s: {
    count: earlyExit60sCount,
    closedSessions: closedSessionsCount,
    ratePct: earlyExit60sRatePct,
   },
   disconnects: {
    disconnectedMatches: disconnectMatchesCount,
    endedMatches: endedMatches.length,
    ratePct: disconnectRatePct,
    successfulReconnects: onlineReconnectCount,
   },
  },
 }
}
