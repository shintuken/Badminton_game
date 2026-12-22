// Shuttle Legends Analytics V1 — Lightweight Non-Blocking Client Collector
// Fire-and-forget: never blocks rendering, input, or WebSocket match traffic.

const ANON_KEY = 'sl_analytics_anon_v1'
const TAB_KEY = 'sl_analytics_tab_v1'
const SESSION_KEY = 'sl_analytics_session_v1'

const DEFAULT_IDLE_MS = 120_000
const DEFAULT_SESSION_TIMEOUT_MS = 180_000
const HEARTBEAT_MS = 15_000
const FLUSH_MS = 3_000

function randId(prefix) {
 try {
  const bytes = new Uint8Array(12)
  crypto.getRandomValues(bytes)
  return prefix + '_' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
 } catch {
  return prefix + '_' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36)
 }
}

function safeGet(storage, key) {
 try { return storage?.getItem(key) || null } catch { return null }
}
function safeSet(storage, key, val) {
 try { storage?.setItem(key, val) } catch {}
}

function detectPlatform() {
 try {
  if (document.documentElement.dataset.platform === 'mobile') return 'mobile'
  if (document.documentElement.dataset.platform === 'pc') return 'pc'
  if (new URLSearchParams(location.search).get('mobile') === '1') return 'mobile'
  if (document.querySelector('link[href*="mobile.css"]')) return 'mobile'
  if (globalThis.matchMedia?.('(pointer:coarse)').matches) return 'mobile'
 } catch {}
 return 'pc'
}

function detectBuild() {
 try {
  const boot = document.getElementById('initialBoot')?.dataset?.game || ''
  const m = boot.match(/[?&]v=([A-Za-z0-9_.-]+)/)
  if (m) return m[1]
  const mobileCss = document.querySelector('link[href*="mobile.css"]')?.getAttribute('href') || ''
  const m2 = mobileCss.match(/[?&]v=([A-Za-z0-9_.-]+)/)
  if (m2) return m2[1]
 } catch {}
 return '4.11.4'
}

class AnalyticsClient {
 constructor() {
  this.bootPerfNow = typeof performance !== 'undefined' ? performance.now() : 0
  this.platform = detectPlatform()
  this.build = detectBuild()
  this.mode = 'lobby'
  this.inMatch = false
  this.currentMatch = null // {id, mode, submode, served, ended}
  this.roomAttemptAt = 0
  this.roomAction = null
  this.queue = []
  this.flushing = false
  this.disabled = false

  this.anonId = safeGet(globalThis.localStorage, ANON_KEY)
  if (!this.anonId) {
   this.anonId = randId('anon')
   safeSet(globalThis.localStorage, ANON_KEY, this.anonId)
  }
  this.tabId = safeGet(globalThis.sessionStorage, TAB_KEY)
  if (!this.tabId) {
   this.tabId = randId('tab')
   safeSet(globalThis.sessionStorage, TAB_KEY, this.tabId)
  }

  const now = Date.now()
  this.lastInputAt = now
  this.lastTickAt = now
  this.accruedActiveMs = 0
  this.sessionId = this.resolveOrStartSession(now)
 }

 resolveOrStartSession(now = Date.now()) {
  let stored = null
  try { stored = JSON.parse(safeGet(globalThis.localStorage, SESSION_KEY) || 'null') } catch {}
  if (stored?.id && Number.isFinite(stored.lastSeenAt) && now - stored.lastSeenAt < DEFAULT_SESSION_TIMEOUT_MS) {
   stored.lastSeenAt = now
   safeSet(globalThis.localStorage, SESSION_KEY, JSON.stringify(stored))
   this.isResumedSession = true
   return stored.id
  }
  const fresh = {id: randId('sess'), startedAt: now, lastSeenAt: now}
  safeSet(globalThis.localStorage, SESSION_KEY, JSON.stringify(fresh))
  this.isResumedSession = false
  return fresh.id
 }

 touchSession(now = Date.now()) {
  if (now - (this.lastInputAt || 0) > DEFAULT_SESSION_TIMEOUT_MS && !this.inMatch) {
   // Previous session timed out due to long inactivity; rotate cleanly
   const prevId = this.sessionId
   const delta = this.drainActiveDelta(now)
   if (prevId) {
    this.enqueue('session_end', {close_reason: 'idle_timeout', active_delta_ms: delta}, {sessionId: prevId, ts: this.lastTickAt})
   }
   const fresh = {id: randId('sess'), startedAt: now, lastSeenAt: now}
   this.sessionId = fresh.id
   safeSet(globalThis.localStorage, SESSION_KEY, JSON.stringify(fresh))
   this.enqueue('session_start', {}, {ts: now})
   return
  }
  safeSet(globalThis.localStorage, SESSION_KEY, JSON.stringify({
   id: this.sessionId,
   startedAt: now,
   lastSeenAt: now,
  }))
 }

 isVisible() {
  try { return document.visibilityState !== 'hidden' } catch { return true }
 }

