const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const L = require('./lib');
const designs = require('./story-lawsuit');
const OUT = process.argv[2];
const only = process.argv[3];

(async () => {
  const browser = await chromium.launch();
  const pg = await browser.newPage({ viewport: { width: L.W, height: L.H } });
  for (const d of designs) {
    if (only && !d.slug.startsWith(only)) continue;
    L.setAccent(d.accent);
    const dir = path.join(OUT, d.slug);
    fs.mkdirSync(dir, { recursive: true });
    const files = [];
    for (let i = 0; i < d.scenes.length; i++) {
      const s = d.scenes[i];
      const f = path.join(dir, `scene-${String(i + 1).padStart(2, '0')}.png`);
      const tmp = path.join(__dirname, 'tmp.html');
      fs.writeFileSync(tmp, require('./docu').page(s.body(), s));
      await pg.goto('file://' + tmp);
      await pg.evaluate(() => document.fonts.ready);
      await pg.screenshot({ path: f });
      files.push(f);
    }
    // storyboard sheet
    const ac = L.ACC[d.accent];
    const cards = d.scenes.map((s, i) => `<div class="c"><img src="file://${files[i]}"><div class="n" style="color:${ac}">SCENE ${i + 1} · ${s.t}</div><div class="v">“${s.vo}”</div></div>`).join('');
    const sb = `<!doctype html><html><head><style>
      @font-face{font-family:Mont;font-weight:800;src:url(file://${__dirname}/node_modules/@fontsource/montserrat/files/montserrat-latin-800-normal.woff2)}
      @font-face{font-family:Mont;font-weight:600;src:url(file://${__dirname}/node_modules/@fontsource/montserrat/files/montserrat-latin-600-normal.woff2)}
      body{margin:0;background:#050505;color:#fff;font-family:Mont;padding:60px;width:1920px;box-sizing:border-box}
      h1{font-weight:800;font-size:56px;margin:0}.meta{color:#999;font:600 22px Mont;letter-spacing:.2em;margin:10px 0 18px}
      .cp{font:600 26px Mont;color:#ccc;max-width:1600px;line-height:1.45;margin-bottom:40px}
      .g{display:grid;grid-template-columns:repeat(4,405px);gap:40px}.c img{width:405px;border:1px solid #222;border-radius:14px}
      .n{font:800 18px Mont;letter-spacing:.18em;margin:14px 0 8px}.v{font:600 20px Mont;color:#ddd;line-height:1.4}
    </style></head><body><h1>${d.title}</h1><div class="meta">KALSHI · PROMO CODE CHRISTMAS · ${d.accent.toUpperCase()} ACCENT · ${d.length} · 9:16</div>
    <div class="cp">${d.concept}</div><div class="g">${cards}</div></body></html>`;
    fs.writeFileSync(path.join(__dirname, 'sb.html'), sb);
    const p2 = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await p2.goto('file://' + path.join(__dirname, 'sb.html'));
    await p2.evaluate(() => document.fonts.ready);
    await p2.waitForTimeout(300);
    await p2.screenshot({ path: path.join(dir, 'storyboard.png'), fullPage: true });
    await p2.close();
    // animatic: each frame held for its scene duration, gentle push-in, crossfades
    const args = ['-y', '-v', 'error'];
    d.scenes.forEach((s, i) => args.push('-i', files[i]));
    let fc = '', prev = '';
    d.scenes.forEach((s, i) => {
      const fr = Math.round((s.dur + 0.5) * 30);
      fc += `[${i}:v]scale=720:1280,zoompan=z='1+0.0006*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${fr}:s=720x1280:fps=30,format=yuv420p,setpts=PTS-STARTPTS[v${i}];`;
    });
    let off = 0; prev = 'v0';
    for (let i = 1; i < d.scenes.length; i++) {
      off += d.scenes[i - 1].dur;
      fc += `[${prev}][v${i}]xfade=transition=fade:duration=0.4:offset=${off.toFixed(2)}[x${i}];`;
      prev = `x${i}`;
    }
    fc = fc.replace(/;$/, '');
    args.push('-filter_complex', fc, '-map', `[${prev}]`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p', path.join(dir, 'preview.mp4'));
    execFileSync('ffmpeg', args);
    console.log('done', d.slug);
  }
  await browser.close();
})();
