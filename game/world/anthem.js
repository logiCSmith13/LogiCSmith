/* FRACTURA — the home theme. An original piece, played live by the browser: nothing is downloaded and nothing needs a licence.
   24 bars in D minor: wonder (harp and bells), journey (a horn melody with drums), epic (everything), and a bright last chord that leads back round.
   Used by the castle map in the game (world/audio.js) and by the introduction page. */
(function (g) {
  "use strict";
  const BPM = 92, BAR = 16, S16 = 15 / BPM, hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const D = [38, 57, 62, 65, 69], Bb = [34, 58, 62, 65, 70], F = [41, 57, 60, 65, 69], C = [36, 55, 60, 64, 67], Gm = [31, 55, 58, 62, 67], A = [33, 57, 61, 64, 69], M = [38, 57, 62, 66, 69];
  const CHORDS = [D, Bb, F, C, Gm, Bb, F, A, D, Bb, F, C, Gm, D, Bb, C, D, C, Bb, F, Gm, D, Bb, M];
  // Tunes, one list per bar: [sixteenth, note, length].
  const BELLS = { 0: [[0, 86, 8], [8, 81, 8]], 1: [[4, 82, 4], [8, 89, 8]], 2: [[0, 84, 6], [6, 81, 10]], 3: [[4, 79, 4], [8, 84, 8]], 4: [[0, 82, 6], [6, 86, 10]], 5: [[4, 89, 4], [8, 86, 8]], 6: [[0, 84, 4], [4, 81, 4], [8, 77, 8]], 7: [[0, 76, 8], [8, 81, 8]], 16: [[0, 86, 2], [8, 93, 2]], 18: [[0, 86, 2], [8, 89, 2]], 20: [[0, 91, 2], [8, 86, 2]], 23: [[0, 86, 4], [4, 90, 4], [8, 93, 4], [12, 98, 4]] };
  const HORN = { 8: [[0, 62, 4], [4, 69, 6], [10, 67, 2], [12, 69, 4]], 9: [[0, 70, 6], [6, 69, 2], [8, 65, 8]], 10: [[0, 69, 4], [4, 72, 6], [10, 70, 2], [12, 69, 4]], 11: [[0, 67, 12], [12, 64, 4]], 12: [[0, 70, 4], [4, 74, 6], [10, 72, 2], [12, 70, 4]], 13: [[0, 69, 6], [6, 65, 2], [8, 62, 8]], 14: [[0, 65, 4], [4, 67, 4], [8, 69, 4], [12, 70, 4]], 15: [[0, 72, 6], [6, 67, 2], [8, 72, 8]],
    16: [[0, 74, 6], [6, 72, 2], [8, 69, 4], [12, 74, 4]], 17: [[0, 76, 6], [6, 74, 2], [8, 72, 8]], 18: [[0, 74, 6], [6, 72, 2], [8, 70, 4], [12, 77, 4]], 19: [[0, 72, 8], [8, 69, 8]], 20: [[0, 70, 4], [4, 74, 4], [8, 79, 6], [14, 77, 2]], 21: [[0, 77, 6], [6, 76, 2], [8, 74, 8]], 22: [[0, 74, 4], [4, 72, 4], [8, 76, 8]], 23: [[0, 74, 16]] };
  const DRUM = ["", "K.....k.K...k.k.", "K..kh.k.K.k.S.kk"];
  function create(ctx, out) {
    const G = (v, to) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to); return n; }, F1 = (type, f, to, q) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q || 0.5; n.connect(to); return n; };
    const top = G(1, out), hall = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 2.8), ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); } hall.buffer = ir; hall.connect(G(0.5, top));      // a great stone hall
    const send = (dry, wet) => { const n = G(1, top); n.gain.value = dry; const w = G(wet, hall), into = G(1, n); into.connect(w); return into; }, strings = F1("lowpass", 1300, send(0.7, 0.5)), horn = F1("lowpass", 1500, send(0.8, 0.45), 0.8), harp = F1("lowpass", 3200, send(0.7, 0.7)), bell = send(0.5, 0.9), low = F1("lowpass", 420, send(1, 0.05)), drum = send(1, 0.25);
    const hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
    function tone(f, t, dur, type, vol, rise, to, o) { o = o || {}; const a = ctx.createOscillator(), v = ctx.createGain(), hold = o.hold ? t + dur * 0.75 : 0; a.type = type; a.detune.value = o.tune || 0; a.frequency.setValueAtTime(f, t); if (o.fall) a.frequency.exponentialRampToValueAtTime(o.fall, t + dur); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + rise); if (hold > t + rise) v.gain.setValueAtTime(vol, hold); v.gain.exponentialRampToValueAtTime(0.0001, t + dur); a.connect(v); v.connect(to); a.start(t); a.stop(t + dur + 0.03); }
    function noise(t, dur, vol, type, f, swell) { const s = ctx.createBufferSource(), k = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = hiss; s.loop = true; k.type = type; k.frequency.value = f; v.gain.setValueAtTime(swell ? 0.0001 : vol, t); if (swell) v.gain.exponentialRampToValueAtTime(vol, t + dur * 0.9); v.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(k); k.connect(v); v.connect(drum); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.03); }
    return { bpm: BPM, length: CHORDS.length * BAR, out: top, beat(i, t) {
      const bar = Math.floor(i / BAR) % CHORDS.length, b = i % BAR, ch = bar === 22 && b >= 8 ? C : CHORDS[bar], part = bar < 8 ? 0 : bar < 16 ? 1 : 2, first = b === 0 || (bar === 22 && b === 8), L = S16 * (bar === 22 ? 8 : 16);
      if (first) {
        [1, 2, 3, 4].forEach((k) => [-7, 6].forEach((c) => tone(hz(ch[k]), t, L * 1.12, "sawtooth", [0.022, 0.026, 0.034][part], L * (part ? 0.12 : 0.35), strings, { tune: c, hold: 1 }))); if (part === 2) tone(hz(ch[4] + 12), t, L * 1.1, "sawtooth", 0.020, L * 0.2, strings, { tune: 4, hold: 1 });
        tone(hz(ch[0] < 34 ? ch[0] + 12 : ch[0]), t, L, "triangle", part ? 0.30 : 0.20, 0.03, low, { hold: 1 }); if (part) tone(hz(ch[0] + 12), t, L, "sawtooth", 0.10, 0.04, low, { hold: 1 });
      }
      const run = [0, 1, 2, 3, 4, 3, 2, 1]; if (part === 2 || b % 2 === 0) { const k = run[(part === 2 ? b : b / 2) % 8], n = k ? ch[k] : ch[0] + (ch[0] < 36 ? 24 : 12); tone(hz(n + (part === 2 ? 12 : 0)), t, 0.9, "triangle", [0.17, 0.11, 0.075][part] * (b % 8 ? 0.8 : 1), 0.006, harp); }
      (BELLS[bar] || []).forEach(([at, n, l]) => { if (at === b) { tone(hz(n), t, 1.2 + l * S16, "sine", part ? 0.085 : 0.12, 0.004, bell); tone(hz(n) * 2.76, t, 0.5, "sine", 0.018, 0.003, bell); } });
      (HORN[bar] || []).forEach(([at, n, l]) => { if (at !== b) return; const d = l * S16 * 1.02; [[-5, 0.075], [5, 0.075]].forEach(([c, v]) => tone(hz(n), t, d, "sawtooth", v * (part === 2 ? 1.1 : 1), Math.min(0.07, d * 0.3), horn, { tune: c, hold: 1 })); tone(hz(n), t, d, "triangle", 0.11, 0.05, horn, { hold: 1 }); if (part === 2) tone(hz(n - 12), t, d, "sawtooth", 0.075, 0.05, horn, { hold: 1 }); });
      const x = DRUM[part][b]; if (x === "K" || x === "k") { const v = x === "K" ? 0.55 : 0.30; tone(98, t, 0.42, "sine", v, 0.004, drum, { fall: 42 }); noise(t, 0.07, v * 0.3, "lowpass", 700); } if (x === "S") { noise(t, 0.2, 0.16, "bandpass", 1500); tone(170, t, 0.16, "triangle", 0.16, 0.004, drum, { fall: 90 }); }
      if (b === 0 && (bar === 8 || bar === 16)) noise(t, 2.6, 0.10, "highpass", 4200); if (b === 0 && (bar === 7 || bar === 15)) noise(t, L, 0.055, "bandpass", 2600, true); if (bar === 7 && b >= 8) tone(82, t, 0.3, "sine", 0.06 + (b - 8) * 0.03, 0.005, drum, { fall: 60 });
    } };
  }
  // On its own, for a page that has no game round it. on(false) fades it out, on(true) picks it up again.
  function player() {
    let ctx = null, a, vol, i = 0, next = 0, playing = false, timer = 0; const tick = () => { if (ctx.state !== "running") return; if (next < ctx.currentTime) next = ctx.currentTime + 0.08; while (next < ctx.currentTime + 0.3) { if (!document.hidden) a.beat(i, next); i = (i + 1) % a.length; next += S16; } };
    return { on(want) { if (want && !ctx) { const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return false; ctx = new AC(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.connect(ctx.destination); vol = ctx.createGain(); vol.gain.value = 0; vol.connect(lim); a = create(ctx, vol); }
      if (!ctx) return false; playing = want; clearInterval(timer); if (want) { ctx.resume(); timer = setInterval(tick, 90); vol.gain.setTargetAtTime(0.42, ctx.currentTime, 0.5); } else { vol.gain.setTargetAtTime(0, ctx.currentTime, 0.15); timer = setInterval(() => { clearInterval(timer); if (!playing) ctx.suspend(); }, 900); } return playing; }, isOn: () => playing };
  }
  g.FracturaAnthem = { create, player, BPM, bars: CHORDS.length };
})(typeof window !== "undefined" ? window : globalThis);
