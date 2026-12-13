// Dermaga Senja — the little tackle shop at the end of the pier.
// Three gear lines, four tiers each; every tier changes how the cast
// flies, how much strain the line holds, or how fast fish find the bait.
'use strict';

DS.GEAR = {
  rod: {
    label: 'JORAN', icon: 'rod',
    tiers: [
      { name: 'Joran Bambu', price: 0, cast: 1.0, reel: 1.0, note: 'Lemparan dasar' },
      { name: 'Joran Karbon', price: 180000, cast: 1.14, reel: 1.18, note: 'Lempar +14%, reel cepat' },
      { name: 'Joran Graphite Pro', price: 560000, cast: 1.3, reel: 1.42, note: 'Lempar +30%, reel kencang' },
      { name: 'Joran Samudra X', price: 1520000, cast: 1.5, reel: 1.75, note: 'Lempar +50%, reel badai' },
    ],
  },
  line: {
    label: 'SENAR', icon: 'line',
    tiers: [
      { name: 'Senar Nilon 0,30', price: 0, strain: 1.0, note: 'Kuat dasar' },
      { name: 'Senar Fluorocarbon', price: 150000, strain: 1.22, note: 'Tegangan aman +22%' },
      { name: 'Senar PE Braided', price: 480000, strain: 1.48, note: 'Tegangan aman +48%' },
      { name: 'Senar Titan Braid', price: 1280000, strain: 1.85, note: 'Tegangan aman +85%' },
    ],
  },
  lure: {
    label: 'UMPAN', icon: 'lure',
    tiers: [
      { name: 'Cacing Tanah', price: 0, bite: 1.0, note: 'Umpan seadanya' },
      { name: 'Udang Hidup', price: 120000, bite: 1.35, note: 'Gigitan 35% lebih cepat' },
      { name: 'Minnow Glow', price: 380000, bite: 1.8, note: 'Ikan langka melirik' },
      { name: 'Squid Jig Senja', price: 1040000, bite: 2.4, note: 'Monster malam datang' },
    ],
  },
};

DS.gearStat = function (kind) {
  return DS.GEAR[kind].tiers[DS.s.gear[kind]];
};

// Buy the next tier of a gear line if the day's coins cover it.
DS.buyGear = function (kind) {
  const s = DS.s;
  const next = DS.GEAR[kind].tiers[s.gear[kind] + 1];
  if (!next) { DS.toast('Sudah tingkat tertinggi', '#ffd27a'); return false; }
  if (s.coins < next.price) {
    DS.toast('Koin kurang untuk ' + next.name, '#ff9d8a');
    DS.tone(220, 160, 0.2, 'square', 0.1);
    return false;
  }
  s.coins -= next.price;
  s.gear[kind] += 1;
  DS.sndCoin();
  DS.toast(next.name + ' terpasang!', '#b8ffc9');
  return true;
};

