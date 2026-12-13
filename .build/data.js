/* ============ ДАННЫЕ ИГРЫ ============ */
'use strict';
var RARITY = ['Обычный', 'Редкий', 'Эпический', 'Мифический', 'Легендарный'];
var RARITY_C = ['#9aa7bd', '#69e07a', '#59b3ff', '#d18bff', '#ffd23f'];

/* 18 уникальных бойцов. atk.type: direct | stream | lob | melee | boomerang | homing | chain | bounce | ghost
   super.type: burst | rail | megabomb | barrage | firewall | healpulse | dash | charge | turret | freeze | cloud | leap | nova | swarm | invis */
var BRAWLERS = [
  { id:'shella', name:'Шелла', role:'Дробовик', rarity:0, color:'#ff5fa2', dark:'#a8265f',
    hp:3800, speed:168, range:6.4, reload:1.5, atkDelay:.3, deco:'bandana', weapon:'shotgun',
    atk:{type:'direct',pellets:5,spread:.44,dmg:320,bSpeed:900,bR:7,knock:130},
    chargeDiv:72,
    super:{type:'burst',pellets:9,dmg:480,spread:.6,speed:950,range:7.2,bR:9,breaks:true,pierce:true,knock:430},
    desc:'Залп дробью в упор сносит всё живое. Супер — чудовищный залп, пробивающий стены насквозь.' },
  { id:'vihr', name:'Вихрь', role:'Автомат', rarity:0, color:'#38b6ff', dark:'#0b5f9e',
    hp:2900, speed:182, range:8, reload:1.35, atkDelay:.13, deco:'visor', weapon:'smg',
    atk:{type:'direct',pellets:1,spread:.055,dmg:340,bSpeed:1080,bR:6,knock:90},
    chargeDiv:46,
    super:{type:'burst',pellets:12,dmg:310,spread:.17,speed:1150,range:8.6,bR:7,breaks:true,knock:160},
    desc:'Быстрая очередь пуль на средней дистанции. Супер — шквал огня, разносящий укрытия.' },
  { id:'yastreb', name:'Ястреб', role:'Снайпер', rarity:2, color:'#ffd23f', dark:'#a67c00',
    hp:2500, speed:152, range:11, reload:1.7, atkDelay:.36, deco:'cap', weapon:'rifle',
    atk:{type:'direct',pellets:1,spread:.02,dmg:300,dmgFar:740,bSpeed:1600,bR:5,knock:70},
    chargeDiv:56,
    super:{type:'rail',dmg:950,range:13},
    desc:'Чем дальше цель — тем больнее. Супер — энергетический луч, прошивающий всё насквозь.' },
  { id:'bombox', name:'Бомбик', role:'Артиллерист', rarity:1, color:'#ff9b3d', dark:'#a34d07',
    hp:2800, speed:160, range:7.5, reload:1.6, atkDelay:.32, deco:'helmet', weapon:'cannon',
    atk:{type:'lob',dmg:510,aoe:55,bSpeed:560},
    chargeDiv:64,
    super:{type:'megabomb',dmg:1050,aoe:120,knock:380,range:8.5},
    desc:'Швыряет бомбы через стены. Супер — мегабомба: огромный взрыв с сильной отдачей.' },
  { id:'drako', name:'Драко', role:'Поджигатель', rarity:1, color:'#ff6a3d', dark:'#a22a05',
    hp:3200, speed:175, range:4.8, reload:1.6, atkDelay:.26, deco:'flame', weapon:'flamer',
    atk:{type:'stream',dmg:230,bSpeed:760,burn:{dps:90,dur:3}},
    chargeDiv:50,
    super:{type:'firewall',dps:350,life:5,count:5,range:5.5},
    desc:'Огнемёт поджигает врагов. Супер — стена огня, пережигающая всё на пути.' },
  { id:'medik', name:'Медик', role:'Поддержка', rarity:1, color:'#6fe2a8', dark:'#12775a',
    hp:2600, speed:170, range:7.5, reload:1.4, atkDelay:.25, deco:'cross', weapon:'syringe',
    atk:{type:'direct',pellets:1,spread:.05,dmg:260,heal:300,bSpeed:1000,bR:6,knock:60},
    chargeDiv:52,
    super:{type:'healpulse',heal:1800,fieldDps:650,life:3.5,r:120},
    desc:'Био-луч лечит союзников и жжёт врагов. Супер — целительное поле для всей команды.' },
  { id:'skaut', name:'Скаут', role:'Беглец', rarity:1, color:'#ffe066', dark:'#a67c00',
    hp:2700, speed:190, range:8.5, reload:1.5, atkDelay:.16, deco:'goggles', weapon:'dual',
    atk:{type:'direct',pellets:3,spread:.12,dmg:220,bSpeed:1150,bR:5,knock:70},
    chargeDiv:44,
    super:{type:'nova',pellets:12,dmg:300,speed:1000,range:7.5,haste:3},
    desc:'Тройной быстрый залп и самые быстрые ноги. Супер — круговой залп + рывок скорости.' },
  { id:'ten', name:'Тень', role:'Ассасин', rarity:2, color:'#b56cff', dark:'#5b21a8',
    hp:2700, speed:200, range:2.1, reload:1.3, atkDelay:.3, deco:'hood', weapon:'claws',
    atk:{type:'melee',dmg:620,arc:1.9,knock:150},
    chargeDiv:40,
    super:{type:'dash',dist:5.5,dmg:850,speed:1400},
    desc:'Молниеносные когти вплотную. Супер — рывок сквозь врагов, рассекающий всех на линии.' },
  { id:'titan', name:'Титан', role:'Танк', rarity:2, color:'#7f8fa8', dark:'#39435c',
    hp:4800, speed:145, range:2.4, reload:1.6, atkDelay:.4, deco:'helmet2', weapon:'fists',
    atk:{type:'melee',dmg:760,arc:2.2,knock:220},
    chargeDiv:55,
    super:{type:'charge',dist:7,dmg:1000,speed:900,breaks:true,knock:400},
    desc:'Гора мышц. Тяжёлый удар сносит с ног. Супер — таран: ломает стены и расшвыривает врагов.' },
  { id:'frost', name:'Фрост', role:'Ледяной маг', rarity:2, color:'#9fdcff', dark:'#136e9e',
    hp:2700, speed:165, range:8.2, reload:1.5, atkDelay:.28, deco:'ice', weapon:'icewand',
    atk:{type:'direct',pellets:1,spread:.04,dmg:300,bSpeed:950,bR:6,knock:70,slow:{pct:.4,dur:2.2}},
    chargeDiv:50,
    super:{type:'freeze',r:110,dps:130,slowPct:.65,life:5,range:8.2},
    desc:'Ледяные осколки замедляют врагов. Супер — зона вечной мерзлоты на прицельной точке.' },
  { id:'hopper', name:'Хоппер', role:'Прыгун', rarity:2, color:'#a5f26f', dark:'#2f7a1a',
    hp:2600, speed:178, range:8, reload:1.45, atkDelay:.3, deco:'ears', weapon:'crossbow',
    atk:{type:'boomerang',dmg:340,bSpeed:900},
    chargeDiv:48,
    super:{type:'leap',dist:6,aoe:520,r:90,range:6},
    desc:'Клинок-бумеранг летит туда-обратно, пробивая всех. Супер — прыжок через стены с ударом.' },
  { id:'grom', name:'Гром', role:'Мортира', rarity:2, color:'#ffcf5c', dark:'#8a5a00',
    hp:2600, speed:150, range:9.5, reload:1.8, atkDelay:.4, deco:'crown', weapon:'mortar',
    atk:{type:'lob',dmg:470,aoe:50,bSpeed:520},
    chargeDiv:58,
    super:{type:'barrage',shells:7,dmg:650,aoe:60,area:170,range:9.5},
    desc:'Дальний навесной огонь через полкарты. Супер — ковровый залп из семи снарядов.' },
  { id:'tesla', name:'Тесла', role:'Изобретатель', rarity:3, color:'#59e3ff', dark:'#0677a3',
    hp:2400, speed:168, range:7, reload:1.4, atkDelay:.22, deco:'antenna', weapon:'coil',
    atk:{type:'chain',dmg:420,links:3,fall:.72},
    chargeDiv:46,
    super:{type:'turret',hp:2200,dmg:260,life:14,range:6.5},
    desc:'Разряд бьёт по цепочке до трёх целей. Супер — турель, которая сама держит оборону.' },
  { id:'niks', name:'Никс', role:'Алхимик', rarity:3, color:'#b3ff5c', dark:'#4e8a0d',
    hp:2500, speed:162, range:7.8, reload:1.5, atkDelay:.3, deco:'skull', weapon:'skullbag',
    atk:{type:'lob',dmg:150,aoe:60,bSpeed:540,field:{type:'poison',dps:170,life:4}},
    chargeDiv:44,
    super:{type:'cloud',r:150,dps:320,life:8,slowPct:.2,range:8},
    desc:'Склянки с ядом оставляют лужи отравы. Супер — гигантское облако смерти.' },
  { id:'gizmo', name:'Гизмо', role:'Инженер', rarity:3, color:'#ffd23f', dark:'#8a5a00',
    hp:2500, speed:172, range:7.5, reload:1.4, atkDelay:.25, deco:'weld', weapon:'wrench',
    atk:{type:'bounce',dmg:360,bSpeed:1000,bounces:2},
    chargeDiv:48,
    super:{type:'turret',count:2,hp:1700,dmg:230,life:12,range:6},
    desc:'Гаечный ключ рикошетит от стен. Супер — две боевые турели сразу.' },
  { id:'lyumi', name:'Люми', role:'Светомант', rarity:3, color:'#ff9ded', dark:'#9c1e79',
    hp:2350, speed:170, range:9, reload:1.5, atkDelay:.26, deco:'crystal', weapon:'prism',
    atk:{type:'bounce',dmg:380,bSpeed:1000,bounces:2},
    chargeDiv:50,
    super:{type:'nova',pellets:10,dmg:320,speed:950,range:8,bounce:true},
    desc:'Призменные болты скачут по стенам. Супер — нова из рикошетящих лучей во все стороны.' },
  { id:'maya', name:'Майя', role:'Пчеловод', rarity:4, color:'#ffe066', dark:'#8a5a00',
    hp:2300, speed:176, range:9, reload:1.5, atkDelay:.24, deco:'bee', weapon:'stinger',
    atk:{type:'homing',pellets:3,dmg:200,bSpeed:700,turn:3.5},
    chargeDiv:42,
    super:{type:'swarm',count:12,dmg:250,life:6,turn:5},
    desc:'Рой пчёл сам настигает цель. Супер — свирепая туча жалащих пчёл по всем врагам.' },
  { id:'prizrak', name:'Призрак', role:'Фантом', rarity:4, color:'#cfe3ff', dark:'#3d548a',
    hp:2400, speed:174, range:7.5, reload:1.45, atkDelay:.3, deco:'ghost', weapon:'orb',
    atk:{type:'ghost',dmg:280,bSpeed:700,bR:7},
    chargeDiv:46,
    super:{type:'invis',dur:5,haste:.4},
    desc:'Призрачные сферы летают сквозь стены. Супер — невидимость и ускорение на 5 секунд.' }
];
BRAWLERS.forEach(function(b){ b.skins = [
  { name:'Стандарт', color:b.color, dark:b.dark, price:0 },
  { name:'Неон', color:b.color, dark:b.dark, price:80, shift:120 },
  { name:'Тьма', color:b.color, dark:b.dark, price:150, shift:-90 }
];});
var UNLOCK_PRICE = [0, 60, 120, 250, 500];

