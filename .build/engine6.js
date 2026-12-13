/* ---- рендер ---- */
Game.prototype.render = function () {
  var ctx = this.ctx, w = this.w, h = this.h;
  ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  ctx.fillStyle = '#0a1a10';
  ctx.fillRect(0, 0, w, h);

  var s = this.scale;
  var shx = this.shake ? rnd(-1, 1) * this.shake : 0, shy = this.shake ? rnd(-1, 1) * this.shake : 0;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(s, s);
  ctx.translate(-this.cam.x + shx, -this.cam.y + shy);
  var mapW = this.mw * T, mapH = this.mh * T;

  ctx.drawImage(this.staticCv, 0, 0);
  // тьма за картой
  ctx.fillStyle = 'rgba(6,12,8,0.85)';
  ctx.fillRect(-2000, -2000, 2000, mapH + 4000);
  ctx.fillRect(mapW, -2000, 2000, mapH + 4000);
  ctx.fillRect(0, -2000, mapW, 2000);
  ctx.fillRect(0, mapH, mapW, 2000);

  // зоны ворот
  if (this.ball) this.drawGoals(ctx);
  // поля
  this.drawFields(ctx);
  // кристаллы и кубы
  for (var c = 0; c < this.gems.length; c++) this.drawGem(ctx, this.gems[c]);
  for (var q = 0; q < this.cubes.length; q++) this.drawCube(ctx, this.cubes[q]);

  // прицел игрока
  if (this.player.alive && this.state === 'play' && !this.paused) this.drawAim(ctx);

  // стены (полу-3D грани) — до сущностей
  ctx.drawImage(this.wallCv, 0, 0);

  // сущности с сортировкой по y (полу-3D)
  var ents = [];
  for (var i = 0; i < this.boxes.length; i++) if (this.boxes[i].alive) ents.push(this.boxes[i]);
  for (var f = 0; f < this.fighters.length; f++) if (this.fighters[f].alive) ents.push(this.fighters[f]);
  for (var t = 0; t < this.turrets.length; t++) ents.push(this.turrets[t]);
  if (this.ball) ents.push(this.ball);
  ents.sort(function (a, b) { return a.y - b.y; });
  for (var e = 0; e < ents.length; e++) {
    var en = ents[e];
    if (en.isTurret) this.drawTurret(ctx, en);
    else if (en.brawler) this.drawFighter(ctx, en);
    else if (en.holder !== undefined) this.drawBall(ctx, en);
    else this.drawBox(ctx, en);
  }

  // кусты поверх
  ctx.globalAlpha = 0.93;
  ctx.drawImage(this.bushCv, 0, 0);
  ctx.globalAlpha = 1;
  if (this.player.alive && this.player.inBush) {
    ctx.globalAlpha = 0.55;
    this.drawFighter(ctx, this.player);
    ctx.globalAlpha = 1;
  }

  // пули
  for (var b = 0; b < this.bullets.length; b++) this.drawBullet(ctx, this.bullets[b]);

  // туман
  this.drawGas(ctx);

  // частицы и цифры
  this.drawParts(ctx);
  for (var fl = 0; fl < this.floats.length; fl++) {
    var F = this.floats[fl];
    ctx.globalAlpha = clamp(F.life / 0.35, 0, 1);
    txt(ctx, F.txt, F.x, F.y, 17, F.color);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  this.drawScreenUI(ctx);

  // виньетка
  if (!this._vig || this._vigW !== w || this._vigH !== h) {
    var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.4)');
    this._vig = g; this._vigW = w; this._vigH = h;
  }
  ctx.fillStyle = this._vig;
  ctx.fillRect(0, 0, w, h);

  if (this.state === 'count') {
    ctx.fillStyle = 'rgba(4,10,8,0.45)';
    ctx.fillRect(0, 0, w, h);
    var n = Math.max(1, Math.ceil(this.cd));
    var frac = this.cd - Math.floor(this.cd);
    var sc = 1 + (1 - frac) * 0.4;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(sc, sc);
    txt(ctx, String(n), 0, 0, 120, '#ffd23f', 'center', '900');
    ctx.restore();
    txt(ctx, 'Приготовься!', w / 2, h / 2 + 90, 22, '#e7eefc');
  }
  if (this.goFlash > 0 && this.state === 'play') {
    ctx.globalAlpha = clamp(this.goFlash / 0.5, 0, 1);
    txt(ctx, 'В БОЙ!', w / 2, h * 0.3, 64, '#ffd23f', 'center', '900');
    ctx.globalAlpha = 1;
  }
  if (this.goalFlash > 0) {
    ctx.globalAlpha = clamp(this.goalFlash, 0, 1) * .8;
    txt(ctx, '⚽ ГОООЛ!', w / 2, h * 0.35, 58, '#ffd23f', 'center', '900');
    ctx.globalAlpha = 1;
  }
  if (this.freezeT > 0 && this.goalFlash <= 0) {
    txt(ctx, 'Мяч в центре...', w / 2, h * 0.35, 26, '#e7eefc');
  }
};
Game.prototype.drawFighter = function (ctx, f) {
  var isP = f === this.player;
  var ally = this.isTeam && f.team === 0;
  var vis = isP || !f.inBush || f.revealT > 0 || !this.player.alive || dist2d(f.x, f.y, this.player.x, this.player.y) < 2.4 * T;
  if (!vis) return;
  var alpha = 1;
  if (f.invisT > 0) alpha = isP ? 0.4 : 0.12;
  var yOff = f.z || 0;
  // командное кольцо
  if (this.isTeam) {
    ctx.beginPath(); ctx.arc(f.x, f.y + f.r * .82, f.r * 1.08, 0, 7);
    ctx.strokeStyle = ally ? 'rgba(89,179,255,0.8)' : 'rgba(255,109,139,0.8)';
    ctx.lineWidth = 3.5; ctx.stroke();
  } else if (isP) {
    ctx.beginPath(); ctx.arc(f.x, f.y + f.r * .82, f.r * 1.08, 0, 7);
    ctx.strokeStyle = 'rgba(255,210,63,0.8)'; ctx.lineWidth = 3; ctx.stroke();
  }
  drawBody(ctx, f.x, f.y - yOff, f.r, f.brawler, f.aim, {
    t: this.t + f.seed, moving: f.moving, seed: f.seed * 10, pal: f.pal,
    flash: f.hitFlash, alpha: alpha
  });
  // статусы
  if (f.stunT > 0) {
    ctx.fillStyle = 'rgba(159,220,255,0.5)';
    rr(ctx, f.x - f.r * .9, f.y - f.r * 1.8, f.r * 1.8, f.r * 1.9, 6); ctx.fill();
  }
  if (f.slowT > 0) {
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r + 6, 0, 7);
    ctx.strokeStyle = 'rgba(159,220,255,0.5)'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  if (f.superC >= 100 && alpha > .9) {
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r + 9 + Math.sin(this.t * 6) * 2, 0, 7);
    ctx.strokeStyle = 'rgba(255,210,63,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  // имя
  var nmCol = isP ? '#ffd23f' : (this.isTeam ? (ally ? '#9fd6ff' : '#ffb1c1') : '#ffffff');
  txt(ctx, isP ? 'ТЫ' : f.name, f.x, f.y - f.r - 26, 13, nmCol);
  // полоса HP
  var bw = 50, bh = 7, bx = f.x - bw / 2, by = f.y - f.r - 18;
  ctx.fillStyle = 'rgba(8,14,26,0.85)';
  rr(ctx, bx - 1.5, by - 1.5, bw + 3, bh + 3, 4); ctx.fill();
  var frac = clamp(f.hp / f.maxHp, 0, 1);
  ctx.fillStyle = isP ? '#6fe26f' : (this.isTeam ? (ally ? '#59b3ff' : '#ff6b6b') : '#ff6b6b');
  if (frac > 0) { rr(ctx, bx, by, Math.max(3, bw * frac), bh, 3); ctx.fill(); }
  for (var hp = 1000; hp < f.maxHp; hp += 1000) {
    var px = bx + bw * hp / f.maxHp;
    ctx.fillStyle = 'rgba(8,14,26,0.6)';
    ctx.fillRect(px, by, 1.5, bh);
  }
  // кристаллы
  if (f.gems > 0) {
    var gx = f.x - 30, gy = f.y - f.r - 21;
    ctx.fillStyle = '#59b3ff';
    ctx.beginPath();
    ctx.moveTo(gx, gy - 5); ctx.lineTo(gx + 4, gy); ctx.lineTo(gx, gy + 5); ctx.lineTo(gx - 4, gy);
    ctx.closePath(); ctx.fill();
    txt(ctx, String(f.gems), gx + 12, gy, 12, '#bfe3ff');
  }
  // кубы
  if (f.cubes > 0) {
    var kx = f.x + (f.gems > 0 ? -30 : 30), ky = f.y - f.r - 21;
    if (f.gems > 0) { kx = f.x + 30; }
    ctx.fillStyle = '#c77dff';
    rr(ctx, kx - 4, ky - 4, 8, 8, 2); ctx.fill();
    txt(ctx, String(f.cubes), kx + 12, ky, 12, '#e2c6ff');
  }
  // патроны игрока
  if (isP) {
    for (var a = 0; a < 3; a++) {
      var axx = f.x - 27 + a * 19, ayy = f.y + f.r + 10;
      ctx.fillStyle = 'rgba(8,14,26,0.8)';
      rr(ctx, axx - 1, ayy - 1, 18, 7, 2.5); ctx.fill();
      var fill = clamp(f.ammo - a, 0, 1);
      if (fill > 0) {
        ctx.fillStyle = fill >= 1 ? '#ffb020' : '#8c6b2f';
        rr(ctx, axx, ayy, 16 * fill, 5, 2); ctx.fill();
      }
    }
  }
};
Game.prototype.drawTurret = function (ctx, tr) {
  var ally = tr.team === 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(tr.x, tr.y + 12, 15, 7, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(tr.x, tr.y - 4); ctx.rotate(tr.ang);
  ctx.fillStyle = '#3d4657';
  rr(ctx, 4, -5, 18, 10, 3); ctx.fill();
  ctx.restore();
  var g = ctx.createRadialGradient(tr.x - 5, tr.y - 10, 3, tr.x, tr.y - 4, 16);
  g.addColorStop(0, '#8b98ad'); g.addColorStop(1, '#39435c');
  ctx.beginPath(); ctx.arc(tr.x, tr.y - 4, 15, 0, 7);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = ally ? '#59b3ff' : '#ff6d8b'; ctx.stroke();
  ctx.strokeStyle = '#59e3ff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(tr.x, tr.y - 16); ctx.lineTo(tr.x, tr.y - 24); ctx.stroke();
  ctx.fillStyle = '#59e3ff';
  ctx.beginPath(); ctx.arc(tr.x, tr.y - 25, 3 + Math.sin(this.t * 6) * 1, 0, 7); ctx.fill();
  // hp
  ctx.fillStyle = 'rgba(8,14,26,0.85)';
  rr(ctx, tr.x - 16, tr.y - 34, 32, 5, 2); ctx.fill();
  ctx.fillStyle = ally ? '#59b3ff' : '#ff6b6b';
  if (tr.hp > 0) { rr(ctx, tr.x - 15, tr.y - 33, 30 * clamp(tr.hp / tr.maxHp, 0, 1), 3, 1.5); ctx.fill(); }
};
Game.prototype.drawBox = function (ctx, b) {
  var pulse = 0.25 + 0.12 * Math.sin(this.t * 3 + b.ph);
  ctx.beginPath(); ctx.arc(b.x, b.y, 30, 0, 7);
  ctx.fillStyle = 'rgba(199,125,255,' + pulse + ')'; ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 14, 22, 9, 0, 0, 7); ctx.fill();
  var g = ctx.createLinearGradient(b.x - 20, b.y - 32, b.x + 20, b.y + 12);
  g.addColorStop(0, '#c98a3d'); g.addColorStop(1, '#8a5a2a');
  ctx.fillStyle = '#6e4419';
  rr(ctx, b.x - 20, b.y - 26, 40, 40, 6); ctx.fill();
  ctx.fillStyle = g;
  rr(ctx, b.x - 17, b.y - 29, 34, 34, 5); ctx.fill();
  ctx.strokeStyle = '#5c3617'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(b.x - 16, b.y - 16); ctx.lineTo(b.x + 16, b.y - 16);
  ctx.moveTo(b.x - 16, b.y - 4); ctx.lineTo(b.x + 16, b.y - 4);
  ctx.moveTo(b.x, b.y - 28); ctx.lineTo(b.x, b.y + 6);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, b.x - 14, b.y - 27, 12, 6, 2); ctx.fill();
  if (b.hp < b.maxHp) {
    ctx.fillStyle = 'rgba(8,14,26,0.85)';
    rr(ctx, b.x - 21, b.y - 42, 42, 7, 3); ctx.fill();
    ctx.fillStyle = '#c77dff';
    rr(ctx, b.x - 20, b.y - 41, 40 * clamp(b.hp / b.maxHp, 0, 1), 5, 2.5); ctx.fill();
  }
};
Game.prototype.drawCube = function (ctx, c) {
  var sc = Math.abs(Math.sin(this.t * 2.4 + c.ph));
  var yb = Math.sin(this.t * 2 + c.ph) * 4;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 8, 10, 4, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(c.x, c.y - 6 + yb, 15, 0, 7);
  ctx.fillStyle = 'rgba(199,125,255,0.3)'; ctx.fill();
  ctx.save();
  ctx.translate(c.x, c.y - 6 + yb);
  ctx.scale(0.35 + sc * 0.65, 1);
  var g = ctx.createLinearGradient(-8, -8, 8, 8);
  g.addColorStop(0, '#e2b0ff'); g.addColorStop(1, '#9b4dff');
  ctx.fillStyle = g;
  rr(ctx, -8, -8, 16, 16, 4); ctx.fill();
  ctx.strokeStyle = '#8d3ff5'; ctx.lineWidth = 2;
  rr(ctx, -8, -8, 16, 16, 4); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  rr(ctx, -4, -6, 5, 5, 2); ctx.fill();
  ctx.restore();
};
Game.prototype.drawGem = function (ctx, g) {
  var yb = Math.sin(this.t * 2.4 + g.ph) * 5;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(g.x, g.y + 7, 9, 4, 0, 0, 7); ctx.fill();
  ctx.save();
  ctx.translate(g.x, g.y - 4 + yb);
  var gr = ctx.createLinearGradient(0, -9, 0, 9);
  gr.addColorStop(0, '#bfe3ff'); gr.addColorStop(.5, '#59b3ff'); gr.addColorStop(1, '#1559b8');
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.moveTo(0, -10); ctx.lineTo(7, -2); ctx.lineTo(0, 10); ctx.lineTo(-7, -2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0d3d85'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(3, -3); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
};
Game.prototype.drawBall = function (ctx, b) {
  var hold = !!b.holder;
  var speed = Math.hypot(b.vx, b.vy);
  var yb = hold ? 0 : Math.abs(Math.sin(this.t * (4 + speed / 300))) * clamp(speed / 300, 0, 1) * 8;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 9, 11, 5, 0, 0, 7); ctx.fill();
  var y = b.y - 6 - yb;
  var g = ctx.createRadialGradient(b.x - 4, y - 4, 2, b.x, y, 12);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c8d2e0');
  ctx.beginPath(); ctx.arc(b.x, y, 12, 0, 7);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#28303e'; ctx.stroke();
  ctx.fillStyle = '#28303e';
  ctx.beginPath(); ctx.arc(b.x, y, 4, 0, 7); ctx.fill();
  [[8, -6], [-8, -6], [8, 6], [-8, 6]].forEach(function (p) {
    ctx.beginPath(); ctx.arc(b.x + p[0], y + p[1], 2.4, 0, 7); ctx.fill();
  });
  if (hold) {
    ctx.beginPath(); ctx.arc(b.x, y, 15 + Math.sin(this.t * 5) * 2, 0, 7);
    ctx.strokeStyle = 'rgba(255,210,63,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  }
};
Game.prototype.drawGoals = function (ctx) {
  var cx = this.center.x, w = 3 * T;
  // верхние ворота (цель команды игрока)
  var g1 = ctx.createLinearGradient(0, 0, 0, T);
  g1.addColorStop(0, 'rgba(89,179,255,0.4)'); g1.addColorStop(1, 'rgba(89,179,255,0.05)');
  ctx.fillStyle = g1;
  ctx.fillRect(cx - w / 2, T * .15, w, T * .85);
  // нижние
  var g2 = ctx.createLinearGradient(0, this.mh * T - T, 0, this.mh * T);
  g2.addColorStop(0, 'rgba(255,109,139,0.05)'); g2.addColorStop(1, 'rgba(255,109,139,0.4)');
  ctx.fillStyle = g2;
  ctx.fillRect(cx - w / 2, (this.mh - 1) * T - T * .85, w, T * .85);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  ctx.strokeRect(cx - w / 2, T * .15, w, T * .85);
  ctx.strokeRect(cx - w / 2, (this.mh - 1) * T - T * .85, w, T * .85);
};
Game.prototype.drawFields = function (ctx) {
  for (var i = 0; i < this.fields.length; i++) {
    var fd = this.fields[i];
    var a = clamp(fd.life / 1.5, 0, 1);
    ctx.globalAlpha = a;
    if (fd.type === 'fire') {
      var n = 5;
      for (var k = 0; k < n; k++) {
        var fr = hash2(fd.x + k * 31, Math.floor(this.t * 6) + k);
        var fx = fd.x + (hash2(k, 7) - .5) * fd.r * 1.4, fy = fd.y + (hash2(k, 13) - .5) * fd.r * 1.2;
        var g = ctx.createRadialGradient(fx, fy, 2, fx, fy, 18 + fr * 14);
        g.addColorStop(0, 'rgba(255,240,150,0.9)'); g.addColorStop(.6, 'rgba(255,120,50,0.55)'); g.addColorStop(1, 'rgba(255,60,20,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(fx, fy, 18 + fr * 14, 0, 7); ctx.fill();
      }
    } else if (fd.type === 'poison') {
      var g3 = ctx.createRadialGradient(fd.x, fd.y, fd.r * .2, fd.x, fd.y, fd.r);
      g3.addColorStop(0, 'rgba(120,255,80,0.45)'); g3.addColorStop(1, 'rgba(60,160,40,0.05)');
      ctx.fillStyle = g3;
      ctx.beginPath(); ctx.arc(fd.x, fd.y, fd.r, 0, 7); ctx.fill();
      for (var p = 0; p < 6; p++) {
        var pr = hash2(p * 17, Math.floor(this.t * 3));
        ctx.fillStyle = 'rgba(160,255,120,0.4)';
        ctx.beginPath(); ctx.arc(fd.x + (hash2(p, 3) - .5) * fd.r * 1.5, fd.y + (hash2(p, 5) - .5) * fd.r * 1.5, 6 + pr * 8, 0, 7); ctx.fill();
      }
    } else if (fd.type === 'ice') {
      var g4 = ctx.createRadialGradient(fd.x, fd.y, fd.r * .2, fd.x, fd.y, fd.r);
      g4.addColorStop(0, 'rgba(200,240,255,0.55)'); g4.addColorStop(1, 'rgba(120,200,255,0.08)');
      ctx.fillStyle = g4;
      ctx.beginPath(); ctx.arc(fd.x, fd.y, fd.r, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(220,245,255,0.5)'; ctx.lineWidth = 2;
      for (var sI = 0; sI < 5; sI++) {
        var sx = fd.x + (hash2(sI, 11) - .5) * fd.r * 1.4, sy = fd.y + (hash2(sI, 19) - .5) * fd.r * 1.2;
        ctx.beginPath(); ctx.moveTo(sx - 7, sy); ctx.lineTo(sx + 7, sy); ctx.moveTo(sx, sy - 7); ctx.lineTo(sx, sy + 7);
        ctx.stroke();
      }
    } else if (fd.type === 'heal') {
      var g5 = ctx.createRadialGradient(fd.x, fd.y, fd.r * .2, fd.x, fd.y, fd.r);
      g5.addColorStop(0, 'rgba(111,226,168,0.5)'); g5.addColorStop(1, 'rgba(60,180,120,0.05)');
      ctx.fillStyle = g5;
      ctx.beginPath(); ctx.arc(fd.x, fd.y, fd.r, 0, 7); ctx.fill();
      for (var hI = 0; hI < 4; hI++) {
        var hy = fd.y + ((this.t * 30 + hI * 40) % 80) - 40;
        ctx.fillStyle = 'rgba(200,255,220,0.8)';
        rr(ctx, fd.x + (hash2(hI, 23) - .5) * fd.r - 2, hy - 7, 4, 14, 2); ctx.fill();
        rr(ctx, fd.x + (hash2(hI, 23) - .5) * fd.r - 7, hy - 2, 14, 4, 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
};
Game.prototype.drawBullet = function (ctx, b) {
  if (b.lob) {
    var h = Math.sin(clamp(b.prog || 0, 0, 1) * Math.PI) * 55;
    var y = b.y - h;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 4, b.r * (1 - h / 130), b.r * .4 * (1 - h / 130), 0, 0, 7); ctx.fill();
    var g = ctx.createRadialGradient(b.x - 3, y - 3, 1, b.x, y, b.r + 2);
    g.addColorStop(0, '#fff'); g.addColorStop(1, b.color);
    ctx.beginPath(); ctx.arc(b.x, y, b.r + 2, 0, 7);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(6,10,18,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    return;
  }
  var ang = Math.atan2(b.vy, b.vx);
  var dx = Math.cos(ang), dy = Math.sin(ang);
  var col = b.color || '#fff29a';
  ctx.lineCap = 'round';
  if (b.ghost) {
    ctx.globalAlpha = .8;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(b.x, b.y - 6, b.r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(207,227,255,0.35)';
    ctx.beginPath(); ctx.arc(b.x - dx * 14, b.y - 6 - dy * 14, b.r * .7, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  if (b.boomer) {
    ctx.save();
    ctx.translate(b.x, b.y - 4);
    ctx.rotate(this.t * 14);
    ctx.fillStyle = col;
    rr(ctx, -10, -4, 20, 8, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    rr(ctx, -10, -4, 8, 3, 2); ctx.fill();
    ctx.restore();
    return;
  }
  ctx.strokeStyle = b.superB ? 'rgba(255,210,63,0.4)' : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = b.r * 2.4;
  ctx.beginPath(); ctx.moveTo(b.x - dx * 16, b.y - dy * 16); ctx.lineTo(b.x + dx * 6, b.y + dy * 6); ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = b.r * 1.4;
  ctx.beginPath(); ctx.moveTo(b.x - dx * 10, b.y - dy * 10); ctx.lineTo(b.x + dx * 5, b.y + dy * 5); ctx.stroke();
};
Game.prototype.drawGas = function (ctx) {
  var l = this.gas.lvl;
  if (l <= 0 || this.isTeam) return;
  var mapW = this.mw * T, mapH = this.mh * T, gx = l * T;
  ctx.fillStyle = 'rgba(115,235,95,0.16)';
  ctx.fillRect(0, 0, gx, mapH);
  ctx.fillRect(mapW - gx, 0, gx, mapH);
  ctx.fillRect(gx, 0, mapW - 2 * gx, gx);
  ctx.fillRect(gx, mapH - gx, mapW - 2 * gx, gx);
  ctx.strokeStyle = 'rgba(150,255,120,0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(gx, gx, mapW - 2 * gx, mapH - 2 * gx);
  ctx.fillStyle = 'rgba(150,255,120,0.1)';
  for (var i = 0; i < 26; i++) {
    var h = hash2(i, Math.floor(this.t * 1.5));
    var side = i % 4, along = (hash2(i * 3, 7) + this.t * 0.05) % 1;
    var depth = h * 60, cx, cy;
    if (side === 0) { cx = along * mapW; cy = gx - depth; }
    else if (side === 1) { cx = mapW - gx + depth; cy = along * mapH; }
    else if (side === 2) { cx = (1 - along) * mapW; cy = mapH - gx + depth; }
    else { cx = gx - depth; cy = (1 - along) * mapH; }
    ctx.beginPath(); ctx.arc(cx, cy, 22 + h * 34, 0, 7); ctx.fill();
  }
};
Game.prototype.drawParts = function (ctx) {
  for (var i = 0; i < this.parts.length; i++) {
    var p = this.parts[i];
    var a = clamp(p.life / p.maxLife, 0, 1);
    if (p.kind === 'beam') {
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 14 * a + 2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x1, p.y1); ctx.lineTo(p.x2, p.y2); ctx.stroke();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 5 * a + 1;
      ctx.beginPath(); ctx.moveTo(p.x1, p.y1); ctx.lineTo(p.x2, p.y2); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (p.kind === 'ring') {
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, (1 - a) * 60 + 10, 0, 7); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (p.kind === 'slash') {
      ctx.globalAlpha = a;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.len * .8, p.ang - .9, p.ang + .9);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.kind === 'square') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 5); ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a + 1, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  }
};
Game.prototype.drawAim = function (ctx) {
  var p = this.player;
  var aiming = (this.sticks.aim && Math.hypot(this.sticks.aim.dx, this.sticks.aim.dy) > 12) ||
    (this.sticks.super && Math.hypot(this.sticks.super.dx, this.sticks.super.dy) > 12) ||
    (this.mouse.down && !IS_TOUCH);
  if (!aiming) return;
  var isSuper = !!this.sticks.super;
  var col = isSuper ? 'rgba(255,210,63,' : 'rgba(255,255,255,';
  var B = p.brawler, range = (isSuper ? (B.super.range || B.range) : B.range) * T;
  var spread = !isSuper && B.atk.pellets > 3 ? (B.atk.spread || .1) : (isSuper && B.super.pellets > 3 ? B.super.spread : 0);
  var a = p.aim;
  if (B.atk.type === 'lob' || (isSuper && ['barrage', 'megabomb', 'freeze', 'cloud'].indexOf(B.super.type) >= 0)) {
    var d = Math.min(range, this.aimLobDist(p, a, range));
    var tx = p.x + Math.cos(a) * d, ty = p.y + Math.sin(a) * d;
    ctx.strokeStyle = col + '0.7)';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);
    var aimR = isSuper ? (B.super.aoe || B.super.r || 60) : B.atk.aoe;
    ctx.beginPath(); ctx.arc(tx, ty, aimR * .9, 0, 7);
    ctx.strokeStyle = col + '0.85)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = col + '0.12)';
    ctx.beginPath(); ctx.arc(tx, ty, aimR * .9, 0, 7); ctx.fill();
    return;
  }
  if (B.atk.type === 'melee' && !isSuper) {
    ctx.fillStyle = col + '0.16)';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, (B.atk.arc || 2) * T, a - 1.1, a + 1.1);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (spread > 0) {
    ctx.fillStyle = col + '0.13)';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, range, a - spread / 2, a + spread / 2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = col + '0.3)';
    ctx.lineWidth = 10;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 30);
    ctx.lineTo(p.x + Math.cos(a) * range, p.y + Math.sin(a) * range);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  var ex = p.x + Math.cos(a) * range, ey = p.y + Math.sin(a) * range;
  ctx.fillStyle = col + '0.8)';
  ctx.save();
  ctx.translate(ex, ey); ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(12, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9);
  ctx.closePath(); ctx.fill();
  ctx.restore();
};
Game.prototype.drawScreenUI = function (ctx) {
  var w = this.w, h = this.h, p = this.player;
  if (IS_TOUCH) {
    var defs = [{ x: 110, y: h - 110 }, { x: w - 110, y: h - 110 }];
    if (!this.sticks.move) this.drawStickGhost(ctx, defs[0].x, defs[0].y, 'rgba(255,255,255,0.22)');
    if (!this.sticks.aim) this.drawStickGhost(ctx, defs[1].x, defs[1].y, 'rgba(255,110,110,0.25)');
    var self = this;
    ['move', 'aim', 'super'].forEach(function (k) {
      var s = self.sticks[k];
      if (!s) return;
      var col = k === 'move' ? 'rgba(255,255,255,0.5)' : k === 'aim' ? 'rgba(255,120,120,0.8)' : 'rgba(255,210,63,0.9)';
      ctx.beginPath(); ctx.arc(s.ox, s.oy, 62, 0, 7);
      ctx.fillStyle = 'rgba(10,16,28,0.45)'; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(s.ox + s.dx, s.oy + s.dy, 30, 0, 7);
      ctx.fillStyle = k === 'super' ? '#ffd23f' : 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,14,26,0.6)'; ctx.lineWidth = 3; ctx.stroke();
    });
  }
  var b = this.superBtnPos();
  var charged = p.superC >= 100;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7);
  ctx.fillStyle = 'rgba(12,18,32,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 5, 0, 7); ctx.stroke();
  if (p.superC > 0) {
    ctx.strokeStyle = '#ffd23f';
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(p.superC / 100, 0, 1)); ctx.stroke();
  }
  var pl = 1 + (charged ? Math.sin(this.t * 8) * 0.07 : 0);
  ctx.save();
  ctx.translate(b.x, b.y); ctx.scale(pl, pl);
  ctx.beginPath();
  ctx.moveTo(4, -17); ctx.lineTo(-8, 3); ctx.lineTo(-1, 3); ctx.lineTo(-4, 17); ctx.lineTo(8, -3); ctx.lineTo(1, -3);
  ctx.closePath();
  ctx.fillStyle = charged ? '#ffd23f' : '#5a6478';
  ctx.fill();
  ctx.restore();
  txt(ctx, 'СУПЕР', b.x, b.y + b.r + 14, 11, charged ? '#ffd23f' : '#8fa3c8');
  if (!IS_TOUCH && this.state === 'play') {
    txt(ctx, 'SPACE / ПКМ', b.x, b.y - b.r - 12, 10, 'rgba(230,238,252,0.6)');
  }
  if (this.ball && this.ball.holder === p) {
    txt(ctx, '⚽ У ТЕБЯ МЯЧ — ЛКМ = УДАР', this.w / 2, this.h - 40, 15, '#ffd23f');
  }
};
Game.prototype.drawStickGhost = function (ctx, x, y, col) {
  ctx.beginPath(); ctx.arc(x, y, 56, 0, 7);
  ctx.strokeStyle = col; ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 9]); ctx.stroke(); ctx.setLineDash([]);
};

/* ---- HUD и цикл ---- */
Game.prototype.pushHud = function () {
  var alive = 0, enemiesAlive = 0;
  this.fighters.forEach(function (f) { if (f.alive) { alive++; if (f.team !== 0) enemiesAlive++; } });
  var gasIn = (this.gas.lvl > 0 ? Math.max(0, this.gas.next - this.t) : Math.max(0, this.gas.next - this.t));
  this.cbs.onHud({
    mode: this.mode, isTeam: this.isTeam, ranked: this.ranked,
    alive: alive, kills: this.player.kills, cubes: this.player.cubes, gems: this.player.gems,
    gasLvl: this.gas.lvl, gasIn: this.isTeam ? 0 : gasIn, t: this.t,
    timeLeft: this.timeLimit > 0 ? Math.max(0, this.timeLimit - this.t) : 0,
    score: this.score ? this.score.slice() : null,
    teamGems: this.teamGems.slice(), gemCountdown: this.gemCountdown, gemCdTeam: this.gemCdTeam,
    superC: this.player.superC, hp: Math.max(0, this.player.hp), maxHp: this.player.maxHp,
    respawnT: this.player.respawnT > 0 ? this.player.respawnT : 0,
    state: this.state, ended: this.ended, paused: this.paused,
    evName: this.opts.evName || null
  });
};
Game.prototype.frame = function (ts) {
  if (this.dead) return;
  this.raf = requestAnimationFrame(this._frameCb);
  var dt = (ts - this.last) / 1000;
  this.last = ts;
  if (!(dt > 0)) dt = 0.016;
  if (dt > 0.05) dt = 0.05;
  if (!this.paused) this.update(dt);
  this.render();
};
Game.prototype.start = function () {
  this.last = performance.now();
  this.pushHud();
  this.raf = requestAnimationFrame(this._frameCb);
};
Game.prototype.setPaused = function (v) {
  this.paused = v;
  if (!v) this.last = performance.now();
  Sfx.pause();
  this.pushHud();
};
