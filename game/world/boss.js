/* FRACTURA 3D — the Null Titan. One 4-mark question, split into three phases.
   Solve a phase → the Titan falls → jump its shock rings and hammer the core. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW;
  const B = { state: "asleep", hp: 3, hits: 0, rings: [], t: 0, fall: 0 };
  let scene, api, m, home;
  const ringGeo = new T.TorusGeometry(1, 0.045, 5, 48);
  function init(sc, a) {
    scene = sc; api = a; const I = FW.terrain.ISLES[4]; home = new T.Vector3(I.x, I.y, I.z - 7);
    m = FW.models.titan(); m.o.position.copy(home); scene.add(m.o); B.m = m; pose();
  }
  function pose() {
    const f = B.fall, e = f * f * (3 - 2 * f), idle = B.state === "asleep" ? 0 : Math.sin(B.t * 1.6);
    m.o.rotation.x = e * 1.28; m.o.position.y = home.y - e * 1.0 + (B.state === "asleep" ? -2.6 : 0) + idle * 0.06 * (1 - e);
    m.armL.rotation.x = -idle * 0.12 - e * 1.1; m.armR.rotation.x = idle * 0.12 - e * 1.1; m.core.rotation.y = B.t * 2; m.core.position.z = -e * 1.5; m.core.scale.setScalar(1 + e * (0.45 + Math.sin(B.t * 9) * 0.12));   // the core pops up out of the ring when it falls
    m.head.rotation.y = B.state === "asleep" ? 0 : Math.sin(B.t * 0.7) * 0.2 * (1 - e);
  }
  function wake() { if (B.state !== "asleep") return; B.state = "guard"; FW.audio.slam(); api.shake(0.5); api.say("The Null Titan! It swallowed three cores. Get to the anvil and model it!", 7); hud(); }
  function stagger() { B.state = "down"; B.hits = 0; B.ringT = 1.4; api.tween(0.7, (t) => (B.fall = t * t), () => { FW.audio.slam(); api.shake(0.7); api.burst(corePos(), "#8f7cd6", 40, 7); }); api.say(B.hp === 3 ? "It's down! Hammer the pink core. Jump over the rings!" : "Down again! Hit the core!", 5); hud(); }
  const cp = new T.Vector3(); const corePos = () => { m.o.updateMatrixWorld(true); return m.core.getWorldPosition(cp); };
  function strike(pos) {                                            // returns true when the hammer connects
    if (B.state !== "down" || B.fall < 1) return false;
    const c = corePos(); if (Math.hypot(pos.x - c.x, pos.z - c.z) > 3.4) return false;
    B.hits++; FW.audio.hit(); api.shake(0.25); api.burst(c, "#ff5a7a", 22, 6); hud();
    if (B.hits >= 3) {
      B.hp--; clearRings(); hud(); FW.audio.slam();
      if (B.hp <= 0) return die(), true;
      B.state = "rise"; api.tween(0.9, (t) => (B.fall = 1 - t), () => { B.state = "guard"; hud(); }); FW.player.knock(c.x, c.z, 11); api.say("It's getting back up! Return to the anvil for the next part.", 6); hud();
    }
    return true;
  }
  function die() {
    B.state = "dead"; api.shake(1); const parts = []; m.o.updateMatrixWorld(true);
    m.o.traverse((o) => { if (o.isMesh) parts.push(o); });
    parts.forEach((p) => { scene.attach(p); const v = new T.Vector3((Math.random() - 0.5) * 11, 6 + Math.random() * 10, (Math.random() - 0.5) * 11), s = p.position.clone(); api.tween(1.9, (t) => { const q = t * 1.9; p.position.set(s.x + v.x * q, s.y + v.y * q - 9 * q * q, s.z + v.z * q); p.rotation.x += 0.1; p.rotation.z += 0.07; }, () => scene.remove(p)); });
    api.burst(corePos(), "#5ff0d8", 90, 12); $hud().hidden = true; api.after(2.1, api.won);
  }
  function clearRings() { B.rings.forEach((r) => scene.remove(r.mesh)); B.rings.length = 0; }
  function update(dt, pl) {
    if (B.state === "dead") return; B.t += dt; pose();
    if (B.state === "down" && B.fall >= 1) {
      B.ringT -= dt; const c = corePos(), fy = home.y + 0.25;
      if (B.ringT <= 0) { B.ringT = 2.3; const mesh = new T.Mesh(ringGeo, FW.models.mat("#ff5a7a", 1)); mesh.rotation.x = Math.PI / 2; mesh.position.set(c.x, fy, c.z); scene.add(mesh); B.rings.push({ mesh, r: 0.6, hit: false }); }
      for (let i = B.rings.length - 1; i >= 0; i--) {
        const r = B.rings[i], was = r.r; r.r += dt * 5.6; r.mesh.scale.set(r.r, r.r, 4);
        const d = Math.hypot(pl.pos.x - r.mesh.position.x, pl.pos.z - r.mesh.position.z);
        if (!r.hit && d >= was - 0.2 && d <= r.r + 0.2 && d > 1.6 && pl.pos.y < home.y + 0.45) { r.hit = true; FW.player.knock(r.mesh.position.x, r.mesh.position.z, 8); }
        if (r.r > 15) { scene.remove(r.mesh); B.rings.splice(i, 1); }
      }
    }
  }
  const $hud = () => document.getElementById("bosshp");
  function hud() { api.ready(); const e = $hud(); e.hidden = B.state === "asleep" || B.state === "dead"; e.innerHTML = "<b>Null Titan</b>" + [0, 1, 2].map((i) => `<i style="--f:${i < B.hp - 1 ? 1 : i === B.hp - 1 ? 1 - B.hits / 3 : 0}"></i>`).join(""); }
  Object.assign(FW, { boss: { init, wake, stagger, strike, update, corePos, B } });
})(window);
