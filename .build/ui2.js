/* ---- Квесты ---- */
function Quests(props) {
  var s = SAVE;
  function claim(q) {
    var d = questDef(q.id);
    if (!d || q.claimed || q.prog < d.goal) return;
    q.claimed = true;
    giveReward(d.rw);
    if (d.rw.xp) addPassXp(d.rw.xp);
    saveNow(); bump(); Sfx.reward();
  }
  return html`<div className="scrolly" style=${{ height: '100%', padding: '6px 2px' }}>
    <div className="h1">🎯 Ежедневные квесты <span className="sub">обновление каждый день</span></div>
    <div className="p-list">
      ${s.quests.list.map(function (q) {
        var d = questDef(q.id);
        if (!d) return null;
        var done = q.prog >= d.goal;
        return html`<div key=${q.id} className=${'card quest' + (done ? ' done' : '')}>
          <span className="qi">${d.icon}</span>
          <div className="inf">
            <div className="t">${d.txt}</div>
            <div className="p mono">${q.prog} / ${d.goal}</div>
            <div className="pb" style=${{ height: 7 }}><div style=${{ width: Math.min(100, q.prog / d.goal * 100) + '%' }}></div></div>
          </div>
          <div style=${{ textAlign: 'right' }}>
            <div style=${{ fontSize: 11, color: '#9fb2d8', fontWeight: 800, marginBottom: 6 }}>${rwToText(d.rw)}</div>
            ${q.claimed ? html`<span className="owned-t">✓ Забрано</span>`
              : html`<button className=${'btn sm ' + (done ? 'green' : 'dark')} disabled=${!done} onClick=${function () { claim(q); }}>${done ? 'Забрать' : 'В процессе'}</button>`}
          </div>
        </div>`;
      })}
    </div>
    <div className="card" style=${{ marginTop: 10 }}>
      <div style=${{ fontWeight: 900, marginBottom: 4 }}>ℹ️ Как зарабатывать</div>
      <div style=${{ fontSize: 12, color: '#9fb2d8', lineHeight: 1.5 }}>
        Играй матчи, побеждай, собирай кубы и кристаллы, разбивай ящики — прогресс квестов и опыт батл пасса капают автоматически.
      </div>
    </div>
  </div>`;
}
function addPassXp(n) {
  var p = SAVE.pass;
  p.xp += n;
  while (p.xp >= PASS_XP_PER_TIER && p.tier < 30) { p.xp -= PASS_XP_PER_TIER; p.tier++; }
  saveNow();
}

