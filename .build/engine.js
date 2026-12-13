/* ============ ДВИЖОК БОЯ ============ */
var EMPTY = 0, WALL = 1, BUSH = 2;

function buildMap(mw, mh, mode) {
  var m = new Uint8Array(mw * mh);
  var idx = function (x, y) { return y * mw + x; };
  var inb = function (x, y) { return x > 0 && y > 0 && x < mw - 1 && y < mh - 1; };
  var set = function (x, y, v) { if (inb(x, y)) m[idx(x, y)] = v; };
  var x, y, i, k;
  for (i = 0; i < mw; i++) { m[idx(i, 0)] = WALL; m[idx(i, mh - 1)] = WALL; }
  for (i = 0; i < mh; i++) { m[idx(0, i)] = WALL; m[idx(mw - 1, i)] = WALL; }
  var cx = Math.floor(mw / 2), cy = Math.floor(mh / 2);
  // целиком-поле для мяча: вертикальные проходы
  var nBlocks = mode === 'brawlball' ? 46 : 52;
  for (i = 0; i < nBlocks; i++) {
    var horiz = Math.random() < 0.5, len = rndi(2, 4);
    var bx = rndi(2, mw - 3 - (horiz ? len : 0)), by = rndi(2, mh - 3 - (horiz ? 0 : len));
    if (mode !== 'showdown' && mode !== 'event' && Math.abs(bx - cx) < 4 && Math.abs(by - cy) < 4) continue;
    if (mode === 'brawlball' && (bx < 4 || bx > mw - 5)) continue;
    for (k = 0; k < len; k++) set(bx + (horiz ? k : 0), by + (horiz ? 0 : k), WALL);
    if (Math.random() < 0.3) for (k = 0; k < len; k++) set(bx + (horiz ? 0 : 1) + (horiz ? 0 : k), by + (horiz ? 1 : 0) + (horiz ? k : 0), WALL);
  }
  // кусты
  var nBush = mode === 'brawlball' ? 20 : 26;
  for (i = 0; i < nBush; i++) {
    var px = rndi(3, mw - 4), py = rndi(3, mh - 4), n = rndi(5, 12);
    for (k = 0; k < n; k++) {
      if (m[idx(px, py)] === EMPTY) m[idx(px, py)] = BUSH;
      px = clamp(px + rndi(-1, 1), 1, mw - 2); py = clamp(py + rndi(-1, 1), 1, mh - 2);
    }
  }
  // ворота для броулбола
  if (mode === 'brawlball') {
    for (x = cx - 1; x <= cx + 1; x++) { m[idx(x, 0)] = EMPTY; m[idx(x, mh - 1)] = EMPTY; }
  }
  // центр чист
  var clr = mode === 'brawlball' ? 4 : 3;
  for (y = cy - clr; y <= cy + clr; y++) for (x = cx - clr; x <= cx + clr; x++) if (m[idx(x, y)] === WALL) m[idx(x, y)] = EMPTY;
  // спавны
  var S;
  if (mode === 'showdown' || mode === 'event') {
    S = [[5, 5], [mw - 6, 5], [5, mh - 6], [mw - 6, mh - 6], [cx, 4], [4, cy]];
    for (i = S.length - 1; i > 0; i--) { var j = rndi(0, i), tt = S[i]; S[i] = S[j]; S[j] = tt; }
  } else {
    S = [[cx, mh - 3], [cx - 3, mh - 3], [cx + 3, mh - 3], [cx, 3], [cx - 3, 3], [cx + 3, 3]];
  }
  S.forEach(function (sp) {
    for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
      if (sp[0] + dx < 0 || sp[1] + dy < 0 || sp[0] + dx >= mw || sp[1] + dy >= mh) continue;
      var d = Math.max(Math.abs(dx), Math.abs(dy));
      if (d <= 1) m[idx(sp[0] + dx, sp[1] + dy)] = EMPTY;
      else if (m[idx(sp[0] + dx, sp[1] + dy)] === WALL) m[idx(sp[0] + dx, sp[1] + dy)] = BUSH;
    }
  });
  function carve(x0, y0, x1, y1) {
    var xx = x0, yy = y0, guard = 0;
    while ((xx !== x1 || yy !== y1) && guard++ < 400) {
      if (Math.abs(x1 - xx) > Math.abs(y1 - yy)) { xx += Math.sign(x1 - xx); set(xx, yy, EMPTY); set(xx, yy + 1, EMPTY); }
      else { yy += Math.sign(y1 - yy); set(xx, yy, EMPTY); set(xx + 1, yy, EMPTY); }
    }
  }
  S.forEach(function (sp) { carve(sp[0], sp[1], cx, cy); });
  // ящики
  var boxes = [], tries = 0, wantBoxes = mode === 'brawlball' ? 6 : 9;
  while (boxes.length < wantBoxes && tries++ < 900) {
    var btx = rndi(2, mw - 3), bty = rndi(2, mh - 3);
    if (m[idx(btx, bty)] !== EMPTY) continue;
    var ok = true;
    for (i = 0; i < S.length && ok; i++) if (Math.abs(btx - S[i][0]) + Math.abs(bty - S[i][1]) < 4) ok = false;
    for (i = 0; i < boxes.length && ok; i++) if (Math.abs(btx - Math.floor(boxes[i].x / T)) + Math.abs(bty - Math.floor(boxes[i].y / T)) < 3) ok = false;
    if (Math.abs(btx - cx) < 2 && Math.abs(bty - cy) < 2) ok = false;
    if (ok) boxes.push({ x: (btx + 0.5) * T, y: (bty + 0.5) * T, hp: 2600, maxHp: 2600, alive: true, ph: rnd(0, 7) });
  }
  return { m: m, spawns: S, boxes: boxes, cx: (cx + 0.5) * T, cy: (cy + 0.5) * T, cxT: cx, cyT: cy };
}

