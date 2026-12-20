# How to write a script that people watch to the end

A fact dump lists what happened. A story makes people need to know what happens next. Every script follows the shape below. `leicester.json` is the reference.

## The shape (60–75 seconds)
| Beat | Time | Job | Leicester example |
|---|---|---|---|
| **Hook** | 0–3 s | One shocking line, no context. Make them ask "what?" | "Five thousand to one." |
| **Setup** | 3–10 s | Who, and why they shouldn't win | "That's what bookmakers gave Leicester City…" |
| **Low point** | 10–20 s | Make it worse than they thought | "One year earlier, they were dead last." |
| **The character** | 20–28 s | One human detail that makes them root for someone | Striker who worked in a factory |
| **Turn** | 28–40 s | "Then…" Something starts to change | "Then the season started. And they kept winning." |
| **Tension** | 40–48 s | Everyone expects it to fall apart | "The giants kept waiting for them to collapse." |
| **Payoff** | 48–55 s | The moment, short and punchy | "They never did." / "Champions." |
| **Meaning** | 55–62 s | One line that connects the story to odds or prices | "5,000 to 1 never meant impossible." |
| **Pivot + promo** | 62–75 s | Kalshi → code → trade $25 / bonus → risk → link | (fixed block) |

## Line rules
- **Short sentences.** If a line runs past about 12 words, split it. Fragments are good: "They never did."
- **One fact per line.** Let each one land before the next.
- **Numbers get their own moment.** Say the number, show it counting up, then explain it.
- **Use "then," "but" and "until."** They create forward motion. Avoid "additionally," "furthermore" and "in addition."
- **Open loops:** "And that wasn't even the strangest part." It keeps people from swiping.
- **Don't explain the joke.** Trust the visuals: if the figure falls on "dead last," the line doesn't need to say "which was terrible."
- **Write for the ear.** Read it out loud. If you stumble, the voice will too. Spell numbers the way they're spoken ("five thousand to one").

## Making the figure act
The figure is the main character, so give it something to do in most scenes. Cue each move to the word that triggers it (`"w"` is the word's position in that scene's line, starting at 0).

| Move | Use it when… |
|---|---|
| `walkin` / `walkinright` | someone is introduced |
| `walkforward` | progress, momentum, "then they kept winning" |
| `shrink` | doubt, being overlooked |
| `fall` | failure, a loss, rock bottom |
| `jump` (add `"arms": "up"`) | a win, a payoff |
| `float` | a calm or reflective beat |
| `giants` element | the powerful competitors, the establishment |
| `crowd` element | "everyone," the public, the doubters |

Other emphasis tools: `count` on any `big` number, `stamp` for the verdict word (DENIED, RECORD, CHAMPIONS), `"flash": true` on the scene with the biggest turn (use it no more than twice per video), and `chart` with `up`, `down` or `crash`.

## The promo block (always the same order)
1. A meaning line that ties the story to odds or prices.
2. "That's what Kalshi is: a CFTC-regulated market where people trade on what happens next." (`ad: true` from here on)
3. Code: "Sign up with the code {CODE}."
4. "Trade twenty-five dollars, and you get a {BONUS_SPOKEN}-dollar bonus."
5. Risk: "It's still trading, so you can lose money. Terms apply."
6. "Link in bio." plus the `endcard`.

## Hard rules
- Real events only. Every claim goes in `facts` with a source, and the build refuses until all are `"verified": true`.
- No "you'll make money," no "free money," no "guaranteed," no "copy traders to win."
- The story's meaning is about odds and uncertainty, never "get rich."

## Writing for voice flow
The build trims every pause automatically (config `tighten`: 0.12 s after a sentence, 0.07 s after a comma, 0.04 s between words) and reads at `speed` 1.1. The script still shapes the rhythm:
- Fewer full stops. Join short beats with commas or "and" when they belong together ("It was sixty degrees, and Mike didn't even blink").
- No "…" or "—" for drama; the trimmer flattens them anyway, so write the punch into the words.
- Keep one-word sentences for real punchlines only ("Nothing."), one or two per video.
- Read it out loud once: if you'd take a breath mid-line, split the line there.
