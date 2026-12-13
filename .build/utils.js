/* ============ УТИЛИТЫ ============ */
'use strict';
window.addEventListener('error', function (e) {
  var d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;background:#a10d0d;color:#fff;font:12px/1.4 monospace;padding:4px 8px;white-space:pre-wrap';
  d.textContent = 'Ошибка: ' + (e.message || e) + ' (строка ' + (e.lineno || '?') + ')';
  document.body.appendChild(d);
});

var T = 48;
var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var dist2d = function (x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); };
var angTo = function (x1, y1, x2, y2) { return Math.atan2(y2 - y1, x2 - x1); };
var rnd = function (a, b) { return a + Math.random() * (b - a); };
var rndi = function (a, b) { return Math.floor(rnd(a, b + 1)); };
var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
var fmtTime = function (s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function hash2(x, y) { var h = (x * 73856093) ^ (y * 19349663); h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967295; }
function lsGet(k, def) { try { var v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

var IS_TOUCH = (typeof window !== 'undefined') &&
  (('ontouchstart' in window) || (window.navigator && window.navigator.maxTouchPoints > 0) ||
   (window.matchMedia && matchMedia('(pointer:coarse)').matches));
