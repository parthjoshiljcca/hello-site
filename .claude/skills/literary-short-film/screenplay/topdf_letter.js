const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+process.argv[2]);await p.evaluate(()=>document.fonts.ready);
await p.pdf({path:process.argv[3],format:'Letter',displayHeaderFooter:true,headerTemplate:'<div style="width:100%;font-size:9pt;font-family:Courier;text-align:right;padding-right:0.5in"><span class=pageNumber></span>.</div>',footerTemplate:'<div></div>',margin:{top:'1in',bottom:'1in',left:'0.6in',right:'0.4in'}});await b.close();})();
