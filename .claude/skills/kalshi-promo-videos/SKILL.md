---
name: kalshi-promo-videos
description: Write, render and ship short-form videos that promote the Kalshi promo code CHRISTMAS (trade $25, get a $50 bonus) for TikTok, Instagram and Facebook, using the pipeline in this repo (pipeline/). Use whenever the user asks for new Kalshi or CHRISTMAS-code scripts, videos, mock-ups, voices, a daily batch, or changes to the video style, voice or captions.
---

# Kalshi CHRISTMAS promo videos

This repo turns a JSON script into a finished, voiced, animated MP4 plus a post caption.
The user runs 10 accounts (TikTok, Instagram, Facebook) and wants a steady stream of
videos that make people want to use **code CHRISTMAS**. The videos promote the code, not
Kalshi in general.

Read the reference that matches the task before you start:

| Task | Read |
|---|---|
| Writing or editing a script | `references/scripting.md` (what works, formulas, voice-friendly writing) |
| Building visuals / any script JSON | `references/style-keys.md` (16:9 red style, default) and `references/style-vertical.md` (9:16 mono style) |
| Anything about voice, audio or music | `references/voice-and-audio.md` |
| Anything public-facing (every script) | `references/compliance.md` |
| Running the pipeline, environment, keys | `references/pipeline.md` |

## The offer (state exactly)
- Code **CHRISTMAS**, entered when Kalshi asks for a promo code at sign-up.
- New users who trade **$25** get a **$50 bonus**. The user confirmed $50 (an old example video said $55; ignore that).
- Always "subject to Kalshi's terms" / "Terms apply". Never "free money", "guaranteed", "risk-free".
- The values live in `pipeline/config.json` (`code`, `trade`, `bonus`, `bonusSpoken`, `disclaimer`). On screen use the tokens `{CODE}`, `{TRADE}`, `{BONUS}`; in the voiceover write words ("twenty-five dollars", "fifty-dollar bonus", "code Christmas").

## What the user wants (learned the hard way)
- **Engaging, not a fact dump.** History/documentary scripts were called "boring and dull". What landed: a relatable comedy skit ("Everyone has a friend like Mike") and **psychological motivation** scripts (intention-action gap, skin in the game, loss aversion, small experiments). Lead with a hook about the viewer, make the code the payoff.
- **Style source of truth:** the red "7 Keys" reference (`ssstik.io_1797709006768.mp4`): 16:9, black dot-grid stage, glowing white figures, one red accent, bold uppercase headlines with red keywords, numbered chapter circles, glowing cards, "REMEMBER / …" end card. This is the `keys` style and the default for new work.
- **Voice:** Sarah, dramatic and slower (already the default in `config.json`). Smooth flow, no dead air, but natural beats between sentences.
- **No AD box on screen.** Disclosure goes in the post description (`#ad`, from the generated `.txt`) plus the platform's branded-content toggle.
- **Music:** none. The user adds TikTok sounds in the app. They rejected AI-generated music; don't offer it again unless asked.
- **Review before applying:** when changing the voice or a big setting, send samples first and wait for a pick.
- **Deliverables:** commit to GitHub (`DawsynLevine/ai-gen-kalshi`), copy finished videos to `mockups/NN-name/` (`preview-voiced.mp4` + `post-caption.txt`), push, and send the file with SendUserFile. The user's PC folder ("ai-gen kalshi vids landonxdawsyn") is not reachable from cloud sessions; they download from GitHub.
- Plain, short replies; the user is not technical. Give click-by-click steps when they must do something.

## Standard workflow for a new video
1. Write the script JSON in `pipeline/scripts/<batch>/NN-slug.json` (see `references/scripting.md` + `references/style-keys.md`). Include `facts` for every claim, `verified: false` until the user confirms.
2. Validate cue words (snippet in `references/pipeline.md`).
3. Optional free check: `node build.js <file> --draft --allow-unverified` (silent, estimated timing).
4. Build: `node build.js <file> --allow-unverified` (needs the ElevenLabs key; ~1–2 min per video).
5. Inspect: contact sheet `ffmpeg -i out.mp4 -vf "fps=1/2,scale=320:-1,tile=6x4" -frames:v 1 sheet.png`, then Read it. Look for empty stretches (a scene whose first element appears late), overlapping headlines, text off-screen, placeholders in odd places.
6. Fix and rebuild. Re-renders after visual-only edits reuse the cached voice (no credits).
7. Copy to `mockups/`, commit, push, SendUserFile, short summary, list the facts still to confirm.
