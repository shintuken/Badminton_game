import {audioOutput} from './audio-mixer.mjs'
import {SFX_SHEET} from './sfx-sheet.mjs'

const STORAGE_KEY = 'shuttleSfxPrefs'
const buffers = new Map()
const customBuffers = new Map() // key -> { name, buffer }
const lastPicked = new Map()
let overrides = {}
let primed = false

try {
 const raw = localStorage.getItem(STORAGE_KEY)
 if (raw) overrides = JSON.parse(raw) || {}
} catch {}

function saveOverrides() {
 try { localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides)) } catch {}
}

export function getSfxConfig(key) {
 const base = SFX_SHEET[key]
 if (!base) return null
 const ov = overrides[key] || {}
 return {
  ...base,
  mode: ov.mode ?? base.mode,
  active: ov.active ?? base.active,
  volume: ov.volume ?? base.volume,
  rate: ov.rate ?? base.rate,
  customName: customBuffers.get(key)?.name || null,
 }
}

export function setSfxOverride(key, patch) {
 if (!SFX_SHEET[key]) return
 overrides[key] = {...(overrides[key] || {}), ...patch}
 saveOverrides()
}

export function resetSfxOverrides() {
 overrides = {}
 customBuffers.clear()
 saveOverrides()
}

export async function swapSfxFile(ctx, key, file) {
 if (!ctx || !SFX_SHEET[key] || !file) return false
 const ab = await file.arrayBuffer()
 const buf = await ctx.decodeAudioData(ab.slice(0))
 customBuffers.set(key, {name: file.name, buffer: buf})
 return true
}

export function clearCustomSfx(key) {
 customBuffers.delete(key)
}

export function exportSfxOverrides() {
 const out = {}
 for (const key of Object.keys(SFX_SHEET)) {
  const cfg = getSfxConfig(key)
  out[key] = {
   mode: cfg.mode,
   active: cfg.active,
   volume: Number(cfg.volume.toFixed(2)),
   selectedFile: cfg.customName || cfg.files[cfg.active] || cfg.files[0],
  }
 }
 return JSON.stringify(out, null, 2)
}

export function primeSfx(ctx) {
 if (!ctx || primed || typeof fetch !== 'function') return
 primed = true
 const urls = new Set()
 for (const entry of Object.values(SFX_SHEET)) {
  for (const url of entry.files || []) urls.add(url)
 }
 for (const url of urls) {
  fetch(url)
   .then(r => (r.ok ? r.arrayBuffer() : null))
   .then(ab => (ab ? ctx.decodeAudioData(ab) : null))
   .then(buf => { if (buf) buffers.set(url, buf) })
   .catch(() => {})
 }
}

function startBuffer(ctx, buf, gainValue, rate = 1, opts = {}) {
 if (!ctx || !buf || gainValue <= 0) return false
 try {
  const src = ctx.createBufferSource()
  const gain = ctx.createGain()
  src.buffer = buf
  src.playbackRate.value = Math.max(0.5, Math.min(2, rate))
  gain.gain.value = Math.min(1.6, gainValue)
  src.connect(gain)
  gain.connect(audioOutput(ctx,opts.channel))
  src.onended=()=>{src.disconnect();gain.disconnect()}
  src.start()
  opts.onSource?.(src)
  return true
 } catch {
  return false
 }
}

export function playSfx(ctx, key, masterVolume, opts = {}) {
 if (!ctx || !masterVolume) return false
 const cfg = getSfxConfig(key)
 if (!cfg) return false
 const custom = customBuffers.get(key)
 if (custom?.buffer && opts.forceIndex == null) {
  return startBuffer(ctx, custom.buffer, masterVolume * cfg.volume * (opts.gainScale ?? 1), (cfg.rate || 1) * (opts.rateScale ?? 1), opts)
 }
 const files = cfg.files || []
 if (!files.length) return false
 let idx = 0
 if (opts.forceIndex != null) {
  idx = Math.max(0, Math.min(files.length - 1, opts.forceIndex | 0))
 } else if (cfg.mode === 'fixed') {
  idx = Math.max(0, Math.min(files.length - 1, cfg.active | 0))
 } else if (cfg.mode === 'streak') {
  idx = Math.max(0, Math.min(files.length - 1, ((opts.streak || 1) | 0) - 1))
 } else {
  const prev = lastPicked.get(key) ?? -1
  idx = Math.floor(Math.random() * files.length)
  if (files.length > 1 && idx === prev) idx = (idx + 1) % files.length
  lastPicked.set(key, idx)
 }
 const url = files[idx]
 const buf = buffers.get(url)
 if (!buf) { primeSfx(ctx); return false }
 const jitter = opts.noJitter ? 0 : (Math.random() - 0.5) * 0.04
 const rate = (cfg.rate || 1) * (opts.rateScale ?? 1) + jitter
 return startBuffer(ctx, buf, masterVolume * cfg.volume * (opts.gainScale ?? 1), rate, opts)
}

export function playHitSfx(ctx, data, volume) {
 if (data?.type === 'drop') return playSfx(ctx, 'drop', volume)
 if (data?.type === 'net') return playSfx(ctx, 'net', volume)
 if(data?.type==='clear'&&!data.counter&&!data.ultimate)return playSfx(ctx,'hit_light',volume,{rateScale:1.16,gainScale:.82+.10*(data.charge||0)})
 if(data?.type==='drive'&&!data.counter&&!data.ultimate)return playSfx(ctx,'hit_drive',volume,{gainScale:1.03})
 const strong = ['smash', 'ultimate'].includes(data?.type) || !!data?.counter || !!data?.ultimate
 return playSfx(ctx, strong ? (data?.q === 'perfect' ? 'hit_perfect_smash' : 'hit_heavy') : 'hit_light', volume, {
  gainScale: strong && data?.q === 'perfect' ? 1.12 : 1,
 })
}

export function playScoreSfx(ctx, streak, volume) {
 return playSfx(ctx, 'score_streak', volume, {streak, noJitter: true})
}

export {SFX_SHEET}
