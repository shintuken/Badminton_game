// Symmetric bot-vs-bot balance simulation. Both seats use the same bot logic, so
// any win-rate skew comes from hero stats/abilities, not from the AI implementation.
// Usage: node tools/balance.mjs [matchesPerPair=200] [seed=1]
import {Match,heroes} from '../dist/engine.mjs'

const N=+process.argv[2]||200
let seed=+process.argv[3]||1
const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
Math.random=rnd // engine uses Math.random for shot error; seeded so runs are reproducible

const ERR=+process.argv[4]||1.1,reads=new WeakMap()
function bot(m,i,dirs){
 const p=m.p[i],b=m.ball
 dirs[i]=[0,0]
 if(m.phase==='serve'){if(m.server===i&&m.aiDelay<=0)m.action(i,4);return}
 if(m.phase!=='rally'||!b||b.from===i)return
 // Human-like read error, fixed per shuttle flight, so rallies end at a realistic length.
 if(!reads.has(b))reads.set(b,[(rnd()*2-1)*ERR,(rnd()*2-1)*ERR*.7])
 const [ex,ez]=reads.get(b),dx=b.tx+ex-p.x,dz=b.tz+ez-p.z
 if(Math.hypot(dx,dz)>.1)dirs[i]=[dx,dz]
 if(p.rage>=100&&!p.armed&&b.t>.3)m.action(i,6)
 else if(p.rage<100&&p.cd<=0&&b.t>.45)m.action(i,6)
 if(m.quality(p)!=='miss'&&b.t>.53){
  p.aim=[rnd()>.5?1:-1,rnd()>.65?1:-1]
  m.action(i,rnd()<.45?5:4)
 }
}

function play(a,b){
 const m=new Match([a,b],'duo','normal'),dirs=[[0,0],[0,0]]
 m.server=Math.floor(rnd()*2);m.resetPoint()
 let frames=0
 while(m.phase!=='over'&&frames++<60*60*20){
  bot(m,0,dirs);bot(m,1,dirs)
  m.update(1/60,dirs)
 }
 return {winner:m.p[0].sets>m.p[1].sets?0:1,m}
}

const n=heroes.length,wins=Array.from({length:n},()=>Array(n).fill(0)),games=Array.from({length:n},()=>Array(n).fill(0))
const rally=Array(n).fill(0),rallyN=Array(n).fill(0),ults=Array(n).fill(0)
for(let a=0;a<n;a++)for(let b=0;b<n;b++){
 if(a===b)continue
 for(let k=0;k<N;k++){
  // alternate which seat each hero takes so side/serve bias cancels out
  const swap=k%2===1,{winner,m}=play(swap?b:a,swap?a:b)
  const aWon=swap?winner===1:winner===0
  games[a][b]++;if(aWon)wins[a][b]++
  const seat=swap?1:0;ults[a]+=m.p[seat].stats.ult;rally[a]+=m.maxRally;rallyN[a]++
 }
}
const pct=x=>(x*100).toFixed(0).padStart(4)+'%'
console.log(`Win rate of ROW hero vs COLUMN hero (${N} matches per pair, bot vs bot, normal)\n`)
console.log(''.padEnd(8)+heroes.map(h=>h.name.padStart(7)).join('')+'   AVG')
const avg=[]
for(let a=0;a<n;a++){
 let w=0,g=0
 const cells=heroes.map((_,b)=>{if(a===b)return '     - ';w+=wins[a][b];g+=games[a][b];return pct(wins[a][b]/games[a][b])+'  '})
 avg[a]=w/g
 console.log(heroes[a].name.padEnd(8)+cells.join('')+' '+pct(w/g))
}
console.log('\nAvg ultimates per match / max rally:')
heroes.forEach((h,a)=>console.log(' ',h.name.padEnd(8),(ults[a]/rallyN[a]).toFixed(2),(rally[a]/rallyN[a]).toFixed(1)))
const lo=Math.min(...avg),hi=Math.max(...avg)
console.log(`\nSpread: ${(lo*100).toFixed(0)}% – ${(hi*100).toFixed(0)}% (target: all heroes within 45–55%)`)
