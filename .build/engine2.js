/* ---- ввод ---- */
Game.prototype.bindInput = function () {
  var self = this;
  this.keys = {};
  this.mouse = { x: this.w / 2, y: this.h / 2, down: false, active: !IS_TOUCH };
  this.sticks = { move: null, aim: null, super: null };
  this._onKD = function (e) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) e.preventDefault();
    if (self.keys[e.code]) return;
    self.keys[e.code] = true;
    if (e.code === 'Escape') { if (self.cbs.onEsc) self.cbs.onEsc(); return; }
    if (self.state !== 'play' || self.paused) return;
    if (e.code === 'Space') {
      if (self.ball && self.ball.holder === self.player) { self.kickBall(self.player, self.player.aim); return; }
      var mw = self.mouseWorld();
      self.attack(self.player, angTo(self.player.x, self.player.y, mw.x, mw.y), true);
    }
  };
  this._onKU = function (e) { delete self.keys[e.code]; };
  this._onBlur = function () { self.keys = {}; self.mouse.down = false; self.sticks = { move: null, aim: null, super: null }; };
  this._onMM = function (e) { self.mouse.x = e.clientX; self.mouse.y = e.clientY; self.mouse.active = true; };
  this._onMD = function (e) {
    if (self.state !== 'play' || self.paused) return;
    Sfx.ensure();
    if (e.button === 2) { self.playerAttackAt(self.player.aim, true); return; }
    if (e.button !== 0) return;
    var b = self.superBtnPos();
    if (self.inCircle(e.clientX, e.clientY, b.x, b.y, b.r + 6)) { self.playerAttackAt(self.player.aim, true); return; }
    self.mouse.down = true;
  };
  this._onMU = function (e) { if (e.button === 0) self.mouse.down = false; };
  this._onCM = function (e) { e.preventDefault(); };
  this._onTS = function (e) {
    e.preventDefault(); Sfx.ensure();
    if (self.paused) return;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i], x = t.clientX, y = t.clientY;
      var b = self.superBtnPos();
      if (self.state === 'play' && self.inCircle(x, y, b.x, b.y, b.r + 8)) {
        self.sticks.super = { id: t.identifier, ox: b.x, oy: b.y, dx: 0, dy: 0, t0: performance.now() };
      } else if (x > self.w * 0.44) {
        self.sticks.aim = { id: t.identifier, ox: x, oy: y, dx: 0, dy: 0, t0: performance.now() };
      } else {
        self.sticks.move = { id: t.identifier, ox: x, oy: y, dx: 0, dy: 0, t0: performance.now() };
      }
    }
  };
  this._onTM = function (e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i], x = t.clientX, y = t.clientY;
      ['move', 'aim', 'super'].forEach(function (k) {
        var s = self.sticks[k];
        if (s && s.id === t.identifier) {
          var dx = x - s.ox, dy = y - s.oy, mag = Math.hypot(dx, dy), mx = Math.min(mag, 64);
          if (mag > 0) { s.dx = dx / mag * mx; s.dy = dy / mag * mx; }
        }
      });
    }
  };
  this._onTE = function (e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      (function (tid) {
        ['move', 'aim', 'super'].forEach(function (k) {
          var s = self.sticks[k];
          if (!s || s.id !== tid) return;
          var mag = Math.hypot(s.dx, s.dy), dur = (performance.now() - s.t0) / 1000;
          var isSuper = k === 'super';
          if (self.state === 'play' && !self.paused && mag > 18) {
            self.playerAttackAt(Math.atan2(s.dy, s.dx), isSuper);
          } else if (self.state === 'play' && !self.paused && dur < 0.3) {
            self.autoAimAttack(isSuper);
          }
          self.sticks[k] = null;
        });
      })(t.identifier);
    }
  };
  this._onVC = function () { if (document.hidden && self.state === 'play' && !self.paused && !self.ended && self.cbs.onEsc) self.cbs.onEsc(); };
  window.addEventListener('keydown', this._onKD);
  window.addEventListener('keyup', this._onKU);
  window.addEventListener('blur', this._onBlur);
  window.addEventListener('mousemove', this._onMM);
  this.cv.addEventListener('mousedown', this._onMD);
  window.addEventListener('mouseup', this._onMU);
  this.cv.addEventListener('contextmenu', this._onCM);
  this.cv.addEventListener('touchstart', this._onTS, { passive: false });
  this.cv.addEventListener('touchmove', this._onTM, { passive: false });
  this.cv.addEventListener('touchend', this._onTE);
  this.cv.addEventListener('touchcancel', this._onTE);
  document.addEventListener('visibilitychange', this._onVC);
};
Game.prototype.playerAttackAt = function (ang, isSuper) {
  if (this.ball && this.ball.holder === this.player && !isSuper) { this.kickBall(this.player, ang); return; }
  this.attack(this.player, ang, isSuper);
};
Game.prototype.destroy = function () {
  this.dead = true;
  cancelAnimationFrame(this.raf);
  if (this.endTimer) { clearTimeout(this.endTimer); this.endTimer = null; }
  window.removeEventListener('keydown', this._onKD);
  window.removeEventListener('keyup', this._onKU);
  window.removeEventListener('blur', this._onBlur);
  window.removeEventListener('mousemove', this._onMM);
  this.cv.removeEventListener('mousedown', this._onMD);
  window.removeEventListener('mouseup', this._onMU);
  this.cv.removeEventListener('contextmenu', this._onCM);
  this.cv.removeEventListener('touchstart', this._onTS);
  this.cv.removeEventListener('touchmove', this._onTM);
  this.cv.removeEventListener('touchend', this._onTE);
  this.cv.removeEventListener('touchcancel', this._onTE);
  document.removeEventListener('visibilitychange', this._onVC);
};
Game.prototype.resize = function () {
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  this.w = window.innerWidth; this.h = window.innerHeight;
  this.cv.width = Math.round(this.w * dpr); this.cv.height = Math.round(this.h * dpr);
  this.cv.style.width = this.w + 'px'; this.cv.style.height = this.h + 'px';
  this.dpr = dpr;
  this.scale = clamp(Math.min(this.w, this.h) / (11.5 * T), 0.5, 2.4);
};
Game.prototype.mouseWorld = function () {
  return { x: (this.mouse.x - this.w / 2) / this.scale + this.cam.x, y: (this.mouse.y - this.h / 2) / this.scale + this.cam.y };
};
Game.prototype.inCircle = function (x, y, cx, cy, r) { return dist2d(x, y, cx, cy) <= r; };
Game.prototype.superBtnPos = function () {
  if (IS_TOUCH) return { x: this.w - 190, y: this.h - 92, r: 40 };
  return { x: this.w - 92, y: this.h - 92, r: 46 };
};

