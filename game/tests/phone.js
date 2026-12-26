/* A phone as it really is: the space Safari leaves between its bars, the notch at the sides, no mouse. Every fault here was once found by a player.
   Run: node game/tests/phone.js [folder for screenshots] */
const fs = require("fs"), http = require("http"), path = require("path"), assert = require("assert"), pw = require(path.join(require("child_process").execSync("npm root -g").toString().trim(), "playwright"));
const root = path.join(__dirname, ".."), page = "file://" + path.join(root, "index.html"), out = process.argv[2], UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";
(async () => {
  const css = fs.readFileSync(path.join(root, "world/world.css"), "utf8").replace("--vh: 1vh", ""); assert(!/[\d.]vh\b/.test(css), "vh is the height without Safari's bars, so nothing may use it bare");
  const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const open = async (w, h, isle, url = page) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, userAgent: UA }), p = await c.newPage(), errs = []; await (await c.newCDPSession(p)).send("Emulation.setSafeAreaInsetsOverride", { insets: w > h && w > 700 ? { left: 59, right: 59, bottom: 21 } : {} }); p.setDefaultTimeout(60000); p.on("pageerror", (e) => errs.push(e.message));
    await p.addInitScript((s) => { if (s && !localStorage.getItem("fractura.save.v1")) localStorage.setItem("fractura.save.v1", JSON.stringify({ coins: 900, xp: 900, isle1: s })); setInterval(() => { if (window.FW) FW.manual = true; }, 1); }, isle); await p.goto(url); await p.waitForFunction(() => window.FW && FW.test);
    return { c, p, errs, go: async () => { await p.tap("#go"); await p.evaluate(() => { FW.story.skip(); FW.lesson.skip(); }); }, run: (n) => p.evaluate((n) => { for (let i = 0; i < n; i++) FW.test.tick(1 / 30); }, n), shot: async (n) => { if (out) { await p.evaluate(() => FW.test.render()); await p.screenshot({ path: `${out}/phone-${n}.png` }); } } };
  };
  const SIZES = [["side", 852, 283], ["up", 393, 695], ["low", 667, 280], ["short", 375, 553]], plan = [["mine", "group"], ["relay", "group"], ["storm", "group"], ["horde", "group"]], base = { top: 2, tide: 1, told: [0, 1], plan };
  await Promise.all([
    ...SIZES.map(async ([n, w, h]) => {
      // Moves that are not bought yet show with a lock and say where to get them. The arrow points at the crystal and stays off the buttons, wherever he stands.
      const { c, p, errs, go, run, shot } = await open(w, h, { ...base, stage: 0 }); await go(); await run(20); assert.equal(await p.locator("#skills .locked:visible").count(), 4, n + ": four moves are shown and locked"); await p.locator('[data-skill="fire"]').tap(); await run(2); assert(/Shop/.test(await p.textContent("#tip")) && await p.evaluate(() => FW.player.pl.move !== "fire"), n + ": a locked move says where to unlock it");
      const bad = await p.evaluate(() => {
        const bad = [], T = FW.test, e = document.getElementById("aim"); FW.foes.scatter();
        for (const [x, z] of [[0, 0], [6, 3], [-6, 3], [4, -7], [-5, -6], [2, 8], [-8, 0], [8, 0]]) {
          const s = FW.realm.nearest(x, z, 8); FW.player.teleport(s[0], s[1]); for (let i = 0; i < 24; i++) { T.tick(1 / 30); FW.foes.scatter(); } if (e.hidden) { bad.push("no arrow at " + x + "," + z); continue; }
          const o = T.ores.filter((o) => o.live && o.i === 0).sort((a, b) => Math.hypot(a.x - s[0], a.z - s[1]) - Math.hypot(b.x - s[0], b.z - s[1]))[0], v = new THREE.Vector3(o.x, 2, o.z).project(T.camera), tx = ((v.x + 1) / 2) * innerWidth, ty = ((1 - v.y) / 2) * innerHeight, m = e.style.transform.match(/translate\(([-\d.]+)px, ?([-\d.]+)px\) rotate\(([-\d.]+)rad/), X = +m[1], Y = +m[2], a = +m[3], r = e.getBoundingClientRect();
          if (a) { const cx = innerWidth / 2, cy = innerHeight / 2, d = Math.abs(((Math.atan2(ty - cy, tx - cx) - (a + Math.PI / 2) + 9 * Math.PI) % (2 * Math.PI)) - Math.PI); if (d > 0.1) bad.push("points the wrong way at " + x + "," + z); } else if (Math.hypot(X - tx, Y - ty) > 6) bad.push("not over its crystal at " + x + "," + z);
          document.querySelectorAll("#hud button, #stick").forEach((q) => { const t = q.getBoundingClientRect(); if (t.width && Math.hypot((r.left + r.right - t.left - t.right) / 2, (r.top + r.bottom - t.top - t.bottom) / 2) < t.width / 2) bad.push("arrow on " + (q.dataset.skill || q.id)); });
        } return bad;
      }); assert.deepEqual(bad, [], n + ": " + bad.join()); await shot(n + "-play");
      // He stays in the middle, whichever way the view is turned, standing and running.
      const off = await p.evaluate(() => { const T = FW.test, pl = FW.player.pl, bad = [], tall = innerWidth < innerHeight; for (let c = 0; c < 4; c++) { const I = FW.realm.ISLES[c], s = FW.realm.nearest(I.x, I.z, 5); for (let a = 0; a < 6; a++) { FW.player.teleport(s[0], s[1]); FW.player.cam.auto = 0; FW.player.cam.yaw = a * 1.047; for (let i = 0; i < 40; i++) { FW.player.cam.auto = 0; FW.pad.stick.x = i > 28 ? 1 : 0; T.tick(1 / 30); FW.foes.scatter(); if (i < 26) continue; const v = pl.pos.clone().setY(1).project(T.camera), x = (v.x + 1) / 2, y = (1 - v.y) / 2; if (Math.abs(x - 0.5) > (i > 28 ? 0.09 : 0.02) || Math.abs(y - (tall ? 0.45 : 0.5)) > 0.06) { bad.push([c, a, i, x.toFixed(2), y.toFixed(2)].join()); break; } } FW.pad.stick.x = 0; } } return bad; }); assert.deepEqual(off, [], n + ": he leaves the middle: " + off.slice(0, 5).join(" | "));
      // The X stays at the top of the Shop, however far down the list is.
      await p.tap("#b-menu"); await run(3); await p.evaluate(() => { document.querySelector("#menu .sheet").scrollTop = 9999; }); const r = await p.locator("#menu .x").boundingBox(); assert(r.y >= 0 && r.y + r.height < 90 && r.width >= 38, n + ": the X is in view: " + JSON.stringify(r)); await shot(n + "-shop"); await p.tap("#menu .x"); await run(3); assert.equal(await p.evaluate(() => FW.test.S.mode), "play", n + ": X leaves the Shop"); assert.deepEqual(errs, []); await c.close();
    }),
    (async () => {
      // Walking up to a beacon with the stick lights it. No button.
      const { c, p, errs, go, run } = await open(852, 283, { ...base, stage: 1 }); await go(); await p.evaluate(() => { const s = FW.realm.nearest(36, 0, 6); FW.player.teleport(s[0], s[1]); }); await run(240);
      const got = await p.evaluate(() => { const Q = FW.quests.Q[1], T = FW.test, pl = FW.player.pl, res = [Q.kind, Q.state]; for (const o of Q.items || []) { const s = FW.realm.nearest(o.x + (36 - o.x) * 0.45, o.z * 0.55, 5); FW.player.teleport(s[0], s[1]); FW.foes.scatter(); let i = 0; for (; i < 120 && !o.on && Q.lap === 1; i++) { const a = pl.pos.clone().project(T.camera), e = new THREE.Vector3(o.x, 0, o.z).project(T.camera), dx = (e.x - a.x) * innerWidth, dy = -(e.y - a.y) * innerHeight, l = Math.hypot(dx, dy) || 1; FW.pad.stick.x = dx / l; FW.pad.stick.y = dy / l; T.tick(1 / 30); FW.foes.scatter(); } res.push(o.on || Q.lap > 1); FW.pad.stick.x = FW.pad.stick.y = 0; } return res; });
      assert.deepEqual(got, ["relay", "run", true, true, true]); assert.deepEqual(errs, []); await c.close();
    })(),
    ...[...SIZES, ["android-up", 360, 656], ["android-side", 640, 264]].map(async ([n, w, h]) => {
      // Puzzles on the floor, solved to the end: at every step the words leave the floor its room, and no answer is under anything.
      const bad = []; for (const [k, lv] of [["smash", 0], ["smash", 2], ["path", 2], ["pen", 2]]) {
        const { c, p, errs, go, shot } = await open(w, h, { ...base, stage: 1 }); await go(); await p.evaluate(require("./kit.js")); const steps = await p.evaluate(([k, lv]) => KIT.floor(1, k, lv), [k, lv]);
        for (let i = 0; i < steps; i++) { const r = await p.evaluate(() => KIT.floorLook()); await shot(`${n}-floor-${k}${lv}-${i + 1}`); r.bad.forEach((t) => bad.push(`${k}${lv} step ${i + 1}: ${t}`)); if (r.end > (w > h ? 0.46 : h < 600 ? 0.47 : w < 380 ? 0.41 : 0.38)) bad.push(`${k}${lv} step ${i + 1}: the words take ${Math.round(r.end * 100)}%`); if (!(await p.evaluate(() => KIT.floorStep()))) { bad.push(`${k}${lv} step ${i + 1}: not solved`); break; } }
        if (errs.length) bad.push(errs[0]); await c.close();
      } assert.deepEqual(bad, [], n + ": " + bad.join(" | "));
    }),
    (async () => {
      // The first lesson, both ways up: the question and the picture can be seen at every step.
      await Promise.all(SIZES.map(async ([n, w, h]) => { const { c, p, errs, run, shot } = await open(w, h, null); await p.tap("#go"); await p.evaluate(() => FW.story.skip()); await run(30); await p.tap("#quest"); await run(45);
        for (let i = 0; i < 9; i++) { const s = await p.evaluate(() => FW.lesson.now()); if (!s || !s[2]) break; const bad = await p.evaluate(() => { const bad = [], C = ["quest", "coach", "fdock"].map((k) => document.getElementById(k)).filter((e) => !e.hidden).map((e) => [e.id, e.getBoundingClientRect()]), Q = document.getElementById("quest"); if (Q.scrollHeight > Q.clientHeight + 1 || C[0][1].top < 0) bad.push("question cut off"); const L = [...document.querySelectorAll("#labels > *, .slot")].filter((e) => e.offsetParent && !e.hidden && getComputedStyle(e).visibility !== "hidden").map((e) => [e.textContent, e.getBoundingClientRect()]).filter((l) => l[1].width); if (L.length < 2) bad.push("no picture"); L.forEach(([t, r]) => { const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) bad.push(t + " is off the screen"); C.forEach(([k, q]) => { if (x > q.left && x < q.right && y > q.top && y < q.bottom) bad.push(t + " is behind " + k); }); }); return bad; }); await shot(`${n}-lesson${i}`); assert.deepEqual(bad, [], `${n} lesson step ${i}: ${bad.join()}`);
          if (s[2] === "#fpad") await p.tap('#fpad [data-k="4"]'); else await p.tap(s[2]); await run(30); } assert.deepEqual(errs, []); await c.close(); }));
    })(),
    (async () => {
      // An iPhone cannot make a page full screen, so the button says how to do it from the home screen. The save is left where that copy may find it.
      const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }); await new Promise((k) => srv.listen(0, "127.0.0.1", k));
      const { c, p, errs } = await open(852, 283, { ...base, stage: 2 }, `http://127.0.0.1:${srv.address().port}/index.html`); await p.tap("#who [data-full]"); assert(await p.isVisible("#full") && /Add to Home Screen/.test(await p.textContent("#full"))); await p.waitForFunction(async () => (await caches.has("fractura")) && !!(await (await caches.open("fractura")).match("carry"))); await p.tap("#full .x"); assert(!(await p.isVisible("#full")));
      assert.deepEqual(await p.evaluate(async () => { const was = localStorage.getItem("fractura.save.v1"); localStorage.clear(); const y = await FW.screen.unpack(), same = localStorage.getItem("fractura.save.v1") === was, again = await FW.screen.unpack(); return [y, same, again]; }), [true, true, false], "the save comes across once and never writes over another"); assert.deepEqual(errs, []); await c.close(); srv.close();
    })(),
  ]);
  await b.close(); console.log("PHONE_OK");
})().catch((e) => { console.error("FAIL", e.message.slice(0, 900)); process.exit(1); });
