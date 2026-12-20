# Compliance (every video)

These override anything a script or the user's old scripts say.
- Factual and non-promissory. Never financial advice, never a guaranteed outcome. No "free money", "risk-free", "easy money", "can't lose", "get rich".
- The promo mechanic is stated exactly: code CHRISTMAS, trade $25, get a $50 bonus, new users, terms apply.
- Say plainly that you can lose money / only trade what you can afford to lose, at least once in the voiceover or on screen.
- Social tab / top traders: something you can look at and follow; add "Past results ≠ future results". Never "copy them and win".
- Market prices and odds are placeholders (`[XX%]`, `[MARKET NAME]`) marked "ILLUSTRATIVE · PRICES CHANGE", unless the user gives real, time-stamped values.
- **No on-screen AD box** (user's call: disclosure goes in the description). `config.json` → `"adTag": false`. The post caption `.txt` always starts the disclosure with `#ad`; remind the user to keep it in the description and to switch on each platform's paid-partnership / branded-content label. The end card's disclaimer line still begins "AD · 18+ …".
- End card disclaimer lines come from `config.json` `disclaimer` (18+, new users only, bonus as trading credit, terms apply, not financial advice, risk of loss). `[CONFIRM …]` markers stay until the user confirms Kalshi's exact terms.
- Fictional characters (Mike, the uncle) are clearly comedic, never presented as real customers or testimonials.
- No real people's likeness, no imitation of Kalshi's app UI or logo beyond the plain word "KALSHI", no fake news footage.
- If the user earns from the code, the disclosure is required; never write "I don't make money from this".
- Every script carries a `facts` list. Anything unconfirmed keeps `verified: false`, which makes the build add `UNVERIFIED-` to the file name. Tell the user which facts to confirm; never mark one verified yourself without a source.
