// Dermaga Senja — all sound is synthesised with WebAudio; no audio files.
// Gentle sea wash under everything, then cast whoosh, bobber plips,
// reel clicks that speed up with strain, splashes and a catch chime.
'use strict';

DS.audio = { ctx: null, master: null, seaGain: null, lastClick: 0 };

DS.audioInit = function () {
  const A = DS.audio;
  if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  A.ctx = new AC();
  A.master = A.ctx.createGain();
  A.master.gain.value = 0.5;
  A.master.connect(A.ctx.destination);
  DS.seaWash();
};

// Looping filtered noise, swelling slowly like waves on the pier posts.
DS.seaWash = function () {
  const A = DS.audio, ctx = A.ctx;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 520;
  A.seaGain = ctx.createGain(); A.seaGain.gain.value = 0.16;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain); lfoGain.connect(A.seaGain.gain);
  src.connect(filter); filter.connect(A.seaGain); A.seaGain.connect(A.master);
  src.start(); lfo.start();
};

DS.tone = function (freq0, freq1, dur, type, vol, when) {
  const A = DS.audio;
  if (!A.ctx) return;
  const t0 = A.ctx.currentTime + (when || 0);
  const osc = A.ctx.createOscillator();
  const gain = A.ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq0, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq1), t0 + dur);
  gain.gain.setValueAtTime(vol || 0.2, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain); gain.connect(A.master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
};

DS.noiseBurst = function (dur, freq, vol, q) {
  const A = DS.audio;
  if (!A.ctx) return;
  const ctx = A.ctx;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = q || 0.8;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(A.master);
  src.start();
};

DS.sndCast = function () { DS.noiseBurst(0.45, 900, 0.25, 1.6); };
DS.sndPlip = function (big) {
  DS.tone(big ? 520 : 760, 180, big ? 0.22 : 0.13, 'sine', big ? 0.4 : 0.22);
  DS.noiseBurst(0.12, 1800, big ? 0.3 : 0.14, 1);
};
DS.sndSplash = function (size) {
  DS.noiseBurst(0.35 + size * 0.2, 700, 0.3 + size * 0.25, 0.6);
  DS.tone(300, 90, 0.3, 'triangle', 0.18);
};
DS.sndSnap = function () { DS.noiseBurst(0.08, 3200, 0.5, 4); DS.tone(1400, 300, 0.18, 'square', 0.12); };
DS.sndCoin = function () { DS.tone(1320, 1320, 0.09, 'square', 0.1); DS.tone(1760, 1760, 0.16, 'square', 0.1, 0.08); };
DS.sndCatch = function () {
  [523, 659, 784, 1047].forEach(function (f, i) { DS.tone(f, f, 0.34, 'triangle', 0.24, i * 0.11); });
};
DS.sndReelClick = function (strain) {
  const A = DS.audio;
  if (!A.ctx) return;
  const now = A.ctx.currentTime;
  const gap = DS.lerp(0.11, 0.045, DS.clamp(strain / 100, 0, 1));
  if (now - A.lastClick < gap) return;
  A.lastClick = now;
  DS.tone(DS.lerp(900, 1500, strain / 100), 500, 0.03, 'square', 0.06);
};
