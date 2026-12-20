# Generates "Your brain…" psychology scripts in the keys style (same formula as 03-your-brain-hates-losing).
import json, sys
OUT = sys.argv[1]
PROMO = {"claim": "Promo: new users who sign up with code CHRISTMAS and trade $25 get a $50 bonus (confirm exact terms and eligibility)", "source": "", "verified": False}

def chapter(n, vo, title): return {"vo": vo, "floor": False, "visual": [{"type": "chapter", "n": n, "of": 3, "title": title, "w": 0}]}
def most_vs_smart(vo, most_pill, smart_pill, most_w, smart_w, last_w, point_w):
    return {"vo": vo, "cam": [{"w": smart_w, "x": 700}], "visual": [
        {"type": "pill", "text": most_pill, "color": "white", "x": 560, "y": 110, "w": most_w},
        {"type": "figure", "x": 360, "scale": 0.85, "gray": True, "w": 0},
        {"type": "figure", "x": 760, "scale": 0.85, "gray": True, "w": 0},
        {"type": "pill", "text": smart_pill, "x": 1660, "y": 110, "w": smart_w},
        {"type": "figure", "x": 1640, "w": smart_w, "poses": [{"pose": "point", "w": point_w}]},
        {"type": "block", "x": 1800, "size": 250, "w": last_w}]}
def promo(vo, type_w, trade_w, terms_w):
    return {"vo": vo, "floor": False, "visual": [
        {"type": "headline", "text": "TRADE *{TRADE}* → GET A *{BONUS} BONUS*", "w": trade_w},
        {"type": "code", "y": 560, "w": 0, "typeW": type_w},
        {"type": "small", "text": "NEW USERS · TERMS APPLY", "y": 860, "w": terms_w}]}
def punch(vo, text, up_w):
    return {"vo": vo, "visual": [{"type": "headline", "text": text, "w": 0},
        {"type": "figure", "x": 960, "w": 0, "poses": [{"pose": "up", "w": up_w}]}]}
END = {"vo": "Remember. Code Christmas. Link in bio.", "floor": False, "visual": [{"type": "endcard", "w": 0}]}
def script(fn, title, angle, caption, facts, scenes):
    json.dump({"title": title, "style": "keys", "angle": angle, "postCaption": caption, "facts": [PROMO] + facts, "scenes": scenes + [END]},
              open(f"{OUT}/{fn}.json", "w"), indent=2, ensure_ascii=False)
F = lambda c: {"claim": c, "source": "", "verified": False}

