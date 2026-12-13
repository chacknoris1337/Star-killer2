/* ---- Подбор игроков ---- */
function Matchmaking(props) {
  var mode = MODES.filter(function (m) { return m.id === props.cfg.mode; })[0] || MODES[0];
  var players = useMemo(function () {
    var names = BOT_NAMES.slice();
    for (var i = names.length - 1; i > 0; i--) { var j = rndi(0, i); var t = names[i]; names[i] = names[j]; names[j] = t; }
    var res = [{ me: true, name: SAVE.name, icon: ICONS[SAVE.icon] || '⭐', tr: totalTrophies(), color: '#ffd23f' }];
    var n = mode.team ? 5 : 5;
    for (var k = 0; k < n; k++) {
      var isAlly = mode.team && k < 2;
      res.push({
        me: false, name: names.pop(), icon: ICONS[rndi(0, ICONS.length - 1)],
        tr: rndi(0, 60) * 10, color: isAlly ? '#59b3ff' : '#ff6d8b', ally: isAlly
      });
    }
    return res;
  }, [props.cfg.mode]);
  var st = useState(1), cnt = st[0], setCnt = st[1];
  useEffect(function () {
    var iv = setInterval(function () { setCnt(function (c) { return c + 1; }); }, 300);
    var to = setTimeout(function () { clearInterval(iv); props.onReady(); }, 300 * players.length + 700);
    return function () { clearInterval(iv); clearTimeout(to); };
  }, []);
  return html`<div className="mm">
    <div className="mt">${mode.icon} ${mode.name}</div>
    <div className="ring"></div>
    <div className="ms">${cnt > players.length ? 'Все игроки найдены — начинаем!' : 'Поиск игроков… ' + Math.min(cnt, players.length) + '/' + players.length}</div>
    <div className="mm-players">
      ${players.map(function (p, i) {
        return html`<div key=${i} className=${'mm-pl' + (i < cnt ? ' in' : '') + (p.me ? ' me' : '')}>
          <div className="pa">${p.icon}</div>
          <div className="pn" style=${{ color: p.color }}>${p.name}${p.ally ? ' 💙' : ''}</div>
          <div className="pt">🏆 ${p.tr}</div>
        </div>`;
      })}
    </div>
    <button className="btn md dark" onClick=${props.onCancel}>Отмена</button>
  </div>`;
}

