/* FRACTURA 3D — voxel terrain. The world is a column map: one solid top height per
   1×1 cell. That keeps collision simple and fast on school laptops. */
(function (g) {
  "use strict";
  const T = g.THREE;
  const cells = new Map();                       // "x,z" → top surface height
  const key = (x, z) => x + "," + z;
  const topAt = (x, z) => { const v = cells.get(key(Math.round(x), Math.round(z))); return v === undefined ? -Infinity : v; };
  const hash = (x, z, s) => { const n = Math.sin(x * 127.1 + z * 311.7 + (s || 0) * 74.7) * 43758.5453; return n - Math.floor(n); };

  // The isles run away from the player along −z. Each −z edge is a broken bridge.
  const ISLES = [
    { x: 0, z: 0, r: 10, y: 0 },
    { x: 4, z: -29, r: 9, y: 1 },
    { x: -4, z: -58, r: 10, y: 2 },
    { x: 3, z: -87, r: 9, y: 1 },
    { x: 0, z: -122, r: 15, y: 2 },
  ];
  const COL = { grass: ["#63c795", "#58ba89", "#70d2a0"], sand: ["#f4dcaa", "#ecd09a"], path: ["#d9b98a", "#e3c598"], dirt: ["#b9654c", "#a95742", "#c57557"], rock: ["#7d86a5", "#6c7594"], trunk: ["#7a4b3a"], leaf: ["#ff8f7a", "#ff7d72", "#ffa48a"], plank: ["#ffb648", "#ffa534"], arena: ["#8b90b3", "#7b80a4", "#989dbd"] };
  const pick = (name, x, z) => { const a = COL[name]; return a[Math.floor(hash(x, z, 9) * a.length)]; };

  function pixelTexture() {
    const c = document.createElement("canvas"); c.width = c.height = 16;
    const x = c.getContext("2d");
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      const edge = i === 0 || j === 0 || i === 15 || j === 15, v = Math.round((edge ? 214 : 238) + hash(i, j, 3) * 17);
      x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, j, 1, 1);
    }
    const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.colorSpace = T.SRGBColorSpace; return t;
  }
  const boxGeo = new T.BoxGeometry(1, 1, 1);
  let voxMat;

  function instanced(list, scene, shadow) {
    const m = new T.InstancedMesh(boxGeo, voxMat, list.length), M4 = new T.Matrix4(), c = new T.Color();
    list.forEach((b, i) => { M4.makeTranslation(b[0], b[1], b[2]); m.setMatrixAt(i, M4); m.setColorAt(i, c.set(b[3])); });
    m.castShadow = !!shadow; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m;
  }

  function buildIsle(isle, idx, scene) {
    const tops = new Map(), blocks = [], arena = idx === 4, R = isle.r;
    for (let dx = -R - 1; dx <= R + 1; dx++) for (let dz = -R - 1; dz <= R + 1; dz++) {
      const d = Math.hypot(dx, dz), ang = Math.atan2(dz, dx);
      const rim = R * (0.9 + 0.1 * Math.sin(ang * 3 + idx * 2) * Math.cos(ang * 2 - idx));
      const lane = Math.abs(dx) <= 2 && Math.abs(dz) <= R;                                    // walkable spine
      const forge = Math.abs(dx) <= 5 && dz <= -R + 5 && dz >= -R;                            // flat ground around the anvil
      if (d > rim && !lane && !forge) continue;
      const hill = !arena && !lane && !forge && d < rim - 1.5 && Math.sin((isle.x + dx) * 0.55 + idx) * Math.cos((isle.z + dz) * 0.45) > 0.45 ? 1 : 0;
      tops.set(key(isle.x + dx, isle.z + dz), { x: isle.x + dx, z: isle.z + dz, d, rim, hill, lane });
    }
    tops.forEach((c, k) => {
      const y = isle.y + c.hill, edge = c.d > c.rim - 2;
      cells.set(k, y);
      const kind = arena ? "arena" : c.lane && Math.abs(c.x - isle.x) <= 1 ? "path" : edge ? "sand" : "grass";
      const depth = 2 + Math.floor(Math.max(0, 1 - c.d / c.rim) * 6 + hash(c.x, c.z, idx) * 2);
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => tops.get(key(c.x + a, c.z + b)));
      for (let i = 0; i < depth; i++) {
        const exposed = i === 0 || i === depth - 1 || nb.some((q) => !q || q.hill < c.hill) || i > 1;
        if (exposed) blocks.push([c.x, y - 0.5 - i, c.z, pick(i === 0 ? kind : i < 3 ? "dirt" : "rock", c.x, c.z + i)]);
      }
    });
    if (!arena) {                                                                              // coral trees and a stepped rock lookout
      let n = 0;
      tops.forEach((c) => {
        if (n >= 6 || c.lane || c.d > c.rim - 2.2 || Math.abs(c.x - isle.x) < 4 || c.z - isle.z < -R + 9 || c.z - isle.z > R - 5 || hash(c.x, c.z, idx + 5) < 0.9) return;
        n++;
        const y = isle.y + c.hill;
        for (let i = 0; i < 3; i++) blocks.push([c.x, y + 0.5 + i, c.z, COL.trunk[0]]);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let h = 0; h < 2; h++) if (h === 0 || !(a && b)) blocks.push([c.x + a, y + 3.5 + h, c.z + b, pick("leaf", c.x + a, c.z + b + h)]);
        cells.set(key(c.x, c.z), y + 3);
      });
      const side = idx % 2 ? -1 : 1, bx = isle.x + side * 5, bz = isle.z + 1;                   // jump up for a hidden shard
      [[0, 0, 2], [side, 0, 4], [side, -1, 4]].forEach(([a, b, h]) => {
        const x = bx + a, z = bz + b;
        for (let i = 0; i < h; i++) blocks.push([x, isle.y + 0.5 + i, z, pick("rock", x, z + i)]);
        cells.set(key(x, z), isle.y + h);
      });
      isle.shard = new T.Vector3(bx + side, isle.y + 4.9, bz - 0.5);
    }
    instanced(blocks, scene, true);
  }

  function bridgeCells(i) {                                                                    // planks for the gap after isle i
    const a = ISLES[i], b = ISLES[i + 1], z0 = a.z - a.r - 1, z1 = b.z + b.r + 1, out = [];
    for (let z = z0; z >= z1; z--) {
      const t = (z0 - z) / (z0 - z1), x = Math.round(a.x + (b.x - a.x) * t), y = Math.round(a.y + (b.y - a.y) * t);
      for (let w = -1; w <= 1; w++) out.push({ x: x + w, y, z });
    }
    return out;
  }
  const openCells = (list) => list.forEach((c) => { const k = key(c.x, c.z); if (!cells.has(k)) cells.set(k, c.y); });

  function sky(scene) {
    const dome = new T.Mesh(new T.SphereGeometry(400, 24, 16), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: "varying vec3 p; void main(){ float h = p.y; vec3 a = vec3(1.,.80,.60), b = vec3(.45,.80,.86), c = vec3(.13,.42,.70); vec3 k = mix(a,b,smoothstep(-.12,.18,h)); k = mix(k,c,smoothstep(.15,.8,h)); float s = max(dot(p, normalize(vec3(.35,.22,-1.))),0.); k += vec3(1.,.75,.45)*(pow(s,350.)*1.2 + pow(s,12.)*.28); gl_FragColor = vec4(k,1.); }",
    }));
    dome.frustumCulled = false; scene.add(dome);
    const n = 150, mat = new T.MeshBasicMaterial({ color: "#fff3e4", transparent: true, opacity: 0.85 });
    const clouds = new T.InstancedMesh(boxGeo, mat, n), M4 = new T.Matrix4(), q = new T.Quaternion();
    for (let i = 0; i < n; i++) {
      const low = i < 115;
      M4.compose(new T.Vector3((hash(i, 1) - 0.5) * 240, low ? -19 - hash(i, 2) * 9 : 26 + hash(i, 2) * 22, 60 - hash(i, 3) * 270), q,
        new T.Vector3(9 + hash(i, 4) * 20, 1.5 + hash(i, 5) * 2.5, 7 + hash(i, 6) * 14));
      clouds.setMatrixAt(i, M4);
    }
    clouds.frustumCulled = false; scene.add(clouds);
    return { dome, clouds };
  }

  function build(scene) {
    voxMat = new T.MeshLambertMaterial({ map: pixelTexture() });
    ISLES.forEach((isle, i) => buildIsle(isle, i, scene));
    const far = [];                                                                            // shattered pieces in the distance
    [[-46, 6, -30, 5], [52, 12, -70, 7], [-55, 3, -110, 8], [44, -4, -20, 4], [-38, 16, -150, 6], [40, 8, -140, 6]].forEach(([x, y, z, r], n) => {
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const d = Math.hypot(a, b); if (d > r - hash(a, b, n)) continue; for (let i = 0; i < 1 + (r - d) * 0.9; i++) if (i === 0 || d > r - 2 - i || i > (r - d) * 0.9 - 1) far.push([x + a, y - i, z + b, pick(i ? "dirt" : "grass", a, b + i)]); }
    });
    instanced(far, scene, false);
    return sky(scene);
  }
  g.FW = { terrain: { build, ISLES, topAt, cells, key, bridgeCells, openCells, boxGeo, material: () => voxMat, hash, COL } };
})(window);