script("05-your-brain-follows-the-crowd", "Your brain follows the crowd",
  "Herd behavior: it feels safer to be wrong with the crowd. Rules: check the price, pick your number, use the bonus.",
  "Your brain would rather be wrong with everyone than right alone. Code CHRISTMAS 🎄",
  [F("'Herd behavior' is an established term for people copying the crowd's choices")],
  [ {"vo": "Your brain would rather be wrong with the crowd than right alone.", "visual": [
      {"type": "headline", "text": "YOUR BRAIN *FOLLOWS THE CROWD*", "w": 0},
      {"type": "figure", "x": 460, "scale": 0.8, "gray": True, "w": 0},
      {"type": "figure", "x": 700, "scale": 0.8, "gray": True, "w": 0},
      {"type": "figure", "x": 1220, "scale": 0.8, "gray": True, "w": 0},
      {"type": "figure", "x": 1460, "scale": 0.8, "gray": True, "w": 0},
      {"type": "figure", "x": 960, "w": "right", "poses": [{"pose": "hips", "w": "alone."}]}]},
    {"vo": "Psychologists call it herd behavior. When everyone runs one way, it feels safer to run with them, even when they're wrong.", "visual": [
      {"type": "small", "text": "HERD BEHAVIOR", "y": 80, "w": "herd"},
      {"type": "headline", "text": "IT FEELS *SAFER*", "y": 150, "w": "safer"},
      {"type": "figure", "x": 300, "scale": 0.75, "gray": True, "w": 0, "moves": [{"x": 1100, "w": "runs"}]},
      {"type": "figure", "x": 520, "scale": 0.75, "gray": True, "w": 0, "moves": [{"x": 1320, "w": "one"}]},
      {"type": "figure", "x": 740, "scale": 0.75, "gray": True, "w": 0, "moves": [{"x": 1540, "w": "way,"}]},
      {"type": "figure", "x": 200, "w": "feels", "moves": [{"x": 880, "w": "with"}], "poses": [{"pose": "hips", "w": "wrong."}]}]},
    most_vs_smart("That's why most people buy the hype, and the smart ones check the price first.",
      "MOST PEOPLE BUY THE HYPE", "THE SMART ONES CHECK THE PRICE", "most", "smart", "first.", "price"),
    chapter(1, "Rule one. Check the price, not the hype.", "CHECK THE *PRICE*"),
    {"vo": "On Kalshi, every yes or no has a price. That number is the crowd's odds, not a promise.", "floor": False, "visual": [
      {"type": "headline", "text": "THE CROWD'S ODDS, *NOT A PROMISE*", "w": 0},
      {"type": "markets", "y": 580, "w": 0, "items": [
        {"icon": "ball", "q": "WILL [TEAM] WIN [GAME]?", "bar": 64, "w": 0},
        {"icon": "snow", "q": "SNOW IN [CITY] ON [DATE]?", "bar": 38, "w": "yes"},
        {"icon": "chart", "q": "RATE CUT IN [MONTH]?", "bar": 55, "w": "price."}]}]},
    chapter(2, "Rule two. Pick your number before the crowd picks it for you.", "PICK YOUR *NUMBER*"),
    {"vo": "Decide how much you can afford to lose, then stick to it, no matter how loud it gets.", "floor": False, "visual": [
      {"type": "headline", "text": "DECIDE *BEFORE* IT GETS LOUD", "w": 0},
      {"type": "card", "title": "MY NUMBER", "y": 600, "lw": 260, "rows": [
        {"label": "MAX:", "value": "YOUR NUMBER", "red": True, "w": "much"},
        {"label": "RULE:", "value": "STICK TO IT", "w": "stick"}], "w": 0}]},
    chapter(3, "Rule three. Use the bonus.", "USE THE *BONUS*"),
    promo("Sign up on Kalshi with code Christmas, trade twenty-five dollars, and you get a fifty-dollar bonus. Terms apply.", "christmas,", "trade", "terms"),
    punch("Follow your rules, not the herd.", "FOLLOW YOUR RULES, *NOT THE HERD.*", "rules,") ])

