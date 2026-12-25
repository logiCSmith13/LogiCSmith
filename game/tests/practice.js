/* Solves every 2D Training Grounds puzzle type in a browser. Run: node game/tests/practice.js */
const cp = require("child_process"), path = require("path"), assert = require("assert");
let pw; try { pw = require("playwright"); } catch (e) { pw = require(path.join(cp.execSync("npm root -g").toString().trim(), "playwright")); }
(async () => {
  const b = await pw.chromium.launch(), p = await b.newPage(), errs = []; p.setDefaultTimeout(5000); p.on("pageerror", (e) => errs.push(e.message));
  await p.route(/fonts\.g/, (r) => r.abort()); await p.goto("file://" + path.join(__dirname, "../practice.html"));
  const btn = (n) => p.locator("#rift-area").getByRole("button", { name: n, exact: true }); let n = 0, typed = 0;
  for (const h of await p.evaluate(() => FracturaProblems.ORDER)) for (let k = 0; k < 4; k++) {
    await p.evaluate((h) => Fractura.startRift(h), h); const r = await p.evaluate(() => JSON.parse(JSON.stringify(Fractura.S.rift)));
    if (r.mode === "builder") {
      for (const [i, row] of r.rows.entries()) { const e = p.locator("#rift-area .row").nth(i); for (let u = 0; u < row.units; u++) await e.getByText("+ block").click(); if (row.extra) await e.getByText("+ extra").click(); }
      if (r.knowns.length) { await btn("Check").click(); assert(/Not yet/.test(await p.textContent("#feedback"))); }
      for (const c of r.knowns) { await p.locator(".chip", { hasText: c.label }).click(); await (c.target === "total" ? p.locator(".bracket") : p.locator(".blk.extra")).click(); }
      await btn("Check").click();
    } else if (r.mode === "split") {
      const s = r.split; await p.fill(".split-ctl input", String(s.b)); await btn("🔪 Split").click(); for (let i = 0; i < s.a; i++) await p.locator(".part").nth(i).click();
      await p.getByRole("button", { name: /Next: split/ }).click(); await p.fill(".split-ctl input", String(s.d)); for (let i = s.a; i < s.b; i++) for (let j = 0; j < s.c; j++) await p.locator(".part").nth(i).locator(".sub").nth(j).click(); await btn("Check").click();
    } else if (r.mode === "scanner") { await p.locator("input[type=range]").fill(String(r.answer)); await btn("📡 Scan").click(); await btn("🔒 Lock in").click(); }
    else if (r.mode === "recipe") { for (const t of r.recipe.need) await p.locator(".tile").getByText(t, { exact: true }).or(p.locator(`.tile:text-is("${t}")`)).first().click(); await btn("Check").click(); }
    for (const s of r.steps) {                                  // the whole equation is typed; a wrong answer is refused first
      const bx = await p.evaluate((s) => FracturaEquation.of(s).boxes, s), at = (i) => p.locator(`.step.active [data-box="${i}"]`), put = (i, v) => (bx[i].t === "num" ? at(i).fill(String(v)) : at(i).selectOption(v));
      for (let i = 0; i < bx.length; i++) await put(i, bx[i].v); if (s === r.steps[0]) { await put(bx.length - 1, s.a + 1000); await at(bx.length - 1).press("Enter"); assert(await p.locator(".step.active .bad").count(), h + ": the wrong box is marked"); await put(bx.length - 1, s.a); }
      if (bx.length > 1) typed++; await at(bx.length - 1).press("Enter");
    }
    assert(await p.isVisible("#screen-decode"), h + " did not finish"); n++;
  }
  assert.deepEqual(errs, []); assert(typed > 30, "practice asks for equations"); console.log(`PRACTICE_OK ${n} puzzles, ${typed} equations`); await b.close();
})().catch((e) => { console.error("FAIL", e.message.split("\n").slice(0, 4).join("\n")); process.exit(1); });
