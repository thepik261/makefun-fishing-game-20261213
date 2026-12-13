// Dermaga Senja — shared state, layout constants and small helpers.
// Every other file hangs its functions on the DS object created here.
'use strict';

const DS = {
  W: 1280,
  H: 720,
  horizonY: 302,          // where sky meets sea
  deckY: 452,             // pier deck height
  anglerX: 252,           // where the fisherman stands
  zones: [
    { id: 'dangkal', label: 'DANGKAL', sub: '0–4 m', x0: 372, x1: 618, depth: 4 },
    { id: 'karang', label: 'KARANG', sub: '5–14 m', x0: 618, x1: 922, depth: 14 },
    { id: 'dalam', label: 'LAUT DALAM', sub: '15–40 m', x0: 922, x1: 1246, depth: 40 },
  ],
};

DS.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
DS.lerp = function (a, b, t) { return a + (b - a) * t; };
DS.rand = function (lo, hi) { return lo + Math.random() * (hi - lo); };
DS.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
DS.rupiah = function (n) {
  return 'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};
DS.zoneAtX = function (x) {
  for (const z of DS.zones) if (x >= z.x0 && x < z.x1) return z;
  return x < DS.zones[0].x0 ? DS.zones[0] : DS.zones[DS.zones.length - 1];
};

// The whole game lives in DS.s so render/input/fight all read one truth.
DS.newState = function () {
  return {
    t: 0,                       // seconds since boot, drives animation
    clock: 17 * 60 + 12,        // minutes of day; we open at golden hour
    phase: 'ready',             // ready|charging|flying|waiting|nibble|bite|fight|caught|lost
    phaseT: 0,
    aimAngle: 42,               // degrees, mouse or arrow keys
    power: 0,                   // 0..100 while charging a cast
    powerDir: 1,
    spot: 1,                    // highlighted target zone index
    bobber: null,               // {x,y,vx,vy,landed,dip}
    biteTimer: 0,               // seconds until the next nibble/bite event
    nibblesLeft: 0,
    hooked: null,               // {species, kg, value} once a fish takes the bait
    fight: null,                // {distance, strain, mood, moodT, slackT, fishX, fishY, surgeWarn}
    catches: [],                // log rows {name, kg, value, clock, zone}
    coins: 65000,
    dayTotal: 0,
    bestKg: 0,
    gear: { rod: 0, line: 0, lure: 0 },
    panel: null,                // null | 'shop' | 'log'
    card: null,                 // landed-catch card data
    toast: null,                // {text, t, color}
    particles: [],
    ripples: [],
    ambient: [],                // decorative fish shadows
    clouds: [],
    birds: [],
    buttons: [],                // rebuilt by render each frame for mouse hits
    reeling: false,
    castCount: 0,
    message: 'Tahan SPASI / klik untuk mengisi tenaga lemparan',
  };
};

DS.s = DS.newState();

// Time-of-day helpers: the clock decides which fish feed and how the sky looks.
DS.phaseOfDay = function (clock) {
  const h = clock / 60;
  if (h >= 5 && h < 8) return 'fajar';
  if (h >= 8 && h < 16) return 'siang';
  if (h >= 16 && h < 19.25) return 'senja';
  return 'malam';
};
DS.phaseLabel = function (clock) {
  return { fajar: 'FAJAR', siang: 'SIANG', senja: 'SENJA', malam: 'MALAM' }[DS.phaseOfDay(clock)];
};
DS.clockText = function (clock) {
  const h = Math.floor(clock / 60) % 24;
  const m = Math.floor(clock % 60);
  return String(h).padStart(2, '0') + '.' + String(m).padStart(2, '0');
};

DS.toast = function (text, color) {
  DS.s.toast = { text: text, t: 0, color: color || '#ffe9b8' };
};

DS.splash = function (x, y, n, color) {
  for (let i = 0; i < n; i++) {
    DS.s.particles.push({
      x: x + DS.rand(-6, 6), y: y,
      vx: DS.rand(-70, 70), vy: DS.rand(-190, -40),
      g: 520, life: DS.rand(0.35, 0.8), t: 0,
      r: DS.rand(1.5, 3.6), color: color || 'rgba(235,248,255,0.9)',
    });
  }
  DS.s.ripples.push({ x: x, y: y + 3, r: 4, t: 0 });
};
