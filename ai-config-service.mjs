// Shuttle Legends — Server-Persisted AI Stats & Sync-to-Product Service
// Zero external dependencies (Node >= 18). Validates strictly against AI_LIMITS from dist/engine.mjs.

import {createHash, timingSafeEqual} from 'node:crypto'
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, resolve} from 'node:path'
import {AI_LIMITS, AI_PROFILES, aiProfile} from './dist/engine.mjs'

const DIFFICULTIES = ['easy', 'normal', 'hard']
const MAX_BODY_BYTES = 32_768
const COOKIE_NAME = 'sl_analytics_admin'

export function cloneDefaultAiProfiles() {
 return {
  easy: {...AI_PROFILES.easy},
  normal: {...AI_PROFILES.normal},
  hard: {...AI_PROFILES.hard},
 }
}

export function sanitizeAiProfiles(input, base = AI_PROFILES) {
 const out = {}
 for (const d of DIFFICULTIES) {
  const merged = {...(base?.[d] || AI_PROFILES[d]), ...(input?.[d] && typeof input[d] === 'object' ? input[d] : {})}
  const clean = aiProfile(d, merged)
  for (const k of Object.keys(clean)) {
   clean[k] = +Number(clean[k]).toFixed(4)
  }
  out[d] = clean
 }
 return out
}

export function computeAiConfigVersion(profiles) {
 const canonical = JSON.stringify(
  DIFFICULTIES.map(d => [d, Object.keys(AI_PROFILES[d]).sort().map(k => [k, profiles[d][k]])])
 )
 return createHash('sha256').update(canonical).digest('hex').slice(0, 10)
}

function safeEqual(a, b) {
 if (typeof a !== 'string' || typeof b !== 'string') return false
 const ba = Buffer.from(a, 'utf8')
 const bb = Buffer.from(b, 'utf8')
 if (!ba.length || ba.length !== bb.length) return false
 return timingSafeEqual(ba, bb)
}

function readJson(req) {
 return new Promise((resolvePromise, reject) => {
  const chunks = []
  let size = 0
  req.on('data', c => {
   size += c.length
   if (size > MAX_BODY_BYTES) {
    reject(Object.assign(new Error('Payload too large'), {status: 413}))
    req.destroy()
    return
   }
   chunks.push(c)
  })
  req.on('end', () => {
   try {
    const raw = Buffer.concat(chunks).toString('utf8')
    resolvePromise(raw ? JSON.parse(raw) : {})
   } catch {
    reject(Object.assign(new Error('Invalid JSON'), {status: 400}))
   }
  })
  req.on('error', reject)
 })
}

function sendJson(res, status, data) {
 const body = JSON.stringify(data)
 res.writeHead(status, {
  'Content-Type': 'application/json; charset=utf-8',
  'Content-Length': Buffer.byteLength(body),
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
 })
 res.end(body)
}

// ---------------------------------------------------------------------------
// Pluggable Durable Config Stores (Supabase PostgREST, Neon HTTPS SQL, Local File, Memory)
// ---------------------------------------------------------------------------

class MemoryAiConfigBackend {
 constructor(mode = 'memory_ephemeral') {
  this.mode = mode
  this.durable = false
  this.records = new Map()
 }
 async read(envKey) {
  return this.records.get(envKey) || null
 }
 async write(envKey, record) {
  this.records.set(envKey, record)
  return record
 }
}

class FileAiConfigBackend {
 constructor(filePath) {
  this.filePath = resolve(filePath)
  this.mode = 'local_json_file'
  this.durable = true
 }
 _loadAll() {
  if (!existsSync(this.filePath)) return {}
  try { return JSON.parse(readFileSync(this.filePath, 'utf8')) || {} } catch { return {} }
 }
 async read(envKey) {
  const all = this._loadAll()
  return all[envKey] || null
 }
 async write(envKey, record) {
  const all = this._loadAll()
  all[envKey] = record
  mkdirSync(dirname(this.filePath), {recursive: true})
  writeFileSync(this.filePath, JSON.stringify(all, null, 2) + '\n', 'utf8')
  return record
 }
}

