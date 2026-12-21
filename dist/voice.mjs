import {audioOutput} from './audio-mixer.mjs'
import {VOICE_HEROES, VOICE_LABELS, VOICE_PRIORITIES, VOICE_RULES, VOICE_SHEET} from './voice-sheet.mjs'

const STORAGE_KEY = 'shuttleVoicePrefs'
const buffers = new Map()
const loadingUrls = new Set()
const customBuffers = new Map() // `${heroKey}:${eventKey}` -> { name, buffer }
const lastPicked = new Map()
const cooldownUntil = new Map() // eventKey -> timestamp(ms)

let saved = { rules: {}, entries: {} }
try {
 const raw = localStorage.getItem(STORAGE_KEY)
 if (raw) {
  const parsed = JSON.parse(raw)
  if (parsed && typeof parsed === 'object') saved = { rules: parsed.rules || {}, entries: parsed.entries || {} }
 }
} catch {}

function persist() {
 try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)) } catch {}
}

export function getVoiceRules() {
 return { ...VOICE_RULES, ...(saved.rules || {}) }
}

export function setVoiceRule(patch) {
 saved.rules = { ...(saved.rules || {}), ...patch }
 persist()
}

export function heroVoiceKey(idOrKey) {
 return typeof idOrKey === 'number' ? VOICE_HEROES[idOrKey] : idOrKey
}

export function getVoiceEntry(heroId, eventKey) {
 const hk = heroVoiceKey(heroId)
 const base = VOICE_SHEET[hk]?.[eventKey]
 if (!base) return null
 const k = hk + ':' + eventKey
 const ov = saved.entries?.[k] || {}
 return {
  ...base,
  enabled: ov.enabled ?? base.enabled,
  mode: ov.mode ?? base.mode,
  active: ov.active ?? base.active,
  volume: ov.volume ?? base.volume,
  rate: ov.rate ?? base.rate,
  customName: customBuffers.get(k)?.name || null,
 }
}

export function setVoiceEntry(heroId, eventKey, patch) {
 const hk = heroVoiceKey(heroId)
 if (!VOICE_SHEET[hk]?.[eventKey]) return
 const k = hk + ':' + eventKey
 saved.entries[k] = { ...(saved.entries[k] || {}), ...patch }
 persist()
}

export function resetVoiceOverrides() {
 saved = { rules: {}, entries: {} }
 customBuffers.clear()
 persist()
}

export async function swapVoiceFile(ctx, heroId, eventKey, file) {
 const hk = heroVoiceKey(heroId)
 if (!ctx || !VOICE_SHEET[hk]?.[eventKey] || !file) return false
 const ab = await file.arrayBuffer()
 const buf = await ctx.decodeAudioData(ab.slice(0))
 customBuffers.set(hk + ':' + eventKey, { name: file.name, buffer: buf })
 return true
}

export function clearCustomVoice(heroId, eventKey) {
 customBuffers.delete(heroVoiceKey(heroId) + ':' + eventKey)
}

export function exportVoiceOverrides() {
 const out = { rules: getVoiceRules(), heroes: {} }
 for (const hk of VOICE_HEROES) {
  out.heroes[hk] = {}
  for (const ek of Object.keys(VOICE_SHEET[hk])) {
   const c = getVoiceEntry(hk, ek)
   out.heroes[hk][ek] = {
    enabled: c.enabled,
    mode: c.mode,
    active: c.active,
    volume: Number(c.volume.toFixed(2)),
    selectedFile: c.customName || c.files[c.active] || c.files[0],
   }
  }
 }
 return JSON.stringify(out, null, 2)
}

function loadUrl(ctx, url) {
 if (!ctx || !url || buffers.has(url) || loadingUrls.has(url) || typeof fetch !== 'function') return
 loadingUrls.add(url)
 fetch(url)
  .then(r => (r.ok ? r.arrayBuffer() : null))
  .then(ab => (ab ? ctx.decodeAudioData(ab) : null))
  .then(buf => { if (buf) buffers.set(url, buf) })
  .catch(() => {})
  .finally(() => loadingUrls.delete(url))
}

export function primeVoices(ctx, heroIds = [0, 1, 2, 3, 4]) {
 if (!ctx) return
 for (const id of heroIds) {
  const hk = heroVoiceKey(id)
  const bank = VOICE_SHEET[hk]
  if (!bank) continue
  for (const entry of Object.values(bank)) {
   for (const url of entry.files || []) loadUrl(ctx, url)
  }
 }
}

// Single active voice bus (prevents overlapping voices and supports smooth fade-out).
let currentVoice = null // { src, gain, ctx, priority, endAt }

