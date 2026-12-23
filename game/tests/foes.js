/* The Hollow must hunt without ever walking through stone, statues, crystals, each other or the smith.
   Runs every court and both early and late tides at once, faster than real time. Run: node game/tests/foes.js */
const path = require("path"), assert = require("assert"); let pw; try { pw = require("playwright"); } catch (e) { pw = require(path.join(require("child_process").execSync("npm root -g").toString().trim(), "playwright")); }
(async () => {
  const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const out = await Promise.all([[1, 1], [2, 6], [3, 2], [0, 7]].map(async ([court, tide]) => {
    const p = await b.newPage({ viewport: { width: 320, height: 240 } }), errs = []; p.on("pageerror", (e) => errs.push(e.message)); await p.addInitScript(([stage, tide]) => { localStorage.setItem("fractura.lab", "1"); localStorage.setItem("fractura.save.v1", JSON.stringify({ isle1: { stage, tide, top: tide } })); const t = setInterval(() => { if (window.FW) FW.manual = true; }, 1); }, [court, tide]);
    await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForFunction(() => window.FW && FW.test); await p.click("#go"); await p.evaluate(() => FW.story.skip());
    const r = await p.evaluate((i) => {
      const F = FW.foes, R = FW.realm, I = R.ISLES[i], { pl } = FW.player, q = FW.quests.Q[i], bad = { stone: 0, overlap: 0, smith: 0 }, reach = []; q.state = "done"; FW.moves.harm = () => 0; let ticks = 0;      // this measures where enemies walk, so nobody may be knocked out
     
      const spots = []; for (let a = 0; a < 12; a++) { const n = R.nearest(I.x + Math.cos(a * 0.52) * (I.r - 2.5), I.z + Math.sin(a * 0.52) * (I.r - 2.5), 4); if (n) spots.push(n); }
      // One at a time: from anywhere to anywhere, every kind arrives.
      const lost = []; spots.forEach((s, k) => [0, 3, 6, 9].forEach((m) => { const me = spots[m % spots.length]; F.scatter(); FW.player.teleport(me[0], me[1]); const f = F.spawn(["zero", "seven", "eight", "four", "nine", "six", "three"][(k * 3 + m) % 7], s[0], s[1], i, 4, true); f.seen = true; let ok = false; for (let t = 0; t < 360 && !ok; t++) { pl.pos.set(me[0], 0, me[1]); pl.stun = 0; FW.test.S.hp = 5; FW.test.tick(1 / 45); ok = Math.hypot(f.x - pl.pos.x, f.z - pl.pos.z) < 3; } if (!ok) lost.push([f.kind, f.x, f.z, me]); }));
      for (let round = 0; round < 8; round++) {
        F.scatter(); const me = spots[(round * 5) % spots.length]; FW.player.teleport(me[0], me[1]); pl.shield = 0; (round % 4 < 2 ? ["zero", "seven", "eight", "zero", "seven"] : ["four", "six", "eight", "nine", "three"]).forEach((k, n) => { const s = spots[(round * 5 + 4 + n) % spots.length]; const f = F.spawn(k, s[0], s[1], i, 4, true); f.seen = true; }); const got = new Set();
        for (let t = 0; t < 360; t++) { FW.test.S.hp = 5; FW.test.S.freeze = 0; const [mx, mz] = [pl.pos.x, pl.pos.z]; if (round % 2) { if (t % 60 === 0) { const w = spots[(round + t / 60) % spots.length]; FW.player.walkTo(w[0], w[1]); } } else { pl.pos.set(me[0], 0, me[1]); pl.vel.set(0, 0, 0); pl.stun = 0; } FW.test.tick(1 / 60 * (t % 3 ? 1 : 2)); ticks++; void mx; void mz;
          F.list.forEach((n, a) => { if (!R.canWalk(n.x, n.z)) bad.stone++; const d = Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z); if (d < 3.2) got.add(n); if (d < 0.3 && n.st !== "lunge") bad.smith++; for (let c = a + 1; c < F.list.length; c++) { const m = F.list[c]; if (Math.hypot(n.x - m.x, n.z - m.z) < (n.K.body + m.K.body) * 0.55) bad.overlap++; } }); }
        if (!(round % 2)) reach.push(got.size);
      } return { bad, reach, ticks, lost }; }, court);
    assert.deepEqual(errs, []); assert.deepEqual(r.lost, [], "never arrived in court " + court + ": " + JSON.stringify(r.lost)); const share = r.reach.reduce((a, c) => a + c, 0) / (r.reach.length * 5); assert.equal(r.bad.stone, 0, "walked into stone in court " + court); assert(r.bad.overlap / r.ticks < 0.01 && r.bad.smith / r.ticks < 0.025, "bodies overlap in court " + court + ": " + JSON.stringify(r)); assert(share > 0.8, `only ${share} of the pack reached a smith standing still in court ${court}`); return `court ${court + 1} tide ${tide}: ${Math.round(share * 100)}% reach the smith in 8 s, overlaps ${r.bad.overlap + r.bad.smith} in ${r.ticks} frames`;
  })); console.log(out.join("\n") + "\nFOES_OK"); await b.close();
})().catch((e) => { console.error("FAIL", e.message.split("\n").slice(0, 4).join("\n")); process.exit(1); });
