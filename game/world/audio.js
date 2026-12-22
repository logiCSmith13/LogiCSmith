/* FRACTURA 3D — every sound is synthesised, so there is nothing to download or license. */
(function (g) {
  "use strict";
  let ctx, master, music, on = true, timer, beat = 0;
  try { on = localStorage.getItem("fractura.sound") !== "off"; } catch (e) { /* storage blocked */ }
  function start() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? 0.5 : 0; master.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 0.16; music.connect(master);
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
  const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
  function tune() {                                   // slow pentatonic wander over two bass notes
    if (!on || document.hidden || !ctx || ctx.state !== "running") return;
    const n = beat++ % 32;
    if (n % 16 === 0) tone(n ? 110 : 131, 4.4, { type: "sine", vol: 0.5, out: music });
    if (n % 2 === 0 && Math.random() < 0.62) tone(SCALE[Math.floor(Math.random() * SCALE.length)], 1.3, { type: "sine", vol: 0.32, out: music });
  }
  const sfx = {
    jump: () => tone(300, 0.16, { to: 520, vol: 0.12 }), swing: () => noise(0.14, 0.16, 1800),
    hit: () => { noise(0.12, 0.4, 900); tone(170, 0.14, { to: 80, vol: 0.4, type: "square" }); },
    mine: () => [523, 659, 784].forEach((f, i) => tone(f, 0.16, { at: i * 0.05, vol: 0.2 })),
    place: (n) => { tone(262 * Math.pow(2, Math.min(n || 0, 10) / 12), 0.14, { type: "square", vol: 0.12 }); noise(0.05, 0.25, 1200); },
    remove: () => tone(300, 0.1, { to: 180, vol: 0.14 }), tick: () => tone(700, 0.04, { vol: 0.08 }),
    soft: () => { tone(247, 0.2, { vol: 0.16 }); tone(220, 0.26, { at: 0.12, vol: 0.16 }); },
    right: () => [523, 784].forEach((f, i) => tone(f, 0.22, { at: i * 0.09, vol: 0.22 })),
    forge: () => [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, { at: i * 0.07, vol: 0.2 })),
    slam: () => { noise(0.6, 0.8, 300); tone(90, 0.6, { to: 35, vol: 0.6, type: "sine" }); },
    coin: () => { tone(988, 0.07, { vol: 0.12, type: "square" }); tone(1319, 0.18, { at: 0.07, vol: 0.12, type: "square" }); },
    hurt: () => tone(220, 0.24, { to: 110, vol: 0.25, type: "sawtooth" }),
  };
  function toggle() { on = !on; if (master) master.gain.value = on ? 0.5 : 0; try { localStorage.setItem("fractura.sound", on ? "on" : "off"); } catch (e) { /* fine */ } return on; }
  Object.assign(g.FW, { audio: Object.assign({ start, toggle, isOn: () => on }, sfx) });
})(window);
