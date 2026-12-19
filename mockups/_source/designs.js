const L = require('./lib');
const { W, G, label, big, headline, caption, tag, illus, pill, stage, figure, thought, codeCard, equation, ring, phone, qCard, gift, arc, coinStack, hourglass, clock, checklist, leaderboard, positions, bell, icon, endCard } = L;
const RED = L.ACC.red;

function timeline(active) {
  const xs = [220, 540, 860], names = ['DOWNLOAD', 'CHRISTMAS', 'TRADE $25'];
  let s = `<div style="position:absolute;left:220px;top:${G - 3}px;width:${(xs[active] - 220)}px;height:6px;background:${L.A};box-shadow:0 0 12px ${L.A}"></div>`;
  xs.forEach((x, i) => {
    s += `<div style="position:absolute;left:${x - 14}px;top:${G - 14}px;width:28px;height:28px;border-radius:50%;background:${i <= active ? '#fff' : '#444'};box-shadow:0 0 14px #fff"></div>
    <div style="position:absolute;left:${x - 150}px;width:300px;top:${G + 34}px;text-align:center;font:800 30px Mont,Inter;color:${i === 1 ? L.A : '#fff'}">${names[i]}</div>`;
  });
  return s;
}
function tabbar() {
  let t = '';
  for (let i = 0; i < 4; i++) t += `<div style="width:52px;height:52px;border-radius:14px;border:3px solid ${i === 3 ? L.A : '#555'};${i === 3 ? 'box-shadow:0 0 22px ' + L.A + ';background:' + L.A + '33' : ''}"></div>`;
  return `<div style="position:absolute;left:30px;right:30px;top:120px;height:120px;border:2px solid #333;border-radius:18px"></div>
   <div style="position:absolute;left:30px;right:30px;top:270px;height:120px;border:2px solid #333;border-radius:18px"></div>
   <div style="position:absolute;left:30px;right:30px;top:420px;height:120px;border:2px solid #333;border-radius:18px"></div>
   <div style="position:absolute;left:0;right:0;bottom:30px;display:flex;justify-content:space-around">${t}</div>`;
}
function splitCoin(y) {
  return `<svg style="position:absolute;left:${W / 2 - 170}px;top:${y}px;filter:drop-shadow(0 0 14px ${L.A})" width="340" height="200" viewBox="0 0 340 200">
   <path d="M150 10A90 90 0 0 0 150 190Z" fill="none" stroke="${L.A}" stroke-width="7"/><text x="112" y="112" font-family="Mont" font-weight="900" font-size="28" fill="${L.A}" text-anchor="middle">YES</text>
   <path d="M190 10A90 90 0 0 1 190 190Z" fill="none" stroke="#777" stroke-width="7"/><text x="228" y="112" font-family="Mont" font-weight="900" font-size="28" fill="#888" text-anchor="middle">NO</text></svg>`;
}
const hero = (o = {}) => figure(540, o);
const crowd = (xs, o = {}) => xs.map(x => figure(x, { gray: true, scale: .8, ...o })).join('');

