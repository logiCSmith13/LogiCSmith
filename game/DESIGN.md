# FRACTURA: Castle of the Damned
### Game Design Document · v0.1 (LogiCSmith Games)

> **Status:** The first region, the drowned ruins, is playable in 3D (`index.html`) and teaches comparison models. The other six isles are playable in 2D in the Practice page (`practice.html`). Next steps are in `ROADMAP.md`.

> **One line:** A co-op sandbox puzzle-adventure where *building the world* **is** *drawing the bar model*.
> The heuristics PSLE students forget become gear they equip; the formulas they can't recall become crafting recipes they discover.

---

## 0. The design bet (read this first)

Every "maths game" that fails does the same thing: it takes a quiz, puts a skin on it, and pays the student for speed.
That trains recall under pressure. PSLE students don't lose marks on recall — they lose them at **the modelling step**:
reading a heuristic question, not knowing *which* method applies, and not being able to *draw the picture*.

So the mechanic we make fun must be the mechanic that is failing in the exam:

| Exam skill that fails | Game verb that trains it | Where it's borrowed from |
| --- | --- | --- |
| Drawing a bar model | **Building** with unit blocks that snap into bars | Minecraft building · Zelda TOTK *Ultrahand* |
| Choosing the right heuristic | **Equipping the right gear** for a Rift (Time Shard, Rewind Lens, Echo Scanner…) | Fortnite loadouts · Zelda tools |
| Remembering a formula | **Crafting recipes** discovered by experiment, kept "hot" by re-use | Minecraft crafting table |
| Multi-step 5-mark questions | **Boss fights** with one phase per sub-step | Any AAA boss design |
| Explaining working | **Co-op Rifts** where each squadmate holds half the info | Fortnite squads · Keep Talking & Nobody Explodes |
| Posing/recognising problem types | **Creator Mode** — students build Rifts for friends | Roblox Studio · Fortnite Creative |

The transfer trick — the thing that makes grades move — is the **Decode card** in the 2D Practice page: when a player reforges something,
the card shows the exact PSLE word problem they just solved, next to their own model.
"That bridge you just built? That was this exam question." Over time the scaffold fades (see §5) until the player is
solving exam wording first and *choosing* to build the model because it's the fastest way through.

**Changed after the first playtest:** the 3D game no longer stops for a Decode card. The player skipped it and said solving the
model was enough. The bridge to exam wording is now gate 4, which is written as an exam question, and every boss after the first.
Every gate gives a power. Solving with no hints and at most one slip widens the choice from two to three and pays bonus coins.
A power lasts for one level only. Each must be big enough to feel and must show on screen: Stormstep doubles the roll, Swift Boots add 45% speed,
Ember Wave hits all round, Aegis takes a hit every 8 seconds, Golden Touch doubles coins, Ember Heart heals half a heart a kill. `tests/powers.js` measures each one.

---

## 1. Genre decision

**Co-op sandbox puzzle-adventure with a seasonal live-service wrapper.**

Why not the alternatives:
- **Runner / shooter "answer to fire"** — rewards speed, punishes thinking, trains nothing modellable.
- **Pure RPG with quiz battles** — the maths is a toll gate, not the play. Kids learn to hate the gate.
- **Idle / gacha** — parents (rightly) hate it; nothing transfers.
- **Sandbox + puzzle rooms** — the *only* genre where the fun verb (build, tinker, arrange) is literally the exam verb (model, split, compare).

Reference stack: Minecraft (blocks, crafting, creative), Zelda: Tears of the Kingdom (shrine puzzles solved by building),
Fortnite (seasons, squads, live events, cosmetic economy), Roblox (creator tools, social hub, avatars), Portal 2 co-op
(asymmetric two-player puzzles), Duolingo (streaks, spaced repetition — hidden inside the fiction).

---

## 2. World & fiction

The castle of **Fractura** is a prison for 19 ancient beings. The player wakes at the bottom with no memory and climbs. Each
guardian that falls breaks one seal and gives away one piece of the truth: who locked them in, and why every gate asks a
question. The full story, floor by floor, is in [STORY.md](STORY.md).

It is told in short scenes: an opening the first time, a different ending for every guardian, and a reveal of about 40 words. One
line shows at a time, a tap moves on, Skip ends it, and the win is already saved.

The common enemies are **Nulls**, beings of zero, the blank answer.

**The 3D look:** flooded gothic ruins at night, built from small voxels with realistic light. Wet flagstones mirror the
braziers and the teal crystals in each gate. The camera is a distant, near-isometric view that trails the player. Left click to
walk and strike, right click for a heavy blow, hold and drag to turn, scroll or pinch to zoom. A quick click never turns the view. The city runs to the horizon, but only the stone courts can be walked on.

