/* Glaia - combat.js
 * Turn-based street fights from Gangsters Paradise. Rules live here, and so
 * does the alley canvas: lunges, bullets, and blood that sticks.
 */
(function (G) {
  'use strict';

  var W = G.World;
  var P = G.Pixel;
  var fight = null;
  var listeners = [];
  var bound = null;
  var VIEW = null;
  /* One alley per player. Solo uses seat 0. Together shares the lead's alley, but each fighter marks their own foe. */
  var seats = [
    { fight: null, view: null, listeners: [] },
    { fight: null, view: null, listeners: [] }
  ];
  var live = 0;

  function using(i, fn) {
    i = i ? 1 : 0;
    var prev = live;
    seats[prev].fight = fight;
    seats[prev].view = VIEW;
    seats[prev].listeners = listeners;
    live = i;
    fight = seats[i].fight;
    VIEW = seats[i].view;
    listeners = seats[i].listeners;
    try {
      return fn();
    } finally {
      seats[live].fight = fight;
      seats[live].view = VIEW;
      seats[live].listeners = listeners;
      if (prev !== live) {
        live = prev;
        fight = seats[prev].fight;
        VIEW = seats[prev].view;
        listeners = seats[prev].listeners;
      }
    }
  }

  function leadBody() {
    if (!fight || !G.State.peek) return G.State.get();
    return G.State.peek(fight.leadFocus || 0) || G.State.get();
  }

  var CW = 880;
  var CH = 320;
  var GROUND = 270;

  /* Each alley fighter is a full avatar. outfit is that person's own catalogue preset. */
  var THUG = {
    junkie:     { sex: 'male', skin: '#d4b48a', hairStyle: 'short', hairColor: '#6a5030', outfit: ['hoodie_moss', 'joggers_grey', 'sneakers_ink', 'beanie_moss', 'methpipe_snow'] },
    mugger:     { sex: 'male', skin: '#c2875c', hairStyle: 'spiky', hairColor: '#1a120c', outfit: ['hoodie_ink', 'jeans_ink', 'boots_ink', 'balaclava_ink', 'switchblade_ink'] },
    gangbanger: { sex: 'male', skin: '#e0a982', hairStyle: 'mohawk', hairColor: '#1a120c', outfit: ['tank_cherry', 'jeans_denim', 'hightops_cherry', 'bandana_ink', 'goldchain_gold', 'pistol_ink'] },
    dealer:     { sex: 'male', skin: '#f3c9a5', hairStyle: 'bun', hairColor: '#2b2230', outfit: ['pinstripe_plum', 'slacks_ink', 'loafers_ink', 'shades_ink', 'cuban_gold', 'cigar_ink', 'pistol_ink'] },
    thug:       { sex: 'male', skin: '#9a6340', hairStyle: 'short', hairColor: '#1a120c', outfit: ['bomber_ink', 'henley_ink', 'cargo_ink', 'workboots_ink', 'cap_ink'] },
    enforcer:   { sex: 'male', skin: '#6e4229', hairStyle: 'bun', hairColor: '#111111', outfit: ['biker_ink', 'tank_grey', 'cargo_khaki', 'boots_ink', 'shades_ink', 'goldchain_silver'] },
    beatcop:    { sex: 'male', skin: '#f3c9a5', hairStyle: 'short', hairColor: '#3a2a18', outfit: ['jacket_navy', 'buttonup_snow', 'chinos_navy', 'boots_ink', 'cap_ink', 'belt_navy', 'pistol_ink'] },
    sergeant:   { sex: 'male', skin: '#e0a982', hairStyle: 'short', hairColor: '#2b2230', outfit: ['jacket_navy', 'buttonup_cream', 'slacks_ink', 'oxfords_ink', 'flatcap_navy', 'belt_navy', 'pistol_ink'] },
    rival_lt:   { sex: 'male', skin: '#c2875c', hairStyle: 'spiky', hairColor: '#1a120c', outfit: ['biker_wine', 'tee_ink', 'jeans_ink', 'boots_ink', 'goldchain_gold', 'pistol_ink'] },
    kings_lt:   { sex: 'male', skin: '#e0a982', hairStyle: 'bun', hairColor: '#1a120c', outfit: ['pinstripe_ink', 'slacks_ink', 'oxfords_sun', 'fedora_plum', 'necktie_cherry', 'cuban_gold'] },
    collector:  { sex: 'male', skin: '#f3c9a5', hairStyle: 'short', hairColor: '#3a3028', outfit: ['tracksuit_navy', 'trackpants_navy', 'sneakers_snow', 'goldchain_gold', 'cigar_sun'] },
    hitman:     { sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#111111', outfit: ['coat_ink', 'henley_ink', 'slacks_ink', 'oxfords_ink', 'fedora_ink', 'gloves_ink', 'shades_ink', 'pistol_ink'] },
    rival_boss: { sex: 'male', skin: '#e0a982', hairStyle: 'bun', hairColor: '#1a120c', outfit: ['pinstripe_navy', 'slacks_ink', 'oxfords_ink', 'fedora_ink', 'necktie_ink', 'cuban_platinum', 'cigar_ink', 'pistol_ink'] },
    detective:  { sex: 'male', skin: '#f3c9a5', hairStyle: 'short', hairColor: '#3a2a18', outfit: ['trench_grey', 'buttonup_cream', 'slacks_ink', 'oxfords_khaki', 'fedora_ink', 'pistol_ink'] },
    swat:       { sex: 'male', skin: '#d4b48a', hairStyle: 'short', hairColor: '#1a120c', outfit: ['windbreaker_navy', 'cargo_ink', 'boots_ink', 'balaclava_ink', 'gloves_ink', 'belt_ink', 'rifle_ink'] },
    reyes:      { sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#1a120c', outfit: ['jacket_navy', 'buttonup_navy', 'chinos_khaki', 'boots_navy', 'cap_ocean', 'dogtags_silver', 'pistol_ink'] },
    bishop:     { sex: 'male', skin: '#6e4229', hairStyle: 'bun', hairColor: '#111111', outfit: ['biker_ink', 'tee_ink', 'jeans_ink', 'boots_ink', 'flatcap_ink', 'goldchain_gold'] },
    mateo:      { sex: 'male', skin: '#e0a982', hairStyle: 'bun', hairColor: '#1a120c', outfit: ['pinstripe_plum', 'slacks_plum', 'oxfords_ink', 'fedora_plum', 'necktie_ink', 'cuban_gold', 'cigar_ink'] },
    mrgray:     { sex: 'male', skin: '#f3c9a5', hairStyle: 'short', hairColor: '#f2efe9', outfit: ['trench_grey', 'buttonup_snow', 'slacks_ink', 'oxfords_ink', 'fedora_ink', 'necktie_ink', 'pistol_ink'] },
    viktor:     { sex: 'male', skin: '#e7d3c4', hairStyle: 'short', hairColor: '#f2efe9', outfit: ['coat_ink', 'henley_ink', 'slacks_ink', 'oxfords_ink', 'gloves_ink', 'smg_ink'] },
    doyle:      { sex: 'male', skin: '#e0a982', hairStyle: 'short', hairColor: '#3a3028', outfit: ['jacket_navy', 'buttonup_snow', 'slacks_ink', 'oxfords_ink', 'fedora_sun', 'belt_navy', 'pistol_ink'] },
    widow:      { sex: 'female', skin: '#f3c9a5', hairStyle: 'long', hairColor: '#1a0a10', outfit: ['peacoat_ink', 'pencil_plum', 'stilettos_ink', 'fascinator_ink', 'pearls_snow', 'clutch_ink'] },
    salvatore:  { sex: 'male', skin: '#c2875c', hairStyle: 'bun', hairColor: '#2a2418', outfit: ['pinstripe_ink', 'slacks_ink', 'oxfords_ink', 'fedora_ink', 'necktie_ink', 'cuban_platinum', 'signetring_ink', 'cigar_ink', 'pistol_ink'] },
    spike:      { sex: 'male', skin: '#9a6340', hairStyle: 'mohawk', hairColor: '#c9433f', outfit: ['tank_cherry', 'jeans_ink', 'boots_ink', 'bandana_cherry', 'goldchain_sice', 'switchblade_ink'] },
    wrench:     { sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#5a3a24', outfit: ['flannel_rust', 'henley_grey', 'cargo_khaki', 'workboots_rust', 'flatcap_khaki', 'belt_khaki'] },
    pell:       { sex: 'male', skin: '#fde0c8', hairStyle: 'bun', hairColor: '#2b2230', outfit: ['pinstripe_denim', 'slacks_denim', 'loafers_ink', 'fedora_ink', 'necktie_denim', 'pistol_ink'] },
    crowe:      { sex: 'male', skin: '#6e4229', hairStyle: 'spiky', hairColor: '#1a120c', outfit: ['bomber_denim', 'tee_navy', 'jeans_denim', 'hightops_ink', 'cap_ink', 'pistol_ink'] },
    silvio:     { sex: 'male', skin: '#e0a982', hairStyle: 'bun', hairColor: '#2b2230', outfit: ['pinstripe_navy', 'slacks_ink', 'oxfords_ink', 'fedora_ink', 'bowtie_ink', 'cuban_gold', 'smg_ink'] },
    ledger:     { sex: 'male', skin: '#f3c9a5', hairStyle: 'short', hairColor: '#3a3028', outfit: ['trench_plum', 'buttonup_cream', 'slacks_plum', 'oxfords_ink', 'fedora_plum', 'roundglasses_ink', 'pistol_ink'] },
    aldo:       { sex: 'male', skin: '#c2875c', hairStyle: 'bun', hairColor: '#1a120c', outfit: ['biker_ink', 'henley_ink', 'slacks_ink', 'oxfords_ink', 'fedora_ink', 'goldchain_gice', 'pistol_ink'] },
    chair:      { sex: 'male', skin: '#6e4229', hairStyle: 'short', hairColor: '#2b2230', outfit: ['coat_navy', 'buttonup_snow', 'slacks_ink', 'oxfords_ink', 'fedora_ink', 'cigar_ink', 'pistol_ink'] },
    ruiz:       { sex: 'male', skin: '#e0a982', hairStyle: 'spiky', hairColor: '#5a3a24', outfit: ['trucker_denim', 'tee_ocean', 'jeans_denim', 'boots_ink', 'cap_ocean', 'ropechain_silver', 'rifle_ink'] }
  };

  function foeKit(key) {
    return THUG[key] || THUG.thug;
  }

  var WEAPON_HANDS = {};
  Object.keys(W.WEAPONS).forEach(function (key) {
    var hand = W.WEAPONS[key] && W.WEAPONS[key].hand;
    if (hand) WEAPON_HANDS[hand] = true;
  });

  function deadLook(look) {
    var copy = {};
    var k;
    look = look || {};
    for (k in look) {
      if (Object.prototype.hasOwnProperty.call(look, k)) copy[k] = look[k];
    }
    copy.dead = 1;
    return copy;
  }

  function foeSprite(kit, bare, dead) {
    if (!kit || !G.Avatar || !G.Catalog) return null;
    var look = {
      sex: kit.sex === 'female' ? 'female' : 'male',
      skin: kit.skin || '#c2875c',
      hairStyle: kit.hairStyle || (kit.sex === 'female' ? 'long' : 'short'),
      hairColor: kit.hairColor || kit.hair || '#1a120c'
    };
    if (G.Catalog.normalizeLook) G.Catalog.normalizeLook(look);
    if (dead) look.dead = 1;
    var clothes = kit.outfit || [];
    if (bare) clothes = clothes.filter(function (id) { return !WEAPON_HANDS[id]; });
    return G.Avatar.compose(look, G.Catalog.outfitEq ? G.Catalog.outfitEq(clothes) : {});
  }

  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  function weapon(st) {
    if (fight && fight.fistsOnly) return W.WEAPONS.fists;
    if (!st) st = G.State.get();
    var key = (st.weapons && st.weapons.equipped) || 'fists';
    return W.WEAPONS[key] || W.WEAPONS.fists;
  }

  /* Flee is never certain. Each point of agility raises the odds. */
  function fleeChance(st) {
    st = st || G.State.get();
    var agi = (st.attributes && st.attributes.agi) || 5;
    var chance = 0.04 * Math.max(1, agi);
    if (G.State.has('escapeartist')) chance += 0.12;
    if (chance > 0.85) chance = 0.85;
    return chance;
  }

  function unitBuff(unit, prop) {
    if (!unit || !unit.buffs) return 0;
    var sum = 0;
    unit.buffs.forEach(function (b) { sum += b[prop] || 0; });
    return sum;
  }

  /* A high ticks once, after the alley has swung back. A crash lands on the fighter who took it. */
  function fadeHighs() {
    if (!fight) return;
    [fight.player, fight.partner, fight.ally].forEach(function (unit) {
      if (!unit || !unit.buffs) return;
      var keep = [];
      unit.buffs.forEach(function (b) {
        b.turns -= 1;
        if (b.turns > 0) {
          keep.push(b);
          return;
        }
        if (b.crash) {
          unit.hp = Math.max(0, unit.hp - b.crash);
          log((unit.name || 'You') + ' crashes off ' + b.name + '. -' + b.crash + ' HP.', 'system');
        }
      });
      unit.buffs = keep;
    });
  }

  function log(text, kind) {
    if (!fight) return;
    fight.log.push({ text: text, kind: kind || 'action' });
    if (fight.log.length > 40) fight.log.shift();
  }

  /* Enemy barks. Short, rude, and throttled by fight.seq so the log stays a fight
     log and not a conversation. The heavy pool is for anybody with real health. */
  var BARKS = {
    start: [
      'You lost, friend?',
      'Nobody has to get hurt. That was a joke, somebody has to get hurt.',
      'Come on then, before the song changes.',
      'This is my block, you are just standing on it.',
      'I eat tourists.',
      'You look like a receipt. Easy money.'
    ],
    hit: [
      'That all you got?',
      'Stick around, it gets worse.',
      'You fight like a man paying a bill.',
      'Eyes up, hero.',
      'Say it again, slower.',
      'I have hit better men in their sleep.',
      'You are leaking, by the way.'
    ],
    hurt: [
      'Lucky.',
      'Do that again and I get serious.',
      'Cheap shot, like a cousin.',
      'Ow. Now I am annoyed.',
      'You got the receipt, not the money.',
      'Nice. Do it twice and I will remember you.'
    ],
    heavy: [
      'You are in the wrong alley, with the wrong mouth.',
      'I have buried better dressed men than you.',
      'Say hello to the little friend, it is right here.',
      'You want the world? Take it off me.',
      'I do not lose on my own street.',
      'Come on, make it worth the dry cleaning.'
    ]
  };

  function bark(unit, pool) {
    if (!fight || !unit || !unit.name || unit.hp <= 0) return;
    if (fight.barkAt && fight.seq - fight.barkAt < 3) return;
    if (fight.enemies.indexOf(unit) < 0) return;
    var list = BARKS[(unit.hp >= 80 && pool !== 'start') ? 'heavy' : (pool || 'hit')];
    fight.barkAt = fight.seq;
    log(unit.name + ': "' + list[Math.floor(Math.random() * list.length)] + '"', 'bark');
  }

  function bladeName(wep) {
    var name = ((wep && wep.name) || '') + ' ' + ((wep && wep.hand) || '');
    return /knife|blade|machete|katana|sword/i.test(name);
  }

  function note(evt) {
    if (!fight) return;
    fight.seq += 1;
    evt.id = fight.seq;
    fight.fx.push(evt);
    if (fight.fx.length > 32) fight.fx.shift();
    if (G.Audio && G.Audio.combat) G.Audio.combat(evt);
  }

  function alive(side) {
    return side.filter(function (u) { return u.hp > 0; });
  }

  /* Seat stored on a fighter (player.focus / partner.focus), not the foe they marked. */
  function unitBySeat(seat) {
    if (!fight) return null;
    var s = seat ? 1 : 0;
    if (fight.partner && (fight.partner.focus || 1) === s) return fight.partner;
    if ((fight.leadFocus || 0) === s) return fight.player;
    return fight.player;
  }

  /* That fighter's mark, or the first foe still standing. */
  function aimedIndex(unit) {
    if (!fight) return -1;
    var n = fight.enemies.length;
    var i;
    if (unit && typeof unit.aim === 'number') i = unit.aim;
    else i = fight.focus || 0;
    if (i >= 0 && i < n && fight.enemies[i] && fight.enemies[i].hp > 0) return i;
    for (i = 0; i < n; i++) {
      if (fight.enemies[i].hp > 0) {
        if (unit) unit.aim = i;
        else fight.focus = i;
        return i;
      }
    }
    return -1;
  }

  function aim(unit) {
    var i = aimedIndex(unit);
    return i < 0 ? null : fight.enemies[i];
  }

  function syncFocus() {
    if (!fight) return;
    var actor = (fight.partner && fight.phase === 'p2' && fight.partner.hp > 0) ? fight.partner : fight.player;
    if (actor && typeof actor.aim === 'number') fight.focus = actor.aim;
  }

  /* actorSeat is who is marking. Omitted marks the fighter whose swing it is, or the shared mark when you are alone. */
  function focus(i, actorSeat) {
    if (!fight || fight.over || animating()) return fight;
    if (i < 0 || i >= fight.enemies.length || fight.enemies[i].hp <= 0) return fight;
    if (fight.partner) {
      var unit = (typeof actorSeat === 'number')
        ? unitBySeat(actorSeat)
        : ((fight.phase === 'p2' && fight.partner.hp > 0) ? fight.partner : fight.player);
      if (unit) unit.aim = i;
    } else {
      fight.focus = i;
      if (fight.player) fight.player.aim = i;
    }
    syncFocus();
    emit();
    return fight;
  }

  function pickPoint(x, y) {
    if (!fight || fight.over || animating()) return false;
    var n = fight.enemies.length;
    var i;
    for (i = n - 1; i >= 0; i--) {
      if (fight.enemies[i].hp <= 0) continue;
      var ex = foeSlot(i, n);
      if (x >= ex - 42 && x <= ex + 42 && y >= GROUND - 100 && y <= GROUND + 10) {
        var who = fight.partner
          ? ((fight.phase === 'p2' && fight.partner.hp > 0) ? (fight.partner.focus || 1) : (fight.leadFocus || 0))
          : null;
        focus(i, who);
        return true;
      }
    }
    return false;
  }

  function emit() {
    if (VIEW && fight) ingest(fight);
    listeners.forEach(function (fn) {
      try { fn(fight); } catch (e) { console.error('[Glaia] combat listener', e); }
    });
  }

  function strikeDmg(atk, def, wep) {
    var base = rint(atk.min, atk.max);
    if (def.guard) base = Math.round(base * 0.45);
    var crit = Math.random() < (atk.crit || 0.1);
    if (crit) base = Math.round(base * 1.6);
    return { dmg: Math.max(1, base), crit: crit };
  }

  function growth() {
    var st = G.State.get();
    return {
      st: st,
      has: function (k) { return G.State.has(k); },
      attr: st.attributes || { str: 5, agi: 5, tou: 5, cha: 5, int: 5 }
    };
  }

  function playerStrike(wep, target) {
    var g = growth();
    var min = wep.min;
    var max = wep.max;
    var crit = wep.crit || 0.1;
    if (wep.type === 'melee') {
      var sm = 1 + Math.max(0, (g.attr.str || 5) - 5) * 0.05;
      if (g.has('heavyhitter')) sm += 0.15;
      min = Math.max(1, Math.round(min * sm));
      max = Math.max(min, Math.round(max * sm));
    }
    crit += Math.max(0, (g.attr.agi || 5) - 5) * 0.01;
    if (wep.type !== 'melee' && g.has('deadeye')) crit += 0.15;
    if (isGun(wep.type) && G.State.gunModSheet) {
      var modKey = (g.st.weapons && g.st.weapons.equipped) || 'fists';
      if (W.WEAPONS[modKey] === wep) {
        var sheet = G.State.gunModSheet(modKey);
        if (sheet.dmg) {
          min = Math.max(1, Math.round(min * (1 + sheet.dmg)));
          max = Math.max(min, Math.round(max * (1 + sheet.dmg)));
        }
        if (sheet.flat) {
          min += sheet.flat;
          max += sheet.flat;
        }
        crit += sheet.crit || 0;
      }
    }
    var actorBuff = fight && (fight.actor || fight.player);
    var dmgUp = unitBuff(actorBuff, 'dmg');
    if (dmgUp) {
      min = Math.max(1, Math.round(min * (1 + dmgUp)));
      max = Math.max(min, Math.round(max * (1 + dmgUp)));
    }
    crit += unitBuff(actorBuff, 'crit');
    if (g.has('executioner') && target.maxHp && target.hp <= target.maxHp * 0.15) {
      var actor = fight && (fight.actor || fight.player);
      if (actor) actor.edge = false;
      return { dmg: target.hp, crit: false, execute: true, edge: true };
    }
    var hit = strikeDmg({ min: min, max: max, crit: crit }, target, wep);
    if (hit.crit && g.has('deathstrike')) hit.dmg = Math.max(1, Math.round(hit.dmg / 1.6 * 2.4));
    var actor2 = fight && (fight.actor || fight.player);
    if (actor2 && actor2.edge) {
      actor2.edge = false;
      hit.dmg = Math.max(1, Math.round(hit.dmg * 1.4));
      hit.edge = true;
    }
    return hit;
  }

  function applyHit(unit, dmg) {
    var stopped = 0;
    var through = dmg;
    if (unit && unit.armor > 0) {
      stopped = Math.min(unit.armor, through);
      unit.armor -= stopped;
      through -= stopped;
    }
    if (through > 0 && unit) unit.hp = Math.max(0, unit.hp - through);
    return { stopped: stopped, through: through };
  }

  function hitPhrase(raw, soaked) {
    if (!soaked.stopped) return ' for ' + raw + '.';
    if (!soaked.through) return ' for ' + raw + '. The vest stops it.';
    return ' for ' + raw + '. The vest stops ' + soaked.stopped + '.';
  }

  function mitigate(dmg) {
    var g = growth();
    var dr = Math.max(0, (g.attr.tou || 5) - 5) * 0.02;
    if (g.has('toughasnails')) dr += 0.1;
    if (g.has('thickskin')) dr += 0.1;
    return Math.max(1, Math.round(dmg * (1 - Math.min(0.5, dr))));
  }

  function clingUnit(unit) {
    if (!fight || !unit) return;
    var joined = fight.partner && unit === fight.partner;
    var seat = joined ? (fight.partner.focus || 1) : (fight.leadFocus || 0);
    var tag = joined ? 'pal' : 'you';
    function run() {
      var g = growth();
      if (unit.hp <= 0 && g.has('undying') && g.st.undyingUsed !== g.st.day) {
        unit.hp = 1;
        G.State.markUndying();
        log(unit.name + ' refuses to drop. 1 HP.', 'loot');
        note({ who: tag, kind: 'heal', dmg: 1 });
      }
      if (unit.hp > 0 && unit.hp <= 30 && !unit.windUsed && g.has('secondwind')) {
        unit.windUsed = true;
        var before = unit.hp;
        unit.hp = Math.min(unit.maxHp, unit.hp + 30);
        log(unit.name + ' catches a second wind. +' + (unit.hp - before) + ' HP.', 'loot');
        note({ who: tag, kind: 'heal', dmg: unit.hp - before });
      }
    }
    if (G.State.withPlayer) G.State.withPlayer(seat, run);
    else run();
  }

  function clingToLife() {
    if (!fight || fight.over) return;
    clingUnit(fight.player);
    if (fight.partner) clingUnit(fight.partner);
  }

  function endIfDone() {
    if (!fight || fight.over) return true;
    var foes = alive(fight.enemies);
    var palUp = fight.partner && fight.partner.hp > 0;
    if (fight.player.hp <= 0 && !palUp) {
      fight.over = true;
      fight.result = 'lose';
      log('You drop. The street goes quiet.', 'combat');
      return true;
    }
    if (!foes.length) {
      fight.over = true;
      fight.result = 'win';
      log('They scatter. The block is yours.', 'loot');
      return true;
    }
    return false;
  }

  /* Every living fighter's mark answers. If only one foe is marked, one other body may step in. */
  function markedIndexes() {
    var out = [];
    function push(unit) {
      if (!unit || unit.hp <= 0) return;
      var i = aimedIndex(unit);
      if (i >= 0 && out.indexOf(i) < 0) out.push(i);
    }
    if (!fight) return out;
    push(fight.player);
    if (fight.partner) push(fight.partner);
    if (fight.ally) push(fight.ally);
    return out;
  }

  /* Crew escort. Not a player seat: they swing once, then the alley answers. */
  function allyLiving() {
    var out = [];
    if (!fight || !fight.enemies) return out;
    fight.enemies.forEach(function (e) { if (e && e.hp > 0) out.push(e); });
    return out;
  }

  /* A med replaces the swing. The heal lands on the fight copy. The pocket is theirs. */
  function allyDrink(a, key) {
    var used = G.State.spendCompanionPocket(a.id, key);
    if (!used.ok) return false;
    var got = 0;
    if (used.heal) {
      var before = a.hp;
      a.hp = Math.min(a.maxHp || a.hp, a.hp + used.heal);
      got = a.hp - before;
    }
    if (used.extra) {
      a.extra = true;
      a.jolted = true;
    } else a.patched = true;
    if (got) log(a.name + ' uses ' + used.name + ' and gets ' + got + ' back.', 'loot');
    else log(a.name + ' takes ' + used.name + '.', 'loot');
    if (used.extra) log('The jolt is waiting on their next swing.', 'system');
    note({ who: 'ally', kind: 'heal', dmg: got });
    return true;
  }

  function allyThrow(a, key) {
    var target = aim(a);
    if (!target || target.hp <= 0) return false;
    var used = G.State.spendCompanionPocket(a.id, key);
    if (!used.ok || !used.item) return false;
    var item = used.item;
    var tossed = rint(item.dmg[0], item.dmg[1]);
    if (item.burn) tossed += item.burn * 4;
    target.hp = Math.max(0, target.hp - tossed);
    var tidx = fight.enemies.indexOf(target);
    var burnN = item.burn || 0;
    note({ who: 'ally', foe: tidx, kind: 'boom', boom: key, dmg: tossed, kill: target.hp <= 0, burn: burnN });
    log(a.name + ' throws a ' + item.name + ' into ' + target.name + ' for ' + tossed + '.', 'combat');
    fight.enemies.forEach(function (en, i) {
      if (en === target || en.hp <= 0) return;
      var splash = rint(item.splash[0], item.splash[1]);
      en.hp = Math.max(0, en.hp - splash);
      log(en.name + ' catches ' + splash + ' of it.', 'combat');
      note({
        who: 'ally', foe: i, kind: 'boom',
        boom: burnN ? 'molotov-edge' : 'splash',
        dmg: splash, kill: en.hp <= 0,
        burn: burnN ? Math.max(1, burnN - 1) : 0
      });
    });
    if (target.hp <= 0) log(target.name + ' goes down.', 'loot');
    return true;
  }

  /* Hurt bad: patch. A crowd or a thick target: grenade. Otherwise adrenaline if a real fight is left. */
  function allyUseKit(a) {
    if (!a.id || !G.State.companionPockets || !G.State.spendCompanionPocket) return false;
    var bag = G.State.companionPockets(a.id);
    var meds = bag.consumables || {};
    var toss = bag.throwables || {};
    var foes = allyLiving();
    if (!foes.length) return false;
    var ratio = a.maxHp ? (a.hp / a.maxHp) : 1;

    function bestHeal(skipExtra) {
      var best = '';
      var bestN = -1;
      Object.keys(W.CONSUMABLES || {}).forEach(function (k) {
        var def = W.CONSUMABLES[k];
        if (!def || def.cars || (meds[k] || 0) < 1) return;
        if (!def.heal && !def.extra) return;
        if (skipExtra && def.extra) return;
        var n = def.heal || 0;
        if (n > bestN) { best = k; bestN = n; }
      });
      return best;
    }

    if (ratio <= 0.42) {
      var urgent = bestHeal(false);
      if (urgent) return allyDrink(a, urgent);
    }

    if (!fight.fistsOnly) {
      var group = foes.length >= 2;
      var beefy = foes.some(function (e) { return e.hp >= 70; });
      var finishing = foes.length === 1 && foes[0].hp <= 28;
      var pick = '';
      if (!finishing && (group || beefy)) {
        if (group) {
          if ((toss.frag || 0) > 0) pick = 'frag';
          else if ((toss.molotov || 0) > 0) pick = 'molotov';
          else if ((toss.c4 || 0) > 0) pick = 'c4';
        } else if ((toss.c4 || 0) > 0) pick = 'c4';
        else if ((toss.frag || 0) > 0) pick = 'frag';
        else if ((toss.molotov || 0) > 0) pick = 'molotov';
      }
      if (pick && allyThrow(a, pick)) return true;
    }

    if (ratio <= 0.65 && !a.patched) {
      var patch = bestHeal(true);
      if (patch && (W.CONSUMABLES[patch].heal || 0) >= 10) return allyDrink(a, patch);
    }

    if (!a.extra && !a.jolted && (meds.adrenaline || 0) > 0 && foes.some(function (e) { return e.hp > 35; })) {
      return allyDrink(a, 'adrenaline');
    }
    return false;
  }

  function allySwing() {
    var a = fight && fight.ally;
    if (!a || a.hp <= 0 || a.swung) return;
    a.swung = true;
    if (allyUseKit(a)) return;
    a.patched = false;
    if (Math.random() < 0.12) {
      a.guard = true;
      log(a.name + ' covers up.', 'action');
      note({ who: 'ally', kind: 'guard' });
      return;
    }
    a.guard = false;
    function strikeOnce() {
      var wep = (fight.fistsOnly ? W.WEAPONS.fists : (W.WEAPONS[a.weapon] || W.WEAPONS.fists));
      var target = aim(a);
      if (!target) return false;
      var min = wep.min;
      var max = wep.max;
      if (a.passive === 'combat') {
        min = Math.round(min * 1.12);
        max = Math.max(min, Math.round(max * 1.12));
      }
      var boost = unitBuff(a, 'dmg');
      if (boost) {
        min = Math.max(1, Math.round(min * (1 + boost)));
        max = Math.max(min, Math.round(max * (1 + boost)));
      }
      var crit = (wep.crit || 0.1) + unitBuff(a, 'crit');
      if (isGun(wep.type) && a.id && G.State.crewGunSheet && W.WEAPONS[a.weapon] === wep) {
        var sheet = G.State.crewGunSheet(a.id);
        if (sheet) {
          if (sheet.dmg) {
            min = Math.max(1, Math.round(min * (1 + sheet.dmg)));
            max = Math.max(min, Math.round(max * (1 + sheet.dmg)));
          }
          if (sheet.flat) {
            min += sheet.flat;
            max += sheet.flat;
          }
          crit += sheet.crit || 0;
        }
      }
      var blocked = !!target.guard;
      var hit = strikeDmg({ min: min, max: max, crit: crit }, target, wep);
      target.hp = Math.max(0, target.hp - hit.dmg);
      var idx = fight.enemies.indexOf(target);
      note({
        who: 'ally', foe: idx, kind: 'hit',
        dmg: hit.dmg, crit: hit.crit, kill: target.hp <= 0,
        blocked: blocked, ranged: wep.type !== 'melee',
        gun: wep.type !== 'melee' ? wep.type : '',
        tool: wep.type === 'melee' ? (bladeName(wep) ? 'blade' : 'blunt') : '',
        quiet: !!(wep && /silenc/i.test(wep.name || ''))
      });
      var verb = hit.crit ? 'CRITS ' : (isGun(wep.type) ? 'shoots ' : 'hits ');
      log(a.name + ' ' + verb + target.name + ' with ' + wep.name + ' for ' + hit.dmg + '.', 'combat');
      if (target.hp <= 0) log(target.name + ' goes down.', 'loot');
      else if (Math.random() < 0.3) bark(target, 'hurt');
      return true;
    }
    strikeOnce();
    if (a.extra) {
      a.extra = false;
      if (aim(a)) {
        log('The jolt drives a second hit.', 'combat');
        strikeOnce();
      }
    }
  }

  function actorsThisRound() {
    var marked = markedIndexes();
    var actors = marked.slice();
    var extras = [];
    var i;
    for (i = 0; i < fight.enemies.length; i++) {
      if (marked.indexOf(i) < 0 && fight.enemies[i].hp > 0) extras.push(i);
    }
    extras.sort(function (a, b) {
      return (fight.enemies[b].dmg[1] || 0) - (fight.enemies[a].dmg[1] || 0);
    });
    if (extras.length && actors.length < 2 && Math.random() < 0.45) actors.push(extras[0]);
    return actors;
  }

  function enemyTurn() {
    if (!fight || fight.over) return;
    var actors = actorsThisRound();
    var marked = markedIndexes();
    if (marked.length === 1 && actors.length === 1 && fight.enemies.length > 1) {
      log('The rest hang back. ' + fight.enemies[marked[0]].name + ' is on you.', 'system');
    } else if (actors.length > 1) {
      log(fight.enemies[actors[1]].name + ' steps in with ' + fight.enemies[actors[0]].name + '.', 'system');
    }
    actors.forEach(function (i) {
      var e = fight.enemies[i];
      if (fight.over || !e || e.hp <= 0) return;
      if (e.stunned) { e.stunned = false; log(e.name + ' shakes it off.', 'system'); return; }
      var roll = Math.random();
      if (roll < 0.12) {
        e.guard = true;
        log(e.name + ' covers up.', 'system');
        note({ who: 'foe', foe: i, kind: 'guard' });
        return;
      }
      e.guard = false;
      var victim = pickVictim();
      if (fight.ally && victim === fight.ally) {
        var rawA = rint(e.dmg[0], e.dmg[1]);
        var blockedA = 0;
        if (victim.guard) {
          var keptA = Math.round(rawA * 0.45);
          blockedA = rawA - keptA;
          rawA = keptA;
        }
        var dodgeA = unitBuff(victim, 'dodge');
        if (victim.id && G.State.crewGunSheet) {
          var cover = G.State.crewGunSheet(victim.id);
          if (cover && cover.dodge) dodgeA += cover.dodge;
        }
        if (dodgeA > 0.85) dodgeA = 0.85;
        if (Math.random() < 0.08 || Math.random() < dodgeA) {
          log(e.name + ' swings and ' + victim.name + ' is not there.', 'system');
          note({ who: 'foe', foe: i, kind: 'guard', victim: 'ally' });
          return;
        }
        var critA = Math.random() < 0.08;
        if (critA) rawA = Math.round(rawA * 1.6);
        rawA = Math.max(1, rawA);
        var drA = unitBuff(victim, 'dr');
        if (drA) rawA = Math.max(1, Math.round(rawA * (1 - Math.min(0.6, drA))));
        var soakedA = applyHit(victim, rawA);
        log(e.name + (critA ? ' CRITS ' : ' hits ') + victim.name + hitPhrase(rawA, soakedA), 'combat');
        note({
          who: 'foe', foe: i, kind: 'hit', victim: 'ally',
          dmg: soakedA.through, armor: soakedA.stopped, crit: critA, kill: victim.hp <= 0,
          blocked: blockedA > 0, ranged: !!e.gun, gun: e.gun || ''
        });
        if (victim.hp <= 0) log(victim.name + ' drops.', 'combat');
        return;
      }
      var seat = (victim === fight.partner) ? (fight.partner.focus || 1) : (fight.leadFocus || 0);
      var vicTag = victim === fight.partner ? 'pal' : 'you';
      function resolveHit() {
        var raw = rint(e.dmg[0], e.dmg[1]);
        var blockedAmt = 0;
        if (victim.guard) {
          var kept = Math.round(raw * 0.45);
          blockedAmt = raw - kept;
          raw = kept;
        }
        var g = growth();
        var dodge = Math.max(0, (g.attr.agi || 5) - 5) * 0.03 + unitBuff(victim, 'dodge');
        if (!(fight && fight.fistsOnly) && G.State.gunModSheet) {
          var gunKey = (g.st.weapons && g.st.weapons.equipped) || 'fists';
          var ready = W.WEAPONS[gunKey];
          if (ready && ready.ammo) dodge += G.State.gunModSheet(gunKey).dodge || 0;
        }
        if (g.has('shadowstep') && (fight.round || 0) < 2) dodge += 0.25;
        if (dodge > 0.85) dodge = 0.85;
        if (Math.random() < dodge) {
          log(e.name + ' swings and ' + (victim.name || 'you') + ' is not there.', 'system');
          note({ who: 'foe', foe: i, kind: 'guard', victim: vicTag });
          return;
        }
        var crit = Math.random() < 0.08;
        if (crit) raw = Math.round(raw * 1.6);
        raw = mitigate(Math.max(1, raw));
        var dr = unitBuff(victim, 'dr');
        if (dr) raw = Math.max(1, Math.round(raw * (1 - Math.min(0.6, dr))));
        var soaked = applyHit(victim, raw);
        log(e.name + (crit ? ' CRITS ' : ' hits ') + (victim.name || 'you') + hitPhrase(raw, soaked), 'combat');
        if (Math.random() < 0.35) bark(e, 'hit');
        note({
          who: 'foe', foe: i, kind: 'hit',
          victim: vicTag,
          dmg: soaked.through, armor: soaked.stopped, crit: crit, kill: victim.hp <= 0,
          blocked: blockedAmt > 0, ranged: !!e.gun,
          gun: e.gun || ''
        });
        if (victim.guard && g.has('riposte') && blockedAmt > 0 && e.hp > 0) {
          var back = Math.max(1, Math.round(blockedAmt * 0.5));
          e.hp = Math.max(0, e.hp - back);
          log((victim.name || 'You') + ' ripostes ' + e.name + ' for ' + back + '.', 'combat');
          note({ who: vicTag, foe: i, kind: 'hit', dmg: back, crit: false, kill: e.hp <= 0, blocked: false, ranged: false });
        }
      }
      if (G.State.withPlayer) G.State.withPlayer(seat, resolveHit);
      else resolveHit();
    });
    fight.player.guard = false;
    if (fight.partner) fight.partner.guard = false;
    if (fight.ally) {
      fight.ally.guard = false;
      fight.ally.swung = false;
    }
    fight.player.extra = false;
    fight.round = (fight.round || 0) + 1;
    fadeHighs();
    tickBurns();
    clingToLife();
    endIfDone();
  }

  /* A molotov keeps burning after the bottle breaks. The target carries a longer flame. */
  function tickBurns() {
    if (!fight) return;
    fight.enemies.forEach(function (e) {
      if (!e || !e.burn) return;
      if (e.hp > 0) {
        var tick = 4 + e.burn * 3;
        e.hp = Math.max(0, e.hp - tick);
        log(e.name + ' burns for ' + tick + '.', 'combat');
        if (G.Audio && G.Audio.combat) G.Audio.combat({ kind: 'burn', dmg: tick, kill: e.hp <= 0 });
        if (e.hp <= 0) log(e.name + ' drops in the fire.', 'loot');
      }
      e.burn -= 1;
      if (e.burn < 0) e.burn = 0;
    });
  }

  function begin(opts) {
    var st = G.State.get();
    var keys = opts.enemies || ['mugger'];
    var plate = G.State.armorOf ? G.State.armorOf(st) : { points: 0, max: 0 };
    fight = {
      label: opts.label || 'Street fight',
      player: {
        name: (st.look && st.look.name) || 'You',
        hp: st.hp,
        maxHp: st.maxHp,
        armor: plate.points,
        armorMax: plate.max,
        guard: false,
        extra: false,
        windUsed: false,
        edge: !!opts.edge,
        focus: typeof opts.leadFocus === 'number' ? opts.leadFocus : 0,
        aim: 0,
        buffs: [],
        doseFree: false
      },
      leadFocus: typeof opts.leadFocus === 'number' ? opts.leadFocus : 0,
      phase: 'p1',
      partner: opts.partner || null,
      ally: opts.ally || null,
      round: 0,
      enemies: keys.map(function (k) {
        var unit = W.enemyUnit(k);
        if (opts.fistsOnly) unit.gun = '';
        return unit;
      }),
      log: [],
      fx: [],
      seq: 0,
      over: false,
      result: null,
      onWin: opts.onWin || null,
      onLose: opts.onLose || null,
      extraHeat: opts.heat || 0,
      noHeat: !!opts.noHeat,
      purse: opts.purse || 1,
      flatGold: typeof opts.flatGold === 'number' ? opts.flatGold : 0,
      fistsOnly: !!opts.fistsOnly,
      focus: 0,
      seat: live
    };
    if (fight.partner) {
      if (!fight.partner.buffs) fight.partner.buffs = [];
      if (typeof fight.partner.doseFree !== 'boolean') fight.partner.doseFree = false;
    }
    if (fight.partner && typeof fight.partner.aim !== 'number') {
      var startAim = 0;
      var ai;
      for (ai = 0; ai < fight.enemies.length; ai++) {
        if (ai !== fight.player.aim && fight.enemies[ai].hp > 0) { startAim = ai; break; }
      }
      fight.partner.aim = startAim;
    }
    log(fight.label + '. ' + fight.enemies.map(function (e) { return e.name; }).join(', ') + '.', 'system');
    if (fight.enemies.length) bark(fight.enemies[0], 'start');
    if (fight.fistsOnly) log('The cage is fists. Weapons stay outside.', 'system');
    if (fight.flatGold) log('The purse is $' + fight.flatGold + '.', 'loot');
    if (opts.edge) log('You caught the tell. The first clean hit lands harder.', 'system');
    if (fight.partner) log(fight.partner.name + ' is in it with you.', 'system');
    if (fight.ally) {
      if (typeof fight.ally.aim !== 'number') fight.ally.aim = 0;
      if (typeof fight.ally.armor !== 'number') fight.ally.armor = 0;
      if (typeof fight.ally.armorMax !== 'number') fight.ally.armorMax = 0;
      if (!fight.ally.buffs) fight.ally.buffs = [];
      if (typeof fight.ally.extra !== 'boolean') fight.ally.extra = false;
      fight.ally.swung = false;
      fight.ally.guard = false;
      var allyAim = fight.player.aim || 0;
      var aj;
      for (aj = 0; aj < fight.enemies.length; aj++) {
        if (aj !== allyAim && fight.enemies[aj].hp > 0) { allyAim = aj; break; }
      }
      fight.ally.aim = allyAim;
      log(fight.ally.name + ' steps in beside you.', 'system');
    }
    emit();
    return fight;
  }

  function addPartner(unit) {
    if (!fight || fight.over || !unit) return null;
    if (fight.partner) return fight;
    var leadAim = (typeof fight.player.aim === 'number') ? fight.player.aim : (fight.focus || 0);
    var palAim = leadAim;
    var ei;
    for (ei = 0; ei < fight.enemies.length; ei++) {
      if (ei !== leadAim && fight.enemies[ei].hp > 0) { palAim = ei; break; }
    }
    var palPlate = { points: unit.armor || 0, max: unit.armorMax || 0 };
    if (G.State.armorOf && G.State.peek) {
      palPlate = G.State.armorOf(G.State.peek(typeof unit.focus === 'number' ? unit.focus : 1));
    }
    fight.partner = {
      name: unit.name || 'Partner',
      hp: unit.hp,
      maxHp: unit.maxHp || 100,
      armor: palPlate.points,
      armorMax: palPlate.max,
      guard: false,
      extra: false,
      edge: false,
      windUsed: false,
      focus: typeof unit.focus === 'number' ? unit.focus : 1,
      aim: palAim,
      buffs: [],
      doseFree: false
    };
    if (fight.player.hp <= 0) fight.phase = 'p2';
    log((fight.partner.name || 'Partner') + ' steps into the alley.', 'system');
    emit();
    return fight;
  }

  function pickVictim() {
    var pool = [];
    if (fight.player.hp > 0) pool.push(fight.player);
    if (fight.partner && fight.partner.hp > 0) pool.push(fight.partner);
    if (fight.ally && fight.ally.hp > 0) pool.push(fight.ally);
    if (!pool.length) return fight.player;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function nextSide() {
    if (!fight || fight.over) return;
    if (endIfDone()) return;
    var pal = fight.partner && fight.partner.hp > 0;
    var lead = fight.player.hp > 0;
    if (fight.phase !== 'p2' && pal && lead) {
      fight.phase = 'p2';
      log((fight.partner.name || 'Partner') + ' can swing.', 'system');
      return;
    }
    if (fight.phase !== 'p2' && !lead && pal) {
      fight.phase = 'p2';
      return;
    }
    allySwing();
    if (endIfDone()) return;
    fight.phase = lead ? 'p1' : 'p2';
    enemyTurn();
    if (!fight || fight.over) return;
    if (fight.player.hp <= 0 && fight.partner && fight.partner.hp > 0) fight.phase = 'p2';
    else if (fight.player.hp > 0 && !(fight.partner && fight.partner.hp > 0)) fight.phase = 'p1';
  }

  /* Whose swing it is. A downed lead hands the alley to the partner. */
  function actorSeat(f) {
    f = f || fight;
    if (!f || !f.player) return 0;
    var palUp = f.partner && f.partner.hp > 0;
    var leadUp = f.player.hp > 0;
    if (palUp && (!leadUp || f.phase === 'p2')) return f.partner.focus || 1;
    return f.leadFocus || 0;
  }

  /* Fight bars build a combat-item-pick list. Its values are item:<id>, healally:<id>, throw:<id>, dose:<id>, doseally:<id>, and draw:<id>. */
  function act(kind) {
    if (!fight || fight.over || animating()) return fight;
    if (!fight._seat && G.State.withPlayer) {
      var palTurn = fight.phase === 'p2' && fight.partner && fight.partner.hp > 0;
      if (fight.player.hp <= 0 && fight.partner && fight.partner.hp > 0) palTurn = true;
      var seat = palTurn ? (fight.partner.focus || 1) : (fight.leadFocus || 0);
      fight._seat = true;
      var out = G.State.withPlayer(seat, function () { return act(kind); });
      fight._seat = false;
      return out;
    }
    var me = (fight.phase === 'p2' && fight.partner && fight.partner.hp > 0) ? fight.partner : fight.player;
    if (me.hp <= 0 && fight.partner && fight.partner.hp > 0) me = fight.partner;
    if (me === fight.partner) fight.phase = 'p2';
    fight.actor = me;
    var whoTag = me === fight.player ? 'you' : 'pal';
    var wep = weapon();
    var target = aim(me);
    var st = G.State.get();

    if (kind === 'guard') {
      me.guard = true;
      log(me.name + ' covers up.', 'action');
      note({ who: whoTag, kind: 'guard' });
      nextSide();
      emit();
      return fight;
    }

    if (typeof kind === 'string' && kind.indexOf('healally:') === 0) {
      var pal = fight.ally;
      var aKey = kind.slice(9);
      var aMed = aKey && W.CONSUMABLES[aKey];
      if (!pal) {
        log('Nobody beside you to patch.', 'system');
        emit();
        return fight;
      }
      if (!aMed || aMed.cars || (!aMed.heal && !aMed.extra)) {
        log('That will not patch them.', 'system');
        emit();
        return fight;
      }
      if (!aMed.extra && pal.hp >= pal.maxHp) {
        log(aMed.name + ' will not help. ' + pal.name + ' is already standing.', 'system');
        emit();
        return fight;
      }
      var aUsed = G.State.useConsumable(aKey, { hold: true });
      if (!aUsed.ok) {
        log(aUsed.msg, 'system');
        emit();
        return fight;
      }
      if (aUsed.heal) {
        var aBefore = pal.hp;
        pal.hp = Math.min(pal.maxHp, Math.max(0, pal.hp) + aUsed.heal);
        var aGot = pal.hp - Math.max(0, aBefore);
        if (aGot) {
          log(aMed.name + ' restores ' + aGot + ' HP on ' + pal.name + '.', 'loot');
          note({ who: 'ally', kind: 'heal', dmg: aGot });
        }
      }
      if (aUsed.extra) {
        pal.extra = true;
        log(aMed.name + '. ' + pal.name + ' hits twice next swing.', 'loot');
      }
      if (G.State.has('quickhands') && !me.doseFree) {
        me.doseFree = true;
        log('Quick Hands. That did not cost the swing.', 'system');
      } else {
        nextSide();
      }
      emit();
      return fight;
    }

    if (kind === 'item' || (typeof kind === 'string' && kind.indexOf('item:') === 0)) {
      var asked = (typeof kind === 'string' && kind.indexOf('item:') === 0) ? kind.slice(5) : '';
      var pick = asked || G.State.nextConsumable(me.hp < me.maxHp);
      var med = pick && W.CONSUMABLES[pick];
      if (!med) {
        log('Nothing in your pockets.', 'system');
        emit();
        return fight;
      }
      if (!med.extra && me.hp >= me.maxHp) {
        log(med.name + ' will not help while you are already standing.', 'system');
        emit();
        return fight;
      }
      var used = G.State.useConsumable(pick, true);
      if (!used.ok) {
        log(used.msg, 'system');
        emit();
        return fight;
      }
      if (used.heal) {
        var beforeHp = me.hp;
        me.hp = Math.min(me.maxHp, me.hp + used.heal);
        var got = me.hp - beforeHp;
        if (got) {
          log(med.name + ' restores ' + got + ' HP.', 'loot');
          note({ who: whoTag, kind: 'heal', dmg: got });
        } else if (!used.extra) {
          log(med.name + '. You are already standing.', 'loot');
        }
      }
      if (used.extra) log(med.name + '. Next strike hits twice.', 'loot');
      if (G.State.has('quickhands') && !me.doseFree) {
        me.doseFree = true;
        log('Quick Hands. That did not cost the swing.', 'system');
      } else {
        nextSide();
      }
      emit();
      return fight;
    }

    if (kind && kind.indexOf('doseally:') === 0) {
      var palDose = fight.ally;
      var palKey = kind.slice(9);
      var palDrug = W.PRODUCTS[palKey];
      if (!palDose || palDose.hp < 0) {
        log('Nobody beside you to dose.', 'system');
        emit();
        return fight;
      }
      if (!palDrug || !palDrug.effect || !palDrug.effect.heal) {
        log('That will not patch them.', 'system');
        emit();
        return fight;
      }
      var palDosed = G.State.useProduct(palKey);
      if (!palDosed.ok) {
        log(palDosed.msg, 'system');
        emit();
        return fight;
      }
      var palEf = palDosed.effect;
      var palFree = G.State.has('quickhands') && !me.doseFree;
      var palVeins = G.State.has('ironveins');
      if (palEf.odChance && Math.random() < palEf.odChance) {
        var palOd = 30;
        palDose.hp = Math.max(0, palDose.hp - palOd);
        log('OVERDOSE. The ' + palDosed.name + ' drops ' + palDose.name + ' for ' + palOd + '.', 'combat');
        if (!endIfDone()) nextSide();
        emit();
        return fight;
      }
      if (palEf.heal) {
        var palBefore = palDose.hp;
        palDose.hp = Math.min(palDose.maxHp, palDose.hp + palEf.heal);
        var palGot = palDose.hp - palBefore;
        if (palGot) {
          log(palDosed.name + ' brings back ' + palGot + ' HP on ' + palDose.name + '.', 'loot');
          note({ who: 'ally', kind: 'heal', dmg: palGot });
        }
      }
      if (!palDose.buffs) palDose.buffs = [];
      var palHigh = {
        key: palKey,
        name: palDosed.name,
        turns: (palEf.turns || 3) + (palVeins ? 1 : 0)
      };
      if (palEf.dmg) palHigh.dmg = palEf.dmg;
      if (palEf.crit) palHigh.crit = palEf.crit;
      if (palEf.dodge) palHigh.dodge = palEf.dodge;
      if (palEf.dr) palHigh.dr = palEf.dr;
      if (palEf.crash) palHigh.crash = palVeins ? Math.round(palEf.crash / 2) : palEf.crash;
      palDose.buffs.push(palHigh);
      log(palDose.name + ' takes a hit of ' + palDosed.name + '. ' + (palDosed.fx || ''), 'loot');
      if (palFree) {
        me.doseFree = true;
        log('Quick Hands. That hit was free.', 'system');
      } else {
        nextSide();
      }
      emit();
      return fight;
    }

    if (kind && kind.indexOf('dose:') === 0) {
      var doseKey = kind.slice(5);
      var drug = W.PRODUCTS[doseKey];
      if (!drug || !drug.effect) {
        log('Nothing in your pockets worth taking.', 'system');
        emit();
        return fight;
      }
      var dosed = G.State.useProduct(doseKey);
      if (!dosed.ok) {
        log(dosed.msg, 'system');
        emit();
        return fight;
      }
      var ef = dosed.effect;
      var freeDose = G.State.has('quickhands') && !me.doseFree;
      var veins = G.State.has('ironveins');
      if (ef.odChance && Math.random() < ef.odChance) {
        var od = 30;
        me.hp = Math.max(0, me.hp - od);
        log('OVERDOSE. The ' + dosed.name + ' drops ' + me.name + ' for ' + od + '.', 'combat');
        clingUnit(me);
        if (!endIfDone()) nextSide();
        emit();
        return fight;
      }
      if (ef.heal) {
        var beforeDose = me.hp;
        me.hp = Math.min(me.maxHp, me.hp + ef.heal);
        var gotDose = me.hp - beforeDose;
        if (gotDose) {
          log(dosed.name + ' brings back ' + gotDose + ' HP.', 'loot');
          note({ who: whoTag, kind: 'heal', dmg: gotDose });
        }
      }
      if (!me.buffs) me.buffs = [];
      var high = {
        key: doseKey,
        name: dosed.name,
        turns: (ef.turns || 3) + (veins ? 1 : 0)
      };
      if (ef.dmg) high.dmg = ef.dmg;
      if (ef.crit) high.crit = ef.crit;
      if (ef.dodge) high.dodge = ef.dodge;
      if (ef.dr) high.dr = ef.dr;
      if (ef.crash) high.crash = veins ? Math.round(ef.crash / 2) : ef.crash;
      me.buffs.push(high);
      log(me.name + ' takes a hit of ' + dosed.name + '. ' + (dosed.fx || ''), 'loot');
      if (ef.extraAction) log('The tweak leaves this swing.', 'loot');
      else if (freeDose) log('Quick Hands. That hit was free.', 'system');
      if (freeDose) me.doseFree = true;
      if (!(freeDose || ef.extraAction)) nextSide();
      emit();
      return fight;
    }

    if (kind === 'throw' || (typeof kind === 'string' && kind.indexOf('throw:') === 0)) {
      if (fight.fistsOnly) {
        log('The cage is fists only.', 'system');
        emit();
        return fight;
      }
      var askedToss = (typeof kind === 'string' && kind.indexOf('throw:') === 0) ? kind.slice(6) : '';
      var order = ['frag', 'molotov', 'c4'];
      var pick = null;
      var ti;
      if (askedToss && st.throwables && st.throwables[askedToss] > 0 && W.THROWABLES[askedToss]) pick = askedToss;
      else if (!askedToss) {
        for (ti = 0; ti < order.length; ti++) {
          if (st.throwables && st.throwables[order[ti]] > 0) { pick = order[ti]; break; }
        }
      }
      if (!pick || !target) {
        log(pick ? 'Nobody left to throw at.' : 'Nothing to throw.', 'system');
        emit();
        return fight;
      }
      var used = G.State.useThrowable(pick);
      if (!used.ok) { emit(); return fight; }
      var item = used.item;
      var tossed = rint(item.dmg[0], item.dmg[1]);
      if (item.burn) tossed += item.burn * 4;
      target.hp = Math.max(0, target.hp - tossed);
      var tidx = fight.enemies.indexOf(target);
      var burnN = item.burn || 0;
      note({ who: whoTag, foe: tidx, kind: 'boom', boom: pick, dmg: tossed, kill: target.hp <= 0, burn: burnN });
      log(me.name + ' throws a ' + item.name + ' into ' + target.name + ' for ' + tossed + '.', 'combat');
      fight.enemies.forEach(function (en, i) {
        if (en === target || en.hp <= 0) return;
        var splash = rint(item.splash[0], item.splash[1]);
        en.hp = Math.max(0, en.hp - splash);
        log(en.name + ' catches ' + splash + ' of it.', 'combat');
        note({
          who: whoTag, foe: i, kind: 'boom',
          boom: burnN ? 'molotov-edge' : 'splash',
          dmg: splash, kill: en.hp <= 0,
          burn: burnN ? Math.max(1, burnN - 1) : 0
        });
      });
      if (target.hp <= 0) log(target.name + ' goes down.', 'loot');
      if (!endIfDone()) nextSide();
      emit();
      return fight;
    }

    if (typeof kind === 'string' && kind.indexOf('draw:') === 0) {
      var wkey = kind.slice(5);
      var drawn = W.WEAPONS[wkey];
      if (fight.fistsOnly) {
        log('The cage is fists. Your weapon stays outside.', 'system');
        emit();
        return fight;
      }
      if (!drawn || !st.weapons || !st.weapons.owned || st.weapons.owned.indexOf(wkey) < 0) {
        log('That is not on you.', 'system');
        emit();
        return fight;
      }
      if ((st.weapons.equipped || 'fists') === wkey) {
        log(me.name + ' already has the ' + drawn.name + ' ready.', 'system');
        emit();
        return fight;
      }
      G.State.buyWeapon(wkey);
      log(me.name + ' draws the ' + drawn.name + '. The swing is still yours.', 'loot');
      emit();
      return fight;
    }

    if (kind === 'flee') {
      var chance = fleeChance(st);
      var pct = Math.round(chance * 100);
      if (Math.random() < chance) {
        fight.over = true;
        fight.result = 'flee';
        log(me.name + ' breaks clear (' + pct + '%).', 'system');
        note({ who: whoTag, kind: 'flee' });
      } else {
        log('You try to break away (' + pct + '%) and they cut you off.', 'combat');
        nextSide();
      }
      emit();
      return fight;
    }

    if (!target) {
      endIfDone();
      emit();
      return fight;
    }

    function swing() {
      var chambered = false;
      if (wep.ammo) {
        var baseNeed = wep.rounds || 1;
        var need = baseNeed;
        var gunKey = (st.weapons && st.weapons.equipped) || '';
        var sheet = (G.State.gunModSheet && W.WEAPONS[gunKey] === wep) ? G.State.gunModSheet(gunKey) : null;
        var useChamber = false;
        if (sheet) {
          if (baseNeed > 1 && sheet.save) need = Math.max(1, baseNeed - sheet.save);
          need += sheet.extraRound || 0;
          if (sheet.chamber && baseNeed <= 1 && !me.chamberSpent && need > 0) {
            need -= 1;
            useChamber = true;
          }
        }
        if (need > 0 && !G.State.spendAmmo(wep.ammo, need)) {
          var an = (W.AMMO[wep.ammo] && W.AMMO[wep.ammo].name) || 'rounds';
          log(me.name + ' — click. The ' + wep.name + ' wants ' + need + ' ' + an + '.', 'system');
          note({ who: whoTag, kind: 'miss' });
          return;
        }
        if (useChamber) {
          me.chamberSpent = true;
          chambered = true;
        }
        if (sheet && sheet.heat < 1) me.heatCut = sheet.heat;
      }
      var blocked = !!target.guard;
      var hit = playerStrike(wep, target);
      target.hp = Math.max(0, target.hp - hit.dmg);
      var idx = fight.enemies.indexOf(target);
      note({
        who: whoTag, foe: idx, kind: 'hit',
        dmg: hit.dmg, crit: hit.crit, kill: target.hp <= 0,
        blocked: blocked, ranged: wep.type !== 'melee',
        gun: wep.type !== 'melee' ? wep.type : '',
        tool: wep.type === 'melee' ? (bladeName(wep) ? 'blade' : 'blunt') : '',
        quiet: !!(wep && /silenc/i.test(wep.name || ''))
      });
      var verb = hit.execute ? 'FINISHES ' : (hit.edge ? 'OPENS ' : (hit.crit ? 'CRITS ' : (isGun(wep.type) ? 'shoots ' : 'hits ')));
      var left = '';
      if (wep.ammo) left = '  ' + G.State.ammoCount(wep.ammo) + ' left.';
      if (chambered) left = '  The pipe round.' + left;
      log(me.name + ' ' + verb + target.name + ' with ' + wep.name + ' for ' + hit.dmg + '.' + left, 'combat');
      if (target.hp <= 0) log(target.name + ' goes down.', 'loot');
    }

    swing();
    if (st.flags && st.flags.nextExtra) {
      st.flags.nextExtra = false;
      target = aim(me);
      if (target) {
        log('The jolt drives a second hit.', 'combat');
        swing();
      }
    }
    if (!endIfDone()) nextSide();
    emit();
    return fight;
  }

  function settle() {
    if (!fight) return null;
    if (fight.settled) return fight.settledResult || null;
    fight.settled = true;
    var data = fight;
    var out = null;
    try {
    var result = fight.result;
    var loot = 0;
    var xp = 0;
    var cred = 0;
    var heat = data.noHeat ? 0 : (data.extraHeat || 0);

    function personalHeat(unit, n) {
      if (data.noHeat) return 0;
      if (!unit || !unit.heatCut || unit.heatCut >= 1) return n;
      return n * unit.heatCut;
    }

    if (result === 'win') {
      data.enemies.forEach(function (e) {
        loot += W.roll(e.loot);
        xp += e.xp;
        if (!data.noHeat) {
          heat += e.heat;
          if (e.cop) heat += 0.35;
        }
        cred += e.boss ? 20 : 8;
      });
      if (data.flatGold > 0) loot = data.flatGold;
      else if ((data.purse || 1) > 1) loot = Math.round(loot * data.purse);
      if (data.partner && G.State.withPlayer) {
        var goldA = Math.ceil(loot / 2);
        var goldB = loot - goldA;
        var halfCred = Math.ceil(cred / 2);
        G.State.withPlayer(data.leadFocus || 0, function () {
          G.State.rewardFight({ gold: goldA, xp: xp, cred: halfCred, heat: personalHeat(data.player, heat), win: true, hp: Math.max(1, data.player.hp), armor: data.player.armor || 0, quiet: true });
        });
        G.State.withPlayer(data.partner.focus || 0, function () {
          G.State.rewardFight({ gold: goldB, xp: xp, cred: cred - halfCred, heat: personalHeat(data.partner, heat), win: true, hp: Math.max(1, data.partner.hp), armor: data.partner.armor || 0, quiet: true });
        });
        if (G.State.advanceHours) G.State.advanceHours(1);
      } else {
        G.State.rewardFight({ gold: loot, xp: xp, cred: cred, heat: personalHeat(data.player, heat), win: true, hp: data.player.hp, armor: data.player.armor || 0 });
      }
      if (data.onWin) data.onWin(data);
    } else if (result === 'lose') {
      var bust = false;
      data.enemies.forEach(function (e) { if (e && e.cop) bust = true; });
      var why = bust ? 'cop' : 'enemy';
      if (data.partner && G.State.withPlayer) {
        G.State.withPlayer(data.leadFocus || 0, function () {
          if (G.State.syncArmor) G.State.syncArmor(data.player.armor || 0);
          if (data.player.hp <= 0) G.State.downed(why, { noHeat: !!data.noHeat });
          else G.State.syncHp(data.player.hp);
        });
        G.State.withPlayer(data.partner.focus || 0, function () {
          if (G.State.syncArmor) G.State.syncArmor(data.partner.armor || 0);
          if (data.partner.hp <= 0) G.State.downed(why, { noHeat: !!data.noHeat });
          else G.State.syncHp(data.partner.hp);
        });
      } else {
        if (G.State.syncArmor) G.State.syncArmor(data.player.armor || 0);
        G.State.downed(why, { noHeat: !!data.noHeat });
      }
      if (data.onLose) data.onLose(data);
    } else if (result === 'flee') {
      function tuck(seat, unit) {
        function run() {
          if (!data.noHeat) G.State.addHeat(0.1);
          G.State.syncHp(unit.hp);
          if (G.State.syncArmor) G.State.syncArmor(unit.armor || 0);
        }
        if (G.State.withPlayer) G.State.withPlayer(seat, run);
        else run();
      }
      tuck(data.leadFocus || 0, data.player);
      if (data.partner) tuck(data.partner.focus || 1, data.partner);
    } else {
      if (G.State.withPlayer) G.State.withPlayer(data.leadFocus || 0, function () {
        G.State.syncHp(data.player.hp);
        if (G.State.syncArmor) G.State.syncArmor(data.player.armor || 0);
      });
      else {
        G.State.syncHp(data.player.hp);
        if (G.State.syncArmor) G.State.syncArmor(data.player.armor || 0);
      }
      if (data.partner && G.State.withPlayer) {
        G.State.withPlayer(data.partner.focus || 0, function () {
          G.State.syncHp(data.partner.hp);
          if (G.State.syncArmor) G.State.syncArmor(data.partner.armor || 0);
        });
      }
    }
    if (data.ally && G.State.syncEscort) G.State.syncEscort(data.ally.id, data.ally.hp, data.ally.armor);
    out = { result: result, loot: loot, xp: xp, cred: cred, heat: heat, data: data };
    data.settledResult = out;
    return out;
    } finally {
      if (fight === data) {
        listeners = [];
        fight = null;
      }
    }
  }

  function current() { return fight; }

  function onChange(fn) {
    listeners = bound ? [bound] : [];
    if (fn) listeners.push(fn);
  }

  function listen(fn) {
    if (fn && listeners.indexOf(fn) < 0) listeners.push(fn);
  }

  /* ------------------------------------------------------------- alley view */

  function rect(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function poseOf(id) {
    if (!VIEW.pose[id]) VIEW.pose[id] = { lunge: -1, flinch: -1, blood: 0, gun: -1, wounds: [] };
    if (!VIEW.pose[id].wounds) VIEW.pose[id].wounds = [];
    return VIEW.pose[id];
  }

  function wave(start) {
    if (start === undefined || start === null || start < 0) return 0;
    var u = (VIEW.t - start) / 0.32;
    if (u <= 0 || u >= 1) return 0;
    return Math.sin(u * Math.PI);
  }

  function foeSlot(i, n) {
    if (n <= 1) return 640;
    if (n === 2) return 490 + i * 220;
    var left = n > 3 ? 400 : 430;
    var right = 810;
    return left + i * ((right - left) / Math.max(1, n - 1));
  }

  function heroX(tag) {
    var joined = fight && fight.partner;
    var crew = fight && fight.ally;
    if (tag === 'ally') return joined ? 52 : 86;
    if (tag === 'pal') return crew ? 156 : 108;
    if (joined && crew) return 258;
    if (joined) return 236;
    return crew ? 210 : 168;
  }

  /* Brain meat. Green stays under red, and blue stays at or above green. */
  var GUT = ['#c45068', '#a83850', '#e07888', '#8e3048', '#d46878', '#b84860'];

  /* Brain chunks. They leave the body on a kill and bounce once before they stick. */
  function spawnGib(x, y, dir, n) {
    var i;
    for (i = 0; i < n; i++) {
      var ang = (Math.random() - 0.5) * 1.5;
      var spd = 130 + Math.random() * 260;
      VIEW.parts.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(ang) * spd * dir,
        vy: -120 - Math.random() * 260,
        life: 2.2 + Math.random() * 0.4,
        size: 8 + Math.floor(Math.random() * 6),
        col: GUT[Math.floor(Math.random() * GUT.length)],
        shade: '#f0b8c0',
        kind: Math.floor(Math.random() * 3),
        gib: true,
        bounced: false
      });
    }
  }

  /* A hit that does not kill leaves one of these on the living body. */
  function addWound(id, blocked) {
    var pose = poseOf(id);
    if (pose.wounds.length >= 8) pose.wounds.shift();
    pose.wounds.push({
      ox: (Math.random() - 0.5) * (blocked ? 16 : 34),
      oy: -48 - Math.random() * 78,
      kind: Math.floor(Math.random() * 3),
      s: blocked ? 18 : (22 + Math.floor(Math.random() * 14))
    });
  }

  function drawWounds(ctx, x, wounds) {
    if (!wounds || !wounds.length) return;
    var i, w, px, py, k;
    for (i = 0; i < wounds.length; i++) {
      w = wounds[i];
      px = Math.round(x + w.ox);
      py = Math.round(GROUND + w.oy);
      k = (w.kind || 0) % 3;
      if (k === 1) {
        rect(ctx, px - 6, py - 1, 12, 3, '#6e0010');
        rect(ctx, px - 5, py, 10, 2, '#c41018');
        rect(ctx, px - 2, py, 3, 1, '#f3e6dc');
      } else if (k === 2) {
        rect(ctx, px - 3, py - 3, 6, 6, '#6e0010');
        rect(ctx, px - 2, py - 2, 4, 4, '#c41018');
        rect(ctx, px - 1, py - 1, 2, 2, '#3a0008');
      } else {
        rect(ctx, px - 4, py - 3, 8, 6, '#c47880');
        rect(ctx, px - 2, py - 1, 4, 3, '#4a1820');
        rect(ctx, px - 1, py, 2, 2, '#1a080c');
      }
    }
  }

  /* Three lobes, a pale membrane, and a dark fold. Not a pink coil. */
  function drawGib(ctx, p) {
    var s = Math.max(8, Math.round(p.size));
    var k = (p.kind || 0) % 3;
    var meat = p.col || '#c45068';
    ctx.save();
    ctx.translate(Math.round(p.x + s * 0.5), Math.round(p.y + s * 0.5));
    ctx.rotate(k * (Math.PI / 2));
    ctx.imageSmoothingEnabled = false;
    function blob(x, y, w, h, col) {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    }
    if (k === 1) {
      blob(-5, -4, 7, 6, meat);
      blob(1, -6, 5, 7, '#e07888');
      blob(-2, 1, 6, 4, '#8e3048');
    } else if (k === 2) {
      blob(-6, -3, 8, 5, '#e07888');
      blob(-1, -5, 6, 8, meat);
      blob(2, 0, 4, 5, '#8e3048');
    } else {
      blob(-4, -5, 8, 6, meat);
      blob(-6, -1, 5, 5, '#a83850');
      blob(2, -2, 5, 6, '#e07888');
    }
    blob(-2, -2, 3, 2, '#f2c8c8');
    blob(-3, 0, 6, 1, '#5a1830');
    blob(0, -3, 1, 5, '#5a1830');
    ctx.restore();
  }

  /* The chunk after it has stuck: the same lobes, pressed flat on the asphalt. */
  function drawBrainStain(ctx, s) {
    var x = Math.round(s.x);
    var y = GROUND - 5;
    var w = Math.max(10, Math.round(s.w));
    rect(ctx, x, y, w, 3, '#8e3048');
    rect(ctx, x + 1, y - 3, Math.max(4, Math.round(w * 0.46)), 4, '#c45068');
    rect(ctx, x + Math.round(w * 0.38), y - 2, Math.max(4, Math.round(w * 0.42)), 3, '#e07888');
    rect(ctx, x + 2, y - 2, 3, 2, '#f2c8c8');
    rect(ctx, x + 2, y, Math.max(4, w - 4), 1, '#5a1830');
  }

  /* Keep flying heads when the particle list is trimmed. Gibs stay ordinary particles. */
  function trimParts() {
    if (VIEW.parts.length <= 760) return;
    var heads = [];
    var rest = [];
    var i;
    for (i = 0; i < VIEW.parts.length; i++) {
      if (VIEW.parts[i].head) heads.push(VIEW.parts[i]);
      else rest.push(VIEW.parts[i]);
    }
    var room = Math.max(0, 760 - heads.length);
    VIEW.parts = heads.concat(rest.slice(Math.max(0, rest.length - room)));
  }

  /* A drop is a streak of pixels along its velocity. */
  function drawBlood(ctx, p) {
    var vx = p.vx || 0;
    var vy = p.vy || 0;
    var spd = Math.sqrt(vx * vx + vy * vy);
    var ang = spd > 8 ? Math.atan2(vy, vx) : Math.PI / 2;
    var len = p.mist ? 3 : Math.max(8, Math.min(16, Math.round(5 + spd * 0.035)));
    var ux = Math.cos(ang);
    var uy = Math.sin(ang);
    var thick = p.mist ? 1 : (p.size >= 5 ? 3 : 2);
    var i;
    for (i = len; i >= 1; i--) {
      var t = i / len;
      var col = t > 0.6 ? '#2a0006' : (t > 0.25 ? (p.col || '#8e0612') : '#ff4a55');
      rect(ctx, p.x - ux * i, p.y - uy * i, thick, thick, col);
    }
    rect(ctx, p.x, p.y, thick, thick, p.mist ? '#ffb0b6' : '#ffd0d4');
  }

  /* Impact: one irregular stamp, plus a short tail in the direction of travel. */
  function leaveSplat(p) {
    var dir = (p.vx || 0) >= 0 ? 1 : -1;
    if (p.mist) {
      VIEW.stains.push({ x: p.x, y: GROUND - 1, w: 2, h: 1, a: 0.5 });
      return;
    }
    var big = p.size >= 5;
    var dots = [];
    var n = big ? 3 : 2;
    var i;
    var bh = big ? (8 + Math.floor(Math.random() * 3)) : (6 + Math.floor(Math.random() * 2));
    var bw = big ? (14 + p.size) : (8 + (p.size || 2));
    for (i = 0; i < n; i++) {
      dots.push({
        dx: Math.round((3 + Math.random() * (big ? 8 : 5)) * dir),
        dy: Math.round(-4 + Math.random() * 4),
        w: 4 + Math.floor(Math.random() * (big ? 3 : 2)),
        h: 3 + Math.floor(Math.random() * 2),
        col: Math.random() < 0.35 ? '#2a0006' : '#c41018'
      });
    }
    VIEW.stains.push({
      x: p.x - 4,
      y: GROUND - bh,
      w: bw,
      h: bh,
      a: big ? 0.95 : 0.84,
      tail: Math.round(Math.min(4, 2 + Math.abs(p.vx || 0) * 0.008)) * dir,
      dots: dots
    });
  }

  function pushBlood(x, y, vx, vy, life, size, splash) {
    VIEW.parts.push({
      x: x,
      y: y,
      vx: vx,
      vy: vy,
      life: life,
      size: size,
      col: Math.random() < 0.22 ? '#3a0008' : (Math.random() < 0.5 ? '#8e0612' : '#e01020'),
      blood: true,
      splash: !!splash
    });
  }

  /* Cropped avatar head, same 2x scale as the body. Light is top-left.
     The neck wound is the bottom edge before rotation: skin lip, meat, vertebra. */
  function drawSeveredHead(ctx, p) {
    var kit = p.look || THUG.thug;
    var spr = foeSprite(kit, false, true);
    var skin = (kit && kit.skin) || '#c2875c';
    var x = Math.round(p.x);
    var y = Math.round(p.y);
    rect(ctx, x + 8, GROUND - 4, 40, 5, 'rgba(0,0,0,0.45)');
    ctx.save();
    ctx.translate(x + 32, y + 36);
    ctx.rotate(Math.round((p.ang || 0) / (Math.PI / 2)) * Math.PI / 2);
    ctx.translate(-32, -36);
    var head = spr && G.Avatar.metrics(spr, 1).src(16, 0, 32, 34);
    ctx.imageSmoothingEnabled = !!(spr && spr.height > 90);
    if (spr) ctx.drawImage(spr, head.x, head.y, head.w, head.h, 0, 0, 64, 68);
    rect(ctx, 8, 62, 48, 3, skin);
    rect(ctx, 10, 64, 44, 2, P.shade(skin, 0.25));
    rect(ctx, 12, 66, 40, 6, '#1a0006');
    rect(ctx, 14, 66, 36, 2, '#e01020');
    rect(ctx, 24, 68, 16, 4, '#f3e6dc');
    rect(ctx, 28, 68, 8, 2, '#fff');
    rect(ctx, 16, 70, 4, 2, '#c41018');
    rect(ctx, 44, 69, 4, 2, '#8e0612');
    ctx.restore();
  }

  /* Head leaves the stump, tumbles, bounces once, then stays on the asphalt. */
  function severHead(x, dir, kit, blocked) {
    var spd = blocked ? 28 : 100;
    VIEW.parts.push({
      x: x - 16,
      y: GROUND - 140,
      vx: dir * (spd + Math.random() * 24),
      vy: blocked ? -24 : (-28 - Math.random() * 20),
      life: 8,
      head: true,
      look: kit || THUG.thug,
      spin: dir * (7 + Math.random() * 4),
      ang: 0,
      bounced: false,
      stuck: false
    });
    if (!VIEW.spurts) VIEW.spurts = [];
    VIEW.spurts.push({
      x: x + 6,
      y: GROUND - 78,
      dir: dir,
      life: blocked ? 0.35 : 0.85,
      acc: 0
    });
    var i;
    for (i = 0; i < (blocked ? 8 : 16); i++) {
      pushBlood(
        x + 6,
        GROUND - 78,
        dir * (40 + Math.random() * 150) + (Math.random() - 0.5) * 30,
        -90 - Math.random() * 200,
        0.35 + Math.random() * 0.4,
        Math.random() < 0.4 ? 3 : 2,
        false
      );
    }
  }

  function stepSpurts(dt) {
    if (!VIEW.spurts) return;
    var i, k;
    for (i = VIEW.spurts.length - 1; i >= 0; i--) {
      var s = VIEW.spurts[i];
      s.life -= dt;
      s.acc += dt;
      if (s.acc >= 0.05) {
        s.acc = 0;
        for (k = 0; k < 3; k++) {
          pushBlood(
            s.x + (Math.random() - 0.5) * 2,
            s.y,
            s.dir * (30 + Math.random() * 80) + (Math.random() - 0.5) * 36,
            -150 - Math.random() * 120,
            0.32 + Math.random() * 0.28,
            Math.random() < 0.5 ? 3 : 2,
            false
          );
        }
      }
      if (s.life <= 0) VIEW.spurts.splice(i, 1);
    }
  }

  /* Brain chunks only, and only when the hit kills. ranged stays so callers keep their signature. */
  function burst(x, y, dir, crit, blocked, ranged, kill) {
    if (!kill) return;
    var gibs = blocked ? 4 : (crit ? 12 : 8);
    spawnGib(x, y - 22, dir, gibs);
    trimParts();
    if (VIEW.stains.length > 260) VIEW.stains.splice(0, VIEW.stains.length - 260);
  }

  function pool(x) {
    spawnGib(x, GROUND - 58, Math.random() < 0.5 ? -1 : 1, 4);
  }

  function floater(x, y, text, col) {
    VIEW.floats.push({ x: x, y: y, text: text, col: col, life: 0.9 });
  }

  var DIRT = ['#3a3028', '#5a4636', '#6a5848', '#2a241c', '#4a4038', '#7a6858'];

  /* Blast on the asphalt. Light is top-left: pale crown, dark base.
     Dirt and embers leave the ground and arc outward. Not gibs. */
  function stampScorch(x, w) {
    if (!VIEW.scorches) VIEW.scorches = [];
    VIEW.scorches.push({ x: x, w: w });
    if (VIEW.scorches.length > 24) VIEW.scorches.shift();
  }

  function explode(x, kind) {
    kind = kind || 'frag';
    var big = kind === 'c4';
    var fire = kind === 'molotov' || kind === 'molotov-edge';
    var splash = kind === 'splash' || kind === 'molotov-edge';
    if (!VIEW.blasts) VIEW.blasts = [];
    if (kind === 'molotov') spreadFire(x);
    if (kind === 'molotov-edge') lightPatch(x);
    var span = splash ? 0.55 : (big ? 0.9 : 0.75);
    VIEW.blasts.push({ x: x, life: span, max: span, kind: kind });
    stampScorch(x, splash ? 40 : (big ? 96 : 70));
    var rocks = splash ? 18 : (big ? 40 : (fire ? 22 : 32));
    var embers = splash ? 14 : (fire ? 36 : (big ? 28 : 24));
    var smokes = splash ? 8 : (big ? 16 : 12);
    var i, ang, spd;
    for (i = 0; i < rocks; i++) {
      ang = -Math.PI + (i / rocks) * Math.PI;
      if (i % 5 === 0) ang = i % 2 === 0 ? 0.2 : Math.PI - 0.2;
      spd = (splash ? 90 : 140) + Math.random() * (big ? 280 : 200);
      VIEW.parts.push({
        x: x + (Math.random() - 0.5) * 6,
        y: GROUND - 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.75 + Math.random() * 0.45,
        size: 2 + Math.floor(Math.random() * (big ? 5 : 4)),
        col: DIRT[Math.floor(Math.random() * DIRT.length)],
        shade: '#d8c8b0',
        debris: true,
        bounced: false
      });
    }
    for (i = 0; i < embers; i++) {
      ang = -Math.PI + Math.random() * Math.PI;
      spd = 80 + Math.random() * (big ? 260 : 180);
      VIEW.parts.push({
        x: x + (Math.random() - 0.5) * 8,
        y: GROUND - 12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.5 + Math.random() * 0.35,
        size: 2,
        col: Math.random() < 0.35 ? '#fff6c0' : (fire ? '#ff4a1a' : '#ff9a1a'),
        shade: '#fff',
        debris: true,
        hot: true,
        bounced: false
      });
    }
    for (i = 0; i < smokes; i++) {
      VIEW.parts.push({
        x: x + (Math.random() - 0.5) * 18,
        y: GROUND - 24 - Math.random() * 10,
        vx: (Math.random() - 0.5) * 36,
        vy: -28 - Math.random() * 40,
        life: 0.9 + Math.random() * 0.5,
        size: 6 + Math.floor(Math.random() * (big ? 8 : 5)),
        col: Math.random() < 0.5 ? '#3a3438' : '#5a5458',
        shade: '#c8c4c0',
        smoke: true
      });
    }
    trimParts();
  }

  function drawDebris(ctx, p) {
    var x = Math.round(p.x);
    var y = Math.round(p.y);
    var s = p.size || 2;
    rect(ctx, x, y, s, s, p.col);
    rect(ctx, x, y, Math.max(1, s - (p.hot ? 0 : 1)), 1, p.shade || '#d8c8b0');
    if (!p.hot && s > 2) rect(ctx, x + s - 1, y + 1, 1, s - 1, '#1a1210');
  }

  /* Flames crawl out from the bottle, then stand on the asphalt. */
  function spreadFire(x) {
    if (!VIEW.fires) VIEW.fires = [];
    var spots = [0, -24, 24, -50, 50, -78, 78, -104, 104];
    var i;
    for (i = 0; i < spots.length; i++) {
      VIEW.fires.push({
        x: x + spots[i] + (Math.random() - 0.5) * 8,
        w: i < 3 ? 28 : 18,
        delay: Math.abs(spots[i]) * 0.0045,
        life: 2.8,
        max: 2.8
      });
    }
  }

  function lightPatch(x) {
    if (!VIEW.fires) VIEW.fires = [];
    VIEW.fires.push({ x: x, w: 26, delay: 0, life: 2.2, max: 2.2 });
  }

  function stepFires(dt) {
    if (!VIEW.fires) return;
    var i, f;
    for (i = VIEW.fires.length - 1; i >= 0; i--) {
      f = VIEW.fires[i];
      if (f.delay > 0) {
        f.delay -= dt;
        continue;
      }
      f.life -= dt;
      if (Math.random() < dt * 6) {
        VIEW.parts.push({
          x: f.x + (Math.random() - 0.5) * f.w,
          y: GROUND - 8,
          vx: (Math.random() - 0.5) * 24,
          vy: -50 - Math.random() * 80,
          life: 0.22 + Math.random() * 0.2,
          size: 2,
          col: Math.random() < 0.4 ? '#fff6c0' : '#ff6a1a',
          shade: '#fff',
          debris: true,
          hot: true,
          bounced: false
        });
      }
      if (f.life <= 0) VIEW.fires.splice(i, 1);
    }
    if (VIEW.fires.length > 80) VIEW.fires.splice(0, VIEW.fires.length - 80);
  }

  /* Pale tip, gold middle, red base. Light stays top-left. */
  function drawFires(ctx) {
    if (!VIEW.fires) return;
    var i, f, flick, h, a;
    var t = VIEW.t || 0;
    for (i = 0; i < VIEW.fires.length; i++) {
      f = VIEW.fires[i];
      if (f.delay > 0) continue;
      a = Math.max(0, Math.min(1, f.life / (f.max || 1)));
      flick = (Math.floor(t * 14) + i) % 3;
      h = 8 + flick * 5;
      ctx.globalAlpha = 0.4 + a * 0.6;
      rect(ctx, f.x - f.w / 2, GROUND - 3, f.w, 4, '#3a1008');
      rect(ctx, f.x - f.w / 2 + 2, GROUND - h, 5, h, '#ff4a1a');
      rect(ctx, f.x - 3, GROUND - h - 8 - flick * 2, 5, h + 6, '#ffcc00');
      rect(ctx, f.x + f.w / 2 - 8, GROUND - h + 2, 4, h - 2, '#ff6a1a');
      rect(ctx, f.x - 1, GROUND - h - 14 - flick * 3, 2, 5, '#fff6c0');
    }
    ctx.globalAlpha = 1;
  }

  function drawBurn(ctx, x, down) {
    var flick = Math.floor((VIEW.t || 0) * 14) % 3;
    if (down) {
      rect(ctx, x - 18, GROUND - 12 - flick * 2, 8, 12, '#ff4a1a');
      rect(ctx, x - 4, GROUND - 18 - flick * 3, 7, 16, '#ffcc00');
      rect(ctx, x + 8, GROUND - 10 - flick, 6, 10, '#ff6a1a');
      rect(ctx, x, GROUND - 24 - flick * 2, 2, 5, '#fff6c0');
      return;
    }
    rect(ctx, x - 14, GROUND - 30 - flick * 3, 5, 24, '#ff4a1a');
    rect(ctx, x - 5, GROUND - 54 - flick * 5, 6, 40, '#ff6a1a');
    rect(ctx, x + 7, GROUND - 26 - flick * 2, 4, 20, '#ff4a1a');
    rect(ctx, x - 2, GROUND - 68 - flick * 6, 3, 16, '#ffcc00');
    rect(ctx, x - 1, GROUND - 78 - flick * 4, 2, 6, '#fff6c0');
  }

  function stepBlasts(dt) {
    if (!VIEW.blasts) return;
    var i;
    for (i = VIEW.blasts.length - 1; i >= 0; i--) {
      VIEW.blasts[i].life -= dt;
      if (VIEW.blasts[i].life <= 0) VIEW.blasts.splice(i, 1);
    }
  }

  /* A finished blast: scorch, shock ring, round fireball, then smoke.
     Light is top-left, so the crown and the smoke's top edge stay pale. */
  function drawBlasts(ctx) {
    var i, b, u, fade, reach, rad, body, lift, hot;
    if (VIEW.scorches) {
      for (i = 0; i < VIEW.scorches.length; i++) {
        var sc = VIEW.scorches[i];
        rect(ctx, sc.x - sc.w / 2, GROUND - 3, sc.w, 4, '#1a1210');
        rect(ctx, sc.x - sc.w * 0.32, GROUND - 2, sc.w * 0.64, 2, '#2a2018');
        rect(ctx, sc.x - sc.w * 0.12, GROUND - 3, 4, 1, '#4a4038');
      }
    }
    if (!VIEW.blasts) return;
    for (i = 0; i < VIEW.blasts.length; i++) {
      b = VIEW.blasts[i];
      u = 1 - Math.max(0, b.life / b.max);
      fade = u < 0.62 ? 1 : Math.max(0, (1 - u) / 0.38);
      reach = b.kind === 'c4' ? 100 : ((b.kind === 'splash' || b.kind === 'molotov-edge') ? 40 : (b.kind === 'molotov' ? 76 : 64));
      rad = 16 + u * reach;
      body = rad * (0.62 + (1 - u) * 0.15);
      lift = 6 + u * (b.kind === 'molotov' ? 14 : 26);
      hot = b.kind === 'molotov' || b.kind === 'molotov-edge';
      ctx.globalAlpha = fade;
      rect(ctx, b.x - rad, GROUND - 5, rad * 2, 6, '#2a1808');
      rect(ctx, b.x - rad * 0.72, GROUND - 4, rad * 1.44, 3, '#ffcc00');
      rect(ctx, b.x - rad * 0.28, GROUND - 5, rad * 0.5, 2, '#fff6c0');
      rect(ctx, b.x - body, GROUND - lift - 18, body * 2, 24, hot ? '#c43a10' : '#e24a14');
      rect(ctx, b.x - body * 0.78, GROUND - lift - 36, body * 1.56, 22, '#ff6a1a');
      rect(ctx, b.x - body * 0.5, GROUND - lift - 52, body, 20, '#ffcc00');
      rect(ctx, b.x - body * 0.72, GROUND - lift - 40, 6, 4, '#fff6c0');
      if (u < 0.42) {
        ctx.globalAlpha = fade * (1 - u / 0.42);
        rect(ctx, b.x - body * 0.32, GROUND - lift - 46, body * 0.64, 22, '#fff6c0');
        rect(ctx, b.x - body * 0.12, GROUND - lift - 54, body * 0.22, 10, '#fff');
      }
      if (u > 0.18) {
        var smokeLift = (u - 0.18) * (b.kind === 'c4' ? 70 : 48);
        ctx.globalAlpha = fade * 0.85;
        rect(ctx, b.x - body * 0.85, GROUND - lift - 62 - smokeLift, body * 1.7, 20, '#2e2a2c');
        rect(ctx, b.x - body * 0.5, GROUND - lift - 80 - smokeLift, body, 18, '#4a4648');
        rect(ctx, b.x - body * 0.55, GROUND - lift - 84 - smokeLift, body * 0.35, 5, '#c8c4c0');
      }
    }
    ctx.globalAlpha = 1;
  }

  function puff(x, y, col) {
    var i;
    for (i = 0; i < 8; i++) {
      VIEW.parts.push({
        x: x, y: y,
        vx: (Math.random() - 0.5) * 70,
        vy: -20 - Math.random() * 50,
        life: 0.28,
        size: 2,
        col: col,
        blood: false
      });
    }
  }

  function isGun(type) {
    return type === 'pistol' || type === 'shotgun' || type === 'rifle' || type === 'smg';
  }

  function spark(x, y) {
    var i;
    for (i = 0; i < 4; i++) {
      VIEW.parts.push({
        x: x, y: y,
        vx: (Math.random() - 0.5) * 90,
        vy: (Math.random() - 0.5) * 90,
        life: 0.08,
        size: 2,
        col: '#ffe9a0',
        blood: false,
        nograv: true
      });
    }
  }

  /* A round leaves the muzzle and the hit lands when it arrives. */
  function spawnVolley(fromX, fromY, toX, toY, evt, onHit) {
    var type = evt.gun || 'pistol';
    var dir = toX >= fromX ? 1 : -1;
    var dx = toX - fromX;
    var dy = toY - fromY;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1;
    var speed = type === 'rifle' ? 2400 : (type === 'shotgun' ? 1100 : (type === 'smg' ? 1700 : 1600));
    var count = type === 'shotgun' ? 5 : (type === 'smg' ? 3 : 1);
    var len = type === 'rifle' ? 16 : (type === 'shotgun' ? 5 : 9);
    var col = type === 'shotgun' ? '#ffd36a' : (type === 'rifle' ? '#fff6c0' : '#d6ff2a');
    var base = Math.atan2(dy, dx);
    var i;
    for (i = 0; i < 6; i++) {
      VIEW.parts.push({
        x: fromX, y: fromY,
        vx: dir * (80 + Math.random() * 140),
        vy: (Math.random() - 0.5) * 70,
        life: 0.12 + Math.random() * 0.1,
        size: 3,
        col: i % 2 ? '#fff6c0' : '#ff9a1a',
        blood: false,
        nograv: true
      });
    }
    VIEW.parts.push({
      x: fromX, y: fromY, vx: -dir * 50, vy: -90,
      life: 0.4, size: 2, col: '#e6c15a', blood: false
    });
    for (i = 0; i < count; i++) {
      var spread = type === 'shotgun' ? (i - (count - 1) / 2) * 0.14 : (type === 'smg' ? (i - 1) * 0.03 : 0);
      var ang = base + spread;
      var vx = Math.cos(ang) * speed;
      var vy = Math.sin(ang) * speed;
      var aimX = toX;
      var aimY = toY;
      if (i !== 0 && type === 'shotgun') {
        aimX = toX + Math.cos(ang + Math.PI / 2) * ((i - 2) * 10);
        aimY = toY + (i - 2) * 8;
      }
      VIEW.shots.push({
        x: fromX,
        y: fromY,
        ox: fromX,
        oy: fromY,
        vx: vx,
        vy: vy,
        tx: aimX,
        ty: aimY,
        delay: type === 'smg' ? i * 0.05 : 0,
        life: dist / speed + 0.2,
        flash: 0.16,
        len: len,
        col: col,
        dir: vx >= 0 ? 1 : -1,
        onHit: i === 0 ? onHit : null
      });
    }
    var stagger = type === 'smg' ? (count - 1) * 0.05 : 0;
    return dist / speed + stagger + 0.08;
  }

  function stepShots(dt) {
    var i;
    for (i = VIEW.shots.length - 1; i >= 0; i--) {
      var s = VIEW.shots[i];
      if (s.delay > 0) {
        s.delay -= dt;
        continue;
      }
      if (s.flash > 0) s.flash -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      var left = s.tx - s.x;
      var up = s.ty - s.y;
      if ((left * s.vx + up * s.vy) <= 0 || s.life <= 0) {
        if (s.onHit) s.onHit(s);
        else spark(s.tx, s.ty);
        VIEW.shots.splice(i, 1);
      }
    }
  }

  function drawShots(ctx) {
    var i, k;
    for (i = 0; i < VIEW.shots.length; i++) {
      var s = VIEW.shots[i];
      if (s.delay > 0) continue;
      if (s.flash > 0) {
        ctx.globalAlpha = Math.max(0, Math.min(1, s.flash / 0.16));
        rect(ctx, s.ox + (s.dir > 0 ? 0 : -12), s.oy - 5, 14, 10, '#ff9a1a');
        rect(ctx, s.ox + (s.dir > 0 ? 3 : -7), s.oy - 3, 8, 6, '#fff6c0');
        rect(ctx, s.ox + (s.dir > 0 ? 5 : -3), s.oy - 1, 3, 3, '#fff');
        ctx.globalAlpha = 1;
      }
      var mag = Math.sqrt(s.vx * s.vx + s.vy * s.vy) || 1;
      var ux = s.vx / mag;
      var uy = s.vy / mag;
      for (k = 0; k < s.len; k += 2) {
        var px = s.x - ux * k;
        var py = s.y - uy * k;
        var hot = k < 3;
        rect(ctx, px - (hot ? 1 : 0), py - 1, hot ? 4 : 3, hot ? 3 : 2, hot ? '#fffef6' : s.col);
      }
    }
  }

  function hurtTag(evt) {
    if (evt.armor && !evt.dmg) return { text: 'ARMOR', col: '#9fd4ff' };
    return { text: (evt.crit ? 'CRIT ' : '-') + evt.dmg, col: '#ff2a2a' };
  }

  function playEvt(evt) {
    var n = fight && fight.enemies ? fight.enemies.length : 1;
    var fx = foeSlot(evt.foe || 0, n);
    var attacker = evt.who === 'pal' ? 'pal' : (evt.who === 'ally' ? 'ally' : 'you');
    var ax = heroX(attacker);
    if (evt.kind === 'hit' && (evt.who === 'you' || evt.who === 'pal' || evt.who === 'ally')) {
      poseOf(attacker).lunge = VIEW.t;
      var foeId = evt.foe || 0;
      if (isGun(evt.gun)) {
        poseOf(attacker).gun = VIEW.t;
        poseOf(attacker).gunType = evt.gun;
        var fly = spawnVolley(ax + 40, GROUND - 50, fx - 6, GROUND - 42, evt, function () {
          var pose = poseOf('f' + foeId);
          pose.flinch = VIEW.t;
          if (evt.kill) {
            burst(fx, GROUND - 90, 1, evt.crit, evt.blocked, true, true);
            pool(fx);
            var shotFoe = fight && fight.enemies && fight.enemies[foeId];
            severHead(fx, 1, THUG[(shotFoe && shotFoe.key) || 'thug'] || THUG.thug, evt.blocked);
          } else {
            addWound('f' + foeId, evt.blocked);
          }
          floater(fx, GROUND - 186, (evt.crit ? 'CRIT ' : '-') + evt.dmg, evt.crit ? '#ffcc00' : '#ffd0d4');
          VIEW.shake = evt.crit ? 9 : (evt.blocked ? 2 : 5);
        });
        VIEW.busyUntil = Math.max(VIEW.busyUntil, VIEW.t + Math.max(0.32, fly));
      } else {
        poseOf('f' + foeId).flinch = VIEW.t;
        if (evt.kill) {
          burst(fx, GROUND - 90, 1, evt.crit, evt.blocked, evt.ranged, true);
          pool(fx);
          var meleeFoe = fight && fight.enemies && fight.enemies[foeId];
          severHead(fx, 1, THUG[(meleeFoe && meleeFoe.key) || 'thug'] || THUG.thug, evt.blocked);
        } else {
          addWound('f' + foeId, evt.blocked);
        }
        floater(fx, GROUND - 86, (evt.crit ? 'CRIT ' : '-') + evt.dmg, evt.crit ? '#ffcc00' : '#ffd0d4');
        VIEW.shake = evt.crit ? 9 : (evt.blocked ? 2 : 5);
      }
    } else if (evt.kind === 'hit' && evt.who === 'foe') {
      var foeKey = evt.foe || 0;
      var victim = evt.victim === 'pal' ? 'pal' : (evt.victim === 'ally' ? 'ally' : 'you');
      var vx = heroX(victim);
      poseOf('f' + foeKey).lunge = VIEW.t;
      if (isGun(evt.gun)) {
        poseOf('f' + foeKey).gun = VIEW.t;
        poseOf('f' + foeKey).gunType = evt.gun;
        var foeFly = spawnVolley(fx - 18, GROUND - 46, vx + 28, GROUND - 48, evt, function () {
          poseOf(victim).flinch = VIEW.t;
          if (evt.kill) {
            burst(vx, GROUND - 46, -1, evt.crit, evt.blocked, true, true);
            pool(vx);
          } else {
            addWound(victim, evt.blocked);
          }
          floater(vx, GROUND - 90, hurtTag(evt).text, hurtTag(evt).col);
          VIEW.shake = evt.crit ? 10 : 6;
        });
        VIEW.busyUntil = Math.max(VIEW.busyUntil, VIEW.t + Math.max(0.32, foeFly));
      } else {
        poseOf(victim).flinch = VIEW.t;
        if (evt.kill) {
          burst(vx, GROUND - 46, -1, evt.crit, evt.blocked, evt.ranged, true);
          pool(vx);
        } else {
          addWound(victim, evt.blocked);
        }
        floater(vx, GROUND - 90, hurtTag(evt).text, hurtTag(evt).col);
        VIEW.shake = evt.crit ? 10 : 6;
      }
    } else if (evt.kind === 'boom') {
      var boomX = foeSlot(evt.foe || 0, n);
      var boomId = evt.foe || 0;
      poseOf('f' + boomId).flinch = VIEW.t;
      if (evt.kill) {
        pool(boomX);
        var boomFoe = fight && fight.enemies && fight.enemies[boomId];
        severHead(boomX, 1, THUG[(boomFoe && boomFoe.key) || 'thug'] || THUG.thug, false);
      } else {
        addWound('f' + boomId, false);
      }
      explode(boomX, evt.boom || 'frag');
      if (evt.burn && fight && fight.enemies && fight.enemies[boomId]) {
        var lit = fight.enemies[boomId];
        lit.burn = Math.max(lit.burn || 0, evt.burn);
        if (lit.hp > 0) log(lit.name + ' catches fire.', 'combat');
      }
      floater(boomX, GROUND - 150, '-' + evt.dmg, (evt.boom === 'molotov' || evt.boom === 'molotov-edge') ? '#ff9a1a' : '#ffcc00');
      VIEW.shake = evt.boom === 'c4' ? 14 : (evt.boom === 'splash' ? 4 : 10);
    } else if (evt.kind === 'guard') {
      var gx = (evt.who === 'you' || evt.who === 'pal' || evt.who === 'ally') ? heroX(evt.who === 'ally' ? 'ally' : (evt.who === 'pal' ? 'pal' : 'you')) : fx;
      floater(gx, GROUND - 84, 'guard', '#c8d8f0');
      puff(gx, GROUND - 44, '#d0d4dc');
    } else if (evt.kind === 'heal') {
      var hx = heroX(evt.who === 'ally' ? 'ally' : (evt.who === 'pal' ? 'pal' : 'you'));
      floater(hx, GROUND - 88, '+' + evt.dmg, '#00ff66');
      puff(hx, GROUND - 50, '#7dffa8');
    } else if (evt.kind === 'flee') {
      floater(heroX(evt.who === 'ally' ? 'ally' : (evt.who === 'pal' ? 'pal' : 'you')), GROUND - 88, 'out', '#ffcc00');
    }
  }

  function ingest(f) {
    if (!VIEW || !f || !f.fx) return;
    var fresh = [];
    var i;
    for (i = 0; i < f.fx.length; i++) {
      if (f.fx[i].id > VIEW.seen) fresh.push(f.fx[i]);
    }
    if (!fresh.length) return;
    VIEW.seen = fresh[fresh.length - 1].id;
    for (i = 0; i < fresh.length; i++) {
      VIEW.queue.push({ at: VIEW.t + i * 0.42, evt: fresh[i], played: false });
    }
    VIEW.busyUntil = Math.max(VIEW.busyUntil, VIEW.t + fresh.length * 0.42 + 0.22);
  }

  function stepParts(dt) {
    stepShots(dt);
    stepSpurts(dt);
    stepBlasts(dt);
    stepFires(dt);
    var i, k;
    for (i = VIEW.parts.length - 1; i >= 0; i--) {
      var p = VIEW.parts[i];
      if (p.head && p.stuck) {
        p.vx = 0;
        p.vy = 0;
        p.spin = 0;
        p.ang = 0;
        p.y = GROUND - 30;
      } else {
        if (!p.nograv) p.vy += (p.smoke ? 36 : (p.mist ? 200 : 720)) * dt;
        if (p.mist) p.vx *= Math.pow(0.35, dt);
        if (p.smoke) p.vx *= Math.pow(0.55, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
      }
      if (p.head) {
        if (p.x < 4) { p.x = 4; p.vx = Math.max(0, p.vx); }
        if (p.x > CW - 24) { p.x = CW - 24; p.vx = Math.min(0, p.vx); }
        if (!p.stuck) {
          p.ang += p.spin * dt;
          if (p.y >= GROUND - 30 && p.vy > 0) {
            p.y = GROUND - 30;
            if (!p.bounced) {
              p.vy = -p.vy * 0.32;
              p.vx *= 0.35;
              p.spin *= -0.55;
              p.bounced = true;
              leaveSplat({ x: p.x + 6, y: GROUND, vx: p.vx, vy: p.vy, size: 5, mist: false });
            } else {
              p.stuck = true;
              p.vx = 0;
              p.vy = 0;
              p.spin = 0;
              p.ang = 0;
              p.y = GROUND - 30;
              p.life = 8;
            }
          }
        }
      } else if (p.gib && p.y >= GROUND - p.size && p.vy > 0) {
        p.y = GROUND - p.size;
        if (!p.bounced) {
          p.vy = -p.vy * 0.38;
          p.vx *= 0.55;
          p.bounced = true;
          VIEW.stains.push({ x: p.x, y: GROUND - 3, w: p.size + 4, h: 3, a: 0.8, brain: true });
        } else {
          VIEW.stains.push({
            x: p.x - 1,
            y: GROUND - Math.max(4, p.size - 1),
            w: p.size + 3,
            h: Math.max(4, p.size - 1),
            a: 0.92,
            brain: true
          });
          p.life = 0;
        }
      } else if (p.smoke && p.y >= GROUND - 6) {
        p.y = GROUND - 10;
        p.vy = -12;
      } else if (p.debris && p.y >= GROUND - p.size && p.vy > 0) {
        p.y = GROUND - p.size;
        if (!p.bounced) {
          p.vy = -Math.abs(p.vy) * 0.4;
          p.vx *= 0.7;
          p.bounced = true;
        } else {
          p.life = 0;
        }
      } else if (p.blood && p.y >= GROUND - 1 && p.vy > 0) {
        p.y = GROUND - 1;
        leaveSplat(p);
        if (!p.splash && !p.mist && p.size >= 4 && p.vy > 90) {
          for (k = 0; k < 3; k++) {
            pushBlood(
              p.x,
              GROUND - 2,
              p.vx * 0.2 + (Math.random() - 0.5) * 150,
              -36 - Math.random() * 80,
              0.18 + Math.random() * 0.16,
              2,
              true
            );
          }
        }
        p.life = 0;
      }
      if (p.life <= 0 && !(p.head && p.stuck)) VIEW.parts.splice(i, 1);
    }
    trimParts();
    if (VIEW.stains.length > 260) VIEW.stains.splice(0, VIEW.stains.length - 260);
    for (i = VIEW.floats.length - 1; i >= 0; i--) {
      VIEW.floats[i].y -= 32 * dt;
      VIEW.floats[i].life -= dt;
      if (VIEW.floats[i].life <= 0) VIEW.floats.splice(i, 1);
    }
    if (VIEW.shake) {
      VIEW.shake *= Math.pow(0.04, dt);
      if (VIEW.shake < 0.25) VIEW.shake = 0;
    }
    var wet = !!(G.State.isRaining && G.State.isRaining());
    if (typeof VIEW.wetness !== 'number') VIEW.wetness = 0;
    VIEW.wetness += ((wet ? 1 : 0) - VIEW.wetness) * Math.min(1, dt * 1.6);
    if (VIEW.wetness < 0.001) VIEW.wetness = 0;
    if (wet) ensureFightPuddles();
    stepFightPuddles(dt, wet);
    if (wet && VIEW.rain.length < 42) {
      while (VIEW.rain.length < 42) {
        VIEW.rain.push({
          x: Math.random() * CW,
          y: Math.random() * CH,
          len: 7 + Math.random() * 9,
          spd: 240 + Math.random() * 160
        });
      }
    }
    for (i = VIEW.rain.length - 1; i >= 0; i--) {
      var r = VIEW.rain[i];
      var prevY = r.y;
      r.y += r.spd * dt;
      r.x -= 36 * dt;
      if (wet && VIEW.puddles) {
        var pi;
        var pud;
        for (pi = 0; pi < VIEW.puddles.length; pi++) {
          pud = VIEW.puddles[pi];
          if (prevY < pud.y && r.y >= pud.y && Math.abs(r.x - pud.x) <= pud.w * 0.55) {
            fightSplash(pud);
            break;
          }
        }
      }
      if (r.y > CH) {
        if (wet) { r.y = -10; r.x = Math.random() * CW; }
        else VIEW.rain.splice(i, 1);
      }
    }
    stepFightSplashes(dt);
    syncDeathPools();
    stepDeathPools(dt);
  }

  function ensureDeathPool(id, x, wide) {
    if (!VIEW.pools) VIEW.pools = [];
    var i;
    for (i = 0; i < VIEW.pools.length; i++) {
      if (VIEW.pools[i].id === id) return;
    }
    VIEW.pools.push({
      id: id,
      x: x,
      y: GROUND + 1,
      t: 0,
      dur: wide ? 1.75 : 1.45,
      maxW: (wide ? 96 : 70) + Math.floor(Math.random() * 18),
      maxH: (wide ? 16 : 13) + Math.floor(Math.random() * 4),
      lobes: [
        { dx: -0.24, dy: 0.18, sx: 0.44, sy: 0.64 },
        { dx: 0.3, dy: -0.1, sx: 0.36, sy: 0.52 },
        { dx: 0.04, dy: 0.34, sx: 0.48, sy: 0.42 }
      ]
    });
  }

  function syncDeathPools() {
    if (!VIEW || !fight) return;
    var n;
    var i;
    if (fight.player && fight.player.hp <= 0) ensureDeathPool('you', heroX('you'), false);
    if (fight.partner && fight.partner.hp <= 0) ensureDeathPool('pal', heroX('pal'), false);
    if (fight.ally && fight.ally.hp <= 0) ensureDeathPool('ally', heroX('ally'), false);
    n = fight.enemies ? fight.enemies.length : 0;
    for (i = 0; i < n; i++) {
      if (fight.enemies[i] && fight.enemies[i].hp <= 0) ensureDeathPool('e' + i, foeSlot(i, n) - 6, true);
    }
  }

  function stepDeathPools(dt) {
    if (!VIEW || !VIEW.pools) return;
    var i;
    for (i = 0; i < VIEW.pools.length; i++) {
      if (VIEW.pools[i].t < VIEW.pools[i].dur) VIEW.pools[i].t += dt;
    }
  }

  function blob(ctx, cx, cy, w, h, col) {
    var hh = Math.max(1, Math.round(h / 2));
    var hw = Math.max(1, Math.round(w / 2));
    var y;
    var u;
    var half;
    for (y = -hh; y <= hh; y++) {
      u = y / hh;
      half = Math.max(1, Math.round(hw * Math.sqrt(Math.max(0, 1 - u * u))));
      rect(ctx, cx - half, cy + y, half * 2, 1, col);
    }
  }

  function drawDeathPools(ctx) {
    if (!VIEW || !VIEW.pools || !VIEW.pools.length) return;
    var i;
    var p;
    var k;
    var grow;
    var w;
    var h;
    var j;
    var lobe;
    ctx.save();
    ctx.globalAlpha = 1;
    for (i = 0; i < VIEW.pools.length; i++) {
      p = VIEW.pools[i];
      k = Math.min(1, p.t / p.dur);
      grow = k < 0.4 ? (k / 0.4) * 0.7 : 0.7 + ((k - 0.4) / 0.6) * 0.3;
      w = Math.max(8, p.maxW * grow);
      h = Math.max(4, p.maxH * grow);
      blob(ctx, p.x, p.y, w + 8, h + 4, '#140004');
      blob(ctx, p.x, p.y, w, h, '#5a000c');
      blob(ctx, p.x - 1, p.y - 1, Math.max(6, w * 0.7), Math.max(3, h * 0.6), '#9a1018');
      for (j = 0; j < p.lobes.length; j++) {
        lobe = p.lobes[j];
        blob(ctx, p.x + w * lobe.dx, p.y + h * lobe.dy, w * lobe.sx, h * lobe.sy, j === 2 ? '#3a0008' : '#7a0812');
      }
      blob(ctx, p.x - w * 0.05, p.y - 1, Math.max(4, w * (0.26 + (1 - grow) * 0.22)), Math.max(2, h * 0.34), '#d42834');
      rect(ctx, p.x - w * 0.1, p.y - h * 0.3, Math.max(2, w * 0.14), 1, '#ffd0d4');
    }
    ctx.restore();
  }

  function ensureFightPuddles() {
    if (VIEW.puddles && VIEW.puddles.length) return;
    VIEW.puddles = [];
    VIEW.splashes = [];
    var spots = [
      { x: 90, y: GROUND + 4 },
      { x: 210, y: GROUND + 14 },
      { x: 340, y: GROUND + 6 },
      { x: 480, y: GROUND + 16 },
      { x: 600, y: GROUND + 5 },
      { x: 730, y: GROUND + 13 },
      { x: 820, y: GROUND + 8 }
    ];
    var i;
    for (i = 0; i < spots.length; i++) {
      VIEW.puddles.push({
        x: spots[i].x,
        y: spots[i].y,
        w: 16 + (i % 3) * 6,
        h: 4 + (i % 2) * 2,
        phase: i * 1.1,
        rings: [],
        acc: i * 0.17,
        wasWet: false
      });
    }
  }

  function fightSplash(p) {
    if (!VIEW.splashes) VIEW.splashes = [];
    if (p.rings.length < 3) p.rings.push({ age: 0 });
    var n = 2 + (Math.random() < 0.45 ? 1 : 0);
    var i;
    for (i = 0; i < n; i++) {
      if (VIEW.splashes.length > 28) return;
      VIEW.splashes.push({
        x: p.x + (Math.random() - 0.5) * p.w * 0.7,
        y: p.y + p.h * 0.35,
        vx: (Math.random() - 0.5) * 42,
        vy: -32 - Math.random() * 46,
        life: 0.26 + Math.random() * 0.12,
        max: 0.38
      });
    }
  }

  function stepFightPuddles(dt, wet) {
    if (!VIEW.puddles) return;
    var i;
    var p;
    var k;
    for (i = 0; i < VIEW.puddles.length; i++) {
      p = VIEW.puddles[i];
      if (!p.rings) p.rings = [];
      if (wet && !p.wasWet) {
        p.wasWet = true;
        p.rings.push({ age: (i % 4) * 0.1 });
      }
      if (!wet) p.wasWet = false;
      if (wet) {
        p.acc = (p.acc || 0) + dt;
        if (p.acc >= 1.1 + (i % 3) * 0.25) {
          p.acc = 0;
          if (p.rings.length < 3) p.rings.push({ age: 0 });
        }
      }
      for (k = p.rings.length - 1; k >= 0; k--) {
        p.rings[k].age += dt;
        if (p.rings[k].age > 0.7) p.rings.splice(k, 1);
      }
    }
  }

  function stepFightSplashes(dt) {
    if (!VIEW.splashes) return;
    var i;
    var s;
    for (i = VIEW.splashes.length - 1; i >= 0; i--) {
      s = VIEW.splashes[i];
      s.life -= dt;
      s.vy += 260 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life <= 0) VIEW.splashes.splice(i, 1);
    }
  }

  function drawFightPuddles(ctx) {
    if (!VIEW.puddles) return;
    var wet = !!(G.State.isRaining && G.State.isRaining());
    var show = wet ? Math.max(VIEW.wetness || 0, 0.9) : (VIEW.wetness || 0);
    if (show < 0.02) return;
    var i;
    var p;
    var w;
    var h;
    ctx.save();
    for (i = 0; i < VIEW.puddles.length; i++) {
      p = VIEW.puddles[i];
      w = p.w;
      h = p.h;
      ctx.globalAlpha = show * 0.9;
      ctx.fillStyle = '#16304a';
      ctx.fillRect(p.x - Math.floor(w / 2) + 1, p.y, w - 2, h);
      ctx.fillRect(p.x - Math.floor(w / 2), p.y + 1, w, Math.max(2, h - 2));
      ctx.globalAlpha = show * 0.7;
      ctx.fillStyle = '#d5e8ff';
      ctx.fillRect(p.x - Math.floor(w / 2) + 3, p.y + 1, Math.max(2, w - 8), 1);
      ctx.globalAlpha = show * 0.55;
      ctx.fillStyle = '#7eb0e0';
      ctx.fillRect(p.x - Math.floor(w / 4), p.y + 2, Math.max(2, Math.floor(w / 2)), 1);
    }
    ctx.restore();
  }

  function drawFightPuddleFx(ctx) {
    var wet = !!(G.State.isRaining && G.State.isRaining());
    var show = wet ? Math.max(VIEW.wetness || 0, 0.9) : (VIEW.wetness || 0);
    if ((show < 0.02 && !(VIEW.splashes && VIEW.splashes.length)) || (!VIEW.puddles && !(VIEW.splashes && VIEW.splashes.length))) return;
    var i;
    var p;
    var k;
    var ring;
    var grow;
    var rw;
    var rh;
    var y;
    var s;
    ctx.save();
    if (VIEW.puddles) {
      for (i = 0; i < VIEW.puddles.length; i++) {
        p = VIEW.puddles[i];
        if (!p.rings) continue;
        y = p.y + Math.floor(p.h / 2);
        for (k = 0; k < p.rings.length; k++) {
          ring = p.rings[k];
          grow = Math.min(1, ring.age / 0.62);
          ctx.globalAlpha = (1 - grow) * 0.95;
          ctx.fillStyle = '#eaf4ff';
          rw = Math.max(4, Math.round(p.w * (0.3 + grow)));
          rh = Math.max(2, Math.round((p.h + 3) * (0.4 + grow)));
          var dots = 8;
          var a;
          var ang;
          for (a = 0; a < dots; a++) {
            ang = (a / dots) * Math.PI * 2;
            ctx.fillRect(
              Math.round(p.x + Math.cos(ang) * (rw / 2)),
              Math.round(y + Math.sin(ang) * rh),
              1,
              1
            );
          }
          if (grow < 0.7) {
            ctx.fillRect(Math.round(p.x - 3), Math.round(y - rh - 2 - grow * 4), 1, 1);
            ctx.fillRect(Math.round(p.x + 1), Math.round(y - rh - 4 - grow * 5), 1, 1);
            ctx.fillRect(Math.round(p.x + 4), Math.round(y - rh - 1 - grow * 3), 1, 1);
          }
        }
      }
    }
    if (VIEW.splashes) {
      ctx.fillStyle = '#e7f2ff';
      for (i = 0; i < VIEW.splashes.length; i++) {
        s = VIEW.splashes[i];
        ctx.globalAlpha = Math.max(0, s.life / s.max);
        ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
      }
    }
    ctx.restore();
  }

  function stageOf() {
    if (fight && fight.fistsOnly) return { plate: 'cage' };
    var n = ((fight && fight.label) || '').toLowerCase();
    if (/harbor|dock|pier/.test(n)) return { plate: 'harbor' };
    if (/industrial|ironwood|wheel|warehouse|chop|yard|garage/.test(n)) return { plate: 'yard' };
    if (/airport|int'l|intl|terminal/.test(n)) return { plate: 'air' };
    if (/roof/.test(n)) return { plate: 'roof' };
    if (/suburb/.test(n)) return { plate: 'suburb' };
    if (/hall|precinct|buy-bust|hospital|financial|mansion/.test(n)) return { plate: 'civic' };
    if (/velvet|casino|royale|club/.test(n)) return { block: ['club', 'casino', 'brick'] };
    if (/downtown|project|seventh|turf|beef|crew|street|market|block/.test(n)) return { block: ['brick', 'market', 'brown'] };
    return { plate: 'alley' };
  }

  var FIGHT_WALL = {
    brick: '#6a4038',
    brown: '#5c4638',
    market: '#8a5a3a',
    club: '#4a1830',
    casino: '#3a1428'
  };

  function paintFightSky(ctx, kind) {
    var top = '#070614';
    var mid = '#1a1430';
    var low = '#3a2848';
    if (kind === 'suburb' || kind === 'air') { top = '#2a4880'; mid = '#6a98c8'; low = '#e8c8a8'; }
    else if (kind === 'harbor') { top = '#142038'; mid = '#2a4868'; low = '#6a8aa0'; }
    else if (kind === 'civic') { top = '#1a2848'; mid = '#4a6078'; low = '#a8b0b8'; }
    else if (kind === 'yard') { top = '#1a1814'; mid = '#3a3428'; low = '#6a5848'; }
    else if (kind === 'cage') { top = '#140810'; mid = '#2a1018'; low = '#4a1828'; }
    else if (kind === 'roof') { top = '#070614'; mid = '#12102a'; low = '#2a2050'; }
    rect(ctx, 0, 0, CW, 70, top);
    rect(ctx, 0, 70, CW, 70, mid);
    rect(ctx, 0, 140, CW, GROUND, low);
    if (kind === 'suburb' || kind === 'air' || kind === 'harbor' || kind === 'civic') {
      rect(ctx, 640, 28, 36, 36, '#ffb060');
      rect(ctx, 648, 36, 14, 14, '#fff6d8');
    } else {
      var s;
      for (s = 0; s < 28; s++) rect(ctx, (s * 97) % CW, 8 + (s * 37) % 64, 2, 2, '#fff8dc');
    }
    if (kind !== 'cage' && kind !== 'air') {
      var x;
      for (x = 0; x < CW; x += 8) {
        var bh = 18 + ((x * 3) % 36);
        rect(ctx, x, 148 - bh, 8, bh, kind === 'suburb' ? '#5a6878' : '#1a1228');
      }
    }
  }

  function paintFightGround(ctx, kind) {
    var y = GROUND - 8;
    var i;
    if (kind === 'harbor') {
      rect(ctx, 0, y, CW, 18, '#6a5a48');
      rect(ctx, 0, y + 18, CW, CH - y - 18, '#1a4868');
      for (i = 0; i < CW; i += 28) rect(ctx, i, y + 26, 14, 2, '#9ec4d8');
      return;
    }
    if (kind === 'cage') {
      rect(ctx, 0, y, CW, CH - y, '#2a1818');
      rect(ctx, 48, y, CW - 96, 4, '#c9a24a');
      return;
    }
    if (kind === 'air') {
      rect(ctx, 0, y, CW, CH - y, '#2a2e32');
      for (i = 0; i < CW; i += 40) rect(ctx, i, GROUND + 10, 18, 4, '#f0c040');
      return;
    }
    if (kind === 'suburb') {
      rect(ctx, 0, y, CW, 16, '#3e7a3a');
      rect(ctx, 0, y + 16, CW, CH - y - 16, '#3a342c');
      return;
    }
    if (kind === 'roof') {
      rect(ctx, 0, y, CW, CH - y, '#3a3a44');
      for (i = 0; i < CW; i += 24) rect(ctx, i, y, 2, CH - y, '#2a2a32');
      return;
    }
    rect(ctx, 0, y, CW, 18, '#2a2430');
    for (i = 0; i < CW; i += 48) {
      rect(ctx, i, y, 2, 18, '#1e1a24');
      rect(ctx, i + 4, y + 3, 36, 6, '#322c38');
    }
    rect(ctx, 0, y + 16, CW, 4, '#514838');
    rect(ctx, 0, GROUND + 12, CW, CH - GROUND - 12, '#121018');
    for (i = 12; i < CW; i += 48) rect(ctx, i, GROUND + 22, 22, 3, '#c9a24a');
  }

  function paintStorefronts(ctx, faces) {
    var n = faces.length;
    var slot = CW / n;
    var i;
    for (i = 0; i < n; i++) {
      var x = Math.round(i * slot);
      var w = Math.ceil(slot) + 1;
      var wall = FIGHT_WALL[faces[i]] || '#6a4038';
      var top = 86;
      rect(ctx, x, top - 16, w, 18, '#241820');
      rect(ctx, x, top, w, GROUND - 8 - top, wall);
      var by;
      for (by = top + 12; by < GROUND - 24; by += 16) {
        var shift = ((by / 16) | 0) % 2 ? 18 : 0;
        var bx;
        for (bx = shift; bx < w - 8; bx += 36) rect(ctx, x + bx, by, 16, 2, 'rgba(0,0,0,0.22)');
      }
      rect(ctx, x + 18, top + 22, 40, 30, '#9ec4d8');
      rect(ctx, x + w - 62, top + 22, 40, 30, '#9ec4d8');
      rect(ctx, x + 36, top + 22, 3, 30, '#241820');
      rect(ctx, x + w - 44, top + 22, 3, 30, '#241820');
      var aw = faces[i] === 'club' ? '#ff2a6a' : (faces[i] === 'casino' ? '#ffcc00' : '#c45a3a');
      rect(ctx, x + 10, top + 62, w - 20, 12, aw);
      var dx = x + Math.round(w / 2) - 16;
      rect(ctx, dx, GROUND - 70, 32, 62, '#1a1218');
      rect(ctx, dx + 22, GROUND - 40, 4, 4, '#f0c850');
    }
  }

  function paintAlleySet(ctx) {
    rect(ctx, 0, 52, 168, GROUND - 60, '#4a3038');
    rect(ctx, CW - 188, 64, 188, GROUND - 72, '#3a2830');
    var i;
    for (i = 0; i < 4; i++) {
      rect(ctx, 22, 84 + i * 42, 32, 20, i % 2 ? '#e7b85a' : '#1a2430');
      rect(ctx, CW - 78, 96 + i * 38, 32, 18, i % 2 ? '#1a2430' : '#9ec4d8');
    }
    rect(ctx, 112, 96, 4, GROUND - 104, '#2a242c');
    rect(ctx, 84, 128, 44, 4, '#2a242c');
    rect(ctx, 84, 176, 44, 4, '#2a242c');
    rect(ctx, 300, 118, 280, GROUND - 126, '#2a2030');
    rect(ctx, 410, 156, 36, GROUND - 164, '#1a1218');
    rect(ctx, 214, GROUND - 52, 58, 44, '#2a4a32');
    rect(ctx, 218, GROUND - 58, 50, 8, '#3a6a42');
  }

  function paintCageSet(ctx) {
    rect(ctx, 0, 36, CW, GROUND - 44, '#1a0c10');
    var i;
    for (i = 0; i < 18; i++) {
      var h = 26 + (i % 3) * 10;
      rect(ctx, 16 + i * 48, GROUND - 36 - h, 18, h, '#14080c');
      rect(ctx, 18 + i * 48, GROUND - 48 - h, 14, 12, '#2a1818');
    }
    rect(ctx, 64, GROUND - 156, 12, 148, '#c9a24a');
    rect(ctx, CW - 76, GROUND - 156, 12, 148, '#c9a24a');
    rect(ctx, 64, GROUND - 150, CW - 140, 6, '#ff2a2a');
    rect(ctx, 64, GROUND - 126, CW - 140, 6, '#ff2a2a');
    rect(ctx, 64, GROUND - 102, CW - 140, 6, '#f4efe4');
  }

  function paintHarborSet(ctx) {
    rect(ctx, 0, 150, CW, GROUND - 158, '#1a4060');
    var i;
    for (i = 0; i < 8; i++) rect(ctx, 40 + i * 110, GROUND - 90, 10, 82, '#5a4030');
    rect(ctx, 30, GROUND - 96, 820, 8, '#c4a574');
    rect(ctx, 80, GROUND - 130, 70, 36, '#8a5a3a');
    rect(ctx, 86, GROUND - 124, 58, 6, '#c4a574');
    rect(ctx, 520, GROUND - 70, 140, 28, '#e8e0d0');
    rect(ctx, 540, GROUND - 96, 70, 28, '#f4efe4');
  }

  function paintYardSet(ctx) {
    rect(ctx, 40, 70, 360, GROUND - 78, '#4a4638');
    var i;
    for (i = 0; i < 8; i++) rect(ctx, 52, 86 + i * 22, 336, 3, '#2a2820');
    rect(ctx, 160, GROUND - 80, 70, 72, '#2a2a28');
    rect(ctx, 480, 40, 8, GROUND - 48, '#3a4450');
    rect(ctx, 480, 48, 160, 8, '#c9a24a');
    rect(ctx, 620, 56, 8, 70, '#3a4450');
    rect(ctx, 560, GROUND - 64, 90, 56, '#6a3030');
  }

  function paintCivicSet(ctx) {
    rect(ctx, 80, 48, CW - 160, GROUND - 56, '#cfc6b4');
    rect(ctx, 80, 48, CW - 160, 16, '#8a8274');
    var i;
    for (i = 0; i < 6; i++) {
      rect(ctx, 140 + i * 110, 78, 22, GROUND - 86, '#e8e0d0');
      rect(ctx, 146 + i * 110, 90, 10, GROUND - 110, '#8a8274');
    }
    rect(ctx, 300, GROUND - 48, 280, 10, '#8a8274');
    rect(ctx, CW / 2 - 8, 24, 16, 28, '#3a7bd5');
  }

  function paintSuburbSet(ctx) {
    var i;
    for (i = 0; i < 3; i++) {
      var x = 40 + i * 290;
      rect(ctx, x, 120, 180, GROUND - 128, i === 1 ? '#d8c8a8' : '#c4b49a');
      rect(ctx, x + 20, 78, 140, 48, '#6a3a28');
      rect(ctx, x + 70, 56, 16, 28, '#5a4030');
      rect(ctx, x + 28, 150, 36, 36, '#9ec4d8');
      rect(ctx, x + 110, 150, 36, 36, '#9ec4d8');
      rect(ctx, x + 70, GROUND - 78, 36, 70, '#4a3028');
    }
    rect(ctx, 250, GROUND - 150, 14, 80, '#5a4030');
    rect(ctx, 214, GROUND - 168, 86, 28, '#3e6e3a');
    rect(ctx, 226, GROUND - 188, 62, 24, '#5f9a55');
  }

  function paintRoofSet(ctx) {
    var x;
    for (x = 0; x < CW; x += 10) {
      var bh = 30 + ((x * 5) % 70);
      rect(ctx, x, 130 - bh, 10, bh, '#12101c');
      if ((x / 10) % 4 === 0) rect(ctx, x + 3, 130 - bh + 8, 3, 4, '#e7b85a');
    }
    rect(ctx, 0, GROUND - 28, CW, 20, '#2a2a32');
    rect(ctx, 620, GROUND - 120, 70, 92, '#5a584e');
    rect(ctx, 636, GROUND - 148, 38, 30, '#3a3a44');
    rect(ctx, 80, GROUND - 70, 40, 42, '#3a3a44');
  }

  function paintAirSet(ctx) {
    rect(ctx, 0, 90, 520, GROUND - 98, '#d8d2c8');
    rect(ctx, 24, 110, 200, 70, '#7eb6e0');
    rect(ctx, 240, 110, 200, 70, '#7eb6e0');
    rect(ctx, 36, 122, 80, 46, '#e8f4ff');
    rect(ctx, 252, 122, 80, 46, '#e8f4ff');
    rect(ctx, 200, GROUND - 70, 90, 62, '#3a3a44');
    rect(ctx, 560, GROUND - 48, 220, 16, '#e8e0d0');
    rect(ctx, 600, GROUND - 78, 140, 32, '#f4efe4');
    rect(ctx, 720, GROUND - 110, 16, 34, '#c45a3a');
  }

  function drawAlley(ctx) {
    ctx.imageSmoothingEnabled = false;
    var pick = stageOf();
    var kind = pick.plate || 'block';
    paintFightSky(ctx, kind);
    if (kind === 'cage') paintCageSet(ctx);
    else if (kind === 'harbor') paintHarborSet(ctx);
    else if (kind === 'yard') paintYardSet(ctx);
    else if (kind === 'civic') paintCivicSet(ctx);
    else if (kind === 'suburb') paintSuburbSet(ctx);
    else if (kind === 'roof') paintRoofSet(ctx);
    else if (kind === 'air') paintAirSet(ctx);
    else if (kind === 'alley') paintAlleySet(ctx);
    else paintStorefronts(ctx, pick.block || ['brick', 'brown', 'market']);
    paintFightGround(ctx, kind);
  }

  function bar(ctx, x, y, w, hp, max, color) {
    var f = max > 0 ? Math.max(0, hp / max) : 0;
    rect(ctx, x, y, w, 7, color ? '#10141a' : '#14080c');
    rect(ctx, x, y, Math.max(0, Math.round(w * f)), 7, color || (f < 0.3 ? '#ff2a2a' : '#c41018'));
    rect(ctx, x, y, w, 1, color ? '#2a3a48' : '#3a1014');
  }

  /* Full 64x80 avatar, feet at sprite y73, facing the heroes. Preset clothes.
     Light stays top-left inside the avatar pass. A kill lies the body feet-left
     and crops the head off at the neck (sprite y34). */
  function drawFoe(ctx, x, kit, dead, flash, wounds) {
    var spr = foeSprite(kit, fight && fight.fistsOnly);
    if (!spr) return;
    var scale = 2;
    var m = G.Avatar.metrics(spr, scale);
    ctx.imageSmoothingEnabled = !!m.smooth;
    if (dead) {
      var ox = x - 40;
      var oy = GROUND - 8;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(ox - 8, GROUND - 5, 100, 6);
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.rect(-m.dw / 2 - 4, -m.foot + 34 * scale, m.dw + 8, m.dh);
      ctx.clip();
      ctx.drawImage(spr, -m.dw / 2, -m.foot, m.dw, m.dh);
      ctx.restore();
      var nx = ox + (73 - 34) * scale;
      rect(ctx, nx - 8, oy - 7, 16, 8, '#6e0010');
      rect(ctx, nx - 6, oy - 5, 12, 5, '#c41018');
      rect(ctx, nx - 3, oy - 4, 6, 3, '#3a0008');
      rect(ctx, nx - 1, oy - 3, 3, 2, '#f3e6dc');
      rect(ctx, nx + 4, oy - 16, 2, 12, '#e01020');
      rect(ctx, nx + 7, oy - 20, 2, 6, '#ff5a62');
      return;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x - 26, GROUND - 5, 52, 6);
    ctx.save();
    ctx.translate(x, GROUND);
    ctx.scale(-1, 1);
    ctx.drawImage(spr, -m.dw / 2, -m.foot, m.dw, m.dh);
    ctx.restore();
    if (!dead) drawWounds(ctx, x, wounds);
    if (flash > 0) {
      ctx.globalAlpha = 0.35 + flash * 0.5;
      rect(ctx, x - 8, GROUND - 96, 6, 4, '#fff');
      rect(ctx, x - 2, GROUND - 78, 10, 8, '#fff6f2');
      rect(ctx, x + 4, GROUND - 58, 6, 5, '#ffd0d4');
      ctx.globalAlpha = 1;
    }
  }

  function gearOf(st, fistsOnly) {
    var eq = (st && st.equipped) || {};
    if (!fistsOnly) return eq;
    var copy = {};
    var slot;
    for (slot in eq) {
      if (eq.hasOwnProperty(slot)) copy[slot] = eq[slot];
    }
    copy.hand = '';
    return copy;
  }

  function drawHero(ctx, st, poseKey, baseX, hp, maxHp, name, dead, highlight, armor, armorMax) {
    var pose = poseOf(poseKey);
    var lp = wave(pose.lunge);
    var fp = wave(pose.flinch);
    var look = (st && st.look) || {};
    if (dead) look = deadLook(look);
    var spr = G.Avatar.compose(look, gearOf(st, fight && fight.fistsOnly));
    var scale = 2;
    var hm = G.Avatar.metrics(spr, scale);
    var cx = baseX + lp * 36 - fp * 12;
    var dy = GROUND - hm.foot + (dead ? 22 : 0);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(cx - 26, GROUND - 5, 52, 6);
    /* Flat gold strip on the asphalt under the fighter whose swing it is. */
    if (highlight && !dead) rect(ctx, cx - 20, GROUND - 2, 40, 3, '#ffcc00');
    ctx.save();
    if (dead) ctx.globalAlpha = 0.72;
    ctx.imageSmoothingEnabled = !!hm.smooth;
    ctx.drawImage(spr, Math.round(cx - hm.dw / 2), dy, hm.dw, hm.dh);
    ctx.restore();
    if (!dead) drawWounds(ctx, cx, pose.wounds);
    if (lp > 0.15) {
      var wep = weapon(st);
      if (fight && (fight.fistsOnly || !wep.hand)) wep = null;
      if (wep) {
        var hx = cx + 28 + lp * 10;
        var hy = GROUND - 50;
        if (wep.type === 'melee') {
          rect(ctx, hx, hy - lp * 14, 22, 3, '#f0e6d8');
          rect(ctx, hx + 16, hy - lp * 14 - 2, 4, 7, '#ff2a2a');
        } else if (isGun(wep.type)) {
          var glen = wep.type === 'rifle' ? 22 : (wep.type === 'shotgun' ? 16 : (wep.type === 'smg' ? 14 : 12));
          var kick = Math.round((1 - Math.min(1, lp)) * 3);
          rect(ctx, hx - kick, hy, glen, 3, '#2a2a30');
          rect(ctx, hx + glen - 4 - kick, hy - 1, 4, 5, '#1a1a1a');
          if (lp > 0.2 || wave(pose.gun) > 0.2) {
            var flash = Math.max(lp, wave(pose.gun));
            rect(ctx, hx + glen - kick, hy - 3, 6 + Math.round(flash * 8), 9, '#ff9a1a');
            rect(ctx, hx + glen + 2 - kick, hy - 1, 4 + Math.round(flash * 4), 5, '#fff6c0');
            rect(ctx, hx + glen + 3 - kick, hy, 2, 3, '#fff');
          }
        }
      }
    }
    if ((armorMax || 0) > 0) bar(ctx, cx - 36, dy - 40, 72, armor || 0, armorMax, '#7eb6e0');
    bar(ctx, cx - 36, dy - 16, 72, hp, maxHp);
    ctx.font = 'bold 13px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = highlight ? '#ffcc00' : '#fff4e0';
    ctx.fillText(name || 'You', cx, dy - 22);
    return pose;
  }

  function draw() {
    if (!VIEW) return;
    var ctx = VIEW.ctx;
    var f = fight;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, CW, CH);
    ctx.save();
    if (VIEW.shake) {
      ctx.translate((Math.random() - 0.5) * VIEW.shake * 2, (Math.random() - 0.5) * VIEW.shake * 2);
    }
    drawAlley(ctx);
    drawFightPuddles(ctx);
    var i;
    for (i = 0; i < VIEW.stains.length; i++) {
      var s = VIEW.stains[i];
      ctx.globalAlpha = s.a;
      if (s.brain) drawBrainStain(ctx, s);
      else {
          var hh = Math.max(4, s.h);
          rect(ctx, s.x - 1, s.y, s.w + 2, hh, '#2a0006');
          rect(ctx, s.x, s.y, s.w, hh, '#8e0612');
          rect(ctx, s.x + 1, s.y + 1, Math.max(1, s.w - 4), Math.max(1, hh - 2), '#c41018');
          if (s.w > 8 && hh > 4) {
            rect(ctx, s.x + 2, s.y + 1, Math.max(2, Math.floor(s.w * 0.35)), Math.max(1, hh - 3), '#ff4a52');
            rect(ctx, s.x + 2, s.y, Math.max(2, Math.floor(s.w * 0.22)), 1, '#ffd0d4');
          }
          if (s.tail) {
            var tw = Math.min(6, Math.abs(s.tail));
            var tx = s.tail > 0 ? s.x + s.w : s.x - tw;
            rect(ctx, tx, s.y + Math.max(0, Math.floor(hh / 2) - 1), tw, 2, '#6a0010');
          }
          if (s.dots) {
            var di;
            for (di = 0; di < s.dots.length; di++) {
              rect(ctx, s.x + s.dots[di].dx, s.y + s.dots[di].dy, s.dots[di].w, s.dots[di].h, s.dots[di].col || '#8e0612');
            }
          }
      }
    }
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    drawDeathPools(ctx);

    if (f) {
      var st = leadBody();
      var you = drawHero(ctx, st, 'you', heroX('you'), f.player.hp, f.player.maxHp, f.player.name, f.player.hp <= 0, !(f.partner && f.phase === 'p2'), f.player.armor, f.player.armorMax);
      if (f.partner) {
        var palBody = (G.State.peek && G.State.peek(f.partner.focus || 1)) || st;
        drawHero(ctx, palBody, 'pal', heroX('pal'), f.partner.hp, f.partner.maxHp, f.partner.name, f.partner.hp <= 0, f.phase === 'p2', f.partner.armor, f.partner.armorMax);
      }
      if (f.ally) {
        drawHero(ctx, {
          look: f.ally.look,
          equipped: f.ally.equipped,
          weapons: { equipped: f.ally.weapon || 'fists' }
        }, 'ally', heroX('ally'), f.ally.hp, f.ally.maxHp, f.ally.name, f.ally.hp <= 0, false, f.ally.armor, f.ally.armorMax);
      }
      var n = f.enemies.length;
      var leadAim = aimedIndex(f.player);
      var palAim = (f.partner && f.partner.hp > 0) ? aimedIndex(f.partner) : -1;
      var allyAim = (f.ally && f.ally.hp > 0) ? aimedIndex(f.ally) : -1;
      for (i = 0; i < n; i++) {
        var e = f.enemies[i];
        var kit = foeKit(e.key);
        var pose = poseOf('f' + i);
        var ex = foeSlot(i, n) - wave(pose.lunge) * 30 + wave(pose.flinch) * 12;
        var down = e.hp <= 0;
        drawFoe(ctx, ex, kit, down, down ? 0 : wave(pose.flinch), pose.wounds);
        if (e.burn) drawBurn(ctx, ex, down);
        if (!down && !(f.fistsOnly) && wave(pose.gun) > 0.12) {
          var gt = pose.gunType || 'pistol';
          var bl = gt === 'rifle' ? 18 : (gt === 'shotgun' ? 14 : (gt === 'smg' ? 12 : 8));
          var gf = wave(pose.gun);
          rect(ctx, ex - 14 - bl, GROUND - 48, bl, 3, '#2a2a30');
          rect(ctx, ex - 18 - bl, GROUND - 51, 8 + Math.round(gf * 6), 9, '#ff9a1a');
          rect(ctx, ex - 16 - bl, GROUND - 49, 5, 5, '#fff6c0');
        }
        if (!down) {
          bar(ctx, ex - 36, GROUND - 168, 72, e.hp, e.maxHp);
          ctx.font = 'bold 12px "Pixelify Sans", "Trebuchet MS", sans-serif';
          ctx.textAlign = 'center';
          var mine = i === leadAim;
          var theirs = palAim >= 0 && i === palAim;
          var crewMark = allyAim >= 0 && i === allyAim && !mine && !theirs;
          ctx.fillStyle = mine ? '#ffcc00' : (theirs ? '#9fd4ff' : (crewMark ? '#d7b0ff' : '#fff4e0'));
          ctx.fillText(e.name, ex, GROUND - 174);
          if (mine) {
            ctx.fillStyle = '#ffcc00';
            ctx.beginPath();
            ctx.moveTo(ex, GROUND + 2);
            ctx.lineTo(ex - 9, GROUND + 14);
            ctx.lineTo(ex + 9, GROUND + 14);
            ctx.fill();
          }
          if (theirs) {
            var shift = mine ? 18 : 0;
            ctx.fillStyle = '#9fd4ff';
            ctx.beginPath();
            ctx.moveTo(ex + shift, GROUND + 2);
            ctx.lineTo(ex + shift - 9, GROUND + 14);
            ctx.lineTo(ex + shift + 9, GROUND + 14);
            ctx.fill();
          }
        }
      }
      drawFires(ctx);

      var hitYou = Math.max(wave(you.flinch), f.partner ? wave(poseOf('pal').flinch) : 0, f.ally ? wave(poseOf('ally').flinch) : 0);
      if (hitYou > 0) {
        ctx.fillStyle = 'rgba(140,0,16,' + (0.38 * hitYou) + ')';
        ctx.fillRect(0, 0, CW, 26);
        ctx.fillRect(0, CH - 26, CW, 26);
        ctx.fillRect(0, 0, 22, CH);
        ctx.fillRect(CW - 22, 0, 22, CH);
      }
    }

    drawShots(ctx);
    drawBlasts(ctx);
    function paintPart(p) {
      if (p.head) ctx.globalAlpha = p.stuck ? 1 : Math.max(0.85, Math.min(1, p.life));
      else ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      if (p.head) drawSeveredHead(ctx, p);
      else if (p.gib) drawGib(ctx, p);
      else if (p.debris) drawDebris(ctx, p);
      else if (p.smoke) {
        ctx.globalAlpha *= 0.7;
        rect(ctx, p.x, p.y, p.size, p.size, p.col);
        rect(ctx, p.x, p.y, Math.max(2, p.size * 0.4), 2, p.shade || '#c8c4c0');
      }
      else if (p.blood) drawBlood(ctx, p);
      else rect(ctx, p.x, p.y, p.size, p.size, p.col);
    }
    for (i = 0; i < VIEW.parts.length; i++) {
      if (!VIEW.parts[i].head) paintPart(VIEW.parts[i]);
    }
    for (i = 0; i < VIEW.parts.length; i++) {
      if (VIEW.parts[i].head) paintPart(VIEW.parts[i]);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(190,210,255,0.35)';
    for (i = 0; i < VIEW.rain.length; i++) {
      var drop = VIEW.rain[i];
      ctx.fillRect(Math.round(drop.x), Math.round(drop.y), 1, drop.len);
    }
    drawFightPuddleFx(ctx);
    ctx.font = 'bold 18px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    for (i = 0; i < VIEW.floats.length; i++) {
      var fl = VIEW.floats[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life));
      ctx.fillStyle = '#1a0a0c';
      ctx.fillText(fl.text, Math.round(fl.x) + 1, Math.round(fl.y) + 1);
      ctx.fillStyle = fl.col;
      ctx.fillText(fl.text, Math.round(fl.x), Math.round(fl.y));
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function tickSeat(i, now) {
    var prev = live;
    seats[live].fight = fight;
    seats[live].view = VIEW;
    seats[live].listeners = listeners;
    live = i ? 1 : 0;
    fight = seats[live].fight;
    VIEW = seats[live].view;
    listeners = seats[live].listeners;
    function park() {
      seats[live].fight = fight;
      seats[live].view = VIEW;
      seats[live].listeners = listeners;
      if (prev === live) return;
      live = prev;
      fight = seats[prev].fight;
      VIEW = seats[prev].view;
      listeners = seats[prev].listeners;
    }
    if (!VIEW) { park(); return; }
    if (!VIEW.last) VIEW.last = now;
    var dt = Math.min(0.05, (now - VIEW.last) / 1000);
    VIEW.last = now;
    VIEW.t += dt;
    var n;
    for (n = 0; n < VIEW.queue.length; n++) {
      var q = VIEW.queue[n];
      if (!q.played && VIEW.t >= q.at) {
        q.played = true;
        playEvt(q.evt);
      }
    }
    stepParts(dt);
    draw();
    if (VIEW && VIEW.mirrors && VIEW.mirrors.length && VIEW.canvas) {
      var mi;
      for (mi = 0; mi < VIEW.mirrors.length; mi++) {
        var dest = VIEW.mirrors[mi];
        if (!dest) continue;
        var mctx = dest.getContext('2d');
        if (!mctx) continue;
        mctx.imageSmoothingEnabled = false;
        mctx.clearRect(0, 0, dest.width || CW, dest.height || CH);
        mctx.drawImage(VIEW.canvas, 0, 0, dest.width || CW, dest.height || CH);
      }
    }
    if (!VIEW) { park(); return; }
    var busy = VIEW.t < VIEW.busyUntil;
    if (VIEW.wasBusy && !busy && VIEW.hooks.onIdle) VIEW.hooks.onIdle();
    if (!VIEW) { park(); return; }
    VIEW.wasBusy = busy;
    seats[live].fight = fight;
    seats[live].view = VIEW;
    seats[live].listeners = listeners;
    VIEW.raf = requestAnimationFrame(function (t) { tickSeat(i, t); });
    park();
  }

  function makeView(canvas) {
    var v = {
      canvas: canvas,
      ctx: canvas.getContext('2d'),
      raf: 0,
      t: 0,
      last: 0,
      seen: 0,
      busyUntil: 0,
      wasBusy: false,
      shake: 0,
      parts: [],
      shots: [],
      stains: [],
      spurts: [],
      floats: [],
      queue: [],
      pose: {},
      rain: [],
      mirrors: [],
      hooks: {}
    };
    return v;
  }

  function bindView(canvas, hooks) {
    unbindView();
    VIEW = makeView(canvas);
    VIEW.hooks = hooks || {};
    if (fight) VIEW.seen = fight.seq || 0;
    var i = live;
    VIEW.raf = requestAnimationFrame(function (t) { tickSeat(i, t); });
  }

  function unbindView() {
    if (!VIEW) return;
    cancelAnimationFrame(VIEW.raf);
    VIEW.mirrors = [];
    VIEW = null;
  }

  function watchCanvas(canvas) {
    if (!VIEW || !canvas) return;
    if (!VIEW.mirrors) VIEW.mirrors = [];
    if (VIEW.mirrors.indexOf(canvas) < 0) VIEW.mirrors.push(canvas);
  }

  function clearWatch() {
    if (VIEW) VIEW.mirrors = [];
  }

  function animating() {
    return !!(VIEW && VIEW.t < VIEW.busyUntil);
  }

  function seatOf(v) {
    return v ? 1 : 0;
  }

  G.Combat = {
    addPartner: function (unit, seatIndex) {
      var s = typeof seatIndex === 'number' ? seatOf(seatIndex) : live;
      return using(s, function () { return addPartner(unit); });
    },
    listen: function (fn, seatIndex) {
      var s = typeof seatIndex === 'number' ? seatOf(seatIndex) : live;
      return using(s, function () { listen(fn); });
    },
    begin: function (opts) {
      var i = 0;
      if (opts && typeof opts.seat === 'number') i = seatOf(opts.seat);
      else if (opts && typeof opts.leadFocus === 'number') i = seatOf(opts.leadFocus);
      return using(i, function () { return begin(opts); });
    },
    act: function (kind, seatIndex) {
      var i = typeof seatIndex === 'number' ? seatOf(seatIndex) : live;
      return using(i, function () { return act(kind); });
    },
    focus: function (i, seatIndex, actorSeat) {
      var s = typeof seatIndex === 'number' ? seatOf(seatIndex) : live;
      return using(s, function () { return focus(i, actorSeat); });
    },
    pickPoint: function (x, y, seatIndex) {
      var s = typeof seatIndex === 'number' ? seatOf(seatIndex) : live;
      return using(s, function () { return pickPoint(x, y); });
    },
    settle: function (seatIndex) {
      var s = typeof seatIndex === 'number' ? seatOf(seatIndex) : live;
      return using(s, function () { return settle(); });
    },
    current: function (seatIndex) {
      if (typeof seatIndex === 'number') {
        var i = seatOf(seatIndex);
        if (i === live) return fight;
        return seats[i].fight;
      }
      return fight || seats[0].fight || seats[1].fight;
    },
    busy: function (seatIndex) {
      if (typeof seatIndex === 'number') return !!seats[seatOf(seatIndex)].fight || (live === seatOf(seatIndex) && !!fight);
      return !!(seats[0].fight || seats[1].fight || fight);
    },
    onChange: function (fn, seatIndex) {
      var s = typeof seatIndex === 'number' ? seatOf(seatIndex) : live;
      return using(s, function () { return onChange(fn); });
    },
    weapon: function (seatIndex) {
      if (typeof seatIndex !== 'number') return weapon();
      return using(seatOf(seatIndex), function () { return weapon(); });
    },
    fleeChance: fleeChance,
    bindView: function (canvas, hooks, seatIndex) {
      var s = typeof seatIndex === 'number' ? seatOf(seatIndex) : live;
      return using(s, function () { return bindView(canvas, hooks); });
    },
    unbindView: function (seatIndex) {
      var s = typeof seatIndex === 'number' ? seatOf(seatIndex) : live;
      return using(s, function () { unbindView(); });
    },
    watch: function (canvas, seatIndex) {
      var s = typeof seatIndex === 'number' ? seatOf(seatIndex) : live;
      return using(s, function () { watchCanvas(canvas); });
    },
    clearWatch: function (seatIndex) {
      var s = typeof seatIndex === 'number' ? seatOf(seatIndex) : live;
      return using(s, function () { clearWatch(); });
    },
    actorSeat: function (f) { return actorSeat(f); },
    animating: function (seatIndex) {
      if (typeof seatIndex === 'number') {
        var i = seatOf(seatIndex);
        var v = i === live ? VIEW : seats[i].view;
        return !!(v && v.t < v.busyUntil);
      }
      return animating();
    }
  };
})(window.Glaia = window.Glaia || {});
