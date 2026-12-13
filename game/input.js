// Dermaga Senja — keyboard and mouse. One button does the fishing:
// hold to charge, release to cast, tap on the bite to strike, hold to
// reel and let go when the fish surges. B/L open shop and log, 1/2/3
// pick the target spot, arrows trim the cast angle.
'use strict';

DS.pressAction = function () {
  const s = DS.s;
  DS.audioInit();
  if (s.panel) return;
  if (s.phase === 'ready') DS.startCharge();
  else if (s.phase === 'waiting' || s.phase === 'nibble' || s.phase === 'bite') DS.strike();
  else if (s.phase === 'fight') s.reeling = true;
  else if (s.phase === 'caught') DS.dismissCard();
};

DS.releaseAction = function () {
  const s = DS.s;
  if (s.phase === 'charging') DS.releaseCast();
  if (s.phase === 'fight') s.reeling = false;
};

DS.handleButton = function (action) {
  const s = DS.s;
  DS.audioInit();
  if (action.indexOf('panel:') === 0) {
    const which = action.slice(6);
    s.panel = s.panel === which ? null : which;
  } else if (action.indexOf('buy:') === 0) {
    DS.buyGear(action.slice(4));
  } else if (action.indexOf('spot:') === 0) {
    s.spot = parseInt(action.slice(5), 10);
    DS.toast('Spot target: ' + DS.zones[s.spot].label, '#b8ffc9');
  }
};

DS.initInput = function (canvas) {
  const s = DS.s;
  const toGame = function (ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) / rect.width * DS.W,
      y: (ev.clientY - rect.top) / rect.height * DS.H,
    };
  };
  canvas.addEventListener('mousedown', function (ev) {
    const p = toGame(ev);
    for (let i = s.buttons.length - 1; i >= 0; i--) {
      const b = s.buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        DS.handleButton(b.action);
        return;
      }
    }
    DS.pressAction();
  });
  window.addEventListener('mouseup', function () { DS.releaseAction(); });
  canvas.addEventListener('mousemove', function (ev) {
    const p = toGame(ev);
    if (s.phase === 'ready' || s.phase === 'charging') {
      const tip = DS.rodTip();
      const ang = Math.atan2(tip.y - p.y, Math.max(60, p.x - tip.x)) * 180 / Math.PI;
      s.aimAngle = DS.clamp(ang, 22, 62);
    }
  });
  window.addEventListener('keydown', function (ev) {
    if (ev.repeat) return;
    const k = ev.key.toLowerCase();
    if (k === ' ' || k === 'enter') { ev.preventDefault(); DS.pressAction(); }
    else if (k === 'b') DS.handleButton('panel:shop');
    else if (k === 'l') DS.handleButton('panel:log');
    else if (k === 'escape') s.panel = null;
    else if (k === '1' || k === '2' || k === '3') DS.handleButton('spot:' + (parseInt(k, 10) - 1));
    else if (k === 'arrowup') s.aimAngle = DS.clamp(s.aimAngle + 3, 22, 62);
    else if (k === 'arrowdown') s.aimAngle = DS.clamp(s.aimAngle - 3, 22, 62);
    else if (k === 'r') DS.reelInEmpty();
    else if (k === 'm') {
      DS.audioInit();
      if (DS.audio.master) {
        DS.audio.master.gain.value = DS.audio.master.gain.value > 0 ? 0 : 0.5;
        DS.toast(DS.audio.master.gain.value > 0 ? 'Suara nyala' : 'Suara mati', '#d7e6f5');
      }
    }
  });
  window.addEventListener('keyup', function (ev) {
    if (ev.key === ' ' || ev.key.toLowerCase() === 'enter') DS.releaseAction();
  });
};
