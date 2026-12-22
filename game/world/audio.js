/* FRACTURA 3D — every sound is synthesised, so there is nothing to download or license. */
(function (g) {
  "use strict";
  let ctx, master, music, on = true, timer, beat = 0;
  try { on = localStorage.getItem("fractura.sound") !== "off"; } catch (e) { /* storage blocked */ }
  function start() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? 0.5 : 0; master.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 0.2; music.connect(master); weather();
    timer = setInterval(tune, 300);
  }
  function tone(f, dur, o) {
    if (!ctx) return; o = o || {};
    const t = ctx.currentTime + (o.at || 0), osc = ctx.createOscillator(), v = ctx.createGain();
    osc.type = o.type || "triangle"; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(o.vol || 0.3, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(v); v.connect(o.out || master); osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq) {
    if (!ctx) return;
    const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = b; f.type = "lowpass"; f.frequency.value = freq; v.gain.value = vol;
    s.connect(f); f.connect(v); v.connect(master); s.start();
  }
  function weather() {                                // steady rain with a slow swell of wind under it
    const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    [["highpass", 2600, 0.018, 0.05, 0.004], ["lowpass", 260, 0.09, 0.08, 0.05]].forEach(([type, freq, vol, rate, depth]) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(), o = ctx.createOscillator(), k = ctx.createGain(); s.buffer = b; s.loop = true; f.type = type; f.frequency.value = freq; v.gain.value = vol; o.frequency.value = rate; k.gain.value = depth; o.connect(k); k.connect(v.gain); s.connect(f); f.connect(v); v.connect(master); s.start(); o.start(); });
  }
  const SCALE = [220, 262, 294, 330, 349, 440, 523, 587];
  function tune() {                                   // slow minor wander over a low drone
    if (!on || document.hidden || !ctx || ctx.state !== "running") return;
    const n = beat++ % 32;
    if (n % 16 === 0) tone(n ? 82.4 : 110, 4.6, { type: "sine", vol: 0.5, out: music });
    if (n % 2 === 0 && Math.random() < 0.42) tone(SCALE[Math.floor(Math.random() * SCALE.length)], 2.2, { type: "sine", vol: 0.26, out: music });
  }
  const sfx = {
    roll: () => noise(0.22, 0.2, 700), step: () => noise(0.05, 0.05, 900 + Math.random() * 500), clang: () => { tone(1180, 0.5, { vol: 0.12 }); tone(1770, 0.35, { vol: 0.06 }); }, rise: (n) => { noise(0.25, 0.25, 320); tone(98 * Math.pow(2, (n || 0) / 12), 0.3, { vol: 0.14 }); },
    pulse: () => tone(140, 0.4, { to: 60, vol: 0.3, type: "sine" }), roar: () => { noise(1.4, 0.6, 220); tone(70, 1.4, { to: 38, vol: 0.5, type: "sawtooth" }); }, caw: () => { tone(620, 0.12, { to: 430, vol: 0.05, type: "sawtooth" }); tone(600, 0.14, { at: 0.18, to: 400, vol: 0.04, type: "sawtooth" }); }, thunder: () => { noise(2.6, 0.28, 130); },
    fire: () => { noise(0.7, 0.5, 700); tone(120, 0.5, { to: 50, vol: 0.25, type: "sawtooth" }); }, zap: () => { noise(0.25, 0.35, 5200); tone(1400, 0.22, { to: 180, vol: 0.12, type: "sawtooth" }); }, blades: () => [880, 740, 988].forEach((f, i) => tone(f, 0.3, { at: i * 0.07, to: f * 1.6, vol: 0.06, type: "sawtooth" })),
    swing: () => noise(0.14, 0.16, 1800),
    hit: () => { noise(0.12, 0.4, 900); tone(170, 0.14, { to: 80, vol: 0.4, type: "square" }); },
    mine: () => [523, 659, 784].forEach((f, i) => tone(f, 0.16, { at: i * 0.05, vol: 0.2 })),
    place: (n) => { tone(262 * Math.pow(2, Math.min(n || 0, 10) / 12), 0.14, { type: "square", vol: 0.12 }); noise(0.05, 0.25, 1200); },
    remove: () => tone(300, 0.1, { to: 180, vol: 0.14 }), tick: () => tone(700, 0.04, { vol: 0.08 }),
    soft: () => { tone(247, 0.2, { vol: 0.16 }); tone(220, 0.26, { at: 0.12, vol: 0.16 }); },
    right: () => [523, 784].forEach((f, i) => tone(f, 0.22, { at: i * 0.09, vol: 0.22 })),
    forge: () => [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, { at: i * 0.07, vol: 0.2 })),
    slam: () => { noise(0.6, 0.8, 300); tone(90, 0.6, { to: 35, vol: 0.6, type: "sine" }); },
    coin: () => { tone(988, 0.07, { vol: 0.12, type: "square" }); tone(1319, 0.18, { at: 0.07, vol: 0.12, type: "square" }); },
    chime: () => [1568, 2093, 2637].forEach((f, i) => tone(f, 0.5, { at: i * 0.12, vol: 0.05, type: "sine" })), warn: () => tone(310, 0.22, { to: 520, vol: 0.09, type: "sawtooth" }),
    hurt: () => tone(220, 0.24, { to: 110, vol: 0.25, type: "sawtooth" }),
  };
  function toggle() { on = !on; if (master) master.gain.value = on ? 0.5 : 0; try { localStorage.setItem("fractura.sound", on ? "on" : "off"); } catch (e) { /* fine */ } return on; }
  Object.assign(g.FW, { audio: Object.assign({ start, toggle, isOn: () => on }, sfx) });
})(window);
