import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as gd from './dist/gd-config.mjs'
import * as skills from './dist/skill-balance.mjs'
import * as charge from './dist/charge-config.mjs'
import * as lab from './dist/lab-balance.mjs'
import * as shots from './dist/shot-feel.mjs'
import {Match} from './dist/engine.mjs'

const legacy = [
  [skills, 'RALLY_PACE FLOW_BALANCE DASH_BALANCE DASH_FEEL VFX_BALANCE SKILL_BALANCE HERO_BALANCE RAGE_BALANCE ULT_BALANCE SMASH_FEEL CONTACT_FEEL MOVEMENT_FEEL DEFENSE_FEEL J_BALANCE'],
  [charge, 'CHARGE_DEFAULTS CHARGE_FIELDS'], [lab, 'LAB_BALANCE LAB_FIELDS'], [shots, 'SHOT_FEEL'],
]
for (const [module, names] of legacy) {
  for (const key of names.split(' ')) {
    assert.ok(gd[key], key)
    assert.equal(module[key], gd[key], key)
    assert.equal(gd.GD_CONFIG[key], gd[key], key)
  }
}
assert.deepEqual(gd.SMASH_STAMINA_BALANCE, {
  chainCosts:[18,24,30], regenDelay:.8, chainResetSec:2.6, minStaminaToSmash:10,
})

const near = (actual, expected) => assert.ok(Math.abs(actual-expected)<1e-8, `${actual} != ${expected}`)
const match = new Match()
const p = match.p[0]
function hit(key, power=0) {
  // Present a legal high return and use the real player action path.
  match.phase='rally'
  match.ball={from:1,type:'clear',x:p.x,z:p.z,y:1.85}
  p.recovery=0
  assert.equal(match.action(0,key,power),true)
}
for (const [index,cost] of [18,24,30,30].entries()) {
  p.stamina=100
  hit(5)
  assert.equal(p.stamina,100-cost)
  assert.equal(p.smashChain,index+1)
  assert.equal(p.staminaRegenDelay,.8)
}
match.update(.79)
assert.equal(p.stamina,70)
near(p.staminaRegenDelay,.01)
match.update(.02)
near(p.stamina,70+.01*13)
hit(4,.8)
assert.equal(p.smashChain,0)
p.stamina=100
hit(5)
assert.equal(p.stamina,82)
match.phase='serve'
match.update(2.6)
assert.equal(p.smashChain,0)
hit(5)
match.resetPoint()
assert.equal(p.smashChain,0)

const defaults=gd.getGdConfigSnapshot()
try {
  const snapshot=gd.applyGdOverrides({SMASH_STAMINA_BALANCE:{chainCosts:[25],regenDelay:1}})
  snapshot.SMASH_STAMINA_BALANCE.chainCosts[0]=0
  p.stamina=100
  hit(5)
  assert.equal(p.stamina,75)
  assert.equal(p.staminaRegenDelay,1)
  gd.useOnlineGdDefaults(true)
  assert.deepEqual(gd.getGdConfigSnapshot(),defaults)
  gd.useOnlineGdDefaults(false)
  assert.equal(gd.SMASH_STAMINA_BALANCE.chainCosts[0],25)
} finally {
  assert.deepEqual(gd.resetGdOverrides(),defaults)
}

const stored = new Map()
globalThis.window = {localStorage:{
  getItem:key=>stored.get(key)??null,
  setItem:(key,value)=>stored.set(key,value),
  removeItem:key=>stored.delete(key),
}}
try {
  const browserGd=await import('./dist/gd-config.mjs?mock-browser')
  browserGd.applyGdOverrides({DASH_BALANCE:{cooldown:3}})
  assert.ok(stored.has('sl_gd_config_v411'))
  const reloaded=await import('./dist/gd-config.mjs?mock-reload')
  assert.equal(reloaded.DASH_BALANCE.cooldown,3)
  reloaded.resetGdOverrides()
  assert.equal(stored.size,0)
} finally {
  delete globalThis.window
}

const html=readFileSync(new URL('./dist/index.html',import.meta.url),'utf8')
const nav=html.match(/<header>.*?<div class="nav" id="matchMenuPanel">(.*?)<\/div><\/header>/s)[1]
const buttons=[...nav.matchAll(/<button id="([^"]+)"([^>]*)>/g)]
assert.deepEqual(buttons.filter(([, ,attributes])=>!attributes.includes('hidden')).map(([,id])=>id), ['music','help','gdHub','settings'])
assert.deepEqual(buttons.map(([,id])=>id).filter(id=>id!=='help'), ['music','gdHub','settings','pause','home'])

assert.match(html, /ui411-comic\.css[^>]*>/)
assert.match(html, /game\.mjs\?v=5\.0\.5-zoom\.1/)
assert.match(html, /V5\.0\.5-zoom\.1 \u00b7 MOBILE TEST/)
assert.match(html, /id="matchMenuToggle"[^>]*aria-expanded="false"[^>]*aria-controls="matchMenuPanel"/)
assert.match(html, /id="initialLoading"/)
assert.match(html, /initial-loading\.mjs\?v=4\.11\.3/)
assert.match(html, /id="trainingMenu"/)
assert.match(html, /id="tutorialCard"[^>]*>.*?mode-tutorial-v2\.webp/)
assert.match(html, /id="practiceCard"[^>]*>.*?mode-training-v2\.webp/)
const game=readFileSync(new URL('./dist/game.mjs',import.meta.url),'utf8')
assert.match(game, /mountGdHub\(\$\('gdHubBody'\)/)
assert.match(game, /\$\('beginTutorial'\)\.onclick=beginTutorial/)
assert.match(game, /\$\('help'\)\.hidden=inMatch/)
assert.match(game, /\$\('pause'\)\.hidden=\$\('home'\)\.hidden=!inMatch/)
assert.equal(gd.CHARGE_DEFAULTS.maxSeconds,.75)
assert.equal(gd.CHARGE_DEFAULTS.smashMaxSeconds,.9)
const chargeFile=JSON.parse(readFileSync(new URL('./dist/charge-attack-config.json',import.meta.url),'utf8'))
for(const key of ['maxSeconds','smashMaxSeconds'])assert.equal(chargeFile[key],gd.CHARGE_DEFAULTS[key])
console.log('PASS V4.11.4 master config, stamina chain, header, loading, and Training Hub')