module.exports = [
  // ---------------------------------------------------------------- 1
  { slug: '01-three-steps', title: '3 Steps', accent: 'red', length: '35–40 s',
    concept: 'Step-counter tutorial (red rings from Ref C). The cleanest, most direct walkthrough of the code.',
    scenes: [
      { t: '0:00–0:03', dur: 3, vo: 'Three steps. Most people miss step two.', body: () => stage() + headline('**3 STEPS.** MOST PEOPLE MISS STEP 2.', 300) + ring(540, 620, '01', 0) + caption('three.') },
      { t: '0:03–0:10', dur: 7, vo: 'Step one. Download Kalshi, a CFTC-regulated prediction market.', body: () => stage(720) + ring(170, 210, '01', 0, 3, 220) + headline('DOWNLOAD **KALSHI**', 480) + pill('CFTC-REGULATED', 540, 590, { red: true }) + phone(330, 700, tabbar(), 300, 540) + figure(720, { tag: 'YOU, NOW' }) + caption('Kalshi.') },
      { t: '0:10–0:14', dur: 4, vo: 'You trade yes or no on real-world events.', body: () => stage() + headline('TRADE ON **REAL EVENTS**', 300) + qCard(560, 'Will [EVENT] happen by [DATE]?') + hero() + caption('yes') },
      { t: '0:14–0:22', dur: 8, vo: 'Step two. At sign-up, it asks for a promo code. Type: Christmas.', body: () => stage() + ring(170, 210, '02', 1, 3, 220) + headline('ENTER THE **CODE**', 480) + codeCard(640, 6) + hero() + caption('Christmas.', RED) },
      { t: '0:22–0:29', dur: 7, vo: 'Step three. Trade twenty-five dollars, and the code unlocks a fifty-dollar bonus.', body: () => stage(260) + ring(170, 210, '03', 2, 3, 220) + equation(500) + coinStack(860, 6) + arc(860, 1080, 280, 960) + figure(260, { tag: 'YOU' }) + caption('$50', RED) },
      { t: '0:29–0:33', dur: 4, vo: 'Download. Christmas. Trade twenty-five.', body: () => stage(860) + headline('DOWNLOAD → **CHRISTMAS** → TRADE $25', 420, 52) + timeline(2) + figure(860, { arms: 'up', y: G - 16 }) },
      { t: '0:33–0:38', dur: 5, vo: "Link's in my bio.", body: () => endCard() },
    ] },
  // ---------------------------------------------------------------- 2
  { slug: '02-wish-i-knew-at-18', title: 'What I Wish I Knew At 18', accent: 'red', length: '45–50 s',
    concept: 'Reflective, grayscale (Ref B). Red appears only on the code and the risk word. The old script\'s "nobody told me" hook without the flexing.',
    scenes: [
      { t: '0:00–0:04', dur: 4, vo: 'Nobody told me this at eighteen.', body: () => stage() + label('AGE', 250) + big('18', 290) + headline('NOBODY TOLD ME THIS AT 18.', 500) + thought(650, 740, '?') + hero({ scale: .85 }) + caption('nobody') },
      { t: '0:04–0:10', dur: 6, vo: "This isn't a course. I'm not asking for your email.", body: () => stage() + headline('NO COURSE. NO SUBSCRIPTION.', 300) + pill('COURSE', 230, 700, { dim: true, strike: true }) + pill('SUBSCRIPTION', 540, 700, { dim: true, strike: true }) + pill('EMAIL LIST', 860, 700, { dim: true, strike: true }) + hero() + caption('not', RED) },
      { t: '0:10–0:14', dur: 4, vo: "[If referral:] It's my referral code, so heads up, I may get credit if you use it.", body: () => stage() + headline('THE HONEST PART.', 300) + pill('COURSE', 230, 640, { dim: true, strike: true }) + pill('SUBSCRIPTION', 540, 640, { dim: true, strike: true }) + pill('EMAIL LIST', 860, 640, { dim: true, strike: true }) + pill('[#AD / REFERRAL DISCLOSURE]', 540, 790) + hero() + caption('referral') },
      { t: '0:14–0:21', dur: 7, vo: "Kalshi is a CFTC-regulated prediction market. You trade yes or no on real events.", body: () => stage(860) + headline('MARKETS ON REAL EVENTS', 300) + pill('CFTC-REGULATED', 540, 430) + icon('cloud', 230, 760, 140) + icon('trophy', 470, 720, 140) + icon('chart', 690, 760, 140) + figure(880, { tag: 'YOU' }) + caption('Kalshi.') },
      { t: '0:21–0:30', dur: 9, vo: 'When you sign up, it asks for a promo code. Type Christmas.', body: () => stage() + headline('AT SIGN-UP:', 330) + codeCard(600, 9) + hero() + caption('Christmas.', RED) },
      { t: '0:30–0:37', dur: 7, vo: 'Trade twenty-five dollars and it unlocks a fifty-dollar bonus.', body: () => stage() + label('BONUS', 250) + big('$50', 290, 170) + equation(540, 'TRADE $25 → $50 BONUS') + hero() + caption('fifty') },
      { t: '0:37–0:42', dur: 5, vo: "It's still trading. You can lose what you put in. Go in knowing that.", body: () => stage() + label('THE PART MOST PEOPLE MISS', 280) + headline("IT'S STILL !!RISK!!.", 340, 72) + pill('YOU CAN LOSE WHAT YOU PUT IN', 540, 520) + thought(650, 740, '!') + hero() + caption('risk', RED) },
      { t: '0:42–0:48', dur: 6, vo: "Code's Christmas. Link in bio.", body: () => endCard() },
    ] },
  // ---------------------------------------------------------------- 3
  { slug: '03-the-gift', title: 'The Gift', accent: 'gold', length: '35–40 s',
    concept: 'Holiday angle in Ref A\'s gold look: gift box, coin arc, one-word captions, the "IT\'S… WHEN." clock beat.',
    scenes: [
      { t: '0:00–0:03', dur: 3, vo: 'The best gift code this season.', body: () => stage() + label('THE GIFT', 330) + headline('THIS SEASON\'S **GIFT**', 380) + gift(540, 920) + caption('this') },
      { t: '0:03–0:09', dur: 6, vo: "It's not a gift card. It's a code.", body: () => stage() + headline("IT'S A **CODE**.", 300) + codeCard(520, 0, { cursor: true }) + gift(540, 920, true) + caption('code.', L.ACC.gold) },
      { t: '0:09–0:16', dur: 7, vo: 'Sign up for Kalshi, and when it asks for a promo code, type Christmas.', body: () => stage() + headline('ENTER AT **SIGN-UP**', 330) + codeCard(520, 9) + gift(540, 920, true) + caption('Christmas.', L.ACC.gold) },
      { t: '0:16–0:24', dur: 8, vo: 'Trade twenty-five dollars, and you get a fifty-dollar bonus.', body: () => stage(240) + label('BONUS', 250) + big('$50', 290, 150, L.ACC.gold) + equation(480) + coinStack(860, 6) + arc(860, 1080, 260, 960) + figure(240, { tag: 'YOU' }) + caption('fifty', L.ACC.gold) },
      { t: '0:24–0:30', dur: 6, vo: "Kalshi's a CFTC-regulated prediction market. You trade on real-world events.", body: () => stage() + label('WHAT IT IS', 300) + headline('WHAT **KALSHI** IS', 350) + pill('PREDICTION MARKET', 540, 560) + pill('CFTC-REGULATED', 300, 680, { accent: true }) + pill('YES / NO ON REAL EVENTS', 740, 680) + gift(540, 920) + caption('Kalshi.') },
      { t: '0:30–0:34', dur: 4, vo: "Holiday offers don't stay forever.", body: () => stage() + headline('OFFERS LIKE THIS **END**.', 300) + clock(540, 560, 300) + label("IT'S", 930, '#fff') + big('WHEN.', 975, 130, L.ACC.gold) + caption('forever') },
      { t: '0:34–0:38', dur: 4, vo: "Link's in bio.", body: () => endCard() },
    ] },
  // ---------------------------------------------------------------- 4
  { slug: '04-the-social-tab', title: 'The Tab Most People Never Open', accent: 'gold', length: '45–50 s',
    concept: 'Curiosity about the social tab, shown as something to look at, never as a way to make money.',
    scenes: [
      { t: '0:00–0:04', dur: 4, vo: "There's a tab on Kalshi most people never open.", body: () => stage() + headline('THE TAB **MOST PEOPLE** NEVER OPEN.', 280) + phone(540, 520, tabbar(), 420, 700) + caption('never') },
      { t: '0:04–0:11', dur: 7, vo: "It's the social tab. You can see top traders.", body: () => stage() + label('SOCIAL TAB', 280) + headline('TOP **TRADERS**', 320) + phone(540, 460, L.leaderboard(-1), 520, 780) + caption('social') },
      { t: '0:11–0:18', dur: 7, vo: "You can open their profiles and see positions they've opened and closed.", body: () => stage() + headline('SEE WHAT THEY **HOLD**', 300) + phone(540, 440, positions(), 560, 800) + caption('positions') },
      { t: '0:18–0:23', dur: 5, vo: 'And follow them to get notified when they trade.', body: () => stage() + headline('FOLLOW → GET **NOTIFIED**', 330) + bell(540, 600) + hero() + caption('notified') },
      { t: '0:23–0:29', dur: 6, vo: "Their past trades don't mean their next one wins. It's information, not a guarantee.", body: () => stage() + label('THE PART MOST PEOPLE MISS', 280) + headline("~~THEY'RE ALWAYS RIGHT~~", 340, 54) + headline('PAST TRADES ≠ **FUTURE RESULTS**', 520) + hero() + caption('not', RED) },
      { t: '0:29–0:38', dur: 9, vo: "If you're signing up, use code Christmas. Trade twenty-five, get a fifty-dollar bonus.", body: () => stage() + codeCard(380, 9) + equation(690) + hero() + caption('Christmas.', L.ACC.gold) },
      { t: '0:38–0:44', dur: 6, vo: 'Then go look around before you trade.', body: () => stage(330) + headline('LOOK **BEFORE** YOU TRADE.', 300) + phone(740, 520, L.leaderboard(1), 360, 700) + figure(330, { arms: 'point' }) + caption('look') },
      { t: '0:44–0:48', dur: 4, vo: 'Link in bio.', body: () => endCard() },
    ] },
  // ---------------------------------------------------------------- 5
  { slug: '05-what-is-kalshi', title: 'What Is Kalshi?', accent: 'red', length: '45–50 s',
    concept: 'Explainer for people who have never heard of Kalshi: product first, then the code.',
    scenes: [
      { t: '0:00–0:04', dur: 4, vo: 'What if you could trade on whether it snows on Christmas?', body: () => stage() + icon('snow', 540, 300, 170) + qCard(560, 'Will it snow in [CITY] on **Christmas**?') + hero() + caption('snow?') },
      { t: '0:04–0:11', dur: 7, vo: "That's Kalshi, a CFTC-regulated prediction market.", body: () => stage() + headline("THAT'S **KALSHI**.", 380, 80) + pill('CFTC-REGULATED', 540, 540, { accent: true }) + hero() + caption('Kalshi.') },
      { t: '0:11–0:19', dur: 8, vo: 'Each contract settles at one dollar or zero.', body: () => stage() + headline('1 CONTRACT = **$1 OR $0**', 300) + splitCoin(560) + pill('IF YES → $1', 250, 1080, { accent: true }) + pill('IF NO → $0', 830, 1080, { dim: true }) + hero() + caption('dollar') },
      { t: '0:19–0:25', dur: 6, vo: 'So the price shows what traders think the odds are. Not a guarantee.', body: () => stage() + headline('[XX]¢ = [XX]% **IMPLIED**', 360) + illus(460) + thought(650, 740, '%') + hero() + caption('odds') },
      { t: '0:25–0:29', dur: 4, vo: 'And you can lose what you put in.', body: () => stage() + headline('~~SURE THING~~', 300, 64) + headline('YOU CAN **LOSE** WHAT YOU PUT IN.', 440) + hero() + caption('lose', RED) },
      { t: '0:29–0:40', dur: 11, vo: 'If you sign up, use promo code Christmas. Trade twenty-five, and you get a fifty-dollar bonus.', body: () => stage() + codeCard(380, 9) + equation(690) + hero() + caption('Christmas.', RED) },
      { t: '0:40–0:45', dur: 5, vo: 'Link in bio.', body: () => endCard() },
    ] },
  // ---------------------------------------------------------------- 6
  { slug: '06-before-its-gone', title: "Before It's Gone", accent: 'red', length: '30–35 s',
    concept: 'Honest urgency close as a whole video (Ref C hourglass + ACTION LIST). "May end", never a fake deadline.',
    scenes: [
      { t: '0:00–0:03', dur: 3, vo: "This code won't last forever.", body: () => stage() + label('BONUS STATUS', 240) + big('ACTIVE', 285, 100, RED) + headline("THIS CODE **WON'T** LAST FOREVER.", 430) + hourglass(540, 700) + caption('forever') },
      { t: '0:03–0:10', dur: 7, vo: 'When you sign up for Kalshi, enter promo code Christmas.', body: () => stage() + headline('ENTER AT **SIGN-UP**', 300) + hourglass(170, 440, .6) + codeCard(640, 9) + hero() + caption('Christmas.', RED) },
      { t: '0:10–0:17', dur: 7, vo: 'Trade twenty-five dollars and it unlocks a fifty-dollar bonus.', body: () => stage() + label('BONUS', 250) + big('$50', 290, 170, RED) + equation(540) + hero() + caption('fifty') },
      { t: '0:17–0:24', dur: 7, vo: 'Download. Enter the code. Trade twenty-five.', body: () => stage() + headline('DO IT **IN ORDER**.', 250) + checklist(380, ['Download Kalshi', 'Enter **CHRISTMAS**', 'Trade $25', '$50 bonus unlocked'], 3) + caption('trade') },
      { t: '0:24–0:28', dur: 4, vo: "I don't know how long it'll be around. Offers like this can end any time.", body: () => stage() + headline('OFFERS CAN END **AT ANY TIME**.', 300) + hourglass(540, 620) + caption('anytime') },
      { t: '0:28–0:33', dur: 5, vo: 'Link in bio.', body: () => endCard() },
    ] },
  // ---------------------------------------------------------------- 7
  { slug: '07-most-people-scroll-past', title: 'Most People Scroll Past This', accent: 'red', length: '35–40 s',
    concept: 'Pattern interrupt: gray figures stream past, one stops. Turns the old "most of you skipped" line into the hook.',
    scenes: [
      { t: '0:00–0:03', dur: 3, vo: 'Most people scroll past this.', body: () => stage() + headline('MOST PEOPLE **SCROLL PAST** THIS.', 300) + crowd([110, 290, 790, 970], { opacity: .55 }) + hero() + caption('scroll') },
      { t: '0:03–0:08', dur: 5, vo: "If you're still here…", body: () => stage() + label('STILL WATCHING', 250) + big('[XX%]', 290, 140) + illus(450) + crowd([170, 910], { opacity: .3 }) + hero() + caption('still') },
      { t: '0:08–0:15', dur: 7, vo: '…sign up for Kalshi and enter promo code Christmas.', body: () => stage() + headline('ENTER AT **SIGN-UP**', 330) + codeCard(600, 9) + hero() + caption('Christmas.', RED) },
      { t: '0:15–0:22', dur: 7, vo: 'Trade twenty-five dollars, and it unlocks a fifty-dollar bonus.', body: () => stage() + equation(480) + coinStack(880, 6) + arc(880, 1150, 590, 1000, 11, 340) + hero() + caption('fifty') },
      { t: '0:22–0:28', dur: 6, vo: "It's a CFTC-regulated prediction market. Check out the social tab while you're there.", body: () => stage() + headline('WHAT **KALSHI** IS', 300) + pill('CFTC-REGULATED', 540, 470) + pill('YES / NO ON REAL EVENTS', 540, 570) + pill('SOCIAL TAB', 540, 670) + hero() + caption('Kalshi') },
      { t: '0:28–0:32', dur: 4, vo: "It's still risk, so go in carefully.", body: () => stage() + headline("IT'S STILL **RISK**. TRADE CAREFULLY.", 380) + hero() + caption('carefully') },
      { t: '0:32–0:37', dur: 5, vo: 'Link in bio.', body: () => endCard() },
    ] },
];