The player is a **smith** whose forge turns questions into models: pull units out, stack them into bars, split them, compare
them. When the model holds, the gate opens.

The Nulls never say "wrong". They say "not yet". Nothing in Fractura punishes a wrong answer with loss; it just doesn't
reforge until the picture is true.

---

## 3. Core loop (moment-to-moment, ~3 minutes)

1. **Do** the court's activity to wake its question. Each court has a different one (see below).
2. **Open the anvil** — each gate is sealed by one question. The scene *shows* the relationship visually
   (a gold chest visibly overflowing vs. a silver one; "×3" glyph floating between them; "48" on the gate).
3. **Forge Mode** (time slows like Fortnite build mode). Pull unit blocks, snap them into bars, attach known values to
   brackets and pieces. Gear abilities are the heuristics (see §4).
4. **Reforge** — if the model is consistent the structure locks and glows; then the *numbers* phase:
   "1 unit = ?", "3 units = ?". Hints are free, cosmetics are not: hint use lowers the Flawless bonus, never blocks progress.
5. **Decode card** (2D Practice page only) — game framing ↔ exam wording, side by side, with the model working written the PSLE way.
   XP, Forge Coins, mastery tick.
6. **Loot & cosmetics** — gauntlet skins, emotes, island décor. Earned only by solving. Never sold for time-skips.

### Courts: something to do, something to work out
Playtesters found four crystal hunts and four bar models repetitive. Each court now pairs an activity with a different kind of question.

| Activity | Borrowed from | What happens |
| --- | --- | --- |
| Light the anvil | Minecraft | Break crystals for embers, then beat whoever they woke |
| Survive the pack | Fortnite, Roblox wave games | Three waves, ending with a heavy Eight |
| Beacon run | Roblox obbies | Light three beacons before the first burns out, three laps, each faster |
| Hold the circle | Fortnite's storm | Stay inside a moving light while enemies come |

| Question | Heuristic | What the hands do |
| --- | --- | --- |
| Bar model | Comparison | Lay equal blocks above the anvil |
| The pit | Supposition | Swap one beast and see the legs change, then work out how many swaps |
| Flood tank | Volume | Lay the floor, raise the water layer by layer |
| Rune stones | Number patterns | Walk onto the next figure, then leap to a far one |
| Light beam | Angles | Pick the rule for the shape. The answer aims the beam, and a wrong one visibly misses |
| The king's vault (on foot) | Fraction of a remainder | Smash 1/3 of the jars, then 1/4 of what is left. Each jar is 1 unit, so the real total follows |
| The queen's garden (on foot) | Area and perimeter | Walk out a rectangle from a post until fence and area both fit, then find the path around it |
| So much off a price, how much to pay | Percentage | Mark blocks of 10% on a bar |
| So many in so many minutes, how long for the rest | Rate | Share the pile into 1 group for each minute |
| Cloth for a sail | Area of a triangle | Build the rectangle with the same base and height |
| Part of a part of a field | Fraction of a fraction | Shade columns, then rows, and see where they cross |
| A gate with a sum on it | Order of operations | Walk to the part that comes first |
| Oil in litres, flasks in millilitres | Decimals and units | Change the unit, take away, share |
| Knights and archers, 3 : 5 | Ratio | Give each bar its units, from the total or from the difference |
| Chests that hold 15 gems on average | Average | Level the towers, then see the real ones and the missing one |
| A round window, whole or in part | Circles | Set the radius, then add quarters |
| Sacks of w and loose coins on a scale | Algebra | Fill the left side, then do the same to both sides |
| Who guards the castle | Pie charts | Fill 12 equal slices, and find the rest |
| Flasks of 3/4 litre from a barrel (on foot) | Dividing by a fraction | Cut into quarters, then group them |
| The price before it went up (on foot) | Percentage change | Find the percentage, then 10%, then 100% |

Rune stones were the playtester's favourite, so many kinds are now answered with the body, not a keypad.

**The answer is what is asked for.** At the anvil every step asks for one number, so a student who can see it moves on quickly. Hint brings up the equation for that step with blanks to fill (`engine/equation.js`): 24 ÷ 3 = 8 has two numbers, a sign and an answer. The pad then has the digits, + − × ÷ and = together. After a number the signs light up, and tapping one fills the sign blank and moves on. Any true equation that reaches the answer with numbers the student has met is accepted, and a wrong one is told what is wrong. The finished line of working is written under the question either way, so the method is always seen. The Practice page has no fighting, so there the whole equation is always asked for.
**Numbers on blocks are painted on the block**, large and with no box round them. Tapping a picture does the same as its + and − buttons, by mouse and by touch.
**Your working** is written up on the left, one line per solved step, the way a student would set it out on paper.

