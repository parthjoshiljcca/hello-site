// Renders the Bagadwal ki Bansuri artwork from poster.html: the 3000x3000 streaming cover, the 1920x1080
// YouTube thumbnail and the 1080x1920 Shorts/Reels/Story poster.
//
//   NODE_PATH=$(npm root -g) node render_poster.js
const { chromium } = require('playwright');
const path = require('path');
const JOBS = [['square', 3000, 3000, 'bagadwal-ki-bansuri-cover-3000.jpg'],
              ['thumb', 1920, 1080, 'bagadwal-ki-bansuri-youtube-thumbnail.jpg'],
              ['tall', 1080, 1920, 'bagadwal-ki-bansuri-poster-9x16.jpg'],
              ['closeSquare', 3000, 3000, 'bagadwal-ki-bansuri-aanchhari-cover-3000.jpg'],
              ['closeThumb', 1920, 1080, 'bagadwal-ki-bansuri-aanchhari-youtube-thumbnail.jpg'],
              ['closeTall', 1080, 1920, 'bagadwal-ki-bansuri-aanchhari-poster-9x16.jpg']];
(async () => {
  const b = await chromium.launch();
  for (const [mode, w, h, file] of JOBS) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto('file://' + path.join(__dirname, 'poster.html') + '?mode=' + mode);
    await p.evaluate(async () => { await window.ready; await Promise.all([...document.images].map(i => i.decode && i.decode())); });
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(__dirname, file), type: 'jpeg', quality: 94 });
    await p.close();
    console.log('wrote', file);
  }
  await b.close();
})();
