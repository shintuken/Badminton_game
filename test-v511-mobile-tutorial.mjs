import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {MOBILE_ACTION_ICONS,mobileTutorialMarkup,mobileTutorialAction} from './dist/mobile-controls.mjs'
import {renderMobileCoach,mobileCoachMessage,mobileTutorialAdvance} from './dist/mobile-tutorial.mjs'
import {LESSONS,tutorialKeys} from './dist/tutorial.mjs'
const stub=()=>({classList:{add(v){assert.equal(v,'mobile-coach')}},dataset:{},innerHTML:''})
for(const [lesson,action] of [[1,'stick'],[2,'clear'],[3,'clear'],[4,'clear'],[5,'smash'],[6,'dash'],[7,'ult']]){
 const coach=stub()
 renderMobileCoach(coach,{lesson,state:'ready',mood:'focus',title:LESSONS[lesson][0],message:LESSONS[lesson][1]})
 assert.equal(coach.dataset.coachPhase,'play')
 assert.match(coach.innerHTML,/mobile-coach-portrait/)
 assert.match(coach.innerHTML,new RegExp('data-coach-action="'+action+'"'))
 if(action!=='stick')assert(coach.innerHTML.includes(MOBILE_ACTION_ICONS[action]),'identical HUD SVG')
 assert(!coach.innerHTML.includes('coachNext'))
 assert(!coach.innerHTML.includes('<kbd'))
 assert.equal(mobileTutorialAction(lesson,'ready'),action)
}
assert.match(mobileCoachMessage(7,'position',false,''),/tích nộ/)
assert.match(mobileCoachMessage(6,'ready',true,''),/\{j\}/)
for(const [lesson,state,mood] of [[0,'dialog','welcome'],[3,'fail','fail'],[5,'pass','success'],[8,'dialog','celebrate']]){
 const coach=stub()
 renderMobileCoach(coach,{lesson,state,mood,title:LESSONS[lesson][0],message:'Thử lại {j}'})
 assert.equal(coach.dataset.coachPhase,'dialog')
 assert(!coach.innerHTML.includes('coachNext'),'next button is outside NPC card')
 assert(!coach.innerHTML.includes('Space'))
}
assert.match(tutorialKeys('Giữ {j} rồi {k}', ['W','A','S','D','J','K','L']), /<kbd.*>J<\/span>.*<kbd.*>K<\/span>/)
assert(mobileTutorialMarkup('{j} {k}').includes(MOBILE_ACTION_ICONS.smash))
const css=readFileSync('dist/mobile.css','utf8'),game=readFileSync('dist/game.mjs','utf8')
assert.match(css,/\.sl-mobile #coach\.mobile-coach:not\(\[hidden\]\)/)
assert.match(css,/position:fixed;left:calc\(env\(safe-area-inset-left\) \+ 8px\);top:calc/)
assert.match(css,/width:min\(37vw,320px\)/)
assert.match(css,/mobile-coach-portrait img\{position:absolute;inset:0;width:100%;height:100%/)
assert.match(css,/mobile-next\[data-tutorial-next="true"\]/)
assert.match(game,/if\(mobileControls.enabled\)\{renderMobileCoach/)
assert.match(game,/message=tutorialKeys\(message,key\)/)
console.log('PASS mobile-only coach, portrait coverage, identical HUD SVG, prompt/action mapping, continue/retry, PC keyboard markup retained')

assert.equal(mobileTutorialAdvance(0,'dialog'),'TIẾP TỤC')
assert.equal(mobileTutorialAdvance(4,'pass'),'TIẾP TỤC')
assert.equal(mobileTutorialAdvance(4,'fail'),'THỬ LẠI')
assert.equal(mobileTutorialAdvance(8,'dialog'),'BẮT ĐẦU')
for(const state of ['ready','flight','feed','position','dash'])assert.equal(mobileTutorialAdvance(3,state),null)
assert.equal(mobileTutorialAdvance(-1,'pass'),null)
assert.match(game,/if\(next&&!mobileControls.enabled\)\$\('coachNext'\).onclick=nextLesson/)
assert.match(css,/right:calc\(env\(safe-area-inset-right\) \+ 14px\);bottom:calc\(env\(safe-area-inset-bottom\) \+ 16px\)/)
