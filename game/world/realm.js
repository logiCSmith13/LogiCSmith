/* FRACTURA 3D — the drowned ruins: layout, walkable ground, scenery and everything that moves on its own. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, { Vox, hash, smooth } = FW, S = 0.5;
  // Five stone courts around a drowned king. Each one ends in a missing causeway.
  const ISLES = [
    { x: 0, z: 0, r: 8.5, dir: [1, 0] }, { x: 27, z: 0, r: 8, dir: [0, -1] }, { x: 27, z: -27, r: 8.5, dir: [-1, 0] }, { x: 0, z: -27, r: 8, dir: [0, -1] }, { x: 0, z: -61, r: 13.5, dir: [0, -1] },
  ];
  const C = { stone: [0x6b645c, 0x625b54, 0x746c62, 0x59534d], pale: [0x8b8174, 0x80766a, 0x958a7b], flag: [0x5e5148, 0x564a42, 0x67594e, 0x4d433d], dark: [0x3b3733, 0x33302d, 0x443f3a], moss: [0x5c5a2c, 0x4c5128, 0x6d6430], ivy: [0x8a6f22, 0x6d6424, 0x55581f, 0x9a7a2a, 0x7a4a1e], wood: [0x4a3424, 0x3e2b1e, 0x573d2a], iron: [0x2a2d33, 0x23262b], bone: [0xb9ad92, 0xa89c82], red: [0x7a1f22, 0x6a1a1e, 0x872528], gold: [0xb98a3a, 0xa67a30], ember: 0xff7a22, candle: 0xffb04a, rune: 0x46e6dc };

  // ---- walkable ground, on a half-metre grid ----
  const floor = new Set(), blocked = new Set(); let walk = new Set();
  const ck = (i, j) => (i + 2048) * 4096 + (j + 2048), ci = (v) => Math.floor(v / S);
  const block = (x, z, r) => { for (let i = ci(x - r); i <= ci(x + r); i++) for (let j = ci(z - r); j <= ci(z + r); j++) if (Math.hypot((i + 0.5) * S - x, (j + 0.5) * S - z) <= r + 0.1) blocked.add(ck(i, j)); };
  const unblock = (x, z, r) => { for (let i = ci(x - r); i <= ci(x + r); i++) for (let j = ci(z - r); j <= ci(z + r); j++) blocked.delete(ck(i, j)); };
  const open1 = (i, j) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!floor.has(ck(i + a, j + b))) return false; return !blocked.has(ck(i, j)); };
  // Rebuild the walk grid. Pockets sealed off by scenery are dropped, so nothing can spawn or be placed where nobody can go.
  function settle() {
    walk = new Set(); floor.forEach((k) => { if (open1(Math.floor(k / 4096) - 2048, (k % 4096) - 2048)) walk.add(k); });
    const seen = new Set(); walk.forEach((k0) => { if (seen.has(k0)) return; const part = [k0]; seen.add(k0); for (let q = 0; q < part.length; q++) for (const d of [4096, -4096, 1, -1]) { const n = part[q] + d; if (walk.has(n) && !seen.has(n)) { seen.add(n); part.push(n); } } if (part.length < 90) part.forEach((k) => walk.delete(k)); });
  }
  const canWalk = (x, z) => walk.has(ck(ci(x), ci(z)));
  const clear = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.2); for (let i = 0; i <= n; i++) if (!canWalk(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)) return false; return true; };
  function nearest(x, z, max) { if (canWalk(x, z)) return [x, z]; let best = null, bd = 1e9; const R = Math.ceil((max || 6) / S), ix = ci(x), iz = ci(z); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { if (!walk.has(ck(ix + a, iz + b))) continue; const px = (ix + a + 0.5) * S, pz = (iz + b + 0.5) * S, d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd) { bd = d; best = [px, pz]; } } return best; }
  const push = (h, v) => { let i = h.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (h[p][2] <= v[2]) break; h[i] = h[p]; i = p; } h[i] = v; };
  const pop = (h) => { const top = h[0], v = h.pop(); if (h.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][2] < h[c][2]) c++; if (h[c][2] >= v[2]) break; h[i] = h[c]; i = c; } h[i] = v; } return top; };
  function path(x0, z0, x1, z1) {                                       // A*, then straighten the corners
    const s = nearest(x0, z0, 3), e = nearest(x1, z1, 40); if (!s || !e) return []; if (clear(s[0], s[1], e[0], e[1])) return [e];
    const ex = ci(e[0]), ez = ci(e[1]), open = [[ci(s[0]), ci(s[1]), 0]], from = new Map(), cost = new Map([[ck(ci(s[0]), ci(s[1])), 0]]); let near = null, nd = 1e9, found = null, guard = 0;
    while (open.length && guard++ < 9000) {
      const [i, j] = pop(open), k = ck(i, j), h = Math.hypot(ex - i, ez - j); if (h < nd) { nd = h; near = k; } if (i === ex && j === ez) { found = k; break; }
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const n = ck(i + a, j + b); if (!walk.has(n) || (a && b && (!walk.has(ck(i + a, j)) || !walk.has(ck(i, j + b))))) continue; const c = cost.get(k) + (a && b ? 1.414 : 1); if (c < (cost.has(n) ? cost.get(n) : 1e9)) { cost.set(n, c); from.set(n, k); push(open, [i + a, j + b, c + Math.hypot(ex - i - a, ez - j - b)]); } }
    }
    const pts = []; for (let k = found || near; k !== undefined; k = from.get(k)) pts.unshift([(Math.floor(k / 4096) - 2048 + 0.5) * S, ((k % 4096) - 2048 + 0.5) * S]); if (found) pts[pts.length - 1] = e;
    const out = []; let a = 0; while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !clear(pts[a][0], pts[a][1], pts[b][0], pts[b][1])) b--; out.push(pts[b]); a = b; }
    if (out.length && pts.length && !clear(x0, z0, out[0][0], out[0][1])) out.unshift(pts[0]); return out;      // off-centre start: step to the middle of the square first
  }
  const isleAt = (x, z) => ISLES.findIndex((I) => Math.hypot(x - I.x, z - I.z) < I.r + 1);

  // ---- voxel props. V.* use half-metre blocks; small props use their own finer grid ----
  const torches = [], perches = []; let lightT = 0, near = []; const Ug = FW.gfx.U;
  function column(v, x, z, h, broken) {
    v.box(x - 1, 0, z - 1, x + 1, 0, z + 1, C.dark); v.box(x - 1, 1, z - 1, x + 1, h, z + 1, C.pale, { skip: (a, y, b) => (Math.abs(a - x) === 1 && Math.abs(b - z) === 1) || (broken && y > h - 3 && hash(a, y, b) > 0.5) });
    if (!broken) v.box(x - 1, h + 1, z - 1, x + 1, h + 1, z + 1, C.dark); else for (let i = 0; i < 4; i++) v.set(x + Math.round((hash(x, i, z) - 0.5) * 7), 0, z + Math.round((hash(z, i, x) - 0.5) * 7), C.pale);
    for (let i = 1; i < h; i++) if (hash(x + 2, i, z) > 0.72) v.set(x + 1, i, z, C.moss);
  }
  function wall(v, x, z, dx, dz, len, h, seed) {                        // broken wall with pointed windows
    for (let i = 0; i < len; i++) { const top = Math.round(h * (0.45 + 0.7 * smooth(i + seed * 9, seed, 4))); for (let y = 0; y < top; y++) { const w = i % 7, win = y > 2 && y < 9 - Math.abs(w - 3) && Math.abs(w - 3) < 2; if (!win) for (let t = 0; t < 2; t++) v.set(x + dx * i + dz * t, y, z + dz * i + dx * t, y % 4 === 0 ? C.dark : hash(i, y, seed) > 0.9 ? C.moss : C.stone); } }
  }
  function arch(v, x, z, span, h, alongX, pal) {
    for (let i = -span - 2; i <= span + 2; i++) for (let y = 0; y <= h + 4; y++) for (let t = -1; t <= 1; t++) { const a = Math.abs(i), curve = h - Math.max(0, a * a / span * 0.9); if (a <= span && y < curve) continue; if (y > h + 3 - Math.floor(hash(i, 1, x) * 3)) continue; v.set(alongX ? x + i : x + t, y, alongX ? z + t : z + i, y % 5 === 0 ? C.dark : pal || C.stone); }
  }
  function brazier(parent, x, z, big, _, lift) {
    const v = new Vox(0.17), h = big ? 6 : 4; v.box(-1, 0, -1, 1, 0, 1, C.iron).box(0, 1, 0, 0, h, 0, C.iron).box(-2, h + 1, -2, 2, h + 1, 2, C.iron).box(-2, h + 2, -2, 2, h + 2, 2, C.iron, { skip: (a, y, b) => Math.abs(a) < 2 && Math.abs(b) < 2 }).box(-1, h + 2, -1, 1, h + 2, 1, C.ember, { glow: 0.55 });
    const m = v.mesh(-0.5, 0, -0.5); m.position.set(x, lift || 0, z); parent.add(m); block(x, z, lift ? 0.8 : 0.5); torches.push({ p: new T.Vector3(x, (h + 3) * 0.17 + (lift || 0), z), s: big ? 1.35 : 1, seed: x * 3 + z });
  }
  function candles(v, x, z, n, seed) { for (let i = 0; i < n; i++) { const a = x + Math.round((hash(i, seed, 1) - 0.5) * 9), b = z + Math.round((hash(i, seed, 2) - 0.5) * 9), h = 1 + Math.floor(hash(i, seed, 3) * 4); v.box(a, 0, b, a, h, b, C.bone).set(a, h + 1, b, C.candle, { glow: 0.8 }); } }
  function sword(v, x, z, seed) { const h = 9 + Math.floor(hash(x, seed, z) * 4); v.box(x, 0, z, x, h, z, [0x8b929c, 0x7b828c]).box(x - 2, h + 1, z, x + 2, h + 1, z, C.gold).box(x, h + 2, z, x, h + 4, z, C.wood).set(x, h + 5, z, C.gold); }
  function banner(v, x, y, z, w, h, alongX, pal) { v.box(alongX ? x - 1 : x, y + 1, alongX ? z : z - 1, alongX ? x + w : x, y + 1, alongX ? z : z + w, C.wood); for (let i = 0; i < w; i++) for (let j = 0; j < h - (i % 2 ? 0 : 2); j++) v.set(alongX ? x + i : x, y - j, alongX ? z : z + i, Math.abs(i - (w - 1) / 2) < 1 && j > 2 && j < 8 ? C.gold : pal || C.red, { sway: Math.min(1, j / h) }); }
  function deadTree(v, x, z, seed) {
    const limb = (px, py, pz, dx, dy, dz, len, th) => { for (let i = 0; i < len; i++) { px += dx; py += dy; pz += dz; dx += (hash(i, seed, len) - 0.5) * 0.3; dz += (hash(len, seed, i) - 0.5) * 0.3; for (let a = 0; a < th; a++) for (let b = 0; b < th; b++) v.set(Math.round(px) + a, Math.round(py), Math.round(pz) + b, C.wood); if (len > 7 && i > len * 0.4 && i % 3 === 0) limb(px, py, pz, (hash(i, seed, 5) - 0.5) * 2, 0.7, (hash(i, seed, 6) - 0.5) * 2, Math.floor(len * 0.5), Math.max(1, th - 1)); } };
    limb(x, -1, z, 0.1, 1, 0.05, 18, 3);
  }
  function tufts(v, isle, n, seed) { const k = 1 / v.s; for (let i = 0; i < n; i++) { const a = hash(i, seed, 1) * 6.28, r = isle.r * (0.72 + hash(i, seed, 2) * 0.25), x = Math.round((isle.x + Math.cos(a) * r) * k), z = Math.round((isle.z + Math.sin(a) * r) * k); if (!floor.has(ck(ci(x * v.s), ci(z * v.s)))) continue; for (let j = 0; j < 5; j++) { const h = 1 + Math.floor(hash(i, j, seed) * 4), px = x + Math.round((hash(j, i, 3) - 0.5) * 4), pz = z + Math.round((hash(j, i, 4) - 0.5) * 4); for (let y = 0; y < h; y++) v.set(px, y, pz, C.moss, { sway: y / 6 }); } } }

  function court(I, n, scene) {
    const v = new Vox(S), ground = new Vox(S), f = new Vox(0.2), cx = I.x / S, cz = I.z / S, R = I.r / S, arena = n === 4, [dx, dz] = I.dir, prev = n ? ISLES[n - 1].dir : [0, 0], k = S / 0.2;
    for (let a = -R - 1; a <= R + 1; a++) for (let b = -R - 1; b <= R + 1; b++) {
      const d = Math.hypot(a, b), an = Math.atan2(b, a), lane = (Math.abs(a * dz + b * dx) <= 4 && a * dx + b * dz >= 0 && !arena) || (n && Math.abs(a * prev[1] + b * prev[0]) <= 4 && -(a * prev[0] + b * prev[1]) >= 0); const rim = R * (0.95 + 0.05 * Math.sin(an * 5 + n * 2)) - (hash(Math.round(an * 9), n, 3) > 0.7 ? 1.5 : 0);
      if (d > (lane ? R + 1.5 : rim)) continue; const x = cx + a, z = cz + b, deep = d > rim - 3 || lane && d > R - 2; for (let y = -1; y >= (deep ? -5 : -1); y--) ground.set(x, y, z, y === -1 ? (hash(x, 1, z) > 0.975 ? C.moss : C.flag) : C.dark); floor.add(ck(x, z));
    }
    // Everything on the rim stays clear of the two gateways.
    const free = (an, m) => { const x = Math.cos(an), z = Math.sin(an); return (arena ? z > -0.45 : x * dx + z * dz < (m || 0.62)) && (!n || -(x * prev[0] + z * prev[1]) < (m || 0.8)); };
    // Parapet, rubble and candles.
    const h4 = new Vox(0.25), q4 = (t) => Math.round(t / 0.25), steps = Math.round(I.r * 26);
    for (let i = 0; i < steps; i++) { const an = (i / steps) * 6.283; if (!free(an, 0.86)) continue; const gap = smooth(i, n * 40, 14) < 0.36, post = i % 26 < 5, x = q4(I.x + Math.cos(an) * (I.r - 0.75)), z = q4(I.z + Math.sin(an) * (I.r - 0.75)), top = gap ? (hash(i, n, 1) > 0.5 ? 0 : -1) : post ? 6 : 3 + (hash(i, 2, n) > 0.8 ? -1 : 0); for (let y = 0; y <= top; y++) h4.box(x - (y === 3 ? 1 : 0), y, z - (y === 3 ? 1 : 0), x + 1, y, z + 1, y === 3 ? C.pale : C.stone); if (post && !gap && i % 52 < 1) candles(f, Math.round(x * 1.25), Math.round(z * 1.25), 1, i); if (hash(i, n, 5) > 0.86) { const rr = I.r - 1.5 - hash(i, n, 6) * 1.1; h4.box(q4(I.x + Math.cos(an) * rr), 0, q4(I.z + Math.sin(an) * rr), q4(I.x + Math.cos(an) * rr) + Math.floor(hash(i, 7, n) * 3), Math.floor(hash(i, 8, n) * 2), q4(I.z + Math.sin(an) * rr) + 1, C.stone); } if (hash(i, n, 9) > 0.7) for (let y = 1; y < 6; y++) h4.set(q4(I.x + Math.cos(an) * (I.r - 0.2)), 3 - y, q4(I.z + Math.sin(an) * (I.r - 0.2)), C.ivy, { sway: y / 9 }); }
    // Tall broken columns, shrines and candle clusters.
    const N = arena ? 12 : 6; for (let i = 0; i < N; i++) { const an = (i / N) * 6.283 + n * 0.9 + 0.35; if (!free(an, 0.5)) continue; const x = Math.round(cx + Math.cos(an) * (R - 3)), z = Math.round(cz + Math.sin(an) * (R - 3)), t = i % 3; if (t === 0 || arena && t === 1) { const h = 5 + Math.floor(hash(i, n, 4) * 9); column(v, x, z, h, hash(i, n, 2) > 0.3); block(x * S + 0.25, z * S + 0.25, 1); perches.push(new T.Vector3(x * S, (h + 0.6) * S, z * S)); } else if (t === 1) { shrine(h4, x * 2, z * 2); block(x * S, z * S, 0.8); torches.push({ p: new T.Vector3(x * S, 0.95, z * S), s: 0.55, seed: i * 4 + n, quiet: true }); } else { candles(f, Math.round(x * k), Math.round(z * k), 11, n * 7 + i); block(x * S, z * S, 0.8); } }
    if (n === 0 || n === 2) fountain(h4, I, n);
    if (n === 1 || n === 3 || n === 0) fallen(h4, I, n);
    if (n === 4) [[-7, 3], [7, 3], [-8, -4], [8, -4]].forEach(([a, b], i) => brazier(scene, I.x + a, I.z + b, true, i));
    tufts(f, I, arena ? 50 : 30, n + 40);
    if (!arena) portal(I, n, scene);
    const fm = f.mesh(); fm.userData.dull = true; scene.add(ground.mesh(0, 0, 0, FW.gfx.floor), v.mesh(), fm, h4.mesh());
    // Walls and arches out in the water frame the court without blocking it.
    const w = new Vox(S), q = new Vox(0.25), o = R + 6; (arena ? [[1, 0], [-1, 0]] : [[-dx || dz, -dz || dx], [dz, dx], [-dz, -dx]]).forEach(([a, b], i) => { if ((n && a === -prev[0] && b === -prev[1]) || (a === dx && b === dz)) return; const x = Math.round(cx + a * o), z = Math.round(cz + b * o); if (Math.hypot(x * S - 13.5, z * S + 13.5) < 9) return; if (i % 2 === 0) { wall(w, x - (b ? 15 : 0), z - (b ? 0 : 15), b ? 1 : 0, b ? 0 : 1, 30, 20, n + 2); for (let k2 = 0; k2 < 150; k2++) { const t = Math.floor(hash(k2, n, 1) * 58) - 28, y0 = 8 + Math.floor(hash(k2, n, 2) * 24), ix = x * 2 + (b ? t : a > 0 ? -1 : 4), iz = z * 2 + (b ? (b > 0 ? -1 : 4) : t); if (smooth(t + n * 50, 3, 9) < 0.45 || !w.has(Math.floor((ix + (b ? 0 : a)) / 2), Math.floor(y0 / 2), Math.floor((iz + (b ? b : 0)) / 2))) continue; for (let y = 0; y < 5; y++) q.set(ix + (b ? y % 2 : 0), y0 - y, iz + (b ? 0 : y % 2), C.ivy, { sway: 0.15 + y / 9 }); } } else { arch(w, x, z, 6, 15, !!b, C.pale); arch(w, x + (b ? 16 : 0), z + (b ? 0 : 16), 6, 15, !!b, C.pale); } });
    if (n === 0) { deadTree(q, q4(I.x - 5.4), q4(I.z - 5), 3); block(I.x - 5.2, I.z - 4.8, 0.8); } if (n === 3) { deadTree(q, q4(I.x + 5.4), q4(I.z + 4.6), 8); block(I.x + 5.6, I.z + 4.8, 0.8); }
    [w, q].forEach((x) => { if (x.m.size) { const m = x.mesh(); m.position.y = x === w ? -1 : 0; scene.add(m); } });
  }
  function shrine(v, x, z) { v.box(x - 3, 0, z - 3, x + 3, 0, z + 3, C.pale).box(x - 2, 1, z - 2, x + 2, 5, z + 2, C.stone, { skip: (a, y, b) => Math.abs(a - x) < 2 || Math.abs(b - z) < 2 }).box(x - 3, 6, z - 3, x + 3, 6, z + 3, C.pale); for (let y = 0; y < 7; y++) { const w = Math.max(0, 2 - Math.floor(y / 2.4)); v.box(x - w, 7 + y, z - w, x + w, 7 + y, z + w, C.dark); } [[-1, 0], [1, 1], [0, -1]].forEach(([a, b], i) => v.box(x + a, 1, z + b, x + a, 1 + i % 2, z + b, C.bone).set(x + a, 2 + i % 2, z + b, C.candle, { glow: 0.8 })); }
  const fountains = [];
  function fountain(v, I, n) {
    const [ox, oz] = n ? [3.2, 3.6] : [-3, 3.4], x = Math.round((I.x + ox) * 4), z = Math.round((I.z + oz) * 4), oct = (a, b) => Math.max(Math.abs(a), Math.abs(b), (Math.abs(a) + Math.abs(b)) * 0.72);
    for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const d = oct(a, b); if (d > 9) continue; if (d > 7) v.box(x + a, 0, z + b, x + a, d > 8 ? 2 : 3, z + b, d > 8 ? C.stone : C.pale); else if (d > 2.5) v.set(x + a, 0, z + b, hash(a, b, n) > 0.93 ? C.rune : 0x0d3f42, { glow: hash(a, b, n) > 0.93 ? 0.45 : 0.07 }); }
    v.box(x - 1, 0, z - 1, x + 1, 4, z + 1, C.pale).box(x - 2, 5, z - 2, x + 2, 5, z + 2, C.stone).box(x - 1, 6, z - 1, x + 1, 9, z + 1, C.stone, { skip: (a, y, b) => a === x || b === z }).box(x, 6, z, x, 8, z, C.rune, { glow: 0.7 }).box(x - 2, 10, z - 2, x + 2, 10, z + 2, C.pale); for (let y = 0; y < 5; y++) { const w = y < 2 ? 1 : 0; v.box(x - w, 11 + y, z - w, x + w, 11 + y, z + w, C.dark); }
    block(I.x + ox, I.z + oz, 2.5); fountains.push(new T.Vector3(I.x + ox, 1.9, I.z + oz));
  }
  function fallen(v, I, n) { const [ox, oz, ax] = [[2.2, 5, 1], [-3.6, 4.4, 1], 0, [-4.4, -1.5, 0]][n], x = Math.round((I.x + ox) * 4), z = Math.round((I.z + oz) * 4); for (let i = -8; i <= 8; i++) { if (i === 3 || i === 4) continue; const rr = i < -6 ? 3.6 : 2.6; for (let a = -4; a <= 4; a++) for (let y = 0; y < 8; y++) if (Math.hypot(a, y - 2.6) <= rr && (Math.hypot(a, y - 2.6) > rr - 1.4) && !((a + y) % 3 === 0 && Math.hypot(a, y - 2.6) > rr - 0.6)) v.set(ax ? x + i : x + a, y, ax ? z + a + (i > 4 ? 1 : 0) : z + i, C.pale); } for (let i = -2; i <= 2; i++) block(I.x + ox + (ax ? i * 0.85 : 0), I.z + oz + (ax ? 0 : i * 0.85), 0.75); }

  // The gate at the end of each court: nested pointed arches, ivy, banners, and drowned light inside.
  const portals = [];
  function portal(I, n, scene) {
    const v = new Vox(0.25), [dx, dz] = I.dir, HW = 8, SP = 13, o = new T.Group();       // local space: x across, −z outward
    const inside = (x, y, hw) => { const a = Math.abs(x); if (a > hw) return false; if (y < SP) return true; return Math.hypot(a + hw, y - SP) <= hw * 2; };
    for (let x = -25; x <= 25; x++) { const a = Math.abs(x), butt = a >= 17 && a <= 21, top = butt ? 41 : 35 - Math.floor(a * 0.22) - Math.floor(smooth(x + n * 90, 5, 5) * 9 * (a > 9 ? 1 : 0.3)); for (let y = -3; y <= top; y++) for (let z = -3; z <= (butt ? 5 : 4); z++) { const ord = HW + Math.max(0, z) * 1.0; if (inside(x, y, ord)) continue; if (z > 1 && z < 4 && a > 13 && !butt && y % 9 === 0) continue; const rib = z > 0 && inside(x, y, ord + 1.2); v.set(x, y, z, rib ? C.pale : y % 6 === 0 ? C.dark : hash(Math.floor((x + (Math.floor(y / 3) % 2) * 2) / 5), Math.floor(y / 3), n) > 0.75 ? C.dark : C.stone); } if (butt) for (let y = 0; y < 9; y++) { const w = 2 - Math.floor(y / 4); if (Math.abs(a - 19) <= w) v.box(x, 42 + y, 1 - w, x, 42 + y, 1 + w, C.pale); } }
    for (let i = 0; i < 420; i++) { const x = Math.floor(hash(i, n, 71) * 50) - 25, y0 = 3 + Math.floor(hash(i, n, 72) * 36); if (inside(x, y0, 14.5) || smooth(x + n * 33, y0 * 0.35, 7) < 0.5) continue; const z = Math.abs(Math.abs(x) - 19) <= 2 ? 6 : 5; if (!v.has(x, y0, z - 1)) continue; for (let y = 0; y < 4; y++) if (!v.has(x + (y % 2), y0 - y, z)) v.set(x + (y % 2), y0 - y, z, C.ivy, { sway: 0.12 + y / 8 }); }
    [-15, 13].forEach((bx) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 14 - (i % 2); j++) v.set(bx + i, 30 - j, 5, (i === 1 || i === 2) && j > 3 && j < 8 ? C.gold : C.red, { sway: j / 16 }); });
    const m = v.mesh(-0.5, 0, -0.5); o.add(m); o.position.set(I.x + dx * (I.r - 0.7), 0, I.z + dz * (I.r - 0.7)); o.rotation.y = Math.atan2(-dx, -dz); scene.add(o); o.updateMatrixWorld(true);
    const L = (x, y, z) => o.localToWorld(new T.Vector3(x, y, z)); for (let a = 2.6; a < 6.5; a += 0.6) [-1, 1].forEach((s) => { const p = L(a * s, 0, 0.2); block(p.x, p.z, 0.8); });
    [-1, 1].forEach((s) => { const p = L(s * 3.7, 0, 2.3), pd = new Vox(0.25); pd.box(-3, 0, -3, 2, 2, 2, C.dark).box(-3, 3, -3, 2, 3, 2, C.pale); const q = pd.mesh(); q.position.copy(p); scene.add(q); brazier(scene, p.x, p.z, true, 0, 1); });
    // Crystals hang in the gateway until the court's question is solved.
    const cr = []; const cg = new T.OctahedronGeometry(1, 0); [[0, 4.9, 0.95], [-0.95, 3.9, 0.8], [0.8, 3.7, 0.85], [-0.15, 2.4, 0.95], [1.35, 2.7, 0.5], [-1.35, 2.2, 0.45]].forEach(([x, y, k]) => { const c = new T.Mesh(cg, new T.MeshBasicMaterial({ color: new T.Color(1.6, 6.2, 5.6) })); c.scale.set(0.17 * k, 0.62 * k, 0.17 * k); c.position.set(x, y, -0.2); c.userData.home = c.position.clone(); o.add(c); cr.push(c); });
    const veil = new T.Mesh(new T.PlaneGeometry(4, 7), FW.gfx.fxMat("uniform float uK; void main(){ vec2 p=vec2((vUv.x-.5)*2.,vUv.y*1.75); float in_=1.-smoothstep(.72,1.,abs(p.x)*(1.+.9*smoothstep(.85,1.75,p.y))); float a=in_*(.30+.75*fbm(vec2(p.x*2.,p.y*1.6-uTime*.12)))*(1.-smoothstep(1.35,1.72,p.y)); gl_FragColor=vec4(vec3(.015,.17,.175)*a*uK,1.); }", { uK: { value: 1 } })); veil.position.set(0, 3.5, -0.4); o.add(veil);
    portals.push({ o, cr, veil, open: 0, light: L(0, 2.8, -0.6), at: o.position.clone() });
  }

  // The drowned king: a colossal stone knight, waist-deep in the middle of the loop.
  let king; function drownedKing(scene) {
    const v = new Vox(0.5), o = new T.Group(), P = C.stone, D = C.dark;
    v.box(-8, -6, -5, 8, 6, 5, P, { skip: (x, y, z) => Math.abs(x) + Math.abs(z) > 11 || (Math.abs(z) > 4 && y % 3 === 0) }); v.box(-12, 5, -5, -7, 10, 5, D).box(7, 5, -5, 12, 10, 5, D); v.box(-13, 9, -4, -8, 11, 4, C.pale).box(8, 9, -4, 13, 11, 4, C.pale);
    v.box(-12, -6, -3, -9, 5, 3, P).box(9, -6, 1, 12, 5, 7, P);
    v.ball(0, 12, 0, 4.6, P, { sy: 1.25 }); v.box(-3, 9, 3, 3, 12, 5, D).box(-1, 8, 5, 1, 13, 5, P); v.box(-3, 12, 4, -2, 12, 5, C.rune, { glow: 0.5 }).box(2, 12, 4, 3, 12, 5, C.rune, { glow: 0.5 });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, h = i % 2 ? 4 : 7; for (let y = 0; y < h; y++) v.set(Math.round(Math.cos(a) * (4.6 + y * 0.1)), 15 + y, Math.round(Math.sin(a) * (4.6 + y * 0.1)), C.gold); }
    for (let i = 0; i < 90; i++) { const x = Math.round((hash(i, 1, 1) - 0.5) * 24), z = Math.round((hash(i, 2, 1) - 0.5) * 10); for (let y = 14; y > 0; y--) if (v.has(x, y, z)) { if (!v.has(x, y + 1, z)) { v.set(x, y, z, C.moss); for (let j = 1; j < 5; j++) if (!v.has(x, y - j, z + 1) && hash(i, j, 9) > 0.3) v.set(x, y - j, z + 1, C.moss, { sway: j / 6 }); } break; } }
    const m = v.mesh(-0.5, 0, -0.5); o.add(m); const sw = new Vox(0.5); sw.box(-1, -12, 0, 1, 16, 0, [0x6d747d, 0x767d86]).box(0, -12, 0, 0, 14, 0, C.rune, { glow: 0.16 }).box(-5, 17, -1, 5, 18, 1, C.gold).box(-1, 19, -1, 1, 23, 1, C.wood).box(-1, 24, -1, 1, 25, 1, C.gold); const s = sw.mesh(-0.5, 0, 0); s.position.set(7.4, 1, 4.4); s.rotation.set(0.16, 0.2, -0.10); o.add(s);
    o.position.set(13.5, -0.4, -13.5); o.rotation.y = -0.75; scene.add(o); king = o; o.userData.moves = true; perches.push(new T.Vector3(13.5, 9.6, -13.5));
  }

  function horizon(scene) {                                             // drowned city, fading into fog
    const sect = [0, 1, 2, 3, 4, 5].map(() => new Vox(1)); let placed = 0;
    for (let i = 0; i < 150 && placed < 74; i++) {
      const a = hash(i, 21, 0) * 6.283, d = 26 + hash(i, 22, 0) * 74, x = Math.round(12 + Math.cos(a) * d), z = Math.round(-30 + Math.sin(a) * d * 1.15); if (ISLES.some((I) => Math.hypot(x - I.x, z - I.z) < I.r + 9) || Math.hypot(x - 13, z + 13) < 12 || (Math.abs(x) < 10 && z > -52 && z < -30)) continue; placed++;
      const v = sect[Math.floor((a / 6.284) * 6)], t = hash(i, 23, 0), h = 5 + Math.floor(hash(i, 24, 0) * (6 + d * 0.24));
      if (t < 0.42) { const w = 2 + Math.floor(hash(i, 25, 0) * 3); v.box(x - w, -2, z - w, x + w, h, z + w, C.stone, { skip: (p, y, q) => (Math.abs(p - x) < w && Math.abs(q - z) < w) || (y > h - 4 && smooth(p * 2, q * 2 + y, 3) > 0.5) || (y % 5 > 1 && y % 5 < 4 && ((p - x) % 2 === 0) && Math.abs(q - z) === w && Math.abs(p - x) < w) }); if (t < 0.14) for (let y = 0; y < w * 2 + 3; y++) { const s = Math.max(0, w - Math.floor(y / 2)); v.box(x - s, h + y - 2, z - s, x + s, h + y - 2, z + s, C.dark, { skip: (p, yy, q) => Math.abs(p - x) < s && Math.abs(q - z) < s }); } if (t > 0.3) v.set(x, Math.min(h - 3, 5), z + w, C.candle, { glow: 0.7 }).set(x, Math.min(h - 3, 5) + 1, z + w, C.candle, { glow: 0.7 }); }
      else if (t < 0.66) { for (let s = 0; s < 3; s++) { const ax = t < 0.54; for (let p = -4; p <= 4; p++) for (let y = -2; y <= h; y++) { if (Math.abs(p) < 4 && y < h - 1 - (p * p) / 5) continue; if (s === 2 && y > h * 0.6 + hash(p, y, i) * 3) continue; v.set(ax ? x + p + s * 8 : x, y, ax ? z : z + p + s * 8, C.pale); v.set(ax ? x + p + s * 8 : x + 1, y, ax ? z + 1 : z + p + s * 8, C.stone); } } }
      else if (t < 0.86) v.box(x, -2, z, x + 1, h, z + 1, C.pale, { skip: (p, y, q) => y > h - 3 && hash(p, y, q) > 0.5 }); else { v.box(x - 3, -2, z - 3, x + 3, 0, z + 3, C.dark, { skip: (p, y, q) => hash(p, y, q) > 0.8 }); v.box(x, 1, z, x, 4, z, C.wood); }
    }
    sect.forEach((v) => { const m = v.mesh(0, 0, 0, FW.gfx.far); m.castShadow = false; scene.add(m); });
    // The Forge Tree, golden on the skyline.
    const t = new Vox(3); for (let y = 0; y < 15; y++) { const r = Math.max(1, 3 - y * 0.16); t.ball(Math.round(Math.sin(y * 0.4) * 1.2), y, 0, r, 0x8a4a18); } for (let i = 0; i < 26; i++) { const a = hash(i, 31, 0) * 6.283, r = 3 + hash(i, 32, 0) * 10; t.ball(Math.round(Math.cos(a) * r), 15 + Math.round(hash(i, 33, 0) * 7 - r * 0.2), Math.round(Math.sin(a) * r * 0.6), 2 + hash(i, 34, 0) * 2.4, [0xffb347, 0xffa02c, 0xffc566], { skip: (x, y, z) => hash(x + i, y, z) > 0.72 }); }
    const m = new T.Mesh(t.geometry(), new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(0.30, 0.21, 0.13) })); m.position.set(64, -6, -165); scene.add(m);
  }

  // ---- living things ----
  let colossus, crows = [], lanterns, flames, shafts = [], mist = [], motes, rain, moon;
  function walkers(scene) {
    colossus = { o: new T.Group(), legs: [], arms: [] }; const D = [0x2b3038, 0x31363f]; const part = (fn, x, y, z, p) => { const v = new Vox(1.4); fn(v); const m = v.mesh(-0.5, 0, -0.5); m.castShadow = false; const h = new T.Group(); h.position.set(x, y, z); h.add(m); (p || colossus.o).add(h); return h; };
    colossus.legs = [-3, 3].map((x) => part((v) => v.box(-1, -12, -1, 1, 0, 1, D).box(-1, -13, -1, 1, -12, 3, D), x, 17, 0)); part((v) => v.box(-4, 0, -2, 4, 8, 2, D).box(-6, 6, -2, 6, 9, 2, D), 0, 17, 0); colossus.arms = [-8.5, 8.5].map((x) => part((v) => v.box(-1, -11, -1, 1, 0, 1, D), x, 29, 0)); part((v) => v.ball(0, 2, 0, 2.6, D).set(-1, 2, 3, C.candle, { glow: 1 }).set(1, 2, 3, C.candle, { glow: 1 }), 0, 30, 2); scene.add(colossus.o);
    const wing = new Vox(0.09), body = new Vox(0.09), K = [0x14161b, 0x1b1e25]; wing.box(0, 0, -1, 5, 0, 1, K).box(6, 0, 0, 7, 0, 1, K); body.box(-1, 0, -3, 1, 1, 2, K).box(0, 1, 3, 0, 2, 4, K).set(0, 1, 5, C.gold).box(0, 0, -5, 0, 0, -4, K); const wg = wing.geometry(0, 0, -0.5), bg = body.geometry(-0.5, 0, -0.5);
    for (let i = 0; i < 8; i++) { const o = new T.Group(), b = new T.Mesh(bg, FW.gfx.solid), l = new T.Mesh(wg, FW.gfx.solid), r = new T.Mesh(wg, FW.gfx.solid); l.scale.x = -1; o.add(b, l, r); o.scale.setScalar(1.5); scene.add(o); const home = perches[(i * 3 + 1) % perches.length]; crows.push({ o, l, r, home, fly: 0, t: i * 1.7, a: i }); o.position.copy(home); }
    const lv = new Vox(0.16); lv.box(-2, 0, -2, 2, 0, 2, C.wood).box(-1, 1, -1, 1, 3, 1, C.candle, { glow: 0.6 }).box(-1, 4, -1, 1, 4, 1, C.wood); lanterns = []; const lg = lv.geometry(-0.5, 0, -0.5); for (let i = 0; i < 13; i++) { const m = new T.Mesh(lg, FW.gfx.solid); scene.add(m); lanterns.push({ m, a: hash(i, 41, 0) * 6.28, r: 10.2 + hash(i, 42, 0) * 3, c: i % 3 === 2 ? [0, -44, 5] : [13.5, -13.5, 0], s: 0.02 + hash(i, 43, 0) * 0.03 }); }
    flames = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), torches.length * 9); flames.frustumCulled = false; scene.add(flames); const c = new T.Color(); for (let i = 0; i < flames.count; i++) flames.setColorAt(i, c.setRGB(1, 1, 1));
  }
  function air(scene) {
    const G = FW.gfx, U = G.U;
    const dots = (n, color, size, body) => { const b = new T.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); b.setAttribute("position", new T.BufferAttribute(p, 3)); const m = new T.Points(b, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: Object.assign({ uC: { value: new T.Color(...color) }, uH: { value: 900 } }, U), vertexShader: `uniform float uTime,uH; uniform vec3 uHero; varying float vA; void main(){ vec3 s=position; ${body} vec4 mv=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uH*${size}/-mv.z,1.,9.); }`, fragmentShader: "uniform vec3 uC; varying float vA; void main(){ vec2 q=gl_PointCoord-.5; if(max(abs(q.x),abs(q.y))>.42) discard; gl_FragColor=vec4(uC,vA); }" })); m.frustumCulled = false; m.layers.set(1); scene.add(m); return m; };
    motes = dots(150, [2.2, 1.0, 0.28], "0.10", "vec3 b=vec3(44.,11.,44.); vec3 w=s*b+vec3(sin(uTime*.5+s.y*30.)*1.2+uTime*.35,uTime*(.25+s.x*.4),cos(uTime*.4+s.x*30.)*1.2); w.xz=mod(w.xz-uHero.xz+b.xz*.5,b.xz)+uHero.xz-b.xz*.5; w.y=mod(w.y,b.y); vA=(.35+.65*abs(sin(uTime*2.+s.z*40.)))*smoothstep(11.,7.,w.y);");
    const rn = 620, rb = new T.BufferGeometry(), rp = new Float32Array(rn * 6), re = new Float32Array(rn * 2); for (let i = 0; i < rn; i++) { const a = Math.random(), b = Math.random(), c = Math.random(); rp.set([a, b, c, a, b, c], i * 6); re[i * 2 + 1] = 1; } rb.setAttribute("position", new T.BufferAttribute(rp, 3)); rb.setAttribute("e", new T.BufferAttribute(re, 1));
    rain = new T.LineSegments(rb, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U, vertexShader: "attribute float e; uniform float uTime; uniform vec3 uHero; varying float vE; void main(){ vec3 b=vec3(48.,20.,48.); vec3 w=position*b; w.xz=mod(w.xz-uHero.xz+b.xz*.5,b.xz)+uHero.xz-b.xz*.5; w.y=mod(w.y-uTime*(17.+position.x*6.),b.y); w+=e*vec3(.05,.75,.02); vE=e; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }", fragmentShader: "varying float vE; void main(){ gl_FragColor=vec4(.55,.7,.85,.17*(1.-vE*.6)); }" })); rain.frustumCulled = false; rain.layers.set(1); scene.add(rain);
    const sm = G.fxMat("void main(){ float a=smoothstep(0.,.25,vUv.x)*smoothstep(1.,.75,vUv.x); a*=smoothstep(0.,.18,vUv.y)*smoothstep(1.,.45,vUv.y); a*=.35+.65*fbm(vec2(vUv.x*5.+uTime*.05,vUv.y*.8-uTime*.03)); gl_FragColor=vec4(vec3(.10,.22,.34)*a*.26,1.); }"); [[13, -12, 7, 26], [-4, -4, 4, 20], [25, -22, 5, 22], [3, -30, 4, 20], [-3, -60, 7, 26], [8, -66, 5, 24]].forEach(([x, z, w, h]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), sm); m.position.set(x - 4, h * 0.42, z + 2); m.layers.set(1); scene.add(m); shafts.push(m); });
    const mm = G.fxMat("void main(){ vec2 q=vUv-.5; float a=smoothstep(.5,.12,length(q)); a*=smoothstep(.38,.8,fbm(vWp.xz*.13+vec2(uTime*.07,uTime*.03))); gl_FragColor=vec4(vec3(.03,.07,.11),a*.40); }", {}, T.NormalBlending); [[13, -14, 30], [-14, -14, 26], [38, -14, 26], [0, -44, 26], [16, 14, 28], [18, -48, 30], [-20, -58, 30]].forEach(([x, z, s], i) => { const m = new T.Mesh(new T.PlaneGeometry(s, s).rotateX(-Math.PI / 2), mm); m.position.set(x, 0.5 + (i % 3) * 0.35, z); m.layers.set(1); scene.add(m); mist.push(m); });
  }
  function light(scene) {
    moon = new T.DirectionalLight(0xffffff, 1); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); const c = moon.shadow.camera; c.left = c.bottom = -24; c.right = c.top = 24; c.near = 1; c.far = 95; scene.add(moon, moon.target); FW.gfx.setSun(moon);
  }
  const fires = () => torches.map((t) => ({ p: t.p, up: 0.7, s: t.s * 27 })), teals = () => portals.map((p) => ({ p: p.light, s: 22 }));
  const bake = (o) => FW.gfx.bake(o, fires(), teals());
  function build(scene) { light(scene); ISLES.forEach((I, n) => court(I, n, scene)); drownedKing(scene); horizon(scene); walkers(scene); air(scene); bake(scene); }

  // ---- causeways: rows of stone that rise out of the water ----
  const rows = [];
  function causeway(i) {
    const A = ISLES[i], B = ISLES[i + 1], [dx, dz] = A.dir, L = Math.abs((B.x - A.x) * dx + (B.z - A.z) * dz), out = []; for (let s = A.r + 0.5; s < L - B.r; s += 1) out.push([A.x + dx * (s + 0.5), A.z + dz * (s + 0.5)]);
    return out.map(([x, z], n) => { const v = new Vox(S), w = 3; for (let a = -w; a < w; a++) for (let b = -1; b < 1; b++) { if (Math.abs(a + 0.5) > 2.4 && hash(a, n, i) > 0.72) continue; for (let y = -1; y >= -4; y--) v.set(dz ? a : b, y, dz ? b : a, C.pale); } if (n % 3 === 1) [-w - 1, w].forEach((a) => v.box(dz ? a : 0, -4, dz ? 0 : a, dz ? a : 0, 1, dz ? 0 : a, C.dark).set(dz ? a : 0, 2, dz ? 0 : a, C.rune, { glow: 0.5 })); const m = v.mesh(0, 0, 0, FW.gfx.floor); m.position.set(Math.round(x / S) * S, -0.01, Math.round(z / S) * S); return { m, x: m.position.x, z: m.position.z, dz }; });
  }
  function openCauseway(i, scene, api, done) {
    const list = causeway(i); const pave = () => { list.forEach((r) => { for (let a = -3; a < 3; a++) for (let b = -1; b < 1; b++) floor.add(ck(ci(r.x + (r.dz ? a : b) * S + 0.1), ci(r.z + (r.dz ? b : a) * S + 0.1))); }); settle(); };
    list.forEach((r, n) => { scene.add(r.m); r.m.updateMatrixWorld(true); FW.gfx.bake(r.m, fires(), teals()); r.m.matrixAutoUpdate = true; rows.push(r); if (!api) return; r.m.position.y = -5; api.after(n * 0.13, () => { api.tween(0.75, (t) => { const e = 1 - Math.pow(1 - t, 3); r.m.position.y = -5 + 4.99 * (e + Math.sin(t * Math.PI) * 0.07); }, () => { r.m.position.y = -0.01; }); api.after(0.28, () => { api.burst(new T.Vector3(r.x, 0, r.z), "#a8dcee", 12, 5); FW.audio.rise(n); api.shake(0.12); }); }); });
    if (api) api.after(list.length * 0.13 + 0.7, () => { pave(); done(); }); else pave();
  }

  // ---- every frame ----
  const m4 = new T.Matrix4(), q0 = new T.Quaternion(), e0 = new T.Euler(), v0 = new T.Vector3(), s0 = new T.Vector3(), col = new T.Color(); let flash = 0, nextFlash = 22;
  function update(dt, time, focus, cam, api) {
    torches.forEach((t, i) => { for (let j = 0; j < 9; j++) { const u = (time * (0.9 + (j % 3) * 0.2) + j * 0.31 + Math.abs(t.seed)) % 1, w = (0.3 * (1 - u) + 0.05) * t.s, a = j * 2.4 + time; v0.set(t.p.x + Math.cos(a) * 0.14 * (1 - u) + Math.sin(time * 3 + j) * 0.05, t.p.y + u * 0.95 * t.s, t.p.z + Math.sin(a) * 0.14 * (1 - u)); e0.set(u * 3, a, 0); m4.compose(v0, q0.setFromEuler(e0), s0.set(w, w, w)); flames.setMatrixAt(i * 9 + j, m4); flames.setColorAt(i * 9 + j, col.setRGB(4.6 - u * 2.4, 1.75 - u * 1.4, 0.34 - u * 0.28)); } }); flames.instanceMatrix.needsUpdate = true; flames.instanceColor.needsUpdate = true;
    if ((lightT -= dt) <= 0) { lightT = 0.25; near = torches.map((t) => [t.p.distanceToSquared(focus), t]).sort((a, b) => a[0] - b[0]).slice(0, 4).map((x) => x[1]); }     // nearest four fires light moving things
    near.forEach((t, i) => { const k = 27 * t.s * Math.max(0, 1 - Math.max(0, t.p.distanceTo(focus) - 12) / 6); Ug.uL.value[i].set(t.p.x, t.p.y + 0.7, t.p.z, k * (1 + Math.sin(time * 9 + t.seed) * 0.08)); });
    let bp = null, bd = 1e9; portals.forEach((p) => { p.k = Math.max(0, 1 - p.open * 0.75); p.veil.material.uniforms.uK.value = 1 - p.open; p.veil.visible = p.open < 0.99; p.cr.forEach((c, i) => { const h = c.userData.home, u = p.open * p.open; c.position.set(h.x * (1 + u * 0.7) + Math.sign(h.x || 1) * u * 0.7, h.y + Math.sin(time * 0.9 + i * 1.7) * 0.13 + u * (1.2 + i * 0.12), h.z); c.rotation.y = time * (0.4 + i * 0.07); }); const d = p.at.distanceToSquared(focus); if (d < bd) { bd = d; bp = p; } });
    Ug.uTeal.value.set(bp.light.x, bp.light.y, bp.light.z, 22 * (0.45 + 0.55 * bp.k));
    Ug.uLamp.value.set(focus.x + Math.sin(FW.player.cam.yaw) * 1.6, 3.2, focus.z + Math.cos(FW.player.cam.yaw) * 1.6, 11); const sx = Math.round(focus.x), sz = Math.round(focus.z); moon.target.position.set(sx, 0, sz); moon.position.set(sx - 25, 36, sz + 20); moon.target.updateMatrixWorld();
    const c = colossus, a = time * 0.006 + 2.5, st = time * 0.55; c.o.position.set(12 + Math.cos(a) * 92, -7 + Math.abs(Math.sin(st)) * 0.7, -36 + Math.sin(a) * 92); c.o.rotation.y = -a; c.legs[0].rotation.x = Math.sin(st) * 0.34; c.legs[1].rotation.x = -Math.sin(st) * 0.34; c.arms[0].rotation.x = -Math.sin(st) * 0.22; c.arms[1].rotation.x = Math.sin(st) * 0.22;
    
    crows.forEach((b, i) => { b.t += dt; if (b.fly <= 0) { const scared = Math.hypot(b.home.x - focus.x, b.home.z - focus.z) < 3.4; b.l.rotation.z = -1.25; b.r.rotation.z = 1.25; b.o.rotation.y += Math.sin(b.t * 1.3 + i) > 0.985 ? 0.5 : 0; b.o.rotation.x = Math.max(0, Math.sin(b.t * 0.9 + i * 2) - 0.8) * 2; if (scared || Math.sin(b.t * 0.07 + i * 5) > 0.9995) { b.fly = 11; b.a = 0; if (scared && api) api.caw(); } } else { b.fly -= dt; b.a += dt; const up = Math.min(1, b.a / 2.5) * Math.min(1, b.fly / 2.5), w = b.a * 0.75 + i; v0.set(b.home.x + Math.cos(w) * 7 * up, b.home.y + up * 5 + Math.sin(b.a * 2) * 0.3, b.home.z + Math.sin(w) * 7 * up); b.o.rotation.y = -w; b.o.rotation.x = 0; b.o.position.copy(v0); const f = Math.sin(b.t * 14) * 0.8; b.l.rotation.z = f; b.r.rotation.z = -f; if (b.fly <= 0) b.o.position.copy(b.home); } });
    lanterns.forEach((l, i) => { l.a += dt * l.s; const r = l.c[2] ? l.c[2] + Math.sin(l.a * 3) * 1.5 + 4 : l.r; l.m.position.set(l.c[0] + Math.cos(l.a) * r, -0.36 + Math.sin(time * 1.1 + i) * 0.05, l.c[1] + Math.sin(l.a) * (l.c[2] ? 4 : r)); l.m.rotation.set(Math.sin(time * 0.9 + i) * 0.07, l.a, Math.cos(time * 1.2 + i) * 0.07); });
    shafts.forEach((m) => { m.rotation.set(0, Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z), -0.34, "YXZ"); });
    nextFlash -= dt; if (nextFlash <= 0) { nextFlash = 24 + Math.random() * 30; flash = 0.55; if (api) api.thunder(); } flash = Math.max(0, flash - dt * 0.55); FW.gfx.U.uFlash.value = flash * flash;      // slow, soft glow only: no strobing
    motes.material.uniforms.uH.value = innerHeight * FW.gfx.scale();
  }
  FW.realm = { portals, ISLES, C, build, update, path, nearest, canWalk, clear, block, unblock, settle, bake, isleAt, openCauseway, causeway, S };
})(window);
