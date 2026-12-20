# Writing scripts that hold attention

## Principles
- **The viewer is the subject.** First line calls out something they do or feel ("Everyone's an expert, until you ask them one question.", "Someday is not a day of the week.", "Your brain hates losing more than it loves winning.").
- **One idea per video**, taken from psychology or everyday behaviour, then turned into 2–3 simple rules or steps. The code is one of the steps or the payoff.
- **The code is the answer, not the pitch.** It appears after the viewer already agrees with the idea.
- **Limits as strength.** "Only what you can afford to lose" is framed as discipline ("That's not fear. That's discipline.", "Rules beat feelings."). It keeps the video honest and plays well.
- **Contrast beats** mirror the reference: "Most people … / Very few …", "Talk is cheap. Conviction has a price.", "Someday → Today".
- 35–60 seconds, 100–140 spoken words.
- End line: "Remember. Code Christmas. Link in bio." (end card shows the disclaimer).

## The user's favourite: the "Your brain…" series
"Your Brain Hates Losing" is the user's favourite; they asked for "more just like that". Formula (generator: `pipeline/scripts/psych/generate_brain_series.py`, which has helpers for every repeated scene):
1. **Hook:** "Your brain [does X]." One line, white figure, pose change on the key word.
2. **Name the effect:** small gray label with the term (LOSS AVERSION, HERD BEHAVIOR…) + one concrete example or study, shown with bars or a card.
3. **Most vs smart:** "That's why most people [bad habit], and the smart ones [rule-based habit]." Gray figures, camera pan, red pill, pointing figure, red block slam.
4. **Three rule chapters** (01/02/03), each a short "Rule one. …" scene followed by one supporting line with a card, markets or bars. Rules 1–2 are about discipline (budget, exit, check the price). **Rule 3 is always "Use the bonus"** → promo scene with the CHRISTMAS code typing in.
5. **Punchline:** 4–7 words ("Rules beat feelings. Every time.") with the figure raising its arms.
6. **End card:** "Remember. Code Christmas. Link in bio."
Vary the wording of the promo line between videos so accounts don't post identical audio.
Done so far: hates losing (loss aversion), follows the crowd (herd behavior), above average (overconfidence), sees patterns (gambler's fallacy), hates walking away (sunk cost), only hears yes (confirmation bias).
Next ideas: anchoring (first number sticks), recency bias (last result feels like the trend), FOMO / scarcity, present bias ("wants it now"), hindsight bias ("I knew it all along"), status-quo bias (doing nothing feels safe), availability bias (vivid stories feel likely), the planning fallacy.

## Proven formats
1. **Psych rules** (default): hook → name the effect ("Psychologists call it…") → "most / very few" contrast → "N rules" staircase → chapters 01..0N (one rule each, one supporting line) → code + "$25 → $50 bonus, terms apply" inside one rule → recap timeline → end card.
2. **Challenge question:** "Would you put twenty-five dollars on it?" → what changes when something is at stake (checklist) → yes/no markets have a price → talk $0 vs conviction $25 bars → start small with the code → limit line → end card.
3. **Comedy skit** (vertical style): a recurring character who is always sure and always wrong (Mike) → "talking is free" → an app where being sure means something → code → "Terms apply, and yes, you can lose money. Mike definitely would." → "Send this to your Mike."
4. **Experiment:** years of planning vs small experiments → a 3-step "$25 experiment" → what you learn (prices, social tab, yourself) → worst case is a small price you chose.

Ideas not yet built: Christmas-dinner uncle who is "sure"; "guess the odds" comment bait with `[XX%]`; explaining Kalshi to mom; group-chat argument; "things people are sure about" rapid fire; "POV: you read the fine print" (dramatic reading of the terms).

Avoid: history lessons and number-heavy true stories (too much fact checking, user found them dull), lifestyle flexing, "get rich", "copy the top traders and win", fake testimonials presented as real.

## Write for the voice
- Numbers as words: "twenty-five dollars", "fifty-dollar bonus". Say "code Christmas" (capitalised normally; all-caps may be spelled out).
- Fewer full stops; join beats that belong together with commas. One-word punchlines once or twice per video.
- No "…" or "—" for drama in normal lines; the pause trimmer flattens them.
- No `[PLACEHOLDER]` in `vo` (the build refuses). Placeholders are fine on screen (`[TEAM]`, `[XX%]`, `[CITY]`).
- Each scene's `vo` is one beat (1–2 sentences). A new scene = a new visual.

## Psychology claims used so far (need a source before posting)
- Intention-action (intention-behavior) gap.
- Loss aversion: losses feel roughly twice as strong as equal gains (Kahneman & Tversky, prospect theory).
- Skin in the game: having something at stake changes how carefully people think (framed as an idea, not a statistic).
