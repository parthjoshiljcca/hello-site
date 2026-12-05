import subprocess,sys
A=float(sys.argv[1]);D=float(sys.argv[2]);OUT=sys.argv[3]
src=open('build_final2.py').read().split("R=lambda n")[0]; ns={}; exec(src,ns); G=ns['G']; stage=ns['stage']
M='/tmp/claude-0/-home-user-hello-site/bd4698de-37cd-51d2-98c4-5ae808ae6e44/scratchpad/movie'
hero=254.8-A
b1=[('S01_v2',5.4,30),('S03_v2',6.2,42),('S04_v2',2.0,42),('S05A_b',5.2,42),('new_c294',3.0,42),('S07B',3.1,20),('S07C',4.2,42)]
b2=[('S10',6.2,42),('S10A',5.6,42),('S12',4.6,30),('S13',5.6,30),('S15B',1.4,42),('S18',8.2,42),('S20',6.3,42),('S21',6.0,42),('S23',3.2,42),('S24',7.6,42)]
items=[('seq','e_film3',3.0)]+[('clip',t,s,D,1,y) for t,s,y in b1]+[('seq','e_story_t',3.0)]+[('clip',t,s,D,1,y) for t,s,y in b2]
pre=6.0+D*(len(b1)+len(b2)); items+= [('clip','S26',0.05,round(6.3/1.33,3),1.33,42),('card','title3',5.25),('seq','e_rel',round(max(8.6,275.0-A-(pre+6.3+5.25)),2))]
inp=[];fc=[];L=0
subprocess.run(['ffmpeg','-v','error','-y','-ss',str(A),'-t','60','-i','audio1.mp3','-af','afade=t=in:st=0:d=3','-ar','48000','tz_audio.wav'])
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
fc.append(f'[{N+2}:a]atrim=0:{L},afade=t=out:st={L-2.3}:d=2.3[au]')
a=hero-0.15; dur=5.9
inp+=['-loop','1','-t',str(dur),'-i','capimg/cap_26.png']; fc.append(f'[{N}]format=rgba,fade=in:st=0:d=0.25:alpha=1,fade=out:st={dur-0.35}:d=0.35:alpha=1,setpts=PTS+{a:.3f}/TB[c];[b][c]overlay=0:0:eof_action=pass[v0]')
a2=264.0-A-0.15; d2=round(L-0.6-a2,2)
inp+=['-loop','1','-t',str(d2),'-i','capimg/cap_27.png']; fc.append(f'[{N+1}]format=rgba,fade=in:st=0:d=0.25:alpha=1,fade=out:st={d2-0.5}:d=0.5:alpha=1,setpts=PTS+{a2:.3f}/TB[c2];[v0][c2]overlay=0:0:eof_action=pass[v]')
inp+=['-i','tz_audio.wav']
r=subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fc),'-map','[v]','-map','[au]','-c:v','libx264','-preset','slow','-b:v','12M','-maxrate','15M','-bufsize','24M','-pix_fmt','yuv420p','-r','24','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart',OUT],capture_output=True,text=True)
print('L=',round(L,2),'S26 at',round(pre,2),'hero',round(hero,2),r.stderr[-300:] or 'ok')