var MODES = [
  { id:'showdown', name:'Одиночное столкновение', icon:'☠️', tag:'СОЛО', team:false, mw:34, mh:34,
    desc:'6 бойцов, выживает один. Ядовитый туман сжимает арену.' },
  { id:'gemgrab', name:'Захват кристаллов', icon:'💎', tag:'3 vs 3', team:true, mw:30, mh:30,
    desc:'Соберите 10 кристаллов командой и удержитесь 15 секунд.' },
  { id:'brawlball', name:'Броулбол', icon:'⚽', tag:'3 vs 3', team:true, mw:26, mh:32, ball:true,
    desc:'Футбол на поле боя: забей 2 гола раньше соперника.' },
  { id:'event', name:'Ивент недели', icon:'🎪', tag:'СОЛО+', team:false, mw:34, mh:34, event:true,
    desc:'Столкновение с особыми правилами. Награды повышенные!' },
  { id:'ranked', name:'Ранговый бой', icon:'🛡️', tag:'3 vs 3', team:true, mw:30, mh:30, ranked:true, gem:true,
    desc:'Захват кристаллов против сильных соперников. Кубки не на кону — только метки ранга.' }
];

var EVENTS = [
  { name:'Двойной урон', desc:'Весь урон удвоен!', icon:'💥', mods:{dmg:2} },
  { name:'Шквал перезарядки', desc:'Перезарядка патронов вдвое быстрее!', icon:'⚡', mods:{reload:.5} },
  { name:'Супер-заряд', desc:'Супер заряжается вдвое быстрее!', icon:'⭐', mods:{charge:2} },
  { name:'Спринт', desc:'Скорость всех бойцов +30%!', icon:'💨', mods:{speed:1.3} },
  { name:'Жирные кубы', desc:'Кубы силы дают двойную прибавку!', icon:'🧊', mods:{cubes:2} },
  { name:'Быстрый туман', desc:'Туман наступает чаще и злее!', icon:'☠️', mods:{gasFast:true} },
  { name:'Гранд-финал', desc:'Все начинают с заряженным супером!', icon:'🏆', mods:{startSuper:true} }
];

