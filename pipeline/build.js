#!/usr/bin/env node
// Usage:
//   node build.js scripts/2026-12-20            build every script in a folder
//   node build.js scripts/examples/leicester.json
// Flags:
//   --draft            skip ElevenLabs; silent video with estimated timing
//   --allow-unverified build even if a fact is not marked verified (file gets an UNVERIFIED- prefix)
//   --fps=N            frame rate (default 30)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const S = require('./lib/style');
const M = require('./lib/motion');
const T = require('./lib/tts');
const K = require('./lib/keys');   // 16:9 "keys" style (script: "style": "keys")

const ROOT = __dirname;
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const args = process.argv.slice(2);
const DRAFT = args.includes('--draft'), ALLOW = args.includes('--allow-unverified');
const FPS = +((args.find(a => a.startsWith('--fps=')) || '--fps=30').split('=')[1]);
const target = args.find(a => !a.startsWith('--'));
if (!target) { console.error('Give a script file or folder.'); process.exit(1); }
const files = fs.statSync(target).isDirectory()
  ? fs.readdirSync(target).filter(f => f.endsWith('.json')).sort().map(f => path.join(target, f)) : [target];

const fill = s => s.replace(/\{CODE\}/g, cfg.code).replace(/\{BONUS\}/g, cfg.bonus).replace(/\{BONUS_SPOKEN\}/g, cfg.bonusSpoken).replace(/\{TRADE\}/g, cfg.trade);
const CHUNK = 6;

