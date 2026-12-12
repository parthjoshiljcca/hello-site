// Renders the 3000x3000 song cover (Spotify artwork) from cover.html, in both spellings of the title.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 3000, height: 3000 } });
  await p.goto('file://' + path.join(__dirname, 'cover.html'));
  await p.evaluate(() => document.fonts.ready);
  for (const [en, hi, file] of [['BAGDWAL KI<br>BANSURI', 'बगड्वाल की बाँसुरी', 'bagdwal-ki-bansuri-cover.jpg'],
                                ['BAGADWAL KI<br>BANSURI', 'बगड़वाल की बाँसुरी', 'bagadwal-ki-bansuri-cover.jpg']]) {
    await p.evaluate(([en, hi]) => { document.getElementById('t').innerHTML = en; document.getElementById('h').textContent = hi; }, [en, hi]);
    await p.screenshot({ path: path.join(__dirname, file), type: 'jpeg', quality: 95 });
  }
  await b.close();
})();