var NEWS = [
  { icon:'🎉', title:'ОБНОВЛЕНИЕ: 15 новых бойцов!', date:'13 декабря',
    text:'Встречайте: Бомбик, Драко, Медик, Скаут, Тень, Титан, Фрост, Хоппер, Гром, Тесла, Никс, Гизмо, Люми, Майя и Призрак! У каждого — уникальное оружие и супер. Открывайте их в ящиках!' },
  { icon:'💎', title:'Новый режим: Захват кристаллов', date:'13 декабря',
    text:'Классика 3 на 3! Соберите 10 кристаллов в центре арены и удержите их 15 секунд. Возрождение включено, командная игра решает.' },
  { icon:'⚽', title:'Броулбол уже здесь', date:'13 декабря',
    text:'Забивайте голы головой, пулей и супером. Два гола — победа. Гол в ворота соперника переносит вас ближе к трофеям!' },
  { icon:'🎪', title:'Ивенты недели', date:'каждый день',
    text:'Каждый день недели — особое правило: двойной урон, супер-заряд, спринт… За топ-3 в ивенте — звёздный приз!' },
  { icon:'🛡️', title:'Ранговый сезон открыт', date:'сезон 1',
    text:'Поднимайтесь от Бронзы до Мифика! За победы дают метки и праймы, за ранги — эксклюзивные награды в магазине праймов.' },
  { icon:'🎟️', title:'Батл пасс: «Звёздный сезон»', date:'30 уровней',
    text:'Выполняйте квесты, играйте матчи и забирайте награды. Премиум-дорожка: скины, мега-ящик и россыпи гемов!' }
];

