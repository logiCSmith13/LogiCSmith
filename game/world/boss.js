/* FRACTURA 3D — the guardian of the floor. One 4-mark question in three parts, with a fight before each part:
     wave of minions → draw the model     → a giant fireball hits the boss
     wave of minions → the first numbers  → three fireballs hit the boss
     wave of minions → the last numbers   → the smith grows as tall as the tower and ends it
   Only solved maths ever hurts the boss. It throws rocks and shock rings during the waves, never while the question is open. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, TH = FW.theme, BO = TH.boss, F = () => FW.foes;
  const B = { state: "asleep", part: 0, rings: [], rocks: [], t: 0, fall: 0, rise: 0, hp: 3, left: 0, name: BO.name }, ASK = ["Draw the model", "Find the units", "Finish the question"];
  let scene, api, m, home, I; const ringGeo = new T.TorusGeometry(1, 0.032, 6, 72), diskGeo = new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2), ballGeo = new T.IcosahedronGeometry(1, 3);
  const hot = (o) => new T.MeshBasicMaterial({ color: new T.Color(3.4, 0.22, 0.16), transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending });
  function init(sc, a) { scene = sc; api = a; B.dmg = 0.5 + Math.min(1.25, (a.tide - 1) * 0.18); I = FW.realm.ISLES[4]; home = new T.Vector3(I.x, 0, I.z - I.r - 2.6); m = BO.mage ? FW.actors.mage(BO) : FW.actors.titan(BO); scene.add(m.o); B.m = m; pose(); }
  function pose() {
    const f = B.fall, e = f * f * (3 - 2 * f), r = B.rise, sway = Math.sin(B.t * 0.9), flinch = Math.max(0, B.flinch || 0), up = BO.mage ? 1.4 + Math.sin(B.t * 1.3) * 0.35 : 0;
    m.o.position.set(home.x + (1 - r) * Math.sin(B.t * 30) * 0.05 * (r > 0 ? 1 : 0) + Math.sin(B.t * 40) * flinch * 0.16, -14 + r * (12.5 + up) + e * 1.2, home.z + e * 2.6 - flinch * 1.1); m.o.rotation.set(e * 1.18 + sway * 0.02 * (1 - e) - flinch * 0.22, 0, sway * 0.02 * (1 - e)); m.o.visible = r > 0.001;
    m.head.rotation.set(e * 0.32 + 0.12 * (1 - e), Math.sin(B.t * 0.6) * 0.22 * (1 - e), flinch * 0.2); const cast = B.cast > 0 ? Math.sin((1 - B.cast) * Math.PI) : 0; if (B.cast > 0) B.cast -= 0.02; m.armL.rotation.set(-0.25 - sway * 0.08 - e * 1.5, 0, -0.18 - e * 0.3); m.armR.rotation.set(-0.25 + sway * 0.08 - e * 1.5 - cast * 1.9, 0, 0.18 + e * 0.3);
    m.core.rotation.y = B.t * 1.6; m.core.scale.setScalar(1 + Math.sin(B.t * 3) * 0.06 + flinch * 0.3); if (B.flinch > 0) B.flinch -= 0.03;
  }
  const cp = new T.Vector3(), corePos = () => { m.o.updateMatrixWorld(true); return m.core.getWorldPosition(cp); };
  function wake() {
    if (B.state !== "asleep") return; B.state = "waking"; api.cine(4.2); FW.audio.roar(); api.shake(0.5);
    api.tween(2.9, (t) => { B.rise = 1 - Math.pow(1 - t, 2.2); if (Math.random() < 0.35) api.burst(new T.Vector3(home.x + (Math.random() - 0.5) * 9, 0, home.z + 2), "#a8dcee", 6, 7); }, () => { FW.audio.slam(); api.shake(0.8); hud(); });
    api.banner(BO.name, BO.mage ? "The master of the tower. Beat the minions, then solve the question." : "Beat its minions. Solve its question. Only maths can hurt it.", 4); api.after(4.4, wave); hud();
  }
  // ---- waves ----
  const many = (k, n) => Array(Math.max(0, Math.min(5, Math.floor(n)))).fill(k), WAVES = (p) => [many("zero", 3 + p / 5).concat(many("seven", p / 5)), many("zero", 2 + p / 5).concat(many("seven", 2 + p / 6)), ["eight"].concat(many("zero", 2 + p / 6), many("seven", 1 + p / 5))];
  function wave() {
    B.state = "wave"; B.gap = 1.2; B.ringT = 4; B.rockT = 3; F().scatter(4); const list = WAVES(api.power)[B.part]; B.left = list.length; B.cast = 1; FW.audio.warn(); api.banner(`Wave ${B.part + 1} of 3`, "Clear it to reach the question", 2.6); B.wait = true;
    list.forEach((k, n) => api.after(0.3 + n * 0.28, () => { if (B.state !== "wave") return; const p = FW.quests.far(4); if (p) { const f = F().spawn(k, p[0], p[1], 4, api.power); if (f) f.seen = true; } if (n === list.length - 1) B.wait = false; })); hud();
  }
  function cleared() { B.state = "ask"; clear(); FW.audio.clang(); api.banner(ASK[B.part], `Part ${B.part + 1} of 3`, 1.8); hud(); api.after(1.5, () => B.state === "ask" && api.resume()); }
  function reset() { clear(); if (B.state === "wave") { F().scatter(4); B.state = "hold"; api.after(2.6, () => B.state === "hold" && wave()); } }
  // ---- the answer strikes ----
  function ball(size) { const o = new T.Group(), core = new T.Mesh(ballGeo, new T.MeshBasicMaterial({ color: new T.Color(2.6, 0.95, 0.16) })), skin = new T.Mesh(ballGeo, FW.gfx.fxMat("void main(){ vec3 n=normalize(cross(dFdx(vWp),dFdy(vWp))); float f=1.-abs(dot(n,normalize(cameraPosition-vWp))), k=fbm(vUv*vec2(26.,13.)+uTime*vec2(1.6,-3.2)); gl_FragColor=vec4(mix(vec3(1.5,.16,.01),vec3(2.6,.95,.12),k*k)*(.12+k)*(1.-f*.5),1.); }")); core.scale.setScalar(0.72); o.add(core, skin); o.traverse((x) => x.layers.set(1)); o.scale.setScalar(0.01); o.userData.size = size; scene.add(o); return o; }
  function fireball(x, z, size, wait, last) {
    const pl = FW.player.pl, o = ball(size), from = new T.Vector3(x, 5.2 + size, z), v = new T.Vector3(); o.position.copy(from); void pl;
    api.after(wait, () => { FW.audio.fire(); api.tween(1.15, (t) => { o.scale.setScalar(size * (0.1 + 0.9 * t * (2 - t))); o.rotation.y = t * 5; if (Math.random() < 0.5) api.burst(v.set(x + (Math.random() - 0.5) * 5, 0.3, z + (Math.random() - 0.5) * 5), "#ff8a2c", 3, 5); }, () => {
      FW.audio.swing(); const to = corePos().clone(); api.tween(0.62, (t) => { const e = t * t; o.position.lerpVectors(from, to, e); o.position.y += Math.sin(t * Math.PI) * 2.4; o.rotation.x = t * 9; api.burst(o.position, "#ff8a2c", 3, 4); }, () => { scene.remove(o); for (let i = 0; i < 5; i++) api.burst(v.set(to.x + (Math.random() - 0.5) * 5, to.y + (Math.random() - 0.5) * 4, to.z + 1), i % 2 ? "#ffd27a" : "#ff7a22", 34, 14); wave0(to); B.flinch = 1; FW.audio.slam(); FW.audio.roar(); api.shake(1); if (last) { B.hp--; hud(); } });
    }); });
  }
  function wave0(p) { const r = new T.Mesh(ringGeo, hot(0.9)); r.material.color.setRGB(4, 1.6, 0.3); r.position.copy(p).setZ(p.z + 2); r.layers.set(1); scene.add(r); api.tween(0.7, (t) => { r.scale.set(1 + t * 9, 1 + t * 9, 8 * (1 - t) + 0.1); r.material.opacity = 0.9 * (1 - t); }, () => scene.remove(r)); }
  function blow() {                                                      // a part is solved
    const pl = FW.player.pl, end = B.part === 2; B.state = "blow"; clear(); F().scatter(4); FW.player.stop(); FW.player.teleport(I.x, I.z + (end ? 1 : 4)); pl.face = Math.PI; hud();
    if (!end) {
      const n = B.part === 0 ? 1 : 3; api.banner(B.part === 0 ? "The model is true!" : "The units are found!", "Your answer becomes fire", 2.4); api.shot([I.x + 9, 7, I.z + 19], [I.x, 5.4, I.z - 11], 46); api.pose(1.6 + n * 0.3);
      for (let k = 0; k < n; k++) fireball(pl.pos.x + (n > 1 ? (k - 1) * 5 : 0), pl.pos.z - 1, n > 1 ? 1.7 : 2.7, 0.35 + k * 0.42, k === n - 1); api.after(3.4 + (n - 1) * 0.42, () => { B.part++; api.free(); api.after(0.8, wave); }); return;
    }
    // The last number: the smith becomes a giant.
    api.banner("Solved!", "Grow. Finish this.", 2.4); api.shot([I.x + 16, 7, I.z + 1], [I.x - 2, 7.6, I.z - 13], 58); FW.audio.grow(); api.tween(1.7, (t) => { const e = 1 - Math.pow(1 - t, 3); api.size(1 + 6.2 * e); if (Math.random() < 0.6) api.burst(new T.Vector3(pl.pos.x + (Math.random() - 0.5) * 5, 0.3 + e * 5 * Math.random(), pl.pos.z + (Math.random() - 0.5) * 5), "#ffd27a", 6, 7); api.shake(0.18); });
    api.after(1.9, () => { api.tween(0.55, (t) => { pl.pos.z = I.z + 1 - t * (I.r - 7); }); FW.audio.roar(); }); api.after(2.35, () => api.blow(1.25));
    api.after(3.12, () => { const c = corePos().clone(); wave0(c); FW.audio.slam(); FW.audio.clang(); B.flinch = 1; api.shake(1.4); B.hp = 0; for (let i = 0; i < 7; i++) api.burst(new T.Vector3(c.x + (Math.random() - 0.5) * 7, c.y + (Math.random() - 0.5) * 5, c.z + 1.5), i % 2 ? "#ffd27a" : "#ff5a7a", 40, 15); api.tween(0.9, (t) => (B.fall = t * t), die); }); api.after(4.9, () => api.tween(0.9, (t) => api.size(7.2 - 6.2 * t * t)));
  }
  function die() {
    B.state = "dead"; hud(); api.shake(1.2); FW.audio.roar(); m.o.updateMatrixWorld(true); const parts = []; m.o.traverse((o) => o.isMesh && parts.push(o)); const c = corePos().clone(); for (let i = 0; i < 6; i++) api.after(i * 0.16, () => api.burst(new T.Vector3(c.x + (Math.random() - 0.5) * 7, 1 + Math.random() * 2, c.z - Math.random() * 6), i % 2 ? "#ffb04a" : "#ff5a7a", 40, 12));
    parts.forEach((p) => { scene.attach(p); const y = p.position.y, rx = (Math.random() - 0.5) * 0.5; api.tween(3, (t) => { p.position.y = y - t * t * 15; p.rotation.x += rx * 0.02; p.rotation.z += rx * 0.015; }, () => scene.remove(p)); }); api.after(2.8, api.won);
  }
  // ---- what it throws during a wave ----
  function clear() { B.rings.forEach((r) => scene.remove(r.mesh)); B.rocks.forEach((r) => scene.remove(r.mark, r.rock)); B.rings.length = B.rocks.length = 0; }
  function update(dt, pl) {
    if (B.state === "dead" || (B.state === "blow" && B.hp === 0 && B.fall >= 1)) return; B.t += dt; pose(); if (B.state !== "wave" || !api.playing()) return; const p = api.power; let n = F().count(4);
    if (!B.wait && n === 0) { if ((B.gap -= dt) <= 0) cleared(); return; } if (B.shown !== n) { B.shown = n; hud(); }
    if (B.part > 0 && (B.ringT -= dt) <= 0) { B.ringT = Math.max(4.5, 8.5 - p * 0.25); B.cast = 1; const mesh = new T.Mesh(ringGeo, hot(0.9)); mesh.rotation.x = Math.PI / 2; mesh.position.set(I.x, 0.3, I.z - I.r + 1); scene.add(mesh); B.rings.push({ mesh, r: 1, hit: false }); FW.audio.pulse(); }
    for (let i = B.rings.length - 1; i >= 0; i--) { const r = B.rings[i], was = r.r; r.r += dt * 6; r.mesh.scale.set(r.r, r.r, 5); r.mesh.material.opacity = 0.9 * (1 - r.r / 27); const d = Math.hypot(pl.pos.x - r.mesh.position.x, pl.pos.z - r.mesh.position.z); if (!r.hit && d >= was - 0.25 && d <= r.r + 0.25 && d > 1.5) { if (pl.roll > 0) { r.hit = true; api.dodged(); } else if (d <= r.r) { r.hit = true; FW.player.knock(r.mesh.position.x, r.mesh.position.z, 9, false, B.dmg); } } if (r.r > 26) { scene.remove(r.mesh); B.rings.splice(i, 1); } }
    if ((B.rockT -= dt) <= 0) { B.rockT = Math.max(1.5, 4.2 - p * 0.18); const q = FW.realm.nearest(pl.pos.x + (Math.random() - 0.5) * 3, pl.pos.z + (Math.random() - 0.5) * 3, 6) || [pl.pos.x, pl.pos.z], mark = new T.Mesh(diskGeo, hot(0.25)), v = new FW.Vox(0.4); v.ball(0, 0, 0, 2, TH.C.stone); const rock = v.mesh(-0.5, -0.5, -0.5, FW.gfx.solid); mark.position.set(q[0], 0.08, q[1]); mark.scale.setScalar(0.1); rock.position.set(q[0], 18, q[1]); scene.add(mark, rock); B.rocks.push({ mark, rock, t: 0 }); }
    for (let i = B.rocks.length - 1; i >= 0; i--) { const r = B.rocks[i]; r.t += dt / 1.35; r.mark.scale.setScalar(Math.min(1, r.t * 1.4) * 1.7); r.mark.material.opacity = 0.18 + r.t * 0.4; r.rock.position.y = 18 * (1 - r.t * r.t); r.rock.rotation.x += dt * 4; if (r.t >= 1) { const q = r.mark.position; if (Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z) < 1.7) FW.player.knock(q.x, q.z, 8, false, B.dmg); FW.audio.hit(); api.shake(0.25); api.burst(q, "#8fa3b5", 20, 7); scene.remove(r.mark, r.rock); B.rocks.splice(i, 1); } }
  }
  function hud() { api.hud(); const e = document.getElementById("bosshp"); e.hidden = B.state === "asleep" || B.state === "dead"; e.innerHTML = `<b>${BO.name}</b><span>${[2, 1, 0].map((i) => `<i style="--f:${B.hp > i ? 1 : 0}"></i>`).reverse().join("")}</span>`; }
  Object.assign(FW, { boss: { init, clear, reset, wake, blow, update, corePos, ASK, B, home: () => home } });
})(window);
