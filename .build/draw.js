/* ============ ПОЛУ-3D РЕНДЕР ============ */
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function txt(ctx, s, x, y, size, color, align, weight) {
  ctx.font = (weight || '800') + ' ' + size + 'px system-ui,Segoe UI,Roboto,Arial';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(2, size / 7);
  ctx.strokeStyle = 'rgba(6,10,18,0.85)';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
function shade(hex, k) { // k>0 светлее, k<0 темнее
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  function ch(c) { return clamp(Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k)), 0, 255); }
  return 'rgb(' + ch(r) + ',' + ch(g) + ',' + ch(b) + ')';
}
function hueShift(hex, deg) {
  var n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) {
    var d = mx - mn;
    s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0));
    else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    h /= 6;
  }
  h = (h + deg / 360 + 1) % 1;
  var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  function f(t) { if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
  var R = Math.round(f(h + 1 / 3) * 255), G = Math.round(f(h) * 255), B = Math.round(f(h - 1 / 3) * 255);
  return '#' + ((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1);
}
function paletteOf(br, skinIdx) {
  var sk = (br.skins && br.skins[skinIdx]) || br.skins[0];
  if (!sk || (!sk.shift && !sk.tint)) return { color: br.color, dark: br.dark };
  var shift = sk.shift || 0;
  return { color: hueShift(br.color, shift), dark: hueShift(br.dark, shift) };
}

/* --- тайлы --- */
function drawFloorTile(ctx, tx, ty) {
  var x = tx * T, y = ty * T;
  ctx.fillStyle = (tx + ty) % 2 ? '#3f9d44' : '#39903e';
  ctx.fillRect(x, y, T, T);
  var h = hash2(tx, ty);
  if (h < 0.5) {
    ctx.fillStyle = 'rgba(0,40,0,0.14)';
    ctx.fillRect(x + 6 + h * 30, y + 8 + h * 26, 5, 3);
    ctx.fillRect(x + 30 - h * 20, y + 34 - h * 22, 4, 3);
  }
  if (h > 0.86) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x + 10 + h * 20, y + 12, 8, 2); }
}
function drawWallTile(ctx, tx, ty, openBelow) {
  var x = tx * T, y = ty * T, h = hash2(tx, ty);
  var HH = 14; // высота "3D" блока
  // тело (верх)
  var g = ctx.createLinearGradient(x, y - HH, x, y + T - HH);
  g.addColorStop(0, '#d99a50'); g.addColorStop(1, '#a8682f');
  ctx.fillStyle = '#6e4318';
  ctx.fillRect(x, y + T - HH, T, HH + 0);           // нижняя грань
  ctx.fillStyle = g;
  ctx.fillRect(x, y - HH, T, T);                    // верхняя грань
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x, y - HH, T, 8);
  ctx.strokeStyle = '#5c3617'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y - HH + 1, T - 2, T - 2 + HH);
  ctx.strokeStyle = 'rgba(92,54,23,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 8 + h * 10, y + 4); ctx.lineTo(x + 14 + h * 16, y + 12 + h * 12);
  if (h > 0.4) { ctx.moveTo(x + 30, y + 6 + h * 10); ctx.lineTo(x + 38, y + 16); }
  ctx.stroke();
  if (openBelow) { // лицевая грань на юге — эффект полу-3D
    var g2 = ctx.createLinearGradient(x, y + T - HH, x, y + T);
    g2.addColorStop(0, '#8a5a2a'); g2.addColorStop(1, '#5e3812');
    ctx.fillStyle = g2;
    ctx.fillRect(x, y + T - HH, T, HH);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, y + T - HH, T, 3);
  }
}
function drawBushTile(ctx, tx, ty) {
  var x = tx * T, y = ty * T, i, h;
  for (i = 0; i < 5; i++) {
    h = hash2(tx * 5 + i, ty * 3 + i * 7);
    var bx = x + 6 + h * 30, by = y + 6 + hash2(tx + i, ty * 9 + i) * 30, r = 13 + h * 9;
    var g = ctx.createRadialGradient(bx - r * .3, by - r * .4, r * .2, bx, by, r);
    g.addColorStop(0, i % 2 ? '#2a8f3f' : '#1c6b2f'); g.addColorStop(1, '#0f4d1e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(120,220,140,0.35)';
  for (i = 0; i < 3; i++) {
    h = hash2(tx * 13 + i, ty * 17 + i);
    ctx.beginPath(); ctx.arc(x + 10 + h * 28, y + 10 + hash2(tx * 7, ty + i * 11) * 28, 4.5, 0, 7); ctx.fill();
  }
}

/* --- оружие --- */
function drawWeapon(ctx, r, br) {
  var w = br.weapon;
  ctx.fillStyle = '#2c3646';
  ctx.strokeStyle = '#151b26'; ctx.lineWidth = 1.5;
  if (w === 'shotgun') { rr(ctx, r * .2, -r * .3, r * 1.35, r * .6, r * .12); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4a5870'; rr(ctx, r * 1.1, -r * .18, r * .35, r * .36, r * .06); ctx.fill(); }
  else if (w === 'smg') { rr(ctx, r * .25, -r * .22, r * 1.15, r * .44, r * .1); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4a5870'; rr(ctx, r * 1.2, -r * .1, r * .25, r * .2, r * .05); ctx.fill(); }
  else if (w === 'rifle') { rr(ctx, r * .2, -r * .14, r * 1.5, r * .28, r * .08); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#59e3ff'; ctx.beginPath(); ctx.arc(r * 1.45, 0, r * .12, 0, 7); ctx.fill(); }
  else if (w === 'cannon' || w === 'mortar') { rr(ctx, r * .1, -r * .38, r * 1.25, r * .76, r * .2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4a5870'; ctx.beginPath(); ctx.arc(r * .95, 0, r * .3, 0, 7); ctx.fill(); }
  else if (w === 'flamer') { rr(ctx, r * .25, -r * .2, r * 1.1, r * .4, r * .1); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff6a3d'; ctx.beginPath(); ctx.arc(r * 1.35, 0, r * .14, 0, 7); ctx.fill(); }
  else if (w === 'syringe') { rr(ctx, r * .3, -r * .09, r * 1.2, r * .18, r * .08); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#6fe2a8'; rr(ctx, r * 1.3, -r * .06, r * .3, r * .12, r * .05); ctx.fill(); }
  else if (w === 'claws') { ctx.fillStyle = '#e8ecf4'; [-.24, 0, .24].forEach(function(s) { ctx.beginPath(); ctx.moveTo(r * .5, s * r); ctx.lineTo(r * 1.25, s * r - r * .1); ctx.lineTo(r * .85, s * r + r * .1); ctx.closePath(); ctx.fill(); }); }
  else if (w === 'fists') { ctx.fillStyle = '#3d4657'; ctx.beginPath(); ctx.arc(r * 1.0, -r * .28, r * .34, 0, 7); ctx.arc(r * 1.0, r * .28, r * .34, 0, 7); ctx.fill(); }
  else if (w === 'icewand') { rr(ctx, r * .3, -r * .08, r * 1.2, r * .16, r * .07); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9fdcff'; ctx.beginPath(); ctx.moveTo(r * 1.55, 0); ctx.lineTo(r * 1.3, -r * .16); ctx.lineTo(r * 1.3, r * .16); ctx.closePath(); ctx.fill(); }
  else if (w === 'crossbow') { rr(ctx, r * .2, -r * .1, r * 1.1, r * .2, r * .08); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#a5f26f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r * 1.1, -r * .4); ctx.quadraticCurveTo(r * 1.45, 0, r * 1.1, r * .4); ctx.stroke(); }
  else if (w === 'coil') { rr(ctx, r * .25, -r * .14, r * 1.0, r * .28, r * .1); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#59e3ff'; ctx.beginPath(); ctx.arc(r * 1.2, 0, r * .2, 0, 7); ctx.fill(); ctx.strokeStyle = '#cfefff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r * 1.2, 0, r * .2, .5, 3); ctx.stroke(); }
  else if (w === 'skullbag') { ctx.fillStyle = '#2c3646'; ctx.beginPath(); ctx.arc(r * .95, 0, r * .4, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#b3ff5c'; ctx.beginPath(); ctx.arc(r * 1.25, 0, r * .12, 0, 7); ctx.fill(); }
  else if (w === 'wrench') { rr(ctx, r * .3, -r * .09, r * 1.05, r * .18, r * .07); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4a5870'; rr(ctx, r * 1.15, -r * .2, r * .3, r * .4, r * .08); ctx.fill(); }
  else if (w === 'prism') { ctx.fillStyle = '#2c3646'; rr(ctx, r * .3, -r * .08, r * .9, r * .16, r * .07); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff9ded'; ctx.beginPath(); ctx.moveTo(r * 1.5, 0); ctx.lineTo(r * 1.2, -r * .2); ctx.lineTo(r * 1.2, r * .2); ctx.closePath(); ctx.fill(); }
  else if (w === 'stinger') { ctx.fillStyle = '#2c3646'; ctx.beginPath(); ctx.ellipse(r * .8, 0, r * .5, r * .22, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffe066'; [-.12, .12].forEach(function(s) { ctx.beginPath(); ctx.moveTo(r * .6, s * r); ctx.lineTo(r * 1.3, s * r * 1.4); ctx.lineTo(r * .75, s * r + r * .1); ctx.closePath(); ctx.fill(); }); }
  else if (w === 'orb') { ctx.fillStyle = 'rgba(207,227,255,0.9)'; ctx.beginPath(); ctx.arc(r * 1.1, 0, r * .3, 0, 7); ctx.fill(); ctx.strokeStyle = '#7f9fd6'; ctx.stroke(); }
  else { rr(ctx, r * .25, -r * .2, r * 1.1, r * .4, r * .1); ctx.fill(); ctx.stroke(); }
  // блик
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, r * .25, -r * .14, r * .45, r * .1, r * .05); ctx.fill();
}

/* --- головные украшения --- */
function drawDeco(ctx, x, y, r, pal, deco, t) {
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(10,16,26,0.6)';
  if (deco === 'bandana') { ctx.fillStyle = pal.dark; ctx.beginPath(); ctx.arc(x, y - r * .55, r * .62, Math.PI, 0); ctx.fill(); ctx.stroke(); }
  else if (deco === 'visor') { ctx.fillStyle = '#101820'; rr(ctx, x - r * .55, y - r * .5, r * 1.1, r * .32, r * .12); ctx.fill(); ctx.fillStyle = '#59e3ff'; rr(ctx, x - r * .45, y - r * .46, r * .9, r * .12, r * .05); ctx.fill(); }
  else if (deco === 'cap') { ctx.fillStyle = '#2f6bd4'; ctx.beginPath(); ctx.arc(x, y - r * .58, r * .66, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); ctx.stroke(); rr(ctx, x + r * .3, y - r * .62, r * .55, r * .18, r * .07); ctx.fill(); }
  else if (deco === 'helmet') { ctx.fillStyle = '#5a6478'; ctx.beginPath(); ctx.arc(x, y - r * .28, r * .82, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff9b3d'; rr(ctx, x - r * .82, y - r * .34, r * 1.64, r * .12, r * .05); ctx.fill(); }
  else if (deco === 'flame') { ctx.fillStyle = '#ff9b3d'; for (var i = 0; i < 3; i++) { var fx = x - r * .4 + i * r * .4; ctx.beginPath(); ctx.moveTo(fx, y - r * .7); ctx.quadraticCurveTo(fx + r * .12, y - r * 1.25 - Math.sin(t * 6 + i) * r * .08, fx + r * .26, y - r * .7); ctx.closePath(); ctx.fill(); } }
  else if (deco === 'cross') { ctx.fillStyle = '#fff'; rr(ctx, x - r * .16, y - r * 1.05, r * .32, r * .62, r * .06); ctx.fill(); rr(ctx, x - r * .4, y - r * .85, r * .8, r * .26, r * .06); ctx.fill(); ctx.stroke(); }
  else if (deco === 'goggles') { ctx.fillStyle = '#3b2a12'; rr(ctx, x - r * .6, y - r * .75, r * 1.2, r * .3, r * .1); ctx.fill(); ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(x - r * .3, y - r * .6, r * .12, 0, 7); ctx.arc(x + r * .3, y - r * .6, r * .12, 0, 7); ctx.fill(); }
  else if (deco === 'hood') { ctx.fillStyle = shade(pal.dark, -0.2); ctx.beginPath(); ctx.arc(x, y - r * .18, r * 1.02, Math.PI * 1.1, Math.PI * 1.9); ctx.lineTo(x + r * .5, y - r * 1.1); ctx.closePath(); ctx.fill(); }
  else if (deco === 'helmet2') { ctx.fillStyle = '#8b98ad'; ctx.beginPath(); ctx.arc(x, y - r * .3, r * .95, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(x - r * .3, y - r * .95); ctx.lineTo(x, y - r * 1.35); ctx.lineTo(x + r * .3, y - r * .95); ctx.closePath(); ctx.fill(); }
  else if (deco === 'ice') { ctx.fillStyle = '#cfefff'; [[-.35, -1.0], [.05, -1.25], [.4, -.95]].forEach(function(p) { ctx.beginPath(); ctx.moveTo(x + p[0] * r - r * .12, y - r * .5); ctx.lineTo(x + p[0] * r, y + p[1] * r); ctx.lineTo(x + p[0] * r + r * .12, y - r * .5); ctx.closePath(); ctx.fill(); ctx.stroke(); }); }
  else if (deco === 'ears') { ctx.fillStyle = shade(pal.color, -0.15); [-.62, .62].forEach(function(s) { ctx.beginPath(); ctx.ellipse(x + s * r, y - r * .95, r * .16, r * .38, s * .4, 0, 7); ctx.fill(); ctx.stroke(); }); }
  else if (deco === 'crown') { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(x - r * .55, y - r * .7); ctx.lineTo(x - r * .55, y - r * 1.15); ctx.lineTo(x - r * .25, y - r * .9); ctx.lineTo(x, y - r * 1.3); ctx.lineTo(x + r * .25, y - r * .9); ctx.lineTo(x + r * .55, y - r * 1.15); ctx.lineTo(x + r * .55, y - r * .7); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (deco === 'antenna') { ctx.strokeStyle = '#cfefff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - r * .7); ctx.lineTo(x, y - r * 1.3); ctx.stroke(); ctx.fillStyle = '#59e3ff'; ctx.beginPath(); ctx.arc(x, y - r * 1.35, r * .16 + Math.sin(t * 5) * r * .03, 0, 7); ctx.fill(); }
  else if (deco === 'skull') { ctx.fillStyle = '#e8ecf4'; ctx.beginPath(); ctx.arc(x, y - r * .85, r * .3, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#0b1220'; ctx.beginPath(); ctx.arc(x - r * .1, y - r * .85, r * .07, 0, 7); ctx.arc(x + r * .1, y - r * .85, r * .07, 0, 7); ctx.fill(); }
  else if (deco === 'weld') { ctx.fillStyle = '#2c3646'; rr(ctx, x - r * .6, y - r * .8, r * 1.2, r * .34, r * .1); ctx.fill(); ctx.fillStyle = '#ffd23f'; rr(ctx, x - r * .5, y - r * .74, r * .55, r * .2, r * .06); ctx.fill(); }
  else if (deco === 'crystal') { ctx.fillStyle = pal.color; ctx.beginPath(); ctx.moveTo(x, y - r * 1.35); ctx.lineTo(x - r * .18, y - r * .8); ctx.lineTo(x + r * .18, y - r * .8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(x, y - r * 1.3); ctx.lineTo(x - r * .07, y - r * .85); ctx.lineTo(x, y - r * .85); ctx.closePath(); ctx.fill(); }
  else if (deco === 'bee') { ctx.fillStyle = '#2c2005'; rr(ctx, x - r * .3, y - r * 1.0, r * .6, r * .28, r * .1); ctx.fill(); ctx.fillStyle = '#ffe066'; rr(ctx, x - r * .26, y - r * .97, r * .52, r * .09, r * .04); ctx.fill(); }
  else if (deco === 'ghost') { ctx.fillStyle = 'rgba(207,227,255,0.85)'; ctx.beginPath(); ctx.moveTo(x - r * .5, y - r * .6); ctx.quadraticCurveTo(x, y - r * 1.5, x + r * .5, y - r * .6); ctx.quadraticCurveTo(x + r * .35, y - r * .8, x + r * .2, y - r * .6); ctx.quadraticCurveTo(x, y - r * .85, x - r * .2, y - r * .6); ctx.quadraticCurveTo(x - r * .4, y - r * .75, x - r * .5, y - r * .6); ctx.fill(); }
}

/* --- тело бойца (полу-3D) --- */
function drawBody(ctx, x, y, r, br, aim, opts) {
  opts = opts || {};
  var t = opts.t || 0;
  var pal = opts.pal || paletteOf(br, 0);
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  var mov = opts.moving ? 1 : 0;
  var bob = Math.sin(t * 9 + (opts.seed || 0)) * (mov ? r * .07 : r * .02);
  var sq = 1 + Math.sin(t * 9 + (opts.seed || 0)) * (mov ? .04 : .015);
  var by = y - r * .45 + bob;   // тело поднято над "ногами" — полу-3D
  // тень на земле
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + r * .72, r * .92, r * .4, 0, 0, 7); ctx.fill();
  // ноги
  ctx.fillStyle = shade(pal.dark, -0.25);
  var step = Math.sin(t * 11 + (opts.seed || 0)) * (mov ? r * .18 : 0);
  ctx.beginPath(); ctx.ellipse(x - r * .38, y + r * .55 + step * .5, r * .22, r * .16, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + r * .38, y + r * .55 - step * .5, r * .22, r * .16, 0, 0, 7); ctx.fill();
  // ствол (под телом, поверх ног)
  ctx.save(); ctx.translate(x, by); ctx.rotate(aim);
  drawWeapon(ctx, r, br);
  ctx.restore();
  // корпус — сфера с градиентом (3D-свет сверху-слева)
  var g = ctx.createRadialGradient(x - r * .35, by - r * .45, r * .15, x, by, r * 1.05);
  g.addColorStop(0, shade(pal.color, .45));
  g.addColorStop(.55, pal.color);
  g.addColorStop(1, shade(pal.dark, -.1));
  ctx.beginPath(); ctx.ellipse(x, by, r * sq, r, 0, 0, 7);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = shade(pal.dark, -.15); ctx.stroke();
  // блик сверху
  ctx.beginPath(); ctx.arc(x, by - r * .28, r * .74, Math.PI * 1.15, Math.PI * 1.85);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = r * .14; ctx.stroke();
  // украшение
  drawDeco(ctx, x, by, r, pal, br.deco, t);
  // глаза
  var ex = Math.cos(aim), ey = Math.sin(aim), px = -ey, py = ex;
  [-.42, .42].forEach(function(s) {
    var cx = x + ex * r * .38 + px * s * r, cy = by + ey * r * .38 + py * s * r;
    ctx.beginPath(); ctx.arc(cx, cy, r * .24, 0, 7);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(10,16,26,.5)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + ex * r * .09, cy + ey * r * .09, r * .1, 0, 7); ctx.fillStyle = '#182028'; ctx.fill();
  });
  // щит
  if (opts.shield) {
    ctx.beginPath(); ctx.arc(x, by, r * 1.35, 0, 7);
    ctx.fillStyle = 'rgba(120,200,255,0.22)'; ctx.fill();
    ctx.strokeStyle = 'rgba(150,220,255,0.7)'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  if (opts.flash) {
    ctx.beginPath(); ctx.arc(x, by, r + 2, 0, 7);
    ctx.fillStyle = 'rgba(255,255,255,' + Math.min(.75, opts.flash * 6) + ')'; ctx.fill();
  }
  ctx.globalAlpha = 1;
}