var RANKS = ['Бронза I','Бронза II','Бронза III','Серебро I','Серебро II','Серебро III','Золото I','Золото II','Золото III',
  'Платина I','Платина II','Платина III','Алмаз I','Алмаз II','Алмаз III','Мифик'];
var RANK_ICON = ['🥉','🥉','🥉','🥈','🥈','🥈','🥇','🥇','🥇','🔷','🔷','🔷','💎','💎','💎','👑'];
var MARKS_TO_UP = 10, RANKED_WIN = 3, RANKED_LOSS = 4;

var ICONS = ['⭐','💥','🦊','🤖','👽','🐲','🔥','❄️','⚡','🌙','🍄','💀','🎯','🛡️','🚀','👑'];
var DEFAULT_ICONS = [0,1,2,12];

var PP_PER_LEVEL = 5;   // очков силы за уровень (растёт)
var COINS_PER_LEVEL = 22;
var MAX_LEVEL = 11;

/* Батл пасс: 30 уровней. Награды: {c:coins,g:gems,pp,b:'box|big|mega',sd:1,ic:idx,pr:primes} */
function passRewards() {
  var free = [], prem = [];
  for (var i = 1; i <= 30; i++) {
    var f = { c: 60 + (i % 5) * 20 };
    var p = { c: 120 + (i % 5) * 30 };
    if (i % 3 === 0) f.pp = 40;
    if (i % 4 === 0) p.pp = 60;
    if (i === 5) { f.g = 20; p.g = 40; }
    if (i === 10) { f.b = 'box'; p.b = 'big'; p.g = 30; }
    if (i === 15) { f.sd = 1; p.sd = 2; p.g = 30; }
    if (i === 20) { f.g = 30; p.b = 'big'; p.pr = 25; }
    if (i === 25) { f.b = 'big'; p.sd = 1; p.g = 50; }
    if (i === 30) { f.b = 'big'; p.b = 'mega'; p.g = 100; p.pr = 50; }
    free.push(f); prem.push(p);
  }
  return { free: free, prem: prem };
}
var PASS_XP_PER_TIER = 100;
var PASS_PREMIUM_PRICE = 169;

