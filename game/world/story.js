/* FRACTURA 3D — the story, told in short scenes. Nobody reads a wall of text in the middle of a game, so:
     one line on screen at a time, twelve words or so, over a moving picture; a tap brings the next line, Skip ends it.
     intro    waking up, the first time level 1 is played
     last     what a guardian says as it falls (boss.js moves the body)
     reveal   after the fall: a ring of 19 seals, one more of them dark, and one more piece of the truth
   The whole story, floors 1 to 19, is in STORY.md. From floor 6 the words and the sign are in the floor's own file. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, SEALS = 19, $ = (id) => document.getElementById(id), LV = FW.level, V3 = (a) => new T.Vector3(a[0], a[1], a[2]);
  const FLOOR = [
    { wakes: "Nobody leaves my fire.", last: "You think I rule here? I am locked in. Same as you.", sign: "lock", tell: ["This castle is a prison. 19 seals hold 19 ancient beings.", "One seal just broke.", "Above you, something heavy drags its chains."] },
    { wakes: "The last one who came here was delicious.", last: "At last. No more chains.", sign: "crown", tell: ["Every chain carries the same mark. A black crown.", "A king locked the dragon in. But why?", "Water drips down the stairs. It tastes of salt."] },
    { wakes: "Everything sinks down here.", last: "He drowned my city. Do not say his name.", sign: "statue", tell: ["A drowned statue shows the king.", "Somebody has smashed its face.", "Far above, huge wings beat against the wind."] },
    { wakes: "Turn back. I will not say it twice.", last: "I was not guarding the castle. I was warning you.", sign: "castle", tell: ["From this cliff you can see the whole castle. It has no way out.", "One window is lit. It is at the very top.", "The gate swings open. From the inside."] },
    { wakes: "Every hero ends up in my army.", last: "I only raised the dead because he asked me to.", sign: "king", tell: ["The souls fly free. One stops beside you and whispers.", { who: "A lost soul", say: "He is watching you." }, "Upstairs, music starts to play."] },
  ][LV - 1] || FW.theme.story;
  let api, ring = null, run = null;
  const words = (s) => s.split(" ").length, long = (s) => 1.5 + words(s) * 0.34;

  // ---- the player for scenes. A shot: { eye, look, fov, to: { eye, look }, say, who, sec, start }. ----
  const saying = (e) => e.classList.remove("in");
  function show(s) {
    const e = $("c-line"), t = s.say || ""; $("c-who").textContent = s.who || ""; $("c-say").textContent = s.who && t ? `“${t}”` : t; saying(e); void e.offsetWidth; if (t) e.classList.add("in");
  }
  function play(shots, done, o) { run = { shots, i: -1, t: 0, done, skip: (o && o.skip) || null }; $("cine").hidden = false; $("banner").hidden = $("tip").hidden = true; api.mode("cut"); next(); }
  function next() {
    const r = run; if (!r) return; if (++r.i >= r.shots.length) return finish(); const s = r.shots[r.i]; r.t = 0; r.sec = s.sec || long(s.say || ""); if (s.lids !== undefined) $("cine").style.setProperty("--lid", s.lids); if (s.eye) r.shot = api.shot(s.eye, s.look, s.fov || 44, true); r.s = s; show(s); if (s.start) { s.start(); if (run === r && r.s === s && s.sec) r.sec = s.sec; }      // a guardian's ending says how long it takes only once it starts
  }
  function finish() { const r = run; run = null; $("cine").hidden = true; $("cine").style.removeProperty("--lid"); saying($("c-line")); if (r.done) r.done(); }
  // Skip never leaves a scene half done: whatever a shot was going to change is still changed.
  function skip() { const r = run; if (!r) return; if (r.skip) r.skip(); finish(); }
  function tap() { if (run && run.t > 0.35 && !run.s.hold) next(); }
  function update(dt) {
    if (ring) turn(dt); if (!run) return; run.t += dt; const s = run.s, k = Math.min(1, run.t / run.sec), e = k * k * (3 - 2 * k); if (s.each) s.each(k, dt); if (run && s.to && run.shot) { const q = run.shot; if (s.to.eye) q.eye.lerpVectors(V3(s.eye), V3(s.to.eye), e); if (s.to.look) q.look.lerpVectors(V3(s.look), V3(s.to.look), e); } if (run && run.t >= run.sec) next();
  }

  // ---- waking up ----
  function intro(done) {
    const pl = FW.player.pl, B = FW.boss, H = FW.realm.HOME, x = H.x + 1.6, z = 2.6, I = FW.realm.ISLES[4], h = B.home(); FW.player.teleport(x, z); pl.face = -1.9; pl.down = true; pl.lie = 1;
    const up = () => { pl.down = false; B.B.rise = 0; $("cine").style.setProperty("--lid", 0); };
    play([
      { say: "You wake up in a sweat.", lids: 1, sec: 2.6, eye: [x + 2, 1.1, z + 2], look: [x - 2, 0.4, z + 0.4], fov: 46, start: () => { FW.audio.heart(); api.after(1.1, () => FW.audio.heart()); } },
      { say: "Blistering heat. Lava on every side.", lids: 0, eye: [x + 0.4, 1.3, z - 3.6], look: [x, 0.3, z + 1], to: { eye: [x - 0.4, 3.4, z - 4.4], look: [x + 0.6, 0.6, z + 5] }, fov: 52, sec: 4, start: () => { FW.audio.heart(); FW.audio.fire(); } },
      { say: "You have never seen this place before.", eye: [-36, 13, 25], look: [2, 4, -14], to: { eye: [-35, 19, 30], look: [8, 5, -20] }, fov: 48, sec: 4.2 },
      { who: "A voice in the dark", say: "So. He has sent me another one.", eye: [h.x - 5, 2.6, I.z + 9], look: [h.x, 6, h.z], to: { eye: [h.x - 2, 3.4, I.z + 1], look: [h.x, 7.5, h.z] }, fov: 46, sec: 4.4, start: () => { B.B.rise = 1; FW.audio.roar(); } },
      { say: "Who is “he”? There is only one way to find out.", eye: [x + 5, 2.2, z + 3.4], look: [x, 0.9, z], to: { eye: [x + 3.6, 1.5, z + 2.4], look: [x, 1.2, z] }, fov: 40, sec: 3.8, start: () => { up(); pl.face = 0.97; FW.audio.clang(); } },
      { say: "Up.", eye: [x - 2.6, 2.3, z - 0.2], look: [4, 3.4, -5], to: { eye: [x - 2.3, 2.1, z - 0.1], look: [6, 6.6, -7] }, fov: 56, sec: 2.2, start: () => { pl.face = 1.75; FW.audio.grow(); } },
    ], () => { up(); pl.lie = 0; done(); });
  }

  // ---- the seals ----
  const HUE = (i) => new T.Color().setHSL((i * 0.382) % 1, 0.85, 0.55), box = (s, fn, x, y, z) => { const v = new FW.Vox(s); fn(v); return v.mesh(x === undefined ? -0.5 : x, y || 0, z === undefined ? -0.5 : z, FW.gfx.solid); };
  const crownOn = (v, y, r, pal, glow) => { for (let a = 0; a < 90; a++) { const t = (a / 90) * 6.283, x = Math.round(Math.cos(t) * r), z = Math.round(Math.sin(t) * r * 0.8), p = Math.floor((a / 90) * 9), h = 2 + (Math.abs(((a / 90) * 9 - p) - 0.5) < 0.2 ? 6 : Math.abs(((a / 90) * 9 - p) - 0.5) < 0.34 ? 3 : 0); v.box(x, y, z, x, y + h, z, pal); if (h > 6) v.set(x, y + h + 1, z, glow, { glow: 0.9 }); } };
  const bust = (v, pal, dark, face) => { v.box(-13, -16, -5, 13, -8, 5, pal, { skip: (x, y, z) => Math.abs(x) + Math.abs(z) + Math.max(0, y + 11) * 2 > 17 }).box(-3, -9, -3, 3, -5, 3, dark).ball(0, 2, 0, 7, pal, { sy: 1.2 }); face(v); };
  const SIGN = {
    lock: () => box(0.22, (v) => { v.box(-8, -10, -2, 8, 4, 2, [0x4a4f58, 0x565c66, 0x3f444c]).box(-8, -10, 3, 8, -10, 3, 0xb98a3a).box(-8, 4, 3, 8, 4, 3, 0xb98a3a).box(-8, -10, 3, -8, 4, 3, 0xb98a3a).box(8, -10, 3, 8, 4, 3, 0xb98a3a).box(-2, -2, 3, 2, 0, 4, 0xffb04a, { glow: 0.9 }).box(-1, 1, 3, 1, 1, 4, 0xffb04a, { glow: 0.9 }).box(-1, -3, 3, 1, -3, 4, 0xffb04a, { glow: 0.9 }).box(0, -7, 3, 0, -4, 4, 0xffb04a, { glow: 0.9 }); for (let a = 0; a <= 40; a++) { const t = (a / 40) * Math.PI; v.box(Math.round(Math.cos(t) * 6), 5 + Math.round(Math.sin(t) * 8), -1, Math.round(Math.cos(t) * 6) + 1, 6 + Math.round(Math.sin(t) * 8), 1, [0x7a828e, 0x8b939f]); } }),
    crown: () => box(0.26, (v) => crownOn(v, -4, 8, [0x15121c, 0x211c2c], 0xb060ff)),
    statue: () => box(0.24, (v) => { bust(v, [0x5d7f80, 0x527273, 0x6a8d8e], 0x33494b, (q) => { [-3, 3].forEach((x) => q.box(x - 1, 3, 7, x + 1, 4, 7, 0x1c2c2e)); q.box(-1, 0, 7, 1, 3, 8, 0x6a8d8e).box(-3, -3, 7, 3, -3, 7, 0x1c2c2e);
      for (let x = -8; x <= 8; x++) for (let y = -8; y <= 11; y++) { const d = Math.hypot(x - 1.5, (y - 1.5) * 0.85) + (FW.hash(x >> 1, y >> 1, 9) - 0.5) * 2.4; if (d < 5.4) for (let z = 2 + Math.round(d * 0.5); z <= 9; z++) q.cut(x, y, z, x, y, z); if (d < 5.4) q.set(x, y, 1 + Math.round(d * 0.5), d > 4.2 ? 0xa9c4c0 : [0x1a2a2c, 0x223436]); } }); crownOn(v, 9, 6, [0x7a8a5c, 0x6a7a50], 0x3ac0b0); }),
    castle: () => box(0.2, (v) => { const W = [0x54505c, 0x4a4652, 0x5f5a68], tower = (x, z, r, h, base) => { for (let y = base; y < h; y++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.hypot(a, b) <= r + 0.3) v.set(x + a, y, z + b, W); for (let y = 0; y < r * 2 + 3; y++) for (let a = -r - 1; a <= r + 1; a++) for (let b = -r - 1; b <= r + 1; b++) if (Math.hypot(a, b) <= (r + 1) * (1 - y / (r * 2 + 3))) v.set(x + a, h + y, z + b, 0x2a2430); }; for (let y = -20; y < -8; y++) { const r = 15 + y * 0.35 + 7; for (let a = -20; a <= 20; a++) for (let b = -12; b <= 12; b++) if (Math.hypot(a, b * 1.5) < r + (FW.hash(a, y, b) - 0.5) * 2) v.set(a, y, b, [0x3f3c40, 0x4a464a]); } tower(0, 0, 4, 20, -8); tower(-7, 1, 3, 9, -8); tower(7, 1, 3, 12, -8); tower(-12, 2, 2, 2, -8); tower(12, 2, 2, 4, -8); tower(-3, 5, 2, 4, -8); tower(4, 5, 2, 1, -8); v.box(-1, 15, 5, 1, 17, 5, 0xffc04a, { glow: 1 }).set(0, 18, 5, 0xffc04a, { glow: 1 }); }),
    king: () => { const o = new T.Group(); o.add(box(0.3, (v) => { bust(v, [0x0c0a12, 0x100d18], 0x08060c, () => {}); crownOn(v, 9, 7, [0x17131f, 0x1f1a2a], 0xff2a3a); })); const eyes = box(0.3, (v) => v.box(-4, 0, 7, -2, 1, 7, 0xff2a3a, { glow: 1 }).box(2, 0, 7, 4, 1, 7, 0xff2a3a, { glow: 1 })); eyes.position.y = 0.9; eyes.scale.y = 0.01; o.add(eyes); o.userData.eyes = eyes; return o; },
  };
  function build(scene) {
    const h = FW.boss.home(), I = FW.realm.ISLES[4], o = new T.Group(), R = 7.4; o.position.set(I.x, 9.6, I.z - I.r - 4); ring = { o, seals: [], t: 0, k: 0 }; void h;
    for (let i = 0; i < SEALS; i++) {
      const a = Math.PI / 2 - (i / SEALS) * 6.283, s = new T.Group(), dead = i < LV - 1, c = HUE(i).getHex(); s.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); s.rotation.z = a - Math.PI / 2;
      s.add(box(0.15, (v) => { v.box(-4, -5, -1, 4, 5, 0, [0x3e3b46, 0x484450, 0x35323c], { skip: (x, y) => Math.abs(x) + Math.abs(y) > 7 }); for (let x = -4; x <= 4; x++) for (let y = -5; y <= 5; y++) if (Math.abs(x) + Math.abs(y) === 7 || (Math.abs(x) + Math.abs(y) < 8 && (Math.abs(x) === 4 || Math.abs(y) === 5))) v.set(x, y, 1, [0x6a6474, 0x767080]); }, -0.5, -0.5, 0));
      const gem = box(0.15, (v) => { for (let x = -2; x <= 2; x++) for (let y = -3; y <= 3; y++) if (Math.abs(x) * 1.4 + Math.abs(y) <= 3.4) v.box(x, y, 1, x, y, Math.abs(x) + Math.abs(y) < 2 ? 2 : 1, dead ? [0x17151c, 0x1e1b24] : c, dead ? undefined : { glow: 0.75 }); if (dead) v.set(1, 1, 2, 0x0c0b10).set(0, 0, 2, 0x0c0b10).set(-1, -1, 2, 0x0c0b10); }, -0.5, -0.5, 0); s.add(gem); o.add(s); ring.seals.push({ s, gem, c });
    }
    const glow = new T.Mesh(new T.PlaneGeometry(26, 26), FW.gfx.fxMat("uniform vec3 uC; uniform float uK; void main(){ vec2 p=vUv*2.-1.; float l=length(p); float n=fbm(vec2(atan(p.y,p.x)*3.,l*6.-uTime*.3)); gl_FragColor=vec4(uC*uK*(pow(max(1.-l,0.),1.5)*(.35+n*.6)+smoothstep(.035,0.,abs(l-.57))*.5),1.); }", { uC: { value: new T.Color(...FW.boss.STYLE.aura) }, uK: { value: 0 } })); glow.position.z = -1.6; glow.layers.set(1); o.add(glow); ring.glow = glow.material.uniforms.uK;
    ring.sign = typeof FLOOR.sign === "function" ? FLOOR.sign({ box, crownOn, bust, hash: FW.hash }) : SIGN[FLOOR.sign](); ring.sign.scale.setScalar(0.001); o.add(ring.sign); o.scale.setScalar(0.001); scene.add(o);
  }
  function turn(dt) { ring.t += dt; ring.k = Math.min(1, ring.k + dt * 0.9); const e = 1 - Math.pow(1 - ring.k, 3); ring.o.scale.setScalar(Math.max(0.001, e)); ring.glow.value = e * 0.8; ring.sign.rotation.y = Math.sin(ring.t * 0.7) * 0.22; if (ring.show) { ring.s1 = Math.min(1, (ring.s1 || 0) + dt * 1.2); const q = 1 - Math.pow(1 - ring.s1, 3); ring.sign.scale.setScalar(Math.max(0.001, q)); } if (ring.eyes && ring.sign.userData.eyes) ring.sign.userData.eyes.scale.y = Math.min(1, ring.sign.userData.eyes.scale.y + dt * 2.4); }
  // This guardian's seal shakes, cracks and goes dark.
  function snap() { const q = ring && ring.seals[LV - 1]; if (!q || q.gone) return; q.gone = true; const at = q.gem.getWorldPosition(new T.Vector3()), hex = "#" + q.c.toString(16).padStart(6, "0"); q.s.remove(q.gem); for (let i = 0; i < 3; i++) api.burst(at, i === 1 ? "#ffffff" : hex, 40, 9 + i * 3); FW.audio.shatter(); api.shake(0.5); }
  function reveal(scene, done) {
    const I = FW.realm.ISLES[4], z = I.z - I.r + 5.5, c = [I.x, 9.6, I.z - I.r - 4], one = (t) => (typeof t === "string" ? { say: t } : t), [a, b, d] = FLOOR.tell.map(one), pl = FW.player.pl; build(scene); FW.player.teleport(I.x - 1.2, z); pl.face = Math.PI;
    const breaks = LV === 1 ? b : a, sign = () => { ring.show = true; FW.audio.toll(); };
    const s1 = Object.assign({ eye: [I.x + 3, 1.9, z + 9], look: [c[0], c[1] - 1.6, c[2]], to: { eye: [I.x + 1.6, 2.6, z + 6.5] }, fov: 58 }, a), s2 = Object.assign({ eye: [I.x - 4.5, 7.5, z + 1], look: c, to: { eye: [I.x - 2.4, 8.6, z - 1.5] }, fov: 56 }, LV === 1 ? { look: [c[0], c[1] + 5, c[2]], to: { eye: [I.x - 1.4, 11, z - 1.5] } } : {}, b), s3 = Object.assign(LV === 4 ? { eye: [I.x, 5.5, I.z - 8], look: [I.x, 7, I.z - 42], to: { eye: [I.x, 6, I.z - 16] }, fov: 50, sec: 4.6 } : LV === 5 ? { eye: [I.x, 9, z + 6], look: c, to: { eye: [I.x, 9.4, z + 1] }, fov: 52 } : FLOOR.end ? FLOOR.end(I, z, c) : { eye: [I.x - 4.2, 0.8, z - 5], look: [I.x - 0.9, 1.6, z], to: { eye: [I.x - 3.6, 0.6, z - 5.4], look: [I.x - 0.9, 2.7, z] }, fov: 48 }, d);
    s1.start = () => { FW.audio.grow(); if (breaks === a) api.after(1.2, snap); api.after(LV === 1 ? 1.4 : 2.1, () => ring && sign()); }; s2.start = () => { if (breaks === b) api.after(0.7, snap); if (LV === 5) { ring.eyes = true; FW.audio.roar(); } }; s3.start = () => { snap(); if (LV === 5) FW.audio.waltz(); else if (LV === 4) { ring.o.visible = false; FW.boss.openGate(); } else if (FLOOR.close) FLOOR.close({ api, scene, I, ring }); else FW.audio.toll(); };
    play([s1, s2, s3].concat(LV === FW.THEMES.length ? [{ say: "To be continued", sec: 3.2, to: null }] : []), done);
  }
  function init(a) {
    api = a; const c = $("cine"); c.addEventListener("pointerdown", (e) => { e.preventDefault(); if (e.target.id !== "c-skip") tap(); }); $("c-skip").onclick = skip;
  }
  const key = (e) => { if (!run) return false; if (!e.repeat) { if (e.code === "Escape") skip(); else if (e.code === "Space" || e.code === "Enter") tap(); } return true; };
  Object.assign(FW, { story: { init, intro, reveal, play, skip, key, update, on: () => !!run, line: () => run && run.s.say, FLOOR, long } });
})(window);
