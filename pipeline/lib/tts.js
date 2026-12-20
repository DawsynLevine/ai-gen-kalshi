// ElevenLabs text-to-speech with per-character timestamps -> per-word timings.
// The API key is injected by the environment's network proxy (a "network secret" for
// api.elevenlabs.io), or read from ELEVENLABS_API_KEY if you run this elsewhere.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const CACHE = path.join(__dirname, '..', '.cache', 'tts');
const cacheKey = (text, e) => crypto.createHash('sha1').update(JSON.stringify([text, e.voiceId, e.modelId, e.stability, e.similarityBoost, e.style])).digest('hex');

function synthesize(text, cfg, workDir) {
  const e = cfg.elevenlabs;
  const body = path.join(workDir, 'tts-body.json'), resp = path.join(workDir, 'tts-resp.json');
  fs.mkdirSync(CACHE, { recursive: true });
  const cached = path.join(CACHE, cacheKey(text, e) + '.json');
  if (fs.existsSync(cached)) return fromResponse(JSON.parse(fs.readFileSync(cached, 'utf8')), workDir);
  fs.writeFileSync(body, JSON.stringify({
    text, model_id: e.modelId,
    voice_settings: { stability: e.stability, similarity_boost: e.similarityBoost, style: e.style },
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

module.exports = { synthesize, estimate, cacheKey, CACHE };