/* ---- слои карты ---- */
Game.prototype.buildLayers = function () {
  var w = this.mw * T, h = this.mh * T;
  var mk = function () { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  this.staticCv = mk(); this.bushCv = mk(); this.wallCv = mk();
  var s = this.staticCv.getContext('2d'), b = this.bushCv.getContext('2d'), wl = this.wallCv.getContext('2d');
  for (var y = 0; y < this.mh; y++) for (var x = 0; x < this.mw; x++) {
    drawFloorTile(s, x, y);
    if (this.m[y * this.mw + x] === BUSH) drawBushTile(b, x, y);
    if (this.m[y * this.mw + x] === WALL) drawWallTile(wl, x, y, y === this.mh - 1 || this.m[(y + 1) * this.mw + x] !== WALL);
  }
};
Game.prototype.destroyWall = function (tx, ty) {
  if (tx <= 0 || ty <= 0 || tx >= this.mw - 1 || ty >= this.mh - 1) return;
  if (this.m[ty * this.mw + tx] !== WALL) return;
  this.m[ty * this.mw + tx] = EMPTY;
  var wl = this.wallCv.getContext('2d');
  for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
    var x = tx + dx, y = ty + dy;
    if (x < 0 || y < 0 || x >= this.mw || y >= this.mh) continue;
    wl.clearRect(x * T - 2, y * T - 20, T + 4, T + 24);
    if (this.m[y * this.mw + x] === WALL) drawWallTile(wl, x, y, y === this.mh - 1 || this.m[(y + 1) * this.mw + x] !== WALL);
  }
  var wx = (tx + 0.5) * T, wy = (ty + 0.5) * T;
  this.burst(wx, wy, '#c8873e', 8, 170, 'square');
  this.burst(wx, wy, '#8a5a2a', 5, 120, 'square');
};

