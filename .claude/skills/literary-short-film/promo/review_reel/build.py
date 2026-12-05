import json,subprocess,os,sys
FILM='../sp/Man_Ek_Marusthal_FINAL_v7.mp4'
C=json.load(open('cards.json'));os.makedirs('seg',exist_ok=True)
TARGET_A=71.2
pre=sum(round(c['dur']*24) for c in C[:[x['id'] for x in C].index('disha')] if c['id']!='hook')
C[[x['id'] for x in C].index('hook')]['dur']=((117.9-TARGET_A)*24-pre)/24
fr=[round(c['dur']*24) for c in C]
t=0;sync_at=None
for c,n in zip(C,fr):
    if c['id']=='disha': sync_at=t
    t+=n/24
L=t; A=117.9-sync_at
st=A+0; t=0; files=[]
for c,n in zip(C,fr):
    d=n/24
    s=A+t if c['shot']=='sync' else c['shot']
    out=f"seg/{c['id']}.mp4"; files.append(out)
    end=c['type']=='end'
    bg="scale=-2:1920,crop=1080:1920,gblur=sigma=%d,eq=brightness=%s:saturation=0.8"%((14,'-0.30') if end else (40,'-0.16'))
    pre=f"[0:v]crop=1920:804:0:138,{bg}[v1];" if end else f"[0:v]crop=1920:804:0:138,split[a][b];[a]{bg}[bg];[b]scale=1080:-2:flags=lanczos[fg];[bg][fg]overlay=0:330[v1];"
    fc=pre+f"[1:v]format=rgba,fade=in:st=0:d=0.3:alpha=1,fade=out:st={d-0.3:.3f}:d=0.3:alpha=1[c];[v1][c]overlay=0:0,fps=24,format=yuv420p,setsar=1[v]"
    if c['id']=='hook': fc=fc.replace(',fps=24',',fade=in:st=0:d=1.6,fps=24')
    if c['type']=='black': fc=f"color=black:s=1080x1920:r=24,format=yuv420p,setsar=1[v]"
    if end: fc=fc.replace(',fps=24',f',fade=out:st={d-1.2:.3f}:d=1.2,fps=24')
    if not os.path.exists(out) or '--force' in sys.argv:
        r=subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{s:.3f}','-i',FILM,'-loop','1','-framerate','24','-i',f"cards/{c['id']}.png",'-filter_complex',fc,'-map','[v]','-frames:v',str(n),'-c:v','libx264','-preset','medium','-crf','17','-r','24',out],capture_output=True,text=True)
        print(c['id'],round(s,2),n,r.stderr[-300:] or 'ok')
    t+=d
open('list.txt','w').write(''.join(f"file '{f}'\n" for f in files))
subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{A:.3f}','-t',f'{L:.3f}','-i',FILM,'-vn','-af',f'afade=t=in:st=0:d=2.2,afade=t=out:st={L-3.5:.3f}:d=3.5,loudnorm=I=-14:TP=-1.5','-ar','48000','-ac','2','aud.wav'])
r=subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','list.txt','-i','aud.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart','Man_Ek_Marusthal_Audience_Reactions_9x16.mp4'],capture_output=True,text=True)
print('A',round(A,2),'L',round(L,2),'disha at',round(sync_at,2),r.stderr[-300:] or 'done')
