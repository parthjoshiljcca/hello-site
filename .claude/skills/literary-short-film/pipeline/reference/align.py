import json,re,subprocess,difflib
from concurrent.futures import ThreadPoolExecutor
W='/tmp/claude-0/-home-user-hello-site/bd4698de-37cd-51d2-98c4-5ae808ae6e44/scratchpad/aw_%d.wav'
spans={'P1':(8,48),'P2':(50,104),'P3':(105,162),'P4':(165,218),'P5a':(220,272)}
def stt(t):
    p=W%int(t*10); subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-t','4','-i','blocks/song.wav','-ac','1',p])
    o=subprocess.run(['curl','-s','https://api.sarvam.ai/speech-to-text','-H','api-subscription-key: dummy','-F',f'file=@{p};type=audio/wav','--form-string','model=saarika:v2.5','--form-string','language_code=gu-IN'],capture_output=True,text=True).stdout
    try: return t,re.findall(r'[઀-૿]+',json.loads(o).get('transcript',''))
    except Exception: return t,[]
times=[x/2 for a,b in spans.values() for x in range(int(a*2),int(b*2),4)]
with ThreadPoolExecutor(6) as ex: win=dict(ex.map(stt,times))
json.dump(win,open('blocks/align_win.json','w'))
S={P['p']:P for P in json.load(open('script.json'))}
def hit(words,keys): return any(difflib.SequenceMatcher(None,w,k).ratio()>0.72 for w in words for k in keys)
out={}
for p,(a,b) in spans.items():
    ts=sorted(t for t in win if a<=t<b); prev=a; starts=[]
    for gu,en in S[p]['chunks']:
        ws=sorted(re.findall(r'[઀-૿]+',gu),key=len,reverse=True)[:3]
        found=next((t for t in ts if t>=prev and hit(win[t],ws)),None)
        st=(found+1.2) if found is not None else None
        starts.append(st); prev=found if found is not None else prev
    # end of paragraph: last window with any words
    last=max([t for t in ts if len(win[t])>=2],default=b-4)+4
    out[p]={'starts':starts,'end':last}
json.dump(out,open('blocks/align.json','w'))
for p,v in out.items(): print(p,[None if s is None else round(s,1) for s in v['starts']],'end',round(v['end'],1))
