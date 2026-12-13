// Dermaga Senja — the reel fight. The fish cycles through moods you must
// read: calm (reel hard), pulling (reel gently), surging (let go or the
// line snaps). Slack too long and the hook shakes free. Distance is the
// progress bar; strain is the danger bar.
'use strict';

DS.startFight = function () {
  const s = DS.s;
  const b = s.bobber;
  const sp = s.hooked.species;
  s.phase = 'fight';
  s.phaseT = 0;
  s.fight = {
    distance: DS.clamp((b ? b.x : 800) - 330, 120, 900) / 9,  // metres-ish, 13..100
    strain: 34,
    mood: 'calm',            // calm | pull | surge
    moodT: DS.rand(1.2, 2.2),
    slackT: 0,
    fishX: b ? b.x : 800,
    fishY: (b ? b.y : 420) + 46,
    depth: 46,
    thrash: 0,
    warned: false,
  };
  s.bobber = null;
  s.message = 'Kena! ' + sp.name + ' melawan — baca geraknya!';
  DS.splash(s.fight.fishX, DS.horizonY + 30 + (s.fight.fishX - 372) * 0.16, 26);
  DS.sndSplash(0.5 + sp.strength * 0.4);
};

DS.fightMoodLabel = function () {
  const f = DS.s.fight;
  if (!f) return '';
  if (f.mood === 'surge') return 'IKAN MELONJAK — LEPAS REEL!';
  if (f.mood === 'pull') return 'Ikan menarik — reel pelan-pelan';
  return 'Ikan lelah — REEL SEKARANG!';
};

DS.updateFight = function (dt) {
  const s = DS.s, f = s.fight;
  if (!f || !s.hooked) return;
  const sp = s.hooked.species;
  const rod = DS.gearStat('rod');
  const line = DS.gearStat('line');
  const power = sp.strength * (0.55 + s.hooked.kg / Math.max(1, sp.kg[1]) * 0.75);

  // Mood cycle: stronger fish surge oftener and longer.
  f.moodT -= dt;
  if (f.moodT <= 0) {
    const roll = Math.random();
    if (f.mood === 'surge') { f.mood = 'calm'; f.moodT = DS.rand(1.4, 2.6); }
    else if (roll < 0.34 + power * 0.22) { f.mood = 'surge'; f.moodT = DS.rand(0.8, 1.5) * (0.7 + power * 0.5); DS.sndSplash(0.4); }
    else if (roll < 0.72) { f.mood = 'pull'; f.moodT = DS.rand(1.0, 2.0); }
    else { f.mood = 'calm'; f.moodT = DS.rand(1.2, 2.4); }
  }

  const moodPull = f.mood === 'surge' ? 1.0 : (f.mood === 'pull' ? 0.45 : 0.08);
  if (s.reeling) {
    const gain = (f.mood === 'calm' ? 15 : f.mood === 'pull' ? 7.5 : 1.6) * rod.reel;
    f.distance -= gain * dt;
    f.strain += (10 + moodPull * 46 * power) * dt / line.strain;
    DS.sndReelClick(f.strain);
  } else {
    f.strain -= 30 * dt;
    f.distance += moodPull * 4.5 * power * dt;    // it takes line back
  }
  f.strain += (moodPull * 13 * power - 4) * dt / line.strain;
  f.strain = DS.clamp(f.strain, 0, 112);
  f.distance = DS.clamp(f.distance, 0, 118);

  // Slack: a loose line lets the hook work free.
  if (f.strain < 9 && !s.reeling) {
    f.slackT += dt;
    if (f.slackT > 1.1 && !f.warned) { f.warned = true; DS.toast('Senar kendur — kail bisa lepas!', '#ffb08a'); }
    if (f.slackT > 2.6) return DS.loseFish('Kail terlepas karena senar terlalu kendur…');
  } else {
    f.slackT = Math.max(0, f.slackT - dt * 2);
    if (f.strain > 22) f.warned = false;
  }

  if (f.strain >= 100) return DS.loseFish('Senar PUTUS! ' + sp.name + ' kabur membawa umpan…', true);
  if (f.distance <= 1.5) return DS.landFish();

  // Fish position: closer to the pier as distance falls, thrashing up
  // toward the surface when it surges.
  const targetX = 348 + f.distance * 8.6;
  f.fishX += (targetX - f.fishX) * Math.min(1, dt * 2.4);
  const surfaceY = DS.horizonY + 26 + (f.fishX - 372) * 0.16;
  const wantDepth = f.mood === 'surge' ? 12 : (f.mood === 'pull' ? 34 : 58);
  f.depth += (wantDepth - f.depth) * Math.min(1, dt * 2.2);
  f.fishY = surfaceY + f.depth + Math.sin(s.t * 7) * 4;
  f.thrash = f.mood === 'surge' ? 1 : Math.max(0, f.thrash - dt * 2);
  if (f.mood === 'surge' && Math.random() < dt * 7) {
    DS.splash(f.fishX + DS.rand(-24, 24), surfaceY, 6);
  }
  s.message = DS.fightMoodLabel();
};

DS.loseFish = function (why, snapped) {
  const s = DS.s;
  if (snapped) DS.sndSnap(); else DS.sndSplash(0.35);
  if (s.fight) DS.splash(s.fight.fishX, DS.horizonY + 30 + (s.fight.fishX - 372) * 0.16, 18);
  s.phase = 'lost';
  s.phaseT = 0;
  s.message = why;
  s.fight = null;
  s.hooked = null;
  s.reeling = false;
};

// Landed: the catch is counted, sold at the pier market, logged, and
// shown on a card with its weight and what the day gained.
DS.landFish = function () {
  const s = DS.s;
  const caught = s.hooked;
  const zone = DS.zones[s.spot];
  const row = {
    name: caught.species.name,
    kg: caught.kg,
    value: caught.value,
    clock: DS.clockText(s.clock),
    zone: zone.label,
    species: caught.species,
  };
  s.catches.push(row);
  s.coins += caught.value;
  s.dayTotal += caught.value;
  if (caught.kg > s.bestKg) s.bestKg = caught.kg;
  s.card = row;
  s.phase = 'caught';
  s.phaseT = 0;
  s.fight = null;
  s.hooked = null;
  s.reeling = false;
  s.message = '';
  DS.splash(330, DS.deckY - 6, 30);
  DS.sndSplash(0.7);
  DS.sndCatch();
  DS.sndCoin();
};

DS.dismissCard = function () {
  const s = DS.s;
  if (s.phase !== 'caught') return;
  s.card = null;
  s.phase = 'ready';
  s.phaseT = 0;
  s.message = 'Lempar lagi — ' + DS.phaseLabel(s.clock).toLowerCase() + ' ini ikan apa yang makan?';
};
