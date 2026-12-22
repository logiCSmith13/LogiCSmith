/* FRACTURA 3D — voxel builder. Paint blocks into a grid, get one merged mesh back:
   hidden faces removed, soft corner shadows baked in, optional glow and sway per voxel. */
(function (g) {
  "use strict";
  const T = g.THREE;
  const hash = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const smooth = (x, z, s) => { x /= s; z /= s; const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hash(i, 7, j) * (1 - u) + hash(i + 1, 7, j) * u) * (1 - v) + (hash(i, 7, j + 1) * (1 - u) + hash(i + 1, 7, j + 1) * u) * v; };
  const lin = {}; const linear = (c) => lin[c] || (lin[c] = [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }));
  // Six faces: normal, and the two axes that span the face.
  const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((n) => {
    const ax = n.findIndex((v) => v), u = (ax + 1) % 3, v = (ax + 2) % 3, pos = n[ax] > 0, corners = (pos ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]]);
    return { n, ax, u, v, pos, corners };
  });

  class Vox {
    constructor(size) { this.s = size; this.m = new Map(); }
    key(x, y, z) { return x + 1024 + (z + 1024) * 2048 + (y + 256) * 4194304; }
    has(x, y, z) { return this.m.has(this.key(x, y, z)); }
    set(x, y, z, c, o) { if (Array.isArray(c)) c = c[Math.floor(hash(x, y, z) * c.length)]; this.m.set(this.key(x, y, z), [x, y, z, c, (o && o.glow) || 0, (o && o.sway) || 0]); return this; }
    del(x, y, z) { this.m.delete(this.key(x, y, z)); return this; }
    // Inclusive box. o.skip(x,y,z) → true leaves a hole.
    box(x0, y0, z0, x1, y1, z1, c, o) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (!o || !o.skip || !o.skip(x, y, z)) this.set(x, y, z, c, o); return this; }
    cut(x0, y0, z0, x1, y1, z1) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.del(x, y, z); return this; }
    ball(cx, cy, cz, r, c, o) { const R = Math.ceil(r), sy = (o && o.sy) || 1; for (let y = -Math.ceil(R * sy); y <= R * sy; y++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (x * x + (y * y) / (sy * sy) + z * z <= r * r + 0.4 && !(o && o.skip && o.skip(x, y, z))) this.set(cx + x, cy + y, cz + z, c, o); return this; }
    geometry(ox, oy, oz, cull) {
      const n = this.m.size, cut = g.FW.theme.at - 0.16, P = [], N = [], C = [], X = [], I = [], s = this.s; ox = ox || 0; oy = oy || 0; oz = oz || 0; let q = 0; void n;
      this.m.forEach(([x, y, z, c, gl, sw]) => {
        const base = linear(c), j = 0.84 + hash(x + 31, y, z - 17) * 0.32, p = [x, y, z];
        for (let f = 0; f < 6; f++) {
          const { n: d, ax, u, v, pos, corners } = F[f]; if (cull && ((y + 1 + oy) * s < cut || (d[1] < 0 && y + oy <= 0))) continue; if (this.has(x + d[0], y + d[1], z + d[2])) continue;
          const ao = [];
          for (let k = 0; k < 4; k++) {
            const cu = corners[k][0], cv = corners[k][1], w = [p[0], p[1], p[2]]; w[ax] += pos ? 1 : 0; w[u] += cu; w[v] += cv;
            const a = [x + d[0], y + d[1], z + d[2]], b = a.slice(), e = a.slice(), su = cu ? 1 : -1, sv = cv ? 1 : -1; a[u] += su; b[v] += sv; e[u] += su; e[v] += sv;
            const A = this.has(a[0], a[1], a[2]) ? 1 : 0, B = this.has(b[0], b[1], b[2]) ? 1 : 0, E = this.has(e[0], e[1], e[2]) ? 1 : 0, o = gl ? 1 : [1, 0.74, 0.55, 0.4][A && B ? 3 : A + B + E];
            ao.push(o); P.push((w[0] + ox) * s, (w[1] + oy) * s, (w[2] + oz) * s); N.push(d[0] * 127, d[1] * 127, d[2] * 127); C.push(Math.min(65535, base[0] * j * o * 65535), Math.min(65535, base[1] * j * o * 65535), Math.min(65535, base[2] * j * o * 65535)); X.push(gl * 255, sw * 255);
          }
          if (ao[0] + ao[2] > ao[1] + ao[3]) I.push(q, q + 1, q + 2, q, q + 2, q + 3); else I.push(q + 1, q + 2, q + 3, q + 1, q + 3, q);
          q += 4;
        }
      });
      const G = new T.BufferGeometry(); G.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3)); G.setAttribute("normal", new T.BufferAttribute(new Int8Array(N), 3, true)); G.setAttribute("color", new T.BufferAttribute(new Uint16Array(C), 3, true)); G.setAttribute("fx", new T.BufferAttribute(new Uint8Array(X), 2, true)); G.setIndex(new T.BufferAttribute(q > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); G.computeBoundingSphere(); return G;
    }
    mesh(ox, oy, oz, mat) { const m = new T.Mesh(this.geometry(ox, oy, oz, !mat || g.FW.gfx.scenery.has(mat)), mat || g.FW.gfx.stone); m.castShadow = m.receiveShadow = true; return m; }
  }
  g.FW = { Vox, hash, smooth };
})(window);
