/* ============ REACT-ИНТЕРФЕЙС ============ */
var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef, useMemo = React.useMemo;
var html = htm.bind(React.createElement);
var UI = { bump: function () {} };
function bump() { UI.bump(); }

function AvatarC(props) {
  var ref = useRef(null), br = props.br, size = props.size || 64;
  var skinIdx = props.skinIdx || 0;
  useEffect(function () {
    var c = ref.current, ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    drawBody(ctx, size / 2, size * .62, size * .28, br, -0.55, { t: 0, pal: paletteOf(br, skinIdx) });
  }, [br.id, size, skinIdx]);
  return html`<canvas ref=${ref} width=${size} height=${size}></canvas>`;
}

/* ---- Загрузочный экран ---- */
function Boot(props) {
  var pr = useState(0), p = pr[0], setP = pr[1];
  var tip = useMemo(function () { return pick(TIPS); }, []);
  useEffect(function () {
    var iv = setInterval(function () { setP(function (x) { return Math.min(100, x + rnd(9, 20)); }); }, 130);
    return function () { clearInterval(iv); };
  }, []);
  useEffect(function () { if (p >= 100) { var t = setTimeout(props.onDone, 350); return function () { clearTimeout(t); }; } }, [p]);
  return html`<div className="boot">
    <div className="logo">STAR<em>KILLER</em></div>
    <div className="bar"><div style=${{ width: p + '%' }}></div></div>
    <div className="pct mono">${Math.floor(p)}%</div>
    <div className="tip">💡 ${tip}</div>
  </div>`;
}

/* ---- Верхняя панель ---- */
function TopBar(props) {
  var s = SAVE;
  return html`<div className="topbar">
    <button className="avatar-btn" onClick=${function () { Sfx.click(); props.go('profile'); }}>
      ${ICONS[s.icon] || '⭐'}
      <span className="lvl-b">${profLevel()}</span>
    </button>
    <div className="name-block" onClick=${function () { Sfx.click(); props.go('profile'); }}>
      <div className="n">${s.name}</div>
      <div className="s">🏆 ${totalTrophies()} · ${s.club ? s.club.tag : 'без клуба'}</div>
    </div>
    <div className="curr">
      <span className="c"><span className="ic">🏆</span>${totalTrophies()}</span>
      <span className="c"><span className="ic">🪙</span>${s.coins}</span>
      <span className="c"><span className="ic">💎</span>${s.gems}</span>
      ${s.primes > 0 ? html`<span className="c"><span className="ic">🔷</span>${s.primes}</span>` : null}
      ${s.pendingDrops > 0 ? html`<span className="c" style=${{ cursor: 'pointer', borderColor: '#69e07a' }} onClick=${props.openDrop}>⭐×${s.pendingDrops}</span>` : null}
    </div>
  </div>`;
}
var NAV = [
  { id: 'lobby', icon: '🏠', label: 'Лобби' },
  { id: 'shop', icon: '🛒', label: 'Магазин' },
  { id: 'brawlers', icon: '⭐', label: 'Бойцы' },
  { id: 'quests', icon: '🎯', label: 'Квесты' },
  { id: 'pass', icon: '🎟️', label: 'Пасс' },
  { id: 'ranked', icon: '🛡️', label: 'Ранг' },
  { id: 'friends', icon: '👥', label: 'Друзья' },
  { id: 'club', icon: '🏰', label: 'Клуб' },
  { id: 'news', icon: '📰', label: 'Новости' },
  { id: 'profile', icon: '👤', label: 'Профиль' }
];
function BottomNav(props) {
  var qn = questClaimableCount();
  var dn = SAVE.pendingDrops > 0 ? SAVE.pendingDrops : 0;
  return html`<div className="bottom-nav">
    ${NAV.map(function (n) {
      return html`<button key=${n.id} className=${'nav-btn' + (props.tab === n.id ? ' on' : '')}
        onClick=${function () { Sfx.nav(); props.setTab(n.id); }}>
        <span className="ni">${n.icon}</span>${n.label}
        ${n.id === 'quests' && qn > 0 ? html`<span className="bdg">${qn}</span>` : null}
        ${n.id === 'lobby' && dn > 0 ? html`<span className="bdg">${dn}</span>` : null}
      </button>`;
    })}
  </div>`;
}

