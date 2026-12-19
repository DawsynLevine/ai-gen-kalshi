#!/usr/bin/env node
// Usage:
//   node build.js scripts/2026-12-20            build every script in a folder
//   node build.js scripts/examples/the-lawsuit.json
// Flags:
//   --draft            skip ElevenLabs; silent video with estimated timing
//   --allow-unverified build even if a fact is not marked verified (file gets an UNVERIFIED- prefix)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const S = require('./lib/style');
const T = require('./lib/tts');

const ROOT = __dirname;
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const args = process.argv.slice(2);
const DRAFT = args.includes('--draft'), ALLOW = args.includes('--allow-unverified');
const target = args.find(a => !a.startsWith('--'));
if (!target) { console.error('Give a script file or folder.'); process.exit(1); }
const files = fs.statSync(target).isDirectory()
  ? fs.readdirSync(target).filter(f => f.endsWith('.json')).sort().map(f => path.join(target, f)) : [target];

const fill = s => s.replace(/\{CODE\}/g, cfg.code).replace(/\{BONUS\}/g, cfg.bonus).replace(/\{BONUS_SPOKEN\}/g, cfg.bonusSpoken).replace(/\{TRADE\}/g, cfg.trade);
const CHUNK = 7;

function check(script) {
  const problems = [];
  const unverified = (script.facts || []).filter(f => !f.verified);
  if (unverified.length) problems.push(`${unverified.length} fact(s) not verified: ` + unverified.map(f => `"${f.claim}"`).join('; '));
  const vo = script.scenes.map(s => s.vo).join(' ');
  if (/\[[^\]]+\]/.test(vo)) problems.push('voiceover still has [PLACEHOLDER] text: ' + vo.match(/\[[^\]]+\]/g).join(', '));
  if (!script.scenes.some(s => (s.visual || []).some(v => v.type === 'endcard'))) problems.push('no endcard scene (disclaimer)');
  if (!script.scenes.some(s => s.ad)) problems.push('no AD-tagged promo scenes');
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
    const work = path.join(ROOT, '.work', slug); fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(work, { recursive: true });

    // 1. voice + word timings
    const text = script.scenes.map(s => s.vo.trim()).join(' ');
    let voice = null, words;
    if (DRAFT) words = T.estimate(text);
    else { const r = T.synthesize(text, cfg, work); voice = r.audio; words = r.words; }
    const total = text.split(/\s+/).filter(Boolean).length;
    if (words.length !== total) throw new Error(`${slug}: word timing mismatch (${words.length} vs ${total})`);

    // 2. one frame per caption state (each new word lights up)
    const frames = [];
    let wi = 0;
    for (const sc of script.scenes) {
      const sw = sc.vo.trim().split(/\s+/);
      const base = S.layout(sc.visual || [], cfg) + (sc.ad ? S.adTag() : '');
      for (let c = 0; c < sw.length; c += CHUNK) {
        const chunk = sw.slice(c, c + CHUNK);
        for (let k = 0; k < chunk.length; k++, wi++) {
          const f = path.join(work, `f${String(frames.length).padStart(4, '0')}.png`);
          const html = path.join(work, 'frame.html');
          fs.writeFileSync(html, S.page(base + S.caption(chunk, k + 1), sc.flash && c === 0 && k < 2));
          await page.goto('file://' + html);
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({ path: f });
          frames.push({ f, start: words[wi].start });
        }
      }
    }
    const end = words[words.length - 1].end + 1.2;
    const list = frames.map((fr, i) => `file '${fr.f}'\nduration ${((i + 1 < frames.length ? frames[i + 1].start : end) - (i ? fr.start : 0)).toFixed(3)}`).join('\n') + `\nfile '${frames[frames.length - 1].f}'\n`;
    fs.writeFileSync(path.join(work, 'list.txt'), list);

    // 3. assemble: frames + voice + optional music bed
    const name = (problems.length ? 'UNVERIFIED-' : '') + (DRAFT ? 'DRAFT-' : '') + slug;
    const outMp4 = path.join(outDir, name + '.mp4');
    const music = fs.readdirSync(path.join(ROOT, 'music')).filter(f => /\.(mp3|wav|m4a)$/i.test(f));
    const track = music.length ? path.join(ROOT, 'music', music[Math.floor(Math.random() * music.length)]) : null;
    const ff = ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(work, 'list.txt')];
    if (voice) ff.push('-i', voice);
    if (track) ff.push('-stream_loop', '-1', '-i', track);
    const vf = '[0:v]scale=1080:1920,fps=30,format=yuv420p[v]';
    if (voice && track) ff.push('-filter_complex', `${vf};[2:a]volume=${cfg.musicVolume}[m];[1:a][m]amix=inputs=2:duration=first:dropout_transition=0[a]`, '-map', '[v]', '-map', '[a]');
    else if (voice) ff.push('-filter_complex', vf, '-map', '[v]', '-map', '1:a');
    else if (track) ff.push('-filter_complex', `${vf};[1:a]volume=${cfg.musicVolume}[a]`, '-map', '[v]', '-map', '[a]', '-t', end.toFixed(2));
    else ff.push('-filter_complex', vf, '-map', '[v]');
    ff.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outMp4);
    execFileSync('ffmpeg', ff);

    // 4. post caption
    const cap = [script.postCaption || script.title, '', `Code: ${cfg.code} · Trade ${cfg.trade}, get a ${cfg.bonus} bonus. Terms apply.`, '#ad #kalshi', '', cfg.disclaimer.join('\n')].join('\n');
    fs.writeFileSync(path.join(outDir, name + '.txt'), cap);
    console.log(`DONE ${outMp4}` + (problems.length ? `\n  review: ${problems.join(' | ')}` : ''));
  }
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
