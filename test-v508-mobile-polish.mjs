import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mobileChargeBounds,createMenuPause} from './dist/mobile-hud-config.mjs';
import {skillProgress} from './dist/mobile-controls.mjs';
import {Match} from './dist/engine.mjs';
import {DASH_BALANCE} from './dist/gd-config.mjs';
for(const [width,height] of [[667,320],[844,390],[1106,447],[932,430]]){
 const safe={left:12,top:0,right:width-12,bottom:height};
 for(const x of [width*.2,width*.5,width*.8]){
  const head={x,y:height*.6},foot={x,y:height*.7};
  const a=mobileChargeBounds(head,foot,safe);
  assert(a.size/2+a.x-x<height*.085,'arc stays adjacent');
  assert.equal(a.y,(head.y+foot.y)/2);
  const b=mobileChargeBounds({x:x+10,y:head.y},{x:x+10,y:foot.y},safe);
  assert(Math.abs(b.x-a.x-10)<.00001,'arc tracks hero movement');
 }
}
const pause=createMenuPause(),m=new Match([0,1],'ai');
assert.equal(pause(true,m,true),true);assert(m.paused);
const t=m.time;m.update(.2,[[0,0],[0,0]]);assert.equal(m.time,t);
pause(false,m,false);assert.equal(m.paused,false);
m.paused=true;assert.equal(pause(true,m,true),false);pause(false,m,false);assert(m.paused,'preexisting pause not released');
m.paused=false;assert.equal(pause(true,m,false),false);assert(!m.paused,'online not paused');
const other=new Match([0,1],'ai');pause(true,m,true);other.paused=true;pause(false,other,false);assert(other.paused,'menu cannot resume another match');
for(const n of [0,.25,.5,.75,1]){
 const p=skillProgress({rage:n*100,charges:0,dashMax:DASH_BALANCE.maxCharges,recharge:(1-n)*DASH_BALANCE.cooldown,dashCooldown:DASH_BALANCE.cooldown});
 assert(Math.abs(p.ult-n)<1e-8);assert(Math.abs(p.dash-n)<1e-8);
}
assert.equal(skillProgress({charges:DASH_BALANCE.maxCharges,dashMax:DASH_BALANCE.maxCharges}).dash,1);
const game=readFileSync('dist/game.mjs','utf8'),css=readFileSync('dist/mobile.css','utf8');
assert.match(game,/dashMax:DASH_BALANCE.maxCharges,recharge:p\?\.recharge/);
assert.match(game,/mode!=='online'&&match\?\.phase!=='over'/);
assert.match(css,/\.sl-mobile-match #app #hud #celebrationPrompt\{display:none!important\}/);
assert.match(css,/\.sl-mobile-match #app:has\(#hud:not\(\[hidden\]\)\) #hud \.score-top \.fighter/);
console.log('PASS V5.0.8: hero-linked charge, local-only menu pause, pause ownership, authoritative skill fills, one celebration prompt, score-only HUD');
