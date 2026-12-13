/* ============ СОХРАНЕНИЕ / ПРОГРЕСС ============ */
var SAVE_KEY = 'sk_save_v3';
function newSave() {
  var s = {
    name:'Боец', icon:0, coins:250, gems:150, primes:0, xp:0,
    unlocked:['shella','vihr','yastreb'],
    pp:{}, lvl:{ shella:1, vihr:1, yastreb:1 },
    skins:{ shella:[0], vihr:[0], yastreb:[0] },
    skinSel:{ shella:0, vihr:0, yastreb:0 },
    trophies:{ shella:0, vihr:0, yastreb:0 },
    iconsUnlocked: DEFAULT_ICONS.slice(),
    stars:0, pendingDrops:0,       // получено звёздных призов всего / неоткрытых
    pass:{ tier:0, xp:0, premium:false, claimedF:[], claimedP:[] },
    quests:{ day:0, list:[] },
    shop:{ day:0, bought:[] },
    freeDrop:{ day:0 },
    ranked:{ rank:0, marks:0 },
    club:null, friends:[],
    stats:{ games:0, wins:0, kills:0, cubes:0, goals:0, gems:0, boxes:0 },
    lastResult:null, newsSeen:0
  };
  return s;
}
function loadSave() {
  var s = lsGet(SAVE_KEY, null);
  if (!s) return newSave();
  var def = newSave();
  for (var k in def) if (s[k] === undefined) s[k] = def[k];
  return s;
}
function saveNow() { lsSet(SAVE_KEY, SAVE); }
var SAVE = loadSave();

function dayNum() { return Math.floor(Date.now() / 864e5); }

/* --- ежедневное обновление --- */
function dailyRefresh() {
  var d = dayNum();
  if (SAVE.quests.day !== d) {
    SAVE.quests.day = d;
    var pool = QUEST_POOL.slice();
    var list = [];
    for (var i = 0; i < 4 && pool.length; i++) {
      var q = pool.splice(rndi(0, pool.length - 1), 1)[0];
      list.push({ id: q.id, prog: 0, claimed: false });
    }
    SAVE.quests.list = list;
  }
  if (SAVE.shop.day !== d) { SAVE.shop.day = d; SAVE.shop.bought = []; }
  if (SAVE.freeDrop.day !== d) SAVE.freeDrop.day = 0;
  saveNow();
}
dailyRefresh();

function totalTrophies() {
  var t = 0;
  for (var k in SAVE.trophies) t += SAVE.trophies[k];
  return t;
}
function profLevel() { return Math.floor(SAVE.xp / 100) + 1; }
function bPower(id) { return SAVE.lvl[id] || 1; }
function bTrophies(id) { return SAVE.trophies[id] || 0; }
function trophyMult(id) { // множитель кубков за бой по числу кубков бойца
  var t = bTrophies(id);
  if (t >= 900) return .4; if (t >= 700) return .5; if (t >= 500) return .6;
  if (t >= 350) return .7; if (t >= 200) return .8; if (t >= 100) return .9;
  return 1;
}

/* --- квесты --- */
function questDef(id) { for (var i = 0; i < QUEST_POOL.length; i++) if (QUEST_POOL[i].id === id) return QUEST_POOL[i]; return null; }
function applyQuestEvent(ev, n) {
  var ch = false;
  SAVE.quests.list.forEach(function(q) {
    var d = questDef(q.id);
    if (!d || d.ev !== ev || q.claimed) return;
    var was = q.prog;
    q.prog = Math.min(d.goal, q.prog + n);
    if (was !== q.prog) ch = true;
  });
  if (ch) saveNow();
}
function questClaimableCount() {
  var n = 0;
  SAVE.quests.list.forEach(function(q) { var d = questDef(q.id); if (d && !q.claimed && q.prog >= d.goal) n++; });
  return n;
}
function rwToText(rw) {
  var parts = [];
  if (rw.c) parts.push('🪙 ' + rw.c);
  if (rw.g) parts.push('💎 ' + rw.g);
  if (rw.pp) parts.push('🔵 ' + rw.pp);
  if (rw.pr) parts.push('🔷 ' + rw.pr);
  if (rw.b) parts.push({ box: '📦 Ящик', big: '🎁 Большой ящик', mega: '🏆 Мега-ящик' }[rw.b]);
  if (rw.sd) parts.push('⭐ ' + (rw.sd > 1 ? rw.sd + ' звёздных приза' : 'Звёздный приз'));
  if (rw.ic !== undefined) parts.push('Иконка ' + ICONS[rw.ic]);
  if (rw.skin) parts.push('🎨 Скин');
  return parts.join(' · ');
}

/* --- выдача наград --- */
function giveReward(rw) {
  if (rw.c) SAVE.coins += rw.c;
  if (rw.g) SAVE.gems += rw.g;
  if (rw.pr) SAVE.primes += rw.pr;
  if (rw.pp) { var bid = currentBrawlerId(); SAVE.pp[bid] = (SAVE.pp[bid] || 0) + rw.pp; }
  if (rw.ic !== undefined && SAVE.iconsUnlocked.indexOf(rw.ic) < 0) SAVE.iconsUnlocked.push(rw.ic);
  if (rw.skin) {
    var sid = rw.skin[0], k = rw.skin[1];
    if (!SAVE.skins[sid]) SAVE.skins[sid] = [0];
    if (SAVE.skins[sid].indexOf(k) < 0) SAVE.skins[sid].push(k);
  }
  saveNow();
}
function currentBrawlerId() { return window.__sk_selBrawler || SAVE.unlocked[0]; }

