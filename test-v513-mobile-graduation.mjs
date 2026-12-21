import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mobileGraduationMarkup} from './dist/mobile-tutorial.mjs'
const markup=mobileGraduationMarkup()
for(const token of ['mobile-graduation-result','art/tutorial/celebrate.webp','CHÚC MỪNG!','Bạn đã hoàn thành khóa huấn luyện!','3 / 3 điểm thắng','sau 5 giây','id="graduationHome"','VỀ MÀN HÌNH CHÍNH'])assert(markup.includes(token))
assert.equal((markup.match(/id="graduationHome"/g)||[]).length,1)
const css=readFileSync('dist/mobile.css','utf8'),game=readFileSync('dist/game.mjs','utf8')
assert.match(css,/\.sl-mobile #modal:has\(\.mobile-graduation-result\)\{/)
assert.match(css,/grid-template-rows:minmax\(0,1fr\)/)
assert.match(css,/width:min\(640px,100%\);max-height:100%;min-height:0;overflow:auto/)
assert.match(css,/grid-template-columns:minmax\(0,34%\) minmax\(0,1fr\)/)
assert.match(css,/max-height:58dvh/)
assert.match(css,/\.mobile-graduation-copy #graduationHome\{\s*min-width:0;max-width:100%;min-height:44px/)
assert.match(css,/env\(safe-area-inset-top\)/)
assert.match(game,/modal\(mobileControls.enabled\?mobileGraduationMarkup\(\):'<div class="graduation-result">/)
assert.match(game,/\$\('graduationHome'\).onclick=\(\)=>home\(\)/)
assert.match(game,/setTimeout\(\(\)=>\{if\(match===done\)home\(\)\},5000\)/)
console.log('PASS mobile graduation markup, scoped landscape/safe area, constrained height, 44px CTA, PC fallback and existing auto-return')