/* Квесты: ev — событие счётчика */
var QUEST_POOL = [
  { id:'m2', icon:'🎮', txt:'Сыграй 2 матча', goal:2, ev:'matches', rw:{c:80,xp:40} },
  { id:'m4', icon:'🎮', txt:'Сыграй 4 матча', goal:4, ev:'matches', rw:{c:150,xp:60} },
  { id:'w1', icon:'🏆', txt:'Победи в 1 бою', goal:1, ev:'wins', rw:{g:15,xp:50} },
  { id:'w2', icon:'🏆', txt:'Победи в 2 боях', goal:2, ev:'wins', rw:{g:30,xp:80} },
  { id:'k3', icon:'💀', txt:'Нанеси 3 фрага', goal:3, ev:'kills', rw:{c:120,xp:40} },
  { id:'k6', icon:'💀', txt:'Нанеси 6 фрагов', goal:6, ev:'kills', rw:{g:20,xp:60} },
  { id:'cube5', icon:'🧊', txt:'Собери 5 кубов силы', goal:5, ev:'cubes', rw:{c:100,xp:40} },
  { id:'sup2', icon:'⭐', txt:'Используй 2 супера', goal:2, ev:'supers', rw:{c:90,xp:30} },
  { id:'bx3', icon:'📦', txt:'Разбей 3 ящика', goal:3, ev:'boxes', rw:{pp:30,xp:30} },
  { id:'gem8', icon:'💎', txt:'Собери 8 кристаллов', goal:8, ev:'gems', rw:{c:110,xp:50} },
  { id:'goal1', icon:'⚽', txt:'Забей 1 гол в броулболе', goal:1, ev:'goals', rw:{g:20,xp:50} },
  { id:'ev1', icon:'🎪', txt:'Сыграй 1 ивент недели', goal:1, ev:'eventMatches', rw:{sd:1,xp:60} }
];