**School levels.** The player picks Primary 4, 5 or 6 on the starting screen. It changes the questions and nothing else: the climb, coins and gear carry over,
best times are kept apart, and each name has its own level. One table, `GRADES` in `world/themes.js`, holds what each school level needs:
its topics for each floor, its boss questions and the size of its numbers. Primary 5 uses the six rows from percentage to decimals and units plus the shared topics, at Primary 5 number size, and
leaves out the topics that belong to Primary 4 alone (time, money, bar charts, symmetry). Ratio, average, algebra and circles are Primary 6 and must not appear in it.
Primary 6 uses the last seven rows, in `engine/p6.js` and `world/kits4.js`, with the shared topics and rate at Primary 6 number size. Speed left the syllabus in 2021 and must not appear.
**Getting harder inside one school level.** The kinds of question change on every floor, and the numbers grow too: the game makes three questions and asks the one with the
smallest numbers on floors 1 and 2, the middle one on floors 3 and 4, and the largest from floor 5. All of them stay inside the range for that school level. Primary 5 meets percentage and units before a fraction of a remainder.
**Easy to read.** The question itself stands on its own line, under the story. The story is at most 50 words and a step at most 24, and `engine.test.js` checks that on thousands of questions.

### Releasing it in steps
The whole castle is built and tested ahead of time, and `world/release.js` decides what the public can play. Launching an update changes one line in it:
`levels` is how many floors are open, `schools` is which school levels can be picked. Nothing else changes.

1. **Build.** Each new floor is one file in `world/floors/`, on the working branch.
2. **Playtest.** The private build has everything open. On the live site, a tester link opens unreleased floors on that device only.
3. **Launch.** Raise `levels` by one, run `tests/all.sh`, and put it on the live site. The map shows "New!" to players who finished the level below, and "Coming soon" above the last open one.
4. **Take back.** Lower the number again. Nobody loses coins, gear or progress.

The tester link keeps surprises. It is not a lock, because everything a web page runs can be read.

### The castle: the first thirteen of 19 floors
| Level | Look | Boss | Its question | The smith's answer |
| --- | --- | --- | --- | --- |
| 1 The Infernal Depths | Lava, burning chains, a spiked throne | The Demon | Bar model | Flying swords |
| 2 The Black Dungeon | Cells, hanging cages, green torchlight | The Black Dragon, chained to the walls | Working backwards | Lightning |
| 3 The Drowned Abyss | Sunken ruins, coral, kelp, whirlpools | The Leviathan | Before and after | Ice spears |
| 4 The Dragon's Perch | Cliffs, nests and eggs under a grey sky | The Red Dragon, in front of the castle gate | Stacked model | Falling stars |
| 5 The Necromancer's Hall | Stained glass, coffins, green fire | The Necromancer | Repeated identity | A beam of light |
| 6 The Haunted Ballroom | Checkered floor, chandeliers, a giant music box, ghosts who dance | The Phantom King | Supposition | A golden key |
| 7 The Overgrown Gardens | Daylight, hedge walls, flowers taller than people, black sap | The Ancient Treant | Grouping | A golden axe |
| 8 The Frozen Sanctuary | Northern lights, falling snow, a frozen lake, a stairway sealed in ice | The Frost Titan | L-shapes | A firebird |
| 9 The Arcane Library | Shelves with no top, a lake of ink with numbers in it, flying books | The Grand Archmage | Money | A golden quill |
| 10 The Clockwork Tower | Brass gears as far down as anybody can see, pendulums, boilers, a clock for a wall | The Iron Colossus | Time | A golden train |
| 11 The Crimson Court | Black marble, red glass, velvet, roses taller than a house, petals on dark water | The Vampire Lord | Line graphs | A small sun |
| 12 The Astral Observatory | Platforms in open space, telescopes, star charts, planets near enough to touch | The Star Devourer | Bar model | A ringed planet |
| 13 The Storm Citadel | Bronze and wet slate inside a thunderstorm, war drums, lightning rods, a hammer as big as a house | The Thunder God | Money | A golden eagle |
| 14 The Hall of Mirrors | Black and white squares, rose gold frames, a floor of broken glass, and mirrors that show the smith as the smith is now | The Mirror Doppelganger, which wears whatever the smith wears | Difference | The smith's own hammer, turned against the reflection |
| 15 The Golden Sanctum | Ivory, gold and deep blue over the morning cloud, a cracked bell that still swings, windows with a sun in each, and small roses of light under every step | The Fallen Seraph, with six wings, half of them gone grey | Same difference | A great golden bell |

