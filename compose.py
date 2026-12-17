import numpy as np, subprocess
rng=np.random.default_rng(42)
sr=32000
for level,bpm in enumerate([78,124,148]):
 beat=60/bpm
 N=round(sr*beat*128)
 out=np.zeros((N,2))
 def add(start,sig,pan=0):
  pos=round(start*beat*sr)%N
  for j,g in enumerate([1-pan,1+pan]):
   chunk=sig*np.sqrt(g)
   n=min(N-pos,len(sig))
   out[pos:pos+n,j]+=chunk[:n]
   out[:len(sig)-n,j]+=chunk[n:]
 def note(start,key,length,g,voice,pan=0):
  t=np.arange(int(sr*beat*length))/sr
  x=2*np.pi*440*2**((key-69)/12)*t
  if voice=='pad':
   y=(np.sin(x)+.55*np.sin(x*1.003)+.32*np.sin(x*2.005)+.18*np.sin(3*x))*.6
   env=np.sin(np.pi*t/(beat*length))**.8
  elif voice=='bell':
   y=np.sin(x+.65*np.sin(x*2.01)*np.exp(-6*t))+.16*np.sin(x*3.99)*np.exp(-4*t)
   env=np.exp(-t*(2.4+level*1.8))
  else:
   y=np.sin(x)+.42*np.sin(x*2)+.17*np.sin(x*3)+.1*np.sin(x*4)
   env=np.exp(-t*2.4)
  add(start,y*env*g*np.minimum(1,t*100)*np.minimum(1,(t[-1]-t)*45),pan)
 chords=[[50,53,57,60],[46,50,53,57],[53,57,60,64],[48,52,55,62],[50,53,57,64],[46,50,53,60],[43,50,53,58],[45,52,55,61]]
 for bar in range(32):
  c=chords[bar%8]; b=bar*4
  for j,k in enumerate(c):note(b-.3,k,4.65,.105,'pad',j*.35-.55)
  for j in range(8):
   step=[0,2,1,2,3,2,1,2][j]
   if level or j in [0,2,3,5,6]:
    note(b+j/2,c[step]+12,1.8 if not level else .53,.085,'bell',.4*(-1)**j)
  for j in range([1,2,4][level]):note(b+j*4/[1,2,4][level],c[0]-12,[4,1.9,.92][level],.24,'bass')
  if bar%4!=3:
   for j,step in enumerate([[2,3,1],[3,2,0],[1,2,3],[0,1,2]][bar//8]):
    note(b+[0,1.5,2.5][j],c[step]+(24 if step<2 else 12),2,.13,'bell',-.14)
  if level:
   for j in ([0,1.5,2] if level==1 else [0,.75,1.5,2,3,3.5]):
    t=np.arange(int(sr*.35))/sr
    add(b+j,.56*np.sin(2*np.pi*(52*t-2*np.exp(-48*t)))*np.exp(-12*t))
   for j in range(8*level):
    t=np.arange(int(sr*.09))/sr
    noise=rng.normal(size=len(t))
    add(b+j/(2*level),np.diff(noise,prepend=0)*np.exp(-65*t)*(.035 if j%2==0 else .017),.35)
   for j in [1,3]:
    t=np.arange(int(sr*.25))/sr
    add(b+j,(.12*rng.normal(size=len(t))+.2*np.sin(2*np.pi*185*t))*np.exp(-18*t))
 for d,g in [(.375,.15),(.75,.10),(1.5,.055)]:out+=np.roll(out[:,::-1],round(sr*beat*d),axis=0)*g
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','112k','dist/'+['menu','fight','clutch'][level]+'.mp3'],input=(np.tanh(out*1.3)*.87).astype('float32').tobytes(),check=True)
