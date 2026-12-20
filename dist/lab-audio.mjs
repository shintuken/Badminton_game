// Lightweight synthesized placeholder SFX for gameplay tests. No asset downloads.
let audio,enabled=true;
export function toggleSound(value){enabled=!!value;if(enabled)unlockSound();}
export function unlockSound(){if(!enabled)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
function tone(freq,end,duration,volume,kind='sine',offset=0){
 if(!audio||!enabled||audio.state!=='running')return;
 const t=audio.currentTime+offset,o=audio.createOscillator(),g=audio.createGain();o.type=kind;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+duration+.01);
}
function noise(duration,volume,frequency,kind='bandpass'){
 if(!audio||!enabled||audio.state!=='running')return;
 const t=audio.currentTime,n=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate),arr=n.getChannelData(0);
 for(let i=0;i<arr.length;i++)arr[i]=(Math.random()*2-1);
 const src=audio.createBufferSource(),f=audio.createBiquadFilter(),gain=audio.createGain();src.buffer=n;f.type=kind;f.frequency.value=frequency;f.Q.value=.8;
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.006);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);src.connect(f).connect(gain).connect(audio.destination);src.start(t);
}
export function labSound(type,power=0){
 if(type==='smash'){noise(.15,.12+.08*power,720);tone(140,55,.15,.12,'triangle');tone(450,150,.16,.035,'sawtooth',.012);}
 else if(type==='clear'){noise(.085,.045,1900);tone(800,370,.12,.04,'triangle');}
 else if(type==='net'||type==='drop'){noise(.035,.022,3500);tone(1400,880,.055,.022);}
 else if(type==='drive'){noise(.07,.08,1600);tone(510,190,.08,.055);}
 else if(type==='ultimate'){noise(.19,.12,1400);tone(200,650,.15,.09,'triangle');tone(580,180,.22,.075,'sine',.035);}
 else if(type==='dash'){noise(.13,.045,1000);tone(330,710,.08,.025);}
 else if(type==='dive'||type==='lunge'){noise(.11,.035,650);}
 else if(type==='chargeMax')tone(660,1040,.13,.027,'sine');
 else if(type==='point'){// crowd-like distant swell only on scoring
  noise(.65,.045,1000);tone(1700,2100,.15,.018,'sine',.08);
 }else if(type==='set'||type==='over'){noise(1.1,.08,900);tone(660,880,.22,.055,'triangle',.06);}
}
