# "keys" style (16:9, default) — lib/keys.js

Modeled on the red "7 Keys" reference. 1920×1080, 30 fps. Black stage with a faint dot grid, vignette, dashed floor line at y=965, slow push-in, quick fade from black at each scene start. No on-screen AD box (`adTag: false` in config; set it to true to bring it back). Fonts: Inter 800 (headlines), letter-spaced Inter 700 (small labels). One accent: red `#ff2b1c` with glow. No karaoke captions (headlines carry the words).

## Script shape
```json
{
  "title": "…", "style": "keys", "angle": "the psychology idea", "postCaption": "… Code CHRISTMAS 🎄",
  "facts": [ { "claim": "…", "source": "", "verified": false } ],
  "scenes": [
    { "vo": "spoken line", "floor": false, "cam": [ { "w": "very", "x": 700 } ],
      "visual": [ { "type": "headline", "text": "TALK IS *CHEAP*", "w": 0 } ] }
  ]
}
```
- `floor: false` hides the dashed floor (use on card/chapter scenes).
- `cam`: horizontal camera pans in world pixels (x=700 shows world x 700–2620). Place elements past 1920 to reveal them with a pan.
- `*word*` in any text turns it red.

## Timing fields (any element)
- `w`: when it appears: a word number in this scene's `vo` (0 = first) or the word itself (`"test"`, `"the@2"` = second "the"). Matching ignores case and punctuation.
- `at`: seconds instead of a word. `outW`: fade out at that word. `dimW`: dim to 35% at that word.
- `anim` overrides the default animation: `rise`, `fade`, `pop`, `slam` (with screen shake), `grow`, `growx`, `float`. `d`: duration in seconds.

## Elements
| type | fields | notes |
|---|---|---|
| `headline` | `text`, `size` (66), `x`, `y` (120) | bold uppercase line; red keywords with `*…*` |
| `small` | `text`, `size` (22), `x`, `y` (70) | letter-spaced gray label |
| `pill` | `text`, `color` (`white`/red default), `size` (32), `x`, `y` | "MOST PEOPLE…" white, "VERY FEW…" red |
| `figure` | `x`, `scale` (1), `gray`, `tag`, `pose`, `poses:[{pose,w}]`, `moves:[{x,w}]`, `lift` | glowing person standing on the floor. Poses: `down`, `point`, `up`, `wave`, `hips`. `moves` walk with a bob. `lift` raises it (e.g. on a stair) |
| `cloud` | `x`, `y`, `icon` or `text`, `size`, `red`, `tail` (`r`) | thought bubble above a figure (put y ≈ 470 for scale 0.85 figures) |
| `block` | `x`, `size` (250) | red cube that slams onto the floor |
| `keys` | `n` (5), `x`, `y`, `r` | floating keys around a figure, last one red |
| `stairs` | `n` (5), `x` | staircase on the floor, numbered, last step red. Step k: left = x+150k, height = 90+95k (for a figure on the top step: x = x+150(n-1)+73, lift = 90+95(n-1)) |
| `chapter` | `n`, `of`, `title` | big red glowing number in a drawn circle, key icon, progress dots. Use `floor:false` |
| `card` | `title`, `rows:[{label, value, red, labelRed, check, w}]`, `x`, `y` (560), `lw` (label width 290), `vsize`, `lsize`, `gap` | glowing card. `value` types itself in at the row's `w`; `check: true` rows tick red |
| `code` | `y`, `typeW` | "SIGN UP / PROMO CODE" card; CHRISTMAS types in red at `typeW` with a blinking cursor |
| `bars` | `bars:[{value, label, h, red, w}]`, `join` (`→`/`vs`), `x` | bars growing from the floor ("$25 → $50", "TALK $0 vs CONVICTION $25") |
| `markets` | `items:[{icon, q, yes, no, bar, w}]`, `y` | 2–3 market cards with YES/NO and placeholders; adds "ILLUSTRATIVE · PRICES CHANGE" |
| `timeline` | `labels`, `at_w` (cue per node) | floor line with nodes lighting up, last red; pair with a `figure` whose `moves` go to x = 260 + k·(1400/(n−1)) |
| `hourglass` | `x`, `y` | red sand drains over the scene |
| `endcard` | — | REMEMBER / CODE CHRISTMAS. / hourglass / TRADE $25 · GET A $50 BONUS / LINK IN BIO / disclaimer |

Icons (for `cloud`, `markets`): ballot, court, gavel, cloud, snow, chart, chartdown, pct, coin, trophy, news, bank, rocket, clock, calendar, phone, building, thermo, ball, glove.

## Scene recipes
- **Opening:** headline at w0 + white figure; switch pose to `up` on the key word; `keys` around it.
- **Most vs few:** white pill + 3 gray figures (scale .85 at x 260/560/860) with clouds → `cam` x 700 at "very" → red pill at x 1660, white figure at 1640 pointing, `block` at 1800 slamming on the last word.
- **Rule chapter:** separate short scene "Rule one. …" with only a `chapter`.
- **Promo:** headline "TRADE *{TRADE}* → GET A *{BONUS} BONUS*" + `code` (or `bars`) + `small` "NEW USERS · TERMS APPLY".
- **Recap:** `timeline` + walking figure, pose `up` on the last node.
- **End:** `endcard`, `floor:false`, vo "Remember. Code Christmas. Link in bio."