/* ---- геометрия ---- */
Game.prototype.tileAt = function (px, py) {
  var tx = Math.floor(px / T), ty = Math.floor(py / T);
  if (tx < 0 || ty < 0 || tx >= this.mw || ty >= this.mh) return WALL;
  return this.m[ty * this.mw + tx];
};
Game.prototype.solidAt = function (tx, ty) {
  if (tx < 0 || ty < 0 || tx >= this.mw || ty >= this.mh) return true;
  return this.m[ty * this.mw + tx] === WALL;
};
Game.prototype.resolve = function (f) {
  for (var pass = 0; pass < 2; pass++) {
    var t0x = Math.floor((f.x - f.r) / T), t1x = Math.floor((f.x + f.r) / T);
    var t0y = Math.floor((f.y - f.r) / T), t1y = Math.floor((f.y + f.r) / T);
    for (var ty = t0y; ty <= t1y; ty++) for (var tx = t0x; tx <= t1x; tx++) {
      if (!this.solidAt(tx, ty)) continue;
      var nx = clamp(f.x, tx * T, (tx + 1) * T), ny = clamp(f.y, ty * T, (ty + 1) * T);
      var dx = f.x - nx, dy = f.y - ny, d = Math.hypot(dx, dy);
      if (d === 0) {
        var cx = tx * T + T / 2, cy = ty * T + T / 2;
        var ox = T / 2 + f.r - Math.abs(f.x - cx), oy = T / 2 + f.r - Math.abs(f.y - cy);
        if (ox < oy) f.x += (f.x > cx ? ox : -ox); else f.y += (f.y > cy ? oy : -oy);
      } else if (d < f.r) { f.x = nx + dx / d * f.r; f.y = ny + dy / d * f.r; }
    }
    for (var i = 0; i < this.boxes.length; i++) {
      var bx = this.boxes[i];
      if (!bx.alive) continue;
      var ddx = f.x - bx.x, ddy = f.y - bx.y, dd = Math.hypot(ddx, ddy), min = f.r + 21;
      if (dd < min && dd > 0) { f.x = bx.x + ddx / dd * min; f.y = bx.y + ddy / dd * min; }
    }
  }
  f.x = clamp(f.x, T + f.r, this.mw * T - T - f.r);
  f.y = clamp(f.y, T + f.r, this.mh * T - T - f.r);
};
Game.prototype.los = function (x1, y1, x2, y2) {
  var d = dist2d(x1, y1, x2, y2), steps = Math.ceil(d / 20);
  for (var i = 1; i < steps; i++) {
    var x = lerp(x1, x2, i / steps), y = lerp(y1, y2, i / steps);
    if (this.tileAt(x, y) === WALL) return false;
  }
  return true;
};
Game.prototype.inGas = function (x, y) {
  var l = this.gas.lvl; if (l <= 0) return false;
  return x < l * T || x > (this.mw - l) * T || y < l * T || y > (this.mh - l) * T;
};
Game.prototype.visible = function (f, e) {
  return !e.inBush || e.revealT > 0 || dist2d(f.x, f.y, e.x, e.y) < 2.4 * T;
};
Game.prototype.canSee = function (f, e) { // для ИИ: невидимость Призрака
  if (e.invisT > 0 && dist2d(f.x, f.y, e.x, e.y) > 2.2 * T) return false;
  return this.visible(f, e);
};
Game.prototype.volAt = function (x, y) {
  return clamp(1 - dist2d(x, y, this.player.x, this.player.y) / (14 * T), 0, 1);
};

/* ---- эффекты ---- */
Game.prototype.burst = function (x, y, color, n, speed, kind) {
  if (this.parts.length > 420) return;
  for (var i = 0; i < n; i++) {
    var a = rnd(0, 6.28), s = rnd(speed * 0.3, speed);
    this.parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.3, 0.65), maxLife: 0.65, size: rnd(3, 7), color: color, kind: kind || 'circle', grav: 0 });
  }
};
Game.prototype.floatTxt = function (x, y, s, color) {
  this.floats.push({ x: x, y: y, txt: s, color: color || '#fff', life: 0.9 });
};
