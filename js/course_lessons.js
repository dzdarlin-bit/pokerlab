/* PokerLab - the extra course lessons. Every number here was computed with this app's engine
   (tests/course_numbers.js, tests/course_examples.js) or follows from a formula shown in the text. */
(function (root) {
  'use strict';
  var PL = root.PL;

  PL.courseLessons = [
    { id: 'terms', title: 'Rules, betting and etiquette', time: '15 min', goal: 'Know the betting rules and table manners so nothing at a real table surprises you.', html: `
<p>No-limit hold'em has only a few rules, but the details matter at a real table: a wrong action you say out loud can be binding.</p>
<h3>Betting rules</h3>
<ul>
<li><b>Acting in turn.</b> Act only when it is your turn. Acting early can be held against you, and it gives information away.</li>
<li><b>Words are binding.</b> If you say "call" or "raise" in turn, you must do it. Saying "raise" and then putting in chips one at a time is fine; putting chips in bit by bit without saying anything is a <i>string bet</i> and counts only as the first motion.</li>
<li><b>Minimum raise.</b> A raise must be at least as big as the largest bet or raise already made in that betting round. If the blind is 10 and someone raises to 30 (a raise of 20), the next raise must be to at least 50.</li>
<li><b>One-chip rule.</b> If you face a bet and put a single bigger chip in without saying anything, it is only a call. Say "raise" first if you mean it.</li>
<li><b>All-in for less.</b> In most card rooms (the TDA rules), an all-in that is smaller than a full raise does not reopen the betting for players who have already acted. They can only call or fold. Some rooms instead count an all-in of at least half a raise as a full raise, so ask the floor if unsure.</li>
<li><b>Side pots.</b> A player who is all-in can only win as much from each opponent as they put in. Extra chips from the other players go into a side pot that only they can win.</li>
</ul>
<h3>Showdown</h3>
<ul>
<li>If there was a bet on the river, the last player who bet or raised shows first. If everyone checked, the first player to the left of the button shows first.</li>
<li>"Cards speak": the best hand wins even if the player names it wrongly, but you must show <b>both</b> cards to win the pot. Never throw away a hand you think might win until the pot is pushed to you.</li>
<li>You can muck (fold without showing) when you lose. Asking to see a mucked hand is allowed in many rooms but considered rude.</li>
</ul>
<h3>Live terms you will hear</h3>
<table class="t"><tr><th>Term</th><th>Meaning</th></tr>
<tr><td>Straddle</td><td>An optional extra blind (usually twice the big blind) posted by the player after the big blind. It doubles the stakes for that hand, and the straddler acts last before the flop.</td></tr>
<tr><td>Rake</td><td>The fee the house takes from each pot (or a time charge per half hour). It is a cost you must beat.</td></tr>
<tr><td>Effective stack</td><td>The smaller of two stacks: the most either player can win or lose from the other.</td></tr>
<tr><td>Limp</td><td>Just calling the big blind before the flop, instead of raising.</td></tr>
<tr><td>Open</td><td>The first raise before the flop.</td></tr>
<tr><td>3-bet / 4-bet</td><td>The re-raise / the re-re-raise. (The big blind counts as the first bet, so the open is the 2nd bet.)</td></tr>
<tr><td>Cold call</td><td>Calling a raise when you have no money in the pot yet.</td></tr>
<tr><td>Check-raise</td><td>Checking, then raising after an opponent bets.</td></tr>
<tr><td>In position (IP)</td><td>Acting after your opponent on each street. Out of position (OOP) means acting first.</td></tr>
</table>
<h3>Etiquette</h3>
<ul><li>Keep your cards on the table and protect them with a chip. Do not show them to others during the hand.</li>
<li>Do not talk about a hand you have folded while it is still being played.</li>
<li>Do not slow-roll (wait a long time before showing a winning hand at showdown).</li>
<li>Keep your big chips visible so others can see your stack.</li></ul>
<div class="note">Rules differ a little between card rooms. When unsure, ask the dealer before you act: that is always allowed.</div>` },

    { id: 'combinatorics', title: 'Counting hands and cards', time: '20 min', goal: 'Know how often each starting hand and each kind of flop comes, and how to count combinations.', html: `
<p>Every probability in poker is counting: how many ways can the thing happen, out of how many ways things can go. Learn a few counts and the rest follow.</p>
<h3>Starting hands</h3>
<p>There are 52 x 51 / 2 = <b>1,326</b> two-card hands. Many are the same for strategy (A&spades;K&spades; plays like A&hearts;K&hearts;), so they group into <b>169</b> types:</p>
<table class="t"><tr><th>Type</th><th>Types</th><th>Combos each</th><th>Total combos</th><th>Chance per deal</th></tr>
<tr><td>Pocket pairs</td><td>13</td><td>6</td><td>78</td><td>5.9% (1 in 17)</td></tr>
<tr><td>Suited hands</td><td>78</td><td>4</td><td>312</td><td>23.5% (4 in 17)</td></tr>
<tr><td>Offsuit hands</td><td>78</td><td>12</td><td>936</td><td>70.6%</td></tr></table>
<p>So you get pocket aces 6 times in 1,326 deals = <b>1 in 221</b> (0.45%), and ace-king (any suits) 16 / 1,326 = <b>1 in 83</b>.</p>
<h3>The counting rule</h3>
<div class="formula">Ways to choose k cards from n = n! / (k! (n-k)!)  · written C(n,k)</div>
<p>Pair: choose 2 of the 4 suits = C(4,2) = 6. Unpaired hand: 4 x 4 = 16 (4 suited + 12 offsuit). If a card of that rank is already seen (in your hand or on the board), fewer remain: with one ace gone, AA has C(3,2) = 3 combos and AK has 3 x 4 = 12.</p>
<h3>What the flop gives you</h3>
<p>These are exact, counted over all 19,600 possible flops (computed with this app's engine):</p>
<div data-calc="flopodds"></div>
<p>Two lessons hide in this table. First, a pocket pair makes a set only about 1 time in 8.5, which is why calling raises "to hit a set" needs deep stacks (lesson on implied odds). Second, an unpaired hand misses the flop about two times in three, so whoever bets first often wins the pot.</p>
<h3>What flops look like</h3>
<table class="t"><tr><th>Flop type</th><th>How often</th></tr>
<tr><td>Rainbow (three different suits)</td><td>39.8%</td></tr><tr><td>Two-tone (two of one suit)</td><td>55.1%</td></tr><tr><td>Monotone (all one suit)</td><td>5.2%</td></tr>
<tr><td>Paired (like K-K-7)</td><td>16.9%</td></tr><tr><td>Trips (like 7-7-7)</td><td>0.24%</td></tr></table>
<h3>Practice</h3>
<div data-drill="flopprob,boardcombos,combos"></div>` },

    { id: 'matchups', title: 'Preflop matchups', time: '15 min', goal: 'Know roughly how hands do against each other when all the money goes in before the flop.', html: `
<p>When two hands are all-in before the flop, the result is pure probability. You should know the main shapes by heart, because they tell you whether calling an all-in is good.</p>
<div data-calc="matchups"></div>
<h3>The patterns to remember</h3>
<table class="t"><tr><th>Shape</th><th>Example</th><th>Rough split</th></tr>
<tr><td>Pair vs smaller pair</td><td>AA vs KK</td><td>81 / 19</td></tr>
<tr><td>Pair vs two lower cards</td><td>JJ vs T9s, AA vs JTs</td><td>82 / 18, 78 / 22</td></tr>
<tr><td>Pair vs one higher, one lower card</td><td>KK vs AQ</td><td>72 / 28</td></tr><tr><td>Pair vs a hand holding one of its cards</td><td>KK vs AK</td><td>70 / 30</td></tr>
<tr><td>Pair vs two higher cards ("coin flip")</td><td>QQ vs AK, 22 vs AK</td><td>57 / 43, 53 / 47</td></tr>
<tr><td>Two high cards vs two lower cards</td><td>AK vs QJ</td><td>64 / 36</td></tr>
<tr><td>Dominated (share a card, worse kicker)</td><td>AK vs AQ</td><td>74 / 26</td></tr></table>
<p>Some surprises: 22 is only a small favourite against AK (53%), and T9s is a slight favourite against 22 (54%) because it has many ways to make straights and flushes. Being suited adds only about 2 to 3 points of equity: AKs against QJo wins 67% compared with 64% for AKo.</p>
<h3>Against random hands, and against several players</h3>
<table class="t"><tr><th>Hand</th><th>vs 1 random hand</th></tr><tr><td>AA</td><td>85%</td></tr><tr><td>AKs</td><td>67%</td></tr><tr><td>KQo</td><td>62%</td></tr><tr><td>JTs</td><td>57%</td></tr><tr><td>22</td><td>50%</td></tr><tr><td>72o (the worst hand)</td><td>35%</td></tr></table>
<p>Aces drop fast against more players: about 85% against one random hand, 73% against two, 64% against three, 56% against four and 49% against five. That is why you raise strong hands before the flop: to play them against fewer opponents.</p>
<p>A cooler to expect: holding KK at a 6-player table, someone holds AA about <b>2.5%</b> of the time. Folding KK before the flop is almost never right at 100 big blinds.</p>
<h3>Practice</h3>
<div data-drill="equityguess"></div>` },

    { id: 'foldequity', title: 'Fold equity and semi-bluffs', time: '20 min', goal: 'Value the chance that your opponent folds, and know why hands with draws make the best bluffs.', html: `
<p>When you call, you can only win by having the best hand. When you <b>bet or raise</b>, you can also win when your opponent folds. That extra way to win is called <b>fold equity</b>.</p>
<h3>The semi-bluff formula</h3>
<p>A semi-bluff is a bet with a hand that is probably behind now but can improve, such as a flush draw. It wins two ways: they fold now, or they call and you hit. If the pot is P, you bet B, they fold with chance FE, and you win with chance e when called:</p>
<div class="formula">EV(bet) = FE x P + (1 - FE) x (e x (P + 2B) - B)</div>
<p><b>Worked example.</b> Pot 100, you bet 75. As a pure bluff (e = 0) you need them to fold 75 / 175 = <b>43%</b> of the time. With a draw that wins 20% when called, you lose only 75 - 0.20 x 250 = 25 chips when called, so you need folds just 25 / (100 + 25) = <b>20%</b> of the time. The draw cuts the fold rate you need in half.</p>
<div data-calc="semibluff"></div>
<p>(This simple version ignores later betting. In real hands you can also win more on later streets when you hit, and you may fold to a raise, so treat it as a first guess.)</p>
<h3>Why draws are the best bluffs</h3>
<ul><li>A hand with no chance (like 6-high) wins only from folds.</li><li>A draw wins from folds <i>and</i> from hitting, so it can bet in more spots.</li><li>When a draw misses on the river it can still bluff, but it has lost its second way to win.</li></ul>
<h3>Equity realisation</h3>
<p>Your equity is your share of the pot <i>if all the cards are dealt and nobody bets again</i>. Real hands do not get there for free: you sometimes fold the best hand to a bet, or fail to get paid when you hit. The share of your equity you actually win is called <b>equity realisation</b>.</p>
<ul><li><b>Position helps:</b> acting last, you see what your opponent does before deciding, so you realise more of your equity.</li>
<li><b>Hands that make strong hands</b> (suited, connected, pairs) realise more than hands that make weak pairs (like K4 offsuit), because when they hit they hit hard and can win big pots.</li>
<li>Out of position, a hand with 40% raw equity may in practice behave more like a hand with much less. That is why the charts are tighter out of position.</li></ul>
<h3>Practice</h3>
<div data-drill="semibluff,bluff"></div>
<div data-spot="comboDraw"></div>` },

    { id: 'facingraises', title: '3-bets, 4-bets and squeezes', time: '25 min', goal: 'Know what to do when someone has raised before you, and how to re-raise well.', html: `
<p>Once someone has raised, the hands that make money shrink a lot. A raiser's range is stronger than a random hand, so you need stronger hands to continue.</p>
<h3>Your three options against an open</h3>
<ul><li><b>Fold</b> most hands. This is normal.</li>
<li><b>Call</b> with hands that play well after the flop and are not strong enough to re-raise for value: mid pairs, suited broadways, suited connectors, mostly when you will be in position.</li>
<li><b>3-bet</b> (re-raise) with your strongest hands for value, and with some hands as bluffs.</li></ul>
<h3>Value 3-bets and bluff 3-bets</h3>
<p>Value 3-bets are hands that are happy to put more money in: QQ+, AK, and more hands against late-position openers. Bluff 3-bets work best with hands that</p>
<ul><li>have <b>blockers</b>: A5s holds an ace, so the opener has fewer AA and AK combos (AA drops from 6 combos to 3);</li>
<li>can still win when called: suited, so they make flushes and straights;</li>
<li>are not good enough to just call (A5s does poorly as a call against a strong range).</li></ul>
<p>A range made of strong hands plus some of these bluffs is called <b>polar</b> (strong or weak, few middling hands). A range that re-raises with the top hands plus the next-best hands (like AQ, KQs, TT) is called <b>linear</b>. Use more linear ranges against players who call a lot, and more polar ones against players who fold to 3-bets often.</p>
<h3>Sizes</h3>
<table class="t"><tr><th>Bet</th><th>Common size</th></tr>
<tr><td>3-bet in position</td><td>about 3 times the open (open 2.5, 3-bet to 7.5)</td></tr>
<tr><td>3-bet out of position</td><td>about 3.5 to 4 times the open; bigger because you will act first after the flop</td></tr>
<tr><td>4-bet</td><td>about 2.2 to 2.5 times the 3-bet (a bit bigger out of position)</td></tr>
<tr><td>Squeeze</td><td>a normal 3-bet plus about one extra open-size for each caller</td></tr></table>
<p class="note">These are typical online sizes. Live games usually use bigger multiples, because live players call more.</p>
<h3>Squeezes</h3>
<p>A <b>squeeze</b> is a 3-bet after someone opens and one or more players call. The callers usually have medium hands (they would have re-raised with their best ones), and the opener must act with the callers still behind, so everyone folds often. Squeeze with your value hands and with good bluff candidates.</p>
<h3>Facing a 3-bet</h3>
<p>After you open and get 3-bet, the price is better than it looks: you already put chips in. Continue with your strongest hands (4-bet), and call with hands that play well, especially in position. Fold the weakest part of your opening range. Solvers fold about 45 to 60% of their opens to a 3-bet, depending on position and size. If you fold much more than that, observant players will re-raise you with any two cards.</p>
<h3>How professionals actually play preflop</h3>
<ul><li><b>Rake pushes you toward 3-bet or fold.</b> Rake-free solver charts flat-call more. With real online rake, flatting from the small blind and cold-calling out of position lose money, so most of those hands become a 3-bet or a fold.</li>
<li><b>Cold-call mainly in position, or from the big blind.</b> Calling is best when you close the action or will act last after the flop.</li>
<li><b>With callers already in, squeeze wider and call tighter.</b> The callers have capped ranges, so a squeeze gets more folds, while a flat invites more players and plays badly multiway.</li></ul>
<h3>Practice</h3>
<div data-drill="vsraise"></div>` },

    { id: 'blinds', title: 'Playing the blinds', time: '15 min', goal: 'Lose as little as possible from the blinds, which are the only seats that lose money for everyone.', html: `
<p>The small and big blinds put money in before seeing cards, and they act first after the flop. Even the best players lose money from these two seats over time. The goal there is to <b>lose less</b>, not to win.</p>
<h3>Why the big blind defends wide</h3>
<p>The big blind already has 1 big blind in. Facing a raise to 2.5 big blinds with the small blind folding, it calls 1.5 to win a pot of 5.5 (2.5 + 2.5 + the 0.5 small blind):</p>
<div class="formula">Required equity = 1.5 / 5.5 = 27.3%</div>
<p>Many hands have that much equity against a button raise. The smaller the raise, the better the price: against a 2x raise you need 1 / 4.5 = 22.2%; against a 3x raise 2 / 6.5 = 30.8%. Your equity is not all realised (you are out of position), so you need more than this, but it explains why big blinds defend far more hands than any other seat.</p>
<h3>Minimum defence from the blinds</h3>
<p>The button risks 2.5 big blinds to win the 1.5 in the blinds. A raise with any two cards breaks even if the blinds fold 2.5 / (2.5 + 1.5) = <b>62.5%</b> of the time. So if the two blinds together continue with less than 37.5% of hands, the button profits by raising every hand. That is only a floor: in solver charts the big blind alone defends roughly 40 to 55% against a button open, helped by its good price, and the button also keeps its equity when called. Strong opponents notice when you fold too much.</p>
<h3>The small blind</h3>
<ul><li>The small blind is the worst seat: out of position against everyone, and the big blind is still to act behind you.</li>
<li>Against a raise, many players use a mostly <b>3-bet or fold</b> strategy from the small blind: calling invites the big blind to squeeze and leaves you out of position in a pot with two players. Calling some hands is fine against weaker opponents.</li>
<li>When everyone folds to you, either raise or (in some modern strategies) complete with some hands. The raise-or-fold approach is simple and solid.</li></ul>
<h3>Practice</h3>
<div data-drill="bbdefend,vsraise"></div>` },

    { id: 'shortstack', title: 'Short stacks and all-in maths', time: '20 min', goal: 'Know how stack size changes everything, and when moving all-in is right.', html: `
<p>Stack depth is how many big blinds the players have. The same hand is played very differently with 15 big blinds than with 100.</p>
<h3>Why short stacks shove</h3>
<p>With a short stack you cannot raise and then fold to a re-raise: you would lose too much of your stack. Moving all-in (a <b>shove</b>) gives you all of your fold equity, and you never get bluffed off your equity later.</p>
<p><b>Worked example</b> (computed with this app's engine). You are in the small blind with 10 big blinds and K8 offsuit. Suppose the big blind is fairly tight and calls your shove with about the top 21% of hands (22+, A2s+, A7o+, K9s+, KTo+, QTs+, QJo).</p>
<ul><li>They fold about 79% of the time: you win their 1 big blind.</li>
<li>They call about 21% of the time: you have about 34% equity in a pot of 20 big blinds.</li>
<li>EV of shoving = 0.79 x 1 + 0.21 x (0.34 x 20 - 10) = about <b>+0.1 big blinds</b>, compared with -0.5 for folding (you lose your small blind).</li></ul>
<p>So shoving is about 0.6 big blinds better than folding. Even 72o is better shoved than folded against this caller (by about 0.3 big blinds), but only because the caller is tight. With 20 big blinds the same K8o shove only breaks even against folding: the risk is twice as big for the same reward.</p>
<h3>The unexploitable answer: Nash push/fold</h3>
<p>Against an opponent who plays perfectly, heads-up push/fold is a solved game. This app computed the equilibrium (small blind shoves or folds, big blind calls or folds, no antes):</p>
<table class="t"><tr><th>Stack</th><th>Small blind shoves</th><th>Big blind calls</th><th>K8o shove vs fold</th><th>72o</th></tr>
<tr><td>10 bb</td><td>58% of hands</td><td>37%</td><td>+0.05 vs -0.50: shove</td><td>fold (shoving loses about 1 bb)</td></tr>
<tr><td>15 bb</td><td>46%</td><td>28%</td><td>-0.42 vs -0.50: barely a shove</td><td>fold</td></tr>
<tr><td>20 bb</td><td>40%</td><td>22%</td><td>-0.60 vs -0.50: fold</td><td>fold</td></tr></table>
<p>Two lessons. The equilibrium big blind calls much wider than most people expect (any ace and most kings at 10 bb), so the 72o shove above only works against tight callers. And shoving ranges shrink fast as stacks grow. Tools like HoldemResources Calculator and ICMIZER give these charts for every seat, with antes and payouts.</p>
<div data-calc="shove"></div>
<h3>Stack depth and hand values</h3>
<table class="t"><tr><th>Depth</th><th>What changes</th></tr>
<tr><td>Under about 10 to 12 bb</td><td>Mostly shove or fold (from 12 to 20 bb, small raises, folds and re-shoves mix with open shoves). High cards (any ace, kings) go up in value. Hands that need implied odds go down: suited connectors, and calling with small pairs to hit a set. Small pairs are still good hands to shove.</td></tr>
<tr><td>15 to 40 bb</td><td>Raise smaller. At about 15 to 25 bb, re-raise all-in (a re-shove) instead of making small 3-bets; deeper than that, use normal 3-bets and shove mainly with hands that cannot call a 4-bet. Hands that need implied odds lose value.</td></tr>
<tr><td>100 bb</td><td>The standard depth this app teaches.</td></tr>
<tr><td>200 bb and more</td><td>Implied odds grow; suited connectors and small pairs improve; one pair is worth less in big pots.</td></tr></table>
<div class="note">The charts in this app assume 100 big blinds. In tournaments you will often be shorter: see the tournament lesson.</div>
<h3>Practice</h3>
<div data-drill="spr,ev"></div>` },

    { id: 'texture', title: 'Board texture and range advantage', time: '20 min', goal: 'Read a flop like a strong player: who does it help, and how much can hands change on later cards?', html: `
<p>A flop is never good or bad on its own. It is good or bad <b>for each player's range</b>. The first question on every flop is: whose range does this board help more?</p>
<h3>Dry and wet boards</h3>
<table class="t"><tr><th>Texture</th><th>Example</th><th>What it means</th></tr>
<tr><td>Dry</td><td>K&spades; 7&hearts; 2&diams;</td><td>Few draws. The best hand now usually stays best. Small bets work.</td></tr>
<tr><td>Wet</td><td>J&hearts; T&hearts; 8&clubs;</td><td>Many straight and flush draws. The best hand can change on almost any card. Bet bigger to charge draws, or check more.</td></tr>
<tr><td>Paired</td><td>9&spades; 9&diams; 4&clubs;</td><td>Few hands hit it. Ranges stay close to how they were before the flop.</td></tr>
<tr><td>Monotone</td><td>Q&hearts; 8&hearts; 3&hearts;</td><td>Anyone with one heart has a draw; made flushes are possible. Hands without a heart shrink in value.</td></tr></table>
<h3>Range advantage and nut advantage</h3>
<ul><li><b>Range advantage:</b> your range has more equity overall. A raiser from early position has more big cards and big pairs, so A-K-x and K-Q-x boards favour them.</li>
<li><b>Nut advantage:</b> your range has more of the <i>very best</i> hands. A big blind who called a raise holds many low connected and suited hands, so a board like 7-6-5 gives them more straights and two pairs, even if the raiser has more overpairs.</li></ul>
<p>The player with the range advantage can bet often. The player with the nut advantage can bet big. When you have neither, check more.</p>
<h3>An example in numbers</h3>
<p>An early-position raise range of 77+, ATs+, KQs, AJo+ has 104 combos. On a K&spades; 7&hearts; 2&diams; flop, 93 of those combos are still possible. Only 27 of them (29%) are top pair or better: 6 sets (KK, 77), 6 overpairs (AA), 15 top pair with a good kicker (AK, KQs). The other 66 combos are underpairs (QQ to 88) or ace-high. Even a "great board" for the raiser misses most of their range. That is why betting small and often works here: the caller has even fewer strong hands.</p>
<h3>Dynamic and static boards</h3>
<p>A <b>static</b> board (A-A-4, K-7-2) changes little on the turn. A <b>dynamic</b> board (9-8-6 with two hearts) changes a lot. On dynamic boards, the person ahead now should bet to deny equity, and both players must think about which turn cards help whom.</p>
<h3>Practice</h3>
<div data-drill="boardcombos,outs"></div>` },

    { id: 'cbet', title: 'The continuation bet', time: '20 min', goal: 'Decide when to keep betting after raising before the flop, and how much.', html: `
<p>A <b>continuation bet</b> (c-bet) is a flop bet by the player who made the last raise before the flop. It works because the raiser's range is stronger, and because an unpaired hand misses the flop about two times in three.</p>
<h3>When to bet often, and small</h3>
<ul><li>You have the range advantage: high, dry boards like A-8-3 or K-7-2 when you raised and the other player called.</li>
<li>Being in position and heads-up make it even better, but range advantage is what matters most.</li></ul>
<p>Solver outputs (see the game theory lesson) for these spots often bet almost the whole range (a <b>range bet</b>), including hands with showdown value, with a small size, around a quarter to a third of the pot. A small bet risks little. The caller still has to defend about 75 to 80% of the time, so the bettor does not win mainly through folds: the bet works because the bettor's range is stronger, and it charges the caller's weak hands and draws.</p>
<h3>When to check more, or bet bigger</h3>
<ul><li>Low, connected boards (7-6-5, 8-7-4 two-tone) hit the caller more than the raiser. Check more often, especially when the caller is in position and so has a stronger range than a big blind; when you bet, use a bigger size with strong hands and good draws.</li>
<li>Out of position, check somewhat more. You still c-bet high, dry boards often, mostly small, but bet less on boards that favour the caller.</li>
<li>Check who has more of the very best hands (the <b>nut advantage</b>), not only who has more equity. On some boards the caller has more sets and two pairs even though the raiser's range is stronger overall; there, bet smaller or less often.</li>
<li>Against two or more opponents, someone has often hit. Bet much less often (see the multiway lesson).</li>
<li>Against players who never fold, stop bluffing and bet your value hands bigger.</li></ul>
<h3>Choosing hands to c-bet</h3>
<table class="t"><tr><th>Hand type</th><th>Usually</th></tr>
<tr><td>Strong (top pair good kicker or better)</td><td>Bet for value.</td></tr>
<tr><td>Draws and backdoor draws</td><td>Bet as semi-bluffs: they can improve when called.</td></tr>
<tr><td>Medium (second pair, weak top pair)</td><td>Often check: they win at showdown but do not want a big pot.</td></tr>
<tr><td>Hopeless (no pair, no draw)</td><td>Bet some on boards that favour you, check-fold the rest.</td></tr></table>
<h3>Practice</h3>
<div data-drill="bluff,callfold"></div>
<div data-spot="gutshot"></div>` },

    { id: 'sizing', title: 'Advanced bet sizing', time: '20 min', goal: 'Choose bet sizes on purpose: geometric sizing, overbets, small bets and blocking bets.', html: `
<p>Your bet size changes two things: the price you offer your opponent, and how much you win when called. Every size should have a reason.</p>
<h3>The two families of ranges</h3>
<ul><li><b>Polar ranges</b> (very strong hands and bluffs) want <b>big</b> bets. The strong hands want the pot as big as possible, and the bluffs need folds, which big bets get.</li>
<li><b>Merged ranges</b> (many medium-strong hands) want <b>small</b> bets. You get called by worse hands, and you lose little when beaten.</li></ul>
<h3>Geometric sizing</h3>
<p>If you want to be all-in by the river with a strong hand, bet the <b>same fraction of the pot</b> on each street, sized so the last bet puts you all-in. With pot P, stack S and n bets to go:</p>
<div class="formula">Bet as a fraction of pot = ((1 + 2S/P)^(1/n) - 1) / 2</div>
<p>Example: pot 20, stacks 90, three streets: ((1 + 9)^(1/3) - 1) / 2 = <b>58% of the pot</b> each street. The bets are 11.5, then 24.9, then 53.6, which adds up to exactly 90. Starting smaller means a huge river bet; starting bigger means you are all-in early and give up later bets.</p>
<div data-calc="geo"></div>
<h3>Overbets</h3>
<p>An <b>overbet</b> is a bet larger than the pot. Use it when you have a big nut advantage: the turn or river card makes strong hands that are in your range but not your opponent's. Against an overbet the caller needs a lot of equity: a 1.5x pot bet needs 1.5 / (1 + 3) = 37.5%, and the bettor may bluff more (a 1.5x pot bet is balanced with 1.5 / 4 = 37.5% bluffs).</p>
<h3>Small bets and blocking bets</h3>
<p>A small bet (around a quarter to a third of the pot) is good on dry boards with a range advantage, and to get thin value from weaker hands. A <b>blocking bet</b> is a small bet out of position on the river with a medium hand, hoping to see a showdown for less than the bet your opponent would make. It is mainly an exploit against players who bet big when checked to. Solvers do use small river bets out of position, but with a mix of thin value hands and some bluffs, not only medium hands.</p>
<h3>Sizing tells you something</h3>
<p>In practice, many players bet big with strong hands and small with weak ones. Note how each opponent sizes their bets, and compare it with what they show down. This is real-world information, which a pure theory approach ignores.</p>
<h3>Practice</h3>
<div data-drill="geo,bluff"></div>` },

    { id: 'defending', title: 'Facing bets: call, raise or fold', time: '20 min', goal: 'Know your options when someone bets into you, including check-raises and floats.', html: `
<p>Most of your hard decisions come from facing bets. Start every time with the same three questions:</p>
<ol><li>What is the <b>price</b>? (pot odds: call / (pot after the call))</li>
<li>What is my <b>equity</b> against the hands that would bet like this?</li>
<li>Which option, fold, call or raise, has the <b>highest EV</b>?</li></ol>
<h3>When to call</h3>
<p>Call when your hand has enough equity for the price but raising would not do better: medium-strength made hands (they beat bluffs but fear raises), and draws that have the right price or implied odds.</p>
<h3>When to raise</h3>
<ul><li><b>For value:</b> your hand is strong enough that worse hands will call a raise.</li>
<li><b>As a semi-bluff:</b> a good draw that can make better hands fold now and can still win if called.</li>
<li><b>For protection:</b> rarely right on its own. Raising a medium hand often folds out only worse hands and gets called by better ones.</li></ul>
<h3>The check-raise</h3>
<p>Out of position, a check-raise is how you build a big pot with strong hands and how you punish frequent c-bets. Check-raise your best hands and your best draws; call with medium hands; fold the worst. A common flop check-raise size is about three times the bet.</p>
<h3>Floats and pot control</h3>
<ul><li>A <b>float</b> is calling a bet in position with a weak hand (often with a backdoor draw or overcards), planning to bet when your opponent checks on a later street.</li>
<li><b>Pot control</b> means checking or calling with a medium hand to keep the pot small, instead of betting and facing a raise. Top pair with a weak kicker is often a pot-control hand.</li></ul>
<h3>Do not fold too much</h3>
<p>If you fold more than the minimum defence frequency (MDF = pot / (pot + bet)) against a player who could be bluffing, they can bet any two cards. But against players who rarely bluff, fold more. MDF assumes the bettor's bluffs have no equity; on the flop and turn, and out of position, solvers often defend less than MDF because your weak hands rarely realise their equity. Use MDF as a sanity check, not a target. Defend against the bettor in front of you, not against a theory.</p>
<h3>Practice</h3>
<div data-drill="callfold,potodds"></div>
<div data-spot="overpairWet"></div>` },

    { id: 'turnriver', title: 'Turn and river play', time: '25 min', goal: 'Play the expensive streets well: barrels, river value bets, bluff-catching and blockers.', html: `
<p>Bets grow with the pot, so most of the money is won and lost on the turn and river. Mistakes there cost the most.</p>
<h3>The turn</h3>
<ul><li><b>Barrel</b> (bet again) when the turn card is good for your range (an ace or king after you raised), when you picked up a draw, or when your hand is strong.</li>
<li><b>Slow down</b> when the turn completes draws your opponent is likely to have, or pairs their likely hands.</li>
<li>The turn is the last chance to bet a draw for fold equity before you see the river.</li></ul>
<h3>The river is different</h3>
<p>No more cards come, so draws are gone. Every river bet is either for <b>value</b> (you want worse hands to call) or a <b>bluff</b> (you want better hands to fold). A bet with a medium hand that only gets called by better hands and only folds worse hands is the classic mistake.</p>
<h3>Thin value</h3>
<p>Bet for value if your hand beats more than half the hands that will <b>call</b> (not more than half of all hands they could have). Second pair can be a value bet against a player who calls with any pair, and a check against a tight player.</p>
<h3>Choosing bluffs: blockers</h3>
<p>Good river bluffs are hands with no showdown value that <b>block</b> your opponent's calling hands and <b>do not block</b> their folding hands. On a board where the flush missed, a hand holding the ace of that suit blocks the best flush draws, which would fold anyway, so it can be a worse bluff than one that blocks their top pairs. Think: "which hands do I remove from their range?"</p>
<h3>Bluff-catching</h3>
<p>A bluff-catcher is a hand that beats only bluffs. Whether to call depends only on how often the bettor is bluffing compared with the price. A pot-sized bet needs you to be right 33% of the time. The two spots below have the same hand and board: only the opponent's range differs.</p>
<div data-spot="polarCatch"></div>
<div data-spot="valueWall"></div>
<h3>Practice</h3>
<div data-drill="callfold,bluff"></div>` },

    { id: 'multiway', title: 'Multiway pots', time: '15 min', goal: 'Adjust when three or more players see the flop.', html: `
<p>With more players in the pot, strong hands are more likely to be out there, and bluffs work much less often.</p>
<h3>Bluffs multiply badly</h3>
<p>If each opponent folds 60% of the time (and they decide independently), a bluff against two players works 0.6 x 0.6 = <b>36%</b> of the time, and against three only 22%. Bluff far less often in multiway pots, and mostly with real draws.</p>
<h3>Hands lose value</h3>
<p>On K&spades; 7&hearts; 2&diams;, AK (top pair, top kicker) has about 90% equity against one random hand, 80% against two and 72% against three (computed with this app's engine). Against real calling ranges the drop is larger. One pair is a much weaker hand in a multiway pot.</p>
<h3>What changes</h3>
<ul><li><b>Value bet</b> strong hands; they get paid more often because there are more callers.</li>
<li><b>Draws to the nuts</b> gain value: more players means more money when you hit (better implied odds). Draws to weak hands, such as a low flush, lose value.</li>
<li><b>Defence is shared.</b> The MDF applies to all the defenders together, so each one can fold more often. Do not call with weak hands just because "someone has to".</li>
<li>Your <b>position</b> relative to the bettor matters: players still to act after you can raise or squeeze, so calling with a marginal hand is worse than heads-up.</li></ul>
<p>Solvers in multiway pots check much more than heads-up, bet mostly strong hands and strong draws, and often use smaller sizes. Pure air mostly gives up.</p>
<h3>Practice</h3>
<div data-drill="multiway,outs"></div>` },

    { id: 'handreading', title: 'Hand reading, step by step', time: '25 min', goal: 'Narrow an opponent\'s range street by street, and count the combos that are left.', html: `
<p>Hand reading is not guessing one hand. It is starting from a range and removing hands at each action, then counting what is left.</p>
<h3>The method</h3>
<ol><li><b>Start with the preflop range</b> for their position and action. An early-position raise is tight; a button raise is wide; a big blind call is wide but capped (they would have re-raised their best hands).</li>
<li><b>Apply each action.</b> Which hands bet this flop? Which call? Which would have raised? Remove the hands that would have acted differently.</li>
<li><b>Count combos</b> of each remaining hand type, minding the cards on the board and in your hand.</li>
<li><b>Compare</b> the value hands and the bluffs to the price you are getting.</li></ol>
<h3>Worked example</h3>
<p>A tight player raises from early position. Their range, 77+, ATs+, KQs, AJo+, is 104 combos. The flop is K&spades; 7&hearts; 2&diams;; they bet, you call; the turn is 3&clubs;; they bet big again.</p>
<table class="t"><tr><th>Hand type on K-7-2</th><th>Combos</th><th>Bet twice?</th></tr>
<tr><td>Sets: KK, 77</td><td>3 + 3 = 6</td><td>Yes</td></tr>
<tr><td>Overpair: AA</td><td>6</td><td>Yes</td></tr>
<tr><td>Top pair: AK, KQs</td><td>12 + 3 = 15</td><td>Usually</td></tr>
<tr><td>Underpairs: QQ to 88</td><td>30</td><td>Some QQ, JJ; most check the turn</td></tr>
<tr><td>Ace high: AQ, AJ, ATs</td><td>36</td><td>A few as bluffs</td></tr></table>
<p>If they bet twice with all 27 strong combos, about a third of the underpairs (10) and about a sixth of the ace-highs (6), then 27 of the 43 betting combos (63%) are top pair or better. Even if your hand beats every one of the other 16 combos, you win only 16 / 43 = 37% of the time. That is just enough to call a pot-sized bet (you need 33%), not enough against an overbet of 1.5x the pot (you need 37.5%), and a fold if some of those underpairs beat you. The bluffing frequencies are assumptions: change them and the answer changes, which is why reads on how often a player bluffs matter so much. (Your own cards also remove combos: holding a king, for example, leaves fewer KK, AK and KQ. We ignore that here to keep it simple.)</p>
<h3>Capped and uncapped ranges</h3>
<p>A range is <b>capped</b> when it cannot contain the strongest hands (a player who just called before the flop rarely has AA). A capped range is a good target for big bets and bluffs, because it cannot fight back hard.</p>
<h3>Practice</h3>
<div data-drill="boardcombos,combos,bayes"></div>
<div data-spot="topPairBig"></div>` },

    { id: 'reads', title: 'Stats, tells and timing', time: '20 min', goal: 'Use numbers and behaviour to read opponents, while knowing how noisy both are.', html: `
<p>Online, players use a HUD (heads-up display) that shows stats on each opponent. Live, you track the same things in your head. Either way, you are estimating a player's tendencies from a sample.</p>
<h3>The main stats</h3>
<table class="t"><tr><th>Stat</th><th>Meaning</th><th>What it tells you</th></tr>
<tr><td>VPIP</td><td>% of hands where they put money in voluntarily</td><td>How loose they are</td></tr>
<tr><td>PFR</td><td>% of hands they raise before the flop</td><td>How aggressive before the flop. A big gap between VPIP and PFR means a lot of calling.</td></tr>
<tr><td>3-bet</td><td>% of chances where they re-raise</td><td>Low (under about 3 to 4%; it varies by game) = mostly premium hands</td></tr>
<tr><td>Fold to 3-bet</td><td>% they fold to a re-raise</td><td>High = re-raise them more as a bluff</td></tr>
<tr><td>C-bet</td><td>% they bet the flop after raising</td><td>High = their bets are often weak; float and raise more</td></tr>
<tr><td>Fold to c-bet</td><td>% they fold to a flop bet</td><td>High = bluff them more</td></tr>
<tr><td>WTSD</td><td>% of flops seen that go on to showdown (typical 25 to 30%)</td><td>High with a low W$SD (won money at showdown) = calling station; value bet more, bluff less</td></tr>
<tr><td>AF</td><td>(bets + raises) / calls</td><td>Higher = more aggressive after the flop</td></tr></table>
<h3>How many hands is enough?</h3>
<p>A stat is a sample proportion, so its standard error is about sqrt(p(1-p)/n), where n is the number of <b>chances</b>, not hands. VPIP gets a chance every hand: after 100 hands, a 25% VPIP has a standard error of about 4 points. A 3-bet stat of 7% after 100 chances has a standard error of about 2.6 points, and you only get a chance to 3-bet when someone has opened before you, so 100 chances can take several hundred hands. Trust common stats early and rare ones late.</p>
<h3>Live tells</h3>
<p>Physical tells are real but weaker than most people think. The writer Zachary Elwood, who studies them, stresses that a tell only means something compared with the same player's normal behaviour (their <b>baseline</b>). Patterns often described:</p>
<ul><li>Inexperienced players often act the opposite of their hand: acting strong when weak and weak when strong (Mike Caro's old rule). Good players rarely bother acting, so this is over-applied.</li>
<li>Shaking hands after a bet are often reported to come from adrenaline and to mean strength more often than weakness.</li>
<li>Relaxed, chatty behaviour after betting is reported to be more common with strong hands, and going still and quiet more common with bluffs. Treat all of these as weak hints: they mean little until you know how that player normally behaves.</li>
<li>Looking at chips right after the flop comes can mean interest in betting. This is an old rule of thumb with weak evidence.</li></ul>
<p>With fewer than a few dozen hands on someone, their stats are mostly noise. Assume they play like the typical player at those stakes (the <b>population</b>), and deviate only on strong evidence.</p>
<p>Treat these as Bayesian evidence that shifts a range slightly, never as proof.</p>
<h3>Timing</h3>
<p>Online, how long someone takes is often the best tell available. A very fast call often means a medium hand (an easy call, not strong enough to raise). A long wait and then a big bet or raise is more often strong. These are tendencies that vary a lot by player, so note them per opponent.</p>
<h3>Practice</h3>
<div data-drill="readtype"></div>` },

    { id: 'gto', title: 'Game theory: GTO and exploitation', time: '25 min', goal: 'Understand equilibrium strategy, the indifference principle, and when to deviate from it.', html: `
<p>In 1950 John Nash proved that games like poker have <b>equilibrium</b> strategies: a strategy for each player such that nobody can gain by changing theirs alone. In poker this is called <b>GTO</b> (game theory optimal). In a two-player game without rake, playing an equilibrium strategy guarantees you cannot lose on average (over both positions), whatever the opponent does. With three or more players there is no such guarantee, and solver outputs are approximations for simplified versions of the game.</p>
<h3>The indifference principle</h3>
<p>Equilibrium strategies make the opponent's choices indifferent. A simple river game shows how: the bettor has either the nuts or nothing, and bets B into a pot P.</p>
<ul><li>The bettor bluffs just often enough that the caller's call breaks even: bluffs make up <b>B / (P + 2B)</b> of the bets. For a pot-sized bet, 1 bluff for every 2 value bets.</li>
<li>The caller calls just often enough that a bluff breaks even: they call <b>P / (P + B)</b> of the time (the MDF). For a pot-sized bet, half the time.</li></ul>
<p>Neither player can do better by changing alone. This is why the same fractions keep appearing in the betting lessons. Ideas like this come from Chen and Ankenman's <i>The Mathematics of Poker</i>, which works through such toy games.</p>
<h3>Mixed strategies</h3>
<p>Equilibrium strategies often take different actions with the same hand: bet AQ 60% of the time and check 40%. This is not indecision. Mixing only happens with hands where both actions are worth exactly the same; most hands in a solution take one action every time. The point of equilibrium frequencies is that the opponent cannot profit from them, whatever they do.</p>
<h3>Solvers</h3>
<p>A <b>solver</b> is a program that computes an approximate equilibrium for a simplified spot (fixed ranges, a few bet sizes). Computers have gone far: Cepheus essentially solved heads-up limit hold'em in 2015; Libratus beat top professionals at heads-up no-limit in 2017; Pluribus beat professionals at 6-player no-limit in 2019. Use solver results to learn <b>principles</b> (why one size, which hands bluff), not to memorise thousands of numbers.</p>
<h3>Exploitative play</h3>
<p>Even heads-up, GTO only guarantees not losing; it does not take the most from weak players. <b>Exploitative</b> play deviates on purpose to beat a specific mistake:</p>
<table class="t"><tr><th>Their mistake</th><th>Your exploit</th><th>Risk</th></tr>
<tr><td>Calls too much</td><td>Bluff less, value bet thinner and bigger</td><td>Low</td></tr>
<tr><td>Folds too much</td><td>Bluff more</td><td>They may adjust</td></tr>
<tr><td>Never bluffs on the river</td><td>Fold bluff-catchers to big river bets</td><td>Low</td></tr>
<tr><td>Bluffs too much</td><td>Call more with bluff-catchers; bluff less into them</td><td>Medium</td></tr></table>
<p>Every exploit opens you to a counter-exploit. Against unknown or strong players lean toward equilibrium; against clear, repeated mistakes, exploit them. This is the same trade-off as a market maker deciding how far to skew quotes against an informed or uninformed flow.</p>
<h3>Practice</h3>
<div data-drill="bluff,bayes"></div>` },

    { id: 'tournaments', title: 'Tournaments and ICM', time: '25 min', goal: 'Know why tournament chips are not money, and how that changes decisions.', html: `
<p>In a cash game a chip is worth its face value. In a tournament you are paid by finishing position, so chips have <b>decreasing value</b>: doubling your stack does not double your prize.</p>
<h3>ICM</h3>
<p>The <b>Independent Chip Model</b> (ICM, the Malmuth-Harville method) turns stacks into money. It assumes each player's chance of finishing first equals their share of the chips, then works out the chances for 2nd, 3rd and so on.</p>
<p><b>Example.</b> Three players left with 5,000, 3,000 and 2,000 chips; prizes 50, 30 and 20 (out of 100):</p>
<table class="t"><tr><th>Stack</th><th>Chip share</th><th>ICM prize equity</th></tr>
<tr><td>5,000</td><td>50%</td><td>38.4</td></tr><tr><td>3,000</td><td>30%</td><td>32.8</td></tr><tr><td>2,000</td><td>20%</td><td>28.9</td></tr></table>
<p>The leader holds half the chips but only 38% of the money; the short stack holds 20% of the chips but 29% of the money. Losing chips hurts more than winning the same chips helps.</p>
<div data-calc="icm"></div>
<h3>What ICM changes</h3>
<ul><li><b>Calling all-ins needs more equity</b> than chip maths says, especially near the money (the "bubble") and at final tables. The <b>bubble factor</b> is the prize money you lose when you lose the all-in divided by the prize money you gain when you win it. Above 1 you must call tighter: the equity you need becomes BF x risk / (BF x risk + reward). Typical bubbles are about 1.3 to 2; heads-up for the title it is 1.</li>
<li><b>Covered vs covering.</b> The same all-in costs the covered (shorter) stack more than it earns the covering stack. A medium stack facing a bigger stack near the bubble may need 60% equity or more to call a shove that chip maths says is a 45% call.</li>
<li><b>A stack that covers the others</b> can shove and raise much wider. A covered medium stack that could bust has the most to lose and must call tightest.</li>
<li><b>Short stacks</b> should still shove (blinds rise, and waiting costs chips), but ICM tightens their ranges when other short stacks are close to busting.</li></ul>
<h3>Stack measures</h3>
<p>Tournament players measure stacks in big blinds. Harrington's <b>M</b> ratio = stack / (small blind + big blind + all antes) = how many rounds you can survive without playing. Harrington calls an M below 5 the red zone, where you should only shove or fold; M 5 is about 7.5 big blinds at a table with no antes, so convert M to big blinds for your table. Shoving ranges are widest at about 10 big blinds and below. At 12 to 15 you shove only a subset of hands, and at 20 you mostly raise or re-shove (see the Nash table in the short-stack lesson).</p>
<h3>Other differences</h3>
<ul><li>Antes (now usually one "big blind ante") make the pot bigger before cards are dealt, so you should play more hands and defend the big blind wider.</li>
<li>Variance is much larger than in cash games: most tournaments pay only about the top 10 to 15% of the field, and a large share of the prize money goes to the final table.</li></ul>
<h3>Practice</h3>
<div data-drill="icmq,spr"></div>` },

    { id: 'live', title: 'Live, online and choosing your game', time: '15 min', goal: 'Know how real games differ from this simulator, and how to pick games you can beat.', html: `
<h3>Live and online</h3>
<table class="t"><tr><th></th><th>Live</th><th>Online</th></tr>
<tr><td>Hands per hour</td><td>about 25 to 35</td><td>about 60 to 100 per table at 6-max; many players play several tables</td></tr>
<tr><td>Typical players</td><td>Often looser and more passive at low stakes</td><td>Often tighter and more aggressive, with HUDs</td></tr>
<tr><td>Information</td><td>Physical tells, table talk</td><td>Stats, timing, bet sizes</td></tr>
<tr><td>Rake</td><td>Often about 10% of the pot up to a cap of a few dollars, plus a jackpot or promotion drop</td><td>Often about 3 to 6% of the pot up to a cap</td></tr></table>
<p>Because live hands are slow, a live winning player sees in a month what an online player sees in a few days. Your sample sizes, and your ability to know if you are winning, are much smaller live.</p>
<h3>Rake is a real cost</h3>
<p>Rake is often several big blinds per 100 hands at low stakes, which can be more than a good player's edge. It also changes strategy: since the house takes part of every pot that sees a flop, calling marginal hands preflop is worth less, and raising or folding is worth more. Look up the rake structure before you play.</p>
<h3>Game selection</h3>
<p>Your profit is your edge over the specific players at your table, minus rake. A great player at a table of strong players can lose; a decent player at a table of weak ones wins. Look for tables with many players who see the flop, limp, and call too much. Leaving a tough table is a skill, not a defeat. Traders call the same idea "choosing your counterparties".</p>
<h3>Moving up</h3>
<ul><li>Move up when you have the bankroll for the higher stake (see the variance lesson) and a good sample showing you beat your current one.</li>
<li>Move down without shame after a big downswing. Protecting the bankroll comes first.</li></ul>
<div class="note">Gambling laws and age limits vary by country and state. Check yours before playing for money, and only play with money you can afford to lose.</div>` },

    { id: 'study', title: 'How to study and keep improving', time: '15 min', goal: 'Turn playing into learning with a simple routine.', html: `
<p>Playing alone teaches slowly, because the results are so noisy. Strong players improve by <b>reviewing decisions</b>, not results.</p>
<h3>A weekly routine</h3>
<ol><li><b>Play</b> with the coach in this app, then real games when ready. Mark hands you were unsure about.</li>
<li><b>Review</b> 5 to 10 marked hands. For each: what was their range? What was my equity? What did each option earn? Write the answer before checking with a tool.</li>
<li><b>Study one topic</b> a week (one lesson here), and drill it until the arithmetic is automatic.</li>
<li><b>Track</b> results and EV-adjusted results (the Stats tab). Look at the leak table, and fix one leak at a time.</li></ol>
<h3>A decision journal</h3>
<p>For important decisions, write down your reasoning and your confidence <i>before</i> the result is known. Later, compare. This trains calibration (are your 70% guesses right 70% of the time?) and stops "resulting". Traders and investors use exactly the same tool.</p>
<h3>Tools worth knowing</h3>
<ul><li><b>Equity calculators</b> (like the one in Tools) for checking ranges.</li>
<li><b>Hand-history trackers</b> for online play, to compute your stats and find leaks.</li>
<li><b>Solvers</b>, once you understand the basics, to study specific spots.</li>
<li><b>Books:</b> <i>The Mathematics of Poker</i> (Chen and Ankenman) for theory; <i>Modern Poker Theory</i> (Michael Acevedo) for solver-based strategy; <i>The Mental Game of Poker</i> (Jared Tendler and Barry Carter) for tilt and focus.</li></ul>
<h3>A path through this course</h3>
<table class="t"><tr><th>Stage</th><th>Focus</th><th>Ready to move on when</th></tr>
<tr><td>1</td><td>Rules, outs, pot odds, starting hands</td><td>Drills at 90%+ and you never limp</td></tr>
<tr><td>2</td><td>Ranges, c-bets, board texture, facing bets</td><td>You can name a range for each opponent action</td></tr>
<tr><td>3</td><td>Turn and river, sizing, hand reading</td><td>Your EV line in Stats rises over a few thousand hands</td></tr>
<tr><td>4</td><td>Game theory, exploits, real games</td><td>You can explain why, not just what</td></tr></table>` }
  ];
})(window);
