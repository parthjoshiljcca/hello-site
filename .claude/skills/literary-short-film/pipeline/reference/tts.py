import json,base64,subprocess,urllib.request,os
S=json.load(open('script.json'));os.makedirs('vo/chunks',exist_ok=True)
for P in S:
    for i,(gu,en) in enumerate(P['chunks']):
        out=f"vo/chunks/{P['p']}_{i}.wav"
        if os.path.exists(out): continue
        body=json.dumps({"text":gu,"target_language_code":"gu-IN","speaker":"aditya","model":"bulbul:v3","pace":(0.72 if P["p"]=="P5b" else 0.82),"speech_sample_rate":48000}).encode()
        r=urllib.request.Request("https://api.sarvam.ai/text-to-speech",body,{"Content-Type":"application/json","api-subscription-key":"dummy"})
        d=json.load(urllib.request.urlopen(r,timeout=120))
        open(out,'wb').write(base64.b64decode(''.join(d['audios'])))
        print(out)
