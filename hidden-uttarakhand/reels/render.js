// node render.js <mode: who|card> [--stills=1,5,9]
// Renders reel.html at 1080x1920, 30 fps, and muxes the song's chorus underneath.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const mode = process.argv[2] || 'who';
const stills = (process.argv.find(a => a.startsWith('--stills=')) || '').slice(9).split(',').filter(Boolean).map(Number);
const SONG = process.env.SONG || '';        // path to the song (optional)
const SONG_AT = process.env.SONG_AT || '118'; // chorus starts at 1:58
const FPS = 30;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(__dirname, process.env.PAGE || 'reel.html') + '?m=' + mode + '&c=' + (process.env.CHAR || 'aanchhari') + (process.env.END ? '&end=' + process.env.END : '') + (process.env.EXTRA || ''));
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => window.READY);
  await p.waitForTimeout(400);
  const dur = await p.evaluate(() => window.DUR);
  if (stills.length) {
    for (const t of stills) {
      await p.evaluate(t => window.render(t), t);
      await p.screenshot({ path: path.join(__dirname, 'out', `${mode}-${t}.png`) });
    }
    await b.close(); return;
  }
  const out = path.join(__dirname, 'out', (process.env.OUT || `aanchhari-${mode}.mp4`));
  const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-'];
  if (SONG) args.push('-ss', SONG_AT, '-t', String(dur), '-i', SONG);
  args.push('-map', '0:v');
  if (SONG) args.push('-map', '1:a', '-af', `afade=t=in:d=0.4,afade=t=out:st=${dur - 1.2}:d=1.2`, '-c:a', 'aac', '-b:a', '192k');
  args.push('-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-shortest', out);
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(dur * FPS);
  for (let i = 0; i < n; i++) {
    await p.evaluate(t => window.render(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await b.close();
  console.log('wrote', out);
})();
