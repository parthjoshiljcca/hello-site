import json,subprocess,os,sys
import numpy as np,soundfile as sf
FILM4='../sp/Man_Ek_Marusthal_FINAL_v7_4K.mp4'; FILM='../sp/Man_Ek_Marusthal_FINAL_v7.mp4'
C0={c['id']:c for c in json.load(open('cards4.json'))};os.makedirs('segM',exist_ok=True)
for m in json.load(open('multi.json')): C0[m['id']]=dict(m,type='multi')
DEL={'mS':[0.25+0.5*k for k in range(7)],'mM':[0.3,2.7,5.2],'mL':[0.3,5.4]}
PLAN=[('intro',0.6),('t1',1.4),('t2',2.3),('t3',1.8),('hook',0),('mS',7.2),('mM',10.6),
      ('disha',3.0),('ly1',8.0),('mL',13.0),('tagline',3.2),('end',4.6)]
C=[dict(C0[i],dur=d) for i,d in PLAN]
TARGET_A=91.6; SYNC=117.9
ids=[c['id'] for c in C]
pre=sum(round(c['dur']*24) for c in C[:ids.index('disha')] if c['id']!='hook')
C[ids.index('hook')]['dur']=((SYNC-TARGET_A)*24-pre)/24
fr=[round(c['dur']*24) for c in C]
starts=[];t=0
for n in fr: starts.append(t); t+=n/24
L=t; A=SYNC-starts[ids.index('disha')]
files=[]
for c,n,t0 in zip(C,fr,starts):
    d=n/24; out=f"segM/{c['id']}.mp4"; files.append(out)
    ty=c['type']; img = ty not in ('black','line','disha','tagline')
    s=(A+t0) if c['shot']=='sync' else c['shot']
    q=f"c4/{c['id']}_q.png"; a=f"c4/{c['id']}_a.png"; b=f"c4/{c['id']}_base.png"
    inp=[]; fc=[]
    if img:
        x=c.get('x',.5); cw=1286; cx=int(min(3840-cw,max(0,x*3840-cw/2)))
        z=0.07 if ty!='lyric' else 0.05
        inp+=['-ss',f'{s:.3f}','-i',FILM4]
        fc.append(f"[0:v]crop={cw}:1608:{cx}:276,scale=2160:2700:flags=lanczos,zoompan=z='1+{z}*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1350:fps=24,vignette=angle=0.45,noise=alls=7:allf=t,format=rgba[img];"
                  f"color=black:s=1080x1920:r=24,format=rgba[bk];[bk][img]overlay=0:0:shortest=1[v0]")
    else:
        inp+=['-f','lavfi','-i','color=black:s=1080x1920:r=24']
        fc.append("[0:v]noise=alls=5:allf=t,format=rgba[v0]")
    k=1; cur='v0'
    quick=d<2.6
    LAY=[(b,0,0.01,0)]+[(f"c4/{c['id']}_q{k}.png",dl,0.5,22) for k,dl in enumerate(DEL[c['id']])] if ty=='multi' else None
    for path,delay,fade,slide in LAY if LAY else (((b,0,0.01,0),(q,0.12,0.5,30),(a,0.45,0.45,16)) if quick else ((b,0,0.01,0),(q,0.25,0.9,36),(a,0.95,0.8,20))):
        if not os.path.exists(path): continue
        inp+=['-loop','1','-framerate','24','-i',path]
        yexp=f"'{slide}*max(0\\,1-(t-{delay})/{fade+0.4})'" if slide else '0'
        fo=f",fade=out:st={d-(0.3 if quick else 0.45):.3f}:d={0.3 if quick else 0.45}:alpha=1" if ty not in('end',) else ''
        fc.append(f"[{k}:v]format=rgba,fade=in:st={delay}:d={fade}:alpha=1{fo}[l{k}];[{cur}][l{k}]overlay=0:{yexp}:eval=frame[o{k}]"); cur=f'o{k}'; k+=1
    tail=",fade=in:st=0:d=0.35" if img and ty in('hook','ly1','meet','end','summary','rinki','mL') or c['id'] in('ly1',) else ''
    if ty=='end': tail+=f",fade=out:st={d-1.6:.3f}:d=1.6"
    fc.append(f"[{cur}]format=yuv420p{tail},setsar=1[v]")
    if not os.path.exists(out) or '--force' in sys.argv:
        r=subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fc),'-map','[v]','-frames:v',str(n),'-c:v','libx264','-preset','medium','-crf','17','-r','24',out],capture_output=True,text=True)
        print(c['id'],round(s,2) if s else '',n,r.stderr[-400:] or 'ok',flush=True)
open('listM.txt','w').write(''.join(f"file '{f}'\n" for f in files))
# audio: film segment + low booms
SR=48000
subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{A:.3f}','-t',f'{L+0.5:.3f}','-i',FILM,'-vn','-ac','2','-ar',str(SR),'mus.wav'])
y,_=sf.read('mus.wav'); y=y[:int(L*SR)]; n=len(y)
env=np.ones(n); fi=int(2.2*SR); env[:fi]=np.linspace(0,1,fi)**1.5; fo=int(3.2*SR); env[-fo:]*=np.linspace(1,0,fo)
y=y*env[:,None]
from scipy.signal import butter,lfilter
rng=np.random.default_rng(3)
def boom(g):
    x=np.arange(int(2.6*SR))/SR; f=52*np.exp(-x*1.1)+30; s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x*1.9)
    cl=rng.standard_normal(len(x))*np.exp(-x*35)*0.3; bl,al=butter(2,700/(SR/2)); return g*(s+lfilter(bl,al,cl))
def add(sig,t):
    i=int(t*SR); j=min(n,i+len(sig)); y[i:j]+=sig[:j-i,None]*0.55
for key,g in (('t1',0.5),('hook',0.8),('disha',1.0),('tagline',0.9),('end',0.6)): add(boom(g),starts[ids.index(key)])
# duck music under the 2:01 black card so the boom lands
i0=int(starts[ids.index('disha')]*SR); i1=int(starts[ids.index('ly1')]*SR)
y[i0:i1]*=np.linspace(0.55,1,i1-i0)[:,None]
y/=max(1.0,np.abs(y).max()/0.95); sf.write('audM.wav',y,SR)
subprocess.run(['ffmpeg','-v','error','-y','-i','audM.wav','-af','loudnorm=I=-14:TP=-1.2','-ar',str(SR),'audMn.wav'])
r=subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','listM.txt','-i','audMn.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart','rM_raw.mp4'],capture_output=True,text=True)
print('A',round(A,2),'L',round(L,2),'disha',round(starts[ids.index('disha')],2),r.stderr[-300:] or 'done')
