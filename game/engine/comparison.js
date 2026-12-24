/* FRACTURA — Comparison question families (bar models with "times as many").
   Same schema as problems.js, plus:
     variant        total | part | diff | trio   (what the known value measures)
     steps[].traps  [{ v, msg }] a specific wrong answer and what it tells us
     steps[].w      the line of working a student would write for that step
   Level 0 is Primary 4 (small tables, 2 or 3 times as many); levels 1 to 3 climb through Primary 5 and 6.
   The structure stays fixed per variant, the numbers are always new. */
(function (global) {
  "use strict";
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const NAMES = ["Ali", "Ben", "Devi", "Farah", "Hui Ling", "Kumar", "Mei", "Raj", "Siti", "Wei Jie", "Zara"];
  const ITEMS = ["stickers", "marbles", "trading cards", "seashells", "beads", "stamps", "erasers", "paper cranes"];
  const PAIRS = {
    golem: { a: { name: "Ember golem", emoji: "🔥" }, b: { name: "Frost golem", emoji: "❄️" }, thing: "crystals" },
    chest: { a: { name: "Gold chest", emoji: "🟨" }, b: { name: "Silver chest", emoji: "⬜" }, thing: "gems" },
    tower: { a: { name: "Sun tower", emoji: "☀️" }, b: { name: "Moon tower", emoji: "🌙" }, thing: "lanterns" },
  };
  // Stories for a question with three bars: three places, what they hold, and a picture for each.
  const CASTS = [
    ["Sun core", "Moon core", "Star core", "sparks", "☀️", "🌙", "⭐"], ["Gold chest", "Silver chest", "Iron chest", "gems", "🟨", "⬜", "⬛"], ["Dragon nest", "Raven nest", "Owl nest", "eggs", "🐉", "🐦", "🦉"],
    ["North tower", "South tower", "East tower", "candles", "🔺", "🔻", "🔹"], ["Fire jar", "Ice jar", "Storm jar", "crystals", "🔥", "❄️", "⚡"], ["Pirate ship", "Ghost ship", "Royal ship", "barrels", "☠️", "👻", "👑"],
    ["Wolf cave", "Bat cave", "Bear cave", "bones", "🐺", "🦇", "🐻"], ["King's vault", "Queen's vault", "Knight's vault", "coins", "👑", "💎", "🛡️"], ["Wizard's bag", "Witch's bag", "Elf's bag", "runes", "🔮", "🧹", "🏹"],
    ["Red quiver", "Blue quiver", "Green quiver", "arrows", "🔴", "🔵", "🟢"], ["Lion statue", "Eagle statue", "Snake statue", "pearls", "🦁", "🦅", "🐍"], ["Lava pit", "Frost pit", "Thorn pit", "swords", "🌋", "🧊", "🌵"],
  ];
  const VARIANTS = ["total", "part", "diff", "trio"];
  const names = (n) => { const pool = NAMES.slice(), out = []; while (out.length < n) out.push(pool.splice(rnd(0, pool.length - 1), 1)[0]); return out; };
  const unitsWord = (n) => `${n} unit${n === 1 ? "" : "s"}`;
  // A trap is only useful if it is a whole number a child could really type, and not the right answer.
  const step = (q, a, hint, traps) => ({ q, a, hint, traps: (traps || []).filter((t) => Number.isInteger(t.v) && t.v !== a) });

  let seq = 0;
  function base(level, marks, variant) {
    return Object.assign({ id: "isle1-" + (++seq) + "-" + Date.now().toString(36), heuristic: "comparison", level, marks, variant, mode: "builder" },
      global.FracturaProblems.HEURISTICS.comparison);
  }

  function generate(variant, level, opts) {
    const lv = level === 0 ? 0 : Math.max(1, Math.min(3, level || 1)), o = opts || {}; if (variant === "trio") return trio(lv, o);
    // k starts at 3 for "diff" so the gap is never a trivial single unit.
    const k = lv === 0 ? (variant === "diff" ? 3 : rnd(2, 3)) : lv === 1 ? rnd(variant === "diff" ? 3 : 2, 4) : lv === 2 ? rnd(3, 5) : rnd(4, 6);
    // 1 unit must never equal a block count. If "how many units?" and "what is 1 unit?" shared an
    // answer, solving the first would give away the second.
    let u; do { u = lv <= 1 ? rnd(3, 9) : lv === 2 ? rnd(6, 15) : rnd(11, 25); } while (u >= k - 1 && u <= k + 2);
    return pair(variant, lv, u, k, o);
  }

  function pair(variant, lv, u, k, o) {
    const P = PAIRS[o.pair] || pick(Object.values(PAIRS)), [A, B] = names(2), item = pick(ITEMS), T = P.thing;
    const r = base(lv, lv <= 1 ? 2 : 3, variant);
    const all = (k + 1) * u, gap = (k - 1) * u, big = k * u;
    r.rows = [
      { key: "a", game: P.a.name, exam: A, emoji: P.a.emoji, units: k, extra: 0 },
      { key: "b", game: P.b.name, exam: B, emoji: P.b.emoji, units: 1, extra: 0 },
    ];
    const says = `The ${P.a.name} holds ${k} times as many ${T} as the ${P.b.name}.`;
    const exam = `${A} has ${k} times as many ${item} as ${B}.`;
    let known, count, ask, s1, s2;

    if (variant === "total") {
      known = all; count = k + 1; ask = k > 2 ? pick(["a", "more"]) : "a";     // with k = 2, "how many more" is just 1 unit
      r.knowns = [{ id: "n", label: String(all), value: all, target: "total" }];
      r.hook = `${says} Together they hold ${all} ${T}.`;
      r.word = `${exam} They have ${all} ${item} altogether.`;
      s1 = step(`How many units make ${all}?`, count, `${all} is what both of them hold together. Count every block in both bars.`,
        [{ v: k, msg: `That is only {a}'s bar. ${all} covers both bars.` }]);
      s2 = [{ v: all / k, msg: `You shared ${all} among {a}'s blocks only. {b}'s block is part of ${all} too.` }];
    } else if (variant === "part") {
      known = big; count = k; ask = k > 2 ? pick(["all", "more"]) : "all";
      r.knowns = [{ id: "n", label: String(big), value: big, target: "row:a" }];
      r.hook = `${says} The ${P.a.name} holds ${big} ${T}.`;
      r.word = `${exam} ${A} has ${big} ${item}.`;
      s1 = step(`How many units make ${big}?`, count, `${big} belongs to {a} alone. Count only {a}'s blocks.`,
        [{ v: k + 1, msg: `That counts both bars. ${big} belongs to {a} alone.` }]);
      s2 = [{ v: big / (k + 1), msg: `You shared ${big} among both bars. It belongs to {a} alone.` }];
    } else {
      known = gap; count = k - 1; ask = pick(["a", "all"]);
      r.knowns = [{ id: "n", label: String(gap), value: gap, target: "diff" }];
      r.hook = `${says} That is ${gap} more ${T} than the ${P.b.name}.`;
      r.word = `${exam} ${A} has ${gap} more ${item} than ${B}.`;
      s1 = step(`How many units make ${gap}?`, count, `${gap} is only the part of {a}'s bar that sticks out past {b}'s bar.`,
        [{ v: k, msg: `That is all of {a}'s bar. ${gap} is only the part that sticks out.` }]);
      s2 = [{ v: gap / k, msg: `You shared ${gap} among all of {a}'s blocks. The gap is one block shorter.` },
        { v: gap / (k + 1), msg: `You shared ${gap} among every block. ${gap} is only the gap.` }];
    }
    s1.w = { total: `${k} + 1 = ${unitsWord(count)}`, part: `${unitsWord(count)} = ${known}`, diff: `${k} − 1 = ${unitsWord(count)}` }[variant];
    const s2step = step(`${unitsWord(count)} make ${known}. What is 1 unit?`, u, `Share ${known} equally: ${known} ÷ ${count}.`, s2);
    s2step.w = `1 unit = ${known} ÷ ${count} = ${u}`; s2step.unit = true;                                                 // this step, and only this one, reveals what a block is worth
    const F = {
      a: { a: big, game: `How many ${T} does the ${P.a.name} hold?`, exam: `How many ${item} does ${A} have?`, w: `${unitsWord(k)} = ${k} × ${u} = ${big}`,
        hint: `{a} has ${unitsWord(k)}. Each one is ${u}.`, traps: [{ v: u, msg: `That is 1 unit, which is {b}'s share. The question asks for {a}.` }, { v: all, msg: `That is both of them. The question asks for {a} only.` }] },
      more: { a: gap, game: `How many more ${T} does the ${P.a.name} hold?`, exam: `How many more ${item} does ${A} have than ${B}?`, w: `${k} − 1 = ${unitsWord(k - 1)} = ${k - 1} × ${u} = ${gap}`,
        hint: `Look at the part of {a}'s bar that sticks out: ${unitsWord(k - 1)}.`, traps: [{ v: big, msg: `That is everything {a} has. The question asks how many MORE than {b}.` }] },
      all: { a: all, game: `How many ${T} do they hold altogether?`, exam: `How many ${item} do they have altogether?`, w: `${k} + 1 = ${unitsWord(k + 1)} = ${k + 1} × ${u} = ${all}`,
        hint: `Count the blocks in both bars: ${k} + 1. Each one is ${u}.`, traps: [{ v: big, msg: `That is {a} alone. Altogether means both bars.` }] },
    }[ask];
    const last = step(F.game, F.a, F.hint, F.traps.concat({ v: u, msg: "That is just 1 unit. Read what the question asks for." }));
    last.qx = F.exam; last.w = F.w;
    r.hook += ` ${F.game}`;
    r.word += ` ${F.exam}`;
    // Scaffold fades with tier: tier 3 no longer asks "how many units?" for you.
    r.steps = lv >= 3 ? [s2step, last] : [s1, s2step, last];
    if (lv >= 3) r.steps[0].q = `${known} is on your model. What is 1 unit?`;
    r.unit = u;
    r.answer = F.a;
    r.working = [`${unitsWord(count)} = ${known}`, `1 unit = ${known} ÷ ${count} = ${u}`, F.w];
    r.legend = [[P.a.name, A], [P.b.name, B], [T, item]];
    return r;
  }

  // Boss question: three bars. Two shapes, so it is never the same question with new numbers:
  //   more    the third bar is 1 unit and a bit more       times   the third bar is a number of units too
  // o.skip: names of the stories asked last, which wait for their turn. r.cast is the name of this one.
  function trio(lv, o) {
    const fresh = CASTS.filter((c) => !(o.skip || []).includes(c[0])), [PA, PB, PC, th, ea, eb, ec] = pick(fresh.length ? fresh : CASTS), more = Math.random() < 0.6, top = lv <= 1 ? 4 : lv === 2 ? 5 : 6;
    let k, j, u, d, n; do { k = rnd(2, top); j = more ? 1 : rnd(2, lv <= 1 ? 3 : 4); n = k + 1 + j; u = lv === 0 ? rnd(3, 12) : lv === 1 ? rnd(4, 15) : lv === 2 ? rnd(6, 20) : rnd(11, 25); d = more ? (lv === 0 ? rnd(2, 9) : rnd(4, lv === 1 ? 15 : 30)) : 0; }
    while (u === n || u === d || k === j || n * u + d > (lv === 0 ? 80 : 999));                    // a unit is never worth a number of blocks, and Primary 4 totals stay small
    const eq = n * u, total = eq + d, big = k * u, c = j * u + d, [A, B, C] = names(3), item = pick(ITEMS), r = base(lv, 4, "trio"), asks = ["a", "c"].concat(!more && k - j > 1 ? ["gap"] : []), ask = pick(asks);
    r.cast = PA;
    r.rows = [
      { key: "a", game: PA, exam: A, emoji: ea, units: k, extra: 0 },
      { key: "b", game: PB, exam: B, emoji: eb, units: 1, extra: 0 },
      { key: "c", game: PC, exam: C, emoji: ec, units: j, extra: d },
    ];
    r.knowns = [{ id: "n", label: String(total), value: total, target: "total" }].concat(more ? [{ id: "d", label: `${d} more`, value: d, target: "extra:c" }] : []);
    const F = {
      a: { a: big, q: `How many ${th} are in the ${PA}?`, x: `How many ${item} does ${A} have?`, w: `${unitsWord(k)} = ${k} × ${u} = ${big}`, hint: `{a} has ${unitsWord(k)}. Each one is ${u}.`, traps: [{ v: u, msg: "That is 1 unit, which is {b}. The question asks for {a}." }, { v: c, msg: "That is {c}. The question asks for {a}." }] },
      c: more ? { a: c, q: `How many ${th} are in the ${PC}?`, x: `How many ${item} does ${C} have?`, w: `1 unit + ${d} = ${u} + ${d} = ${c}`, hint: `{c} has 1 unit and the extra piece: ${u} + ${d}.`, traps: [{ v: u, msg: `That is 1 unit. {c} has ${d} more than that.` }, { v: big, msg: "That is {a}. The question asks for {c}." }, { v: d, msg: "That is only the extra piece. {c} has 1 unit too." }] }
        : { a: c, q: `How many ${th} are in the ${PC}?`, x: `How many ${item} does ${C} have?`, w: `${unitsWord(j)} = ${j} × ${u} = ${c}`, hint: `{c} has ${unitsWord(j)}. Each one is ${u}.`, traps: [{ v: u, msg: "That is 1 unit, which is {b}. The question asks for {c}." }, { v: big, msg: "That is {a}. The question asks for {c}." }] },
      gap: { a: big - c, q: `How many more ${th} are in the ${PA} than in the ${PC}?`, x: `How many more ${item} does ${A} have than ${C}?`, w: `${k} − ${j} = ${unitsWord(k - j)} = ${k - j} × ${u} = ${big - c}`, hint: `{a} has ${unitsWord(k)} and {c} has ${j}. That is ${unitsWord(k - j)} more.`, traps: [{ v: big, msg: "That is everything in {a}. The question asks how many MORE than {c}." }, { v: big - u, msg: "That compares {a} with {b}. The question asks about {c}." }] },
    }[ask];
    r.hook = `${o.boss || "The Titan"} hid ${total} ${th} altogether, in three places. The ${PA} holds ${k} times as many ${th} as the ${PB}. The ${PC} holds ${more ? `${d} more ${th} than` : `${j} times as many ${th} as`} the ${PB}. ${F.q}`;
    r.word = `${A} has ${k} times as many ${item} as ${B}. ${C} has ${more ? `${d} more ${item} than` : `${j} times as many ${item} as`} ${B}. They have ${total} ${item} altogether. ${F.x}`;
    const last = step(F.q, F.a, F.hint, F.traps); last.qx = F.x; last.w = F.w;
    const count = step(`How many equal units make ${eq}?`, n, "Count every orange block in all three bars.", more ? [{ v: k + 1, msg: "Count again. {c} has a unit too." }, { v: k, msg: "That is only {a}'s bar. Count all three." }] : [{ v: k + j, msg: "Count again. {b} has a unit too." }, { v: k + 1, msg: "Count again. {c} has units too." }, { v: k, msg: "That is only {a}'s bar. Count all three." }]);
    const one = step(`${unitsWord(n)} make ${eq}. What is 1 unit?`, u, `Share equally: ${eq} ÷ ${n}.`, more ? [{ v: total / n, msg: `You shared ${total}. The extra ${d} is not part of the equal units.` }] : [{ v: total / k, msg: `You shared by {a}'s blocks only. ${total} covers all three bars.` }, { v: total / 3, msg: "There are 3 bars, but they are not equal. Count the units." }]);
    count.w = `${k} + 1 + ${j} = ${unitsWord(n)}`; one.w = `1 unit = ${eq} ÷ ${n} = ${u}`; one.unit = true; r.unit = u;
    r.steps = [count, one, last]; r.working = [count.w, one.w, F.w];
    if (more) { const cut = step(`Break off the extra ${d}. How many are left?`, eq, `Take the extra piece away from the total: ${total} − ${d}.`, [{ v: total + d, msg: `You added the extra ${d}. Take it away so only equal units are left.` }]); cut.w = `${total} − ${d} = ${eq}`; r.steps.unshift(cut); r.working = [`${unitsWord(n)} + ${d} = ${total}`, `${unitsWord(n)} = ${total} − ${d} = ${eq}`, one.w, F.w]; }
    r.answer = F.a;
    r.legend = [[PA, A], [PB, B], [PC, C], [th, item]];
    return r;
  }

  global.FracturaComparison = { VARIANTS, PAIRS, CASTS, generate };
})(typeof window !== "undefined" ? window : globalThis);
