// Shuttle Legends — Verification Suite for Server-Persisted AI Stats & Sync-to-Product
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {AI_PROFILES} from './dist/engine.mjs'
import {createServer} from './server.mjs'

const SECRET = 'ai_sync_admin_secret_2026'
const tmpDir = mkdtempSync(join(tmpdir(), 'sl-ai-cfg-'))
const stgFile = join(tmpDir, 'stg-ai.json')
const prodFile = join(tmpDir, 'prod-ai.json')

// Spin up simulated Product server + Staging server
const prodServer = createServer({
 analytics: {adminToken: SECRET, env: 'prod', build: '4.11.4'},
 aiConfig: {env: 'prod', adminToken: SECRET, filePath: prodFile},
})
prodServer.listen(0, '127.0.0.1')
await once(prodServer, 'listening')
const prodBase = `http://127.0.0.1:${prodServer.address().port}`

const stgServer = createServer({
 analytics: {adminToken: SECRET, env: 'stg-pc', build: '4.11.4'},
 aiConfig: {
  env: 'stg-pc',
  adminToken: SECRET,
  filePath: stgFile,
  productSyncUrl: prodBase,
  productAdminToken: SECRET,
 },
})
stgServer.listen(0, '127.0.0.1')
await once(stgServer, 'listening')
const stgBase = `http://127.0.0.1:${stgServer.address().port}`

try {
 // 1. Public GET /api/ai-config returns baseline AI_PROFILES
 const r0 = await fetch(`${stgBase}/api/ai-config`)
 assert.equal(r0.status, 200)
 const d0 = await r0.json()
 assert.equal(d0.ok, true)
 assert.equal(d0.hasOverrides, false)
 assert.equal(d0.profiles.easy.reaction, AI_PROFILES.easy.reaction)

 // 2. Unauthorized PUT /api/ai-config & POST /api/ai-config/sync-product are rejected (401)
 const unauthPut = await fetch(`${stgBase}/api/ai-config`, {
  method: 'PUT',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({profiles: {easy: {reaction: 0.35}}}),
 })
 assert.equal(unauthPut.status, 401)

 const unauthSync = await fetch(`${stgBase}/api/ai-config/sync-product`, {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({}),
 })
 assert.equal(unauthSync.status, 401)

 // 3. Authorized PUT /api/ai-config saves & clamps values strictly to AI_LIMITS
 const putRes = await fetch(`${stgBase}/api/ai-config`, {
  method: 'PUT',
  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${SECRET}`},
  body: JSON.stringify({
   profiles: {
    easy: {reaction: 0.38, smash: 0.33, speed: 9.99}, // speed 9.99 must clamp to 1.5!
    hard: {reaction: 0.001, cross: 0.95}, // reaction 0.001 must clamp to 0.03!
   },
  }),
 })
 assert.equal(putRes.status, 200)
 const putData = await putRes.json()
 assert.equal(putData.ok, true)
 assert.equal(putData.profiles.easy.reaction, 0.38)
 assert.equal(putData.profiles.easy.smash, 0.33)
 assert.equal(putData.profiles.easy.speed, 1.5)
 assert.equal(putData.profiles.hard.reaction, 0.03)
 assert.equal(putData.profiles.hard.cross, 0.95)

 // Verify GET on Staging reflects saved profiles, while Product still has defaults before sync
 const prodBefore = await (await fetch(`${prodBase}/api/ai-config`)).json()
 assert.equal(prodBefore.hasOverrides, false)

 // 4. POST /api/ai-config/sync-product pushes Staging AI profiles directly to Product!
 const syncRes = await fetch(`${stgBase}/api/ai-config/sync-product`, {
  method: 'POST',
  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${SECRET}`},
  body: JSON.stringify({}),
 })
 assert.equal(syncRes.status, 200)
 const syncData = await syncRes.json()
 assert.equal(syncData.ok, true)
 assert.equal(syncData.version, putData.version)
 assert.ok(syncData.syncedTargets.some(t => t.startsWith('product_http:')))

 // Verify Product server immediately serves the exact synced AI profiles!
 const prodAfter = await (await fetch(`${prodBase}/api/ai-config`)).json()
 assert.equal(prodAfter.hasOverrides, true)
 assert.equal(prodAfter.version, putData.version)
 assert.deepEqual(prodAfter.profiles, putData.profiles)

 // 5. Reset restores defaults cleanly
 const resetRes = await fetch(`${stgBase}/api/ai-config`, {
  method: 'PUT',
  headers: {'Content-Type': 'application/json', Authorization: `Bearer ${SECRET}`},
  body: JSON.stringify({reset: true}),
 })
 assert.equal(resetRes.status, 200)
 const afterReset = await (await fetch(`${stgBase}/api/ai-config`)).json()
 assert.equal(afterReset.hasOverrides, false)

 // 6. Unconfigured Production server must reject anonymous PUT /api/ai-config (503 fail-closed)
 const uncfgProd = createServer({
  analytics: {adminToken: '', env: 'prod', build: '4.11.4'},
  aiConfig: {env: 'prod', adminToken: '', filePath: join(tmpDir, 'uncfg-prod.json')},
 })
 uncfgProd.listen(0, '127.0.0.1')
 await once(uncfgProd, 'listening')
 try {
  const uncfgBase = `http://127.0.0.1:${uncfgProd.address().port}`
  const meta = await (await fetch(`${uncfgBase}/api/ai-config`)).json()
  assert.equal(meta.authRequired, true)
  const blocked = await fetch(`${uncfgBase}/api/ai-config`, {
   method: 'PUT',
   headers: {'Content-Type': 'application/json'},
   body: JSON.stringify({profiles: {easy: {reaction: 0.05}}}),
  })
  assert.equal(blocked.status, 503)
 } finally {
  uncfgProd.close()
 }

 console.log('PASS AI Stats Server Persistence, Clamping, Admin Auth, and Direct Staging -> Product Sync!')
} finally {
 stgServer.close()
 prodServer.close()
 rmSync(tmpDir, {recursive: true, force: true})
}
