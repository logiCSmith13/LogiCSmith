/* The story: it opens the game once, never blocks a child who wants to play, never costs progress, and stays short.
   Run: node game/tests/story.js [folder for screenshots] */
const cp = require("child_process"), path = require("path"), assert = require("assert"), shots = process.argv[2];
let pw; try { pw = require("playwright"); } catch (e) { pw = require(path.join(cp.execSync("npm root -g").toString().trim(), "playwright")); }
const url = "file://" + path.join(__dirname, "..", "index.html"), errs = [];
async function open(b, isle, view, lab) {
  const c = await b.newContext(view || { viewport: { width: 1000, height: 600 } }), p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  if (lab) await p.addInitScript(() => localStorage.setItem("fractura.lab", "1")); await p.addInitScript((sv) => { if (sv && !localStorage.getItem("fractura.save.v1")) localStorage.setItem("fractura.save.v1", sv); const t = setInterval(() => { if (window.FW) FW.manual = true; if (window.FW && FW.test) { clearInterval(t); window.sec = (s) => { for (let i = 0; i < s * 30; i++) FW.test.tick(1 / 30); }; } }, 1); }, isle && JSON.stringify({ isle1: isle }));
  p.load2 = async () => { await p.goto(url); await p.waitForFunction(() => window.sec && FW.test); }; await p.load2(); return p;
}
async function waking(b) {
  const p = await open(b), go = () => p.click("#go"), on = () => p.evaluate(() => FW.story.on()); await go(); assert(await on(), "a new player wakes up first"); assert.equal(await p.evaluate(() => (sec(1), FW.story.line())), "You wake up in a sweat."); assert.equal(await p.evaluate(() => FW.player.pl.down), true, "lying down");
  await p.keyboard.press("Space"); assert.match(await p.textContent("#c-say"), /Lava/); await p.evaluate(() => sec(1)); await p.click("#cine", { position: { x: 300, y: 300 } }); assert.match(await p.textContent("#c-say"), /never seen/, "a tap brings the next line");
  const at = await p.evaluate(() => { const a = FW.player.pl.pos.toArray(); FW.player.keys && (FW.player.keys.KeyW = true); sec(1); return [a, FW.player.pl.pos.toArray()]; }); assert.deepEqual(at[0], at[1], "nobody walks during a scene"); await p.evaluate(() => FW.player.keys && (FW.player.keys.KeyW = false));
  assert.equal(await p.evaluate(() => { let t = 0; while (FW.story.on() && t < 60) { sec(0.5); t += 0.5; } return t < 25; }), true, "the opening ends by itself in good time"); assert(await p.evaluate(() => (sec(0.2), FW.lesson.on())), "then the first lesson"); const s = await p.evaluate(() => { FW.lesson.skip(); sec(2); return { mode: FW.test.S.mode, down: FW.player.pl.down, lie: FW.player.pl.lie < 0.05, rise: FW.boss.B.rise, safe: FW.test.S.safe, clock: FW.test.save.clock, hidden: document.getElementById("cine").hidden }; });
  assert.deepEqual(s, { mode: "play", down: false, lie: true, rise: 0, safe: true, clock: 0, hidden: true }); await p.load2(); await go(); assert(!(await on()), "only once"); await p.load2(); await p.fill("#name", "Test"); await go(); await p.waitForFunction(() => window.sec && FW.test && FW.story.on(), null, { timeout: 9000 }).catch(() => assert.fail("the name Test always sees it"));
  await p.keyboard.press("Escape"); assert(!(await on()), "Escape skips"); await p.keyboard.press("Escape"); assert.equal(await p.evaluate(() => FW.test.S.mode), "play");
  // A guardian's ending says how long it is only as it starts. The scene has to wait for all of it.
  assert.deepEqual(await p.evaluate(() => { const shot = { hold: true, sec: 1, eye: [0, 3, 3], look: [0, 1, 0], start: () => { shot.sec = 3; } }; FW.story.play([shot], () => {}); sec(2.5); const mid = FW.story.on(); sec(1); return [mid, FW.story.on()]; }), [true, false], "an ending plays to its end"); await p.context().close(); console.log("waking up ok");
}
async function fall(b, LV, how) {
  const p = await open(b, { top: LV, tide: LV, stage: 4, told: [0], armour: "plate", armours: ["cloth", "plate"] }, undefined, LV > 5); await p.click("#go");
  const r = await p.evaluate(([LV, how]) => {
    const { S } = FW.test, B = FW.boss.B, seen = []; sec(1); FW.player.teleport(0, -70); sec(5); S.boss = { rift: FW.test.rifts[4].rift, hints: 0, errors: 0, seconds: 60 }; B.part = 2; B.state = "ask"; FW.boss.blow(); let g = 0, saved = null, t = 0;
    while (S.mode !== "end" && t < 60) { sec(0.25); t += 0.25; const l = FW.story.on() && FW.story.line(); if (l && l !== seen[seen.length - 1]) { seen.push(l); if (l === FW.story.FLOOR.tell[0]) { const q = JSON.parse(localStorage.getItem("fractura.save.v1")).isle1; saved = [q.top, q.told]; } if (how === "skip") FW.story.skip(); } if (B.state === "dying") g++; }
    return { t, seen, saved, state: B.state, dying: g, foes: FW.foes.list.length, panel: !document.getElementById("ending").hidden, cine: document.getElementById("cine").hidden, head: document.getElementById("e-head").textContent, want: [FW.story.FLOOR.last].concat(FW.story.FLOOR.tell.map((x) => x.say || x)) };
  }, [LV, how]);
  assert.equal(r.state, "dead"); assert(r.panel && r.cine, "the panel comes at the end"); assert.equal(r.head, `Level ${LV} cleared!`); assert.equal(r.foes, 0); assert.deepEqual(r.saved, [Math.min(LV > 5 ? 15 : 5, LV + 1), [0, LV]], "the win is saved before the story");
  if (how === "skip") { assert(r.t < 12, "skipping is quick: " + r.t); await p.context().close(); return; }
  assert.deepEqual(r.seen.slice(0, 4), r.want, "every line, in order"); assert(r.t < 34, "not too long: " + r.t); for (const l of r.want) assert(l.split(" ").length <= 15, "too wordy: " + l); assert(r.want.join(" ").split(" ").length <= 48, "too much to read on level " + LV);
  // Every line fits every screen, clear of the Skip button.
  for (const [w, h] of [[390, 844], [844, 390], [320, 568], [1000, 600]]) { await p.setViewportSize({ width: w, height: h }); const bad = await p.evaluate(() => { const F = FW.story.FLOOR, out = [], $ = (i) => document.getElementById(i), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; $("cine").hidden = false; $("c-line").classList.add("in"); [F.last].concat(F.tell).forEach((x) => { $("c-who").textContent = x.who || "The Necromancer"; $("c-say").textContent = x.say || x; const r = $("c-say").getBoundingClientRect(), n = $("c-who").getBoundingClientRect(), k = $("c-skip").getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || n.top < innerHeight * 0.35 || hit(n, k) || k.width < 44 || k.height < 44) out.push([innerWidth, x.say || x]); }); $("cine").hidden = true; return out; }); assert.deepEqual(bad, []); }
  await p.context().close(); console.log(`level ${LV}: ${r.want.join(" ").split(" ").length} words, ${r.t.toFixed(0)} s`);
}
(async () => {
  const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), jobs = [() => waking(b)]; for (const l of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) for (const how of ["watch", "skip"]) jobs.push(() => fall(b, l, how));
  const only = process.env.ONLY; const list = only ? jobs.slice(+only, +only + 1) : jobs; await Promise.all([0, 1].map(async () => { while (list.length) await list.shift()(); })); assert.deepEqual(errs, []); console.log("story ok"); await b.close();
})().catch((e) => { console.error("FAIL", String(e.stack).slice(0, 900)); process.exit(1); });
