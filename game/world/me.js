/* FRACTURA — the player panel at the bottom left: a picture of the smith in a frame, a health bar and an experience bar.
   The picture is taken from the real model, so it always wears the cloak, armour and weapon in use.
   Frames are bought with coins, next to the cloaks. They are only for looks and never change a number in the fight. */
(function (g) {
  "use strict"; const FW = g.FW, T = g.THREE, $ = (id) => document.getElementById(id), P = (...p) => p.map(([x, y]) => `${x},${y}`).join(" ");
  const poly = (fill, ...p) => `<polygon points="${P(...p)}" fill="${fill}"/>`, both = (f) => f(-1) + f(1), EDGE = "#0b0d11";
  // One bevelled side of the diamond after another: light from the top left. c: [lit, middle, dark, deep].
  const diamond = (c, R = 50, r = 40) => `<path fill="${EDGE}" fill-rule="evenodd" d="M0 ${-R - 3}L${R + 3} 0 0 ${R + 3} ${-R - 3} 0ZM0 ${2 - r}L${2 - r} 0 0 ${r - 2} ${r - 2} 0Z"/>` + [[0, -1, -1, 0, 0], [0, -1, 1, 0, 1], [0, 1, -1, 0, 2], [0, 1, 1, 0, 3]].map(([a, b, d, e, k]) => { const m = (r + R) / 2 + 1; return poly(c[k], [a * R, b * R], [d * R, e * R], [d * m, e * m], [a * m, b * m]) + poly(c[Math.min(3, k + 1)], [a * m, b * m], [d * m, e * m], [d * r, e * r], [a * r, b * r]); }).join("");
  const stud = (x, y, s, a, b) => poly(EDGE, [x, y - s - 2], [x + s + 2, y], [x, y + s + 2], [x - s - 2, y]) + poly(a, [x, y - s], [x + s, y], [x - s, y]) + poly(b, [x - s, y], [x + s, y], [x, y + s]);
  const horn = (s, a, b) => poly(EDGE, [s * 40, 6], [s * 66, -10], [s * 72, -34], [s * 64, -52], [s * 63, -30], [s * 52, -18], [s * 36, -14]) + poly(a, [s * 42, 1], [s * 63, -12], [s * 68, -33], [s * 65, -43], [s * 65, -28], [s * 53, -15], [s * 40, -11]) + poly(b, [s * 42, 1], [s * 63, -12], [s * 68, -33], [s * 60, -17], [s * 48, -8]);
  const leaf = (x, y, a, n, c, d) => `<g transform="translate(${x} ${y}) rotate(${a})">${poly(EDGE, [-2, 0], [n * 0.45, -n * 0.42], [n + 3, 0], [n * 0.45, n * 0.42])}${poly(c, [0, 0], [n * 0.45, -n * 0.28], [n, 0])}${poly(d, [0, 0], [n * 0.45, n * 0.28], [n, 0])}</g>`;
  const flame = (x, y, n) => poly(EDGE, [x - n * 0.42, y + 3], [x - n * 0.46, y - n * 0.45], [x - n * 0.1, y - n * 0.62], [x + n * 0.06, y - n - 4], [x + n * 0.46, y - n * 0.4], [x + n * 0.4, y + 3]) + poly("#ff6a1e", [x - n * 0.32, y], [x - n * 0.34, y - n * 0.42], [x, y - n * 0.6], [x + n * 0.06, y - n + 1], [x + n * 0.35, y - n * 0.36], [x + n * 0.3, y]) + poly("#ffd25a", [x - n * 0.16, y], [x - n * 0.12, y - n * 0.32], [x + n * 0.06, y - n * 0.55], [x + n * 0.18, y - n * 0.26], [x + n * 0.15, y]);
  const bolt = (s) => poly(EDGE, [s * 38, -24], [s * 60, -50], [s * 55, -31], [s * 72, -33], [s * 50, -3], [s * 55, -20]) + poly("#ffe36a", [s * 43, -26], [s * 55, -41], [s * 51, -28], [s * 66, -30], [s * 55, -14], [s * 59, -24]);
  const wing = (s, a, b) => { const W = [s * 50, -52], tips = [[77, -46], [77, -20], [70, 4]], web = [[34, -12], [50, -52], [77, -46], [66, -33], [77, -20], [63, -12], [70, 4], [54, 0], [44, 12]]; return poly(EDGE, [s * 28, -14], [s * 48, -61], [s * 81, -51], [s * 71, -34], [s * 82, -18], [s * 69, -10], [s * 75, 10], [s * 56, 6], [s * 42, 18]) + poly(b, ...web.map(([x, y]) => [s * x, y])) + tips.map(([x, y]) => poly(a, [W[0] - s * 4, W[1] + 3], [W[0] + s * 2, W[1] - 3], [s * x, y])).join("") + poly(a, [s * 33, -10], [s * 40, -8], [s * 53, -52], [s * 47, -54]); };
  const FRAMES = [
    { id: "f-iron", name: "Iron", price: 0, art: () => diamond(["#8c96a2", "#6b7580", "#4a525c", "#363d46"]) + [[0, -50], [50, 0], [-50, 0]].map(([x, y]) => stud(x, y, 5, "#aab4bf", "#59636e")).join("") },
    { id: "f-copper", name: "Copper", price: 150, art: () => diamond(["#e79a5e", "#c0703a", "#91492a", "#6b3320"]) + [[0, -50], [50, 0], [-50, 0]].map(([x, y]) => stud(x, y, 9, "#ffc48e", "#a5562e")).join("") },
    { id: "f-vine", name: "Vine", price: 300, art: () => diamond(["#8a6a42", "#6d5232", "#523c25", "#3d2c1c"]) + [[-46, -6, 200, 20], [-34, -20, 235, 17], [-20, -34, 262, 19], [-30, 20, 140, 18], [46, -6, -20, 20], [34, -20, -55, 17], [20, -34, -82, 19], [30, 20, 40, 18]].map(([x, y, a, n]) => leaf(x, y, a, n, "#8fce58", "#4f8f38")).join("") + stud(0, -50, 7, "#ffb4d0", "#e0688f") },
    { id: "f-frost", name: "Frost", price: 500, art: () => [[0, -44, -90, 28], [-13, -36, -108, 21], [13, -36, -72, 21], [-44, 0, 180, 25], [44, 0, 0, 25], [-36, -13, 200, 20], [36, -13, -20, 20], [-36, 13, 160, 17], [36, 13, 20, 17]].map(([x, y, a, n]) => leaf(x, y, a, n, "#f1fcff", "#8fd4f4")).join("") + diamond(["#dff5ff", "#a6dcf5", "#6db2dc", "#4a86b4"]) },
    { id: "f-horn", name: "Horned", price: 900, art: () => both((s) => horn(s, "#d9ccb0", "#94876e")) + diamond(["#5a6673", "#434d59", "#2f3741", "#232a32"]) + poly(EDGE, [-13, -44], [0, -64], [13, -44], [0, -34]) + poly("#d9ccb0", [-8, -46], [0, -58], [8, -46], [0, -39]) },
    { id: "f-ember", name: "Ember", price: 1400, art: () => [[-38, -10, 24], [38, -10, 24], [-26, -22, 30], [26, -22, 30], [-13, -36, 30], [13, -36, 30], [0, -44, 34]].map(([x, y, n]) => flame(x, y, n)).join("") + diamond(["#ff9a4a", "#c8452a", "#7e2420", "#54181a"]) },
    { id: "f-storm", name: "Storm", price: 2000, art: () => both(bolt) + diamond(["#8fc4ff", "#4f86d8", "#30549c", "#223a70"]) + stud(0, -50, 9, "#fff2a0", "#ffc83a") + both((s) => stud(s * 50, 0, 6, "#fff2a0", "#ffc83a")) },
    { id: "f-crown", name: "Royal", price: 3000, art: () => diamond(["#ffe08a", "#e0a83a", "#a8741f", "#7c5216"]) + both((s) => stud(s * 50, 0, 9, "#ff7a8c", "#c01f3c")) + poly(EDGE, [-29, -34], [-33, -64], [-17, -53], [0, -75], [17, -53], [33, -64], [29, -34]) + poly("#ffd86a", [-25, -38], [-28, -57], [-16, -48], [0, -68], [16, -48], [28, -57], [25, -38]) + poly("#b9822a", [-25, -38], [-26, -45], [26, -45], [25, -38]) + stud(0, -47, 6, "#8ff0ff", "#2a9cc8") },
    { id: "f-dragon", name: "Dragon", price: 5000, art: () => both((s) => wing(s, "#ff5a5e", "#a81f38")) + diamond(["#ffcf6a", "#c23a40", "#7e1a2c", "#4e1020"]) + both((s) => poly(EDGE, [s * 4, -44], [s * 28, -76], [s * 24, -50], [s * 15, -34]) + poly("#ffe3a4", [s * 8, -45], [s * 24, -67], [s * 20, -49], [s * 14, -39])) + stud(0, -46, 9, "#b6ff7a", "#3fa03a") },
  ];
  const art = (id) => `<svg viewBox="-78 -78 156 156" aria-hidden="true">${(FRAMES.find((f) => f.id === id) || FRAMES[0]).art()}</svg>`;

  // A photograph of the smith: head and shoulders, turned a little, with the weapon held up beside the hood.
  let film; function photo(skin, gear) {
    const p = FW.actors.smith(skin, gear), sc = new T.Scene(), c = new T.OrthographicCamera(-0.86, 0.86, 0.86, -0.86, 0.1, 20); p.trail.visible = false; p.o.rotation.y = 0.42; p.armR.rotation.set(0.5, 0, 0.62); p.hammer.rotation.set(1.05, 0.5, 1.45); p.hammer.scale.setScalar(gear && gear.weapon !== "hammer" ? 0.9 : 0.72); p.head.rotation.y = -0.16; sc.add(p.o); c.position.set(0, 2.35, -6); c.lookAt(0.02, 1.84, 0);
    return shoot(p.o, sc, c, 192);
  }
  // One picture of whatever stands in the scene, on a round dark glow.
  function shoot(o, sc, c, N) {
    film = film || new T.ShaderMaterial({ blending: T.NoBlending, vertexShader: "attribute vec3 color; attribute vec2 fx; varying vec3 vC, vN; varying float vG; void main(){ vC=color; vG=fx.x; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec3 vC, vN; varying float vG; void main(){ vec3 n=normalize(vN); float key=max(dot(n,normalize(vec3(.55,.75,-.8))),0.), rim=max(dot(n,normalize(vec3(-.9,.35,.1))),0.); vec3 c=vC*(1.-.8*min(vG*2.,1.))*(vec3(.34,.38,.5)+vec3(2.5,2.2,1.8)*key+vec3(.9,.45,.2)*rim)+vC*vG*3.2; c=c/(1.+c*.32); gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.); }" });
    sc.overrideMaterial = film; const px = FW.gfx.photo(sc, c, N), k = document.createElement("canvas"); k.width = k.height = N; const x = k.getContext("2d"), im = x.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); const cut = document.createElement("canvas"); cut.width = cut.height = N; cut.getContext("2d").putImageData(im, 0, 0);
    const bg = x.createRadialGradient(N / 2, N * 0.42, 8, N / 2, N / 2, N * 0.6); bg.addColorStop(0, "#46566a"); bg.addColorStop(1, "#10151d"); x.fillStyle = bg; x.fillRect(0, 0, N, N); x.drawImage(cut, 0, 0); o.traverse((m) => m.geometry && m.geometry.dispose()); return k.toDataURL();
  }
  // Small pictures for the shop: the armour on a smith, or the weapon by itself. Each is taken once.
  const shots = {}; function thumb(kind, id) {
    const key = kind + id; if (shots[key]) return shots[key]; const sc = new T.Scene();
    if (kind === "armour") { const p = FW.actors.smith("ember", { armour: id }), c = new T.OrthographicCamera(-0.98, 0.98, 0.98, -0.98, 0.1, 20); p.trail.visible = p.hammer.visible = false; p.o.rotation.y = 0.42; sc.add(p.o); c.position.set(0, 2.7, -6); c.lookAt(0, 1.5, 0); return (shots[key] = shoot(p.o, sc, c, 128)); }
    const h = new T.Group(), o = new T.Group(), c = new T.OrthographicCamera(-1.02, 1.02, 1.02, -1.02, 0.1, 20); FW.gear.weapon(id, h, FW.actors.SKINS[0].glow); h.position.z = id === "hammer" ? 0.6 : 0.92; o.add(h); o.rotation.set(0, 1.32, 0); const w = new T.Group(); w.add(o); w.rotation.z = -0.78; sc.add(w); c.position.set(0, 0, -6); c.lookAt(0, 0, 0); return (shots[key] = shoot(w, sc, c, 128));
  }
  const M = () => g.FracturaMastery; let face = "";
  const look = (save) => { face = photo(save.skin, save); $("me-face").style.backgroundImage = `url(${face})`; $("me-frame").innerHTML = art(save.frame); };
  const card = (id) => `<div class="mug"><i style="background-image:url(${face})"></i>${art(id)}</div>`;
  let shown = -1; function show(hp, max, xp) {
    const f = Math.max(0, Math.min(1, hp / max)), pc = hp > 0 ? Math.max(1, Math.round(f * 100)) : 0; if (pc !== shown) { shown = pc; $("me-hp").style.setProperty("--f", f.toFixed(3)); $("me-pc").textContent = pc + "%"; $("me-hp").setAttribute("aria-valuenow", pc); $("me").classList.toggle("low", pc <= 30); }
    $("me-xp").style.setProperty("--f", M().levelProgress(xp).toFixed(3)); $("me-lv").textContent = `★ ${M().level(xp)}`; $("me-name").textContent = M().user() || "Smith";
  }
  FW.me = { thumb, photo: (gear, skin) => photo(skin, gear), FRAMES, look, show, card, art };
})(window);