Bosses also fight differently: falling rock, ground spikes, water spouts, pillars of fire, runes, shock rings, a line of breath, and souls that follow, falling chandeliers, waltzing ghosts, roots and seed pods, a wall of ice with one gap, snowballs that grow, a flood of ink with dry circles, fans of paper, the hand of a clock that sweeps the floor, pistons that stamp every other square, a trail of bats, a dark floor with one pool of light that walks, a dark star that pulls, a constellation whose lines burn, lightning that follows one step late, and a hammer that is thrown and comes back.

**Which questions come up.** Primary 4 has 18 kinds: bar model, grouping, before and after, stacked model, repeated identity, working backwards, supposition, fractions, patterns, angles, symmetry, time, line graphs, money, shapes (area, L-shapes, volume), whole numbers and the four operations. Each level draws four, plus the boss. The first time, a boss asks its own kind. A repeat asks another kind the player has met, never the same kind twice in a row. The boss bar model has 12 stories, two shapes and three things to ask, and a story waits 8 turns before it comes back. A first climb never asks the same kind twice at its gates. After that the kinds seen longest ago come first.

The castle map has its own theme, `world/anthem.js`: 24 bars in D minor that go from wonder to journey to epic. The introduction page plays it too, from the first tap, with a button to turn it off.

Each level has its own light, sky, scenery, enemy colours, music and boss music, for levels 1 to 5 in `world/themes.js`, and one file for each later floor in `world/floors/`.

- **The safe zone.** Every level begins on a small platform with a fire, a tent and a shop, joined to the first court by a bridge. Nobody can be hurt there, health refills in seconds, the clock stops and enemies cannot follow. Players can walk back to it whenever they like.
- **Climb or play again.** After a boss the player climbs, repeats the level with new questions, or opens the castle map. A repeat starts with no powers and a new clock.
- **Pay rises with the level:** 1, 1.5, 2, 3, 4 and then one more for each level, times the coins, for everything that pays. Climbing always beats repeating an easy level.
- **The question comes first.** It stands alone for 5 to 8 seconds, or until tapped. Then it moves to the side and the steps come out.
- **Clock and leaderboards.** The clock runs only while fighting and moving, never while a question is open, so nobody is rushed through thinking. Each hint or slip adds 10 seconds. One board keeps each player's best time per level, and another ranks the players by experience level. Both open from the starting screen.
- **Experience.** Kills, relics, questions and cleared levels give experience. A level gives 3% more damage, 2 Power, coins and full health.
- **Player names** keep separate saves on one device. There is no server yet, so names, levels and leaderboards stay on that device. The name Test opens every level, with gear to match.

### The enemies
- **Zero** hunts steadily, **Seven** crouches and lunges, **Eight** is heavy and slams a marked circle. Every attack has a windup, and a roll beats it.
- **One** throws from a distance (level 2), **Four** hides behind a shield that a heavy blow breaks (level 3), **Nine** blinks behind the smith (level 4), **Six** whirls and is then dizzy (level 6), **Three** splits into two small ones (level 7), **Five** throws snow at a marked circle and slows the smith (level 8), **Two** makes a copy of itself and only one is real (level 9). The digits are used up, so the signs come next: **Plus** stays back and heals a hurt friend by a third, each friend once in 8 seconds (level 10), and **Minus** steals health with a hit and gives it back when it falls (level 11). **Times** burns a cross on the floor, and between the arms is safe (level 12). **Divide** throws its two dots, which meet where the smith stood, twice (level 13). **Equals** shines like a mirror for 1.8 seconds in every 5.4, and while it does every blow bounces off and costs nobody anything (level 14). **Greater than** opens its mouth and pulls the smith in, slower than a smith can run, then bites whoever still stands in front of it (level 15). One of each in a wave.
- **Crowns.** Iron, golden and cursed enemies have 1.5, 2 and 2.7 times the health and pay 2, 4 and 6 times the coins. Higher levels have more of them.
- The first courts are gentle: few, slow, half a heart a hit. Numbers, health, damage, speed and recovery climb with the court and the level. In the beacon run and the circle they keep arriving until the job is done.
- The smith has five hearts. Losing them all resets part of the activity, and enemies that come back wear a crown one step lower, so no fight is a wall. Each knockdown in the same fight also makes the next try easier: 10% more damage dealt and about 13% less taken, up to six times. It works only for a player who has the Power the level asks for. Coins, relics, powers and question progress are never lost.
- **No fight drags on.** After 45 seconds an enemy tires, and every blow lands 3% harder for each second more. It works only for a player who has the Power the level asks for.
- They vanish when a question opens, so thinking is never rushed. Wrong answers never cost health.
- Every third hit in a row lands heavier, and sets off the weapon's own trick.

