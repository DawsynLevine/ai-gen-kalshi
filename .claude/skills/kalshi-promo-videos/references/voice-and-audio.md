# Voice and audio

## Current default (config.json → elevenlabs)
Sarah (`EXAVITQu4vr4xnSDxMaL`), model `eleven_multilingual_v2`, stability 0.25, similarityBoost 0.8, style 0.8, speed 1.0. Chosen by the user from samples ("B, dramatic & slower").

`tighten` (pause shaping, runs on every build): sentenceGap 0.24 s, commaGap 0.12 s, wordGap 0.06 s. It only cuts audio that is actually silent (checks loudness in 10 ms windows), fades each join over 25 ms, and shifts word timings so captions/animations stay in sync. Final mix applies `loudnorm=I=-16:TP=-1.5`.

## Other voices the user heard (same-script samples in mockups/voice-samples/same-script)
George JBFqnCBsd6RMkjVDRZzb (British storyteller) · Brian nPczCjzI2devNBz1zQrb · Adam pNInz6obpgDQGcFmaJgB · Bill pqHfZKP75CvOlQylNhV4 · Eric cjVigY5qzO86Huf0OWal · Daniel onwK4e9ZLuTAKqWW03F9 · Liam TX3LPaxmHKxFdv7VOQHJ · Drew q0IMILNRPxOgtBTS4taI · Charlie IKne3meq5aSn9XLyUdCD · Chris iP95p4xoKVk53GoZ742B · Roger CwhRBWXzGAHq8TQ4Fs17 · Michael PerZoH0r6nxBZXCoIPpv · Jessica cgSgspJ2msm6clMCkdW9.
Per-script override: `"voice": { "voiceId": "...", "style": 0.6 }` in the script JSON (e.g. a different voice per account).

## Making samples for the user
Synthesize the same short line (~200 chars) in each candidate, run `tighten`, export mp3, SendUserFile them together, and ask which one. Don't apply a new voice to videos until the user picks.
`eleven_v3` accepts stage tags like `[dramatic]`, but tags become "words" in the alignment; strip them before using v3 in the pipeline.

## Cost
Voices are cached in `pipeline/.cache/tts/` keyed by text + voice settings. Visual-only rebuilds are free. Each video is ~600–800 characters. 10 videos a day ≈ 200k+ characters a month: the user needs an ElevenLabs plan that covers that.

## Music
None in the pipeline. The user adds TikTok sounds in-app (for branded content that means TikTok's Commercial Music Library). If `pipeline/music/` contains tracks, one is mixed in at `musicVolume`.
