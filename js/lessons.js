/* PokerLab - the lessons. Each lesson is plain-language teaching first, then practice. Placeholders:
   <div data-drill="kind,kind"></div>  <div data-spot="id"></div>  <div data-calc="name"></div> */
(function (root) {
  'use strict';
  var PL = root.PL, U = PL.ui, h = U.h;

  var LESSONS = [
    { id: 'rules', title: '1. How the game works', time: '10 min', goal: 'Know the flow of a hand, the positions, and the hand rankings.', html:
`<h3>The game you will play</h3>
<p>This app uses <b>No-Limit Texas Hold'em</b>, six players, the most common cash game. Each player starts with 1000 chips (100 "big blinds"). Blinds are forced bets: the small blind posts 5, the big blind posts 10.</p>
<p>Each player gets <b>two private cards</b>. Five shared cards come in three steps: the <b>flop</b> (three cards), the <b>turn</b> (one), the <b>river</b> (one). You make the best five-card hand from your two cards plus the five shared ones. There is a betting round before the flop and after each new card.</p>
<h3>Your options</h3>
<ul><li><b>Fold</b>: give up the hand and lose what you have put in.</li><li><b>Check</b>: pass when nobody has bet.</li><li><b>Call</b>: match the current bet.</li><li><b>Bet / Raise</b>: put in more. In no-limit you can bet any amount up to all your chips ("all-in").</li></ul>
<p>The key idea: you do not have to have the best hand to win. Everyone else can fold. That is why bluffing exists and why <i>decisions</i> matter more than cards.</p>
<h3>Positions</h3>
<p>The dealer button moves one seat each hand. The player who acts <b>last</b> after the flop has a big edge: they see what everyone else does before choosing. The seats are named by distance from the button:</p>
<p><b>BTN</b> (button, best), <b>CO</b> (cutoff, right before the button), <b>HJ</b>, <b>UTG</b> (first to act before the flop), <b>SB</b> and <b>BB</b> (the blinds, who act first after the flop and so are in the worst spot).</p>
<h3>Hand rankings and how often you get them</h3>
<p>From strongest to weakest. The percentages are how often your best seven-card hand ends up as each type (when you see all seven cards):</p>
<table class="t"><tr><th>Hand</th><th>Example</th><th>How often</th></tr>
<tr><td>Straight flush</td><td>9♥8♥7♥6♥5♥</td><td>0.03%</td></tr>
<tr><td>Four of a kind</td><td>K K K K 2</td><td>0.17%</td></tr>
<tr><td>Full house</td><td>Q Q Q 7 7</td><td>2.6%</td></tr>
<tr><td>Flush</td><td>five cards, one suit</td><td>3.0%</td></tr>
<tr><td>Straight</td><td>9 8 7 6 5</td><td>4.6%</td></tr>
<tr><td>Three of a kind</td><td>J J J A 4</td><td>4.8%</td></tr>
<tr><td>Two pair</td><td>A A 8 8 3</td><td>23.5%</td></tr>
<tr><td>One pair</td><td>T T A 7 2</td><td>43.8%</td></tr>
<tr><td>High card</td><td>A K 9 6 3</td><td>17.4%</td></tr></table>
<p>Note how common one pair is. Pairs win a lot of small pots but lose big ones. The <b>kicker</b> (your highest unpaired card) decides ties: A-K with a K on the board beats K-Q.</p>
<h3>Practice</h3>
<div data-drill="handname"></div>` },

    { id: 'outs', title: '2. Outs and the rule of 2 and 4', time: '15 min', goal: 'Estimate your chance to improve in seconds.', html:
`<h3>What is an out?</h3>
<p>An <b>out</b> is a card still in the deck that would (probably) make your hand the winner. If you hold two hearts and the flop shows two more hearts, you need one more heart. There are 13 hearts, you can see 4, so <b>9 hearts are outs</b>.</p>
<h3>The shortcut</h3>
<p>You do not need to calculate exactly at the table. Multiply the number of outs by:</p>
<ul><li><b>2</b> if one card is still to come (turn to river), or</li><li><b>4</b> if two cards are to come (flop to river).</li></ul>
<p>9 outs on the flop means about 36% to make it by the river (exact: 35%). The shortcut gets a little too high with many outs. The exact numbers, computed live:</p>
<div data-calc="outstable"></div>
<h3>Common draws</h3>
<ul><li><b>Flush draw</b> (four to a flush): 9 outs.</li><li><b>Open-ended straight draw</b> (four in a row, e.g. 6-7-8-9): 8 outs.</li><li><b>Gutshot</b> (a hole in the middle, e.g. 6-7-9-10): 4 outs.</li><li><b>Two overcards</b> (your cards both higher than the board): up to 6 outs, but pairing up might not win.</li><li><b>Flush draw + open-ended straight</b>: 15 outs, a favourite against one pair!</li></ul>
<h3>Careful: a good out is not always a winner</h3>
<p>Count only cards that would really give you the best hand. If the card that completes your flush also pairs the board, someone may have a full house. If your straight draw is to the low end, a higher straight beats you. Discount outs when they could make an opponent better.</p>
<h3>Practice</h3>
<div data-drill="outs"></div>
<div data-drill="outspct"></div>` },

    { id: 'potodds', title: '3. Pot odds and expected value', time: '20 min', goal: 'Decide calls with arithmetic instead of feelings.', html:
`<h3>The question behind every call</h3>
<p>When someone bets, the real question is: <b>am I getting a good enough price?</b> You compare how often you win with how much you must risk.</p>
<h3>Pot odds</h3>
<p>The pot has 100 chips and your opponent bets 50 into it. The pot is now 150 and you must pay 50 to win it. You risk 50 to win 150: that is 3 to 1. To break even you must win at least 1 time in 4, which is <b>25%</b>:</p>
<p class="formula">required equity = call / (pot after their bet + your call)</p>
<p>(here: 50 / (150 + 50) = 25%.) Equity just means your chance to win the hand, counting ties as half.</p>
<table class="t"><tr><th>They bet</th><th>You need</th></tr><tr><td>1/4 pot</td><td>17%</td></tr><tr><td>1/3 pot</td><td>20%</td></tr><tr><td>1/2 pot</td><td>25%</td></tr><tr><td>2/3 pot</td><td>29%</td></tr><tr><td>3/4 pot</td><td>30%</td></tr><tr><td>full pot</td><td>33%</td></tr><tr><td>2x pot</td><td>40%</td></tr></table>
<h3>Expected value (EV)</h3>
<p><b>EV is the average result if you could take the same decision a million times.</b> For a call:</p>
<p class="formula">EV = equity x (pot + your call) - (1 - equity) x your call = equity x (pot + call) - call</p>
<p>Example: pot 100 after their bet, you call 50, you have 40% equity: EV = 0.40 x 150 - 50 = +10. You win on average 10 chips each time, even though you lose 60% of them. <b>Good decisions are those with positive EV, not those that win this time.</b></p>
<h3>How to get your equity</h3>
<p>Count outs (the outs lesson), or think about what range of hands the opponent has and how you do against it (the ranges lesson). In real games you estimate. In this app the coach computes it for you, and you can check it in the equity calculator under <b>Tools</b>.</p>
<h3>Practice</h3>
<div data-drill="potodds"></div>
<div data-drill="ev"></div>
<h3>Play it: spots with computed answers</h3>
<div data-spot="flushdraw"></div>
<div data-spot="airball"></div>
<div data-drill="callfold"></div>` },

    { id: 'implied', title: '4. Implied odds and stack depth', time: '15 min', goal: 'Know when the price is worse or better than it looks.', html:
`<h3>Pot odds only count the present</h3>
<p>Pot odds ignore what happens on later streets. <b>Implied odds</b> are the extra money you expect to win <i>after</i> you hit your hand. Hitting a hidden hand (a set, a flush against a top pair) often wins a big bet. A hand like that gets a better price than the pot odds say.</p>
<ul><li><b>Good implied odds:</b> hidden hands (small pairs hitting a set, suited connectors hitting a flush), deep stacks, opponents who pay off.</li><li><b>Bad implied odds:</b> obvious draws, short stacks, tight opponents who fold when you hit.</li></ul>
<h3>Reverse implied odds</h3>
<p>The reverse: you hit a hand that is <i>second best</i> and lose a lot. Examples: the low end of a straight, a weak ace against a strong ace, the lower flush. When your "good" hand is often beaten, reduce your estimate.</p>
<h3>Stack-to-pot ratio (SPR)</h3>
<p>SPR = effective stack / pot at the start of a street. It tells you how committed you are:</p>
<ul><li><b>SPR under 3:</b> one pair is usually worth stacking off. Little room to bluff.</li><li><b>SPR 3 to 8:</b> top pair is strong but not always enough; draws gain value.</li><li><b>SPR above 10:</b> you need strong hands (sets, straights) to put the stack in. Deep play is about implied odds.</li></ul>
<p>The coach shows the SPR in the numbers panel after the flop.</p>
<h3>Practice</h3>
<div data-spot="gutshot"></div>
<h3>Set mining: a rule of thumb</h3><p>A pocket pair flops a set (or better) about 1 time in 8.5 (11.8%). To call a raise just to hit a set, you need to win much more than 7.5 times the call when you hit, because you will not always get paid and sometimes the set loses. A common rule is that the effective stacks (the smaller of yours and theirs) should be at least <b>15 to 20 times</b> the call, more against tight players who will not pay you off.</p>
<div data-spot="setmining"></div>` },

    { id: 'preflop', title: '5. Starting hands and position', time: '20 min', goal: 'Choose which hands to play from each seat.', html:
`<h3>Most hands should be folded</h3>
<p>Of the 1326 possible starting hands (169 types), winning players at 6-max tables voluntarily put money in with roughly 20 to 27% of hands over all seats (their VPIP; fewer at full tables). The rest lose money on average. The easiest improvement for a new player is playing <b>fewer hands</b> and playing them <b>aggressively</b>.</p>
<h3>Why position changes everything</h3>
<p>Acting last gives information: you see what everyone else does before you decide. Because of that, the same hand is worth more on the button than under the gun. How many hands to open in this app's charts (rake-adjusted, close to published solver charts for online games): UTG about 16%, HJ 20%, CO 26%, BTN 45%, SB 41% (of all hands). Rake-free solver charts open a little wider, for example UTG about 17 to 18%.</p>
<h3>Raise or fold</h3>
<p>If nobody has entered the pot, the standard play is to <b>raise or fold</b> (about 2 to 2.5 big blinds online; live games often open to 3 to 5 big blinds). Limping (just calling the big blind) gives the blinds a cheap look and gives you no chance to win the pot immediately. The one exception is the small blind: solvers do limp (complete) a lot there, because it is already half in and only the big blind is left. This app keeps the simpler raise-or-fold plan from the small blind.</p>
<h3>Facing a raise: 3-bet, call, fold</h3>
<p>Against a raise from early position, the raiser has a strong range, so you need a strong hand. Against a button raise, a wider range, so you can continue with more. A re-raise (a "3-bet") with strong hands and a few suited bluffs (like A5s) builds the pot when you are ahead.</p>
<h3>The recommended charts</h3>
<p>These are simplified charts based on common strategy for 100 big blind games, not exact solver output. Explore them:</p>
<div data-calc="chartviewer"></div>
<h3>Practice</h3>
<div data-drill="preflop"></div>
<div data-drill="vsraise"></div>` },

    { id: 'ranges', title: '6. Ranges, combinations and Bayes', time: '25 min', goal: 'Think in ranges of hands, and update them like a Bayesian.', html:
`<h3>You never know their hand: you know a range</h3>
<p>Beginners ask "what does he have?" Good players ask "<b>what hands could he have, and how likely is each one?</b>" That set of hands is a <b>range</b>. Every action narrows it down.</p>
<h3>Counting combinations</h3>
<p>Not all hands are equally likely, because there are different numbers of ways to hold them:</p>
<ul><li>A pocket pair (AA): <b>6</b> combos.</li><li>A suited hand (AKs): <b>4</b> combos.</li><li>An offsuit hand (AKo): <b>12</b> combos.</li></ul>
<p>So you are three times more likely to be dealt AKo than AKs, and twice as likely to be dealt AKo as AA. Cards you hold or see on the board are <b>removed</b>: if you hold an ace, only 3 aces remain, so AA has 3 combos and AK has 12 instead of 16. This is "card removal" or blockers.</p>
<h3>Bayesian updating, concretely</h3>
<p>Start with a <b>prior</b>: the range before the action. Each action has a <b>likelihood</b>: how often each hand type would take it. Multiply and normalise:</p>
<p class="formula">posterior = prior x likelihood / sum over all hand types</p>
<p>Example: you think 20% of hands in his range are strong. Strong hands bet this size 80% of the time, weak ones 25%. After a bet: strong = 0.20 x 0.80 = 0.16, weak = 0.80 x 0.25 = 0.20. P(strong | bet) = 0.16 / 0.36 = <b>44%</b>. His bet is evidence, and it moves your estimate from 20% to 44%. A bigger, rarer bet (weak hands bet only 10%) moves it further. This is exactly the maths of the coach's range tracker.</p>
<div data-calc="bayes"></div>
<h3>Why it matters</h3>
<p>An opponent who raises from under the gun and then bets three times has a very narrow, very strong range. A calling-station who calls everything has a wide, weak range. Your decision depends on the <b>entire range</b>, not on one hand.</p>
<h3>Practice</h3>
<div data-drill="combos"></div>
<div data-drill="bayes"></div>
<div data-drill="equityguess"></div>
<div data-spot="topPairBig"></div>` },

    { id: 'betting', title: '7. Betting, bluffing and sizing', time: '20 min', goal: 'Know why to bet, how much, and how often to bluff.', html:
`<h3>Three reasons to bet</h3>
<ol><li><b>For value:</b> worse hands will call.</li><li><b>As a bluff:</b> better hands will fold.</li><li><b>As a semi-bluff:</b> you have a draw: you can win right now or improve later.</li></ol>
<p>If a bet is neither of these (mostly better hands call, worse hands fold), it is usually a mistake. This is the main test the coach applies.</p>
<h3>How much?</h3>
<p>A bigger bet wins more when called, but fewer hands call. Common sizes are one third to full pot. Smaller bets work on dry boards where your range is strong (a "continuation bet" is a bet by the player who raised before the flop). Larger bets work on wet boards with many draws. <b>Against opponents who call too much, bet bigger with value hands.</b></p>
<h3>How often must a bluff work?</h3>
<p class="formula">break-even fold rate = bet / (pot + bet)</p>
<p>Bet half the pot: it must work 33% of the time. Bet the whole pot: 50%. Add your chance to win when called (a semi-bluff) and you need less.</p>
<h3>How often must you call? (minimum defence frequency)</h3>
<p class="formula">MDF = pot / (pot + bet)</p>
<p>If you fold more than this, any bluff shows a profit. Against a half-pot bet you should defend about 67% of the time. In practice, defend less against tight players, more against bluffy ones. MDF is a reference point, not a rule: it assumes the bettor's bluffs have no equity at all. On the flop and turn, and out of position, solvers often defend less than MDF, because your weak hands cannot realise their equity and the bettor's bluffs can still improve. Raises count as defending too.</p>
<h3>A balanced river bet</h3>
<p>A theoretically balanced river bet of size B into pot P contains bluffs in the proportion B / (P + 2B): a pot-sized bet should be 1/3 bluffs, a half-pot bet 1/4. Against real low-stakes players, you simply bluff less than that, because they fold too little (see Reading and exploiting players).</p>
<h3>Practice</h3>
<div data-drill="bluff"></div>
<div data-drill="callfold"></div>` },

    { id: 'types', title: '8. Reading and exploiting players', time: '15 min', goal: 'Recognise the player types and adjust.', html:
`<h3>Two numbers tell you most</h3>
<p><b>VPIP</b> (voluntarily put money in pot): the % of hands a player plays. <b>PFR</b> (preflop raise): the % of hands they raise before the flop. The gap between them tells you how passive they are. A player with VPIP 45 and PFR 4 calls far too often. The Play screen shows these for each opponent after a few hands.</p>
<h3>The types you meet</h3>
<div data-calc="types"></div>
<h3>The basic adjustments</h3>
<ul><li>Against players who <b>call too much</b>: value bet thinly and big, do not bluff.</li><li>Against players who <b>fold too much</b>: bluff more, steal blinds.</li><li>Against <b>very tight</b> players: respect their bets, take their blinds.</li><li>Against <b>maniacs</b>: tighten up, call down with strong hands, let them bluff.</li></ul>
<p>This is the biggest difference between playing "textbook" and playing for profit. The best strategy against a weak player is not balanced: it is the one that punishes what they do wrong.</p>
<h3>Practice</h3>
<div data-drill="readtype"></div>` },

    { id: 'variance', title: '9. Variance, bankroll and tilt', time: '20 min', goal: 'Understand luck, how big swings are, and how much to risk.', html:
`<h3>Even a winning player loses a lot</h3>
<p>Poker results are noisy. An excellent 6-max player might win <b>5 big blinds per 100 hands</b> on average (a solid winner at low and middle stakes is more like 2 to 4), but the standard deviation is about <b>70 to 100 big blinds per 100 hands</b>, depending on style (tight players lower, aggressive players higher); we use <b>90</b> here. Check your own figure in your tracking software. That is 18 times the average win. After 10,000 hands, the typical swing is 90 x sqrt(100) = 900 big blinds up or down, while the expected profit is only 500.</p>
<p>The simulator shows what that looks like:</p>
<div data-calc="variance"></div>
<h3>Bankroll management and risk of ruin</h3>
<p>Your bankroll is the money you can lose without changing your life. The chance of eventually going broke with bankroll B (in big blinds), win rate w and standard deviation s (both per 100 hands) is about:</p>
<p class="formula">risk of ruin ≈ exp(-2 x w x B / s²)</p>
<p>With w = 5, s = 90 and B = 3000 bb (30 buy-ins), the risk is about 2.5%. With 10 buy-ins it is about 30%. At a more realistic 2 to 3 bb/100, the same 30 buy-ins carry about 10 to 25% risk, and you never know your true win rate exactly. This is why 20 buy-ins is a bare minimum for cash games, 30 to 50 is a common target (more if you are unsure of your win rate), and tournaments need 100 or more, often 150 to 300 for large fields, because 15 to 20 buy-in downswings are routine there.</p><p>You also never learn your true win rate quickly. With a standard deviation of 90, after 100,000 hands the 95% range for your win rate is still about plus or minus 5.6 bb/100 (1.96 x 90 / sqrt(1000)). Judge yourself on decision quality, not results.</p>
<h3>Kelly criterion</h3>
<p>If you bet repeatedly with an edge, there is one fraction of your bankroll that maximises long-run growth: f = (b x p - q) / b. Bet more than that and your growth <i>falls</i> and risk jumps. Real edges are uncertain, so use half of Kelly or less.</p>
<h3>Luck vs skill</h3>
<p>When you are all-in before the last cards, your actual result and your expected result differ by luck. The Stats tab plots both: if your "EV-adjusted" line is much better than the real one, you were unlucky, not bad.</p>
<h3>Tilt</h3>
<p>Tilt is emotional play after a bad beat or a big loss: playing too many hands, calling to "get it back", bigger bets. It is a decision-quality problem, not a card problem. Rules that work (Jared Tendler and Barry Carter, <i>The Mental Game of Poker</i>): learn your early warning signs, quit when you notice them rather than at a fixed number, take a break after a big loss, and review the hands that tilted you later, when calm, to fix the cause. A pre-set stop-loss is a useful backstop, because one session is far too small a sample to "get even" in. The bots in this app also tilt after losing big pots.</p>
<h3>Practice</h3>
<div data-drill="kelly"></div>` },

    { id: 'quant', title: '10. The quant bridge', time: '15 min', goal: 'Map each poker skill onto how quantitative traders think.', html:
`<h3>Why poker trains the quant mindset</h3>
<p>Poker is decision-making under uncertainty with incomplete information, many repetitions, and noisy feedback. That is the setting of trading, research and risk. The transferable ideas:</p>
<table class="t"><tr><th>Poker idea</th><th>Quant version</th></tr>
<tr><td>Expected value of a call</td><td>Expected value of a trade: evaluate the bet, not the outcome</td></tr>
<tr><td>Pot odds vs equity</td><td>Payoff vs probability: take bets where the payoff is bigger than the odds imply</td></tr>
<tr><td>Ranges and Bayes</td><td>Posterior beliefs updated from noisy evidence (a price move, a headline)</td></tr>
<tr><td>Variance and sample size</td><td>Signal vs noise: how many observations before you believe a Sharpe ratio</td></tr>
<tr><td>Bankroll and Kelly</td><td>Position sizing and risk of ruin</td></tr>
<tr><td>Opponent selection and tilt</td><td>Market selection and emotional discipline</td></tr>
<tr><td>Exploitative vs balanced play</td><td>Alpha from counterparties' mistakes vs robust strategies</td></tr>
<tr><td>Adverse selection</td><td>"Winner's curse": being called means you may be behind</td></tr></table>
<h3>Resulting: confusing outcome with decision</h3>
<p>The most common error: judging a decision by how it turned out. Folding a hand that would have won is not a mistake if the odds were bad. Calling with 10% equity and winning is not a good decision. In this app the coach grades the <b>decision</b> (based on the information you had), not the result.</p>
<h3>How much data do you need?</h3>
<p>The standard error of a win rate over n hands is s / sqrt(n/100). With s = 90, to be 95% sure a 5 bb/100 win rate is real (±1.96 standard errors), you need about 124,000 hands. The calculator:</p>
<div data-calc="samplesize"></div>
<p>The same arithmetic tells you how long a backtest or a trading record must be before it means anything. A few lucky weeks is not an edge.</p>
<h3>Adverse selection</h3>
<p>When an opponent calls your raise, they have selected themselves: the hands that call are usually not random. In markets, the party who accepts your quote is often better informed. Always ask: <i>"given that they took this action, what do I now believe?"</i>. That is Bayes again.</p>
<h3>What to practice next</h3>
<ul><li>Play the table with the coach on "warn before mistakes", then review the leak list in Stats.</li><li>Write down the pot odds before each call for a session.</li><li>After each session, compare your result against your EV-adjusted line.</li></ul>
<h3>Practice</h3>
<div data-drill="bayes,kelly,potodds"></div>` }
  ];

  // ---- calculators embedded inside lessons ----
  var CALC = {};
  CALC.outstable = function () {
    var rows = [['Gutshot', 4], ['Two overcards', 6], ['Open-ended straight draw', 8], ['Flush draw', 9], ['Flush draw + gutshot', 12], ['Flush draw + open-ended', 15]];
    var t = h('table', { class: 't' }, h('tr', null, h('th', null, 'Draw'), h('th', null, 'Outs'), h('th', null, 'Next card'), h('th', null, 'By the river'), h('th', null, 'Rule of 4')));
    rows.forEach(function (r) {
      t.appendChild(h('tr', null, h('td', null, r[0]), h('td', null, r[1]), h('td', null, (PL.hitChance(r[1], 1, 47) * 100).toFixed(1) + '%'), h('td', null, (PL.hitChance(r[1], 2, 47) * 100).toFixed(1) + '%'), h('td', null, r[1] * 4 + '%')));
    });
    return t;
  };
  CALC.bayes = function () {
    var box = h('div', { class: 'calc' }), prior = 20, ls = 80, lw = 25;
    var out = h('div', { class: 'big' });
    function slider(label, get, set, min, max) {
      var val = h('b', null, get() + '%'), inp = h('input', { type: 'range', min: min, max: max, value: get(), oninput: function () { set(+inp.value); val.textContent = inp.value + '%'; upd(); } });
      return h('label', { class: 'sl' }, h('span', null, label), inp, val);
    }
    function upd() { var p = prior * ls / (prior * ls + (100 - prior) * lw); out.textContent = 'Chance they are strong after the bet: ' + (p * 100).toFixed(1) + '%'; }
    box.appendChild(h('b', null, 'Try Bayes\' rule yourself'));
    box.appendChild(slider('Strong hands in range before the bet', function () { return prior; }, function (v) { prior = v; }, 1, 90));
    box.appendChild(slider('Strong hands that make this bet', function () { return ls; }, function (v) { ls = v; }, 1, 100));
    box.appendChild(slider('Weak hands that make this bet', function () { return lw; }, function (v) { lw = v; }, 1, 100));
    box.appendChild(out); upd();
    return box;
  };
  CALC.chartviewer = function () { return PL.tools.chartViewer(); };
  CALC.variance = function () { return PL.tools.varianceSim(true); };
  CALC.samplesize = function () { return PL.tools.sampleSize(); };
  CALC.types = function () {
    var t = h('table', { class: 't types' }, h('tr', null, h('th', null, 'Type'), h('th', null, 'How they play'), h('th', null, 'What to do')));
    ['TAG', 'LAG', 'NIT', 'STATION', 'MANIAC', 'REC'].forEach(function (k) { var p = PL.PROFILES[k]; t.appendChild(h('tr', null, h('td', null, h('b', null, p.label)), h('td', null, p.desc), h('td', null, p.exploit))); });
    return t;
  };

  function renderLesson(L, host, onDone) {
    U.clear(host);
    var all = PL.lessons.list, idx = all.indexOf(L);
    host.appendChild(h('div', { class: 'lkick' }, L.module ? h('span', { class: 'badge' }, L.module) : null, idx >= 0 ? h('span', { class: 'dim' }, 'Lesson ' + (idx + 1) + ' of ' + all.length) : null));
    host.appendChild(h('h2', null, L.title));
    host.appendChild(h('p', { class: 'goal' }, 'Goal: ' + L.goal + '  ·  about ' + L.time));
    var body = h('div', { class: 'lbody', html: L.html });
    host.appendChild(body);
    Array.prototype.forEach.call(body.querySelectorAll('[data-drill]'), function (n) {
      n.parentNode.replaceChild(PL.drills.widget(n.getAttribute('data-drill').split(',')), n);
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-spot]'), function (n) {
      n.parentNode.replaceChild(PL.drills.spot(n.getAttribute('data-spot')), n);
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-calc]'), function (n) {
      n.parentNode.replaceChild(CALC[n.getAttribute('data-calc')](), n);
    });
    var done = !!U.store.lessons[L.id];
    var btn = h('button', { class: done ? '' : 'pri', onclick: function () { U.store.lessons[L.id] = !U.store.lessons[L.id]; U.save(); if (U.store.lessons[L.id] && PL.fx) PL.fx.burst(btn); onDone(); } }, done ? 'Completed (click to undo)' : 'Mark lesson complete');
    host.appendChild(h('div', { class: 'lfoot' }, btn, h('button', { onclick: function () { PL.app.go('play'); } }, 'Practice at the table')));
  }

  PL.lessons = { list: LESSONS, render: renderLesson, CALC: CALC };
})(window);
