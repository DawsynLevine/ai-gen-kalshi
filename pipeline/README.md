# Kalshi daily video pipeline

Turns a script (JSON) into a finished, postable MP4 with AI voiceover, animation, AD tag, CHRISTMAS end card and a ready-to-paste post caption. Two styles: `"style": "keys"` (16:9 red, the default for new work) and the 9:16 monochrome style. About 1–2 minutes per video.

Full guide for Claude sessions: `.claude/skills/kalshi-promo-videos/SKILL.md`.

## One-time setup
1. **ElevenLabs key:** in the Claude app, open this session's cloud environment menu (title bar) → **ai-gen-kalshi** → **Edit** → **Network secrets**. Add one for host `api.elevenlabs.io`, header `xi-api-key`, with your key as the value. Then start a **new session** in the ai-gen-kalshi environment, because new sessions pick it up.
2. **Voice:** set `elevenlabs.voiceId` in `config.json` to the voice you want (copy the ID from your ElevenLabs Voices page). The default is a stock voice.
3. **Promo terms:** check `bonus`, `bonusSpoken` and the `disclaimer` lines in `config.json` against Kalshi's current offer. Your brief says $50; your example video says $55.
4. **Music:** none by default (TikTok sounds are added in the app). Tracks you put in `music/` get mixed in quietly.

## Daily use
```
npm install                                   # first time in a new session
node build.js scripts/2026-12-20              # builds every script in the folder
```
Output goes to `out/2026-12-20/`: one `.mp4` and one `.txt` (post caption with #ad and disclaimer) per script.

Flags:
- `--draft`: no voice; silent video with estimated timing, for checking visuals before spending credits.
- `--allow-unverified`: build anyway; the file name gets an `UNVERIFIED-` prefix. **Never post those.**

## Safety gates (built in)
A script is **skipped** unless:
- every entry in `facts` has `"verified": true` (with a `source`);
- the voiceover has no `[PLACEHOLDER]` text left;
- it has AD-tagged promo scenes and an `endcard` scene (disclaimer).

## Voice
Default: **Sarah**, dramatic and slower (picked by the user). Samples are in `mockups/voice-samples/`. Change `elevenlabs.voiceId` in `config.json`, or set `"voice": {"voiceId": "..."}` in one script to override it for that video.
Voices are cached in `.cache/tts/`, so re-rendering after visual edits costs no credits. Only changing the words or voice settings does.

## Motion
Every element animates in on the word it's cued to (`"w": index` within that scene's line). Figures can `walkin`, `walkforward`, `jump`, `fall`, `shrink` and `float`; numbers `count` up; stamps slam in with a screen shake; charts draw themselves; the camera slowly pushes in. See `scripts/WRITING.md` for how to write scripts that hold attention.

## Script format
See `scripts/examples/the-lawsuit.json`. Each scene has a `vo` line (spoken and captioned) and a `visual` list, laid out top to bottom:

| type | fields | shows |
|---|---|---|
| `label` | `text` | small boxed label (dates, names) |
| `big` | `text`, `size` | glowing monospace headline or number |
| `sub` | `text` | tiny spaced caption line |
| `icon` | `icon`, `size`, `label` | one line icon |
| `icons` | `items: [{icon,label}]` | row of 2–3 icons |
| `box` | `text` | outlined name box (e.g. KALSHI) |
| `stamp` | `text` | tilted white stamp (DENIED, SOLD, GUILTY) |
| `chart` | `dir`: up, down, crash | self-drawn line chart |
| `bars` | `a:{h,label}`, `b:{h,label}` | before/after bars |
| `versus` | `left`, `right`, `icon` | figure vs icon |
| `phone`, `figure` (`gray`, `arms`, `tag`), `crowd` | | stage elements |
| `bonus`, `code`, `trade`, `endcard` | | promo blocks (filled from config) |

Icons: ballot, court, gavel, cloud, snow, chart, chartdown, pct, coin, trophy, news, bank, rocket, clock, calendar, phone, building, thermo.

Scene options: `"flash": true` (white bloom on a big turn), `"ad": true` (AD tag; use on every promo scene).
Tokens: `{CODE}`, `{BONUS}`, `{BONUS_SPOKEN}`, `{TRADE}` are filled from config.

## Story rules (what keeps this postable)
- Real stories only, every number sourced. If a fact can't be verified, cut it.
- Pivot line into the promo ("this one's in plain sight"), then: code → trade $25 / get bonus → risk line → end card.
- No income claims, no "free money," no "guaranteed," no copy-trading-to-profit claims.
- Vary the story and hook for each account; don't post the same video on 10 accounts.

## Voice flow
- `elevenlabs.speed` (0.7–1.2, default here 1.1) speeds the read without changing the voice.
- `tighten` shrinks pauses to `sentenceGap` / `commaGap` / `wordGap` seconds. It only cuts audio that is actually silent, and shifts captions and animations to match. Set `"tighten": false` to turn it off.
- Changing `speed`, `stability` or `style` makes a new voice file (costs credits); `tighten` works on cached audio for free.
