"""Original stereo crowd banks with voiced vowels, handclaps and whistle contours."""
import numpy as np, subprocess
from scipy.signal import butter,sosfilt, fftconvolve
R=32000
for level,d in enumerate([1.05,1.98,3.25]):
 for variant in range(3):
  rng=np.random.default_rng(801+level*11+variant);u=rng.uniform
  mix=np.zeros((int(R*(d+.4)),2))
  def add(w,start):
   i=int(R*start);k=min(len(mix)-i,len(w));a=u(.1,1.47)
   if k>0:mix[i:i+k]+=w[:k,None]*np.array([np.sin(a),np.cos(a)])
  def band(t,lo,hi):
   return sosfilt(butter(2,[lo,hi],fs=R,btype='band',output='sos'),rng.normal(size=len(t)))
  t=np.arange(int(d*R))/R
  for j in range(12):
   add(band(t,300,2450)*.28*np.minimum(1,t*9)*(1-t/d)**.95,.01*j)
  for j in range(105+level*48):
   L=u(.31,.88)*min(d,1.6);t=np.arange(int(L*R))/R;x=t/L
   pitch=u(142,395)*(1+.28*np.sin(x*3.9)+.023*np.sin(t*u(26,47))+.06*variant)
   phi=np.cumsum(pitch)*2*np.pi/R
   f1,f2=[(740,1230),(450,980),(580,1810)][(variant+j)%3]
   voice=sum(np.sin(phi*n)*(.09/n+.48*np.exp(-((pitch*n-f1)/195)**2)+.25*np.exp(-((pitch*n-f2)/260)**2)) for n in range(1,10))
   add(.18*voice*np.sin(np.pi*x)**.8,u(0,d-L+.02)**1.2)
  for j in range(40+level*85):
   t=np.arange(int(.07*R))/R
   add(u(.15,.6)*band(t,850,7200)*np.exp(-t*64),u(.09,d))
  for j in range(variant+level+1):
   L=u(.22,.52);t=np.arange(int(L*R))/R;x=t/L
   f=u(1300,2070)+np.interp(x,[0,.34,.64,1],[0,510,360,-210])+32*np.sin(t*76)
   add(.16*np.sin(np.cumsum(f)*2*np.pi/R)*np.sin(x*np.pi)**.6,u(.13,d-L))
  tail=np.arange(int(.35*R))/R
  for c in range(2):
   mix[:,c]+=fftconvolve(mix[:,c],rng.normal(size=len(tail))*np.exp(-tail*13)*.013)[:len(mix)]
  mix=np.tanh(mix/np.std(mix)*.28)*.88
  subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-b:a','128k',f'dist/crowd/{level}-{variant}.mp3'],input=mix.astype('<f4').tobytes(),check=True)
