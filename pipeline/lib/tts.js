// ElevenLabs text-to-speech with per-character timestamps -> per-word timings.
// The API key is injected by the environment's network proxy (a "network secret" for
// api.elevenlabs.io), or read from ELEVENLABS_API_KEY if you run this elsewhere.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const CACHE = path.join(__dirname, '..', '.cache', 'tts');
const cacheKey = (text, e) => crypto.createHash('sha1').update(JSON.stringify([text, e.voiceId, e.modelId, e.stability, e.similarityBoost, e.style].concat(e.speed && e.speed !== 1 ? [e.speed] : []))).digest('hex');

function synthesize(text, cfg, workDir) {
  const e = cfg.elevenlabs;
  const body = path.join(workDir, 'tts-body.json'), resp = path.join(workDir, 'tts-resp.json');
  fs.mkdirSync(CACHE, { recursive: true });
  const cached = path.join(CACHE, cacheKey(text, e) + '.json');
  if (fs.existsSync(cached)) return fromResponse(JSON.parse(fs.readFileSync(cached, 'utf8')), workDir);
  fs.writeFileSync(body, JSON.stringify({
    text, model_id: e.modelId,
    voice_settings: { stability: e.stability, similarity_boost: e.similarityBoost, style: e.style, use_speaker_boost: true, ...(e.speed ? { speed: e.speed } : {}) },
  }));
  const key = process.env.ELEVENLABS_API_KEY || 'injected-by-proxy';
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${e.voiceId}/with-timestamps?output_format=mp3_44100_128`;
  const code = execFileSync('curl', ['-sS', '-o', resp, '-w', '%{http_code}', '-X', 'POST', url,
    '-H', `xi-api-key: ${key}`, '-H', 'Content-Type: application/json', '--data-binary', '@' + body]).toString().trim();
  const raw = fs.readFileSync(resp, 'utf8');
  if (code !== '200') throw new Error(`ElevenLabs returned HTTP ${code}: ${raw.slice(0, 300)}`);
  fs.copyFileSync(resp, cached);
  return fromResponse(JSON.parse(raw), workDir);
}

function fromResponse(j, workDir) {
  const mp3 = path.join(workDir, 'voice.mp3');
  fs.writeFileSync(mp3, Buffer.from(j.audio_base64, 'base64'));
  return { audio: mp3, words: wordsFromAlignment(j.alignment || j.normalized_alignment) };
}

function wordsFromAlignment(a) {
  const words = [];
  let cur = null;
  a.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { if (cur) { words.push(cur); cur = null; } return; }
    if (!cur) cur = { text: '', start: a.character_start_times_seconds[i] };
    cur.text += ch; cur.end = a.character_end_times_seconds[i];
  });
  if (cur) words.push(cur);
  return words;
}

// Draft timing when no voice is generated: ~2.8 words/s, pauses after punctuation.
function estimate(text) {
  let t = 0.2;
  return text.split(/\s+/).filter(Boolean).map(w => {
    const start = t, dur = 0.22 + 0.045 * w.length;
    t += dur + (/[.!?]$/.test(w) ? 0.35 : /[,:;]$/.test(w) ? 0.15 : 0.04);
    return { text: w, start, end: start + dur };
  });
}


// Shrink every pause between words to a short beat, so the read flows without dead air.
// Cuts happen only inside silence, and word timings are shifted to match the new audio.
function tighten(audio, words, workDir, p = {}) {
  const sentence = p.sentenceGap ?? 0.12, comma = p.commaGap ?? 0.07, other = p.wordGap ?? 0.04, lead = 0.05;
  // Loudness per 10 ms window, so a cut never lands on speech even if the timestamps are off.
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', audio, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  const smp = new Float32Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 4));
  const WIN = 160, quiet = [];
  for (let i = 0; i < smp.length; i += WIN) { let q = 0; for (let k = i; k < i + WIN && k < smp.length; k++) q += smp[k] * smp[k]; quiet.push(Math.sqrt(q / WIN) < 0.01); }
  const silentPart = (a, b) => {           // longest fully quiet stretch inside [a, b]
    let best = null, run = null;
    for (let w = Math.ceil(a * 100); w < Math.floor(b * 100); w++) {
      if (quiet[w]) { run = run ? [run[0], w + 1] : [w, w + 1]; if (!best || run[1] - run[0] > best[1] - best[0]) best = run; } else run = null;
    }
    return best ? [best[0] / 100, best[1] / 100] : null;
  };
  const cuts = [];                         // [from, to] spans of original audio to remove
  const add = (a, b, want) => { const q = silentPart(a, b); if (!q) return; const len = q[1] - q[0] - want; if (len > 0.03) cuts.push([q[0] + want / 2, q[1] - want / 2]); };
  if (words.length) add(0, words[0].start, lead);
  for (let i = 1; i < words.length; i++) {
    const prev = words[i - 1];
    const want = /[.!?…]["')\]]*$/.test(prev.text) ? sentence : /[,;:—-]$/.test(prev.text) ? comma : other;
    add(prev.end - 0.05, words[i].start + 0.05, want);
  }
  if (!cuts.length) return { audio, words, removed: 0 };
  const keep = []; let t = 0;
  for (const [a, b] of cuts) { if (a > t) keep.push([t, a]); t = b; }
  keep.push([t, null]);
  const parts = keep.map(([a, b], i) => `[0:a]atrim=start=${a.toFixed(3)}${b != null ? ':end=' + b.toFixed(3) : ''},asetpts=PTS-STARTPTS,afade=t=in:d=0.025,${b != null ? `afade=t=out:st=${Math.max(0, b - a - 0.025).toFixed(3)}:d=0.025,` : ''}anull[k${i}]`);
  const filter = parts.join(';') + ';' + keep.map((_, i) => `[k${i}]`).join('') + `concat=n=${keep.length}:v=0:a=1[out]`;
  const out = path.join(workDir, 'voice-tight.wav');
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', audio, '-filter_complex', filter, '-map', '[out]', out]);
  const shift = x => cuts.reduce((d, [a, b]) => d + (x >= b ? b - a : x > a ? x - a : 0), 0);
  const removed = cuts.reduce((d, [a, b]) => d + b - a, 0);
  return { cuts, audio: out, words: words.map(w => ({ ...w, start: w.start - shift(w.start), end: w.end - shift(w.end) })), removed };
}

module.exports = { synthesize, estimate, tighten, cacheKey, CACHE };
