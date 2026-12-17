"""Slice four-by-two transparent character sprite sheets into normalized web assets.
Usage: python tools/prepare-anime.py HERO_ID SHEET [white] [extra]
The transparent assets are authored separately. White mode removes near-white matte
when a source sheet has failed to retain a fully transparent background.
"""
import sys
from pathlib import Path
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
hero=int(sys.argv[1]); source=Path(sys.argv[2]); white='white' in sys.argv[3:];extra='extra' in sys.argv[3:]
cols=3 if extra else 4
poses=['run2','low','recover'] if extra else ['ready','run','windup','contact']
out=Path(__file__).resolve().parents[1]/'dist/art/anime';out.mkdir(parents=True,exist_ok=True)
im=Image.open(source).convert('RGBA');w,h=im.size
assert w/h>1.25,'Expected landscape atlas'
cells=[]
# Extra lunge artwork is wider than other poses; use global labeled components
# instead of chopping the extended racket or rear foot at the fixed column boundary.
if extra and not white:
 data_all=np.asarray(im).copy()
 lab_all,n_all=ndi.label(ndi.binary_closing(data_all[:,:,3]>100,iterations=2))
 comps=ndi.find_objects(lab_all);counts=np.bincount(lab_all.ravel())
 ids=np.argsort(counts[1:])[-6:]+1
 centers=ndi.center_of_mass(data_all[:,:,3]>100,lab_all,ids)
 order=sorted(zip(ids,centers),key=lambda pair:pair[1][0])
 ordered=[p[0] for j in (0,3) for p in sorted(order[j:j+3],key=lambda pair:pair[1][1])]

for row in range(2):
 for col in range(cols):
  cell=im.crop((round(w*col/cols),round(h*row/2),round(w*(col+1)/cols),round(h*(row+1)/2)))
  if extra and not white:
   label=ordered[row*cols+col];ys,xs=comps[label-1]
   y0,y1=max(0,ys.start-4),min(h,ys.stop+4);x0,x1=max(0,xs.start-4),min(w,xs.stop+4)
   patch=data_all[y0:y1,x0:x1].copy();keep=ndi.binary_dilation(lab_all[y0:y1,x0:x1]==label,iterations=3)
   patch[:,:,3]*=keep
   cell=Image.fromarray(patch)
  data=np.asarray(cell).copy();rgb=data[:,:,:3].astype(float);alpha=data[:,:,3].astype(float)
  if white:
   # Strongly colored or shaded foreground; preserve light interior details within silhouette.
   dark=255-rgb.min(2)
   core=(dark>32)&(alpha>145)
   base=np.clip((dark-13)/22,0,1)*np.clip((alpha-120)/65,0,1)
  else:
   core=alpha>100
   base=np.clip((alpha-18)/150,0,1)
  # Isolate central character from stray specks/cell bleed. Keep racket strings connected via a 1px closure.
  labs,n=ndi.label(ndi.binary_closing(core,iterations=1))
  sizes=np.bincount(labs.ravel());sizes[0]=0;main=labs==sizes.argmax()
  if not main.any():raise ValueError((hero,row,col,'missing foreground'))
  mask=ndi.binary_dilation(main,iterations=2)
  if white:
   # Recover highlights enclosed inside the character. Retain large open holes between limbs.
   filled=ndi.binary_fill_holes(main);holes=filled & ~main
   hl,hn=ndi.label(holes);hs=np.bincount(hl.ravel());hs[0]=0
   small=(hl>0)&(hs[hl]<400)
   base[small]=1;mask|=small
  data[:,:,3]=np.uint8(255*base*mask)
  cell=Image.fromarray(data)
  bbox=cell.getchannel('A').point(lambda a: 255 if a>=70 else 0).getbbox()
  assert bbox and bbox[3]-bbox[1]>h*.25,(hero,row,col,bbox)
  # All poses share the source scale and baseline. Center on feet (rather than racket head).
  x0,y0,x1,y1=bbox
  corealpha=np.asarray(cell.getchannel('A'))
  feet=corealpha[int(y1-(y1-y0)*.20):y1,:]>100
  xs=np.nonzero(feet)[1]
  center=(float(xs.min()+xs.max())/2) if xs.size else (x0+x1)/2
  center=np.clip(center,x1-220,x0+220)
  scale=min(1.03,448/(h/2),504/(x1-x0))
  dest=Image.new('RGBA',(512,512))
  cropped=cell.crop(bbox)
  crop=cropped.resize((max(1,round(cropped.width*scale)),max(1,round(cropped.height*scale))),Image.Resampling.LANCZOS)
  dx=round(256+(x0-center)*scale);dy=470-crop.height
  if dx<3:dx=3
  if dx+crop.width>509:dx=509-crop.width
  if dy<3:dy=3
  dest.alpha_composite(crop,(dx,dy))
  side=['front','back'][row];pose=poses[col]
  if not extra and hero in (0,4) and side=='back' and pose=='windup':
   dest=dest.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
  dest.save(out/f'{hero}-{side}-{pose}.webp',quality=92,method=4)
  cells.append(dest)
  print(hero,side,pose,bbox,(dx,dy),round(np.mean(np.asarray(dest)[:,:,3]>100),3))
prev=Image.new('RGBA',(256*cols,512),(24,38,59,255))
for j,cell in enumerate(cells):
 cell=cell.resize((256,256),Image.Resampling.LANCZOS);prev.alpha_composite(cell,((j%cols)*256,(j//cols)*256))
prev.convert('RGB').save(f'/tmp/SL-anime-{hero}-{"extra-" if extra else ""}check.jpg',quality=95)