/* ---- Лобби ---- */
function Lobby(props) {
  var mi = props.modeIdx, setMi = props.setModeIdx;
  var mode = MODES[mi];
  var dayIdx = dayNum() % 7;
  var ev = EVENTS[dayIdx];
  var s = SAVE;
  var freeAvail = s.freeDrop.day !== dayNum();
  var sel = brawlerById(currentBrawlerId());
  return html`<div className="lobby scrolly">
    ${mode.id === 'event' || true ? html`<div className="event-banner" onClick=${function () { Sfx.click(); props.go('news'); }}>
      <span className="ei">${ev.icon}</span>
      <div>
        <div className="et">Ивент дня: ${ev.name}</div>
        <div className="ed">${ev.desc}</div>
      </div>
    </div>` : null}
    <div className="mode-carousel">
      <button className="arrow" onClick=${function () { Sfx.click(); setMi((mi + MODES.length - 1) % MODES.length); }}>◀</button>
      <div className="mode-card" onClick=${props.play}>
        <div className="mtag">${mode.tag}</div>
        <div className="mi">${mode.icon}</div>
        <div className="mn">${mode.name}</div>
        <div className="md">${mode.desc}</div>
      </div>
      <button className="arrow" onClick=${function () { Sfx.click(); setMi((mi + 1) % MODES.length); }}>▶</button>
    </div>
    <div className="mode-dots">${MODES.map(function (mm, i) { return html`<i key=${mm.id} className=${i === mi ? 'on' : ''}></i>`; })}</div>
    <div className="quick-row">
      <span className="quick-chip">Боец: <b style=${{ color: sel.color }}>${sel.name}</b> · ур.${bPower(sel.id)} · 🏆${bTrophies(sel.id)}</span>
      <span className="quick-chip" onClick=${function () { Sfx.click(); props.go('brawlers'); }}>сменить бойца ▸</span>
      ${freeAvail ? html`<span className="quick-chip" style=${{ borderColor: '#ffb020', color: '#ffd23f' }} onClick=${props.claimFree}>⭐ бесплатный приз дня!</span>` : null}
    </div>
    <button className="play-big" onClick=${props.play}>В БОЙ!</button>
    <div className="play-sub">Матчей: ${s.stats.games} · Побед: ${s.stats.wins} · Фрагов: ${s.stats.kills}</div>
  </div>`;
}

