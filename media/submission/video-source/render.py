import json, bisect, subprocess, sys, math
import numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from lines import ORDER
W,H,FPS=1920,1080,30
VO=json.load(open('vo.json'))
SRC={}
for run in ('run1','run2'):
    fr=json.load(open(f'/home/user/rec/{run}/frames.json')); t0=fr[0]['ts']
    SRC[run]=([f['ts']-t0 for f in fr],['/home/user/rec/'+f['name'] for f in fr])
GAP=0.32; LEAD=0.35; TAIL=0.55
INK=(0,66,80); CANVAS=(239,225,219); MUSTARD=(255,200,87); MINT=(183,228,204); BLUSH=(255,214,222); TOMATO=(255,132,102)
FB=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf',44)
FC=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf',30)
FA=ImageFont.truetype('anton.woff',34)
# --- scene timing
scenes=[]; t=0.0
for sc in ORDER:
    sents=[]; tt=t+LEAD
    for s in VO[sc]:
        sents.append({'t0':tt,'t1':tt+s['dur'],'cap':s['cap'],'file':s['file']}); tt+=s['dur']+GAP
    end=tt-GAP+TAIL
    scenes.append({'id':sc,'t0':t,'t1':end,'s':sents}); t=end
scenes[-1]['t1']+=2.2; t=scenes[-1]['t1']
TOTAL=t; print('total',TOTAL)
S={s['id']:s for s in scenes}
def at(sc,i,frac=0.0):
    s=S[sc]['s'][i]; return s['t0']+(s['t1']-s['t0'])*frac
# --- shots: (start_time, def). each shot runs until next shot start.
def site(v0,v1,c0,c1=None,step=None,live=True,note=None,src='run2'): return {'k':'site','v':(v0,v1),'c0':c0,'c1':c1 or c0,'step':step,'live':live,'note':note,'src':src}
def card(name,z0=None,z1=None,step=None): return {'k':'card','img':name,'c0':z0 or (0,0,1920),'c1':z1 or z0 or (0,0,1920),'step':step}
EXL=270+6; EXT=190+6; K=1380/1389
def exr(x0,y0,x1,y1,w):  # zoom box centered on explorer region
    cx=EXL+(x0+x1)/2*K; cy=EXT+(y0+y1)/2*K; h=w*9/16
    return (max(0,min(1920-w,cx-w/2)), max(0,min(1080-h,cy-h/2)), w)
shots=[
 (0,card('hook_1')),(at('hook',0,0.55),card('hook_2')),(at('hook',1,0.0),card('hook_3')),(at('hook',1,0.35),card('hook_4')),(at('hook',1,0.7),card('hook_5')),
 (at('hook',2,0)-0.2,card('trust',(0,0,1920),(60,40,1780))),
 (S['intro']['t0'],site(0,4.8,(0,0,1440),(40,30,1150),src='run1')),
 (S['scam']['t0'],site(12.3,18.5,(0,0,1440),step='Free test wallet, no setup',src='run1')),
 (at('scam',1,0),site(14.3,15.6,(60,30,1000),step='Step 1 · AI scam check')),
 (at('scam',2,0)-0.3,site(15.9,23.0,(390,166,760),(420,200,700),step='Step 1 · AI scam check')),
 (S['pay']['t0'],site(24.3,31.5,(90,50,1000),(130,70,920),step='Step 2 · Money locked in the contract')),
 (S['seal']['t0'],site(34,43,(90,50,1000),(300,120,800),step='Step 3 · Code sealed on-chain')),
 (at('seal',2,0)-0.2,card('ex_seal',exr(0,380,1389,868,1650),exr(492,640,1352,720,1150),step=None)),
 (S['cheat']['t0'],site(50.8,54.0,(380,180,760),(410,240,680),step='Step 4 · The seller tries to cheat')),
 (at('cheat',1,0.25),card('ex_cheat',(110,62,1700),exr(20,150,700,300,960))),
 (S['prove']['t0'],site(62.5,71.0,(60,30,800),(80,60,700),step='Step 5 · Proof, not opinions',note='Steam lookup is simulated in the demo')),
 (at('prove',2,0)-0.2,card('ex_dispute',(110,62,1700),exr(492,620,1352,720,960))),
 (S['jury']['t0'],site(72.0,79.5,(60,30,1100),(120,60,950),step='Step 6 · Random staked jury')),
 (at('jury',1,0.3),card('ex_vote',(110,62,1700),exr(476,170,1360,320,960))),
 (S['recap']['t0'],site(81.5,87.0,(90,40,1050),(150,90,900),step='Every step was a real Fuji transaction')),
 (S['whatif']['t0'],site(89.4,97.4,(0,0,1440),(60,40,1100),step='The grey areas, answered')),
 (at('whatif',1,0),card('whatif_1')),(at('whatif',2,0),card('whatif_2')),(at('whatif',3,0),card('whatif_3')),(at('whatif',4,0),card('whatif_4')),
 (S['avax']['t0'],card('avax',(0,0,1920),(40,25,1840))),
 (S['close']['t0'],card('close',(0,0,1920),(30,20,1860))),
]
shots.sort(key=lambda x:x[0])
ST=[s[0] for s in shots]
cache={}
def load(p):
    if p not in cache:
        if len(cache)>40: cache.clear()
        cache[p]=Image.open(p).convert('RGB')
    return cache[p]
