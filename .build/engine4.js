/* ---- главный апдейт ---- */
Game.prototype.update = function (dt) {
  // отложенные события (залпы мортиры и т.п.)
  for (var pi = this.pending.length - 1; pi >= 0; pi--) {
    if (this.pending[pi].t <= this.t) { this.pending[pi].fn(); this.pending.splice(pi, 1); }
  }
  if (this.state === 'count') {
    this.cd -= dt;
    var n = Math.ceil(this.cd);
    if (n < this.cdBeep && n >= 1) { this.cdBeep = n; Sfx.count(); }
    if (this.cd <= 0) {
      this.state = 'play'; this.goFlash = 0.8; Sfx.go();
      this.feed(this.isTeam ? 'Бой начался!' : 'Бой начался! Выживает один!');
      if (this.mode === 'event') this.feed('Правило ивента: ' + (this.opts.evName || ''));
    }
    this.updateFx(dt);
    return;
  }
  if (this.state === 'done') { this.updateFx(dt); this.updateCam(dt); this.updateBullets(dt); return; }

  if (this.freezeT > 0) {
    this.freezeT -= dt; this.goalFlash = Math.max(0, this.goalFlash - dt);
    this.updateFx(dt); this.updateCam(dt);
    return;
  }

  this.t += dt;
  this.goFlash = Math.max(0, this.goFlash - dt);
  this.goalFlash = Math.max(0, this.goalFlash - dt);

  // лимит времени (командные режимы)
  if (this.timeLimit > 0 && this.t >= this.timeLimit && !this.ended) {
    if (this.mode === 'brawlball') {
      if (this.score[0] === this.score[1]) this.finishDraw();
      else this.finish(this.score[0] > this.score[1], this.score[0] > this.score[1] ? 1 : 2);
    } else {
      if (this.teamGems[0] === this.teamGems[1]) this.finishDraw();
      else this.finish(this.teamGems[0] > this.teamGems[1], this.teamGems[0] > this.teamGems[1] ? 1 : 2);
    }
    return;
  }

  // туман (соло-режимы)
  if (!this.isTeam) {
    if (!this.gas.warned && this.t >= this.gas.next - 6) { this.gas.warned = true; this.feed('Туман приближается!'); Sfx.gasWarn(); }
    if (this.t >= this.gas.next && this.gas.lvl < GAS_MAX) {
      this.gas.lvl += GAS_STEP; this.gas.next += GAS_PERIOD;
      if (this.gas.lvl > GAS_STEP) { this.feed('Туман сгущается!'); Sfx.gasWarn(); }
      this.shake = Math.max(this.shake, 3);
    }
  }

  this.updatePlayer(dt);
  for (var i = 0; i < this.fighters.length; i++) {
    var f = this.fighters[i];
    if (f.respawnT > 0) { this.updateRespawn(f, dt); continue; }
    if (!f.alive) continue;
    if (f !== this.player) this.updateBot(f, dt);
    this.updateFighter(f, dt);
  }
  this.updateBullets(dt);
  this.updateFields(dt);
  this.updateTurrets(dt);
  this.updateCubes(dt);
  if (this.mode === 'gemgrab' || this.ranked) this.updateGems(dt);
  if (this.ball) this.updateBall(dt);
  this.updateGas(dt);
  this.updateFx(dt);
  this.updateCam(dt);

  this.hudAcc += dt;
  if (this.hudAcc > 0.1) { this.hudAcc = 0; this.pushHud(); }
};
Game.prototype.updateRespawn = function (f, dt) {
  f.respawnT -= dt;
  if (f.respawnT <= 0) {
    f.alive = true; f.hp = f.maxHp; f.ammo = 3; f.superC = 0;
    f.slowT = f.burnT = f.stunT = f.invisT = f.hasteT = 0;
    var base = f.team === 0 ? this.base0 : this.base1;
    f.x = base.x + rnd(-20, 20); f.y = base.y + rnd(-20, 20);
    this.resolve(f);
    this.burst(f.x, f.y, f.team === 0 ? '#59b3ff' : '#ff6d8b', 10, 160);
    if (f === this.player) this.feed('Ты вернулся в бой!');
  }
};
Game.prototype.updateFighter = function (f, dt) {
  // рывок/таран
  if (f.dash) {
    var step = Math.min(f.dash.speed * dt, f.dash.remain);
    var nx = f.x + f.dash.dx * step, ny = f.y + f.dash.dy * step;
    var tx = Math.floor(nx / T), ty = Math.floor(ny / T);
    if (this.solidAt(tx, ty)) {
      if (f.dash.breaks) { this.destroyWall(tx, ty); }
      else { f.dash = null; }
    }
    if (f.dash) {
      f.x = nx; f.y = ny;
      f.dash.remain -= step;
      // урон по пути
      var self = this;
      this.enemiesOf(f).forEach(function (e) {
        if (f.dash.hitIds[e.id]) return;
        if (dist2d(f.x, f.y, e.x, e.y) < f.r + e.r + 6) {
          f.dash.hitIds[e.id] = 1;
          self.applyHit(e, { dmg: f.dash.dmg, owner: f, knock: f.dash.knock, ang: Math.atan2(f.dash.dy, f.dash.dx) });
        }
      });
      if (this.parts.length < 300) this.parts.push({ x: f.x, y: f.y, vx: 0, vy: 0, life: .3, maxLife: .3, size: f.r * .8, color: f.brawler.color, kind: 'circle' });
      if (f.dash.remain <= 0) f.dash = null;
    }
    this.resolve(f);
    f.moving = true;
    return;
  }
  // прыжок
  if (f.leap) {
    f.leap.t += dt;
    var p = clamp(f.leap.t / f.leap.dur, 0, 1);
    f.x = lerp(f.leap.sx, f.leap.tx, p);
    f.y = lerp(f.leap.sy, f.leap.ty, p);
    f.z = Math.sin(p * Math.PI) * 60;
    if (p >= 1) {
      f.z = 0;
      var L = f.leap; f.leap = null;
      this.parts.push({ kind: 'ring', x: f.x, y: f.y, life: .4, maxLife: .4, size: 14, color: f.brawler.color });
      this.burst(f.x, f.y, f.brawler.color, 10, 200);
      var self2 = this;
      this.enemiesOf(f).forEach(function (e) {
        if (dist2d(f.x, f.y, e.x, e.y) < (L.r || 90) + e.r) {
          self2.applyHit(e, { dmg: L.aoe, owner: f, knock: 300, ang: angTo(f.x, f.y, e.x, e.y) });
        }
      });
      this.boxes.forEach(function (bx) { if (bx.alive && dist2d(f.x, f.y, bx.x, bx.y) < (L.r || 90) + 21) self2.hitBox(bx, L.aoe * f.dmgMul, f); });
      this.shake = Math.max(this.shake, 6);
      this.resolve(f);
    }
    f.moving = true;
    return;
  }
  // отдача
  if (Math.abs(f.kx) + Math.abs(f.ky) > 1) {
    f.x += f.kx * dt; f.y += f.ky * dt;
    var dec = Math.exp(-7 * dt); f.kx *= dec; f.ky *= dec;
    this.resolve(f);
  }
  f.atkCd = Math.max(0, f.atkCd - dt);
  f.revealT = Math.max(0, f.revealT - dt);
  f.hitFlash = Math.max(0, f.hitFlash - dt);
  f.slowT = Math.max(0, f.slowT - dt);
  if (f.slowT === 0) f.slowPct = 0;
  f.invisT = Math.max(0, f.invisT - dt);
  f.hasteT = Math.max(0, f.hasteT - dt);
  f.stunT = Math.max(0, f.stunT - dt);
  if (f.burnT > 0) {
    f.burnT -= dt;
    f.hp -= f.burnDps * dt; f.lastHurt = this.t;
    if (Math.random() < dt * 8) this.burst(f.x, f.y - 10, '#ff9b3d', 1, 60);
    if (f.hp <= 0) this.kill(f, f.lastBurnOwner || null);
  }
  var reloadT = f.brawler.reload * (this.mod.reload || 1);
  if (f.ammo < 3) f.ammo = Math.min(3, f.ammo + dt / reloadT);
  f.inBush = this.tileAt(f.x, f.y) === BUSH;
  f.moving = Math.hypot(f.mvx || 0, f.mvy || 0) > 10;
  // реген вне боя
  if (this.t - f.lastHurt > 4 && f.hp < f.maxHp && f.burnT <= 0) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.1 * dt);
  // кубы/ящики: мягкое выталкивание друг от друга
  for (var j = 0; j < this.fighters.length; j++) {
    var o = this.fighters[j];
    if (o === f || !o.alive) continue;
    var dx = f.x - o.x, dy = f.y - o.y, d = Math.hypot(dx, dy), min = f.r + o.r;
    if (d < min && d > 0) { f.x += dx / d * (min - d) * .5; f.y += dy / d * (min - d) * .5; }
  }
  this.resolve(f);
};
Game.prototype.updatePlayer = function (dt) {
  var p = this.player;
  if (!p.alive) { p.mvx = p.mvy = 0; return; }
  if (p.stunT > 0) { p.mvx = p.mvy = 0; return; }
  var mx = 0, my = 0;
  if (this.keys.KeyW || this.keys.ArrowUp) my -= 1;
  if (this.keys.KeyS || this.keys.ArrowDown) my += 1;
  if (this.keys.KeyA || this.keys.ArrowLeft) mx -= 1;
  if (this.keys.KeyD || this.keys.ArrowRight) mx += 1;
  var s = this.sticks.move;
  if (s) { mx += s.dx / 64; my += s.dy / 64; }
  var mag = Math.hypot(mx, my);
  if (mag > 1) { mx /= mag; my /= mag; }
  var spd = p.brawler.speed * (this.mod.speed || 1) * (1 + (p.hasteT > 0 ? .35 : 0)) * (1 - p.slowPct);
  p.mvx = mx * spd; p.mvy = my * spd;
  if (!p.dash && !p.leap) { p.x += p.mvx * dt; p.y += p.mvy * dt; }
  // прицел
  if (this.sticks.aim || this.sticks.super) {
    var st = this.sticks.aim || this.sticks.super;
    if (Math.hypot(st.dx, st.dy) > 10) p.aim = Math.atan2(st.dy, st.dx);
  } else if (this.mouse.active && !IS_TOUCH) {
    var mw = this.mouseWorld();
    p.aim = angTo(p.x, p.y, mw.x, mw.y);
  }
  if (this.mouse.down && !p.dash && !p.leap) this.playerAttackAt(p.aim, false);
  // мяч: автоподбор
  if (this.ball && !this.ball.holder && this.ball.pickCd <= 0 && dist2d(p.x, p.y, this.ball.x, this.ball.y) < p.r + 14) {
    this.ball.holder = p; this.ball.vx = this.ball.vy = 0;
  }
};
Game.prototype.updateBot = function (f, dt) {
  if (!f.ai) return;
  var ai = f.ai, self = this;
  ai.think -= dt; ai.strafeT -= dt; ai.detourT -= dt; ai.kickCd -= dt;
  if (ai.strafeT <= 0) { ai.strafe *= -1; ai.strafeT = rnd(0.7, 1.6); }
  if (Math.hypot(f.x - ai.lastX, f.y - ai.lastY) < 2 && (ai.goal || ai.tgt)) ai.stuck += dt; else ai.stuck = 0;
  ai.lastX = f.x; ai.lastY = f.y;
  if (ai.stuck > 0.4) { ai.detourT = 0.6; ai.detourA = pick([1, -1]) * rnd(1.0, 1.9); ai.stuck = 0; }
  if (f.stunT > 0) { f.mvx = f.mvy = 0; return; }

  var isSolo = !this.isTeam;
  if (ai.think <= 0) {
    ai.think = 0.22;
    var inG = isSolo && this.inGas(f.x, f.y);
    var nearGas = isSolo && this.gas.lvl > 0 && (
      f.x < (this.gas.lvl + 2) * T || f.x > (this.mw - this.gas.lvl - 2) * T ||
      f.y < (this.gas.lvl + 2) * T || f.y > (this.mh - this.gas.lvl - 2) * T);
    if (inG || (nearGas && this.t > 20)) {
      ai.mode = 'gas'; ai.tgt = null; ai.tgtBox = null;
      var safeR = (this.mw / 2 - this.gas.lvl - 3) * T;
      ai.goal = { x: this.center.x + rnd(-safeR / 2, safeR / 2), y: this.center.y + rnd(-safeR / 2, safeR / 2) };
    } else {
      ai.mode = this.botObjective(f, ai);
    }
  }

  // исполнение
  var mvx = 0, mvy = 0, sp = f.brawler.speed * (this.mod.speed || 1) * (1 - f.slowPct);
  var hasBall = this.ball && this.ball.holder === f;

  if (ai.mode === 'gas' && ai.goal) {
    var a = angTo(f.x, f.y, ai.goal.x, ai.goal.y);
    mvx = Math.cos(a); mvy = Math.sin(a);
  } else if (hasBall) {
    // несём мяч к воротам соперника
    var goal = f.team === 0 ? { x: this.center.x, y: T * 1.6 } : { x: this.center.x, y: (this.mh - 1.6) * T };
    var dG = dist2d(f.x, f.y, goal.x, goal.y);
    var aG = angTo(f.x, f.y, goal.x, goal.y);
    f.aim = aG;
    mvx = Math.cos(aG); mvy = Math.sin(aG);
    if ((dG < 7.5 * T && this.los(f.x, f.y, goal.x, goal.y)) || dG < 2.5 * T || f.hp < f.maxHp * .25) {
      if (ai.kickCd <= 0) { this.kickBall(f, aG + rnd(-.06, .06)); ai.kickCd = .8; }
    }
  } else if (this.ball && !this.ball.holder && (ai.role === 'chase')) {
    var aB = angTo(f.x, f.y, this.ball.x, this.ball.y);
    f.aim = aB; mvx = Math.cos(aB); mvy = Math.sin(aB);
  } else if (ai.tgt && ai.tgt.alive && ai.mode === 'fight') {
    var t = ai.tgt, d = dist2d(f.x, f.y, t.x, t.y);
    var pref = f.brawler.range * T * 0.62;
    var toT = angTo(t.x, t.y, f.x, f.y);
    if (d > pref + 60) { mvx = -Math.cos(toT); mvy = -Math.sin(toT); }
    else if (d < pref - 80) { mvx = Math.cos(toT); mvy = Math.sin(toT); }
    else { mvx = Math.cos(toT) * ai.strafe * 0.8; mvy = Math.sin(toT) * ai.strafe * 0.8; }
    var bs = f.brawler.atk.bSpeed || 900, lead = d / bs;
    var aimA = angTo(f.x, f.y, t.x + (t.mvx || 0) * lead, t.y + (t.mvy || 0) * lead) + ai.aimErr * Math.sin(this.t * 1.7 + f.id);
    f.aim = aimA;
    if (d < f.brawler.range * T * 0.97 && f.ammo >= 1 && f.atkCd <= 0 && this.los(f.x, f.y, t.x, t.y)) {
      this.attack(f, aimA, false);
    }
    if (f.superC >= 100 && d < f.brawler.range * T * 0.95 && Math.random() < 0.05) this.attack(f, aimA, true);
  } else if (ai.tgtBox && ai.tgtBox.alive && ai.mode === 'box') {
    var bxx = ai.tgtBox, dbx = dist2d(f.x, f.y, bxx.x, bxx.y);
    var ab = angTo(f.x, f.y, bxx.x, bxx.y);
    if (dbx > f.brawler.range * T * 0.5) { mvx = Math.cos(ab); mvy = Math.sin(ab); }
    f.aim = ab;
    if ((dbx < f.brawler.range * T * 0.8 && f.ammo >= 2) || dbx < f.brawler.range * T * 0.5) this.attack(f, ab, false);
  } else if (ai.goal) {
    var ag = angTo(f.x, f.y, ai.goal.x, ai.goal.y);
    mvx = Math.cos(ag); mvy = Math.sin(ag);
    if (dist2d(f.x, f.y, ai.goal.x, ai.goal.y) < 40) ai.goal = null;
    if (!ai.tgt) f.aim = ag;
  } else if (this.ball && ai.role === 'defend') {
    var own = f.team === 0 ? this.base0 : this.base1;
    var mid = { x: (this.ball.x + own.x) / 2, y: (this.ball.y + own.y) / 2 };
    var aD = angTo(f.x, f.y, mid.x, mid.y);
    mvx = Math.cos(aD); mvy = Math.sin(aD);
  }

  if (ai.detourT > 0) {
    var cur = Math.atan2(mvy, mvx || 0.001);
    var na = cur + ai.detourA;
    mvx = Math.cos(na); mvy = Math.sin(na);
  }
  var mm = Math.hypot(mvx, mvy);
  if (mm > 1) { mvx /= mm; mvy /= mm; }
  f.mvx = mvx * sp; f.mvy = mvy * sp;
  if (!f.dash && !f.leap) { f.x += f.mvx * dt; f.y += f.mvy * dt; }
  this.resolve(f);
  if (this.ball && !this.ball.holder && this.ball.pickCd <= 0 && dist2d(f.x, f.y, this.ball.x, this.ball.y) < f.r + 14) {
    this.ball.holder = f; this.ball.vx = this.ball.vy = 0;
  }
};
Game.prototype.botObjective = function (f, ai) {
  var self = this;
  // цель-враг
  var best = null, bd = 1e9;
  this.enemiesOf(f).forEach(function (e) {
    if (!self.canSee(f, e)) return;
    var d = dist2d(f.x, f.y, e.x, e.y);
    if (d < bd && d < ai.aggro * T) { bd = d; best = e; }
  });
  ai.tgt = best;
  if (best) { ai.tgtBox = null; ai.goal = null; return 'fight'; }

  if (this.mode === 'gemgrab' || this.ranked) {
    // кристаллы на полу
    var gc = null, gcd = 1e9;
    this.gems.forEach(function (g) { var d = dist2d(f.x, f.y, g.x, g.y); if (d < gcd) { gcd = d; gc = g; } });
    var myG = this.teamGems[f.team === 0 ? 0 : 1];
    if (gc && gcd < 12 * T) { ai.goal = { x: gc.x, y: gc.y }; return 'goal'; }
    if (myG >= 10) {
      var base = f.team === 0 ? this.base0 : this.base1;
      ai.goal = { x: base.x + rnd(-120, 120), y: base.y + rnd(-80, 80) };
      return 'goal';
    }
    ai.goal = { x: this.center.x + rnd(-140, 140), y: this.center.y + rnd(-140, 140) };
    return 'goal';
  }
  if (this.ball) {
    if (!this.ball.holder) {
      var mates = this.fighters.filter(function (x) { return x.alive && x.team === f.team && x.ai; });
      var meNear = true;
      mates.forEach(function (m) { if (m !== f && dist2d(m.x, m.y, self.ball.x, self.ball.y) < dist2d(f.x, f.y, self.ball.x, self.ball.y) - 40) meNear = false; });
      ai.role = meNear ? 'chase' : 'defend';
      if (ai.role === 'chase') { ai.goal = { x: self.ball.x, y: self.ball.y }; return 'goal'; }
      return 'defend';
    }
    ai.role = 'defend';
    return 'defend';
  }
  // соло: кубы, ящики, блуждание
  var bc = null, bcd = 1e9;
  this.cubes.forEach(function (c) { var d = dist2d(f.x, f.y, c.x, c.y); if (d < 13 * T && d < bcd) { bcd = d; bc = c; } });
  if (bc) { ai.goal = { x: bc.x, y: bc.y }; ai.tgtBox = null; return 'goal'; }
  var bb = null, bbd = 1e9;
  this.boxes.forEach(function (b2) { if (!b2.alive) return; var d = dist2d(f.x, f.y, b2.x, b2.y); if (d < 11 * T && d < bbd) { bbd = d; bb = b2; } });
  ai.tgtBox = bb;
  if (bb) { ai.goal = null; return 'box'; }
  ai.goal = ai.goal && Math.random() < 0.6 ? ai.goal : {
    x: clamp(this.center.x + rnd(-10, 10) * T, 2 * T, (this.mw - 2) * T),
    y: clamp(this.center.y + rnd(-10, 10) * T, 2 * T, (this.mh - 2) * T)
  };
  return 'goal';
};
Game.prototype.kickBall = function (f, ang) {
  if (!this.ball || this.ball.holder !== f) return;
  var b = this.ball;
  b.holder = null;
  b.vx = Math.cos(ang) * 950; b.vy = Math.sin(ang) * 950;
  b.pickCd = 0.5;
  f.atkCd = Math.max(f.atkCd, 0.3);
  this.burst(b.x, b.y, '#ffffff', 6, 160);
  Sfx.shoot('vihr', this.volAt(b.x, b.y));
};
Game.prototype.updateBall = function (dt) {
  var b = this.ball;
  b.pickCd = Math.max(0, (b.pickCd || 0) - dt);
  if (b.holder) {
    if (!b.holder.alive) { b.holder = null; b.vx = rnd(-100, 100); b.vy = rnd(-100, 100); return; }
    b.x = b.holder.x + Math.cos(b.holder.aim) * 26;
    b.y = b.holder.y + Math.sin(b.holder.aim) * 26;
    return;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  var dec = Math.exp(-1.6 * dt); b.vx *= dec; b.vy *= dec;
  // стены
  var r = 12;
  if (this.tileAt(b.x + r, b.y) === WALL) { b.vx = -Math.abs(b.vx) * .75; b.x -= 2; }
  if (this.tileAt(b.x - r, b.y) === WALL) { b.vx = Math.abs(b.vx) * .75; b.x += 2; }
  if (this.tileAt(b.x, b.y + r) === WALL) { b.vy = -Math.abs(b.vy) * .75; b.y -= 2; }
  if (this.tileAt(b.x, b.y - r) === WALL) { b.vy = Math.abs(b.vy) * .75; b.y += 2; }
  b.x = clamp(b.x, r, this.mw * T - r); b.y = clamp(b.y, r, this.mh * T - r);
  // ворота: верхние — гол команды игрока (0), нижние — команды 1
  if (b.y < T * 1.1 && Math.abs(b.x - this.center.x) < 1.5 * T) { this.goal(0); return; }
  if (b.y > (this.mh - 1) * T - T * .1 && Math.abs(b.x - this.center.x) < 1.5 * T) { this.goal(1); return; }
};
Game.prototype.goal = function (team) {
  var b = this.ball;
  this.score[team]++;
  this.feed(team === 0 ? '⚽ ГОЛ! Твоя команда ведёт!' : '⚽ Гол соперников!');
  Sfx.goal();
  this.goalFlash = 1; this.freezeT = 1.4;
  this.shake = Math.max(this.shake, 12);
  this.burst(b.x, b.y, '#ffd23f', 24, 320);
  // сброс
  b.x = this.center.x; b.y = this.center.y; b.vx = b.vy = 0; b.holder = null; b.pickCd = 1;
  var self = this;
  this.fighters.forEach(function (f) {
    if (!f.alive) return;
    var base = f.team === 0 ? self.base0 : self.base1;
    f.x = base.x + rnd(-30, 30); f.y = base.y + rnd(-30, 30);
    f.mvx = f.mvy = 0;
    self.resolve(f);
  });
  if (this.score[team] >= 2) this.finish(team === 0, team === 0 ? 1 : 2);
  this.pushHud();
};
Game.prototype.finishDraw = function () {
  if (this.ended) return;
  this.ended = true; this.state = 'done';
  var res = this.buildResult(false, 0);
  res.draw = true;
  Sfx.pause();
  var self = this;
  this.endTimer = setTimeout(function () { if (!self.dead) self.cbs.onEnd(res); }, 1200);
};
Game.prototype.updateGems = function (dt) {
  this.gemCdT -= dt;
  if (this.gemCdT <= 0 && this.gems.length < 9) {
    this.gemCdT = 5;
    this.gems.push({ x: this.center.x + rnd(-26, 26), y: this.center.y + rnd(-26, 26), vx: 0, vy: 0, ph: rnd(0, 7) });
    this.burst(this.center.x, this.center.y, '#59b3ff', 4, 80);
  }
  for (var i = this.gems.length - 1; i >= 0; i--) {
    var g = this.gems[i];
    g.x += g.vx * dt; g.y += g.vy * dt;
    var dec = Math.exp(-4 * dt); g.vx *= dec; g.vy *= dec;
    var t = { x: g.x, y: g.y, r: 12 };
    this.resolve(t); g.x = t.x; g.y = t.y;
    var picked = false;
    for (var fi = 0; fi < this.fighters.length && !picked; fi++) {
      var f = this.fighters[fi];
      if (!f.alive) continue;
      if (dist2d(g.x, g.y, f.x, f.y) < f.r + 16) {
        this.gems.splice(i, 1);
        f.gems++;
        if (f === this.player) { this.st.gems++; Sfx.gem(1); this.floatTxt(f.x, f.y - 44, '+кристалл', '#59b3ff'); }
        picked = true;
      }
    }
  }
  // подсчёт по командам
  this.teamGems[0] = 0; this.teamGems[1] = 0;
  for (var gi = 0; gi < this.fighters.length; gi++) {
    var gf = this.fighters[gi];
    if (gf.alive && gf.gems) this.teamGems[gf.team === 0 ? 0 : 1] += gf.gems;
  }
  // обратный отсчёт
  var lead = -1;
  if (this.teamGems[0] >= 10) lead = 0; else if (this.teamGems[1] >= 10) lead = 1;
  if (lead >= 0) {
    if (this.gemCdTeam !== lead) { this.gemCdTeam = lead; this.gemCountdown = 15; this.feed(lead === 0 ? '15 секунд до победы — держись!' : 'Соперники в шаге от победы!'); }
    this.gemCountdown -= dt;
    if (this.gemCountdown <= 0 && !this.ended) this.finish(lead === 0, lead === 0 ? 1 : 2);
  } else if (this.gemCdTeam >= 0) {
    this.gemCdTeam = -1; this.gemCountdown = 0;
    this.feed('Отсчёт сбит — кристаллов меньше 10!');
  }
};
Game.prototype.updateFields = function (dt) {
  for (var i = this.fields.length - 1; i >= 0; i--) {
    var fd = this.fields[i];
    fd.life -= dt; fd.tickT -= dt;
    if (fd.life <= 0) { this.fields.splice(i, 1); continue; }
    if (fd.tickT <= 0) {
      fd.tickT = 0.25;
      var self = this;
      this.fighters.forEach(function (f) {
        if (!f.alive) return;
        var same = f.team === fd.team;
        if (fd.type === 'heal') {
          if (same && dist2d(f.x, f.y, fd.x, fd.y) < fd.r && f.hp < f.maxHp) {
            f.hp = Math.min(f.maxHp, f.hp + fd.dps * .25);
          }
          return;
        }
        if (same) return;
        if (dist2d(f.x, f.y, fd.x, fd.y) < fd.r) {
          f.hp -= fd.dps * .25 * (self.mod.dmg || 1);
          f.lastHurt = self.t;
          if (fd.slowPct) { f.slowT = Math.max(f.slowT, .4); f.slowPct = Math.max(f.slowPct, fd.slowPct); }
          if (fd.type === 'fire') { f.burnT = Math.max(f.burnT, 1); f.burnDps = Math.max(f.burnDps || 0, 60); f.lastBurnOwner = fd.owner; }
          if (f.hp <= 0) self.kill(f, fd.owner);
        }
      });
      this.turrets.forEach(function (tr) {
        if (tr.team === fd.team) return;
        if (dist2d(tr.x, tr.y, fd.x, fd.y) < fd.r) { tr.hp -= fd.dps * .25; if (tr.hp <= 0) self.removeTurret(tr); }
      });
    }
  }
};
Game.prototype.updateTurrets = function (dt) {
  for (var i = this.turrets.length - 1; i >= 0; i--) {
    var tr = this.turrets[i];
    tr.life -= dt; tr.cd -= dt;
    if (tr.life <= 0 || tr.hp <= 0) { this.removeTurret(tr); continue; }
    var best = null, bd = 1e9, self = this;
    this.enemiesOf(tr.owner).forEach(function (e) {
      if (!self.canSee(tr.owner, e)) return;
      var d = dist2d(tr.x, tr.y, e.x, e.y);
      if (d < bd && d < tr.range) { bd = d; best = e; }
    });
    if (best) {
      tr.ang = angTo(tr.x, tr.y, best.x, best.y);
      if (tr.cd <= 0) {
        tr.cd = 0.55;
        this.bullets.push({
          x: tr.x + Math.cos(tr.ang) * 20, y: tr.y + Math.sin(tr.ang) * 20,
          vx: Math.cos(tr.ang) * 1050, vy: Math.sin(tr.ang) * 1050, r: 5,
          dmg: tr.dmg, owner: tr.owner, team: tr.team, trav: 0, maxDist: tr.range, hitIds: {},
          color: tr.team === 0 ? '#8fd0ff' : '#ffb1c1', knock: 60
        });
        Sfx.shoot('vihr', this.volAt(tr.x, tr.y) * .7);
      }
    }
  }
};
Game.prototype.removeTurret = function (tr) {
  var i = this.turrets.indexOf(tr);
  if (i >= 0) { this.turrets.splice(i, 1); this.burst(tr.x, tr.y, '#4a5870', 10, 180, 'square'); }
};
Game.prototype.hitTurret = function (tr, dmg) {
  tr.hp -= dmg;
  this.burst(tr.x, tr.y, '#59e3ff', 3, 100);
  Sfx.hit(this.volAt(tr.x, tr.y));
};
Game.prototype.updateCubes = function (dt) {
  for (var i = this.cubes.length - 1; i >= 0; i--) {
    var c = this.cubes[i];
    c.x += c.vx * dt; c.y += c.vy * dt;
    var dec = Math.exp(-4 * dt); c.vx *= dec; c.vy *= dec;
    var t = { x: c.x, y: c.y, r: 12 };
    this.resolve(t); c.x = t.x; c.y = t.y;
    var taken = false;
    for (var fi = 0; fi < this.fighters.length && !taken; fi++) {
      var f = this.fighters[fi];
      if (!f.alive) continue;
      if (dist2d(c.x, c.y, f.x, f.y) < f.r + 16) {
        this.cubes.splice(i, 1);
        var mult = this.mod.cubes || 1;
        f.cubes += mult; f.maxHp += 400 * mult; f.dmgMul += 0.1 * mult;
        f.hp = Math.min(f.maxHp, f.hp + Math.max(600, f.maxHp * 0.12) * mult);
        if (f === this.player) { this.st.cubes += mult; Sfx.cube(1); this.floatTxt(f.x, f.y - 44, '+' + mult + ' КУБ СИЛЫ', '#c77dff'); }
        else { Sfx.cube(this.volAt(f.x, f.y)); }
        this.burst(c.x, c.y, '#c77dff', 6, 130);
        taken = true;
      }
    }
  }
};
Game.prototype.updateGas = function (dt) {
  if (this.gas.lvl <= 0 || this.isTeam) return;
  var dps = 330 + 95 * this.gas.lvl;
  for (var i = 0; i < this.fighters.length; i++) {
    var f = this.fighters[i];
    if (!f.alive || !this.inGas(f.x, f.y)) continue;
    f.hp -= dps * dt; f.lastHurt = this.t;
    f.gasTick -= dt;
    if (f.gasTick <= 0) {
      f.gasTick = 0.5;
      this.floatTxt(f.x + rnd(-8, 8), f.y - 30, '-' + Math.round(dps / 2), '#9ef01a');
      this.burst(f.x, f.y, '#9ef01a', 2, 70);
    }
    if (f === this.player && f.hp > 0) { this.shake = Math.max(this.shake, 2); }
    if (f.hp <= 0) this.kill(f, null);
  }
};
Game.prototype.updateFx = function (dt) {
  for (var i = this.parts.length - 1; i >= 0; i--) {
    var p = this.parts[i];
    p.life -= dt;
    if (p.life <= 0) { this.parts.splice(i, 1); continue; }
    if (p.kind === 'beam' || p.kind === 'ring' || p.kind === 'slash') continue;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.grav) p.vy += p.grav * dt;
  }
  for (var j = this.floats.length - 1; j >= 0; j--) {
    var fl = this.floats[j];
    fl.life -= dt; fl.y -= 42 * dt;
    if (fl.life <= 0) this.floats.splice(j, 1);
  }
};
Game.prototype.updateCam = function (dt) {
  var tx, ty;
  if (this.player.alive || this.player.respawnT > 0) { tx = this.player.x; ty = this.player.y; }
  else {
    var ax = 0, ay = 0, n = 0;
    this.fighters.forEach(function (f) { if (f.alive) { ax += f.x; ay += f.y; n++; } });
    tx = n ? ax / n : this.cam.x; ty = n ? ay / n : this.cam.y;
  }
  this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 8);
  this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 8);
  var mapW = this.mw * T, mapH = this.mh * T, vW = this.w / this.scale, vH = this.h / this.scale;
  this.cam.x = vW >= mapW - 2 * T ? mapW / 2 : clamp(this.cam.x, vW / 2, mapW - vW / 2);
  this.cam.y = vH >= mapH - 2 * T ? mapH / 2 : clamp(this.cam.y, vH / 2, mapH - vH / 2);
  this.shake = Math.max(0, this.shake - dt * 26);
};
