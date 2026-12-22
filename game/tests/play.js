/* Plays the whole 3D game in headless Chromium with real clicks, making deliberate mistakes on the way.
   Four sessions run side by side, each from its own save: gates 1 and 2, gates 3 and 4, the second tide (angles), and the Titan.
   Run: node game/tests/play.js [folder for screenshots]
   Needs Playwright (npm i -g playwright). */
const cp = require("child_process"), path = require("path"), http = require("http"), fs = require("fs"), assert = require("assert");
let pw; try { pw = require("playwright"); } catch (e) { pw = require(path.join(cp.execSync("npm root -g").toString().trim(), "playwright")); }
const root = path.join(__dirname, ".."), shots = process.argv[2];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "Content-Type": TYPES[path.extname(f)] || "text/plain" }); r.end(d); }); });
async function session(part, url) {
  const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  const save = { titan: { stage: 4, boons: ["wave"], streak: 2 }, late: { stage: 2 }, tide2: { tide: 2 } }[part]; if (save) await p.addInitScript((sv) => { if (!localStorage.getItem("fractura.save.v1")) localStorage.setItem("fractura.save.v1", JSON.stringify({ isle1: sv })); }, save);
  await p.addInitScript(() => { const t = setInterval(() => { if (window.FW) { FW.manual = true; if (FW.test) clearInterval(t); } }, 1); });    // step time by hand, so runs do not depend on machine speed
  p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  const run = (n) => p.evaluate((k) => { for (let i = 0; i < k; i++) FW.test.tick(1 / 30); }, n), ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { if (!shots) return; await ev(() => FW.test.render()); await p.screenshot({ path: path.join(shots, n + ".png") }); };
  const mode = () => ev(() => FW.test.S.mode), say = () => p.textContent("#fsay");
  const screen = (x, y, z) => ev(([x, y, z]) => { const v = new THREE.Vector3(x, y, z).project(FW.test.camera); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; }, [x, y, z]);
  const inView = ([x, y]) => x > 30 && x < 1250 && y > 90 && y < 600;
  // Click a world position the way a player would. If it is off screen, click toward it first.
  async function click(x, y, z) { for (let i = 0; i < 14; i++) { const s = await screen(x, y, z); if (inView(s)) { await p.mouse.click(s[0], s[1]); return; } const h = await ev(() => FW.player.pl.pos.toArray()), k = 5 / Math.max(5, Math.hypot(x - h[0], z - h[2])), t = await screen(h[0] + (x - h[0]) * k, 0, h[2] + (z - h[2]) * k); await p.mouse.click(Math.max(40, Math.min(1240, t[0])), Math.max(100, Math.min(590, t[1]))); await run(25); } await shot("lost"); assert.fail(`never saw ${x},${z} ` + JSON.stringify([await screen(x, y, z), await ev(() => [FW.player.pl.pos.toArray(), FW.player.pl.path, FW.player.cam.yaw, FW.test.S.mode])])); }
  const until = async (f, what, a, n) => { for (let i = 0; i < (n || 60); i++) { if (await ev(f, a)) return; await run(5); } assert.fail("timed out: " + what + " at " + await ev(() => JSON.stringify([FW.test.S, FW.player.pl.pos, FW.boss.B.state]))); };
  async function mine(i) {                                             // break crystals until the anvil is lit
    for (let k = 0; k < 14 && await ev(() => FW.test.S.embers < 3); k++) { const o = await ev((i) => { const pl = FW.player.pl.pos, l = FW.test.ores.filter((o) => o.live && o.i === i).sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z)); return l[0] && [l[0].x, l[0].z]; }, i); assert(o, "ran out of crystals in court " + i); await click(o[0], 0.7, o[1]); await run(75); }
    assert.equal(await ev(() => FW.test.S.embers), 3, "embers in court " + i); await run(30);
  }
  // The other three activities, played with clicks and rolls like a child would.
  const here = () => ev(() => { const S = FW.test.S, q = FW.quests.Q[FW.test.save.stage], pl = FW.player.pl, near = FW.foes.list.filter((n) => n.live && n.rise >= 1).map((n) => ({ x: n.x, z: n.z, up: n.K.up, d: Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z), wind: n.st === "wind" || n.st === "lunge", kind: n.kind })).sort((a, b) => a.d - b.d); return { ready: S.ready, mode: S.mode, hp: S.hp, foe: near[0], threat: near.some((n) => n.wind && n.d < 3), roll: pl.rollCd <= 0, busy: !!pl.target, inside: q.kind === "storm" && Math.hypot(pl.pos.x - q.x, pl.pos.z - q.z) < q.rad - 0.4, circle: [q.x, q.z], beacon: q.kind === "relay" ? q.items.filter((o) => !o.on).map((o) => [o.x, o.z, Math.hypot(o.x - pl.pos.x, o.z - pl.pos.z)]).sort((a, b) => a[2] - b[2])[0] : null }; });
  async function fight(i, act) {
    const t1 = await ev(() => FW.test.S.time); let falls = 0, frames = 0, low = 5, was = "play"; const strike = async (f) => { const s = await screen(f.x, f.up, f.z); if (inView(s)) await p.mouse.click(s[0], s[1]); else await click(f.x, 0, f.z); };
    for (; frames < 6000; frames += 6) {
      const h = await here(); if (h.ready) break; low = Math.min(low, h.hp); if (h.mode === "cut" && was !== "cut") falls++; was = h.mode; if (h.mode === "play") { if (h.threat && h.roll) await p.keyboard.press("Space"); else if (act === "relay" && h.beacon) await click(h.beacon[0], 1.4, h.beacon[1]); else if (act === "storm" && !h.inside) { if (!h.busy || frames % 30 === 0) await click(h.circle[0], 0, h.circle[1]); } else if (h.foe && (act === "horde" || h.foe.d < 3)) await strike(h.foe); else if (act === "horde") { const I = await ev((i) => [FW.realm.ISLES[i].x, FW.realm.ISLES[i].z], i); await click(I[0] + 1, 0, I[1] + 1); } }
      if (frames === 240) await shot(`${part}-${act}`); await run(6);
    }
    assert(await ev(() => FW.test.S.ready), `${act} never finished in court ${i}: ` + JSON.stringify(await here())); console.log(`${part} ${act}: ${Math.round(await ev(() => FW.test.S.time) - t1)} s of play, knocked down ${falls} times, lowest health ${low}`); await run(40);
  }
  const doAct = async (i) => { const act = await ev((i) => FW.test.COURTS[i].act, i); if (act === "mine") await mine(i); else await fight(i, act); };
  async function relic(i) { for (let k = 0; k < 8; k++) { const q = await ev((i) => { const r = FW.quests.relics.find((r) => r.i === i && r.live); return r && [r.x, r.z]; }, i); if (!q) break; await click(q[0], 1.5, q[1]); await run(50); } assert(await ev((i) => FW.test.save.shards.includes(i), i), "relic in court " + i + JSON.stringify(await ev(() => [FW.test.S.mode, FW.player.pl.pos.toArray(), FW.player.pl.path, FW.player.cam.yaw]))); }
  async function setUp(i, r) {                                         // the hands-on half of the three kits
    const err = () => ev(() => FW.forge.cur().errors); await p.click("#f-reforge"); assert(await say(), "says what to do");
    if (r.kind === "swap") { assert.equal(await err(), 0, "looking is free"); await p.click('[data-row=swap] [data-d="1"]'); await run(12); await shot("swap"); }
    if (r.kind === "tank") { assert.equal(await err(), 1); for (const [k, n] of [["L", r.v.L - 1], ["W", r.v.W - 1], ["h", r.v.h]]) for (let q = 0; q < n; q++) await p.click(`[data-row=${k}] [data-d="1"]`); await run(12); await shot("tank"); }
    if (r.kind === "beam") { assert.equal(await err(), 0); await p.click(`[data-rule=${r.v.rule}]`); await run(12); await shot("beam"); }
    await p.click("#f-reforge"); await run(4);
  }
  async function cross(i, r) {                                         // rune stones: one wrong step, then right ones
    assert(await ev(() => !!FW.quests.run()), "stones up"); await run(30); await shot("stones"); let slip = true;
    for (const s of r.steps) for (let k = 0; k < 14; k++) {
      const at = await ev(() => FW.quests.run() && FW.quests.run().step); if (at === null || at > r.steps.indexOf(s)) break; const t = await ev(([a, bad]) => { const q = FW.quests.run().plates.find((p) => !p.off && (bad ? p.n !== a : p.n === a)), pl = FW.player.pl.pos, d = Math.hypot(q.x - pl.x, q.z - pl.z); return [q.x, q.z, d, q.armed]; }, [s.a, slip]);
      if (t[2] < 1 && !t[3]) { const I = await ev((i) => [FW.realm.ISLES[i].x, FW.realm.ISLES[i].z], i), k2 = 2.6 / Math.max(1, Math.hypot(I[0] - t[0], I[1] - t[1])); const w = await ev(([x, z]) => FW.realm.nearest(x, z, 6), [t[0] + (I[0] - t[0]) * k2 + 0.5, t[1] + (I[1] - t[1]) * k2]); await click(w[0], 0, w[1]); await run(35); continue; }
      const e0 = await ev(() => FW.quests.run().errors); if (r.steps.indexOf(s) % 2) await p.locator(".plate:not(.off)", { hasText: new RegExp("^" + s.a + "$") }).click(); else await click(t[0], 0.1, t[1]); await run(50); if (slip && await ev((e) => FW.quests.run().errors > e, e0)) { assert((await p.textContent("#r-say")).length > 10); await shot("stone-slip"); slip = false; }
    }
    assert(await ev(() => !FW.quests.run()), "crossed the stones");
  }
  async function toAnvil(i) { for (let k = 0; k < 6 && await mode() !== "forge"; k++) { const a = await ev((i) => FW.test.rifts[i].at.toArray(), i); await click(a[0], 1, a[2]); await run(80); } assert.equal(await mode(), "forge", "anvil " + i + " did not open"); await run(30); }
  const add = (k, d) => p.click(`.frow[data-row=${k}] [data-d="${d || 1}"]`), clearRow = async (k) => { while (+(await p.textContent(`.frow[data-row=${k}] output`))) await add(k, -1); };
  async function tags(r) { for (const k of r.knowns) { const on = p.locator(".ntag.on"); if (!(await p.locator(".ntag", { hasText: k.label }).count())) continue; if (!(await on.count()) || (await on.textContent()) !== k.label) await p.locator(".ntag", { hasText: k.label }).first().click(); await p.click(`[data-slot="${k.target}"]`); } }
  async function build(i, how) {
    const r = await ev((i) => FW.test.rifts[i].rift, i), errors = () => ev(() => FW.forge.cur().errors);
    if (how === "gems") {                                              // the mix-up a real player hit: one block per gem
      const u = r.rows[0]; for (let k = 0; k < 14; k++) await add("a"); assert.equal(await p.textContent(".frow[data-row=a] output"), "12"); assert(/plenty/.test(await say()), "cap must explain itself: " + await say()); await clearRow("a");
      await add("a"); await add("b"); await p.click("#f-reforge"); assert(/TIMES|tag/.test(await say()), "nudge: " + await say()); await clearRow("a"); await clearRow("b"); void u;
    }
    const f = how === "double" ? 2 : 1;                                // right ratio, too many blocks: must fuse, not fail
    for (const row of r.rows) { for (let k = 0; k < row.units * f; k++) await add(row.key); if (row.extra) await p.click(`.frow[data-row=${row.key}] .ex`); }
    await run(30); if (how !== "double") await tags(r); await run(2); await shot(`model-${i}`); await p.click("#f-reforge");
    if (f > 1) { assert(/right ratio/.test(await say()), "fuse: " + await say()); assert.equal(await errors(), 0, "a scaled model is not a mistake"); await run(30); await shot("fuse"); await run(50); assert.equal(+(await p.textContent(".frow[data-row=a] output")), r.rows[0].units); await tags(r); await p.click("#f-reforge"); }
    assert(/true/.test(await say()), `model ${i} rejected: ` + await say()); return r;
  }
  const facesShow = () => ev(() => Object.values(FW.forge.cur().meshes)[0].units[0].userData.face.material.map.image.getContext("2d") && FW.forge.cur().unitShown === true);
  async function solve(r, trap) {
    for (const s of r.steps) {
      if (!s.unit && r.steps.indexOf(s) < r.steps.findIndex((q) => q.unit)) assert(!(await facesShow()), "unit value shown too early");
      if (trap && s.traps.length) { for (const c of String(s.traps[0].v)) await p.keyboard.press(c); await p.keyboard.press("Enter"); const t = await say(); assert(t && !/\{/.test(t) && !/^Not yet/.test(t), "trap message: " + t); await shot("trap"); trap = false; }
      for (const c of String(s.a)) await p.click(`#fpad button:text-is("${c}")`); await p.click("#fpad .ok"); await run(2); if (s.unit && r.steps.indexOf(s) < r.steps.length - 1) assert(await facesShow(), "unit value should show after its own step");
    }
  }
  const t0 = Date.now(); await p.goto(url); await p.waitForFunction(() => window.FW && FW.test); await run(40); await shot("title"); await p.click("#go"); await run(60); await shot("start");
  if (part !== "titan") {
  if (part === "gates") {
  // Drag turns the camera and must not walk; scroll zooms.
  const c0 = await ev(() => [FW.player.cam.yaw, FW.player.cam.wantDist, FW.player.pl.pos.x]); await p.mouse.move(600, 300); await p.mouse.down(); await p.mouse.move(700, 300, { steps: 4 }); await p.mouse.up(); await p.mouse.wheel(0, -300); await run(5);
  const c1 = await ev(() => [FW.player.cam.yaw, FW.player.cam.wantDist, FW.player.pl.pos.x]); assert(Math.abs(c1[0] - c0[0]) > 0.3 && c1[1] < c0[1] && Math.abs(c1[2] - c0[2]) < 0.1, "drag and scroll: " + [c0, c1]); await p.mouse.wheel(0, 300);
  // A cold anvil explains itself.
  const a0 = await ev(() => FW.test.rifts[0].at.toArray()); await click(a0[0], 1, a0[2]); await run(80); assert.equal(await mode(), "play"); assert(/cold/.test(await p.textContent("#tip")));
  }
  const [from, to] = { gates: [0, 2], late: [2, 4], tide2: [0, 1] }[part]; let clean = 0;
  for (let i = from; i < to; i++) {
    await doAct(i); await shot(`court-${part}-${i}`); await relic(i); const r = await ev((i) => FW.test.rifts[i].rift, i), kind = r.kind || "model";
    if (kind === "path") { await cross(i, r); await run(60); } else {
      await toAnvil(i); if (kind === "model") await build(i, part === "gates" ? "gems" : ""); else await setUp(i, r); await run(30); if (part === "tide2") { await p.click("#f-hint"); assert((await p.textContent("#fboon")) === ""); }
      if (kind === "tank") { const st = r.steps; await solve({ steps: st.slice(0, 1) }); await run(5); await p.click("#f-leave"); await run(20); assert.equal(await mode(), "play"); await toAnvil(i); assert.equal(await ev(() => FW.forge.cur().step), 1, "stepping away keeps your place"); await solve({ steps: st.slice(1) }); } else await solve(r, i === 0 || kind === "swap"); await run(20); await shot(`${kind}-end`); await run(60); }
    await shot(`gate-${part}-${i}`); await run(120); const m = await mode(); if (m === "boon") { clean++; if (clean === 1) await shot("boons"); await p.click("#b-list button"); } if (part === "tide2") assert.equal(m, "play", "help used: straight back to play, no penalty screen"); if (kind === "swap") assert.equal(m, "boon", "one slip still earns a power"); assert.equal(await mode(), "play"); await run(10);
    const n = await ev((i) => { const I = FW.realm.ISLES[i + 1], d = FW.realm.ISLES[i].dir, q = FW.realm.nearest(I.x - d[0] * (I.r - 4), I.z - d[1] * (I.r - 4), 6); return q; }, i);
    for (let k = 0; k < 12 && !(await ev(([x, z]) => Math.hypot(FW.player.pl.pos.x - x, FW.player.pl.pos.z - z) < 2.5, n)) && await mode() === "play"; k++) { await click(n[0], 0, n[1]); await run(40); } console.log(`${part} gate ${i + 1}: ${kind}, answer ${r.answer}, crossed on foot`);
  }
  const m = await ev(() => { const m = FracturaMastery.state(); return [m.history.length, m.isle1.stage, m.isle1.boons.length, m.coins, m.isle1.shards.length]; }); assert.deepEqual(m.slice(0, 3), [to - from, to, clean]); assert(m[3] > 0); assert.equal(m[4], to - from); if (to === 4) await until(() => FW.boss.B.state !== "asleep", "titan wakes when you walk in");
  } else {
  const walk = await ev(() => { const I = FW.realm.ISLES[4]; return FW.realm.nearest(I.x + 2, I.z + 5, 4); }); await click(walk[0], 0, walk[1]); await run(60);
  // Boss: model → falls once → core. Then every number in one sitting → falls once → broken.
  await until(() => FW.boss.B.state === "guard" && FW.test.S.mode === "play", "titan guard"); await run(20); await shot("boss"); await toAnvil(4); const r = await build(4); await until(() => FW.boss.B.state === "down", "fall 1"); assert.equal(await ev(() => FW.boss.B.phase), 1); await run(10);
  let shoved = false; for (let k = 0; k < 160 && !shoved; k++) { await run(1); shoved = await ev(() => FW.player.pl.stun > 0); } assert(shoved, "standing still in a shock ring should shove the player"); await shot("ring");
  const beat = async (done) => { for (let k = 0; k < 40 && !(await ev(done)); k++) { const c = await ev(() => { const q = FW.boss.corePoint(); return q && q.toArray(); }); if (c && await mode() === "play") { const s = await screen(...c); if (inView(s)) await p.mouse.click(s[0], s[1]); else await click(c[0], 0, c[2] + 5); } await run(25); if (k === 3) await shot("core"); } };
  await beat(() => FW.boss.B.phase === 2 || FW.boss.B.state === "rising"); assert.equal(await ev(() => FW.boss.B.phase), 2);
  await until(() => FW.test.S.mode === "forge", "forge reopens by itself"); await run(30); await shot("boss-steps"); const falls = []; await ev(() => { window.falls = 0; const s = FW.boss.B; let was = s.state; const t = FW.test.tick; FW.test.tick = (d) => { t(d); if (s.state === "falling" && was !== "falling") { window.falls++; window.stepAtFall = FW.test.S.mode; } was = s.state; }; });
  for (let i = 0; i < r.steps.length; i++) { assert.equal(await mode(), "forge", "no interruption during the numbers"); assert.equal(await ev(() => FW.boss.B.state), "guard", "titan must stay up until the last number"); await solve({ steps: [r.steps[i]] }, i === 1); await run(20); } void falls;
  await until(() => FW.boss.B.state === "down", "fall 2"); assert.equal(await ev(() => window.falls), 1); await beat(() => FW.boss.B.state === "dead"); await run(30); await shot("break"); await run(80); assert.equal(await mode(), "end"); await shot("ending");
  const s = await ev(() => { const m = FracturaMastery.state(); return { rifts: m.history.length, exam: m.examSolves, coins: m.coins, tide: m.isle1.tide, boons: m.isle1.boons.length }; }); assert.equal(s.rifts, 1); assert.equal(s.tide, 2); assert.equal(s.boons, 0); console.log("save", JSON.stringify(s));
  // Next tide starts itself; menu and shop.
  await p.click("#e-go"); await p.waitForFunction(() => window.FW && FW.test && FW.test.S.mode === "play"); await run(10);
  await p.keyboard.press("Escape"); await p.click("#skins button:nth-child(2)"); await shot("menu"); assert.equal(await ev(() => FracturaMastery.state().isle1.skin), "tide"); await p.click("#m-close");
  // The frame-rate keeper: on a screen that can do 60 it sheds pixels until frames fit; on a screen capped at 30 it leaves the picture alone.
  const kept = await ev(() => { const G = FW.gfx, b0 = G.quality.budget, feed = (ms, n) => { for (let i = 0; i < n; i++) G.pace(ms); }; const screen = (ms) => { G.probe(16); while (G.probed(ms)); }; screen(33.3); feed(33.3, 120); const capped = G.quality.budget === b0; screen(16.7); feed(16.7, 200); const fine = G.quality.budget === b0; feed(33.3, 90); const cut = G.quality.budget / b0; localStorage.removeItem("fractura.sharp"); return { capped, fine, cut }; }); assert(kept.capped && kept.fine && kept.cut < 0.75, "pace: " + JSON.stringify(kept));
  // Nobody can leave the stone: run at every edge.
  for (const [x, z] of [[-1, 0], [0, 1], [0, -1], [1, 0]]) { await ev(([x, z]) => { const { pl } = FW.player; for (let k = 0; k < 90; k++) { pl.vel.set(x * 14, 0, z * 14); pl.stun = 0.2; FW.test.tick(1 / 30); } }, [x, z]); assert(await ev(() => { const q = FW.player.pl.pos; return FW.realm.canWalk(q.x, q.z); }), "left the walkable floor"); }
  // The Ledger in the Training Grounds sees the same save.
  await p.goto(url.replace("index", "practice") + "#ledger"); assert(/1 Rift/.test(await p.textContent("#ledger")), "ledger shows progress");
  }
  assert.deepEqual(errs.filter((e) => !/ERR_/.test(e)), []); console.log(part, "ok", Math.round((Date.now() - t0) / 1000) + "s"); await b.close();
}
(async () => {
  await new Promise((r) => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/index.html`; await Promise.all((process.env.ONLY ? process.env.ONLY.split(",") : ["gates", "late", "tide2", "titan"]).map((k) => session(k, url))); console.log("PLAY_OK"); srv.close();
})().catch((e) => { console.error("FAIL", e.message.split("\n").slice(0, 6).join("\n"), (e.stack || "").split("\n").filter((l) => /play\.js/.test(l)).slice(0, 3).join("\n")); process.exit(1); });
