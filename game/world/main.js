/* FRACTURA 3D — the game loop: courts, embers, gates, rewards, the Titan, menus. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, M = g.FracturaMastery, C = g.FracturaComparison, R = FW.realm, A = FW.actors, G = FW.gfx, { ISLES } = R, { pl, cam } = FW.player;
  const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, coarse = matchMedia("(pointer: coarse)").matches;

  // Four gates and a Titan. The structure is fixed; numbers and wording are new every time.
  const COURTS = [
    { name: "The Drowned Court", kind: "chest", variant: "total" }, { name: "Court of Broken Swords", kind: "golem", variant: "part" },
    { name: "The Sunken Fountain", kind: "tower", variant: "diff" }, { name: "The Scribe's Court", kind: "golem", variant: null, exam: true }, { name: "Hall of the Null Titan", boss: true },
  ];
  const BOONS = [
    { id: "wave", name: "Ember Wave", text: "Hammer hits everything around you. Double damage to the Titan.", sign: "✹" }, { id: "step", name: "Stormstep", text: "Roll farther and almost twice as often.", sign: "↯" },
    { id: "ward", name: "Aegis", text: "A shield blocks one shove, then returns after 12 seconds.", sign: "⛨" }, { id: "gold", name: "Golden Touch", text: "Every coin you earn this tide is doubled.", sign: "❂" },
    { id: "swift", name: "Swift Boots", text: "Walk 28% faster.", sign: "➶" }, { id: "luck", name: "Lucky Urns", text: "Urns hold four times as many coins.", sign: "✦" },
  ];
  const NEED = 3;
  const sv = M.state(); sv.isle1 = Object.assign({ tide: 1, stage: 0, shards: [], skin: "ember", owned: ["ember"], clean: 0, boons: [], streak: 0 }, sv.isle1); const save = sv.isle1;
  const S = { mode: "title", embers: 0, time: 0, ward: 0, court: -1 };
  const tweens = [], timers = [], ores = [], nulls = [], urns = [], rifts = [], tags = [];
  let renderer, scene, camera, hero, beam, marker, shakeV = 0;
  const tween = (dur, fn, done) => tweens.push({ t: 0, dur, fn, done }), after = (t, fn) => timers.push({ t, fn }), shake = (v) => { if (!calm) shakeV = Math.max(shakeV, v); }, boon = (id) => save.boons.includes(id);
  const coins = (n) => { n *= boon("gold") ? 2 : 1; M.addCoins(n); return n; };

  // ---- sparks ----
  const SPARKS = 320, sparks = []; let sparkMesh, sparkI = 0; const col = new T.Color(), m4 = new T.Matrix4();
  function initSparks() { sparkMesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), SPARKS); sparkMesh.frustumCulled = false; scene.add(sparkMesh); for (let i = 0; i < SPARKS; i++) { sparks.push({ p: new T.Vector3(), v: new T.Vector3(), life: 0, s: 0 }); sparkMesh.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); sparkMesh.setColorAt(i, col.set("#fff")); } }
  function burst(pos, color, n, power) { for (let i = 0; i < n; i++) { const k = sparkI++ % SPARKS, s = sparks[k]; s.p.copy(pos); s.v.set((Math.random() - 0.5) * power, Math.random() * power * 0.9, (Math.random() - 0.5) * power); s.life = 0.5 + Math.random() * 0.6; s.s = 0.05 + Math.random() * 0.1; sparkMesh.setColorAt(k, col.set(i % 3 ? color : "#fff3d0").multiplyScalar(2.2)); } sparkMesh.instanceColor.needsUpdate = true; }
  function updateSparks(dt) { sparks.forEach((s, i) => { if (s.life <= 0) return; s.life -= dt; s.v.y -= 13 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < 0.05) { s.p.y = 0.05; s.v.y *= -0.35; } const k = s.life > 0 ? s.s * Math.min(1, s.life * 3) : 0; m4.makeScale(k, k, k); m4.setPosition(s.p); sparkMesh.setMatrixAt(i, m4); }); sparkMesh.instanceMatrix.needsUpdate = true; }

  // ---- words on screen ----
  let sayT = 0, banT = 0; function say(t, sec) { $("tip").hidden = false; $("tip").textContent = t; sayT = sec || 4; }
  function banner(big, small, sec) { $("banner").hidden = false; $("banner").innerHTML = `<b>${big}</b><span>${small || ""}</span>`; $("banner").classList.remove("in"); void $("banner").offsetWidth; $("banner").classList.add("in"); banT = sec || 3.2; }
  function goal() {
    const s = save.stage, b = FW.boss.B; if (s < 4) return S.embers < NEED && !rifts[s].started ? ["Light the anvil", `Break glowing crystals: ${S.embers} of ${NEED} embers`] : ["Open the gate", rifts[s].started ? "Finish the question at the anvil" : "Solve the question at the anvil"];
    return { asleep: ["Hall of the Titan", "Walk in"], waking: ["The Null Titan", "It is waking"], guard: b.phase === 1 ? ["Half 1 of 2", "Draw the Titan's model at the anvil"] : ["Half 2 of 2", "Find the numbers at the anvil"], falling: ["It falls", "Get ready"], down: ["Strike the red core", "Click it. Roll through the rings."], rising: ["It rises again", "One half left"], dead: ["The Titan is broken", ""] }[b.state];
  }
  function hud() { $("h-coin").textContent = sv.coins; $("h-shard").textContent = save.shards.length + "/4"; const [a, b] = goal(); $("goal-k").textContent = a; $("goal-t").textContent = b; $("h-boons").innerHTML = save.boons.map((id) => { const x = BOONS.find((q) => q.id === id); return x ? `<i title="${x.name}: ${x.text}">${x.sign}</i>` : ""; }).join(""); $("h-streak").textContent = save.streak > 1 ? `No-help streak ${save.streak}` : ""; }

  // ---- filling the courts ----
  const put = (o, x, z, face) => { o.position.set(x, 0, z); if (face !== undefined) o.rotation.y = face; scene.add(o); return o; };
  function tag(obj, up, html, i) { const e = document.createElement("div"); e.className = "say3d"; e.innerHTML = html; e.hidden = true; $("labels").appendChild(e); tags.push({ e, obj, up, i }); }
  function populate() {
    R.settle(); const spots = [];
    ISLES.forEach((I, i) => {
      const D = COURTS[i], [dx, dz] = I.dir, k = D.boss ? -7.5 : 2.6, at = new T.Vector3(I.x + dx * k, 0, I.z + dz * k), face = Math.atan2(-dx, -dz), an = A.anvil(); put(an.o, at.x, at.z, face); R.block(at.x, at.z, 0.9); an.lit.visible = !!D.boss;
      const variant = D.variant || ["total", "part", "diff"][Math.floor(Math.random() * 3)], rift = C.generate(D.boss ? "trio" : variant, Math.max(save.tide, 1), { pair: D.kind });
      rifts.push({ i, D, rift, an, at, dir: I.dir, started: false, boss: !!D.boss }); spots.push([at.x, at.z, 2.4]);
      if (!D.boss) [1, -1].forEach((s, n) => { const x = I.x + dx * 4.3 - dz * s * -3.4, z = I.z + dz * 4.3 + dx * s * -3.4, o = put(A.keeper(D.kind, !n), x, z, face); R.block(x, z, 0.8); spots.push([x, z, 1.9]); if (!D.exam) { const r = rift.rows; tag(o, { tower: n ? 3.2 : 4.6, golem: n ? 2.8 : 3.7, chest: 2.1 }[D.kind], n ? `<b>${r[1].game}</b>` : `<b>${r[0].game}</b>${r[0].units} times as many ${rift.legend[2][0]}`, i); } });
    });
    R.settle();
    const spot = (I, n, gap, rMax) => { for (let t = 0; t < 400; t++) { const a = FW.hash(t, n, I.x + I.z) * 6.283, d = 1.8 + FW.hash(t, n + 50, I.z) * (rMax || I.r - 3.6), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (R.canWalk(x, z) && R.canWalk(x + 0.8, z) && R.canWalk(x - 0.8, z) && R.canWalk(x, z + 0.8) && R.canWalk(x, z - 0.8) && spots.every((s) => Math.hypot(s[0] - x, s[1] - z) > Math.max(gap, s[2]))) { spots.push([x, z, gap]); return [x, z]; } } return null; };
    ISLES.forEach((I, i) => {
      if (i === 4) return; if (i < save.stage) { R.openCauseway(i, scene); R.portals[i].open = 1; return; }
      for (let n = 0; n < 4; n++) { const p = spot(I, n, 1.9); if (p) { ores.push({ i, o: put(A.ore(), p[0], p[1], n), x: p[0], z: p[1], live: true }); R.block(p[0], p[1], 0.35); } }
      for (let n = 0; n < 3; n++) { const p = spot(I, n + 20, 1.6); if (p) { urns.push({ i, relic: n === 0 && !save.shards.includes(i), o: put(A.urn(n), p[0], p[1], n), x: p[0], z: p[1], live: true }); R.block(p[0], p[1], 0.3); } }
      if (i) for (let n = 0; n <= Math.min(i, 2); n++) { const p = spot(I, n + 40, 1.2, 4); if (p) nulls.push({ i, home: I, o: put(A.hollow(), p[0], p[1]), x: p[0], z: p[1], a: n * 2, live: true, t: n, rest: 1 }); }
    }); R.settle();
  }

  // ---- things the player can click ----
  function usable() {
    const out = [], near = (x, z) => Math.hypot(x - pl.pos.x, z - pl.pos.z) < 26; const thing = (o, reach, up) => out.push({ x: o.x, y: up, z: o.z, attack: true, reach, pos: () => (o.live ? o : null) });
    nulls.forEach((o) => o.live && near(o.x, o.z) && thing(o, 1.75, 1.3)); ores.forEach((o) => o.live && near(o.x, o.z) && thing(o, 1.6, 0.7)); urns.forEach((o) => o.live && near(o.x, o.z) && thing(o, 1.5, 0.5));
    const Q = rifts[save.stage]; if (Q && near(Q.at.x, Q.at.z)) out.push({ x: Q.at.x, y: 1, z: Q.at.z, reach: 2.3, anvil: true, pos: () => Q.at, use: () => useAnvil(Q) });
    const c = FW.boss.corePoint(); if (c) out.push({ x: c.x, y: c.y, z: c.z, reach: 3.2, big: 2.2, attack: true, pos: () => FW.boss.corePoint() }); return out;
  }
  const v = new T.Vector3(), ray = new T.Raycaster(), nd = new T.Vector2(), floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const ground = (x, y) => { nd.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2); ray.setFromCamera(nd, camera); return ray.ray.intersectPlane(floorPlane, v) || v.copy(pl.pos); };
  function pick(x, y, touch) { let best = null, bd = 1; usable().forEach((u) => { v.set(u.x, u.y, u.z).project(camera); if (v.z > 1) return; const px = innerHeight / cam.dist * 1.9 * (u.big || 1), d = Math.hypot(((v.x + 1) / 2) * innerWidth - x, ((1 - v.y) / 2) * innerHeight - y) / Math.max(px, touch ? 34 : 20); if (d < bd) { bd = d; best = u; } }); return best; }
  function tap(x, y, type) {
    if (S.mode === "forge") return FW.forge.tap(x, y); if (S.mode !== "play") return; const u = pick(x, y, type !== "mouse"); S.moved = true; if (u) { FW.player.engage(u); mark(u.x, u.z, true); return; }
    const p = ground(x, y).clone(); if (FW.player.walkTo(p.x, p.z)) { const e = pl.path[pl.path.length - 1]; mark(e[0], e[1]); }
  }
  let markT = 0; function mark(x, z, hot) { marker.position.set(x, 0.06, z); marker.material.color.set(hot ? 0xff9a3d : 0x9fe8e0).multiplyScalar(hot ? 3 : 1.8); markT = 1; }
  function useAnvil(Q) {
    if (S.mode !== "play") return; if (Q.boss ? FW.boss.B.state !== "guard" : S.embers < NEED && !Q.started) { say(Q.boss ? "Not now. Watch the Titan!" : `The anvil is cold. It needs ${NEED} embers from the glowing crystals.`); return; }
    openRift(Q);
  }
  function openRift(Q) {
    FW.player.stop(); setMode("forge"); const c = FW.forge.cur(); if (Q.started && c && c.rift === Q.rift) { FW.forge.open(); return; }
    Q.started = true; const exam = !!Q.D.exam || (Q.boss && save.tide > 1);
    FW.forge.begin({ rift: Q.rift, exam, due: M.isDue("comparison"), coach: save.stage === 0 && save.tide === 1, prize: Q.boss ? "No hints: your first strike on each fall counts double." : "Solve it with no hints to choose a power.", at: new T.Vector3(Q.at.x - Q.dir[1] * -1.6, 2.5, Q.at.z + Q.dir[0] * -1.6), dir: Q.dir, breaks: Q.boss ? [0] : [], onBreak: () => { setMode("play"); FW.boss.stagger(); }, onDone: (res) => (Q.boss ? bossSolved(res) : opened(Q, res)) });
  }
  // A solved question: the gate opens, the causeway rises, and good work without help earns a power.
  const noHelp = (res) => res.hints === 0 && res.errors <= 1;
  function reward(res) { const gain = M.record(res.rift, res), good = noHelp(res); if (gain.perfect) save.clean++; save.streak = good ? save.streak + 1 : 0; const extra = (boon("gold") ? gain.coins : 0) + (good ? coins(10 * Math.min(save.streak, 5)) : 0); if (boon("gold")) M.addCoins(gain.coins); M.save(); hud(); return { good, coins: gain.coins + extra }; }
  function opened(Q, res) {
    FW.forge.end(); setMode("cut"); const I = ISLES[Q.i], [dx, dz] = I.dir, N = ISLES[Q.i + 1], P = R.portals[Q.i], w = reward(res); save.stage = Q.i + 1; S.embers = 0; M.save(); shake(0.3);
    S.shot = { eye: new T.Vector3(I.x - dx * 9 - dz * 5, 9, I.z - dz * 9 + dx * 5), look: new T.Vector3(I.x + dx * (I.r + 3), 1.6, I.z + dz * (I.r + 3)), fov: 40 };
    banner("The gate opens", `+${w.coins} coins` + (w.good && save.streak > 1 ? ` · no-help streak ${save.streak}` : ""), 3.6); FW.audio.forge(); tween(2.4, (t) => (P.open = t)); void N;
    after(0.5, () => R.openCauseway(Q.i, scene, { after, tween, burst, shake }, () => (w.good ? chooseBoon() : (setMode("play"), hud()))));
  }
  function chooseBoon() {
    const pool = BOONS.filter((b) => !boon(b.id)); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } if (!pool.length) { setMode("play"); return; }
    setMode("boon"); $("boons").hidden = false; const w = $("b-list"); w.innerHTML = ""; pool.slice(0, 3).forEach((b) => { const e = document.createElement("button"); e.type = "button"; e.innerHTML = `<i>${b.sign}</i><b>${b.name}</b><span>${b.text}</span>`; e.onclick = () => { save.boons.push(b.id); M.save(); $("boons").hidden = true; FW.audio.right(); burst(v.copy(pl.pos).setY(1), "#ffb04a", 40, 6); setMode("play"); hud(); }; w.appendChild(e); });
  }
  function bossSolved(res) { S.boss = res; FW.forge.end(); setMode("play"); FW.boss.stagger(); }
  function bossWon() {
    const w = reward(S.boss), extra = coins(50); setMode("end"); $("ending").hidden = false; FW.audio.forge(); $("e-text").textContent = "You beat a 4-mark question by drawing it first, then finding the numbers. The next tide brings bigger numbers and exam wording."; $("e-stats").textContent = `+${w.coins + extra} coins. Solved without a slip this tide: ${save.clean} of 5. Relics found: ${save.shards.length} of 4.`;
    Object.assign(save, { tide: save.tide + 1, stage: 0, shards: [], clean: 0, boons: [] }); M.save();
  }

  // ---- modes and menus ----
  function setMode(m) { S.mode = m; $("hud").hidden = m !== "play"; Object.keys(FW.player.keys).forEach((k) => (FW.player.keys[k] = false)); if (m !== "play") { tags.forEach((t) => (t.e.hidden = true)); $("aim").hidden = true; } if (m === "forge") $("banner").hidden = $("tip").hidden = true; document.body.dataset.mode = m; }
  function menu(open) { if (open) { FW.player.stop(); setMode("menu"); skins(); $("m-sound").textContent = "Sound: " + (FW.audio.isOn() ? "on" : "off"); $("m-fps").textContent = `${Math.round(fps)} frames per second`; } else setMode("play"); $("menu").hidden = !open; }
  function dress() { if (hero) scene.remove(hero.o); hero = A.smith(save.skin); scene.add(hero.o); }
  function skins() {
    const w = $("skins"), hex = (n) => "#" + n.toString(16).padStart(6, "0"); w.innerHTML = "";
    A.SKINS.forEach((k) => { const own = save.owned.includes(k.id), b = document.createElement("button"); b.type = "button"; b.className = save.skin === k.id ? "on" : ""; b.innerHTML = `<i style="background:linear-gradient(${hex(k.glow)} 22%,${hex(k.cloak)} 22%)"></i>${k.name}<small>${save.skin === k.id ? "Wearing" : own ? "Owned" : k.price + " coins"}</small>`;
      b.onclick = () => { if (!own) { if (sv.coins < k.price) { $("skin-note").textContent = `${k.name} needs ${k.price - sv.coins} more coins.`; FW.audio.soft(); return; } M.addCoins(-k.price); save.owned.push(k.id); FW.audio.coin(); } save.skin = k.id; dress(); M.save(); skins(); hud(); }; w.appendChild(b); });
  }
  function play() {
    FW.audio.start(); $("title").hidden = true; const I = ISLES[save.stage], p = save.stage ? ISLES[save.stage - 1].dir : [1, 0], at = R.nearest(I.x - p[0] * (I.r - 3), I.z - p[1] * (I.r - 3), 8); FW.player.teleport(at[0], at[1]); pl.face = Math.atan2(I.dir[0], I.dir[1]); cam.yaw = FW.player.gateYaw(); setMode("play"); hud();
    if (save.stage < 4) say(coarse ? "Tap the ground to walk. Tap a glowing crystal to break it." : "Click the ground to walk. Click a glowing crystal to break it.", 8); after(30, () => $("keys").classList.add("gone"));
  }

  // ---- hammer ----
  function strike() {
    if (FW.boss.strike()) return; const wide = boon("wave"), fx = pl.pos.x + Math.sin(pl.face) * (wide ? 0.4 : 0.9), fz = pl.pos.z + Math.cos(pl.face) * (wide ? 0.4 : 0.9), hit = (o) => o.live && Math.hypot(o.x - fx, o.z - fz) < (wide ? 2.9 : 1.5); let any = false; if (wide) burst(v.set(fx, 0.3, fz), "#ff9a3d", 18, 7);
    const gone = (o, color) => { o.live = false; any = true; scene.remove(o.o); burst(v.set(o.x, 0.8, o.z), color, 24, 6); };
    nulls.forEach((n) => { if (!hit(n)) return; gone(n, "#a78bff"); FW.audio.coin(); coins(2); ember(n); });
    ores.forEach((o) => { if (!hit(o)) return; gone(o, "#ff9a3d"); FW.audio.mine(); R.unblock(o.x, o.z, 0.35); R.settle(); ember(o); });
    urns.forEach((o) => { if (!hit(o)) return; gone(o, "#b98a5a"); R.unblock(o.x, o.z, 0.3); R.settle(); if (o.relic) { save.shards.push(o.i); const n = coins(15); FW.audio.forge(); burst(v.set(o.x, 1, o.z), "#46e6dc", 40, 6); const m = put(A.relic(), o.x, o.z); tween(1.3, (t) => { m.position.y = 0.6 + t * 2.4; m.rotation.y = t * 9; m.scale.setScalar(1 - t * t * t); }, () => scene.remove(m)); say(`A lost relic! +${n} coins.`, 3); } else { coins(boon("luck") ? 12 : 3); FW.audio.coin(); } });
    if (any) { FW.audio.hit(); shake(0.14); M.save(); hud(); }
  }
  function ember(o) {
    if (o.i !== save.stage || rifts[o.i].started || S.embers >= NEED) return; const n = ++S.embers, Q = rifts[o.i], m = new T.Mesh(sparkMesh.geometry, new T.MeshBasicMaterial({ color: new T.Color(6, 2.2, 0.4) })), x = o.x, z = o.z; scene.add(m); m.scale.setScalar(0.24);
    tween(0.9, (t) => { m.position.set(x + (Q.at.x - x) * t, 0.8 + Math.sin(t * Math.PI) * 2.4 + t * 0.5, z + (Q.at.z - z) * t); m.rotation.set(t * 7, t * 5, 0); }, () => { scene.remove(m); burst(v.copy(Q.at).setY(1.3), "#ff9a3d", 14, 4); if (n === NEED) { Q.an.lit.visible = true; FW.audio.clang(); shake(0.2); say("The anvil is lit. Click it to open the question.", 5); } });
  }
  function key(e) {
    if (S.mode === "forge") return FW.forge.keydown(e); if (e.code === "Escape") { if (S.mode === "menu") { menu(false); return true; } if (S.mode === "play") { menu(true); return true; } }
    if (S.mode === "play" && !e.repeat) { if (e.code === "KeyF") { const u = usable().filter((q) => q.attack).map((q) => [Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z), q]).sort((a, b) => a[0] - b[0])[0]; if (u && u[0] < 4) FW.player.engage(u[1]); else FW.player.swing(); return true; } if (e.code === "KeyE") { const Q = rifts[save.stage]; if (Q && Math.hypot(Q.at.x - pl.pos.x, Q.at.z - pl.pos.z) < 4) useAnvil(Q); return true; } } return false;
  }

  // ---- every frame ----
  function world(dt) {
    ores.forEach((o) => { if (o.live) o.o.rotation.y += dt * 0.15; }); S.ward -= dt;
    nulls.forEach((n) => {
      if (!n.live) return; n.t += dt; n.rest -= dt; const dx = pl.pos.x - n.x, dz = pl.pos.z - n.z, d = Math.hypot(dx, dz), hunt = S.mode === "play" && d < 6 && pl.shield <= 0 && n.rest <= 0; let sp = 0.9;
      if (hunt) { n.a = Math.atan2(dx, dz); sp = 2.7; } else if (n.rest > 0 && d < 7) { n.a = Math.atan2(-dx, -dz); sp = 2; } else if (Math.sin(n.t * 0.8) > 0.97) n.a += dt * 8;
      const nx = n.x + Math.sin(n.a) * sp * dt, nz = n.z + Math.cos(n.a) * sp * dt; if (R.canWalk(nx, nz) && Math.hypot(nx - n.home.x, nz - n.home.z) < n.home.r - 1) { n.x = nx; n.z = nz; } else n.a += 2.1; n.o.position.set(n.x, 0.12 + Math.sin(n.t * 2.4) * 0.1, n.z); n.o.rotation.y = n.a; n.o.rotation.z = Math.sin(n.t * 1.7) * 0.06;
      if (S.mode === "play" && d < 0.95 && FW.player.knock(n.x, n.z, 6)) { n.rest = 2.6; shake(0.2); }
    });
    const court = R.isleAt(pl.pos.x, pl.pos.z); if (S.mode === "play" && court >= 0 && court !== S.court) { S.court = court; cam.auto = 3; banner(COURTS[court].name, court < 4 ? `Gate ${court + 1} of 4` : "", 2.8); }
    if (save.stage === 4 && S.mode === "play" && court === 4 && pl.pos.z < ISLES[4].z + ISLES[4].r - 2.5) FW.boss.wake(); FW.boss.update(dt, pl);
    const Q = rifts[save.stage], on = Q && (S.mode === "play" || S.mode === "title") && (Q.boss ? FW.boss.B.state === "guard" : S.embers >= NEED || Q.started); beam.visible = !!on; if (on) { beam.position.set(Q.at.x, 9, Q.at.z); }
    if (markT > 0) { markT -= dt * 1.6; marker.visible = markT > 0; const k = 0.55 + (1 - markT) * 0.35; marker.scale.set(k, 1, k); marker.material.opacity = Math.max(0, markT); }
  }
  const cEye = new T.Vector3(-16, 10, 12), cLook = new T.Vector3(6, 3, 0), cv = { shift: 0, fov: 28, focus: 27, range: 12, dim: 0 }; let camFov = 0;
  function moveCamera(dt) {
    let q, k = 5; if (S.mode === "title") { const a = S.time * 0.07; q = { eye: new T.Vector3(-13 + Math.sin(a) * 1.5, 6.2 + Math.sin(a * 0.7) * 0.6, 6.5 + Math.cos(a) * 2), look: new T.Vector3(5.5, 2.6, -0.6), fov: 38, range: 12 }; k = 1.6; } else if (S.mode === "forge") q = FW.forge.view(); else if ((S.mode === "cut" || S.mode === "boon") && S.shot) { q = S.shot; k = 2.6; } else { q = FW.player.follow(dt); k = S.back > 0 ? 5 : 40; }
    if (S.mode === "forge" || S.mode === "cut" || S.mode === "boon" || S.mode === "title") S.back = 0.9; else S.back -= dt;
    const f = 1 - Math.exp(-dt * k), tall = innerWidth < innerHeight; cEye.lerp(q.eye, f); cLook.lerp(q.look, f); const F = q.fov ? (tall && S.mode !== "forge" ? q.fov * 1.35 : q.fov) : 28, d = q.focus || q.eye.distanceTo(q.look); cv.shift += ((q.shift || 0) - cv.shift) * f; cv.fov += (F - cv.fov) * f; cv.focus += (d - cv.focus) * f; cv.range += ((q.range || Math.max(9, d * 0.5)) - cv.range) * f; cv.dim += ((q.dim || 0) - cv.dim) * f;
    camera.position.copy(cEye); if (shakeV > 0) { shakeV = Math.max(0, shakeV - dt * 1.4); camera.position.x += (Math.random() - 0.5) * shakeV * 0.4; camera.position.y += (Math.random() - 0.5) * shakeV * 0.4; } if (Math.abs(camFov - cv.fov) > 0.01) { camera.fov = camFov = cv.fov; camera.updateProjectionMatrix(); }
    camera.lookAt(cLook); if (Math.abs(cv.shift) > 0.5) camera.setViewOffset(innerWidth, innerHeight, 0, cv.shift, innerWidth, innerHeight); else if (camera.view) camera.clearViewOffset(); camera.updateMatrixWorld();
    G.U.uHero.value.copy(S.mode === "play" || S.mode === "menu" ? pl.pos : cLook).setY(S.mode === "forge" ? cLook.y - 1 : 0); G.U.uFade.value = S.mode === "play" || S.mode === "menu" || S.mode === "forge" ? 1 : 0;
  }
  const pin = (e, x, y, z, base) => { v.set(x, y, z).project(camera); e.style.transform = `translate(-50%,${base}) translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`; return v.z < 1; };
  function moveTags() {
    if (S.mode !== "play") return; tags.forEach((t) => { const p = t.obj.position, near = Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) < 6.5 && t.i === save.stage; t.e.hidden = !near; if (near) pin(t.e, p.x, t.up, p.z, "-100%"); });
    // One arrow always points at the next thing to do.
    const Q = rifts[save.stage], b = FW.boss.B.state; let a = null, h = 2.4; if (Q && Q.boss) { if (b === "guard" || b === "asleep") a = Q.at; else if (b === "down") { a = FW.boss.corePoint(); h = 3.4; } } else if (Q) { if (S.embers >= NEED || Q.started) a = Q.at; else { let bd = 1e9; ores.forEach((o) => { if (o.live && o.i === save.stage) { const d = Math.hypot(o.x - pl.pos.x, o.z - pl.pos.z); if (d < bd) { bd = d; a = o; } } }); h = 2; } }
    const e = $("aim"); e.hidden = !a; if (a) { v.set(a.x, h, a.z).project(camera); const m = 34, x = Math.max(m, Math.min(innerWidth - m, ((v.x + 1) / 2) * innerWidth)), y = Math.max(110, Math.min(innerHeight - 90, ((1 - v.y) / 2) * innerHeight)); e.style.transform = `translate(-50%,-100%) translate(${x}px,${y + Math.sin(S.time * 4) * 4}px)`; }
  }
  let hoverT = 0; function cursor(dt) { if (S.mode !== "play" || (hoverT -= dt) > 0) return; hoverT = 0.12; const h = FW.player.hover(); if (h && h[2] === "mouse") document.body.classList.toggle("hot", !!pick(h[0], h[1])); }
  const realmApi = { caw: () => FW.audio.caw(), thunder: () => after(1.2, () => FW.audio.thunder()) };
  function tick(dt) {
    S.time += dt; G.U.uTime.value = S.time;
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t = Math.min(1, w.t + dt / w.dur); w.fn(w.t); if (w.t >= 1) { tweens.splice(i, 1); if (w.done) w.done(); } }
    for (let i = timers.length - 1; i >= 0; i--) { const w = timers[i]; if ((w.t -= dt) <= 0) { timers.splice(i, 1); w.fn(); } }
    if (sayT > 0 && S.mode === "play" && (sayT -= dt) <= 0) $("tip").hidden = true; $("tip").style.visibility = S.mode === "play" ? "" : "hidden"; if (banT > 0 && (banT -= dt) <= 0) $("banner").hidden = true;
    if (S.mode !== "menu") { FW.player.update(dt, hero, S.mode === "play"); world(dt); } updateSparks(dt); moveCamera(dt); R.update(dt, S.time, S.mode === "title" ? v.set(4, 0, 0).clone() : pl.pos, camera, realmApi); FW.forge.update(dt); moveTags(); cursor(dt);
  }
  const render = () => G.render(cv.focus, cv.range, cv.dim);
  function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); G.resize(); }

  let fps = 60;
  function boot() {
    scene = new T.Scene(); camera = new T.PerspectiveCamera(28, 1, 0.6, 700);
    try { renderer = G.init($("view"), scene, camera); } catch (e) { console.warn(e.message); $("title").hidden = true; $("nogl").hidden = false; return; }
    R.build(scene); initSparks(); populate(); dress();
    beam = new T.Mesh(new T.CylinderGeometry(0.5, 0.9, 18, 16, 1, true), G.fxMat("void main(){ float a=pow(1.-vUv.y,2.2)*(.7+.3*sin(uTime*2.5+vUv.x*18.)); gl_FragColor=vec4(vec3(1.3,.55,.14)*a*.13,1.); }")); beam.layers.set(1); scene.add(beam);
    marker = new T.Mesh(new T.RingGeometry(0.62, 0.72, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); marker.layers.set(1); marker.visible = false; scene.add(marker);
    FW.boss.init(scene, { tween, after, shake, burst, say, banner, boon, hud, playing: () => S.mode === "play", won: bossWon, dodged: () => { burst(v.copy(pl.pos).setY(1), "#46e6dc", 14, 5); FW.audio.tick(); }, flawless: () => { const c = FW.forge.cur(), r = S.boss || c; return !!r && r.hints === 0 && r.errors <= 1; }, cine: (sec) => { FW.player.stop(); setMode("cut"); const h = FW.boss.home(); S.shot = { eye: new T.Vector3(h.x - 7, 4, h.z + 24), look: new T.Vector3(h.x, 5.5, h.z), fov: 40 }; after(sec, () => { if (S.mode === "cut") setMode("play"); }); }, resume: () => { const Q = rifts[4]; if (S.mode === "play") openRift(Q); } });
    FW.forge.init(scene, camera, { tween, after, left: () => setMode("play") });
    FW.player.bindInput($("view"), { key, tap, ground, strike, boon, playing: () => S.mode === "play", step: () => { FW.audio.step(); burst(v.copy(pl.pos).setY(0.06), "#4a6a78", 2, 1.6); }, ward: () => { if (!boon("ward") || S.ward > 0) return false; S.ward = 12; burst(v.copy(pl.pos).setY(1), "#ffd98a", 30, 6); FW.audio.clang(); return true; } });
    addEventListener("resize", resize); G.setScale(Math.min(devicePixelRatio || 1, G.quality.max)); resize();
    $("go").onclick = play; $("b-menu").onclick = () => menu(true); $("m-close").onclick = () => menu(false); $("m-sound").onclick = () => { $("m-sound").textContent = "Sound: " + (FW.audio.toggle() ? "on" : "off"); }; $("e-go").onclick = () => { try { sessionStorage.setItem("fractura.go", "1"); } catch (e) { /* fine */ } location.reload(); };
    if (save.stage || save.tide > 1) $("go").textContent = "Continue"; document.body.dataset.mode = "title";
    let last = performance.now(); const loop = (now) => { if (!FW.manual) { const ms = now - last; if (ms > 0 && ms < 500) fps += (1000 / ms - fps) * 0.05; tick(Math.min(0.05, ms / 1000)); if (!document.hidden && S.time > 3) G.pace(ms); render(); } last = now; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    FW.test = { S, save, rifts, ores, nulls, urns, tick, render, camera, info: () => G.info(), openRift };       // used by tests/play.js
    let go = null; try { go = sessionStorage.getItem("fractura.go"); sessionStorage.removeItem("fractura.go"); } catch (e) { /* fine */ } if (go) play();
  }
  boot();
})(window);
