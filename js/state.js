/* Glaia - state.js
 * Player state for the New Carthage 2D adventure: look, cash, heat, HP,
 * weapons, product, story. Persists to localStorage and save-with-10-coke.txt.
 * Other modules listen with Glaia.State.on('change', fn).
 */
(function (G) {
  'use strict';

  var Cat = G.Catalog;
  var W = G.World;
  var SAVE_KEY = 'glaia.gp.v1';
  var SAVE_FILE = 'save-with-10-coke.txt';
  var SAVE_FILE_SEEN = 'glaia.gp.v1.file';
  var fileNote = '';
  var replaceFile = false;
  var JOB_LOG = {
    shift: 'shifts', play: 'played', pool: 'pools',
    load: 'loads', route: 'routes', rounds: 'rounds', file: 'files', detail: 'details', fare: 'fares', bag: 'bags',
    till: 'tills', range: 'ranges', stock: 'stocks'
  };
  var JOB_COUNT = {
    shift: 1, pool: 1, load: 1, route: 1, rounds: 1, file: 1, detail: 1, fare: 1, bag: 1,
    till: 1, range: 1, stock: 1
  };
  var QUEST_DEFS = [
    { id: 'buy', key: 'bought', need: 1, reward: 60, xp: 3, title: 'Look the part', text: 'Buy one thing from a shop on the block.' },
    { id: 'fish', key: 'fished', need: 1, reward: 70, xp: 3, title: 'Harbor catch', text: 'Land a fish at Harbor Pier.' },
    { id: 'fight', key: 'fights', need: 1, reward: 90, xp: 4, title: 'First swing', text: 'Win a street fight.' },
    { id: 'play', key: 'played', need: 1, reward: 50, xp: 3, title: 'Velvet floor', text: 'Keep the beat at the Velvet Nightclub.' },
    { id: 'hustle', key: 'hustles', need: 1, reward: 80, xp: 3, title: 'Corner work', text: 'Hustle once at The Spot or on the street.' },
    { id: 'shift', key: 'shifts', need: 1, reward: 60, xp: 3, title: 'Lucky Dog', text: 'Finish a grill shift at Lucky Dog.' },
    { id: 'chop', key: 'chops', need: 1, reward: 110, xp: 4, title: 'Hot metal', text: 'Strip a car clean at Ninth Street Chop.' },
    { id: 'spin', key: 'spins', need: 1, reward: 40, xp: 2, title: 'House money', text: 'Spin the reels once at The Royale.' },
    { id: 'smuggle', key: 'smuggles', need: 1, reward: 90, xp: 3, title: 'Quiet crate', text: 'Move a crate for the Black Market.' },
    { id: 'load', key: 'loads', need: 1, reward: 80, xp: 3, title: 'Night load', text: 'Move a set of crates at the Dock Yard.' },
    { id: 'route', key: 'routes', need: 1, reward: 55, xp: 3, title: 'Paper route', text: 'Finish a route for the Carthage Herald.' },
    { id: 'rounds', key: 'rounds', need: 1, reward: 50, xp: 3, title: 'Night rounds', text: 'Walk a round at St. Mary\'s.' },
    { id: 'file', key: 'files', need: 1, reward: 70, xp: 3, title: 'Quiet filing', text: 'File a stack at City Hall.' },
    { id: 'pool', key: 'pools', need: 1, reward: 60, xp: 3, title: 'Back room', text: 'Hustle a game of pool at the Rusty Nail.' },
    { id: 'detail', key: 'details', need: 1, reward: 50, xp: 2, title: 'Wax job', text: 'Detail a car at Lot 9.' },
    { id: 'fare', key: 'fares', need: 1, reward: 90, xp: 3, title: 'Paid fare', text: 'Run a fare out of Lot 9.' },
    { id: 'bag', key: 'bags', need: 1, reward: 40, xp: 2, title: 'Heavy bag', text: 'Work a combination at the Iron Gym.' },
    { id: 'till', key: 'tills', need: 1, reward: 70, xp: 3, title: 'Count the drawer', text: 'Match a drawer at the Bank of New Carthage.' },
    { id: 'range', key: 'ranges', need: 1, reward: 60, xp: 3, title: 'Mike\'s range', text: 'Run a lane at Iron Mike\'s.' },
    { id: 'stock', key: 'stocks', need: 1, reward: 50, xp: 2, title: 'Cooler stock', text: 'Shelve a cooler at Corner Convenience.' }
  ];
  var listeners = {};
  var state = null;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function today() { return new Date().toISOString().slice(0, 10); }

  function blankLog(date) {
    return {
      date: date, coins: 0, bought: 0, fished: 0, shifts: 0, played: 0, fights: 0, hustles: 0, chops: 0, spins: 0, smuggles: 0,
      pools: 0, loads: 0, routes: 0, rounds: 0, files: 0, details: 0, fares: 0, bags: 0,
      tills: 0, ranges: 0, stocks: 0, miniXp: {}, miniFull: {}
    };
  }

  function questDef(id) {
    for (var i = 0; i < QUEST_DEFS.length; i++) if (QUEST_DEFS[i].id === id) return QUEST_DEFS[i];
    return null;
  }

  function rollQuests(date) {
    var seed = 0;
    var i;
    for (i = 0; i < date.length; i++) seed = (seed * 33 + date.charCodeAt(i)) % 997;
    var pool = QUEST_DEFS.slice();
    var out = [];
    for (i = 0; i < 3 && pool.length; i++) {
      seed = (seed * 17 + 11) % 997;
      out.push({ id: pool.splice(seed % pool.length, 1)[0].id, claimed: false });
    }
    return out;
  }

  /* Rolls the daily log when the date changes. Returns true if the save changed. */
  function ensureDaily() {
    var d = today();
    var dirty = false;
    if (!state.log || state.log.date !== d) {
      state.log = blankLog(d);
      state.quests = rollQuests(d);
      dirty = true;
    } else if (!state.quests || !state.quests.length) {
      state.quests = rollQuests(d);
      dirty = true;
    }
    return dirty;
  }

  function has(k) {
    if (!state) return false;
    return (state.abilities || []).indexOf(k) >= 0 || (state.perks || []).indexOf(k) >= 0;
  }

  function attr(k) {
    return (state.attributes && state.attributes[k]) || 5;
  }

  /* Old saves had no gym. Hand them the points their level already earned. */
  function ensureGrowth() {
    var dirty = false;
    if (!state.attributes) {
      state.attributes = { str: 5, agi: 5, tou: 5, cha: 5, int: 5 };
      state.attributePoints = Math.max(0, progress().level - 1);
      state.abilityPoints = Math.max(0, progress().level - 1);
      dirty = true;
    }
    if (typeof state.attributePoints !== 'number') state.attributePoints = 0;
    if (typeof state.abilityPoints !== 'number') state.abilityPoints = 0;
    if (!Array.isArray(state.abilities)) state.abilities = [];
    if (!Array.isArray(state.perks)) state.perks = [];
    if (!state.perkTaken || typeof state.perkTaken !== 'object') state.perkTaken = {};
    if (ensureThrowables(state)) dirty = true;
    if (!state.undyingUsed) state.undyingUsed = 0;
    if (!state.perkPending) {
      var tiers = [5, 10, 15, 20];
      var i;
      for (i = 0; i < tiers.length; i++) {
        if (progress().level >= tiers[i] && !state.perkTaken[tiers[i]]) {
          state.perkPending = tiers[i];
          dirty = true;
          break;
        }
      }
    }
    return dirty;
  }

  function grantXp(n) {
    n = Math.max(0, Math.round(n || 0));
    if (!n) return 0;
    if (has('quicklearner')) n = Math.round(n * 1.1);
    if (has('legend')) n = Math.round(n * 1.2);
    if (!n) return 0;
    var before = progress().level;
    state.xp = (state.xp || 0) + n;
    var gained = progress().level - before;
    if (gained > 0) {
      state.attributePoints = (state.attributePoints || 0) + gained;
      state.abilityPoints = (state.abilityPoints || 0) + gained;
      [5, 10, 15, 20].forEach(function (tier) {
        if (before < tier && progress().level >= tier && !(state.perkTaken && state.perkTaken[tier])) {
          state.perkPending = tier;
        }
      });
      state.ticker = 'Level ' + progress().level + '. Unspent points wait at the Iron Gym.';
    }
    return n;
  }

  function xpWords(n) {
    n = n || 0;
    return n ? (' +' + n + ' xp.') : '';
  }

  /* One run. base is showing up. step is each tier or clean beat.
     cap is the most one run pays. day is full-rate XP from that game before it pays half, then nothing.
     Level 1 wants 420, so grinding one game cannot buy it. */
  var MINI_XP = {
    shift:   { base: 4, step: 2, cap: 16, day: 32 },
    fish:    { base: 1, step: 2, cap: 7,  day: 32 },
    play:    { base: 3, step: 3, cap: 12, day: 24 },
    bag:     { base: 3, step: 1, cap: 10, day: 20 },
    range:   { base: 3, step: 2, cap: 14, day: 28 },
    stock:   { base: 2, step: 2, cap: 12, day: 24 },
    till:    { base: 3, step: 2, cap: 14, day: 28 },
    rounds:  { base: 2, step: 2, cap: 10, day: 20 },
    load:    { base: 3, step: 2, cap: 12, day: 24 },
    route:   { base: 2, step: 1, cap: 8,  day: 16 },
    detail:  { base: 2, step: 2, cap: 10, day: 20 },
    fare:    { base: 3, step: 2, cap: 12, day: 24 },
    file:    { base: 3, step: 2, cap: 12, day: 24 },
    pool:    { base: 0, step: 0, cap: 15, day: 30 },
    race:    { base: 0, step: 0, cap: 20, day: 40 },
    chop:    { base: 2, step: 2, cap: 12, day: 24 },
    smuggle: { base: 2, step: 2, cap: 10, day: 24 },
    hustle:  { base: 4, step: 1, cap: 10, day: 12 },
    score:   { base: 6, step: 4, cap: 30, day: 48 },
    cards:   { base: 0, step: 1, cap: 3,  day: 8 },
    spin:    { base: 0, step: 1, cap: 3,  day: 8 },
    dice:    { base: 0, step: 1, cap: 2,  day: 6 },
    shake:   { base: 1, step: 1, cap: 4,  day: 8 }
  };

  var SCORE_RANK = {
    convenience: 0, liquor: 1, jewelry: 2, armored: 3, casino: 4, bank: 5, mansion: 6
  };

  function takeMiniXp(kind, tier, opts) {
    opts = opts || {};
    ensureDaily();
    if (!state.log || typeof state.log !== 'object') return 0;
    if (!state.log.miniXp || typeof state.log.miniXp !== 'object') state.log.miniXp = {};
    var row = MINI_XP[kind] || { base: 2, step: 1, cap: 8, day: 24 };
    var t = Math.max(0, Math.floor(Number(tier) || 0));
    var raw = (typeof opts.flat === 'number') ? opts.flat : (row.base + t * row.step);
    if (typeof opts.scale === 'number') raw = Math.round(raw * opts.scale);
    raw = Math.max(0, Math.min(row.cap, Math.round(raw)));
    var spent = state.log.miniXp[kind] || 0;
    var day = row.day || 24;
    var pay = raw;
    if (spent >= day * 2) pay = 0;
    else if (spent >= day) pay = raw ? Math.max(1, Math.round(raw * 0.5)) : 0;
    if (pay && spent + pay > day * 2) pay = Math.max(0, day * 2 - spent);
    state.log.miniXp[kind] = spent + pay;
    if (raw > 0 && pay === 0) {
      if (!state.log.miniFull || typeof state.log.miniFull !== 'object') state.log.miniFull = {};
      if (!state.log.miniFull[kind]) {
        state.log.miniFull[kind] = 1;
        state.ticker = 'That work is tapped until tomorrow. The cash still counts.';
      }
    }
    return pay;
  }

  function dayHash(day) {
    return (((day | 0) * 1103515245 + 12345) >>> 0);
  }

  var SALE_SHOPS = [
    { shop: 'guns', mult: 0.5, label: 'Iron Mike is dumping the rack. Guns, vests, ammo, and bombs are half off.' },
    { shop: 'clothes', mult: 0.6, label: 'The clothing racks are on sale. Forty percent off.' },
    { shop: 'cars', mult: 0.75, label: 'Lot 9 is clearing metal. Cars and gas cans are a quarter off.' },
    { shop: 'store', mult: 0.5, label: 'Raj is dumping the cooler. Corner stock is half off.' },
    { shop: 'hospital', mult: 0.5, label: 'St. Mary\'s is running a clinic day. Patches are half off.' },
    { shop: 'tavern', mult: 0.5, label: 'The bar is pouring cheap. Drinks are half off.' }
  ];

  function rollEconomy(day) {
    var n = dayHash(day);
    if ((n % 100) < 52) return { day: day, kind: 'none', label: '' };
    var pick = Math.floor(n / 100) % 5;
    if (pick === 0) {
      var shop = SALE_SHOPS[Math.floor(n / 500) % SALE_SHOPS.length];
      return { day: day, kind: 'sale', shop: shop.shop, mult: shop.mult, label: shop.label };
    }
    if (pick === 1) {
      var keys = Object.keys(W.PRODUCTS);
      var drug = keys[Math.floor(n / 500) % keys.length];
      var dname = (W.PRODUCTS[drug] && W.PRODUCTS[drug].name) || drug;
      return { day: day, kind: 'flood', drug: drug, mult: 0.45, label: 'The ' + dname + ' market is flooded. Street price is on the floor.' };
    }
    if (pick === 2) return { day: day, kind: 'fish', mult: 2, label: 'The pier is paying double on every fish.' };
    if (pick === 3) return { day: day, kind: 'purse', mult: 2, label: 'Fight Club purses are doubled tonight.' };
    return { day: day, kind: 'hustle', mult: 1.5, label: 'The corner is loose. Hustle pays half again.' };
  }

  /* Recomputed from the day, so a reload cannot reroll the street. */
  var economyCache = null;

  function economyNow() {
    if (!state) return { day: 1, kind: 'none', label: '' };
    var day = state.day || 1;
    if (!economyCache || economyCache.day !== day) economyCache = rollEconomy(day);
    return economyCache;
  }

  function shelfPrice(n, shop) {
    var ev = economyNow();
    if (!shop || !ev || ev.kind !== 'sale' || ev.shop !== shop) return Math.max(1, Math.round(n));
    return Math.max(1, Math.round(n * ev.mult));
  }

  function cagePurse(cash) {
    var n = cash;
    if (W.weekday(state.day).name.indexOf('Thursday') === 0) n *= 2;
    var ev = economyNow();
    if (ev && ev.kind === 'purse') n *= 2;
    return n;
  }

  function priceOf(n, shop) {
    var m = 1;
    if (attr('cha') > 5) m -= Math.min(0.2, (attr('cha') - 5) * 0.02);
    if (has('haggler')) m -= 0.1;
    var base = Math.max(1, Math.round(n * Math.max(0.5, m)));
    if (!shop) return base;
    var ev = economyNow();
    if (ev && ev.kind === 'sale' && ev.shop === shop) return Math.max(1, Math.round(base * ev.mult));
    return base;
  }

  function ensureThrowables(body) {
    if (!body) return false;
    var dirty = false;
    if (!body.throwables || typeof body.throwables !== 'object' || Array.isArray(body.throwables)) {
      body.throwables = { frag: 0, molotov: 0, c4: 0 };
      return true;
    }
    ['frag', 'molotov', 'c4'].forEach(function (k) {
      if (typeof body.throwables[k] !== 'number' || body.throwables[k] < 0) {
        body.throwables[k] = 0;
        dirty = true;
      }
    });
    return dirty;
  }

  function consumableHeal(key) {
    var c = W.CONSUMABLES[key];
    if (!c || !c.heal) return 0;
    var healN = c.heal;
    if (has('ironstomach')) healN = Math.round(healN * 1.25);
    if (has('streetdoc')) healN = Math.round(healN * 1.5);
    return healN;
  }

  /* XP to leave this level. Early levels are a few real jobs; later ones are a plan. */
  function needFor(level) {
    var n = level - 1;
    return Math.round(420 + n * 180 + n * n * 22);
  }

  function progressOf(xp) {
    xp = xp || 0;
    var level = 1;
    var into = xp;
    var need = needFor(1);
    while (into >= need && level < 40) {
      into -= need;
      level += 1;
      need = needFor(level);
    }
    return { level: level, into: into, need: need, xp: xp };
  }

  function progress() {
    return progressOf(state.xp || 0);
  }

  function freshPrices() {
    var prices = {};
    Object.keys(W.PRODUCTS).forEach(function (k) {
      var d = W.PRODUCTS[k];
      prices[k] = { price: d.base, prev: d.base };
    });
    return prices;
  }

  function rollPrices(into) {
    Object.keys(W.PRODUCTS).forEach(function (key) {
      var d = W.PRODUCTS[key];
      var prev = into[key] ? into[key].price : d.base;
      var p = prev + (d.base - prev) * 0.35 + (Math.random() * 2 - 1) * d.base * d.vol;
      var shock = Math.random();
      if (shock < 0.10) p *= 1.5 + Math.random() * 0.5;
      else if (shock < 0.20) p *= 0.4 + Math.random() * 0.2;
      p = Math.max(Math.round(d.base * 0.3), Math.round(p));
      p = Math.min(Math.round(d.base * 2.5), p);
      into[key] = { price: p, prev: prev };
    });
  }

  function blankAmmo() {
    var a = {};
    if (!W.AMMO) return a;
    Object.keys(W.AMMO).forEach(function (k) { a[k] = 0; });
    return a;
  }

  /* Old saves own guns and no belts. One box per owned firearm, once. */
  function seedAmmo(body) {
    if (!body) return false;
    var had = !!(body.ammo && typeof body.ammo === 'object');
    var next = blankAmmo();
    if (had) {
      Object.keys(next).forEach(function (k) {
        if (typeof body.ammo[k] === 'number' && body.ammo[k] > 0) next[k] = Math.floor(body.ammo[k]);
      });
    } else if (body.weapons && Array.isArray(body.weapons.owned)) {
      body.weapons.owned.forEach(function (k) {
        var w = W.WEAPONS[k];
        if (w && w.ammo && W.AMMO[w.ammo]) next[w.ammo] += W.AMMO[w.ammo].pack;
      });
    }
    body.ammo = next;
    return !had;
  }

  function ensureAmmoTree() {
    return seedAmmo(state);
  }

  /* Mods stay on the gun they were fitted to. Unknown ids and a third mod are dropped. */
  function ensureGunMods(body) {
    if (!body) return false;
    var dirty = false;
    if (!body.gunMods || typeof body.gunMods !== 'object' || Array.isArray(body.gunMods)) {
      body.gunMods = {};
      return true;
    }
    var cap = W.GUN_MOD_CAP || 2;
    Object.keys(body.gunMods).forEach(function (gun) {
      var w = W.WEAPONS[gun];
      var list = body.gunMods[gun];
      if (!w || !w.ammo || !Array.isArray(list)) {
        delete body.gunMods[gun];
        dirty = true;
        return;
      }
      var next = [];
      list.forEach(function (id) {
        var m = W.GUN_MODS && W.GUN_MODS[id];
        if (!m || next.indexOf(id) >= 0) { dirty = true; return; }
        if (m.fits && m.fits.indexOf(w.type) < 0) { dirty = true; return; }
        if (next.length >= cap) { dirty = true; return; }
        next.push(id);
      });
      if (next.length !== list.length) dirty = true;
      body.gunMods[gun] = next;
    });
    return dirty;
  }

  function ensureGunModTree() {
    return ensureGunMods(state);
  }

  function blankArmor() {
    return { equipped: '', owned: [], pool: {} };
  }

  function ensureArmor(body) {
    if (!body) return false;
    var dirty = false;
    var a = body.armor;
    if (!a || typeof a !== 'object' || Array.isArray(a)) {
      body.armor = blankArmor();
      return true;
    }
    if (typeof a.equipped !== 'string') { a.equipped = ''; dirty = true; }
    if (!Array.isArray(a.owned)) { a.owned = []; dirty = true; }
    if (!a.pool || typeof a.pool !== 'object' || Array.isArray(a.pool)) { a.pool = {}; dirty = true; }
    var owned = [];
    a.owned.forEach(function (id) {
      var def = W.ARMOR && W.ARMOR[id];
      if (!def || owned.indexOf(id) >= 0) { dirty = true; return; }
      owned.push(id);
      var n = a.pool[id];
      if (typeof n !== 'number' || n < 0 || n > def.points) {
        a.pool[id] = def.points;
        dirty = true;
      }
    });
    if (owned.length !== a.owned.length) dirty = true;
    a.owned = owned;
    if (!a.equipped || owned.indexOf(a.equipped) < 0) {
      if (a.equipped) dirty = true;
      a.equipped = '';
    }
    Object.keys(a.pool).forEach(function (id) {
      if (owned.indexOf(id) < 0) { delete a.pool[id]; dirty = true; }
    });
    return dirty;
  }

  function ensureArmorTree() {
    return ensureArmor(state);
  }

  function fresh() {
    var s = {
      version: 2,
      look: clone(Cat.DEFAULT_LOOK),
      gold: Cat.STARTER_GOLD,
      bank: 0,
      inventory: {},
      equipped: {},
      lastDaily: '',
      xp: 0,
      log: blankLog(''),
      quests: [],
      cooldowns: {},
      stats: { coins: 0, spent: 0, fish: 0, jobs: 0, quests: 0, fights: 0, kills: 0, hustles: 0 },
      created: false,
      hp: 100,
      maxHp: 100,
      heat: 0,
      streetCred: 0,
      day: 1,
      hour: 6,
      minute: 0,
      weapons: { equipped: 'fists', owned: ['fists'] },
      armor: { equipped: '', owned: [], pool: {} },
      gunMods: {},
      ammo: blankAmmo(),
      consumables: { bandages: 2, adrenaline: 0, energy: 1 },
      product: { weed: 0, mdma: 0, meth: 0, coke: 0, heroin: 0, fentanyl: 0 },
      stash: { weed: 0, mdma: 0, meth: 0, coke: 0, heroin: 0, fentanyl: 0 },
      drugLedger: { totals: {}, buys: [] },
      safehouseLevel: 0,
      drugPrices: freshPrices(),
      story: { completed: [], flags: {}, heard: {} },
      territories: { downtown: false, harbor: false, industrial: false, projects: false, suburbs: false, financial: false, cityhall: false, airport: false },
      businesses: { hotdog: false, carwash: false, bar: false, nightclub: false, druglab: false, pawnshop: false, casino: false },
      crew: {},
      jobsDoneToday: { day: 1, hustle: false, scout: false, sleep: false },
      flags: { metV: false, nextExtra: false },
      attributes: { str: 5, agi: 5, tou: 5, cha: 5, int: 5 },
      attributePoints: 0,
      abilityPoints: 0,
      abilities: [],
      perks: [],
      perkTaken: {},
      perkPending: 0,
      throwables: { frag: 0, molotov: 0, c4: 0 },
      undyingUsed: 0,
      diceStake: 0,
      poolRack: null,
      garage: { owned: [], equipped: '', driving: false, x: 0, fuel: {}, mods: {} },
      ticker: 'New Carthage is up. The rain is already on the block. The guns are not a rumor.',
      cheats: false
    };
    Cat.STARTER_ITEMS.forEach(function (id) {
      s.inventory[id] = 1;
    });
    return s;
  }

  function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); }
  function emit(evt, data) {
    (listeners[evt] || []).forEach(function (fn) {
      try { fn(data); } catch (e) { console.error('[Glaia] listener error', e); }
    });
  }

  /* Owned fronts, blocks, guns, cars, crew, and stock must survive a stale txt. */
  function truthyOwn(v) {
    return v === true || v === 1 || v === 'true';
  }

  function orOwn(base, extra) {
    var out = Object.assign({}, base || {});
    if (!extra || typeof extra !== 'object') return out;
    Object.keys(extra).forEach(function (k) {
      if (truthyOwn(extra[k])) out[k] = true;
      else if (!truthyOwn(out[k]) && extra[k] === false) out[k] = false;
    });
    return out;
  }

  function maxCounts(base, extra) {
    var out = Object.assign({}, base || {});
    if (!extra || typeof extra !== 'object') return out;
    Object.keys(extra).forEach(function (k) {
      var n = countOf(extra[k]);
      if (n === null) return;
      var c = countOf(out[k]);
      if (c === null || n > c) out[k] = n;
    });
    return out;
  }

  function unionList(a, b) {
    var out = [];
    function add(list) {
      if (!Array.isArray(list)) return;
      list.forEach(function (id) {
        if (id && out.indexOf(id) < 0) out.push(id);
      });
    }
    add(a);
    add(b);
    return out;
  }

  function foldGains(base, extra) {
    if (!base || !extra || base === extra) return;
    base.businesses = orOwn(base.businesses, extra.businesses);
    base.territories = orOwn(base.territories, extra.territories);
    base.inventory = maxCounts(base.inventory, extra.inventory);
    base.product = maxCounts(base.product, extra.product);
    base.stash = maxCounts(base.stash, extra.stash);
    base.consumables = maxCounts(base.consumables, extra.consumables);
    base.throwables = maxCounts(base.throwables, extra.throwables);
    base.ammo = maxCounts(base.ammo, extra.ammo);
    var sh = Math.max(countOf(base.safehouseLevel) || 0, countOf(extra.safehouseLevel) || 0);
    base.safehouseLevel = sh;
    if ((countOf(base.bank) || 0) === 0 && countOf(extra.bank) > 0) base.bank = countOf(extra.bank);
    if ((countOf(base.xp) || 0) === 0 && countOf(extra.xp) > 0) base.xp = countOf(extra.xp);
    if ((countOf(base.streetCred) || 0) < (countOf(extra.streetCred) || 0)) base.streetCred = countOf(extra.streetCred);
    if (!base.weapons || typeof base.weapons !== 'object') base.weapons = { equipped: 'fists', owned: ['fists'] };
    var ownedGuns = unionList(base.weapons.owned, extra.weapons && extra.weapons.owned);
    if (ownedGuns.indexOf('fists') < 0) ownedGuns.unshift('fists');
    base.weapons.owned = ownedGuns;
    if (ownedGuns.indexOf(base.weapons.equipped) < 0) {
      base.weapons.equipped = (extra.weapons && extra.weapons.equipped) || 'fists';
    }
    if (!base.gunMods || typeof base.gunMods !== 'object' || Array.isArray(base.gunMods)) base.gunMods = {};
    Object.keys(extra.gunMods || {}).forEach(function (gun) {
      var merged = unionList(base.gunMods[gun], extra.gunMods[gun]);
      var cap = (W.GUN_MOD_CAP || 2);
      if (merged.length > cap) merged = merged.slice(0, cap);
      base.gunMods[gun] = merged;
    });
    if (extra.armor && typeof extra.armor === 'object' && !Array.isArray(extra.armor)) {
      if (!base.armor || typeof base.armor !== 'object' || Array.isArray(base.armor)) base.armor = { equipped: '', owned: [], pool: {} };
      base.armor.owned = unionList(base.armor.owned, extra.armor.owned);
      base.armor.pool = maxCounts(base.armor.pool, extra.armor.pool);
      if (!base.armor.equipped && extra.armor.equipped) base.armor.equipped = extra.armor.equipped;
    }
    foldLedger(base, extra);
    if (!base.garage || typeof base.garage !== 'object') base.garage = { owned: [], equipped: '', fuel: {}, mods: {} };
    var eg = extra.garage || {};
    base.garage.owned = unionList(base.garage.owned, eg.owned);
    if (!base.garage.equipped && eg.equipped) base.garage.equipped = eg.equipped;
    base.garage.fuel = maxCounts(base.garage.fuel, eg.fuel);
    base.garage.mods = base.garage.mods || {};
    Object.keys(eg.mods || {}).forEach(function (id) {
      var m = eg.mods[id] || {};
      var cur = base.garage.mods[id] || {};
      base.garage.mods[id] = mergeMods(cur, m);
    });
    var extraNewer = (extra.savedAt || 0) > (base.savedAt || 0);
    if (!base.crew || typeof base.crew !== 'object') base.crew = {};
    Object.keys(extra.crew || {}).forEach(function (id) {
      var e = extra.crew[id];
      if (!e || !e.hired) return;
      var cur = base.crew[id];
      if (!cur || !cur.hired) {
        base.crew[id] = JSON.parse(JSON.stringify(e));
        return;
      }
      if (extraNewer) cur.post = e.post || '';
      else if (!cur.post && e.post && (extra.savedAt || 0) >= (base.savedAt || 0)) cur.post = e.post;
      if (!cur.look && e.look) cur.look = JSON.parse(JSON.stringify(e.look));
      else if (cur.look && e.look && !cur.look.premade && e.look.premade) cur.look.premade = e.look.premade;
      cur.inventory = maxCounts(cur.inventory, e.inventory);
      if (!cur.equipped) cur.equipped = {};
      Object.keys(e.equipped || {}).forEach(function (slot) {
        if (!cur.equipped[slot] && e.equipped[slot]) cur.equipped[slot] = e.equipped[slot];
      });
      if (!cur.weapons || typeof cur.weapons !== 'object') cur.weapons = { equipped: 'fists', owned: ['fists'] };
      var guns = unionList(cur.weapons.owned, e.weapons && e.weapons.owned);
      if (guns.indexOf('fists') < 0) guns.unshift('fists');
      cur.weapons.owned = guns;
      if (guns.indexOf(cur.weapons.equipped) < 0) {
        cur.weapons.equipped = (e.weapons && guns.indexOf(e.weapons.equipped) >= 0) ? e.weapons.equipped : 'fists';
      }
      if (!cur.kit && e.kit) cur.kit = true;
      if (typeof cur.hp !== 'number' && typeof e.hp === 'number') cur.hp = e.hp;
      if (typeof cur.maxHp !== 'number' && typeof e.maxHp === 'number') cur.maxHp = e.maxHp;
    });
    base.abilities = unionList(base.abilities, extra.abilities);
    base.perks = unionList(base.perks, extra.perks);
    if (!base.perkTaken || typeof base.perkTaken !== 'object') base.perkTaken = {};
    Object.keys(extra.perkTaken || {}).forEach(function (k) {
      if (extra.perkTaken[k]) base.perkTaken[k] = extra.perkTaken[k];
    });
    var done = unionList(base.story && base.story.completed, extra.story && extra.story.completed);
    var flags = {};
    Object.keys((base.story && base.story.flags) || {}).forEach(function (k) {
      if (base.story.flags[k]) flags[k] = true;
    });
    Object.keys((extra.story && extra.story.flags) || {}).forEach(function (k) {
      if (extra.story.flags[k]) flags[k] = true;
    });
    var heard = Object.assign({}, (base.story && base.story.heard) || {}, (extra.story && extra.story.heard) || {});
    base.story = { completed: done, flags: flags, heard: heard };
    if (!base.equipped) base.equipped = {};
    Object.keys(extra.equipped || {}).forEach(function (slot) {
      if (!base.equipped[slot] && extra.equipped[slot]) base.equipped[slot] = extra.equipped[slot];
    });
    if (!base.stats) base.stats = {};
    Object.keys(extra.stats || {}).forEach(function (k) {
      var n = countOf(extra.stats[k]);
      if (n === null) return;
      if ((countOf(base.stats[k]) || 0) < n) base.stats[k] = n;
    });
    if (extra.attributes) {
      if (!base.attributes) base.attributes = { str: 5, agi: 5, tou: 5, cha: 5, int: 5 };
      ['str', 'agi', 'tou', 'cha', 'int'].forEach(function (k) {
        var n = countOf(extra.attributes[k]);
        if (n !== null && n > (countOf(base.attributes[k]) || 0)) base.attributes[k] = n;
      });
    }
    if (!base.flags) base.flags = {};
    Object.keys(extra.flags || {}).forEach(function (k) {
      if (!extra.flags[k]) return;
      if (extraNewer || base.flags[k] === undefined) base.flags[k] = extra.flags[k];
    });
    if (extra.log && base.log && extra.log.date && base.log.date && extra.log.date !== base.log.date) {
      if (extra.log.date > base.log.date) {
        base.log = JSON.parse(JSON.stringify(extra.log));
        if (Array.isArray(extra.quests) && extra.quests.length) base.quests = JSON.parse(JSON.stringify(extra.quests));
      }
    } else if (extra.log && base.log && extra.log.date && extra.log.date === base.log.date) {
      Object.keys(extra.log).forEach(function (k) {
        var n = countOf(extra.log[k]);
        if (n !== null && n > (countOf(base.log[k]) || 0)) base.log[k] = n;
      });
      if (Array.isArray(extra.quests) && Array.isArray(base.quests)) {
        extra.quests.forEach(function (q) {
          if (!q || !q.id) return;
          var hit = null;
          base.quests.forEach(function (b) { if (b && b.id === q.id) hit = b; });
          if (!hit) base.quests.push({ id: q.id, claimed: !!q.claimed });
          else if (q.claimed) hit.claimed = true;
        });
      }
    }
    if (!base.cooldowns || typeof base.cooldowns !== 'object') base.cooldowns = {};
    Object.keys(extra.cooldowns || {}).forEach(function (k) {
      var n = countOf(extra.cooldowns[k]);
      if (n !== null && n > (countOf(base.cooldowns[k]) || 0)) base.cooldowns[k] = n;
    });
    var bd = base.jobsDoneToday || { day: 0, hustle: false, scout: false, sleep: false };
    var ed = extra.jobsDoneToday;
    if (ed && typeof ed.day === 'number' && ed.day > (bd.day || 0)) {
      base.jobsDoneToday = { day: ed.day, hustle: !!ed.hustle, scout: !!ed.scout, sleep: !!ed.sleep };
    } else if (ed && ed.day === bd.day) {
      base.jobsDoneToday = bd;
      if (ed.hustle) bd.hustle = true;
      if (ed.scout) bd.scout = true;
      if (ed.sleep) bd.sleep = true;
    }
  }

  function pickRicher(a, b) {
    if (!a) return b;
    if (!b) return a;
    var as = (a.xp || 0) * 1000 + (a.day || 0);
    var bs = (b.xp || 0) * 1000 + (b.day || 0);
    if (as !== bs) return as > bs ? a : b;
    var at = a.savedAt || 0;
    var bt = b.savedAt || 0;
    if (at !== bt) return at > bt ? a : b;
    return a;
  }

  function blendSaves(play, file) {
    if (!play) return file;
    if (!file) return play;
    var base = pickRicher(play, file);
    var other = base === play ? file : play;
    var out = JSON.parse(JSON.stringify(base));
    foldGains(out, other);
    var seat = out.focus === 1 ? 1 : 0;
    var kept = (Array.isArray(out.bodies) && out.bodies[seat]) || null;
    if (!kept && out.parked && Array.isArray(out.parked.bodies)) kept = out.parked.bodies[seat] || null;
    if (kept) foldGains(out, kept);
    out.bodies = null;
    out.parked = null;
    out.coop = false;
    out.focus = 0;
    out.cheats = !!(play.cheats || file.cheats);
    out.version = 2;
    return out;
  }

  function stableSave(obj) {
    function walk(v) {
      if (Array.isArray(v)) return '[' + v.map(walk).join(',') + ']';
      if (v && typeof v === 'object') {
        return '{' + Object.keys(v).sort().map(function (k) {
          return JSON.stringify(k) + ':' + walk(v[k]);
        }).join(',') + '}';
      }
      return JSON.stringify(v);
    }
    return walk(obj);
  }

  function noteSeen(text) {
    try {
      var obj = JSON.parse(text);
      if (!obj || (obj.version !== 1 && obj.version !== 2)) return;
      if (obj.wipe) delete obj.wipe;
      localStorage.setItem(SAVE_FILE_SEEN, stableSave(obj));
    } catch (e) { /* keep the previous stamp */ }
  }

  var fileQueue = '';
  var fileBusy = false;
  var SAVE_POSTS = [SAVE_FILE, 'http://127.0.0.1:8765/save'];

  function pushFile(text) {
    fileQueue = text;
    if (fileBusy) return;
    fileBusy = true;
    function send(i) {
      if (i >= SAVE_POSTS.length) {
        fileBusy = false;
        if (fileQueue !== text) pushFile(fileQueue);
        return;
      }
      var headers = { 'Content-Type': 'text/plain;charset=UTF-8' };
      if (text.indexOf('"wipe":true') !== -1) headers['X-Glaia-Replace'] = '1';
      fetch(SAVE_POSTS[i], {
        method: 'POST',
        cache: 'no-store',
        headers: headers,
        body: text
      }).then(function (res) {
        if (!res.ok) throw new Error('save');
        return res.text();
      }).then(function (stored) {
        noteSeen(stored || text);
        fileBusy = false;
        if (fileQueue !== text) pushFile(fileQueue);
      }).catch(function () { send(i + 1); });
    }
    send(0);
  }

  function save() {
    if (!state) return false;
    state.savedAt = Date.now();
    var text = '';
    try { text = JSON.stringify(state); } catch (e) { return false; }
    try { localStorage.setItem(SAVE_KEY, text); } catch (e2) { /* storage unavailable */ }
    if (replaceFile) {
      try {
        var wiped = JSON.parse(text);
        wiped.wipe = true;
        text = JSON.stringify(wiped);
      } catch (e3) { /* push the pocket as it stands */ }
    }
    if (window.fetch) pushFile(text);
    return true;
  }

  /* A changed txt is a hand edit. Fold it into the pocket so a buy is not thrown away. */
  function pullEditedSave(done) {
    var started = false;
    function finish() {
      if (started) return;
      started = true;
      if (!done) return;
      try { done(); }
      catch (err) { console.error('[Glaia] boot', err); }
    }
    if (!window.fetch) { finish(); return; }
    fetch(SAVE_FILE, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) return '';
      return res.text();
    }).then(function (text) {
      var trimmed = (text || '').trim();
      var parsed = null;
      try { parsed = JSON.parse(trimmed); } catch (e) { parsed = null; }
      if (!parsed || (parsed.version !== 1 && parsed.version !== 2)) {
        if (trimmed) fileNote = 'The save file did not parse. The old pocket stays.';
        finish();
        return;
      }
      var seen = '';
      var localRaw = '';
      try {
        seen = localStorage.getItem(SAVE_FILE_SEEN) || '';
        localRaw = localStorage.getItem(SAVE_KEY) || '';
      } catch (e2) { seen = ''; localRaw = ''; }
      var fileStamp = stableSave(parsed);
      if (fileStamp === seen) { finish(); return; }
      var local = null;
      try { local = JSON.parse(localRaw); } catch (e3) { local = null; }
      if (!local || (local.version !== 1 && local.version !== 2)) local = null;
      var merged = local ? blendSaves(local, parsed) : parsed;
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(merged));
        localStorage.setItem(SAVE_FILE_SEEN, fileStamp);
        fileNote = 'Loaded the edited save.';
      } catch (e4) {
        fileNote = 'The browser blocked the save write.';
      }
      finish();
    }).catch(function () { finish(); });
  }

  window.addEventListener('beforeunload', function () { save(); });

  function changed(why) { save(); emit('change', why); }

  function cutOfLook() {
    return state.look && state.look.sex === 'female' ? 'female' : 'male';
  }

  /* A male tee drawn on a female body reads as the male figure still standing there.
     An empty slot stays underwear. Starter clothes wait in the closet. */
  function dropWrongCut() {
    var sex = cutOfLook();
    Object.keys(state.equipped || {}).forEach(function (slot) {
      var item = Cat.ITEMS[state.equipped[slot]];
      if (item && !Cat.fitsBody(item.wear, sex)) delete state.equipped[slot];
    });
  }

  function fillCutSlots() {}

  function realignEquipped() {
    var next = {};
    var dirty = false;
    var sex = cutOfLook();
    Object.keys(state.equipped || {}).forEach(function (slot) {
      var id = state.equipped[slot];
      var item = id && Cat.ITEMS[id];
      if (!item || !state.inventory[id]) { dirty = true; return; }
      if (!Cat.fitsBody(item.wear, sex)) { dirty = true; return; }
      if (slot !== item.slot || next[item.slot]) dirty = true;
      if (!next[item.slot]) next[item.slot] = id;
    });
    if (dirty) state.equipped = next;
    return dirty;
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
    state = fresh();
    if (raw) {
      try {
        var s = JSON.parse(raw);
        if (s && (s.version === 1 || s.version === 2)) {
          state.look = Object.assign(state.look, s.look || {});
          state.gold = typeof s.gold === 'number' ? s.gold : state.gold;
          state.bank = typeof s.bank === 'number' ? s.bank : 0;
          state.inventory = s.inventory || state.inventory;
          state.equipped = s.equipped || state.equipped;
          state.lastDaily = s.lastDaily || '';
          state.xp = typeof s.xp === 'number' ? s.xp : 0;
          state.log = s.log || state.log;
          state.quests = Array.isArray(s.quests) ? s.quests : [];
          state.cooldowns = s.cooldowns || {};
          state.stats = Object.assign(state.stats, s.stats || {});
          state.created = !!s.created;
          state.hp = typeof s.hp === 'number' ? s.hp : 100;
          state.maxHp = typeof s.maxHp === 'number' ? s.maxHp : 100;
          state.heat = typeof s.heat === 'number' ? s.heat : 0;
          state.streetCred = typeof s.streetCred === 'number' ? s.streetCred : 0;
          state.day = typeof s.day === 'number' ? s.day : 1;
          state.hour = typeof s.hour === 'number' ? Math.floor(s.hour) : 6;
          state.minute = typeof s.minute === 'number' ? Math.floor(s.minute) : 0;
          if (state.minute < 0) state.minute = 0;
          if (state.minute >= 60) {
            state.hour += Math.floor(state.minute / 60);
            state.minute = state.minute % 60;
          }
          if (state.hour >= 24) {
            state.day += Math.floor(state.hour / 24);
            state.hour = state.hour % 24;
          }
          if (state.hour < 0) state.hour = 0;
          state.weapons = s.weapons || state.weapons;
          state.armor = (s.armor && typeof s.armor === 'object' && !Array.isArray(s.armor)) ? s.armor : state.armor;
          state.gunMods = (s.gunMods && typeof s.gunMods === 'object' && !Array.isArray(s.gunMods)) ? s.gunMods : {};
          state.ammo = (s.ammo && typeof s.ammo === 'object') ? s.ammo : null;
          state.cheats = !!s.cheats;
          state.consumables = Object.assign(state.consumables, s.consumables || {});
          state.product = Object.assign(state.product, s.product || {});
          state.stash = Object.assign({}, state.stash, (s.stash && typeof s.stash === 'object') ? s.stash : {});
          if (typeof s.safehouseLevel === 'number' || typeof s.safehouseLevel === 'string') state.safehouseLevel = s.safehouseLevel;
          state.drugPrices = s.drugPrices || state.drugPrices;
          state.drugLedger = (s.drugLedger && typeof s.drugLedger === 'object' && !Array.isArray(s.drugLedger)) ? s.drugLedger : { totals: {}, buys: [] };
          state.story = s.story || state.story;
          state.territories = orOwn(state.territories, s.territories);
          state.businesses = orOwn(state.businesses, s.businesses);
          if (typeof s.savedAt === 'number') state.savedAt = s.savedAt;
          state.crew = (s.crew && typeof s.crew === 'object') ? s.crew : {};
          state.jobsDoneToday = s.jobsDoneToday || state.jobsDoneToday;
          state.flags = Object.assign(state.flags, s.flags || {});
          state.ticker = s.ticker || state.ticker;
          if (s.attributes) {
            state.attributes = Object.assign({ str: 5, agi: 5, tou: 5, cha: 5, int: 5 }, s.attributes);
            state.attributePoints = typeof s.attributePoints === 'number' ? s.attributePoints : 0;
            state.abilityPoints = typeof s.abilityPoints === 'number' ? s.abilityPoints : 0;
          } else {
            state.attributes = null;
          }
          state.abilities = Array.isArray(s.abilities) ? s.abilities.slice() : [];
          state.perks = Array.isArray(s.perks) ? s.perks.slice() : [];
          state.perkTaken = (s.perkTaken && typeof s.perkTaken === 'object') ? s.perkTaken : {};
          state.perkPending = s.perkPending || 0;
          state.throwables = Object.assign({ frag: 0, molotov: 0, c4: 0 }, s.throwables || {});
          state.undyingUsed = s.undyingUsed || 0;
          if (typeof s.diceStake === 'number' && s.diceStake > 0) state.gold += s.diceStake;
          state.diceStake = 0;
          if (s.poolRack && s.poolRack.bet) state.gold += s.poolRack.bet;
          state.poolRack = null;
          var seat = s.focus === 1 ? 1 : 0;
          function pocketBet(list) {
            if (!Array.isArray(list)) return;
            list.forEach(function (b, i) {
              if (!b || i === seat) return;
              if (b.poolRack && b.poolRack.bet) state.gold += b.poolRack.bet;
            });
          }
          pocketBet(s.bodies);
          if (s.parked) pocketBet(s.parked.bodies);
          if (s.garage && Array.isArray(s.garage.owned)) {
            var mods = {};
            var srcMods = s.garage.mods || {};
            Object.keys(srcMods).forEach(function (k) {
              var m = srcMods[k] || {};
              mods[k] = scrubMods(m);
            });
            state.garage = {
              owned: s.garage.owned.slice(),
              equipped: s.garage.equipped || '',
              driving: !!s.garage.driving,
              x: typeof s.garage.x === 'number' ? s.garage.x : 0,
              fuel: Object.assign({}, s.garage.fuel || {}),
              mods: mods
            };
          }
          state.version = 2;
          if (Array.isArray(s.bodies) && s.bodies[seat]) foldGains(state, s.bodies[seat]);
          else if (s.parked && Array.isArray(s.parked.bodies) && s.parked.bodies[seat]) foldGains(state, s.parked.bodies[seat]);
          state.coop = false;
          state.focus = 0;
          state.bodies = null;
          state.parked = null;
        }
      } catch (e) { console.warn('[Glaia] bad save, starting fresh', e); }
    }
    // drop anything that no longer exists in the catalogue
    Object.keys(state.inventory).forEach(function (id) {
      if (!Cat.ITEMS[id] || state.inventory[id] <= 0) delete state.inventory[id];
    });
    var lookFixed = Cat.normalizeLook(state.look);
    var aligned = realignEquipped();
    var grew = ensureGrowth();
    var garageFixed = ensureGarage();
    var stashFixed = ensureStash();
    var ammoFixed = ensureAmmoTree();
    var modsFixed = ensureGunModTree();
    var armorFixed = ensureArmorTree();
    var ledgerFixed = ensureLedger();
    if (ensureDaily() || grew || garageFixed || aligned || lookFixed || stashFixed || ammoFixed || modsFixed || armorFixed || ledgerFixed || tidyCrew()) save();
    if (fileNote) {
      state.ticker = fileNote;
      fileNote = '';
    }
    return state;
  }

  function tidyCrew() {
    var id;
    var dirty = false;
    if (!state.crew) state.crew = {};
    for (id in state.crew) {
      if (!W.CREW[id] || !state.crew[id] || !state.crew[id].hired) {
        delete state.crew[id];
        dirty = true;
        continue;
      }
      var post = state.crew[id].post || '';
      if (post && post !== 'score' && !(state.businesses && state.businesses[post])) post = '';
      if (state.crew[id].post !== post) dirty = true;
      state.crew[id].post = post;
      if (seedCompanion(id)) dirty = true;
    }
    return dirty;
  }

  function companionSex(c, d) {
    if (c && c.look && c.look.sex === 'male') return 'male';
    if (c && c.look && c.look.sex === 'female') return 'female';
    return d && d.sex === 'male' ? 'male' : 'female';
  }

  function lookFromPremade(premadeId, name, sex, tweak) {
    var p = Cat.premadeById ? Cat.premadeById(premadeId) : null;
    var look = clone(Cat.DEFAULT_LOOK);
    look.name = name;
    look.sex = sex === 'male' ? 'male' : 'female';
    if (p) {
      look.skin = p.skin;
      look.hairStyle = p.hairStyle;
      look.hairColor = p.hairColor;
      look.eyeStyle = p.eyeStyle;
      look.eyeColor = p.eyeColor;
      look.mouth = p.mouth;
      look.premade = p.id;
    }
    if (tweak) Object.keys(tweak).forEach(function (k) { look[k] = tweak[k]; });
    Cat.normalizeLook(look);
    look.name = name;
    return look;
  }

  function applyOutfitList(c, ids) {
    var sex = companionSex(c);
    if (!c.inventory) c.inventory = {};
    if (!c.equipped) c.equipped = {};
    (ids || []).forEach(function (itemId) {
      var item = Cat.ITEMS[itemId];
      if (!item || !Cat.fitsBody(item.wear, sex)) return;
      c.inventory[itemId] = Math.max(1, c.inventory[itemId] || 0);
      c.equipped[item.slot] = itemId;
    });
  }

  function presetIds(d) {
    if (d && d.outfit && d.outfit.length) return d.outfit;
    var p = d && Cat.premadeById ? Cat.premadeById(d.premade) : null;
    return (p && p.outfit) || [];
  }

  function isWeaponProp(itemId) {
    var k;
    for (k in W.WEAPONS) {
      if (W.WEAPONS[k].hand === itemId) return true;
    }
    return false;
  }

  /* True when every cloth piece is from that list. A held gun does not count. */
  function closetIsBorrowed(c, ids) {
    var allow = {};
    var id;
    var slot;
    (ids || []).forEach(function (itemId) { allow[itemId] = true; });
    for (id in c.inventory) {
      if (!(c.inventory[id] > 0)) continue;
      if (allow[id] || isWeaponProp(id)) continue;
      return false;
    }
    for (slot in c.equipped) {
      id = c.equipped[slot];
      if (!id || allow[id] || isWeaponProp(id)) continue;
      return false;
    }
    return true;
  }

  function wearsPreset(c, ids) {
    var sex = companionSex(c);
    var i;
    var item;
    for (i = 0; i < ids.length; i++) {
      item = Cat.ITEMS[ids[i]];
      if (!item || !Cat.fitsBody(item.wear, sex)) continue;
      if (c.equipped[item.slot] !== ids[i]) return false;
    }
    return true;
  }

  function restockPreset(c, ids) {
    var id;
    var slot;
    for (id in c.inventory) {
      if (!isWeaponProp(id)) delete c.inventory[id];
    }
    for (slot in c.equipped) {
      if (slot !== 'hand') delete c.equipped[slot];
    }
    applyOutfitList(c, ids);
  }

  function syncCompanionHand(c) {
    var sex = companionSex(c);
    var key = (c.weapons && c.weapons.equipped) || 'fists';
    var w = W.WEAPONS[key];
    if (!c.equipped) c.equipped = {};
    if (!c.inventory) c.inventory = {};
    if (c.equipped.hand) {
      var held = c.equipped.hand;
      var weaponProp = false;
      Object.keys(W.WEAPONS).forEach(function (k) {
        if (W.WEAPONS[k].hand === held) weaponProp = true;
      });
      if (weaponProp && (!w || w.hand !== held)) delete c.equipped.hand;
    }
    if (w && w.hand && Cat.ITEMS[w.hand] && Cat.fitsBody(Cat.ITEMS[w.hand].wear, sex)) {
      if (!(c.inventory[w.hand] > 0)) c.inventory[w.hand] = 1;
      c.equipped.hand = w.hand;
    }
  }

  function seedCompanion(id) {
    var d = W.CREW[id];
    var c = state.crew && state.crew[id];
    if (!d || !c || !c.hired) return false;
    var dirty = false;
    var sex = d.sex === 'male' ? 'male' : 'female';
    if (!c.look || (c.look.sex !== 'male' && c.look.sex !== 'female')) {
      c.look = lookFromPremade(d.premade, d.name, sex, d.tweak);
      dirty = true;
    } else if (!c.look.name) {
      c.look.name = d.name;
      dirty = true;
    }
    if (!c.inventory || typeof c.inventory !== 'object') { c.inventory = {}; dirty = true; }
    if (!c.equipped || typeof c.equipped !== 'object') { c.equipped = {}; dirty = true; }
    sex = companionSex(c, d);
    Object.keys(c.inventory).forEach(function (itemId) {
      var item = Cat.ITEMS[itemId];
      if (!item || !(c.inventory[itemId] > 0) || !Cat.fitsBody(item.wear, sex)) {
        delete c.inventory[itemId];
        dirty = true;
      }
    });
    Object.keys(c.equipped).forEach(function (slot) {
      var itemId = c.equipped[slot];
      var item = Cat.ITEMS[itemId];
      if (!item || !(c.inventory[itemId] > 0) || item.slot !== slot || !Cat.fitsBody(item.wear, sex)) {
        delete c.equipped[slot];
        dirty = true;
      }
    });
    if (!c.kit) {
      if (!Object.keys(c.inventory).length) applyOutfitList(c, presetIds(d));
      var startGun = (d.weapon && W.WEAPONS[d.weapon]) ? d.weapon : 'fists';
      c.weapons = { equipped: startGun, owned: startGun === 'fists' ? ['fists'] : ['fists', startGun] };
      syncCompanionHand(c);
      c.kit = true;
      dirty = true;
    }
    if (d.outfit && d.outfit.length && !wearsPreset(c, d.outfit)) {
      var borrowedFace = Cat.premadeById ? Cat.premadeById(d.premade) : null;
      var borrowed = (borrowedFace && borrowedFace.outfit) || [];
      if (closetIsBorrowed(c, borrowed)) {
        restockPreset(c, d.outfit);
        syncCompanionHand(c);
        dirty = true;
      }
    }
    if (typeof c.hp !== 'number' || typeof c.maxHp !== 'number') {
      c.maxHp = 100;
      c.hp = 100;
      dirty = true;
    }
    if (c.hp > c.maxHp) c.hp = c.maxHp;
    if (c.hp < 0) c.hp = 0;
    if (!c.weapons || !Array.isArray(c.weapons.owned)) {
      c.weapons = { equipped: 'fists', owned: ['fists'] };
      dirty = true;
    }
    if (c.weapons.owned.indexOf('fists') < 0) {
      c.weapons.owned.unshift('fists');
      dirty = true;
    }
    var owned = [];
    c.weapons.owned.forEach(function (key) {
      if (W.WEAPONS[key] && owned.indexOf(key) < 0) owned.push(key);
    });
    if (owned.length !== c.weapons.owned.length) dirty = true;
    c.weapons.owned = owned;
    if (owned.indexOf(c.weapons.equipped) < 0) {
      c.weapons.equipped = 'fists';
      dirty = true;
    }
    if (ensureArmor(c)) dirty = true;
    if (!c.consumables || typeof c.consumables !== 'object' || Array.isArray(c.consumables)) {
      c.consumables = {};
      dirty = true;
    }
    if (ensureThrowables(c)) dirty = true;
    if (ensureGunMods(c)) dirty = true;
    if (!Array.isArray(c.pendingBuffs)) {
      c.pendingBuffs = [];
      dirty = true;
    }
    return dirty;
  }

  function companionRecord(id) {
    var d = W.CREW[id];
    var c = state.crew && state.crew[id];
    if (!d || !c || !c.hired) return null;
    return c;
  }

  function crewByPost(post) {
    var id;
    var crew = state.crew || {};
    for (id in crew) {
      if (crew[id] && crew[id].hired && crew[id].post === post && W.CREW[id]) return W.CREW[id];
    }
    return null;
  }

  /* Roxy skims 5% of the front. Each companion after her in the book skims 5% more. */
  function overseeRate(id) {
    var keys = Object.keys(W.CREW);
    var i = keys.indexOf(id);
    if (i < 0) return 0;
    return 0.05 * (i + 1);
  }

  function overseeHour(id) {
    var c = state.crew && state.crew[id];
    var post = c && c.post;
    if (!post || post === 'score' || !W.BUSINESSES[post]) return 0;
    if (!state.businesses || !state.businesses[post]) return 0;
    return Math.round(W.BUSINESSES[post].income * overseeRate(id));
  }

  /* Whole clock hours a companion actually stood on a front. Paid into pockets, not the dawn cut. */
  function payOverseeHours(hours) {
    hours = Math.floor(hours || 0);
    if (hours <= 0 || !state || !state.crew) return null;
    var gold = 0;
    var bits = [];
    Object.keys(W.CREW).forEach(function (id) {
      var c = state.crew[id];
      var d = W.CREW[id];
      if (!c || !c.hired || !d) return;
      var hourPay = overseeHour(id);
      if (hourPay < 1) return;
      var cut = hourPay * hours;
      gold += cut;
      bits.push(d.name + ' $' + cut);
    });
    if (!gold) return null;
    state.gold += gold;
    return { gold: gold, hours: hours, line: bits.join(', ') };
  }

  function reset() {
    var keep = !!(state && state.cheats);
    state = fresh();
    state.cheats = keep;
    var opening = economyNow();
    if (opening && opening.label) state.ticker += ' ' + opening.label;
    replaceFile = true;
    changed('reset');
    replaceFile = false;
  }

  function owns(id) { return (state.inventory[id] || 0) > 0; }

  function addGold(n, why) {
    if (n > 0) ensureDaily();
    state.gold = Math.max(0, state.gold + n);
    if (why === 'coin' && n > 0) {
      state.stats.coins += n;
      state.log.coins += n;
    }
    changed('gold');
  }

  function buy(id) {
    var item = Cat.ITEMS[id];
    if (!item) return { ok: false, msg: 'That item does not exist.' };
    var cost = shelfPrice(item.price, 'clothes');
    if (state.gold < cost) return { ok: false, msg: 'Not enough gold. You need ' + (cost - state.gold) + ' more.' };
    state.gold -= cost;
    state.stats.spent += cost;
    state.inventory[id] = (state.inventory[id] || 0) + 1;
    ensureDaily();
    state.log.bought += 1;
    grantXp(1);
    changed('buy');
    return { ok: true, msg: 'Bought ' + item.name + '!' };
  }

  function sellPrice(id, rate) {
    return Math.max(1, Math.floor(Cat.ITEMS[id].price * (rate || 0.5)));
  }

  function sellAt(id, rate) {
    if (!owns(id)) return { ok: false, msg: 'You do not own that.' };
    var item = Cat.ITEMS[id];
    var price = sellPrice(id, rate);
    state.inventory[id] -= 1;
    if (state.inventory[id] <= 0) {
      delete state.inventory[id];
      if (state.equipped[item.slot] === id) delete state.equipped[item.slot];
    }
    state.gold += price;
    changed('sell');
    return { ok: true, msg: 'Sold ' + item.name + ' for ' + price + ' gold.' };
  }

  function sell(id) { return sellAt(id, 0.5); }

  function cooldownLeft() {
    return 0;
  }

  function finishJob(kind, gold, xp, opts) {
    opts = opts || {};
    if (opts.gas) {
      var tank = ride();
      if (!tank || tank.fuel < opts.gas) return { ok: false, msg: 'You need ' + opts.gas + ' gas.' };
    }
    ensureDaily();
    if (kind === 'fish' && opts.caught) {
      state.log.fished += 1;
      state.stats.fish = (state.stats.fish || 0) + 1;
    }
    if (kind === 'fish' && gold) {
      var fishEv = economyNow();
      if (fishEv && fishEv.kind === 'fish') gold = gold * 2;
    }
    var logKey = JOB_LOG[kind];
    if (logKey) state.log[logKey] = (state.log[logKey] || 0) + 1;
    if (JOB_COUNT[kind]) state.stats.jobs = (state.stats.jobs || 0) + 1;
    state.gold += Math.max(0, gold);
    var xpN = 0;
    if (!opts.miss) {
      if (typeof opts.flat === 'number' || typeof opts.tier === 'number') xpN = grantXp(takeMiniXp(kind, opts.tier, opts));
      else xpN = grantXp(xp);
    }
    if (opts.gas) burnFuel(opts.gas, true);
    changed(kind);
    return { ok: true, gold: gold, xp: xpN, level: progress().level };
  }

  function questView() {
    ensureDaily();
    var out = [];
    state.quests.forEach(function (q) {
      var def = questDef(q.id);
      if (!def) return;
      var prog = state.log[def.key] || 0;
      out.push({
        id: q.id,
        title: def.title,
        text: def.text,
        progress: Math.min(def.need, prog),
        need: def.need,
        reward: def.reward,
        xp: def.xp,
        done: prog >= def.need,
        claimed: !!q.claimed
      });
    });
    return out;
  }

  function questReady() {
    return questView().some(function (q) { return q.done && !q.claimed; });
  }

  function claimQuest(id) {
    ensureDaily();
    var view = null;
    questView().forEach(function (q) { if (q.id === id) view = q; });
    if (!view || !view.done || view.claimed) return { ok: false, msg: 'Nothing to claim yet.' };
    state.quests.forEach(function (q) { if (q.id === id) q.claimed = true; });
    state.gold += view.reward;
    state.stats.quests = (state.stats.quests || 0) + 1;
    grantXp(view.xp);
    changed('quest');
    return { ok: true, msg: view.title + ' paid ' + view.reward + ' gold.' };
  }

  function equip(id) {
    if (!owns(id)) return false;
    var item = Cat.ITEMS[id];
    if (!item) return false;
    if (!Cat.fitsBody(item.wear, cutOfLook())) return false;
    state.equipped[item.slot] = id;
    changed('equip');
    return true;
  }

  function unequip(slot) {
    delete state.equipped[slot];
    changed('equip');
  }

  function toggle(id) {
    var item = Cat.ITEMS[id];
    if (!item) return false;
    if (state.equipped[item.slot] === id) { unequip(item.slot); return true; }
    return equip(id);
  }

  function grantFemaleStarter() {
    var next = Cat.FEMALE_STARTER || [];
    Cat.STARTER_ITEMS.forEach(function (id) {
      if (state.inventory[id]) {
        state.inventory[id] -= 1;
        if (state.inventory[id] <= 0) delete state.inventory[id];
      }
      var item = Cat.ITEMS[id];
      if (item && state.equipped[item.slot] === id) delete state.equipped[item.slot];
    });
    next.forEach(function (id) {
      var item = Cat.ITEMS[id];
      if (!item) return;
      state.inventory[id] = (state.inventory[id] || 0) + 1;
    });
  }

  function setLook(patch) {
    var first = !state.created;
    var prevSex = state.look.sex === 'female' ? 'female' : 'male';
    Object.keys(patch).forEach(function (k) { state.look[k] = patch[k]; });
    Cat.normalizeLook(state.look);
    if (first && state.look.sex === 'female' && !state.look.premade) grantFemaleStarter();
    var nextSex = state.look.sex === 'female' ? 'female' : 'male';
    if (first || nextSex !== prevSex) {
      dropWrongCut();
      fillCutSlots();
    }
    state.created = true;
    changed('look');
  }

  function takeOne(id) {
    if (!state.inventory[id]) return;
    state.inventory[id] -= 1;
    if (state.inventory[id] <= 0) delete state.inventory[id];
    var item = Cat.ITEMS[id];
    if (item && state.equipped[item.slot] === id) delete state.equipped[item.slot];
  }

  /* First night on the street: drop the plain starter kit and wear the premade's clothes. */
  function wearPremade(id) {
    var p = Cat.premadeById ? Cat.premadeById(id) : null;
    if (!p) return { ok: false };
    var sex = state.look && state.look.sex === 'female' ? 'female' : 'male';
    if (p.sex !== sex) return { ok: false };
    (Cat.STARTER_ITEMS || []).concat(Cat.FEMALE_STARTER || []).forEach(takeOne);
    (p.outfit || []).forEach(function (itemId) {
      var item = Cat.ITEMS[itemId];
      if (!item || !Cat.fitsBody(item.wear, sex)) return;
      if (!(state.inventory[itemId] > 0)) state.inventory[itemId] = 1;
      state.equipped[item.slot] = itemId;
    });
    state.look.premade = p.id;
    changed('look');
    return { ok: true };
  }

  /* Raw dawn take from businesses and blocks you actually hold. No flat stipend. */
  function ownedCut() {
    var pay = 0;
    var fronts = state.businesses || {};
    var blocks = state.territories || {};
    Object.keys(W.BUSINESSES).forEach(function (k) {
      if (fronts[k] && W.BUSINESSES[k]) pay += W.BUSINESSES[k].income || 0;
    });
    Object.keys(W.TERRITORIES).forEach(function (k) {
      if (blocks[k] && W.TERRITORIES[k]) pay += W.TERRITORIES[k].income || 0;
    });
    return pay;
  }

  function canClaimDaily() { return state.lastDaily !== today(); }
  function claimDaily() {
    if (!canClaimDaily()) return { ok: false, gold: 0, reason: 'claimed' };
    var gold = ownedCut();
    if (!gold) return { ok: false, gold: 0, reason: 'empty' };
    state.lastDaily = today();
    state.gold += gold;
    changed('daily');
    return { ok: true, gold: gold, reason: 'paid' };
  }

  function setTicker(msg) {
    state.ticker = msg;
    changed('ticker');
  }

  function clampHeat() {
    state.heat = Math.max(0, Math.min(5, state.heat));
  }

  function addHeat(n) {
    state.heat = (state.heat || 0) + n;
    clampHeat();
    changed('heat');
  }

  function syncHp(hp) {
    state.hp = Math.max(0, Math.min(state.maxHp, Math.round(hp)));
    changed('hp');
  }

  function armorOf(body) {
    body = body || state;
    if (!body) return { id: '', name: 'None', points: 0, max: 0 };
    ensureArmor(body);
    var id = body.armor.equipped;
    var def = id && W.ARMOR && W.ARMOR[id];
    if (!def) return { id: '', name: 'None', points: 0, max: 0 };
    var pts = body.armor.pool[id];
    if (typeof pts !== 'number') pts = def.points;
    pts = Math.max(0, Math.min(def.points, pts));
    return { id: id, name: def.name, points: pts, max: def.points };
  }

  function syncArmor(points) {
    ensureArmor(state);
    var id = state.armor.equipped;
    var def = id && W.ARMOR && W.ARMOR[id];
    if (!def) return;
    var n = Math.max(0, Math.min(def.points, Math.round(typeof points === 'number' ? points : 0)));
    if (state.armor.pool[id] === n) return;
    state.armor.pool[id] = n;
    changed('hp');
  }

  function heal(n) {
    state.hp = Math.min(state.maxHp, state.hp + n);
    changed('hp');
    return state.hp;
  }

  function addCred(n) {
    if (has('legend')) n = Math.round(n * 1.2);
    state.streetCred = Math.max(0, Math.round((state.streetCred || 0) + n));
    changed('cred');
  }

  /* One real second is one game minute, so the 24-hour clock keeps moving. */
  var REAL_SECONDS_PER_GAME_MINUTE = 1;
  var clockAcc = 0;

  function addMinutes(mins, quiet) {
    if (!mins) return state.hour;
    var startAbs = (state.day || 1) * 1440 + (state.hour || 0) * 60 + (state.minute || 0);
    var total = (state.hour || 0) * 60 + (state.minute || 0) + mins;
    var rolled = 0;
    while (total >= 1440) {
      total -= 1440;
      rolled += 1;
    }
    while (total < 0) {
      total += 1440;
      rolled -= 1;
    }
    state.hour = Math.floor(total / 60);
    state.minute = Math.floor(total % 60);
    if (rolled) {
      state.day += rolled;
      if (state.day < 1) state.day = 1;
      state.flags.forceSleep = false;
      var evNow = economyNow();
      var evLine = evNow && evNow.label ? (' ' + evNow.label) : '';
      state.ticker = 'Midnight in Grand Theft Vibecode. ' + W.weekday(state.day).name + '. ' + W.weekday(state.day).desc + evLine;
    }
    var endAbs = (state.day || 1) * 1440 + (state.hour || 0) * 60 + (state.minute || 0);
    var skim = payOverseeHours(Math.floor(endAbs / 60) - Math.floor(startAbs / 60));
    if (skim) {
      var skimLine = '$' + skim.gold + ' from the floor (' + skim.line + ').';
      state.ticker = rolled ? ((state.ticker || '') + ' ' + skimLine) : skimLine;
    }
    if (quiet) {
      if (rolled || skim || state.minute % 10 === 0) save();
      if (rolled || skim) emit('change', skim ? 'oversee' : 'time');
    } else {
      changed(skim ? 'oversee' : 'time');
    }
    return state.hour;
  }

  function advanceHours(n) {
    return addMinutes(Math.round(n * 60));
  }

  function tickTime(dt) {
    if (!dt || dt < 0) return;
    if (dt > 30) dt = 30;
    clockAcc += dt;
    if (clockAcc < REAL_SECONDS_PER_GAME_MINUTE) return;
    var mins = Math.floor(clockAcc / REAL_SECONDS_PER_GAME_MINUTE);
    clockAcc -= mins * REAL_SECONDS_PER_GAME_MINUTE;
    if (mins > 30) mins = 30;
    addMinutes(mins, true);
  }

  function clockNow() {
    var extra = clockAcc / REAL_SECONDS_PER_GAME_MINUTE;
    var total = (state.hour || 0) * 60 + (state.minute || 0) + extra;
    total = ((total % 1440) + 1440) % 1440;
    return {
      h: total / 60,
      hour: Math.floor(total / 60),
      minute: Math.floor(total % 60)
    };
  }

  /* One game minute is one real second. A shower is 1 real minute, then 3 dry. */
  var RAIN_CYCLE_MIN = 240;
  var RAIN_SPELL_MIN = 60;

  function isRaining() {
    if (!state) return false;
    var ck = clockNow();
    var abs = (state.day || 1) * 1440 + ck.h * 60;
    var into = ((abs % RAIN_CYCLE_MIN) + RAIN_CYCLE_MIN) % RAIN_CYCLE_MIN;
    return into >= RAIN_CYCLE_MIN - RAIN_SPELL_MIN;
  }

  function resetJobsDay() {
    state.jobsDoneToday = { day: state.day, hustle: false, scout: false, sleep: false };
  }

  function canDoToday(key) {
    if (state.jobsDoneToday.day !== state.day) resetJobsDay();
    return !state.jobsDoneToday[key];
  }

  function markDoneToday(key) {
    if (state.jobsDoneToday.day !== state.day) resetJobsDay();
    state.jobsDoneToday[key] = true;
  }

  function sleep() {
    var ck = clockNow();
    if (!(ck.hour >= 20 || ck.hour < 6)) {
      return { ok: false, msg: 'Too early. The bed stays cold until 8.' };
    }
    var startAbs = (state.day || 1) * 1440 + (state.hour || 0) * 60 + (state.minute || 0);
    if ((state.hour || 0) >= 6) state.day += 1;
    state.hour = 6;
    state.minute = 0;
    clockAcc = 0;
    state.flags.forceSleep = false;
    state.hp = state.maxHp;
    var rested = [];
    Object.keys(state.crew || {}).forEach(function (id) {
      var c = state.crew[id];
      var d = W.CREW[id];
      if (!c || !c.hired || !d) return;
      /* Posted to a front: they work the night. On call, or watching a score, they sleep. */
      if (c.post && c.post !== 'score') return;
      var max = c.maxHp || 100;
      if (typeof c.hp !== 'number' || c.hp < max) rested.push(d.name);
      c.hp = max;
    });
    state.heat = 0;
    clampHeat();
    rollPrices(state.drugPrices);
    resetJobsDay();
    ensureDaily();
    var endAbs = (state.day || 1) * 1440 + (state.hour || 0) * 60 + (state.minute || 0);
    var skim = payOverseeHours(Math.floor(endAbs / 60) - Math.floor(startAbs / 60));
    var blocks = turfIncome();
    var fronts = frontIncome(state.day);
    var pay = blocks + fronts.pay;
    if (pay) state.gold += pay;
    if (fronts.heatCut) state.heat = Math.max(0, state.heat - fronts.heatCut);
    clampHeat();
    var bit = '';
    if (blocks) bit += ' Blocks paid $' + blocks + '.';
    if (fronts.pay) bit += ' Fronts paid $' + fronts.pay + '.';
    if (skim) bit += ' The floor skimmed $' + skim.gold + ' into your pockets.';
    if (rested.length) bit += ' ' + rested.join(', ') + ' slept it off.';
    var cooked = cookFronts();
    if (cooked.length) bit += ' Lab cooked ' + cooked.join(', ') + '.';
    var dawnEv = economyNow();
    var dawnLine = dawnEv && dawnEv.label ? (' ' + dawnEv.label) : '';
    setTicker('Dawn over Grand Theft Vibecode. ' + W.weekday(state.day).name + '. ' + W.weekday(state.day).desc + bit + dawnLine);
    changed('sleep');
    return { ok: true, day: state.day, heat: state.heat, pay: pay, blocks: blocks, fronts: fronts.pay, cooked: cooked };
  }

  function cookFronts() {
    var made = [];
    var owned = state.businesses || {};
    var keys = ['meth', 'coke', 'heroin'];
    Object.keys(W.BUSINESSES).forEach(function (k) {
      var b = W.BUSINESSES[k];
      if (!owned[k] || !b.produces) return;
      var key = keys[Math.floor(Math.random() * keys.length)];
      var amt = has('stockpiler') ? 8 : 5;
      var pocketRoom = Math.max(0, carryCap() - carryUsed());
      var stashRoom = Math.max(0, stashCap() - stashUsed());
      var intoP = Math.min(amt, pocketRoom);
      var intoS = Math.min(amt - intoP, stashRoom);
      if (intoP) state.product[key] = (state.product[key] || 0) + intoP;
      if (intoS) state.stash[key] = (state.stash[key] || 0) + intoS;
      var got = intoP + intoS;
      if (got) made.push(got + ' ' + W.PRODUCTS[key].name + (intoS ? ' (stash)' : ''));
      if (got < amt) made.push((amt - got) + ' spoiled, no room');
    });
    return made;
  }

  function turfIncome() {
    var pay = 0;
    var owned = state.territories || {};
    Object.keys(W.TERRITORIES).forEach(function (k) {
      if (owned[k]) pay += W.TERRITORIES[k].income;
    });
    var mult = 1;
    if (has('warlord')) mult += 0.25;
    if (has('territorylord')) mult += 0.25;
    if (has('kingpin')) mult += 0.15;
    return Math.round(pay * mult);
  }

  function territoryView() {
    var lv = progress().level;
    var owned = state.territories || {};
    return Object.keys(W.TERRITORIES).map(function (k) {
      var t = W.TERRITORIES[k];
      return {
        key: k,
        name: t.name,
        income: t.income,
        rival: t.rival,
        bonus: t.bonus,
        levelReq: t.levelReq,
        owned: !!owned[k],
        locked: lv < t.levelReq,
        guards: t.guards || ['thug']
      };
    });
  }

  function claimTerritory(key) {
    var t = W.TERRITORIES[key];
    if (!t) return { ok: false, msg: 'No such block.' };
    if (!state.territories) state.territories = {};
    state.territories[key] = true;
    addCred(15);
    state.ticker = t.name + ' answers to you. ' + t.bonus;
    changed('turf');
    return { ok: true, msg: t.name + ' is yours. It pays $' + t.income + ' at dawn.' };
  }

  function frontIncome(day) {
    var pay = 0;
    var heatCut = 0;
    var owned = state.businesses || {};
    var friday = W.weekday(day || state.day).name.indexOf('Friday') === 0;
    Object.keys(W.BUSINESSES).forEach(function (k) {
      if (!owned[k]) return;
      var b = W.BUSINESSES[k];
      var cut = friday ? b.income * 1.25 : b.income;
      var mgr = crewByPost(k);
      if (mgr) cut *= mgr.passive === 'fixer' ? 1.4 : 1.25;
      pay += Math.round(cut);
      if (b.heatCut) heatCut += b.heatCut;
    });
    var mult = 1 + Math.max(0, attr('int') - 5) * 0.02;
    if (has('entrepreneur')) mult += 0.15;
    if (has('don')) mult += 0.15;
    return { pay: Math.round(pay * mult), heatCut: heatCut };
  }

  function dawnTake() {
    var next = (state.day || 1) + 1;
    var fronts = frontIncome(next);
    return {
      blocks: turfIncome(),
      fronts: fronts.pay,
      heatCut: fronts.heatCut,
      friday: W.weekday(next).name.indexOf('Friday') === 0
    };
  }

  function businessView() {
    var lv = progress().level;
    var owned = state.businesses || {};
    return Object.keys(W.BUSINESSES).map(function (k) {
      var b = W.BUSINESSES[k];
      return {
        key: k,
        name: b.name,
        price: b.price,
        income: b.income,
        levelReq: b.levelReq,
        note: b.note,
        owned: !!owned[k],
        locked: lv < b.levelReq
      };
    });
  }

  function buyBusiness(key) {
    var b = W.BUSINESSES[key];
    if (!b) return { ok: false, msg: 'No such front.' };
    if (!state.businesses) state.businesses = {};
    if (state.businesses[key]) return { ok: false, msg: 'You already own ' + b.name + '.' };
    if (progress().level < b.levelReq) return { ok: false, msg: 'Need level ' + b.levelReq + '.' };
    if (state.gold < b.price) return { ok: false, msg: b.name + ' costs $' + b.price + '.' };
    state.gold -= b.price;
    state.businesses[key] = true;
    state.ticker = b.name + ' is yours. It pays $' + b.income + ' at dawn.';
    changed('front');
    return { ok: true, msg: 'Bought ' + b.name + ' for $' + b.price + '.' };
  }

  function resolveRobbery(key, successes) {
    var t = W.ROBBERIES[key];
    if (!t) return { ok: false, loot: 0, msg: 'No such score.' };
    if (progress().level < t.levelReq) return { ok: false, loot: 0, msg: 'Need level ' + t.levelReq + '.' };
    successes = Math.max(0, Math.min(3, successes | 0));
    var look = crewByPost('score');
    var heatMult = look ? (look.passive === 'heist' ? 0.7 : 0.85) : 1;
    if (successes <= 0) {
      addHeat(t.heat * 0.5 * heatMult);
      advanceHours(3);
      state.ticker = t.name + ' was a bust. You were seen.' + (look ? ' ' + look.name + ' still watched the door.' : '');
      changed('robbery');
      return { ok: false, loot: 0, msg: 'The job is a bust. You walk away empty.' };
    }
    var frac = (successes - 1) / 2;
    var loot = Math.round(t.minLoot + (t.maxLoot - t.minLoot) * frac);
    if (state.businesses && state.businesses.pawnshop) {
      loot = Math.round(loot * (1 + (W.BUSINESSES.pawnshop.fenceBonus || 0)));
    }
    if (W.weekday(state.day).name.indexOf('Saturday') === 0) loot = Math.round(loot * 1.15);
    if (has('kingpin')) loot = Math.round(loot * 1.15);
    state.gold += loot;
    state.stats.robberies = (state.stats.robberies || 0) + 1;
    addHeat(t.heat * heatMult);
    var scoreXp = grantXp(takeMiniXp('score', SCORE_RANK[key] || 0, { scale: 0.45 + 0.55 * frac }));
    addCred(Math.round(t.dc / 2));
    advanceHours(3);
    state.ticker = 'Score at ' + t.name + '. +$' + loot + '.' + xpWords(scoreXp) + (look ? ' ' + look.name + ' watched the door.' : '');
    changed('robbery');
    return { ok: true, loot: loot, xp: scoreXp, msg: successes + '/3 clean. You walk with $' + loot + '.' + xpWords(scoreXp) };
  }

  function crewView() {
    var lv = progress().level;
    var hired = state.crew || {};
    var fronts = [];
    Object.keys(W.BUSINESSES).forEach(function (k) {
      if (state.businesses && state.businesses[k]) fronts.push({ key: k, name: W.BUSINESSES[k].name });
    });
    return Object.keys(W.CREW).map(function (id) {
      var d = W.CREW[id];
      var c = hired[id];
      return {
        id: id,
        name: d.name,
        sex: d.sex === 'male' ? 'male' : 'female',
        role: d.role,
        note: d.note,
        passive: d.passive,
        levelReq: d.levelReq,
        rescue: d.rescue,
        hired: !!(c && c.hired),
        post: (c && c.post) || '',
        locked: lv < d.levelReq,
        fronts: fronts,
        hp: (c && typeof c.hp === 'number') ? c.hp : 100,
        maxHp: (c && c.maxHp) || 100,
        weaponName: (function () {
          var key = (c && c.weapons && c.weapons.equipped) || 'fists';
          return (W.WEAPONS[key] && W.WEAPONS[key].name) || 'Fists';
        })()
      };
    });
  }

  function recruitCrew(id) {
    var d = W.CREW[id];
    if (!d) return { ok: false, msg: 'Nobody by that name.' };
    if (!state.crew) state.crew = {};
    if (state.crew[id] && state.crew[id].hired) return { ok: true, msg: d.name + ' is already with you.' };
    state.crew[id] = { hired: true, post: '' };
    seedCompanion(id);
    state.ticker = d.name + ' joins you.';
    changed('crew');
    return { ok: true, msg: d.name + ' joins you.' };
  }

  function assignCrew(id, post) {
    var d = W.CREW[id];
    var c = state.crew && state.crew[id];
    if (!d || !c || !c.hired) return { ok: false, msg: 'They do not ride with you.' };
    post = post || '';
    if (post && post !== 'score') {
      if (!W.BUSINESSES[post] || !state.businesses[post]) return { ok: false, msg: 'You do not own that front.' };
    }
    var other;
    if (post) {
      for (other in state.crew) {
        if (other !== id && state.crew[other] && state.crew[other].post === post) state.crew[other].post = '';
      }
    }
    c.post = post;
    if (post && state.flags && state.flags.escort === id) state.flags.escort = '';
    var msg = d.name + ' is back on call.';
    if (post === 'score') msg = d.name + ' will watch the next score.';
    else if (post) {
      var hourPay = Math.round(W.BUSINESSES[post].income * overseeRate(id));
      msg = d.name + ' will run ' + W.BUSINESSES[post].name + '. $' + hourPay + ' an hour into your pockets.';
    }
    state.ticker = msg;
    changed('crew');
    return { ok: true, msg: msg };
  }

  function companionSheet(id) {
    var d = W.CREW[id];
    if (!d || !companionRecord(id)) return null;
    if (seedCompanion(id)) changed('crew');
    var c = state.crew[id];
    var key = (c.weapons && c.weapons.equipped) || 'fists';
    var w = W.WEAPONS[key];
    return {
      id: id,
      name: d.name,
      sex: companionSex(c, d),
      role: d.role,
      note: d.note,
      hired: true,
      post: c.post || '',
      skimPct: Math.round(overseeRate(id) * 100),
      skimHour: overseeHour(id),
      look: c.look,
      inventory: c.inventory || {},
      equipped: c.equipped || {},
      weapons: {
        equipped: key,
        owned: (c.weapons && c.weapons.owned) ? c.weapons.owned.slice() : ['fists']
      },
      weaponName: w ? w.name : 'Fists',
      hp: typeof c.hp === 'number' ? c.hp : (c.maxHp || 100),
      maxHp: c.maxHp || 100,
      armor: {
        equipped: (c.armor && c.armor.equipped) || '',
        owned: (c.armor && c.armor.owned) ? c.armor.owned.slice() : [],
        pool: Object.assign({}, (c.armor && c.armor.pool) || {})
      },
      plate: armorOf(c),
      consumables: Object.assign({}, c.consumables || {}),
      throwables: Object.assign({ frag: 0, molotov: 0, c4: 0 }, c.throwables || {}),
      gunMods: (function () {
        var out = {};
        var src = c.gunMods || {};
        Object.keys(src).forEach(function (k) {
          out[k] = Array.isArray(src[k]) ? src[k].slice() : [];
        });
        return out;
      })()
    };
  }

  function setEscort(id) {
    if (!state.flags) state.flags = {};
    if (!id) {
      state.flags.escort = '';
      changed('crew');
      return { ok: true, msg: 'You walk alone.' };
    }
    var d = W.CREW[id];
    var c = companionRecord(id);
    if (!d || !c) return { ok: false, msg: 'They are not with you.' };
    seedCompanion(id);
    c = state.crew[id];
    if (c.post) c.post = '';
    if ((c.hp || 0) <= 0) c.hp = c.maxHp || 100;
    state.flags.escort = id;
    changed('crew');
    return { ok: true, msg: d.name + ' falls in behind you.' };
  }

  function escortUnit(body) {
    body = body || state;
    if (!body || !body.flags || !body.crew) return null;
    var id = body.flags.escort;
    if (!id) return null;
    var d = W.CREW[id];
    var c = body.crew[id];
    if (!d || !c || !c.hired || c.post || !c.look) return null;
    var key = (c.weapons && c.weapons.equipped) || d.weapon || 'fists';
    if (!W.WEAPONS[key]) key = 'fists';
    var maxHp = c.maxHp || 100;
    var hp = typeof c.hp === 'number' ? c.hp : maxHp;
    if (hp <= 0) return null;
    var plate = armorOf(c);
    return {
      id: id,
      name: d.name,
      hp: hp,
      maxHp: maxHp,
      armor: plate.points,
      armorMax: plate.max,
      look: c.look,
      equipped: c.equipped || {},
      weapon: key,
      passive: d.passive || ''
    };
  }

  function syncEscort(id, hp, armorPoints) {
    var c = state.crew && state.crew[id];
    var d = W.CREW[id];
    if (!c || !d) return;
    var maxHp = c.maxHp || 100;
    var next = Math.round(hp || 0);
    if (next <= 0) next = Math.max(1, Math.round(maxHp * 0.35));
    if (next > maxHp) next = maxHp;
    c.hp = next;
    if (typeof armorPoints === 'number') {
      ensureArmor(c);
      var aid = c.armor.equipped;
      var def = aid && W.ARMOR && W.ARMOR[aid];
      if (def) c.armor.pool[aid] = Math.max(0, Math.min(def.points, Math.round(armorPoints)));
    }
    changed('crew');
  }

  /* A dose or adrenaline used on the street waits here until the next fight. */
  function pullCompanionFight(id) {
    var c = state.crew && state.crew[id];
    if (!c) return { extra: false, buffs: [] };
    var extra = !!c.nextExtra;
    var buffs = (c.pendingBuffs && c.pendingBuffs.length) ? c.pendingBuffs.slice() : [];
    if (!extra && !buffs.length) return { extra: false, buffs: [] };
    c.nextExtra = false;
    c.pendingBuffs = [];
    changed('crew');
    return { extra: extra, buffs: buffs };
  }

  function companionOf(body, id) {
    if (!body || !body.crew || !W.CREW[id]) return null;
    var c = body.crew[id];
    if (!c || !c.hired || !c.look) return null;
    return { look: c.look, equipped: c.equipped || {} };
  }

  function companionToggle(id, itemId) {
    var c = companionRecord(id);
    var item = Cat.ITEMS[itemId];
    if (!c || !item) return { ok: false, msg: 'That is not in the closet.' };
    if (seedCompanion(id)) { /* closet repaired */ }
    c = state.crew[id];
    if (!(c.inventory[itemId] > 0)) return { ok: false, msg: 'They do not have that.' };
    if (!Cat.fitsBody(item.wear, companionSex(c))) return { ok: false, msg: 'That cut does not fit.' };
    if (c.equipped[item.slot] === itemId) {
      delete c.equipped[item.slot];
      changed('crew');
      return { ok: true, msg: c.look.name + ' takes off the ' + item.name + '.' };
    }
    c.equipped[item.slot] = itemId;
    changed('crew');
    return { ok: true, msg: c.look.name + ' wears the ' + item.name + '.' };
  }

  function companionGive(id, itemId) {
    var c = companionRecord(id);
    var item = Cat.ITEMS[itemId];
    if (!c || !item) return { ok: false, msg: 'Nothing to hand over.' };
    if (!(state.inventory[itemId] > 0)) return { ok: false, msg: 'You do not have that.' };
    if (seedCompanion(id)) { /* closet repaired */ }
    c = state.crew[id];
    if (!Cat.fitsBody(item.wear, companionSex(c))) return { ok: false, msg: 'That cut does not fit ' + (c.look.name || 'them') + '.' };
    state.inventory[itemId] -= 1;
    if (state.inventory[itemId] <= 0) {
      delete state.inventory[itemId];
      if (state.equipped[item.slot] === itemId) delete state.equipped[item.slot];
    }
    c.inventory[itemId] = (c.inventory[itemId] || 0) + 1;
    if (!c.equipped[item.slot]) c.equipped[item.slot] = itemId;
    changed('crew');
    return { ok: true, msg: (c.look.name || 'They') + ' takes the ' + item.name + '.' };
  }

  function companionTake(id, itemId) {
    var c = companionRecord(id);
    var item = Cat.ITEMS[itemId];
    if (!c || !item) return { ok: false, msg: 'Nothing to take.' };
    if (!(c.inventory[itemId] > 0)) return { ok: false, msg: 'They are not holding that.' };
    c.inventory[itemId] -= 1;
    if (c.inventory[itemId] <= 0) {
      delete c.inventory[itemId];
      if (c.equipped[item.slot] === itemId) delete c.equipped[item.slot];
    }
    state.inventory[itemId] = (state.inventory[itemId] || 0) + 1;
    changed('crew');
    return { ok: true, msg: 'You take the ' + item.name + ' back.' };
  }

  function companionReady(id, key) {
    var c = companionRecord(id);
    var w = W.WEAPONS[key];
    if (!c || !w) return { ok: false, msg: 'They cannot ready that.' };
    if (seedCompanion(id)) { /* kit repaired */ }
    c = state.crew[id];
    if (c.weapons.owned.indexOf(key) < 0) return { ok: false, msg: 'They do not carry that.' };
    c.weapons.equipped = key;
    syncCompanionHand(c);
    changed('crew');
    return { ok: true, msg: (c.look.name || 'They') + ' readies the ' + w.name + '.' };
  }

  function pullWeapon(list, key) {
    var next = [];
    var i;
    for (i = 0; i < list.length; i++) if (list[i] !== key) next.push(list[i]);
    return next;
  }

  function companionHandGun(id, key) {
    var c = companionRecord(id);
    var w = W.WEAPONS[key];
    if (!c || !w || key === 'fists') return { ok: false, msg: 'Nothing to hand over.' };
    if (!state.weapons || state.weapons.owned.indexOf(key) < 0) return { ok: false, msg: 'You do not carry that.' };
    if (seedCompanion(id)) { /* kit repaired */ }
    c = state.crew[id];
    if (c.weapons.owned.indexOf(key) >= 0) return { ok: false, msg: (c.look.name || 'They') + ' already carries that.' };
    var wasReady = state.weapons.equipped === key;
    state.weapons.owned = pullWeapon(state.weapons.owned, key);
    if (wasReady) state.weapons.equipped = 'fists';
    var sex = companionSex(c);
    if (w.hand && Cat.ITEMS[w.hand] && Cat.fitsBody(Cat.ITEMS[w.hand].wear, sex)) {
      if (state.inventory[w.hand] > 0) {
        state.inventory[w.hand] -= 1;
        if (state.inventory[w.hand] <= 0) {
          delete state.inventory[w.hand];
          if (state.equipped.hand === w.hand) delete state.equipped.hand;
        }
      }
      c.inventory[w.hand] = (c.inventory[w.hand] || 0) + 1;
    } else if (wasReady && w.hand && state.equipped.hand === w.hand) {
      delete state.equipped.hand;
    }
    c.weapons.owned.push(key);
    c.weapons.equipped = key;
    syncCompanionHand(c);
    changed('crew');
    return { ok: true, msg: (c.look.name || 'They') + ' takes the ' + w.name + '.' };
  }

  function companionTakeGun(id, key) {
    var c = companionRecord(id);
    var w = W.WEAPONS[key];
    if (!c || !w || key === 'fists') return { ok: false, msg: 'Leave them their hands.' };
    if (c.weapons.owned.indexOf(key) < 0) return { ok: false, msg: 'They are not carrying that.' };
    if (state.weapons.owned.indexOf(key) >= 0) return { ok: false, msg: 'You already carry one.' };
    c.weapons.owned = pullWeapon(c.weapons.owned, key);
    if (c.weapons.equipped === key) c.weapons.equipped = 'fists';
    if (w.hand && c.inventory[w.hand] > 0 && Cat.fitsBody(Cat.ITEMS[w.hand].wear, cutOfLook())) {
      c.inventory[w.hand] -= 1;
      if (c.inventory[w.hand] <= 0) {
        delete c.inventory[w.hand];
        if (c.equipped.hand === w.hand) delete c.equipped.hand;
      }
      state.inventory[w.hand] = (state.inventory[w.hand] || 0) + 1;
    }
    syncCompanionHand(c);
    state.weapons.owned.push(key);
    changed('crew');
    return { ok: true, msg: 'You take the ' + w.name + ' back.' };
  }

  function hustle(opts) {
    opts = opts || {};
    if (!canDoToday('hustle')) return { ok: false, msg: 'You already worked this corner today.' };
    markDoneToday('hustle');
    ensureDaily();
    state.log.hustles += 1;
    state.stats.hustles = (state.stats.hustles || 0) + 1;
    var take = 40 + Math.floor(Math.random() * 90) + Math.floor(state.streetCred / 80);
    var mult = typeof opts.mult === 'number' ? opts.mult : 1;
    take = Math.round(take * mult);
    if (W.weekday(state.day).name.indexOf('Saturday') === 0) take = Math.round(take * 1.15);
    var hustleEv = economyNow();
    if (hustleEv && hustleEv.kind === 'hustle') take = Math.round(take * hustleEv.mult);
    if (attr('cha') > 5) take = Math.round(take * (1 + (attr('cha') - 5) * 0.03));
    if (has('hustler')) take = Math.round(take * 1.5);
    if (has('kingpin')) take = Math.round(take * 1.15);
    state.gold += take;
    var seized = shiftProduct(opts.seize || 0, false);
    var moved = shiftProduct(opts.sell || 0, true);
    if (moved.gold) {
      state.gold += moved.gold;
      take += moved.gold;
    }
    if (moved.moved.length) addHeat(0.2);
    addHeat(0.15 + Math.random() * 0.2 + (opts.heat || 0));
    var hustleXp = grantXp(takeMiniXp('hustle', Math.min(6, (opts.clean || 0) + moved.moved.length)));
    addCred(5);
    advanceHours(2);
    var msg = 'Corner take: $' + take + '.' + xpWords(hustleXp);
    if (moved.moved.length) msg += ' Moved ' + moved.moved.join(', ') + ' for $' + moved.gold + '.';
    if (seized.moved.length) msg += ' Badges took ' + seized.moved.join(', ') + '.';
    setTicker(msg);
    changed('hustle');
    return { ok: true, gold: take, msg: msg };
  }

  function scout() {
    if (!canDoToday('scout')) return { ok: false, msg: 'You already walked the block today.' };
    markDoneToday('scout');
    grantXp(has('streetrunner') ? 7 : 4);
    addCred(4);
    advanceHours(1);
    var pool = (G.World.SCOUT_LINES && G.World.SCOUT_LINES.length) ? G.World.SCOUT_LINES : G.World.STREET_NPCS.map(function (n) { return n.line; });
    var line = pool[Math.floor(Math.random() * pool.length)];
    setTicker('You scout the block. ' + line);
    changed('scout');
    return { ok: true, msg: line };
  }

  function buyWeapon(key) {
    var w = W.WEAPONS[key];
    if (!w) return { ok: false, msg: 'Mike does not stock that.' };
    if (w.src === 'black' && progress().level < 8) return { ok: false, msg: 'Nix wants level 8.' };
    if (w.src === 'downtown' && progress().level < 10) return { ok: false, msg: 'Reed wants level 10.' };
    if (state.weapons.owned.indexOf(key) >= 0) {
      state.weapons.equipped = key;
      if (w.hand && Cat.ITEMS[w.hand]) {
        state.inventory[w.hand] = Math.max(1, state.inventory[w.hand] || 0);
        state.equipped.hand = w.hand;
      }
      changed('equip');
      return { ok: true, msg: 'You ready the ' + w.name + '.' };
    }
    var cost = priceOf(w.price, 'guns');
    if (state.gold < cost) return { ok: false, msg: 'Not enough cash.' };
    state.gold -= cost;
    state.weapons.owned.push(key);
    state.weapons.equipped = key;
    if (w.hand && Cat.ITEMS[w.hand]) {
      state.inventory[w.hand] = (state.inventory[w.hand] || 0) + 1;
      state.equipped.hand = w.hand;
    }
    var boxed = '';
    if (w.ammo && W.AMMO[w.ammo]) {
      seedAmmo(state);
      state.ammo[w.ammo] = (state.ammo[w.ammo] || 0) + W.AMMO[w.ammo].pack;
      boxed = ' A box of ' + W.AMMO[w.ammo].name + ' comes with it.';
    }
    changed('buy');
    return { ok: true, msg: 'Bought ' + w.name + '.' + boxed };
  }

  /* Buy a vest, wear one you already own, or pay again to fill the one you have on. */
  function buyArmor(id) {
    var def = W.ARMOR && W.ARMOR[id];
    if (!def) return { ok: false, msg: 'Mike does not stock that.' };
    ensureArmor(state);
    var owned = state.armor.owned.indexOf(id) >= 0;
    var worn = state.armor.equipped === id;
    var pts = owned ? (state.armor.pool[id] || 0) : 0;
    if (owned && worn && pts >= def.points) return { ok: false, msg: 'That vest is already full.' };
    if (owned && !worn) {
      state.armor.equipped = id;
      changed('equip');
      return { ok: true, msg: def.name + ' on. Armor ' + (state.armor.pool[id] || 0) + '/' + def.points + '.' };
    }
    var cost = priceOf(def.price, 'guns');
    if (state.gold < cost) return { ok: false, msg: 'Need $' + cost + '.' };
    state.gold -= cost;
    if (!owned) state.armor.owned.push(id);
    state.armor.pool[id] = def.points;
    state.armor.equipped = id;
    changed('buy');
    return { ok: true, msg: (owned ? 'Refilled ' : 'Bought ') + def.name + '. Armor ' + def.points + '.' };
  }

  /* Same rack as your vest. The companion keeps their own bar. */
  function buyCompanionArmor(crewId, id) {
    var d = W.CREW[crewId];
    var def = W.ARMOR && W.ARMOR[id];
    if (!d || !def) return { ok: false, msg: 'Mike does not stock that.' };
    if (!companionRecord(crewId)) return { ok: false, msg: 'They are not with you.' };
    if (seedCompanion(crewId)) { /* kit repaired */ }
    var c = state.crew[crewId];
    ensureArmor(c);
    var owned = c.armor.owned.indexOf(id) >= 0;
    var worn = c.armor.equipped === id;
    var pts = owned ? (c.armor.pool[id] || 0) : 0;
    if (owned && worn && pts >= def.points) return { ok: false, msg: 'That vest is already full.' };
    if (owned && !worn) {
      c.armor.equipped = id;
      changed('equip');
      return { ok: true, msg: d.name + ' puts on ' + def.name + '. Armor ' + (c.armor.pool[id] || 0) + '/' + def.points + '.' };
    }
    var cost = priceOf(def.price, 'guns');
    if (state.gold < cost) return { ok: false, msg: 'Need $' + cost + '.' };
    state.gold -= cost;
    if (!owned) c.armor.owned.push(id);
    c.armor.pool[id] = def.points;
    c.armor.equipped = id;
    changed('buy');
    return { ok: true, msg: (owned ? 'Refilled ' : 'Bought ') + def.name + ' for ' + d.name + '. Armor ' + def.points + '.' };
  }

  /* The counter buys the piece straight into their closet. wearIt puts it on. */
  function buyCompanionClothes(crewId, id, wearIt) {
    var d = W.CREW[crewId];
    var item = Cat.ITEMS[id];
    if (!d || !item) return { ok: false, msg: 'That item does not exist.' };
    if (!companionRecord(crewId)) return { ok: false, msg: 'They are not with you.' };
    if (seedCompanion(crewId)) { /* closet repaired */ }
    var c = state.crew[crewId];
    if (!Cat.fitsBody(item.wear, companionSex(c))) return { ok: false, msg: 'That cut does not fit ' + d.name + '.' };
    var cost = shelfPrice(item.price, 'clothes');
    if (state.gold < cost) return { ok: false, msg: 'Not enough gold. You need ' + (cost - state.gold) + ' more.' };
    state.gold -= cost;
    state.stats.spent += cost;
    c.inventory[id] = (c.inventory[id] || 0) + 1;
    ensureDaily();
    state.log.bought += 1;
    grantXp(1);
    if (wearIt) c.equipped[item.slot] = id;
    changed('buy');
    return { ok: true, msg: 'Bought ' + item.name + ' for ' + d.name + '.' + (wearIt ? (' ' + d.name + ' wears it.') : '') };
  }

  /* Their own gun. A box of rounds still lands on the shared belt. */
  function buyCompanionWeapon(crewId, key) {
    var d = W.CREW[crewId];
    var w = W.WEAPONS[key];
    if (!d || !w || key === 'fists') return { ok: false, msg: 'Mike does not stock that.' };
    if (!companionRecord(crewId)) return { ok: false, msg: 'They are not with you.' };
    if (w.src === 'black' && progress().level < 8) return { ok: false, msg: 'Nix wants level 8.' };
    if (w.src === 'downtown' && progress().level < 10) return { ok: false, msg: 'Reed wants level 10.' };
    if (seedCompanion(crewId)) { /* kit repaired */ }
    var c = state.crew[crewId];
    if (c.weapons.owned.indexOf(key) >= 0) {
      c.weapons.equipped = key;
      syncCompanionHand(c);
      changed('equip');
      return { ok: true, msg: d.name + ' readies the ' + w.name + '.' };
    }
    var cost = priceOf(w.price, 'guns');
    if (state.gold < cost) return { ok: false, msg: 'Not enough cash.' };
    state.gold -= cost;
    c.weapons.owned.push(key);
    c.weapons.equipped = key;
    syncCompanionHand(c);
    var boxed = '';
    if (w.ammo && W.AMMO[w.ammo]) {
      seedAmmo(state);
      state.ammo[w.ammo] = (state.ammo[w.ammo] || 0) + W.AMMO[w.ammo].pack;
      boxed = ' A box of ' + W.AMMO[w.ammo].name + ' goes on the shared belt.';
    }
    changed('buy');
    return { ok: true, msg: 'Bought ' + w.name + ' for ' + d.name + '.' + boxed };
  }

  /* Holster, or ready a pistol, shotgun, rifle, or SMG this pocket already bought. */
  function gunProp(id) {
    var k;
    if (!id) return false;
    for (k in W.WEAPONS) {
      if (W.WEAPONS[k].hand === id) return true;
    }
    return false;
  }

  function clearGunProp() {
    if (state.equipped && state.equipped.hand && gunProp(state.equipped.hand)) delete state.equipped.hand;
  }

  function readyWeapon(key) {
    if (!state.weapons || typeof state.weapons !== 'object') state.weapons = { equipped: 'fists', owned: ['fists'] };
    if (!state.weapons.owned) state.weapons.owned = ['fists'];
    if (state.weapons.owned.indexOf('fists') < 0) state.weapons.owned.unshift('fists');
    if (!key || key === 'fists') {
      state.weapons.equipped = 'fists';
      clearGunProp();
      changed('equip');
      return { ok: true, msg: 'Holstered. Fists are ready.' };
    }
    var w = W.WEAPONS[key];
    if (!w || (w.type !== 'pistol' && w.type !== 'shotgun' && w.type !== 'rifle' && w.type !== 'smg')) {
      return { ok: false, msg: 'That is not a gun.' };
    }
    if (state.weapons.owned.indexOf(key) < 0) return { ok: false, msg: 'You have not bought that gun.' };
    clearGunProp();
    state.weapons.equipped = key;
    if (w.hand && Cat.ITEMS[w.hand]) {
      state.inventory[w.hand] = Math.max(1, state.inventory[w.hand] || 0);
      if (Cat.fitsBody(Cat.ITEMS[w.hand].wear, cutOfLook())) state.equipped.hand = w.hand;
    }
    changed('equip');
    return { ok: true, msg: w.name + ' is ready.' };
  }

  /* Bonuses on one gun. heat stays 1 until a suppressor is fitted. */
  function gunModSheet(key, body) {
    var owner = body || state;
    var sheet = { crit: 0, dmg: 0, flat: 0, dodge: 0, save: 0, extraRound: 0, chamber: false, heat: 1, names: [] };
    var w = W.WEAPONS[key];
    if (!owner || !w || !w.ammo) return sheet;
    ensureGunMods(owner);
    var list = owner.gunMods[key] || [];
    list.forEach(function (id) {
      var m = W.GUN_MODS[id];
      if (!m) return;
      if (m.fits && m.fits.indexOf(w.type) < 0) return;
      if (m.crit) sheet.crit += m.crit;
      if (m.dmg) sheet.dmg += m.dmg;
      if (m.flat) sheet.flat += m.flat;
      if (m.dodge) sheet.dodge += m.dodge;
      if (m.save) sheet.save += m.save;
      if (m.extraRound) sheet.extraRound += m.extraRound;
      if (m.chamber) sheet.chamber = true;
      if (typeof m.heat === 'number' && m.heat < sheet.heat) sheet.heat = m.heat;
      sheet.names.push(m.name);
    });
    return sheet;
  }

  /* Fits the mod to the gun that is ready. Each piece holds two. */
  function buyGunMod(id) {
    var m = W.GUN_MODS && W.GUN_MODS[id];
    if (!m) return { ok: false, msg: 'Mike does not stock that.' };
    ensureGunMods(state);
    var key = (state.weapons && state.weapons.equipped) || 'fists';
    var w = W.WEAPONS[key];
    if (!w || !w.ammo || state.weapons.owned.indexOf(key) < 0) return { ok: false, msg: 'Ready a gun first.' };
    if (m.fits && m.fits.indexOf(w.type) < 0) return { ok: false, msg: m.name + ' does not fit a ' + w.type + '.' };
    var list = state.gunMods[key] ? state.gunMods[key].slice() : [];
    if (list.indexOf(id) >= 0) return { ok: false, msg: 'Already on the ' + w.name + '.' };
    var cap = W.GUN_MOD_CAP || 2;
    if (list.length >= cap) return { ok: false, msg: 'Two mods is the cap. This ' + w.name + ' is full.' };
    var cost = priceOf(m.price, 'guns');
    if (state.gold < cost) return { ok: false, msg: 'Need $' + cost + '.' };
    state.gold -= cost;
    list.push(id);
    state.gunMods[key] = list;
    changed('buy');
    return { ok: true, msg: m.name + ' fitted to the ' + w.name + '.' };
  }

  /* Mods stay on their gun, not yours. */
  function buyCompanionGunMod(crewId, id) {
    var d = W.CREW[crewId];
    var m = W.GUN_MODS && W.GUN_MODS[id];
    if (!d || !m) return { ok: false, msg: 'Mike does not stock that.' };
    if (!companionRecord(crewId)) return { ok: false, msg: 'They are not with you.' };
    if (seedCompanion(crewId)) { /* kit repaired */ }
    var c = state.crew[crewId];
    ensureGunMods(c);
    var key = (c.weapons && c.weapons.equipped) || 'fists';
    var w = W.WEAPONS[key];
    if (!w || !w.ammo || c.weapons.owned.indexOf(key) < 0) return { ok: false, msg: d.name + ' needs a gun ready.' };
    if (m.fits && m.fits.indexOf(w.type) < 0) return { ok: false, msg: m.name + ' does not fit a ' + w.type + '.' };
    var list = c.gunMods[key] ? c.gunMods[key].slice() : [];
    if (list.indexOf(id) >= 0) return { ok: false, msg: 'Already on ' + d.name + '\'s ' + w.name + '.' };
    var cap = W.GUN_MOD_CAP || 2;
    if (list.length >= cap) return { ok: false, msg: 'Two mods is the cap. ' + d.name + '\'s ' + w.name + ' is full.' };
    var cost = priceOf(m.price, 'guns');
    if (state.gold < cost) return { ok: false, msg: 'Need $' + cost + '.' };
    state.gold -= cost;
    list.push(id);
    c.gunMods[key] = list;
    changed('buy');
    return { ok: true, msg: m.name + ' fitted to ' + d.name + '\'s ' + w.name + '.' };
  }

  function crewGunSheet(id) {
    var c = state.crew && state.crew[id];
    if (!c || !c.weapons) return gunModSheet('fists', { weapons: { owned: ['fists'], equipped: 'fists' }, gunMods: {} });
    return gunModSheet(c.weapons.equipped || 'fists', c);
  }

  function ammoCount(key) {
    if (!state || !state.ammo) return 0;
    return state.ammo[key] || 0;
  }

  function buyAmmo(key) {
    var a = W.AMMO[key];
    if (!a) return { ok: false, msg: 'Not on the shelf.' };
    var cost = priceOf(a.price, 'guns');
    if (state.gold < cost) return { ok: false, msg: 'Need $' + cost + '.' };
    state.gold -= cost;
    seedAmmo(state);
    state.ammo[key] = (state.ammo[key] || 0) + a.pack;
    changed('buy');
    return { ok: true, msg: 'Bought ' + a.pack + ' ' + a.name + '.' };
  }

  function spendAmmo(key, n) {
    if (!state) return false;
    seedAmmo(state);
    n = Math.max(1, n || 1);
    if ((state.ammo[key] || 0) < n) return false;
    state.ammo[key] -= n;
    save();
    return true;
  }

  function unlockCheats() {
    if (!state) return { ok: false, fresh: false };
    var freshUnlock = !state.cheats;
    state.cheats = true;
    if (freshUnlock) changed('cheat');
    return { ok: true, fresh: freshUnlock };
  }

  function cheatOnce(kind) {
    if (kind === 'cash') {
      state.gold += 10000;
      return 'Pocketed $10,000.';
    }
    if (kind === 'heal') {
      state.hp = state.maxHp;
      return 'You are standing.';
    }
    if (kind === 'heat') {
      state.heat = 0;
      return 'The street forgot your face.';
    }
    if (kind === 'level') {
      if (progress().level >= 40) return 'Already at the top.';
      var p = progress();
      grantXp(Math.max(1, p.need - p.into));
      return 'Level ' + progress().level + '.';
    }
    if (kind === 'ammo') {
      seedAmmo(state);
      Object.keys(W.AMMO).forEach(function (key) {
        state.ammo[key] += W.AMMO[key].pack * 4;
      });
      return 'Every belt is heavy.';
    }
    if (kind === 'guns') {
      seedAmmo(state);
      if (!state.weapons) state.weapons = { equipped: 'fists', owned: ['fists'] };
      Object.keys(W.WEAPONS).forEach(function (key) {
        var w = W.WEAPONS[key];
        if (!w || w.src !== 'store') return;
        if (state.weapons.owned.indexOf(key) < 0) state.weapons.owned.push(key);
        if (w.ammo && W.AMMO[w.ammo]) state.ammo[w.ammo] += W.AMMO[w.ammo].pack;
      });
      return 'Mike\'s rack is in the trunk.';
    }
    if (kind === 'meds') {
      if (!state.consumables) state.consumables = {};
      state.consumables.bandages = (state.consumables.bandages || 0) + 5;
      state.consumables.adrenaline = (state.consumables.adrenaline || 0) + 3;
      state.consumables.energy = (state.consumables.energy || 0) + 3;
      return 'Bandages, adrenaline, and drinks.';
    }
    return '';
  }

  function cheat(kind) {
    if (!state || !state.cheats) return { ok: false, msg: 'Not tonight.' };
    var msg = cheatOnce(kind);
    if (!msg) return { ok: false, msg: 'No such trick.' };
    changed('cheat');
    return { ok: true, msg: msg };
  }

  function buyConsumable(key) {
    var c = W.CONSUMABLES[key];
    if (!c) return { ok: false, msg: 'Not on the shelf.' };
    var shop = c.cars ? 'cars' : (c.bar ? 'tavern' : 'store');
    var cost = priceOf(c.price, shop);
    if (state.gold < cost) return { ok: false, msg: 'Not enough cash.' };
    state.gold -= cost;
    state.consumables[key] = (state.consumables[key] || 0) + 1;
    changed('buy');
    return { ok: true, msg: 'Bought ' + c.name + '.' };
  }

  /* A bandage, a drink, or a pour, bought into their pockets. */
  function buyCompanionConsumable(crewId, key) {
    var d = W.CREW[crewId];
    var item = W.CONSUMABLES[key];
    if (!d || !item) return { ok: false, msg: 'Not on the shelf.' };
    if (item.cars) return { ok: false, msg: 'That is for the car.' };
    if (!companionRecord(crewId)) return { ok: false, msg: 'They are not with you.' };
    if (seedCompanion(crewId)) { /* kit repaired */ }
    var c = state.crew[crewId];
    if (!c.consumables) c.consumables = {};
    var shop = item.bar ? 'tavern' : 'store';
    var cost = priceOf(item.price, shop);
    if (state.gold < cost) return { ok: false, msg: 'Not enough cash.' };
    state.gold -= cost;
    c.consumables[key] = (c.consumables[key] || 0) + 1;
    changed('buy');
    return { ok: true, msg: 'Bought ' + item.name + ' for ' + d.name + '.' };
  }

  /* Spends what they are carrying, not your pockets. */
  function useCompanionConsumable(crewId, key) {
    var d = W.CREW[crewId];
    var med = W.CONSUMABLES[key];
    if (!d || !med || !companionRecord(crewId)) return { ok: false, msg: 'They are not with you.' };
    if (med.cars) return { ok: false, msg: 'That is for the car.' };
    if (seedCompanion(crewId)) { /* kit repaired */ }
    var c = state.crew[crewId];
    var maxHp = c.maxHp || 100;
    if (!c.consumables || (c.consumables[key] || 0) < 1) return { ok: false, msg: d.name + ' is not carrying that.' };
    if (!med.heal && !med.extra) return { ok: false, msg: 'That will not patch them.' };
    if (!med.extra && (c.hp || 0) >= maxHp) return { ok: false, msg: d.name + ' is already standing.' };
    c.consumables[key] -= 1;
    var amount = consumableHeal(key);
    var before = c.hp || 0;
    var got = 0;
    if (amount) {
      c.hp = Math.min(maxHp, before + amount);
      got = c.hp - before;
    }
    if (med.extra) c.nextExtra = true;
    changed('crew');
    var msg = got ? (med.name + ' restores ' + got + ' HP on ' + d.name + '.') : (d.name + ' takes the ' + med.name + '.');
    if (med.extra) msg += ' They swing twice in the next fight.';
    return { ok: true, msg: msg };
  }

  /* hurt: prefer a heal. Full HP: only adrenaline, so a bandage is not wasted. */
  function nextConsumable(hurt) {
    var bag = state.consumables || {};
    var order = hurt ? ['bandages', 'energy', 'adrenaline'] : ['adrenaline'];
    var i;
    for (i = 0; i < order.length; i++) {
      if ((bag[order[i]] || 0) > 0 && W.CONSUMABLES[order[i]]) return order[i];
    }
    return '';
  }

  /* opts === true, or { pocket: true }, spends the item without touching street HP.
     { hold: true } spends it and skips your HP and your next-strike flag, so a companion can take the heal.
     A fight applies the returned heal to the fighter, then settle writes HP back. */
  function useConsumable(key, opts) {
    var early = W.CONSUMABLES[key];
    if (early && early.cars) return pourGas();
    var pocket = opts === true || !!(opts && opts.pocket);
    var hold = !!(opts && opts.hold);
    if ((state.consumables[key] || 0) < 1) return { ok: false, msg: 'You do not have that.', heal: 0, extra: false };
    var c = W.CONSUMABLES[key];
    if (!c) return { ok: false, msg: 'Not on the shelf.', heal: 0, extra: false };
    var amount = consumableHeal(key);
    if (!pocket && !hold && !c.extra && (!amount || state.hp >= state.maxHp)) {
      return { ok: false, msg: 'You are already standing.', heal: 0, extra: false };
    }
    state.consumables[key] -= 1;
    var got = 0;
    if (amount && !pocket && !hold) {
      var before = state.hp;
      state.hp = Math.min(state.maxHp, state.hp + amount);
      got = state.hp - before;
    }
    if (c.extra && !hold) {
      if (!state.flags) state.flags = {};
      state.flags.nextExtra = true;
    }
    if (pocket || hold) save();
    else changed('item');
    var msg = 'Used ' + c.name + '.';
    if (!pocket && !hold && amount) msg = got ? (c.name + ' restores ' + got + ' HP.') : (c.name + '. You are already standing.');
    if (c.extra && !hold) msg += ' Next strike hits twice.';
    return { ok: true, msg: msg, heal: amount || 0, extra: !!c.extra };
  }

  /* A bandage, a drink, adrenaline, or a dose that heals. Spent from your pockets onto them. */
  function healCompanion(id, key) {
    var d = W.CREW[id];
    var c = companionRecord(id);
    if (!d || !c) return { ok: false, msg: 'They are not with you.' };
    if (seedCompanion(id)) { /* kit repaired */ }
    c = state.crew[id];
    var maxHp = c.maxHp || 100;
    var med = W.CONSUMABLES[key];
    if (med) {
      if (med.cars) return { ok: false, msg: 'That is for the car.' };
      if (!med.heal && !med.extra) return { ok: false, msg: 'That will not patch them.' };
      if (!med.extra && (c.hp || 0) >= maxHp) return { ok: false, msg: d.name + ' is already standing.' };
      var used = useConsumable(key, { hold: true });
      if (!used.ok) return { ok: false, msg: used.msg };
      var before = c.hp || 0;
      var got = 0;
      if (used.heal) {
        c.hp = Math.min(maxHp, before + used.heal);
        got = c.hp - before;
      }
      if (med.extra) c.nextExtra = true;
      changed('crew');
      var msg = got ? (med.name + ' restores ' + got + ' HP on ' + d.name + '.') : (d.name + ' takes the ' + med.name + '.');
      if (med.extra) msg += ' They swing twice in the next fight.';
      return { ok: true, msg: msg };
    }
    var drug = W.PRODUCTS[key];
    if (drug && drug.effect && drug.effect.heal) {
      var dosed = useProduct(key);
      if (!dosed.ok) return dosed;
      var ef = dosed.effect;
      var beforeDose = c.hp || 0;
      if (ef.odChance && Math.random() < ef.odChance) {
        c.hp = Math.max(1, beforeDose - 30);
        changed('crew');
        return { ok: true, msg: d.name + ' overdoses on ' + dosed.name + '. -' + (beforeDose - c.hp) + ' HP.' };
      }
      var gotDose = 0;
      if (ef.heal) {
        c.hp = Math.min(maxHp, beforeDose + ef.heal);
        gotDose = c.hp - beforeDose;
      }
      var high = { key: key, name: dosed.name, turns: (ef.turns || 3) + (has('ironveins') ? 1 : 0) };
      if (ef.dmg) high.dmg = ef.dmg;
      if (ef.crit) high.crit = ef.crit;
      if (ef.dodge) high.dodge = ef.dodge;
      if (ef.dr) high.dr = ef.dr;
      if (ef.crash) high.crash = has('ironveins') ? Math.round(ef.crash / 2) : ef.crash;
      if (!c.pendingBuffs) c.pendingBuffs = [];
      c.pendingBuffs.push(high);
      changed('crew');
      var doseMsg = gotDose ? (dosed.name + ' brings back ' + gotDose + ' HP on ' + d.name + '.') : (d.name + ' takes ' + dosed.name + '.');
      doseMsg += ' The high waits for the next fight.';
      return { ok: true, msg: doseMsg };
    }
    return { ok: false, msg: 'That will not patch them.' };
  }

  function buyThrowable(key) {
    var t = W.THROWABLES[key];
    if (!t) return { ok: false, msg: 'Not on the rack.' };
    if (key === 'c4' && progress().level < 8) return { ok: false, msg: 'C4 is behind Nix. Level 8.' };
    var cost = priceOf(t.price, 'guns');
    if (state.gold < cost) return { ok: false, msg: 'Need $' + cost + '.' };
    state.gold -= cost;
    if (!state.throwables) state.throwables = { frag: 0, molotov: 0, c4: 0 };
    state.throwables[key] = (state.throwables[key] || 0) + 1;
    changed('buy');
    return { ok: true, msg: 'Bought ' + t.name + '.' };
  }

  function buyCompanionThrowable(crewId, key) {
    var d = W.CREW[crewId];
    var t = W.THROWABLES[key];
    if (!d || !t) return { ok: false, msg: 'Not on the rack.' };
    if (!companionRecord(crewId)) return { ok: false, msg: 'They are not with you.' };
    if (key === 'c4' && progress().level < 8) return { ok: false, msg: 'C4 is behind Nix. Level 8.' };
    if (seedCompanion(crewId)) { /* kit repaired */ }
    var c = state.crew[crewId];
    ensureThrowables(c);
    var cost = priceOf(t.price, 'guns');
    if (state.gold < cost) return { ok: false, msg: 'Need $' + cost + '.' };
    state.gold -= cost;
    c.throwables[key] = (c.throwables[key] || 0) + 1;
    changed('buy');
    return { ok: true, msg: 'Bought ' + t.name + ' for ' + d.name + '.' };
  }

  /* What they are carrying into a fight. Counts only. */
  function companionPockets(crewId) {
    var c = state.crew && state.crew[crewId];
    if (!c) return { consumables: {}, throwables: { frag: 0, molotov: 0, c4: 0 } };
    return {
      consumables: Object.assign({}, c.consumables || {}),
      throwables: Object.assign({ frag: 0, molotov: 0, c4: 0 }, c.throwables || {})
    };
  }

  /* Take one med or grenade out of their pockets. The fight applies the effect. */
  function spendCompanionPocket(crewId, key) {
    var d = W.CREW[crewId];
    if (!d || !companionRecord(crewId)) return { ok: false, msg: 'They are not with you.' };
    var c = state.crew[crewId];
    var med = W.CONSUMABLES[key];
    if (med && !med.cars) {
      if (!c.consumables || (c.consumables[key] || 0) < 1) return { ok: false, msg: d.name + ' is not carrying that.' };
      c.consumables[key] -= 1;
      changed('crew');
      return { ok: true, kind: 'med', name: med.name, heal: consumableHeal(key), extra: !!med.extra };
    }
    var tossed = W.THROWABLES[key];
    if (tossed) {
      ensureThrowables(c);
      if ((c.throwables[key] || 0) < 1) return { ok: false, msg: d.name + ' is not carrying that.' };
      c.throwables[key] -= 1;
      changed('crew');
      return { ok: true, kind: 'throw', name: tossed.name, item: tossed };
    }
    return { ok: false, msg: 'Nothing to use.' };
  }

  function useThrowable(key) {
    var t = W.THROWABLES[key];
    if (!t || (state.throwables[key] || 0) < 1) return { ok: false, item: null };
    state.throwables[key] -= 1;
    changed('throw');
    return { ok: true, item: t };
  }

  function spendAttr(key) {
    if (!state.attributes || typeof state.attributes[key] !== 'number') return { ok: false, msg: 'No such attribute.' };
    if (state.attributePoints <= 0) return { ok: false, msg: 'No attribute points.' };
    state.attributePoints -= 1;
    state.attributes[key] += 1;
    if (key === 'tou') { state.maxHp += 5; state.hp += 5; }
    changed('grow');
    return { ok: true, msg: key.toUpperCase() + ' is now ' + state.attributes[key] + '.' };
  }

  function learnAbility(key) {
    var a = W.ABILITIES[key];
    if (!a) return { ok: false, msg: 'No such ability.' };
    if (state.abilities.indexOf(key) >= 0) return { ok: false, msg: 'Already learned.' };
    var n = 0;
    state.abilities.forEach(function (k) {
      if (W.ABILITIES[k] && W.ABILITIES[k].cat === a.cat) n += 1;
    });
    if (n >= 2) return { ok: false, msg: 'Two ' + a.cat + ' abilities is the cap.' };
    if (state.abilityPoints < a.cost) return { ok: false, msg: 'Need ' + a.cost + ' ability points.' };
    state.abilityPoints -= a.cost;
    state.abilities.push(key);
    changed('grow');
    return { ok: true, msg: 'Learned ' + a.name + '.' };
  }

  function learnPerk(key) {
    var p = W.COMBAT_PERKS[key];
    if (!p) return { ok: false, msg: 'No such perk.' };
    if (state.perks.indexOf(key) >= 0) return { ok: false, msg: 'Already trained.' };
    if (state.abilityPoints < p.cost) return { ok: false, msg: 'Need ' + p.cost + ' ability points.' };
    state.abilityPoints -= p.cost;
    state.perks.push(key);
    if (key === 'hardtokill') { state.maxHp += 25; state.hp += 25; }
    changed('grow');
    return { ok: true, msg: 'Trained ' + p.name + '.' };
  }

  function takeLifestyle(key) {
    var tier = state.perkPending;
    var list = tier && W.PERKS[tier];
    if (!list) return { ok: false, msg: 'No milestone waiting.' };
    var found = null;
    list.forEach(function (p) { if (p.key === key) found = p; });
    if (!found) return { ok: false, msg: 'Not on this card.' };
    state.perks.push(key);
    state.perkTaken[tier] = key;
    state.perkPending = 0;
    [5, 10, 15, 20].some(function (t) {
      if (progress().level >= t && !state.perkTaken[t]) { state.perkPending = t; return true; }
      return false;
    });
    changed('grow');
    return { ok: true, msg: found.name + ' sticks.' };
  }

  function markUndying() {
    state.undyingUsed = state.day;
    changed('undying');
  }

  function stashTotal(bag) {
    var n = 0;
    if (!bag || typeof bag !== 'object') return 0;
    Object.keys(bag).forEach(function (k) {
      var c = countOf(bag[k]);
      if (c) n += c;
    });
    return n;
  }

  function countOf(v) {
    var n;
    if (typeof v === 'number') n = v;
    else if (typeof v === 'string') n = parseInt(v, 10);
    else return null;
    if (!isFinite(n)) return null;
    return Math.max(0, Math.floor(n));
  }

  function putCount(bag, key, v) {
    var n = countOf(v);
    if (n === null) {
      if (bag[key] === 0) return false;
      bag[key] = 0;
      return true;
    }
    if (bag[key] === n) return false;
    bag[key] = n;
    return true;
  }

  function fillBodyStash(obj) {
    if (!obj) return false;
    var dirty = false;
    if (!obj.stash || typeof obj.stash !== 'object') {
      obj.stash = {};
      dirty = true;
    }
    Object.keys(W.PRODUCTS).forEach(function (k) {
      if (putCount(obj.stash, k, obj.stash[k])) dirty = true;
      if (obj.product && putCount(obj.product, k, obj.product[k])) dirty = true;
    });
    var lv = countOf(obj.safehouseLevel);
    if (lv === null) {
      if (obj.safehouseLevel !== 0) dirty = true;
      obj.safehouseLevel = 0;
    } else if (obj.safehouseLevel !== lv) {
      obj.safehouseLevel = lv;
      dirty = true;
    }
    return dirty;
  }

  function ensureStash() {
    return fillBodyStash(state);
  }

  function blankLedger() {
    return { totals: {}, buys: [] };
  }

  /* Totals are every unit bought and every dollar paid. buys is the last forty receipts. */
  function ensureLedger() {
    var dirty = false;
    var book = state && state.drugLedger;
    if (!book || typeof book !== 'object' || Array.isArray(book)) {
      if (state) state.drugLedger = blankLedger();
      return true;
    }
    if (!book.totals || typeof book.totals !== 'object' || Array.isArray(book.totals)) {
      book.totals = {};
      dirty = true;
    }
    if (!Array.isArray(book.buys)) {
      book.buys = [];
      dirty = true;
    }
    Object.keys(book.totals).forEach(function (k) {
      if (!W.PRODUCTS[k]) {
        delete book.totals[k];
        dirty = true;
        return;
      }
      var row = book.totals[k] || {};
      var qty = Math.max(0, Math.floor(Number(row.qty) || 0));
      var spent = Math.max(0, Math.floor(Number(row.spent) || 0));
      if (qty !== row.qty || spent !== row.spent) dirty = true;
      if (!qty && !spent) {
        delete book.totals[k];
        dirty = true;
        return;
      }
      book.totals[k] = { qty: qty, spent: spent };
    });
    var buys = [];
    book.buys.forEach(function (b) {
      if (!b || !W.PRODUCTS[b.key]) return;
      var qty = Math.max(0, Math.floor(Number(b.qty) || 0));
      var spent = Math.max(0, Math.floor(Number(b.spent) || 0));
      if (!qty || !spent) return;
      buys.push({
        key: b.key,
        qty: qty,
        unit: Math.max(1, Math.floor(Number(b.unit) || 0) || Math.round(spent / qty)),
        spent: spent,
        day: Math.max(1, Math.floor(Number(b.day) || 1)),
        hour: Math.max(0, Math.min(23, Math.floor(Number(b.hour) || 0))),
        minute: Math.max(0, Math.min(59, Math.floor(Number(b.minute) || 0)))
      });
    });
    if (buys.length > 40) buys = buys.slice(0, 40);
    if (buys.length !== book.buys.length) dirty = true;
    book.buys = buys;
    return dirty;
  }

  function foldLedger(base, extra) {
    if (!base || !extra || !extra.drugLedger || typeof extra.drugLedger !== 'object' || Array.isArray(extra.drugLedger)) return;
    if (!base.drugLedger || typeof base.drugLedger !== 'object' || Array.isArray(base.drugLedger)) base.drugLedger = blankLedger();
    var bt = base.drugLedger.totals || {};
    var et = extra.drugLedger.totals || {};
    Object.keys(et).forEach(function (k) {
      if (!W.PRODUCTS[k]) return;
      var e = et[k] || {};
      var c = bt[k] || { qty: 0, spent: 0 };
      bt[k] = {
        qty: Math.max(Math.floor(Number(c.qty) || 0), Math.floor(Number(e.qty) || 0)),
        spent: Math.max(Math.floor(Number(c.spent) || 0), Math.floor(Number(e.spent) || 0))
      };
    });
    base.drugLedger.totals = bt;
    var eb = Array.isArray(extra.drugLedger.buys) ? extra.drugLedger.buys : [];
    var bb = Array.isArray(base.drugLedger.buys) ? base.drugLedger.buys : [];
    if (eb.length > bb.length) base.drugLedger.buys = eb.slice(0, 40);
  }

  function noteDrugBuys(items) {
    ensureLedger();
    items.forEach(function (it) {
      if (!it || !W.PRODUCTS[it.key] || !(it.qty > 0) || !(it.cost > 0)) return;
      var row = state.drugLedger.totals[it.key] || { qty: 0, spent: 0 };
      row.qty += it.qty;
      row.spent += it.cost;
      state.drugLedger.totals[it.key] = row;
      state.drugLedger.buys.unshift({
        key: it.key,
        qty: it.qty,
        unit: it.unit,
        spent: it.cost,
        day: state.day || 1,
        hour: state.hour || 0,
        minute: state.minute || 0
      });
    });
    if (state.drugLedger.buys.length > 40) state.drugLedger.buys.length = 40;
  }

  function drugLedgerView() {
    ensureLedger();
    var totals = [];
    var spentAll = 0;
    var qtyAll = 0;
    Object.keys(W.PRODUCTS).forEach(function (k) {
      var row = state.drugLedger.totals[k];
      if (!row || !row.qty) return;
      spentAll += row.spent;
      qtyAll += row.qty;
      totals.push({
        key: k,
        name: W.PRODUCTS[k].name,
        qty: row.qty,
        spent: row.spent,
        unit: Math.max(1, Math.round(row.spent / row.qty))
      });
    });
    var buys = state.drugLedger.buys.map(function (b) {
      return {
        key: b.key,
        name: W.PRODUCTS[b.key].name,
        qty: b.qty,
        unit: b.unit,
        spent: b.spent,
        day: b.day,
        clock: W.formatHour(b.hour, b.minute)
      };
    });
    return { totals: totals, buys: buys, spent: spentAll, qty: qtyAll };
  }

  function productPrice(key) {
    var p = state.drugPrices[key] ? state.drugPrices[key].price : W.PRODUCTS[key].base;
    var ev = economyNow();
    if (ev && ev.kind === 'flood' && ev.drug === key) p = Math.max(1, Math.round(p * ev.mult));
    return p;
  }

  function carryUsed() {
    ensureStash();
    var n = 0;
    Object.keys(W.PRODUCTS).forEach(function (k) { n += state.product[k] || 0; });
    return n;
  }

  /* Twelve builds. Early ones stay cheap. Later ones cost real money.
     Each one adds pocket room and safe room, and a bigger buy step. */
  var HOUSE_MAX = 12;
  var POCKET_STEP = 40;

  function houseLevel() {
    ensureStash();
    var lv = Math.floor(Number(state.safehouseLevel) || 0);
    if (lv < 0) lv = 0;
    return lv;
  }

  function houseCost(lv) {
    lv = Math.max(0, Math.floor(lv || 0));
    if (lv < 4) return 2500 * (lv + 1);
    var n = lv - 3;
    return 10000 + n * 8000 + n * n * 1000;
  }

  function stashPerLevel() {
    return Math.round(100 * (has('stockpiler') ? 1.5 : 1));
  }

  function nextHouse() {
    var lv = houseLevel();
    if (lv >= HOUSE_MAX) return null;
    return { level: lv + 1, cost: houseCost(lv), pockets: POCKET_STEP, stash: stashPerLevel() };
  }

  function buyStep(lv) {
    if (typeof lv !== 'number') lv = houseLevel();
    if (lv >= 10) return 100;
    if (lv >= 7) return 50;
    if (lv >= 4) return 25;
    if (lv >= 2) return 10;
    return 1;
  }

  function carryCap() {
    return 50 + attr('str') * 10 + houseLevel() * POCKET_STEP;
  }

  function stashUsed() {
    ensureStash();
    var n = 0;
    Object.keys(W.PRODUCTS).forEach(function (k) { n += state.stash[k] || 0; });
    return n;
  }

  function stashCap() {
    ensureStash();
    return stashPerLevel() * (houseLevel() + 1);
  }

  function drugCover() {
    var shave = 0;
    var owned = state.territories || {};
    Object.keys(W.TERRITORIES).forEach(function (k) {
      if (owned[k] && W.TERRITORIES[k].drugBonus) shave += W.TERRITORIES[k].drugBonus;
    });
    return Math.min(0.75, shave);
  }

  function unitBuy(key, qty) {
    var unit = productPrice(key);
    qty = Math.max(0, Math.floor(qty || 0));
    if (qty >= 250) unit = Math.round(unit * 0.80);
    else if (qty >= 100) unit = Math.round(unit * 0.85);
    else if (qty >= 50) unit = Math.round(unit * 0.90);
    else if (qty >= 10) unit = Math.round(unit * 0.95);
    return Math.max(1, unit);
  }

  function tradeHeat(key, qty) {
    var d = W.PRODUCTS[key];
    return Math.min(0.7, 0.1 + qty / 200 + ((d && d.risk) || 0) * 0.3);
  }

  function rollSting() {
    var cover = drugCover();
    if (Math.random() < 0.15 * (1 - cover)) return 'cop';
    var owned = 0;
    var total = 0;
    var blocks = state.territories || {};
    Object.keys(W.TERRITORIES).forEach(function (k) {
      total += 1;
      if (blocks[k]) owned += 1;
    });
    if (owned < total && Math.random() < 0.10 * (1 - cover)) return 'rival';
    return '';
  }

  /* Cops take the hottest product. A clean pass moves whatever you are holding the most of. */
  function shiftProduct(n, pay) {
    ensureStash();
    n = Math.max(0, Math.floor(n || 0));
    var keys = Object.keys(W.PRODUCTS).filter(function (k) { return (state.product[k] || 0) > 0; });
    if (pay) keys.sort(function (a, b) { return (state.product[b] || 0) - (state.product[a] || 0); });
    else keys.sort(function (a, b) { return (W.PRODUCTS[b].risk || 0) - (W.PRODUCTS[a].risk || 0); });
    var left = n;
    var moved = [];
    var gold = 0;
    keys.forEach(function (k) {
      if (left <= 0) return;
      var qty = Math.min(left, state.product[k] || 0);
      if (qty <= 0) return;
      state.product[k] -= qty;
      left -= qty;
      if (pay) gold += productPrice(k) * qty;
      moved.push(qty + ' ' + W.PRODUCTS[k].name);
    });
    return { gold: gold, moved: moved };
  }

  function tradeBasket(lines, selling) {
    ensureStash();
    lines = lines || [];
    var items = [];
    var i;
    if (selling) {
      for (i = 0; i < lines.length; i++) {
        var key = lines[i].key;
        var d = W.PRODUCTS[key];
        if (!d) continue;
        var qty = Math.min(Math.max(0, Math.floor(lines[i].qty || 0)), state.product[key] || 0);
        if (qty <= 0) continue;
        var unit = Math.max(1, productPrice(key));
        items.push({ key: key, qty: qty, unit: unit, take: unit * qty, name: d.name });
      }
      if (!items.length) return { ok: false, msg: 'Nothing to sell. Check the counts against what you hold.' };
      var heat = 0;
      var xp = 0;
      var gold = 0;
      var bits = [];
      items.forEach(function (it) {
        state.product[it.key] -= it.qty;
        gold += it.take;
        heat += tradeHeat(it.key, it.qty);
        xp += 8 + Math.floor(Math.random() * 12) + Math.floor(it.qty / 5);
        bits.push(it.qty + ' ' + it.name);
      });
      state.gold += gold;
      addHeat(heat);
      grantXp(xp);
      addCred(2);
      advanceHours(1);
      var sting = rollSting();
      var msg = 'Moved ' + bits.join(', ') + ' for $' + gold + '.';
      if (sting === 'cop') msg += ' An unmarked car hits the alley.';
      else if (sting === 'rival') msg += ' A rival crew clocks the handoff.';
      state.ticker = msg;
      changed('market');
      return { ok: true, msg: msg, gold: gold, sting: sting };
    }
    var totalCost = 0;
    var totalQty = 0;
    for (i = 0; i < lines.length; i++) {
      var keyB = lines[i].key;
      var dB = W.PRODUCTS[keyB];
      if (!dB) continue;
      var qtyB = Math.max(0, Math.floor(lines[i].qty || 0));
      if (qtyB <= 0) continue;
      var unitB = unitBuy(keyB, qtyB);
      items.push({ key: keyB, qty: qtyB, unit: unitB, cost: unitB * qtyB, name: dB.name });
      totalCost += unitB * qtyB;
      totalQty += qtyB;
    }
    if (!items.length) return { ok: false, msg: 'Enter a quantity first.' };
    if (carryUsed() + totalQty > carryCap()) return { ok: false, msg: 'Pockets hold ' + carryCap() + '. Stash some at home.' };
    if (state.gold < totalCost) return { ok: false, msg: 'Short $' + (totalCost - state.gold) + ' for the basket.' };
    state.gold -= totalCost;
    var starsB = Math.min(5, Math.ceil(state.heat || 0));
    var heatB = 0;
    var bitsB = [];
    items.forEach(function (it) {
      state.product[it.key] = (state.product[it.key] || 0) + it.qty;
      heatB += tradeHeat(it.key, it.qty);
      bitsB.push(it.qty + ' ' + it.name + ' at $' + it.unit);
    });
    /* A buy can raise at most one star, and adds none once a star is already up. */
    if (starsB >= 1) heatB = 0;
    else heatB = Math.min(heatB, 1 - (state.heat || 0));
    if (heatB > 0) addHeat(heatB);
    noteDrugBuys(items);
    advanceHours(1);
    /* The handoff already paid in heat. A raid only lands if you were past one star. */
    var stingB = starsB > 1 ? rollSting() : '';
    var msgB = 'Bought ' + bitsB.join(', ') + ' for $' + totalCost + '.';
    if (stingB === 'cop') msgB += ' An unmarked car hits the alley.';
    else if (stingB === 'rival') msgB += ' A rival crew clocks the handoff.';
    state.ticker = msgB;
    changed('market');
    return { ok: true, msg: msgB, gold: -totalCost, sting: stingB };
  }

  function tradeProduct(key, qty, selling) {
    return tradeBasket([{ key: key, qty: qty }], selling);
  }

  function cutProduct(key) {
    ensureStash();
    var d = W.PRODUCTS[key];
    if (!d) return { ok: false, msg: 'Dizzy does not move that.' };
    var held = state.product[key] || 0;
    if (held < 5) return { ok: false, msg: 'Need at least 5 units to cut.' };
    var check = Math.random() * 20 + attr('int');
    if (check > 14) {
      var gain = Math.floor(held * (0.15 + Math.random() * 0.15));
      var room = carryCap() - carryUsed();
      if (gain > room) gain = room;
      if (gain <= 0) return { ok: false, msg: 'The stretch needs pocket room. Stash some first.' };
      state.product[key] += gain;
      changed('market');
      return { ok: true, msg: 'You step on the ' + d.name + '. +' + gain + '. Thinner, but it still moves.' };
    }
    var loss = Math.max(1, Math.floor(held * 0.2));
    state.product[key] = Math.max(0, held - loss);
    changed('market');
    return { ok: true, botched: true, msg: 'You botch the cut. Ruined ' + loss + ' of ' + d.name + '.' };
  }

  function stashMove(key, dir, n) {
    ensureStash();
    var d = W.PRODUCTS[key];
    if (!d) return { ok: false, msg: 'Nothing by that name.' };
    if (dir === 'store') {
      var room = stashCap() - stashUsed();
      var want = n === 'all' ? (state.product[key] || 0) : Math.max(0, Math.floor(n) || 0);
      var amt = Math.min(state.product[key] || 0, want, room);
      if (amt <= 0) return { ok: false, msg: room <= 0 ? 'The stash is full.' : 'Nothing in your pockets.' };
      state.product[key] -= amt;
      state.stash[key] += amt;
      changed('stash');
      return { ok: true, msg: 'Stashed ' + amt + ' ' + d.name + '.' };
    }
    var roomP = carryCap() - carryUsed();
    var wantT = n === 'all' ? (state.stash[key] || 0) : Math.max(0, Math.floor(n) || 0);
    var amtT = Math.min(state.stash[key] || 0, wantT, roomP);
    if (amtT <= 0) return { ok: false, msg: roomP <= 0 ? 'Your pockets are full.' : 'The stash is empty of that.' };
    state.stash[key] -= amtT;
    state.product[key] = (state.product[key] || 0) + amtT;
    changed('stash');
    return { ok: true, msg: 'Took ' + amtT + ' ' + d.name + '.' };
  }

  function upgradeStash() {
    var next = nextHouse();
    if (!next) return { ok: false, msg: 'The house is built out.' };
    if (state.gold < next.cost) return { ok: false, msg: 'The build wants $' + next.cost + '.' };
    state.gold -= next.cost;
    state.safehouseLevel = next.level;
    changed('stash');
    return { ok: true, msg: 'Pockets hold ' + carryCap() + '. The safe holds ' + stashCap() + '.' };
  }

  function useProduct(key) {
    ensureStash();
    var d = W.PRODUCTS[key];
    if (!d || !d.effect) return { ok: false, msg: 'That does nothing in a fight.' };
    if ((state.product[key] || 0) <= 0) return { ok: false, msg: 'None left.' };
    state.product[key] -= 1;
    changed('dose');
    return { ok: true, effect: d.effect, fx: d.fx, name: d.name, key: key };
  }

  function storyBag() {
    if (!state.story || typeof state.story !== 'object' || Array.isArray(state.story)) {
      state.story = { completed: [], flags: {}, heard: {} };
    }
    if (!Array.isArray(state.story.completed)) state.story.completed = [];
    if (!state.story.flags || typeof state.story.flags !== 'object' || Array.isArray(state.story.flags)) state.story.flags = {};
    if (!state.story.heard || typeof state.story.heard !== 'object' || Array.isArray(state.story.heard)) state.story.heard = {};
    return state.story;
  }

  function storyKnown(id) {
    var bag = storyBag();
    var i;
    var j;
    for (i = 0; i < W.STORY.length; i++) if (W.STORY[i].id === id) break;
    if (i >= W.STORY.length) return false;
    if (bag.completed.indexOf(id) >= 0) return true;
    for (j = i + 1; j < W.STORY.length; j++) {
      if (bag.completed.indexOf(W.STORY[j].id) >= 0) return true;
    }
    return false;
  }

  function crewHired(id) {
    var c = state.crew && state.crew[id];
    return !!(c && c.hired);
  }

  function storyFlagOn(key) {
    return !!(key && storyBag().flags[key]);
  }

  function currentStory() {
    var bag = storyBag();
    var i;
    var j;
    var later;
    for (i = 0; i < W.STORY.length; i++) {
      var m = W.STORY[i];
      if (bag.completed.indexOf(m.id) >= 0) continue;
      later = false;
      for (j = i + 1; j < W.STORY.length; j++) {
        if (bag.completed.indexOf(W.STORY[j].id) >= 0) { later = true; break; }
      }
      if (later) continue;
      return m;
    }
    return null;
  }

  function completeStory(id) {
    var bag = storyBag();
    if (bag.completed.indexOf(id) < 0) bag.completed.push(id);
    var m = null;
    W.STORY.forEach(function (s) { if (s.id === id) m = s; });
    if (m && m.reward) {
      state.gold += m.reward.cash || 0;
      addCred(m.reward.cred || 0);
    }
    changed('story');
  }

  function dialogueTable() {
    if (W.DIALOGUE) return W.DIALOGUE;
    if (G.Dialogue) return G.Dialogue;
    return {};
  }

  function lineOk(ln) {
    if (!ln) return false;
    if (ln.ifHired && !crewHired(ln.ifHired)) return false;
    if (ln.ifNotHired && crewHired(ln.ifNotHired)) return false;
    if (ln.ifDone && !storyKnown(ln.ifDone)) return false;
    if (ln.ifNotDone && storyKnown(ln.ifNotDone)) return false;
    if (ln.ifFlag && !storyFlagOn(ln.ifFlag)) return false;
    if (ln.ifNotFlag && storyFlagOn(ln.ifNotFlag)) return false;
    return true;
  }

  function sceneOk(sc) {
    if (!sc || sc.hidden) return false;
    if (sc.once && storyFlagOn('seen_' + sc.id)) return false;
    if (sc.done && !storyKnown(sc.done)) return false;
    if (sc.notDone && storyKnown(sc.notDone)) return false;
    if (sc.hired && !crewHired(sc.hired)) return false;
    if (sc.notHired && crewHired(sc.notHired)) return false;
    if (sc.flag && !storyFlagOn(sc.flag)) return false;
    if (sc.noFlag && storyFlagOn(sc.noFlag)) return false;
    if (sc.noFlags && sc.noFlags.length) {
      var nf;
      for (nf = 0; nf < sc.noFlags.length; nf++) {
        if (storyFlagOn(sc.noFlags[nf])) return false;
      }
    }
    if (sc.minLevel && progress().level < sc.minLevel) return false;
    return true;
  }

  function filterLines(lines) {
    var out = [];
    (lines || []).forEach(function (ln) {
      if (lineOk(ln) && ln.text) out.push({ who: ln.who || 'you', text: ln.text });
    });
    return out;
  }

  function findScene(npcId, id) {
    var list = dialogueTable()[npcId] || [];
    var i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function downtownNeed() {
    if (G.Town && typeof G.Town.gateNeed === 'function') return G.Town.gateNeed();
    var shops = (G.Catalog && G.Catalog.SHOPS) || [];
    var i;
    for (i = 0; i < shops.length; i++) {
      var shop = shops[i];
      if (shop && shop.kind === 'gate' && shop.level && !shop.back) return shop.level;
    }
    return 10;
  }

  function storyLock(m) {
    if (!m) return '';
    if (m.downtown) {
      var need = downtownNeed();
      if (progress().level < need) return 'Downtown opens at level ' + need;
    }
    if (progress().level < (m.levelReq || 1)) return 'Need level ' + m.levelReq;
    return '';
  }

  function packChoice(ch) {
    var copy = {
      label: ch.label || 'Leave.',
      go: ch.go || '',
      flag: ch.flag || '',
      mission: ch.mission || '',
      recruit: ch.recruit || '',
      cash: ch.cash || 0,
      assist: !!ch.assist,
      disabled: !!ch.disabled
    };
    if (ch.recruit) {
      var crew = W.CREW[ch.recruit];
      if (crewHired(ch.recruit)) {
        copy.disabled = true;
        copy.label = (crew ? crew.name : 'They') + ' already ride with you';
      } else if (crew && progress().level < crew.levelReq) {
        copy.disabled = true;
        copy.label = (crew.name || 'They') + ' — level ' + crew.levelReq;
      }
    }
    if (copy.flag && storyFlagOn(copy.flag) && copy.cash) {
      copy.disabled = true;
      copy.label = 'Already settled';
    }
    if (ch.mission) {
      var cur = currentStory();
      if (!cur || cur.id !== ch.mission) {
        copy.disabled = true;
        copy.label = 'Not this job';
      } else {
        var why = storyLock(cur);
        if (why) {
          copy.disabled = true;
          copy.label = why;
        }
      }
    }
    return copy;
  }

  var shitHold = null;

  function armShit(npcId, go) {
    if (!npcId || go !== npcId + '-shit') return;
    if (!shitHold || shitHold.npc !== npcId) shitHold = { npc: npcId, fresh: true, step: 0 };
    else shitHold.fresh = true;
  }

  function roastLines(npcId, sc) {
    if (!sc || !sc.roasts || !sc.roasts.length) return null;
    var n = sc.roasts.length;
    var key = npcId + ':' + sc.id;
    if (!shitHold || shitHold.npc !== npcId) shitHold = { npc: npcId, fresh: true, step: 0 };
    if (shitHold.key === key && !shitHold.fresh && shitHold.lines) return shitHold.lines;
    var idx;
    if (sc.id === npcId + '-shit') {
      idx = (typeof shitHold.step === 'number' ? shitHold.step : 0) % n;
      shitHold.step = (idx + 2) % n;
      shitHold.a = idx;
      shitHold.fresh = false;
    } else {
      var base = typeof shitHold.a === 'number' ? shitHold.a : 0;
      idx = (base + 1) % n;
    }
    var r = sc.roasts[idx];
    var who = r.who || sc.title || npcId;
    shitHold.key = key;
    shitHold.lines = [
      { who: 'you', text: r.you },
      { who: who, text: r.them }
    ];
    return shitHold.lines;
  }

  function packScene(npcId, sc, title) {
    var lines = filterLines(sc.lines);
    var roasted = roastLines(npcId, sc);
    if (roasted && roasted.length) lines = roasted;
    if (!lines.length) lines = [{ who: title || npcId, text: '...' }];
    var choices = [];
    (sc.choices || []).forEach(function (ch) { choices.push(packChoice(ch)); });
    if (!choices.length) choices.push(packChoice({ label: 'Leave.' }));
    if (sc.id !== npcId + '-shit' && sc.id !== npcId + '-shit2' && findScene(npcId, npcId + '-shit')) {
      choices.push(packChoice({ label: 'Talk shit.', go: npcId + '-shit' }));
    }
    return {
      npcId: npcId,
      title: sc.title || title || npcId,
      sceneId: sc.id || '',
      once: !!sc.once,
      where: sc.where || 'On the block',
      lines: lines,
      choices: choices
    };
  }

  function missionTalk(m) {
    var why = storyLock(m);
    var choices = [];
    if (why) choices.push(packChoice({ label: why + '.', disabled: true }));
    else choices.push(packChoice({ label: 'Let\'s finish it.', mission: m.id }));
    choices.push(packChoice({ label: 'Who is with us?', go: 'v-crew' }));
    if (findScene('v', 'v-more-' + m.id)) {
      choices.push(packChoice({ label: 'Say it ugly.', go: 'v-more-' + m.id }));
    }
    if (findScene('v', 'v-shit')) {
      choices.push(packChoice({ label: 'Talk shit.', go: 'v-shit' }));
    }
    choices.push(packChoice({ label: 'Not tonight.' }));
    var lines = filterLines(m.scene && m.scene.length ? m.scene : [{ who: 'V', text: m.intro }]);
    if (!lines.length) lines = [{ who: 'V', text: m.intro || 'The job is in front of you.' }];
    return {
      npcId: 'v',
      title: m.name,
      sceneId: 'mission:' + m.id,
      once: false,
      where: 'V wants a word',
      lines: lines,
      choices: choices
    };
  }

  function dialogueView(npcId, forceId, fallback, npcName) {
    storyBag();
    var title = npcName || npcId || 'Talk';
    if (forceId && String(forceId).indexOf('mission:') === 0) {
      var mid = String(forceId).slice(8);
      var wanted = null;
      W.STORY.forEach(function (s) { if (s.id === mid) wanted = s; });
      if (wanted) return missionTalk(wanted);
    }
    if (forceId) {
      var forced = findScene(npcId, forceId);
      if (forced) return packScene(npcId, forced, forced.title || title);
    }
    if (npcId === 'v') {
      var live = currentStory();
      if (live) return missionTalk(live);
    }
    var list = dialogueTable()[npcId] || [];
    var best = null;
    var bestRank = -1;
    list.forEach(function (sc, idx) {
      if (!sceneOk(sc)) return;
      var rank = typeof sc.rank === 'number' ? sc.rank : idx;
      if (!best || rank >= bestRank) { best = sc; bestRank = rank; }
    });
    if (best) return packScene(npcId, best, title);
    return {
      npcId: npcId,
      title: title,
      sceneId: 'line',
      once: false,
      where: 'On the block',
      lines: [{ who: title, text: fallback || '...' }],
      choices: [packChoice({ label: 'Leave.' })]
    };
  }

  function setStoryFlag(key) {
    if (!key) return false;
    var bag = storyBag();
    if (bag.flags[key]) return false;
    bag.flags[key] = true;
    changed('story');
    return true;
  }

  function noteDialogue(npcId, sceneId, burnOnce) {
    if (!npcId || !sceneId) return;
    var bag = storyBag();
    var dirty = false;
    if (bag.heard[npcId] !== sceneId) {
      bag.heard[npcId] = sceneId;
      dirty = true;
    }
    if (burnOnce && !bag.flags['seen_' + sceneId]) {
      bag.flags['seen_' + sceneId] = true;
      dirty = true;
    }
    if (dirty) changed('story');
  }

  function rewardFight(opts) {
    opts = opts || {};
    ensureDaily();
    if (opts.win) {
      state.log.fights = (state.log.fights || 0) + 1;
      state.stats.fights = (state.stats.fights || 0) + 1;
      state.stats.kills = (state.stats.kills || 0) + 1;
    }
    var gold = opts.gold || 0;
    if (opts.win && gold && has('supplier')) gold = Math.round(gold * 1.25);
    if (gold) state.gold += gold;
    if (opts.xp) grantXp(opts.xp);
    if (opts.cred) addCred(opts.cred);
    if (opts.heat) addHeat(opts.heat);
    if (typeof opts.hp === 'number') syncHp(opts.hp);
    if (typeof opts.armor === 'number') syncArmor(opts.armor);
    if (!opts.quiet) advanceHours(1);
    changed('fight');
  }

  /* Pockets only. The safehouse stash is not on you, so a bust, a robbery, or a death leaves it. */
  function seizeHeld() {
    ensureStash();
    var moved = [];
    Object.keys(W.PRODUCTS).forEach(function (k) {
      var qty = state.product[k] || 0;
      if (qty <= 0) return;
      state.product[k] = 0;
      moved.push(qty + ' ' + W.PRODUCTS[k].name);
    });
    return moved;
  }

  function downed(why, opts) {
    var loss = Math.round(state.gold * 0.25);
    state.gold = Math.max(0, state.gold - loss);
    var taken = seizeHeld();
    state.hp = Math.round(state.maxHp * 0.6);
    /* A bust that kills you (beat cop, sergeant, detective, SWAT, Doyle) drops the stars. */
    if (why === 'cop') {
      state.heat = 0;
      clampHeat();
    } else if (!(opts && opts.noHeat)) {
      addHeat(0.4);
    }
    advanceHours(3);
    var msg = 'You wake up at St. Mary\'s. The street took $' + loss + '.';
    if (why === 'cop') msg += ' The wanted level is gone.';
    if (taken.length) {
      var list = taken.join(', ');
      if (why === 'cop') msg += ' The cops take ' + list + ' from your pockets. The stash stays put.';
      else if (why === 'enemy') msg += ' They take ' + list + ' you had not stashed.';
      else msg += ' ' + list + ' was on you, not in the stash. It is gone.';
    }
    setTicker(msg);
    changed('downed');
    return { taken: taken, msg: msg };
  }

  function hospitalCost(crewId) {
    var hp;
    var maxHp;
    if (crewId) {
      if (!companionRecord(crewId)) return 0;
      if (seedCompanion(crewId)) { /* kit repaired */ }
      var mate = state.crew[crewId];
      hp = mate.hp || 0;
      maxHp = mate.maxHp || 100;
    } else {
      if (!state) return 0;
      hp = state.hp;
      maxHp = state.maxHp;
    }
    if (hp >= maxHp) return 0;
    var raw = 20 + Math.round((maxHp - hp) * 1.5);
    return shelfPrice(raw, 'hospital');
  }

  function hospitalHeal(crewId) {
    if (crewId) {
      var d = W.CREW[crewId];
      if (!d || !companionRecord(crewId)) return { ok: false, msg: 'They are not with you.' };
      if (seedCompanion(crewId)) { /* kit repaired */ }
      var mate = state.crew[crewId];
      var maxHp = mate.maxHp || 100;
      if ((mate.hp || 0) >= maxHp) return { ok: false, msg: d.name + ' is already standing.' };
      var theirCost = hospitalCost(crewId);
      if (state.gold < theirCost) return { ok: false, msg: 'They want $' + theirCost + '.' };
      state.gold -= theirCost;
      mate.hp = maxHp;
      advanceHours(1);
      changed('heal');
      return { ok: true, msg: d.name + ' is patched up for $' + theirCost + '.', cost: theirCost };
    }
    if (state.hp >= state.maxHp) return { ok: false, msg: 'You are already standing.' };
    var cost = hospitalCost();
    if (state.gold < cost) return { ok: false, msg: 'They want $' + cost + '.' };
    state.gold -= cost;
    state.hp = state.maxHp;
    advanceHours(1);
    changed('heal');
    return { ok: true, msg: 'Patched up for $' + cost + '.', cost: cost };
  }

  function bribe(opts) {
    opts = opts || {};
    var stars = Math.ceil(state.heat);
    if (stars <= 0) return { ok: false, msg: 'You are clean enough.' };
    var cost = 80 * stars;
    if (W.weekday(state.day).name.indexOf('Tuesday') === 0) cost = Math.round(cost * 0.5);
    if (has('silvertongue')) cost = Math.round(cost * 0.75);
    if (attr('cha') > 5) cost = Math.max(1, Math.round(cost * (1 - Math.min(0.2, (attr('cha') - 5) * 0.02))));
    if (state.gold < cost) return { ok: false, msg: 'Hale wants $' + cost + '.' };
    state.gold -= cost;
    var drop = opts.clean ? 1.5 : (opts.sloppy ? 0.45 : 1);
    state.heat = Math.max(0, state.heat - drop);
    clampHeat();
    var shakeXp = grantXp(takeMiniXp('shake', opts.clean ? 2 : (opts.sloppy ? 0 : 1)));
    advanceHours(1);
    changed('bribe');
    var how = opts.clean ? 'Hale barely looks up. ' : (opts.sloppy ? 'He keeps most of the heat. ' : '');
    return { ok: true, msg: how + 'Cash changes hands. Cost $' + cost + '.' + xpWords(shakeXp), cost: cost, xp: shakeXp };
  }

  function deposit(n) {
    n = Math.max(0, Math.floor(n));
    if (n > state.gold) n = state.gold;
    if (!n) return { ok: false, msg: 'Nothing to deposit.' };
    state.gold -= n;
    state.bank += n;
    changed('bank');
    return { ok: true, msg: 'Deposited $' + n + '.' };
  }

  function withdraw(n) {
    n = Math.max(0, Math.floor(n));
    if (n > state.bank) n = state.bank;
    if (!n) return { ok: false, msg: 'Nothing in the vault.' };
    state.bank -= n;
    state.gold += n;
    changed('bank');
    return { ok: true, msg: 'Withdrew $' + n + '.' };
  }

  /* The Royale takes any whole stake from 5 up to the cash in hand.
     The bet box steps by 5. A typed amount still stands when it is at least 5.
     A doubled blackjack hand is that stake twice, still limited by the pocket. */
  function floorStake(bet) {
    bet = Math.floor(Number(bet) || 0);
    if (bet < 5) return 0;
    return bet;
  }

  function gambleSlots(bet, matches) {
    bet = floorStake(bet);
    if (!bet) return { ok: false, win: 0, msg: 'The floor takes 5 up to the cash in hand.' };
    if (progress().level < 4) return { ok: false, win: 0, msg: 'The floor wants level 4.' };
    if (state.gold < bet) return { ok: false, win: 0, msg: 'You are short.' };
    matches = matches | 0;
    var house = !!(state.businesses && state.businesses.casino);
    var mult = 0;
    if (matches >= 3) mult = house ? 5.5 : 5;
    else if (matches === 2) mult = house ? 1.1 : 1;
    if (mult > 1 && has('luckystreak')) mult *= 1.1;
    var win = Math.round(bet * mult);
    state.gold -= bet;
    state.gold += win;
    ensureDaily();
    state.log.spins = (state.log.spins || 0) + 1;
    state.stats.spins = (state.stats.spins || 0) + 1;
    var spinXp = 0;
    if (matches >= 3) {
      spinXp = grantXp(takeMiniXp('spin', 2));
      addCred(3);
      state.heat = Math.max(0, Math.min(5, (state.heat || 0) + 0.2));
    } else if (matches === 2) {
      spinXp = grantXp(takeMiniXp('spin', 1));
    }
    var msg = 'The house keeps $' + bet + '.';
    if (matches >= 3) msg = (house ? 'Your floor pays $' : 'Three across. The reels pay $') + win + '.' + xpWords(spinXp);
    else if (matches === 2) msg = 'Two match. You get $' + win + ' back.' + xpWords(spinXp);
    state.ticker = 'The Royale. ' + msg;
    advanceHours(1);
    changed('spin');
    return { ok: true, win: win, msg: msg };
  }

  function spinSlots(bet) {
    bet = floorStake(bet);
    if (!bet) return { ok: false, win: 0, reels: [], msg: 'The floor takes 5 up to the cash in hand.' };
    if (progress().level < 4) return { ok: false, win: 0, reels: [], msg: 'The floor wants level 4.' };
    if (state.gold < bet) return { ok: false, win: 0, reels: [], msg: 'You are short.' };
    var table = W.SLOTS;
    var total = 0;
    table.forEach(function (s) { total += s.w; });
    function pullFace() {
      var r = Math.random() * total;
      var i;
      for (i = 0; i < table.length; i++) {
        r -= table[i].w;
        if (r <= 0) return table[i];
      }
      return table[0];
    }
    var rolled = [pullFace(), pullFace(), pullFace()];
    var mult = 0;
    var label = 'No match.';
    if (rolled[0].face === rolled[1].face && rolled[1].face === rolled[2].face) {
      mult = rolled[0].three;
      label = 'Three ' + rolled[0].name + '.';
    } else {
      var cherries = 0;
      var cherry = null;
      rolled.forEach(function (s) {
        if (s.face === 'CH') { cherries += 1; cherry = s; }
      });
      if (cherries === 2) { mult = cherry.pair || 2; label = 'Two cherries.'; }
      else if (cherries === 1) { mult = cherry.one || 1; label = 'One cherry.'; }
    }
    var house = !!(state.businesses && state.businesses.casino);
    if (mult > 0 && house) mult *= 1.1;
    if (mult > 0 && has('luckystreak')) mult *= 1.1;
    var win = Math.round(bet * mult);
    state.gold -= bet;
    state.gold += win;
    ensureDaily();
    state.log.spins = (state.log.spins || 0) + 1;
    state.stats.spins = (state.stats.spins || 0) + 1;
    var reelTier = mult >= 50 ? 3 : (mult >= 15 ? 2 : ((mult >= 2) ? 1 : 0));
    var reelXp = reelTier ? grantXp(takeMiniXp('spin', reelTier)) : 0;
    if (mult >= 15) {
      addCred(4);
      state.heat = Math.max(0, Math.min(5, (state.heat || 0) + 0.25));
    } else if (mult >= 5) {
      addCred(2);
      state.heat = Math.max(0, Math.min(5, (state.heat || 0) + 0.15));
    }
    var msg = label + (win > bet ? (' The reels pay $' + win + '.') : (win > 0 ? (' You get $' + win + '.') : (' The house keeps $' + bet + '.'))) + xpWords(reelXp);
    state.ticker = 'The Royale. ' + msg;
    advanceHours(1);
    changed('spin');
    return { ok: true, win: win, reels: rolled.map(function (s) { return s.face; }), mult: mult, msg: msg };
  }

  function settleVideoPoker(bet, mult, name) {
    bet = floorStake(bet);
    var allowed = [0, 1, 2, 3, 4, 6, 9, 25, 50, 250];
    if (allowed.indexOf(mult) < 0) mult = 0;
    if (!bet) return { ok: false, win: 0, msg: 'The floor takes 5 up to the cash in hand.' };
    if (progress().level < 4) return { ok: false, win: 0, msg: 'The floor wants level 4.' };
    if (state.gold < bet) return { ok: false, win: 0, msg: 'You are short.' };
    var pay = mult;
    var house = !!(state.businesses && state.businesses.casino);
    if (pay > 1 && house) pay *= 1.1;
    if (pay > 1 && has('luckystreak')) pay *= 1.1;
    var win = Math.round(bet * pay);
    state.gold -= bet;
    state.gold += win;
    ensureDaily();
    state.log.spins = (state.log.spins || 0) + 1;
    state.stats.spins = (state.stats.spins || 0) + 1;
    var pokerXp = 0;
    if (mult >= 25) pokerXp = grantXp(takeMiniXp('cards', 3));
    else if (mult >= 9) pokerXp = grantXp(takeMiniXp('cards', 2));
    else if (mult > 1) pokerXp = grantXp(takeMiniXp('cards', 1));
    advanceHours(1);
    var msg = mult > 1 ? ((name || 'A hand') + '. The table pays $' + win + '.' + xpWords(pokerXp))
      : mult === 1 ? ('Jacks or better. Your $' + bet + ' comes back.')
      : ('No win. The house keeps $' + bet + '.');
    state.ticker = 'The Royale. ' + msg;
    changed('cards');
    return { ok: true, win: win, msg: msg };
  }

  function stripCar(hit, clean) {
    if (progress().level < 5) return { ok: false, gold: 0, msg: 'Rico wants level 5.' };
    ensureDaily();
    clean = Math.max(0, Math.floor(Number(clean) || 0));
    var chopXp = grantXp(takeMiniXp('chop', hit ? clean : Math.min(clean, 2), hit ? null : { scale: 0.5 }));
    var gold = 0;
    if (hit) {
      gold = 100 + Math.floor(Math.random() * 121);
      state.gold += gold;
      state.log.chops = (state.log.chops || 0) + 1;
      state.stats.chops = (state.stats.chops || 0) + 1;
      addCred(4);
      state.heat = Math.max(0, Math.min(5, (state.heat || 0) + 0.35));
      state.ticker = 'Chop shop. +$' + gold + '.' + xpWords(chopXp);
    } else {
      state.heat = Math.max(0, Math.min(5, (state.heat || 0) + 0.12));
      state.ticker = 'The torch slipped at the chop shop.' + xpWords(chopXp);
    }
    advanceHours(2);
    changed('chop');
    return { ok: true, gold: gold, xp: chopXp, msg: hit ? ('Parts move. +$' + gold + '.' + xpWords(chopXp)) : ('The torch slipped. Nothing worth fencing.' + xpWords(chopXp)) };
  }

  function ensureGarage() {
    var dirty = false;
    if (!state.garage || !Array.isArray(state.garage.owned)) {
      state.garage = { owned: [], equipped: '', fuel: {}, mods: {} };
      dirty = true;
    }
    if (!state.garage.fuel || typeof state.garage.fuel !== 'object') {
      state.garage.fuel = {};
      dirty = true;
    }
    if (!state.garage.mods || typeof state.garage.mods !== 'object') {
      state.garage.mods = {};
      dirty = true;
    }
    if (typeof state.garage.driving !== 'boolean') {
      state.garage.driving = false;
      dirty = true;
    }
    if (typeof state.garage.x !== 'number') {
      state.garage.x = 0;
      dirty = true;
    }
    var owned = [];
    state.garage.owned.forEach(function (id) {
      if (W.CARS[id] && owned.indexOf(id) < 0) owned.push(id);
      else dirty = true;
    });
    state.garage.owned = owned;
    if (owned.indexOf(state.garage.equipped) < 0) {
      if (state.garage.equipped) dirty = true;
      state.garage.equipped = '';
    }
    owned.forEach(function (id) {
      if (typeof state.garage.fuel[id] !== 'number') {
        state.garage.fuel[id] = 100;
        dirty = true;
      }
      var clean = scrubMods(state.garage.mods[id]);
      if (modsDiffer(state.garage.mods[id] || freshMods(), clean)) dirty = true;
      state.garage.mods[id] = clean;
    });
    return dirty;
  }

  var CAR_KIT = {
    engine: { cost: [0, 700, 1900, 4600], level: [0, 1, 4, 8] },
    tires: { cost: [0, 450, 1200, 2800], level: [0, 1, 3, 6] }
  };
  var MOD_KEYS = ['engine', 'tires', 'paint', 'rims', 'kit', 'spoiler', 'tint', 'neon', 'hood'];

  function freshMods() {
    return { engine: 0, tires: 0, paint: '', rims: '', kit: '', spoiler: '', tint: '', neon: '', hood: '' };
  }

  function customOk(part, id) {
    var list = W.CUSTOMS && W.CUSTOMS[part];
    if (!list) return '';
    id = id || '';
    var i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return id;
    return '';
  }

  function scrubMods(m) {
    var out = freshMods();
    if (!m || typeof m !== 'object') return out;
    var engine = Math.floor(Number(m.engine));
    var tires = Math.floor(Number(m.tires));
    if (!isFinite(engine) || engine < 0) engine = 0;
    if (engine > 3) engine = 3;
    if (!isFinite(tires) || tires < 0) tires = 0;
    if (tires > 3) tires = 3;
    out.engine = engine;
    out.tires = tires;
    out.paint = (typeof m.paint === 'string' && /^#[0-9a-fA-F]{6}$/.test(m.paint)) ? m.paint : '';
    out.rims = customOk('rims', m.rims);
    out.kit = customOk('kit', m.kit);
    out.spoiler = customOk('spoiler', m.spoiler);
    out.tint = customOk('tint', m.tint);
    out.neon = customOk('neon', m.neon);
    out.hood = customOk('hood', m.hood);
    return out;
  }

  function mergeMods(cur, inc) {
    var a = scrubMods(cur);
    var b = scrubMods(inc);
    return {
      engine: Math.max(a.engine, b.engine),
      tires: Math.max(a.tires, b.tires),
      paint: a.paint || b.paint,
      rims: a.rims || b.rims,
      kit: a.kit || b.kit,
      spoiler: a.spoiler || b.spoiler,
      tint: a.tint || b.tint,
      neon: a.neon || b.neon,
      hood: a.hood || b.hood
    };
  }

  function modsDiffer(a, b) {
    var i;
    for (i = 0; i < MOD_KEYS.length; i++) {
      var key = MOD_KEYS[i];
      var av = a && a[key] !== undefined && a[key] !== null ? a[key] : (key === 'engine' || key === 'tires' ? 0 : '');
      var bv = b && b[key] !== undefined && b[key] !== null ? b[key] : (key === 'engine' || key === 'tires' ? 0 : '');
      if (av !== bv) return true;
    }
    return false;
  }

  function carSheet(id) {
    ensureGarage();
    var c = W.CARS[id];
    if (!c) return null;
    var owned = state.garage.owned.indexOf(id) >= 0;
    var mods = scrubMods(state.garage.mods[id]);
    var fuel = owned ? state.garage.fuel[id] : 100;
    if (typeof fuel !== 'number') fuel = 100;
    var look = W.carLook(mods);
    var speed = W.carPace(id, mods, owned ? fuel : 100);
    return {
      id: id,
      name: c.name,
      price: c.price,
      level: c.level,
      speed: speed,
      fuel: Math.round(fuel),
      engine: look.engine,
      tires: look.tires,
      paint: look.paint || '',
      rims: look.rims || '',
      kit: look.kit || '',
      spoiler: look.spoiler || '',
      tint: look.tint || '',
      neon: look.neon || '',
      hood: look.hood || '',
      grip: look.grip || 0,
      owned: owned,
      nextEngine: look.engine >= 3 ? 0 : CAR_KIT.engine.cost[look.engine + 1],
      nextTires: look.tires >= 3 ? 0 : CAR_KIT.tires.cost[look.tires + 1],
      engineNeed: CAR_KIT.engine.level[Math.min(3, look.engine + 1)],
      tiresNeed: CAR_KIT.tires.level[Math.min(3, look.tires + 1)]
    };
  }

  function ride() {
    if (!state || !state.garage) return null;
    ensureGarage();
    var id = state.garage.equipped;
    if (!id || state.garage.owned.indexOf(id) < 0) return null;
    return carSheet(id);
  }

  function burnFuel(amount, silent) {
    ensureGarage();
    var id = state.garage.equipped;
    if (!id) return 0;
    var before = state.garage.fuel[id];
    if (typeof before !== 'number') before = 100;
    var next = Math.max(0, before - (amount || 0));
    if (next === before) return next;
    state.garage.fuel[id] = next;
    if (before > 0 && next <= 0 && W.CARS[id]) {
      state.ticker = 'The tank is empty. The ' + W.CARS[id].name + ' stops until you pour a can.';
    }
    if (!silent && Math.floor(before) !== Math.floor(next)) changed('car');
    return next;
  }

  function fillTank(id) {
    ensureGarage();
    if (state.garage.owned.indexOf(id) < 0) return { ok: false, msg: 'That car is not yours.' };
    var have = state.garage.fuel[id];
    if (typeof have !== 'number') have = 0;
    var need = Math.max(0, Math.ceil(100 - have));
    if (!need) return { ok: false, msg: 'The tank is already full.' };
    var cost = need * 2;
    if (state.gold < cost) return { ok: false, msg: 'Gas is $' + cost + '.' };
    state.gold -= cost;
    state.garage.fuel[id] = 100;
    state.ticker = 'Tank full on the ' + W.CARS[id].name + '.';
    changed('car');
    return { ok: true, msg: 'Filled the tank for $' + cost + '.' };
  }

  function boardCar() {
    ensureGarage();
    var id = state.garage.equipped;
    if (!id || state.garage.owned.indexOf(id) < 0 || !W.CARS[id]) {
      return { ok: false, msg: 'No equipped car to enter.' };
    }
    if (state.garage.driving) return { ok: false, msg: 'You are already in the seat.' };
    state.garage.driving = true;
    state.ticker = 'You get in the ' + W.CARS[id].name + '.';
    changed('car');
    return { ok: true, msg: 'In the ' + W.CARS[id].name + '.' };
  }

  function leaveCar(x) {
    ensureGarage();
    if (!state.garage.driving) return { ok: false, msg: 'You are on foot.' };
    state.garage.driving = false;
    if (typeof x === 'number') state.garage.x = x;
    var id = state.garage.equipped;
    var name = (id && W.CARS[id]) ? W.CARS[id].name : 'car';
    state.ticker = 'You step out. The ' + name + ' stays.';
    changed('car');
    return { ok: true, msg: 'Out of the ' + name + '.' };
  }

  function noteCar(x) {
    if (!state || typeof x !== 'number') return;
    ensureGarage();
    state.garage.x = x;
  }

  function pourGas(id) {
    ensureGarage();
    id = id || state.garage.equipped;
    if (!id || state.garage.owned.indexOf(id) < 0 || !W.CARS[id]) {
      return { ok: false, msg: 'No car to fill.' };
    }
    var have = state.garage.fuel[id];
    if (typeof have !== 'number') have = 0;
    if (have >= 100) return { ok: false, msg: 'The tank is already full.' };
    var cans = (state.consumables && state.consumables.gascan) || 0;
    if (cans < 1) return { ok: false, msg: 'No gas can.' };
    var add = (W.CONSUMABLES.gascan && W.CONSUMABLES.gascan.fuel) || 45;
    state.consumables.gascan = cans - 1;
    state.garage.fuel[id] = Math.min(100, Math.round(have + add));
    state.ticker = 'Poured a can into the ' + W.CARS[id].name + '. ' + state.garage.fuel[id] + '% gas.';
    changed('car');
    return { ok: true, msg: 'The ' + W.CARS[id].name + ' takes the can. ' + state.garage.fuel[id] + '% gas.', fuel: state.garage.fuel[id] };
  }

  function upgradeCar(id, part) {
    ensureGarage();
    var kit = CAR_KIT[part];
    if (!kit) return { ok: false, msg: 'Dee does not fit that.' };
    if (state.garage.owned.indexOf(id) < 0) return { ok: false, msg: 'Buy the car first.' };
    var mods = state.garage.mods[id];
    var cur = mods[part] || 0;
    if (cur >= 3) return { ok: false, msg: 'That is as far as the bay goes.' };
    var next = cur + 1;
    if (progress().level < kit.level[next]) return { ok: false, msg: 'Dee wants level ' + kit.level[next] + ' for that.' };
    var cost = kit.cost[next];
    if (state.gold < cost) return { ok: false, msg: 'That kit is $' + cost + '.' };
    state.gold -= cost;
    mods[part] = next;
    state.ticker = W.CARS[id].name + ' ' + part + ' ' + next + '.';
    changed('car');
    return { ok: true, msg: 'Fitted ' + part + ' ' + next + ' for $' + cost + '.' };
  }

  function respray(id, hex) {
    ensureGarage();
    if (state.garage.owned.indexOf(id) < 0) return { ok: false, msg: 'Buy the car first.' };
    var mods = state.garage.mods[id];
    hex = hex || '';
    if ((mods.paint || '') === hex) return { ok: false, msg: 'It already wears that.' };
    var cost = hex ? 180 : 40;
    if (state.gold < cost) return { ok: false, msg: 'Paint is $' + cost + '.' };
    state.gold -= cost;
    mods.paint = hex;
    changed('car');
    return { ok: true, msg: hex ? ('Fresh paint. $' + cost + '.') : 'Back to stock paint.' };
  }

  function fitCustom(id, part, choice) {
    ensureGarage();
    if (!W.CUSTOMS || !W.CUSTOMS[part]) return { ok: false, msg: 'Nico does not fit that.' };
    if (state.garage.owned.indexOf(id) < 0) return { ok: false, msg: 'Buy the car first. Lot 9 has the keys.' };
    var list = W.CUSTOMS[part];
    choice = choice || '';
    var row = null;
    var i;
    for (i = 0; i < list.length; i++) if (list[i].id === choice) row = list[i];
    if (!row) return { ok: false, msg: 'That part is not on the wall.' };
    var mods = scrubMods(state.garage.mods[id]);
    if ((mods[part] || '') === choice) return { ok: false, msg: 'It already wears that.' };
    var cost = choice ? row.price : 50;
    if (state.gold < cost) return { ok: false, msg: 'That is $' + cost + '.' };
    state.gold -= cost;
    mods[part] = choice;
    state.garage.mods[id] = mods;
    state.ticker = W.CARS[id].name + ' gets ' + row.name + '.';
    changed('car');
    return { ok: true, msg: (choice ? ('Fitted ' + row.name) : 'Back to stock') + ' for $' + cost + '.' };
  }

  /* Place pays the card. The race does not drink the tank or ask for a fill. */
  function settleRace(place, tierId) {
    var tiers = W.RACE || [];
    var tier = null;
    var i;
    for (i = 0; i < tiers.length; i++) if (tiers[i].id === tierId) tier = tiers[i];
    if (!tier) return { ok: false, msg: 'Dee does not book that line.' };
    place = Math.floor(place);
    if (place < 1) return { ok: false, msg: 'The line did not finish.' };
    if (progress().level < (tier.level || 1)) return { ok: false, msg: tier.name + ' wants level ' + tier.level + '.' };
    var car = ride();
    if (!car) return { ok: false, msg: 'Equip a car.' };
    var pay = place === 1 ? tier.purse : (place === 2 ? tier.second : (place === 3 ? tier.third : 0));
    if (place === 1 && car.speed > 1) pay = Math.round(pay * (1 + Math.min(0.2, (car.speed - 1) * 0.08)));
    if (pay) state.gold += pay;
    var winXp = tier.xp || 8;
    var flatXp = place === 1 ? winXp : (place === 2 ? Math.max(2, Math.round(winXp * 0.6)) : (place === 3 ? Math.max(1, Math.round(winXp * 0.35)) : 1));
    var raceXp = grantXp(takeMiniXp('race', 0, { flat: flatXp }));
    if (place === 1) addCred(tier.cred);
    else if (place === 2) addCred(Math.max(1, Math.round((tier.cred || 1) / 2)));
    addHeat(tier.heat || 0.05);
    advanceHours(1);
    changed('race');
    var msg = place === 1
      ? ('The ' + car.name + ' takes the ' + tier.name + '. Purse $' + pay + '.' + xpWords(raceXp))
      : (pay
        ? ('P' + place + ' on the ' + tier.name + '. You take $' + pay + '.' + xpWords(raceXp))
        : ('P' + place + ' on the ' + tier.name + '. The purse stays up the road.' + xpWords(raceXp)));
    return { ok: true, win: place === 1, pay: pay, place: place, xp: raceXp, msg: msg };
  }

  function blackjackMult(outcome, house) {
    if (outcome === 'bj') return house ? 2.7 : 2.5;
    if (outcome === 'win') return house ? 2.1 : 2;
    if (outcome === 'push') return has('cardcounter') ? (house ? 2.1 : 2) : 1;
    return 0;
  }

  function settleBlackjack(bet, outcome, extra) {
    bet = floorStake(bet);
    if (!bet) return { ok: false, msg: 'The floor takes 5 up to the cash in hand.' };
    if (progress().level < 4) return { ok: false, msg: 'The floor wants level 4.' };
    var hands = [{ bet: bet, outcome: outcome || 'lose' }];
    if (extra && extra.length) {
      var i;
      for (i = 0; i < extra.length; i++) {
        var hb = floorStake(extra[i].bet || bet);
        if (!hb) continue;
        hands.push({ bet: hb, outcome: extra[i].outcome || 'lose' });
      }
    }
    var need = 0;
    hands.forEach(function (h) { need += h.bet; });
    if (state.gold < need) return { ok: false, msg: 'You are short.' };
    var house = !!(state.businesses && state.businesses.casino);
    var paid = 0;
    var cardXp = 0;
    var notes = [];
    hands.forEach(function (h) {
      var mult = blackjackMult(h.outcome, house);
      var counted = h.outcome === 'push' && has('cardcounter');
      if (mult > 1 && has('luckystreak')) mult *= 1.1;
      var win = Math.round(h.bet * mult);
      state.gold -= h.bet;
      state.gold += win;
      paid += win;
      if (h.outcome === 'bj') notes.push('Blackjack');
      else if (h.outcome === 'win') notes.push('Win');
      else if (h.outcome === 'push') notes.push(counted ? 'Push, counted' : 'Push');
      else notes.push('Lose');
      if (h.outcome === 'bj') cardXp += grantXp(takeMiniXp('cards', 2));
      else if (h.outcome === 'win') cardXp += grantXp(takeMiniXp('cards', 1));
    });
    ensureDaily();
    state.log.spins = (state.log.spins || 0) + hands.length;
    state.stats.spins = (state.stats.spins || 0) + hands.length;
    advanceHours(1);
    var msg;
    if (hands.length === 1) {
      var one = hands[0];
      var counted = one.outcome === 'push' && has('cardcounter');
      msg = one.outcome === 'lose' ? ('The house keeps $' + one.bet + '.')
        : counted ? ('Push. Card Counter turns it into $' + paid + '.')
        : one.outcome === 'push' ? 'Push. Your stake comes back.'
        : one.outcome === 'bj' ? ('Blackjack pays 3 to 2. The table pays $' + paid + '.' + xpWords(cardXp))
        : ('You win $' + paid + '.' + xpWords(cardXp));
    } else {
      msg = notes.join(' / ') + '. The table pays $' + paid + '.' + xpWords(cardXp);
    }
    state.ticker = 'The Royale. ' + msg;
    changed('cards');
    return { ok: true, win: paid, msg: msg };
  }

  function settleRoulette(bet, kind, pick) {
    bet = floorStake(bet);
    if (!bet) return { ok: false, win: 0, pocket: 0, color: 'green', msg: 'The floor takes 5 up to the cash in hand.' };
    if (progress().level < 4) return { ok: false, win: 0, pocket: 0, color: 'green', msg: 'The floor wants level 4.' };
    if (state.gold < bet) return { ok: false, win: 0, pocket: 0, color: 'green', msg: 'You are short.' };
    kind = kind === 'red' || kind === 'black' || kind === 'straight' ? kind : 'red';
    pick = Math.floor(Number(pick));
    if (!(pick >= 0 && pick <= 36)) pick = 0;
    var pocket = Math.floor(Math.random() * 37);
    var reds = W.WHEEL_RED || {};
    var color = pocket === 0 ? 'green' : (reds[pocket] ? 'red' : 'black');
    var mult = 0;
    if (kind === 'straight' && pick === pocket) mult = 36;
    else if (kind !== 'straight' && kind === color) mult = 2;
    var house = !!(state.businesses && state.businesses.casino);
    if (mult > 1 && house) mult *= 1.1;
    if (mult > 1 && has('luckystreak')) mult *= 1.1;
    var win = Math.round(bet * mult);
    state.gold -= bet;
    state.gold += win;
    ensureDaily();
    state.log.spins = (state.log.spins || 0) + 1;
    state.stats.spins = (state.stats.spins || 0) + 1;
    var wheelXp = 0;
    if (mult >= 36) {
      wheelXp = grantXp(takeMiniXp('spin', 3));
      addCred(3);
      state.heat = Math.max(0, Math.min(5, (state.heat || 0) + 0.35));
    } else if (mult >= 2) wheelXp = grantXp(takeMiniXp('spin', 1));
    advanceHours(1);
    var msg = mult >= 36
      ? ('Straight up on ' + pocket + '. The wheel pays $' + win + '.' + xpWords(wheelXp))
      : mult >= 2
        ? (color.charAt(0).toUpperCase() + color.slice(1) + ' hits. The wheel pays $' + win + '.' + xpWords(wheelXp))
        : ('The ball lands on ' + pocket + ' ' + color + '. The house keeps $' + bet + '.');
    state.ticker = 'The Royale. ' + msg;
    changed('spin');
    return { ok: true, win: win, pocket: pocket, color: color, msg: msg };
  }

  function rackPool(key, bet) {
    var opp = W.POOL[key];
    if (!opp) return { ok: false, msg: 'Nobody by that name.' };
    bet = Math.floor(bet);
    if (opp.stakes.indexOf(bet) < 0) return { ok: false, msg: 'That stake is not on the card.' };
    if (progress().level < (opp.level || 1)) return { ok: false, msg: opp.name + ' plays at level ' + opp.level + '.' };
    if (state.poolRack && state.poolRack.bet) return { ok: false, msg: 'A rack is already running.' };
    if (state.gold < bet) return { ok: false, msg: 'You are short $' + (bet - state.gold) + '.' };
    state.gold -= bet;
    state.poolRack = { key: key, bet: bet, odds: opp.odds, name: opp.name };
    changed('pool');
    return { ok: true, name: opp.name, skill: opp.skill, odds: opp.odds, bet: bet, desc: opp.desc };
  }

  function settlePool(win) {
    var rack = state.poolRack;
    if (!rack) return { ok: false, win: false, msg: 'Nothing on the table.' };
    state.poolRack = null;
    var payout = win ? Math.round(rack.bet * rack.odds) : 0;
    var opp = W.POOL[rack.key] || {};
    var cardXp = opp.xp || 6;
    var job = finishJob('pool', payout, 0, { flat: win ? cardXp : Math.max(1, Math.round(cardXp * 0.25)) });
    if (!job.ok) {
      state.gold += rack.bet;
      return job;
    }
    advanceHours(1);
    var msg = win
      ? ('Rack won, against ' + rack.name + '. The table pays $' + payout + '.' + xpWords(job.xp))
      : ('Rack lost to ' + rack.name + '. You are out $' + rack.bet + '.' + xpWords(job.xp));
    state.ticker = msg;
    changed('pool');
    return { ok: true, win: !!win, payout: payout, msg: msg };
  }

  function dropPool() {
    var rack = state.poolRack;
    if (!rack) return { ok: false, msg: '' };
    state.poolRack = null;
    var msg = 'You bail on ' + rack.name + '. Down $' + rack.bet + '.';
    state.ticker = msg;
    changed('pool');
    return { ok: true, msg: msg };
  }

  function stakeDice(bet) {
    bet = Math.floor(bet);
    if (bet !== 25 && bet !== 50 && bet !== 100) return { ok: false, msg: 'The felt takes 25, 50, or 100.' };
    if (progress().level < 2) return { ok: false, msg: 'Dutch wants level 2.' };
    if (state.diceStake) return { ok: false, msg: 'A stake is already on the felt.' };
    if (state.gold < bet) return { ok: false, msg: 'You are short.' };
    state.gold -= bet;
    state.diceStake = bet;
    changed('dice');
    return { ok: true, bet: bet };
  }

  function settleDice(outcome) {
    var bet = state.diceStake || 0;
    if (!bet) return { ok: false, win: 0, msg: 'Nothing on the felt.' };
    state.diceStake = 0;
    var win = 0;
    if (outcome === 'win') win = bet * 2;
    else if (outcome === 'push') win = bet;
    if (win) state.gold += win;
    var diceXp = outcome === 'win' ? grantXp(takeMiniXp('dice', bet >= 100 ? 2 : 1)) : 0;
    advanceHours(1);
    var msg = outcome === 'win' ? ('The felt pays $' + win + '.' + xpWords(diceXp))
      : outcome === 'push' ? 'Push. Your stake comes back.'
      : ('Dutch keeps the $' + bet + '.');
    state.ticker = 'Rusty Nail. ' + msg;
    changed('dice');
    return { ok: true, win: win, msg: msg };
  }

  function refundDice() {
    var bet = state.diceStake || 0;
    if (!bet) return { ok: false, msg: '' };
    state.diceStake = 0;
    state.gold += bet;
    changed('dice');
    return { ok: true, msg: 'Dutch slides $' + bet + ' back.' };
  }

  function buyCar(id) {
    var c = W.CARS[id];
    if (!c) return { ok: false, msg: 'Dee does not stock that.' };
    ensureGarage();
    if (state.garage.owned.indexOf(id) >= 0) return equipCar(id);
    if (progress().level < c.level) return { ok: false, msg: 'Dee wants level ' + c.level + '.' };
    var cost = priceOf(c.price, 'cars');
    if (state.gold < cost) return { ok: false, msg: 'Not enough cash. You need $' + (cost - state.gold) + ' more.' };
    state.gold -= cost;
    state.stats.spent += cost;
    state.garage.owned.push(id);
    state.garage.equipped = id;
    state.garage.driving = false;
    state.garage.x = 0;
    ensureDaily();
    state.log.bought = (state.log.bought || 0) + 1;
    grantXp(1);
    state.ticker = 'Keys to the ' + c.name + '.';
    changed('car');
    return { ok: true, msg: 'The ' + c.name + ' is yours. It is parked outside.' };
  }

  function equipCar(id) {
    ensureGarage();
    if (!id) {
      state.garage.equipped = '';
      state.garage.driving = false;
      state.garage.x = 0;
      state.ticker = 'You pocket the keys and walk.';
      changed('car');
      return { ok: true, msg: 'Keys pocketed. You are on foot.' };
    }
    if (state.garage.owned.indexOf(id) < 0) return { ok: false, msg: 'You do not own that car.' };
    var c = W.CARS[id];
    state.garage.equipped = id;
    state.garage.driving = false;
    state.garage.x = 0;
    state.ticker = 'The ' + c.name + ' is equipped. Get in beside it.';
    changed('car');
    return { ok: true, msg: 'The ' + c.name + ' is equipped. Get in beside it.' };
  }

  function sellCar(id) {
    ensureGarage();
    if (state.garage.owned.indexOf(id) < 0) return { ok: false, msg: 'That car is not on your lot.' };
    var c = W.CARS[id];
    var price = Math.max(1, Math.floor(c.price * 0.45));
    state.garage.owned = state.garage.owned.filter(function (k) { return k !== id; });
    delete state.garage.fuel[id];
    delete state.garage.mods[id];
    if (state.garage.equipped === id) {
      state.garage.equipped = state.garage.owned[0] || '';
      state.garage.driving = false;
      state.garage.x = 0;
    }
    state.gold += price;
    var msg = 'Sold the ' + c.name + ' for $' + price + '.';
    if (state.garage.equipped && W.CARS[state.garage.equipped]) {
      msg += ' You stay in the ' + W.CARS[state.garage.equipped].name + '.';
    } else {
      msg += ' You are on foot.';
    }
    state.ticker = msg;
    changed('car');
    return { ok: true, msg: msg };
  }

  function smuggleCrate(hit, clean) {
    if (progress().level < 8) return { ok: false, gold: 0, msg: 'Nix wants level 8.' };
    ensureDaily();
    clean = Math.max(0, Math.floor(Number(clean) || 0));
    var runXp = grantXp(takeMiniXp('smuggle', hit ? clean : Math.min(clean, 2), hit ? null : { scale: 0.5 }));
    var gold = 0;
    if (hit) {
      gold = 160 + Math.floor(Math.random() * 161);
      state.gold += gold;
      state.log.smuggles = (state.log.smuggles || 0) + 1;
      state.stats.smuggles = (state.stats.smuggles || 0) + 1;
      addCred(6);
      state.heat = Math.max(0, Math.min(5, (state.heat || 0) + 0.5));
      state.ticker = 'Crate moved. +$' + gold + '.' + xpWords(runXp);
    } else {
      state.heat = Math.max(0, Math.min(5, (state.heat || 0) + 0.2));
      state.ticker = 'The crate slipped. Nix is not amused.' + xpWords(runXp);
    }
    advanceHours(1);
    changed('smuggle');
    return { ok: true, gold: gold, xp: runXp, msg: hit ? ('The crate is gone. +$' + gold + '.' + xpWords(runXp)) : ('You missed the band. The crate stays.' + xpWords(runXp)) };
  }

  function donateCost() {
    if ((state.heat || 0) <= 0) return 0;
    var cost = 500;
    if (W.weekday(state.day).name.indexOf('Tuesday') === 0) cost = 250;
    return cost;
  }

  function donate() {
    var cost = donateCost();
    if (!cost) return { ok: false, msg: 'The city already likes you.' };
    if (state.gold < cost) return { ok: false, msg: 'The clerk wants $' + cost + '.' };
    state.gold -= cost;
    state.heat = Math.max(0, state.heat - 1.5);
    clampHeat();
    advanceHours(1);
    state.ticker = 'A donation at City Hall. Heat eases.';
    changed('donate');
    return { ok: true, msg: 'A donation. Heat eases. Cost $' + cost + '.', cost: cost };
  }

  function hud() {
    var p = progress();
    var car = ride();
    var plate = armorOf(state);
    return {
      gold: state.gold,
      bank: state.bank,
      hp: state.hp,
      maxHp: state.maxHp,
      armor: plate.points,
      armorMax: plate.max,
      armorName: plate.name,
      heat: state.heat,
      stars: Math.min(5, Math.ceil(state.heat)),
      level: p.level,
      into: p.into,
      need: p.need,
      riding: !!car,
      gas: car ? car.fuel : 0,
      carName: car ? car.name : '',
      cred: state.streetCred,
      rep: W.repName(state.streetCred),
      day: state.day,
      hour: state.hour,
      minute: state.minute || 0,
      clock: W.formatHour(state.hour, state.minute || 0),
      weekday: W.weekday(state.day),
      economy: economyNow(),
      ticker: state.ticker,
      attributePoints: state.attributePoints || 0,
      abilityPoints: state.abilityPoints || 0,
      perkPending: state.perkPending || 0
    };
  }

  G.State = {
    load: load,
    pullEditedSave: pullEditedSave,
    save: save,
    reset: reset,
    get: function () { return state; },
    on: on,
    owns: owns,
    addGold: addGold,
    buy: buy,
    sell: sell,
    sellAt: sellAt,
    sellPrice: sellPrice,
    progress: progress,
    cooldownLeft: cooldownLeft,
    finishJob: finishJob,
    questView: questView,
    questReady: questReady,
    claimQuest: claimQuest,
    equip: equip,
    unequip: unequip,
    toggle: toggle,
    setLook: setLook,
    wearPremade: wearPremade,
    canClaimDaily: canClaimDaily,
    claimDaily: claimDaily,
    ownedCut: ownedCut,
    setTicker: setTicker,
    addHeat: addHeat,
    syncHp: syncHp,
    heal: heal,
    addCred: addCred,
    advanceHours: advanceHours,
    tickTime: tickTime,
    clockNow: clockNow,
    isRaining: isRaining,
    canDoToday: canDoToday,
    sleep: sleep,
    hustle: hustle,
    scout: scout,
    has: has,
    priceOf: priceOf,
    shelfPrice: shelfPrice,
    economyNow: economyNow,
    cagePurse: cagePurse,
    hospitalCost: hospitalCost,
    consumableHeal: consumableHeal,
    buyWeapon: buyWeapon,
    buyArmor: buyArmor,
    buyCompanionArmor: buyCompanionArmor,
    buyCompanionClothes: buyCompanionClothes,
    buyCompanionWeapon: buyCompanionWeapon,
    buyCompanionGunMod: buyCompanionGunMod,
    buyCompanionConsumable: buyCompanionConsumable,
    useCompanionConsumable: useCompanionConsumable,
    crewGunSheet: crewGunSheet,
    armorOf: armorOf,
    syncArmor: syncArmor,
    readyWeapon: readyWeapon,
    buyGunMod: buyGunMod,
    gunModSheet: gunModSheet,
    buyAmmo: buyAmmo,
    spendAmmo: spendAmmo,
    ammoCount: ammoCount,
    unlockCheats: unlockCheats,
    cheatsOn: function () { return !!(state && state.cheats); },
    cheat: cheat,
    buyConsumable: buyConsumable,
    nextConsumable: nextConsumable,
    useConsumable: useConsumable,
    healCompanion: healCompanion,
    buyThrowable: buyThrowable,
    buyCompanionThrowable: buyCompanionThrowable,
    companionPockets: companionPockets,
    spendCompanionPocket: spendCompanionPocket,
    useThrowable: useThrowable,
    spendAttr: spendAttr,
    learnAbility: learnAbility,
    learnPerk: learnPerk,
    takeLifestyle: takeLifestyle,
    markUndying: markUndying,
    productPrice: productPrice,
    drugLedger: drugLedgerView,
    tradeProduct: tradeProduct,
    tradeBasket: tradeBasket,
    unitBuy: unitBuy,
    cutProduct: cutProduct,
    stashMove: stashMove,
    upgradeStash: upgradeStash,
    nextHouse: nextHouse,
    buyStep: buyStep,
    useProduct: useProduct,
    carryUsed: carryUsed,
    carryCap: carryCap,
    stashUsed: stashUsed,
    stashCap: stashCap,
    currentStory: currentStory,
    completeStory: completeStory,
    storyLock: storyLock,
    armShit: armShit,
    dialogueView: dialogueView,
    setStoryFlag: setStoryFlag,
    noteDialogue: noteDialogue,
    territoryView: territoryView,
    claimTerritory: claimTerritory,
    turfIncome: turfIncome,
    businessView: businessView,
    buyBusiness: buyBusiness,
    dawnTake: dawnTake,
    resolveRobbery: resolveRobbery,
    crewView: crewView,
    recruitCrew: recruitCrew,
    assignCrew: assignCrew,
    companionSheet: companionSheet,
    companionOf: companionOf,
    companionToggle: companionToggle,
    companionGive: companionGive,
    companionTake: companionTake,
    companionReady: companionReady,
    companionHandGun: companionHandGun,
    companionTakeGun: companionTakeGun,
    setEscort: setEscort,
    escortUnit: escortUnit,
    syncEscort: syncEscort,
    pullCompanionFight: pullCompanionFight,
    rewardFight: rewardFight,
    downed: downed,
    hospitalHeal: hospitalHeal,
    bribe: bribe,
    deposit: deposit,
    withdraw: withdraw,
    gambleSlots: gambleSlots,
    spinSlots: spinSlots,
    settleVideoPoker: settleVideoPoker,
    stripCar: stripCar,
    ride: ride,
    carSheet: carSheet,
    burnFuel: burnFuel,
    fillTank: fillTank,
    boardCar: boardCar,
    leaveCar: leaveCar,
    noteCar: noteCar,
    pourGas: pourGas,
    upgradeCar: upgradeCar,
    respray: respray,
    fitCustom: fitCustom,
    settleRace: settleRace,
    settleBlackjack: settleBlackjack,
    settleRoulette: settleRoulette,
    rackPool: rackPool,
    settlePool: settlePool,
    dropPool: dropPool,
    stakeDice: stakeDice,
    settleDice: settleDice,
    refundDice: refundDice,
    buyCar: buyCar,
    equipCar: equipCar,
    sellCar: sellCar,
    smuggleCrate: smuggleCrate,
    donate: donate,
    donateCost: donateCost,
    hud: hud,
    peek: peek,
    withPlayer: withPlayer,
    hudOf: hudOf
  };

  function peek() {
    return state;
  }

  function withPlayer(i, fn) {
    return fn();
  }

  function hudOf(i) {
    var body = peek(i);
    if (!body) return null;
    var p = progressOf(body.xp || 0);
    var stars = Math.min(5, Math.ceil(body.heat || 0));
    var garage = body.garage || {};
    var carId = garage.equipped || '';
    var owned = garage.owned || [];
    var car = carId && owned.indexOf(carId) >= 0 && W.CARS ? W.CARS[carId] : null;
    var fuel = 0;
    if (car && garage.fuel && typeof garage.fuel[carId] === 'number') fuel = garage.fuel[carId];
    else if (car) fuel = 100;
    var plate = armorOf(body);
    return {
      name: (body.look && body.look.name) || ('P' + ((i ? 1 : 0) + 1)),
      gold: typeof body.gold === 'number' ? body.gold : 0,
      bank: typeof body.bank === 'number' ? body.bank : 0,
      hp: body.hp || 0,
      maxHp: body.maxHp || 100,
      armor: plate.points,
      armorMax: plate.max,
      armorName: plate.name,
      level: p.level,
      into: p.into,
      need: p.need,
      stars: stars,
      cred: body.streetCred || 0,
      rep: W.repName(body.streetCred || 0),
      riding: !!car,
      gas: fuel,
      carName: car ? car.name : '',
      attributePoints: body.attributePoints || 0,
      abilityPoints: body.abilityPoints || 0,
      perkPending: body.perkPending || 0
    };
  }
})(window.Glaia = window.Glaia || {});