/* ---- Магазин ---- */
function Shop(props) {
  var daily = shopDaily();
  var s = SAVE;
  function buyBox(kind) {
    var def = SHOP_BOXES.filter(function (b) { return b.id === kind; })[0];
    if (s.gems < def.price) { Sfx.deny(); return; }
    s.gems -= def.price; saveNow(); bump();
    props.openBox(kind, def);
  }
  function buyItem(it) {
    if (s.shop.bought.indexOf(it.id) >= 0) return;
    if (it.cur === 'gems' && s.gems < it.price) { Sfx.deny(); return; }
    if (it.cur === 'coins' && s.coins < (it.priceCoins || it.price)) { Sfx.deny(); return; }
    if (it.cur === 'gems') s.gems -= it.price; else s.coins -= (it.priceCoins || it.price);
    s.shop.bought.push(it.id);
    if (it.give) {
      if (it.give.c) s.coins += it.give.c;
      if (it.give.g) s.gems += it.give.g;
      if (it.give.pp) { var bid = currentBrawlerId(); s.pp[bid] = (s.pp[bid] || 0) + it.give.pp; }
      if (it.give.pr) s.primes += it.give.pr;
      if (it.give.skin) {
        var sid = it.give.skin[0], k = it.give.skin[1];
        if (!s.skins[sid]) s.skins[sid] = [0];
        if (s.skins[sid].indexOf(k) < 0) s.skins[sid].push(k);
      }
      if (it.give.ic !== undefined && s.iconsUnlocked.indexOf(it.give.ic) < 0) s.iconsUnlocked.push(it.give.ic);
      if (it.give.box) { props.openBox(it.give.box, SHOP_BOXES.filter(function (b) { return b.id === it.give.box; })[0]); }
    }
    saveNow(); bump(); Sfx.buy();
  }
  function buyPrime(it) {
    if (it.cur === 'primes' && s.primes < it.price) { Sfx.deny(); return; }
    if (it.cur === 'gems' && s.gems < it.price) { Sfx.deny(); return; }
    if (it.cur === 'primes') s.primes -= it.price; else s.gems -= it.price;
    if (it.give) {
      if (it.give.pr) s.primes += it.give.pr;
      if (it.give.ic !== undefined && s.iconsUnlocked.indexOf(it.give.ic) < 0) s.iconsUnlocked.push(it.give.ic);
      if (it.give.box) { props.openBox(it.give.box, SHOP_BOXES.filter(function (b) { return b.id === it.give.box; })[0]); }
    }
    saveNow(); bump(); Sfx.buy();
  }
  return html`<div className="scrolly" style=${{ height: '100%', padding: '6px 2px' }}>
    <div className="h1">🛒 Магазин <span className="sub">обновление ежедневно</span></div>
    ${s.freeDrop.day !== dayNum() ? html`<div className="free-box" onClick=${props.claimFree}>
      <span className="fi">⭐</span>
      <div style=${{ flex: 1 }}>
        <div style=${{ fontWeight: 900, fontSize: 15, color: '#ffd23f' }}>Бесплатный звёздный приз</div>
        <div style=${{ fontSize: 11.5, color: '#9fb2d8', fontWeight: 600 }}>Один раз в день. Не упусти!</div>
      </div>
      <span className="btn sm yellow">Забрать</span>
    </div>` : html`<div className="card" style=${{ marginBottom: 10, opacity: .7 }}><span className="owned-t">⭐ Приз дня уже забран — приходи завтра!</span></div>`}
    <div className="grid c3" style=${{ marginBottom: 12 }}>
      ${SHOP_BOXES.map(function (b) {
        return html`<div className="card hl" key=${b.id}>
          <div className="shop-item">
            <div className="pic">${b.icon}</div>
            <div className="inf">
              <div className="t">${b.t}</div>
              <div className="d">${b.d}</div>
              <button className="btn sm blue price-btn" onClick=${function () { buyBox(b.id); }}>💎 ${b.price}</button>
            </div>
          </div>
        </div>`;
      })}
    </div>
    <div className="h1">🔥 Товары дня</div>
    <div className="grid c2" style=${{ marginBottom: 12 }}>
      ${daily.map(function (it) {
        var owned = s.shop.bought.indexOf(it.id) >= 0;
        return html`<div className="card" key=${it.id}>
          <div className="shop-item">
            <div className="pic">${it.icon}</div>
            <div className="inf">
              <div className="t">${it.t}</div>
              <div className="d">${it.d}</div>
              ${owned ? html`<span className="owned-t">✓ Куплено</span>`
                : html`<button className=${'btn sm ' + (it.cur === 'gems' ? 'blue' : 'yellow') + ' price-btn'} onClick=${function () { buyItem(it); }}>
                    ${it.cur === 'gems' ? '💎 ' + it.price : '🪙 ' + (it.priceCoins || it.price)}
                  </button>`}
            </div>
          </div>
        </div>`;
      })}
    </div>
    <div className="h1">🔷 За праймы <span className="sub">валюта ранговых боёв</span></div>
    <div className="grid c2">
      ${PRIME_SHOP.map(function (it) {
        return html`<div className="card" key=${it.id}>
          <div className="shop-item">
            <div className="pic">${it.icon}</div>
            <div className="inf">
              <div className="t">${it.t}</div>
              <div className="d">${it.d}</div>
              <button className="btn sm dark price-btn" onClick=${function () { buyPrime(it); }}>${it.cur === 'primes' ? '🔷 ' + it.price : '💎 ' + it.price}</button>
            </div>
          </div>
        </div>`;
      })}
    </div>
  </div>`;
}