/* ---- Батл пасс ---- */
function PassScreen(props) {
  var p = SAVE.pass;
  var rw = useMemo(passRewards, []);
  function claim(tier, isPrem) {
    var arr = isPrem ? p.claimedP : p.claimedF;
    if (p.tier < tier || arr.indexOf(tier) >= 0) return;
    if (isPrem && !p.premium) return;
    arr.push(tier);
    var r = isPrem ? rw.prem[tier - 1] : rw.free[tier - 1];
    if (r) giveReward(r);
    saveNow(); bump(); Sfx.reward();
  }
  function buyPremium() {
    if (p.premium) return;
    if (SAVE.gems < PASS_PREMIUM_PRICE) { Sfx.deny(); return; }
    SAVE.gems -= PASS_PREMIUM_PRICE;
    p.premium = true;
    saveNow(); bump(); Sfx.lvlUp();
  }
  var nextTier = Math.min(30, p.tier + 1);
  return html`<div className="scrolly" style=${{ height: '100%', padding: '6px 2px' }}>
    <div className="h1">🎟️ Батл пасс «Звёздный сезон»</div>
    <div className="card" style=${{ marginBottom: 10 }}>
      <div className="pass-top">
        <div style=${{ flex: 1, minWidth: 220 }}>
          <div style=${{ fontWeight: 900, fontSize: 16 }}>Уровень ${p.tier} <span className="dim">/ 30</span></div>
          <div className="pb" style=${{ height: 12, marginTop: 6 }}><div style=${{ width: (p.tier / 30 * 100) + '%' }}></div></div>
          <div style=${{ fontSize: 11, color: '#8fa3c8', fontWeight: 700, marginTop: 4 }}>
            До уровня ${nextTier}: ${PASS_XP_PER_TIER - p.xp} опыта · опыт дают матчи и квесты
          </div>
        </div>
        ${p.premium ? html`<span className="tag" style=${{ background: '#ffd23f', color: '#3a2000', padding: '6px 14px', fontSize: 12 }}>ПРЕМИУМ АКТИВЕН</span>`
          : html`<button className="btn md yellow" onClick=${buyPremium}>💎 ${PASS_PREMIUM_PRICE} — премиум</button>`}
      </div>
    </div>
    <div className="pass-track">
      ${Array.from({ length: 30 }, function (_, i) { return i + 1; }).map(function (tier) {
        var cur = tier === p.tier;
        var f = rw.free[tier - 1], pr = rw.prem[tier - 1];
        var fOk = p.tier >= tier && p.claimedF.indexOf(tier) < 0;
        var pOk = p.premium && p.tier >= tier && p.claimedP.indexOf(tier) < 0;
        return html`<div key=${tier} className=${'tier' + (cur ? ' cur' : '') + ((p.claimedF.indexOf(tier) >= 0 && (p.claimedP.indexOf(tier) >= 0 || !p.premium)) ? ' claimed' : '')}>
          <span className="tn">${tier}</span>
          <div className="rw">
            <div className="rwc free">${rwToText(f) || '—'} ${fOk ? html`<button className="btn sm green" onClick=${function () { claim(tier, false); }}>Забрать</button>` : null}</div>
            <div className="rwc prem">★ ${rwToText(pr)} ${pOk ? html`<button className="btn sm yellow" onClick=${function () { claim(tier, true); }}>Забрать</button>` : null}</div>
          </div>
        </div>`;
      })}
    </div>
  </div>`;
}

/* ---- Ранговый бой ---- */
function RankedScreen(props) {
  var r = SAVE.ranked;
  function playRanked() { Sfx.click(); props.playMode('ranked'); }
  return html`<div className="scrolly" style=${{ height: '100%', padding: '6px 2px' }}>
    <div className="h1">🛡️ Ранговый сезон 1</div>
    <div className="card" style=${{ textAlign: 'center', padding: '22px 16px', marginBottom: 10 }}>
      <div style=${{ fontSize: 64, lineHeight: 1 }}>${RANK_ICON[r.rank]}</div>
      <div style=${{ fontSize: 26, fontWeight: 900, margin: '6px 0' }}>${RANKS[r.rank]}</div>
      <div style=${{ fontSize: 12.5, color: '#8fa3c8', fontWeight: 700, marginBottom: 12 }}>Меток: ${r.marks} / ${MARKS_TO_UP}</div>
      <div className="pb gold" style=${{ height: 14, maxWidth: 340, margin: '0 auto 14px' }}><div style=${{ width: (r.marks / MARKS_TO_UP * 100) + '%' }}></div></div>
      <div style=${{ fontSize: 12, color: '#9fb2d8', marginBottom: 14 }}>
        Победа: +${RANKED_WIN} метки · Поражение: −${RANKED_LOSS} · за победу дают 🔷праймы.<br/>
        ${r.rank < RANKS.length - 1 ? 'Повышение ранга: +' + (30 + (r.rank + 1) * 5) + ' 🔷 и бонус!' : 'Ты на вершине — Мифик!'}
      </div>
      <button className="btn lg blue" onClick=${playRanked}>🛡️ В ранговый бой</button>
    </div>
    <div className="grid c3">
      ${RANKS.map(function (name, i) {
        return html`<div key=${name} className=${'card' + (i === r.rank ? ' hl' : '')} style=${{ textAlign: 'center', padding: '10px 6px', opacity: i <= r.rank ? 1 : .55 }}>
          <div style=${{ fontSize: 26 }}>${RANK_ICON[i]}</div>
          <div style=${{ fontSize: 12, fontWeight: 900, marginTop: 2 }}>${name}</div>
        </div>`;
      })}
    </div>
  </div>`;
}

