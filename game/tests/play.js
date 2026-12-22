/* Plays the whole 3D game in headless Chromium with real clicks, making deliberate mistakes on the way.
   Two halves run side by side: the four gates from a new save, and the Titan from a save that has just reached it.
   Run: node game/tests/play.js [folder for screenshots]
   Needs Playwright (npm i -g playwright). */
const cp = require("child_process"), path = require("path"), http = require("http"), fs = require("fs"), assert = require("assert");
let pw; try { pw = require("playwright"); } catch (e) { pw = require(path.join(cp.execSync("npm root -g").toString().trim(), "playwright")); }
const root = path.join(__dirname, ".."), shots = process.argv[2];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "Content-Type": TYPES[path.extname(f)] || "text/plain" }); r.end(d); }); });
async function session(part, url) {
  const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  if (part === "titan") await p.addInitScript(() => { if (!localStorage.getItem("fractura.save.v1")) localStorage.setItem("fractura.save.v1", JSON.stringify({ isle1: { stage: 4, boons: ["wave"], streak: 2 } })); });
  await p.addInitScript(() => { const t = setInterval(() => { if (window.FW) { FW.manual = true; if (FW.test) clearInterval(t); } }, 1); });    // step time by hand, so runs do not depend on machine speed
  p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  const run = (n) => p.evaluate((k) => { for (let i = 0; i < k; i++) FW.test.tick(1 / 30); }, n), ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { if (!shots) return; await ev(() => FW.test.render()); await p.screenshot({ path: path.join(shots, n + ".png") }); };
  const mode = () => ev(() => FW.test.S.mode), say = () => p.textContent("#fsay");
  const screen = (x, y, z) => ev(([x, y, z]) => { const v = new THREE.Vector3(x, y, z).project(FW.test.camera); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; }, [x, y, z]);
  const inView = ([x, y]) => x > 30 && x < 1250 && y > 90 && y < 600;
  // Click a world position the way a player would. If it is off screen, click toward it first.
  async function click(x, y, z) { for (let i = 0; i < 14; i++) { const s = await screen(x, y, z); if (inView(s)) { await p.mouse.click(s[0], s[1]); return; } const h = await ev(() => FW.player.pl.pos.toArray()), k = 5 / Math.max(5, Math.hypot(x - h[0], z - h[2])), t = await screen(h[0] + (x - h[0]) * k, 0, h[2] + (z - h[2]) * k); await p.mouse.click(Math.max(40, Math.min(1240, t[0])), Math.max(100, Math.min(590, t[1]))); await run(25); } assert.fail(`never saw ${x},${z}`); }
  const until = async (f, what, a, n) => { for (let i = 0; i < (n || 60); i++) { if (await ev(f, a)) return; await run(5); } assert.fail("timed out: " + what + " at " + await ev(() => JSON.stringify([FW.test.S, FW.player.pl.pos, FW.boss.B.state]))); };
  async function mine(i) {                                             // break crystals until the anvil is lit
    for (let k = 0; k < 14 && await ev(() => FW.test.S.embers < 3); k++) { const o = await ev((i) => { const pl = FW.player.pl.pos, l = FW.test.ores.filter((o) => o.live && o.i === i).sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z)); return l[0] && [l[0].x, l[0].z]; }, i); assert(o, "ran out of crystals in court " + i); await click(o[0], 0.7, o[1]); await run(75); }
    assert.equal(await ev(() => FW.test.S.embers), 3, "embers in court " + i); await run(30);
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
  if (part === "gates") {
  // Drag turns the camera and must not walk; scroll zooms.
  const c0 = await ev(() => [FW.player.cam.yaw, FW.player.cam.wantDist, FW.player.pl.pos.x]); await p.mouse.move(600, 300); await p.mouse.down(); await p.mouse.move(700, 300, { steps: 4 }); await p.mouse.up(); await p.mouse.wheel(0, -300); await run(5);
  const c1 = await ev(() => [FW.player.cam.yaw, FW.player.cam.wantDist, FW.player.pl.pos.x]); assert(Math.abs(c1[0] - c0[0]) > 0.3 && c1[1] < c0[1] && Math.abs(c1[2] - c0[2]) < 0.1, "drag and scroll: " + [c0, c1]); await p.mouse.wheel(0, 300);
  // A cold anvil explains itself.
  const a0 = await ev(() => FW.test.rifts[0].at.toArray()); await click(a0[0], 1, a0[2]); await run(80); assert.equal(await mode(), "play"); assert(/cold/.test(await p.textContent("#tip"))); let clean = 0;
  for (let i = 0; i < 4; i++) {
    await mine(i); await shot(`court-${i}`); await toAnvil(i); const how = ["gems", "double", "", ""][i];
    const r = await build(i, how); await run(30); if (i === 3) { await p.click("#f-hint"); assert((await p.textContent("#fboon")) === ""); }
    await solve(r, i === 0); await run(60); await shot(`gate-${i}`); await run(120);
    if (i === 1 || i === 2) { assert.equal(await mode(), "boon", "no-help solve should offer a power"); clean++; await shot("boons"); await p.click("#b-list button"); } assert.equal(await mode(), "play", "help used: straight back to play, no penalty screen"); await run(10);
    const n = await ev((i) => { const I = FW.realm.ISLES[i + 1], d = FW.realm.ISLES[i].dir, q = FW.realm.nearest(I.x - d[0] * (I.r - 4), I.z - d[1] * (I.r - 4), 6); return q; }, i);
    for (let k = 0; k < 12 && !(await ev(([x, z]) => Math.hypot(FW.player.pl.pos.x - x, FW.player.pl.pos.z - z) < 2, n)) && await mode() === "play"; k++) { await click(n[0], 0, n[1]); await run(60); } console.log(`gate ${i + 1}: ${r.variant}, answer ${r.answer}, crossed on foot`);
  }
  assert.equal(await ev(() => FW.test.save.boons.length), clean); const m = await ev(() => { const m = FracturaMastery.state(); return [m.history.length, m.isle1.stage, m.coins]; }); assert.deepEqual(m.slice(0, 2), [4, 4]); assert(m[2] > 0); await until(() => FW.boss.B.state !== "asleep", "titan wakes when you walk in");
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
  // Nobody can leave the stone: run at every edge.
  for (const [x, z] of [[-1, 0], [0, 1], [0, -1], [1, 0]]) { await ev(([x, z]) => { const { pl } = FW.player; for (let k = 0; k < 90; k++) { pl.vel.set(x * 14, 0, z * 14); pl.stun = 0.2; FW.test.tick(1 / 30); } }, [x, z]); assert(await ev(() => { const q = FW.player.pl.pos; return FW.realm.canWalk(q.x, q.z); }), "left the walkable floor"); }
  // The Ledger in the Training Grounds sees the same save.
  await p.goto(url.replace("index", "practice") + "#ledger"); assert(/1 Rift/.test(await p.textContent("#ledger")), "ledger shows progress");
  }
  assert.deepEqual(errs.filter((e) => !/ERR_/.test(e)), []); console.log(part, "ok", Math.round((Date.now() - t0) / 1000) + "s"); await b.close();
}
(async () => {
  await new Promise((r) => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/index.html`; await Promise.all([session("gates", url), session("titan", url)]); console.log("PLAY_OK"); srv.close();
})().catch((e) => { console.error("FAIL", e.message.split("\n").slice(0, 6).join("\n"), (e.stack || "").split("\n").filter((l) => /play\.js/.test(l)).slice(0, 3).join("\n")); process.exit(1); });
