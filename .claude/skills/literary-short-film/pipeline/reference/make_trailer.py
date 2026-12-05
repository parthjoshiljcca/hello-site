import subprocess,sys
import numpy as np,soundfile as sf
D=float(sys.argv[1]);OUT=sys.argv[2];HERO=306.84;FIN=313.56;ENDV=320.1
BA=np.load('beatsA.npy')
src=open('build_final2.py').read().split("R=lambda n")[0]; ns={}; exec(src,ns); G=ns['G']; stage=ns['stage']
M='/tmp/claude-0/-home-user-hello-site/bd4698de-37cd-51d2-98c4-5ae808ae6e44/scratchpad/movie'
b1=[('S01_v2',5.4,30),('S03_v2',6.2,42),('S04_v2',2.0,42),('S05A_b',5.2,42),('new_c294',3.0,42),('S07B',3.1,20),('S07C',4.2,42)]
b2=[('S10',6.2,42),('S10A',5.6,42),('S12',4.6,30),('S13',5.6,30),('S15B',1.4,42),('S18',8.2,42),('S20',6.3,42),('S21',6.0,42),('S23',3.2,42),('S24',7.6,42)]
items=[('seq','e_film3',3.0)]+[('clip',t,s,D,1,y) for t,s,y in b1]+[('seq','e_story_t',3.0)]+[('clip',t,s,D,1,y) for t,s,y in b2]
pre=6.0+D*(len(b1)+len(b2))
A0=HERO-(pre+0.15); bb=BA[np.argmin(abs(BA-(A0+3.0)))]; A=bb-3.0; hero=HERO-A
items+= [('clip','S26',0.05,round(6.3/1.33,3),1.33,42),('card','title3',5.25),('seq','e_rel',round(max(7.0,ENDV-A+2.6-(pre+round(6.3/1.33,3)+5.25)),2))]
inp=[];fc=[];L=0

for n,it in enumerate(items):
    k=it[0]
    if k=='black': inp+=['-f','lavfi','-t',str(it[1]),'-i','color=black:s=1920x1080:r=24']; fc.append(f'[{n}]format=yuv420p,setsar=1[s{n}]'); d=it[1]
    elif k=='seq': d=it[2]; inp+=['-framerate','24','-t',str(d),'-i',f'cr/{it[1]}/f%04d.png']; fc.append(f'[{n}]tpad=stop_mode=clone:stop_duration=6,trim=duration={d},setpts=PTS-STARTPTS,noise=alls=6:allf=t,format=yuv420p,setsar=1[s{n}]')
    elif k=='card': d=it[2]; inp+=['-loop','1','-framerate','24','-t',str(d),'-i',f'{M}/cards/{it[1]}.png']; fc.append(f'[{n}]noise=alls=5:allf=t,fade=in:st=0:d=0.9,fade=out:st={d-0.9}:d=0.9,format=yuv420p,setsar=1[s{n}]')
    else:
        _,tag,ss,dd,sl,y=it; d=dd*sl; fo=d-1.0 if tag=='S26' else None
        inp+=['-ss',str(ss),'-t',str(dd),'-i',f'raw/{tag}.mp4']; fc.append(f"[{n}]{G(y,sl,fo,0,stage(tag),0,0,d)}[s{n}]")
    L+=d
N=len(items); fc.append(''.join(f'[s{i}]' for i in range(N))+f'concat=n={N}:v=1:a=0[b]')
fc.append(f'[{N+2}:a]anull[au]')
a=hero-0.15; dur=5.9
inp+=['-loop','1','-t',str(dur),'-i','capimg/cap_26.png']; fc.append(f'[{N}]format=rgba,fade=in:st=0:d=0.25:alpha=1,fade=out:st={dur-0.35}:d=0.35:alpha=1,setpts=PTS+{a:.3f}/TB[c];[b][c]overlay=0:0:eof_action=pass[v0]')
a2=FIN-A-0.15; d2=round(L-0.6-a2,2)
inp+=['-loop','1','-t',str(d2),'-i','capimg/cap_27.png']; fc.append(f'[{N+1}]format=rgba,fade=in:st=0:d=0.25:alpha=1,fade=out:st={d2-0.5}:d=0.5:alpha=1,setpts=PTS+{a2:.3f}/TB[c2];[v0][c2]overlay=0:0:eof_action=pass[v]')
SR=48000
y,_=sf.read('songA.wav');import librosa;y=librosa.resample(y.T,orig_sr=44100,target_sr=SR).T
mus=y[int(A*SR):int((A+L+1)*SR)].copy(); n=len(mus); tt=np.arange(n)/SR
fi=int(1.2*SR); mus[:fi]*=np.linspace(0,1,fi)[:,None]
fx=np.zeros(n); rng=np.random.default_rng(7)
def add(sig,t0):
    i=int(t0*SR); j=min(n,i+len(sig))
    if i<n and j>max(i,0): fx[max(i,0):j]+=sig[max(0,-i):j-i]
