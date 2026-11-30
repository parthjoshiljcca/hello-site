// Builds the full-wrap paperback cover (back + spine + front) for Notion Press as a print-ready PDF:
// the front art, a black spine and the back cover (a dark sky over the sunset landscape, with the blurb, the
// book's promise and About the Author).
// Sizes follow Notion Press's 5x8 cover template: 0.139 in bleed all round, text kept in the safe
// zone 0.5 in inside the trim, and the barcode and MRP box at the foot of the back left clear. Spine
// width depends on page count and paper: Notion Press's template gives 0.563 in for 248 pages of
// cream paper (0.00227 in a page), so the default, 0.536 in, is for this interior's 235 (236) pages.
// Check it against the template Notion Press gives after the final interior is uploaded.
// The page is laid out in RGB and converted to a CMYK PDF with Ghostscript, as Notion Press asks.
//
//   node make_cover.js [--spine=0.536] [--bleed=0.139]  -> out/hidden-uttarakhand-cover.pdf (+ a .png preview)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const opt = (k, d) => +(process.argv.find(a => a.startsWith(`--${k}=`)) || `=${d}`).split('=')[1];
const TRIM_W = 5, TRIM_H = 8, BLEED = opt('bleed', .139);
const PAGES = +(execFileSync('pdfinfo', [path.join(__dirname, 'out', 'hidden-uttarakhand-interior.pdf')]).toString().match(/Pages:\s+(\d+)/)[1]);
const SPINE = opt('spine', +(Math.ceil(PAGES / 2) * 2 * .563 / 248).toFixed(3));   // unless given, from the page count
const W = BLEED * 2 + TRIM_W * 2 + SPINE, H = TRIM_H + BLEED * 2;
const DIR = __dirname;
const ZONE = { x: 1.85, y: 6.1 };   // barcode keep-out, inches from the back's top-left bleed corner

// The back cover sells the book: a hook, the blurb, the book's promise, a short author line
const PEAK = `<svg viewBox="0 0 24 12" width="26" height="13"><path d="M1 11 L7 4 L10 7 L14 1 L19 7 L21 5 L23 11" fill="none" stroke="#c9a45a" stroke-width="1.1" stroke-linejoin="round"/><path d="M12.4 3.3 L14 1 L15.6 3.2 L14.7 2.9 L14 3.7 L13.3 2.9Z" fill="#c9a45a"/></svg>`;

const page = `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family: Alegreya; src: url(fonts/Alegreya-400.ttf); }
  @font-face { font-family: Alegreya; font-style: italic; src: url(fonts/Alegreya-400i.ttf); }
  @font-face { font-family: 'Alegreya SC'; src: url(fonts/AlegreyaSC-500.ttf); }
  @font-face { font-family: Cinzel; src: url(fonts/Cinzel-400.ttf); }
  @font-face { font-family: Cinzel; font-weight: 600; src: url(fonts/Cinzel-600.ttf); }
  @page { size: ${W}in ${H}in; margin: 0; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${W}in; height: ${H}in; background: #000; }
  .panel { position: absolute; top: 0; height: ${H}in; overflow: hidden; }
  /* back: black; text in the template's safe zone, 0.5 in inside the trim */
  .back { left: 0; width: ${BLEED + TRIM_W}in; color: #f1ede4;
          background: radial-gradient(ellipse 90% 40% at 50% 12%, rgba(40,70,78,.35), transparent 70%), linear-gradient(#00151b 0%, #04191f 45%, #102a30 72%, #18302f 100%); }
  /* the sunset landscape along the foot of the back, fading up into the sky */
  .back .land { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; display: block;
                -webkit-mask-image: linear-gradient(transparent 0%, #000 26%); mask-image: linear-gradient(transparent 0%, #000 26%); }
  .back .safe { position: absolute; left: ${BLEED + .5}in; right: .5in; top: ${BLEED + .5}in; bottom: ${BLEED + 1.5}in; }
  .back .hook { font: italic 17pt/1.2 Alegreya; text-align: center; color: #f2c25a; margin-top: 0; text-shadow: 0 1pt 6pt rgba(0,0,0,.6); }
  .back .blurb { margin-top: .15in; padding: 0 .07in; }
  .back .blurb p { font: 9.3pt/1.42 Alegreya; text-align: justify; hyphens: auto; margin-bottom: .5em; color: #f1ede4; }
  .back .blurb p.turn { font-style: italic; color: #f2c25a; text-align: center; }
  .back .blurb b { font-weight: 400; font-style: italic; color: #f2c25a; }
  .rule { display: flex; align-items: center; justify-content: center; gap: .1in; margin: .14in 0 .1in; }
  .rule span { display: block; width: 1.05in; border-top: .7pt solid #c9973a; }
  .back .promise { text-align: center; font: 8.2pt/1.75 'Alegreya SC'; letter-spacing: .06em; color: #f2c25a; }
  .back .promise em { font-style: normal; color: #f2c25a; }
  .back .bio span { font-style: italic; color: #e9e4da; }
  .back .bio { margin-top: .16in; text-align: center; font: italic 8.4pt/1.45 Alegreya; color: #e9e4da; padding: 0 .1in; }
  .back img.author { display: block; width: 1.95in; margin: .03in auto 0; }
  /* Notion Press's upload check reserves the lower right of the back for the barcode (seen on its
     preview at about 1.9 in from the left bleed edge and 6.3 in from the top): kept empty, flat black */
  .back .barcode { position: absolute; left: ${ZONE.x}in; top: ${ZONE.y}in; right: 0; bottom: 0; }   /* no text here; the landscape shows through */
  .back .tag { position: absolute; left: ${BLEED + .5}in; bottom: ${BLEED + .32}in; font: 7.4pt Cinzel; letter-spacing: .22em; color: #f1ede4; text-transform: uppercase; line-height: 1.75;
               border-left: 1.3pt solid #e0a537; padding-left: .13in; }
  /* spine */
  .spine { left: ${BLEED + TRIM_W}in; width: ${SPINE}in; background: #000; }
  .spine .txt { position: absolute; left: 50%; top: 50%; width: ${TRIM_H - .9}in; transform: translate(-50%, -50%) rotate(90deg);
                display: flex; align-items: center; justify-content: space-between; color: #e2b75a; white-space: nowrap; }
  .spine .t { font: ${Math.min(14, SPINE * 72 * .42).toFixed(1)}pt Cinzel; letter-spacing: .14em; }
  .spine .a { font: ${Math.min(9, SPINE * 72 * .26).toFixed(1)}pt Cinzel; letter-spacing: .18em; color: #c9a45a; }
  .spine .m { width: ${(SPINE * .38).toFixed(2)}in; }
  /* front */
  .front { left: ${BLEED + TRIM_W + SPINE}in; width: ${TRIM_W + BLEED}in; }
  .front img { width: 100%; height: 100%; object-fit: cover; object-position: 0 50%; display: block; }
</style></head><body>
  <div class="panel back"><img class="land" src="cover/back-landscape.jpg"><div class="safe">
    <div class="hook">If the forest calls your name —<br>don’t answer.</div>
    <div class="blurb">
      <p>In October 2026, Professor Parth went to Uttarakhand to <i>relax</i>. He took two friends, one driver, three sweaters, and a notebook for the legends he heard.</p>
      <p>He came back with a police statement, a YouTube channel that won’t stop tagging him — and the phone number of a man who wanted something buried under the snow of Nanda Devi badly enough to chase them across an entire state.</p>
      <p class="turn">In 1965, a nuclear device was lost on that mountain. It has never been found.</p>
      <p>From a locked room in Mussoorie to the bells of Chitai, from a lake full of strangers’ bones to a forest that calls your name, <b>Hidden Uttarakhand</b> is a road trip through the untold stories of the Devbhoomi — and a chase that refuses to stay buried.</p>
    </div>
    <div class="rule"><span></span>${PEAK}<span></span></div>
    <div class="promise">Everything marked as <em>fact</em> is fact.<br>Everything marked as <em>legend</em> is legend.<br>Everything else is a <em>story</em>.</div>
    <div class="bio">Prof. Parth D. Joshi teaches young minds how machines think, writes code while the house sleeps, and collects stories of gods, ghosts and the places where the two meet. He is the author of <span>Ramayana Reimagined: The Eternal Legacy</span>.</div>
    <img class="author" src="cover/author-logo.png">
  </div>
  <div class="tag">Fiction<br>Folklore<br>Adventure</div>
  <div class="barcode"></div></div>
  <div class="panel spine"><div class="txt"><span class="t">HIDDEN UTTARAKHAND</span>
    <svg class="m" viewBox="0 0 64 34"><path d="M2 32 L20 10 L28 18 L40 2 L62 32 Z" fill="none" stroke="#c9a45a" stroke-width="3" stroke-linejoin="round"/></svg>
    <span class="a">PARTH D. JOSHI</span></div></div>
  <div class="panel front"><img src="cover/front-art-300dpi.jpg"></div>
</body></html>`;