/* ---- Друзья ---- */
function Friends(props) {
  var st = useState(SAVE.friends), list = st[0], setList = st[1];
  useEffect(function () {
    if (!SAVE.friends.length) {
      var n = FRIEND_POOL.slice(0, 5).map(function (nm) { return { name: nm, status: pick(['on', 'off', 'ing']) }; });
      SAVE.friends = n; saveNow(); setList(n);
    }
  }, []);
  function addFriend() {
    var rest = FRIEND_POOL.filter(function (nm) { return !SAVE.friends.some(function (f) { return f.name === nm; }); });
    if (!rest.length) { Sfx.deny(); return; }
    SAVE.friends.push({ name: pick(rest), status: 'on' });
    saveNow(); bump(); Sfx.reward();
  }
  function refresh() {
    SAVE.friends.forEach(function (f) { f.status = pick(['on', 'on', 'off', 'ing']); });
    saveNow(); bump(); Sfx.click();
  }
  return html`<div className="scrolly" style=${{ height: '100%', padding: '6px 2px' }}>
    <div className="h1">👥 Друзья <span className="sub">${SAVE.friends.filter(function (f) { return f.status === 'on'; }).length} в сети</span></div>
    <div className="p-list">
      ${SAVE.friends.map(function (f) {
        return html`<div className="p-row" key=${f.name}>
          <div className="av">${ICONS[hash2(f.name.length, f.name.charCodeAt(0) * 16) * ICONS.length | 0] || '🙂'}</div>
          <div className="inf">
            <div className="n">${f.name}</div>
            <div className=${'s ' + (f.status === 'on' ? 'on' : '')}>
              ${f.status === 'on' ? html`<span className="dot on"></span>в сети` : f.status === 'ing' ? html`<span className="dot ing"></span>в бою` : html`<span className="dot off"></span>не в сети`}
            </div>
          </div>
          ${f.status !== 'off' ? html`<button className="btn sm blue" onClick=${function () { Sfx.click(); props.playMode(MODES[props.modeIdx].id); }}>Позвать</button>` : null}
        </div>`;
      })}
    </div>
    <div className="btn-row" style=${{ marginTop: 12 }}>
      <button className="btn md dark" onClick=${addFriend}>➕ Добавить друга</button>
      <button className="btn md dark" onClick=${refresh}>🔄 Обновить статусы</button>
    </div>
  </div>`;
}

