/* ---- пули ---- */
Game.prototype.updateBullets = function (dt) {
  for (var i = this.bullets.length - 1; i >= 0; i--) {
    var b = this.bullets[i];
    if (b.lob) { this.updateLob(b, dt, i); continue; }
    var speed = Math.hypot(b.vx, b.vy);
    if (b.homing) {
      // самонаведение
      var tgt = null, td = 1e9;
      for (var ei = 0; ei < this.fighters.length; ei++) {
        var e = this.fighters[ei];
        if (!e.alive || e.team === b.team) continue;
        var d = dist2d(b.x, b.y, e.x, e.y);
        if (d < 10 * T && d < td) { td = d; tgt = e; }
      }
      if (tgt) {
        var want = angTo(b.x, b.y, tgt.x, tgt.y);
        var cur = Math.atan2(b.vy, b.vx);
        var diff = ((want - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        var turn = clamp(diff, -b.homing * dt, b.homing * dt);
        var na = cur + turn;
        b.vx = Math.cos(na) * speed; b.vy = Math.sin(na) * speed;
      }
      if (b.life != null) { b.life -= dt; if (b.life <= 0) { this.bullets.splice(i, 1); continue; } }
    }
    if (b.boomer && b.phase === 1) {
      // возвращение к владельцу
      var ow = b.owner;
      if (!ow || !ow.alive) { this.bullets.splice(i, 1); continue; }
      var want2 = angTo(b.x, b.y, ow.x, ow.y);
      var cur2 = Math.atan2(b.vy, b.vx);
      var diff2 = ((want2 - cur2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      var turn2 = clamp(diff2, -6 * dt, 6 * dt);
      var na2 = cur2 + turn2;
      b.vx = Math.cos(na2) * speed; b.vy = Math.sin(na2) * speed;
      if (dist2d(b.x, b.y, ow.x, ow.y) < 30) { this.bullets.splice(i, 1); continue; }
    }
    var stepLen = speed * dt;
    var steps = Math.max(1, Math.ceil(stepLen / 11));
    var dead = false;
    for (var s = 0; s < steps && !dead; s++) {
      b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
      b.trav += stepLen / steps;
      // стены
      if (!b.ghost) {
        var tx = Math.floor(b.x / T), ty = Math.floor(b.y / T);
        if (this.solidAt(tx, ty)) {
          if (tx <= 0 || ty <= 0 || tx >= this.mw - 1 || ty >= this.mh - 1) { dead = true; }
          else if (b.bounces > 0) {
            // отражение по оси
            var aheadX = this.solidAt(Math.floor((b.x + Math.sign(b.vx) * 8) / T), ty);
            var aheadY = this.solidAt(tx, Math.floor((b.y + Math.sign(b.vy) * 8) / T));
            if (aheadX) b.vx = -b.vx; if (aheadY) b.vy = -b.vy;
            if (!aheadX && !aheadY) { b.vx = -b.vx; b.vy = -b.vy; }
            b.bounces--;
            b.hitIds = {};
            this.burst(b.x, b.y, 'rgba(255,255,255,0.7)', 3, 80);
          }
          else if (b.breaks) { this.destroyWall(tx, ty); if (!b.pierce) dead = true; }
          else { dead = true; this.burst(b.x, b.y, 'rgba(255,220,150,0.9)', 3, 90); }
          if (dead) break;
        }
      } else {
        // призрачные сквозь стены, но не за границы
        if (b.x < T * .5 || b.y < T * .5 || b.x > this.mw * T - T * .5 || b.y > this.mh * T - T * .5) { dead = true; break; }
      }
      // ящики
      for (var bi = 0; bi < this.boxes.length && !dead; bi++) {
        var bx = this.boxes[bi];
        if (bx.alive && dist2d(b.x, b.y, bx.x, bx.y) < b.r + 21) {
          this.hitBox(bx, b.dmg * b.owner.dmgMul, b.owner);
          if (!b.pierce) dead = true;
        }
      }
      // турели
      if (!dead) for (var ti = 0; ti < this.turrets.length && !dead; ti++) {
        var tr = this.turrets[ti];
        if (tr.team !== b.team && !b.hitIds[tr.id] && dist2d(b.x, b.y, tr.x, tr.y) < b.r + tr.r) {
          if (b.heal && tr.team === b.team) continue;
          b.hitIds[tr.id] = 1;
          this.hitTurret(tr, b.dmg * b.owner.dmgMul);
          if (!b.pierce) dead = true;
        }
      }
      // бойцы
      if (!dead) for (var fi = 0; fi < this.fighters.length && !dead; fi++) {
        var f = this.fighters[fi];
        if (!f.alive || f === b.owner || b.hitIds[f.id]) continue;
        if (f.dash || f.leap) continue; // в рывке/прыжке не задеть
        if (dist2d(b.x, b.y, f.x, f.y) < b.r + f.r) {
          if (f.team === b.team) {
            if (b.heal && f !== b.owner) {
              b.hitIds[f.id] = 1;
              this.healHit(f, b.heal * b.owner.dmgMul, b.owner);
              if (!b.pierce) dead = true;
            }
            continue;
          }
          b.hitIds[f.id] = 1;
          this.applyHit(f, {
            dmg: b.dmg, dmgFar: b.dmgFar, trav: b.trav, maxDist: b.maxDist,
            owner: b.owner, knock: b.knock, ang: Math.atan2(b.vy, b.vx),
            burn: b.burn, slow: b.slow
          });
          if (!b.pierce) dead = true;
        }
      }
      if (!dead && b.trav >= b.maxDist) {
        if (b.boomer && b.phase !== 1) { b.phase = 1; b.hitIds = {}; b.trav = 0; b.maxDist = 1e9; }
        else dead = true;
      }
    }
    if (dead) this.bullets.splice(i, 1);
  }
};
Game.prototype.updateLob = function (b, dt, idx) {
  var speed = Math.hypot(b.vx, b.vy);
  var remain = dist2d(b.x, b.y, b.tx, b.ty);
  var step = speed * dt;
  if (remain <= step || remain < 4) {
    this.explodeLob(b);
    this.bullets.splice(idx, 1);
    return;
  }
  var a = angTo(b.x, b.y, b.tx, b.ty);
  b.vx = Math.cos(a) * speed; b.vy = Math.sin(a) * speed;
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.trav += step;
  b.prog = dist2d(b.sx, b.sy, b.x, b.y) / Math.max(1, dist2d(b.sx, b.sy, b.tx, b.ty));
};
Game.prototype.explodeLob = function (b) {
  var self = this;
  var x = b.tx, y = b.ty, r = b.aoe || 55;
  this.parts.push({ kind: 'ring', x: x, y: y, life: .4, maxLife: .4, size: r * .5, color: b.superB ? '#ffd23f' : '#ff9b3d' });
  this.burst(x, y, b.superB ? '#ffd23f' : '#ff9b3d', 12, 220);
  this.burst(x, y, 'rgba(255,255,255,0.8)', 6, 150);
  Sfx.boxBreak(this.volAt(x, y));
  if (b.owner === this.player) this.shake = Math.max(this.shake, 5);
  var dmg = b.dmg * b.owner.dmgMul * (this.mod.dmg || 1);
  this.fighters.forEach(function (f) {
    if (!f.alive || f === b.owner || f.team === b.team) return;
    if (f.dash || f.leap) return;
    var d = dist2d(x, y, f.x, f.y);
    if (d < r + f.r) {
      var k = lerp(1, .45, clamp(d / r, 0, 1));
      self.applyHit(f, { dmg: dmg * k, owner: b.owner, knock: b.knock || 120, ang: angTo(x, y, f.x, f.y) });
    }
  });
  this.turrets.forEach(function (tr) {
    if (tr.team === b.team) return;
    if (dist2d(x, y, tr.x, tr.y) < r + tr.r) self.hitTurret(tr, dmg);
  });
  this.boxes.forEach(function (bx) {
    if (bx.alive && dist2d(x, y, bx.x, bx.y) < r + 21) self.hitBox(bx, dmg, b.owner);
  });
  if (b.field) {
    this.fields.push({ x: x, y: y, r: b.field.type === 'poison' ? 70 : 70, type: b.field.type, dps: b.field.dps, life: b.field.life, owner: b.owner, team: b.team, tickT: 0, slowPct: b.field.slowPct || 0 });
  }
};