### Growing stronger (Shop, B key)
- **Primary 4, 5 and 6 are three separate climbs.** Each has its own Power, experience, coins, gear, relics, bonus level and open levels (`school` in `engine/mastery.js`), so easy questions never pay for hard levels. Clearing all of Primary 5 still starts Primary 4 at level 1. Leaderboards are kept for each. Mastery, streak and history belong to the player and are shared in the report for parents. The practice page asks Primary 4 questions, so its coins go to Primary 4.
- **Coins** come from solving, fighting and urns. They buy nine weapons after the hammer (faster, flame sweep, chain lightning, dark swords, ring of fire, falling star, rays of light, a ring that flies out and back) and as many armours (up to 92% less damage, extra hearts). Each piece is made stronger three times, and at +3 the next piece can be bought. That is 72 steps, so nearly every level cleared buys something.
- **Power** is one number for everything the player has built: 10, plus 5 for each gear step, plus 2 for each experience level. Each level asks for 25 more than the one below, starting from 25 on level 2. Below it, blows weaken and hits hurt more, a little at first and then a lot. Nothing is locked, but bots in the gear of two levels earlier cannot pass levels 4, 5 or 7.
- **Upper levels hit harder:** 10% on level 2 and 10% more on each level after, up to 70% on level 7, and up to 100% on level 11, and up to 120% on level 13, and up to 130% on level 14, and up to 140% on level 15. Armour is as useful as a weapon.
- **The grind is measured.** `tests/campaign.js` plays the climb from nothing and spends the coins. It is linear: every new level costs about 2 more clears, never more than 3. Levels 2 to 15 first fall after about 2, 4, 7, 9, 11, 14, 16, 18, 20, 22, 24, 25, 27 and 29 clears in all, on all three school levels. Keep it that way for every level added: new gear and prices must hold 2 to 3 clears a level.
- **The bonus level** (`bounty` in the code). One cleared level pays half as much again as the best one, until it is played. Then it moves. So going back is worth it, and the same level is not played all day.
- **The end screen** shows the Power the next level needs, the next weapon and armour step with a button to buy each, both leaderboards and the bonus level.
- **Three falls in a row** open an offer: the next weapon and armour step, or how many coins are missing and where to earn them.
- **Leaving the boss** is not a way to rest. Outside the arena a count of five fills the screen and nothing heals. At zero the wave starts again from the beginning, and only then does health come back. Solved parts stay solved.
- **Relics** are hidden one to a court, four a level. They unlock moves in order: Whirl 2, Fire burst 4, Chain lightning 5, Dark swords 7. Each one hits harder than the one before and takes longer to come back: 5, 10, 14 and 18 seconds. Relics also make a move stronger, three times: Whirl +25% damage (2, 3, 4 relics), Fire burst a wider ring (3, 4, 5), Chain lightning one more bolt (3, 5, 7), Dark swords +20% damage (4, 6, 8). The third time the move leaves damage behind: bleed 3 ticks, burn 4, shock 5, poison 6, each 5% of the enemy's full health, and 2.5% on a big or crowned one. Everything costs 72 relics and the 19 levels hold 76. Each relic can be taken once, ever, so five levels hold 20 and the full set of 18 needs level 5. A missed relic waits until it is found.
- **Prices** are one line, `COST` in `world/moves.js`: 350 for the first step up to 6300 for the last, the same for weapons and armour. Cloaks (`world/actors.js`) are 100 to 2000 and only for looks.
- **The golden door.** After a gate opens there is a 5% chance of a golden door, always. It is a bonus: the levels alone pay for the gear each next level needs. Behind it are 45 seconds of quick-fire questions from ten topics. A right answer drops a jar, three in a row drop a chest, and a great round earns the king's chest. A mistake stops the clock and shows why. The door is free and never for sale.
- None of it touches the maths. One blow always breaks exactly one jar, whatever is in hand.

---

## 4. Heuristics as gear (the loadout)

Each PSLE heuristic is a tool with a *feel*. Matching tool to Rift is the meta-skill ("which method?") students lack most.

