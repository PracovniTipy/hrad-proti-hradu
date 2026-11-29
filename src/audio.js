/* ==========================================================================
   Zvuk – syntetizované efekty + jednoduchá středověká hudba (Web Audio)
   Bez hlasatele, bez hlasů.
   ========================================================================== */
'use strict';

const Audio2 = (() => {
  let ctx = null, master, sfxBus, musBus, ducked = false;
  let musicTimer = null, step = 0;
  const lastPlay = {};

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
      musBus = ctx.createGain(); musBus.gain.value = 0.16; musBus.connect(master);
      return true;
    } catch (e) { return false; }
  }
  function unlock() { if (!ensure()) return; if (ctx.state === 'suspended') ctx.resume(); applySettings(); }
  function applySettings() {
    if (!ctx) return;
    sfxBus.gain.value = S.settings.sfx ? 0.55 : 0;
    musBus.gain.value = S.settings.music && !ducked ? 0.16 : 0;
    if (S.settings.music && !musicTimer) startMusic();
  }
  function duck(on) { ducked = on; if (ctx) { master.gain.value = on ? 0 : 0.9; } }

  function tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0, bus) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.3, filt = 1200, delay = 0, type = 'lowpass') {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = filt;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(sfxBus); src.start(t);
  }

  const FX = {
    click: () => tone(660, 0.06, 'triangle', 0.18),
    buy: () => { tone(420, 0.08, 'square', 0.12); tone(630, 0.1, 'triangle', 0.15, 0, 0.05); },
    merge: (tier = 1) => { const b = 330 * Math.pow(1.06, tier); tone(b, 0.12, 'triangle', 0.22); tone(b * 1.5, 0.14, 'triangle', 0.2, 0, 0.06); tone(b * 2, 0.22, 'sine', 0.18, 0, 0.12); },
    shoot: () => noise(0.05, 0.05, 2600, 0, 'highpass'),
    hit: () => noise(0.06, 0.08, 900),
    die: () => { tone(220, 0.18, 'sawtooth', 0.08, 0.4); noise(0.12, 0.08, 700); },
    coin: () => { tone(1320, 0.06, 'square', 0.06); tone(1760, 0.08, 'square', 0.05, 0, 0.05); },
    wall: () => { noise(0.14, 0.18, 300); tone(90, 0.15, 'sine', 0.2, 0.6); },
    rain: () => { for (let i = 0; i < 8; i++) noise(0.08, 0.06, 3000, i * 0.05, 'highpass'); },
    fire: () => { noise(0.5, 0.35, 500); tone(120, 0.45, 'sawtooth', 0.15, 0.4); },
    freeze: () => { for (let i = 0; i < 6; i++) tone(1400 + i * 220, 0.25, 'sine', 0.06, 1, i * 0.04); },
    shield: () => { tone(300, 0.6, 'sine', 0.15, 1.6); tone(450, 0.6, 'sine', 0.1, 1.6, 0.05); },
    boss: () => { tone(70, 0.9, 'sawtooth', 0.22, 0.7); noise(0.8, 0.2, 200); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.22, 0, i * 0.12)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.2, 0, i * 0.16)),
    chest: () => { noise(0.2, 0.15, 1500); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.25, 'sine', 0.15, 0, 0.15 + i * 0.07)); },
    rare: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.4, 'sine', 0.12, 0, i * 0.06)),
    wave: () => { tone(196, 0.35, 'sawtooth', 0.12); tone(294, 0.4, 'sawtooth', 0.1, 0, 0.12); },
    spin: () => tone(880, 0.03, 'square', 0.05),
    error: () => tone(160, 0.15, 'square', 0.12)
  };

  function play(name, arg) {
    if (!ctx || !S.settings.sfx) return;
    const now = performance.now();
    const gap = name === 'shoot' || name === 'hit' ? 45 : name === 'die' || name === 'coin' ? 35 : 0;
    if (gap && lastPlay[name] && now - lastPlay[name] < gap) return;
    lastPlay[name] = now;
    try { FX[name] && FX[name](arg); } catch (e) {}
  }

  /* hudba – loutnové arpeggio nad bordunem v dórské stupnici */
  const SCALE = [0, 2, 3, 5, 7, 9, 10, 12];
  const PROG = [[0, 4, 7], [5, 9, 12], [3, 7, 10], [4, 7, 11]];
  function startMusic() {
    if (!ctx || musicTimer) return;
    const base = 146.83; // D3
    musicTimer = setInterval(() => {
      if (!S.settings.music || ducked) return;
      const bar = Math.floor(step / 8) % PROG.length, chord = PROG[bar];
      const n = chord[step % 3] + (step % 8 >= 4 ? 12 : 0);
      tone(base * Math.pow(2, n / 12), 0.34, 'triangle', 0.25, 0, 0, musBus);
      if (step % 8 === 0) tone(base / 2 * Math.pow(2, chord[0] / 12), 1.6, 'sine', 0.3, 0, 0, musBus);
      if (step % 16 === 6) tone(base * 2 * Math.pow(2, SCALE[(step / 2 | 0) % SCALE.length] / 12), 0.5, 'sine', 0.12, 0, 0, musBus);
      step++;
    }, 230);
  }

  function vib(ms) { try { if (S.settings.vib && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  return { unlock, applySettings, play, duck, vib };
})();