/* Магазин: пулы предметов */
var SHOP_BOXES = [
  { id:'box', t:'Ящик', d:'Случайные награды: монеты, очки силы, гемы, бойцы!', icon:'📦', price:30, cur:'gems' },
  { id:'big', t:'Большой ящик', d:'Втрое больше наград, чем в обычном!', icon:'🎁', price:80, cur:'gems' },
  { id:'mega', t:'Мега-ящик', d:'Десятикратная награда. Шанс на легендарного!', icon:'🏆', price:169, cur:'gems' }
];
function shopDaily() {
  var day = Math.floor(Date.now() / 864e5);
  var brw = BRAWLERS.filter(function(b){ return b.rarity >= 1; });
  var skinB = brw[day % brw.length];
  return [
    { id:'coins100', t:'100 монет', d:'Хватит на пару улучшений', icon:'🪙', price:50, cur:'gems', give:{c:100} },
    { id:'pp60', t:'60 очков силы', d:'Усиль любимого бойца', icon:'🔵', price:40, cur:'gems', give:{pp:60} },
    { id:'skin:' + skinB.id, t:'Скин «Неон» — ' + skinB.name, d:'Яркая неоновая расцветка', icon:'🎨', price:80, cur:'gems', give:{skin:[skinB.id,1]} },
    { id:'pr40', t:'40 праймов', d:'Валюта ранговых наград', icon:'🔷', price:60, cur:'gems', give:{pr:40} },
    { id:'gems50', t:'50 гемов', d:'Блестящие камни', icon:'💎', price:0, cur:'coins', give:{g:50}, priceCoins:900 }
  ];
}
var PRIME_SHOP = [
  { id:'pr:icon14', t:'Иконка 🚀', d:'Эксклюзив из ранговых наград', icon:'🚀', price:60, cur:'primes', give:{ic:14} },
  { id:'pr:icon15', t:'Иконка 👑', d:'Для истинных чемпионов', icon:'👑', price:80, cur:'primes', give:{ic:15} },
  { id:'pr:big', t:'Большой ящик', d:'За праймы — без гемов', icon:'🎁', price:90, cur:'primes', give:{box:'big'} },
  { id:'pr:pr60', t:'60 праймов', d:'Обмен обратно? Ну, если insist…', icon:'🔷', price:100, cur:'gems', give:{pr:60} }
];

var BOT_NAMES = ['Ворон','Шустрик','Босс','Кактус','Молния','Гроза','Пельмень','Фурия','Ржавый','Смерч','Тишь','Бугай','Ёжик','Кекс','Пират','Зевс','Хмурый','Радуга','Тортик','Шторм','Ирбис','Дизель','Вулкан','Карамель'];
var FRIEND_POOL = ['Костя_77','maxBrawl','ЛисаНаСта','GG_Витя','polza','Nastya★','Тёмный_Рыцарь','Бамблби','klyaksa','Ветерок','SunnyDay','pro100_крот'];
var CLUB = { name:'Звёздные волки', tag:'⭐WOLF', desc:'Дружный клуб про кубки и весёлые бои. Заходи на ивенты!', trophies: 12840,
  members: ['Ворон','Шустрик','Кактус','Молния','Гроза','Пельмень','Фурия','Смерч','Кекс','Пират'] };
var CLUB_CHAT = [
  { who:'Ворон', txt:'Кто на ивент? Двойной урон же!' },
  { who:'Молния', txt:'Я в деле, кидай приглашение' },
  { who:'Пельмень', txt:'Наконец-то Гизмо понерфили... шутка, он топ' },
  { who:'Гроза', txt:'Взял Мифика в клубе, теперь я неубиваем' },
  { who:'Кекс', txt:'Го броулбол, я забиваю с центра' },
  { who:'Фурия', txt:'Кто праймов набил? Дайте расклад по рангам' }
];
var TIPS = [
  'Кусты скрывают тебя от врагов — но и врагов от тебя!',
  'У Ястреба урон растёт с дистанцией: держись подальше.',
  'Кубы силы из ящиков повышают здоровье и урон до конца боя.',
  'Супер Призрака делает тебя невидимым — уходи или нападай.',
  'В Захвате кристаллов смерть высыпает твои кристаллы на пол.',
  'В Броулболе удар по мячу пинает его в сторону прицела.',
  'Туман не прощает: следи за таймером вверху экрана.',
  'Ящики ломаются супером Титана почти мгновенно.',
  'Меткий бумеранг Хоппера бьёт дважды: туда и обратно.',
  'Держи супер заряженным к финальной схватке 1 на 1.'
];
