import subprocess,sys
M='/tmp/claude-0/-home-user-hello-site/bd4698de-37cd-51d2-98c4-5ae808ae6e44/scratchpad/movie'
STAGE={'child':"eq=saturation=0.92:contrast=0.96:gamma=1.02,colorbalance=rm=0.035:gm=0.012:bm=-0.035:rh=0.01,curves=all='0/0.035 0.5/0.51 1/0.955'",
 'youth':"eq=saturation=0.86:contrast=0.95,colorbalance=rm=0.015:bm=-0.015:rh=-0.01,curves=all='0/0.04 0.5/0.5 1/0.95'",
 'family':"eq=saturation=0.84:contrast=0.95,colorbalance=rm=0.012:gm=0.004:bm=-0.012,curves=all='0/0.045 0.5/0.5 1/0.945'",
 'middle':"eq=saturation=0.77:contrast=0.94,colorbalance=rm=-0.005:bm=0.012:rh=-0.02:bh=0.012,curves=all='0/0.05 0.5/0.495 1/0.94'",
 'old':"eq=saturation=0.68:contrast=0.92,colorbalance=rh=-0.02:bh=0.015:rs=-0.01,curves=all='0/0.06 0.5/0.49 1/0.915'",
 'sunset':"eq=saturation=0.86:contrast=0.94,colorbalance=rm=0.02:rh=0.025:bm=-0.01,curves=all='0/0.05 0.5/0.5 1/0.93'"}
def stage(tag):
    import re
    m=re.match(r'S(\d+)',tag); n=int(m.group(1)) if m else 0
    if tag=='S26': return 'sunset'
    if n<=6: return 'child'
    if n<=11: return 'youth'
    if n<=15: return 'family'
    if n<=20: return 'middle'
    return 'old'
FINISH="split[a][b];[b]gblur=sigma=18,curves=all='0/0 0.6/0.15 1/0.6'[g];[a][g]blend=all_mode=screen:all_opacity=0.10,vignette=angle=0.32,noise=alls=5:allf=t"
DES=",hue=s='max(0.6,1-max(0,t-10)/12)'"
def G(y=42,slow=1,fo=None,hold=0,st='youth',fin=0,fout=0,dur=0):
    s=f",setpts={slow}*PTS" if slow!=1 else ""
    h=f",tpad=stop_mode=clone:stop_duration={hold}" if hold else ""
    f=f",fade=out:st={fo}:d=1.6" if fo is not None else ""
    if fin: f+=f",fade=in:st=0:d={fin}"
    if fout and fo is None: f+=f",fade=out:st={dur-fout:.3f}:d={fout}"
    return f"setpts=PTS-STARTPTS{s},crop=1280:536:0:{y},scale=1920:804:flags=lanczos,{STAGE[st]}{DES if st=='sunset' else ''},{FINISH},pad=1920:1080:0:138:black{h}{f},fps=24,format=yuv420p,setsar=1"
R=lambda n:f'raw/{n}.mp4'
def c(n,a,b,y=42,sl=1,fo=None,hold=0,tag=None): return dict(k='clip',p=R(n),ss=a,dd=b-a,y=y,sl=sl,fo=fo,hold=hold,tag=tag or n)
def seqv(d,dur,tag): return dict(k='seq',p=f'cr/{d}/f%04d.png',dur=dur,tag=tag)
def card(png,dur,tag,fi=1.2): return dict(k='card',p=f'{M}/cards/{png}.png',dur=dur,fi=fi,tag=tag)
S=[dict(k='black',dur=2.16,tag='black'),seqv('t_lit',4.5,'open'),
c('S01_v2',0.1,9.9,30,1.136),c('S02_v2',0.1,9.9,42,1.136),c('S03_v2',0.1,7.9),c('S03_v2',7.9,10.0,42,2.0,2.6,tag='S03slow'),
card('title3',5.0,'TITLE'),
c('S04_v2',0.1,8.22),c('S05_v2',0.6,9.9),c('S05A_b',4.2,8.8),c('new_c294',0.05,10.0),c('S06',0.05,9.95),
c('S07A',0.7,7.6),c('S07B',3.0,10.0,20),c('S07C',0.6,5.6),c('S08',0.05,5.5),c('S09',2.5,8.5),
c('S10',0.05,10.0),c('S10A',0.05,10.0),c('S11m',0.05,10.0),c('S11a',0.05,10.0),c('S11B',1.83,4.96),c('S13B',1.0,6.0,42,1.2),
c('S12pre',6.0,10.0,30),c('S12',0.05,5.45,30),c('S13',0.05,5.45,30),
c('S14diya',0.0,4.0),c('S14',0.0,8.0),c('S15A',0.15,6.0,30),c('S15B',0.0,4.0),c('S15C',6.1,11.95,30),
c('S16',3.0,10.0),c('S17_v2',0.7,2.5),c('S17_v2',3.0,5.4),c('S17_v2',7.2,10.0),
c('S18',0.05,1.75),c('S18',4.9,10.0),c('S19a',2.0,10.0),c('S20',2.0,5.0),c('S20',6.0,10.0,42,1.25),
c('S21',0.05,10.0),c('S22',2.0,10.0),c('S23',2.0,10.0),c('S24',0.05,10.0),c('S25x',0.05,6.0,42,tag='S25A'),c('S25B',0.05,6.0),
c('S26',0.05,10.0,42,1.33,None,4.0,tag='S26'),
dict(k='black',dur=1.0,tag='black2'),card('title3',8.0,'ENDTITLE',1.5),
seqv('e_screen',3.8,'e1'),seqv('e_story',3.8,'e2'),seqv('e_music',3.8,'e3'),seqv('e_film',3.8,'e4'),seqv('e_end',4.0,'end')]
OFF=3.6
DIP={('S13B','S12pre'):0.45,('S15C','S16'):0.5,('S19a','S20'):0.35,('S20','S21'):0.7,('S24','S25A'):0.35,('S25B','S26'):0.5,('S10A','S11m'):0.3}
inp=[];fc=[];L=0;mk={}
for n,s in enumerate(S):
    k=s['k']
    if k=='black': inp+=['-f','lavfi','-t',str(s['dur']),'-i','color=black:s=1920x1080:r=24']; fc.append(f'[{n}]format=yuv420p,setsar=1[s{n}]'); d=s['dur']
    elif k=='seq': inp+=['-framerate','24','-i',s['p']]; fc.append(f'[{n}]noise=alls=6:allf=t,format=yuv420p,setsar=1[s{n}]'); d=s['dur']
    elif k=='card': d=s['dur']; inp+=['-loop','1','-framerate','24','-t',str(d),'-i',s['p']]; fc.append(f"[{n}]noise=alls=5:allf=t,fade=in:st=0:d={s['fi']},fade=out:st={d-1.2}:d=1.2,format=yuv420p,setsar=1[s{n}]")
    else:
        d=s['dd']*s['sl']+s['hold']; fo=s['fo']
        if s['tag']=='S26': fo=d-2.5
        prevt=S[n-1].get('tag'); nxtt=S[n+1].get('tag') if n+1<len(S) else None
        fin=DIP.get((prevt,s['tag']),0); fout=DIP.get((s['tag'],nxtt),0)
        inp+=['-ss',str(s['ss']),'-t',str(s['dd']),'-i',s['p']]; fc.append(f"[{n}]{G(s['y'],s['sl'],fo,s['hold'],stage(s['tag']),fin,fout,d)}[s{n}]")
    mk.setdefault(s['tag'],round(L,2)); L+=d