function check(script) {
  const problems = [];
  const unverified = (script.facts || []).filter(f => !f.verified);
  if (unverified.length) problems.push(`${unverified.length} fact(s) not verified: ` + unverified.map(f => `"${f.claim}"`).join('; '));
  const vo = script.scenes.map(s => s.vo).join(' ');
  if (/\[[^\]]+\]/.test(vo)) problems.push('voiceover still has [PLACEHOLDER] text: ' + vo.match(/\[[^\]]+\]/g).join(', '));
  if (!script.scenes.some(s => (s.visual || []).some(v => v.type === 'endcard'))) problems.push('no endcard scene (disclaimer)');
  if (script.style !== 'keys' && !script.scenes.some(s => s.ad)) problems.push('no AD-tagged promo scenes');
  return problems;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: S.W, height: S.H } });
  for (const file of files) {
    const script = JSON.parse(fill(fs.readFileSync(file, 'utf8')));
    const slug = path.basename(file, '.json');
    const problems = check(script);
    const hasPH = problems.some(p => p.startsWith('voiceover'));
    if (hasPH && !DRAFT) { console.log(`SKIP ${slug}: voiceover has [PLACEHOLDER] text, which can't be voiced. Fill it in.`); continue; }
    const blocking = problems.filter(p => !p.startsWith('voiceover'));
    if (blocking.length && !ALLOW) { console.log(`SKIP ${slug}:\n  - ` + blocking.join('\n  - ') + '\n  (fix, or rerun with --allow-unverified for a review copy)'); continue; }

    const dateDir = path.basename(path.dirname(path.resolve(file)));
    const outDir = path.join(ROOT, 'out', dateDir); fs.mkdirSync(outDir, { recursive: true });
    const keys = script.style === 'keys';
    await page.setViewportSize(keys ? { width: K.W, height: K.H } : { width: S.W, height: S.H });
    const work = path.join(ROOT, '.work', slug); fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(work, { recursive: true });
    const t0 = Date.now();

    // 1. voice + word timings
    const voiceCfg = { ...cfg, elevenlabs: { ...cfg.elevenlabs, ...(script.voice || {}) } };
    const text = script.scenes.map(s => s.vo.trim()).join(' ');
    let voice = null, words;
    if (DRAFT) words = T.estimate(text);
    else {
      const r = T.synthesize(text, voiceCfg, work); voice = r.audio; words = r.words;
      if (cfg.tighten !== false) { const t = T.tighten(voice, words, work, cfg.tighten || {}); voice = t.audio; words = t.words; console.log(`  voice: removed ${t.removed.toFixed(1)}s of pauses`); }
    }
    const total = text.split(/\s+/).filter(Boolean).length;
    if (words.length !== total) throw new Error(`${slug}: word timing mismatch (${words.length} vs ${total})`);

    // 2. scene boundaries from the voice
    let wi = 0;
    const scenes = script.scenes.map((sc, i) => { const n = sc.vo.trim().split(/\s+/).length; const r = { sc, w0: wi, n }; wi += n; return r; });
    const endAll = words[words.length - 1].end + 1.6;
    scenes.forEach((s, i) => {
      s.start = i === 0 ? 0 : Math.max(0, words[s.w0].start - 0.08);
      s.end = i + 1 < scenes.length ? Math.max(0, words[scenes[i + 1].w0].start - 0.08) : endAll;
    });

    // 3. render frames
    let fno = 0;
    for (const s of scenes) {
      const sw = s.sc.vo.trim().split(/\s+/);
      // a cue is a word number in the scene (0 = first word) or the word itself ("test", or "the@2" for its 2nd use)
      const norm = w => w.toLowerCase().replace(/[^a-z0-9$%']/g, '');
      const idx = k => {
        if (typeof k === 'number') return k;
        const [wd, nth] = String(k).split('@'); let seen = 0;
        for (let j = 0; j < sw.length; j++) if (norm(sw[j]) === norm(wd) && ++seen === (+nth || 1)) return j;
        throw new Error(`${slug}: cue word "${k}" not found in: ${s.sc.vo}`);
      };
      const rel = k => Math.max(0, words[s.w0 + Math.min(idx(k), s.n - 1)].start - s.start);
      const caps = [];
      for (let c = 0; c < sw.length; c += CHUNK) caps.push({ words: sw.slice(c, c + CHUNK).map(w => S.esc(w.toUpperCase())), times: sw.slice(c, c + CHUNK).map((_, k) => rel(c + k)) });
      const dur = s.end - s.start;
      const html = path.join(work, 'scene.html');
      if (keys) fs.writeFileSync(html, K.scenePage(K.build(s.sc.visual || [], cfg, rel),
        { dur, ad: cfg.adTag !== false, floor: s.sc.floor !== false, cam: (s.sc.cam || []).map(c => ({ t: c.w != null ? rel(c.w) : c.at, x: c.x })) }));
      else fs.writeFileSync(html, M.scenePage(M.build(s.sc.visual || [], cfg, rel), caps, { dur, flash: s.sc.flash, ad: s.sc.ad && cfg.adTag !== false }));
      await page.goto('file://' + html);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => init());
      const n = Math.max(1, Math.round(dur * FPS));
      for (let f = 0; f < n; f++) {
        await page.evaluate(t => seek(t), f / FPS);
        await page.screenshot({ path: path.join(work, `f${String(fno++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
      }
    }

    // 4. assemble: frames + voice + optional music bed
    const name = (problems.length ? 'UNVERIFIED-' : '') + (DRAFT ? 'DRAFT-' : '') + slug;
    const outMp4 = path.join(outDir, name + '.mp4');
    const music = fs.readdirSync(path.join(ROOT, 'music')).filter(f => /\.(mp3|wav|m4a)$/i.test(f));
    const track = music.length ? path.join(ROOT, 'music', music[Math.floor(Math.random() * music.length)]) : null;
    const ff = ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(work, 'f%05d.jpg')];
    if (voice) ff.push('-i', voice);
    if (track) ff.push('-stream_loop', '-1', '-i', track);
    const vf = '[0:v]format=yuv420p[v]';
    if (voice && track) ff.push('-filter_complex', `${vf};[2:a]volume=${cfg.musicVolume}[m];[1:a]loudnorm=I=-16:TP=-1.5,apad[vo];[vo][m]amix=inputs=2:duration=first:dropout_transition=0[a]`, '-map', '[v]', '-map', '[a]');
    else if (voice) ff.push('-filter_complex', `${vf};[1:a]loudnorm=I=-16:TP=-1.5,apad[a]`, '-map', '[v]', '-map', '[a]');
    else if (track) ff.push('-filter_complex', `${vf};[1:a]volume=${cfg.musicVolume}[a]`, '-map', '[v]', '-map', '[a]');
    else ff.push('-filter_complex', vf, '-map', '[v]');
    ff.push('-t', (fno / FPS).toFixed(3), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', outMp4);
    execFileSync('ffmpeg', ff);
    fs.rmSync(work, { recursive: true, force: true });

    // 5. post caption
    const cap = [script.postCaption || script.title, '', `Code: ${cfg.code} · Trade ${cfg.trade}, get a ${cfg.bonus} bonus. Terms apply.`, '#ad #kalshi', '', cfg.disclaimer.join('\n')].join('\n');
    fs.writeFileSync(path.join(outDir, name + '.txt'), cap);
    console.log(`DONE ${outMp4} (${((Date.now() - t0) / 1000).toFixed(0)}s)` + (problems.length ? `\n  review: ${problems.join(' | ')}` : ''));
  }
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
