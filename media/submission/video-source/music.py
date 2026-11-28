import numpy as np, soundfile as sf, sys
sr=44100; dur=float(sys.argv[1]) if len(sys.argv)>1 else 160
bpm=88; beat=60/bpm; bar=beat*4
n=int(sr*dur); t=np.arange(n)/sr; out=np.zeros((n,2))
def note(f): return 440*2**((f-69)/12)
prog=[[57,60,64,67],[53,57,60,64],[48,52,55,59],[55,59,62,65]]  # Am7 Fmaj7 Cmaj7 G7
bass=[45,41,36,43]
def env(L,a,r):
    e=np.ones(L); A=int(a*sr); R=int(r*sr)
    e[:A]=np.linspace(0,1,A); e[-R:]*=np.linspace(1,0,R); return e
nb=int(dur/bar)+1
for b in range(nb):
    s=int(b*bar*sr); L=int(bar*sr*1.15); 
    if s>=n: break
    L=min(L,n-s); tt=np.arange(L)/sr; ch=prog[b%4]
    pad=np.zeros(L)
    for i,m in enumerate(ch):
        f=note(m); pad+= (np.sin(2*np.pi*f*tt)+0.3*np.sin(2*np.pi*2*f*tt+0.5))*0.5
    pad*=env(L,0.8,0.9)*0.06
    # gentle stereo
    out[s:s+L,0]+=pad*(1+0.2*np.sin(tt)); out[s:s+L,1]+=pad*(1-0.2*np.sin(tt))
    # bass on beats 1 and 3
    for k in (0,2):
        s2=s+int(k*beat*sr); L2=min(int(beat*1.8*sr),n-s2)
        if L2<=0: continue
        t2=np.arange(L2)/sr; f=note(bass[b%4])
        bs=np.sin(2*np.pi*f*t2)*np.exp(-t2*2.2)*0.18
        out[s2:s2+L2]+=bs[:,None]
    # arpeggio plucks 8ths
    for k in range(8):
        s3=s+int(k*beat/2*sr); L3=min(int(0.5*sr),n-s3)
        if L3<=0: continue
        t3=np.arange(L3)/sr; m=ch[[0,1,2,3,2,1,2,3][k]]+12; f=note(m)
        pl=(np.sin(2*np.pi*f*t3)+0.2*np.sin(4*np.pi*f*t3))*np.exp(-t3*7)*0.035
        pan=0.5+0.3*np.sin(k)
        out[s3:s3+L3,0]+=pl*(1-pan); out[s3:s3+L3,1]+=pl*pan
    # soft kick and hat (from bar 2)
    if b>=2:
      for k in range(4):
        s4=s+int(k*beat*sr); L4=min(int(0.25*sr),n-s4)
        if L4<=0: continue
        t4=np.arange(L4)/sr
        if k%2==0:
            kick=np.sin(2*np.pi*(50+80*np.exp(-t4*30))*t4)*np.exp(-t4*12)*0.22
            out[s4:s4+L4]+=kick[:,None]
        s5=s4+int(beat/2*sr); L5=min(int(0.06*sr),n-s5)
        if L5>0:
            hat=np.random.randn(L5)*np.exp(-np.arange(L5)/sr*80)*0.02
            hat=np.diff(np.concatenate([[0],hat]))
            out[s5:s5+L5]+=hat[:,None]
# simple reverb-ish: add delayed copies
d=int(0.23*sr); out[d:]+=out[:-d]*0.25
fade=int(3*sr); out[-fade:]*=np.linspace(1,0,fade)[:,None]; out[:int(1.5*sr)]*=np.linspace(0,1,int(1.5*sr))[:,None]
out/=np.max(np.abs(out))*1.05
sf.write('music.wav',out,sr); print('ok')
