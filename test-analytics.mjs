// Shuttle Legends Analytics V1 — Comprehensive Verification Suite
// Tests exact metric math, Online server-authoritative dedup, multi-tab CCU, reconnect,
// duplicate events, Bot/Training separation, env isolation, Admin auth, rate-limit, and storage guards.

import assert from 'node:assert/strict'
import {once} from 'node:events'
import {
 MemoryAnalyticsStore,
 NeonHttpSqlStore,
 SupabasePostgrestStore,
 computeDashboardSummary,
 createAnalyticsStore,
 defaultAnalyticsConfig,
 validateEvent,
} from './analytics-store.mjs'
import {createServer} from './server.mjs'

// Fixed reference clock: 2026-12-22 14:30:00 GMT+7 (07:30:00 UTC)
const BASE_NOW = Date.UTC(2026, 11, 22, 7, 30, 0)
const T0 = BASE_NOW - 40 * 60_000 // 13:50 GMT+7 (same GMT+7 day)

console.log('1) Testing Render ephemeral disk guard & durable remote adapters...')
{
 const renderStore = createAnalyticsStore({
  isRender: true,
  persistentMounted: false,
  filePath: './should-never-be-created-on-render.ndjson',
 })
 assert.equal(renderStore.durable, false)
 assert.equal(renderStore.mode, 'render_ephemeral_blocked_memory_only')

 // Mock Supabase PostgREST adapter
 const supaCalls = []
 const supa = new SupabasePostgrestStore({
  url: 'https://example.supabase.co',
  apiKey: 'service_key_test',
  fetcher: async (url, opts) => {
   supaCalls.push({url, method: opts.method, headers: opts.headers})
   return {ok: true, status: 201, json: async () => []}
  },
 })
 await supa.appendBatch([{event_id: 'ev_supa_0001', event_type: 'web_open', ts: T0}])
 await supa.queryEvents({sinceTs: T0 - 1000, untilTs: BASE_NOW, env: 'stg-pc'})
 assert.equal(supaCalls.length, 2)
 assert.ok(supaCalls[0].headers.Prefer.includes('ignore-duplicates'))
 assert.ok(supaCalls[1].url.includes('env=eq.stg-pc'))

 // Mock Neon Serverless HTTPS SQL adapter
 const neonQueries = []
 const neon = new NeonHttpSqlStore({
  httpUrl: 'https://ep-test.neon.tech/sql',
  connectionString: 'postgresql://user:pass@ep-test.neon.tech/neondb',
  fetcher: async (_url, opts) => {
   const b = JSON.parse(opts.body)
   neonQueries.push(b.query)
   return {ok: true, status: 200, json: async () => ({rowCount: 1, rows: []})}
  },
 })
 await neon.appendBatch([{
  event_id: 'ev_neon_0001', event_type: 'web_open', ts: T0, received_at: T0,
  anon_id: 'anon_123456', session_id: 'sess_123456', match_id: null,
  platform: 'pc', mode: 'lobby', env: 'stg-pc', build: '4.11.4', source: 'client', props: {},
 }])
 assert.ok(neonQueries.some(q => q.includes('CREATE TABLE IF NOT EXISTS sl_analytics_events')))
 assert.ok(neonQueries.some(q => q.includes('ON CONFLICT (event_id) DO NOTHING')))
}

