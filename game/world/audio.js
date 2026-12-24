/* FRACTURA 3D — every sound is synthesised, so there is nothing to download or license.
   Music is a small step sequencer: each floor in themes.js brings its own key, tempo, bass line, melody and drums, and a
   faster piece for its boss. It plays softly while a question is open. */
(function (g) {
  "use strict";
  const FW = g.FW, TH = FW.theme; let ctx, master, bus, low, lead, pulse, on = true, step = 0, nextT = 0, mood = "calm", hissBuf, home = null, air = null;
  try { on = localStorage.getItem("fractura.sound") !== "off"; } catch (e) { /* storage blocked */ }
  function start() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? 0.5 : 0; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; master.connect(lim); lim.connect(ctx.destination);
    const n = ctx.sampleRate, d = (hissBuf = ctx.createBuffer(1, n, n)).getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    bus = ctx.createGain(); bus.gain.value = 0.55; bus.connect(master); const filt = (f, q) => { const x = ctx.createBiquadFilter(); x.type = "lowpass"; x.frequency.value = f; x.Q.value = q || 0.5; x.connect(bus); return x; }; low = filt(320, 1.2); lead = filt(TH.light ? 3400 : 1500); pulse = filt(2600);
    const echo = ctx.createDelay(1), back = ctx.createGain(), wet = ctx.createGain(); echo.delayTime.value = 45 / TH.music.bpm; back.gain.value = 0.42; wet.gain.value = 0.38; lead.connect(echo); echo.connect(back); back.connect(echo); echo.connect(wet); wet.connect(bus);      // stone walls answer
    weather(); nextT = ctx.currentTime + 0.1; setInterval(ahead, 90);
  }
  function tone(f, dur, o) {
    if (!ctx) return; o = o || {};
    const t = o.when || ctx.currentTime + (o.at || 0), osc = ctx.createOscillator(), v = ctx.createGain();
    osc.type = o.type || "triangle"; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(o.vol || 0.3, t + (o.rise || 0.012)); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(v); v.connect(o.out || master); osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, o) {
    if (!ctx) return; const t = (o && o.when) || ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = hissBuf; s.loop = true; f.type = (o && o.type) || "lowpass"; f.frequency.value = freq; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(v); v.connect((o && o.out) || master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function weather() {                                // the air of the floor: rain, wind, a rumble of lava
    const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    air = ctx.createGain(); air.gain.value = mood === "home" ? 0.25 : 1; air.connect(master); const W = { hell: [["lowpass", 95, 0.30, 0.11, 0.14]], dungeon: [["lowpass", 140, 0.07, 0.06, 0.04]], moat: [["highpass", 2600, 0.018, 0.05, 0.004], ["lowpass", 260, 0.09, 0.08, 0.05]], sky: [["bandpass", 520, 0.075, 0.07, 0.05]], spire: [["bandpass", 300, 0.10, 0.09, 0.07]] }[TH.id] || TH.air;
    W.forEach(([type, freq, vol, rate, depth]) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(), o = ctx.createOscillator(), k = ctx.createGain(); s.buffer = b; s.loop = true; f.type = type; f.frequency.value = freq; v.gain.value = vol; o.frequency.value = rate; k.gain.value = depth; o.connect(k); k.connect(v.gain); s.connect(f); f.connect(v); v.connect(air); s.start(); o.start(); });
  }
  // ---- music ----
  const PROG = [0, 0, 5, 4, 0, 0, 3, 4], M = () => (mood === "boss" ? TH.fight : TH.music), note = (m, deg, oct) => { const n = m.scale.length, k = ((deg % n) + n) % n; return m.root * Math.pow(2, oct + Math.floor(deg / n) + m.scale[k] / 12); };
  function ahead() { if (!ctx || ctx.state !== "running") return; if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05; while (nextT < ctx.currentTime + 0.28) { if (mood === "home") { home = home || g.FracturaAnthem.create(ctx, bus); if (on && !document.hidden) home.beat(step, nextT); step = (step + 1) % home.length; nextT += 15 / home.bpm; continue; } if (on && !document.hidden) beat(step, nextT); step = (step + 1) % ((M().bar || 16) * 8); nextT += 15 / M().bpm; } }
  function beat(i, t) {
    const m = M(), hard = mood !== "calm", boss = mood === "boss", s16 = 15 / m.bpm, bar = m.bar || 16, base = PROG[Math.floor(i / bar) % PROG.length], b = i % bar;
    if (b === 0 && !boss) [0, 2, 4].forEach((d) => tone(note(m, base + d, 2), s16 * (bar + 1), { when: t, type: TH.id === "spire" ? "sawtooth" : "triangle", vol: TH.id === "spire" ? 0.045 : 0.10, rise: s16 * 5, out: lead }));      // a slow chord under every bar
    if (m.bass[b] === "x") tone(note(m, base, boss ? 1 : 1), boss ? s16 * 0.9 : s16 * 3, { when: t, type: boss || m.kind === "sawtooth" ? "sawtooth" : "triangle", vol: boss ? (b % 4 ? 0.26 : 0.42) : 0.42, out: low });
    const c = m.lead[i % (bar * 2)]; if (c && c !== "." && (boss || Math.floor(i / (bar * 2)) % 4 !== 3)) { tone(note(m, +c + (boss ? base : 0), boss ? 3 : TH.light ? 4 : 3), s16 * 6 * m.soft, { when: t, type: m.kind, vol: { sine: 0.22, triangle: 0.20, sawtooth: 0.085, square: 0.055 }[m.kind], out: lead }); if ((TH.light || m.box) && !boss) tone(note(m, +c, 5), s16 * 3, { when: t, type: "sine", vol: 0.05, out: lead }); }
    if (m.pah && m.pah[b] === "x") [2, 4].forEach((d) => tone(note(m, base + d, 2), s16 * 2.6, { when: t, type: "triangle", vol: 0.10, out: lead }));
    if (boss && m.stab[b] === "x" && Math.floor(i / bar) % 2) [0, 2, 4].forEach((d) => tone(note(m, base + d, 2), s16 * 1.7, { when: t, type: "sawtooth", vol: 0.11, out: pulse }));
    if (mood === "fight" && b % 2 === 0) tone(note(m, base + (b % 8 === 6 ? 4 : 0), 2), s16 * 1.4, { when: t, type: "sawtooth", vol: 0.07, out: low });
    const k = m.drum[b], v = boss ? 1 : hard ? 0.95 : 0.4; if (k === "K" || k === "k") tone(k === "K" ? 118 : 96, 0.22, { when: t, to: 40, type: "sine", vol: (k === "K" ? 0.62 : 0.40) * v, rise: 0.004, out: bus }); if (k === "S") noise(0.17, 0.26, 1500, { when: t, type: "bandpass", out: bus }); if (k === "h" || (hard && b % 4 === 2)) noise(0.045, 0.075 * (boss ? 1.2 : 1), 7000, { when: t, type: "highpass", out: bus }); if (mood === "fight" && b % 8 === 4) noise(0.14, 0.15, 1300, { when: t, type: "bandpass", out: bus });
  }
  // home, calm, fight or boss. quiet: a question is open.
  let vol = 0; function set(m, quiet) { if (m !== mood) { if ((m === "boss") !== (mood === "boss") || (m === "home") !== (mood === "home")) step = 0; if (air) air.gain.setTargetAtTime(m === "home" ? 0.25 : 1, ctx.currentTime, 0.5); mood = m; } const want = quiet ? 0.3 : m === "boss" ? 1.5 : m === "home" ? 0.9 : 0.85; if (ctx && want !== vol) { vol = want; bus.gain.setTargetAtTime(want, ctx.currentTime, 0.4); } }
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
    forge: () => [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, { at: i * 0.07, vol: 0.2 })), level: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, { at: i * 0.09, vol: 0.17 })), grow: () => { tone(60, 1.8, { to: 240, vol: 0.4, type: "sawtooth" }); [196, 247, 294, 392, 494, 587].forEach((f, i) => tone(f, 1, { at: i * 0.22, vol: 0.14 })); },
    gate: () => { noise(2.2, 0.4, 260); tone(62, 2, { to: 48, vol: 0.3, type: "sawtooth" }); [392, 523, 659, 784].forEach((f, i) => tone(f, 0.9, { at: 1 + i * 0.14, vol: 0.08 })); },
    slam: () => { noise(0.6, 0.8, 300); tone(90, 0.6, { to: 35, vol: 0.6, type: "sine" }); },
    coin: () => { tone(988, 0.07, { vol: 0.12, type: "square" }); tone(1319, 0.18, { at: 0.07, vol: 0.12, type: "square" }); },
    heart: () => [0, 0.26].forEach((at, i) => tone(i ? 52 : 60, 0.24, { at, to: 34, vol: i ? 0.5 : 0.7, type: "sine", rise: 0.01 })), toll: () => [98, 196.5, 233, 294, 392].forEach((f, i) => tone(f, 3.2 - i * 0.4, { vol: 0.2 / (1 + i * 0.7), type: "sine", rise: 0.006 })),
    shatter: () => { noise(0.5, 0.5, 4200, { type: "highpass" }); [2093, 1661, 1319, 988, 740].forEach((f, i) => tone(f, 0.4, { at: i * 0.06, vol: 0.1, type: "triangle" })); tone(80, 0.9, { to: 34, vol: 0.5, type: "sine" }); }, splash: () => { noise(1.6, 0.6, 900); noise(0.9, 0.3, 3200); }, soulsUp: () => [392, 494, 587, 740, 880, 988, 1175].forEach((f, i) => tone(f, 1.3, { at: i * 0.2, vol: 0.09, type: "sine", rise: 0.2 })),
    waltz: () => [[0, 294], [0.42, 440], [0.84, 440], [1.26, 277], [1.68, 440], [2.1, 440], [2.52, 294], [2.94, 349], [3.36, 440], [3.78, 587]].forEach(([at, f], i) => tone(f, 0.9, { at, vol: i % 3 ? 0.06 : 0.11, type: "triangle", rise: 0.02 })),
    chime: () => [1568, 2093, 2637].forEach((f, i) => tone(f, 0.5, { at: i * 0.12, vol: 0.05, type: "sine" })), warn: () => tone(310, 0.22, { to: 520, vol: 0.09, type: "sawtooth" }),
    hurt: () => tone(220, 0.24, { to: 110, vol: 0.25, type: "sawtooth" }),
  };
  if (TH.sounds) Object.assign(sfx, TH.sounds({ tone, noise }));
  function toggle() { on = !on; if (master) master.gain.value = on ? 0.5 : 0; try { localStorage.setItem("fractura.sound", on ? "on" : "off"); } catch (e) { /* fine */ } return on; }
  Object.assign(FW, { audio: Object.assign({ start, toggle, isOn: () => on, mood: set, moodNow: () => mood, tap: () => ({ ctx, master }) }, sfx) });
})(window);
