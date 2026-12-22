/* FRACTURA 3D — characters and props, all built from boxes. No downloaded art. */
(function (g) {
  "use strict";
  const T = g.THREE, mats = {};
  const mat = (c, glow) => mats[c + (glow || "")] || (mats[c + (glow || "")] = new T.MeshLambertMaterial({ color: c, emissive: glow ? c : "#000", emissiveIntensity: glow || 0 }));
  function box(parent, w, h, d, c, x, y, z, glow) {
    const m = new T.Mesh(g.FW.terrain.boxGeo, mat(c, glow)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  }
  const group = (parent, x, y, z) => { const o = new T.Group(); o.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(o); return o; };

  // Cosmetic gauntlet skins, bought with Forge Coins only.
  const SKINS = [
    { id: "ember", name: "Ember", price: 0, main: "#ff8a3d", glow: "#ffd166" },
    { id: "tide", name: "Tide", price: 60, main: "#1fb6c9", glow: "#b6fff5" },
    { id: "coral", name: "Coral", price: 120, main: "#ff6b81", glow: "#ffe0d6" },
    { id: "jade", name: "Jade", price: 200, main: "#2fae72", glow: "#d6ff8f" },
    { id: "gold", name: "Smith Gold", price: 350, main: "#e8b023", glow: "#fff7c2" },
    { id: "null", name: "Nullbane", price: 500, main: "#4b3b8f", glow: "#c7a6ff" },
  ];

  function forgeling() {
    const o = group(), p = { o };
    p.legL = group(o, -0.17, 0.5, 0); box(p.legL, 0.26, 0.5, 0.28, "#2d3561", 0, -0.25, 0);
    p.legR = group(o, 0.17, 0.5, 0); box(p.legR, 0.26, 0.5, 0.28, "#2d3561", 0, -0.25, 0);
    p.body = group(o, 0, 0.5, 0);
    box(p.body, 0.64, 0.6, 0.4, "#f2ece0", 0, 0.3, 0); box(p.body, 0.5, 0.52, 0.06, "#8a4f35", 0, 0.24, -0.21); box(p.body, 0.68, 0.1, 0.44, "#5b3526", 0, 0.06, 0);
    p.head = group(p.body, 0, 0.62, 0);
    box(p.head, 0.58, 0.52, 0.54, "#e2a77d", 0, 0.28, 0); box(p.head, 0.64, 0.2, 0.6, "#3a2a40", 0, 0.52, 0.02); box(p.head, 0.64, 0.36, 0.14, "#3a2a40", 0, 0.36, 0.26);
    box(p.head, 0.09, 0.12, 0.02, "#26203a", -0.13, 0.26, -0.28); box(p.head, 0.09, 0.12, 0.02, "#26203a", 0.13, 0.26, -0.28);
    box(p.head, 0.66, 0.1, 0.62, "#ffb648", 0, 0.42, 0);                                         // smith's band
    p.armL = group(p.body, -0.42, 0.54, 0); box(p.armL, 0.2, 0.52, 0.24, "#f2ece0", 0, -0.22, 0); box(p.armL, 0.18, 0.14, 0.22, "#e2a77d", 0, -0.52, 0);
    p.armR = group(p.body, 0.46, 0.54, 0); box(p.armR, 0.22, 0.24, 0.26, "#f2ece0", 0, -0.08, 0);
    p.skin = [box(p.armR, 0.36, 0.42, 0.4, "#ff8a3d", 0, -0.38, 0), box(p.armR, 0.4, 0.1, 0.44, "#ffd166", 0, -0.24, 0, 0.7)];
    p.hammer = group(p.armR, 0, -0.52, 0); box(p.hammer, 0.1, 0.1, 1, "#7a4b3a", 0, 0, -0.45); box(p.hammer, 0.34, 0.5, 0.34, "#596080", 0, 0, -0.95); box(p.hammer, 0.36, 0.12, 0.36, "#ffb648", 0, 0, -0.95, 0.5);
    p.setSkin = (id) => { const s = SKINS.find((k) => k.id === id) || SKINS[0]; p.skin[0].material = mat(s.main); p.skin[1].material = mat(s.glow, 0.7); };
    return p;
  }

  function guardian(kind, first) {
    const o = group();
    if (kind === "chest") {
      const c = first ? "#f5bd33" : "#cfd6e6", d = first ? "#a8741b" : "#8791ad";
      box(o, 1.7, 0.9, 1.2, c, 0, 0.45, 0); box(o, 1.7, 0.45, 1.2, d, 0, 1.12, 0.1).rotation.x = 0.35; box(o, 0.3, 0.35, 0.1, "#3a2a40", 0, 0.8, 0.63);
      for (let i = 0; i < (first ? 7 : 2); i++) box(o, 0.26, 0.26, 0.26, "#5ff0d8", -0.6 + i * 0.2, 1.02 + (i % 2) * 0.2, 0.35, 0.6);
    } else if (kind === "tower") {
      const c = first ? "#ffcf6e" : "#9fb3e6", h = first ? 3 : 1.6;
      box(o, 1.3, h, 1.3, "#e9e2d2", 0, h / 2, 0); box(o, 1.6, 0.3, 1.6, "#8a4f35", 0, h + 0.15, 0); box(o, 0.7, 0.7, 0.7, c, 0, h + 0.65, 0, 0.9); box(o, 1.2, 0.25, 1.2, "#8a4f35", 0, h + 1.12, 0); box(o, 0.5, 0.8, 0.05, "#5b3526", 0, 0.4, 0.66);
    } else {
      const c = first ? "#ff7a45" : "#7fd3f2", d = first ? "#8f3524" : "#3e7fa8", s = first ? 1.15 : 0.85;
      const b = group(o); b.scale.setScalar(s);
      box(b, 1.2, 1.1, 0.9, d, 0, 1.15, 0); box(b, 0.8, 0.6, 0.7, d, 0, 2, 0); box(b, 0.14, 0.14, 0.05, c, -0.18, 2.05, 0.36, 1); box(b, 0.14, 0.14, 0.05, c, 0.18, 2.05, 0.36, 1);
      box(b, 0.5, 0.5, 0.1, c, 0, 1.2, 0.45, 0.9); box(b, 0.42, 1.2, 0.5, d, -0.85, 1.05, 0); box(b, 0.42, 1.2, 0.5, d, 0.85, 1.05, 0); box(b, 0.4, 0.6, 0.5, d, -0.32, 0.3, 0); box(b, 0.4, 0.6, 0.5, d, 0.32, 0.3, 0);
    }
    return o;
  }

  function anvil() {
    const o = group();
    box(o, 1.6, 0.3, 1.1, "#5b6282", 0, 0.15, 0); box(o, 0.8, 0.45, 0.6, "#454b68", 0, 0.5, 0); box(o, 1.9, 0.4, 0.8, "#6a7296", 0, 0.9, 0); box(o, 1.3, 0.06, 0.5, "#ffb648", 0, 1.13, 0, 1);
    return o;
  }
  function ore() {
    const o = group();
    box(o, 0.9, 0.7, 0.9, "#6c5a78", 0, 0.35, 0); box(o, 0.5, 0.5, 0.5, "#ff9a3d", 0.12, 0.8, 0.1, 0.85).rotation.y = 0.6; box(o, 0.3, 0.36, 0.3, "#ffd166", -0.28, 0.76, -0.12, 0.9).rotation.y = 0.2;
    return o;
  }
  function nulling() {
    const o = group();
    const ring = new T.Mesh(new T.TorusGeometry(0.42, 0.17, 5, 10), mat("#4a3a78")); ring.castShadow = true; ring.position.y = 0.62; o.add(ring);
    box(o, 0.1, 0.14, 0.08, "#ffffff", -0.13, 1.06, 0.14, 0.9); box(o, 0.1, 0.14, 0.08, "#ffffff", 0.13, 1.06, 0.14, 0.9);
    return o;
  }
  function shard() { const o = group(); const m = new T.Mesh(new T.OctahedronGeometry(0.38), mat("#5ff0d8", 0.8)); m.scale.y = 1.5; o.add(m); return o; }
  function wisp() { const o = group(); box(o, 0.24, 0.24, 0.24, "#ffb648", 0, 0, 0, 1); box(o, 0.13, 0.16, 0.13, "#fff2c4", 0, 0.18, 0, 1); box(o, 0.04, 0.07, 0.02, "#5b3526", -0.06, 0.02, 0.13); box(o, 0.04, 0.07, 0.02, "#5b3526", 0.06, 0.02, 0.13); return o; }

  function titan() {
    const o = group(), D = "#33285a", L = "#4a3a78", E = "#231b42";
    box(o, 1.5, 3, 1.6, D, -1.3, 1.5, 0); box(o, 1.5, 3, 1.6, D, 1.3, 1.5, 0); box(o, 4.6, 3.2, 2.2, L, 0, 4.4, 0); box(o, 5.4, 1, 2.4, E, 0, 5.7, 0);
    const armL = group(o, -3.2, 5.8, 0), armR = group(o, 3.2, 5.8, 0);
    [armL, armR].forEach((a) => { box(a, 1.3, 2.6, 1.4, D, 0, -1.2, 0); box(a, 1.7, 1.5, 1.8, L, 0, -3, 0); });
    const head = group(o, 0, 8.2, 0);
    const ring = new T.Mesh(new T.TorusGeometry(1.55, 0.6, 5, 12), mat(L)); ring.scale.y = 1.2; ring.castShadow = true; head.add(ring);
    const core = new T.Mesh(new T.OctahedronGeometry(0.75), mat("#ff5a7a", 0.9)); head.add(core);
    box(head, 0.5, 0.3, 0.2, "#ffffff", -0.75, 1.55, 0.62, 0.9); box(head, 0.5, 0.3, 0.2, "#ffffff", 0.75, 1.55, 0.62, 0.9);
    return { o, armL, armR, head, core };
  }
  Object.assign(g.FW, { models: { box, mat, group, SKINS, forgeling, guardian, anvil, ore, nulling, shard, wisp, titan } });
})(window);
