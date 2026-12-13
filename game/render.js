// Dermaga Senja — everything the player sees: sky that carries the hour,
// layered water, the pier and angler, fish drawn as their species, and a
// HUD that stays in the sky and on the pier, out of the water.
'use strict';

DS.ctx = null;

DS.roundRect = function (x, y, w, h, r) {
  const c = DS.ctx;
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};

DS.text = function (str, x, y, size, color, align, weight) {
  const c = DS.ctx;
  c.font = (weight || 700) + ' ' + size + 'px "Segoe UI", system-ui, sans-serif';
  c.textAlign = align || 'left';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(str, x, y);
};

DS.mixColor = function (a, b, t) {
  const pa = [1, 3, 5].map(function (i) { return parseInt(a.substr(i, 2), 16); });
  const pb = [1, 3, 5].map(function (i) { return parseInt(b.substr(i, 2), 16); });
  const m = pa.map(function (v, i) { return Math.round(DS.lerp(v, pb[i], t)); });
  return 'rgb(' + m[0] + ',' + m[1] + ',' + m[2] + ')';
};

// Sky keyframes through the day: [hour, zenith, mid, horizon, seaTop, seaDeep]
DS.SKY = [
  [0, '#0a1226', '#16244a', '#2b3a63', '#12283f', '#081826'],
  [4.8, '#0d1730', '#1d2f57', '#3c4a74', '#16304a', '#0a1f30'],
  [6.4, '#7fb2d9', '#f2c48d', '#ffd9a0', '#3d7ea6', '#1d4a66'],
  [9, '#4f9fd8', '#9fd0ee', '#dff2fb', '#2f86b8', '#155a82'],
  [15.5, '#4a97cf', '#a8d2ec', '#fdeecb', '#2c7fae', '#17597e'],
  [17.6, '#3d4a8f', '#c96f4a', '#ffb347', '#2e6b8f', '#143d59'],
  [18.8, '#232a5e', '#8a4a63', '#f28c5a', '#1d4a6b', '#0e2c44'],
  [20, '#0a1226', '#16244a', '#2b3a63', '#12283f', '#081826'],
  [24, '#0a1226', '#16244a', '#2b3a63', '#12283f', '#081826'],
];

DS.skyAt = function (clock) {
  const h = (clock / 60) % 24;
  const K = DS.SKY;
  for (let i = 0; i < K.length - 1; i++) {
    if (h >= K[i][0] && h <= K[i + 1][0]) {
      const t = (h - K[i][0]) / (K[i + 1][0] - K[i][0]);
      return [1, 2, 3, 4, 5].map(function (j) { return DS.mixColor(K[i][j], K[i + 1][j], t); });
    }
  }
  return K[0].slice(1);
};