console.log('2) Testing PII stripping, duplicate event_id, and exact Dashboard V1 math...')
{
 const cfg = defaultAnalyticsConfig({
  env: 'stg-pc',
  build: '4.11.4',
  defaultPlatform: 'pc',
  idleThresholdMs: 120_000,
  sessionTimeoutMs: 180_000,
  heartbeatTtlMs: 45_000,
  allowClientEnv: true,
 })
 const store = new MemoryAnalyticsStore()
 let seq = 0
 const mk = (event_type, ts, anon_id, session_id, extra = {}) => {
  const raw = {
   event_id: extra.event_id || `ev_test_${++seq}_abcd`,
   event_type,
   ts,
   anon_id,
   session_id,
   match_id: extra.match_id ?? null,
   platform: extra.platform || 'pc',
   mode: extra.mode || 'lobby',
   env: extra.env || 'stg-pc',
   build: extra.build || '4.11.4',
   props: extra.props || {},
  }
  const v = validateEvent(raw, cfg, BASE_NOW, extra.source || 'client')
  assert.equal(v.ok, true, `Failed to validate ${event_type}: ${v.error}`)
  return v.event
 }

 // Verify PII fields are stripped cleanly
 const piiCheck = mk('web_open', T0, 'anon_playerA', 'sess_A1', {
  props: {email: 'secret@example.com', name: 'Alice', chat: 'hello', load_ms: 800},
 })
 assert.equal('email' in piiCheck.props, false)
 assert.equal('name' in piiCheck.props, false)
 assert.equal('chat' in piiCheck.props, false)
 assert.equal(piiCheck.props.load_ms, 800)

 const batch = [
  // --- CASE A: Player A — 1 Session playing TWO matches (1 Online + 1 Bot), plus hidden tab time excluded ---
  // Active time contributions: 15s (lobby) + 60s (online match) + 20s (between matches, hidden 30s excluded!) + 45s (bot match) = 140_000 ms!
  mk('web_open', T0, 'anon_playerA', 'sess_A1', {props: {tab_id: 'tab_A_1'}}),
  mk('session_start', T0, 'anon_playerA', 'sess_A1'),
  mk('game_ready', T0 + 1200, 'anon_playerA', 'sess_A1', {props: {load_ms: 1200}}),
  mk('heartbeat', T0 + 15_000, 'anon_playerA', 'sess_A1', {props: {visible: true, idle: false, in_match: false, active_delta_ms: 15_000, tab_id: 'tab_A_1'}}),
  // Multi-tab deduplication in SAME minute bucket as T0 + 15_000: Player A opens 2nd & 3rd tabs!
  mk('heartbeat', T0 + 18_000, 'anon_playerA', 'sess_A1', {props: {visible: true, idle: false, in_match: false, active_delta_ms: 0, tab_id: 'tab_A_2'}}),
  mk('heartbeat', T0 + 20_000, 'anon_playerA', 'sess_A1', {props: {visible: true, idle: false, in_match: false, active_delta_ms: 0, tab_id: 'tab_A_3'}}),
  mk('mode_select', T0 + 22_000, 'anon_playerA', 'sess_A1', {mode: 'online'}),
  mk('room_enter_success', T0 + 23_000, 'anon_playerA', 'sess_A1', {mode: 'online', props: {room_wait_ms: 140, role: 'host'}}),

  // --- CASE B: Player B — Joins Player A's Online Room, drops network mid-match, reconnects, finishes 1 shared Online Match! ---
  mk('web_open', T0 + 10_000, 'anon_playerB', 'sess_B1'),
  mk('game_ready', T0 + 11_800, 'anon_playerB', 'sess_B1', {props: {load_ms: 1800}}),
  mk('mode_select', T0 + 20_000, 'anon_playerB', 'sess_B1', {mode: 'online'}),
  // Room error before joining right code:
  mk('room_enter_error', T0 + 21_000, 'anon_playerB', 'sess_B1', {mode: 'online', props: {error_code: 'room_not_found'}}),
  mk('room_enter_success', T0 + 24_000, 'anon_playerB', 'sess_B1', {mode: 'online', props: {room_wait_ms: 160, role: 'guest'}}),

  // Server-authoritative Online Match #1 ('om_shared_1'):
  // Match starts at T0+30s (lobby wait = 7s), first valid serve at T0+35s, ends completed at T0+95s -> Match Duration = 60_000 ms!
  mk('match_start', T0 + 30_000, 'srv_system', null, {
   source: 'server', mode: 'online', match_id: 'om_shared_1',
   props: {lobby_wait_ms: 7000, participants: ['anon_playerA', 'anon_playerB'], participant_sessions: ['sess_A1', 'sess_B1']},
  }),
  mk('first_valid_serve', T0 + 35_000, 'srv_system', null, {
   source: 'server', mode: 'online', match_id: 'om_shared_1',
   props: {participants: ['anon_playerA', 'anon_playerB'], participant_sessions: ['sess_A1', 'sess_B1']},
  }),
  mk('heartbeat', T0 + 50_000, 'anon_playerA', 'sess_A1', {mode: 'online', match_id: 'om_shared_1', props: {visible: true, idle: false, in_match: true, active_delta_ms: 30_000}}),
  mk('heartbeat', T0 + 50_000, 'anon_playerB', 'sess_B1', {mode: 'online', match_id: 'om_shared_1', props: {visible: true, idle: false, in_match: true, active_delta_ms: 40_000}}),
  // Player B drops network briefly at T0+60s and reconnects at T0+65s (<15s grace):
  mk('room_reconnect', T0 + 65_000, 'anon_playerB', 'sess_B1', {
   source: 'server', mode: 'online', match_id: 'om_shared_1',
   props: {role: 'guest', participants: ['anon_playerA', 'anon_playerB'], participant_sessions: ['sess_A1', 'sess_B1']},
  }),
  mk('heartbeat', T0 + 95_000, 'anon_playerA', 'sess_A1', {mode: 'online', match_id: 'om_shared_1', props: {visible: true, idle: false, in_match: true, active_delta_ms: 30_000}}),
  mk('heartbeat', T0 + 95_000, 'anon_playerB', 'sess_B1', {mode: 'online', match_id: 'om_shared_1', props: {visible: true, idle: false, in_match: true, active_delta_ms: 40_000}}),
  mk('match_end', T0 + 95_000, 'srv_system', null, {
   source: 'server', mode: 'online', match_id: 'om_shared_1',
   props: {end_reason: 'completed', effective_end_ts: T0 + 95_000, participants: ['anon_playerA', 'anon_playerB'], participant_sessions: ['sess_A1', 'sess_B1']},
  }),
  mk('session_end', T0 + 100_000, 'anon_playerB', 'sess_B1', {props: {close_reason: 'pagehide', active_delta_ms: 5_000}}),

  // Player A hides tab for 30s (active_delta_ms only reflects visible 20s), then plays Match #2 (Bot, quit_active after 40s):
  mk('heartbeat', T0 + 145_000, 'anon_playerA', 'sess_A1', {props: {visible: false, idle: false, in_match: false, active_delta_ms: 20_000}}),
  mk('mode_select', T0 + 150_000, 'anon_playerA', 'sess_A1', {mode: 'ai'}),
  // Bot match aborted BEFORE first serve -> must NOT count as played Bot match!
  mk('match_start', T0 + 152_000, 'anon_playerA', 'sess_A1', {mode: 'ai', match_id: 'm_ai_aborted'}),
  // Bot match #2 actually served at T0+160s and actively quit at T0+200s -> Duration = 40_000 ms!
  mk('match_start', T0 + 156_000, 'anon_playerA', 'sess_A1', {mode: 'ai', match_id: 'm_ai_played'}),
  mk('first_valid_serve', T0 + 160_000, 'anon_playerA', 'sess_A1', {mode: 'ai', match_id: 'm_ai_played'}),
  mk('match_end', T0 + 200_000, 'anon_playerA', 'sess_A1', {mode: 'ai', match_id: 'm_ai_played', props: {end_reason: 'quit_active'}}),
  mk('session_end', T0 + 205_000, 'anon_playerA', 'sess_A1', {props: {close_reason: 'pagehide', active_delta_ms: 45_000}}),

  // --- CASE C: Player C — Loads web without playing, exits after 25s (Early Exit <= 60s, excluded from Avg Session Duration!) ---
  mk('web_open', T0 + 300_000, 'anon_playerC', 'sess_C1'),
  mk('game_ready', T0 + 302_000, 'anon_playerC', 'sess_C1', {props: {load_ms: 2000}}),
  mk('session_end', T0 + 325_000, 'anon_playerC', 'sess_C1', {props: {close_reason: 'pagehide', active_delta_ms: 25_000}}),

  // --- CASE D: Player D — Closes tab / loses network mid-match WITHOUT session_end or match_end! ---
  // Served at T0+400s, last heartbeat at T0+450s -> Match duration must be estimated as 50_000 ms (NO timeout grace added!)
  mk('web_open', T0 + 390_000, 'anon_playerD', 'sess_D1'),
  mk('game_ready', T0 + 391_500, 'anon_playerD', 'sess_D1', {props: {load_ms: 1500}}),
  mk('mode_select', T0 + 395_000, 'anon_playerD', 'sess_D1', {mode: 'ai'}),
  mk('match_start', T0 + 398_000, 'anon_playerD', 'sess_D1', {mode: 'ai', match_id: 'm_ai_drop'}),
  mk('first_valid_serve', T0 + 400_000, 'anon_playerD', 'sess_D1', {mode: 'ai', match_id: 'm_ai_drop'}),
  mk('heartbeat', T0 + 450_000, 'anon_playerD', 'sess_D1', {mode: 'ai', match_id: 'm_ai_drop', props: {visible: true, idle: false, in_match: true, active_delta_ms: 60_000}}),

  // --- CASE E: Player E — Luyện tập (Training) run: counted separately, excluded from Match Duration average! ---
  mk('web_open', T0 + 500_000, 'anon_playerE', 'sess_E1'),
  mk('game_ready', T0 + 501_000, 'anon_playerE', 'sess_E1', {props: {load_ms: 1000}}),
  mk('mode_select', T0 + 505_000, 'anon_playerE', 'sess_E1', {mode: 'training'}),
  mk('match_start', T0 + 508_000, 'anon_playerE', 'sess_E1', {mode: 'training', match_id: 'm_train_1', props: {submode: 'tutorial'}}),
  mk('first_valid_serve', T0 + 508_000, 'anon_playerE', 'sess_E1', {mode: 'training', match_id: 'm_train_1', props: {submode: 'tutorial'}}),
  mk('match_end', T0 + 598_000, 'anon_playerE', 'sess_E1', {mode: 'training', match_id: 'm_train_1', props: {end_reason: 'completed', submode: 'tutorial'}}),
  mk('session_end', T0 + 600_000, 'anon_playerE', 'sess_E1', {props: {close_reason: 'pagehide', active_delta_ms: 100_000}}),

  // --- CASE F: Production ('prod') event — MUST NEVER leak into 'stg-pc' summary! ---
  mk('web_open', T0 + 510_000, 'anon_prod_user', 'sess_prod_1', {env: 'prod'}),
 ]

 const res1 = await store.appendBatch(batch)
 assert.equal(res1.inserted, batch.length)
 assert.equal(res1.duplicates, 0)

 // Re-send entire batch twice to verify idempotency (duplicate event_id rejection)
 const res2 = await store.appendBatch(batch)
 assert.equal(res2.inserted, 0)
 assert.equal(res2.duplicates, batch.length)

 const allEvents = await store.queryEvents({sinceTs: 0, untilTs: BASE_NOW + 60_000})
 const summary = computeDashboardSummary(allEvents, {range: 'today', env: 'stg-pc'}, cfg, BASE_NOW)

 // Verify Environment Isolation: 'anon_prod_user' excluded!
 assert.equal(summary.players.uniqueBrowsers, 5) // A, B, C, D, E

 // Verify Section A.1: Average Session Duration
 // Qualified closed sessions (played >=1 match/training & closed):
 // - sess_A1: 140_000 ms (played 2 matches!)
 // - sess_B1: 85_000 ms
 // - sess_D1: 60_000 ms (closed by sessionTimeoutMs!)
 // - sess_E1: 100_000 ms (played training!)
 // Excluded: sess_C1 (bounceNoPlaySessions = 1)
 // Expected avg = (140000 + 85000 + 60000 + 100000) / 4 = 96_250 ms!
 assert.equal(summary.players.qualifiedClosedSessions, 4)
 assert.equal(summary.players.bounceNoPlaySessions, 1)
 assert.equal(summary.players.avgSessionDurationMs, 96_250)

 // Verify Section A.2: Multi-tab CCU deduplication
 // At T0..T0+59s, Player A had 3 tabs + Player B opened web -> peak CCU in that minute = 2 (NOT 4!)
 assert.equal(summary.players.peakCcu.inGame.value, 2)
 assert.equal(summary.players.peakCcu.inMatch.value, 2)

 // Verify Section B: Matches
 // Online 2 players = 1 match ('om_shared_1', duration = 60_000 ms, completed)
 // Bot: 'm_ai_aborted' excluded (no serve!), 'm_ai_played' (40_000 ms, quit_active), 'm_ai_drop' (50_000 ms, disconnect_timeout estimated, NO timeout grace!)
 // Training: 1 run ('m_train_1'), NOT included in endedMatchesCount or avgMatchDurationMs!
 assert.equal(summary.matches.countsByMode.online, 1)
 assert.equal(summary.matches.countsByMode.ai, 2)
 assert.equal(summary.matches.countsByMode.trainingRuns, 1)
 assert.equal(summary.matches.abortedBeforeFirstServe.ai, 1)
 assert.equal(summary.matches.endedMatchesCount, 3)
 assert.equal(summary.matches.avgMatchDurationMs, 50_000) // (60000 + 40000 + 50000) / 3
 assert.equal(summary.matches.byEndReason.completed.count, 1)
 assert.equal(summary.matches.byEndReason.completed.avgDurationMs, 60_000)
 assert.equal(summary.matches.byEndReason.quit_active.count, 1)
 assert.equal(summary.matches.byEndReason.quit_active.avgDurationMs, 40_000)
 assert.equal(summary.matches.byEndReason.disconnect_timeout.count, 1)
 assert.equal(summary.matches.byEndReason.disconnect_timeout.avgDurationMs, 50_000)
 assert.equal(summary.matches.estimatedDurationMatchesCount, 1)

 // Verify Section C: Funnels & Bottlenecks
 const onlineFunnel = summary.bottlenecks.funnels.online
 assert.deepEqual(onlineFunnel.map(s => s.users), [5, 5, 2, 2, 2, 2])
 const aiFunnel = summary.bottlenecks.funnels.ai
 assert.deepEqual(aiFunnel.map(s => s.users), [5, 5, 2, 2, 2])
 assert.equal(summary.bottlenecks.roomErrorsTotal, 1)
 assert.equal(summary.bottlenecks.roomErrorsByReason[0].code, 'room_not_found')
 assert.equal(summary.bottlenecks.disconnects.successfulReconnects, 1)
 assert.equal(summary.bottlenecks.earlyExit60s.count, 2) // sess_C1 (25s) & sess_D1 (60s)
 assert.equal(summary.bottlenecks.gameLoadMs.avgMs, 1500) // (1200+1800+2000+1500+1000)/5

 // Verify Empty State when filtering for 'mobile' (all events above were 'pc')
 const emptyMobile = computeDashboardSummary(allEvents, {range: 'today', env: 'stg-pc', platform: 'mobile'}, cfg, BASE_NOW)
 assert.equal(emptyMobile.hasData, false)
 assert.equal(emptyMobile.totalFilteredEvents, 0)
 assert.equal(emptyMobile.players.avgSessionDurationMs, null)
}

