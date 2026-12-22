/* FRACTURA 3D — the game loop: courts, embers, gates, rewards, the Titan, menus. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, M = g.FracturaMastery, C = g.FracturaComparison, R = FW.realm, A = FW.actors, G = FW.gfx, { ISLES } = R, { pl, cam } = FW.player;
  const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, coarse = matchMedia("(pointer: coarse)").matches;

  // Four gates and a Titan. Each court pairs something to DO with something to WORK OUT. The first tide is fixed so it
  // teaches in order; later tides shuffle both, and bring in angles.
  const COURTS = [
    { name: "The Drowned Court", kind: "chest" }, { name: "Court of Broken Swords", kind: "golem" }, { name: "The Sunken Fountain", kind: "tower" }, { name: "The Scribe's Court", kind: "golem", exam: true }, { name: "Hall of the Null Titan", boss: true, ask: "model" },
  ];
  function plan(tide) {
    if (tide <= 1) return [["mine", "model"], ["horde", "swap"], ["relay", "tank"], ["storm", "path"]]; if (tide === 2) return [["relay", "beam"], ["storm", "swap"], ["mine", "path"], ["horde", "tank"]];
    const mix = (a, n) => a.map((x, k) => [FW.hash(tide, k, n), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]), acts = mix(["mine", "horde", "relay", "storm"], 5), asks = mix(["model", "swap", "tank", "path", "beam"], 9); return acts.map((a, k) => [a, asks[k]]);
  }
  const BOONS = [
    { id: "wave", name: "Ember Wave", text: "Hammer hits everything around you. Double damage to the Titan.", sign: "✹" }, { id: "step", name: "Stormstep", text: "Roll farther and almost twice as often.", sign: "↯" },
    { id: "ward", name: "Aegis", text: "A shield blocks one shove, then returns after 12 seconds.", sign: "⛨" }, { id: "gold", name: "Golden Touch", text: "Every coin you earn this tide is doubled.", sign: "❂" },
    { id: "swift", name: "Swift Boots", text: "Walk 28% faster.", sign: "➶" }, { id: "luck", name: "Lucky Urns", text: "Urns hold four times as many coins.", sign: "✦" },
  ];
  const NEED = 3;
  const sv = M.state(); sv.isle1 = Object.assign({ tide: 1, stage: 0, shards: [], skin: "ember", owned: ["ember"], clean: 0, boons: [], streak: 0 }, sv.isle1); const save = sv.isle1;
  plan(save.tide).forEach(([act, ask], i) => Object.assign(COURTS[i], { act, ask }));
  const HEARTS = 5, S = { mode: "title", embers: 0, time: 0, ward: 0, court: -1, hp: HEARTS, heal: 0, combo: 0, lastHit: -9, freeze: 0, ready: false }, TR = g.FracturaTrials, FO = FW.foes, QU = FW.quests;
  const tweens = [], timers = [], ores = [], urns = [], rifts = [], tags = [];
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
    const s = save.stage, b = FW.boss.B; if (s < 4) return !S.ready ? QU.text(QU.Q[s], S.embers, NEED) : ["Open the gate", rifts[s].kind === "path" ? "Stand on the right stones" : rifts[s].started ? "Finish the question at the anvil" : "Solve the question at the anvil"];
    return { asleep: ["Hall of the Titan", "Walk in"], waking: ["The Null Titan", "It is waking"], guard: b.phase === 1 ? ["Half 1 of 2", "Draw the Titan's model at the anvil"] : ["Half 2 of 2", "Find the numbers at the anvil"], falling: ["It falls", "Get ready"], down: ["Strike the red core", "Click it. Roll through the rings."], rising: ["It rises again", "One half left"], dead: ["The Titan is broken", ""] }[b.state];
  }
  function hud() { $("h-coin").textContent = sv.coins; $("h-shard").textContent = save.shards.length + "/4"; const [a, b, f] = goal(); $("goal-k").textContent = a; $("goal-t").textContent = b; $("goal-bar").hidden = f === undefined || f === null; $("goal-bar").style.setProperty("--f", f || 0); if (S.hpShown !== S.hp) { S.hpShown = S.hp; $("hearts").innerHTML = Array.from({ length: HEARTS }, (_, i) => `<i class="${i < S.hp ? "" : "off"}"></i>`).join(""); $("hearts").setAttribute("aria-label", `Health ${S.hp} of ${HEARTS}`); } $("h-boons").innerHTML = save.boons.map((id) => { const x = BOONS.find((q) => q.id === id); return x ? `<i title="${x.name}: ${x.text}">${x.sign}</i>` : ""; }).join(""); $("h-streak").textContent = save.streak > 1 ? `No-help streak ${save.streak}` : ""; }

  // ---- filling the courts ----
  const put = (o, x, z, face) => { o.position.set(x, 0, z); if (face !== undefined) o.rotation.y = face; scene.add(o); return o; };
  function tag(obj, up, html, i, rel) { const e = document.createElement("div"); e.className = "say3d" + (rel ? " relic" : ""); e.innerHTML = html; e.hidden = true; $("labels").appendChild(e); tags.push({ e, obj, up, i, rel }); }
  const spots = [], power = (i) => Math.min(9, i + (save.tide - 1) * 2);
  function spot(i, n, gap, rMax) { const I = ISLES[i]; for (let t = 0; t < 400; t++) { const a = FW.hash(t, n, I.x + I.z) * 6.283, d = 1.8 + FW.hash(t, n + 50, I.z) * (rMax || I.r - 3.6), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (R.canWalk(x, z) && R.canWalk(x + 0.9, z) && R.canWalk(x - 0.9, z) && R.canWalk(x, z + 0.9) && R.canWalk(x, z - 0.9) && spots.every((s) => Math.hypot(s[0] - x, s[1] - z) > Math.max(gap, s[2])) && [...ores, ...urns].every((o) => !o.live || Math.hypot(o.x - x, o.z - z) > 1.5)) { spots.push([x, z, Math.min(gap, 1.9)]); return [x, z]; } } return null; }
  const roomy = (x, z) => { if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => R.canWalk(x + a, z + b)) || !spots.every((s) => Math.hypot(s[0] - x, s[1] - z) > s[2])) return false; spots.push([x, z, 1.9]); return true; };
  function populate() {
    R.settle();
    ISLES.forEach((I, i) => {
      const D = COURTS[i], [dx, dz] = I.dir, k = D.boss ? -7.5 : 2.6, at = new T.Vector3(I.x + dx * k, 0, I.z + dz * k), face = Math.atan2(-dx, -dz), an = A.anvil(); put(an.o, at.x, at.z, face); R.block(at.x, at.z, 0.9); an.lit.visible = !!D.boss;
      const lv = Math.max(save.tide, 1), kind = D.ask === "model" ? null : D.ask, rift = kind ? TR.generate(kind, lv) : C.generate(D.boss ? "trio" : save.tide === 1 ? "total" : ["total", "part", "diff"][Math.floor(Math.random() * 3)], lv, { pair: D.kind });
      rifts.push({ i, D, kind, rift, an, at, dir: I.dir, started: false, boss: !!D.boss }); spots.push([at.x, at.z, 2.4]);
      if (!D.boss) [1, -1].forEach((s, n) => { const x = I.x + dx * 4.3 - dz * s * -3.4, z = I.z + dz * 4.3 + dx * s * -3.4, o = put(A.keeper(D.kind, !n), x, z, face); R.block(x, z, 0.8); spots.push([x, z, 1.9]); if (!D.exam && !kind) { const r = rift.rows; tag(o, { tower: n ? 3.2 : 4.6, golem: n ? 2.8 : 3.7, chest: 2.1 }[D.kind], n ? `<b>${r[1].game}</b>` : `<b>${r[0].game}</b>${r[0].units} times as many ${rift.legend[2][0]}`, i); } });
    });
    R.settle();
    ISLES.forEach((I, i) => {
      if (i === 4) return; const D = COURTS[i]; if (i < save.stage) { R.openCauseway(i, scene); R.portals[i].open = 1; }
      if (!save.shards.includes(i)) { const p = spot(i, 5, 3.4) || spot(i, 6, 2.2); if (p) QU.relic(i, p[0], p[1]); } if (i < save.stage) return;
      QU.add(i, D.act); for (let n = 0; n < (D.act === "mine" ? 4 : 1); n++) { const p = spot(i, n, 1.9); if (p) { ores.push({ i, o: put(A.ore(), p[0], p[1], n), x: p[0], z: p[1], live: true }); R.block(p[0], p[1], 0.35); } }
      for (let n = 0; n < 2; n++) { const p = spot(i, n + 20, 1.6); if (p) { urns.push({ i, o: put(A.urn(n), p[0], p[1], n), x: p[0], z: p[1], live: true }); R.block(p[0], p[1], 0.3); } }
    }); R.settle(); QU.relics.forEach((r) => tag({ position: { x: r.x, z: r.z } }, 3.2, "Lost relic", r.i, r));
  }

  // ---- things the player can click ----
  function usable() {
    const out = [], near = (x, z) => Math.hypot(x - pl.pos.x, z - pl.pos.z) < 26; const thing = (o, reach, up, big) => out.push({ x: o.x, y: up, z: o.z, big, attack: true, reach, pos: () => (o.live ? o : null) });
    FO.list.forEach((o) => o.live && near(o.x, o.z) && thing(o, 1.35 + o.K.body, o.K.up, o.kind === "eight" ? 1.6 : 1.15)); QU.relics.forEach((o) => o.live && near(o.x, o.z) && out.push({ x: o.x, y: 1.5, z: o.z, reach: 1.2, big: 1.4, pos: () => (o.live ? o : null), use: () => {} })); { const q = QU.Q[save.stage]; if (q && q.kind === "relay" && q.state === "run") q.items.forEach((o) => !o.on && out.push({ x: o.x, y: 1.4, z: o.z, reach: 1.5, big: 1.3, beacon: true, pos: () => (o.on ? null : o), use: () => QU.light(q, o) })); } ores.forEach((o) => o.live && near(o.x, o.z) && thing(o, 1.6, 0.7)); urns.forEach((o) => o.live && near(o.x, o.z) && thing(o, 1.5, 0.5));
    const Q = rifts[save.stage]; if (Q && !(S.ready && Q.kind === "path") && near(Q.at.x, Q.at.z)) out.push({ x: Q.at.x, y: 1, z: Q.at.z, reach: 2.3, anvil: true, pos: () => Q.at, use: () => useAnvil(Q) });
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
    if (S.mode !== "play") return; if (Q.boss ? FW.boss.B.state !== "guard" : !S.ready) { say(Q.boss ? "Not now. Watch the Titan!" : `The anvil is cold. ${{ mine: `It needs ${NEED} embers from the glowing crystals.`, horde: "Beat the pack to light it.", relay: "Light all three beacons to wake it.", storm: "Fill the circle of light to wake it." }[Q.D.act]}`); return; } if (Q.kind === "path") { say("No anvil needed here. Stand on the right stones."); return; }
    openRift(Q);
  }
  function openRift(Q) {
    FW.player.stop(); setMode("forge"); const c = FW.forge.cur(); if (Q.started && c && c.rift === Q.rift) { FW.forge.open(); return; }
    Q.started = true; const exam = !!Q.D.exam || (Q.boss && save.tide > 1);
    FW.forge.begin({ rift: Q.rift, exam, due: M.isDue(Q.rift.heuristic), coach: save.stage === 0 && save.tide === 1, prize: Q.boss ? "No hints: your first strike on each fall counts double." : "Solve it with no hints to choose a power.", at: new T.Vector3(Q.at.x - Q.dir[1] * -1.6, 2.5, Q.at.z + Q.dir[0] * -1.6), dir: Q.dir, breaks: Q.boss ? [0] : [], onBreak: () => { setMode("play"); FW.boss.stagger(); }, onDone: (res) => (Q.boss ? bossSolved(res) : opened(Q, res)) });
  }
  // A solved question: the gate opens, the causeway rises, and good work without help earns a power.
  const noHelp = (res) => res.hints === 0 && res.errors <= 1;
  function reward(res) { const gain = M.record(res.rift, res), good = noHelp(res); if (gain.perfect) save.clean++; save.streak = good ? save.streak + 1 : 0; const extra = (boon("gold") ? gain.coins : 0) + (good ? coins(10 * Math.min(save.streak, 5)) : 0); if (boon("gold")) M.addCoins(gain.coins); M.save(); hud(); return { good, coins: gain.coins + extra }; }
  function opened(Q, res) {
    FW.forge.end(); setMode("cut"); const I = ISLES[Q.i], [dx, dz] = I.dir, N = ISLES[Q.i + 1], P = R.portals[Q.i], w = reward(res); save.stage = Q.i + 1; S.embers = 0; S.ready = false; S.hp = HEARTS; M.save(); shake(0.3);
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
    const w = reward(S.boss), extra = coins(50); setMode("end"); $("ending").hidden = false; FW.audio.forge(); $("e-text").textContent = `This tide you solved it five ways: ${COURTS.slice(0, 4).map((c) => ({ model: "bar models", swap: "supposition", tank: "volume", path: "patterns", beam: "angles" }[c.ask])).join(", ")}, and the Titan\'s own model. The next tide shuffles the courts and makes the Hollow tougher.`; $("e-stats").textContent = `+${w.coins + extra} coins. Solved without a slip this tide: ${save.clean} of 5. Relics found: ${save.shards.length} of 4.`;
    Object.assign(save, { tide: save.tide + 1, stage: 0, shards: [], clean: 0, boons: [] }); M.save();
  }

  // ---- modes and menus ----
  function setMode(m) { S.mode = m; $("hud").hidden = m !== "play"; Object.keys(FW.player.keys).forEach((k) => (FW.player.keys[k] = false)); if (m !== "play") { tags.forEach((t) => (t.e.hidden = true)); $("aim").hidden = $("aim2").hidden = true; } if (m === "forge") $("banner").hidden = $("tip").hidden = true; document.body.dataset.mode = m; }
  function menu(open) { if (open) { FW.player.stop(); setMode("menu"); skins(); $("m-sound").textContent = "Sound: " + (FW.audio.isOn() ? "on" : "off"); G.probe(16); $("m-fps").textContent = "Measuring this screen…"; after0(speedNote); } else setMode("play"); $("menu").hidden = !open; }
  // After a fresh measurement of the screen: say honestly whether the limit is the game or the device.
  const after0 = (fn) => setTimeout(fn, 900); function speedNote() { const cap = Math.round(1000 / G.clock.period), now = Math.min(cap, Math.round(fps)); $("m-fps").textContent = cap < 50 ? `This device is limiting every app here to ${cap} frames per second. On a phone or tablet, turn off Low Power Mode. If you opened the game inside another app, open it in the browser.` : `Running at ${now} of ${cap} frames per second.` + (now < cap * 0.85 && now < 58 ? " The game is lowering its sharpness to catch up." : ""); }
  function dress() { if (hero) scene.remove(hero.o); hero = A.smith(save.skin); scene.add(hero.o); }
  function skins() {
    const w = $("skins"), hex = (n) => "#" + n.toString(16).padStart(6, "0"); w.innerHTML = "";
    A.SKINS.forEach((k) => { const own = save.owned.includes(k.id), b = document.createElement("button"); b.type = "button"; b.className = save.skin === k.id ? "on" : ""; b.innerHTML = `<i style="background:linear-gradient(${hex(k.glow)} 22%,${hex(k.cloak)} 22%)"></i>${k.name}<small>${save.skin === k.id ? "Wearing" : own ? "Owned" : k.price + " coins"}</small>`;
      b.onclick = () => { if (!own) { if (sv.coins < k.price) { $("skin-note").textContent = `${k.name} needs ${k.price - sv.coins} more coins.`; FW.audio.soft(); return; } M.addCoins(-k.price); save.owned.push(k.id); FW.audio.coin(); } save.skin = k.id; dress(); M.save(); skins(); hud(); }; w.appendChild(b); });
  }
  function play() {
    FW.audio.start(); $("title").hidden = true; G.probe(12); const I = ISLES[save.stage], at = entrance(save.stage); FW.player.teleport(at[0], at[1]); pl.face = Math.atan2(I.dir[0], I.dir[1]); cam.yaw = FW.player.gateYaw(); setMode("play"); hud();
    if (save.stage < 4 && COURTS[save.stage].act === "mine") say(coarse ? "Tap the ground to walk. Tap a glowing crystal to break it." : "Click the ground to walk. Click a glowing crystal to break it.", 8); after(30, () => $("keys").classList.add("gone"));
  }

  // ---- hammer ----
  function strike() {
    if (FW.boss.strike()) return; const wide = boon("wave"), fx = pl.pos.x + Math.sin(pl.face) * (wide ? 0.4 : 0.9), fz = pl.pos.z + Math.cos(pl.face) * (wide ? 0.4 : 0.9), hit = (o) => o.live && Math.hypot(o.x - fx, o.z - fz) < (wide ? 2.9 : 1.5); let any = false; if (wide) burst(v.set(fx, 0.3, fz), "#ff9a3d", 18, 7);
    const gone = (o, color) => { o.live = false; any = true; scene.remove(o.o); burst(v.set(o.x, 0.8, o.z), color, 24, 6); };
    // Every third swing in a row lands heavy: double damage and a real shove.
    let foe = false; S.combo = S.time - S.lastHit < 1.3 ? S.combo : 0; const heavy = S.combo % 3 === 2; FO.list.slice().forEach((n) => { if (Math.hypot(n.x - fx, n.z - fz) < (wide ? 2.9 : 1.5) + n.K.body * 0.5 && FO.hurt(n, heavy ? 2 : 1, pl.pos.x, pl.pos.z)) { foe = any = true; burst(v.set(n.x, 1.1, n.z), heavy ? "#ffb04a" : "#fff3d0", heavy ? 22 : 9, heavy ? 8 : 5); } }); if (foe) { S.combo++; S.lastHit = S.time; S.freeze = heavy ? 0.075 : 0.04; if (heavy) { FW.audio.clang(); shake(0.28); } }
    ores.forEach((o) => { if (!hit(o)) return; gone(o, "#ff9a3d"); FW.audio.mine(); R.unblock(o.x, o.z, 0.35); R.settle(); if (QU.Q[o.i] && QU.Q[o.i].kind === "mine") ember(o); else coins(4); });
    urns.forEach((o) => { if (!hit(o)) return; gone(o, "#b98a5a"); R.unblock(o.x, o.z, 0.3); R.settle(); coins(boon("luck") ? 12 : 3); FW.audio.coin(); if (S.hp < HEARTS) { S.hp++; burst(v.set(o.x, 1, o.z), "#ff5a6a", 16, 4); } });
    if (any) { FW.audio.hit(); shake(0.12); if (!foe) M.save(); hud(); }
  }
  // Health is only ever about the fight. Nothing owned is lost, and wrong answers never touch it.
  function hurt() { S.heal = 5; S.combo = 0; if (S.hp <= 0) return; S.hp--; $("hurt").style.opacity = 1; S.red = 1; shake(0.25); hud(); if (S.hp <= 0) fallen(); }
  function fallen() {
    pl.down = true; FW.player.stop(); setMode("cut"); const p = pl.pos.clone(); S.shot = { eye: new T.Vector3(p.x + 5, 7, p.z + 7), look: new T.Vector3(p.x, 0.8, p.z), fov: 34 }; banner("Knocked down", "You keep everything. Get up!", 2); FW.audio.slam(); QU.reset(QU.Q[save.stage]); FW.boss.clear();
    after(1.9, () => { const a = entrance(save.stage); FW.player.teleport(a[0], a[1]); pl.down = false; pl.shield = 2.5; S.hp = HEARTS; burst(v.copy(pl.pos).setY(1), "#ffb04a", 40, 6); if (S.mode === "cut") setMode("play"); hud(); });
  }
  const entrance = (i) => { const I = ISLES[i], p = i ? ISLES[i - 1].dir : [1, 0]; return R.nearest(I.x - p[0] * (I.r - 3), I.z - p[1] * (I.r - 3), 8); };
  function lit(i) { const Q = rifts[i]; S.ready = true; if (Q.kind === "path") { $("tip").hidden = true; sayT = 0; after(0.6, () => { Q.started = true; QU.runes(Q, { exam: !!Q.D.exam, due: M.isDue(Q.rift.heuristic), done: (res) => opened(Q, res) }); }); } else { Q.an.lit.visible = true; burst(v.copy(Q.at).setY(1.3), "#ff9a3d", 40, 6); say("The anvil is lit. Click it to open the question.", 5); } FW.audio.clang(); shake(0.2); hud(); }
  function ember(o) {
    if (o.i !== save.stage || rifts[o.i].started || S.embers >= NEED) return; const n = ++S.embers, Q = rifts[o.i], m = new T.Mesh(sparkMesh.geometry, new T.MeshBasicMaterial({ color: new T.Color(6, 2.2, 0.4) })), x = o.x, z = o.z; scene.add(m); m.scale.setScalar(0.24);
    tween(0.9, (t) => { m.position.set(x + (Q.at.x - x) * t, 0.8 + Math.sin(t * Math.PI) * 2.4 + t * 0.5, z + (Q.at.z - z) * t); m.rotation.set(t * 7, t * 5, 0); }, () => { scene.remove(m); burst(v.copy(Q.at).setY(1.3), "#ff9a3d", 14, 4); if (n === NEED) QU.win(QU.Q[o.i]); }); if (n === 2 && o.i + save.tide > 0 && FO.count(o.i) === 0) after(0.8, () => { if (S.ready || save.stage !== o.i) return; for (let k = 0; k <= Math.min(2, power(o.i) >> 1); k++) { const p = R.nearest(x + 1 + k, z + 1, 5); if (p) FO.spawn(k === 2 ? "seven" : "zero", p[0], p[1], o.i, power(o.i)); } if (save.tide === 1) say("A Hollow! Click it to strike. Press Roll when it rears back.", 5); });
  }
  function key(e) {
    if (S.mode === "forge") return FW.forge.keydown(e); if (e.code === "Escape") { if (S.mode === "menu") { menu(false); return true; } if (S.mode === "play") { menu(true); return true; } }
    if (S.mode === "play" && !e.repeat) { if (e.code === "KeyF") { const u = usable().filter((q) => q.attack).map((q) => [Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z), q]).sort((a, b) => a[0] - b[0])[0]; if (u && u[0] < 4) FW.player.engage(u[1]); else FW.player.swing(); return true; } if (e.code === "KeyE") { const Q = rifts[save.stage]; if (Q && Math.hypot(Q.at.x - pl.pos.x, Q.at.z - pl.pos.z) < 4) useAnvil(Q); return true; } } return false;
  }

  // ---- every frame ----
  function world(dt) {
    ores.forEach((o) => { if (o.live) o.o.rotation.y += dt * 0.15; }); S.ward -= dt; FO.update(dt, pl, S.mode === "play");
    if (S.red > 0) { S.red = Math.max(0, S.red - dt * 1.8); $("hurt").style.opacity = S.red.toFixed(2); } if (S.mode === "play" && S.hp < HEARTS && (S.heal -= dt) <= 0) { S.heal = 2.5; S.hp++; hud(); }
    const court = R.isleAt(pl.pos.x, pl.pos.z); if (S.mode === "play" && court >= 0 && court !== S.court) { S.court = court; cam.auto = 3; if (court < save.stage || court === 4 || COURTS[court].act === "mine") banner(COURTS[court].name, court < 4 ? `Gate ${court + 1} of 4` : "", 2.8); } QU.update(dt, S.mode === "play", court);
    if (save.stage === 4 && S.mode === "play" && court === 4 && pl.pos.z < ISLES[4].z + ISLES[4].r - 2.5) FW.boss.wake(); FW.boss.update(dt, pl);
    const Q = rifts[save.stage], on = Q && (S.mode === "play" || S.mode === "title") && (Q.boss ? FW.boss.B.state === "guard" : S.ready && Q.kind !== "path"); beam.visible = !!on; if (on) { beam.position.set(Q.at.x, 9, Q.at.z); }
    if (markT > 0) { markT -= dt * 1.6; marker.visible = markT > 0; const k = 0.55 + (1 - markT) * 0.35; marker.scale.set(k, 1, k); marker.material.opacity = Math.max(0, markT); }
  }
  const cEye = new T.Vector3(-16, 10, 12), cLook = new T.Vector3(6, 3, 0), cv = { shift: 0, fov: 28, focus: 27, range: 12, dim: 0 }; let camFov = 0;
  function moveCamera(dt) {
    let q, k = 5; if (S.mode === "title") { const a = S.time * 0.07; q = { eye: new T.Vector3(-13 + Math.sin(a) * 1.5, 6.2 + Math.sin(a * 0.7) * 0.6, 6.5 + Math.cos(a) * 2), look: new T.Vector3(5.5, 2.6, -0.6), fov: 38, range: 12 }; k = 1.6; } else if (S.mode === "forge") q = FW.forge.view(); else if ((S.mode === "cut" || S.mode === "boon") && S.shot) { q = S.shot; k = 2.6; } else { q = FW.player.follow(dt); k = S.back > 0 ? 5 : 40; q.shift = QU.run() ? -Math.min(innerHeight * 0.17, $("rune").offsetHeight / 2) : 0; }
    if (S.mode === "forge" || S.mode === "cut" || S.mode === "boon" || S.mode === "title") S.back = 0.9; else S.back -= dt;
    const f = 1 - Math.exp(-dt * k), tall = innerWidth < innerHeight; cEye.lerp(q.eye, f); cLook.lerp(q.look, f); const F = q.fov ? (tall && S.mode !== "forge" ? q.fov * 1.35 : q.fov) : 28, d = q.focus || q.eye.distanceTo(q.look); cv.shift += ((q.shift || 0) - cv.shift) * f; cv.fov += (F - cv.fov) * f; cv.focus += (d - cv.focus) * f; cv.range += ((q.range || Math.max(9, d * 0.5)) - cv.range) * f; cv.dim += ((q.dim || 0) - cv.dim) * f;
    camera.position.copy(cEye); if (shakeV > 0) { shakeV = Math.max(0, shakeV - dt * 1.4); camera.position.x += (Math.random() - 0.5) * shakeV * 0.4; camera.position.y += (Math.random() - 0.5) * shakeV * 0.4; } if (Math.abs(camFov - cv.fov) > 0.01) { camera.fov = camFov = cv.fov; camera.updateProjectionMatrix(); }
    camera.lookAt(cLook); if (Math.abs(cv.shift) > 0.5) camera.setViewOffset(innerWidth, innerHeight, 0, cv.shift, innerWidth, innerHeight); else if (camera.view) camera.clearViewOffset(); camera.updateMatrixWorld();
    G.U.uHero.value.copy(S.mode === "play" || S.mode === "menu" ? pl.pos : cLook).setY(S.mode === "forge" ? cLook.y - 1 : 0); G.U.uFade.value = S.mode === "play" || S.mode === "menu" || S.mode === "forge" ? 1 : 0;
  }
  const pin = (e, x, y, z, base) => { v.set(x, y, z).project(camera); e.style.transform = `translate(-50%,${base}) translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`; return v.z < 1; };
  // Like pin, but the label stops at the screen edge, so an answer is never hidden.
  const pinIn = (e, x, y, z, top) => { v.set(x, y, z).project(camera); const px = Math.max(34, Math.min(innerWidth - 34, ((v.x + 1) / 2) * innerWidth)), py = Math.max(top, Math.min(innerHeight - 26, ((1 - v.y) / 2) * innerHeight)); e.style.transform = `translate(-50%,-50%) translate(${px}px,${py}px)`; };
  function moveTags() {
    if (S.mode !== "play") return; tags.forEach((t) => { const p = t.obj.position, near = t.rel ? t.rel.live && Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) < 14 : Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) < 6.5 && t.i === save.stage; t.e.hidden = !near; if (near) pin(t.e, p.x, t.up, p.z, "-100%"); });
    // One arrow always points at the next thing to do.
    const Q = rifts[save.stage], b = FW.boss.B.state; let a = null, h = 2.4; if (Q && Q.boss) { if (b === "guard" || b === "asleep") a = Q.at; else if (b === "down") { a = FW.boss.corePoint(); h = 3.4; } } else if (Q) { if (S.ready) a = Q.kind === "path" ? null : Q.at; else if (Q.D.act !== "mine") { a = S.court === save.stage ? QU.target(QU.Q[save.stage]) : { x: ISLES[save.stage].x, z: ISLES[save.stage].z }; if (a && a.h) h = a.h; } else { let bd = 1e9; ores.forEach((o) => { if (o.live && o.i === save.stage) { const d = Math.hypot(o.x - pl.pos.x, o.z - pl.pos.z); if (d < bd) { bd = d; a = o; } } }); h = 2; } }
    // A teal pointer always knows where this court's relic is.
    const L = QU.relics.find((r) => r.live && r.i === Math.max(0, S.court)), t = $("aim2"); t.hidden = !L; if (L) { v.set(L.x, 2, L.z).project(camera); const x = ((v.x + 1) / 2) * innerWidth, y = ((1 - v.y) / 2) * innerHeight, out = x < 24 || x > innerWidth - 24 || y < 100 || y > innerHeight - 90; t.hidden = !out; if (out) t.style.transform = `translate(-50%,-50%) translate(${Math.max(26, Math.min(innerWidth - 26, x))}px,${Math.max(112, Math.min(innerHeight - 100, y))}px) scale(${1 + Math.sin(S.time * 4) * 0.15})`; }
    const e = $("aim"); e.hidden = !a; if (a) { v.set(a.x, h, a.z).project(camera); const m = 34, x = Math.max(m, Math.min(innerWidth - m, ((v.x + 1) / 2) * innerWidth)), y = Math.max(110, Math.min(innerHeight - 90, ((1 - v.y) / 2) * innerHeight)); e.style.transform = `translate(-50%,-100%) translate(${x}px,${y + Math.sin(S.time * 4) * 4}px)`; }
  }
  let hoverT = 0; function cursor(dt) { if (S.mode !== "play" || (hoverT -= dt) > 0) return; hoverT = 0.12; const h = FW.player.hover(); if (h && h[2] === "mouse") document.body.classList.toggle("hot", !!pick(h[0], h[1])); }
  const realmApi = { caw: () => FW.audio.caw(), thunder: () => after(1.2, () => FW.audio.thunder()) };
  function tick(dt) {
    if (S.freeze > 0) { S.freeze -= dt; dt *= 0.12; }      // a beat of stillness when the hammer lands
    S.time += dt; G.U.uTime.value = S.time;
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t = Math.min(1, w.t + dt / w.dur); w.fn(w.t); if (w.t >= 1) { tweens.splice(i, 1); if (w.done) w.done(); } }
    for (let i = timers.length - 1; i >= 0; i--) { const w = timers[i]; if ((w.t -= dt) <= 0) { timers.splice(i, 1); w.fn(); } }
    if (sayT > 0 && S.mode === "play" && (sayT -= dt) <= 0) $("tip").hidden = true; $("tip").style.visibility = S.mode === "play" ? "" : "hidden"; if (banT > 0 && (banT -= dt) <= 0) $("banner").hidden = true;
    if (S.mode !== "menu") { FW.player.update(dt, hero, S.mode === "play"); world(dt); } updateSparks(dt); moveCamera(dt); R.update(dt, S.time, S.mode === "title" ? v.set(4, 0, 0).clone() : pl.pos, camera, realmApi); FW.forge.update(dt); moveTags(); cursor(dt);
  }
  const render = () => G.render(cv.focus, cv.range, cv.dim);
  function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); G.fit(); }

  let fps = 60;
  function boot() {
    scene = new T.Scene(); camera = new T.PerspectiveCamera(28, 1, 0.6, 700);
    try { renderer = G.init($("view"), scene, camera); } catch (e) { console.warn(e.message); $("title").hidden = true; $("nogl").hidden = false; return; }
    R.build(scene); initSparks(); QU.init({ scene, spot, roomy, power, burst, say, banner, tween, after, shake, hud, lit, pinIn, stage: () => save.stage, started: (i) => rifts[i].started, found: (i) => { save.shards.push(i); const n = coins(15); M.save(); hud(); say(`Lost relic ${save.shards.length} of 4! +${n} coins.`, 3.5); } }); populate(); dress();
    beam = new T.Mesh(new T.CylinderGeometry(0.5, 0.9, 18, 16, 1, true), G.fxMat("void main(){ float a=pow(1.-vUv.y,2.2)*(.7+.3*sin(uTime*2.5+vUv.x*18.)); gl_FragColor=vec4(vec3(1.3,.55,.14)*a*.13,1.); }")); beam.layers.set(1); scene.add(beam);
    marker = new T.Mesh(new T.RingGeometry(0.62, 0.72, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); marker.layers.set(1); marker.visible = false; scene.add(marker);
    FW.boss.init(scene, { tween, after, shake, burst, say, banner, boon, hud, playing: () => S.mode === "play", won: bossWon, dodged: () => { burst(v.copy(pl.pos).setY(1), "#46e6dc", 14, 5); FW.audio.tick(); }, flawless: () => { const c = FW.forge.cur(), r = S.boss || c; return !!r && r.hints === 0 && r.errors <= 1; }, cine: (sec) => { FW.player.stop(); setMode("cut"); const h = FW.boss.home(); S.shot = { eye: new T.Vector3(h.x - 7, 4, h.z + 24), look: new T.Vector3(h.x, 5.5, h.z), fov: 40 }; after(sec, () => { if (S.mode === "cut") setMode("play"); }); }, resume: () => { const Q = rifts[4]; if (S.mode === "play") openRift(Q); } });
    FO.init(scene, camera, { burst, sound: (k) => FW.audio[k](), slam: (n) => { FW.audio.slam(); shake(0.4); burst(v.set(n.x, 0.2, n.z), "#ff5a4a", 34, 8); }, died: (n) => { FW.audio.coin(); coins(n.K.coins); hud(); } });
    FW.forge.init(scene, camera, { tween, after, left: () => setMode("play") });
    FW.player.bindInput($("view"), { key, tap, ground, strike, boon, hurt, playing: () => S.mode === "play", step: () => { FW.audio.step(); burst(v.copy(pl.pos).setY(0.06), "#4a6a78", 2, 1.6); }, ward: () => { if (!boon("ward") || S.ward > 0) return false; S.ward = 12; burst(v.copy(pl.pos).setY(1), "#ffd98a", 30, 6); FW.audio.clang(); return true; } });
    addEventListener("resize", resize); resize();
    $("go").onclick = play; $("b-menu").onclick = () => menu(true); $("m-close").onclick = () => menu(false); $("m-sound").onclick = () => { $("m-sound").textContent = "Sound: " + (FW.audio.toggle() ? "on" : "off"); }; $("e-go").onclick = () => { try { sessionStorage.setItem("fractura.go", "1"); } catch (e) { /* fine */ } location.reload(); };
    if (save.stage || save.tide > 1) $("go").textContent = "Continue"; document.body.dataset.mode = "title";
    G.compile(); G.probe(18); let last = performance.now(); const loop = (now) => { requestAnimationFrame(loop); const ms = now - last; last = now; if (FW.manual) return; if (G.probed(ms)) return; if (ms > 0 && ms < 500) fps += (1000 / ms - fps) * 0.05; tick(Math.min(0.05, ms / 1000)); if (!document.hidden && S.time > 1) G.pace(ms); render(); }; requestAnimationFrame(loop);
    FW.test = { S, save, rifts, ores, foes: FO, quests: QU, urns, COURTS, tick, render, camera, scene, info: () => G.info(), openRift };       // used by tests/play.js
    let go = null; try { go = sessionStorage.getItem("fractura.go"); sessionStorage.removeItem("fractura.go"); } catch (e) { /* fine */ } if (go) play();
  }
  boot();
})(window);