| Gear | Heuristic | What it does in the world | Isle (Season 1) |
| --- | --- | --- | --- |
| **Forge Gauntlet** | Model drawing — comparison (× as many) | Stack equal unit blocks into bars | Comparison Coast |
| **Gap Gauge** | More-than / less-than, excess & shortage | A measuring beam that snaps an "extra" piece onto a bar | Gap Gorge |
| **Time Shard** | Before–After (constant total / constant difference / constant part) | Freeze two snapshots of a scene and overlay them | Tidewell Harbour |
| **Split Chisel** | Units & parts, fraction of remainder | Cleave a bar into equal parts, then cleave the remainder again | Splitshard Caverns |
| **Echo Scanner** | Supposition / guess & check / systematic listing | Dial a guess, hear the echo ("too low"), the scan log *is* the G&C table | Echo Fields |
| **Rewind Lens** | Working backwards | Scrub a scene's timeline in reverse; each undo is an inverse operation | Rewind Ruins |
| **Pattern Loom** | Patterns, make-a-table, simplify the problem | A grid that grows a sequence row by row | Loom Heights (S2) |
| **Forge Bench** | Formulas — area, perimeter, volume, circles, angles, average | Crafting grid: correct ingredients → blueprint learned | The Great Forge |

Design rules:
- Gear is **earned in its isle** by the first tutorial Rift, then usable everywhere. Later isles mix Rifts so choosing gear matters.
- Every Rift is tagged with heuristic, MOE strand, PSLE mark weight (1–5) and difficulty tier. The tag is what the Ledger reads.
- **Bosses** hold one 4-mark question in three parts, with a wave of minions before each. Each part solved is one strike, in that level's own weapon, and the last one ends the fight.
  Only solved maths hurts a boss, and no part is ever interrupted halfway, because that confused the first playtester.
- **A block is a share, not an object.** The first playtester tried to lay one block per gem. The dock now says so, the forge accepts
  a right ratio drawn with extra blocks (9 and 3 fuse into 3 and 1), and 1 unit never shares its value with a block count.

---

## 5. The transfer ladder (why grades will move)

Scaffolding fades per heuristic, driven by mastery, never by calendar:

*In the 3D game today:* gate 4 is always exam wording, clues drop away on the third round, and common wrong answers get a specific explanation.

| Rung | Mode | Trigger |
| --- | --- | --- |
| 1 | **Scene-first** — see the world, build, then Decode | default |
| 2 | **Blueprint-first** — exam wording shown *first*; player must build the model before the scene renders | mastery ≥ 50 %, every 3rd Rift |
| 3 | **Paper Bridge** — weekly 20-min Exam Sim in pure PSLE format; player photographs paper working (LogiCSmith tutor marks method, not just answer) | unlocks at rung 2 in 3+ isles |
| 4 | **Creator** — player *poses* a Rift of that type for a friend (Roblox-style); posing is the deepest encoding | mastery ≥ 75 % |

Spaced repetition is disguised as **"keep the forge hot"**: Blueprints dim if not re-forged (1 → 3 → 7 → 14 days);
dim isles show a 🔁 marker and pay double coins. That is Anki, wearing a helmet.

---

## 6. Progression & retention (Fortnite / Roblox layer)

- **Seasons** aligned to Singapore school terms (10 weeks). Each season = a curriculum arc + story arc + new isle + new gear.
  Season 1 (P5/P6 core heuristics) → Season 2 (patterns, percentage, ratio, average) → Season 3 (PSLE full mix, Boss Rush).
- **Forge Pass**: free track + premium track (cosmetics only). Progress is XP from solving — you cannot buy tiers.
- **Daily Storm**: 5 mixed Rifts, due-for-review isles first. **Streaks** with a one-day "Ember Shield" repair.
- **Squads (2–4)**: co-op Rifts where information is split across players (one sees the "×3", one sees the "48").
  Communication is *constrained*: a Fortnite-style ping wheel of maths phrases ("that's 1 unit", "total goes here"),
  plus optional voice for verified classmates only. No open text chat.
- **Forge League**: ranked ladder Bronze → Smith Master, seasonal reset. Two queues: *Precision* (accuracy) and *Blitz*
  (speed, only unlocked once precision rank ≥ Gold — speed is a reward for mastery, not a substitute).
- **Island Home**: base-building with décor bought with Forge Coins (Adopt Me / Bloxburg pull). Showcase decoded cards as trophies.
- **Live events**: end-of-season Null Titan raid — whole server co-op on a giant multi-step problem.
- **Creator Mode**: templated Rift builder (choose heuristic → set numbers → write the story). Published Rifts are
  auto-verified (the engine solves them) and rated by friends. Best community Rifts get featured on the map each week.

---

### Text rules
- An item says only what it does, with the number: "35% less damage taken. +1 heart."
- One short line per tip. No story lines, no praise, no repeated hints.
- A level banner is the level number and its name. If a screen works without a sentence, the sentence goes.