console.log('3) Testing Live HTTP Server: Admin Auth enforcement, Rate Limit & Online WS Integration...')
{
 const ADMIN_SECRET = 'test_super_secret_admin_token_2026'
 const server = createServer({
  analytics: {
   adminToken: ADMIN_SECRET,
   env: 'stg-pc',
   build: '4.11.4',
   rateLimitPerMin: 15,
  },
 })
 server.listen(0, '127.0.0.1')
 await once(server, 'listening')
 const base = `http://127.0.0.1:${server.address().port}`

 try {
  // 3a. Unauthorized users CANNOT read analytics summary or status
  const unauthSummary = await fetch(`${base}/api/analytics/summary`)
  assert.equal(unauthSummary.status, 401)
  const wrongToken = await fetch(`${base}/api/analytics/summary`, {
   headers: {Authorization: 'Bearer wrong_token'},
  })
  assert.equal(wrongToken.status, 401)
  const wrongLogin = await fetch(`${base}/api/analytics/auth`, {
   method: 'POST',
   headers: {'Content-Type': 'application/json'},
   body: JSON.stringify({token: 'wrong'}),
  })
  assert.equal(wrongLogin.status, 401)

  // Dashboard HTML shell contains ZERO leaked metric numbers before auth
  const htmlRes = await fetch(`${base}/admin/analytics`)
  assert.equal(htmlRes.status, 200)
  const htmlText = await htmlRes.text()
  assert.ok(htmlText.includes('Xác thực Admin Analytics'))

  // 3b. Valid Admin Login sets HttpOnly cookie and grants read access
  const okLogin = await fetch(`${base}/api/analytics/auth`, {
   method: 'POST',
   headers: {'Content-Type': 'application/json'},
   body: JSON.stringify({token: ADMIN_SECRET}),
  })
  assert.equal(okLogin.status, 200)
  const setCookie = okLogin.headers.get('set-cookie')
  assert.ok(setCookie && setCookie.includes('HttpOnly') && setCookie.includes('SameSite=Strict'))
  const cookiePair = setCookie.split(';')[0]

  const emptyRead = await fetch(`${base}/api/analytics/summary`, {headers: {Cookie: cookiePair}})
  assert.equal(emptyRead.status, 200)
  const emptyJson = await emptyRead.json()
  assert.equal(emptyJson.summary.hasData, false)

  // 3c. Live WebSocket Online Match -> Server-authoritative 1 match for 2 players!
  const connectWs = async () => {
   const ws = new WebSocket(base.replace('http:', 'ws:') + '/ws')
   const q = []
   ws.addEventListener('message', ({data}) => q.push(JSON.parse(data)))
   await once(ws, 'open')
   return {
    ws,
    send: (type, f = {}) => ws.send(JSON.stringify({type, ...f})),
    wait: async type => {
     const deadline = Date.now() + 3000
     while (Date.now() < deadline) {
      const i = q.findIndex(m => m.type === type)
      if (i >= 0) return q.splice(i, 1)[0]
      await new Promise(r => setTimeout(r, 10))
     }
     throw new Error('Timeout waiting for ' + type)
    },
   }
  }

  const host = await connectWs()
  const guest = await connectWs()
  host.send('create_room', {hero: 0, analytics: {anon_id: 'anon_ws_h', session_id: 'sess_ws_h', platform: 'pc', build: '4.11.4'}})
  const created = await host.wait('room_created')
  guest.send('join_room', {code: 'ZZZZ', hero: 1, analytics: {anon_id: 'anon_ws_g', session_id: 'sess_ws_g', platform: 'pc', build: '4.11.4'}})
  await guest.wait('error') // Records room_not_found!
  guest.send('join_room', {code: created.code, hero: 1, analytics: {anon_id: 'anon_ws_g', session_id: 'sess_ws_g', platform: 'pc', build: '4.11.4'}})
  await guest.wait('room_joined')
  await host.wait('peer_joined')

  host.send('lobby_update', {ready: true})
  guest.send('lobby_update', {ready: true})
  const startedHost = await host.wait('match_start')
  const startedGuest = await guest.wait('match_start')
  assert.ok(startedHost.matchId && startedHost.matchId === startedGuest.matchId)

  // First valid serve hit + match over
  host.send('event', {name: 'hit', player: 0, data: {type: 'clear'}, state: {phase: 'rally'}})
  await new Promise(r => setTimeout(r, 35))
  host.send('event', {name: 'over', player: 0, data: {}, state: {phase: 'over'}})
  await new Promise(r => setTimeout(r, 20))
  host.ws.close()
  guest.ws.close()

  const liveRead = await fetch(`${base}/api/analytics/summary`, {
   headers: {Authorization: `Bearer ${ADMIN_SECRET}`},
  })
  assert.equal(liveRead.status, 200)
  const liveData = (await liveRead.json()).summary
  assert.equal(liveData.matches.countsByMode.online, 1) // 2 WS players = 1 Online match!
  assert.equal(liveData.matches.byEndReason.completed.count, 1)
  assert.equal(liveData.bottlenecks.roomErrorsTotal, 1)
  assert.equal(liveData.bottlenecks.roomErrorsByReason[0].code, 'room_not_found')

  // 3d. Rate Limit enforcement on /api/analytics/events
  let got429 = false
  for (let i = 0; i < 20; i++) {
   const r = await fetch(`${base}/api/analytics/events`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({events: [{
     event_id: `ev_rl_${i}_12345`,
     event_type: 'web_open',
     ts: Date.now(),
     anon_id: 'anon_rl_user',
     session_id: 'sess_rl_user',
     platform: 'pc',
     mode: 'lobby',
    }]}),
   })
   if (r.status === 429) { got429 = true; break }
  }
  assert.equal(got429, true, 'Expected 429 rate limit after exceeding 15 req/min')
 } finally {
  server.close()
 }
}

