const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const R=JSON.parse(fs.readFileSync(process.argv[2]));const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('file://'+__dirname+'/cap.html');await p.evaluate(()=>document.fonts.ready);
for(let i=0;i<R.length;i++){await p.evaluate(([g,e])=>set(g,e),[R[i].gu_fixed,R[i].en]);await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:`${__dirname}/cap_${String(i).padStart(2,'0')}.png`,omitBackground:true});}
await b.close();})();