var GAS_START = 30, GAS_STEP = 2, GAS_MAX = 28, GAS_PERIOD = 11;

function Game(canvas, opts, cbs) {
  this.cv = canvas;
  this.ctx = canvas.getContext('2d');
  this.cbs = cbs;
  this.opts = opts;
  this.brawler = opts.brawler;
  this.mode = opts.mode;
  this.mod = opts.mods || {};
  this.isTeam = !!opts.team;
  this.ranked = !!opts.ranked;
  this.blvl = opts.blvl || 1;
  this.state = 'count';
  this.cd = 3.0; this.cdBeep = 4; this.goFlash = 0;
  this.t = 0; this.paused = false; this.dead = false; this.ended = false;
  this.raf = 0; this.last = 0;
  this.hudAcc = 0; this.feedId = 0;
  this.shake = 0;
  this.timeLimit = this.isTeam ? 150 : 0;
  this.gas = { lvl: 0, next: this.mod.gasFast ? 20 : GAS_START, warned: false };
  if (this.mod.gasFast) GAS_PERIOD = 8;
  this.floats = []; this.parts = []; this.bullets = []; this.cubes = []; this.gems = []; this.fields = []; this.turrets = []; this.pending = [];
  this.st = { kills: 0, cubes: 0, boxes: 0, supers: 0, gems: 0, goals: 0 };
  this.endTimer = null;

  var MD = MODES.filter(function (mm) { return mm.id === opts.mode; })[0] || MODES[0];
  this.mw = MD.mw; this.mh = MD.mh;
  var built = buildMap(this.mw, this.mh, opts.mode);
  this.m = built.m; this.boxes = built.boxes; this.center = { x: built.cx, y: built.cy };

  // бойцы
  this.fighters = [];
  var uid = 1, self = this;
  var names = BOT_NAMES.slice();
  for (var ni = names.length - 1; ni > 0; ni--) { var nj = rndi(0, ni); var tmp = names[ni]; names[ni] = names[nj]; names[nj] = tmp; }
  var mk = function (br, x, y, name, bot, team, lvl, skinIdx) {
    return self.mkFighter(br, x, y, name, bot, team, uid++, lvl, skinIdx);
  };
  if (this.isTeam) {
    var ps = built.spawns;
    // команда игрока: низ
    this.player = mk(this.brawler, (ps[0][0] + 0.5) * T, (ps[0][1] + 0.5) * T, 'Ты', false, 0, this.blvl, opts.skinIdx || 0);
    this.fighters.push(this.player);
    this.fighters.push(mk(pick(BRAWLERS), (ps[1][0] + 0.5) * T, (ps[1][1] + 0.5) * T, names.pop(), true, 0, rndi(1, 3), rndi(0, 2)));
    this.fighters.push(mk(pick(BRAWLERS), (ps[2][0] + 0.5) * T, (ps[2][1] + 0.5) * T, names.pop(), true, 0, rndi(1, 3), rndi(0, 2)));
    for (var bi = 0; bi < 3; bi++) {
      var ebl = this.ranked ? rndi(4, 6) : rndi(1, 3);
      this.fighters.push(mk(pick(BRAWLERS), (ps[3 + bi][0] + 0.5) * T, (ps[3 + bi][1] + 0.5) * T, names.pop(), true, 1, ebl, rndi(0, 2)));
    }
    this.base0 = { x: (ps[0][0] + 0.5) * T, y: (ps[0][1] + 0.5) * T };
    this.base1 = { x: (ps[3][0] + 0.5) * T, y: (ps[3][1] + 0.5) * T };
  } else {
    var S = built.spawns;
    this.player = mk(this.brawler, (S[0][0] + 0.5) * T, (S[0][1] + 0.5) * T, 'Ты', false, -1, this.blvl, opts.skinIdx || 0);
    this.fighters.push(this.player);
    for (var b2 = 0; b2 < 5; b2++) {
      var sp = S[b2 + 1];
      this.fighters.push(mk(pick(BRAWLERS), (sp[0] + 0.5) * T, (sp[1] + 0.5) * T, names.pop(), true, -2 - b2, rndi(1, 3), rndi(0, 2)));
    }
  }
  this.teamGems = [0, 0];
  this.gemCdT = 1.5;
  this.gemCountdown = 0; this.gemCdTeam = -1;
  this.score = [0, 0];
  this.goalFlash = 0; this.freezeT = 0;
  if (opts.mode === 'brawlball') {
    this.ball = { x: this.center.x, y: this.center.y, vx: 0, vy: 0, holder: null, kickCd: 0 };
  } else { this.ball = null; }

  this.buildLayers();
  this.cam = { x: this.player.x, y: this.player.y };
  this.resize();
  this.bindInput();
  this._frameCb = this.frame.bind(this);
}
Game.prototype.mkFighter = function (br, x, y, name, bot, team, id, lvl, skinIdx) {
  var mul = 1 + 0.05 * (lvl - 1);
  var f = {
    id: id, brawler: br, name: name, bot: bot, team: team, x: x, y: y, r: 20,
    hp: Math.round(br.hp * mul), maxHp: Math.round(br.hp * mul), baseHp: Math.round(br.hp * mul),
    cubes: 0, dmgMul: mul, alive: true, respawnT: 0,
    ammo: 3, superC: 0, aim: rnd(0, 6.28), face: 0,
    atkCd: 0, lastHurt: -99, revealT: 0, inBush: false,
    hitFlash: 0, kx: 0, ky: 0, gasTick: 0, kills: 0, gems: 0, mvx: 0, mvy: 0, seed: rnd(0, 9),
    slowT: 0, slowPct: 0, burnT: 0, burnDps: 0, stunT: 0, invisT: 0, hasteT: 0, moving: false,
    dash: null, leap: null, pal: skinIdx != null ? paletteOf(br, skinIdx) : paletteOf(br, 0),
    ai: bot ? {
      think: rnd(0, .3), tgt: null, tgtBox: null, goal: null,
      strafe: Math.random() < .5 ? 1 : -1, strafeT: rnd(.4, 1.4),
      stuck: 0, lastX: x, lastY: y, detour: 0, detourT: 0, detourA: 0,
      aimErr: rnd(.04, .13), aggro: rnd(8.5, 10.5), kickCd: 0
    } : null
  };
  if (this.mod.startSuper) f.superC = 100;
  return f;
};
Game.prototype.enemiesOf = function (f) {
  var self = this;
  return this.fighters.filter(function (e) { return e.alive && e.team !== f.team; });
};
Game.prototype.alliesOf = function (f) {
  return this.fighters.filter(function (e) { return e.alive && e.team === f.team && e !== f; });
};