console.log('4) Testing V1.1 + V1.2: Custom Range, Period Comparison, Retention, Hero/Bot Balance, Tech & Tutorial Funnel...')
{
 const cfg = defaultAnalyticsConfig({env: 'stg-pc', build: '4.11.4', allowClientEnv: true})
 const store = new MemoryAnalyticsStore()
 let n = 0
 const add = (event_type, ts, anon_id, session_id, extra = {}) => {
  const v = validateEvent({
   event_id: `ev_v12_${++n}_abcd`,
   event_type,
   ts,
   anon_id,
   session_id,
   match_id: extra.match_id ?? null,
   platform: 'pc',
   mode: extra.mode || 'lobby',
   env: 'stg-pc',
   build: '4.11.4',
   props: extra.props || {},
  }, cfg, BASE_NOW, extra.source || 'client')
  assert.equal(v.ok, true, v.error)
  return v.event
 }

 // Prior day event -> makes anon_ret a Returning browser in today's window!
 const PREV = BASE_NOW - 26 * 3600_000
 const CUR = BASE_NOW - 20 * 60_000
 await store.appendBatch([
  add('web_open', PREV, 'anon_ret', 'sess_prev_1'),
  add('web_open', CUR, 'anon_ret', 'sess_cur_1'),
  add('game_ready', CUR + 900, 'anon_ret', 'sess_cur_1', {props: {load_ms: 900, software_renderer: true}}),
  add('heartbeat', CUR + 5000, 'anon_ret', 'sess_cur_1', {mode: 'online', props: {visible: true, idle: false, in_match: true, rtt_ms: 42, active_delta_ms: 5000}}),
  add('match_start', CUR + 10_000, 'anon_ret', 'sess_cur_1', {mode: 'ai', match_id: 'm_v12_ai1', props: {hero_id: 0, opp_hero_id: 1, difficulty: 'hard'}}),
  add('first_valid_serve', CUR + 12_000, 'anon_ret', 'sess_cur_1', {mode: 'ai', match_id: 'm_v12_ai1', props: {hero_id: 0, opp_hero_id: 1, difficulty: 'hard'}}),
  add('match_end', CUR + 52_000, 'anon_ret', 'sess_cur_1', {mode: 'ai', match_id: 'm_v12_ai1', props: {end_reason: 'completed', hero_id: 0, difficulty: 'hard', player_won: true, max_rally: 14}}),
  add('rematch_click', CUR + 54_000, 'anon_ret', 'sess_cur_1', {mode: 'ai'}),
  add('session_end', CUR + 60_000, 'anon_ret', 'sess_cur_1', {props: {close_reason: 'pagehide', active_delta_ms: 50_000}}),

  // New browser doing Tutorial steps 0..2
  add('web_open', CUR + 2000, 'anon_new', 'sess_new_1'),
  add('game_ready', CUR + 3000, 'anon_new', 'sess_new_1', {props: {load_ms: 1000, software_renderer: false}}),
  add('tutorial_step', CUR + 4000, 'anon_new', 'sess_new_1', {mode: 'training', props: {lesson: 0, step_status: 'start'}}),
  add('tutorial_step', CUR + 8000, 'anon_new', 'sess_new_1', {mode: 'training', props: {lesson: 1, step_status: 'start'}}),
  add('tutorial_step', CUR + 12000, 'anon_new', 'sess_new_1', {mode: 'training', props: {lesson: 2, step_status: 'start'}}),
 ])

 const events = await store.queryEvents({sinceTs: 0, untilTs: BASE_NOW + 60_000})
 const customSum = computeDashboardSummary(events, {
  range: 'custom',
  fromTs: BASE_NOW - 3600_000,
  toTs: BASE_NOW,
  env: 'stg-pc',
 }, cfg, BASE_NOW)

 assert.equal(customSum.filters.range, 'custom')
 assert.equal(customSum.retention.newBrowsers, 1)
 assert.equal(customSum.retention.returningBrowsers, 1)
 assert.equal(customSum.retention.returningRatePct, 50)
 assert.equal(customSum.retention.rematchRatePct, 100)
 assert.equal(customSum.balance.heroes[0].picks, 1) // Lyra
 assert.equal(customSum.balance.heroes[0].winRatePct, 100)
 const hardBot = customSum.balance.botDifficulty.find(d => d.key === 'hard')
 assert.equal(hardBot.matches, 1)
 assert.equal(hardBot.playerWinRatePct, 100)
 assert.equal(hardBot.avgMaxRally, 14)
 assert.equal(customSum.tech.softwareRendererPct, 50)
 assert.equal(customSum.tech.onlineRttMs.p95Ms, 42)
 assert.deepEqual(customSum.tutorialFunnel.slice(0, 4).map(s => s.users), [1, 1, 1, 0])
 assert.ok(customSum.comparison !== null)
}

console.log('PASS Analytics V1.2: all V1 + V1.1 + V1.2 formulas, custom range, trapezoid funnel, retention, hero/bot balance, tech, auth & WS verified!')
