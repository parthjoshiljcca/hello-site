const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const C=JSON.parse(fs.readFileSync(__dirname+'/cards4.json'));fs.mkdirSync(__dirname+'/c4',{recursive:true});
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+__dirname+'/card4.html');
for(const c of C){await p.evaluate(c=>build(c),c);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(80);
const top=await p.evaluate(()=>{const e=document.querySelector('#q .bot');return e?Math.round(e.getBoundingClientRect().top):-1});
for(const L of ['base','q','a']){await p.evaluate(L=>only(L),L);await p.screenshot({path:`${__dirname}/c4/${c.id}_${L}.png`,omitBackground:true});}
console.log(c.id,'textTop',top);}
await b.close();})();