class SupabaseAiConfigBackend {
 constructor({url, apiKey, table = 'sl_runtime_config', fetcher = globalThis.fetch}) {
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
 async read(envKey) {
  const key = 'ai_profiles:' + envKey
  const res = await this.fetcher(`${this.baseUrl}?config_key=eq.${encodeURIComponent(key)}&select=*&limit=1`, {
   method: 'GET',
   headers: this.headers(),
   signal: AbortSignal.timeout(8_000),
  })
  if (!res.ok) throw new Error('Supabase config read HTTP ' + res.status)
  const rows = await res.json()
  if (!rows?.length) return null
  const r = rows[0]
  return {
   profiles: r.payload?.profiles || r.payload,
   version: r.version,
   updatedAt: Number(r.updated_at) || Date.now(),
  }
 }
 async write(envKey, record) {
  const key = 'ai_profiles:' + envKey
  const res = await this.fetcher(`${this.baseUrl}?on_conflict=config_key`, {
   method: 'POST',
   headers: this.headers({Prefer: 'resolution=merge-duplicates,return=minimal'}),
   body: JSON.stringify([{
    config_key: key,
    version: record.version,
    updated_at: record.updatedAt,
    payload: {profiles: record.profiles},
   }]),
   signal: AbortSignal.timeout(8_000),
  })
  if (!res.ok) throw new Error('Supabase config write HTTP ' + res.status)
  return record
 }
}

class NeonAiConfigBackend {
 constructor({httpUrl, connectionString, fetcher = globalThis.fetch}) {
  this.httpUrl = httpUrl
  this.connectionString = connectionString
  this.fetcher = fetcher
  this.mode = 'neon_http_postgres'
  this.durable = true
  this.ready = false
 }
 async sql(query, params = []) {
  const res = await this.fetcher(this.httpUrl, {
   method: 'POST',
   headers: {'Content-Type': 'application/json', 'Neon-Connection-String': this.connectionString},
   body: JSON.stringify({query, params}),
   signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error('Neon config SQL HTTP ' + res.status)
  return await res.json()
 }
 async ensureTable() {
  if (this.ready) return
  await this.sql(
   `CREATE TABLE IF NOT EXISTS sl_runtime_config (
     config_key TEXT PRIMARY KEY,
     version TEXT NOT NULL,
     updated_at BIGINT NOT NULL,
     payload JSONB NOT NULL
    );`
  )
  this.ready = true
 }
 async read(envKey) {
  await this.ensureTable()
  const key = 'ai_profiles:' + envKey
  const r = await this.sql(`SELECT version, updated_at, payload FROM sl_runtime_config WHERE config_key = $1 LIMIT 1`, [key])
  if (!r?.rows?.length) return null
  const row = r.rows[0]
  const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload
  return {
   profiles: payload?.profiles || payload,
   version: row.version,
   updatedAt: Number(row.updated_at) || Date.now(),
  }
 }
 async write(envKey, record) {
  await this.ensureTable()
  const key = 'ai_profiles:' + envKey
  await this.sql(
   `INSERT INTO sl_runtime_config (config_key, version, updated_at, payload)
    VALUES ($1, $2, $3, $4::jsonb)
    ON CONFLICT (config_key) DO UPDATE
    SET version = EXCLUDED.version, updated_at = EXCLUDED.updated_at, payload = EXCLUDED.payload`,
   [key, record.version, record.updatedAt, JSON.stringify({profiles: record.profiles})]
  )
  return record
 }
}

export function createAiConfigBackend(options = {}) {
 if (options.backend) return options.backend
 const supaUrl = options.supabaseUrl ?? process.env.ANALYTICS_SUPABASE_URL
 const supaKey = options.supabaseKey ?? process.env.ANALYTICS_SUPABASE_KEY
 if (supaUrl && supaKey) {
  return new SupabaseAiConfigBackend({url: supaUrl, apiKey: supaKey, fetcher: options.fetcher})
 }
 const neonHttp = options.neonHttpUrl ?? process.env.ANALYTICS_NEON_HTTP_URL
 const neonConn = options.databaseUrl ?? process.env.ANALYTICS_DATABASE_URL
 if (neonHttp && neonConn) {
  return new NeonAiConfigBackend({httpUrl: neonHttp, connectionString: neonConn, fetcher: options.fetcher})
 }
 const isRender = String(options.isRender ?? process.env.RENDER ?? '').toLowerCase() === 'true'
 const persistentMounted = String(options.persistentMounted ?? process.env.ANALYTICS_PERSISTENT_DISK_MOUNTED ?? '').toLowerCase() === 'true'
 const filePath = options.filePath ?? process.env.AI_CONFIG_FILE_PATH
 if (filePath && (!isRender || persistentMounted)) {
  return new FileAiConfigBackend(filePath)
 }
 return new MemoryAiConfigBackend(isRender ? 'render_ephemeral_blocked_memory_only' : 'memory_ephemeral')
}

export function createAiConfigService(options = {}) {
 const env = String(options.env ?? process.env.ANALYTICS_ENV ?? 'stg-pc').trim()
 const backend = createAiConfigBackend(options)
 const fetcher = options.fetcher ?? globalThis.fetch
 const nowFn = options.now ?? (() => Date.now())

 // Seed from optional dist/ai-profiles.json if present, else AI_PROFILES
 let seedProfiles = cloneDefaultAiProfiles()
 if (options.seedFilePath && existsSync(options.seedFilePath)) {
  try {
   seedProfiles = sanitizeAiProfiles(JSON.parse(readFileSync(options.seedFilePath, 'utf8')))
  } catch {}
 }

 let state = {
  profiles: seedProfiles,
  version: computeAiConfigVersion(seedProfiles),
  updatedAt: null,
  loadedFromBackend: false,
  lastBackendCheckAt: 0,
 }

 async function ensureLoaded(force = false) {
  const now = nowFn()
  if (state.loadedFromBackend && !force && (!backend.durable || now - state.lastBackendCheckAt < 15_000)) {
   return state
  }
  state.lastBackendCheckAt = now
  try {
   const saved = await backend.read(env)
   if (saved?.profiles) {
    const clean = sanitizeAiProfiles(saved.profiles)
    state = {
     profiles: clean,
     version: computeAiConfigVersion(clean),
     updatedAt: saved.updatedAt || now,
     loadedFromBackend: true,
     lastBackendCheckAt: now,
    }
    return state
   }
  } catch {}
  state.loadedFromBackend = true
  return state
 }

 function getRequiredToken() {
  return String(
   options.adminToken ??
   process.env.AI_CONFIG_ADMIN_TOKEN ??
   process.env.ANALYTICS_ADMIN_TOKEN ??
   ''
  ).trim()
 }

 function extractProvidedToken(req, bodyToken) {
  const auth = String(req.headers.authorization || '')
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim()
  if (typeof bodyToken === 'string' && bodyToken.trim()) return bodyToken.trim()
  return ''
 }

 function authorizeWrite(req, bodyToken, {requireConfiguredToken = false, checkCookieAuth = null} = {}) {
  const configured = getRequiredToken()
  if (!configured) {
   if (requireConfiguredToken) {
    return {ok: false, status: 503, error: 'Chưa cấu hình AI_CONFIG_ADMIN_TOKEN / ANALYTICS_ADMIN_TOKEN trên server để xác thực quyền đồng bộ.'}
   }
   return {ok: true, tokenUsed: extractProvidedToken(req, bodyToken)}
  }
  const provided = extractProvidedToken(req, bodyToken)
  if (provided && safeEqual(provided, configured)) return {ok: true, tokenUsed: provided}
  if (typeof checkCookieAuth === 'function' && checkCookieAuth(req)?.ok) return {ok: true, tokenUsed: configured}
  return {ok: false, status: 401, error: 'Yêu cầu Token quản trị hợp lệ (AI_CONFIG_ADMIN_TOKEN / ANALYTICS_ADMIN_TOKEN).'}
 }

 async function commitProfilesToGithub(branch, record, sourceLabel) {
  const ghToken = String(options.githubSyncToken ?? process.env.GITHUB_SYNC_TOKEN ?? '').trim()
  if (!ghToken || !branch) return {skipped: true}
  const ghRepo = String(options.githubRepo ?? process.env.GITHUB_REPO ?? 'shintuken/Badminton_game').trim()
  const apiUrl = `https://api.github.com/repos/${ghRepo}/contents/dist/ai-profiles.json`
  const ghHeaders = {
   Authorization: `Bearer ${ghToken}`,
   Accept: 'application/vnd.github+json',
   'User-Agent': 'ShuttleLegends-AIConfigSync/1.0',
  }
  let existingSha
  const getRes = await fetcher(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
   method: 'GET',
   headers: ghHeaders,
   signal: AbortSignal.timeout(10_000),
  })
  if (getRes.ok) existingSha = (await getRes.json())?.sha
  const contentB64 = Buffer.from(JSON.stringify(record.profiles, null, 2) + '\n', 'utf8').toString('base64')
  const putRes = await fetcher(apiUrl, {
   method: 'PUT',
   headers: {...ghHeaders, 'Content-Type': 'application/json'},
   body: JSON.stringify({
    message: `chore(ai-balance): update AI profiles #${record.version} (${sourceLabel})`,
    content: contentB64,
    branch,
    ...(existingSha ? {sha: existingSha} : {}),
   }),
   signal: AbortSignal.timeout(12_000),
  })
  if (!putRes.ok) throw new Error(`GitHub commit (${ghRepo}@${branch}) HTTP ${putRes.status}`)
  const data = await putRes.json().catch(() => ({}))
  return {
   ok: true,
   target: `github:${ghRepo}@${branch}:dist/ai-profiles.json`,
   commitSha: data?.commit?.sha?.slice(0, 7) || null,
  }
 }

 async function saveProfiles(nextInput, {reset = false, commitToOwnBranch = false} = {}) {
  await ensureLoaded()
  const clean = reset
   ? cloneDefaultAiProfiles()
   : sanitizeAiProfiles(nextInput, state.profiles)
  const record = {
   profiles: clean,
   version: computeAiConfigVersion(clean),
   updatedAt: nowFn(),
  }
  await backend.write(env, record)
  state = {
   ...record,
   loadedFromBackend: true,
   lastBackendCheckAt: record.updatedAt,
  }
  let githubCommit = null
  if (commitToOwnBranch && env !== 'prod') {
   const ownBranch = String(
    options.githubStagingBranch ??
    process.env.GITHUB_STAGING_BRANCH ??
    (env === 'stg-mobile' ? 'feature/mobile' : 'develop')
   ).trim()
   try {
    const res = await commitProfilesToGithub(ownBranch, record, env)
    if (res?.ok) githubCommit = res
   } catch {}
  }
  return {...state, githubCommit}
 }

 async function syncToProduct({profilesInput = null, providedToken = ''} = {}) {
  // If caller sent latest slider values, persist them to Staging first so Staging & Product match
  const current = profilesInput ? await saveProfiles(profilesInput, {commitToOwnBranch: true}) : await ensureLoaded()
  const record = {
   profiles: current.profiles,
   version: current.version,
   updatedAt: nowFn(),
  }
  const syncedTargets = []
  const errors = []

  // Channel 1: Shared Durable DB (Supabase / Neon) -> write 'prod' key directly
  if (backend.durable && (backend.mode === 'supabase_postgrest_postgres' || backend.mode === 'neon_http_postgres')) {
   try {
    await backend.write('prod', record)
    syncedTargets.push(`shared_db:${backend.mode} (key=ai_profiles:prod)`)
   } catch (err) {
    errors.push(`Shared DB lỗi: ${err.message}`)
   }
  }

  // Channel 2: Direct HTTP Push to Product Server (defaults to shuttle-legends-play.onrender.com when token is available)
  const defaultProdUrl = env === 'prod' ? '' : 'https://shuttle-legends-play.onrender.com'
  const productUrl = String(options.productSyncUrl ?? process.env.PRODUCT_SYNC_URL ?? defaultProdUrl).trim().replace(/\/+$/, '')
  const productToken = String(
   options.productAdminToken ??
   process.env.PRODUCT_ADMIN_TOKEN ??
   providedToken ??
   getRequiredToken()
  ).trim()

  if (productUrl && productToken) {
   try {
    const res = await fetcher(`${productUrl}/api/ai-config`, {
     method: 'PUT',
     headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${productToken}`,
     },
     body: JSON.stringify({profiles: record.profiles, sourceEnv: env}),
     signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) {
     let detail = `HTTP ${res.status}`
     try { detail = (await res.json())?.error || detail } catch {}
     errors.push(`Product API (${productUrl}) từ chối: ${detail}`)
    } else {
     const remote = await res.json()
     syncedTargets.push(`product_http:${productUrl} (version=${remote.version || record.version})`)
    }
   } catch (err) {
    errors.push(`Không kết nối được Product API (${productUrl}): ${err.message}`)
   }
  }

  // Channel 3: GitHub Contents API Commit to main (dist/ai-profiles.json) -> permanent across Render restarts
  const ghBranch = String(options.githubBranch ?? process.env.GITHUB_SYNC_BRANCH ?? 'main').trim()
  try {
   const ghRes = await commitProfilesToGithub(ghBranch, record, `sync from ${env}`)
   if (ghRes?.ok) {
    syncedTargets.push(ghRes.target + (ghRes.commitSha ? ` (${ghRes.commitSha})` : ''))
   }
  } catch (err) {
   errors.push(err.message)
  }

  if (syncedTargets.length === 0) {
   return {
    ok: false,
    status: errors.length ? 502 : 412,
    error: errors.length
     ? errors.join(' | ')
     : 'Chưa cấu hình kênh đồng bộ Product trên server Staging. Cần cấu hình ít nhất 1 trong 3: (1) PRODUCT_SYNC_URL + PRODUCT_ADMIN_TOKEN, (2) DB chung ANALYTICS_SUPABASE_URL / ANALYTICS_NEON_HTTP_URL, hoặc (3) GITHUB_SYNC_TOKEN.',
    version: record.version,
   }
  }

  return {
   ok: true,
   status: 200,
   version: record.version,
   syncedAt: record.updatedAt,
   syncedTargets,
   warnings: errors,
   profiles: record.profiles,
  }
 }

 async function handleHttp(req, res, {checkCookieAuth = null} = {}) {
  const parsed = new URL(req.url, 'http://localhost')
  const pathname = parsed.pathname

  if (pathname === '/api/ai-config') {
   if (req.method === 'GET' || req.method === 'HEAD') {
    const cur = await ensureLoaded()
    const defaultsVersion = computeAiConfigVersion(cloneDefaultAiProfiles())
    const payload = JSON.stringify({
     ok: true,
     env,
     version: cur.version,
     updatedAt: cur.updatedAt,
     hasOverrides: cur.version !== defaultsVersion,
     authRequired: env === 'prod' || !!getRequiredToken(),
     storageMode: backend.mode,
     durable: backend.durable,
     limits: AI_LIMITS,
     defaults: cloneDefaultAiProfiles(),
     profiles: cur.profiles,
    })
    res.writeHead(200, {
     'Content-Type': 'application/json; charset=utf-8',
     'Content-Length': Buffer.byteLength(payload),
     'Cache-Control': 'no-store',
     'X-Content-Type-Options': 'nosniff',
    })
    res.end(req.method === 'HEAD' ? undefined : payload)
    return true
   }
   if (req.method === 'PUT' || req.method === 'POST') {
    let body
    try { body = await readJson(req) } catch (err) {
     sendJson(res, err.status || 400, {ok: false, error: err.message || 'bad_json'})
     return true
    }
    const auth = authorizeWrite(req, body?.token, {requireConfiguredToken: env === 'prod', checkCookieAuth})
    if (!auth.ok) {
     sendJson(res, auth.status, {ok: false, error: auth.error})
     return true
    }
    // Support either { reset: true }, { difficulty: 'easy', profile: {...} }, or { profiles: { easy, normal, hard } }
    let nextInput = body?.profiles
    if (!nextInput && body?.difficulty && DIFFICULTIES.includes(body.difficulty) && body?.profile) {
     nextInput = {[body.difficulty]: body.profile}
    }
    if (!body?.reset && (!nextInput || typeof nextInput !== 'object')) {
     sendJson(res, 400, {ok: false, error: 'Thiếu dữ liệu profiles hợp lệ.'})
     return true
    }
    try {
     const saved = await saveProfiles(nextInput, {reset: !!body?.reset, commitToOwnBranch: true})
     sendJson(res, 200, {
      ok: true,
      env,
      version: saved.version,
      updatedAt: saved.updatedAt,
      storageMode: backend.mode,
      durable: backend.durable || !!saved.githubCommit,
      githubCommit: saved.githubCommit || null,
      profiles: saved.profiles,
     })
    } catch (err) {
     sendJson(res, 500, {ok: false, error: 'Không thể ghi cấu hình AI vào kho lưu trữ: ' + err.message})
    }
    return true
   }
   res.writeHead(405, {Allow: 'GET, HEAD, PUT, POST'}).end()
   return true
  }

  if (pathname === '/api/ai-config/sync-product') {
   if (req.method !== 'POST') {
    res.writeHead(405, {Allow: 'POST'}).end()
    return true
   }
   let body
   try { body = await readJson(req) } catch (err) {
    sendJson(res, err.status || 400, {ok: false, error: err.message || 'bad_json'})
    return true
   }
   const auth = authorizeWrite(req, body?.token, {
    requireConfiguredToken: !!(options.requireAuthForSync ?? true) && !options.allowUnauthenticatedSyncInDev,
    checkCookieAuth,
   })
   if (!auth.ok) {
    sendJson(res, auth.status, {ok: false, error: auth.error})
    return true
   }
   const result = await syncToProduct({
    profilesInput: body?.profiles || null,
    providedToken: auth.tokenUsed,
   })
   sendJson(res, result.status, result)
   return true
  }

  return false
 }

 return {
  env,
  backend,
  getProfiles: async () => (await ensureLoaded()).profiles,
  saveProfiles,
  syncToProduct,
  handleHttp,
 }
}
