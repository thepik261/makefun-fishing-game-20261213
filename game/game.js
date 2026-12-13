// Dermaga Senja — boot and main loop. Owns the day clock (an hour of
// pier time passes in about twenty seconds), ambient life, particles,
// and the draw order: sky, sea, pier, line and fish, HUD, panels.
'use strict';

DS.initAmbient = function () {
  const s = DS.s;
  for (let i = 0; i < 7; i++) {
    s.clouds.push({
      x: DS.rand(0, DS.W), y: DS.rand(46, 190), speed: DS.rand(4, 11),
      puffs: [[0, 0, DS.rand(38, 66)], [44, 6, DS.rand(28, 48)], [-46, 8, DS.rand(26, 44)], [8, -14, DS.rand(24, 40)]],
    });
  }
  for (let i = 0; i < 5; i++) {
    s.birds.push({ x: DS.rand(500, 1250), y: DS.rand(70, 170), speed: DS.rand(16, 30), seed: DS.rand(0, 9) });
  }
  const homes = [
    ['belanak', 470, 560], ['baronang', 560, 620], ['kembung', 700, 540],
    ['kakap', 790, 610], ['kerapu', 860, 650], ['tongkol', 1010, 560],
    ['tenggiri', 1120, 620], ['layur', 1180, 520],
  ];
  for (const [id, x, y] of homes) {
    const sp = DS.SPECIES.find(function (f) { return f.id === id; });
    s.ambient.push({
      species: sp, x: x, y: y, homeX: x, dir: Math.random() < 0.5 ? 1 : -1,
      speed: DS.rand(9, 22), size: DS.rand(52, 84), seed: DS.rand(0, 9),
    });
  }
};

DS.update = function (dt) {
  const s = DS.s;
  s.t += dt;
  s.phaseT += dt;
  if (!s.panel) s.clock = (s.clock + dt * 3.0) % 1440;   // 1 game-hour ≈ 20 s
  if (s.toast) s.toast.t += dt;

  DS.updateCast(dt);
  if (s.phase === 'fight') DS.updateFight(dt);
  if (s.phase === 'lost' && s.phaseT > 1.9) {
    s.phase = 'ready';
    s.phaseT = 0;
    s.message = 'Lempar lagi — perhatikan sentuhan kecil sebelum gigitan besar';
  }

  for (const cl of s.clouds) {
    cl.x += cl.speed * dt;
    if (cl.x > DS.W + 140) cl.x = -140;
  }
  for (const b of s.birds) {
    b.x -= b.speed * dt;
    b.y += Math.sin(s.t * 2 + b.seed) * 6 * dt;
    if (b.x < -40) { b.x = DS.W + 40; b.y = DS.rand(70, 170); }
  }
  for (const a of s.ambient) {
    a.x += a.dir * a.speed * dt;
    if (Math.abs(a.x - a.homeX) > 130) a.dir *= -1;
    a.y += Math.sin(s.t * 1.6 + a.seed) * 7 * dt;
  }
  s.particles = s.particles.filter(function (p) {
    p.t += dt;
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    return p.t < p.life;
  });
  s.ripples = s.ripples.filter(function (r) {
    r.t += dt;
    r.r += 46 * dt;
    return r.t < 0.95;
  });
};

DS.draw = function () {
  const c = DS.ctx, s = DS.s;
  s.buttons = [];
  DS.drawSky();
  DS.drawSea();
  DS.drawPier();
  DS.drawBobberAndFish();
  for (const p of s.particles) {
    c.globalAlpha = DS.clamp(1 - p.t / p.life, 0, 1);
    c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  DS.drawHud();
  DS.drawPowerMeter();
  DS.drawFightMeters();
  DS.drawCatchCard();
  DS.drawShopPanel();
  DS.drawLogPanel();
};

DS.boot = function () {
  const canvas = document.getElementById('sea');
  DS.ctx = canvas.getContext('2d');
  DS.initAmbient();
  DS.initInput(canvas);
  let last = performance.now();
  const frame = function (now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    DS.update(dt);
    DS.draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
};

// Hooks for screenshot staging and automated play-tests. They drive the
// real state machine (a forced catch goes through the same landFish
// path as a played one), so screenshots are honest renders.
window.__game = {
  state: function () { return DS.s; },
  setClock: function (hours) { DS.s.clock = hours * 60; },
  seedDay: function () {
    const plan = [
      ['belanak', 0.42], ['baronang', 0.68], ['kembung', 0.31],
      ['kakap', 2.35], ['tongkol', 1.64], ['kerapu', 1.92],
    ];
    for (const [id, kg] of plan) {
      const sp = DS.SPECIES.find(function (f) { return f.id === id; });
      const value = Math.round(kg * sp.priceKg / 500) * 500;
      DS.s.catches.push({
        name: sp.name, kg: kg, value: value, species: sp,
        clock: DS.clockText(DS.s.clock - DS.rand(20, 150)),
        zone: DS.pick(sp.zones).toUpperCase().replace('DANGKAL', 'DANGKAL'),
      });
      DS.s.dayTotal += value;
      DS.s.coins += value;
      if (kg > DS.s.bestKg) DS.s.bestKg = kg;
    }
    DS.s.catches.forEach(function (r) {
      r.zone = { dangkal: 'DANGKAL', karang: 'KARANG', dalam: 'LAUT DALAM' }[
        DS.SPECIES.find(function (f) { return f.name === r.name; }).zones[0]];
    });
  },
  forceFight: function (speciesId, kg, distance, strain, mood) {
    const sp = DS.SPECIES.find(function (f) { return f.id === speciesId; }) || DS.SPECIES[3];
    DS.s.hooked = { species: sp, kg: kg || 2.4, value: Math.round((kg || 2.4) * sp.priceKg / 500) * 500 };
    DS.s.spot = sp.zones[0] === 'dalam' ? 2 : (sp.zones[0] === 'karang' ? 1 : 0);
    DS.s.bobber = { x: 348 + (distance || 46) * 8.6, y: 430, landed: true, dip: 0 };
    DS.startFight();
    DS.s.fight.distance = distance || 46;
    DS.s.fight.strain = strain || 62;
    DS.s.fight.mood = mood || 'surge';
    DS.s.fight.moodT = 30;
    DS.s.fight.fishX = 348 + (distance || 46) * 8.6;
    DS.s.message = DS.fightMoodLabel();
  },
  forceCatch: function (speciesId, kg) {
    const sp = DS.SPECIES.find(function (f) { return f.id === speciesId; }) || DS.SPECIES[3];
    DS.s.hooked = { species: sp, kg: kg || 2.4, value: Math.round((kg || 2.4) * sp.priceKg / 500) * 500 };
    DS.s.spot = sp.zones[0] === 'dalam' ? 2 : (sp.zones[0] === 'karang' ? 1 : 0);
    DS.landFish();
  },
  openShop: function () { DS.s.panel = 'shop'; },
  openLog: function () { DS.s.panel = 'log'; },
  closePanels: function () { DS.s.panel = null; },
};

DS.boot();