N=len(S); fc.append(''.join(f'[s{i}]' for i in range(N))+f'concat=n={N}:v=1:a=0[base]')
OV=[('b_cr1',mk['S01_v2']+1.0),('b_music',mk['S02_v2']+1.5),('b_cr2',mk['S04_v2']+1.0),('b_cr3',mk['S05_v2']+1.0),('b_years',mk['S21']+0.8)]
cur='base';i=N
for d,t in OV:
    inp+=['-itsoffset',str(t),'-framerate','24','-i',f'cr/{d}/f%04d.png']; fc.append(f'[{i}]format=rgba[o{i}];[{cur}][o{i}]overlay=0:0:eof_action=pass[v{i}]'); cur=f'v{i}'; i+=1
LK=[]
for _t,_d,_o in LK:
    inp+=['-loop','1','-t',str(_d),'-i','leak.png']; fc.append(f'[{i}]format=rgba,colorchannelmixer=aa={_o},fade=in:st=0:d={_d/2:.2f}:alpha=1,fade=out:st={_d/2:.2f}:d={_d/2:.2f}:alpha=1,setpts=PTS+{_t:.3f}/TB[l{i}];[{cur}][l{i}]overlay=0:0:eof_action=pass[x{i}]'); cur=f'x{i}'; i+=1
import json as _j
_R=_j.load(open('lyrics_whisper_times.json')); _f=lambda x:(x if x<203.57 else x+38.07)+OFF
for _k,_r in enumerate(_R):
    _a=_f(_r['start'])-0.15; _b=_f(_r['end'])+0.4
    if _k+1<len(_R): _b=min(_b,_f(_R[_k+1]['start'])-0.25)
    _b=max(_b,_a+1.6); _d=round(_b-_a,2)
    inp+=['-loop','1','-t',str(_d),'-i',f'capimg/cap_{_k:02d}.png']
    fc.append(f'[{i}]format=rgba,fade=in:st=0:d=0.2:alpha=1,fade=out:st={_d-0.25:.2f}:d=0.25:alpha=1,setpts=PTS+{_a:.3f}/TB[c{i}];[{cur}][c{i}]overlay=0:0:eof_action=pass[w{i}]'); cur=f'w{i}'; i+=1
inp+=['-i','audio1_ext8.wav']; fc.append(f'[{i}]adelay={int(OFF*1000)}:all=1,atrim=0:{L},afade=t=in:st={OFF}:d=1.0,afade=t=out:st={L-4.5}:d=4.5,loudnorm=I=-16:TP=-1.5[a]')
out=sys.argv[1]; br=sys.argv[2] if len(sys.argv)>2 else '10M'
fc.append(f'[{cur}]scale=3840:2160:flags=lanczos,unsharp=5:5:0.35:5:5:0,format=yuv420p10le[uhd]')
cmd=['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fc),'-map','[uhd]','-map','[a]','-c:v','libx265','-preset','fast','-b:v',br,'-maxrate','14M','-bufsize','24M','-x265-params','log-level=error','-tag:v','hvc1','-pix_fmt','yuv420p10le','-r','24','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart',out]
print('L=',round(L,1))
for k in ['S01_v2','TITLE','S04_v2','S07B','S10','S11a','S12','S15A','S16','S21','S26','ENDTITLE','end']: print(k,mk[k])
song=lambda s:s+OFF; ext=lambda s:(s+38.07 if s>205 else s)+OFF
print('anchors film: P1',song(3.4),'pan man to',song(32.7),'marusthal',song(35.0),'P3',song(93.6),'balpan',song(117),'P4',song(148.6),'jivansathi',song(163),'refrain',song(197),'P5',ext(205.6),'final',ext(254.8))
if '--dry' not in sys.argv:
    r=subprocess.run(cmd,capture_output=True,text=True); print(r.stderr[-800:] or 'render ok')
