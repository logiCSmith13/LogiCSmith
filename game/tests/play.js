/* Plays the whole 3D isle in headless Chromium, with deliberate mistakes.
   Run: node game/tests/play.js [folder for screenshots]
   Needs Playwright (npm i -g playwright). */
const cp = require("child_process"), path = require("path"), http = require("http"), fs = require("fs"), assert = require("assert");
let pw; try { pw = require("playwright"); } catch (e) { pw = require(path.join(cp.execSync("npm root -g").toString().trim(), "playwright")); }
const root = path.join(__dirname, ".."), shots = process.argv[2];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "Content-Type": TYPES[path.extname(f)] || "text/plain" }); r.end(d); }); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/index.html`;
  const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  const run = (n) => p.evaluate((k) => { for (let i = 0; i < k; i++) FW.test.tick(1 / 30); }, n);
  const shot = async (n) => { if (!shots) return; await p.evaluate(() => window.FW && FW.test.render()); await p.screenshot({ path: path.join(shots, n + ".png") }); };
  const mode = () => p.evaluate(() => FW.test.S.mode), manual = () => p.evaluate(() => { FW.manual = true; });
  // Walk with the real keys: steer by turning the camera toward a target and holding W, hopping when stuck.
  async function walk(x, z, within) {
    await p.keyboard.down("w"); let ok = false;
    for (let i = 0; i < 220 && !ok; i++) ok = await p.evaluate(([x, z, w]) => { const { pl, cam } = FW.player; cam.yaw = Math.atan2(pl.pos.x - x, pl.pos.z - z); const a = pl.pos.clone(); for (let k = 0; k < 4; k++) FW.test.tick(1 / 30); if (a.distanceTo(pl.pos) < 0.1) pl.jumpQ = 0.14; return Math.hypot(pl.pos.x - x, pl.pos.z - z) < w; }, [x, z, within || 1]);
    await p.keyboard.up("w"); await run(6); assert(ok, `could not walk to ${x},${z}; at ` + await p.evaluate(() => JSON.stringify(FW.player.pl.pos)));
  }
  const at = (i) => p.evaluate((i) => { const a = FW.test.rifts[i].at; return [a.x, a.y, a.z]; }, i);
  const say = () => p.textContent("#fsay");
  async function build(i, { wrongFirst } = {}) {
    const r = await p.evaluate((i) => FW.test.rifts[i].rift, i);
    if (wrongFirst) { await p.click('.frow[data-row=a] [data-d="1"]'); await p.click('.frow[data-row=b] [data-d="1"]'); await p.click("#f-reforge"); assert(/TIMES|tag/.test(await say()), "nudge: " + await say()); await p.click('.frow[data-row=a] [data-d="-1"]'); await p.click('.frow[data-row=b] [data-d="-1"]'); }
    for (const row of r.rows) { for (let k = 0; k < row.units; k++) await p.click(`.frow[data-row=${row.key}] [data-d="1"]`); if (row.extra) await p.click(`.frow[data-row=${row.key}] .ex`); }
    await run(30);
    for (const k of r.knowns) { const on = p.locator(".ntag.on"); if (!(await on.count()) || (await on.textContent()) !== k.label) await p.locator(".ntag", { hasText: k.label }).first().click(); await p.click(`[data-slot="${k.target}"]`); }
    await run(2); await shot(`model-${i}`); await p.click("#f-reforge"); assert(/true/.test(await say()), `model ${i} rejected: ` + await say()); return r;
  }
  async function solve(steps, trap) {
    for (const s of steps) {
      if (trap && s.traps.length) { for (const c of String(s.traps[0].v)) await p.keyboard.press(c); await p.keyboard.press("Enter"); const t = await say(); assert(t && !/\{/.test(t) && !/^Not yet/.test(t), "trap message: " + t); await shot("trap"); trap = false; }
      for (const c of String(s.a)) await p.click(`#fpad button:text-is("${c}")`); await p.click("#fpad .ok"); await run(2);
    }
  }
  await p.goto(url); await manual(); await run(40); await shot("title"); await p.click("#go"); await run(50); await shot("start");
  // Mine real ore with the hammer key.
  const o = await p.evaluate(() => { const q = FW.test.ores[1].o.position; return [q.x, q.z]; }); await walk(o[0], o[1], 1.25); await p.keyboard.press("f"); await run(15); assert.equal(await p.evaluate(() => FW.test.S.bag), 3, "ore gives three blocks");
  for (let i = 0; i < 4; i++) {
    const a = await at(i); await walk(a[0], a[2] + 5, 1); await walk(a[0], a[2] + 2.4, 0.8); await shot(`anvil-${i}`);
    assert(await p.isVisible("#act"), "no anvil prompt at " + i); await p.keyboard.press("e"); await run(45); assert.equal(await mode(), "forge");
    const r = await build(i, { wrongFirst: i === 0 }); await run(30); await solve(r.steps, i < 3); await run(60); await shot(`bridge-${i}`); await run(90);
    assert.equal(await mode(), "decode"); await shot(`decode-${i}`); await p.click("#d-go"); await run(20);
    const n = await p.evaluate((i) => { const q = FW.terrain.ISLES[i + 1]; return [q.x, q.z + q.r - 1]; }, i), cells = await p.evaluate((i) => FW.terrain.bridgeCells(i).filter((c, k) => k % 3 === 1).filter((c, k) => k % 3 === 0).map((c) => [c.x, c.z]), i);
    for (const c of cells) await walk(c[0], c[1], 0.7); await walk(n[0], n[1], 1); console.log(`bridge ${i + 1}: ${r.variant}, answer ${r.answer}, crossed on foot`);
  }
  // Boss.
  const a = await at(4); await walk(a[0], a[2] + 3, 1); await run(30); assert.equal(await p.evaluate(() => FW.boss.B.state), "guard"); await shot("boss"); await walk(a[0], a[2] + 2.4, 0.8); await p.keyboard.press("e"); await run(45);
  const r = await build(4); const parts = [[], r.steps.slice(0, 2), r.steps.slice(2)];
  for (let ph = 0; ph < 3; ph++) {
    if (ph) { await walk(a[0] - 3, a[2], 1.2); await walk(a[0], a[2] + 2.4, 0.8); await p.keyboard.press("e"); await run(45); assert.equal(await mode(), "forge"); await shot(`boss-steps-${ph}`); await solve(parts[ph], ph === 2); }
    await run(70); assert.equal(await p.evaluate(() => FW.boss.B.state), "down", "titan should be down in phase " + ph);
    if (!ph) { await run(60); const z = await p.evaluate(() => { const { pl } = FW.player, c = FW.boss.corePos(); FW.player.teleport(c.x + 5, pl.pos.y, c.z); return pl.pos.x; }); let moved = false; for (let k = 0; k < 90 && !moved; k++) { await run(1); moved = await p.evaluate(() => FW.player.pl.stun > 0); } assert(moved, "standing still in a shock ring should shove the player"); await shot("ring"); void z; await run(40); }
    for (let k = 0; k < 9; k++) { const c = await p.evaluate(() => { if (FW.boss.B.state !== "down") return null; const c = FW.boss.corePos(); FW.player.teleport(c.x + 2.4, FW.terrain.ISLES[4].y, c.z); return 1; }); if (!c) break; await p.keyboard.press("f"); await run(14); if (ph === 0 && k === 0) await shot("core"); }
    assert.equal(await p.evaluate(() => FW.boss.B.hp), 2 - ph); await run(50);
  }
  await run(40); assert.equal(await mode(), "decode"); await shot("boss-decode"); await p.click("#d-go"); await run(5); assert(await p.isVisible("#ending")); await shot("ending");
  const s = await p.evaluate(() => { const m = FracturaMastery.state(); return { rifts: m.history.length, exam: m.examSolves, coins: m.coins, tide: m.isle1.tide }; }); assert.equal(s.rifts, 5); assert.equal(s.tide, 2); console.log("save", JSON.stringify(s));
  // Next tide starts itself; menu, shop, falling.
  await p.click("#e-go"); await p.waitForFunction(() => window.FW && FW.test && FW.test.S.mode === "play"); await manual(); await run(10);
  await p.keyboard.press("Escape"); await p.click("#skins button:nth-child(2)"); await shot("menu"); assert.equal(await p.evaluate(() => FracturaMastery.state().isle1.skin), "tide"); await p.click("#m-close");
  await p.evaluate(() => { FW.player.pl.pos.set(30, 3, 5); FW.player.pl.onGround = false; }); await run(70); assert(await p.evaluate(() => FW.player.pl.pos.x < 12 && FW.player.pl.onGround), "falling returns you to safe ground");
  // The Ledger in the Training Grounds sees the same save.
  await p.goto(url.replace("index", "practice") + "#ledger"); assert(/5 Rifts/.test(await p.textContent("#ledger")), "ledger shows isle progress"); await shot("ledger");
  assert.deepEqual(errs.filter((e) => !/fonts\.g|ERR_/.test(e)), []); console.log("PLAY_OK"); await b.close(); srv.close();
})().catch((e) => { console.error("FAIL", e.message.split("\n").slice(0, 6).join("\n"), (e.stack || "").split("\n").filter((l) => /play\.js/.test(l)).slice(0, 3).join("\n")); process.exit(1); });