// Panel rendering lives with the shop so gear rows and prices stay in
// one file; the catch-log panel sits beside it for the same reason.
DS.drawGearIcon = function (kind, x, y, tier) {
  const c = DS.ctx;
  c.save();
  c.translate(x, y);
  if (kind === 'rod') {
    c.strokeStyle = ['#8a623c', '#3c4654', '#274b63', '#7a2e4f'][tier];
    c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-26, 20); c.quadraticCurveTo(0, -6, 30, -24); c.stroke();
    c.strokeStyle = 'rgba(240,248,255,0.9)'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(30, -24); c.quadraticCurveTo(34, 2, 28, 16); c.stroke();
    c.fillStyle = '#e23b3b';
    c.beginPath(); c.arc(28, 20, 5, 0, Math.PI * 2); c.fill();
  } else if (kind === 'line') {
    c.strokeStyle = ['#d8d8d8', '#bfe3f2', '#7ae0c3', '#ffd94d'][tier];
    c.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.ellipse(0, -10 + i * 11, 24 - i * 3, 8, 0, 0, Math.PI * 2); c.stroke();
    }
  } else {
    c.fillStyle = ['#b07a45', '#e86a92', '#7ae0c3', '#ffd94d'][tier];
    c.beginPath(); c.ellipse(0, 0, 26, 11, -0.35, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#22303f';
    c.beginPath(); c.arc(16, -6, 3.4, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#c9cfd6'; c.lineWidth = 2.6;
    c.beginPath(); c.arc(-8, 12, 8, 0.4, 2.6); c.stroke();
    c.beginPath(); c.arc(10, 13, 8, 0.4, 2.6); c.stroke();
  }
  c.restore();
};

DS.drawShopPanel = function () {
  const c = DS.ctx, s = DS.s;
  if (s.panel !== 'shop') return;
  c.fillStyle = 'rgba(6,14,28,0.5)';
  c.fillRect(0, 0, DS.W, DS.H);
  const x = 300, y = 96, w = 680, h = 500;
  c.fillStyle = '#fff8ea';
  DS.roundRect(x, y, w, h, 20); c.fill();
  c.strokeStyle = '#8a623c'; c.lineWidth = 4; c.stroke();
  DS.text('TOKO PANCING', x + 34, y + 40, 27, '#54381f', 'left', 900);
  DS.text('Koin: ' + DS.rupiah(s.coins), x + w - 34, y + 40, 23, '#b8860b', 'right', 900);
  DS.text('Hasil hari ini ' + DS.rupiah(s.dayTotal) + ' dari ' + s.catches.length + ' tangkapan',
    x + 34, y + 74, 18, '#7a6a55', 'left', 700);

  ['rod', 'line', 'lure'].forEach(function (kind, row) {
    const gear = DS.GEAR[kind];
    const tier = s.gear[kind];
    const cur = gear.tiers[tier];
    const next = gear.tiers[tier + 1];
    const ry = y + 104 + row * 118;
    c.fillStyle = row % 2 ? '#fdf1dc' : '#f7e8cf';
    DS.roundRect(x + 24, ry, w - 48, 104, 14); c.fill();
    DS.drawGearIcon(kind, x + 78, ry + 52, tier);
    DS.text(gear.label, x + 128, ry + 26, 16, '#c9503f', 'left', 900);
    DS.text(cur.name, x + 128, ry + 52, 23, '#22303f', 'left', 900);
    DS.text(cur.note, x + 128, ry + 79, 17, '#7a6a55', 'left', 600);
    // Tier pips.
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i <= tier ? '#d96f32' : 'rgba(90,70,50,0.25)';
      c.beginPath(); c.arc(x + 128 + i * 22, ry + 96 - 4, 6, 0, Math.PI * 2); c.fill();
    }
    if (next) {
      const afford = s.coins >= next.price;
      c.fillStyle = afford ? '#2e8b57' : 'rgba(120,120,120,0.55)';
      DS.roundRect(x + w - 238, ry + 22, 190, 62, 12); c.fill();
      DS.text('BELI ' + next.name.replace(/^(Joran|Senar|Umpan) /, ''), x + w - 143, ry + 42, 16, '#ffffff', 'center', 800);
      DS.text(DS.rupiah(next.price), x + w - 143, ry + 66, 20, '#ffe9b8', 'center', 900);
      s.buttons.push({ x: x + w - 238, y: ry + 22, w: 190, h: 62, action: 'buy:' + kind });
    } else {
      DS.text('TERTINGGI', x + w - 143, ry + 52, 20, '#b8860b', 'center', 900);
    }
  });
  DS.text('Klik BELI untuk memasang · B / Esc untuk tutup', x + w / 2, y + h - 24, 17, '#7a6a55', 'center', 700);
};

DS.drawLogPanel = function () {
  const c = DS.ctx, s = DS.s;
  if (s.panel !== 'log') return;
  c.fillStyle = 'rgba(6,14,28,0.5)';
  c.fillRect(0, 0, DS.W, DS.H);
  const x = 330, y = 96, w = 620, h = 500;
  c.fillStyle = '#fff8ea';
  DS.roundRect(x, y, w, h, 20); c.fill();
  c.strokeStyle = '#8a623c'; c.lineWidth = 4; c.stroke();
  DS.text('CATATAN TANGKAPAN HARI INI', x + 34, y + 40, 26, '#54381f', 'left', 900);
  DS.text(s.catches.length + ' ekor', x + w - 34, y + 40, 22, '#2e8b57', 'right', 900);
  if (s.catches.length === 0) {
    DS.text('Belum ada tangkapan. Lempar umpanmu!', x + w / 2, y + 180, 22, '#7a6a55', 'center', 700);
  }
  const rows = s.catches.slice(-8).reverse();
  rows.forEach(function (row, i) {
    const ry = y + 84 + i * 44;
    c.fillStyle = i % 2 ? '#fdf1dc' : '#f7e8cf';
    DS.roundRect(x + 24, ry, w - 48, 38, 9); c.fill();
    DS.drawFish(x + 66, ry + 19, 52, row.species, false, 0.2);
    DS.text(row.name, x + 108, ry + 20, 19, '#22303f', 'left', 800);
    DS.text(row.kg.toFixed(2).replace('.', ',') + ' kg', x + 302, ry + 20, 18, '#5a6a7a', 'left', 700);
    DS.text(row.zone, x + 396, ry + 20, 15, '#8a7a63', 'left', 600);
    DS.text(DS.rupiah(row.value), x + w - 40, ry + 20, 19, '#2e8b57', 'right', 900);
  });
  const totalKg = s.catches.reduce(function (a, r) { return a + r.kg; }, 0);
  DS.text('Total hari ini: ' + DS.rupiah(s.dayTotal) + '  ·  ' +
    totalKg.toFixed(2).replace('.', ',') + ' kg  ·  terberat ' +
    s.bestKg.toFixed(2).replace('.', ',') + ' kg',
    x + w / 2, y + h - 52, 21, '#54381f', 'center', 900);
  DS.text('L / Esc untuk tutup', x + w / 2, y + h - 24, 16, '#7a6a55', 'center', 700);
};
