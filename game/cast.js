// Dermaga Senja — casting and the wait: charge the power meter, loose
// the bobber into a depth zone, then read the nibbles. Strike on the
// real bite (the big dip and splash), not on the teasing nibbles.
'use strict';

DS.rodTip = function () {
  const s = DS.s;
  let bend = 0;
  if (s.phase === 'charging') bend = s.power * 0.16;
  if (s.phase === 'fight' && s.fight) bend = s.fight.strain * 0.34;
  const baseX = DS.anglerX + 26, baseY = DS.deckY - 96;
  const ang = -0.72 - bend * 0.006;
  const len = 168;
  return {
    baseX: baseX, baseY: baseY,
    x: baseX + Math.cos(ang) * len,
    y: baseY + Math.sin(ang) * len + bend * 0.55,
    bend: bend,
  };
};

DS.startCharge = function () {
  const s = DS.s;
  if (s.phase !== 'ready' || s.panel) return;
  s.phase = 'charging';
  s.phaseT = 0;
  s.power = 0;
  s.powerDir = 1;
  s.message = 'Lepas untuk melempar — jarum hijau = zona target';
};

DS.releaseCast = function () {
  const s = DS.s;
  if (s.phase !== 'charging') return;
  const rod = DS.gearStat('rod');
  const tip = DS.rodTip();
  const reach = (0.22 + (s.power / 100) * 0.78) * rod.cast;
  const landX = DS.clamp(352 + reach * 880, 380, 1238);
  const angleRad = s.aimAngle * Math.PI / 180;
  const flight = 0.85 + s.power / 160;
  s.bobber = {
    x: tip.x, y: tip.y, landed: false, dip: 0,
    vx: (landX - tip.x) / flight,
    vy: -Math.tan(angleRad) * 260 - s.power * 1.1,
    landX: landX,
  };
  s.phase = 'flying';
  s.phaseT = 0;
  s.castCount += 1;
  s.message = '';
  DS.sndCast();
};

DS.landBobber = function () {
  const s = DS.s;
  const b = s.bobber;
  b.landed = true;
  b.y = DS.horizonY + 26 + (b.x - 372) * 0.16;   // nearer water sits lower
  const zone = DS.zoneAtX(b.x);
  s.spot = DS.zones.indexOf(zone);
  DS.splash(b.x, b.y, 14);
  DS.sndPlip(false);
  s.phase = 'waiting';
  s.phaseT = 0;
  DS.scheduleBite(zone);
  s.message = 'Pelampung di zona ' + zone.label + ' — tunggu gigitan…';
};

// Time until the fish commits: lure quality and feeding time matter.
DS.scheduleBite = function (zone) {
  const s = DS.s;
  const lure = DS.gearStat('lure');
  const phase = DS.phaseOfDay(s.clock);
  const feeding = (phase === 'senja' || phase === 'fajar') ? 0.72 : 1.0;
  s.biteTimer = DS.rand(2.6, 6.4) * feeding / lure.bite;
  s.nibblesLeft = Math.random() < 0.75 ? Math.floor(DS.rand(1, 3.99)) : 0;
  s.hooked = DS.rollCatch(DS.rollSpecies(zone.id, s.clock, s.gear.lure));
};

DS.updateCast = function (dt) {
  const s = DS.s;
  if (s.phase === 'charging') {
    s.power += s.powerDir * dt * 95;
    if (s.power >= 100) { s.power = 100; s.powerDir = -1; }
    if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
  } else if (s.phase === 'flying' && s.bobber) {
    const b = s.bobber;
    b.vy += 640 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const waterY = DS.horizonY + 26 + (b.landX - 372) * 0.16;
    if (b.y >= waterY && b.vy > 0) { b.x = b.landX; DS.landBobber(); }
  } else if (s.phase === 'waiting' || s.phase === 'nibble' || s.phase === 'bite') {
    const b = s.bobber;
    if (b) b.dip = Math.max(0, b.dip - dt * 26);
    s.biteTimer -= dt;
    if (s.phase === 'bite' && s.biteTimer <= 0) {
      // The window closed: the fish spat the hook and is gone.
      s.phase = 'lost'; s.phaseT = 0;
      s.message = 'Terlambat! Ikan melepas kail…';
      DS.splash(b.x, b.y, 10);
      s.bobber = null; s.hooked = null;
      return;
    }
    if (s.biteTimer > 0) return;
    if (s.nibblesLeft > 0) {
      s.nibblesLeft -= 1;
      s.phase = 'nibble';
      if (b) { b.dip = 7; DS.splash(b.x, b.y, 3); }
      DS.sndPlip(false);
      s.message = 'Ada sentuhan kecil… jangan ditarik dulu';
      s.biteTimer = DS.rand(0.55, 1.25);
      if (s.nibblesLeft === 0) s.biteTimer = DS.rand(0.7, 1.4);
    } else if (s.phase !== 'bite') {
      s.phase = 'bite';
      s.biteTimer = 0.95;                       // the strike window
      if (b) { b.dip = 17; DS.splash(b.x, b.y, 22); }
      DS.sndPlip(true);
      s.message = 'TARIK SEKARANG! (SPASI / klik)';
    }
  }
};

// The strike: only a real bite hooks the fish. Striking at a nibble
// (or at nothing) scares it off and the cast is wasted.
DS.strike = function () {
  const s = DS.s;
  if (s.phase === 'bite' && s.hooked) {
    DS.startFight();
  } else if (s.phase === 'waiting' || s.phase === 'nibble') {
    const b = s.bobber;
    const wasNibble = s.phase === 'nibble';
    if (b) DS.splash(b.x, b.y, 8);
    s.phase = 'lost'; s.phaseT = 0;
    s.message = wasNibble ? 'Terlalu cepat — itu baru sentuhan!' : 'Belum ada gigitan, umpan terangkat kosong';
    s.bobber = null; s.hooked = null;
    DS.sndSplash(0.2);
  }
};

DS.reelInEmpty = function () {
  const s = DS.s;
  if (s.phase === 'waiting' || s.phase === 'nibble' || s.phase === 'bite') {
    s.phase = 'ready'; s.phaseT = 0;
    s.bobber = null; s.hooked = null;
    s.message = 'Umpan digulung kembali. Lempar lagi!';
  }
};