DS.drawSky = function () {
  const c = DS.ctx, s = DS.s;
  const sky = DS.skyAt(s.clock);
  const g = c.createLinearGradient(0, 0, 0, DS.horizonY + 30);
  g.addColorStop(0, sky[0]); g.addColorStop(0.62, sky[1]); g.addColorStop(1, sky[2]);
  c.fillStyle = g;
  c.fillRect(0, 0, DS.W, DS.horizonY + 2);

  const h = (s.clock / 60) % 24;
  const night = DS.phaseOfDay(s.clock) === 'malam';
  if (night) {
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % DS.W, y = (i * 97.7) % 240;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(s.t * 1.4 + i));
      c.globalAlpha = tw * 0.9;
      c.fillRect(x, y, 2, 2);
    }
    c.globalAlpha = 1;
    // Moon with a soft halo.
    const mx = 1050, my = 92;
    const halo = c.createRadialGradient(mx, my, 8, mx, my, 90);
    halo.addColorStop(0, 'rgba(240,246,255,0.5)'); halo.addColorStop(1, 'rgba(240,246,255,0)');
    c.fillStyle = halo; c.fillRect(mx - 90, my - 90, 180, 180);
    c.fillStyle = '#f4f7e8';
    c.beginPath(); c.arc(mx, my, 27, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(190,200,190,0.55)';
    c.beginPath(); c.arc(mx - 9, my - 6, 6, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(mx + 10, my + 9, 4.5, 0, Math.PI * 2); c.fill();
  } else {
    // Sun rides an arc; near the horizon at fajar and senja it swells orange.
    const dayT = DS.clamp((h - 5.6) / 13.4, 0, 1);
    const sx = DS.lerp(150, 1130, dayT);
    const sy = DS.horizonY - 18 - Math.sin(dayT * Math.PI) * 215;
    const low = 1 - Math.sin(dayT * Math.PI);
    const halo = c.createRadialGradient(sx, sy, 10, sx, sy, 150);
    halo.addColorStop(0, 'rgba(255,' + Math.round(DS.lerp(240, 150, low)) + ',90,0.55)');
    halo.addColorStop(1, 'rgba(255,170,80,0)');
    c.fillStyle = halo; c.fillRect(sx - 150, sy - 150, 300, 300);
    c.fillStyle = low > 0.55 ? '#ff9d45' : '#fff3b0';
    c.beginPath(); c.arc(sx, sy, 30 + low * 13, 0, Math.PI * 2); c.fill();
    DS.sunPos = { x: sx, y: sy, low: low };
  }

  // Drifting clouds, tinted by the hour.
  for (const cl of s.clouds) {
    c.fillStyle = night ? 'rgba(30,42,74,0.85)' : 'rgba(255,246,235,0.75)';
    for (const puff of cl.puffs) {
      c.beginPath();
      c.ellipse(cl.x + puff[0], cl.y + puff[1], puff[2], puff[2] * 0.42, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  // Distant headland silhouettes.
  c.fillStyle = night ? 'rgba(10,18,36,0.9)' : 'rgba(70,90,120,0.55)';
  c.beginPath();
  c.moveTo(0, DS.horizonY);
  c.quadraticCurveTo(180, DS.horizonY - 64, 420, DS.horizonY - 22);
  c.quadraticCurveTo(640, DS.horizonY - 52, 900, DS.horizonY - 14);
  c.quadraticCurveTo(1120, DS.horizonY - 44, DS.W, DS.horizonY - 18);
  c.lineTo(DS.W, DS.horizonY);
  c.closePath(); c.fill();
  // Birds heading home at dusk.
  c.strokeStyle = 'rgba(30,34,54,0.8)';
  c.lineWidth = 2.4;
  for (const b of s.birds) {
    const flap = Math.sin(s.t * 9 + b.seed) * 5;
    c.beginPath();
    c.moveTo(b.x - 11, b.y + flap);
    c.quadraticCurveTo(b.x, b.y - 4, b.x + 2, b.y);
    c.quadraticCurveTo(b.x + 6, b.y - 4, b.x + 15, b.y + flap);
    c.stroke();
  }
};

DS.drawSea = function () {
  const c = DS.ctx, s = DS.s;
  const sky = DS.skyAt(s.clock);
  const g = c.createLinearGradient(0, DS.horizonY, 0, DS.H);
  g.addColorStop(0, sky[3]); g.addColorStop(1, sky[4]);
  c.fillStyle = g;
  c.fillRect(0, DS.horizonY, DS.W, DS.H - DS.horizonY);

  // Sun glitter path on the water.
  if (DS.phaseOfDay(s.clock) !== 'malam' && DS.sunPos) {
    const sx = DS.sunPos.x;
    for (let i = 0; i < 46; i++) {
      const y = DS.horizonY + 8 + i * 8.6;
      const spread = 26 + i * 3.4;
      const x = sx + Math.sin(i * 12.9898 + Math.floor(s.t * 3)) * spread;
      c.fillStyle = 'rgba(255,' + Math.round(DS.lerp(230, 150, DS.sunPos.low)) + ',110,' + (0.34 - i * 0.005) + ')';
      c.fillRect(x, y, 14 + i * 0.8, 2.6);
    }
  }
  if (DS.phaseOfDay(s.clock) === 'malam') {
    for (let i = 0; i < 34; i++) {
      const y = DS.horizonY + 8 + i * 10;
      const x = 1050 + Math.sin(i * 7.13 + Math.floor(s.t * 2.4)) * (20 + i * 2.6);
      c.fillStyle = 'rgba(220,235,255,' + (0.3 - i * 0.006) + ')';
      c.fillRect(x, y, 12 + i * 0.7, 2.4);
    }
  }

  // Zone bands under the surface, so spots read at a glance.
  const zoneTint = ['rgba(120,220,200,0.10)', 'rgba(255,190,110,0.10)', 'rgba(90,120,255,0.13)'];
  DS.zones.forEach(function (z, i) {
    c.fillStyle = zoneTint[i];
    c.fillRect(z.x0, DS.horizonY + 24, z.x1 - z.x0, DS.H - DS.horizonY - 24);
    if (s.spot === i && (s.phase === 'ready' || s.phase === 'charging')) {
      c.strokeStyle = 'rgba(255,233,160,0.75)';
      c.lineWidth = 2.5;
      c.setLineDash([9, 7]);
      c.strokeRect(z.x0 + 4, DS.horizonY + 28, z.x1 - z.x0 - 8, DS.H - DS.horizonY - 76);
      c.setLineDash([]);
    }
    DS.text(z.label, (z.x0 + z.x1) / 2, DS.horizonY + 44, 19, 'rgba(255,255,255,0.88)', 'center', 800);
    DS.text(z.sub, (z.x0 + z.x1) / 2, DS.horizonY + 66, 14, 'rgba(255,255,255,0.66)', 'center', 600);
    s.buttons.push({ x: z.x0, y: DS.horizonY + 24, w: z.x1 - z.x0, h: 52, action: 'spot:' + i });
  });

  // Reef coral and rocks in the middle zone, seaweed in the shallows.
  DS.drawReef();
  // Ambient fish shadows cruising their zones.
  for (const a of s.ambient) {
    c.save();
    c.globalAlpha = 0.34;
    DS.drawFish(a.x, a.y, a.size, a.species, a.dir < 0, Math.sin(s.t * 6 + a.seed) * 0.4, true);
    c.restore();
  }
  // Rolling wave lines.
  for (let row = 0; row < 7; row++) {
    const y = DS.horizonY + 16 + row * 52;
    c.strokeStyle = 'rgba(255,255,255,' + (0.20 - row * 0.016) + ')';
    c.lineWidth = 2.2;
    c.beginPath();
    for (let x = 330; x <= DS.W; x += 26) {
      const yy = y + Math.sin(x * 0.02 + s.t * (1.1 + row * 0.13) + row * 2) * 3.4;
      if (x === 330) c.moveTo(x, yy); else c.lineTo(x, yy);
    }
    c.stroke();
  }
  // Ripples where things broke the surface.
  for (const r of s.ripples) {
    c.strokeStyle = 'rgba(255,255,255,' + Math.max(0, 0.65 - r.t * 0.7) + ')';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    c.stroke();
  }
};

DS.drawReef = function () {
  const c = DS.ctx, s = DS.s;
  // Seaweed swaying in the shallows.
  c.strokeStyle = 'rgba(46,140,96,0.75)';
  c.lineWidth = 5;
  c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = 400 + i * 26;
    const sway = Math.sin(s.t * 1.3 + i * 1.7) * 12;
    c.beginPath();
    c.moveTo(x, DS.H - 8);
    c.quadraticCurveTo(x + sway * 0.4, DS.H - 70, x + sway, DS.H - 118 - (i % 3) * 22);
    c.stroke();
  }
  // Coral heads and rocks on the karang.
  const corals = [[668, 668, '#e8836b'], [742, 686, '#e86a92'], [828, 660, '#f2a65a'], [892, 690, '#c96f9e']];
  for (const [x, y, col] of corals) {
    c.fillStyle = 'rgba(70,66,84,0.85)';
    c.beginPath(); c.ellipse(x, y + 16, 52, 20, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = col;
    c.lineWidth = 6;
    for (let b = -2; b <= 2; b++) {
      c.beginPath();
      c.moveTo(x + b * 12, y + 12);
      c.quadraticCurveTo(x + b * 18, y - 18, x + b * 24, y - 34 - Math.abs(b) * -6);
      c.stroke();
      c.fillStyle = col;
      c.beginPath(); c.arc(x + b * 24, y - 36 + Math.abs(b) * 6, 5, 0, Math.PI * 2); c.fill();
    }
  }
  // The deep drop-off: a dark ledge.
  c.fillStyle = 'rgba(6,20,38,0.5)';
  c.beginPath();
  c.moveTo(922, DS.H);
  c.lineTo(980, DS.H - 120);
  c.lineTo(DS.W, DS.H - 170);
  c.lineTo(DS.W, DS.H);
  c.closePath(); c.fill();
};

// One fish, drawn as its species: body proportions, tail, dorsal fin,
// pattern and colours all come from the species table.
DS.drawFish = function (x, y, size, sp, flip, wiggle, shadow) {
  const c = DS.ctx;
  const L = size * sp.len, Hh = size * sp.tall;
  c.save();
  c.translate(x, y);
  if (flip) c.scale(-1, 1);
  c.rotate((wiggle || 0) * 0.14);
  const tailSwing = Math.sin(DS.s.t * 10 + x * 0.05) * Hh * 0.26 * (1 + Math.abs(wiggle || 0));
  // Tail fin, forked.
  c.fillStyle = shadow ? 'rgba(10,30,48,0.9)' : sp.fin;
  c.beginPath();
  c.moveTo(-L * 0.4, 0);
  c.lineTo(-L * 0.64, -Hh * 0.72 + tailSwing);
  c.quadraticCurveTo(-L * 0.52, tailSwing * 0.5, -L * 0.64, Hh * 0.72 + tailSwing);
  c.closePath(); c.fill();
  // Body.
  const g = c.createLinearGradient(0, -Hh, 0, Hh);
  g.addColorStop(0, shadow ? 'rgba(12,34,54,0.95)' : sp.body);
  g.addColorStop(1, shadow ? 'rgba(16,44,68,0.95)' : sp.belly);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(L * 0.52, 0);
  c.quadraticCurveTo(L * 0.2, -Hh, -L * 0.3, -Hh * 0.52);
  c.quadraticCurveTo(-L * 0.5, 0, -L * 0.3, Hh * 0.52);
  c.quadraticCurveTo(L * 0.2, Hh, L * 0.52, 0);
  c.closePath(); c.fill();
  if (!shadow) {
    c.save();
    c.clip();
    if (sp.pattern === 'stripes') {
      c.fillStyle = 'rgba(20,40,60,0.30)';
      for (let i = 0; i < 5; i++) {
        c.save();
        c.translate(L * 0.3 - i * L * 0.17, 0);
        c.rotate(0.35);
        c.fillRect(-size * 0.035, -Hh, size * 0.07, Hh * 2);
        c.restore();
      }
    } else if (sp.pattern === 'spots') {
      c.fillStyle = 'rgba(40,26,16,0.4)';
      for (let i = 0; i < 14; i++) {
        const px = L * 0.38 - (i % 7) * L * 0.13;
        const py = ((i * 37) % 10) / 10 * Hh * 1.2 - Hh * 0.6;
        c.beginPath(); c.arc(px, py, size * 0.045, 0, Math.PI * 2); c.fill();
      }
    }
    // Gill curve and lateral shine.
    c.strokeStyle = 'rgba(20,40,60,0.35)';
    c.lineWidth = Math.max(1.6, size * 0.03);
    c.beginPath();
    c.arc(L * 0.3, 0, Hh * 0.72, -1.1, 1.1);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.28)';
    c.beginPath();
    c.ellipse(L * 0.05, -Hh * 0.42, L * 0.3, Hh * 0.2, -0.12, 0, Math.PI * 2);
    c.fill();
    c.restore();
    // Dorsal + pectoral fins.
    c.fillStyle = sp.fin;
    c.beginPath();
    c.moveTo(L * 0.1, -Hh * 0.8);
    c.quadraticCurveTo(-L * 0.08, -Hh * 1.28, -L * 0.32, -Hh * 0.58);
    c.quadraticCurveTo(-L * 0.08, -Hh * 0.7, L * 0.1, -Hh * 0.8);
    c.fill();
    c.beginPath();
    c.ellipse(L * 0.12, Hh * 0.34, L * 0.14, Hh * 0.3, 0.7, 0, Math.PI * 2);
    c.fill();
    // Eye and mouth.
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(L * 0.36, -Hh * 0.24, size * 0.052, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#14202e';
    c.beginPath(); c.arc(L * 0.375, -Hh * 0.24, size * 0.028, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(20,32,46,0.6)';
    c.lineWidth = Math.max(1.4, size * 0.025);
    c.beginPath(); c.arc(L * 0.47, Hh * 0.14, size * 0.06, 0.4, 2.4); c.stroke();
  }
  c.restore();
};

DS.drawPier = function () {
  const c = DS.ctx, s = DS.s;
  const night = DS.phaseOfDay(s.clock) === 'malam' || DS.phaseOfDay(s.clock) === 'senja';
  // Posts down into the water.
  c.fillStyle = '#4a3423';
  for (const px of [36, 150, 262, 344]) c.fillRect(px, DS.deckY, 17, DS.H - DS.deckY - 30);
  c.fillStyle = 'rgba(255,255,255,0.16)';
  for (const px of [36, 150, 262, 344]) c.fillRect(px, DS.deckY + 66, 17, 5);
  // Deck planks.
  for (let i = 0; i < 9; i++) {
    c.fillStyle = i % 2 ? '#7d5836' : '#8a623c';
    c.fillRect(0, DS.deckY + i * 0, 372, 15);
    break;
  }
  c.fillStyle = '#8a623c';
  c.fillRect(0, DS.deckY, 372, 15);
  c.strokeStyle = 'rgba(52,34,18,0.65)';
  c.lineWidth = 2;
  for (let x = 18; x < 372; x += 34) {
    c.beginPath(); c.moveTo(x, DS.deckY); c.lineTo(x - 5, DS.deckY + 15); c.stroke();
  }
  c.fillStyle = '#5f4128';
  c.fillRect(0, DS.deckY + 15, 372, 9);

  // Tackle stall with striped awning (the shop) at the pier's root.
  c.fillStyle = '#6b4a2e';
  c.fillRect(18, DS.deckY - 74, 118, 74);
  c.fillStyle = '#54381f';
  c.fillRect(26, DS.deckY - 58, 102, 8);
  c.fillRect(26, DS.deckY - 34, 102, 8);
  const goods = ['#e86a92', '#f2c14e', '#5fb8a6', '#7fb2d9', '#e8836b', '#b8d97a'];
  goods.forEach(function (col, i) {
    c.fillStyle = col;
    c.beginPath(); c.arc(40 + (i % 3) * 38, DS.deckY - 66 + Math.floor(i / 3) * 24, 8, 0, Math.PI * 2); c.fill();
  });
  for (let i = 0; i < 6; i++) {
    c.fillStyle = i % 2 ? '#f4ead8' : '#c9503f';
    c.beginPath();
    c.moveTo(8 + i * 24, DS.deckY - 74);
    c.lineTo(20 + i * 24, DS.deckY - 102);
    c.lineTo(44 + i * 24, DS.deckY - 102);
    c.lineTo(32 + i * 24, DS.deckY - 74);
    c.closePath(); c.fill();
  }
  DS.text('TOKO PANCING', 77, DS.deckY - 116, 16, '#ffe9b8', 'center', 800);

  // Hanging sign naming the place.
  c.fillStyle = '#54381f';
  c.fillRect(150, DS.deckY - 158, 8, 158);
  c.fillStyle = '#7d5836';
  DS.roundRect(104, DS.deckY - 200, 176, 44, 8); c.fill();
  c.strokeStyle = '#3f2a16'; c.lineWidth = 3; c.stroke();
  DS.text('DERMAGA SENJA', 192, DS.deckY - 177, 21, '#ffe9b8', 'center', 900);

  // Lantern on a post; it glows as the light fails.
  const lx = 330, ly = DS.deckY - 118;
  c.fillStyle = '#4a3423';
  c.fillRect(lx - 4, ly, 8, 118);
  if (night) {
    const halo = c.createRadialGradient(lx, ly - 14, 4, lx, ly - 14, 120);
    halo.addColorStop(0, 'rgba(255,196,92,0.55)');
    halo.addColorStop(1, 'rgba(255,196,92,0)');
    c.fillStyle = halo;
    c.fillRect(lx - 120, ly - 134, 240, 240);
  }
  c.fillStyle = night ? '#ffcf7a' : '#d8c9a8';
  DS.roundRect(lx - 11, ly - 30, 22, 30, 5); c.fill();
  c.strokeStyle = '#3f2a16'; c.lineWidth = 2.4; c.stroke();
  c.beginPath(); c.moveTo(lx - 14, ly - 30); c.lineTo(lx, ly - 44); c.lineTo(lx + 14, ly - 30); c.closePath();
  c.fillStyle = '#54381f'; c.fill();

  // Bucket that fills with the day's catch, crate and coiled rope.
  c.fillStyle = '#3f6e8c';
  c.beginPath();
  c.moveTo(168, DS.deckY - 34); c.lineTo(212, DS.deckY - 34);
  c.lineTo(204, DS.deckY); c.lineTo(176, DS.deckY);
  c.closePath(); c.fill();
  c.fillStyle = '#2c4f66';
  c.fillRect(166, DS.deckY - 39, 48, 7);
  if (s.catches.length > 0) {
    const tails = Math.min(4, s.catches.length);
    for (let i = 0; i < tails; i++) {
      const sp = s.catches[s.catches.length - 1 - i].species;
      DS.drawFish(182 + i * 9, DS.deckY - 42 - (i % 2) * 5, 34, sp, i % 2 === 0, 0.5);
    }
  }
  c.strokeStyle = '#c9a86a';
  c.lineWidth = 5;
  c.beginPath(); c.ellipse(306, DS.deckY - 6, 26, 8, 0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.ellipse(306, DS.deckY - 12, 19, 6, 0, 0, Math.PI * 2); c.stroke();

  DS.drawAngler();
};

DS.drawAngler = function () {
  const c = DS.ctx, s = DS.s;
  const x = DS.anglerX, feet = DS.deckY;
  const lean = s.phase === 'fight' ? -7 : (s.phase === 'charging' ? 5 : 0);
  const bob = Math.sin(s.t * 1.8) * 1.6;
  c.save();
  c.translate(x, feet + bob * 0.3);
  // Legs and boots.
  c.strokeStyle = '#2e3d55';
  c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -62); c.lineTo(-13, -4); c.stroke();
  c.beginPath(); c.moveTo(2, -62); c.lineTo(17, -4); c.stroke();
  c.fillStyle = '#22303f';
  c.fillRect(-24, -8, 22, 8); c.fillRect(8, -8, 24, 8);
  // Torso: batik-orange shirt, leaning into the fight.
  c.save();
  c.translate(0, -62);
  c.rotate(lean * Math.PI / 180);
  c.fillStyle = '#d96f32';
  DS.roundRect(-17, -58, 36, 62, 13); c.fill();
  c.fillStyle = 'rgba(255,220,150,0.5)';
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.arc(-8 + (i % 3) * 13, -44 + Math.floor(i / 3) * 26, 4, 0, Math.PI * 2);
    c.fill();
  }
  // Head with a wide caping hat.
  c.fillStyle = '#c98a5e';
  c.beginPath(); c.arc(4, -72, 15, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#e3c078';
  c.beginPath();
  c.moveTo(-30, -80); c.quadraticCurveTo(4, -108, 38, -80);
  c.quadraticCurveTo(4, -70, -30, -80);
  c.fill();
  c.strokeStyle = 'rgba(140,105,50,0.7)';
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(-30, -80); c.quadraticCurveTo(4, -70, 38, -80); c.stroke();
  // Arms reaching to the rod grip.
  c.strokeStyle = '#c98a5e';
  c.lineWidth = 10;
  c.beginPath(); c.moveTo(8, -46); c.lineTo(30, -30); c.stroke();
  c.beginPath(); c.moveTo(4, -34); c.lineTo(24, -18); c.stroke();
  c.restore();
  c.restore();

  // The rod itself, bending under strain; line runs to bobber or fish.
  const tip = DS.rodTip();
  const rodTier = s.gear.rod;
  c.strokeStyle = ['#8a623c', '#3c4654', '#274b63', '#7a2e4f'][rodTier];
  c.lineWidth = 5 - rodTier * 0.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(tip.baseX - 26, tip.baseY + 22);
  c.quadraticCurveTo(
    (tip.baseX + tip.x) / 2, (tip.baseY + tip.y) / 2 - tip.bend * 0.35,
    tip.x, tip.y);
  c.stroke();
  c.fillStyle = '#222';
  c.beginPath(); c.arc(tip.baseX + 4, tip.baseY + 12, 8, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#c9cfd6'; c.lineWidth = 2.4;
  c.beginPath(); c.arc(tip.baseX + 4, tip.baseY + 12, 5, 0, Math.PI * 2); c.stroke();

  let lineTo = null;
  if (s.bobber) lineTo = { x: s.bobber.x, y: s.bobber.y };
  else if (s.phase === 'fight' && s.fight) lineTo = { x: s.fight.fishX - 26, y: s.fight.fishY - 6 };
  else if (s.phase === 'ready' || s.phase === 'charging') {
    lineTo = { x: tip.x + 6, y: tip.y + 64 + Math.sin(s.t * 2.2) * 5 };
  }
  if (lineTo) {
    const strain = s.phase === 'fight' && s.fight ? s.fight.strain : 12;
    const sag = DS.clamp(46 - strain * 0.5, 2, 46);
    c.strokeStyle = strain > 78 ? 'rgba(255,120,90,0.95)' : 'rgba(245,250,255,0.9)';
    c.lineWidth = strain > 60 ? 2.6 : 1.8;
    c.beginPath();
    c.moveTo(tip.x, tip.y);
    c.quadraticCurveTo((tip.x + lineTo.x) / 2, (tip.y + lineTo.y) / 2 + sag, lineTo.x, lineTo.y);
    c.stroke();
    if (s.phase === 'ready' || s.phase === 'charging') {
      // Dangling lure.
      c.fillStyle = ['#b07a45', '#e86a92', '#7ae0c3', '#ffd94d'][s.gear.lure];
      c.beginPath(); c.ellipse(lineTo.x, lineTo.y + 7, 5, 9, 0.3, 0, Math.PI * 2); c.fill();
    }
  }
};

DS.drawBobberAndFish = function () {
  const c = DS.ctx, s = DS.s;
  if (s.bobber && s.bobber.landed) {
    const b = s.bobber;
    const dipY = b.y + b.dip + Math.sin(s.t * 2.6) * 2.2;
    // A shadow circling under the bobber as the bite nears.
    if (s.phase === 'nibble' || s.phase === 'bite') {
      c.save();
      c.globalAlpha = 0.5;
      const sp = s.hooked ? s.hooked.species : DS.SPECIES[4];
      DS.drawFish(b.x + Math.sin(s.t * 2.4) * 26, dipY + 40, 74, sp, Math.cos(s.t * 2.4) < 0, 0.7, true);
      c.restore();
    }
    c.fillStyle = '#e23b3b';
    c.beginPath(); c.arc(b.x, dipY - 4, 9, Math.PI, 0); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(b.x, dipY - 4, 9, 0, Math.PI); c.fill();
    c.fillStyle = '#ffd94d';
    c.fillRect(b.x - 1.8, dipY - 24, 3.6, 12);
    if (s.phase === 'bite') {
      const pulse = 1 + Math.sin(s.t * 18) * 0.16;
      c.strokeStyle = 'rgba(255,217,77,0.95)';
      c.lineWidth = 4;
      c.beginPath(); c.arc(b.x, dipY - 8, 26 * pulse, 0, Math.PI * 2); c.stroke();
      DS.text('!', b.x, dipY - 58, 54, '#ffd94d', 'center', 900);
    }
  } else if (s.bobber && !s.bobber.landed) {
    const b = s.bobber;
    c.fillStyle = '#e23b3b';
    c.beginPath(); c.arc(b.x, b.y, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(b.x, b.y + 3, 6, 0, Math.PI); c.fill();
  }
  if (s.phase === 'fight' && s.fight && s.hooked) {
    const f = s.fight;
    const sp = s.hooked.species;
    const size = 80 + Math.min(48, s.hooked.kg * 7);
    // Wake and foam around the fighting fish.
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath();
    c.ellipse(f.fishX, DS.horizonY + 28 + (f.fishX - 372) * 0.16, size * 0.55, 9, 0, 0, Math.PI * 2);
    c.fill();
    DS.drawFish(f.fishX, f.fishY, size, sp, true, f.thrash * 1.6 + 0.4);
    // Mood icon over the fish: the thing you read.
    const icon = f.mood === 'surge' ? '!!' : (f.mood === 'pull' ? '~' : 'z');
    const col = f.mood === 'surge' ? '#ff6b57' : (f.mood === 'pull' ? '#ffd27a' : '#9fe8b0');
    DS.text(icon, f.fishX, f.fishY - size * sp.tall - 30, 34, col, 'center', 900);
  }
};

DS.drawHud = function () {
  const c = DS.ctx, s = DS.s;
  // Top bar lives in the sky.
  c.fillStyle = 'rgba(10,20,38,0.72)';
  DS.roundRect(14, 12, DS.W - 28, 58, 14); c.fill();
  c.strokeStyle = 'rgba(255,233,184,0.35)'; c.lineWidth = 1.6; c.stroke();
  DS.text('DERMAGA SENJA', 34, 41, 25, '#ffe9b8', 'left', 900);
  DS.text(DS.clockText(s.clock) + ' · ' + DS.phaseLabel(s.clock), 300, 41, 23, '#ffffff', 'left', 800);
  DS.text('TANGKAPAN ' + s.catches.length, 540, 41, 23, '#b8ffc9', 'left', 800);
  DS.text('KOIN ' + DS.rupiah(s.coins), 790, 41, 23, '#ffd94d', 'left', 800);
  // Panel buttons.
  const tabs = [['shop', 'TOKO [B]'], ['log', 'CATATAN [L]']];
  tabs.forEach(function (tab, i) {
    const x = 1052 + i * 104;
    c.fillStyle = s.panel === tab[0] ? '#d96f32' : 'rgba(255,255,255,0.14)';
    DS.roundRect(x, 22, 96, 38, 10); c.fill();
    DS.text(tab[1], x + 48, 42, 16, '#ffffff', 'center', 800);
    s.buttons.push({ x: x, y: 22, w: 96, h: 38, action: 'panel:' + tab[0] });
  });

  // Day-worth ribbon under the bar, still in the sky.
  c.fillStyle = 'rgba(10,20,38,0.55)';
  DS.roundRect(14, 78, 430, 36, 10); c.fill();
  DS.text('Hasil hari ini: ' + DS.rupiah(s.dayTotal) +
    (s.bestKg ? '  ·  terberat ' + s.bestKg.toFixed(2).replace('.', ',') + ' kg' : ''),
    30, 97, 18, '#eaf4ff', 'left', 700);

  // Message banner above the waterline.
  if (s.message) {
    const urgent = s.phase === 'bite' || (s.phase === 'fight' && s.fight && s.fight.mood === 'surge');
    c.font = '800 25px "Segoe UI", system-ui, sans-serif';
    const w = c.measureText(s.message).width + 44;
    c.fillStyle = urgent ? 'rgba(160,40,26,0.88)' : 'rgba(10,20,38,0.72)';
    DS.roundRect((DS.W - w) / 2, 118, w, 44, 12); c.fill();
    DS.text(s.message, DS.W / 2, 141, 25, urgent ? '#ffe9b8' : '#ffffff', 'center', 800);
  }
  if (s.toast && s.toast.t < 2.6) {
    c.globalAlpha = DS.clamp(2.6 - s.toast.t, 0, 1);
    DS.text(s.toast.text, DS.W / 2, 188, 24, s.toast.color, 'center', 800);
    c.globalAlpha = 1;
  }

  // Bottom control hints on a slim strip.
  c.fillStyle = 'rgba(8,16,30,0.78)';
  c.fillRect(0, DS.H - 40, DS.W, 40);
  DS.text('SPASI / klik tahan: isi tenaga, lepas untuk lempar  ·  SPASI saat “!”: tarik  ·  tahan SPASI: reel, lepas saat ikan melonjak  ·  1/2/3: spot  ·  B: toko  ·  L: catatan',
    DS.W / 2, DS.H - 19, 17, '#d7e6f5', 'center', 600);
};

DS.drawPowerMeter = function () {
  const c = DS.ctx, s = DS.s;
  if (s.phase !== 'charging' && s.phase !== 'ready') return;
  const x = 396, y = 176, w = 26, h = 230;
  c.fillStyle = 'rgba(10,20,38,0.72)';
  DS.roundRect(x - 34, y - 44, 96, h + 66, 12); c.fill();
  DS.text('TENAGA', x + 13, y - 24, 16, '#ffe9b8', 'center', 800);
  // Target band for the chosen spot.
  const rod = DS.gearStat('rod');
  const zone = DS.zones[s.spot];
  const pFor = function (zx) { return DS.clamp(((zx - 352) / 880 / rod.cast - 0.22) / 0.78 * 100, 0, 100); };
  const bandTop = y + h - (pFor(zone.x1) / 100) * h;
  const bandBot = y + h - (pFor(zone.x0) / 100) * h;
  c.fillStyle = 'rgba(120,255,160,0.4)';
  c.fillRect(x, bandTop, w, Math.max(6, bandBot - bandTop));
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.fillRect(x, y, w, h);
  if (s.phase === 'charging') {
    const fh = (s.power / 100) * h;
    const grad = c.createLinearGradient(0, y + h, 0, y);
    grad.addColorStop(0, '#57d977'); grad.addColorStop(0.65, '#ffd94d'); grad.addColorStop(1, '#ff6b57');
    c.fillStyle = grad;
    c.fillRect(x, y + h - fh, w, fh);
  }
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2;
  c.strokeRect(x, y, w, h);
  DS.text(zone.label, x + 13, y + h + 16, 14, '#b8ffc9', 'center', 800);
};

DS.drawFightMeters = function () {
  const c = DS.ctx, s = DS.s;
  if (s.phase !== 'fight' || !s.fight) return;
  const f = s.fight;
  const x = 390, w = 500;
  c.fillStyle = 'rgba(10,20,38,0.78)';
  DS.roundRect(x - 18, 168, w + 36, 104, 14); c.fill();
  c.strokeStyle = 'rgba(255,233,184,0.35)'; c.lineWidth = 1.6; c.stroke();
  DS.text('TEGANGAN SENAR', x, 190, 17, '#ffe9b8', 'left', 800);
  DS.text(s.hooked.species.name + ' · ' + s.hooked.kg.toFixed(2).replace('.', ',') + ' kg',
    x + w, 190, 17, '#ffffff', 'right', 700);
  // Strain bar with a red danger zone at the right end.
  c.fillStyle = 'rgba(255,255,255,0.15)';
  DS.roundRect(x, 202, w, 20, 9); c.fill();
  c.fillStyle = 'rgba(255,80,60,0.45)';
  c.fillRect(x + w * 0.8, 202, w * 0.2, 20);
  const strainW = DS.clamp(f.strain, 0, 100) / 100 * w;
  const grad = c.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57d977'); grad.addColorStop(0.6, '#ffd94d'); grad.addColorStop(1, '#ff5040');
  c.fillStyle = grad;
  if (strainW > 4) { DS.roundRect(x, 202, strainW, 20, 9); c.fill(); }
  if (f.strain > 80) DS.text('AWAS PUTUS!', x + w / 2, 213, 16, '#ffffff', 'center', 900);
  // Distance bar: how much line is still out.
  DS.text('JARAK IKAN', x, 242, 15, '#bcd8f2', 'left', 800);
  c.fillStyle = 'rgba(255,255,255,0.15)';
  DS.roundRect(x + 118, 233, w - 118, 15, 7); c.fill();
  c.fillStyle = '#5fb8e8';
  const distW = DS.clamp(f.distance / 100, 0, 1) * (w - 118);
  if (distW > 4) { DS.roundRect(x + 118, 233, distW, 15, 7); c.fill(); }
  DS.text(Math.max(0, f.distance).toFixed(0) + ' m', x + w, 242, 15, '#ffffff', 'right', 700);
};

DS.drawCatchCard = function () {
  const c = DS.ctx, s = DS.s;
  if (s.phase !== 'caught' || !s.card) return;
  const card = s.card;
  const pop = DS.clamp(s.phaseT * 3.2, 0, 1);
  const scale = 0.8 + 0.2 * pop;
  const w = 520 * scale, h = 330 * scale;
  const x = (DS.W - w) / 2, y = 150;
  c.fillStyle = 'rgba(6,14,28,0.45)';
  c.fillRect(0, 0, DS.W, DS.H);
  c.fillStyle = '#fff8ea';
  DS.roundRect(x, y, w, h, 22); c.fill();
  c.strokeStyle = '#d96f32'; c.lineWidth = 5; c.stroke();
  DS.text('DAPAT IKAN!', DS.W / 2, y + 42 * scale, 36 * scale, '#c9503f', 'center', 900);
  // The fish, big, in a splash of sea colour.
  c.save();
  c.beginPath();
  DS.roundRect(x + 30 * scale, y + 74 * scale, w - 60 * scale, 128 * scale, 16);
  c.clip();
  const g = c.createLinearGradient(0, y + 74 * scale, 0, y + 202 * scale);
  g.addColorStop(0, '#7fc4de'); g.addColorStop(1, '#2e7fae');
  c.fillStyle = g;
  c.fillRect(x + 30 * scale, y + 74 * scale, w - 60 * scale, 128 * scale);
  DS.drawFish(DS.W / 2, y + 140 * scale, 178 * scale, card.species, false, 0.5);
  c.restore();
  DS.text(card.name, DS.W / 2, y + 232 * scale, 34 * scale, '#22303f', 'center', 900);
  DS.text(card.kg.toFixed(2).replace('.', ',') + ' kg  ·  zona ' + card.zone + '  ·  pukul ' + card.clock,
    DS.W / 2, y + 266 * scale, 20 * scale, '#5a6a7a', 'center', 700);
  DS.text('Terjual ' + DS.rupiah(card.value) + '  —  tangkapan ke-' + s.catches.length,
    DS.W / 2, y + 298 * scale, 23 * scale, '#2e8b57', 'center', 900);
  DS.text('SPASI / klik untuk lanjut mancing', DS.W / 2, y + h + 30, 19, '#ffffff', 'center', 700);
};
