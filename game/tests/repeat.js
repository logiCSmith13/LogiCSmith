/* Playing a level again must not bring the same boss question: another kind of question, or at least another story.
   Reloads each level the way "play again" does. Run: node game/tests/repeat.js */
const cp = require("child_process"), path = require("path"), assert = require("assert"), pw = require(path.join(cp.execSync("npm root -g").toString().trim(), "playwright")), url = "file://" + path.join(__dirname, "..", "index.html");
(async () => {
  const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), errs = [], out = [];
  await Promise.all([[4, 1], [5, 1], [6, 1], [4, 5], [6, 7], [4, 9], [5, 8], [6, 9], [4, 11], [5, 10], [6, 11], [4, 13], [5, 12], [6, 13], [5, 14], [6, 15]].map(async ([grade, lv]) => {
    const p = await (await b.newContext()).newPage(); p.setDefaultTimeout(60000); p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript(([grade, lv]) => { if (!localStorage.getItem("fractura.save.v1")) { localStorage.setItem("fractura.lab", "1"); localStorage.setItem("fractura.save.v1", JSON.stringify({ isle1: { top: lv, tide: lv, grade } })); } setInterval(() => { if (window.FW) FW.manual = true; }, 1); }, [grade, lv]);
    const seen = []; for (let i = 0; i < 9; i++) {
      await p.goto(url); await p.waitForFunction(() => window.FW && FW.test);
      seen.push(await p.evaluate(() => { const Q = FW.test.rifts[4], r = Q.rift, s = FW.test.save, own = FW.THEMES[FW.test.LV - 1], o = { kind: Q.kind || "model", story: r.cast || r.hook.replace(/\d+/g, "#"), steps: r.steps.length, met: FW.guards(99).includes(Q.kind || "model"), courts: s.plan.map((q) => q[1]), first: own.boss.ask || "model" }; s.plan = null; FracturaMastery.save(); return o; }));
    }
    seen.forEach((x, i) => { assert(x.met && x.steps >= 3, "fit for a boss in three parts: " + JSON.stringify(x)); if (!i) return; assert(!x.courts.includes(x.kind), "on a repeat the boss never asks what a gate just asked"); assert(x.kind !== seen[i - 1].kind, `Primary ${grade} level ${lv}: ${x.kind} twice in a row`); });
    const bars = seen.filter((x) => x.kind === "model").map((x) => x.story); assert.equal(new Set(bars).size, bars.length, "a story came back: " + bars); out.push(`Primary ${grade} level ${lv}: ` + seen.map((x) => x.kind).join(", ")); await p.context().close();
  }));
  await b.close(); assert.deepEqual(errs, []); console.log(out.join("\n") + "\nREPEAT_OK");
})().catch((e) => { console.error("FAIL", e.message); process.exit(1); });
