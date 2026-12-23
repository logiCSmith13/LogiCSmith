/* Damaged, edited or older saves must never stop the game from opening, and nothing typed or saved may run as code. */
const path = require("path"), cp = require("child_process");
const pw = require(path.join(cp.execSync("npm root -g").toString().trim(), "playwright")), G = "file://" + path.resolve(__dirname, "../index.html"), X = '<img src=x onerror="window.__ran=1">';
const SAVES = { "unknown gear": { isle1: { weapon: "gone", weapons: ["gone"], armour: "gone", armours: "gone", skin: "gone", owned: null } }, "text for numbers": { coins: "x", xp: "x" }, "level too high": { isle1: { tide: 99, stage: 77 } }, "unknown questions": { isle1: { plan: [["zz", "zz"]] }, history: [{ kind: "gone" }] }, "not a save": "not json", "unknown school level": { isle1: { grade: 99, top: 2 } }, "school level as text": { isle1: { grade: "constructor", plan: "x", runs: "x" } }, "code as school level": { isle1: { grade: X, plan: [[X, X], [X, X], [X, X], [X, X]] } }, "damaged primary 5": { isle1: { grade: 5, p5: "x", stage: 2, runs: { 1: "x", 2: null }, plan: [["mine", "mirror"], 3, null, "x"] } }, "damaged primary 5 lists": { isle1: { grade: "5", p5: { bag: "x", drawn: [1] } } }, "a list for a save": { isle1: [1, 2] }, "code in every field": { coins: X, xp: X, isle1: { weapon: X, weapons: [X], armour: X, armours: [X], moves: [X], boons: [X], found: { [X]: X }, relics: X } } };
(async () => {
  const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), todo = Object.entries(SAVES), bad = [];
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) {
    const [name, v] = todo.shift(), p = await (await b.newContext()).newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript((s) => { localStorage.setItem("fractura.save.v1", s); setInterval(() => { if (window.FW) FW.manual = true; }, 1); }, typeof v === "string" ? v : JSON.stringify(v)); await p.goto(G);
    const ok = await p.waitForFunction(() => window.FW && FW.test, null, { timeout: 20000 }).then(() => true, () => false);
    if (ok) { await p.evaluate(() => { document.getElementById("go").click(); for (let i = 0; i < 20; i++) FW.test.tick(1 / 30); }).catch((e) => errs.push(e.message)); await p.waitForTimeout(200); }
    const ran = await p.evaluate(() => !!window.__ran); if (!ok || errs.length || ran) bad.push(`${name}: opened ${ok}, code ran ${ran}, ${errs[0] || "no error"}`); await p.context().close();
  } })); await b.close(); console.log(bad.length ? "FAIL\n" + bad.join("\n") : `saves ok (${Object.keys(SAVES).length} damaged saves open)`); process.exit(bad.length ? 1 : 0);
})();