## 7. The parent side — the Forge Ledger

Parents don't buy fun; they buy *evidence*. The Ledger is the product for them.

- **Mastery map** of the PSLE Maths syllabus by strand *and* by heuristic — the same tags the exam setters use.
- **Independence score** per heuristic: solved cleanly / with hints / with errors. Hints are visible, not hidden.
- **Exam-format performance**: Blueprint-first and Paper Bridge results tracked separately from scene-first play,
  so parents see performance *on exam wording*, not just in-game.
- **Predicted Achievement Level** is not shown. It was removed because nothing has tested it against real exam results. It comes back only after step 6 of the roadmap.
- **Weekly digest** (WhatsApp/email): "Amir mastered Before–After this week. Independence on Units & Parts: 40 % → 70 %.
  Predicted band AL5 → AL4." One screen, one graph.
- **Controls**: play-time caps, school-night schedules, "Homework Mode" (photograph a worksheet question → it becomes a
  Rift; hints come from the LogiCSmith Claude tutor, guide-don't-give).
- **Trust posture**: no ads, no loot boxes, no pay-to-skip, no open chat, PDPA-compliant, data export & delete in one tap.
- **The pledge**: if the Ledger's exam-format score hasn't risen after 8 weeks of ≥ 3 sessions/week, the next month is free.

### How we prove the linear relationship
1. Every Rift is mapped to a PSLE question type and mark weight → in-game data is exam-shaped from day one.
2. Weekly Paper Bridge = an actual mini-paper. Its score is the dependent variable parents care about.
3. Pilot with 2–3 tuition centres: pre/post test (same paper family), treatment vs. matched control, 8 weeks.
4. Publish the effect size in the Ledger's "Why this works" page. Parents can read it, teachers can check it.

---

## 8. Safety & ethics (ages 9–12)
- Nicknames only, no last names; avatars not photos. Friend codes, not search. Squads default to classmates only.
- All social text is from a curated phrase set. Voice only between mutually verified accounts, parent-toggleable.
- Wrong answers never cost anything the player owns. The only "loss" is the Flawless bonus.
- Sessions nudge a break at 30 min; hard cap configurable by the parent (default 45 min school nights).

---

## 9. Monetisation
- **Family subscription** (S$ 12–18 / month) — includes the Ledger, Paper Bridge marking, Homework Mode.
- **Forge Pass** cosmetics (optional, seasonal) — never affects progress or the Ledger.
- **Tuition-centre licence** — class dashboards, assignable isles, cohort reports.
- No ads. No loot boxes. No consumables.

---

## 10. Season 1 content plan (PSLE heuristics → isles)

Comparison Coast (comparison models) · Gap Gorge (more/less than, excess–shortage) · Tidewell Harbour (before–after:
constant total, constant difference, constant part) · Splitshard Caverns (units & parts, fraction of remainder,
equal fractions) · Echo Fields (supposition, guess & check, make a list) · Rewind Ruins (working backwards) ·
The Great Forge (area/perimeter incl. composite figures, circles, volume, angles) · **Boss:** the Null Titan of
Tidewell (4-step before–after + ratio, 5 marks).

Each isle: 1 tutorial Rift (teaches the gear), ~12 procedurally generated Rift families × 3 tiers, 1 mini-boss.
Procedural generation is a design pillar: numbers are never memorised, structure is.

---

## 11. Technical direction
- **Client**: Three.js in the browser, plain scripts, no build step. It runs from a link on school laptops and
  tablets with nothing to install, and hosts on GitHub Pages. Godot was the earlier plan. It was dropped because its
  web builds are heavy for school devices and the maths engine would have to be rewritten.
- **Engine** (`engine/`): question generators, validators and mastery, with no drawing code. 3D and 2D both use it.
- **60 frames per second comes first.** Firelight on scenery is baked at load, noise is one small texture, shadows and the floor mirror
  refresh on alternate frames, and the game sheds pixels, then mirror detail, then smoothing to hold 60. It measures the screen's own
  limit first, because phones in Low Power Mode cap every web page at 30. The menu tells the player when that is the cause.
- **App stores later**: wrap the same web build with Capacitor.
- **Backend**: Supabase/Postgres for accounts and the Ledger. The server runs the same engine files to re-check every solve.
- **Multiplayer**: Colyseus, because it is JavaScript and can share the engine.
- **AI**: the LogiCSmith Claude tutor (already in this repo) powers Homework Mode hints and Paper Bridge marking
  via the existing worker proxy — same "guide, don't give" prompt.

---

## 12. KPIs
- D1 / D7 / D30 retention (targets 55 / 30 / 15 %) · median session 18 min · Rifts per session ≥ 6.
- **Learning**: Blueprint-first clean-solve rate per heuristic ↑ week over week; Paper Bridge score slope > 0 for ≥ 70 % of active players.
- **Parent**: Ledger weekly open rate ≥ 60 %; subscription churn < 5 %/month.

---

## 13. Milestones
| # | Milestone | Proves |
| --- | --- | --- |
| M0 ✅ | 2D Practice page: 7 Rift types, Decode, Ledger | The maths engine works |
| M1 ✅ | The drowned ruins in 3D: 4 activities, 5 question types, 3 enemies, the Null Titan, powers, relics, cloaks, tougher tides | The fantasy holds in 3D |
| M2 | Accounts, server-validated solves, Ledger v1, weekly digest | Parents can see evidence |
| M3 | Squads co-op Rifts, ping wheel, Daily Storm, streaks | Retention loop |
| M4 | Paper Bridge + Homework Mode (Claude tutor) | Transfer to exam format |
| M5 | Creator Mode, Forge League, Season 1 launch, tuition-centre pilot | Growth + proof study |

---

## 14. Syllabus note
Speed is no longer in the primary syllabus from the 2026 PSLE, according to school briefings and tuition sources.
Check the SEAB 0008 syllabus document before adding any new topic.

## The player panel

Bottom left: a picture of the smith in a diamond frame, the name, a health bar in percent and an experience bar with the player level. There are no hearts on screen. One old heart is 20% of a bar without armour, and armour that used to add a heart says "+20% health". The picture is a photograph of the real model, taken again whenever the cloak, armour or weapon changes. The frames are in the shop under Looks, next to the cloaks: Iron (free), Copper 150, Vine 300, Frost 500, Horned 900, Ember 1400, Storm 2000, Royal 3000, Dragon 5000 coins. They never change a number in the fight.

## Loading

Every script has `defer`, so the browser asks for all files together and still runs them in order. Without it Chrome fetched them one at a time, because the page carries a security policy, and a phone could wait 10 seconds. A loading screen shows until the castle is built. `tests/load.js` guards both.

## Phone and tablet controls

Built for a phone held sideways. Upright works too, and the start screen says sideways is best.

- **Left thumb:** a round stick. A small push walks slowly, a full push runs. Dragging anywhere else still turns the camera.
- **Right thumb:** one big Attack button. One press is one blow, and holding it goes on. It turns to the nearest enemy, then to a crystal or a pot, and takes the last few steps when the stick is idle.
- **Beside the lit anvil, the Shop, a beacon or the golden door** the same button turns blue-green and says what it does: Open, Shop, Light or Enter. An enemy within reach comes first. Walking up to a beacon lights it too, on every device.
- **Round it, inner ring:** Roll, Heavy, Whirl. **Outer ring:** Swords above Whirl, then Fire and Bolt, so nothing reaches towards the stick. A move that is not unlocked yet shows with a lock, and a tap says to unlock it in the Shop. Heavy has a button of its own, because fast tapping would set off a double tap by accident and half a button is easy to miss.
- **Top left:** avatar, health and experience, with the goal under them. **Top right:** menu, time, coins and relics, one under another. **Top centre:** the boss's health and short tips.
- Tapping the ground, an enemy or an anvil still works. A mouse and keyboard see none of this.
- **Floor puzzles**: the question and the step share one box at the top, small enough that the floor keeps well over half the screen. Answers show above every other label. On a phone each jar shows a number and a coin instead of words.
- **He stays in the middle of the screen**, a little above it upright. On a computer the view leans toward the next gate. On a phone it only leans in the boss's arena, and then straight up the screen.
- **The arrow** stands over the next thing to do. When that is out of sight it goes to the edge of the free part of the screen and turns to point there.
- **Questions, sideways:** the question stands on the left, with the hint and close buttons under it. The picture and the number keys are on the right. **Upright:** question on top, picture in the middle, keys below. The words shrink before anything is cut off.
- **Measure at the real size.** Safari's bars leave 852 x 283 sideways and 393 x 695 upright on a recent iPhone, 667 x 280 and 375 x 553 on the smallest. CSS uses `--vh`, never `vh`. `tests/phone.js` holds the faults players found.
- **No zoom:** pinching and double tapping do nothing.
- **Full screen:** a button on the start screen and in Settings. Android does it at once. An iPhone only allows it for a game opened from the home screen, so there the button shows the steps.
- Every sheet has an X at the top right that stays in view.
