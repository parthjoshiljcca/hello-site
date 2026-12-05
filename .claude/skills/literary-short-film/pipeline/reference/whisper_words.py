from faster_whisper import WhisperModel
import json,time
t=time.time()
m=WhisperModel('medium',device='cpu',compute_type='int8',cpu_threads=4)
import numpy as np,subprocess
aud=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','sep/htdemucs/audio1/vocals.wav','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
segs,info=m.transcribe(aud,language='gu',word_timestamps=True,vad_filter=True,beam_size=5,condition_on_previous_text=False)
words=[]
for s in segs:
    for w in s.words: words.append(dict(w=w.word.strip(),s=round(w.start,2),e=round(w.end,2)))
json.dump(words,open('whisper_words.json','w'),ensure_ascii=False)
print('words',len(words),'time',round(time.time()-t),'s'); print(' '.join(x['w'] for x in words[:25]))