script("06-everyone-thinks-theyre-above-average", "Everyone thinks they're above average",
  "Overconfidence: most people rate themselves above average. Rules: write it down, compare to the market, test it small.",
  "93% of drivers think they're above average. Are you? Code CHRISTMAS 🎄",
  [F("Svenson (1981): about 93% of a US student sample rated their driving skill above the median"), F("'Overconfidence bias' is an established psychology term")],
  [ {"vo": "Almost everyone thinks they're above average.", "visual": [
      {"type": "headline", "text": "EVERYONE'S *ABOVE AVERAGE*", "w": 0},
      {"type": "figure", "x": 560, "scale": 0.85, "gray": True, "w": 0, "poses": [{"pose": "up", "w": "above"}]},
      {"type": "figure", "x": 960, "scale": 0.85, "gray": True, "w": 0, "poses": [{"pose": "up", "w": "above"}]},
      {"type": "figure", "x": 1360, "scale": 0.85, "gray": True, "w": 0, "poses": [{"pose": "up", "w": "average."}]}]},
    {"vo": "In one famous study, ninety-three percent of American drivers rated their skill above the middle. That's not possible.", "visual": [
      {"type": "small", "text": "OVERCONFIDENCE BIAS", "y": 80, "w": 0},
      {"type": "headline", "text": "*93%* SAID ABOVE AVERAGE", "y": 150, "w": "ninety-three"},
      {"type": "bars", "x": 960, "join": "vs", "w": 0, "bars": [
        {"value": "93%", "label": "THINK THEY'RE ABOVE", "h": 430, "red": True, "w": "ninety-three"},
        {"value": "50%", "label": "CAN ACTUALLY BE", "h": 230, "w": "possible."}]}]},
    most_vs_smart("Most people trust their gut, and the smart ones test it.",
      "MOST PEOPLE TRUST THEIR GUT", "THE SMART ONES TEST IT", "most", "smart", "it.", "test"),
    chapter(1, "Rule one. Write your prediction down.", "WRITE IT *DOWN*"),
    {"vo": "A prediction in your head can't be wrong. One on paper can.", "floor": False, "visual": [
      {"type": "headline", "text": "IN YOUR HEAD, YOU'RE *NEVER WRONG*", "w": 0},
      {"type": "card", "title": "MY PREDICTION", "y": 600, "lw": 330, "rows": [
        {"label": "EVENT:", "value": "[EVENT]", "w": "prediction"},
        {"label": "MY CALL:", "value": "YES", "red": True, "w": "head"},
        {"label": "ON PAPER:", "value": "✓", "w": "paper"}], "w": 0}]},
    chapter(2, "Rule two. Compare it to the market.", "COMPARE THE *PRICE*"),
    {"vo": "If you feel ninety percent sure and the market says forty, one of you is overconfident.", "visual": [
      {"type": "headline", "text": "ONE OF YOU IS *OVERCONFIDENT*", "w": "one"},
      {"type": "bars", "x": 960, "join": "vs", "w": 0, "bars": [
        {"value": "90%", "label": "YOUR GUT", "h": 420, "red": True, "w": "ninety"},
        {"value": "40%", "label": "THE MARKET", "h": 190, "w": "forty,"}]},
      {"type": "small", "text": "ILLUSTRATIVE", "y": 210, "w": "forty,"}]},
    chapter(3, "Rule three. Test it small, with the bonus.", "TEST IT *SMALL*"),
    promo("Sign up on Kalshi with code Christmas. Trade twenty-five dollars, and you get a fifty-dollar bonus. Terms apply.", "christmas.", "trade", "terms"),
    punch("Confidence is free. Being right is earned.", "CONFIDENCE IS FREE. *BEING RIGHT IS EARNED.*", "earned.") ])

script("07-your-brain-sees-patterns", "Your brain sees patterns that aren't there",
  "Gambler's fallacy: after five heads, tails feels 'due' but the odds have no memory. Rules: odds have no memory, never chase, use the bonus.",
  "Five heads in a row. Is tails due? Your brain says yes. Code CHRISTMAS 🎄",
  [F("The gambler's fallacy: believing a random outcome is 'due' after a streak; each fair coin flip stays 50/50")],
  [ {"vo": "Flip a coin five times. Heads, heads, heads, heads, heads.", "visual": [
      {"type": "headline", "text": "FLIP A COIN *5 TIMES*", "w": 0},
      {"type": "timeline", "labels": ["HEADS", "HEADS", "HEADS", "HEADS", "HEADS"], "at_w": ["heads,", "heads,@2", "heads,@3", "heads,@4", "heads@5"], "w": "heads,"},
      {"type": "figure", "x": 260, "scale": 0.55, "w": 0, "moves": [{"x": 610, "w": "heads,@2"}, {"x": 960, "w": "heads,@3"}, {"x": 1310, "w": "heads,@4"}, {"x": 1660, "w": "heads@5"}]}]},
    {"vo": "Your brain screams that tails is due. It isn't. The next flip is still fifty-fifty.", "visual": [
      {"type": "small", "text": "THE GAMBLER'S FALLACY", "y": 80, "w": 0},
      {"type": "headline", "text": "STILL *50/50*", "y": 150, "w": "still"},
      {"type": "bars", "x": 960, "join": "vs", "w": "next", "bars": [
        {"value": "50%", "label": "HEADS", "h": 300, "w": "next"},
        {"value": "50%", "label": "TAILS", "h": 300, "red": True, "w": "flip"}]}]},
    most_vs_smart("Most people chase streaks. The smart ones read the odds.",
      "MOST PEOPLE CHASE STREAKS", "THE SMART ONES READ THE ODDS", "most", "smart", "odds.", "read"),
    chapter(1, "Rule one. Odds have no memory.", "ODDS HAVE *NO MEMORY*"),
    {"vo": "What happened last time doesn't change the next result. Every market is its own question.", "floor": False, "visual": [
      {"type": "headline", "text": "EVERY MARKET IS *ITS OWN QUESTION*", "w": "every"},
      {"type": "markets", "y": 580, "w": 0, "items": [
        {"icon": "ball", "q": "WILL [TEAM] WIN [GAME]?", "bar": 64, "w": 0},
        {"icon": "chart", "q": "RATE CUT IN [MONTH]?", "bar": 55, "w": "next"}]}]},
    chapter(2, "Rule two. Never chase a streak, or a loss.", "NEVER *CHASE*"),
    {"vo": "Set your budget before you start, and walk away when it's spent.", "floor": False, "visual": [
      {"type": "headline", "text": "SET IT. *WALK AWAY.*", "w": 0},
      {"type": "card", "title": "MY RULES", "y": 600, "lw": 600, "rows": [
        {"label": "SET A BUDGET", "check": True, "w": "budget"},
        {"label": "DECIDE BEFORE I START", "check": True, "w": "start,"},
        {"label": "WALK AWAY WHEN IT'S SPENT", "check": True, "w": "walk"}], "w": 0}]},
    chapter(3, "Rule three. Start with the bonus.", "USE THE *BONUS*"),
    promo("New users who sign up on Kalshi with code Christmas and trade twenty-five dollars get a fifty-dollar bonus. Terms apply.", "christmas", "trade", "terms"),
    punch("Patterns are tempting. Rules are smarter.", "PATTERNS TEMPT. *RULES WIN.*", "smarter.") ])