/* --- лут из ящиков --- */
var BOX_LOOT_RARITY = [
  { p: .020, r: 4 }, { p: .045, r: 3 }, { p: .10, r: 2 }, { p: .18, r: 1 }
];
function rollBoxLoot(mult) {
  mult = mult || 1;
  // шанс нового бойца по редкости
  var roll = Math.random(), acc = 0, gotR = -1;
  for (var i = 0; i < BOX_LOOT_RARITY.length; i++) {
    acc += BOX_LOOT_RARITY[i].p;
    if (roll < acc) { gotR = BOX_LOOT_RARITY[i].r; break; }
  }
  if (gotR >= 0) {
    var pool = BRAWLERS.filter(function(b) { return b.rarity === gotR && SAVE.unlocked.indexOf(b.id) < 0; });
    if (pool.length) {
      var b = pick(pool);
      SAVE.unlocked.push(b.id);
      if (!SAVE.lvl[b.id]) SAVE.lvl[b.id] = 1;
      if (!SAVE.trophies[b.id]) SAVE.trophies[b.id] = 0;
      if (!SAVE.skins[b.id]) SAVE.skins[b.id] = [0];
      SAVE.skinSel[b.id] = 0;
      saveNow();
      return { big: true, icon: '🎉', t: 'НОВЫЙ БОЕЦ!', c: b.name, sub: 'Редкость: ' + RARITY[b.rarity], color: RARITY_C[b.rarity] };
    }
    // нет бойцов этой редкости — выпадут ресурсы
  }
  var r = Math.random();
  if (r < .5) {
    var coins = Math.round((30 + rnd(0, 60)) * mult / 5) * 5;
    SAVE.coins += coins; saveNow();
    return { big: false, icon: '🪙', t: '+' + coins + ' монет', sub: 'Моноты за победы!', color: '#ffd23f' };
  }
  if (r < .8) {
    var pp = Math.round((15 + rnd(0, 40)) * mult / 5) * 5;
    var bid = currentBrawlerId();
    SAVE.pp[bid] = (SAVE.pp[bid] || 0) + pp; saveNow();
    return { big: false, icon: '🔵', t: '+' + pp + ' очков силы', sub: 'Для бойца ' + brawlerById(bid).name, color: '#59b3ff' };
  }
  if (r < .93) {
    var gems = Math.round((5 + rnd(0, 15)) * mult / 5) * 5 || 5;
    SAVE.gems += gems; saveNow();
    return { big: false, icon: '💎', t: '+' + gems + ' гемов', sub: 'Блеск!', color: '#d18bff' };
  }
  SAVE.stars++; saveNow();
  return { big: false, icon: '⭐', t: 'Звёздный приз', sub: 'Открой его в меню наград!', color: '#69e07a', star: true };
}
function rollStarDrop() {
  var r = Math.random();
  if (r < .55) { var c = rndi(30, 80); SAVE.coins += c; saveNow(); return { rar: 'Синий', color: '#59b3ff', icon: '🪙', t: c + ' монет' }; }
  if (r < .85) { var pp = rndi(40, 100); var bid = currentBrawlerId(); SAVE.pp[bid] = (SAVE.pp[bid] || 0) + pp; saveNow(); return { rar: 'Зелёный', color: '#69e07a', icon: '🔵', t: pp + ' очков силы' }; }
  if (r < .97) { var g = rndi(15, 35); SAVE.gems += g; saveNow(); return { rar: 'Фиолетовый', color: '#d18bff', icon: '💎', t: g + ' гемов' }; }
  var gg = rndi(60, 120); SAVE.gems += gg; saveNow();
  return { rar: 'ЗОЛОТОЙ!', color: '#ffd23f', icon: '🌟', t: gg + ' гемов' };
}
function brawlerById(id) { for (var i = 0; i < BRAWLERS.length; i++) if (BRAWLERS[i].id === id) return BRAWLERS[i]; return BRAWLERS[0]; }

/* --- улучшение бойца --- */
function upgCost(id) {
  var l = bPower(id);
  if (l >= MAX_LEVEL) return null;
  return { pp: 5 * l + 5, coins: COINS_PER_LEVEL * l };
}
function canUpg(id) {
  var c = upgCost(id);
  if (!c) return false;
  return (SAVE.pp[id] || 0) >= c.pp && SAVE.coins >= c.coins;
}
function doUpg(id) {
  if (!canUpg(id)) return false;
  var c = upgCost(id);
  SAVE.pp[id] -= c.pp; SAVE.coins -= c.coins;
  SAVE.lvl[id] = bPower(id) + 1;
  saveNow();
  return true;
}
function statMul(id) { return 1 + 0.05 * (bPower(id) - 1); }
