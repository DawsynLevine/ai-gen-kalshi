const D = require('./docu');
const L = require('./lib');
const { boxLabel, mono, sub, ad, karaoke, fig, iconBox, stamp, svgIcon, lineChart, phoneCoin, codeBox, tradeArrow, endCard, BONUS } = D;
const crowd = (xs) => xs.map(x => L.figure(x, { y: 1190, gray: true, scale: .8, opacity: .6 })).join('');

module.exports = [{
  slug: '09-the-lawsuit', title: 'The Lawsuit: Kalshi v. CFTC', accent: 'white', length: '65–70 s', style: 'docu',
  concept: 'Built on IMG_1478.mov: a true money story told documentary-style, then a pivot ("this one\'s in plain sight") into the CHRISTMAS code. Story: Kalshi sued its own regulator over election markets, and won. Every fact is marked for verification in script.md.',
  scenes: [
    { t: '0:00–0:04', dur: 4, vo: 'In 2020, Kalshi became the first federally regulated exchange…', body: () => boxLabel('2020', 330) + mono('FIRST', 400, 170) + sub('CFTC-REGULATED EXCHANGE', 600) + fig(540) + karaoke('IN 2020, KALSHI BECAME THE FIRST', 4) },
    { t: '0:04–0:08', dur: 4, vo: '…built for one thing: trading on whether real-world events happen.', body: () => boxLabel('2020', 330) + iconBox('KALSHI', 540, 430, 260, 110) + sub('EVENT CONTRACTS', 570) + fig(540) + karaoke('BUILT FOR ONE THING: REAL-WORLD EVENTS.', 5) },
    { t: '0:08–0:12', dur: 4, vo: 'Weather. Inflation. Interest rates.', body: () => boxLabel('MARKETS', 330) + svgIcon('cloud', 250, 480, 160, 'WEATHER') + svgIcon('chart', 540, 480, 160, 'INFLATION') + svgIcon('pct', 830, 480, 160, 'RATES') + karaoke('WEATHER. INFLATION. INTEREST RATES.', 4) },
    { t: '0:12–0:15', dur: 3, vo: 'Yes, or no.', body: () => mono('YES / NO', 480, 140) + sub('$1 IF YES · $0 IF NO', 650) + fig(540) + karaoke('YES, OR NO.', 3) },
    { t: '0:15–0:20', dur: 5, vo: 'Then, in 2023, it asked to list one more market. Elections.', body: () => boxLabel('2023', 330) + svgIcon('ballot', 540, 420, 260) + karaoke('THEN IT ASKED FOR ONE MORE: ELECTIONS.', 7) },
    { t: '0:20–0:23', dur: 3, flash: true, vo: 'The regulator said no.', body: () => boxLabel('CFTC · 2023', 330) + svgIcon('ballot', 540, 420, 260) + stamp('DENIED', 540) + karaoke('THE REGULATOR SAID NO.', 4) },
    { t: '0:23–0:29', dur: 6, vo: 'So Kalshi did something almost nobody does. It sued its own regulator.', body: () => boxLabel('KALSHI v. CFTC', 330) + L.figure(300, { y: 1000, tag: 'KALSHI' }) + mono('v.', 760, 90, '#888') + svgIcon('court', 780, 690, 300, 'CFTC') + karaoke('SO KALSHI SUED ITS OWN REGULATOR.', 6) },
    { t: '0:29–0:35', dur: 6, flash: true, vo: 'In September 2024, a federal judge ruled in Kalshi\'s favor.', body: () => boxLabel('SEPTEMBER 2024', 330) + svgIcon('gavel', 540, 420, 240) + stamp('RULED FOR KALSHI', 720) + karaoke("A FEDERAL JUDGE RULED IN KALSHI'S FAVOR.", 7) },
    { t: '0:35–0:41', dur: 6, vo: 'Weeks later, right before the election, Americans could legally trade on who would win.', body: () => boxLabel('OCTOBER 2024', 330) + sub('ELECTION MARKETS GO LIVE', 400) + lineChart(500, 1) + karaoke('WEEKS LATER, AMERICANS COULD TRADE ON THE ELECTION.', 6) },
    { t: '0:41–0:45', dur: 4, vo: 'Today, [VERIFIED STAT ABOUT KALSHI\'S SIZE, WITH SOURCE].', body: () => boxLabel('KALSHI · TODAY', 330) + mono('[STAT]', 420, 150) + sub('[VERIFIED METRIC · SOURCE · DATE]', 600) + karaoke('TODAY, [VERIFIED STAT].', 2) },
    { t: '0:45–0:49', dur: 4, vo: 'Most money stories happen far away from you.', body: () => svgIcon('coin', 540, 700, 130) + crowd([200, 540, 880]) + karaoke('MOST MONEY STORIES HAPPEN FAR AWAY.', 4) },
    { t: '0:49–0:53', dur: 4, vo: 'This one\'s in plain sight.', body: () => ad() + boxLabel('IN PLAIN SIGHT', 330) + phoneCoin(420) + karaoke("THIS ONE'S IN PLAIN SIGHT.", 4) },
    { t: '0:53–0:58', dur: 5, vo: 'Kalshi has a new-user bonus. Sign up with the code Christmas.', body: () => ad() + boxLabel('NEW USER BONUS', 330) + mono(BONUS, 400, 170) + D.C(590, '<div style="font:800 34px Mono;letter-spacing:.35em;color:#ddd">KALSHI</div>') + codeBox(680) + karaoke('SIGN UP WITH THE CODE CHRISTMAS.', 6) },
    { t: '0:58–1:03', dur: 5, vo: `Trade twenty-five dollars, and get a ${BONUS === '$55' ? 'fifty-five' : 'fifty'}-dollar bonus.`, body: () => ad() + tradeArrow(500) + fig(540) + karaoke(`TRADE $25. GET A ${BONUS} BONUS.`, 6) },
    { t: '1:03–1:06', dur: 3, vo: 'It\'s still trading. You can lose money. Terms apply.', body: () => ad() + boxLabel('RISK', 330) + mono('TERMS APPLY', 440, 92) + sub('YOU CAN LOSE MONEY TRADING', 570) + L.figure(540, { y: 1190, gray: true }) + karaoke("IT'S STILL TRADING. YOU CAN LOSE MONEY.", 7) },
    { t: '1:06–1:10', dur: 4, vo: 'Link in bio.', body: () => ad() + endCard() + karaoke('LINK IN BIO.', 3) },
  ],
}];
