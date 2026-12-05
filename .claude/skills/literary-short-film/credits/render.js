const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const spec=JSON.parse(process.argv[2]);const dir=process.argv[3];fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('file://'+__dirname+'/credit.html');await p.evaluate(s=>build(s),spec);await p.evaluate(()=>document.fonts.ready);
const n=Math.round(spec.dur*24);
for(let i=0;i<n;i++){const t=i*1000/24;await p.evaluate(t=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=t}),t);
await p.screenshot({path:`${dir}/f${String(i).padStart(4,'0')}.png`,omitBackground:!spec.black});}
await b.close();})();
