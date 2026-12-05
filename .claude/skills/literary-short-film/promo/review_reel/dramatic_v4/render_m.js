const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const C=JSON.parse(fs.readFileSync(__dirname+'/cards4.json'));const by=Object.fromEntries(C.map(c=>[c.id,c]));
const M=JSON.parse(fs.readFileSync(__dirname+'/multi.json'));
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+__dirname+'/card4.html');
for(const m of M){const items=m.items.map(i=>by[i]);const top=await p.evaluate(([m,it])=>buildMulti(m,it),[m,items]);
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(100);
await p.evaluate(()=>only('base'));await p.screenshot({path:`${__dirname}/c4/${m.id}_base.png`,omitBackground:true});
await p.evaluate(()=>only('q'));
for(let k=0;k<items.length;k++){await p.evaluate(k=>showItem(k),k);await p.screenshot({path:`${__dirname}/c4/${m.id}_q${k}.png`,omitBackground:true});}
await p.evaluate(()=>showItem(-1));await p.evaluate(()=>{document.querySelectorAll('#q .mi').forEach(e=>e.style.visibility='visible');for(const k of['base','q'])document.getElementById(k).style.visibility='visible'});
await p.screenshot({path:`${__dirname}/c4/${m.id}_preview.png`,omitBackground:true});console.log(m.id,'top',top);}
await b.close();})();
