const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const C=JSON.parse(fs.readFileSync(__dirname+'/cards.json'));const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+__dirname+'/card.html');
for(const c of C){await p.evaluate(c=>build(c),c);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(100);
const ov=await p.evaluate(()=>{const e=document.querySelector('.card,.big,.lyric');return e?Math.round(e.getBoundingClientRect().bottom):0});
await p.screenshot({path:`${__dirname}/cards/${c.id}.png`,omitBackground:true});console.log(c.id,'bottom',ov);}
await b.close();})();