def ease(x): x=max(0,min(1,x)); return x*x*(3-2*x)
def lerp(a,b,u): return tuple(a[i]+(b[i]-a[i])*u for i in range(3))
def chip(d,x,y,text,bg,font=FC,anchor_right=False):
    w=d.textlength(text,font=font); h=font.size+22
    if anchor_right: x=x-w-44
    d.rounded_rectangle([x+5,y+5,x+w+44+5,y+h+5],radius=h//2,fill=INK)
    d.rounded_rectangle([x,y,x+w+44,y+h],radius=h//2,fill=bg,outline=INK,width=4)
    d.text((x+22,y+h/2),text,font=font,fill=INK,anchor='lm')
def wrap(d,text,font,maxw):
    words=text.split(); lines=[]; cur=''
    for w_ in words:
        tryl=(cur+' '+w_).strip()
        if d.textlength(tryl,font=font)<=maxw: cur=tryl
        else: lines.append(cur); cur=w_
    lines.append(cur); return lines
capcache={}
def caption_img(text):
    if text in capcache: return capcache[text]
    tmp=ImageDraw.Draw(Image.new('RGB',(10,10)))
    lines=wrap(tmp,text,FB,1500)
    lh=58; w=int(max(tmp.textlength(l,font=FB) for l in lines))+70; h=lh*len(lines)+34
    im=Image.new('RGBA',(w,h),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rounded_rectangle([0,0,w-1,h-1],radius=22,fill=(0,40,50,232))
    for i,l in enumerate(lines): d.text((w/2,17+lh*i+lh/2),l,font=FB,fill=(255,247,240),anchor='mm')
    capcache[text]=im; return im
def shot_frame(i,t):
    st=shots[i][0]; en=shots[i+1][0] if i+1<len(shots) else TOTAL; sd=shots[i][1]
    u=(t-st)/max(0.001,en-st)
    if sd['k']=='site':
        v=sd['v'][0]+(sd['v'][1]-sd['v'][0])*max(0,min(1,u))
        FTS,FN=SRC[sd['src']]; j=max(0,min(len(FTS)-1,bisect.bisect_right(FTS,v)-1)); src=load(FN[j]); scale=1440/src.width
    else:
        src=load('cards/'+sd['img']+'.png'); scale=1
    x,y,w=lerp(sd['c0'],sd['c1'],ease(u))
    dt=t-st
    if dt<0.45:  # punch-in: start 4% tighter and settle
        k=1-0.04*(1-ease(dt/0.45)); cx,cy=x+w/2,y+w*9/32; w=w*k; x=cx-w/2; y=cy-w*9/32
    h=w*9/16
    box=tuple(int(round(c)) for c in (x/scale*1 if False else x, y, x+w, y+h))
    if sd['k']=='site': box=tuple(int(round(c*src.width/1440)) for c in (x,y,x+w,y+h))
    return src.resize((W,H),Image.BICUBIC,box=box)
def overlays(im,i,t):
    sd=shots[i][1]; d=ImageDraw.Draw(im)
    if sd['k']=='site':
        if sd.get('live'): chip(d,W-40,34,'LIVE ON AVALANCHE FUJI',MINT,anchor_right=True)
        if sd.get('step'): chip(d,40,34,sd['step'],MUSTARD)
        if sd.get('note'): chip(d,40,110,sd['note'],(255,255,255),font=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf',24))
    # caption
    for sc in scenes:
        for k,s in enumerate(sc['s']):
            nxt=sc['s'][k+1]['t0'] if k+1<len(sc['s']) else s['t1']+0.25
            if s['t0']-0.05<=t<nxt:
                c=caption_img(s['cap']); a=ease((t-s['t0']+0.05)/0.22)
                if a<1:
                    sc=0.92+0.08*a; c2=c.resize((max(1,int(c.width*sc)),max(1,int(c.height*sc))),Image.BILINEAR)
                    al=c2.getchannel('A').point(lambda v:int(v*a)); c2.putalpha(al); c=c2
                im.paste(c,((W-c.width)//2,H-c.height-46+int((1-a)*18)),c)
                break
    # progress bar with chapter ticks
    d=ImageDraw.Draw(im); p=t/TOTAL
    d.rectangle([0,H-8,W,H],fill=(0,66,80)); d.rectangle([0,H-8,int(W*p),H],fill=(255,200,87))
    for sc in scenes[1:]: x=int(W*sc['t0']/TOTAL); d.rectangle([x-1,H-8,x+1,H],fill=(239,225,219))
    return im
XF=0.28
def frame(t):
    i=max(0,bisect.bisect_right(ST,t)-1)
    im=shot_frame(i,t)
    if i>0 and t-ST[i]<XF:
        prev=shot_frame(i-1,ST[i]-0.001); a=(t-ST[i])/XF
        im=Image.blend(prev,im,ease(a))
    return overlays(im,i,t)
if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1]=='preview':
        ts=[float(x) for x in sys.argv[2:]]
        for tt in ts: frame(tt).save(f'prev_{tt:.1f}.jpg',quality=88)
        sys.exit()
    # audio
    sr=24000
    vo=np.zeros(int((TOTAL+1)*sr))
    for sc in scenes:
        for s in sc['s']:
            a,_=sf.read(s['file']); i0=int(s['t0']*sr); vo[i0:i0+len(a)]+=a
    rng=np.random.default_rng(1)
    for st_ in ST[1:]:
        L=int(0.35*sr); n_=rng.standard_normal(L); tt=np.arange(L)/sr
        env=np.sin(np.pi*tt/0.35)**2
        # crude band sweep: differentiate + smooth
        b=np.convolve(n_,np.ones(6)/6,'same')*env*0.035
        i0=int((st_-0.18)*sr)
        if i0>0: vo[i0:i0+L]+=b[:len(vo)-i0]
    sf.write('vo_track.wav',vo,sr)
    p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
        '-i','vo_track.wav','-i','music.wav',
        '-filter_complex','[1:a]aresample=48000,volume=2.4,asplit[v][vs];[2:a]aresample=48000,volume=0.22[m];[m][vs]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=400[md];[v][md]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]',
        '-map','0:v','-map','[a]','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart','out.mp4'],stdin=subprocess.PIPE)
    N=int(TOTAL*FPS)
    for n in range(N):
        p.stdin.write(frame(n/FPS).tobytes())
        if n%300==0: print(n,N,flush=True)
    p.stdin.close(); p.wait(); print('done')
