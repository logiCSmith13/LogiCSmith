/* FRACTURA 3D — how a right answer hurts a guardian. One look per level, same timing for all:
     about 1.2 s to gather, 0.6 s to land. play(kind, { x, z, size, wait, to(), hit(point) }).
   swords 1 · lightning 2 · ice 3 · stars 4 · light 5. From floor 6 a floor brings its own thing to throw: theme.strike { paint, hex, ring, orb, sound, spin }. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW; let scene, api; const v = new T.Vector3(), boxG = new T.BoxGeometry(1, 1, 1), ballG = new T.IcosahedronGeometry(1, 3), tubeG = new T.CylinderGeometry(1, 1, 1, 20, 1, true).rotateX(Math.PI / 2);
  const LOOK = {
    swords: { hex: ["#e4edf7", "#ffd27a"], ring: [2.6, 2.9, 3.6], orb: [0.7, 0.8, 1.1] }, lightning: { hex: ["#9fe0ff", "#ffffff"], ring: [1.1, 2.8, 4.4], orb: [0.35, 0.95, 1.7] },
    ice: { hex: ["#c4f2ff", "#6fd0ff"], ring: [1, 2.6, 3.6], orb: [0.3, 0.9, 1.4] }, stars: { hex: ["#fff0b8", "#ffb33a"], ring: [4, 2.6, 0.9], orb: [1.7, 1.1, 0.35] }, light: { hex: ["#ffffff", "#ffe08a"], ring: [3.6, 3.2, 2.2], orb: [1.6, 1.4, 1] },
  };
  const OWN = FW.theme.strike; if (OWN) LOOK.own = OWN;
  const glow = (c, k, o) => new T.MeshBasicMaterial({ color: new T.Color(c[0] * k, c[1] * k, c[2] * k), transparent: true, opacity: o === undefined ? 1 : o, depthWrite: false, blending: T.AdditiveBlending }), top = (o) => { o.traverse((m) => m.layers.set(1)); return o; };
  let swordG, spearG, starG, ownG;
  const own = () => { if (!ownG) { const s = new FW.Vox(0.15); OWN.paint(s); ownG = s.geometry(-0.5, -0.5, OWN.back || 0); } return new T.Mesh(ownG, FW.gfx.solid); };
  const sword = () => { if (!swordG) { const s = new FW.Vox(0.15); for (let z = 0; z <= 17; z++) { const w = z > 14 ? 17 - z >> 1 : 1; s.box(-w, 0, z, w, 0, z, z % 5 === 2 ? 0xffffff : [0xb9c8d8, 0xd2deea], { glow: 0.25 }).set(0, 1, z, 0xffd27a, { glow: 0.8 }); } s.box(-4, -1, -1, 4, 1, -1, 0xd9a441).box(-5, 0, 0, -4, 0, 1, 0xd9a441).box(4, 0, 0, 5, 0, 1, 0xd9a441).box(0, 0, -6, 0, 0, -2, 0x6b2a20).ball(0, 0, -7, 1, 0xff5a4a, { glow: 0.6 }); swordG = s.geometry(-0.5, -0.5, -8); } return new T.Mesh(swordG, FW.gfx.solid); };
  const spear = () => { if (!spearG) { const s = new FW.Vox(0.15); for (let z = -8; z <= 14; z++) { const r = z > 4 ? 2.6 * (1 - (z - 4) / 11) : 2.6 * (1 - Math.max(0, -z) / 10); for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (Math.abs(x) + Math.abs(y) <= r) s.set(x, y, z, [0x9fe4ff, 0xc8f4ff, 0x7accf0], { glow: 0.45 }); } [[3, 0], [-3, 0], [0, 3], [0, -3]].forEach(([x, y]) => { for (let k = 0; k < 5; k++) s.set(x + Math.sign(x) * (k >> 1), y + Math.sign(y) * (k >> 1), -3 - k, 0xe8fbff, { glow: 0.6 }); }); spearG = s.geometry(-0.5, -0.5, -3); } return new T.Mesh(spearG, FW.gfx.solid); };
  const star = () => { if (!starG) { const s = new FW.Vox(0.2); s.ball(0, 0, 0, 2.4, [0xffb02e, 0xff8f1c], { glow: 0.6 }); [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((d) => [-1, 1].forEach((k) => { for (let i = 3; i < 7; i++) { const w = i < 5 ? 1 : 0; for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) if (Math.abs(a) + Math.abs(b) <= w) { const p = [0, 0, 0], ax = d.indexOf(1); p[ax] = i * k; p[(ax + 1) % 3] = a; p[(ax + 2) % 3] = b; s.set(...p, i > 4 ? 0xd2620e : 0xff9a24, { glow: 0.5 }); } } })); starG = s.geometry(-0.5, -0.5, -0.5); } return new T.Mesh(starG, FW.gfx.solid); };
  // A soft ball of gathered power.
  function orb(L, size) { const o = new T.Group(), a = new T.Mesh(ballG, glow(L.orb, 2.2)), b = new T.Mesh(ballG, FW.gfx.fxMat("uniform vec3 uC; void main(){ vec3 n=normalize(cross(dFdx(vWp),dFdy(vWp))); float f=abs(dot(n,normalize(cameraPosition-vWp))); gl_FragColor=vec4(uC*pow(f,3.)*(.55+.6*fbm(vUv*vec2(22.,11.)+uTime*vec2(1.4,-2.6))),1.); }", { uC: { value: new T.Color(...L.orb) } })); a.scale.setScalar(0.32); b.scale.setScalar(1.15); o.add(a, b); o.scale.setScalar(0.01); o.userData.size = size; return top(o); }
  function trail(p, c, s, solid) { const m = new T.Mesh(boxG, glow(c, 1.4, 0.55)); if (solid) { m.material.blending = T.NormalBlending; m.material.color.set(solid); }      // light on light cannot be seen, so daylight levels leave coloured embers
    m.position.copy(p); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); m.layers.set(1); scene.add(m); api.tween(0.45, (t) => { m.scale.setScalar(s * (1 - t)); m.material.opacity = 0.55 * (1 - t); }, () => { scene.remove(m); m.material.dispose(); }); }
  // Jagged light between two points; redrawn a few times, never strobing.
  function bolt(a, b, c, w, dur) {
    const o = new T.Group(), mat = glow(c, 1.6), n = 11, segs = []; for (let i = 0; i < n + 6; i++) { const m = new T.Mesh(boxG, mat); segs.push(m); o.add(m); } top(o); scene.add(o); let last = -1; const put = (m, p, q, k) => { m.position.copy(p).lerp(q, 0.5); m.scale.set(w * k, w * k, p.distanceTo(q) + w * 0.3); m.lookAt(q); };
    const draw = () => { const P = [a.clone()]; for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(v.set(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5).multiplyScalar(2.6)); P.push(q); put(segs[i - 1], P[i - 1], q, 1); } [4, 7].forEach((s, k) => { let p = P[s]; for (let i = 0; i < 3; i++) { const q = p.clone().add(new T.Vector3((k ? 1 : -1) * (1 + Math.random() * 1.6), -1.6 - Math.random(), (Math.random() - 0.5) * 2)); put(segs[n + k * 3 + i], p, q, 0.45); p = q; } }); };
    api.tween(dur, (t) => { const k = Math.floor(t * 4); if (k !== last) { last = k; draw(); } mat.opacity = 1 - t * t; }, () => { scene.remove(o); mat.dispose(); });
  }
  function beam(a, to, c, w, dur) {
    const o = new T.Group(), core = new T.Mesh(tubeG, glow([1, 1, 1], 3.2)), skin = new T.Mesh(tubeG, FW.gfx.fxMat("uniform vec3 uC; uniform float uK; void main(){ float s=.6+.4*sin(vUv.x*37.7+uTime*9.)*sin(vUv.y*40.-uTime*26.); gl_FragColor=vec4(uC*s*uK,1.); }", { uC: { value: new T.Color(...c) }, uK: { value: 1 } })); o.add(core, skin); top(o); scene.add(o);
    api.tween(dur, (t) => { const b = to(), L = a.distanceTo(b) * Math.min(1, t * 6), k = Math.min(1, t * 6) * (1 - Math.pow(t, 6)); o.position.copy(a).lerp(b, (0.5 * L) / a.distanceTo(b)); o.lookAt(b); core.scale.set(w * 0.4 * k, w * 0.4 * k, L); skin.scale.set(w * k, w * k, L); skin.material.uniforms.uK.value = k; }, () => scene.remove(o));
  }
  function play(kind, o) {
    const L = LOOK[kind], { x, z, size, wait } = o, from = new T.Vector3(x, 4.8 + size, z), solid = { swords: sword, ice: spear, own }[kind], S = size * 0.62, gather = solid ? solid() : orb(L, size); gather.position.copy(from); gather.scale.setScalar(0.01); if (solid) gather.castShadow = true; scene.add(gather); const drop = () => scene.remove(gather);
    api.after(wait, () => { FW.audio[{ swords: "blades", lightning: "pulse", ice: "chime", stars: "chime", light: "grow", own: OWN && OWN.sound }[kind]](); api.tween(1.15, (t) => {
      const e = t * (2 - t); gather.scale.setScalar(S * (0.1 + 0.9 * e)); if (Math.random() < 0.5) api.burst(v.set(x + (Math.random() - 0.5) * 5, 0.3 + Math.random() * 3, z + (Math.random() - 0.5) * 5), L.hex[0], 3, 5);
      if (solid) { const b = o.to(); gather.position.set(x, from.y - 2 + e * 2, z); if (t < 0.72) gather.rotation.set(-Math.PI / 2 * (1 - t * 0.6), t * 16, 0); else gather.lookAt(b); } else gather.rotation.y = t * 5; if (kind === "stars" && t > 0.6) gather.position.y = from.y + ((t - 0.6) / 0.4) ** 2 * 26;
    }, () => {
      const to = o.to().clone(), hit = () => { drop(); o.hit(to); };
      if (solid) { FW.audio.swing(); const back = gather.position.clone(); api.tween(0.62, (t) => { const e = t < 0.25 ? -t * 0.35 : -0.0875 + (t - 0.25) ** 2 * 1.934; gather.position.lerpVectors(back, to, e); gather.lookAt(to); if (kind === "swords") gather.rotateZ(t * 9); if (kind === "own") OWN.turn(gather, t); if (t > 0.25) trail(gather.position, L.orb, size * 0.22); }, hit); return; }
      if (kind === "stars") { const st = star(), top0 = new T.Vector3(to.x + (x - to.x) * 1.5 + 7, 30, to.z + 16); drop(); st.position.copy(top0); st.scale.setScalar(size * 1.25); scene.add(st); FW.audio.fire(); api.tween(0.62, (t) => { st.position.lerpVectors(top0, to, t * t); st.rotation.set(t * 5, t * 7, 0); trail(st.position, L.orb, size * 1.3, "#ff7a14"); trail(v.copy(st.position).add(new T.Vector3(Math.random() - 0.5, Math.random(), Math.random() - 0.5).multiplyScalar(size * 1.4)), L.orb, size * 0.8, Math.random() < 0.5 ? "#c23c08" : "#ffb02e"); }, () => { scene.remove(st); hit(); }); return; }
      if (kind === "lightning") { api.tween(0.3, (t) => gather.position.setY(from.y + t * t * 16), () => { drop(); FW.audio.zap(); FW.audio.thunder(); [[0, 0.32], [4, 0.16], [-4, 0.16]].slice(0, size > 2 ? 3 : 1).forEach(([d, w]) => bolt(new T.Vector3(to.x + d * 2 + (x - to.x) * 0.6, 26, to.z + 2), to, L.orb, w * size * 0.55, 0.7)); o.hit(to); }); return; }
      FW.audio.zap(); beam(from.clone(), o.to, [L.orb[0] * 0.9, L.orb[1] * 0.8, L.orb[2] * 0.5], size * 0.42, 1.15); api.after(0.3, () => { o.hit(to); }); api.tween(1.15, (t) => gather.scale.setScalar(S * (1 - t)), drop);
    }); });
  }
  Object.assign(FW, { strikes: { init: (s, a) => { scene = s; api = a; }, play, LOOK, bolt, trail, glow } });
})(window);
