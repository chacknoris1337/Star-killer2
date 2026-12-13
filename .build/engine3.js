/* ---- атаки ---- */
Game.prototype.attack = function (f, dir, isSuper) {
  if (!f.alive || this.state !== 'play' || this.paused || f.stunT > 0) return false;
  var B = f.brawler, A = B.atk, self = this;
  dir = dir == null ? f.face : dir;
  if (isSuper) return this.fireSuper(f, dir);
  if (f.ammo < 1 || f.atkCd > 0) return false;
  f.ammo -= 1; f.atkCd = B.atkDelay; f.face = dir; f.aim = dir; f.lastAttack = this.t;
  f.revealT = Math.max(f.revealT, 1.0);
  Sfx.shoot(A.type === 'direct' ? B.id : A.type, this.volAt(f.x, f.y));
  this.burst(f.x + Math.cos(dir) * 28, f.y + Math.sin(dir) * 28, 'rgba(255,240,180,0.9)', 3, 120);

  if (A.type === 'direct' || A.type === 'stream') {
    var pel = A.pellets || 1;
    for (var j = 0; j < pel; j++) {
      var off = pel > 1 ? (j / (pel - 1) - 0.5) * (A.spread || .1) : 0;
      this.spawnDirect(f, dir + off + rnd(-.015, .015), A, false);
    }
  } else if (A.type === 'ghost') {
    this.bullets.push(this.mkBullet(f, dir, {
      vx: Math.cos(dir) * A.bSpeed, vy: Math.sin(dir) * A.bSpeed, r: A.bR || 7, dmg: A.dmg,
      maxDist: B.range * T, ghost: true, color: '#cfe3ff', knock: A.knock || 60
    }));
  } else if (A.type === 'bounce') {
    this.bullets.push(this.mkBullet(f, dir, {
      vx: Math.cos(dir) * A.bSpeed, vy: Math.sin(dir) * A.bSpeed, r: 6, dmg: A.dmg,
      maxDist: B.range * T * 1.6, bounces: A.bounces || 2, color: B.color, knock: 70
    }));
  } else if (A.type === 'boomerang') {
    this.bullets.push(this.mkBullet(f, dir, {
      vx: Math.cos(dir) * A.bSpeed, vy: Math.sin(dir) * A.bSpeed, r: 9, dmg: A.dmg,
      maxDist: B.range * T, boomer: true, pierce: true, color: B.color, knock: 90
    }));
  } else if (A.type === 'homing') {
    for (var h = 0; h < (A.pellets || 3); h++) {
      var a2 = dir + (h - (A.pellets - 1) / 2) * .22;
      this.bullets.push(this.mkBullet(f, a2, {
        vx: Math.cos(a2) * A.bSpeed, vy: Math.sin(a2) * A.bSpeed, r: 5, dmg: A.dmg,
        maxDist: B.range * T * 1.3, homing: A.turn || 3, life: 4, color: '#ffe066', knock: 40
      }));
    }
  } else if (A.type === 'lob') {
    var dist = Math.min(B.range * T, this.aimLobDist(f, dir, B.range * T));
    this.spawnLob(f, dir, dist, { dmg: A.dmg, aoe: A.aoe, field: A.field, color: B.color, bSpeed: A.bSpeed });
  } else if (A.type === 'melee') {
    this.meleeHit(f, dir, A);
  } else if (A.type === 'chain') {
    this.chainZap(f, A);
  }
  return true;
};
Game.prototype.aimLobDist = function (f, dir, maxD) {
  // доводим до ближайшей цели на линии
  var best = maxD, found = false;
  this.enemiesOf(f).forEach(function (e) {
    var d = dist2d(f.x, f.y, e.x, e.y);
    if (d < best) { best = d; found = true; }
  });
  return found ? clamp(best, 60, maxD) : maxD;
};
Game.prototype.mkBullet = function (f, dir, o) {
  o.x = o.x != null ? o.x : f.x + Math.cos(dir) * 26;
  o.y = o.y != null ? o.y : f.y + Math.sin(dir) * 26;
  o.owner = f; o.team = f.team; o.trav = 0; o.hitIds = {}; o.superB = false;
  return o;
};
Game.prototype.spawnDirect = function (f, ang, A, isSuperB) {
  var B = f.brawler;
  this.bullets.push(this.mkBullet(f, ang, {
    vx: Math.cos(ang) * A.bSpeed, vy: Math.sin(ang) * A.bSpeed, r: A.bR || 6,
    dmg: A.dmg, dmgFar: A.dmgFar || null, maxDist: (isSuperB ? A.range || B.range : B.range) * T,
    pierce: A.pierce, breaks: A.breaks, knock: A.knock || 90,
    heal: A.heal, burn: A.burn, slow: A.slow,
    color: isSuperB ? '#ffd23f' : (B.id === 'shella' ? '#ff8b4d' : B.id === 'vihr' ? '#9fdcff' : '#fff29a')
  }));
};
Game.prototype.spawnLob = function (f, dir, dist, o) {
  var tx = f.x + Math.cos(dir) * dist, ty = f.y + Math.sin(dir) * dist;
  var d = dist2d(f.x, f.y, tx, ty);
  this.bullets.push({
    x: f.x, y: f.y, tx: tx, ty: ty, sx: f.x, sy: f.y, vx: Math.cos(dir) * (o.bSpeed || 560), vy: Math.sin(dir) * (o.bSpeed || 560),
    r: 8, dmg: o.dmg, aoe: o.aoe || 55, field: o.field || null, owner: f, team: f.team, trav: 0, maxDist: d,
    lob: true, color: o.color || '#ff9b3d', hitIds: {}, superB: !!o.superB, knock: o.knock || 0
  });
};
Game.prototype.meleeHit = function (f, dir, A) {
  var self = this, range = (A.arc || 2) * T;
  this.parts.push({ kind: 'slash', x: f.x, y: f.y, ang: dir, len: range, life: .18, maxLife: .18, color: '#ffffff' });
  this.enemiesOf(f).forEach(function (e) {
    var d = dist2d(f.x, f.y, e.x, e.y);
    if (d > range + e.r) return;
    var a = angTo(f.x, f.y, e.x, e.y);
    if (Math.abs(((a - dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI) > 1.1) return;
    self.applyHit(e, { dmg: A.dmg, owner: f, knock: A.knock || 150, ang: dir });
  });
  // ящики
  this.boxes.forEach(function (bx) {
    if (!bx.alive) return;
    if (dist2d(f.x, f.y, bx.x, bx.y) < range + 21) self.hitBox(bx, A.dmg * f.dmgMul, f);
  });
  // турели врагов
  this.turrets.forEach(function (tr) {
    if (tr.team === f.team) return;
    if (dist2d(f.x, f.y, tr.x, tr.y) < range + 18) self.hitTurret(tr, A.dmg * f.dmgMul);
  });
};
Game.prototype.chainZap = function (f, A) {
  var self = this, from = f, hitIds = {}, links = A.links || 3, dmg = A.dmg;
  var px = f.x, py = f.y;
  for (var i = 0; i < links; i++) {
    var best = null, bd = 1e9;
    this.enemiesOf(f).concat(this.turrets.filter(function (tr) { return tr.team !== f.team; })).forEach(function (e) {
      if (hitIds[e.id]) return;
      var d = dist2d(px, py, e.x, e.y);
      if (d < (i === 0 ? A.range ? f.brawler.range * T : 7 * T : 4 * T) && d < bd) { bd = d; best = e; }
    });
    if (!best) break;
    hitIds[best.id] = 1;
    this.parts.push({ kind: 'beam', x1: px, y1: py, x2: best.x, y2: best.y, life: .22, maxLife: .22, color: '#59e3ff' });
    if (best.isTurret) this.hitTurret(best, dmg * f.dmgMul);
    else this.applyHit(best, { dmg: dmg, owner: f, knock: 60, ang: angTo(px, py, best.x, best.y) });
    dmg *= (A.fall || .72); px = best.x; py = best.y;
  }
};

/* ---- суперы ---- */
Game.prototype.fireSuper = function (f, dir) {
  if (f.superC < 100) return false;
  var S = f.brawler.super, self = this;
  f.superC = 0; f.face = dir; f.aim = dir; f.lastAttack = this.t;
  f.revealT = Math.max(f.revealT, 1.5);
  this.st.supers += (f === this.player) ? 1 : 0;
  this.burst(f.x + Math.cos(dir) * 30, f.y + Math.sin(dir) * 30, '#ffe066', 10, 240);
  if (f === this.player) this.shake = Math.max(this.shake, 10);

  if (S.type === 'burst') {
    for (var i = 0; i < S.pellets; i++) {
      var off = (i / (S.pellets - 1) - 0.5) * S.spread;
      var a = dir + off;
      this.bullets.push(this.mkBullet(f, a, {
        vx: Math.cos(a) * S.speed, vy: Math.sin(a) * S.speed, r: S.bR || 8, dmg: S.dmg,
        maxDist: S.range * T, breaks: S.breaks, pierce: S.pierce, knock: S.knock || 150, color: '#ffd23f', superB: true
      }));
    }
    Sfx.superFire(this.volAt(f.x, f.y));
  } else if (S.type === 'nova' || S.type === 'swarm') {
    var n = S.pellets || S.count || 12;
    for (var k = 0; k < n; k++) {
      var aN = (k / n) * Math.PI * 2;
      this.bullets.push(this.mkBullet(f, aN, {
        vx: Math.cos(aN) * (S.speed || 800), vy: Math.sin(aN) * (S.speed || 800), r: 7, dmg: S.dmg,
        maxDist: (S.range || 8) * T, bounces: S.bounce ? 2 : 0, knock: 120, color: '#ffd23f', superB: true
      }));
    }
    if (S.haste) f.hasteT = S.haste;
    Sfx.superFire(this.volAt(f.x, f.y));
  } else if (S.type === 'rail') {
    this.fireRail(f, dir, S);
  } else if (S.type === 'megabomb') {
    var dM = Math.min(S.range * T, this.aimLobDist(f, dir, S.range * T));
    this.spawnLob(f, dir, dM, { dmg: S.dmg, aoe: S.aoe, knock: S.knock, bSpeed: 480, color: '#ff5c3d', superB: true });
    Sfx.superFire(this.volAt(f.x, f.y));
  } else if (S.type === 'barrage') {
    var aimD = Math.min(S.range * T, dist2d(f.x, f.y, f.x + Math.cos(dir) * 999, 0) === 0 ? 0 : Math.min(S.range * T, this.aimLobDist(f, dir, S.range * T)));
    var cxT = f.x + Math.cos(dir) * aimD, cyT = f.y + Math.sin(dir) * aimD;
    for (var sh = 0; sh < S.shells; sh++) {
      (function (sh2) {
        self.pending.push({ t: self.t + sh2 * 0.14, fn: function () {
          var ang = rnd(0, 6.28), rr2 = rnd(0, S.area);
          var tx = clamp(cxT + Math.cos(ang) * rr2, T, self.mw * T - T), ty = clamp(cyT + Math.sin(ang) * rr2, T, self.mh * T - T);
          var dd = dist2d(f.x, f.y, tx, ty);
          self.spawnLob(f, angTo(f.x, f.y, tx, ty), dd, { dmg: S.dmg, aoe: S.aoe, bSpeed: 620, color: '#ffcf5c', superB: true });
        }});
      })(sh);
    }
    Sfx.superFire(this.volAt(f.x, f.y));
  } else if (S.type === 'firewall' || S.type === 'cloud') {
    if (S.type === 'firewall') {
      for (var fw = 1; fw <= S.count; fw++) {
        this.fields.push({ x: f.x + Math.cos(dir) * fw * (S.range * T / S.count), y: f.y + Math.sin(dir) * fw * (S.range * T / S.count), r: 55, type: 'fire', dps: S.dps, life: S.life, owner: f, team: f.team, tickT: 0 });
      }
    } else {
      var dC = Math.min(S.range * T, this.aimLobDist(f, dir, S.range * T));
      this.fields.push({ x: f.x + Math.cos(dir) * dC, y: f.y + Math.sin(dir) * dC, r: S.r, type: 'poison', dps: S.dps, life: S.life, slowPct: S.slowPct || 0, owner: f, team: f.team, tickT: 0 });
    }
    Sfx.superFire(this.volAt(f.x, f.y));
  } else if (S.type === 'freeze') {
    var dF = Math.min(S.range * T, this.aimLobDist(f, dir, S.range * T));
    this.fields.push({ x: f.x + Math.cos(dir) * dF, y: f.y + Math.sin(dir) * dF, r: S.r, type: 'ice', dps: S.dps, life: S.life, slowPct: S.slowPct, owner: f, team: f.team, tickT: 0 });
    this.parts.push({ kind: 'ring', x: f.x + Math.cos(dir) * dF, y: f.y + Math.sin(dir) * dF, life: .5, maxLife: .5, size: 20, color: '#9fdcff' });
    Sfx.superFire(this.volAt(f.x, f.y));
  } else if (S.type === 'healpulse') {
    var self2 = this;
    this.fighters.forEach(function (e) {
      if (e.alive && e.team === f.team && dist2d(f.x, f.y, e.x, e.y) < 160) {
        e.hp = Math.min(e.maxHp, e.hp + S.heal);
        self2.floatTxt(e.x, e.y - 40, '+' + S.heal, '#6fe2a8');
        self2.burst(e.x, e.y, '#6fe2a8', 6, 100);
      }
    });
    this.fields.push({ x: f.x, y: f.y, r: S.r, type: 'heal', dps: S.fieldDps, life: S.life, owner: f, team: f.team, tickT: 0 });
    Sfx.heal(this.volAt(f.x, f.y) || .5);
  } else if (S.type === 'dash' || S.type === 'charge') {
    f.dash = { dx: Math.cos(dir), dy: Math.sin(dir), remain: S.dist * T, speed: S.speed, dmg: S.dmg, hitIds: {}, charge: S.type === 'charge', breaks: S.breaks, knock: S.knock || 200 };
    Sfx.superFire(this.volAt(f.x, f.y));
  } else if (S.type === 'leap') {
    var dL = Math.min(S.dist * T, this.aimLobDist(f, dir, S.dist * T));
    f.leap = { sx: f.x, sy: f.y, tx: clamp(f.x + Math.cos(dir) * dL, T + 24, this.mw * T - T - 24), ty: clamp(f.y + Math.sin(dir) * dL, T + 24, this.mh * T - T - 24), t: 0, dur: .45, aoe: S.aoe, r: S.r };
    Sfx.superFire(this.volAt(f.x, f.y));
  } else if (S.type === 'turret') {
    var count = S.count || 1;
    for (var tu = 0; tu < count; tu++) {
      this.turrets.push({ id: 900 + this.turrets.length, isTurret: true, x: f.x + Math.cos(dir + tu * 1.5) * 40, y: f.y + Math.sin(dir + tu * 1.5) * 40, r: 16, hp: S.hp, maxHp: S.hp, team: f.team, owner: f, life: S.life, dmg: S.dmg, range: S.range * T, cd: .6, ang: dir, br: f.brawler, name: '', alive: true });
    }
    Sfx.superFire(this.volAt(f.x, f.y));
  } else if (S.type === 'invis') {
    f.invisT = S.dur; f.hasteT = S.dur;
    this.burst(f.x, f.y, '#cfe3ff', 14, 180);
    Sfx.superFire(this.volAt(f.x, f.y));
  }
  return true;
};
Game.prototype.fireRail = function (f, dir, S) {
  var maxD = S.range * T;
  var steps = Math.ceil(maxD / 10);
  var endX = f.x + Math.cos(dir) * maxD, endY = f.y + Math.sin(dir) * maxD;
  var hitF = {}, hitB = {}, self = this;
  for (var i = 1; i <= steps; i++) {
    var x = f.x + Math.cos(dir) * (i / steps) * maxD, y = f.y + Math.sin(dir) * (i / steps) * maxD;
    var tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (tx <= 0 || ty <= 0 || tx >= this.mw - 1 || ty >= this.mh - 1) { endX = x; endY = y; break; }
    if (this.m[ty * this.mw + tx] === WALL) this.destroyWall(tx, ty);
    this.boxes.forEach(function (bx, bi) {
      if (bx.alive && !hitB[bi] && dist2d(x, y, bx.x, bx.y) < 34) { hitB[bi] = 1; self.hitBox(bx, S.dmg * f.dmgMul, f); }
    });
    this.fighters.forEach(function (t) {
      if (t.alive && t !== f && t.team !== f.team && !hitF[t.id] && dist2d(x, y, t.x, t.y) < t.r + 15) {
        hitF[t.id] = 1;
        self.applyHit(t, { dmg: S.dmg, owner: f, knock: 260, ang: dir });
      }
    });
    this.turrets.forEach(function (tr) {
      if (tr.team !== f.team && !hitF[tr.id] && dist2d(x, y, tr.x, tr.y) < tr.r + 12) {
        hitF[tr.id] = 1; self.hitTurret(tr, S.dmg * f.dmgMul);
      }
    });
    endX = x; endY = y;
  }
  this.parts.push({ kind: 'beam', x1: f.x, y1: f.y, x2: endX, y2: endY, life: 0.35, maxLife: 0.35, color: '#ffe66d' });
  Sfx.rail(this.volAt(f.x, f.y));
  if (f === this.player) this.shake = Math.max(this.shake, 14);
};
Game.prototype.autoAimAttack = function (isSuper) {
  var p = this.player, best = null, bd = 1e9, rng = p.brawler.range * T * 1.08;
  this.enemiesOf(p).forEach(function (e) {
    if (!p || !e.alive) return;
    if (!this.visible(p, e) || (e.invisT > 0 && dist2d(p.x, p.y, e.x, e.y) > 2.2 * T)) return;
    var d = dist2d(p.x, p.y, e.x, e.y);
    if (d < bd && d < rng && this.los(p.x, p.y, e.x, e.y)) { bd = d; best = e; }
  }, this);
  var dir;
  if (best) {
    var lead = bd / (p.brawler.atk.bSpeed || 900);
    dir = angTo(p.x, p.y, best.x + (best.mvx || 0) * lead, best.y + (best.mvy || 0) * lead);
  } else dir = p.aim;
  this.attack(p, dir, isSuper);
};

/* ---- урон и смерти ---- */
Game.prototype.applyHit = function (t, b) {
  if (!t.alive) return;
  var dmgBase = b.dmgFar != null ? lerp(b.dmg, b.dmgFar, clamp(b.trav / b.maxDist, 0, 1)) : b.dmg;
  var dmg = Math.max(1, Math.round(dmgBase * (b.owner ? b.owner.dmgMul : 1) * (this.mod.dmg || 1)));
  t.hp -= dmg; t.lastHurt = this.t; t.hitFlash = 0.13;
  t.kx += Math.cos(b.ang) * (b.knock || 0); t.ky += Math.sin(b.ang) * (b.knock || 0);
  this.floatTxt(t.x + rnd(-10, 10), t.y - 34, String(dmg), t === this.player ? '#ff5470' : '#ffffff');
  this.burst(t.x, t.y, t.brawler.color, 4, 150);
  Sfx.hit(this.volAt(t.x, t.y));
  if (b.burn) { t.burnT = b.burn.dur; t.burnDps = b.burn.dps; }
  if (b.slow) { t.slowT = Math.max(t.slowT, b.slow.dur); t.slowPct = Math.max(t.slowPct, b.slow.pct); }
  if (b.owner && b.owner !== t) {
    if (b.owner.superC < 100) {
      b.owner.superC = Math.min(100, b.owner.superC + dmg / b.owner.brawler.chargeDiv * (this.mod.charge || 1));
      if (b.owner === this.player && b.owner.superC >= 100) {
        Sfx.superReady();
        this.floatTxt(this.player.x, this.player.y - 50, 'СУПЕР ГОТОВ!', '#ffd23f');
      }
    }
    if (t === this.player) { this.shake = Math.max(this.shake, 4); Sfx.hurt(); }
  }
  if (t.hp <= 0) this.kill(t, b.owner);
};
Game.prototype.healHit = function (t, amt, owner) {
  if (!t.alive) return;
  var real = Math.min(amt, t.maxHp - t.hp);
  if (real <= 0) return;
  t.hp += real;
  this.floatTxt(t.x, t.y - 34, '+' + Math.round(real), '#6fe2a8');
  this.burst(t.x, t.y, '#6fe2a8', 3, 80);
  Sfx.heal(this.volAt(t.x, t.y));
};
Game.prototype.hitBox = function (bx, dmg, by) {
  if (!bx.alive) return;
  bx.hp -= dmg;
  this.burst(bx.x, bx.y, '#c98a3d', 3, 130, 'square');
  Sfx.boxHit(this.volAt(bx.x, bx.y));
  if (bx.hp <= 0) {
    bx.alive = false;
    if (by === this.player) this.st.boxes++;
    this.burst(bx.x, bx.y, '#c98a3d', 12, 220, 'square');
    this.burst(bx.x, bx.y, '#8a5a2a', 7, 150, 'square');
    Sfx.boxBreak(this.volAt(bx.x, bx.y));
    this.cubes.push({ x: bx.x, y: bx.y, vx: rnd(-60, 60), vy: rnd(-60, 60), ph: rnd(0, 7) });
  }
};
Game.prototype.kill = function (victim, killer) {
  if (!victim.alive) return;
  victim.alive = false; victim.hp = 0;
  this.burst(victim.x, victim.y, victim.brawler.color, 16, 260);
  this.parts.push({ kind: 'ring', x: victim.x, y: victim.y, life: 0.45, maxLife: 0.45, size: 12, color: victim.brawler.color });
  Sfx.death(this.volAt(victim.x, victim.y));
  for (var i = 0; i < victim.cubes; i++) {
    this.cubes.push({ x: victim.x, y: victim.y, vx: rnd(-120, 120), vy: rnd(-120, 120), ph: rnd(0, 7) });
  }
  // высыпать кристаллы
  for (var g = 0; g < victim.gems; g++) {
    this.gems.push({ x: victim.x, y: victim.y, vx: rnd(-160, 160), vy: rnd(-160, 160), ph: rnd(0, 7) });
  }
  victim.gems = 0;
  if (this.ball && this.ball.holder === victim) { this.ball.holder = null; this.ball.vx = rnd(-100, 100); this.ball.vy = rnd(-100, 100); }
  if (killer) {
    killer.kills++;
    if (killer === this.player) this.st.kills++;
  }
  var vicIsP = victim === this.player;
  this.feed(killer ? killer.name + ' уничтожил ' + victim.name : victim.name + ' поглотил туман');

  if (this.isTeam) {
    victim.respawnT = 4;
    if (vicIsP) this.feed('Возрождение через 4 секунды');
    var a0 = this.fighters.filter(function (f) { return (f.alive || f.respawnT > 0) && f.team === 0; }).length;
    var a1 = this.fighters.filter(function (f) { return (f.alive || f.respawnT > 0) && f.team === 1; }).length;
    if (a0 === 0 || a1 === 0) {
      this.finish(a0 > 0, a0 > 0 ? 1 : 2);
    }
  } else {
    var alive = this.fighters.filter(function (f) { return f.alive; });
    if (vicIsP) this.finish(false, alive.length + 1);
    if (alive.length === 1 && this.player.alive) this.finish(true, 1);
    else if (alive.length <= 1 && !this.player.alive) this.state = 'done';
    if (alive.length === 2 && this.state === 'play') this.feed('Осталось два бойца!');
  }
};
Game.prototype.finish = function (win, place) {
  if (this.ended) return;
  this.ended = true;
  var self = this;
  var res = this.buildResult(win, place);
  if (win) {
    this.state = 'done';
    Sfx.win();
    var n = 90;
    for (var i = 0; i < n; i++) {
      this.parts.push({
        x: this.cam.x + rnd(-this.w / 2, this.w / 2) / this.scale, y: this.cam.y - this.h / 2 / this.scale - rnd(0, 200),
        vx: rnd(-40, 40), vy: rnd(30, 120), life: rnd(1.2, 2.4), maxLife: 2.4, size: rnd(4, 9),
        color: pick(['#ffd23f', '#ff5fa2', '#38b6ff', '#9ef01a', '#ffffff']), kind: 'square', grav: 160
      });
    }
    this.endTimer = setTimeout(function () { if (!self.dead) self.cbs.onEnd(res); }, 1400);
  } else {
    Sfx.lose();
    this.state = 'done';
    this.endTimer = setTimeout(function () { if (!self.dead) self.cbs.onEnd(res); }, 1100);
  }
};
Game.prototype.buildResult = function (win, place) {
  var st = this.st, o = this.opts;
  var troph = 0, coins = 0, xp = 25, prime = 0, drop = false;
  var tm = trophyMult(o.brawler.id);
  if (this.mode === 'showdown') {
    var T2 = { 1: 8, 2: 5, 3: 3, 4: 0, 5: -2, 6: -4 }[place] || -4;
    troph = Math.round(T2 * tm);
    coins = 30 + place * 8 + st.kills * 6 + st.cubes * 2;
    xp = 20 + (10 - place) * 2 + st.kills * 5;
  } else if (this.mode === 'event') {
    var T3 = { 1: 6, 2: 4, 3: 2, 4: 0, 5: -2, 6: -3 }[place] || -3;
    troph = Math.round(T3 * tm);
    coins = Math.round((30 + place * 8 + st.kills * 6) * 1.5);
    xp = 30 + st.kills * 5;
    drop = place <= 3;
  } else if (this.ranked) {
    prime = win ? 12 : 3;
    coins = win ? 80 : 25;
    xp = win ? 45 : 20;
  } else {
    troph = Math.round((win ? 9 : -3) * tm);
    coins = win ? 60 : 20;
    xp = win ? 40 : 15;
  }
  return {
    mode: this.mode, win: win, place: place, ranked: this.ranked,
    kills: st.kills, cubes: st.cubes, gems: st.gems, goals: st.goals, boxes: st.boxes, supers: st.supers,
    time: this.t, score: this.score ? this.score.slice() : null,
    rewards: { coins: coins, troph: troph, xp: xp, prime: prime, drop: drop }
  };
};
Game.prototype.feed = function (s) {
  this.cbs.onFeed({ id: ++this.feedId, txt: s });
};