script("08-your-brain-hates-walking-away", "Your brain hates walking away",
  "Sunk cost fallacy: we stay because we already paid. Rules: decide your exit, never double down, use the bonus.",
  "Ever sat through a bad movie because you paid for the ticket? Code CHRISTMAS 🎄",
  [F("'Sunk cost fallacy' is an established term for continuing because of what's already been spent")],
  [ {"vo": "Your brain hates walking away from something it already paid for.", "visual": [
      {"type": "headline", "text": "YOUR BRAIN *HATES WALKING AWAY*", "w": 0},
      {"type": "figure", "x": 700, "w": 0, "moves": [{"x": 1000, "w": "walking"}], "poses": [{"pose": "hips", "w": "paid"}]}]},
    {"vo": "It's called the sunk cost fallacy. You sit through a bad movie because you already bought the ticket.", "floor": False, "visual": [
      {"type": "small", "text": "THE SUNK COST FALLACY", "y": 80, "w": 0},
      {"type": "headline", "text": "BAD MOVIE. *STILL WATCHING.*", "y": 150, "w": "bad"},
      {"type": "card", "title": "MOVIE NIGHT", "y": 600, "lw": 380, "rows": [
        {"label": "TICKET:", "value": "PAID", "w": "bought"},
        {"label": "ENJOYING IT:", "value": "NO", "red": True, "w": "bad"},
        {"label": "STILL WATCHING:", "value": "YES", "w": "ticket."}], "w": "sit"}]},
    most_vs_smart("Most people double down. The smart ones decide their exit first.",
      "MOST PEOPLE DOUBLE DOWN", "THE SMART ONES PLAN THE EXIT", "most", "smart", "first.", "exit"),
    chapter(1, "Rule one. Decide your exit before you enter.", "DECIDE YOUR *EXIT*"),
    {"vo": "Write down when you'll stop, before the first trade, while your head is clear.", "floor": False, "visual": [
      {"type": "headline", "text": "*BEFORE* THE FIRST TRADE", "w": "before"},
      {"type": "card", "title": "MY EXIT PLAN", "y": 600, "lw": 360, "rows": [
        {"label": "MAX I'LL SPEND:", "value": "YOUR NUMBER", "red": True, "w": "stop,"},
        {"label": "I STOP WHEN:", "value": "IT'S GONE", "w": "head"}], "w": 0}]},
    chapter(2, "Rule two. Never double down to win it back.", "NO *DOUBLING DOWN*"),
    {"vo": "Money you already lost is gone. Chasing it only adds to the pile.", "visual": [
      {"type": "headline", "text": "CHASING *ADDS TO THE PILE*", "w": "chasing"},
      {"type": "bars", "x": 960, "join": "→", "w": 0, "bars": [
        {"value": "−{TRADE}", "label": "WHAT YOU LOST", "h": 200, "w": "lost"},
        {"value": "−$50", "label": "AFTER CHASING", "h": 420, "red": True, "w": "adds"}]},
      {"type": "small", "text": "ILLUSTRATIVE", "y": 215, "w": "adds"}]},
    chapter(3, "Rule three. Use the bonus.", "USE THE *BONUS*"),
    promo("Sign up on Kalshi with code Christmas. Trade twenty-five dollars, and you get a fifty-dollar bonus. Terms apply.", "christmas.", "trade", "terms"),
    {"vo": "Knowing when to walk away is the real skill.", "visual": [
      {"type": "headline", "text": "WALKING AWAY *IS THE SKILL.*", "w": 0},
      {"type": "figure", "x": 960, "w": 0, "moves": [{"x": 2200, "w": "walk"}]}]} ])

