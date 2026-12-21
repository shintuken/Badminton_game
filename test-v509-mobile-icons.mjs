import assert from 'node:assert/strict';
import {MOBILE_ACTION_ICONS,skillProgress} from './dist/mobile-controls.mjs';
import {readFileSync} from 'node:fs';
assert.deepEqual(Object.keys(MOBILE_ACTION_ICONS),['clear','smash','dash','ult']);
for (const svg of Object.values(MOBILE_ACTION_ICONS)) {
 assert.match(svg,/viewBox="0 0 64 64"/);
 assert.match(svg,/aria-hidden="true"/);
 assert.match(svg,/currentColor/);
}
assert.match(MOBILE_ACTION_ICONS.smash,/rotate\(135 32 32\)/);
assert.match(MOBILE_ACTION_ICONS.clear,/rotate\(35 32 32\)/);
const js=readFileSync('dist/mobile-controls.mjs','utf8');
assert.doesNotMatch(js,/(ult|dash)\.textContent\s*=/);
assert.match(js,/auto\?'AUTO · '/);
assert.match(js,/aria-label="\'\+label/);
assert.equal(skillProgress({rage:79,charges:0,recharge:1.25}).ult,.79);
assert.equal(skillProgress({rage:79,charges:0,recharge:1.25}).dash,.5);
const css=readFileSync('dist/mobile.css','utf8');
assert.match(css,/\.sl-mobile-match #mobileControls \.mobile-action-icon/);
assert.match(css,/pointer-events:none;display:block/);
const html=readFileSync('dist/index.html','utf8');
assert.match(html,/mobile\.css\?v=(?:5\.0\.9|5\.1\.0|5\.1\.1|5\.1\.2|5\.1\.3)/);
assert.match(html,/game\.mjs\?v=(?:5\.0\.9|5\.1\.0|5\.1\.1|5\.1\.2|5\.1\.3)/);
console.log('PASS V5.0.9: four icon mappings, down-right smash, accessible labels, persistent icons, progress and cache bust');
