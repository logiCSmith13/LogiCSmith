/* FRACTURA 3D — the Null Titan. One 4-mark question in two clean halves:
     1  draw the model    → it falls → strike the core
     2  find the numbers  → it falls → strike the core → it breaks
   The Titan only ever falls when a half is finished, never in the middle of one. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW;
  const B = { state: "asleep", phase: 1, hits: 0, need: [4, 6], rings: [], rocks: [], t: 0, fall: 0, rise: 0 };
  let scene, api, m, home; const ringGeo = new T.TorusGeometry(1, 0.032, 6, 72), diskGeo = new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const hot = (o) => new T.MeshBasicMaterial({ color: new T.Color(3.4, 0.22, 0.16), transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending });
  function init(sc, a) { scene = sc; api = a; const more = Math.min(8, (a.tide - 1) * 2); B.need = [4 + more, 6 + more]; B.dmg = 0.75 + Math.min(1.25, (a.tide - 1) * 0.2); const I = FW.realm.ISLES[4]; home = new T.Vector3(I.x, 0, I.z - I.r - 2.4); m = FW.actors.titan(); scene.add(m.o); B.m = m; pose(); }
  function pose() {
    const f = B.fall, e = f * f * (3 - 2 * f), r = B.rise, sway = Math.sin(B.t * 0.9), flinch = Math.max(0, B.flinch || 0);
    m.o.position.set(home.x + (1 - r) * Math.sin(B.t * 30) * 0.05 * (r > 0 ? 1 : 0), -13 + r * 11.5 + e * 1.2, home.z + e * 2.6); m.o.rotation.set(e * 1.18 + sway * 0.02 * (1 - e), 0, sway * 0.02 * (1 - e)); m.o.visible = r > 0.001;
    m.head.rotation.set(e * 0.32 + 0.12 * (1 - e), Math.sin(B.t * 0.6) * 0.22 * (1 - e), flinch * 0.2); m.armL.rotation.set(-0.25 - sway * 0.08 - e * 1.5, 0, -0.18 - e * 0.3); m.armR.rotation.set(-0.25 + sway * 0.08 - e * 1.5, 0, 0.18 + e * 0.3);
    m.core.rotation.y = B.t * 1.6; m.core.position.z = -e * 2.1; m.core.scale.setScalar(1 + e * (0.55 + Math.sin(B.t * 7) * 0.08) - flinch * 0.3); if (B.flinch > 0) B.flinch -= 0.04;
  }
  function wake() {
    if (B.state !== "asleep") return; B.state = "waking"; api.cine(4.2); FW.audio.roar(); api.shake(0.5);
    api.tween(2.9, (t) => { B.rise = 1 - Math.pow(1 - t, 2.2); if (Math.random() < 0.35) api.burst(new T.Vector3(home.x + (Math.random() - 0.5) * 9, 0, home.z + 2), "#a8dcee", 6, 7); }, () => { B.state = "guard"; FW.audio.slam(); api.shake(0.8); hud(); });
    api.banner("The Null Titan", "Half one: draw its model at the anvil"); hud();
  }
  function stagger() {
    B.state = "falling"; B.hits = api.flawless() ? 1 : 0;     // no hints so far: the first strike is already in
     B.ringT = 1.5; B.rockT = 2.4; api.tween(0.85, (t) => (B.fall = t * t), () => { B.state = "down"; FW.audio.slam(); api.shake(1); const c = corePos(); for (let i = 0; i < 5; i++) api.burst(new T.Vector3(c.x + (i - 2) * 1.6, 0.2, c.z), "#8fa3b5", 14, 8); hud(); });
    api.banner(B.phase === 1 ? "The model holds!" : "Solved!", B.phase === 1 ? "Strike the red core. Roll through the rings." : "It is broken. Finish it!"); hud();
  }
  const cp = new T.Vector3(), corePos = () => { m.o.updateMatrixWorld(true); return m.core.getWorldPosition(cp); };
  const corePoint = () => (B.state === "down" ? corePos() : null);
  function strike(n, reach) {                                           // n: how many plain hits this one is worth
    if (B.state !== "down") return false; const c = corePos().clone(), pl = FW.player.pl.pos; if (Math.hypot(pl.x - c.x, pl.z - c.z) > (reach || 4.2)) return false;
    B.hits += (n || 1) * (api.boon("wave") ? 2 : 1); B.flinch = 1; FW.audio.hit(); FW.audio.clang(); api.shake(0.35); api.burst(c, "#ff5a7a", 30, 8); hud(); if (B.hits < B.need[B.phase - 1]) return true;
    clear(); FW.audio.slam(); if (B.phase === 2) { die(); return true; }
    B.phase = 2; B.state = "rising"; FW.player.knock(c.x, c.z, 13, true); api.tween(1.5, (t) => (B.fall = 1 - t), () => { B.state = "guard"; hud(); api.resume(); }); api.banner("It rises again", "Half two: find the numbers"); hud(); return true;
  }
  function die() {
    B.state = "dead"; hud(); api.shake(1.2); FW.audio.roar(); m.o.updateMatrixWorld(true); const parts = []; m.o.traverse((o) => o.isMesh && parts.push(o)); const c = corePos().clone(); for (let i = 0; i < 6; i++) api.after(i * 0.16, () => api.burst(new T.Vector3(c.x + (Math.random() - 0.5) * 7, 1 + Math.random() * 2, c.z - Math.random() * 6), i % 2 ? "#ffb04a" : "#ff5a7a", 40, 12));
    parts.forEach((p) => { scene.attach(p); const y = p.position.y, rx = (Math.random() - 0.5) * 0.5; api.tween(3, (t) => { p.position.y = y - t * t * 14; p.rotation.x += rx * 0.02; p.rotation.z += rx * 0.015; }, () => scene.remove(p)); }); api.after(2.6, api.won);
  }
  function clear() { B.rings.forEach((r) => scene.remove(r.mesh)); B.rocks.forEach((r) => scene.remove(r.mark, r.rock)); B.rings.length = B.rocks.length = 0; }
  function update(dt, pl) {
    if (B.state === "dead") return; B.t += dt; pose(); if (B.state !== "down" || !api.playing()) return;
    if ((B.ringT -= dt) <= 0) { const c = corePos(); B.ringT = B.phase === 1 ? 3 : 2.3; const mesh = new T.Mesh(ringGeo, hot(0.9)); mesh.rotation.x = Math.PI / 2; mesh.position.set(c.x, 0.3, c.z); scene.add(mesh); B.rings.push({ mesh, r: 1, hit: false }); FW.audio.pulse(); }
    for (let i = B.rings.length - 1; i >= 0; i--) { const r = B.rings[i], was = r.r; r.r += dt * 6; r.mesh.scale.set(r.r, r.r, 5); r.mesh.material.opacity = 0.9 * (1 - r.r / 19); const d = Math.hypot(pl.pos.x - r.mesh.position.x, pl.pos.z - r.mesh.position.z); if (!r.hit && d >= was - 0.25 && d <= r.r + 0.25 && d > 1.5) { if (pl.roll > 0) { r.hit = true; api.dodged(); } else if (d <= r.r) { r.hit = true; FW.player.knock(r.mesh.position.x, r.mesh.position.z, 9, false, B.dmg); } } if (r.r > 18) { scene.remove(r.mesh); B.rings.splice(i, 1); } }
    if (B.phase === 2 && (B.rockT -= dt) <= 0) { B.rockT = 1.7; const p = FW.realm.nearest(pl.pos.x + (Math.random() - 0.5) * 3, pl.pos.z + (Math.random() - 0.5) * 3, 6) || [pl.pos.x, pl.pos.z], mark = new T.Mesh(diskGeo, hot(0.25)), v = new FW.Vox(0.4); v.ball(0, 0, 0, 2, FW.realm.C.stone); const rock = v.mesh(-0.5, -0.5, -0.5, FW.gfx.solid); mark.position.set(p[0], 0.08, p[1]); mark.scale.setScalar(0.1); rock.position.set(p[0], 18, p[1]); scene.add(mark, rock); B.rocks.push({ mark, rock, t: 0 }); }
    for (let i = B.rocks.length - 1; i >= 0; i--) { const r = B.rocks[i]; r.t += dt / 1.25; r.mark.scale.setScalar(Math.min(1, r.t * 1.4) * 1.7); r.mark.material.opacity = 0.18 + r.t * 0.4; r.rock.position.y = 18 * (1 - r.t * r.t); r.rock.rotation.x += dt * 4; if (r.t >= 1) { const p = r.mark.position; if (Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) < 1.8) FW.player.knock(p.x, p.z, 8, false, B.dmg); FW.audio.hit(); api.shake(0.25); api.burst(p, "#8fa3b5", 20, 7); scene.remove(r.mark, r.rock); B.rocks.splice(i, 1); } }
  }
  function hud() { api.hud(); const e = document.getElementById("bosshp"); e.hidden = B.state === "asleep" || B.state === "dead"; const f = (i) => (i < B.phase ? (i === B.phase - 1 && B.state !== "guard" && B.state !== "waking" ? 1 - Math.min(1, B.hits / B.need[i]) : i === B.phase - 1 ? 1 : 0) : 1); e.innerHTML = `<b>Null Titan</b><span><i style="--f:${f(0)}"></i><i style="--f:${f(1)}"></i></span>`; }
  Object.assign(FW, { boss: { init, clear, wake, stagger, strike, update, corePos, corePoint, B, home: () => home } });
})(window);