script("09-your-brain-only-hears-yes", "Your brain only hears what it believes",
  "Confirmation bias: we notice facts that agree and skip the rest. Rules: argue the other side, let the price talk, use the bonus.",
  "Your brain is ignoring half the facts right now. Code CHRISTMAS 🎄",
  [F("'Confirmation bias' is an established term for favoring information that confirms what you already believe")],
  [ {"vo": "Your brain only hears what it already believes.", "visual": [
      {"type": "headline", "text": "YOUR BRAIN *ONLY HEARS YES*", "w": 0},
      {"type": "figure", "x": 900, "w": 0, "poses": [{"pose": "hips", "w": "believes."}]},
      {"type": "cloud", "x": 1080, "y": 470, "text": "I'M RIGHT", "size": 30, "w": "hears"}]},
    {"vo": "It's called confirmation bias. You notice every fact that agrees with you, and skip every one that doesn't.", "floor": False, "visual": [
      {"type": "small", "text": "CONFIRMATION BIAS", "y": 80, "w": 0},
      {"type": "headline", "text": "SEE WHAT AGREES. *SKIP THE REST.*", "y": 150, "w": "notice"},
      {"type": "card", "title": "WHAT YOU NOTICE", "y": 600, "lw": 420, "rows": [
        {"label": "FACTS THAT AGREE:", "value": "SEEN", "w": "agrees"},
        {"label": "FACTS THAT DON'T:", "value": "SKIPPED", "red": True, "w": "skip"}], "w": "notice"}]},
    most_vs_smart("Most people look for proof. The smart ones look for the other side.",
      "MOST PEOPLE LOOK FOR PROOF", "THE SMART ONES CHECK THE OTHER SIDE", "most", "smart", "side.", "other"),
    chapter(1, "Rule one. Argue the other side.", "ARGUE THE *OTHER SIDE*"),
    {"vo": "Before you pick yes, say the best reason for no, out loud.", "visual": [
      {"type": "headline", "text": "THE BEST REASON *FOR NO*", "w": "best"},
      {"type": "figure", "x": 700, "w": 0},
      {"type": "cloud", "x": 880, "y": 470, "text": "YES", "size": 40, "w": "yes,"},
      {"type": "figure", "x": 1260, "gray": True, "w": "say", "poses": [{"pose": "point", "w": "no,"}]},
      {"type": "cloud", "x": 1440, "y": 470, "text": "*NO*", "size": 40, "w": "no,"}]},
    chapter(2, "Rule two. Let the price talk.", "LET THE *PRICE* TALK"),
    {"vo": "A market price comes from people on both sides, not just the ones who agree with you.", "floor": False, "visual": [
      {"type": "headline", "text": "BOTH SIDES. *ONE PRICE.*", "w": "both"},
      {"type": "markets", "y": 580, "w": 0, "items": [
        {"icon": "ball", "q": "WILL [TEAM] WIN [GAME]?", "bar": 64, "w": 0},
        {"icon": "chart", "q": "RATE CUT IN [MONTH]?", "bar": 55, "w": "both"}]}]},
    chapter(3, "Rule three. Use the bonus.", "USE THE *BONUS*"),
    promo("Sign up on Kalshi with code Christmas, trade twenty-five dollars, and get a fifty-dollar bonus. Terms apply.", "christmas,", "trade", "terms"),
    punch("Look for the other side. That's where you learn.", "LOOK FOR *THE OTHER SIDE.*", "learn.") ])
print("ok")
