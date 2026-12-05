import numpy as np,subprocess,sys
# find static logo: edges present consistently across frames => mean of abs gradient high, while frame content varies
for clip in sys.argv[1:]:
    w,h=map(int,subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0',clip],capture_output=True,text=True).stdout.strip().split(','))
    cw,ch=260,110
    raw=subprocess.run(['ffmpeg','-v','error','-i',clip,'-vf',f'crop={cw}:{ch}:{w-cw}:{h-ch},format=gray','-f','rawvideo','-'],capture_output=True).stdout
    f=np.frombuffer(raw,np.uint8).reshape(-1,ch,cw).astype(float)
    g=np.abs(np.diff(f,axis=2))[:,:,:]  # horizontal gradient
    m=g.mean(0); s=f.std(0)
    mask=(m>6)
    ys,xs=np.nonzero(mask)
    print(clip,w,h,'logo bbox x',w-cw+xs.min(),w-cw+xs.max(),'y',h-ch+ys.min(),h-ch+ys.max(),'n',mask.sum())
