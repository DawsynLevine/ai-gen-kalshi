# Pipeline (pipeline/)

```
pipeline/
  build.js            script JSON → voice → frames (Playwright) → MP4 + .txt caption
  config.json         offer, disclaimer, voice settings, tighten
  lib/tts.js          ElevenLabs with-timestamps, cache, estimate (draft), tighten
  lib/keys.js         16:9 red "keys" style (script "style": "keys")
  lib/motion.js       9:16 monochrome motion style (default when no "style")
  lib/style.js        shared primitives + ICONS
  scripts/            examples/, keys/, psych/ …
  out/<folder>/       results (gitignored); copy finished ones to ../mockups/
```

## Setup in a new session
```bash
cd pipeline && npm install        # fonts (Montserrat, JetBrains Mono); Inter is a system font
```
Chromium + Playwright are preinstalled. ffmpeg is on PATH.

## ElevenLabs key
Preferred: a **network secret** on the cloud environment `ai-gen-kalshi` (host `api.elevenlabs.io`, header `xi-api-key`); the proxy injects it, and `lib/tts.js` sends a placeholder header. Fallback: `ELEVENLABS_API_KEY` env var for the session only. Never write the key into a file, commit, script or this skill. The key the user once pasted in chat should be rotated.
The environment `ai-gen-kalshi` allows `api.elevenlabs.io`; music sites (Pixabay, FMA, archive.org) are blocked.

## Commands
```bash
node build.js scripts/psych/02-would-you-put-25-on-it.json --allow-unverified   # one file
node build.js scripts/2026-12-21                                                # whole folder
node build.js <file> --draft --allow-unverified                                 # silent, no credits
```
Gates: a script is SKIPPED if a fact is unverified (unless `--allow-unverified`, which prefixes `UNVERIFIED-`), if the voiceover has `[PLACEHOLDER]` text, or if it lacks an `endcard` (vertical style also needs `"ad": true` scenes).
Timing: ~70–130 s per video (frame rendering at 30 fps).

## Validate cue words before building
```bash
node -e "
const fs=require('fs');const norm=w=>w.toLowerCase().replace(/[^a-z0-9\$%']/g,'');
const f=process.argv[1];const s=JSON.parse(fs.readFileSync(f));let bad=[];
s.scenes.forEach((sc,i)=>{const sw=sc.vo.trim().split(/\s+/);const chk=k=>{if(k==null||typeof k==='number')return;const [wd,n]=String(k).split('@');let seen=0;if(!sw.some(x=>norm(x)===norm(wd)&&++seen===(+n||1)))bad.push('scene '+(i+1)+': '+k)};
const walk=o=>{if(Array.isArray(o))return o.forEach(walk);if(o&&typeof o==='object')for(const [k,v] of Object.entries(o)){if(['w','outW','dimW','typeW'].includes(k))chk(v);else if(k==='at_w')v.forEach(chk);else walk(v)}};walk(sc.visual);walk(sc.cam);});
console.log(bad.length?bad:'all cues OK')" pipeline/scripts/psych/01-someday-is-not-a-day.json
```

## Shipping
```bash
mkdir -p mockups/NN-slug && cp pipeline/out/<folder>/UNVERIFIED-<slug>.mp4 mockups/NN-slug/preview-voiced.mp4 \
  && cp pipeline/out/<folder>/UNVERIFIED-<slug>.txt mockups/NN-slug/post-caption.txt
git add -A && git commit -m "…" && git push
```
Then SendUserFile the mp4. Existing mockups: 01–13 earlier styles and tests, 11 Mike skit, 12–13 five steps (keys), 14+ psychology series.

## Known gotchas
- Load scene HTML with `page.goto('file://…')`, not `setContent` (fonts fall back otherwise).
- ffmpeg: use `-t <frames/FPS>` with `apad`, never `-shortest` (it hangs).
- A scene's first visual should appear at word 0; otherwise the frame is black until the cue.
- Two headlines at the same y: give the first `outW` a word before the second's `w`.
- In keys.js, every absolutely positioned element defaults to `translate(-50%,-50%)`; child elements that animate need `data-base=""`.