export function isVoicePlaying() {
 return !!currentVoice && performance.now() < currentVoice.endAt
}

export function voiceBgmMultiplier() {
 if (!isVoicePlaying()) return 1
 const r = getVoiceRules()
 return Math.max(0.15, Math.min(1, r.bgmDucking ?? 0.58))
}

export function stopVoice(fade = true) {
 const cur = currentVoice
 if (!cur) return
 currentVoice = null
 try {
  const now = cur.ctx.currentTime
  const ms = fade ? Math.max(0.02, (getVoiceRules().fadeOutMs ?? 130) / 1000) : 0.015
  cur.gain.gain.cancelScheduledValues(now)
  cur.gain.gain.setValueAtTime(Math.max(0.0001, cur.gain.gain.value), now)
  cur.gain.gain.exponentialRampToValueAtTime(0.0001, now + ms)
  cur.src.stop(now + ms + 0.02)
 } catch {
  try { cur.src.stop() } catch {}
 }
}

export function resetVoiceCooldowns() {
 cooldownUntil.clear()
}

export function playVoice(ctx, heroId, eventKey, masterVolume, opts = {}) {
 const rules = getVoiceRules()
 if (!ctx || !masterVolume || (!rules.enabled && !opts.preview)) return false
 const hk = heroVoiceKey(heroId)
 const cfg = getVoiceEntry(hk, eventKey)
 if (!cfg || (!cfg.enabled && !opts.preview)) return false

 const nowMs = performance.now()
 const priority = opts.preview ? 99 : (VOICE_PRIORITIES[eventKey] ?? 1)

 // Enforce cooldowns & probability on frequent rally events (unless previewing in Voice Sheet)
 if (!opts.preview) {
  if (eventKey === 'smash') {
   if ((cooldownUntil.get('smash') || 0) > nowMs) return false
  } else if (eventKey === 'score') {
   if ((cooldownUntil.get('score') || 0) > nowMs) return false
   if ((opts.streak || 1) < 2 && Math.random() > (rules.scoreChance ?? 0.55)) return false
  }
  // Never cut off a currently speaking voice unless the new event has strictly higher priority
  // (or both are lobby 'select' clicks).
  if (currentVoice && nowMs < currentVoice.endAt) {
   const canInterrupt = priority > currentVoice.priority || (eventKey === 'select' && currentVoice.eventKey === 'select')
   if (!canInterrupt) return false
  }
 }

 const ck = hk + ':' + eventKey
 const custom = customBuffers.get(ck)
 let buf = custom?.buffer || null
 if (!buf) {
  const files = cfg.files || []
  if (!files.length) return false
  let idx = 0
  if (opts.forceIndex != null) {
   idx = Math.max(0, Math.min(files.length - 1, opts.forceIndex | 0))
  } else if (cfg.mode === 'fixed') {
   idx = Math.max(0, Math.min(files.length - 1, cfg.active | 0))
  } else {
   const prev = lastPicked.get(ck) ?? -1
   idx = Math.floor(Math.random() * files.length)
   if (files.length > 1 && idx === prev) idx = (idx + 1) % files.length
   lastPicked.set(ck, idx)
  }
  const url = files[idx]
  buf = buffers.get(url)
  if (!buf) {
   loadUrl(ctx, url)
   return false
  }
 }

 // Fade out any lower-priority active line smoothly before starting the new one.
 if (currentVoice) stopVoice(true)

 try {
  const src = ctx.createBufferSource()
  const gain = ctx.createGain()
  const rate = Math.max(0.75, Math.min(1.35, cfg.rate || 1))
  src.buffer = buf
  src.playbackRate.value = rate
  const vol = Math.min(1.6, masterVolume * (rules.masterVolume ?? 1) * cfg.volume * (opts.gainScale ?? 1))
  gain.gain.setValueAtTime(vol, ctx.currentTime)
  src.connect(gain)
  gain.connect(audioOutput(ctx))
  const durationMs = (buf.duration / rate) * 1000
  const token = { src, gain, ctx, priority, eventKey, endAt: nowMs + durationMs }
  currentVoice = token
  src.onended = () => { if (currentVoice === token) currentVoice = null; src.disconnect(); gain.disconnect() }
  src.start()

  if (!opts.preview) {
   if (eventKey === 'smash') cooldownUntil.set('smash', nowMs + (rules.smashCooldown ?? 2.5) * 1000)
   if (eventKey === 'score') cooldownUntil.set('score', nowMs + (rules.scoreCooldown ?? 5.5) * 1000)
  }
  return true
 } catch {
  return false
 }
}

export {VOICE_HEROES, VOICE_LABELS, VOICE_RULES, VOICE_SHEET}