/* ---- Игровой экран ---- */
function GameScreen(props) {
  var canvasRef = useRef(null), gameRef = useRef(null);
  var state = useState(null), hud = state[0], setHud = state[1];
  var fs = useState([]), feed = fs[0], setFeed = fs[1];
  var es = useState(null), end = es[0], setEnd = es[1];
  var ps = useState(false), paused = ps[0], setPaused = ps[1];
  var cfg = props.cfg;
  var br = brawlerById(cfg.brawlerId);
  var mode = MODES.filter(function (m) { return m.id === cfg.mode; })[0] || MODES[0];

  useEffect(function () {
    var g = new Game(canvasRef.current, {
      brawler: br, mode: cfg.mode, mods: cfg.mods || {}, team: !!mode.team, ranked: !!mode.ranked,
      blvl: bPower(cfg.brawlerId), skinIdx: SAVE.skinSel[cfg.brawlerId] || 0, evName: cfg.evName
    }, {
      onHud: setHud,
      onFeed: function (f) { setFeed(function (x) { return x.concat([f]).slice(-4); }); },
      onEnd: function (res) { setEnd(res); props.onMatchEnd(res); },
      onEsc: function () {
        if (g.ended) return;
        var nv = !g.paused;
        g.setPaused(nv);
        setPaused(nv);
      }
    });
    gameRef.current = g;
    g.start();
    var onResize = function () { g.resize(); };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return function () {
      g.destroy();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [props.gameKey, cfg.mode, cfg.brawlerId]);

  useEffect(function () {
    if (!feed.length) return;
    var id = setTimeout(function () { setFeed(function (x) { return x.slice(1); }); }, 4200);
    return function () { clearTimeout(id); };
  }, [feed]);

  var gasChip = null;
  if (hud) {
    if (hud.isTeam) {
      gasChip = '⏱ ' + fmtTime(hud.timeLeft);
    } else {
      gasChip = hud.gasLvl > 0 ? '☠️ туман ' + hud.gasLvl + ' · след. ' + fmtTime(hud.gasIn) : '☠️ туман через ' + fmtTime(hud.gasIn);
    }
  }
  return html`<div className="game-root">
    <canvas ref=${canvasRef} className="gcv"></canvas>
    ${hud && !hud.isTeam ? html`<div className="hud-top">
      <span className="hud-chip">Осталось: <b>${hud.alive}</b></span>
      ${hud.evName ? html`<span className="hud-chip warn">🎪 ${hud.evName}</span>` : null}
      <span className="hud-chip gas">${gasChip}</span>
      <span className="hud-chip">💀 ${hud.kills}</span>
      <span className="hud-chip">🧊 ${hud.cubes}</span>
    </div>` : null}
    ${hud && hud.isTeam && hud.mode === 'brawlball' ? html`<div className="hud-top">
      <span className="hud-chip">⏱ <b>${fmtTime(hud.timeLeft)}</b></span>
      <span className="hud-chip">Голы: <b style=${{ color: '#9fd6ff' }}>${hud.score ? hud.score[0] : 0}</b> — <b style=${{ color: '#ffb1c1' }}>${hud.score ? hud.score[1] : 0}</b></span>
      <span className="hud-chip">💀 ${hud.kills}</span>
    </div>` : null}
    ${hud && hud.isTeam && hud.mode !== 'brawlball' ? html`<div className="hud-top">
      <span className="hud-chip">⏱ <b>${fmtTime(hud.timeLeft)}</b></span>
      <span className="hud-chip">💀 ${hud.kills}</span>
      <span className="hud-chip">💎 у тебя: ${hud.gems}</span>
    </div>` : null}
    ${hud && hud.isTeam && hud.mode !== 'brawlball' ? html`<div className="gem-count">
      <div className="gem-side blue"><span className="gs">💎</span>${hud.teamGems ? hud.teamGems[0] : 0}
        ${hud.gemCdTeam === 0 ? html`<span className="cd2">победа через ${Math.ceil(hud.gemCountdown)}с!</span>` : null}
      </div>
      <div className="gem-side red"><span className="gs">💎</span>${hud.teamGems ? hud.teamGems[1] : 0}
        ${hud.gemCdTeam === 1 ? html`<span className="cd2">их победа через ${Math.ceil(hud.gemCountdown)}с!</span>` : null}
      </div>
    </div>` : null}
    ${hud && hud.isTeam && hud.mode === 'brawlball' ? html`<div className="score-mid">
      <span className="sc blue">${hud.score ? hud.score[0] : 0}</span><span className="dim">:</span><span className="sc red">${hud.score ? hud.score[1] : 0}</span>
    </div>` : null}
    ${hud && hud.respawnT > 0 ? html`<div className="respawn-bar">
      <div className="rb">Возрождение…</div>
      <div className="rw2"><div style=${{ width: (100 - hud.respawnT / 4 * 100) + '%' }}></div></div>
    </div>` : null}
    <div className="corner-btns">
      <button className="cbtn" title="Звук" onClick=${props.onMute}>${Sfx.muted ? '🔇' : '🔊'}</button>
      <button className="cbtn" title="Пауза" onClick=${function () { var g = gameRef.current; if (g && !g.ended) { var nv = !g.paused; g.setPaused(nv); setPaused(nv); } }}>⏸</button>
    </div>
    <div className="feed">
      ${feed.map(function (f) { return html`<div className="feed-item" key=${f.id}>${f.txt}</div>`; })}
    </div>
    ${!IS_TOUCH && hud && !hud.ended ? html`<div className="hint">WASD — движение · ЛКМ — атака · ПКМ / SPACE — супер · ESC — пауза</div>` : null}
    ${paused && !end ? html`<div className="overlay" onClick=${function () { var g = gameRef.current; if (g) { g.setPaused(false); setPaused(false); } }}>
      <div className="panel center" onClick=${function (e) { e.stopPropagation(); }}>
        <div className="pause-title">ПАУЗА</div>
        <div className="btn-row">
          <button className="btn yellow" onClick=${function () { var g = gameRef.current; if (g) { g.setPaused(false); setPaused(false); } }}>Продолжить</button>
          <button className="btn dark" onClick=${function () { props.onExit(null); }}>Покинуть бой</button>
        </div>
      </div>
    </div>` : null}
    ${end ? html`<${EndOverlay} res=${end} onRematch=${props.onRematch} onExit=${function () { props.onExit(end); }} onOpenDrop=${props.onOpenDrop}/>` : null}
  </div>`;
}
function EndOverlay(props) {
  var r = props.res, rw = r.rewards || {};
  return html`<div className="overlay">
    <div className="panel center">
      <div className=${'big-title ' + (r.draw ? 'draw' : r.win ? 'win' : 'lose')}>${r.draw ? 'НИЧЬЯ' : r.win ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ'}</div>
      ${!r.ranked && !r.draw ? html`<div className="place">Место: <b>#${r.place}</b>${r.mode === 'showdown' || r.mode === 'event' ? ' из 6' : ' из 2'}</div>` : null}
      ${r.ranked ? html`<div className="place">${r.win ? 'Метки ранга +3' : 'Метки ранга −4'}</div>` : null}
      <div className="res-stats">
        <span className="rchip">Фрагов: <b>${r.kills}</b></span>
        ${r.mode === 'gemgrab' || r.ranked ? html`<span className="rchip">Кристаллов: <b>${r.gems}</b></span>` : null}
        ${r.mode === 'brawlball' ? html`<span className="rchip">Голов: <b>${r.goals}</b></span>` : null}
        <span className="rchip">Кубов: <b>${r.cubes}</b></span>
        <span className="rchip">Время: <b>${fmtTime(r.time)}</b></span>
      </div>
      <div className="gain-row">
        <span className="gain coins">🪙 +${rw.coins || 0}</span>
        ${rw.troph ? html`<span className="gain troph">🏆 ${rw.troph > 0 ? '+' : ''}${rw.troph}</span>` : null}
        <span className="gain xp">✨ +${rw.xp || 0} опыта</span>
        ${rw.prime ? html`<span className="gain prime">🔷 +${rw.prime}</span>` : null}
        ${rw.drop ? html`<span className="gain drop">⭐ звёздный приз!</span>` : null}
      </div>
      <div className="btn-row">
        ${rw.drop ? html`<button className="btn yellow" onClick=${props.onOpenDrop}>⭐ Открыть приз</button>` : null}
        <button className="btn yellow" onClick=${props.onRematch}>Играть снова</button>
        <button className="btn dark" onClick=${props.onExit}>В меню</button>
      </div>
    </div>
  </div>`;
}

/* ---- Открытие ящиков / призов ---- */
function BoxFX(props) {
  var fx = props.fx;
  var st = useState('shake'), phase = st[0], setPhase = st[1];
  var idx = useState(0), ri = idx[0], setRi = idx[1];
  var isStar = fx.star;
  var rewards = isStar ? [fx.loot] : fx.rewards;
  function openIt() {
    if (phase !== 'shake') return;
    Sfx.boxOpen();
    setPhase('reveal');
    if (isStar) { Sfx.reveal(true); }
  }
  function next() {
    if (ri < rewards.length - 1) { Sfx.reveal(rewards[ri + 1].big); setRi(ri + 1); }
    else { Sfx.click(); props.onClose(); }
  }
  var cur = rewards[Math.min(ri, rewards.length - 1)] || {};
  return html`<div className="boxfx" onClick=${phase === 'shake' ? openIt : null}>
    ${phase === 'shake' ? html`<React.Fragment>
      <div className="bx">${isStar ? '⭐' : (fx.def ? fx.def.icon : '📦')}</div>
      <div className="hint2">${isStar ? 'Звёздный приз! Нажми, чтобы открыть' : 'Нажми, чтобы открыть!'}</div>
    </React.Fragment>` : html`<React.Fragment>
      <div className="ray-bg"></div>
      <div className="reveal">
        <div className="ri">${cur.icon || '🎁'}</div>
        <div className="rt" style=${{ color: cur.color || '#ffd23f' }}>${cur.t || 'Награда'}</div>
        ${cur.sub ? html`<div className="rc">${cur.sub}</div>` : null}
        ${isStar ? html`<div className="rc" style=${{ color: cur.color }}>Приз: ${cur.rar}</div>` : null}
        ${cur.big ? html`<div className="rc" style=${{ color: '#69e07a' }}>✨ Редкая награда!</div>` : null}
      </div>
      <button className="btn lg yellow" onClick=${next}>
        ${ri < rewards.length - 1 ? 'Далее (' + (ri + 1) + '/' + rewards.length + ')' : 'Забрать!'}
      </button>
    </React.Fragment>`}
  </div>`;
}

/* ---- Применение результатов матча ---- */
function applyMatchRewards(res, brawlerId) {
  var toasts = [];
  var rw = res.rewards || {};
  SAVE.coins += rw.coins || 0;
  SAVE.xp += rw.xp || 0;
  addPassXp(rw.xp || 0);
  if (rw.troph) {
    var cur = SAVE.trophies[brawlerId] || 0;
    SAVE.trophies[brawlerId] = Math.max(0, cur + rw.troph);
  }
  if (rw.prime) SAVE.primes += rw.prime;
  if (rw.drop) { SAVE.pendingDrops++; toasts.push({ txt: '⭐ Получен звёздный приз! Открой его в лобби' }); }
  if (res.ranked) {
    var r = SAVE.ranked;
    if (res.win) {
      r.marks += RANKED_WIN;
      if (r.marks >= MARKS_TO_UP && r.rank < RANKS.length - 1) {
        r.marks = 0; r.rank++;
        var bonus = 30 + r.rank * 5;
        SAVE.primes += bonus;
        toasts.push({ txt: '🛡️ Новый ранг: ' + RANKS[r.rank] + '! +' + bonus + ' 🔷' });
      }
    } else {
      r.marks = Math.max(0, r.marks - RANKED_LOSS);
    }
  }
  // квесты
  var before = SAVE.quests.list.map(function (q) { return q.prog; });
  applyQuestEvent('matches', 1);
  if (res.win) applyQuestEvent('wins', 1);
  if (res.kills) applyQuestEvent('kills', res.kills);
  if (res.cubes) applyQuestEvent('cubes', res.cubes);
  if (res.boxes) applyQuestEvent('boxes', res.boxes);
  if (res.supers) applyQuestEvent('supers', res.supers);
  if (res.gems) applyQuestEvent('gems', res.gems);
  if (res.goals) applyQuestEvent('goals', res.goals);
  if (res.mode === 'event') applyQuestEvent('eventMatches', 1);
  SAVE.quests.list.forEach(function (q, i) {
    if (q.prog !== before[i]) {
      var d = questDef(q.id);
      if (d) toasts.push({ txt: '🎯 ' + d.txt + ': ' + q.prog + '/' + d.goal + (q.prog >= d.goal ? ' — готово!' : '') });
    }
  });
  // пасс уровни
  var tierWas = SAVE.pass.tier;
  if (SAVE.pass.tier > tierWas) toasts.push({ txt: '🎟️ Батл пасс: уровень ' + SAVE.pass.tier + '!' });
  // статистика
  SAVE.stats.games++;
  if (res.win) SAVE.stats.wins++;
  SAVE.stats.kills += res.kills || 0;
  SAVE.stats.cubes += res.cubes || 0;
  SAVE.stats.goals += res.goals || 0;
  SAVE.stats.gems += res.gems || 0;
  SAVE.stats.boxes += res.boxes || 0;
  SAVE.lastResult = res;
  saveNow();
  return toasts;
}

/* ---- Корневой компонент ---- */
function App() {
  var bs = useState('boot'), screen = bs[0], setScreen = bs[1];
  var tb = useState('lobby'), tab = tb[0], setTab = tb[1];
  var di = useState(null), detailBid = di[0], setDetailBid = di[1];
  var mi = useState(0), modeIdx = mi[0], setModeIdx = mi[1];
  var gk = useState(0), gameKey = gk[0], setGameKey = gk[1];
  var fxc = useState(null), boxFx = fxc[0], setBoxFx = fxc[1];
  var ts = useState([]), toasts = ts[0], setToasts = ts[1];
  var gc = useState(null), gameCfg = gc[0], setGameCfg = gc[1];
  var ms = useState(Sfx.muted), muted = ms[0], setMuted = ms[1];
  var vv = useState(0), ver = vv[0], setVer = vv[1];
  UI.bump = function () { setVer(function (x) { return x + 1; }); };

  useEffect(function () {
    if (!toasts.length) return;
    var id = setTimeout(function () { setToasts(function (x) { return x.slice(1); }); }, 3800);
    return function () { clearTimeout(id); };
  }, [toasts]);

  function pushToasts(list) {
    if (list && list.length) setToasts(function (t) { return t.concat(list).slice(-4); });
  }

  function startMM(mode) {
    Sfx.ensure(); Sfx.click();
    var M = MODES.filter(function (m) { return m.id === mode; })[0] || MODES[modeIdx];
    var evIdx = dayNum() % 7;
    var cfg = {
      brawlerId: currentBrawlerId(), mode: M.id, team: !!M.team, ranked: !!M.ranked,
      mods: M.event ? EVENTS[evIdx].mods : {}, evName: M.event ? EVENTS[evIdx].name : null
    };
    setGameCfg(cfg);
    setScreen('mm');
  }
  function playMode(m) { startMM(m); }
  function claimFree() {
    if (SAVE.freeDrop.day === dayNum()) { Sfx.deny(); return; }
    SAVE.freeDrop.day = dayNum();
    SAVE.pendingDrops++;
    saveNow(); bump(); Sfx.reward();
    openDrop();
  }
  function openDrop() {
    if (SAVE.pendingDrops <= 0) { Sfx.deny(); return; }
    SAVE.pendingDrops--;
    SAVE.stars++;
    var loot = rollStarDrop();
    saveNow(); bump();
    setBoxFx({ star: true, loot: loot });
  }
  function openBox(kind, def) {
    var mult = { box: 1, big: 3, mega: 6 }[kind] || 1;
    var rewards = [];
    for (var i = 0; i < mult; i++) rewards.push(rollBoxLoot(mult >= 3 ? 1.5 : 1));
    setBoxFx({ rewards: rewards, def: def });
  }
  function onMatchEnd(res) {
    var toasts = applyMatchRewards(res, (gameCfg || {}).brawlerId || currentBrawlerId());
    pushToasts(toasts);
    bump();
  }
  function exitToMenu(res) {
    setScreen('shell');
    setTab('lobby');
    bump();
  }
  function rematch() {
    setGameKey(function (k) { return k + 1; });
    bump();
  }
  function toggleMute() { setMuted(Sfx.toggle()); bump(); }

  lsSet('sk_sel', currentBrawlerId());

  if (screen === 'boot') return html`<${Boot} onDone=${function () { setScreen('shell'); }}/>`;
  if (screen === 'mm') return html`<${Matchmaking} cfg=${gameCfg} onReady=${function () { setScreen('game'); }} onCancel=${function () { Sfx.back(); setScreen('shell'); }}/>`;
  if (boxFx) return html`<${BoxFX} key=${'fx' + (boxFx.def ? boxFx.def.id : 'star')} fx=${boxFx} onClose=${function () { setBoxFx(null); bump(); }}/>`;
  if (screen === 'game') return html`<${GameScreen} key=${'g' + gameKey} cfg=${gameCfg} gameKey=${gameKey}
    onMatchEnd=${onMatchEnd} onRematch=${rematch} onExit=${exitToMenu} onOpenDrop=${openDrop} onMute=${toggleMute}/>`;

  function go(t, bid) { setTab(t); if (bid) setDetailBid(bid); }

  return html`<div className="shell">
    <${TopBar} go=${go} openDrop=${openDrop}/>
    <div className="main-area">
      <div className="content">
        ${tab === 'lobby' ? html`<${Lobby} modeIdx=${modeIdx} setModeIdx=${setModeIdx}
          play=${function () { startMM(MODES[modeIdx].id); }} go=${go} claimFree=${claimFree}/>` : null}
        ${tab === 'shop' ? html`<${Shop} openBox=${openBox} claimFree=${claimFree}/>` : null}
        ${tab === 'brawlers' ? html`<${Brawlers} go=${go}/>` : null}
        ${tab === 'brawler' && detailBid ? html`<${BrawlerDetail} bid=${detailBid} go=${go}
          playWith=${function (bid) { window.__sk_selBrawler = bid; lsSet('sk_sel', bid); bump(); startMM(MODES[modeIdx].id); }}/>` : null}
        ${tab === 'quests' ? html`<${Quests}/>` : null}
        ${tab === 'pass' ? html`<${PassScreen}/>` : null}
        ${tab === 'ranked' ? html`<${RankedScreen} modeIdx=${modeIdx} playMode=${playMode}/>` : null}
        ${tab === 'friends' ? html`<${Friends} modeIdx=${modeIdx} playMode=${playMode}/>` : null}
        ${tab === 'club' ? html`<${Club}/>` : null}
        ${tab === 'news' ? html`<${News}/>` : null}
        ${tab === 'profile' ? html`<${Profile}/>` : null}
      </div>
    </div>
    <${BottomNav} tab=${tab} setTab=${function (t) { setTab(t); }}/>
    <div className="q-toast">
      ${toasts.map(function (t, i) { return html`<div className="qt" key=${i}>${t.txt}</div>`; })}
    </div>
    <button className="mute-btn" onClick=${toggleMute} title="Звук">${muted ? '🔇' : '🔊'}</button>
  </div>`;
}

ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
