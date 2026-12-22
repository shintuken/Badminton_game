// Mobile presentation only. TutorialMatch, PC dialogue, input and scoring stay unchanged.
import {mobileTutorialMarkup} from './mobile-controls.mjs?v=5.1.3'
const nextStates=new Set(['dialog','pass','fail'])
// Only guided lessons can claim the right-thumb continue control.
export function mobileTutorialAdvance(lesson,state){
 if(!Number.isInteger(lesson)||lesson<0||lesson>8||!nextStates.has(state))return null
 return state==='fail'?'THỬ LẠI':lesson===8?'BẮT ĐẦU':'TIẾP TỤC'
}
const readyPrompts={
 1:'Dùng {move} đến vòng vàng.',
 2:'Ngắm bằng {move}, giữ {j} rồi thả để giao chéo.',
 3:'Chạm nhanh {j} để bỏ nhỏ vào vòng vàng.',
 4:'Giữ {j} rồi thả để phông cuối sân.',
 5:'Giữ {k} rồi thả để đập vào vòng vàng.',
 6:'Bấm {shift} để cứu cầu.',
 7:'Nộ đã đầy! Bấm {l} để tung tuyệt kỹ.'
}
export function mobileCoachMessage(lesson,state,dashed,fallback){
 if(state==='dialog')return lesson===8?'Thắng 3 pha cầu để tốt nghiệp nhé!':'Chào bạn! Mình là Lyra. Cùng tập cầu lông nhé!'
 if(state==='position')return lesson===7?'Đánh cầu sẽ tích nộ. Mình nạp đầy cho bạn nhé!':'Đang đưa bạn vào vị trí.'
 if(state==='feed')return lesson===7?'Đang nạp nộ và đưa cầu sang.':'Quan sát cầu đang tới nhé!'
 if(state==='dash')return 'Đang lướt tới cầu…'
 if(state==='ready')return lesson===6&&dashed?'Chạm {j} để cứu cầu.':readyPrompts[lesson]??fallback
 if(state==='flight')return 'Quan sát điểm cầu rơi!'
 return fallback
}
export function renderMobileCoach(coach,{lesson,state,mood,dashed,title,message}){
 const next=!!mobileTutorialAdvance(lesson,state)
 coach.classList.add('mobile-coach')
 coach.dataset.coachPhase=next?'dialog':'play'
 coach.innerHTML='<div class="mobile-coach-portrait"><img src="art/tutorial/'+mood+'.webp" alt="Lyra"></div><div class="mobile-coach-content"><div class="mobile-coach-heading"><strong>LYRA</strong><span>'+title+(lesson>0&&lesson<8?' · '+lesson+'/7':'')+'</span></div><p>'+mobileTutorialMarkup(mobileCoachMessage(lesson,state,dashed,message))+'</p>'+'</div>'
}

// Separate landscape result presentation: same completion event, CTA and timer as PC.
export function mobileGraduationMarkup(){
 return '<div class="graduation-result mobile-graduation-result"><img src="art/tutorial/celebrate.webp" alt="Lyra chúc mừng"><div class="mobile-graduation-copy"><h2>CHÚC MỪNG!</h2><p>Bạn đã hoàn thành khóa huấn luyện!</p><strong>3 / 3 điểm thắng</strong><p class="graduation-note">Tự động về màn hình chính sau 5 giây.</p><button type="button" class="primary" id="graduationHome">VỀ MÀN HÌNH CHÍNH</button></div></div>'
}