/* ---- Клуб ---- */
function Club(props) {
  var st = useState([]), chat = st[0], setChat = st[1];
  var my = SAVE.club;
  useEffect(function () {
    var seed = CLUB_CHAT.slice(0, 3);
    setChat(seed);
    var iv = setInterval(function () {
      setChat(function (c) {
        return c.concat([CLUB_CHAT[Math.floor(Math.random() * CLUB_CHAT.length)]]).slice(-14);
      });
    }, 14000);
    return function () { clearInterval(iv); };
  }, []);
  function join() {
    SAVE.club = { name: CLUB.name, tag: CLUB.tag };
    saveNow(); bump(); Sfx.lvlUp();
  }
  function leave() {
    SAVE.club = null;
    saveNow(); bump(); Sfx.back();
  }
  function send(e) {
    e.preventDefault();
    var inp = e.target.elements.msg;
    if (!inp.value.trim()) return;
    setChat(function (c) { return c.concat([{ who: SAVE.name, me: true, txt: inp.value.trim() }]).slice(-14); });
    inp.value = '';
  }
  if (!my) {
    return html`<div className="scrolly" style=${{ height: '100%', padding: '6px 2px' }}>
      <div className="h1">🏰 Клубы</div>
      <div className="card" style=${{ marginBottom: 10 }}>
        <div className="rrow">
          <div>
            <div style=${{ fontWeight: 900, fontSize: 17 }}>${CLUB.name} <span className="dim">${CLUB.tag}</span></div>
            <div style=${{ fontSize: 12, color: '#9fb2d8', margin: '4px 0' }}>${CLUB.desc}</div>
            <div style=${{ fontSize: 12.5, fontWeight: 800, color: '#ffd23f' }}>🏆 ${CLUB.trophies} · 👤 ${CLUB.members.length + 1}/30</div>
          </div>
          <button className="btn md blue" onClick=${join}>Вступить</button>
        </div>
      </div>
      <div className="card" style=${{ opacity: .75 }}>
        <div style=${{ fontWeight: 900, marginBottom: 4 }}>Создать свой клуб</div>
        <div style=${{ fontSize: 12, color: '#9fb2d8' }}>Скоро! Пока что вступи в «${CLUB.name}».</div>
      </div>
    </div>`;
  }
  return html`<div className="scrolly" style=${{ height: '100%', padding: '6px 2px' }}>
    <div className="h1">🏰 ${my.name} <span className="sub">${my.tag}</span></div>
    <div className="card" style=${{ marginBottom: 10 }}>
      <div style=${{ fontSize: 12.5, fontWeight: 800, color: '#ffd23f', marginBottom: 6 }}>🏆 ${CLUB.trophies} трофеев клуба</div>
      <div className="p-list">
        <div className="p-row" style=${{ borderColor: '#ffd23f' }}>
          <div className="av">${ICONS[SAVE.icon] || '⭐'}</div>
          <div className="inf"><div className="n">${SAVE.name} (ты)</div><div className="s on">🏆 ${totalTrophies()}</div></div>
          <span className="tag" style=${{ background: '#ffd23f', color: '#3a2000' }}>ЛИДЕР</span>
        </div>
        ${CLUB.members.map(function (m) {
          return html`<div className="p-row" key=${m}>
            <div className="av">${ICONS[hash2(m.length, m.charCodeAt(1) * 13) * ICONS.length | 0] || '🙂'}</div>
            <div className="inf"><div className="n">${m}</div><div className="s">🏆 ${300 + (hash2(m.charCodeAt(0), 7) * 900 | 0)}</div></div>
            <span className=${'dot ' + (hash2(m.charCodeAt(0), Date.now() / 6e5 | 0) > .4 ? 'on' : 'off')}></span>
          </div>`;
        })}
      </div>
    </div>
    <div className="card">
      <div style=${{ fontWeight: 900, marginBottom: 8 }}>💬 Чат клуба</div>
      <div className="chat">
        ${chat.map(function (m, i) {
          return html`<div key=${i} className=${'msg ' + (m.me ? 'me' : 'them')}>
            <span className="who">${m.who}</span>${m.txt}
          </div>`;
        })}
      </div>
      <form onSubmit=${send} style=${{ display: 'flex', gap: 8, marginTop: 8 }}>
        <input className="tin" name="msg" placeholder="Написать в клуб…" maxLength=${80} />
        <button className="btn sm blue" type="submit">➤</button>
      </form>
    </div>
    <button className="btn md red" style=${{ marginTop: 12 }} onClick=${leave}>Покинуть клуб</button>
  </div>`;
}