(async () => {
  fs.writeFileSync(path.join(DIR, 'cover.html'), page);
  fs.mkdirSync(path.join(DIR, 'out'), { recursive: true });
  const browser = await chromium.launch();
  const p = await browser.newPage({ viewport: { width: Math.round(W * 96), height: Math.round(H * 96) } });
  await p.goto('file://' + path.join(DIR, 'cover.html'));
  await p.evaluate(() => document.fonts.ready);
  const hits = await p.evaluate(({ x, y }) => {
    const px = 96, out = [];
    for (const el of document.querySelectorAll('.back *:not(.barcode):not(.land)')) {
      if (el.children.length) continue;
      const r = el.getBoundingClientRect();
      if (r.width && r.right / px > x && r.bottom / px > y) out.push(`${el.className || el.tagName} ends at ${(r.right / px).toFixed(2)}, ${(r.bottom / px).toFixed(2)} in`);
    }
    const last = Math.max(...[...document.querySelectorAll('.back .safe > *')].map(e => e.getBoundingClientRect().bottom)) / px;
    return { out, last };
  }, ZONE);
  console.log(`back content ends ${hits.last.toFixed(2)} in from the top (barcode zone starts ${ZONE.y})`);
  if (hits.out.length) { console.error('in the barcode zone:\n  ' + hits.out.join('\n  ')); process.exit(1); }
  const rgb = path.join(DIR, 'out', 'cover-rgb.pdf'), cmyk = path.join(DIR, 'out', 'hidden-uttarakhand-cover.pdf');
  await p.pdf({ path: rgb, width: `${W}in`, height: `${H}in`, printBackground: true, preferCSSPageSize: true });
  execFileSync('gs', ['-q', '-dSAFER', '-dBATCH', '-dNOPAUSE', '-sDEVICE=pdfwrite', '-dPDFSETTINGS=/prepress', '-sColorConversionStrategy=CMYK',
    '-sProcessColorModel=DeviceCMYK', '-dAutoRotatePages=/None', `-sOutputFile=${cmyk}`, rgb]);
  fs.unlinkSync(rgb);
  await p.screenshot({ path: path.join(DIR, 'out', 'hidden-uttarakhand-cover-preview.png') });
  await browser.close();
  console.log(`cover: ${W.toFixed(3)} x ${H.toFixed(3)} in (spine ${SPINE} in, bleed ${BLEED} in)`);
})().catch(e => { console.error(e); process.exit(1); });
