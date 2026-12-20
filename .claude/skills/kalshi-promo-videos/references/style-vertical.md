# Vertical monochrome style (9:16) — lib/motion.js

1080×1920, used by scripts without `"style"`. Look from the IMG_1478 reference: black/white documentary feel, glowing pawn figures, glowing monospace numbers (JetBrains Mono), boxed micro-labels, karaoke captions (6 words per chunk, spoken words white, upcoming gray, current word enlarged), white flash on big beats, AD tag on scenes with `"ad": true` only if `config.json` has `adTag: true` (currently off). Keep `"ad": true` on promo scenes anyway; the build checks for it. Elements stack top-down from y=330 unless given `y`.

Scene fields: `vo`, `visual`, `flash` (white flash), `ad` (AD tag; required on promo scenes).
Timing: `w` (word number or word), `at`; animation from `move`/`anim` or the type default.

| type | key fields |
|---|---|
| `label` | small boxed label |
| `big` | `text` or `count:{from,to,prefix,suffix,decimals}`, `size` |
| `sub` | small gray line |
| `icon` / `icons` | `icon`, `size` / `items:[{icon,label}]` |
| `box` | outlined word box (e.g. KALSHI) |
| `stamp` | slammed white stamp ("WRONG", "RECORD") with shake |
| `chart` / `bars` | self-drawing line / bars |
| `phone` | phone outline |
| `code` | CHRISTMAS code box |
| `bonus` / `trade` | counts to the bonus / "YOU TRADE $25 … BONUS $50" |
| `versus` | two sides |
| `figure` | `tag`, `gray`, `arms` (`up`/`point`), `x`, `move`: `walkin`, `walkinright`, `walkout`, `walkforward`, `jump`, `fall`, `shrink`, `float`, `pulse` |
| `giants`, `crowd` | big gray figures / row of figures |
| `say` | white speech bubble `text`, `x`, `y` (780), `size` |
| `endcard` | REMEMBER / CHRISTMAS card with disclaimer |

Example: `pipeline/scripts/examples/your-friend-mike.json` (comedy skit), `leicester.json` (story).
