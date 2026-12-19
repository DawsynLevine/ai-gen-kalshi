const L = require('./lib');
const { W, G, label, big, headline, caption, illus, pill, stage, figure, thought, codeCard, equation, phone, qCard, arc, coinStack, hourglass, icon, endCard } = L;
const RED = L.ACC.red, GOLD = L.ACC.gold;

const hero = (o = {}) => figure(540, o);
const crowd = (xs, o = {}) => xs.map(x => figure(x, { gray: true, scale: .8, ...o })).join('');
const bubbleIcon = (x, y, kind) => thought(x, y, '') + icon(kind, x, y + 2, 112);
function splitCoin(y) {
  return `<svg style="position:absolute;left:${W / 2 - 170}px;top:${y}px;filter:drop-shadow(0 0 14px ${L.A})" width="340" height="200" viewBox="0 0 340 200">
   <path d="M150 10A90 90 0 0 0 150 190Z" fill="none" stroke="${L.A}" stroke-width="7"/><text x="112" y="112" font-family="Mont" font-weight="900" font-size="28" fill="${L.A}" text-anchor="middle">YES</text>
   <path d="M190 10A90 90 0 0 1 190 190Z" fill="none" stroke="#777" stroke-width="7"/><text x="228" y="112" font-family="Mont" font-weight="900" font-size="28" fill="#888" text-anchor="middle">NO</text></svg>`;
}

module.exports = [{
  slug: '08-full-story-opinions-have-a-price', title: 'Full Story: Opinions Have A Price', accent: 'gold', length: '90–95 s',
  concept: 'One continuous story in the style of the long references. "You" hear endless opinions, discover a place where opinions carry a price, learn how it works and that being wrong costs something, explore the social tab with clear eyes, then get the CHRISTMAS code.',
  scenes: [
    { t: '0:00–0:05', dur: 5, vo: 'Every day, you hear people say what\'s going to happen next.', body: () => stage() + label('OPINIONS HEARD TODAY', 250) + big('2,431', 290, 150) + illus(450) + crowd([170, 370, 710, 910], { opacity: .7 }) + hero() + caption('every') },
    { t: '0:05–0:11', dur: 6, vo: 'Will it snow. Who wins the game. Where the economy goes. Everyone sounds sure.', body: () => stage() + headline("EVERYONE'S **SURE**.", 300, 66) + bubbleIcon(170, 840, 'snow') + bubbleIcon(370, 760, 'trophy') + bubbleIcon(710, 760, 'chart') + bubbleIcon(910, 840, 'news') + crowd([170, 370, 710, 910]) + hero({ scale: .9 }) + caption('sure.', GOLD) },
    { t: '0:11–0:16', dur: 5, vo: 'But talk is free. Nobody has to back it up.', body: () => stage() + headline('TALK IS **FREE**.', 320, 72) + pill('BACKED UP', 540, 520, { dim: true, strike: true }) + crowd([170, 370, 710, 910], { opacity: .45 }) + hero() + caption('free.') },
    { t: '0:16–0:22', dur: 6, vo: 'So what if every opinion had a price?', body: () => stage() + label('THE QUESTION', 300) + headline('WHAT IF OPINIONS HAD A **PRICE**?', 350, 64) + thought(650, 780, '$') + hero() + caption('price?', GOLD) },
    { t: '0:22–0:28', dur: 6, vo: 'That\'s Kalshi, a CFTC-regulated prediction market. People trade yes or no on real-world events.', body: () => stage() + headline("THAT'S **KALSHI**.", 250, 74) + pill('CFTC-REGULATED', 540, 370, { accent: true }) + qCard(520, 'Will it snow in [CITY] on **Christmas**?') + hero() + caption('Kalshi.', GOLD) },
    { t: '0:28–0:35', dur: 7, vo: 'Every contract settles at one dollar if it happens, or zero if it doesn\'t.', body: () => stage() + headline('1 CONTRACT = **$1 OR $0**', 300) + splitCoin(560) + pill('IF YES → $1', 250, 1150, { accent: true }) + pill('IF NO → $0', 830, 1150, { dim: true }) + hero() + caption('dollar') },
    { t: '0:35–0:41', dur: 6, vo: 'So the price becomes the crowd\'s odds. Not a promise. Just what people are paying.', body: () => stage() + label('PRICE', 250) + big('[XX]¢', 290, 140, GOLD) + headline('= THE CROWD\'S **ODDS**', 470) + illus(560) + thought(650, 780, '%') + hero() + caption('odds') },
    { t: '0:41–0:48', dur: 7, vo: 'And sometimes you\'re wrong. Here, being wrong costs something. You can lose what you put in.', body: () => stage() + headline('BEING WRONG **COSTS** SOMETHING.', 300) + pill('YOU CAN LOSE WHAT YOU PUT IN', 540, 480, { red: true }) + thought(650, 780, '!') + hero({ gray: true }) + caption('wrong', RED) },
    { t: '0:48–0:55', dur: 7, vo: 'So you slow down. You read the market rules. You check the price. You know the risk.', body: () => stage() + headline('SO YOU **SLOW DOWN**.', 300) + pill('READ THE RULES', 540, 520) + pill('CHECK THE PRICE', 540, 620) + pill('KNOW THE RISK', 540, 720, { accent: true }) + hero() + caption('slow') },
    { t: '0:55–1:02', dur: 7, vo: 'You find the social tab. You can see top traders, the positions they\'ve opened and closed, and follow them for updates.', body: () => stage(330) + label('SOCIAL TAB', 260) + headline('SEE WHAT OTHERS **HOLD**', 300) + phone(740, 480, L.leaderboard(0), 380, 760) + figure(330, { arms: 'point' }) + caption('social') },
    { t: '1:02–1:07', dur: 5, vo: 'But their past trades don\'t decide your next one. It\'s information. Not a guarantee.', body: () => stage() + headline("~~THEY'RE ALWAYS RIGHT~~", 300, 54) + headline('PAST TRADES ≠ **FUTURE RESULTS**', 470) + hero() + caption('not', RED) },
    { t: '1:07–1:13', dur: 6, vo: 'Now when everyone sounds sure, you can check what the market is actually pricing.', body: () => stage() + headline("EVERYONE'S SURE.", 260, 56) + label('THE MARKET SAYS', 380) + big('[XX%]', 420, 130, GOLD) + illus(565) + crowd([170, 370, 710, 910], { opacity: .55 }) + hero() + caption('check') },
    { t: '1:13–1:20', dur: 7, vo: 'If you want to try it, sign up for Kalshi. When it asks for a promo code, type Christmas.', body: () => stage() + headline('WANT TO **TRY IT**?', 300) + codeCard(560, 9) + hero() + caption('Christmas.', GOLD) },
    { t: '1:20–1:27', dur: 7, vo: 'Trade twenty-five dollars, and the code unlocks a fifty-dollar bonus. Subject to Kalshi\'s terms.', body: () => stage(260) + label('BONUS', 250) + big('$50', 290, 150, GOLD) + equation(480) + coinStack(860, 6) + arc(860, 1160, 300, 1020, 11, 320) + figure(260, { tag: 'YOU' }) + caption('fifty', GOLD) },
    { t: '1:27–1:31', dur: 4, vo: 'Offers like this can end at any time. Link\'s in my bio.', body: () => stage() + headline('OFFERS CAN END **AT ANY TIME**.', 300) + hourglass(540, 600) + pill('[LINK IN BIO]', 540, 960, { accent: true }) + caption('bio') },
    { t: '1:31–1:36', dur: 5, vo: '(Music out.)', body: () => endCard() },
  ],
}];