/* ---- Бойцы ---- */
function Brawlers(props) {
  var s = SAVE;
  var selId = currentBrawlerId();
  return html`<div className="scrolly" style=${{ height: '100%', padding: '6px 2px' }}>
    <div className="h1">⭐ Бойцы <span className="sub">открыто ${s.unlocked.length} из ${BRAWLERS.length}</span></div>
    <div className="grid c3">
      ${BRAWLERS.map(function (b) {
        var unlocked = s.unlocked.indexOf(b.id) >= 0;
        var isSel = b.id === selId;
        return html`<div key=${b.id} className=${'card brw-card' + (unlocked ? '' : ' locked') + (isSel ? ' hl' : '')}
          onClick=${function () { Sfx.click(); if (unlocked) { window.__sk_selBrawler = b.id; lsSet('sk_sel', b.id); bump(); props.go('brawler', b.id); } else props.go('brawler', b.id); }}>
          <div className="ava">${unlocked ? html`<${AvatarC} br=${b} size=${58} skinIdx=${s.skinSel[b.id] || 0}/>` : '🔒'}</div>
          <div style=${{ flex: 1, minWidth: 0 }}>
            <div className="nm" style=${{ color: b.color }}>${b.name}</div>
            <div className="rl">${b.role}</div>
            ${unlocked ? html`<div>
              <div className="tr">🏆 ${bTrophies(b.id)} · ур.${bPower(b.id)}</div>
              <div className="rw">🔵 ${s.pp[b.id] || 0} очков силы</div>
            </div>` : html`<div className="rw" style=${{ marginTop: 4 }}>Открывается из ящиков</div>`}
          </div>
          <span className=${'rar r' + b.rarity}>${RARITY[b.rarity]}</span>
          ${isSel ? html`<span className="seld-mark">В БОЮ</span>` : null}
        </div>`;
      })}
    </div>
  </div>`;
}
function BrawlerDetail(props) {
  var s = SAVE, b = brawlerById(props.bid);
  var unlocked = s.unlocked.indexOf(b.id) >= 0;
  var lvl = bPower(b.id), mul = statMul(b.id);
  var cost = upgCost(b.id);
  var MAXS2 = { hp: 4800, range: 11, dmg: 900, speed: 200 };
  function buySkin(k) {
    var sk = b.skins[k];
    if (!s.skins[b.id]) s.skins[b.id] = [0];
    if (s.skins[b.id].indexOf(k) >= 0) {
      s.skinSel[b.id] = k; saveNow(); bump(); Sfx.click(); return;
    }
    if (s.gems < sk.price) { Sfx.deny(); return; }
    s.gems -= sk.price;
    s.skins[b.id].push(k);
    s.skinSel[b.id] = k;
    saveNow(); bump(); Sfx.buy();
  }
  function unlock() {
    var price = UNLOCK_PRICE[b.rarity];
    if (s.gems < price) { Sfx.deny(); return; }
    s.gems -= price;
    s.unlocked.push(b.id);
    s.lvl[b.id] = s.lvl[b.id] || 1;
    s.trophies[b.id] = s.trophies[b.id] || 0;
    s.skins[b.id] = [0];
    s.skinSel[b.id] = 0;
    saveNow(); bump(); Sfx.lvlUp();
  }
  function doUpgrade() {
    if (doUpg(b.id)) { Sfx.lvlUp(); bump(); }
    else Sfx.deny();
  }
  var atkDmg = (b.atk.dmg || 300) * (b.atk.pellets ? b.atk.pellets * .6 : 1);
  var bars = [
    { lbl: 'Здоровье', v: b.hp * mul / MAXS2.hp, c: '#6fe26f', txt: Math.round(b.hp * mul) },
    { lbl: 'Урон', v: atkDmg * mul / MAXS2.dmg, c: '#ff8b4d', txt: Math.round(atkDmg * mul) },
    { lbl: 'Дальность', v: b.range / MAXS2.range, c: '#38b6ff', txt: b.range.toFixed(1) },
    { lbl: 'Скорость', v: b.speed / MAXS2.speed, c: '#ffd23f', txt: b.speed }
  ];
  return html`<div className="scrolly brw-detail" style=${{ height: '100%', padding: '6px 2px' }}>
    <button className="btn sm dark" onClick=${function () { Sfx.back(); props.go('brawlers'); }}>◀ К списку</button>
    <div className="card">
      <div className="bd-head">
        <div className="bd-ava"><${AvatarC} br=${b} size=${96} skinIdx=${s.skinSel[b.id] || 0}/></div>
        <div style=${{ flex: 1, minWidth: 200 }}>
          <div className="nm" style=${{ fontSize: 24, fontWeight: 900, color: b.color }}>${b.name}</div>
          <div style=${{ fontSize: 12, color: '#8fa3c8', fontWeight: 800, margin: '2px 0 6px' }}>
            ${b.role} · <span style=${{ color: RARITY_C[b.rarity] }}>${RARITY[b.rarity]}</span> · уровень ${unlocked ? lvl : '—'} · 🏆 ${bTrophies(b.id)}
          </div>
          <div style=${{ fontSize: 12.5, color: '#a9bad9', lineHeight: 1.45 }}>${b.desc}</div>
        </div>
      </div>
      <div style=${{ marginTop: 10 }}>
        ${bars.map(function (x) {
          return html`<div className="stat-line" key=${x.lbl}>
            <span className="sl">${x.lbl}</span>
            <div className="pb"><div style=${{ width: Math.min(100, x.v * 100) + '%', background: x.c, height: '100%', borderRadius: 99 }}></div></div>
            <span className="sv mono">${x.txt}</span>
          </div>`;
        })}
      </div>
    </div>
    ${unlocked ? html`<div className="card">
      <div style=${{ fontWeight: 900, marginBottom: 8 }}>⬆️ Улучшение силы</div>
      ${lvl < MAX_LEVEL ? html`<div className="upg-row">
        <span className="cost-chip">🔵 ${s.pp[b.id] || 0}/${cost.pp}</span>
        <span className="cost-chip">🪙 ${cost.coins}</span>
        <button className="btn sm green" disabled=${!canUpg(b.id)} onClick=${doUpgrade}>
          ${canUpg(b.id) ? 'Улучшить до ур.' + (lvl + 1) : 'Не хватает ресурсов'}
        </button>
        <div style=${{ flex: '100% 1', minWidth: 160 }}>
          <div className="upg-bar"><div style=${{ width: Math.min(100, (s.pp[b.id] || 0) / cost.pp * 100) + '%' }}></div></div>
          <div style=${{ fontSize: 10, color: '#8fa3c8', fontWeight: 700, marginTop: 3 }}>Каждый уровень: +5% HP и урона</div>
        </div>
      </div>` : html`<span className="owned-t">🏆 Максимальный уровень ${MAX_LEVEL}!</span>`}
    </div>
    <div className="card">
      <div style=${{ fontWeight: 900, marginBottom: 8 }}>🎨 Скины</div>
      <div className="skin-row">
        ${b.skins.map(function (sk, k) {
          var owned = (s.skins[b.id] || []).indexOf(k) >= 0;
          var on = (s.skinSel[b.id] || 0) === k;
          return html`<div key=${k} className=${'skin-chip' + (on ? ' on' : '')} onClick=${function () { buySkin(k); }}
            title=${sk.name}>
            ${owned ? html`<${AvatarC} br=${b} size=${46} skinIdx=${k}/>` : html`<span style=${{ fontSize: 20 }}>🔒</span>`}
            ${owned ? null : html`<span className="lk">💎${sk.price}</span>`}
          </div>`;
        })}
        <div style=${{ alignSelf: 'center', fontSize: 11.5, color: '#8fa3c8', fontWeight: 700, maxWidth: 150 }}>
          ${(b.skins[s.skinSel[b.id] || 0] || {}).name} — тапни, чтобы выбрать или купить
        </div>
      </div>
    </div>` : html`<div className="card" style=${{ textAlign: 'center' }}>
      <div style=${{ fontWeight: 900, marginBottom: 6 }}>🔒 ${b.name} ещё не открыт</div>
      <div style=${{ fontSize: 12, color: '#9fb2d8', marginBottom: 10 }}>Ищи его в ящиках или открой сразу за гемы:</div>
      <button className="btn yellow price-btn" onClick=${unlock}>💎 ${UNLOCK_PRICE[b.rarity]}</button>
    </div>`}
    <button className=${'btn md yellow'} style=${{ alignSelf: 'center' }} onClick=${function () { Sfx.click(); props.playWith(b.id); }}>
      Играть за ${b.name} ▸
    </button>
  </div>`;
}
