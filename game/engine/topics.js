/* FRACTURA — more question families for the 3D game. Same schema as trials.js, all Primary 4 at level 0.
     group   grouping             one set, how many sets, then the part that is asked for
     change  before and after     equal at first, one loses some, compare again
     stack   stacking model       line up equal bars and cut off the extra pieces
     same    repeated identity    one name in both sentences joins them
     undo    working backwards    undo each gate from the end
     clock   time                 how long from one time to another
     chart   tables, line graphs  read two values, then compare
     mirror  symmetry             finish the figure, then find its area
     shop    money                what was bought, what it cost, the change
     ell     shapes               cut an L shape into two rectangles
     pack    × and ÷              full boats, what is left over, boats needed          (on foot)
     sums    + and −              three steps with numbers in the hundreds             (on foot)
   Levels 1 to 3 use the same structures with larger numbers. */
(function (global) {
  "use strict";
  const TR = global.FracturaTrials, { rnd, pick, step, lines, stones, base } = TR.kit;
  const NAMES = ["Ali", "Ben", "Devi", "Farah", "Hui Ling", "Kumar", "Mei", "Raj", "Siti", "Wei Jie", "Zara"], some = (a, n) => { const p = a.slice(), o = []; while (o.length < n) o.push(p.splice(rnd(0, p.length - 1), 1)[0]); return o; };
  const qx = (r, list) => { list.forEach((q, i) => { if (q) r.steps[i].qx = q; }); return r; }, done = (r, answer, ws) => { lines(r, ws); r.answer = answer; r.working = ws.slice(); return r; };
  // Hints use the names of the game. pairs: what each name is called in the exam wording, so they can be swapped.
  const say = (r, pairs) => { r.legend = pairs.flatMap(([a, b, name]) => (name ? [["The " + a, b], ["the " + a, b], [a, b]] : [["An " + a, "A " + b], ["an " + a, "a " + b], [a, b]])); return r; };
  const big = (lv) => (lv <= 1 ? 9 : lv === 2 ? 14 : 24), units = (n) => `${n} unit${n === 1 ? "" : "s"}`;

  // ---- grouping ----
  const SETS = [["patrol", "knight", "archer", "soldiers", "pack", "red pen", "blue pen", "pens"], ["shelf", "red potion", "blue potion", "potions", "bag", "lemon sweet", "mint sweet", "sweets"], ["boat", "wolf rider", "drummer", "goblins", "box", "chocolate cookie", "butter cookie", "cookies"], ["crate", "gold bar", "silver bar", "bars", "tin", "red bead", "blue bead", "beads"], ["nest", "red egg", "green egg", "eggs", "basket", "plum", "pear", "fruits"], ["wagon", "long spear", "short spear", "spears", "packet", "toy car", "toy train", "toys"]];
  function group(lv) {
    const [set, A, B, all, xset, xA, xB, xall] = pick(SETS); let a, b, n; do { a = rnd(2, 4); b = rnd(1, 4); n = rnd(3, big(lv) + (lv <= 1 ? 1 : 0)); } while (a === b || a + b < 4 || n === a + b || n === a || n === b);
    const s = a + b, T = s * n, [w] = some(NAMES, 1), r = base("group", "grouping", lv, 3, { a, b, n, s, T, names: [A, B], exam: [xA, xB], set, xset }), p = (k, t) => `${k} ${t}${k > 1 ? "s" : ""}`;
    r.hook = `Every ${set} has ${p(a, A)} and ${p(b, B)}. There are ${T} ${all} altogether. How many ${A}s are there?`;
    r.word = `Each ${xset} has ${p(a, xA)} and ${p(b, xB)}. ${w} buys some ${xset}${xset === "box" ? "es" : "s"} and gets ${T} ${xall} altogether. How many ${xA}s does ${w} get?`;
    r.steps = [step(`How many ${all} are in 1 ${set}?`, s, `Add the two kinds: ${a} + ${b}.`, [{ v: a * b, msg: "Add the two kinds. One set has both of them together." }]),
      step(`How many ${set === "shelf" ? "shelve" : set}s are there?`, n, `Each has ${s}, and there are ${T} altogether: ${T} ÷ ${s}.`, [{ v: T / a, msg: `You shared by the ${A}s only. A whole ${set} is ${s}.` }, { v: T / b, msg: `You shared by the ${B}s only. A whole ${set} is ${s}.` }, { v: T - s, msg: "You took away once. Divide to see how many sets there are." }]),
      step(`How many ${A}s are there?`, a * n, `There are ${n} sets with ${a} in each: ${n} × ${a}.`, [{ v: b * n, msg: `That is the ${B}s. Read the question again.` }, { v: n, msg: `That is how many sets. Each one has ${p(a, A)}.` }])];
    qx(r, [`How many ${xall} are in 1 ${xset}?`, `How many ${xset}${xset === "box" ? "es" : "s"} are there?`, `How many ${xA}s are there?`]);
    say(r, [[A, xA], [B, xB], [all, xall], [set, xset]]); return done(r, a * n, [`1 set = ${a} + ${b} = ${s}`, `${T} ÷ ${s} = ${n} sets`, `${n} × ${a} = ${a * n}`]);
  }

  // ---- before and after ----
  const PAIR = [["Ember golem", "Frost golem", "crystals"], ["Sun tower", "Moon tower", "lanterns"], ["Red dragon", "Black dragon", "scales"], ["Pirate ship", "Ghost ship", "barrels"], ["Stone knight", "Iron knight", "arrows"], ["Snow owl", "Night owl", "feathers"]], THINGS = ["stickers", "marbles", "stamps", "beads", "erasers"];
  function change(lv) {
    let k, u; do { k = rnd(3, lv <= 1 ? 5 : 6); u = rnd(3, big(lv) + (lv <= 1 ? 3 : 0)); } while (u === k || u === k - 1); const g = (k - 1) * u, x = k * u, [P, Q, th] = pick(PAIR), [A, B] = some(NAMES, 2), t = pick(THINGS), r = base("change", "before_after", lv, 4, { k, u, g, x, names: [P, Q], exam: [A, B] });
    r.hook = `The ${P} and the ${Q} held the same number of ${th}. Then the ${P} lost ${g} ${th}. Now the ${Q} holds ${k} times as many as the ${P}. How many ${th} did each hold at first?`;
    r.word = `${A} and ${B} had the same number of ${t}. ${A} gave away ${g} ${t}. After that, ${B} had ${k} times as many ${t} as ${A}. How many ${t} did each of them have at first?`;
    r.steps = [step(`The longer bar sticks out by the ${g} that were lost. How many units is that?`, k - 1, `The longer bar has ${k} units and the shorter bar has 1: ${k} − 1.`, [{ v: k, msg: `That is the whole longer bar. The ${g} is only the part that sticks out.` }, { v: k + 1, msg: `That is both bars. The ${g} is only the part that sticks out.` }]),
      step(`${units(k - 1)} make ${g}. What is 1 unit?`, u, `Share equally: ${g} ÷ ${k - 1}.`, [{ v: g / k, msg: `You shared by ${k}. Only ${k - 1} units make ${g}.` }, { v: g / (k + 1), msg: `You shared by both bars. Only ${k - 1} units make ${g}.` }]),
      step("How many did each hold at first?", x, `Look at the bar that never changed. It still has ${units(k)}: ${k} × ${u}.`, [{ v: u, msg: "That is what was left after the loss. The question asks for the start." }, { v: g, msg: "That is how many were lost. The question asks for the start." }])];
    qx(r, [`The longer bar sticks out by the ${g} given away. How many units is that?`, "", "How many did each of them have at first?"]);
    say(r, [[P, A, 1], [Q, B, 1]]); return done(r, x, [`${k} − 1 = ${k - 1} units = ${g}`, `1 unit = ${g} ÷ ${k - 1} = ${u}`, `At first: ${k} × ${u} = ${x}`]);
  }

  // ---- stacking model ----
  const WARES = [["sword", "shield", "book", "pen"], ["axe", "helmet", "bag", "cap"], ["bow", "lantern", "racket", "ball"], ["spear", "drum", "lamp", "cup"], ["cloak", "ring", "scarf", "badge"], ["saddle", "horn", "kite", "whistle"]];
  function stack(lv) {
    let m, n, p, d; do { m = rnd(2, 3); n = rnd(1, 3); p = rnd(3, big(lv)); d = rnd(2, lv <= 1 ? 6 : 12); } while (d === p || p === m + n || m * d === p); const E = m * d, T = (m + n) * p + E, [A, B, xA, xB] = pick(WARES), r = base("stack", "stacking", lv, 4, { m, n, p, d, E, T, names: [A, B], exam: [xA, xB] }), pl = (k, t) => `${k} ${t}${k > 1 ? "s" : ""}`, an = (t) => (/^[aeiou]/.test(t) ? "An " : "A ") + t;
    r.hook = `${an(A)} costs ${d} coins more than a ${B}. ${pl(m, A)} and ${pl(n, B)} cost ${T} coins altogether. How many coins does 1 ${A} cost?`;
    r.word = `${an(xA)} costs $${d} more than a ${xB}. ${pl(m, xA)} and ${pl(n, xB)} cost $${T} altogether. How much does 1 ${xA} cost?`;
    r.steps = [step(`Each ${A} has an extra ${d}. How much extra is that altogether?`, E, `There are ${m} ${A}s, so there are ${m} extra pieces: ${m} × ${d}.`, [{ v: d, msg: `That is the extra on one ${A}. There are ${m} of them.` }, { v: (m + n) * d, msg: `Only the ${A}s have an extra piece, and there are ${m}.` }]),
      step("Cut off the extra pieces. How much do the equal bars cost?", T - E, `Take the extra away from the total: ${T} − ${E}.`, [{ v: T + E, msg: "You added the extra. Take it away, so that only equal bars are left." }, { v: T - d, msg: `You cut off one extra piece. There are ${m}.` }]),
      step(`${m + n} equal bars cost ${T - E}. How much is 1 ${B}?`, p, `Share equally: ${T - E} ÷ ${m + n}.`, [{ v: (T - E) / m, msg: "Count every bar in the stack, not only the first ones." }, { v: T / (m + n), msg: "You shared the total with the extra pieces still on. Use what is left." }]),
      step(`How much is 1 ${A}?`, p + d, `${an(A)} is one bar and the extra piece: ${p} + ${d}.`, [{ v: p, msg: `That is the ${B}. The question asks for the ${A}.` }, { v: p - d, msg: `The ${A} costs more, so add ${d}.` }])];
    qx(r, [`Each ${xA} costs an extra $${d}. How many dollars extra is that altogether?`, "Cut off the extra pieces. How many dollars do the equal bars cost?", `${m + n} equal bars cost $${T - E}. How many dollars is 1 ${xB}?`, `How many dollars is 1 ${xA}?`]);
    say(r, [[A, xA], [B, xB]]); return done(r, p + d, [`Extra: ${m} × ${d} = ${E}`, `${T} − ${E} = ${T - E}`, `1 bar = ${T - E} ÷ ${m + n} = ${p}`, `${p} + ${d} = ${p + d}`]);
  }

  // ---- repeated identity ----
  const TRIOS = global.FracturaComparison.CASTS.map((c) => c.slice(0, 4)).concat([["Old wizard", "Young wizard", "Tiny wizard", "spells"]]);
  function same(lv) {
    let j, k, u; const N = () => 1 + j + j * k; do { j = rnd(2, 3); k = rnd(2, lv <= 1 ? 3 : 4); u = rnd(2, lv <= 1 ? 12 : 16); } while ((lv === 0 && N() > 10) || u === N() || u === j || u === k || u === j * k); const n = N(), T = n * u, [P, Q, S, th] = pick(TRIOS), [A, B, C] = some(NAMES, 3), t = pick(THINGS), top = j * k, r = base("same", "repeated", lv, 4, { j, k, u, n, T, names: [P, Q, S], exam: [A, B, C] });
    r.hook = `The ${Q} holds ${j} times as many ${th} as the ${S}. The ${P} holds ${k} times as many ${th} as the ${Q}. Altogether they hold ${T} ${th}. How many are in the ${P}?`; if (P === "Old wizard") r.hook = `The ${Q} knows ${j} times as many ${th} as the ${S}. The ${P} knows ${k} times as many ${th} as the ${Q}. Altogether they know ${T} ${th}. How many does the ${P} know?`;
    r.word = `${B} has ${j} times as many ${t} as ${C}. ${A} has ${k} times as many ${t} as ${B}. They have ${T} ${t} altogether. How many ${t} does ${A} have?`;
    r.steps = [step("How many units are there altogether?", n, `Count the blocks in all three bars: 1 + ${j} + ${top}.`, [{ v: 1 + j + k, msg: `The longest bar is ${k} times the middle bar, and the middle bar has ${j} units.` }, { v: top, msg: "That is the longest bar. Count all three." }]),
      step(`${n} units make ${T}. What is 1 unit?`, u, `Share equally: ${T} ÷ ${n}.`, [{ v: T / top, msg: `You shared by the longest bar only. ${T} covers all three bars.` }, { v: T / 3, msg: "There are 3 bars, but they are not equal. Count the units." }]),
      step(P === "Old wizard" ? `How many does the ${P} know?` : `How many are in the ${P}?`, top * u, `It has ${top} units: ${top} × ${u}.`, [{ v: j * u, msg: `That is the ${Q}. The question asks for the ${P}.` }, { v: u, msg: `That is 1 unit, the ${S}. The question asks for the ${P}.` }])];
    qx(r, ["", "", `How many ${t} does ${A} have?`]);
    say(r, [[P, A, 1], [Q, B, 1], [S, C, 1]]); return done(r, top * u, [`Units: 1 + ${j} + ${top} = ${n}`, `1 unit = ${T} ÷ ${n} = ${u}`, `${top} × ${u} = ${top * u}`]);
  }

  // ---- working backwards ----
  const HAULS = [["A chest of gold", "coins"], ["A cart of apples", "apples"], ["A sack of bones", "bones"], ["A box of candles", "candles"], ["A bundle of arrows", "arrows"], ["A wagon of pumpkins", "pumpkins"], ["A jar of beetles", "beetles"]];
  function undo(lv) {
    let x, a, m, b, plus; do { m = rnd(2, 5); a = rnd(2, lv <= 1 ? 9 : 20); x = a + rnd(3, big(lv) + (lv <= 1 ? 3 : 0)); b = rnd(2, lv <= 1 ? 9 : 20); plus = Math.random() < 0.5; } while ((x - a) * m <= b + 2 || b === a || x - a === m || x - a === b); const y = x - a, w = y * m, z = plus ? w + b : w - b, [A] = some(NAMES, 1), t = pick(THINGS), [load, th] = pick(HAULS);
    const ops = [["−", a], ["×", m], [plus ? "+" : "−", b]], back = [["+", a], ["÷", m], [plus ? "−" : "+", b]], r = base("undo", "backwards", lv, 4, { x, a, m, b, y, w, z, plus, ops, back });
    r.hook = `${load} passes 3 gates. The first gate takes ${a} ${th}. The second gate multiplies what is left by ${m}. The third gate ${plus ? "adds" : "takes"} ${b} ${th}. ${z} ${th} come out. How many ${th} went in?`;
    r.word = `${A} had some ${t}. ${A} gave away ${a} of them. Then ${A} bought more, until ${A} had ${m} times what was left. After that, ${A} ${plus ? "found" : "lost"} ${b}${plus ? " more" : ""}. ${A} has ${z} ${t} now. How many ${t} did ${A} have at first?`;
    r.steps = [step(`${z} came out. How many were there before the third gate?`, w, `The gate ${plus ? "added" : "took"} ${b}, so ${plus ? "take them away" : "put them back"}: ${z} ${plus ? "−" : "+"} ${b}.`, [{ v: plus ? z + b : z - b, msg: `That goes forwards. The gate ${plus ? "added" : "took"} ${b}, so do the opposite.` }]),
      step(`How many were there before the second gate?`, y, `The gate made it ${m} times as many, so divide: ${w} ÷ ${m}.`, [{ v: w * m, msg: "That goes forwards. The opposite of × is ÷." }, { v: w - m, msg: `The opposite of × ${m} is ÷ ${m}, not − ${m}.` }]),
      step(`How many went in at the start?`, x, `The first gate took ${a}, so put them back: ${y} + ${a}.`, [{ v: y - a, msg: `That goes forwards. The gate took ${a}, so put them back.` }, { v: y, msg: "That is after the first gate. Go back one more." }])];
    qx(r, [`${A} has ${z} now. How many were there before the last change?`, "How many were there before the second change?", `How many did ${A} have at first?`]);
    return done(r, x, [`${z} ${plus ? "−" : "+"} ${b} = ${w}`, `${w} ÷ ${m} = ${y}`, `${y} + ${a} = ${x}`]);
  }

  // ---- time ----
  const pad = (n) => String(n).padStart(2, "0"), h24 = (h, m) => `${pad(h)}:${pad(m)}`, h12 = (h, m) => `${h > 12 ? h - 12 : h}.${pad(m)} ${h >= 12 ? "p.m." : "a.m."}`;
  const EVENTS = [["The night watch", "A film"], ["The dragon's nap", "A bus ride"], ["The feast", "A football match"]];
  function clock(lv) {
    let h, m, e, f; do { h = rnd(9, 19); m = rnd(3, 11) * 5; e = h + rnd(2, lv <= 1 ? 2 : 3); f = rnd(1, 9) * 5; } while (60 - m === f || (e - h - 1) * 60 + f === 60 - m); const one = 60 - m, two = (e - h - 1) * 60 + f, all = one + two, [ev, x] = pick(EVENTS), r = base("clock", "time", lv, 2, { h, m, e, f, one, two, all });
    r.hook = `${ev} starts at ${h24(h, m)} and ends at ${h24(e, f)}. How many minutes does it last?`; r.word = `${x} started at ${h12(h, m)} and ended at ${h12(e, f)} How many minutes did it last?`;
    r.steps = [step(`How many minutes from ${h24(h, m)} to ${h24(h + 1, 0)}?`, one, `There are 60 minutes in an hour: 60 − ${m}.`, [{ v: m, msg: `${m} minutes have already gone. How many are left in the hour?` }, { v: 100 - m, msg: "An hour has 60 minutes, not 100." }]),
      step(`How many minutes from ${h24(h + 1, 0)} to ${h24(e, f)}?`, two, `That is ${e - h - 1} hour${e - h - 1 > 1 ? "s" : ""} and ${f} minutes: ${(e - h - 1) * 60} + ${f}.`, [{ v: (e - h - 1) * 100 + f, msg: "An hour has 60 minutes, not 100." }, { v: (e - h) * 60 + f, msg: "That is one hour too many. Count the hours again." }, { v: f, msg: "You missed the whole hour." }]),
      step("How many minutes is that altogether?", all, `Add both parts: ${one} + ${two}.`, [{ v: two, msg: "Add the minutes from the first part too." }])];
    qx(r, [`How many minutes from ${h12(h, m)} to ${h12(h + 1, 0)}?`, `How many minutes from ${h12(h + 1, 0)} to ${h12(e, f)}?`]);
    return done(r, all, [`60 − ${m} = ${one} minutes`, `${(e - h - 1) * 60} + ${f} = ${two} minutes`, `${one} + ${two} = ${all} minutes`]);
  }

  // ---- tables and line graphs ----
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"], FULL = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday" }, SOLD = [["dragons seen from the tower", "visitors to a library"], ["arrows made in the forge", "cakes sold by a shop"], ["potions sold at the market", "books sold at a fair"]];
  function chart(lv) {
    const table = Math.random() < 0.5, g = table ? 1 : lv <= 1 ? 10 : 20, [th, xt] = pick(SOLD); let vals, i, j; do { vals = DAYS.map(() => (table ? rnd(12, lv <= 1 ? 48 : 96) : rnd(1, 8) * (g / 2) + g / 2)); i = rnd(0, 4); j = rnd(0, 4); } while (i === j || vals[i] - vals[j] < (table ? 6 : g) || new Set(vals).size < 4 || vals[i] - vals[j] === vals[j]);
    const sum = Math.random() < 0.4, a = vals[i], b = vals[j], ans = sum ? a + b : a - b, r = base("chart", "data", lv, 2, { table, g, vals, i, j, sum, days: DAYS, a, b }), pic = table ? "table" : "line graph", ask = (f) => (sum ? `How many ${f} on ${FULL[DAYS[i]]} and ${FULL[DAYS[j]]} altogether?` : `How many more ${f} on ${FULL[DAYS[i]]} than on ${FULL[DAYS[j]]}?`), verb = (t) => { const w = t.split(" "), at = { dragons: "were seen", visitors: "were there", arrows: "were made", cakes: "were sold", potions: "were sold", books: "were sold" }[w[0]]; return `${w[0]} ${at}`; };
    r.hook = `The ${pic} shows the number of ${th} on five days. ${ask(verb(th))}`; r.word = `The ${pic} shows the number of ${xt} on five days. ${ask(verb(xt))}`;
    const read = (n, v, o) => step(`Read the ${pic}. What is the number for ${FULL[DAYS[n]]}?`, v, table ? `Find ${DAYS[n]} in the top row, then look below it.` : `Go up from ${DAYS[n]} to the point, then across to the numbers. Each line is ${g}.`, [{ v: vals[o], msg: `That is ${FULL[DAYS[o]]}.` }].concat(vals[n - 1] ? { v: vals[n - 1], msg: `That is ${FULL[DAYS[n - 1]]}.` } : [], vals[n + 1] ? { v: vals[n + 1], msg: `That is ${FULL[DAYS[n + 1]]}.` } : [], table ? [] : [{ v: v + g / 2, msg: `Look closely at where the point sits. Each line is ${g}.` }, { v: v - g / 2, msg: `Look closely at where the point sits. Each line is ${g}.` }]));
    r.steps = [read(i, a, j), read(j, b, i), step(ask(verb(th)), ans, sum ? `Altogether means add: ${a} + ${b}.` : `How many more means take away: ${a} − ${b}.`, [{ v: sum ? a - b : a + b, msg: sum ? "Altogether means both days together, so add." : "You added. How many more means find the difference." }])]; r.steps[2].qx = ask(verb(xt));
    return done(r, ans, [`${FULL[DAYS[i]]}: ${a}`, `${FULL[DAYS[j]]}: ${b}`, `${a} ${sum ? "+" : "−"} ${b} = ${ans}`]);
  }

  // ---- symmetry ----
  function mirror(lv) {
    const W = 3, H = 4, cells = new Set(); let n, u; do { n = rnd(4, 7); u = rnd(2, lv <= 1 ? 6 : 12); } while (u === n); cells.add(`${W - 1},${rnd(0, H - 1)}`); while (cells.size < n) { const [x, y] = pick([...cells]).split(",").map(Number), [a, b] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H) cells.add(`${x + a},${y + b}`); }
    const on = [...cells].map((c) => c.split(",").map(Number)), all = 2 * n, r = base("mirror", "symmetry", lv, 3, { W, H, on, n, u, flat: Math.random() < 0.4 });
    r.hook = `Half of a magic seal is carved. The glowing line is its line of symmetry. Carve the other half. Each square of the seal covers ${u} cm². What is the area of the whole seal?`; r.word = `The figure shows half of a symmetric figure. The dotted line is the line of symmetry. The half has ${n} shaded squares, and each square has an area of ${u} cm². Find the area of the whole figure.`;
    r.steps = [step("How many squares are in the whole seal?", all, `Both halves match: ${n} + ${n}.`, [{ v: n, msg: "That is one half. Count both halves." }]), step("What is the area of the whole seal, in cm²?", all * u, `${all} squares of ${u} cm² each: ${all} × ${u}.`, [{ v: n * u, msg: "That is the area of one half. The seal has two halves." }, { v: all + u, msg: `You added. Every square covers ${u} cm², so multiply.` }])]; qx(r, ["How many squares are in the whole figure?", "What is the area of the whole figure, in cm²?"]);
    return done(r, all * u, [`${n} × 2 = ${all} squares`, `${all} × ${u} = ${all * u} cm²`]);
  }

  // ---- money ----
  const GOODS = [["potion", "helmet", "notebook", "bag"], ["torch", "shield", "pen", "calculator"], ["arrow", "bow", "snack", "lunch box"]];
  function shop(lv) {
    const [A, B, xA, xB] = pick(GOODS), [w] = some(NAMES, 1); let n, p, q, pay; do { n = rnd(3, 6); p = rnd(2, lv <= 1 ? 9 : 14); q = rnd(11, lv <= 1 ? 28 : 60); pay = [50, 100].find((k) => k > n * p + q); } while (!pay || pay - n * p - q < 2 || n === p || n * p === q || pay - n * p - q === n * p); const a = n * p, s = a + q, c = pay - s, an = (t) => (/^[aeiou]/.test(t) ? "an " : "a ") + t, r = base("shop", "money", lv, 3, { n, p, q, pay, a, s, c, names: [A, B], exam: [xA, xB] });
    r.hook = `You buy ${n} ${A}${A === "torch" ? "es" : "s"} at ${p} coins each and ${an(B)} for ${q} coins. You pay with ${pay} coins. How many coins do you get back?`; r.word = `${w} buys ${n} ${xA}s at $${p} each and ${an(xB)} for $${q}. ${w} pays with ${pay === 50 ? "a $50 note" : "a $100 note"}. How much change does ${w} get?`;
    const As = `${A}${A === "torch" ? "es" : "s"}`; r.steps = [step(`How much do the ${n} ${As} cost?`, a, `${n} at ${p} each: ${n} × ${p}.`, [{ v: n + p, msg: `You added. Every one costs ${p}, so multiply.` }, { v: p, msg: `That is the price of one. There are ${n}.` }]), step("How much is everything?", s, `Add the ${B}: ${a} + ${q}.`, [{ v: p + q, msg: `That is one ${A} and the ${B}. There are ${n} ${As}.` }, { v: n * (p + q), msg: `Only 1 ${B} was bought.` }]), step("How much do you get back?", c, `Take the cost away from what was paid: ${pay} − ${s}.`, [{ v: pay - a, msg: `The ${B} must be paid for too.` }, { v: s, msg: "That is the cost. The question asks for what comes back." }])];
    qx(r, [`How many dollars do the ${n} ${xA}s cost?`, "How many dollars is everything?", "How many dollars of change?"]);
    say(r, [[A, xA], [B, xB]]); return done(r, c, [`${n} × ${p} = ${a}`, `${a} + ${q} = ${s}`, `${pay} − ${s} = ${c}`]);
  }

  // ---- shapes: an L made of two rectangles ----
  function ell(lv) {
    let W, H, w, h; do { W = rnd(6, lv <= 1 ? 10 : 14); H = rnd(5, lv <= 1 ? 8 : 12); w = rnd(2, W - 3); h = rnd(2, H - 2); } while (W - w === w || H === h * 2 || (W - w) * h === w * H || h === W - w); const x = W - w, A = w * H, B = x * h, T = A + B, r = base("ell", "shapes", lv, 3, { W, H, w, h, x, A, B, T });      // tall part w × H on the left, low part x × h on the right
    r.hook = `The throne room floor is an L shape. The bottom is ${W} m long. The tall part is ${w} m wide and ${H} m high. The low part is ${h} m high. What is the area of the floor?`; r.word = `The figure is made up of two rectangles. All its corners are right angles. The bottom is ${W} m, the left side is ${H} m, the top is ${w} m and the right side is ${h} m. Find the area of the figure in square metres.`;
    r.steps = [step("What is the area of the tall part, in m²?", A, `It is ${w} m wide and ${H} m high: ${w} × ${H}.`, [{ v: W * H, msg: `That is a full rectangle ${W} m long. The tall part is only ${w} m wide.` }, { v: w + H, msg: "You added the sides. Multiply them for area." }]), step("How long is the low part, in metres?", x, `The whole bottom is ${W} m and the tall part takes ${w} m: ${W} − ${w}.`, [{ v: W, msg: `The tall part takes up ${w} m of the bottom.` }, { v: h, msg: "That is how high it is. Find how long it is." }]),
      step("What is the area of the low part, in m²?", B, `It is ${x} m long and ${h} m high: ${x} × ${h}.`, [{ v: W * h, msg: `That goes under the tall part too. The low part is ${x} m long.` }, { v: x + h, msg: "You added the sides. Multiply them for area." }]), step("What is the area of the whole shape, in m²?", T, `Add the two rectangles: ${A} + ${B}.`, [{ v: W * H, msg: "That fills in the missing corner too." }, { v: A - B, msg: "Put the two parts together, so add." }])];
    return done(r, T, [`Tall part: ${w} × ${H} = ${A} m²`, `${W} − ${w} = ${x} m`, `Low part: ${x} × ${h} = ${B} m²`, `${A} + ${B} = ${T} m²`]);
  }

  // ---- × and ÷, with something left over (on foot) ----
  const LOADS = [["knights", "cross the moat", "boat", "pupils", "go on a trip", "van"], ["cannonballs", "go up the tower", "crate", "eggs", "are packed", "tray"], ["prisoners", "ride home", "cart", "children", "ride the big wheel", "cabin"]];
  function pack(lv) {
    const [th, does, box, xt, xd, xb] = pick(LOADS); let c, q, m; do { c = rnd(4, 9); q = rnd(4, big(lv)); m = rnd(1, c - 1); } while (q === c || m === q || m === q + 1); const T = c * q + m, r = base("pack", "whole", lv, 3, { c, q, m, T, box, xb });
    r.hook = `${T} ${th} ${does}. Each ${box} holds ${c}. What is the smallest number of ${box}s they need?`; r.word = `${T} ${xt} ${xd}. Each ${xb} holds ${c}. What is the smallest number of ${xb}s needed?`; r.intro = "Everyone must have a place."; if (/cannon/.test(th)) r.intro = "Every one must have a place.";
    r.steps = [stones(step(`How many ${box}s are completely full?`, q, `Count in ${c}s until just before ${T}, or work out ${T} ÷ ${c}.`, [{ v: q + 1, msg: `${q + 1} × ${c} = ${(q + 1) * c}, which is more than ${T}.` }, { v: q - 1, msg: `One more can be filled: ${q} × ${c} = ${q * c}.` }]), `Divide ${T} by ${c}.`),
      stones(step("How many are left over?", m, `${q} full ones hold ${q * c}: ${T} − ${q * c}.`, [{ v: c - m, msg: "That is how many empty places there are in the last one." }, { v: c, msg: "That would fill one more. Work out what is left." }]), `Take ${q * c} away from ${T}.`),
      stones(step(`How many ${box}s are needed for all of them?`, q + 1, `What is left over needs one more: ${q} + 1.`, [{ v: q, msg: `Then ${m} would be left behind.` }, { v: q + m, msg: `The ${m} left over fit in one ${box}.` }]), "Count the full ones, and one more for those left over.")];
    qx(r, [`How many ${xb}s are completely full?`, "", `How many ${xb}s are needed for all of them?`]);
    say(r, [[box, xb]]); return done(r, q + 1, [`${T} ÷ ${c} = ${q}, with some left over`, `${T} − ${q * c} = ${m} left over`, `${q} + 1 = ${q + 1}`]);
  }

  // ---- + and − with larger numbers (on foot) ----
  function sums(lv) {
    let a, d, s; do { a = rnd(24, lv <= 1 ? 48 : 90) * 10; d = rnd(6, 19) * 10 + rnd(1, 9); s = rnd(12, 30) * 10 + rnd(1, 9); } while (d >= a - 60 || s >= 2 * a - d - 50 || s === d); const b = a - d, t = a + b, z = t - s, [A] = some(NAMES, 1), r = base("sums", "whole", lv, 3, { a, d, s, b, t, z });
    r.hook = `The north tower has ${a} arrows. The south tower has ${d} fewer arrows than the north tower. In the battle, ${s} arrows are fired. How many arrows are left?`; r.word = `A shop sold ${a} buns on Saturday. It sold ${d} fewer buns on Sunday than on Saturday. ${A} counted that ${s} of all these buns had a filling. How many buns had no filling?`; r.intro = "Take it one tower at a time.";
    const near = (v, k) => [{ v: v + k, msg: "Very close. Check the tens again." }, { v: v - k, msg: "Very close. Check the tens again." }];
    r.steps = [stones(step("How many arrows are in the south tower?", b, `Fewer means take away: ${a} − ${d}.`, [{ v: a + d, msg: "You added. The south tower has fewer." }].concat(near(b, 10))), `${a} − ${d}.`), stones(step("How many arrows are there altogether?", t, `Add both towers: ${a} + ${b}.`, [{ v: a + d, msg: `You added ${d}. That is only the difference.` }].concat(near(t, 100))), `${a} + ${b}.`), stones(step("How many arrows are left?", z, `Take away the arrows that were fired: ${t} − ${s}.`, [{ v: t + s, msg: "You added. They were fired, so take away." }].concat(near(z, 10))), `${t} − ${s}.`)];
    qx(r, ["How many buns were sold on Sunday?", "How many buns were sold altogether?", "How many buns had no filling?"]);
    return done(r, z, [`${a} − ${d} = ${b}`, `${a} + ${b} = ${t}`, `${t} − ${s} = ${z}`]);
  }

  Object.assign(TR.kit, { some, qx, done, say, NAMES });                  // p5.js builds on the same parts
  // Is the player's picture right?
  const no = (msg, nudge) => ({ ok: false, msg, nudge }), free = (msg) => ({ ok: false, free: true, msg }), ok = { ok: true };
  TR.add("group", group, (r, s) => (s.a === r.v.a && s.b === r.v.b ? ok : !s.a && !s.b ? free("Put them in first, one kind at a time.") : no(`One set has ${r.v.a} of the first kind and ${r.v.b} of the second.`, "Read the first sentence again. What is in one set?")));
  TR.add("change", change, (r, s) => (s.a === 1 && s.b === r.v.k ? ok : !s.a || !s.b ? free("Give each of them a bar first.") : s.b === s.a * r.v.k ? free("Right ratio! Now use the fewest blocks: 1 for the shorter bar.") : no(`After the change, one has ${r.v.k} times as many. If the shorter bar is 1 unit, the longer bar is ${r.v.k}.`, "Draw what it looks like AFTER the change. Who has more now?")));
  TR.add("stack", stack, (r, s) => { const v = r.v; return s.bars === v.m + v.n && s.extra === v.m ? ok : !s.bars ? free("Lay one bar for every thing that was bought.") : s.bars !== v.m + v.n ? no(`${v.m} and ${v.n} things were bought, so stack ${v.m + v.n} bars.`, "Lay one bar for every thing that was bought.") : no(`Only the dearer things have an extra piece, and there are ${v.m}.`, "Which ones cost more? Only those have an extra piece."); });
  TR.add("same", same, (r, s) => { const v = r.v; return s.mid === v.j && s.top === v.j * v.k ? ok : !s.mid || !s.top ? free("Build the middle bar first, then the top bar.") : s.mid !== v.j ? no(`The middle bar is ${v.j} times the shortest bar, so it has ${v.j} blocks.`, "Start with the shortest bar. How many times as long is the middle bar?") : no(`The top bar is ${v.k} times the MIDDLE bar: ${v.k} × ${v.j} = ${v.j * v.k} blocks.`, "The middle bar is right. The top bar is compared with the middle bar, not the shortest."); });
  TR.add("undo", undo, (r, s) => { const v = r.v; if (s.back.some((b) => !b)) return free("Choose the opposite for every gate."); const bad = s.back.findIndex((b, i) => b !== v.back[i].join(" ")); return bad < 0 ? ok : no(`The opposite of ${v.ops[bad].join(" ")} is ${v.back[bad].join(" ")}.`, `Look at gate ${bad + 1}. What puts it back the way it was?`); });
  TR.add("clock", clock, (r, s) => (s.h === r.v.h && s.m === r.v.m ? ok : no(`Set the clock to the start: ${h24(r.v.h, r.v.m)}.`, "Set the clock to the time it starts.")));
  TR.add("chart", chart, (r, s) => { const v = r.v; return s.sel.length < 2 ? free("Pick the two days the question asks about.") : s.sel.includes(v.i) && s.sel.includes(v.j) ? ok : no(`The question asks about ${FULL[DAYS[v.i]]} and ${FULL[DAYS[v.j]]}.`, "Read the question again. Which two days does it name?"); });
  TR.add("mirror", mirror, (r, s) => { const v = r.v, want = new Set(v.on.map(([x, y]) => `${2 * v.W - 1 - x},${y}`)); if (!s.cells.size) return free("Tap the empty squares to carve the other half."); const extra = [...s.cells].filter((c) => !want.has(c)).length, miss = [...want].filter((c) => !s.cells.has(c)).length; return !extra && !miss ? ok : no(extra ? `${extra} of your squares ${extra > 1 ? "have" : "has"} no partner on the other side.` : `${miss} more to carve. Every square needs a partner.`, "Fold it along the line in your mind. Each square must land on its partner."); });
  TR.add("shop", shop, (r, s) => (s.a === r.v.n && s.b === 1 ? ok : !s.a && !s.b ? free("Put the shopping on the counter first.") : no(`It should be ${r.v.n} of the first thing and 1 of the second.`, "Check the shopping. How many of each were bought?")));
  TR.add("ell", ell, (r, s) => (s.cut === r.v.w ? ok : !s.cut ? free("Move the blade to where the shape should be cut.") : no(`Cut ${r.v.w} m from the left, where the step is.`, "Cut where the step is, so that both parts are rectangles.")));
  TR.add("pack", pack, null, true); TR.add("sums", sums, null, true); Object.assign(TR, { h24 });

  // ---- quick fire: one line, four answers ----
  const near = (a, ds) => { const o = new Set(); ds.forEach((d) => { if (a + d > 0) o.add(a + d); }); return [...o]; };
  const Q = (topic, q, a, wrong, why) => ({ topic, q, a: String(a), wrong: [...new Set(wrong.map(String))].filter((w) => w !== String(a)), why });
  const money = (c) => `$${Math.floor(c / 100)}.${pad(c % 100)}`, SHAPES = [["square", 4, 4], ["rectangle", 2, 4], ["triangle with 3 equal sides", 3, 3], ["pentagon with 5 equal sides", 5, 5], ["hexagon with 6 equal sides", 6, 6]];
  const QUICK = {
    times: () => { const a = rnd(3, 9), b = rnd(3, 9); return Q("× and ÷", `${a} × ${b}`, a * b, near(a * b, [a, -a, b, -b, 1, 2]), `${a} × ${b} = ${a * b}`); }, divide: () => { const a = rnd(3, 9), b = rnd(3, 9); return Q("× and ÷", `${a * b} ÷ ${a}`, b, near(b, [1, -1, 2, -2]), `${a} × ${b} = ${a * b}`); },
    tens: () => { const a = rnd(2, 9), b = rnd(3, 9); return Q("× and ÷", `${a * 10} × ${b}`, a * b * 10, [a * b, a * b * 100, (a * b + a) * 10, (a * b - b) * 10], `${a} × ${b} = ${a * b}, then × 10`); },
    plus: () => { const a = rnd(13, 88), b = rnd(13, 88); return Q("+ and −", `${a} + ${b}`, a + b, near(a + b, [10, -10, 1, -1]), `${a} + ${b} = ${a + b}`); }, minus: () => { const b = rnd(13, 58), a = b + rnd(14, 60); return Q("+ and −", `${a} − ${b}`, a - b, near(a - b, [10, -10, 2, -2]), `${a} − ${b} = ${a - b}`); },
    round: () => { const n = rnd(111, 989) * 10 + rnd(1, 9), t = pick([10, 100]), a = Math.round(n / t) * t; return Q("Whole numbers", `Round ${n} to the nearest ${t}`, a, [a + t, a - t, Math.round(n / (t === 10 ? 100 : 1000)) * (t === 10 ? 100 : 1000), a + 2 * t], `${n} is closest to ${a}`); },
    place: () => { const d = [rnd(1, 9), rnd(1, 9), rnd(1, 9), rnd(1, 9)], k = rnd(0, 2); return Q("Whole numbers", `In ${d.join("")}, what does the ${["first", "second", "third"][k]} digit, ${d[k]}, stand for?`, d[k] * 10 ** (3 - k), [0, 1, 2, 3].map((e) => d[k] * 10 ** e).concat(d[k] * 10000), `It is in the ${["thousands", "hundreds", "tens"][k]} place`); },
    factor: () => { const n = pick([12, 18, 20, 24, 28, 30, 36, 40]), f = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], a = pick(f.filter((k) => n % k === 0 && k > 2)); return Q("Whole numbers", `Which is a factor of ${n}?`, a, some(f.filter((k) => n % k), 3), `${a} × ${n / a} = ${n}`); }, half: () => { const n = rnd(12, 48) * 2; return Q("Whole numbers", `Half of ${n}`, n / 2, near(n / 2, [5, -5, 1, -1, 10]), `${n} ÷ 2 = ${n / 2}`); },
    change: () => { const c = rnd(3, 17) * 25 + 5 * rnd(0, 4), p = c < 480 ? 500 : 1000; return Q("Money", `You pay ${money(p).replace(".00", "")} for something that costs ${money(c)}. Your change?`, money(p - c), [money(p - c + 100), money(p - c + 10), money(Math.abs(p - c - 10) || 5), money(p - c + 50)], `${money(p)} − ${money(c)}`); }, cents: () => { const n = rnd(2, 6), p = pick([20, 25, 40, 50, 60, 80]); return Q("Money", `${n} pens at ${p} cents each`, money(n * p), [money(n * p + 10), money(n * p + 100), money(n * p + p), money(n * p + 50)], `${n} × ${p} = ${n * p} cents`); },
    mins: () => { const h = rnd(1, 3), m = rnd(1, 11) * 5; return Q("Time", `${h} h ${m} min is how many minutes?`, h * 60 + m, [h * 100 + m, h * 60 + m + 10, (h + 1) * 60 + m, h * 60 + m - 5], `${h} × 60 = ${h * 60}, then + ${m}`); }, later: () => { const h = rnd(1, 10), m = rnd(4, 11) * 5, d = rnd(5, 9) * 5, t = m + d, a = `${h + Math.floor(t / 60)}.${pad(t % 60)}`; return Q("Time", `What time is ${d} minutes after ${h}.${pad(m)}?`, a, [`${h}.${pad(t % 60)}`, `${h + Math.floor(t / 60)}.${pad((t + 5) % 60)}`, `${h + 1}.${pad((t + 40) % 60)}`, `${h + 2}.${pad(t % 60)}`], `An hour has 60 minutes`); }, secs: () => { const m = rnd(2, 5), s = rnd(1, 5) * 10; return Q("Time", `${m} min ${s} s is how many seconds?`, m * 60 + s, [m * 100 + s, m * 60, m * 60 + s + 10, (m + 1) * 60 + s], `${m} × 60 = ${m * 60}, then + ${s}`); },
    right: () => { const a = rnd(3, 15) * 5; return Q("Angles", `Two angles make a right angle. One is ${a}°. The other?`, `${90 - a}°`, [180 - a, 100 - a, 95 - a, 85 - a, 80 - a].filter((v) => v > 0).map((v) => v + "°"), `90 − ${a} = ${90 - a}`); }, straight: () => { const a = rnd(5, 31) * 5; return Q("Angles", `Two angles make a straight line. One is ${a}°. The other?`, `${180 - a}°`, [190 - a, 170 - a, 360 - a, 185 - a].map((v) => v + "°"), `180 − ${a} = ${180 - a}`); }, turns: () => { const [n, d] = pick([["quarter", 90], ["half", 180], ["three-quarter", 270], ["full", 360]]); return Q("Angles", `How many degrees is a ${n} turn?`, d + "°", [90, 180, 270, 360, 45].filter((x) => x !== d).map((x) => x + "°"), "A quarter turn is 90°"); },
    fold: () => { const [n, k] = pick(SHAPES); return Q("Symmetry", `How many lines of symmetry does a ${n} have?`, k, [1, 2, 3, 4, 5, 6, 0].filter((x) => x !== k).sort(() => Math.random() - 0.5).slice(0, 3), `A ${n} folds onto itself ${k} ways`); }, letter: () => { const Y = ["A", "H", "M", "T", "W", "E", "C"], N = ["F", "G", "J", "L", "P", "R", "S", "N"]; const a = pick(Y); return Q("Symmetry", "Which letter has a line of symmetry?", a, some(N, 3), `${a} folds onto itself`); },
    round4: () => { const s = rnd(3, 12); return Q("Shapes", `A square has sides of ${s} cm. Its perimeter?`, `${4 * s} cm`, [s * s, 2 * s, 3 * s, 4 * s + 4, 4 * s + 2].map((v) => v + " cm"), `4 × ${s} = ${4 * s}`); }, area: () => { const a = rnd(3, 9), b = rnd(3, 9); return Q("Shapes", `A rectangle is ${a} cm by ${b} cm. Its area?`, `${a * b} cm²`, [2 * (a + b), a + b, a * b + a, a * b - b, a * b + 1].map((v) => v + " cm²"), `${a} × ${b} = ${a * b}`); }, sides: () => { const n = rnd(3, 6), [s, k] = pick([["triangle", 3], ["square", 4], ["pentagon", 5], ["hexagon", 6]]); return Q("Shapes", `How many sides do ${n} ${s}s have altogether?`, n * k, near(n * k, [k, -k, n, 1, -1]), `${n} × ${k} = ${n * k}`); },
    share: () => { const d = pick([2, 3, 4, 5]), n = d * rnd(3, 9); return Q("Fractions", `1/${d} of ${n}`, n / d, near(n / d, [1, -1, 2, d]), `${n} ÷ ${d} = ${n / d}`); }, next: () => { const a = rnd(2, 12), d = rnd(3, 9); return Q("Patterns", `${a}, ${a + d}, ${a + 2 * d}, ${a + 3 * d}, …?`, a + 4 * d, near(a + 4 * d, [1, -1, d, 2, -2]), `Add ${d} each time`); },
  };
  // sets: one for each school level. p5.js adds its own.
  const sets = { 4: QUICK }, bags = {}; let last = "";
  // Every topic comes round before any comes twice.
  function quick(grade) { const SET = sets[grade] || QUICK, id = sets[grade] ? grade : 4, bag = bags[id] || (bags[id] = []); if (!bag.length) { bag.push(...Object.keys(SET).sort(() => Math.random() - 0.5)); if (bag[0] === last) bag.push(bag.shift()); } const k = (last = bag.shift()), x = SET[k](); x.id = k; for (let n = 1; x.wrong.length < 3 && n < 60; n++) { const m = String(x.a).match(/^(\$?)(\d+)(.*)$/), w = m ? `${m[1]}${+m[2] + n}${m[3]}` : "?"; if (w !== x.a && !x.wrong.includes(w)) x.wrong.push(w); } x.options = some(x.wrong, 3).concat(x.a).sort(() => Math.random() - 0.5); return x; }
  global.FracturaQuick = { KINDS: Object.keys(QUICK), sets, next: quick, make: (k, grade) => (sets[grade] || QUICK)[k]() };
})(typeof window !== "undefined" ? window : globalThis);
