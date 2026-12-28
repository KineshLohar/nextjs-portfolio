"""Makes the PBR texture maps used by build.py."""
import numpy as np, cairocffi as cairo, random, sys
from PIL import Image, ImageFilter
OUT=sys.argv[1]; N=1024; rng=np.random.default_rng(27); random.seed(27)
def save(a,n): Image.fromarray(np.clip(a,0,255).astype('uint8')).save(f'{OUT}/{n}.png')
def noise(b): 
    im=Image.fromarray(rng.integers(0,255,(N,N),dtype='uint8')).filter(ImageFilter.GaussianBlur(b)); a=np.asarray(im,float); return (a-a.mean())/(a.std()+1e-6)
def orm(r,m): save(np.dstack([np.full((N,N),255.),r,np.full((N,N),m*255.)]),orm.n)
def normal(h,s,n):
    gx=np.roll(h,1,1)-np.roll(h,-1,1); gy=np.roll(h,1,0)-np.roll(h,-1,0)
    v=np.dstack([gx*s,gy*s,np.ones_like(h)]); v/=np.linalg.norm(v,axis=2,keepdims=True); save((v*.5+.5)*255,n)
# ceramic: soft smudges and fine grain
orm.n='ceramic_orm'; orm(82+noise(26)*13+noise(2)*4,0.0); normal(noise(1.2),.05,'ceramic_nrm')
# brushed titanium: streaks along x
s=rng.normal(size=(N,N)); k=np.ones(161)/161; s=np.apply_along_axis(lambda r:np.convolve(np.r_[r[-80:],r,r[:80]],k,'valid'),1,s); s/=s.std()
orm.n='titanium_orm'; orm(88+s*17,1.0); normal(s,.10,'titanium_nrm')
base=np.array([150,151,154.]); save(base[None,None]+s[...,None]*7,'titanium_col')
# circuit board: colour, emission
def board(em):
    sf=cairo.ImageSurface(cairo.FORMAT_RGB24,N*2,N*2); c=cairo.Context(sf); c.scale(2,2)
    c.set_source_rgb(*((0,0,0) if em else (.035,.035,.04))); c.paint(); random.seed(5)
    for i in range(230):
        side=random.randrange(4); t=random.uniform(90,N-90); d=random.uniform(60,330); b=random.choice([-1,1])*random.uniform(20,110); lit=random.random()<.2
        if em and not lit: continue
        c.set_line_width(2.6 if lit else 2); c.set_source_rgb(*((.83,1,.25) if em else ((.45,.52,.2) if lit else (.17,.17,.185))))
        p=[(t,40),(t,40+d),(t+b,40+d+abs(b)),(t+b,min(40+d+abs(b)+60,N/2))]
        q=[[(x,y) for x,y in p],[(x,N-y) for x,y in p],[(y,x) for x,y in p],[(N-y,x) for x,y in p]][side]
        c.move_to(*q[0]); [c.line_to(*a) for a in q[1:]]; c.stroke(); c.arc(*q[-1],5,0,6.3); c.fill()
    im=Image.frombuffer('RGB',(N*2,N*2),bytes(sf.get_data()),'raw','BGRX',0,1).resize((N,N),3); im.save(f"{OUT}/{'board_emit' if em else 'board_col'}.png")
board(False); board(True)
# interface glass: abstract UI lines
sf=cairo.ImageSurface(cairo.FORMAT_RGB24,N,N); c=cairo.Context(sf); c.paint(); L=(.83,1,.25)
c.set_source_rgb(*L); c.set_line_width(5)
for r,a,b in((250,.3,4.4),(205,2,6.0),(160,.2,3.2)): c.arc(512,512,r,a,b); c.stroke()
c.arc(512,512,62,0,6.3); c.fill(); c.set_line_width(3)
for i in range(72):
    import math; a=i*math.pi/36; r=300+(18 if i%6==0 else 8); c.move_to(512+300*math.cos(a),512+300*math.sin(a)); c.line_to(512+r*math.cos(a),512+r*math.sin(a)); c.stroke()
Image.frombuffer('RGB',(N,N),bytes(sf.get_data()),'raw','BGRX',0,1).save(f'{OUT}/ui_emit.png')