def boom(g=1.0,dur=2.2):
    x=np.arange(int(dur*SR))/SR; f=55*np.exp(-x*1.2)+28
    ph=2*np.pi*np.cumsum(f)/SR; s=np.sin(ph)*np.exp(-x*2.2)
    cl=rng.standard_normal(len(x))*np.exp(-x*40)*0.35
    from scipy.signal import butter,lfilter
    bl,al=butter(2,900/(SR/2)); cl=lfilter(bl,al,cl)
    return g*(s+cl)
def braam(g=0.6,dur=2.8):
    x=np.arange(int(dur*SR))/SR; s=sum(np.sign(np.sin(2*np.pi*f*x))*w for f,w in [(55,1),(55.4,.8),(110.3,.4)])
    from scipy.signal import butter,lfilter
    b,a=butter(2,500/(SR/2)); s=lfilter(b,a,s); env=np.minimum(1,x/0.04)*np.exp(-x*1.1)
    return g*np.tanh(1.5*s)*env*0.5
def riser(dur=3.0,g=0.35):
    x=np.arange(int(dur*SR))/SR; nz=rng.standard_normal(len(x))
    from scipy.signal import butter,sosfilt
    out=np.zeros_like(x); seg=int(0.05*SR)
    for k in range(0,len(x),seg):
        fc=300+6000*(k/len(x))**2; sos=butter(2,[fc/(SR/2),min(0.99,fc*1.6/(SR/2))],btype='band',output='sos')
        out[k:k+seg]=sosfilt(sos,nz[k:k+seg])
    tone=np.sin(2*np.pi*np.cumsum(200+600*(x/dur)**2)/SR)*0.25
    sw=sum(np.sin(2*np.pi*np.cumsum(f0*(1+(x/dur)**2))/SR) for f0 in (110,165,220))/3
    return g*1.4*sw*(x/dur)**3
def whoosh(dur=0.7,g=0.25):
    x=np.arange(int(dur*SR))/SR; nz=rng.standard_normal(len(x))
    from scipy.signal import butter,sosfilt
    sos=butter(2,[400/(SR/2),3000/(SR/2)],btype='band',output='sos'); s=sosfilt(sos,nz)
    return g*s*np.sin(np.pi*x/dur)**2
c2=3.0+D*len(b1); t_title=pre+round(6.3/1.33,3); t_rel=t_title+5.25
add(boom(0.9),0.0); add(boom(0.8),c2)
add(boom(1.1),pre); add(braam(0.7),pre)
add(boom(1.0),t_title); add(braam(0.6),t_title); add(boom(0.7),t_rel)
# duck music briefly before S26 drop
du=np.ones(n)
mix=mus*du[:,None]+fx[:,None]*0.55
fo=int(2.3*SR); e=int(L*SR); mix=mix[:e]; mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix/=max(1.0,np.abs(mix).max()/0.97)
sf.write('tz_audio.wav',mix,SR)
inp+=['-i','tz_audio.wav']
r=subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fc),'-map','[v]','-map','[au]','-c:v','libx264','-preset','slow','-b:v','12M','-maxrate','15M','-bufsize','24M','-pix_fmt','yuv420p','-r','24','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart',OUT],capture_output=True,text=True)
print('A=',round(A,2),'L=',round(L,2),'S26 at',round(pre,2),'hero',round(hero,2),r.stderr[-300:] or 'ok')