/* ---- Новости ---- */
function News(props) {
  var dayIdx = dayNum() % 7;
  return html`<div className="scrolly" style=${{ height: '100%', padding: '6px 2px' }}>
    <div className="h1">📰 Новости игры</div>
    <div className="grid c2">
      ${NEWS.map(function (n, i) {
        return html`<div className="card news-item" key=${i}>
          <span className="ni2">${n.icon}</span>
          <div>
            <div className="t">${n.title}</div>
            <div className="d">${n.text}</div>
            <div className="dt">${n.date}</div>
          </div>
        </div>`;
      })}
      <div className="card news-item hl">
        <span className="ni2">${EVENTS[dayIdx].icon}</span>
        <div>
          <div className="t">Сегодня в ивенте: ${EVENTS[dayIdx].name}</div>
          <div className="d">${EVENTS[dayIdx].desc} Заходи в «Ивент недели» из лобби!</div>
          <div className="dt">каждый день</div>
        </div>
      </div>
    </div>
  </div>`;
}

/* ---- Профиль ---- */
function Profile(props) {
  var s = SAVE;
  function setName(v) { s.name = v.slice(0, 14) || 'Боец'; saveNow(); }
  function setIcon(i) {
    if (s.iconsUnlocked.indexOf(i) < 0) { Sfx.deny(); return; }
    s.icon = i; saveNow(); bump(); Sfx.click();
  }
  var lvl = profLevel(), xpIn = s.xp % 100;
  return html`<div className="scrolly" style=${{ height: '100%', padding: '6px 2px' }}>
    <div className="h1">👤 Профиль</div>
    <div className="card" style=${{ marginBottom: 10 }}>
      <div className="prof-head">
        <div className="prof-ava">${ICONS[s.icon] || '⭐'}</div>
        <div style=${{ flex: 1, minWidth: 200 }}>
          <input className="tin" defaultValue=${s.name} onBlur=${function (e) { setName(e.target.value); }} placeholder="Твой ник" maxLength=${14} />
          <div style=${{ marginTop: 8 }}>
            <div style=${{ fontSize: 12, fontWeight: 800, marginBottom: 3 }}>Уровень ${lvl} · ${xpIn}/100 опыта</div>
            <div className="pb"><div style=${{ width: xpIn + '%' }}></div></div>
          </div>
        </div>
      </div>
    </div>
    <div className="card" style=${{ marginBottom: 10 }}>
      <div style=${{ fontWeight: 900, marginBottom: 8 }}>🖼️ Иконка профиля</div>
      <div className="icon-grid">
        ${ICONS.map(function (ic, i) {
          var un = s.iconsUnlocked.indexOf(i) >= 0;
          return html`<div key=${i} className=${'icon-c' + (s.icon === i ? ' on' : '') + (un ? '' : ' lk')}
            onClick=${function () { setIcon(i); }}>${un ? ic : '🔒'}</div>`;
        })}
      </div>
      <div style=${{ fontSize: 11, color: '#8fa3c8', fontWeight: 700, marginTop: 8 }}>Новые иконки падают из звёздных призов, пасса и магазина праймов.</div>
    </div>
    <div className="card">
      <div style=${{ fontWeight: 900, marginBottom: 8 }}>📊 Статистика</div>
      <div className="grid c3">
        <div className="stat-line"><span className="sl">Матчей</span><b class="mono">${s.stats.games}</b></div>
        <div className="stat-line"><span className="sl">Побед</span><b class="mono">${s.stats.wins}</b></div>
        <div className="stat-line"><span className="sl">Фрагов</span><b class="mono">${s.stats.kills}</b></div>
        <div className="stat-line"><span className="sl">Голов</span><b class="mono">${s.stats.goals}</b></div>
        <div className="stat-line"><span className="sl">Кубов силы</span><b class="mono">${s.stats.cubes}</b></div>
        <div className="stat-line"><span className="sl">Кристаллов</span><b class="mono">${s.stats.gems}</b></div>
        <div className="stat-line"><span className="sl">Трофеев</span><b class="mono">${totalTrophies()}</b></div>
        <div className="stat-line"><span className="sl">Зв. призов</span><b class="mono">${s.stars}</b></div>
        <div className="stat-line"><span className="sl">Клуб</span><b>${s.club ? s.club.name : '—'}</b></div>
      </div>
    </div>
  </div>`;
}
