// Dermaga Senja — the species table. Each fish knows where it lives,
// when it feeds, how hard it fights and how it is drawn (silhouette
// proportions, colours, pattern), so a catch reads as its species.
'use strict';

DS.SPECIES = [
  { id: 'teri', name: 'Teri Nasi', zones: ['dangkal'], times: ['fajar', 'siang', 'senja'],
    kg: [0.02, 0.09], priceKg: 60000, strength: 0.15, rarity: 10,
    body: '#cfe8ef', belly: '#ffffff', fin: '#9fc6d4', pattern: 'plain', len: 0.55, tall: 0.16 },
  { id: 'belanak', name: 'Belanak', zones: ['dangkal'], times: ['fajar', 'siang'],
    kg: [0.15, 0.6], priceKg: 45000, strength: 0.3, rarity: 9,
    body: '#a8c8c0', belly: '#eef6ee', fin: '#7ba79b', pattern: 'stripes', len: 0.8, tall: 0.2 },
  { id: 'baronang', name: 'Baronang', zones: ['dangkal', 'karang'], times: ['siang', 'senja'],
    kg: [0.2, 0.9], priceKg: 85000, strength: 0.42, rarity: 7,
    body: '#e8c85a', belly: '#fdf3cf', fin: '#c79b2e', pattern: 'spots', len: 0.85, tall: 0.42 },
  { id: 'kakap', name: 'Kakap Merah', zones: ['karang', 'dalam'], times: ['senja', 'malam', 'fajar'],
    kg: [0.8, 4.5], priceKg: 120000, strength: 0.78, rarity: 6,
    body: '#d9534a', belly: '#f6c9b8', fin: '#a8322c', pattern: 'plain', len: 1.15, tall: 0.36 },
  { id: 'kerapu', name: 'Kerapu Macan', zones: ['karang'], times: ['malam', 'senja'],
    kg: [0.7, 5.5], priceKg: 150000, strength: 0.85, rarity: 4.5,
    body: '#8a6b4a', belly: '#d9c3a3', fin: '#6b5136', pattern: 'spots', len: 1.1, tall: 0.4 },
  { id: 'kembung', name: 'Kembung Banjar', zones: ['dangkal', 'karang'], times: ['fajar', 'senja'],
    kg: [0.1, 0.45], priceKg: 55000, strength: 0.35, rarity: 9,
    body: '#5f8fae', belly: '#e8f2f6', fin: '#40697f', pattern: 'stripes', len: 0.8, tall: 0.24 },
  { id: 'tongkol', name: 'Tongkol', zones: ['karang', 'dalam'], times: ['siang', 'senja'],
    kg: [0.6, 3.2], priceKg: 70000, strength: 0.72, rarity: 6.5,
    body: '#3e6e96', belly: '#dfeaf2', fin: '#2c4f6e', pattern: 'stripes', len: 1.2, tall: 0.3 },
  { id: 'tenggiri', name: 'Tenggiri', zones: ['dalam'], times: ['fajar', 'siang', 'senja'],
    kg: [1.2, 7.5], priceKg: 110000, strength: 0.95, rarity: 4,
    body: '#7fa8b8', belly: '#f2f7f5', fin: '#557d8c', pattern: 'stripes', len: 1.45, tall: 0.24 },
  { id: 'barakuda', name: 'Barakuda', zones: ['dalam', 'karang'], times: ['senja', 'malam'],
    kg: [1.0, 8.0], priceKg: 95000, strength: 1.0, rarity: 3.2,
    body: '#93a5a8', belly: '#eef2ee', fin: '#66797c', pattern: 'spots', len: 1.6, tall: 0.18 },
  { id: 'layur', name: 'Layur Perak', zones: ['dalam'], times: ['malam'],
    kg: [0.4, 1.8], priceKg: 130000, strength: 0.55, rarity: 3.6,
    body: '#d7e6ea', belly: '#ffffff', fin: '#a9c3cc', pattern: 'plain', len: 1.7, tall: 0.13 },
  { id: 'kuwe', name: 'Kuwe Gerong', zones: ['karang', 'dalam'], times: ['siang', 'senja'],
    kg: [0.9, 6.0], priceKg: 100000, strength: 0.88, rarity: 4.2,
    body: '#b9c4c9', belly: '#f4f6f2', fin: '#8b9aa0', pattern: 'plain', len: 1.15, tall: 0.44 },
  { id: 'hiu', name: 'Hiu Karang Kecil', zones: ['dalam'], times: ['malam', 'senja'],
    kg: [3.0, 14.0], priceKg: 60000, strength: 1.35, rarity: 1.1,
    body: '#6d7f8c', belly: '#e9eef0', fin: '#4d5d68', pattern: 'plain', len: 1.8, tall: 0.3 },
  { id: 'pari', name: 'Pari Kembang', zones: ['dangkal', 'karang'], times: ['malam', 'fajar'],
    kg: [1.5, 9.0], priceKg: 80000, strength: 1.1, rarity: 1.8,
    body: '#7a6a58', belly: '#e6dccb', fin: '#5d5042', pattern: 'spots', len: 1.35, tall: 0.2 },
  { id: 'napoleon', name: 'Napoleon Langka', zones: ['karang'], times: ['siang'],
    kg: [2.0, 11.0], priceKg: 420000, strength: 1.15, rarity: 0.55,
    body: '#4f9e8f', belly: '#cfe8d8', fin: '#35705f', pattern: 'stripes', len: 1.35, tall: 0.46 },
];

// Which species can bite here, now, with this lure. Lure tiers widen the
// table toward rarer fish; time of day multiplies feeding species.
DS.speciesFor = function (zoneId, clock, lureTier) {
  const phase = DS.phaseOfDay(clock);
  const pool = [];
  for (const sp of DS.SPECIES) {
    if (!sp.zones.includes(zoneId)) continue;
    let w = sp.rarity;
    if (sp.times.includes(phase)) w *= 2.4; else w *= 0.22;
    if (sp.rarity < 2) w *= 0.45 + lureTier * 0.55;   // fancy lures tempt the rare ones
    pool.push({ sp: sp, w: w });
  }
  return pool;
};

DS.rollSpecies = function (zoneId, clock, lureTier) {
  const pool = DS.speciesFor(zoneId, clock, lureTier);
  let total = 0;
  for (const p of pool) total += p.w;
  let r = Math.random() * total;
  for (const p of pool) { r -= p.w; if (r <= 0) return p.sp; }
  return pool[pool.length - 1].sp;
};

// A hooked fish: weight skewed small, value from the market price per kilo.
DS.rollCatch = function (species) {
  const t = Math.pow(Math.random(), 1.6);
  const kg = DS.lerp(species.kg[0], species.kg[1], t);
  const value = Math.round(kg * species.priceKg / 500) * 500;
  return { species: species, kg: kg, value: Math.max(500, value) };
};
