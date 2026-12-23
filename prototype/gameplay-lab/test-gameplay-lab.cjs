const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=process.argv[2]||require('node:path').join(__dirname,'index.html'),html=fs.readFileSync(file,'utf8');
const elements=new Map(),listeners={};let now=0;
const noop=()=>{},ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop});
class El{
 constructor(id,value='',checked=false){this.id=id;this.value=value;this.checked=checked;this.style={};this.classList={toggle:noop,remove:noop,add:noop};this.listeners={};this.attributes={};this.disabled=false;this._innerHTML='';this.textContent='';}
 set innerHTML(s){this._innerHTML=s;parse(s)} get innerHTML(){return this._innerHTML}
 getContext(){return ctx} setAttribute(k,v){this.attributes[k]=v} addEventListener(k,f){this.listeners[k]=f} setPointerCapture(){} 
}
function parse(s){for(const m of s.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)){const tag=m[0],id=m[1],value=tag.match(/\bvalue="([^"]+)"/)?.[1]??'';if(!elements.has(id))elements.set(id,new El(id,value,/\bchecked\b/.test(tag)))}}
parse(html);
const context=vm.createContext({console,performance:{now:()=>now},document:{getElementById:id=>{assert.ok(elements.has(id),'missing '+id);return elements.get(id)},addEventListener:noop,hidden:false},requestAnimationFrame:noop,addEventListener:(k,f)=>listeners[k]=f,HTMLInputElement:class{},HTMLButtonElement:class{}});
vm.runInContext(html.split('<script>')[1].split('</script>')[0],context);
const run=s=>vm.runInContext(s,context),tick=(n=1)=>{for(let i=0;i<n;i++){now+=1000/60;run('update(1/60);render();updateUI()')}};
const wait=(s,n=500)=>{for(let i=0;i<n;i++){if(run(s))return;tick()}throw Error('timeout: '+s+' '+JSON.stringify(run('({phase,rally,returns,pScore,bScore,shot,p,bot,elapsed})')))};
const input=(id,v)=>{elements.get(id).value=String(v);elements.get(id).listeners.input()};
const key=(type,k)=>listeners[type]({key:k,target:{},repeat:false,preventDefault:noop});
function serve(){key('keydown','j');tick(36);key('keyup','j');assert.equal(run('phase'),'flight')}
serve();wait("returns===1&&shot.owner==='bot'");assert.equal(run('rally'),2);console.log('PASS default PA2 serve -> bot returns');
input('reach',2.2);input('botReach',2);input('bot',6);input('spread',0);assert.equal(elements.get('reachO').textContent,'2,2 m');
for(let i=0;i<4;i++){key('keydown','j');for(let f=0;f<400;f++){if(run("phase==='flight'&&shot.owner==='bot'&&inReach(pointAt(shot,Math.min(1,elapsed/shot.duration)),p,num('reach'))"))break;run("keys.delete('w');keys.delete('s');keys.delete('a');keys.delete('d');if(shot?.owner==='bot'){if(shot.to.x-p.x>.1)keys.add('d');if(shot.to.x-p.x<-.1)keys.add('a');if(shot.to.z-p.z>.1)keys.add('s');if(shot.to.z-p.z<-.1)keys.add('w')}");tick()}run("for(let k of ['w','a','s','d'])keys.delete(k)");key('keyup','j');assert.equal(run('shot.owner'),'p');let n=run('returns');wait("returns>"+n+"&&shot.owner==='bot'")}
assert.equal(run('rally'),10);assert.equal(run('pScore+bScore'),0);console.log('PASS 10-hit rally; real J key events -> 5 bot returns');
wait("phase==='done'&&bScore===1");console.log('PASS P1 miss -> BOT point');
run("setMode('PA1');$('defaults').onclick();$('botOn').checked=false");serve();wait("phase==='done'&&pScore===1");console.log('PASS PA1, bot disabled -> P1 point');
run("$('defaults').onclick();fullReset()");assert.equal(run('num("reach")'),1.3);assert.equal(run('pScore+bScore+returns+rally'),0);assert.equal(run("$('botOn').checked"),true);
console.log('PASS config reset & scoreboard reset');
run("setMode('PA2');begin('j')");tick(30);run("cancel()");assert.equal(run('phase'),'ready');assert.equal(run('held'),false);console.log('PASS cancelled charge');
for(const [kind,force,y,expected] of [['j',.2,1.8,'drop'],['j',.8,1.8,'clear'],['h',.6,1.8,'drive'],['k',.8,2.4,'smash'],['k',.8,.8,'drive']]){
 run("resetPoint();hitPlayer({x:1.4,z:4.2,y:"+y+"},{kind:'"+kind+"',force:"+force+",aim:[0,0]})");assert.equal(run('shot.kind'),expected);assert.ok(run('pointAt(shot,shot.from.z/(shot.from.z-shot.to.z)).y')>=1.72);
} console.log('PASS 4 shot types, low smash falls back, all clear net');
run("resetPoint();hitPlayer({x:0,z:4,y:2},{kind:'h',force:.5,aim:[0,0]})");let old=run('shot.duration');input('driveTime',1.5);assert.equal(run('shot.duration'),old);run("hitPlayer({x:0,z:4,y:2},{kind:'h',force:.5,aim:[0,0]})");assert.ok(run('shot.duration')>old);console.log('PASS realtime config applies to next shot (no mid-flight teleport)');