 isIdle(now = Date.now()) {
  return now - this.lastInputAt > DEFAULT_IDLE_MS
 }

 tickActive(now = Date.now()) {
  const elapsed = Math.max(0, Math.min(30_000, now - this.lastTickAt))
  this.lastTickAt = now
  if (this.isVisible() && !this.isIdle(now)) {
   this.accruedActiveMs += elapsed
  }
 }

 drainActiveDelta(now = Date.now()) {
  this.tickActive(now)
  const delta = Math.min(120_000, Math.round(this.accruedActiveMs))
  this.accruedActiveMs = 0
  return delta
 }

 enqueue(eventType, props = {}, overrides = {}) {
  if (this.disabled) return
  try {
   const now = overrides.ts ?? Date.now()
   const ev = {
    event_id: randId('ev'),
    event_type: eventType,
    ts: now,
    anon_id: this.anonId,
    session_id: overrides.sessionId ?? this.sessionId,
    match_id: overrides.matchId !== undefined ? overrides.matchId : (this.currentMatch?.id || null),
    platform: this.platform,
    mode: overrides.mode ?? this.mode,
    build: this.build,
    props: {...props, tab_id: this.tabId},
   }
   this.queue.push(ev)
   if (this.queue.length > 200) this.queue.splice(0, this.queue.length - 200)
  } catch {}
 }

 startLifecycle() {
  if (this.started || typeof window === 'undefined') return
  this.started = true
  const now = Date.now()
  this.enqueue('web_open', {}, {ts: now, matchId: null})
  if (!this.isResumedSession) {
   this.enqueue('session_start', {}, {ts: now, matchId: null})
  }
  this.flush(false)

  const onActivity = () => {
   const t = Date.now()
   this.tickActive(t)
   this.lastInputAt = t
   this.touchSession(t)
  }
  for (const evt of ['pointerdown', 'keydown', 'touchstart']) {
   window.addEventListener(evt, onActivity, {passive: true})
  }

  document.addEventListener('sl-initial-ready', () => {
   const loadMs = Math.max(0, Math.round((typeof performance !== 'undefined' ? performance.now() : 0) - this.bootPerfNow))
   this.enqueue('game_ready', {load_ms: loadMs, ...(typeof this.softwareRenderer === 'boolean' ? {software_renderer: this.softwareRenderer} : {})}, {matchId: null})
   this.flush(false)
  }, {once: true})

  document.addEventListener('visibilitychange', () => {
   const t = Date.now()
   const delta = this.drainActiveDelta(t)
   if (!this.isVisible()) {
    this.enqueue('heartbeat', {
     visible: false,
     idle: this.isIdle(t),
     in_match: this.inMatch,
     active_delta_ms: delta,
    })
    this.flush(true)
   } else {
    this.lastInputAt = t
    this.touchSession(t)
   }
  })

  window.addEventListener('pagehide', () => {
   const t = Date.now()
   const delta = this.drainActiveDelta(t)
   if (this.currentMatch && !this.currentMatch.ended && this.currentMatch.mode !== 'online') {
    this.onMatchEnd('quit_active')
   }
   this.enqueue('session_end', {close_reason: 'pagehide', active_delta_ms: delta}, {ts: t})
   this.flush(true)
  })

  setInterval(() => this.tickActive(Date.now()), 1000)
  setInterval(() => {
   const t = Date.now()
   const delta = this.drainActiveDelta(t)
   if (this.isVisible()) safeSet(globalThis.localStorage, SESSION_KEY, JSON.stringify({id: this.sessionId, lastSeenAt: t}))
   const rtt = typeof this.rttProvider === 'function' ? this.rttProvider() : null
   this.enqueue('heartbeat', {
    visible: this.isVisible(),
    idle: this.isIdle(t),
    in_match: this.inMatch,
    active_delta_ms: delta,
    ...(Number.isFinite(rtt) && rtt >= 0 ? {rtt_ms: Math.round(rtt)} : {}),
   })
   this.flush(false)
  }, HEARTBEAT_MS)

  setInterval(() => {
   if (this.queue.length) this.flush(false)
  }, FLUSH_MS)
 }

 flush(useBeacon = false) {
  if (this.disabled || !this.queue.length) return
  const batch = this.queue.splice(0, 40)
  const payload = JSON.stringify({events: batch})
  try {
   if (useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const ok = navigator.sendBeacon('/api/analytics/events', new Blob([payload], {type: 'application/json'}))
    if (ok) return
   }
   if (typeof fetch === 'function') {
    fetch('/api/analytics/events', {
     method: 'POST',
     headers: {'Content-Type': 'application/json'},
     body: payload,
     keepalive: useBeacon,
    }).then(res => {
     if (res.status === 404) this.disabled = true
    }).catch(() => {})
   }
  } catch {}
 }

 // ---- Game Hooks ----
 wsHelloPayload() {
  return {
   type: 'analytics_hello',
   anon_id: this.anonId,
   session_id: this.sessionId,
   platform: this.platform,
   build: this.build,
  }
 }

 trackBootError() {
  this.enqueue('boot_error', {}, {matchId: null})
  this.flush(false)
 }

 trackModeSelect(nextMode) {
  if (!['online', 'ai', 'training', 'duo'].includes(nextMode)) return
  this.mode = nextMode
  this.enqueue('mode_select', {}, {mode: nextMode, matchId: null})
  this.flush(false)
 }

 trackRoomAttempt(action) {
  this.roomAttemptAt = typeof performance !== 'undefined' ? performance.now() : Date.now()
  this.roomAction = action
  this.mode = 'online'
  this.enqueue('room_attempt', {room_action: action}, {mode: 'online', matchId: null})
 }

 trackRoomSuccess(role) {
  const nowP = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const waitMs = this.roomAttemptAt > 0 ? Math.max(0, Math.round(nowP - this.roomAttemptAt)) : 0
  this.roomAttemptAt = 0
  this.mode = 'online'
  this.enqueue('room_enter_success', {
   room_wait_ms: waitMs,
   room_action: this.roomAction || (role === 'host' ? 'create' : 'join'),
   role,
  }, {mode: 'online', matchId: null})
  this.flush(false)
 }

 trackRoomError(errorCode) {
  this.roomAttemptAt = 0
  this.enqueue('room_enter_error', {error_code: errorCode}, {mode: 'online', matchId: null})
  this.flush(false)
 }

 setEnvironmentMeta({softwareRenderer, rttProvider} = {}) {
  if (typeof softwareRenderer === 'boolean') this.softwareRenderer = softwareRenderer
  if (typeof rttProvider === 'function') this.rttProvider = rttProvider
 }

 trackTutorialStep(lesson, stepStatus = 'start') {
  if (!Number.isInteger(lesson) || lesson < 0 || lesson > 8) return
  this.enqueue('tutorial_step', {lesson, step_status: stepStatus}, {mode: 'training'})
  this.flush(false)
 }

 trackRematchClick(mode) {
  this.enqueue('rematch_click', {}, {mode: mode || this.mode})
  this.flush(false)
 }

 onMatchInit({mode, submode = 'match', matchId = null, heroId = null, oppHeroId = null, difficulty = null, venue = null, isRematch = false}) {
  // Close any lingering previous offline match cleanly
  if (this.currentMatch && !this.currentMatch.ended && this.currentMatch.mode !== 'online') {
   this.onMatchEnd('quit_active')
  }
  const id = matchId || randId('m_' + mode)
  this.mode = mode
  this.inMatch = true
  const meta = {
   submode,
   ...(Number.isInteger(heroId) ? {hero_id: heroId} : {}),
   ...(Number.isInteger(oppHeroId) ? {opp_hero_id: oppHeroId} : {}),
   ...(difficulty ? {difficulty} : {}),
   ...(Number.isInteger(venue) ? {venue} : {}),
   ...(isRematch ? {is_rematch: true} : {}),
  }
  this.currentMatch = {id, mode, submode, served: false, ended: false, meta}
  if (mode !== 'online') {
   this.enqueue('match_start', meta, {mode, matchId: id})
   if (mode === 'training') {
    this.currentMatch.served = true
    this.enqueue('first_valid_serve', meta, {mode, matchId: id})
   }
   this.flush(false)
  }
 }

 onFirstValidServe() {
  if (!this.currentMatch || this.currentMatch.served) return
  this.currentMatch.served = true
  this.inMatch = true
  if (this.currentMatch.mode !== 'online') {
   this.enqueue('first_valid_serve', this.currentMatch.meta || {submode: this.currentMatch.submode}, {
    mode: this.currentMatch.mode,
    matchId: this.currentMatch.id,
   })
   this.flush(false)
  }
 }

 onMatchEnd(reason = 'completed', extra = {}) {
  if (!this.currentMatch || this.currentMatch.ended) return
  const m = this.currentMatch
  m.ended = true
  this.inMatch = false
  if (m.mode !== 'online') {
   this.enqueue('match_end', {
    ...(m.meta || {}),
    end_reason: reason,
    submode: m.submode,
    ...(Number.isInteger(extra.winnerSlot) ? {winner_slot: extra.winnerSlot} : {}),
    ...(typeof extra.playerWon === 'boolean' ? {player_won: extra.playerWon} : {}),
    ...(Number.isFinite(extra.maxRally) ? {max_rally: Math.round(extra.maxRally)} : {}),
   }, {
    mode: m.mode,
    matchId: m.id,
   })
   this.flush(false)
  }
  this.currentMatch = null
 }

 onLobbyReturn() {
  if (this.currentMatch && !this.currentMatch.ended) {
   this.onMatchEnd('quit_active')
  }
  this.inMatch = false
 }
}

export const analytics = new AnalyticsClient()
analytics.startLifecycle()
