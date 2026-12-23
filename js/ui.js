/* Glaia - ui.js
 * DOM panels layered over the town: shops (with try-on), wardrobe and the
 * salon / avatar creator. Plus the HUD gold counter and toast messages.
 */
(function (G) {
  'use strict';

  var Cat = G.Catalog;
  var S = G.State;
  var A = G.Avatar;

  var overlay, panel, goldEl, levelEl, toastEl;
  var noteList, noteDock, bellBtn, bellCount;
  var noteLog = [];
  var notesOpen = false;
  var noteUnread = 0;
  var lastTicker = '';
  var hpFill, hpText, armorBox, armorFill, armorText, heatStars, credName, clockEl, dayEl, weekdayEl, tickerEl;
  var xpFill, xpText, gasBox, gasEl;
  var current = null;   // { kind, refresh }

  /* ------------------------------------------------------------ helpers */

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined) return;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
        else if (k === 'style') n.setAttribute('style', v);
        else n.setAttribute(k, v);
      });
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function paintNotes() {
    if (bellCount) {
      if (noteUnread > 0 && !notesOpen) {
        bellCount.hidden = false;
        bellCount.textContent = noteUnread > 9 ? '9+' : String(noteUnread);
      } else {
        bellCount.hidden = true;
      }
    }
    if (bellBtn) bellBtn.setAttribute('aria-expanded', notesOpen ? 'true' : 'false');
    if (noteDock) noteDock.hidden = !notesOpen;
    if (!noteList) return;
    noteList.textContent = '';
    if (!noteLog.length) {
      noteList.appendChild(el('li', { class: 'note-empty', text: 'Nothing new.' }));
      return;
    }
    noteLog.forEach(function (row) {
      noteList.appendChild(el('li', { class: 'note-item' + (row.kind ? ' ' + row.kind : ''), text: row.msg }));
    });
  }

  function toast(msg, kind) {
    if (!msg) return;
    noteLog.unshift({ msg: String(msg), kind: kind || '' });
    if (noteLog.length > 40) noteLog.length = 40;
    if (!notesOpen) noteUnread += 1;
    if (toastEl) toastEl.textContent = String(msg);
    paintNotes();
  }

  function toggleNotes() {
    notesOpen = !notesOpen;
    if (notesOpen) noteUnread = 0;
    paintNotes();
  }

  function xpBit(r) {
    return (r && r.xp) ? (' +' + r.xp + ' xp.') : '';
  }

  function refreshGold() {
    var h = S.hud ? S.hud() : { gold: S.get().gold, level: S.progress().level };
    if (goldEl) goldEl.textContent = (h.gold || 0).toLocaleString();
    if (levelEl) {
      levelEl.textContent = String(h.level);
      var spare = (h.attributePoints || 0) + (h.abilityPoints || 0) + (h.perkPending ? 1 : 0);
      var xpTitle = 'Level ' + h.level + '  ·  ' + (h.into || 0) + ' / ' + (h.need || 0) + ' xp';
      if (spare) xpTitle += '  ·  ' + spare + ' unspent at the Iron Gym';
      if (levelEl.parentElement) levelEl.parentElement.title = xpTitle;
    }
    if (xpText) xpText.textContent = (h.into || 0) + '/' + (h.need || 0);
    if (xpFill) {
      var pct = h.need ? Math.max(0, Math.min(100, Math.round(100 * (h.into || 0) / h.need))) : 0;
      xpFill.style.setProperty('--fill', pct + '%');
    }
    if (gasBox) {
      if (h.riding) {
        gasBox.hidden = false;
        if (gasEl) gasEl.textContent = String(h.gas || 0);
        gasBox.title = (h.carName || 'Car') + '  ·  ' + (h.gas || 0) + '% gas';
      } else {
        gasBox.hidden = true;
      }
    }
    if (hpFill) hpFill.style.setProperty('--fill', Math.round(100 * (h.hp || 0) / Math.max(1, h.maxHp || 100)) + '%');
    if (hpText) hpText.textContent = String(h.hp || 0);
    if (armorBox) {
      var aMax = h.armorMax || 0;
      armorBox.hidden = aMax <= 0;
      if (aMax > 0) {
        if (armorFill) armorFill.style.setProperty('--fill', Math.round(100 * (h.armor || 0) / aMax) + '%');
        if (armorText) armorText.textContent = (h.armor || 0) + '/' + aMax;
        armorBox.title = (h.armorName || 'Armor') + '  ·  ' + (h.armor || 0) + ' / ' + aMax;
      }
    }
    if (heatStars) {
      var stars = h.stars || 0;
      heatStars.textContent = '★★★★★'.slice(0, stars) + '☆☆☆☆☆'.slice(stars);
    }
    if (credName) credName.textContent = h.rep || 'Nobody';
    if (clockEl) clockEl.textContent = h.clock || '06:00';
    if (dayEl) dayEl.textContent = String(h.day || 1);
    if (weekdayEl) weekdayEl.textContent = (h.weekday && h.weekday.name ? h.weekday.name.split(' ')[0] : 'Monday');
    if (h.ticker && h.ticker !== lastTicker) {
      lastTicker = h.ticker;
      if (!noteLog.length || noteLog[0].msg !== h.ticker) toast(h.ticker, '');
    }
  }

  function titleOpen() {
    var screen = document.getElementById('title-screen');
    return !!(screen && !screen.hidden);
  }

  function showTitle() {
    var screen = document.getElementById('title-screen');
    if (!screen) return;
    if (G.Town.setActive) G.Town.setActive(false);
    screen.hidden = false;
    var note = document.getElementById('title-note');
    if (note) {
      if (S.get().created) note.textContent = 'The street is where you left it. It did not get smarter.';
      else note.textContent = 'A new face walks into Grand Theft Vibecode. The city already regrets it.';
    }
  }

  function hideTitle() {
    var screen = document.getElementById('title-screen');
    if (screen) screen.hidden = true;
    if (G.Town.setActive) G.Town.setActive(true);
  }

  function canOpenMenu() {
    if (current && !canDismiss(current)) return false;
    return true;
  }

  function openMenu() {
    if (titleOpen()) return;
    if (!canOpenMenu()) { toast('Finish what is in front of you first.'); return; }
    if (current) close();
    showTitle();
  }

  function openHelp() {
    if (titleOpen()) return;
    if (current && current.kind === 'help') { close(); return; }
    if (current && (current.playing || !canDismiss(current))) { toast('Finish what is in front of you first.'); return; }
    function k(label) { return el('kbd', { text: label }); }
    function build() {
      panel.innerHTML = '';
      panel.appendChild(el('div', { class: 'panel-head', style: '--shop:#8b0000' }, [
        el('div', {}, [
          el('h2', { text: 'Grand Theft Vibecode' }),
          el('p', { class: 'greet', text: 'A fully vibecoded and functional sidescroller RPG.' })
        ]),
        el('button', { type: 'button', class: 'btn ghost', text: 'Close', onclick: close })
      ]));
      panel.appendChild(el('div', { class: 'help-sheet' }, [
        el('aside', { class: 'help-disclaimer' }, [
          el('h3', { text: 'Disclaimer' }),
          el('p', { text: 'Grand Theft Vibecode is a work of fiction: a sidescroller about crime, drugs, guns, and a made-up city called New Carthage. It is not a guide, and nobody in it is a real person.' }),
          el('p', { text: 'All characters portrayed are 18 years of age or older. Every face you build, every dancer, every fixer, and every person on the street is an adult.' })
        ]),
        el('p', { text: 'New Carthage is not a city. It is one long street with opinions, and every door on it knows your name before you have earned one.' }),
        el('p', { text: 'You start as a nobody in a starter tee with a face you built in a chair that has seen worse. V, a fixer in a coat older than your hustle, points at a corner and tells you not to make a speech. Everything after that is your problem.' }),
        el('p', { text: 'Clothes come from Vinnie\'s Threads, Hemline & Heel and Shades & Lid, and once you can afford the door, Maison Noir, Atelier Vale, Lumen, Sable, Harrow & Sons and Orchid. Iron Mike\'s sells the guns, the vests, the ammo, the grenades and the mods, and Mike does not ask why you want any of it. Nix in the Black Market sells the ones that don\'t go on a receipt. Reed at Caliber sells the cleaner ones downtown, and he greets you like a man reading a bad obituary. The Spot sells the dope that keeps you standing. The Royale sells hope. Precinct 12 sells a discount on forgetting, and it is half price on Tuesdays.' }),
        el('p', { text: 'No image packs. No audio files. Every avatar, car, building, puddle and scream is drawn or synthesized in code and generated by our state of the art coding agent!' }),
        el('h3', { text: 'What is in the box' }),
        el('ul', {}, [
          el('li', { text: 'Build a face, not a class. A salon creator with twelve premades, hair, skin, eyes and mouth, then a wardrobe of hundreds of pieces across two cut lines. Chains that hang by weight and finish (curb, rope, cuban, figaro, box, medal, dog tags, rosary), watches with subdials, iced grills, work boots, evening gowns, holsters, and about nine ways to wear a necktie. Try it on before you buy it.' }),
          el('li', { text: 'Iron Mike\'s, the armoury at the spine of the game. Eighteen weapons behind his glass: brass knuckles, a switchblade, a machete, seven pistols, three shotguns, two rifles and three SMGs. Light, medium and heavy vests fill an armour bar that eats hits before your HP does. Eleven calibres of ammo on one shared belt. Frags and molotovs, with C4 behind Nix. Eight gun mods, two to a gun: red dot, match barrel, hollow points, extended mag, laser, suppressor, choke, scope. A suppressor halves the heat a gunfight lays on you. A scope only fits a rifle. A hollow point costs an extra round and hits harder.' }),
          el('li', { text: 'The other racks. Nix carries the katana, the silenced pistol, the AK-47, the M4, the sniper rifle and the C4. Reed downtown carries ten more, including the .50 Custom, the Python, the SPAS-12, the FAL, the SCAR-H and the Vector. Melee hits scale with Strength. Every gun has its own crit, its own spread, and its own sound.' }),
          el('li', { text: 'The Ward and Downtown. A side-scrolling high street with forty-one shops, fronts, gates and rooms, a moving day/night clock, rain that lands in real puddles, and seven weekly events that quietly move prices and purses. Downtown opens at level 10 and does not hold your hand when you get there.' }),
          el('li', { text: 'Turn-based alley combat. Mark your target, guard, draw a different gun mid-fight, throw frags and molotovs, patch yourself with bandages, hit adrenaline for a double swing, or take heroin and hope the overdose roll is somebody else\'s problem today. Bullets, blades and blunt objects each sound different and leave different mess. Kills are not done tastefully.' }),
          el('li', { text: 'A crew that talks back. Seven hireable companions (Roxy, Vince, Jess, Marco, Maria, Nikki, Dahlia), pulled out of a bad crew in a fight and then given their own closet, guns, vests, mods, meds and passives. Put one on a front to skim your income, or bring them with you and watch them spend their own pockets in the alley.' }),
          el('li', { text: 'A city you can own. Buy seven fronts from the safehouse computer, from a hot dog stand to The Royale itself. Take eight blocks off whoever holds them. Collect the dawn cut when you sleep. Crack seven scores, from a convenience store register to a mansion vault, with a lookout on the roof and a three-beat job: remember the door, crack the dial, stay out of the light.' }),
          el('li', { text: 'Twenty-four minigames, none of them the same. Grill dogs at Lucky Dog. Fish the harbor at night. Keep the beat at the Velvet Nightclub. Play real physics eight-ball at the Rusty Nail with a called pocket on the eight. Read a fight card in the cage, fists only and no heat. Work the heavy bag at the Iron Gym. File a stack at City Hall. Walk a ward at St. Mary\'s. Stock Raj\'s cooler. Run Edie\'s paper route. Drive Marla\'s crane. Strip a car for Rico. Detail and race for Dee. Shake a tail through traffic. Hustle Dizzy\'s corner. Slide a crate for Nix. Count the till at the bank. And at The Royale: slots, blackjack, video poker, a European wheel and a photo finish.' }),
          el('li', { text: 'Cars with opinions. Eight Lot 9 vehicles, from a Rustbucket to the Ghost Widebody, plus Lowline Customs: widebody kits, wings that change grip on the line, tint, neon, hoods and engines that change your speed on the street and in a race. Four race tiers and fourteen modifications that actually affect the drive.' }),
          el('li', { text: 'The Royale. Slots with weighted reels. Blackjack with split, double and a dealer who draws to 17. Video poker with a full pay table and a royal at 250x. A European wheel with 37 pockets. Every hand burns an hour, and a fat line moves heat.' }),
          el('li', { text: 'Drugs as a market, not a stat. Six products with real price swings at dawn, a pocket and stash cap you upgrade, safehouse builds, a ledger that records what you paid and when, and a rule that one buy can raise at most one star of heat. Buy low at The Spot, sell high, and don\'t be holding when the sting lands.' }),
          el('li', { text: 'Thirteen story missions from V. From a corner boy with a chain to Don Salvatore in a dark room, with a few knives in the middle and a confession near the end. V pays, V lies, V points, and the game is honest about which one is which.' }),
          el('li', { text: 'Levelling that isn\'t just a number. Forty levels, five attributes (STR, AGI, TOU, CHA, INT), ability points, combat perks, and lifestyle perks at levels 5, 10, 15 and 20. All of it spent at the Iron Gym, where Vega watches you work the bag and offers no comfort.' }),
          el('li', { text: 'Sound made with oscillators. Twenty-five area scores, footsteps per surface, gunshots per weapon class, impacts, a motor that climbs with speed, and a track that swaps when the fight starts.' })
        ]),
        el('h3', { text: 'Controls' }),
        el('p', {}, ['Walk: ', k('←'), k('→'), ' or ', k('A'), k('D'), ', or click the street.']),
        el('p', {}, ['Enter or talk: ', k('↑'), ' or ', k('E'), '.']),
        el('p', {}, ['Car: ', k('F'), ' to get in and out.']),
        el('p', {}, ['Menus: ', k('G'), ' character, ', k('Q'), ' follower, ', k('I'), ' closet, ', k('C'), ' computer, ', k('Esc'), ' close, ', k('?'), ' help, ', k('F2'), ' title. A fight or a street stop stays up until you choose.']),
        el('p', {}, ['Combat: ', k('1'), '–', k('9'), ' mark a foe, ', k('Z'), ' strike, ', k('X'), ' guard, ', k('C'), ' item, ', k('V'), ' throw, ', k('B'), ' run.']),
        el('p', { text: 'Minigames list their own keys on screen, usually 1 to 5.' }),
        el('h3', { text: 'Content' }),
        el('p', { text: 'Adults only. All characters portrayed are 18+. Mature content includes strong language, drug use, graphic violence and gore, and dancers at the Velvet Room. Do not play it at work, and do not play it with your mother reading over your shoulder.' })
      ]));
    }
    open('help', build);
  }

  function beginAfterMode() {
    hideTitle();
    pendingOwner = 0;
    if (!S.get().created) openSalon(true);
    else toast('The street is yours.', '');
  }

  function startSolo() {
    beginAfterMode();
  }

  /* The street clock moves every frame. This only writes the DOM when a digit changes. */
  var paintedClock = '';
  var paintedDay = '';
  var paintedWeek = '';
  function paintClock() {
    if (!clockEl || !S.clockNow) return;
    var ck = S.clockNow();
    var text = G.World.formatHour(ck.hour, ck.minute);
    var st = S.get();
    var day = String(st.day || 1);
    var week = G.World.weekday(st.day || 1);
    var name = week && week.name ? week.name.split(' ')[0] : 'Monday';
    if (text !== paintedClock) {
      paintedClock = text;
      clockEl.textContent = text;
    }
    if (dayEl && day !== paintedDay) {
      paintedDay = day;
      dayEl.textContent = day;
    }
    if (name !== paintedWeek) {
      paintedWeek = name;
      if (weekdayEl) weekdayEl.textContent = name;
      if (clockEl.parentElement && week && week.name) {
        var econ = S.economyNow ? S.economyNow() : null;
        var extra = econ && econ.label ? (' ' + econ.label) : '';
        clockEl.parentElement.title = week.name + '. ' + (week.desc || '') + extra;
      }
    }
  }

  function previewCanvas() {
    var c = el('canvas', { class: 'preview', width: 224, height: 272 });
    return c;
  }

  function readiedKey(st) {
    return (st && st.weapons && st.weapons.equipped) || '';
  }

  function quietGear(eq, weaponKey) {
    if (A.streetGear) return A.streetGear(eq, weaponKey);
    return eq;
  }

  function paintAvatar(canvas, look, eq, weaponKey) {
    A.paintFit(canvas, A.compose(look, quietGear(eq, weaponKey)), 3);
  }

  /* A full avatar in that person's own closet. Hired crew keep what they wear.
     Everyone else uses the preset on their card. */
  function crewLook(id) {
    var sheet = S.companionSheet && S.companionSheet(id);
    if (sheet && sheet.look) {
      return {
        look: sheet.look,
        equipped: sheet.equipped || {},
        weapon: (sheet.weapons && sheet.weapons.equipped) || ''
      };
    }
    var crew = G.World.CREW && G.World.CREW[id];
    var face = crew && Cat.premadeById && Cat.premadeById(crew.premade);
    if (!face) return null;
    var look = {
      name: crew.name,
      sex: face.sex,
      skin: face.skin,
      hairStyle: face.hairStyle,
      hairColor: face.hairColor,
      eyeStyle: face.eyeStyle,
      eyeColor: face.eyeColor,
      mouth: face.mouth,
      premade: face.id
    };
    if (crew.tweak) Object.keys(crew.tweak).forEach(function (k) { look[k] = crew.tweak[k]; });
    if (Cat.normalizeLook) Cat.normalizeLook(look);
    look.name = crew.name;
    var clothes = (crew.outfit && crew.outfit.length) ? crew.outfit : (face.outfit || []);
    return { look: look, equipped: Cat.outfitEq(clothes) };
  }

  function portraitCanvas(look, eq, weaponKey) {
    var c = el('canvas', { class: 'crew-face', width: 128, height: 160 });
    if (look && A) A.paintFit(c, A.compose(look, quietGear(eq || {}, weaponKey)), 2);
    return c;
  }

  function speakerKit(who) {
    if (!who || who === 'you') {
      var st = S.get();
      var sex = st.look && st.look.sex === 'female' ? 'female' : 'male';
      return { look: st.look, equipped: eqForSex(st.equipped, sex), weapon: readiedKey(st) };
    }
    var crew = G.World.CREW || {};
    var id;
    for (id in crew) {
      if (crew[id].name === who) return crewLook(id);
    }
    var looks = G.World.STREET_LOOKS || {};
    for (id in looks) {
      if (looks[id].look && looks[id].look.name === who) {
        return { look: looks[id].look, equipped: Cat.outfitEq(looks[id].outfit || []) };
      }
    }
    return null;
  }

  function itemCard(item, opts) {
    var icon = el('canvas', { width: 72, height: 72, class: 'icon' });
    A.paintFit(icon, A.itemIcon(item.id), 3);
    var badges = [];
    if (opts.equipped) badges.push(el('span', { class: 'badge worn', text: 'Worn' }));
    else if (opts.owned) badges.push(el('span', { class: 'badge owned', text: opts.ownedText || 'Owned' }));
    if (item.wear === 'both') badges.push(el('span', { class: 'badge cut', text: 'M/F' }));
    else if (item.wear === 'male' || item.wear === 'female') {
      badges.push(el('span', { class: 'badge cut ' + item.wear, text: item.wear === 'male' ? 'M' : 'F' }));
    }
    if (item.rare) badges.push(el('span', { class: 'badge rare', text: 'Rare' }));
    var card = el('button', {
      class: 'card' + (opts.selected ? ' selected' : '') + (item.rare ? ' is-rare' : ''),
      title: item.name,
      onclick: opts.onclick
    }, [
      el('div', { class: 'badges' }, badges),
      icon,
      el('div', { class: 'card-name', text: item.name }),
      opts.price === false ? null : el('div', { class: 'card-price' }, [el('i', { class: 'coin' }), String(opts.shop ? S.shelfPrice(item.price, opts.shop) : item.price)])
    ]);
    return card;
  }

  function tabs(list, activeId, onPick) {
    return el('div', { class: 'tabs' }, list.map(function (t) {
      return el('button', {
        class: 'tab' + (t.id === activeId ? ' active' : ''),
        text: t.name,
        onclick: function () { onPick(t.id); }
      });
    }));
  }

  /* You, then each hired companion. Shops that sell gear use this at the top of the counter. */
  function hiredPicks() {
    var picks = [{ id: '', name: 'You' }];
    if (!S.crewView) return picks;
    S.crewView().forEach(function (c) {
      if (c.hired) picks.push({ id: c.id, name: c.name });
    });
    return picks;
  }

  function shopForTabs(who, onPick) {
    var picks = hiredPicks();
    if (picks.length < 2) return null;
    return tabs(picks, who || '', function (id) { onPick(id || ''); });
  }

  function shopMate(id) {
    if (!id || !S.companionSheet) return null;
    return S.companionSheet(id);
  }

  function wearOfLook() {
    var sex = S.get().look && S.get().look.sex;
    return sex === 'female' ? 'female' : 'male';
  }

  function lookForWear(look, wear) {
    var next = clone(look);
    if (wear === 'male' || wear === 'female') next.sex = wear;
    return next;
  }

  function eqForSex(eq, sex) {
    var next = {};
    var cut = sex === 'female' ? 'female' : 'male';
    Object.keys(eq || {}).forEach(function (slot) {
      var id = eq[slot];
      var item = id && Cat.ITEMS[id];
      if (!item) return;
      if (Cat.fitsBody(item.wear, cut)) next[slot] = id;
    });
    return next;
  }

  function clothingSlots(shop, wear) {
    return (shop.slots || []).filter(function (slot) {
      return Cat.ITEM_LIST.some(function (it) {
        return it.slot === slot && Cat.fitsWear(it, wear) && Cat.itemInShop(it, shop);
      });
    });
  }

  function cutLine(it) {
    return Cat.slotName(it.slot) + '  ·  ' + Cat.wearName(it.wear);
  }

  var pendingOwner = 0;
  function combatant(f, seat) {
    if (!f) return null;
    var s = seat ? 1 : 0;
    if (f.partner && (f.partner.focus || 1) === s) return f.partner;
    return f.player;
  }

  function markedFoe(f, seat) {
    if (!f || !f.enemies || !f.enemies.length) return null;
    var unit = f.partner ? combatant(f, seat) : f.player;
    var i = (unit && typeof unit.aim === 'number') ? unit.aim : (f.focus || 0);
    if (f.enemies[i] && f.enemies[i].hp > 0) return { i: i, foe: f.enemies[i] };
    var n;
    for (n = 0; n < f.enemies.length; n++) {
      if (f.enemies[n].hp > 0) return { i: n, foe: f.enemies[n] };
    }
    return null;
  }

  function heldDoses(body) {
    var doses = [];
    Object.keys(G.World.PRODUCTS).forEach(function (k) {
      var n = body && body.product && body.product[k];
      if (n > 0) doses.push({ key: k, name: G.World.PRODUCTS[k].name, n: n, fx: G.World.PRODUCTS[k].fx || '' });
    });
    return doses;
  }

  function firstDose(seat) {
    var body = (S.peek && S.peek(seat)) || S.get();
    var doses = heldDoses(body);
    return doses.length ? ('dose:' + doses[0].key) : 'dose:';
  }

  /* Everything this fighter can spend on a swing: meds, throws, doses, and a weapon they are not holding.
     healally and doseally spend the same pocket on the companion beside you. */
  function pocketRows(body, fistsOnly, ally) {
    body = body || {};
    var rows = [];
    Object.keys(G.World.CONSUMABLES).forEach(function (k) {
      var n = (body.consumables && body.consumables[k]) || 0;
      var c = G.World.CONSUMABLES[k];
      if (n > 0 && c && !c.cars) rows.push({ act: 'item:' + k, label: c.name + '  x' + n, title: c.desc || '' });
    });
    if (ally) {
      Object.keys(G.World.CONSUMABLES).forEach(function (k) {
        var n = (body.consumables && body.consumables[k]) || 0;
        var c = G.World.CONSUMABLES[k];
        if (n > 0 && c && !c.cars && (c.heal || c.extra)) {
          rows.push({ act: 'healally:' + k, label: 'On ' + ally.name + ': ' + c.name + '  x' + n, title: c.desc || '' });
        }
      });
      Object.keys(G.World.PRODUCTS).forEach(function (k) {
        var n = (body.product && body.product[k]) || 0;
        var d = G.World.PRODUCTS[k];
        if (n > 0 && d && d.effect && d.effect.heal) {
          rows.push({ act: 'doseally:' + k, label: 'On ' + ally.name + ': ' + d.name + '  x' + n, title: d.fx || '' });
        }
      });
    }
    if (!fistsOnly) {
      Object.keys(G.World.THROWABLES).forEach(function (k) {
        var n = (body.throwables && body.throwables[k]) || 0;
        var t = G.World.THROWABLES[k];
        if (n > 0 && t) rows.push({ act: 'throw:' + k, label: t.name + '  x' + n, title: t.desc || '' });
      });
    }
    Object.keys(G.World.PRODUCTS).forEach(function (k) {
      var n = (body.product && body.product[k]) || 0;
      var d = G.World.PRODUCTS[k];
      if (n > 0 && d) rows.push({ act: 'dose:' + k, label: d.name + '  x' + n, title: d.fx || '' });
    });
    if (!fistsOnly && body.weapons && body.weapons.owned) {
      var ready = body.weapons.equipped || 'fists';
      body.weapons.owned.forEach(function (k) {
        if (!k || k === ready) return;
        var w = G.World.WEAPONS[k];
        if (!w) return;
        var label = 'Draw ' + w.name;
        if (w.ammo && G.World.AMMO[w.ammo]) {
          var rounds = (body.ammo && body.ammo[w.ammo]) || 0;
          label += '  ·  ' + rounds + ' ' + G.World.AMMO[w.ammo].name;
        }
        rows.push({ act: 'draw:' + k, label: label, title: w.type });
      });
    }
    return rows;
  }

  function useLabel(act) {
    if (!act) return 'Use';
    if (act.indexOf('draw:') === 0) return 'Draw';
    if (act.indexOf('throw:') === 0) return 'Throw';
    return 'Use';
  }

  /* A button and a short list. The native dropdown stalled while the alley was drawing. */
  function makeItemPick(onChoose) {
    var root = el('div', { class: 'combat-item-pick' });
    var face = el('button', { class: 'combat-item-face', type: 'button', text: 'Pockets empty', 'aria-label': 'Items' });
    var menu = el('div', { class: 'combat-item-menu', hidden: 'hidden' });
    root.appendChild(face);
    root.appendChild(menu);
    root.value = '';
    root._face = face;
    root._menu = menu;
    root._onChange = onChoose || null;
    root._sig = '';
    root._open = false;
    function shut() {
      document.removeEventListener('pointerdown', onAway, true);
      if (!root._open) return;
      root._open = false;
      menu.hidden = true;
      face.setAttribute('aria-expanded', 'false');
      if (root._pending) {
        var pending = root._pending;
        var sig = root._pendingSig;
        root._pending = null;
        root._pendingSig = '';
        fillItemPick(root, pending, sig);
      }
    }
    function onAway(e) {
      if (root.contains(e.target)) return;
      shut();
    }
    root.closeMenu = shut;
    root.isOpen = function () { return root._open; };
    face.addEventListener('click', function () {
      if (face.disabled) return;
      if (root._open) { shut(); return; }
      root._open = true;
      menu.hidden = false;
      face.setAttribute('aria-expanded', 'true');
      var r = face.getBoundingClientRect();
      menu.style.left = Math.round(r.left) + 'px';
      menu.style.width = Math.round(Math.max(r.width, 220)) + 'px';
      menu.style.bottom = Math.round(window.innerHeight - r.top + 4) + 'px';
      document.addEventListener('pointerdown', onAway, true);
    });
    return root;
  }

  function fillItemPick(pick, rows, sig) {
    var keep = pick.value;
    var next = '';
    var label = 'Pockets empty';
    var menu = pick._menu;
    var i;
    menu.textContent = '';
    if (!rows.length) {
      menu.appendChild(el('p', { class: 'combat-item-empty', text: 'Pockets empty' }));
    } else {
      for (i = 0; i < rows.length; i++) {
        if (rows[i].act === keep) {
          next = rows[i].act;
          label = rows[i].label;
        }
      }
      if (!next) {
        next = rows[0].act;
        label = rows[0].label;
      }
      for (i = 0; i < rows.length; i++) {
        (function (r) {
          menu.appendChild(el('button', {
            type: 'button',
            class: 'combat-item-opt' + (r.act === next ? ' on' : ''),
            text: r.label,
            title: r.title || '',
            onclick: function () {
              chooseItem(pick, r.act, r.label);
              pick.closeMenu();
            }
          }));
        })(rows[i]);
      }
    }
    pick._sig = sig;
    if (pick.value !== next) {
      pick.value = next;
      if (pick._onChange) pick._onChange(next);
    }
    pick._face.textContent = label;
  }

  function chooseItem(pick, act, label) {
    pick.value = act;
    pick._face.textContent = label || 'Pockets empty';
    var opts = pick._menu.querySelectorAll('.combat-item-opt');
    var i;
    for (i = 0; i < opts.length; i++) {
      if (opts[i].textContent === label) opts[i].classList.add('on');
      else opts[i].classList.remove('on');
    }
    if (pick._onChange) pick._onChange(act);
  }

  function paintItemPick(pick, rows, locked) {
    if (!pick || !pick._face) return;
    var sig = '';
    var i;
    for (i = 0; i < rows.length; i++) sig += rows[i].act + '=' + rows[i].label + '\n';
    if (!sig) sig = 'empty';
    if (locked) pick._face.setAttribute('disabled', 'disabled');
    else pick._face.removeAttribute('disabled');
    if (locked && pick.closeMenu) pick.closeMenu();
    if (pick._sig === sig) return;
    if (pick.isOpen && pick.isOpen()) {
      pick._pending = rows;
      pick._pendingSig = sig;
      return;
    }
    fillItemPick(pick, rows, sig);
  }

  function pocketKey(body, fistsOnly, ally) {
    body = body || {};
    var bits = fistsOnly ? 'f' : 'a';
    if (ally && ally.name) bits += '|' + ally.name;
    var bag = body.consumables || {};
    var prod = body.product || {};
    var toss = body.throwables || {};
    var k;
    for (k in bag) if (bag[k]) bits += '|c' + k + bag[k];
    for (k in prod) if (prod[k]) bits += '|p' + k + prod[k];
    for (k in toss) if (toss[k]) bits += '|t' + k + toss[k];
    var w = body.weapons;
    if (w) {
      bits += '|e' + (w.equipped || '');
      if (w.owned) bits += '|o' + w.owned.join(',');
    }
    var ammo = body.ammo || {};
    for (k in ammo) if (ammo[k]) bits += '|m' + k + ammo[k];
    return bits;
  }

  /* Keep the foe buttons. Rebuilding them on every swing made the item list hitch. */
  function paintMarks(box, fight, busy, mark, aimFn) {
    var foes = fight.enemies || [];
    if (!box._btns || box._n !== foes.length) {
      box.textContent = '';
      box._btns = [];
      foes.forEach(function (e, i) {
        var b = el('button', { class: 'btn small', type: 'button', onclick: function () { aimFn(i); } });
        box.appendChild(b);
        box._btns.push(b);
      });
      box._n = foes.length;
    }
    foes.forEach(function (e, i) {
      var b = box._btns[i];
      var down = e.hp <= 0;
      var label = (i + 1) + ' ' + (down ? 'Down' : e.name) + ' ' + Math.max(0, e.hp);
      if (b.textContent !== label) b.textContent = label;
      var cls = 'btn small' + ((!down && mark && mark.i === i) ? ' primary' : '');
      if (b.className !== cls) b.className = cls;
      var dis = !!(down || busy);
      if (b.disabled !== dis) b.disabled = dis;
    });
  }

  function listAct(pick, fallback) {
    return (pick && pick.value) || fallback;
  }

  function listKind(pick, prefix, fallback) {
    var v = pick && pick.value;
    if (v && v.indexOf(prefix) === 0) return v;
    return fallback;
  }

  function plateBit(unit) {
    if (!unit || !(unit.armorMax > 0)) return '';
    return '  AR ' + (unit.armor || 0) + '/' + unit.armorMax;
  }

  function buffLine(unit) {
    if (!unit || !unit.buffs || !unit.buffs.length) return '';
    return '  ·  high ' + unit.buffs.map(function (b) { return b.name + ' ' + b.turns; }).join(', ');
  }

  function open(kind, build, cleanup, owner) {
    var who = typeof owner === 'number' ? owner : pendingOwner;
    if (current && current.cleanup) current.cleanup();
    G.Town.setActive(false);
    overlay.hidden = false;
    panel.innerHTML = '';
    panel.setAttribute('data-seat', '0');
    current = { kind: kind, refresh: build, cleanup: cleanup || null, owner: who, menuAt: 0, assist: false, returnFocus: null, root: panel };
    build();
    if (G.Audio && G.Audio.ui) G.Audio.ui('open');
  }

  function close() {
    if (!current) return;
    var rec = current;
    if (rec.cleanup) rec.cleanup();
    overlay.hidden = true;
    panel.innerHTML = '';
    current = null;
    if (G.Audio && G.Audio.ui) G.Audio.ui('close');
    if (G.Town.lock) G.Town.lock(0, false);
    G.Town.setActive(true);
  }

  function canDismiss(rec) {
    rec = rec || current;
    if (!rec) return false;
    if (rec.kind === 'combat' || rec.kind === 'encounter') return false;
    if (rec.kind === 'salon') {
      var body = (S.peek && S.peek(rec.owner || 0)) || S.get();
      if (body && !body.created) return false;
    }
    return true;
  }

  function menuButtons(rec) {
    var scope = (rec && rec.root) || panel;
    if (!scope) return [];
    var all = scope.querySelectorAll('button, input, select');
    var out = [];
    var i;
    for (i = 0; i < all.length; i++) {
      if (all[i].disabled || all[i].hidden) continue;
      if (all[i].type === 'hidden') continue;
      if (all[i].closest && all[i].closest('.combat-item-menu[hidden]')) continue;
      out.push(all[i]);
    }
    return out;
  }

  function moveMenu(step, rec) {
    rec = rec || current;
    var bs = menuButtons(rec);
    if (!rec || !bs.length) return;
    rec.menuAt = ((rec.menuAt || 0) + step + bs.length) % bs.length;
    bs[rec.menuAt].focus();
    if (G.Audio && G.Audio.ui) G.Audio.ui('move');
  }

  function pressMenu(rec) {
    rec = rec || current;
    var bs = menuButtons(rec);
    if (!bs.length) return;
    var b = bs[(rec && rec.menuAt) || 0] || bs[0];
    if (!b) return;
    if (b.tagName === 'SELECT') {
      var n = b.options.length;
      if (!n) return;
      b.selectedIndex = (b.selectedIndex + 1) % n;
      b.dispatchEvent(new Event('change'));
      if (G.Audio && G.Audio.ui) G.Audio.ui('click');
      return;
    }
    b.click();
  }

  /* A buy paints the counter again. Keep the list where the player left it. */
  function keepPlace(build) {
    var right = panel.querySelector('.panel-body .right');
    var left = panel.querySelector('.panel-body .left');
    var rightTop = right ? right.scrollTop : 0;
    var leftTop = left ? left.scrollTop : 0;
    build();
    function put() {
      var nextRight = panel.querySelector('.panel-body .right');
      var nextLeft = panel.querySelector('.panel-body .left');
      if (nextLeft) nextLeft.scrollTop = leftTop;
      if (nextRight) nextRight.scrollTop = rightTop;
    }
    put();
    if (rightTop || leftTop) requestAnimationFrame(put);
  }


  /* --------------------------------------------------------------- shop */

  function openShop(shop, who) {
    pendingOwner = who || 0;
    if (!S.get().created && !shop.salon) return;
    if (shop.salon) { openSalon(false, shop); return; }
    if (shop.kind === 'cafe') { openCafe(shop); return; }
    if (shop.kind === 'hall') { openHall(shop); return; }
    if (shop.kind === 'arcade') { openArcade(shop); return; }
    if (shop.kind === 'exchange') { openExchange(shop); return; }
    if (shop.kind === 'pier') { openPier(shop); return; }
    if (shop.kind === 'safehouse') {
      if (G.Town && G.Town.enterHome) G.Town.enterHome(pendingOwner || 0);
      return;
    }
    if (shop.kind === 'gate') {
      if (G.Town && G.Town.enterGate) G.Town.enterGate(pendingOwner || 0);
      return;
    }
    if (shop.kind === 'club') {
      if (G.Town && G.Town.enterClub) G.Town.enterClub(pendingOwner || 0);
      return;
    }
    if (shop.kind === 'guns') { openGuns(shop); return; }
    if (shop.kind === 'store') { openStore(shop); return; }
    if (shop.kind === 'tavern') { openTavern(shop); return; }
    if (shop.kind === 'bank') { openBank(shop); return; }
    if (shop.kind === 'hospital') { openHospital(shop); return; }
    if (shop.kind === 'police') { openPolice(shop); return; }
    if (shop.kind === 'market') { openMarket(shop); return; }
    if (shop.kind === 'fightclub') { openFightClub(shop); return; }
    if (shop.kind === 'gym') { openGym(shop); return; }
    if (shop.kind === 'chop') { openChop(shop); return; }
    if (shop.kind === 'cars') { openCars(shop); return; }
    if (shop.kind === 'customs') { openCustoms(shop); return; }
    if (shop.kind === 'yard') { openYard(shop); return; }
    if (shop.kind === 'paper') { openPaper(shop); return; }
    if (shop.kind === 'casino') { openCasino(shop); return; }
    if (shop.kind === 'cityhall') { openCityhall(shop); return; }
    if (shop.kind === 'pawn') { openPawn(shop); return; }
    var wear = wearOfLook();
    var tab = null;
    var tryOn = {};
    var selected = null;
    var shopFor = '';

    function pickShopFor(id) {
      shopFor = id || '';
      var next = shopMate(shopFor);
      wear = (next && (next.sex === 'male' || next.sex === 'female')) ? next.sex : wearOfLook();
      tab = null;
      tryOn = {};
      selected = null;
      build();
    }

    function build() {
      var st = S.get();
      var mate = shopMate(shopFor);
      if (shopFor && !mate) shopFor = '';
      var bag = mate ? (mate.inventory || {}) : st.inventory;
      var worn = mate ? (mate.equipped || {}) : st.equipped;
      var tabsForShop = clothingSlots(shop, wear);
      if (!tab || tabsForShop.indexOf(tab) < 0) tab = tabsForShop[0] || (shop.slots && shop.slots[0]);
      var scoreDef = shop.score ? G.World.ROBBERIES[shop.score] : null;
      var scoreLocked = !!(scoreDef && S.progress().level < scoreDef.levelReq);
      var smuggleWait = shop.side === 'smuggle' ? S.cooldownLeft('smuggle') : 0;
      var smuggleLocked = shop.side === 'smuggle' && S.progress().level < 8;
      var shown = lookForWear(mate ? mate.look : st.look, wear);
      var eq = eqForSex(Object.assign(clone(worn), tryOn), shown.sex);
      var readyKey = mate ? ((mate.weapons && mate.weapons.equipped) || '') : readiedKey(st);

      var prev = previewCanvas();
      paintAvatar(prev, shown, eq, readyKey);

      var stock = Cat.ITEM_LIST.filter(function (it) {
        return it.slot === tab && Cat.fitsWear(it, wear) && Cat.itemInShop(it, shop);
      });
      var grid = stock.length ? el('div', { class: 'grid' }, stock.map(function (it) {
        return itemCard(it, {
          owned: (bag[it.id] || 0) > 0,
          ownedText: 'x' + (bag[it.id] || 0),
          equipped: worn[it.slot] === it.id,
          selected: selected === it.id,
          shop: 'clothes',
          onclick: function () {
            selected = it.id;
            tryOn[it.slot] = tryOn[it.slot] === it.id ? null : it.id;
            build();
          }
        });
      })) : el('div', { class: 'empty-grid', text: 'Nothing in the ' + Cat.wearName(wear).toLowerCase() + ' cut.' });

      var detail;
      if (selected) {
        var it = Cat.ITEMS[selected];
        var ask = S.shelfPrice(it.price, 'clothes');
        var afford = st.gold >= ask;
        var fits = !mate || Cat.fitsBody(it.wear, mate.sex);
        var ownN = bag[it.id] || 0;
        var whoLine = mate ? (mate.name + (ownN ? (' owns ' + ownN) : ' does not own this')) : (ownN ? ('you own ' + ownN) : '');
        detail = el('div', { class: 'detail' }, [
          el('div', { class: 'detail-name', text: it.name }),
          el('div', { class: 'detail-meta', text: cutLine(it) + (whoLine ? ('  -  ' + whoLine) : '') }),
          el('div', { class: 'detail-actions' }, [
            el('button', {
              class: 'btn primary', disabled: (afford && fits) ? null : 'disabled',
              onclick: function () {
                var r = mate ? S.buyCompanionClothes(mate.id, it.id, false) : S.buy(it.id);
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            }, [el('i', { class: 'coin' }), 'Buy ' + ask]),
            el('button', {
              class: 'btn', disabled: (afford && fits) ? null : 'disabled',
              onclick: function () {
                var r;
                if (mate) {
                  r = S.buyCompanionClothes(mate.id, it.id, true);
                  if (r.ok) delete tryOn[it.slot];
                  toast(r.msg, r.ok ? 'good' : 'bad');
                } else {
                  r = S.buy(it.id);
                  if (r.ok) { S.equip(it.id); delete tryOn[it.slot]; }
                  toast(r.ok ? 'Bought and wearing ' + it.name + '!' : r.msg, r.ok ? 'good' : 'bad');
                }
                keepPlace(build);
              }
            }, ['Buy & wear'])
          ])
        ]);
        if (!fits) detail.appendChild(el('div', { class: 'hint bad', text: 'That cut does not fit ' + mate.name + '.' }));
        else if (!afford) detail.appendChild(el('div', { class: 'hint bad', text: 'You need ' + (ask - st.gold) + ' more gold. Coins turn up on the street.' }));
      } else {
        detail = el('div', { class: 'detail empty', text: mate ? ('Click an item to try it on ' + mate.name + '.') : 'Click an item to try it on.' });
      }

      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave shop'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          prev,
          mate ? el('p', { class: 'stat-line', text: 'Shopping for ' + mate.name + '.' }) : null,
          el('button', { class: 'btn small', text: 'Clear try-on', onclick: function () { tryOn = {}; selected = null; build(); } }),
          detail,
          shop.score ? el('button', {
            class: 'btn danger',
            text: scoreLocked ? ('Level ' + scoreDef.levelReq) : 'Crack the case',
            disabled: scoreLocked ? 'disabled' : null,
            onclick: function () { runScore(shop.score); }
          }) : null,
          shop.side === 'smuggle' ? el('button', {
            class: 'btn danger',
            text: smuggleLocked ? 'Level 8' : (smuggleWait ? 'Crate cooling' : 'Move a crate'),
            disabled: (smuggleLocked || smuggleWait) ? 'disabled' : null,
            onclick: function () { runSideJob(shop, build); }
          }) : null,
          shop.side === 'smuggle' ? el('button', {
            class: 'btn',
            text: smuggleLocked ? 'Arms at 8' : 'Nix\'s arms',
            disabled: smuggleLocked ? 'disabled' : null,
            onclick: function () { openBlackArms(shop); }
          }) : null
        ]),
        el('div', { class: 'right' }, [
          shopForTabs(shopFor, pickShopFor),
          tabs(Cat.WEARS, wear, function (id) { wear = id; tab = null; selected = null; build(); }),
          tabs(tabsForShop.map(function (s) { return { id: s, name: Cat.slotName(s) }; }), tab, function (id) { tab = id; build(); }),
          grid
        ])
      ]));
    }

    open('shop', build);
  }

  /* ----------------------------------------------------------- wardrobe */

  function openWardrobe() {
    var wear = wearOfLook();
    var tab = 'all';
    var selected = null;

    function build() {
      var st = S.get();
      var shown = lookForWear(st.look, wear);
      var prev = previewCanvas();
      paintAvatar(prev, shown, eqForSex(st.equipped, shown.sex), readiedKey(st));

      var ownedAll = Object.keys(st.inventory).map(function (id) { return Cat.ITEMS[id]; })
        .filter(function (it) { return it && Cat.fitsWear(it, wear); });
      var slotSeen = {};
      ownedAll.forEach(function (it) { slotSeen[it.slot] = true; });
      if (tab !== 'all' && !slotSeen[tab]) tab = 'all';
      var owned = ownedAll.filter(function (it) { return tab === 'all' || it.slot === tab; })
        .sort(function (a, b) { return a.slot === b.slot ? a.name.localeCompare(b.name) : a.slot.localeCompare(b.slot); });

      var grid = owned.length ? el('div', { class: 'grid' }, owned.map(function (it) {
        return itemCard(it, {
          owned: st.inventory[it.id] > 1,
          ownedText: 'x' + st.inventory[it.id],
          equipped: st.equipped[it.slot] === it.id,
          selected: selected === it.id,
          price: false,
          onclick: function () {
            selected = it.id;
            if (!S.toggle(it.id)) toast('That cut does not fit this body.', 'bad');
            build();
          }
        });
      })) : el('div', { class: 'empty-grid', text: 'Nothing in the ' + Cat.wearName(wear).toLowerCase() + ' cut yet.' });

      var detail;
      if (selected && S.owns(selected)) {
        var it = Cat.ITEMS[selected];
        detail = el('div', { class: 'detail' }, [
          el('div', { class: 'detail-name', text: it.name }),
          el('div', { class: 'detail-meta', text: cutLine(it) + '  -  x' + st.inventory[it.id] }),
          el('div', { class: 'detail-actions' }, [
            el('button', { class: 'btn', text: st.equipped[it.slot] === it.id ? 'Take off' : 'Wear', onclick: function () {
              if (!S.toggle(it.id)) toast('That cut does not fit this body.', 'bad');
              build();
            } }),
            el('button', {
              class: 'btn danger', onclick: function () {
                var r = S.sell(it.id);
                toast(r.msg, r.ok ? 'good' : 'bad');
                if (!S.owns(it.id)) selected = null;
                keepPlace(build);
              }
            }, ['Sell for ', el('i', { class: 'coin' }), String(S.sellPrice(it.id))])
          ])
        ]);
      } else {
        detail = el('div', { class: 'detail empty', text: 'Click an item to wear or take it off.' });
      }

      var slotTabs = [{ id: 'all', name: 'All' }].concat(Cat.SLOTS.filter(function (s) { return slotSeen[s.id]; }));
      panel.innerHTML = '';
      panel.appendChild(el('div', { class: 'panel-head', style: '--shop:#7b4a9e' }, [
        el('div', {}, [el('h2', { text: 'Wardrobe' }), el('p', { class: 'greet', text: Object.keys(st.inventory).length + ' different items owned' })]),
        el('div', { class: 'head-actions' }, [
          pocketCash(),
          el('button', {
            class: 'btn small', text: 'Undress all', onclick: function () {
              Cat.SLOTS.forEach(function (s) { if (st.equipped[s.id]) S.unequip(s.id); });
              build();
            }
          }),
          el('button', { class: 'btn ghost', text: 'Close', onclick: close })
        ])
      ]));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [prev, detail]),
        el('div', { class: 'right' }, [
          tabs(Cat.WEARS, wear, function (id) { wear = id; tab = 'all'; selected = null; build(); }),
          tabs(slotTabs, tab, function (id) { tab = id; build(); }),
          grid
        ])
      ]));
    }

    open('wardrobe', build);
  }

  /* --------------------------------------------------------- character */

  var CHAR_SECTIONS = [
    { id: 'guns', name: 'Guns' },
    { id: 'rides', name: 'Vehicles' },
    { id: 'stats', name: 'Stats' }
  ];

  function weaponPropIds() {
    var ids = {};
    Object.keys(G.World.WEAPONS).forEach(function (k) {
      var hand = G.World.WEAPONS[k].hand;
      if (hand) ids[hand] = true;
    });
    return ids;
  }

  function perkLabel(key) {
    if (G.World.COMBAT_PERKS && G.World.COMBAT_PERKS[key]) return G.World.COMBAT_PERKS[key].name;
    if (G.World.ABILITIES && G.World.ABILITIES[key]) return G.World.ABILITIES[key].name;
    var found = '';
    Object.keys(G.World.PERKS || {}).forEach(function (lvl) {
      (G.World.PERKS[lvl] || []).forEach(function (p) {
        if (p.key === key) found = p.name;
      });
    });
    return found || key;
  }

  function openCharacter(who) {
    var seat = (typeof who === 'number') ? (who ? 1 : 0) : ((typeof pendingOwner === 'number') ? pendingOwner : 0);
    var body = (S.peek && S.peek(seat)) || (seat === 0 ? S.get() : null);
    if (!body || !body.created) { toast('Finish your look first.'); return; }
    pendingOwner = seat;
    var section = 'guns';
    var props = weaponPropIds();

    function build() {
      var st = S.get();
      var sex = st.look && st.look.sex === 'female' ? 'female' : 'male';
      var prev = previewCanvas();
      paintAvatar(prev, st.look, eqForSex(st.equipped, sex), readiedKey(st));
      var mate = S.escortUnit ? S.escortUnit(st) : null;
      var mateFace = (mate && mate.look) ? portraitCanvas(mate.look, mate.equipped, mate.weapon) : null;
      var gunKey = (st.weapons && st.weapons.equipped) || 'fists';
      var ready = G.World.WEAPONS[gunKey];
      var gunName = (ready && ready.ammo) ? ready.name : 'Fists';
      var carId = (st.garage && st.garage.equipped) || '';
      var carDef = carId && G.World.CARS[carId];
      var worn = 0;
      Object.keys(st.equipped || {}).forEach(function (slot) {
        var id = st.equipped[slot];
        if (id && Cat.ITEMS[id] && !props[id]) worn += 1;
      });
      var tag = '';
      var whoName = (st.look && st.look.name) || 'You';
      var right;
      var extra = null;

      if (section === 'guns') {
        var order = { pistol: 0, shotgun: 1, rifle: 2, smg: 3 };
        var guns = ((st.weapons && st.weapons.owned) || []).filter(function (k) {
          var w = G.World.WEAPONS[k];
          return w && order[w.type] !== undefined;
        }).sort(function (a, b) {
          var wa = G.World.WEAPONS[a];
          var wb = G.World.WEAPONS[b];
          if (order[wa.type] !== order[wb.type]) return order[wa.type] - order[wb.type];
          return wa.name.localeCompare(wb.name);
        });
        right = el('div', {}, [
          el('p', { class: 'play-note', text: 'Purchased pistols, shotguns, rifles, and SMGs. The ready gun is the one that fires.' }),
          guns.length ? el('div', {}, guns.map(function (k) {
            var w = G.World.WEAPONS[k];
            var eq = gunKey === k;
            return el('div', { class: 'market-row' + (eq ? ' on' : '') }, [
              el('div', {}, [
                el('div', { class: 'detail-name', text: w.name + (eq ? '  ·  ready' : '') }),
                el('p', { class: 'stat-line', text: weaponBlurb(w) })
              ]),
              el('div', { text: eq ? 'Equipped' : 'Owned' }),
              el('button', {
                class: 'btn primary small',
                text: eq ? 'Holster' : 'Equip',
                onclick: function () {
                  var r = S.readyWeapon(eq ? '' : k);
                  toast(r.msg, r.ok ? 'good' : 'bad');
                  build();
                }
              })
            ]);
          })) : el('div', { class: 'empty-grid', text: 'No purchased gun in this pocket.' })
        ]);
      } else if (section === 'rides') {
        var cars = ((st.garage && st.garage.owned) || []).filter(function (id) { return G.World.CARS[id]; });
        if (carDef) {
          var sheet = S.carSheet(carId);
          extra = el('div', {}, [
            carStage(carId, sheet && sheet.paint, sheet),
            el('p', { class: 'stat-line', text: carDef.name + '  ·  equipped  ·  ' + (sheet ? sheet.fuel : 0) + '% gas' })
          ]);
        }
        right = el('div', {}, [
          el('p', { class: 'play-note', text: 'Lot 9 cars you own. The equipped car is the one you can drive.' }),
          cars.length ? el('div', {}, cars.map(function (id) {
            var car = G.World.CARS[id];
            var eq = carId === id;
            var rowSheet = S.carSheet(id);
            return el('div', { class: 'market-row' + (eq ? ' on' : '') }, [
              el('div', {}, [
                el('div', { class: 'detail-name', text: car.name + (eq ? '  ·  equipped' : '') }),
                el('p', { class: 'stat-line', text: 'x' + (rowSheet ? rowSheet.speed : car.speed) + ' street speed  ·  ' + (rowSheet ? rowSheet.fuel : 0) + '% gas' })
              ]),
              el('div', { text: eq ? 'Equipped' : 'Owned' }),
              el('button', {
                class: 'btn primary small',
                text: eq ? 'Pocket keys' : 'Equip',
                onclick: function () {
                  var r = S.equipCar(eq ? '' : id);
                  toast(r.msg, r.ok ? 'good' : 'bad');
                  build();
                }
              })
            ]);
          })) : el('div', { class: 'empty-grid', text: 'No Lot 9 car in this garage.' })
        ]);
      } else {
        var prog = S.progress();
        var attrs = st.attributes || {};
        var heatN = st.heat || 0;
        var stars = Math.min(5, Math.ceil(heatN));
        var heatText = ('★★★★★'.slice(0, stars) + '☆☆☆☆☆'.slice(stars)) + '  ' + (Math.round(heatN * 10) / 10);
        var cred = st.streetCred || 0;
        var abilityNames = (st.abilities || []).map(function (k) {
          return (G.World.ABILITIES[k] && G.World.ABILITIES[k].name) || k;
        });
        var perkNames = (st.perks || []).map(perkLabel);
        var wornNames = [];
        Cat.SLOTS.forEach(function (s) {
          var id = st.equipped && st.equipped[s.id];
          var it = id && Cat.ITEMS[id];
          if (it && !props[id]) wornNames.push(it.name);
        });
        var rec = st.stats || {};
        function statRow(label, value) {
          return el('div', { class: 'market-row' }, [
            el('div', { class: 'detail-name', text: label }),
            el('div', { text: value })
          ]);
        }
        right = el('div', {}, [
          el('p', { class: 'play-note', text: 'Read only. This page does not change your pocket or your loadout.' }),
          statRow('Name', whoName),
          statRow('HP', (st.hp || 0) + ' / ' + (st.maxHp || 0)),
          statRow('Armor', (function () {
            var plate = S.armorOf ? S.armorOf() : { name: 'None', points: 0, max: 0 };
            return plate.max ? (plate.name + '  ' + plate.points + ' / ' + plate.max) : 'None';
          })()),
          statRow('Level', String(prog.level)),
          statRow('XP', prog.into + ' / ' + prog.need),
          statRow('Heat', heatText),
          statRow('Cash', '$' + (st.gold || 0)),
          statRow('Bank', '$' + (st.bank || 0)),
          statRow('Street cred', cred + '  ·  ' + G.World.repName(cred)),
          statRow('Strength', String(attrs.str || 0)),
          statRow('Agility', String(attrs.agi || 0)),
          statRow('Toughness', String(attrs.tou || 0)),
          statRow('Charisma', String(attrs.cha || 0)),
          statRow('Intellect', String(attrs.int || 0)),
          statRow('Abilities', abilityNames.length ? abilityNames.join(', ') : 'None'),
          statRow('Perks', perkNames.length ? perkNames.join(', ') : 'None'),
          statRow('Fights', String(rec.fights || 0)),
          statRow('Kills', String(rec.kills || 0)),
          statRow('Jobs', String(rec.jobs || 0)),
          statRow('Hustles', String(rec.hustles || 0)),
          statRow('Ready gun', gunName),
          statRow('Vehicle', carDef ? carDef.name : 'On foot'),
          statRow('Worn', wornNames.length ? wornNames.join(', ') : 'Nothing worn')
        ]);
      }

      panel.innerHTML = '';
      panel.appendChild(el('div', { class: 'panel-head', style: '--shop:#1a3a6a' }, [
        el('div', {}, [
          el('h2', { text: tag + whoName }),
          el('p', { class: 'greet', text: worn + ' worn  ·  ' + gunName + '  ·  ' + (carDef ? carDef.name : 'On foot') })
        ]),
        el('button', { class: 'btn ghost', text: 'Close', onclick: close })
      ]));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [prev, mateFace, extra]),
        el('div', { class: 'right' }, [
          tabs(CHAR_SECTIONS, section, function (id) { section = id; build(); }),
          right
        ])
      ]));
    }

    open('character', build, null, seat);
  }

  /* -------------------------------------------------- salon / creator */

  function openSalon(firstRun, shop) {
    var draft = clone(S.get().look);
    Cat.normalizeLook(draft);
    var partnerPick = false;
    var picked = draft.premade || '';

    function loadPremade(p, keepName) {
      var name = keepName ? (draft.name || p.name) : p.name;
      draft.sex = p.sex;
      draft.skin = p.skin;
      draft.hairStyle = p.hairStyle;
      draft.hairColor = p.hairColor;
      draft.eyeStyle = p.eyeStyle;
      draft.eyeColor = p.eyeColor;
      draft.mouth = p.mouth;
      draft.name = (name || p.name).slice(0, 16);
      draft.premade = p.id;
      picked = p.id;
    }

    function swatches(list, key) {
      return el('div', { class: 'swatches' }, list.map(function (c) {
        return el('button', {
          class: 'swatch' + (draft[key] === c ? ' active' : ''),
          style: 'background:' + c,
          title: c,
          onclick: function () { draft[key] = c; build(); }
        });
      }));
    }

    function choices(list, key) {
      return el('div', { class: 'choices' }, list.map(function (v) {
        return el('button', {
          class: 'chip' + (draft[key] === v ? ' active' : ''),
          text: v,
          onclick: function () { draft[key] = v; build(); }
        });
      }));
    }

    function row(label, control) {
      return el('div', { class: 'row' }, [el('label', { text: label }), control]);
    }

    function sexChoices() {
      return el('div', { class: 'choices' }, Cat.BASE.sexes.map(function (v) {
        return el('button', {
          class: 'chip' + (draft.sex === v.id ? ' active' : ''),
          text: v.name,
          onclick: function () {
            draft.sex = v.id;
            var styles = Cat.hairFor(draft.sex);
            if (styles.indexOf(draft.hairStyle) < 0) draft.hairStyle = styles[0];
            if (picked && Cat.premadeById && Cat.premadeById(picked) && Cat.premadeById(picked).sex !== draft.sex) {
              picked = '';
              draft.premade = '';
            }
            build();
          }
        });
      }));
    }

    function randomise() {
      var B = Cat.BASE;
      function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
      draft.skin = pick(B.skins);
      draft.hairStyle = pick(Cat.hairFor(draft.sex));
      draft.hairColor = pick(B.hairColors);
      draft.eyeStyle = pick(B.eyeStyles);
      draft.eyeColor = pick(B.eyeColors);
      draft.mouth = pick(B.mouths);
      picked = '';
      draft.premade = '';
      build();
    }

    function previewEq(st) {
      var face = picked && Cat.premadeById ? Cat.premadeById(picked) : null;
      if (face && face.sex === draft.sex && Cat.outfitEq) return Cat.outfitEq(face.outfit);
      return eqForSex(st.equipped, draft.sex);
    }

    function outfitNote(id) {
      var face = id && Cat.premadeById ? Cat.premadeById(id) : null;
      if (!face) return 'Choose a face. Their starting clothes come with them.';
      var names = (face.outfit || []).map(function (itemId) {
        var item = Cat.ITEMS[itemId];
        return item ? item.name : '';
      }).filter(Boolean);
      return face.name + ' starts in ' + names.join(', ') + '.';
    }

    function premadeCards() {
      var list = Cat.PREMADES || [];
      if (!list.length) return null;
      return el('div', { class: 'grid' }, list.map(function (p) {
        var face = el('canvas', { class: 'premade-face', width: 72, height: 90 });
        A.paintFit(face, A.compose(p, Cat.outfitEq ? Cat.outfitEq(p.outfit) : {}), 1);
        return el('button', {
          class: 'card' + (picked === p.id ? ' selected' : ''),
          title: p.name,
          onclick: function () {
            loadPremade(p, false);
            if (nameInput) nameInput.value = draft.name;
            build();
          }
        }, [
          face,
          el('div', { class: 'card-name', text: p.name }),
          el('div', { class: 'card-price', text: p.sex === 'female' ? 'Female' : 'Male' })
        ]);
      }));
    }

    var nameInput = null;

    function build() {
      var st = S.get();
      var B = Cat.BASE;
      var prev = previewCanvas();
      paintAvatar(prev, draft, previewEq(st), readiedKey(st));

      nameInput = el('input', { type: 'text', maxlength: '16', value: draft.name, class: 'name-input' });
      nameInput.addEventListener('input', function () { draft.name = nameInput.value; });

      panel.innerHTML = '';
      panel.appendChild(el('div', { class: 'panel-head', style: '--shop:' + (shop ? shop.awning : '#58b38a') }, [
        el('div', {}, [
          el('h2', { text: firstRun ? (partnerPick ? 'Your partner' : 'Create your avatar') : (shop ? shop.name : 'Salon') }),
          el('p', { class: 'greet' }, firstRun
            ? [partnerPick
              ? 'Pick a premade. The clothes on them are already in the shops.'
              : 'Grand Theft Vibecode eats the nameless. Start from a premade, or build your own disaster. The Look can change the face. It cannot change the warrant.']
            : [el('b', { text: shop.keeper + ': ' }), shop.greeting])
        ]),
        firstRun ? null : el('button', { class: 'btn ghost', text: 'Leave', onclick: close })
      ]));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          prev,
          row('Name', nameInput),
          el('div', { class: 'detail-actions' }, [
            partnerPick ? null : el('button', { class: 'btn small', text: 'Randomise', onclick: randomise }),
            el('button', {
              class: 'btn primary', text: firstRun ? 'Hit the street' : 'Save look',
              onclick: function () {
                if (partnerPick && !(Cat.premadeById && Cat.premadeById(picked))) {
                  toast('Pick a premade.', '');
                  return;
                }
                draft.name = (nameInput.value || '').trim().slice(0, 16) || (partnerPick ? 'Partner' : 'Wanderer');
                draft.premade = picked || '';
                var wasFirst = !S.get().created;
                S.setLook(draft);
                if (wasFirst && picked && S.wearPremade) S.wearPremade(picked);
                if (S.setTicker) S.setTicker(draft.name + ' steps onto the block. V is waiting, and he is already disappointed.');
                toast(firstRun ? 'Welcome to Grand Theft Vibecode, ' + draft.name + '. Try not to die in the loading screen.' : 'Looking sharp. The street will fix that.', 'good');
                close();
              }
            })
          ])
        ]),
        el('div', { class: 'right form' }, partnerPick ? [
          row('Premade', premadeCards()),
          el('p', { class: 'play-note', text: outfitNote(picked) })
        ] : [
          (Cat.PREMADES && Cat.PREMADES.length && firstRun) ? row('Premade', premadeCards()) : null,
          row('Cut', sexChoices()),
          row('Skin', swatches(B.skins, 'skin')),
          row('Hair style', choices(Cat.hairFor(draft.sex), 'hairStyle')),
          row('Hair colour', swatches(B.hairColors, 'hairColor')),
          row('Eyes', choices(B.eyeStyles, 'eyeStyle')),
          row('Eye colour', swatches(B.eyeColors, 'eyeColor')),
          row('Mouth', choices(B.mouths, 'mouth'))
        ])
      ]));
    }

    open('salon', build);
  }

  /* --------------------------------------------------------------- hall */

  function pocketCash() {
    var seat = (current && typeof current.owner === 'number') ? current.owner : ((S.focus && S.focus()) || 0);
    var body = (S.peek && S.peek(seat)) || (S.get && S.get()) || {};
    var n = body.gold || 0;
    return el('div', { class: 'head-cash', title: 'Cash on hand', text: '$' + Number(n).toLocaleString() });
  }

  function economyShopId(shop) {
    if (!shop) return '';
    if (shop.kind === 'pawn') return 'clothes';
    if (shop.kind) return shop.kind;
    if (shop.slots && shop.slots.length) return 'clothes';
    return '';
  }

  function economyBanner(shop) {
    if (!S.economyNow) return '';
    var ev = S.economyNow();
    if (!ev || !ev.label) return '';
    var id = economyShopId(shop);
    if (ev.kind === 'sale' && ev.shop === id) return ev.label;
    if (id === 'market' && (ev.kind === 'flood' || ev.kind === 'hustle')) return ev.label;
    if (id === 'pier' && ev.kind === 'fish') return ev.label;
    if (id === 'fightclub' && ev.kind === 'purse') return ev.label;
    return '';
  }

  function panelHead(shop, leaveLabel) {
    var banner = economyBanner(shop);
    return el('div', { class: 'panel-head', style: '--shop:' + shop.awning }, [
      el('div', {}, [
        el('h2', { text: shop.name }),
        el('p', { class: 'greet' }, [el('b', { text: shop.keeper + ': ' }), shop.greeting]),
        banner ? el('p', { class: 'greet', text: banner }) : null
      ]),
      el('div', { class: 'head-actions' }, [
        pocketCash(),
        el('button', { class: 'btn ghost', text: leaveLabel || 'Leave', onclick: close })
      ])
    ]);
  }

  function turfBox() {
    var rows = S.territoryView().map(function (t) {
      var label = t.owned ? ('Yours · $' + t.income + '/dawn') : (t.locked ? ('Level ' + t.levelReq) : 'Take the block');
      return el('div', { class: 'quest' + (t.owned ? ' done' : '') }, [
        el('h3', { text: t.name }),
        el('p', { text: t.owned ? t.bonus : (t.rival + ' holds it. ' + t.bonus) }),
        el('button', {
          class: 'btn primary small',
          text: label,
          disabled: (t.owned || t.locked) ? 'disabled' : null,
          onclick: function () {
            if (t.owned || t.locked) return;
            close();
            openCombat(t.guards, {
              label: t.name,
              onWin: function () {
                var r = S.claimTerritory(t.key);
                toast(r.msg, 'good');
              }
            });
          }
        })
      ]);
    });
    return el('div', { class: 'turf-list' }, [el('p', { class: 'detail-name', text: 'Blocks' })].concat(rows));
  }

  function storyBox() {
    var m = S.currentStory && S.currentStory();
    if (!m) {
      return el('div', { class: 'story-block' }, [
        el('h3', { text: 'The city is yours' }),
        el('p', { text: 'The table held. The paper ran your name. Grand Theft Vibecode answers to you now, which is a horrifying sentence for everyone involved, including you.' })
      ]);
    }
    var lv = S.progress().level;
    var why = (S.storyLock && S.storyLock(m)) || '';
    if (!why && lv < m.levelReq) why = 'Need level ' + m.levelReq;
    var locked = !!why;
    var who = current ? (current.owner || 0) : 0;
    return el('div', { class: 'story-block' }, [
      el('h3', { text: m.name }),
      el('p', { text: m.intro }),
      el('p', { class: 'stat-line', text: locked ? why : ('Squad: ' + m.squad.map(function (k) {
        if (G.World.enemyName) return G.World.enemyName(k);
        return (G.World.ENEMIES[k] && G.World.ENEMIES[k].name) || k;
      }).join(', ')) }),
      el('p', { class: 'stat-line', text: 'Pays $' + ((m.reward && m.reward.cash) || 0) + ' and ' + ((m.reward && m.reward.cred) || 0) + ' cred.' }),
      el('div', { class: 'story-actions' }, [
        el('button', {
          class: 'btn',
          text: 'Hear it',
          onclick: function () {
            openDialogue({ id: 'v', name: 'V', line: m.intro }, who, 'mission:' + m.id);
          }
        }),
        el('button', {
          class: 'btn primary',
          text: locked ? 'Not yet' : 'Run it',
          disabled: locked ? 'disabled' : null,
          onclick: function () {
            if (locked) return;
            runStoryMission(m.id, who, false);
          }
        })
      ])
    ]);
  }

  function openHall(shop) {
    function build() {
      var info = S.progress();
      var st = S.get();
      var bar = el('div', { class: 'xp' }, [
        el('span', { style: 'width:' + Math.round(100 * info.into / info.need) + '%' })
      ]);
      var list = el('div', {}, S.questView().map(function (q) {
        var claim = el('button', {
          class: 'btn primary small',
          text: q.claimed ? 'Claimed' : (q.done ? 'Claim ' + q.reward : q.progress + ' / ' + q.need),
          disabled: (q.done && !q.claimed) ? null : 'disabled',
          onclick: function () {
            var r = S.claimQuest(q.id);
            toast(r.msg, r.ok ? 'good' : 'bad');
            build();
          }
        });
        return el('div', { class: 'quest' + (q.done ? ' done' : '') }, [
          el('h3', { text: q.title }),
          el('p', { text: q.text }),
          el('p', { text: 'Reward ' + q.reward + ' gold, ' + q.xp + ' xp' }),
          claim
        ]);
      }));
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Back to town'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Level ' + info.level }),
          bar,
          el('p', { class: 'stat-line', text: info.into + ' / ' + info.need + ' xp to next level' }),
          el('p', { class: 'stat-line', text: 'Fish landed ' + (st.stats.fish || 0) }),
          el('p', { class: 'stat-line', text: 'Fights won ' + (st.stats.fights || 0) }),
          el('p', { class: 'stat-line', text: 'Jobs claimed ' + (st.stats.quests || 0) }),
          el('p', { class: 'stat-line', text: 'Street cred ' + (st.streetCred || 0) })
        ]),
        el('div', { class: 'right' }, [
          storyBox(),
          turfBox(),
          el('p', { class: 'play-note', text: 'Daily jobs refresh at dawn. The Herald, Dock Yard, St. Mary\'s, City Hall, and Lot 9 all hire. A block you take pays out when you sleep. Hear a main job here, or talk to V on the street. The crew will talk back.' }),
          list
        ])
      ]));
    }
    open('hall', build);
  }

  /* --------------------------------------------------------------- jobs */

  function playMini(shop, rebuild, game, spec) {
    var host = el('div', { class: 'mini-host' });
    var note = el('p', { class: 'play-note', text: spec.intro || '' });
    panel.innerHTML = '';
    panel.appendChild(panelHead(shop, spec.leave || 'Walk away'));
    panel.appendChild(el('div', { class: 'panel-body play-screen' }, [
      el('div', { class: 'play-fill' }, [
        el('div', { class: 'detail-name', text: spec.title || shop.name }),
        el('p', { class: 'stat-line', text: spec.blurb || '' }),
        note,
        host
      ])
    ]));
    if (current) current.playing = true;
    var run = G.Mini.play(host, game, {
      level: spec.level || S.progress().level,
      dc: spec.dc || 10,
      speed: spec.speed || 1,
      tires: spec.tires || 0,
      grip: spec.grip || 0,
      tier: spec.tier || '',
      car: spec.car || null,
      name: spec.name || '',
      skill: typeof spec.skill === 'number' ? spec.skill : undefined,
      onProgress: spec.onProgress || null,
      onAbort: spec.onAbort || null,
      onDone: function (res) {
        if (current) current.playing = false;
        note.textContent = res.note || '';
        if (spec.finish) spec.finish(res, function () {
          host.appendChild(el('button', {
            class: 'btn',
            text: 'Back',
            onclick: function () { rebuild(); }
          }));
        });
      }
    });
    if (current) {
      var prev = current.cleanup;
      current.cleanup = function () {
        if (current) current.playing = false;
        run.stop();
        if (prev) prev();
      };
    }
    return run;
  }

  /* --------------------------------------------------------------- cafe */

  function openCafe(shop) {
    var live = null;
    function stop() { if (live) { live.stop(); live = null; } }
    function build() {
      stop();
      var wait = S.cooldownLeft('shift');
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Clock out'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'The grill' }),
          el('p', { class: 'stat-line', text: 'Tickets name the toppings. Pay follows the clean dogs.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: wait ? 'The grill is resting. ' + Math.ceil(wait / 1000) + 's.' : 'Five tickets, relish included. The third is a rush and counts double.' }),
          el('button', {
            class: 'btn primary',
            text: wait ? 'Resting' : 'Start shift',
            disabled: wait ? 'disabled' : null,
            onclick: function () {
              if (S.cooldownLeft('shift') > 0) return;
              live = playMini(shop, build, 'grill', {
                title: 'The grill',
                blurb: 'Lucky Dog runs on speed, relish, and the right onion.',
                intro: 'Follow the ticket. The bracket is the next topping. Keys 1 to 5. The rush ticket counts double.',
                leave: 'Clock out',
                finish: function (res, back) {
                  var gold = 20 + res.perfect * 18;
                  var r = S.finishJob('shift', gold, 0, { tier: res.perfect || 0 });
                  toast(r.ok ? ('Shift done. +$' + gold + '.' + xpBit(r)) : r.msg, r.ok ? 'good' : 'bad');
                  back();
                }
              });
            }
          })
        ])
      ]));
    }
    open('cafe', build, stop);
  }

  /* ---------------------------------------------------------------- pier */

  function openPier(shop) {
    var live = null;
    function stop() { if (live) { live.stop(); live = null; } }
    function build() {
      stop();
      var wait = S.cooldownLeft('fish');
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave the pier'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Night fishing' }),
          el('p', { class: 'stat-line', text: 'Cast over the school. Set the hook on the bite. Reel while it tires, and give line when it runs.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: wait ? ('The water needs a moment. ' + Math.ceil(wait / 1000) + 's.') : ((S.economyNow() && S.economyNow().kind === 'fish') ? 'Marlow is paying double on every fish. Each cast pays on the spot.' : 'The fish are already swimming. Each cast pays on the spot. You stay out until you leave the pier.') }),
          el('button', {
            class: 'btn primary',
            text: wait ? 'Waiting' : 'Cast',
            disabled: wait ? 'disabled' : null,
            onclick: function () {
              if (S.cooldownLeft('fish') > 0) return;
              live = playMini(shop, build, 'pier', {
                title: 'Night fishing',
                blurb: 'Marlow pays for each fish that leaves the water. Stay until you leave the pier.',
                intro: 'Aim the bobber. Set the hook when it dies. Hold to reel, and let go on a run. A catch or a miss sets up the next cast.',
                leave: 'Leave the pier',
                onProgress: function (res) {
                  if (!res || typeof res.caught !== 'boolean') return;
                  var hit = !!res.caught;
                  var named = res.fish || '';
                  var gold = named ? (typeof res.gold === 'number' ? res.gold : 0) : 0;
                  var r = S.finishJob('fish', gold, 0, { caught: hit, tier: hit ? (res.perfect || 0) : 0, miss: !hit });
                  var msg = !r.ok ? r.msg : (named ? ('You landed ' + named + '. +$' + r.gold + '.' + xpBit(r)) : (res.note || 'The line comes up empty.'));
                  toast(msg, hit ? 'good' : '');
                },
                finish: function () {}
              });
            }
          })
        ])
      ]));
    }
    open('pier', build, stop);
  }

  /* ------------------------------------------------------------- arcade */

  function openArcade(shop) {
    var live = null;
    function stop() { if (live) { live.stop(); live = null; } }
    function build() {
      stop();
      var wait = S.cooldownLeft('play');
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave the floor'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Keep the beat' }),
          el('p', { class: 'stat-line', text: 'Jax calls three phrases. The floor tips a clean bar.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: wait ? 'Jax is resetting the floor. ' + Math.ceil(wait / 1000) + 's.' : 'Watch the pads, then answer. Keys 1 to 4.' }),
          el('button', {
            class: 'btn primary',
            text: wait ? 'Cooling down' : 'Take the floor',
            disabled: wait ? 'disabled' : null,
            onclick: function () {
              if (S.cooldownLeft('play') > 0) return;
              live = playMini(shop, build, 'velvet', {
                title: 'Velvet floor',
                blurb: 'Kick, snare, hat, vox. The room pays attention.',
                intro: 'Watch the phrase once, then play it back from memory. Keys 1 to 4.',
                leave: 'Leave the floor',
                finish: function (res, back) {
                  var gold = res.perfect * 22;
                  var r = S.finishJob('play', gold, 0, { tier: res.perfect || 0 });
                  toast(r.ok ? ('The floor settles. +$' + gold + '.' + xpBit(r)) : r.msg, r.ok && gold ? 'good' : '');
                  back();
                }
              });
            }
          })
        ])
      ]));
    }
    open('arcade', build, stop);
  }

  /* ------------------------------------------------------------ exchange */

  function openExchange(shop) {
    var selected = null;
    function build() {
      var st = S.get();
      var owned = Object.keys(st.inventory).map(function (id) { return Cat.ITEMS[id]; })
        .filter(function (it) { return !!it; })
        .sort(function (a, b) { return a.name.localeCompare(b.name); });
      var grid = owned.length ? el('div', { class: 'grid' }, owned.map(function (it) {
        var card = itemCard(it, {
          owned: st.inventory[it.id] > 1,
          ownedText: 'x' + st.inventory[it.id],
          equipped: st.equipped[it.slot] === it.id,
          selected: selected === it.id,
          price: false,
          onclick: function () { selected = it.id; build(); }
        });
        return card;
      })) : el('div', { class: 'empty-grid', text: 'Nothing to sell. Shops are back down the street.' });
      var detail;
      if (selected && S.owns(selected)) {
        var it = Cat.ITEMS[selected];
        var price = S.sellPrice(it.id, 0.7);
        detail = el('div', { class: 'detail' }, [
          el('div', { class: 'detail-name', text: it.name }),
          el('div', { class: 'detail-meta', text: 'Pays 70%  -  you own ' + st.inventory[it.id] }),
          el('button', {
            class: 'btn danger',
            onclick: function () {
              var r = S.sellAt(it.id, 0.7);
              toast(r.msg, r.ok ? 'good' : 'bad');
              if (!S.owns(it.id)) selected = null;
              keepPlace(build);
            }
          }, ['Sell for ', el('i', { class: 'coin' }), String(price)])
        ]);
      } else {
        detail = el('div', { class: 'detail empty', text: 'Pick something from your pack.' });
      }
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [detail]),
        el('div', { class: 'right' }, [grid])
      ]));
    }
    open('exchange', build);
  }

  function openPawn(shop) {
    var mode = 'buy';
    var wear = wearOfLook();
    var tab = null;
    var tryOn = {};
    var selected = null;
    var shopFor = '';
    function pickShopFor(id) {
      shopFor = id || '';
      var next = shopMate(shopFor);
      wear = (next && (next.sex === 'male' || next.sex === 'female')) ? next.sex : wearOfLook();
      tab = null;
      tryOn = {};
      selected = null;
      build();
    }
    function build() {
      if (mode === 'fence') {
        openExchange(shop);
        return;
      }
      var st = S.get();
      var mate = shopMate(shopFor);
      if (shopFor && !mate) shopFor = '';
      var bag = mate ? (mate.inventory || {}) : st.inventory;
      var worn = mate ? (mate.equipped || {}) : st.equipped;
      var tabsForShop = clothingSlots(shop, wear);
      if (!tab || tabsForShop.indexOf(tab) < 0) tab = tabsForShop[0] || (shop.slots && shop.slots[0]);
      var shown = lookForWear(mate ? mate.look : st.look, wear);
      var eq = eqForSex(Object.assign(clone(worn), tryOn), shown.sex);
      var prev = previewCanvas();
      paintAvatar(prev, shown, eq, mate ? ((mate.weapons && mate.weapons.equipped) || '') : readiedKey(st));
      var stock = Cat.ITEM_LIST.filter(function (it) {
        return it.slot === tab && Cat.fitsWear(it, wear) && Cat.itemInShop(it, shop);
      });
      var grid = stock.length ? el('div', { class: 'grid' }, stock.map(function (it) {
        return itemCard(it, {
          owned: (bag[it.id] || 0) > 0,
          ownedText: 'x' + (bag[it.id] || 0),
          equipped: worn[it.slot] === it.id,
          selected: selected === it.id,
          shop: 'clothes',
          onclick: function () {
            selected = it.id;
            tryOn[it.slot] = tryOn[it.slot] === it.id ? null : it.id;
            build();
          }
        });
      })) : el('div', { class: 'empty-grid', text: 'Nothing in the ' + Cat.wearName(wear).toLowerCase() + ' cut.' });
      var detail = selected ? (function () {
        var it = Cat.ITEMS[selected];
        var ask = S.shelfPrice(it.price, 'clothes');
        var afford = st.gold >= ask;
        var fits = !mate || Cat.fitsBody(it.wear, mate.sex);
        return el('div', { class: 'detail' }, [
          el('div', { class: 'detail-name', text: it.name }),
          el('div', { class: 'detail-actions' }, [
            el('button', {
              class: 'btn primary', disabled: (afford && fits) ? null : 'disabled',
              onclick: function () {
                var r = mate ? S.buyCompanionClothes(mate.id, it.id, false) : S.buy(it.id);
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            }, [el('i', { class: 'coin' }), 'Buy ' + ask]),
            el('button', {
              class: 'btn', disabled: (afford && fits) ? null : 'disabled',
              onclick: function () {
                var r = mate ? S.buyCompanionClothes(mate.id, it.id, true) : (function () {
                  var bought = S.buy(it.id);
                  if (bought.ok) S.equip(it.id);
                  return bought;
                })();
                if (r.ok) delete tryOn[it.slot];
                toast(mate ? r.msg : (r.ok ? ('Bought and wearing ' + it.name + '.') : r.msg), r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            }, ['Buy & wear'])
          ]),
          (!fits) ? el('div', { class: 'hint bad', text: 'That cut does not fit ' + mate.name + '.' }) : null
        ]);
      })() : el('div', { class: 'detail empty', text: mate ? ('Shopping for ' + mate.name + '.') : 'Click a trinket, or fence what you already carry.' });
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          prev,
          el('button', { class: 'btn small', text: 'Fence my stuff', onclick: function () { openExchange(shop); } }),
          detail
        ]),
        el('div', { class: 'right' }, [
          shopForTabs(shopFor, pickShopFor),
          tabs(Cat.WEARS, wear, function (id) { wear = id; tab = null; selected = null; build(); }),
          tabs(tabsForShop.map(function (s) { return { id: s, name: Cat.slotName(s) }; }), tab, function (id) { tab = id; build(); }),
          grid
        ])
      ]));
    }
    open('pawn', build);
  }

  function sleepHere() {
    var r = S.sleep();
    if (!r || !r.ok) { toast((r && r.msg) || 'Not yet.', ''); return; }
    var msg = 'You wake at 6. The heat is gone. Day ' + r.day;
    if (r.blocks) msg += '. Blocks $' + r.blocks;
    if (r.fronts) msg += '. Fronts $' + r.fronts;
    if (r.cooked && r.cooked.length) msg += '. Lab cooked ' + r.cooked.join(', ');
    toast(msg + '.', 'good');
  }

  function homeHead(title, blurb) {
    var shop = Cat.shopById('safehouse') || { awning: '#8b1e1e', greeting: 'Yours.' };
    return el('div', { class: 'panel-head', style: '--shop:' + shop.awning }, [
      el('div', {}, [
        el('h2', { text: title }),
        el('p', { class: 'greet' }, [el('b', { text: 'You: ' }), blurb || shop.greeting])
      ]),
      el('div', { class: 'head-actions' }, [
        pocketCash(),
        el('button', { class: 'btn ghost', text: 'Back', onclick: close })
      ])
    ]);
  }

  function openStash() {
    function build() {
      var st = S.get();
      var lot = S.buyStep();
      var rows = Object.keys(G.World.PRODUCTS).map(function (k) {
        var d = G.World.PRODUCTS[k];
        var pockets = (st.product && st.product[k]) || 0;
        var held = (st.stash && st.stash[k]) || 0;
        if (!pockets && !held) return null;
        return el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: d.name }),
            el('p', { class: 'stat-line', text: 'Pockets ' + pockets + '  ·  safe ' + held })
          ]),
          el('button', { class: 'btn small', text: 'Store 5', onclick: function () {
            var r = S.stashMove(k, 'store', 5);
            toast(r.msg, r.ok ? 'good' : 'bad');
            build();
          } }),
          lot > 5 ? el('button', { class: 'btn small', text: 'Store ' + lot, onclick: function () {
            var r = S.stashMove(k, 'store', lot);
            toast(r.msg, r.ok ? 'good' : 'bad');
            build();
          } }) : null,
          el('button', { class: 'btn small', text: 'Store all', onclick: function () {
            var r = S.stashMove(k, 'store', 'all');
            toast(r.msg, r.ok ? 'good' : 'bad');
            build();
          } }),
          el('button', { class: 'btn small', text: 'Take 5', onclick: function () {
            var r = S.stashMove(k, 'take', 5);
            toast(r.msg, r.ok ? 'good' : 'bad');
            build();
          } }),
          lot > 5 ? el('button', { class: 'btn small', text: 'Take ' + lot, onclick: function () {
            var r = S.stashMove(k, 'take', lot);
            toast(r.msg, r.ok ? 'good' : 'bad');
            build();
          } }) : null
        ]);
      }).filter(Boolean);
      var next = S.nextHouse();
      var upgrade = next
        ? el('button', {
          class: 'btn small',
          text: 'Build the house  $' + next.cost,
          onclick: function () {
            var r = S.upgradeStash();
            toast(r.msg, r.ok ? 'good' : 'bad');
            build();
          }
        })
        : el('p', { class: 'stat-line', text: 'The house is built out.' });
      var soon = next ? S.buyStep(next.level) : lot;
      var nextLine = next
        ? el('p', { class: 'stat-line', text: 'Next build: +' + next.pockets + ' pockets, +' + next.stash + ' in the safe.' + (soon > lot ? (' The market then adds ' + soon + ' at a time.') : '') })
        : el('p', { class: 'stat-line', text: 'Pockets and the safe are as large as they get. The market adds ' + lot + ' at a time.' });
      panel.innerHTML = '';
      panel.appendChild(homeHead('Safe', 'Off your person. The walls hold the rest.'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('p', { class: 'stat-line', text: 'Safe ' + S.stashUsed() + ' / ' + S.stashCap() + '.' }),
          el('p', { class: 'stat-line', text: 'Pockets ' + S.carryUsed() + ' / ' + S.carryCap() + '.' }),
          upgrade,
          nextLine
        ]),
        el('div', { class: 'right' }, rows.length ? rows : [
          el('p', { class: 'play-note', text: 'Nothing in your pockets or the safe.' })
        ])
      ]));
    }
    open('stash', build);
  }

  function openCabinet() {
    function build() {
      var st = S.get();
      var h = S.hud();
      var buttons = Object.keys(G.World.CONSUMABLES).filter(function (k) {
        return !G.World.CONSUMABLES[k].cars;
      }).map(function (k) {
        var c = G.World.CONSUMABLES[k];
        var n = (st.consumables && st.consumables[k]) || 0;
        return el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: c.name }),
            el('p', { class: 'stat-line', text: c.desc + '  ·  carry ' + n })
          ]),
          el('div', { class: 'detail-actions' }, [
            el('button', {
              class: 'btn small',
              text: 'Use',
              disabled: n > 0 ? null : 'disabled',
              onclick: function () {
                var r = S.useConsumable(k);
                toast(r.msg, r.ok ? 'good' : 'bad');
                build();
              }
            })
          ].concat(companionHealButtons(k, build)))
        ]);
      });
      panel.innerHTML = '';
      panel.appendChild(homeHead('Cabinet', 'Bandages and the rest of the home kit.'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('p', { class: 'stat-line', text: 'HP ' + h.hp + ' / ' + h.maxHp }),
          el('p', { class: 'stat-line', text: h.armorMax ? ('Armor ' + h.armor + ' / ' + h.armorMax) : 'Armor none' })
        ]),
        el('div', { class: 'right' }, buttons)
      ]));
    }
    open('cabinet', build);
  }

  function openComputer() {
    var tab = 'jobs';
    function build() {
      var dawn = S.dawnTake();
      var right;
      if (tab === 'fronts') {
        right = el('div', {}, [
          el('p', { class: 'play-note', text: 'A front pays at dawn, when you sleep. Dawn take is $' + (dawn.blocks + dawn.fronts) + (dawn.friday ? ' (Friday rush).' : '.') + ' A companion running it also skims their cut into your pockets every hour.' })
        ].concat(S.businessView().map(function (b) {
          var label = b.owned ? ('Owned · $' + b.income + '/dawn') : (b.locked ? ('Level ' + b.levelReq) : ('Buy $' + b.price));
          return el('div', { class: 'quest' + (b.owned ? ' done' : '') }, [
            el('h3', { text: b.name }),
            el('p', { text: b.note }),
            el('button', {
              class: 'btn primary small',
              text: label,
              disabled: (b.owned || b.locked) ? 'disabled' : null,
              onclick: function () {
                var r = S.buyBusiness(b.key);
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            })
          ]);
        })));
      } else {
        var list = el('div', {}, S.questView().map(function (q) {
          return el('div', { class: 'quest' + (q.done ? ' done' : '') }, [
            el('h3', { text: q.title }),
            el('p', { text: q.text }),
            el('p', { text: 'Reward ' + q.reward + ' gold, ' + q.xp + ' xp' }),
            el('button', {
              class: 'btn primary small',
              text: q.claimed ? 'Claimed' : (q.done ? 'Claim ' + q.reward : q.progress + ' / ' + q.need),
              disabled: (q.done && !q.claimed) ? null : 'disabled',
              onclick: function () {
                var r = S.claimQuest(q.id);
                toast(r.msg, r.ok ? 'good' : 'bad');
                build();
              }
            })
          ]);
        }));
        right = el('div', {}, [
          storyBox(),
          turfBox(),
          el('p', { class: 'play-note', text: 'Same board as the Den. A block pays when you sleep. Daily work still hires at the Herald, Dock Yard, St. Mary\'s, City Hall, and Lot 9.' }),
          list
        ]);
      }
      var info = S.progress();
      var bar = el('div', { class: 'xp' }, [
        el('span', { style: 'width:' + Math.round(100 * info.into / Math.max(1, info.need)) + '%' })
      ]);
      panel.innerHTML = '';
      panel.appendChild(homeHead('Computer', 'Jobs on one screen. Fronts on the other.'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Level ' + info.level }),
          bar,
          el('p', { class: 'stat-line', text: info.into + ' / ' + info.need + ' xp' }),
          el('p', { class: 'stat-line', text: 'Dawn pays $' + (dawn.blocks + dawn.fronts) + (dawn.friday ? ' (Friday rush)' : '') }),
          el('p', { class: 'stat-line', text: 'Bank $' + (S.get().bank || 0).toLocaleString() })
        ]),
        el('div', { class: 'right' }, [
          tabs([
            { id: 'jobs', name: 'Jobs' },
            { id: 'fronts', name: 'Fronts' }
          ], tab, function (id) { tab = id; build(); }),
          right
        ])
      ]));
    }
    open('computer', build);
  }

  function openCrewHome() {
    function build() {
      function card(c) {
        var face = crewLook(c.id);
        var kids = [
          face ? portraitCanvas(face.look, face.equipped, face.weapon) : null,
          el('h3', { text: c.name + ' · ' + c.role }),
          el('p', { text: c.note }),
          el('p', { class: 'stat-line', text: c.hired ? ((c.post === 'score' ? 'Watching the next score.' : (c.post ? ('Runs ' + ((G.World.BUSINESSES[c.post] && G.World.BUSINESSES[c.post].name) || c.post) + '.') : 'On call.')) + ' Carries ' + (c.weaponName || 'Fists') + '. HP ' + c.hp + '/' + c.maxHp + '.') : 'Not with you yet.' }),
          el('button', {
            class: 'btn small',
            text: c.hired ? 'With them' : 'Talk',
            onclick: function () {
              var who = current ? (current.owner || 0) : 0;
              if (c.hired) openCompanion(c.id, who);
              else openDialogue({ id: c.id, name: c.name, line: c.note }, who);
            }
          })
        ];
        if (!c.hired) {
          kids.push(el('button', {
            class: 'btn primary small',
            text: c.locked ? ('Level ' + c.levelReq) : 'Pull them out',
            disabled: c.locked ? 'disabled' : null,
            onclick: function () {
              if (c.locked) return;
              close();
              openCombat(c.rescue, {
                label: 'Rescuing ' + c.name,
                onWin: function () {
                  var r = S.recruitCrew(c.id);
                  toast(r.msg, 'good');
                }
              });
            }
          }));
        } else {
          kids.push(el('button', {
            class: 'btn small' + (c.post === 'score' ? ' primary' : ''),
            text: c.post === 'score' ? 'On the score' : 'Watch the score',
            onclick: function () {
              var r = S.assignCrew(c.id, c.post === 'score' ? '' : 'score');
              toast(r.msg, r.ok ? 'good' : 'bad');
              build();
            }
          }));
          c.fronts.forEach(function (f) {
            kids.push(el('button', {
              class: 'btn small' + (c.post === f.key ? ' primary' : ''),
              text: (c.post === f.key ? 'Runs ' : 'Run ') + f.name,
              onclick: function () {
                var r = S.assignCrew(c.id, c.post === f.key ? '' : f.key);
                toast(r.msg, r.ok ? 'good' : 'bad');
                build();
              }
            }));
          });
        }
        return el('div', { class: 'quest' + (c.hired ? ' done' : '') }, kids);
      }
      var all = S.crewView();
      function block(title, sex) {
        return el('div', { class: 'crew-cut' }, [
          el('p', { class: 'detail-name', text: title })
        ].concat(all.filter(function (c) { return c.sex === sex; }).map(card)));
      }
      panel.innerHTML = '';
      panel.appendChild(homeHead('Couch', 'Call the crew. Watch a score, or put someone on a front.'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('p', { class: 'play-note', text: 'Watch a score to cut heat. Run a front to fatten dawn. Dahlia adds 40% at dawn. Anyone else adds 25%. On the floor they also skim that front\'s income into your pockets every hour: Roxy 5%, then 5% more for each companion after her.' })
        ]),
        el('div', { class: 'right' }, [
          block('Female', 'female'),
          block('Male', 'male')
        ])
      ]));
    }
    open('crew', build);
  }

  function useHome(id, who) {
    pendingOwner = 0;
    if (!S.get().created) { toast('Finish your look first.'); return; }
    if (id === 'bed') { sleepHere(); return; }
    if (id === 'wardrobe') { openWardrobe(); return; }
    if (id === 'computer') { openComputer(); return; }
    if (id === 'stash') { openStash(); return; }
    if (id === 'cabinet') { openCabinet(); return; }
    if (id === 'couch') { openCrewHome(); return; }
  }

  function weaponBlurb(w) {
    var line = w.type + '  ·  ' + w.min + '-' + w.max + '  ·  ' + Math.round(w.crit * 100) + '% crit';
    if (w.ammo && G.World.AMMO[w.ammo]) {
      line += '  ·  ' + G.World.AMMO[w.ammo].name + ' ×' + (w.rounds || 1) + '  ·  belt ' + S.ammoCount(w.ammo);
    }
    return line;
  }

  function ammoRow(k, build) {
    var a = G.World.AMMO[k];
    var n = S.ammoCount(k);
    return el('div', { class: 'market-row' }, [
      el('div', {}, [
        el('div', { class: 'detail-name', text: a.name + '  ·  ' + n }),
        el('p', { class: 'stat-line', text: 'Box of ' + a.pack })
      ]),
      el('div', { text: '$' + S.priceOf(a.price, 'guns') }),
      el('button', {
        class: 'btn primary small',
        text: 'Buy',
        onclick: function () {
          var r = S.buyAmmo(k);
          toast(r.msg, r.ok ? 'good' : 'bad');
          keepPlace(build);
        }
      })
    ]);
  }

  function fittedNames(key, crewId) {
    var list;
    if (crewId) {
      var mate = shopMate(crewId);
      list = (mate && mate.gunMods && mate.gunMods[key]) || [];
    } else {
      var st = S.get();
      list = (st.gunMods && st.gunMods[key]) || [];
    }
    var names = [];
    list.forEach(function (id) {
      var m = G.World.GUN_MODS && G.World.GUN_MODS[id];
      if (m) names.push(m.name);
    });
    return names;
  }

  function weaponRow(k, build, crewId) {
    var w = G.World.WEAPONS[k];
    var mate = crewId ? shopMate(crewId) : null;
    var owned;
    var eq;
    if (mate) {
      owned = mate.weapons.owned.indexOf(k) >= 0;
      eq = mate.weapons.equipped === k;
    } else {
      var st = S.get();
      owned = st.weapons.owned.indexOf(k) >= 0;
      eq = st.weapons.equipped === k;
    }
    var names = fittedNames(k, crewId);
    return el('div', { class: 'market-row' }, [
      el('div', {}, [
        el('div', { class: 'detail-name', text: w.name + (eq ? '  ·  ready' : owned ? '  ·  owned' : '') }),
        el('p', { class: 'stat-line', text: weaponBlurb(w) + (names.length ? ('  ·  ' + names.join(', ')) : '') })
      ]),
      el('div', { text: owned ? '—' : '$' + S.priceOf(w.price, 'guns') }),
      el('button', {
        class: 'btn primary small',
        text: owned ? (eq ? 'Ready' : 'Equip') : 'Buy',
        disabled: (owned && eq) ? 'disabled' : null,
        onclick: function () {
          var r = mate ? S.buyCompanionWeapon(mate.id, k) : S.buyWeapon(k);
          toast(r.msg, r.ok ? 'good' : 'bad');
          keepPlace(build);
        }
      })
    ]);
  }

  function modRow(id, build, crewId) {
    var m = G.World.GUN_MODS[id];
    var mate = crewId ? shopMate(crewId) : null;
    var st = S.get();
    var key = mate
      ? ((mate.weapons && mate.weapons.equipped) || 'fists')
      : ((st.weapons && st.weapons.equipped) || 'fists');
    var ownedGuns = mate ? (mate.weapons && mate.weapons.owned) : st.weapons.owned;
    var w = G.World.WEAPONS[key];
    var gun = !!(w && w.ammo && ownedGuns && ownedGuns.indexOf(key) >= 0);
    var list = mate
      ? ((mate.gunMods && mate.gunMods[key]) || [])
      : ((st.gunMods && st.gunMods[key]) || []);
    var on = gun && list.indexOf(id) >= 0;
    var fit = !m.fits || (w && m.fits.indexOf(w.type) >= 0);
    var cap = G.World.GUN_MOD_CAP || 2;
    var full = gun && !on && list.length >= cap;
    var label = on ? 'Fitted' : (!gun ? 'Gun' : (!fit ? 'No fit' : (full ? 'Full' : 'Fit')));
    return el('div', { class: 'market-row' + (on ? ' on' : '') }, [
      el('div', {}, [
        el('div', { class: 'detail-name', text: m.name + (on ? '  ·  on the gun' : '') }),
        el('p', { class: 'stat-line', text: m.desc })
      ]),
      el('div', { text: on ? '—' : '$' + S.priceOf(m.price, 'guns') }),
      el('button', {
        class: 'btn primary small',
        text: label,
        disabled: (on || !gun || !fit || full) ? 'disabled' : null,
        onclick: function () {
          var r = mate ? S.buyCompanionGunMod(mate.id, id) : S.buyGunMod(id);
          toast(r.msg, r.ok ? 'good' : 'bad');
          keepPlace(build);
        }
      })
    ]);
  }

  function armorRow(id, build, crewId) {
    var a = G.World.ARMOR[id];
    var bag;
    if (crewId) {
      var sheet = S.companionSheet && S.companionSheet(crewId);
      if (!sheet) return el('p', { class: 'stat-line', text: 'They are not with you.' });
      bag = sheet.armor || { equipped: '', owned: [], pool: {} };
    } else {
      var st = S.get();
      bag = st.armor || { equipped: '', owned: [], pool: {} };
    }
    var owned = bag.owned && bag.owned.indexOf(id) >= 0;
    var worn = bag.equipped === id;
    var pts = owned && typeof bag.pool[id] === 'number' ? bag.pool[id] : 0;
    var full = worn && pts >= a.points;
    var label = !owned ? 'Buy' : (!worn ? 'Wear' : (full ? 'Full' : 'Refill'));
    var price = (!owned || (worn && !full)) ? ('$' + S.priceOf(a.price, 'guns')) : '—';
    var title = a.name + (worn ? '  ·  worn' : owned ? '  ·  owned' : '');
    return el('div', { class: 'market-row' + (worn ? ' on' : '') }, [
      el('div', {}, [
        el('div', { class: 'detail-name', text: title }),
        el('p', { class: 'stat-line', text: a.desc + '  ·  ' + (owned ? (pts + '/' + a.points) : ('bar ' + a.points)) })
      ]),
      el('div', { text: price }),
      el('button', {
        class: 'btn primary small',
        text: label,
        disabled: full ? 'disabled' : null,
        onclick: function () {
          var r = crewId && S.buyCompanionArmor ? S.buyCompanionArmor(crewId, id) : S.buyArmor(id);
          toast(r.msg, r.ok ? 'good' : 'bad');
          keepPlace(build);
        }
      })
    ]);
  }

  /* One button per hired companion. A full companion skips a bandage, not adrenaline or a dose. */
  function companionHealButtons(key, build) {
    var out = [];
    if (!S.crewView || !S.healCompanion) return out;
    var st = S.get();
    var med = G.World.CONSUMABLES[key];
    var drug = G.World.PRODUCTS[key];
    var n = 0;
    if (med) n = (st.consumables && st.consumables[key]) || 0;
    else if (drug) n = (st.product && st.product[key]) || 0;
    S.crewView().forEach(function (c) {
      if (!c.hired) return;
      var full = (c.hp || 0) >= (c.maxHp || 100);
      var block = med && !med.extra && full;
      out.push(el('button', {
        class: 'btn small',
        text: 'On ' + c.name,
        disabled: (n > 0 && !block) ? null : 'disabled',
        onclick: function () {
          var r = S.healCompanion(c.id, key);
          toast(r.msg, r.ok ? 'good' : 'bad');
          keepPlace(build);
        }
      }));
    });
    return out;
  }

  function throwableRow(k, build, crewId) {
    var t = G.World.THROWABLES[k];
    var mate = crewId ? shopMate(crewId) : null;
    var n = mate
      ? ((mate.throwables && mate.throwables[k]) || 0)
      : ((S.get().throwables && S.get().throwables[k]) || 0);
    return el('div', { class: 'market-row' }, [
      el('div', {}, [
        el('div', { class: 'detail-name', text: t.name + '  ·  carry ' + n }),
        el('p', { class: 'stat-line', text: t.desc })
      ]),
      el('div', { text: '$' + S.priceOf(t.price, 'guns') }),
      el('button', {
        class: 'btn primary small', text: 'Buy',
        onclick: function () {
          var r = mate ? S.buyCompanionThrowable(mate.id, k) : S.buyThrowable(k);
          toast(r.msg, r.ok ? 'good' : 'bad');
          keepPlace(build);
        }
      })
    ]);
  }

  function openGym(shop) {
    var attrInfo = [
      ['str', 'Strength', 'Melee hits harder.'],
      ['agi', 'Agility', 'You dodge more and crit more often.'],
      ['tou', 'Toughness', 'Less damage taken. +5 max HP when raised.'],
      ['cha', 'Charisma', 'Cheaper guns and meds. Corners and bribes pay you better.'],
      ['int', 'Intellect', 'Fronts pay more at dawn.']
    ];
    function build() {
      var st = S.get();
      var rows = [];
      if (st.perkPending && G.World.PERKS[st.perkPending]) {
        rows.push(el('h3', { text: 'Level ' + st.perkPending + ' milestone' }));
        G.World.PERKS[st.perkPending].forEach(function (p) {
          rows.push(el('div', { class: 'quest' }, [
            el('h3', { text: p.name }),
            el('p', { text: p.desc }),
            el('button', {
              class: 'btn primary small', text: 'Take it',
              onclick: function () {
                var r = S.takeLifestyle(p.key);
                toast(r.msg, r.ok ? 'good' : 'bad');
                build();
              }
            })
          ]));
        });
      }
      rows.push(el('h3', { text: 'Attributes  ·  ' + (st.attributePoints || 0) + ' points' }));
      attrInfo.forEach(function (row) {
        rows.push(el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: row[1] + '  ' + (st.attributes[row[0]] || 5) }),
            el('p', { class: 'stat-line', text: row[2] })
          ]),
          el('button', {
            class: 'btn primary small',
            text: '+1',
            disabled: st.attributePoints > 0 ? null : 'disabled',
            onclick: function () {
              var r = S.spendAttr(row[0]);
              toast(r.msg, r.ok ? 'good' : 'bad');
              build();
            }
          })
        ]));
      });
      rows.push(el('h3', { text: 'Abilities  ·  ' + (st.abilityPoints || 0) + ' points  ·  two per category' }));
      Object.keys(G.World.ABILITIES).forEach(function (k) {
        var a = G.World.ABILITIES[k];
        var owned = st.abilities.indexOf(k) >= 0;
        var count = 0;
        st.abilities.forEach(function (id) {
          if (G.World.ABILITIES[id] && G.World.ABILITIES[id].cat === a.cat) count += 1;
        });
        rows.push(el('div', { class: 'quest' + (owned ? ' done' : '') }, [
          el('h3', { text: a.name + '  ·  ' + a.cat }),
          el('p', { text: a.desc }),
          el('button', {
            class: 'btn primary small',
            text: owned ? 'Learned' : (a.cost + ' AP'),
            disabled: (owned || count >= 2 || st.abilityPoints < a.cost) ? 'disabled' : null,
            onclick: function () {
              var r = S.learnAbility(k);
              toast(r.msg, r.ok ? 'good' : 'bad');
              build();
            }
          })
        ]));
      });
      rows.push(el('h3', { text: 'Combat perks' }));
      Object.keys(G.World.COMBAT_PERKS).forEach(function (k) {
        var p = G.World.COMBAT_PERKS[k];
        var owned = st.perks.indexOf(k) >= 0;
        rows.push(el('div', { class: 'quest' + (owned ? ' done' : '') }, [
          el('h3', { text: p.name }),
          el('p', { text: p.desc }),
          el('button', {
            class: 'btn primary small',
            text: owned ? 'Trained' : (p.cost + ' AP'),
            disabled: (owned || st.abilityPoints < p.cost) ? 'disabled' : null,
            onclick: function () {
              var r = S.learnPerk(k);
              toast(r.msg, r.ok ? 'good' : 'bad');
              build();
            }
          })
        ]));
      });
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Level ' + S.progress().level }),
          el('p', { class: 'stat-line', text: (st.attributePoints || 0) + ' attribute  ·  ' + (st.abilityPoints || 0) + ' ability' }),
          el('p', { class: 'play-note', text: 'A level gives one of each. Milestones at 5, 10, 15, and 20. The heavy bag pays if you can give the combo back.' }),
          el('button', {
            class: 'btn',
            text: S.cooldownLeft('bag') > 0 ? 'Bag is swinging' : 'Work the bag',
            disabled: S.cooldownLeft('bag') > 0 ? 'disabled' : null,
            onclick: function () {
              if (S.cooldownLeft('bag') > 0) return;
              playMini(shop, build, 'bag', {
                title: 'Heavy bag',
                blurb: 'Vega shows six calls. Hit them back in order.',
                intro: 'Watch, then answer. One miss ends the set.',
                leave: 'Drop the gloves',
                finish: function (res, back) {
                  var gold = 10 + res.perfect * 6;
                  var r = S.finishJob('bag', gold, 0, { tier: res.perfect || 0 });
                  toast(r.ok ? ('Bag work. +$' + gold + '.' + xpBit(r)) : r.msg, r.ok && res.perfect >= 6 ? 'good' : '');
                  back();
                }
              });
            }
          })
        ]),
        el('div', { class: 'right' }, rows)
      ]));
    }
    open('gym', build);
  }

  function openBlackArms(shop) {
    var shopFor = '';
    function build() {
      var mate = shopMate(shopFor);
      if (shopFor && !mate) shopFor = '';
      var crewId = mate ? mate.id : '';
      var rows = [];
      var who = shopForTabs(shopFor, function (id) { shopFor = id || ''; build(); });
      if (who) rows.push(who);
      Object.keys(G.World.WEAPONS).filter(function (k) {
        return G.World.WEAPONS[k].src === 'black';
      }).forEach(function (k) { rows.push(weaponRow(k, build, crewId)); });
      rows.push(el('h3', { text: 'Throwables' }));
      rows.push(throwableRow('c4', build, crewId));
      rows.push(el('h3', { text: 'Rounds · shared belt' }));
      var seenRound = {};
      Object.keys(G.World.WEAPONS).forEach(function (k) {
        var w = G.World.WEAPONS[k];
        if (w.src === 'black' && w.ammo && !seenRound[w.ammo]) {
          seenRound[w.ammo] = true;
          rows.push(ammoRow(w.ammo, build));
        }
      });
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Back to the crates'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          mate ? el('p', { class: 'stat-line', text: 'Shopping for ' + mate.name + '.' }) : null,
          el('p', { class: 'play-note', text: 'Rifles, a katana, a quiet pistol, and C4. A name at the top buys the piece and the grenades for them. Rounds stay on your belt. Mods for the ready gun are on Mike\'s side rack.' })
        ]),
        el('div', { class: 'right' }, rows)
      ]));
    }
    open('blackarms', build);
  }

  function openGuns(shop) {
    var shopFor = '';
    function build() {
      var st = S.get();
      var rack = (shop && shop.rack) || 'store';
      var mate = shopMate(shopFor);
      if (shopFor && !mate) shopFor = '';
      var crewId = mate ? mate.id : '';
      var rows = [];
      var who = shopForTabs(shopFor, function (id) { shopFor = id || ''; build(); });
      if (who) rows.push(who);
      Object.keys(G.World.WEAPONS).filter(function (k) { return G.World.WEAPONS[k].src === rack; }).forEach(function (k) {
        rows.push(weaponRow(k, build, crewId));
      });
      rows.push(el('h3', { text: 'Armor' }));
      Object.keys(G.World.ARMOR).forEach(function (id) { rows.push(armorRow(id, build, crewId)); });
      var readyKey = mate
        ? ((mate.weapons && mate.weapons.equipped) || 'fists')
        : ((st.weapons && st.weapons.equipped) || 'fists');
      var readyGun = G.World.WEAPONS[readyKey];
      var readyName = (readyGun && readyGun.ammo) ? ((mate ? (mate.name + '\'s ') : '') + readyGun.name) : 'ready a gun';
      var fitted = fittedNames(readyKey, crewId);
      rows.push(el('h3', { text: 'Mods  ·  ' + readyName + '  ·  ' + fitted.length + '/' + (G.World.GUN_MOD_CAP || 2) }));
      Object.keys(G.World.GUN_MODS).forEach(function (id) { rows.push(modRow(id, build, crewId)); });
      rows.push(el('h3', { text: 'Throwables' }));
      rows.push(throwableRow('frag', build, crewId));
      rows.push(throwableRow('molotov', build, crewId));
      rows.push(el('h3', { text: 'Rounds · shared belt' }));
      Object.keys(G.World.AMMO).forEach(function (k) { rows.push(ammoRow(k, build)); });
      var belt;
      if (mate) {
        belt = mate.weaponName || 'Fists';
      } else {
        var armed = G.Combat.weapon();
        belt = armed ? armed.name : 'Fists';
        if (armed && armed.ammo && G.World.AMMO[armed.ammo]) {
          belt += '  ·  ' + S.ammoCount(armed.ammo) + ' ' + G.World.AMMO[armed.ammo].name;
        }
      }
      if (fitted.length) belt += '  ·  ' + fitted.join(', ');
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: mate ? (mate.name + ' armed') : 'Armed' }),
          el('p', { class: 'stat-line', text: belt }),
          el('p', { class: 'play-note', text: (rack === 'downtown'
            ? 'Caliber stocks what Mike does not. '
            : 'A gun with an empty belt clicks. ') + 'The names at the top buy the piece, the vest, the mods, and the grenades for that person. A new gun comes with one box on the shared belt. Rounds stay on that belt. Two mods fit the ready gun. A vest fills the armor bar before the hit lands. Buying the one they wear fills it again. In a fight they spend their own meds and grenades when they need them.' }),
          el('p', { class: 'stat-line', text: (function () {
            if (mate) {
              var theirs = mate.plate;
              return mate.name + '  ·  ' + (theirs && theirs.max ? (theirs.name + '  ' + theirs.points + '/' + theirs.max) : 'No vest') + '  ·  HP ' + mate.hp + '/' + mate.maxHp + '  ·  ' + (mate.weaponName || 'Fists');
            }
            var plate = S.armorOf ? S.armorOf() : { max: 0 };
            return plate.max ? (plate.name + '  ' + plate.points + '/' + plate.max) : 'No vest';
          })() })
        ].concat(rack === 'downtown' ? [] : [
          el('button', {
            class: 'btn',
            text: S.cooldownLeft('range') > 0 ? 'Lane is hot' : 'Run the lane',
            disabled: S.cooldownLeft('range') > 0 ? 'disabled' : null,
            onclick: function () {
              if (S.cooldownLeft('range') > 0) return;
              playMini(shop, build, 'range', {
                title: 'The lane',
                blurb: 'Mike pays a clean card. A clerk on the paper is not a target.',
                intro: 'Click or press space when an armed target sits in the gold. A head in the bright band pays extra. Let the clerk pass.',
                leave: 'Rack the gun',
                finish: function (res, back) {
                  var gold = 14 + res.perfect * 12 + (res.heads || 0) * 8;
                  var r = S.finishJob('range', gold, 0, { tier: (res.perfect || 0) + (res.heads ? 1 : 0) });
                  toast(r.ok ? ('Lane card. +$' + gold + (res.heads ? (' (' + res.heads + ' heads)') : '') + '.' + xpBit(r)) : r.msg, r.ok && res.perfect >= 4 ? 'good' : '');
                  back();
                }
              });
            }
          })
        ])),
        el('div', { class: 'right' }, rows)
      ]));
    }
    open('guns', build);
  }

  function openStore(shop) {
    var shopFor = '';
    function build() {
      var st = S.get();
      var mate = shopMate(shopFor);
      if (shopFor && !mate) shopFor = '';
      var rows = [];
      var who = shopForTabs(shopFor, function (id) { shopFor = id || ''; build(); });
      if (who) rows.push(who);
      Object.keys(G.World.CONSUMABLES).filter(function (k) {
        return !G.World.CONSUMABLES[k].cars && !G.World.CONSUMABLES[k].bar;
      }).forEach(function (k) {
        var c = G.World.CONSUMABLES[k];
        var carried = mate ? ((mate.consumables && mate.consumables[k]) || 0) : ((st.consumables[k] || 0));
        rows.push(el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: c.name }),
            el('p', { class: 'stat-line', text: c.desc + '  ·  carry ' + carried })
          ]),
          el('div', { text: '$' + S.priceOf(c.price, 'store') }),
          el('div', { class: 'detail-actions' }, [
            el('button', {
              class: 'btn primary small', text: 'Buy',
              onclick: function () {
                var r = mate ? S.buyCompanionConsumable(mate.id, k) : S.buyConsumable(k);
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            }),
            el('button', {
              class: 'btn small', text: mate ? ('On ' + mate.name) : 'Use',
              disabled: carried > 0 ? null : 'disabled',
              onclick: function () {
                var r = mate ? S.useCompanionConsumable(mate.id, k) : S.useConsumable(k);
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            })
          ].concat(mate ? [] : companionHealButtons(k, build)))
        ]));
      });
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          mate ? el('p', { class: 'stat-line', text: mate.name + '  ·  HP ' + mate.hp + '/' + mate.maxHp }) : null,
          el('p', { class: 'play-note', text: mate
            ? ('Buying for ' + mate.name + '. Use spends what they are carrying.')
            : 'Bandages keep you standing. Adrenaline lets you swing twice. On a name patches that companion from your pockets. The names at the top buy into their pockets instead. Raj pays if the cooler is shelved.' }),
          el('button', {
            class: 'btn',
            text: S.cooldownLeft('stock') > 0 ? 'Cooler is full' : 'Stock the cooler',
            disabled: S.cooldownLeft('stock') > 0 ? 'disabled' : null,
            onclick: function () {
              if (S.cooldownLeft('stock') > 0) return;
              playMini(shop, build, 'stock', {
                title: 'The cooler',
                blurb: 'Bandages, drinks, snacks. The right shelf, before the box lands.',
                intro: 'Click the shelf or press 1, 2, or 3.',
                leave: 'Leave the aisle',
                finish: function (res, back) {
                  var gold = 10 + res.perfect * 10;
                  var r = S.finishJob('stock', gold, 0, { tier: res.perfect || 0 });
                  toast(r.ok ? ('Cooler stocked. +$' + gold + '.' + xpBit(r)) : r.msg, r.ok && res.perfect >= 4 ? 'good' : '');
                  back();
                }
              });
            }
          }),
          el('button', { class: 'btn danger', text: 'Rob the register', onclick: function () { runScore('convenience'); } })
        ]),
        el('div', { class: 'right' }, rows)
      ]));
    }
    open('store', build);
  }

  function openTavern(shop) {
    function build() {
      var lv = S.progress().level;
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Stumble out'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Back room' }),
          el('p', { class: 'stat-line', text: 'Eight-ball. You are level ' + lv + '. Harder names open as you climb.' }),
          el('p', { class: 'play-note', text: 'The stake leaves your pocket when the rack starts.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: 'Pick a hustler you can reach. Clear your group, then the eight. A foul is ball in hand.' })
        ].concat(Object.keys(G.World.POOL).map(function (key) {
          var o = G.World.POOL[key];
          var need = o.level || 1;
          var locked = lv < need;
          return el('div', { class: 'market-row' }, [
            el('div', {}, [
              el('div', { class: 'detail-name', text: o.name + '  ·  ' + o.odds + 'x' }),
              el('p', { class: 'stat-line', text: (locked ? ('Opens at level ' + need + '. ') : ('Level ' + need + '. ')) + o.desc })
            ]),
            el('button', {
              class: 'btn small',
              text: locked ? ('Level ' + need) : ('$' + o.stakes[0]),
              disabled: locked ? 'disabled' : null,
              onclick: function () { runPool(shop, build, key, o.stakes[0]); }
            }),
            el('button', {
              class: 'btn small primary',
              text: locked ? ('Level ' + need) : ('$' + o.stakes[1]),
              disabled: locked ? 'disabled' : null,
              onclick: function () { runPool(shop, build, key, o.stakes[1]); }
            })
          ]);
        })).concat([
          el('div', { class: 'detail-actions' }, [
            el('button', {
              class: 'btn danger', text: 'Hear a score',
              onclick: function () { openScores(); }
            }),
            el('button', {
              class: 'btn', text: S.canDoToday('scout') ? ('Buy a round ($' + S.shelfPrice(40, 'tavern') + ')') : 'You already listened',
              disabled: S.canDoToday('scout') ? null : 'disabled',
              onclick: function () {
                if (!S.canDoToday('scout')) { toast('You already walked the block today.', ''); return; }
                var round = S.shelfPrice(40, 'tavern');
                if (S.get().gold < round) { toast('You are short.', 'bad'); return; }
                playMini(shop, build, 'rumor', {
                  title: 'The round',
                  blurb: '$' + round + ' buys the room. Memory buys the rest.',
                  intro: 'Read the table, then name who talked a job.',
                  leave: 'Stumble out',
                  finish: function (res, back) {
                    S.addGold(-round);
                    S.advanceHours(1);
                    var r = S.scout();
                    if (r.ok && res.win) {
                      S.addGold(30);
                      toast(r.msg + ' You pocket $30 for the name.', 'good');
                    } else toast(r.ok ? r.msg : 'The bar goes quiet.', r.ok ? 'good' : '');
                    back();
                  }
                });
              }
            }),
            el('button', {
              class: 'btn primary',
              text: S.progress().level < 2 ? 'Dice at 2' : 'Felt dice',
              disabled: S.progress().level < 2 ? 'disabled' : null,
              onclick: function () { openFelt(shop); }
            })
          ])
        ]))
      ]));
    }
    open('tavern', build);
  }

  function openScores() {
    var shop = {
      name: 'Scores',
      keeper: 'Dutch',
      greeting: 'Three beats. Get in, crack it, get out. Miss them all and you leave with nothing.',
      awning: '#6a1020'
    };
    function build() {
      var lv = S.progress().level;
      var saturday = S.hud().weekday.name.indexOf('Saturday') === 0;
      var fenced = !!(S.get().businesses && S.get().businesses.pawnshop);
      var look = null;
      S.crewView().forEach(function (c) { if (c.post === 'score') look = c; });
      var rows = Object.keys(G.World.ROBBERIES).map(function (k) {
        var t = G.World.ROBBERIES[k];
        var locked = lv < t.levelReq;
        return el('div', { class: 'quest' }, [
          el('h3', { text: t.name }),
          el('p', { text: t.desc }),
          el('p', { class: 'stat-line', text: '$' + t.minLoot + '–$' + t.maxLoot + '  ·  heat ' + t.heat }),
          el('button', {
            class: 'btn primary small',
            text: locked ? ('Level ' + t.levelReq) : 'Run it',
            disabled: locked ? 'disabled' : null,
            onclick: function () { runScore(k); }
          })
        ]);
      });
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('p', { class: 'play-note', text: 'Three different beats: the marked door, the dial, then the light. Harder scores tighten all three.' }),
          el('p', { class: 'stat-line', text: (saturday ? 'Saturday surge: +15%.' : 'Saturday pays extra.') + (fenced ? ' Fence is open: +15%.' : '') + (look ? (' Lookout: ' + look.name + (look.passive === 'heist' ? ' (heat 70%).' : ' (heat 85%).')) : ' No lookout.') })
        ]),
        el('div', { class: 'right' }, rows)
      ]));
    }
    open('scores', build);
  }

  function runScore(key) {
    var t = G.World.ROBBERIES[key];
    if (!t) return;
    if (S.progress().level < t.levelReq) {
      toast('Need level ' + t.levelReq + '.', 'bad');
      return;
    }
    var shop = { name: t.name, keeper: 'You', greeting: t.desc, awning: '#5a0000' };
    var settled = false;
    var started = false;
    var partial = 0;
    function settle(res, fromClose) {
      if (settled) return;
      settled = true;
      if (started) {
        var n = res ? res.perfect : partial;
        var r = S.resolveRobbery(key, n);
        toast(r.msg, r.ok ? 'good' : 'bad');
      }
      if (!fromClose) close();
    }
    playMini(shop, function () { close(); }, 'score', {
      dc: t.dc,
      title: 'Three beats',
      blurb: t.desc,
      intro: 'Remember the door. Stop the needle. Stay out of the light.',
      leave: 'Bail',
      onProgress: function (p, did) {
        partial = p;
        if (did) started = true;
      },
      onAbort: function () { settle(null, true); },
      finish: function (res) { settle(res, false); }
    });
  }

  function runPool(shop, rebuild, key, bet) {
    var rack = S.rackPool(key, bet);
    if (!rack.ok) { toast(rack.msg, 'bad'); return; }
    var settled = false;
    function pay(win) {
      if (settled) return;
      settled = true;
      var r = S.settlePool(!!win);
      toast(r.msg, r.ok && r.win ? 'good' : 'bad');
    }
    playMini(shop, rebuild, 'pool', {
      title: rack.name,
      blurb: 'Eight-ball. ' + rack.name + ' pays ' + rack.odds + 'x. $' + rack.bet + ' is already on the felt.',
      intro: 'Break from the kitchen. The first ball you pot after the break picks solids or stripes. The eight is last, in the pocket you are aimed at.',
      leave: 'Bail',
      name: rack.name,
      skill: rack.skill,
      onAbort: function () {
        if (settled) return;
        settled = true;
        var r = S.dropPool();
        if (r.msg) toast(r.msg, 'bad');
      },
      finish: function (res, back) {
        pay(!!res.win);
        back();
      }
    });
  }

  function openBank(shop) {
    function build() {
      var st = S.get();
      var amt = el('input', { class: 'qty-input', type: 'number', min: '1', value: '100' });
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Vault' }),
          el('p', { class: 'stat-line', text: 'Pocket $' + st.gold.toLocaleString() }),
          el('p', { class: 'stat-line', text: 'Bank $' + (st.bank || 0).toLocaleString() }),
          el('button', {
            class: 'btn',
            text: S.cooldownLeft('till') > 0 ? 'Drawer is counted' : 'Count the drawer',
            disabled: S.cooldownLeft('till') > 0 ? 'disabled' : null,
            onclick: function () {
              if (S.cooldownLeft('till') > 0) return;
              playMini(shop, build, 'till', {
                title: 'The drawer',
                blurb: 'Cho pays the teller who matches the count.',
                intro: 'Click the stack, or press 1, 2, or 3, before the bar dies.',
                leave: 'Leave the window',
                finish: function (res, back) {
                  var gold = 16 + res.perfect * 18;
                  var r = S.finishJob('till', gold, 0, { tier: res.perfect || 0 });
                  toast(r.ok ? ('Drawer closed. +$' + gold + '.' + xpBit(r)) : r.msg, r.ok && res.perfect >= 4 ? 'good' : '');
                  back();
                }
              });
            }
          })
        ]),
        el('div', { class: 'right' }, [
          amt,
          el('div', { class: 'detail-actions' }, [
            el('button', { class: 'btn primary', text: 'Deposit', onclick: function () {
              var r = S.deposit(parseInt(amt.value, 10) || 0);
              toast(r.msg, r.ok ? 'good' : 'bad');
              build();
            } }),
            el('button', { class: 'btn', text: 'Withdraw', onclick: function () {
              var r = S.withdraw(parseInt(amt.value, 10) || 0);
              toast(r.msg, r.ok ? 'good' : 'bad');
              build();
            } }),
            el('button', { class: 'btn danger', text: 'Hit the vault', onclick: function () { runScore('bank'); } })
          ])
        ])
      ]));
    }
    open('bank', build);
  }

  function openHospital(shop) {
    var shopFor = '';
    function build() {
      var st = S.get();
      var mate = shopMate(shopFor);
      if (shopFor && !mate) shopFor = '';
      var hp = mate ? mate.hp : st.hp;
      var maxHp = mate ? mate.maxHp : st.maxHp;
      var cost = S.hospitalCost(mate ? mate.id : '');
      var wait = S.cooldownLeft('rounds');
      var whoName = mate ? mate.name : 'You';
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Triage' }),
          el('p', { class: 'stat-line', text: whoName + '  ·  HP ' + hp + ' / ' + maxHp }),
          el('p', { class: 'stat-line', text: 'Keene pays for a quiet round of the wards.' })
        ]),
        el('div', { class: 'right' }, [
          shopForTabs(shopFor, function (id) { shopFor = id || ''; build(); }),
          el('p', { class: 'play-note', text: hp >= maxHp ? (whoName + ' is already standing.') : ('Full patch for ' + whoName + ': $' + cost) }),
          el('p', { class: 'play-note', text: wait ? ('The ward can wait. ' + Math.ceil(wait / 1000) + 's.') : 'Three patients. Pick the care before the ward moves on.' }),
          el('div', { class: 'detail-actions' }, [
            el('button', {
              class: 'btn primary', text: 'Pay and heal',
              disabled: hp >= maxHp ? 'disabled' : null,
              onclick: function () {
                var r = S.hospitalHeal(mate ? mate.id : '');
                toast(r.msg, r.ok ? 'good' : 'bad');
                build();
              }
            }),
            el('button', {
              class: 'btn',
              text: wait ? 'Resting' : 'Walk the rounds',
              disabled: wait ? 'disabled' : null,
              onclick: function () {
                if (S.cooldownLeft('rounds') > 0) return;
                playMini(shop, build, 'rounds', {
                  title: 'Night rounds',
                  blurb: 'Keene pays for the wards that stay quiet.',
                  intro: 'Read the patient. Stitch, fluids, quiet, or ice.',
                  leave: 'Leave the ward',
                  finish: function (res, back) {
                    var gold = 12 + res.perfect * 14;
                    var r = S.finishJob('rounds', gold, 0, { tier: res.perfect || 0 });
                    toast(r.ok ? ('Rounds done. +$' + gold + '.' + xpBit(r)) : r.msg, r.ok && res.perfect ? 'good' : '');
                    back();
                  }
                });
              }
            })
          ])
        ])
      ]));
    }
    open('hospital', build);
  }

  function openPolice(shop) {
    function build() {
      var h = S.hud();
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Walk'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Heat ' + h.stars }),
          el('p', { class: 'stat-line', text: h.weekday.name + (h.economy && h.economy.label ? ('  ·  ' + h.economy.label) : '') })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: 'Shake the cruisers on the way in. A clean walk buys more quiet. Tuesday is cheaper.' }),
          el('button', {
            class: 'btn primary', text: 'See Hale',
            onclick: function () {
              if ((S.hud().heat || 0) <= 0) { toast('You are clean enough.', ''); return; }
              playMini(shop, build, 'shake', {
                title: 'Precinct approach',
                blurb: 'Three lanes of cruisers between you and Hale\'s desk.',
                intro: 'Cross without a kiss and he drops more heat.',
                leave: 'Walk',
                finish: function (res, back) {
                  var r = S.bribe({ clean: res.perfect >= 3, sloppy: res.perfect < 2 });
                  toast(r.msg, r.ok ? 'good' : 'bad');
                  back();
                }
              });
            }
          })
        ])
      ]));
    }
    open('police', build);
  }

  function ledgerBox() {
    var book = S.drugLedger ? S.drugLedger() : { totals: [], buys: [], spent: 0, qty: 0 };
    var kids = [
      el('div', { class: 'detail-name', text: 'Ledger' }),
      el('p', { class: 'stat-line', text: book.qty
        ? (book.qty + ' bought  ·  $' + book.spent.toLocaleString() + ' paid')
        : 'No buys on the book yet.' })
    ];
    book.totals.forEach(function (row) {
      kids.push(el('p', {
        class: 'stat-line',
        text: row.name + '  ·  ' + row.qty + '  ·  $' + row.unit + ' each  ·  $' + row.spent.toLocaleString()
      }));
    });
    if (book.buys.length) {
      kids.push(el('p', { class: 'play-note', text: 'Last receipts' }));
      book.buys.slice(0, 8).forEach(function (b) {
        kids.push(el('p', {
          class: 'stat-line',
          text: 'Day ' + b.day + '  ' + b.clock + '  ·  ' + b.qty + ' ' + b.name + ' at $' + b.unit + '  ·  $' + b.spent.toLocaleString()
        }));
      });
    }
    return el('div', { class: 'quest' }, kids);
  }

  function openMarket(shop) {
    function stingPack(kind) {
      var heat = (S.hud().heat || 0);
      if (kind === 'cop') return heat >= 3 ? ['detective'] : ['beatcop'];
      return ['gangbanger', 'dealer'];
    }
    function afterTrade(r) {
      toast(r.msg, r.ok ? (r.botched ? 'bad' : 'good') : 'bad');
      if (r.ok && r.sting) {
        close();
        openCombat(stingPack(r.sting), { label: r.sting === 'cop' ? 'Buy-bust' : 'Turf dispute' });
        return;
      }
      keepPlace(build);
    }
    function build() {
      var st = S.get();
      var lot = S.buyStep();
      var boxes = {};
      var buyEl = el('span', { class: 'basket-total', text: '$0' });
      var sellEl = el('span', { class: 'basket-total', text: '$0' });
      function quote() {
        var buy = 0;
        var sell = 0;
        Object.keys(G.World.PRODUCTS).forEach(function (k) {
          var q = Math.max(0, parseInt(boxes[k].value, 10) || 0);
          if (!q) return;
          buy += S.unitBuy(k, q) * q;
          sell += S.productPrice(k) * q;
        });
        buyEl.textContent = '$' + buy.toLocaleString();
        sellEl.textContent = '$' + sell.toLocaleString();
        buyEl.className = 'basket-total' + (buy > st.gold ? ' price-high' : '');
      }
      function lines() {
        return Object.keys(G.World.PRODUCTS).map(function (k) {
          return { key: k, qty: parseInt(boxes[k].value, 10) || 0 };
        }).filter(function (row) { return row.qty > 0; });
      }
      var rows = Object.keys(G.World.PRODUCTS).map(function (k) {
        var d = G.World.PRODUCTS[k];
        var price = S.productPrice(k);
        var qty = el('input', { class: 'qty-input', type: 'number', min: '0', value: '0', oninput: quote });
        boxes[k] = qty;
        function stepQty(delta) {
          qty.value = String(Math.max(0, (parseInt(qty.value, 10) || 0) + delta));
          quote();
        }
        var stepper = el('div', { class: 'qty-step' }, [
          el('button', { class: 'btn small', text: '-', onclick: function () { stepQty(-1); } }),
          lot > 1 ? el('button', { class: 'btn small', text: '-' + lot, onclick: function () { stepQty(-lot); } }) : null,
          qty,
          el('button', { class: 'btn small', text: '+', onclick: function () { stepQty(1); } }),
          lot > 1 ? el('button', { class: 'btn small', text: '+' + lot, onclick: function () { stepQty(lot); } }) : null
        ]);
        var prev = st.drugPrices[k] ? st.drugPrices[k].prev : d.base;
        var band = 'fair';
        var word = 'Fair';
        if (price <= Math.round(d.base * 0.8)) { band = 'low'; word = 'Low'; }
        else if (price >= Math.round(d.base * 1.25)) { band = 'high'; word = 'High'; }
        var flood = S.economyNow();
        if (flood && flood.kind === 'flood' && flood.drug === k) { band = 'low'; word = 'Flood'; }
        var move = price > prev ? 'up' : (price < prev ? 'down' : 'flat');
        var arrow = price > prev ? '▲' : (price < prev ? '▼' : '–');
        var held = (st.product && st.product[k]) || 0;
        var stashed = (st.stash && st.stash[k]) || 0;
        return el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: d.name }),
            el('p', { class: 'stat-line', text: 'Pockets ' + held + '  ·  stash ' + stashed + '  ·  usual $' + d.base }),
            el('p', { class: 'drug-fx', text: d.fx || '' })
          ]),
          el('div', { class: 'price-tag price-' + band }, [
            el('span', { class: 'price-num', text: '$' + price }),
            el('span', { class: 'price-band', text: word + ' ' + arrow }),
            el('span', { class: 'price-move price-' + move, text: move === 'up' ? 'Up since dawn' : (move === 'down' ? 'Down since dawn' : 'Flat since dawn') })
          ]),
          stepper,
          el('button', {
            class: 'btn small',
            text: 'Cut',
            title: 'INT check. Five or more. A good cut stretches it. A bad one ruins a fifth.',
            onclick: function () {
              var r = S.cutProduct(k);
              toast(r.msg, r.ok && !r.botched ? 'good' : 'bad');
              if (r.ok) keepPlace(build);
            }
          })
        ]);
      });
      var foot = el('div', { class: 'market-foot' }, [
        el('span', { class: 'stat-line', text: 'Buy ' }),
        buyEl,
        el('span', { class: 'stat-line', text: '  ·  Sell ' }),
        sellEl,
        el('button', { class: 'btn small primary', text: 'Buy basket', onclick: function () {
          afterTrade(S.tradeBasket(lines(), false));
        } }),
        el('button', { class: 'btn small danger', text: 'Sell basket', onclick: function () {
          afterTrade(S.tradeBasket(lines(), true));
        } })
      ]);
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Fade'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('p', { class: 'play-note', text: 'Same price to buy or sell. Low is a buy, high is a sell. Ten, fifty, a hundred, and two hundred fifty units come cheaper. A bigger house lets you carry more and add more at once. A basket is one hour. A buy raises at most one star, and adds none if a star is already up. The alley raids a buy only when you are past one star. A sale can still draw cops or a rival, less often if you hold the blocks.' }),
          el('p', { class: 'stat-line', text: 'Pockets ' + S.carryUsed() + ' / ' + S.carryCap() + '  ·  stash ' + S.stashUsed() + ' / ' + S.stashCap() }),
          el('p', { class: 'stat-line', text: 'Strength and the house set the pocket cap. The safe holds the rest. This counter adds ' + S.buyStep() + ' at a time.' }),
          ledgerBox(),
          el('button', {
            class: 'btn primary',
            text: S.canDoToday('hustle') ? 'Work the corner' : 'Corner is done',
            disabled: S.canDoToday('hustle') ? null : 'disabled',
            onclick: function () {
              if (!S.canDoToday('hustle')) { toast('You already worked this corner today.', ''); return; }
              playMini(shop, build, 'corner', {
                title: 'The corner',
                blurb: 'Dizzy\'s block. Buyers in brown. Badges in blue.',
                intro: 'Click or press space on a buyer in the gold. Skip the cops. The gold coat moves two units. A badge you serve takes one.',
                leave: 'Fade',
                finish: function (res, back) {
                  var mult = 0.45 + res.perfect * 0.22;
                  var r = S.hustle({
                    mult: mult,
                    heat: (res.burned || 0) * 0.28,
                    sell: res.served || 0,
                    seize: res.burned || 0,
                    clean: res.perfect || 0
                  });
                  toast(r.msg, r.ok ? 'good' : 'bad');
                  back();
                }
              });
            }
          })
        ]),
        el('div', { class: 'right' }, rows.concat([foot]))
      ]));
    }
    open('market', build);
  }

  var CAGE_BOUTS = [
    { name: 'Warm-up', level: 1, foes: ['junkie'], cash: 100, note: 'One junkie. Learn the mark.' },
    { name: 'Alley pair', level: 3, foes: ['mugger', 'junkie'], cash: 180, note: 'Two of them. Drop the one you mark.' },
    { name: 'Harbor scrap', level: 4, foes: ['gangbanger', 'gangbanger'], cash: 280, note: 'Dockside boys. They swing as a pair.' },
    { name: 'Block crew', level: 6, foes: ['thug', 'gangbanger'], cash: 420, note: 'The loud one talks. Mark him first.' },
    { name: 'Main cage', level: 9, foes: ['enforcer', 'thug', 'mugger'], cash: 680, note: 'Three deep. Guard when the room swings.' },
    { name: 'Lieutenant night', level: 13, foes: ['rival_lt', 'enforcer'], cash: 1000, note: 'Heavy hitters. They come in swinging.' },
    { name: 'Anvil\'s card', level: 18, foes: ['hitman', 'rival_lt', 'enforcer'], cash: 1600, note: 'The room goes quiet. Do not swing wild.' },
    { name: 'Last call', level: 22, foes: ['rival_boss', 'hitman'], cash: 2500, note: 'After midnight. The purse is ugly, and so are they.' }
  ];

  function openFightClub(shop) {
    function build() {
      var thursday = S.hud().weekday.name.indexOf('Thursday') === 0;
      var book = S.economyNow();
      var lv = S.progress().level;
      var rows = CAGE_BOUTS.map(function (bout) {
        var locked = lv < bout.level;
        var names = bout.foes.map(function (k) {
          return (G.World.ENEMIES[k] && G.World.ENEMIES[k].name) || k;
        }).join(', ');
        return el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: bout.name }),
            el('p', { class: 'stat-line', text: (locked ? ('Opens at level ' + bout.level + '. ') : '') + bout.note + '  ·  ' + names })
          ]),
          el('div', { text: locked ? ('Lv ' + bout.level) : ('$' + S.cagePurse(bout.cash)) }),
          el('button', {
            class: 'btn primary small',
            text: locked ? 'Locked' : 'Take it',
            disabled: locked ? 'disabled' : null,
            onclick: function () {
              if (S.progress().level < bout.level) {
                toast(bout.name + ' opens at level ' + bout.level + '.', 'bad');
                return;
              }
              var purse = S.cagePurse(bout.cash);
              close();
              openCombat(bout.foes, {
                label: bout.name,
                flatGold: purse,
                fistsOnly: true,
                noHeat: true
              });
            }
          })
        ]);
      });
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave the cage'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Pick the card' }),
          el('p', { class: 'stat-line', text: (function () {
            var warm = S.cagePurse(100);
            var line = 'Warm-up pays $' + warm + '. The card climbs from there. ';
            if (thursday && book && book.kind === 'purse') line = 'Thursday night, and the book doubled the purse again. Warm-up pays $' + warm + '. ';
            else if (thursday) line = 'Thursday night. The purse on the card pays double. ';
            else if (book && book.kind === 'purse') line = 'The book doubled every purse tonight. Warm-up pays $' + warm + '. ';
            return line + 'You are level ' + lv + '.';
          })() }),
          el('p', { class: 'play-note', text: 'Bare fists only. The cage draws no heat, win or lose. Harder bouts open as you level. The fight starts when you take the card.' })
        ]),
        el('div', { class: 'right' }, rows)
      ]));
    }
    open('fightclub', build);
  }

  function openFelt(shop) {
    var bet = 25;
    var point = 0;
    var dice = [1, 1];
    var noteText = 'Pass line. 7 or 11 wins. 2, 3, or 12 loses. Anything else is the point.';
    function dieFace(n) {
      var pips = ['', '\u2680', '\u2681', '\u2682', '\u2683', '\u2684', '\u2685'];
      return el('div', { class: 'die', text: pips[n] || String(n) });
    }
    function build() {
      var locked = S.progress().level < 2;
      var live = !!point;
      function chip(n) {
        return el('button', {
          class: 'btn small' + (bet === n ? ' primary' : ''),
          text: '$' + n,
          disabled: (live || rolling) ? 'disabled' : null,
          onclick: function () { if (rolling) return; bet = n; build(); }
        });
      }
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave the felt'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Street dice' }),
          el('p', { class: 'stat-line', text: 'Pocket $' + S.get().gold.toLocaleString() }),
          el('p', { class: 'play-note', text: 'One stake. Roll until the point comes back, or a 7 takes it.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: noteText }),
          el('div', { class: 'dice-row' }, [dieFace(dice[0]), dieFace(dice[1])]),
          el('p', { class: 'stat-line', text: point ? ('Point ' + point) : 'No point yet' }),
          el('div', { class: 'detail-actions' }, [
            chip(25), chip(50), chip(100),
            el('button', {
              class: 'btn primary',
              text: rolling ? 'Rolling' : (locked ? 'Level 2' : (live ? 'Roll the point' : 'Roll')),
              disabled: (rolling || locked || (!live && S.get().gold < bet)) ? 'disabled' : null,
              onclick: function () { rollFelt(); }
            }),
            el('button', {
              class: 'btn',
              text: locked ? 'Cups at 2' : 'Three cups',
              disabled: (rolling || locked || live) ? 'disabled' : null,
              onclick: function () { runCups(); }
            })
          ])
        ])
      ]));
    }
    function runCups() {
      if (S.progress().level < 2 || point) return;
      var staked = S.stakeDice(bet);
      if (!staked.ok) { toast(staked.msg, 'bad'); return; }
      playMini(shop, build, 'cups', {
        title: 'Three cups',
        blurb: 'Same stake as the dice. Eyes on the ball.',
        intro: 'Three shuffles. Stay with the ball twice. Keys 1 to 3.',
        leave: 'Leave the felt',
        onAbort: function () { S.refundDice(); },
        finish: function (res, back) {
          var r = S.settleDice(res.win ? 'win' : 'lose');
          noteText = r.msg;
          toast(r.msg, res.win ? 'good' : 'bad');
          back();
        }
      });
    }
    var diceTimer = 0;
    var rolling = false;
    function applyDice(sum) {
      if (!point) {
        if (sum === 7 || sum === 11) {
          var won = S.settleDice('win');
          noteText = won.msg;
          toast(won.msg, 'good');
        } else if (sum === 2 || sum === 3 || sum === 12) {
          var lost = S.settleDice('lose');
          noteText = lost.msg;
          toast(lost.msg, 'bad');
        } else {
          point = sum;
          noteText = 'Point is ' + point + '. Roll it again before a 7.';
        }
      } else if (sum === point) {
        var hit = S.settleDice('win');
        point = 0;
        noteText = hit.msg;
        toast(hit.msg, 'good');
      } else if (sum === 7) {
        var miss = S.settleDice('lose');
        point = 0;
        noteText = miss.msg;
        toast(miss.msg, 'bad');
      } else {
        noteText = sum + '. Point is still ' + point + '.';
      }
    }
    function rollFelt() {
      if (rolling || S.progress().level < 2) return;
      if (!point) {
        var staked = S.stakeDice(bet);
        if (!staked.ok) { toast(staked.msg, 'bad'); return; }
      }
      var finalDice = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
      var ticks = 0;
      rolling = true;
      noteText = 'The bones are in the air.';
      clearInterval(diceTimer);
      diceTimer = setInterval(function () {
        ticks += 1;
        if (ticks < 8) {
          dice = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
          build();
          return;
        }
        clearInterval(diceTimer);
        diceTimer = 0;
        rolling = false;
        dice = finalDice;
        applyDice(finalDice[0] + finalDice[1]);
        build();
      }, 70);
      build();
    }
    open('dice', build, function () {
      clearInterval(diceTimer);
      diceTimer = 0;
      rolling = false;
      point = 0;
      S.refundDice();
    });
  }

  function playGauge(meter, spec) {
    var pos = 12;
    var dir = 1;
    var speed = spec.speed || 4.2;
    var band = spec.band || 70;
    var gold = Math.min(spec.gold || 26, band);
    var zone = 16 + Math.floor(Math.random() * Math.max(1, 380 - band));
    var running = true;
    var settled = false;
    var raf = 0;

    function paint() {
      var ctx = meter.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, 420, 48);
      ctx.fillStyle = spec.track || '#141018';
      ctx.fillRect(8, 8, 404, 32);
      ctx.fillStyle = spec.zone || '#3a5a88';
      ctx.fillRect(zone, 8, band, 32);
      var gx = zone + Math.round((band - gold) / 2);
      ctx.fillStyle = '#ffcc00';
      ctx.fillRect(gx, 8, gold, 32);
      ctx.fillStyle = '#f0e6d8';
      ctx.fillRect(pos, 4, 6, 40);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      meter.removeEventListener('click', swing);
    }

    function swing() {
      if (!running || settled) return;
      settled = true;
      var gx = zone + Math.round((band - gold) / 2);
      var hit = pos + 3 >= gx && pos <= gx + gold;
      stop();
      if (spec.onStop) spec.onStop({ hit: hit });
    }

    function onKey(e) {
      var k = e.key;
      if (!(k === ' ' || k === 'Enter' || k === 'e' || k === 'E')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      swing();
    }

    function frame() {
      if (!running) return;
      pos += dir * speed;
      if (pos > 400) { dir = -1; pos = 400; }
      if (pos < 8) { dir = 1; pos = 8; }
      paint();
      raf = requestAnimationFrame(frame);
    }

    meter.addEventListener('click', swing);
    window.addEventListener('keydown', onKey, true);
    frame();
    return { stop: stop };
  }

  function runStops(shop, rebuild, spec) {
    if (spec.level && S.progress().level < spec.level) {
      toast('Need level ' + spec.level + '.', 'bad');
      return;
    }
    if (spec.needCar && !S.ride()) {
      toast('Get behind a wheel first.', 'bad');
      return;
    }
    if (spec.kind && S.cooldownLeft(spec.kind) > 0) {
      toast('Catch your breath first.', 'bad');
      return;
    }
    var meter = el('canvas', { class: 'meter', width: 420, height: 48 });
    var note = el('p', { class: 'play-note', text: spec.hint || 'Stop on the gold.' });
    var score = el('p', { class: 'stat-line', text: '0 / ' + spec.stops });
    var gauge = null;
    var n = 0;
    var perfect = 0;
    var speed = spec.speed || 3.6;
    panel.innerHTML = '';
    panel.appendChild(panelHead(shop, 'Walk away'));
    panel.appendChild(el('div', { class: 'panel-body play-screen' }, [
      el('div', { class: 'play-fill' }, [
        el('div', { class: 'detail-name', text: spec.title }),
        el('p', { class: 'stat-line', text: spec.blurb || '' }),
        note,
        meter,
        score,
        el('p', { class: 'stat-line', text: 'Click the bar or press space.' })
      ])
    ]));

    function arm() {
      if (gauge) gauge.stop();
      gauge = playGauge(meter, {
        speed: speed,
        band: spec.band || 70,
        gold: spec.gold || 26,
        track: spec.track,
        zone: spec.zone,
        onStop: function (res) {
          n += 1;
          if (res.hit) perfect += 1;
          score.textContent = n + ' / ' + spec.stops + '   clean ' + perfect;
          if (n >= spec.stops) {
            if (current) current.playing = false;
            if (spec.resolve) {
              var settledRun = spec.resolve(perfect, n);
              note.textContent = settledRun.msg;
              toast(note.textContent, settledRun.ok && settledRun.win ? 'good' : (settledRun.ok ? '' : 'bad'));
            } else {
              var gold = spec.pay(perfect);
              var xp = spec.xp(perfect);
              var r = S.finishJob(spec.kind, gold, xp, spec.gas ? { gas: spec.gas } : null);
              if (r.ok && spec.after) spec.after(r, perfect);
              note.textContent = r.ok ? spec.done(gold, perfect) : r.msg;
              toast(note.textContent, r.ok && perfect > 0 ? 'good' : (r.ok ? '' : 'bad'));
            }
            score.parentNode.appendChild(el('button', {
              class: 'btn',
              text: 'Back',
              onclick: function () { rebuild(); }
            }));
          } else {
            speed += spec.accel || 0.35;
            note.textContent = (res.hit ? 'Clean. ' : 'Miss. ') + (n + 1) + ' of ' + spec.stops + '.';
            arm();
          }
        }
      });
    }

    if (current) current.playing = true;
    if (current) {
      var prev = current.cleanup;
      current.cleanup = function () {
        if (current) current.playing = false;
        if (gauge) gauge.stop();
        if (prev) prev();
      };
    }
    arm();
  }

  function openJobSite(shop, spec) {
    function build() {
      var wait = S.cooldownLeft(spec.kind);
      var locked = spec.level && S.progress().level < spec.level;
      var needCar = spec.needCar && !S.ride();
      var why = locked ? ('Level ' + spec.level) : (needCar ? 'Get in a car' : (wait ? ('Resting ' + Math.ceil(wait / 1000) + 's') : spec.ready));
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: spec.title }),
          el('p', { class: 'stat-line', text: spec.blurb })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: spec.hint }),
          el('button', {
            class: 'btn primary',
            text: why,
            disabled: (locked || needCar || wait) ? 'disabled' : null,
            onclick: function () { runStops(shop, build, spec); }
          })
        ])
      ]));
    }
    open(spec.kind, build);
  }

  function openYard(shop) {
    function build() {
      var wait = S.cooldownLeft('load');
      var locked = S.progress().level < 2;
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Night load' }),
          el('p', { class: 'stat-line', text: 'You drive the hook. Marla pays the crates that hit the strap.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: locked ? 'Level 2.' : (wait ? ('The crane is busy. ' + Math.ceil(wait / 1000) + 's.') : 'Four drops. Steer the hook, then drop.') }),
          el('button', {
            class: 'btn primary',
            text: locked ? 'Level 2' : (wait ? 'Waiting' : 'Start the load'),
            disabled: (locked || wait) ? 'disabled' : null,
            onclick: function () {
              if (locked || S.cooldownLeft('load') > 0) return;
              playMini(shop, build, 'load', {
                title: 'Night load',
                blurb: 'Four crates for the truck on the pier.',
                intro: 'A and D move the hook. Space drops the crate onto the moving strap.',
                finish: function (res, back) {
                  var gold = 18 + res.perfect * 16;
                  var r = S.finishJob('load', gold, 0, { tier: res.perfect || 0 });
                  toast(r.ok ? ('The load is on the truck. +$' + gold + '.' + xpBit(r)) : r.msg, r.ok ? 'good' : 'bad');
                  back();
                }
              });
            }
          })
        ])
      ]));
    }
    open('load', build);
  }

  function openPaper(shop) {
    function build() {
      var wait = S.cooldownLeft('route');
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Paper route' }),
          el('p', { class: 'stat-line', text: 'Edie\'s evening edition. Porches want a paper. Dogs do not.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: wait ? ('Edie is refolding. ' + Math.ceil(wait / 1000) + 's.') : 'Porches come from the right. Four papers. Hold for the dog and the cab.' }),
          el('button', {
            class: 'btn primary',
            text: wait ? 'Waiting' : 'Take the route',
            disabled: wait ? 'disabled' : null,
            onclick: function () {
              if (S.cooldownLeft('route') > 0) return;
              playMini(shop, build, 'route', {
                title: 'Evening edition',
                blurb: 'Ninth, the harbor, and whoever still reads a paper.',
                intro: 'Porches scroll in from the right. Throw on the gold line. Hold the paper for the dog and the cab. Four papers in the bag.',
                finish: function (res, back) {
                  var gold = 8 + res.perfect * 9;
                  var r = S.finishJob('route', gold, 0, { tier: res.perfect || 0 });
                  toast(r.ok ? ('Route done. +$' + gold + '.' + xpBit(r)) : r.msg, r.ok ? 'good' : '');
                  back();
                }
              });
            }
          })
        ])
      ]));
    }
    open('route', build);
  }

  function carStage(id, paint, sheet) {
    var c = el('canvas', { class: 'car-stage', width: 240, height: 128 });
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = '#12151c';
    ctx.fillRect(0, 0, 240, 128);
    ctx.fillStyle = '#2a3038';
    ctx.fillRect(0, 114, 240, 14);
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(0, 116, 240, 2);
    if (id && G.World.CARS[id]) {
      var st = S.get();
      var driver = (st && st.look) ? A.compose(st.look, quietGear(st.equipped || {}, readiedKey(st))) : null;
      var rideMate = S.escortUnit ? S.escortUnit(st) : null;
      var passenger = (rideMate && rideMate.look) ? A.compose(rideMate.look, quietGear(rideMate.equipped || {}, rideMate.weapon)) : null;
      G.World.paintCar(ctx, id, 120, 114, 1, {
        scale: 1.25,
        paint: paint || '',
        engine: sheet ? sheet.engine : 0,
        tires: sheet ? sheet.tires : 0,
        rims: sheet ? (sheet.rims || '') : '',
        kit: sheet ? (sheet.kit || '') : '',
        spoiler: sheet ? (sheet.spoiler || '') : '',
        tint: sheet ? (sheet.tint || '') : '',
        neon: sheet ? (sheet.neon || '') : '',
        hood: sheet ? (sheet.hood || '') : '',
        driverHead: driver,
        passengerHead: passenger
      });
    }
    return c;
  }

  var CAR_PAINTS = ['', '#141418', '#8b1e2a', '#1a3a6a', '#e8c040', '#f2efe9', '#14b8c8', '#5b8c4a'];
  var CUSTOM_PAINTS = [
    { id: '', name: 'Stock' },
    { id: '#141418', name: 'Black' },
    { id: '#2a2a2a', name: 'Graphite' },
    { id: '#f2efe9', name: 'Pearl' },
    { id: '#d7d2c8', name: 'Bone' },
    { id: '#8b1e2a', name: 'Crimson' },
    { id: '#ff2a6a', name: 'Hot Pink' },
    { id: '#6a1030', name: 'Wine' },
    { id: '#7a1f8a', name: 'Plum' },
    { id: '#1a3a6a', name: 'Navy' },
    { id: '#14b8c8', name: 'Harbor' },
    { id: '#0e6b4f', name: 'Racing Green' },
    { id: '#5b8c4a', name: 'Moss' },
    { id: '#e8c040', name: 'Gold' },
    { id: '#c45a12', name: 'Copper' },
    { id: '#e07020', name: 'Judge Orange' }
  ];

  function openCustoms(shop) {
    var picked = '';
    var part = 'paint';
    var draftOn = false;
    var draftId = '';
    var PARTS = [
      { id: 'paint', name: 'Paint' },
      { id: 'rims', name: 'Rims' },
      { id: 'kit', name: 'Body kit' },
      { id: 'spoiler', name: 'Spoiler' },
      { id: 'hood', name: 'Hood' },
      { id: 'tint', name: 'Tint' },
      { id: 'neon', name: 'Neon' }
    ];

    function partName(key, id) {
      var n;
      if (key === 'paint') {
        for (n = 0; n < CUSTOM_PAINTS.length; n++) {
          if (CUSTOM_PAINTS[n].id === (id || '')) return CUSTOM_PAINTS[n].name;
        }
        return id || 'Stock';
      }
      var list = G.World.CUSTOMS && G.World.CUSTOMS[key];
      if (!list) return 'Stock';
      for (n = 0; n < list.length; n++) {
        if (list[n].id === (id || '')) return list[n].name;
      }
      return 'Stock';
    }

    function build() {
      var st = S.get();
      var owned = ((st.garage && st.garage.owned) || []).filter(function (id) { return G.World.CARS[id]; });
      if (!picked || owned.indexOf(picked) < 0) {
        var eq = (st.garage && st.garage.equipped) || '';
        picked = owned.indexOf(eq) >= 0 ? eq : (owned[0] || '');
        draftOn = false;
      }
      var sheet = picked ? S.carSheet(picked) : null;
      var installed = '';
      if (sheet) installed = part === 'paint' ? (sheet.paint || '') : (sheet[part] || '');
      var preview = sheet ? {
        engine: sheet.engine,
        tires: sheet.tires,
        paint: sheet.paint,
        rims: sheet.rims,
        kit: sheet.kit,
        spoiler: sheet.spoiler,
        tint: sheet.tint,
        neon: sheet.neon,
        hood: sheet.hood
      } : null;
      if (preview && draftOn) {
        if (part === 'paint') preview.paint = draftId;
        else preview[part] = draftId;
      }
      var chosen = draftOn ? draftId : installed;
      var same = !sheet || !draftOn || chosen === installed;
      var cost = part === 'paint' ? (chosen ? 180 : 40) : 50;
      if (part !== 'paint') {
        var wall = (G.World.CUSTOMS && G.World.CUSTOMS[part]) || [];
        var priced = null;
        wall.forEach(function (opt) { if (opt.id === chosen) priced = opt; });
        if (chosen && priced) cost = priced.price;
      }
      var costName = partName(part, chosen);
      var spec = sheet
        ? ('x' + sheet.speed + ' speed  ·  ' + sheet.fuel + '% gas  ·  ' + partName('rims', sheet.rims) + '  ·  ' + partName('kit', sheet.kit) + '  ·  ' + partName('spoiler', sheet.spoiler))
        : 'Bring a car you own.';
      var options;
      if (part === 'paint') {
        options = el('div', { class: 'bay-row' }, CUSTOM_PAINTS.map(function (opt) {
          var show = opt.id || ((picked && G.World.CARS[picked] && G.World.CARS[picked].body) || '#888888');
          var on = chosen === opt.id;
          return el('button', {
            class: 'swatch' + (on ? ' on' : ''),
            style: 'background-color:' + show + ';color:' + show,
            title: opt.name + (opt.id ? '  $180' : '  $40'),
            disabled: sheet ? null : 'disabled',
            onclick: function () { draftOn = true; draftId = opt.id; build(); }
          });
        }));
      } else {
        var list = (G.World.CUSTOMS && G.World.CUSTOMS[part]) || [];
        options = el('div', {}, list.map(function (opt) {
          var on = chosen === opt.id;
          var blurb = opt.note || '';
          if (opt.speed) blurb += '  +' + opt.speed + ' speed.';
          if (opt.grip) blurb += '  Grip ' + opt.grip + ' on a street race.';
          return el('div', {
            class: 'market-row' + (on ? ' on' : ''),
            onclick: function () {
              if (!sheet) return;
              draftOn = true;
              draftId = opt.id;
              build();
            }
          }, [
            el('div', {}, [
              el('div', { class: 'detail-name', text: opt.name }),
              el('p', { class: 'stat-line', text: blurb })
            ]),
            el('div', { text: (sheet && installed === opt.id) ? 'fitted' : (opt.id ? ('$' + opt.price) : 'stock') }),
            el('button', {
              class: 'btn small' + (on ? ' primary' : ''),
              text: on ? 'Preview' : 'Look',
              disabled: sheet ? null : 'disabled',
              onclick: function (ev) {
                ev.stopPropagation();
                if (!sheet) return;
                draftOn = true;
                draftId = opt.id;
                build();
              }
            })
          ]);
        }));
      }
      var cars = owned.length ? el('div', {}, owned.map(function (id) {
        var car = G.World.CARS[id];
        var mine = S.carSheet(id);
        return el('div', {
          class: 'market-row' + (picked === id ? ' on' : ''),
          onclick: function () { picked = id; draftOn = false; build(); }
        }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: car.name }),
            el('p', { class: 'stat-line', text: 'x' + (mine ? mine.speed : car.speed) + '  ·  ' + (mine ? mine.fuel : 0) + '% gas' })
          ]),
          el('div', { text: (st.garage && st.garage.equipped === id) ? 'equipped' : 'owned' }),
          el('button', {
            class: 'btn small' + (picked === id ? ' primary' : ''),
            text: picked === id ? 'On the bench' : 'Bench it',
            onclick: function (ev) {
              ev.stopPropagation();
              picked = id;
              draftOn = false;
              build();
            }
          })
        ]);
      })) : el('div', { class: 'empty-grid', text: 'No car in the garage. Lot 9, back in the ward, sells the keys.' });

      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave the bench'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          picked ? carStage(picked, preview && preview.paint, preview) : el('div', { class: 'car-stage' }),
          el('div', { class: 'detail-name', text: (picked && G.World.CARS[picked]) ? G.World.CARS[picked].name : 'Empty bench' }),
          el('p', { class: 'stat-line', text: spec }),
          el('p', { class: 'play-note', text: 'Pick a part and look at it, then fit it. Paint is $180. Stock paint is $40. Any other part back to stock is $50. A body kit adds street speed. A wing helps a street race.' }),
          el('button', {
            class: 'btn primary',
            text: !sheet ? 'Buy a car first' : (same ? 'Already on it' : ('Fit ' + costName + '  $' + cost)),
            disabled: (!sheet || same || st.gold < cost) ? 'disabled' : null,
            onclick: function () {
              if (!sheet || same) return;
              var r = part === 'paint' ? S.respray(picked, chosen) : S.fitCustom(picked, part, chosen);
              toast(r.msg, r.ok ? 'good' : 'bad');
              if (r.ok) draftOn = false;
              keepPlace(build);
            }
          })
        ]),
        el('div', { class: 'right' }, [
          el('div', { class: 'detail-name', text: 'Your cars' }),
          cars,
          tabs(PARTS, part, function (id) { part = id; draftOn = false; build(); }),
          options
        ])
      ]));
    }
    open('customs', build);
  }

  function openCars(shop) {
    var picked = '';
    var raceTier = 'block';
    function tierOf(id) {
      var list = G.World.RACE || [];
      var i;
      for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return list[0] || null;
    }
    function startRace() {
      var ridingNow = S.ride();
      var tier = tierOf(raceTier);
      if (!ridingNow) { toast('Equip a car first.', 'bad'); return; }
      if (!tier) { toast('Dee has no line up.', 'bad'); return; }
      if (S.progress().level < tier.level) { toast(tier.name + ' wants level ' + tier.level + '.', 'bad'); return; }
      playMini(shop, build, 'race', {
        title: tier.name + ' line',
        blurb: 'Your ' + ridingNow.name + ' on a full road, against ' + tier.rivals + ' cars. Win pays $' + tier.purse + '.',
        intro: 'Up and down, or W and S, change lanes. Miss the cones, barriers, oil, and wrecks. The tank you brought is the tank you finish on.',
        leave: 'Pull off',
        speed: ridingNow.speed,
        tires: ridingNow.tires || 0,
        grip: (ridingNow.tires || 0) + (ridingNow.grip || 0),
        tier: tier.id,
        car: {
          id: ridingNow.id,
          name: ridingNow.name,
          paint: ridingNow.paint || '',
          engine: ridingNow.engine || 0,
          tires: ridingNow.tires || 0,
          rims: ridingNow.rims || '',
          kit: ridingNow.kit || '',
          spoiler: ridingNow.spoiler || '',
          tint: ridingNow.tint || '',
          neon: ridingNow.neon || '',
          hood: ridingNow.hood || ''
        },
        finish: function (res, back) {
          var r = S.settleRace(res.place || 0, tier.id);
          toast(r.msg, r.ok && r.pay ? 'good' : 'bad');
          back();
        }
      });
    }
    function build() {
      var st = S.get();
      var owned = (st.garage && st.garage.owned) || [];
      var eq = (st.garage && st.garage.equipped) || '';
      if (!picked || !G.World.CARS[picked]) picked = eq || 'beater';
      var def = G.World.CARS[picked];
      var have = owned.indexOf(picked) >= 0;
      var sheet = def ? S.carSheet(picked) : null;
      var cost = def ? S.priceOf(def.price, 'cars') : 0;
      var showSpeed = sheet ? sheet.speed : 0;
      var detailWait = S.cooldownLeft('detail');
      var fareWait = S.cooldownLeft('fare');
      var riding = S.ride();
      var gasNeed = sheet && have ? Math.max(0, 100 - sheet.fuel) : 0;
      var gasCost = gasNeed * 2;
      var rows = Object.keys(G.World.CARS).map(function (id) {
        var car = G.World.CARS[id];
        var mine = owned.indexOf(id) >= 0;
        var equipped = eq === id;
        var seated = equipped && !!(st.garage && st.garage.driving);
        var gate = S.progress().level < car.level;
        var rowSheet = mine ? S.carSheet(id) : null;
        var spd = rowSheet ? rowSheet.speed : car.speed;
        return el('div', {
          class: 'market-row' + (picked === id ? ' on' : ''),
          onclick: function () { picked = id; build(); }
        }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: car.name + (seated ? '  ·  in the seat' : (equipped ? '  ·  equipped' : '')) }),
            el('p', { class: 'stat-line', text: 'x' + spd + ' street speed  ·  level ' + car.level + (rowSheet ? ('  ·  ' + rowSheet.fuel + '% gas') : '') })
          ]),
          el('div', { text: mine ? 'owned' : (gate ? ('Lv ' + car.level) : ('$' + S.priceOf(car.price, 'cars'))) }),
          el('button', {
            class: 'btn primary small',
            text: mine ? (equipped ? 'Equipped' : 'Equip') : (gate ? 'Locked' : 'Buy'),
            disabled: (gate || equipped) ? 'disabled' : null,
            onclick: function (ev) {
              ev.stopPropagation();
              var r = mine ? S.equipCar(id) : S.buyCar(id);
              toast(r.msg, r.ok ? 'good' : 'bad');
              if (r.ok) picked = id;
              keepPlace(build);
            }
          }),
          mine ? el('button', {
            class: 'btn small danger',
            text: 'Sell',
            onclick: function (ev) {
              ev.stopPropagation();
              var r = S.sellCar(id);
              toast(r.msg, r.ok ? 'good' : 'bad');
              if (picked === id) picked = (S.get().garage && S.get().garage.equipped) || 'beater';
              keepPlace(build);
            }
          }) : el('span')
        ]);
      });
      var engMax = sheet && sheet.engine >= 3;
      var tireMax = sheet && sheet.tires >= 3;
      var engLocked = !have || engMax || S.progress().level < sheet.engineNeed;
      var tireLocked = !have || tireMax || S.progress().level < sheet.tiresNeed;
      var swatches = el('div', { class: 'bay-row' }, CAR_PAINTS.map(function (hex) {
        var show = hex || (def && def.body) || '#888';
        var on = sheet && (sheet.paint || '') === hex;
        return el('button', {
          class: 'swatch' + (on ? ' on' : ''),
          style: 'background:' + show,
          title: hex ? hex : 'Stock',
          disabled: have ? null : 'disabled',
          onclick: function () {
            var r = S.respray(picked, hex);
            toast(r.msg, r.ok ? 'good' : 'bad');
            if (r.ok) keepPlace(build);
          }
        });
      }));
      var tierCard = tierOf(raceTier);
      function tierBtn(t) {
        var locked = S.progress().level < t.level;
        return el('button', {
          class: 'btn small' + (!locked && raceTier === t.id ? ' primary' : ''),
          text: locked ? (t.name + '  Lv ' + t.level) : (t.name + '  $' + t.purse),
          disabled: locked ? 'disabled' : null,
          onclick: function () {
            if (S.progress().level < t.level) return;
            raceTier = t.id;
            build();
          }
        });
      }
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave the lot'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          carStage(picked, sheet && sheet.paint, sheet),
          el('div', { class: 'detail-name', text: def ? def.name : 'Lot' }),
          el('p', { class: 'stat-line', text: def ? ('$' + cost + '  ·  x' + showSpeed + ' speed' + (have ? ('  ·  ' + sheet.fuel + '% gas  ·  engine ' + sheet.engine + '  ·  tires ' + sheet.tires) : '')) : '' }),
          el('p', { class: 'play-note', text: riding ? ('The ' + riding.name + ' is equipped. Get in beside it on the street. F gets out and leaves it parked. A gas can pours into a low tank.') : 'Buy a car and equip it. Get in on the street once you are beside it.' }),
          have ? el('div', { class: 'detail-name', text: 'Paint' }) : null,
          have ? swatches : null,
          el('div', { class: 'detail-actions' }, [
            el('button', {
              class: 'btn',
              text: eq ? 'Pocket keys' : 'On foot',
              disabled: eq ? null : 'disabled',
              onclick: function () {
                var r = S.equipCar('');
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            }),
            el('button', {
              class: 'btn',
              text: !have ? 'Buy it first' : (gasNeed ? ('Fill $' + gasCost) : 'Tank full'),
              disabled: (!have || !gasNeed) ? 'disabled' : null,
              onclick: function () {
                var r = S.fillTank(picked);
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            }),
            el('button', {
              class: 'btn',
              text: 'Gas can $' + S.priceOf(G.World.CONSUMABLES.gascan.price, 'cars') + '  ·  ' + ((st.consumables && st.consumables.gascan) || 0),
              onclick: function () {
                var r = S.buyConsumable('gascan');
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            }),
            el('button', {
              class: 'btn',
              text: !have ? 'No car' : (((st.consumables && st.consumables.gascan) || 0) ? ('Pour can (' + st.consumables.gascan + ')') : 'No gas can'),
              disabled: have ? null : 'disabled',
              onclick: function () {
                var r = S.pourGas(picked);
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            }),
            el('button', {
              class: 'btn',
              text: !have ? 'Engine' : (engMax ? 'Engine max' : ('Engine ' + (sheet.engine + 1) + ' $' + sheet.nextEngine)),
              disabled: engLocked ? 'disabled' : null,
              onclick: function () {
                var r = S.upgradeCar(picked, 'engine');
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            }),
            el('button', {
              class: 'btn',
              text: !have ? 'Tires' : (tireMax ? 'Tires max' : ('Tires ' + (sheet.tires + 1) + ' $' + sheet.nextTires)),
              disabled: tireLocked ? 'disabled' : null,
              onclick: function () {
                var r = S.upgradeCar(picked, 'tires');
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            }),
            el('button', {
              class: 'btn',
              text: detailWait ? 'Bay busy' : 'Detail a car',
              disabled: detailWait ? 'disabled' : null,
              onclick: function () {
                if (S.cooldownLeft('detail') > 0) return;
                playMini(shop, build, 'detail', {
                  title: 'Wax job',
                  blurb: 'Hood, doors, then the trunk. Dee can see a missed panel.',
                  intro: 'Hold and rub. Stay on the paint.',
                  finish: function (res, back) {
                    var gold = 8 + res.perfect * 14;
                    var r = S.finishJob('detail', gold, 0, { tier: res.perfect || 0 });
                    toast(r.ok ? ('Waxed. +$' + gold + '.' + xpBit(r)) : r.msg, r.ok ? 'good' : '');
                    back();
                  }
                });
              }
            }),
            el('button', {
              class: 'btn primary',
              text: !riding ? 'Need a car' : ((riding.fuel < 18) ? 'Fare needs 18 gas' : (fareWait ? 'Fare cooling' : 'Run a fare')),
              disabled: (!riding || fareWait || riding.fuel < 18) ? 'disabled' : null,
              onclick: function () {
                var tank = S.ride();
                if (!tank || tank.fuel < 18) { toast('A fare burns 18 gas.', 'bad'); return; }
                var tankNow = S.ride();
                playMini(shop, build, 'fare', {
                  title: 'Paid fare',
                  blurb: 'Three stretches. The tank drinks 18 gas. A faster car pays better.',
                  intro: 'Change lanes. Do not kiss the gold bumpers.',
                  speed: (tankNow && tankNow.speed) || 1,
                  finish: function (res, back) {
                    var car = S.ride();
                    var base = 28 + Math.round(((car && car.speed) || 1) * 18);
                    var gold = base + res.perfect * 16;
                    var r = S.finishJob('fare', gold, 0, { gas: 18, tier: res.perfect || 0 });
                    toast(r.ok ? ('Fare paid. +$' + gold + '. The tank drank 18.' + xpBit(r)) : r.msg, r.ok ? 'good' : 'bad');
                    back();
                  }
                });
              }
            })
          ]),
          el('p', { class: 'stat-line', text: tierCard
            ? (tierCard.name + '. ' + tierCard.rivals + ' cars on the road. Win $' + tierCard.purse + ' and ' + tierCard.xp + ' xp, second $' + tierCard.second + ', third $' + tierCard.third + '. No fill during the line. A faster car pulls the field.')
            : 'No line on the card.' }),
          el('div', { class: 'detail-actions' }, (G.World.RACE || []).map(tierBtn).concat([
            el('button', {
              class: 'btn primary',
              text: !riding ? 'Race needs a car' : ('Run the ' + (tierCard ? tierCard.name : 'line')),
              disabled: (!riding || !tierCard || S.progress().level < tierCard.level) ? 'disabled' : null,
              onclick: startRace
            })
          ]))
        ]),
        el('div', { class: 'right' }, rows)
      ]));
    }
    open('cars', build);
  }

  function runSideJob(shop, rebuild) {
    if (S.progress().level < 8) { toast('Nix wants level 8.', 'bad'); return; }
    if (S.cooldownLeft('smuggle') > 0) { toast('The crate is not ready.', 'bad'); return; }
    playMini(shop, rebuild, 'smuggle', {
      title: 'Quiet crate',
      blurb: 'Four steps. Slide only while the guard faces the water.',
      intro: 'One slide each time he turns. Three quiet steps make the handoff.',
      leave: 'Bail',
      finish: function (res, back) {
        var hit = !!res.hit;
        var r = S.smuggleCrate(hit, res.perfect || 0);
        toast(r.msg, r.ok && hit ? 'good' : 'bad');
        back();
      }
    });
  }

  function openChop(shop) {
    var live = null;
    function stop() { if (live) { live.stop(); live = null; } }
    function build() {
      stop();
      var wait = S.cooldownLeft('chop');
      var locked = S.progress().level < 5;
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave the bay'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Hot metal' }),
          el('p', { class: 'stat-line', text: 'Five bolts. Torch the one that goes white. Four clean cuts pay.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: locked ? 'Rico wants level 5.' : (wait ? 'The lift is busy. ' + Math.ceil(wait / 1000) + 's.' : 'The shell is up. The bolts will not wait.') }),
          el('button', {
            class: 'btn primary',
            text: locked ? 'Too green' : (wait ? 'Waiting' : 'Light the torch'),
            disabled: (locked || wait) ? 'disabled' : null,
            onclick: function () {
              if (locked || S.cooldownLeft('chop') > 0) return;
              live = playMini(shop, build, 'chop', {
                title: 'Hot metal',
                blurb: 'Rico counts a clean shell. A sloppy torch still makes heat.',
                intro: 'Click the white bolt before it cools.',
                leave: 'Leave the bay',
                finish: function (res, back) {
                  var r = S.stripCar(!!res.hit, res.perfect || 0);
                  toast(r.msg, r.ok && res.hit ? 'good' : 'bad');
                  back();
                }
              });
            }
          })
        ])
      ]));
    }
    open('chop', build, stop);
  }

  function suitMark(s) {
    if (s === 'H') return '\u2665';
    if (s === 'D') return '\u2666';
    if (s === 'C') return '\u2663';
    return '\u2660';
  }

  function cardNode(c, opts) {
    opts = opts || {};
    if (opts.hide) {
      return el('div', { class: 'bj-card back' }, [
        el('span', { class: 'suit', text: '\u2666' })
      ]);
    }
    var red = c.s === 'H' || c.s === 'D';
    var mark = suitMark(c.s);
    var attrs = {
      class: 'bj-card' + (red ? ' red' : '') + (opts.held ? ' held' : '')
    };
    if (opts.click) {
      attrs.type = 'button';
      attrs.onclick = opts.click;
    }
    return el(opts.click ? 'button' : 'div', attrs, [
      el('span', { class: 'corner' }, [
        el('b', { text: c.r }),
        el('i', { text: mark })
      ]),
      el('span', { class: 'suit', text: mark }),
      el('span', { class: 'corner foot' }, [
        el('b', { text: c.r }),
        el('i', { text: mark })
      ])
    ]);
  }

  function slotName(face) {
    var table = (G.World && G.World.SLOTS) || [];
    var i;
    for (i = 0; i < table.length; i++) {
      if (table[i].face === face || table[i].name === face) return table[i].name;
    }
    return '';
  }

  function paintSlot(canvas, name) {
    var g = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#f4ead8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff8ee';
    g.fillRect(6, 6, w - 12, h - 12);
    g.lineWidth = 3;
    if (name === 'cherry') {
      g.strokeStyle = '#1d7a3a';
      g.beginPath();
      g.moveTo(w / 2, 22);
      g.quadraticCurveTo(w / 2 + 10, 36, w / 2 + 4, 48);
      g.stroke();
      g.fillStyle = '#d02323';
      g.beginPath();
      g.arc(w / 2 - 14, h / 2 + 8, 16, 0, Math.PI * 2);
      g.arc(w / 2 + 12, h / 2 + 4, 16, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ff8a8a';
      g.beginPath();
      g.arc(w / 2 - 18, h / 2 + 2, 5, 0, Math.PI * 2);
      g.fill();
    } else if (name === 'lemon') {
      g.fillStyle = '#f0d020';
      g.beginPath();
      g.ellipse(w / 2, h / 2 + 4, 26, 18, -0.4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff3a0';
      g.beginPath();
      g.ellipse(w / 2 - 8, h / 2 - 2, 8, 5, -0.4, 0, Math.PI * 2);
      g.fill();
    } else if (name === 'orange') {
      g.fillStyle = '#e07a14';
      g.beginPath();
      g.arc(w / 2, h / 2 + 6, 24, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1d7a3a';
      g.beginPath();
      g.ellipse(w / 2 + 8, h / 2 - 16, 8, 4, 0.6, 0, Math.PI * 2);
      g.fill();
    } else if (name === 'grape') {
      g.fillStyle = '#6a2a9a';
      var spots = [[0, 0], [-14, 8], [14, 8], [-8, 20], [8, 20], [0, 30]];
      spots.forEach(function (p) {
        g.beginPath();
        g.arc(w / 2 + p[0], h / 2 - 8 + p[1], 9, 0, Math.PI * 2);
        g.fill();
      });
    } else if (name === 'bell') {
      g.fillStyle = '#e8c040';
      g.beginPath();
      g.moveTo(w / 2, 24);
      g.quadraticCurveTo(w / 2 + 28, 40, w / 2 + 26, 70);
      g.lineTo(w / 2 - 26, 70);
      g.quadraticCurveTo(w / 2 - 28, 40, w / 2, 24);
      g.fill();
      g.fillRect(w / 2 - 30, 68, 60, 8);
      g.beginPath();
      g.arc(w / 2, 84, 6, 0, Math.PI * 2);
      g.fill();
    } else if (name === 'cup') {
      g.fillStyle = '#d7b07a';
      g.fillRect(w / 2 - 8, 28, 16, 10);
      g.fillStyle = '#e8c040';
      g.beginPath();
      g.moveTo(w / 2 - 22, 40);
      g.lineTo(w / 2 + 22, 40);
      g.lineTo(w / 2 + 14, 78);
      g.lineTo(w / 2 - 14, 78);
      g.closePath();
      g.fill();
      g.fillRect(w / 2 - 20, 78, 40, 8);
    } else if (name === 'seven') {
      g.fillStyle = '#d02323';
      g.font = '700 64px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('7', w / 2, h / 2 + 4);
    } else if (name === 'gem') {
      g.fillStyle = '#3ad0e0';
      g.beginPath();
      g.moveTo(w / 2, 22);
      g.lineTo(w / 2 + 26, h / 2);
      g.lineTo(w / 2, h - 22);
      g.lineTo(w / 2 - 26, h / 2);
      g.closePath();
      g.fill();
      g.fillStyle = '#e8ffff';
      g.beginPath();
      g.moveTo(w / 2, 32);
      g.lineTo(w / 2 + 10, h / 2 - 4);
      g.lineTo(w / 2, h / 2 + 8);
      g.closePath();
      g.fill();
    } else {
      g.fillStyle = '#c9a24a';
      g.font = '700 28px Georgia, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('ROYALE', w / 2, h / 2);
    }
  }

  function openCasino(shop, startMode) {
    var bet = 50;
    var timer = 0;
    var lastRoll = ['?', '?', '?'];
    var lastNote = 'One cherry pays 1. Two cherries pay 2. Three cherries pay 5. Orange pays 10. Any other three of a kind pays the face.';
    var KNOWN = { cards: 1, poker: 1, photo: 1, cage: 1, wheel: 1 };
    var mode = KNOWN[startMode] ? startMode : 'reels';
    var cardBet = 25;
    var hand = null;
    var FLOOR_CHIPS = [10, 25, 50, 100, 250, 500];
    /* Same box as the original: chips, then any whole stake from 5 up to the pocket. The spinner steps by 5. */
    function legalStake(n) {
      var pocket = Math.max(0, Math.floor(S.get().gold || 0));
      var ceiling = pocket < 5 ? 5 : pocket;
      n = Math.floor(Number(n) || 0);
      if (n < 5) n = 5;
      if (n > ceiling) n = ceiling;
      return n;
    }
    function stakeRow(current, setAmt, locked) {
      var pocket = Math.max(0, Math.floor(S.get().gold || 0));
      var ceiling = pocket < 5 ? 5 : pocket;
      var row = FLOOR_CHIPS.map(function (n) {
        var short = pocket < n;
        return el('button', {
          class: 'btn small' + (current === n ? ' primary' : ''),
          text: '$' + n,
          disabled: (locked || short) ? 'disabled' : null,
          onclick: function () { setAmt(n); }
        });
      });
      var custom = el('input', {
        class: 'qty-input stake-box',
        type: 'number',
        min: '5',
        max: String(ceiling),
        step: '5',
        value: String(current),
        title: 'Any whole stake from 5 to the cash in hand'
      });
      custom.onchange = function () {
        setAmt(legalStake(custom.value));
      };
      if (locked) custom.disabled = true;
      row.push(custom);
      row.push(el('span', {
        class: 'stake-note',
        text: 'Any whole stake from $5 to the cash in hand. The box steps by $5.'
      }));
      return row;
    }
    var shown = null;
    var lastCardNote = 'Dealer stands on 17. A natural pays 3 to 2.';
    var poker = null;
    var lastPokerNote = 'Jacks or better. Hold the cards you want, then draw.';
    var wheelKind = 'red';
    var wheelPick = 7;
    var lastWheelNote = 'Red and black pay even money. A single number pays 35 to 1. Zero takes the outside bets.';
    var reelHot = false;
    var waits = [];
    var pullRef = function () {};
    var wheelRef = function () {};
    function haltMotion() {
      clearInterval(timer);
      timer = 0;
      waits.splice(0).forEach(function (id) { clearTimeout(id); });
    }
    function later(fn, ms) {
      var id = setTimeout(fn, ms);
      waits.push(id);
    }
    function stop() { haltMotion(); }
    function cardVal(c) {
      if (c.r === 'A') return 11;
      if (c.r === 'K' || c.r === 'Q' || c.r === 'J') return 10;
      return parseInt(c.r, 10);
    }
    function handTotal(cards) {
      var t = 0;
      var aces = 0;
      cards.forEach(function (c) {
        t += cardVal(c);
        if (c.r === 'A') aces += 1;
      });
      while (t > 21 && aces > 0) { t -= 10; aces -= 1; }
      return t;
    }
    function freshShoe() {
      var ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
      var suits = ['S', 'H', 'D', 'C'];
      var deck = [];
      ranks.forEach(function (r) {
        suits.forEach(function (s) { deck.push({ r: r, s: s }); });
      });
      var i;
      for (i = deck.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = deck[i];
        deck[i] = deck[j];
        deck[j] = tmp;
      }
      return deck;
    }
    function faces(cards, hideHole) {
      return el('div', { class: 'bj-row' }, cards.map(function (c, i) {
        return cardNode(c, { hide: !!(hideHole && i === 1) });
      }));
    }
    function outcomeFor(cards, dealerCards, allowBj) {
      var p = handTotal(cards);
      var d = handTotal(dealerCards);
      var pBj = allowBj && cards.length === 2 && p === 21;
      var dBj = dealerCards.length === 2 && d === 21;
      if (p > 21) return 'lose';
      if (pBj && dBj) return 'push';
      if (pBj) return 'bj';
      if (dBj) return 'lose';
      if (d > 21 || p > d) return 'win';
      if (p === d) return 'push';
      return 'lose';
    }
    function seatBetSum() {
      var n = 0;
      if (!hand) return 0;
      hand.seats.forEach(function (s) { n += s.bet; });
      return n;
    }
    function currentSeat() { return hand && hand.seats[hand.seat]; }
    function settleTable() {
      if (!hand) return;
      var allowBj = !hand.split;
      var dealerCards = hand.dealer.slice();
      var seats = hand.seats.map(function (s) {
        return { cards: s.cards.slice(), bet: s.bet, outcome: outcomeFor(s.cards, dealerCards, allowBj) };
      });
      var staked = 0;
      seats.forEach(function (s) { staked += s.bet; });
      shown = { seats: seats, dealer: dealerCards };
      var r = S.settleBlackjack(seats[0].bet, seats[0].outcome, seats.slice(1));
      lastCardNote = r.msg;
      var tone = !r.ok ? 'bad' : (r.win > staked ? 'good' : (r.win === staked ? '' : 'bad'));
      toast(r.msg, tone);
      hand = null;
      build();
    }
    function playDealer() {
      if (!hand) return;
      hand.phase = 'dealer';
      hand.showHole = true;
      hand.lock = true;
      build();
      function step() {
        if (!hand) return;
        var anyLive = hand.seats.some(function (s) { return handTotal(s.cards) <= 21; });
        var soloBj = !hand.split && hand.seats.length === 1 && hand.seats[0].cards.length === 2 && handTotal(hand.seats[0].cards) === 21;
        if (!anyLive || soloBj || handTotal(hand.dealer) >= 17) {
          settleTable();
          return;
        }
        hand.dealer.push(hand.deck.pop());
        build();
        later(step, 460);
      }
      later(step, 380);
    }
    function advanceSeat() {
      if (!hand) return;
      if (hand.seat < hand.seats.length - 1) {
        hand.seat += 1;
        hand.lock = false;
        build();
        return;
      }
      playDealer();
    }
    function doStand() {
      if (!hand || hand.lock || hand.phase !== 'you') return;
      var seat = currentSeat();
      if (!seat || seat.stood) return;
      seat.stood = true;
      advanceSeat();
    }
    function doHit() {
      if (!hand || hand.lock || hand.phase !== 'you') return;
      var seat = currentSeat();
      if (!seat || seat.stood) return;
      seat.cards.push(hand.deck.pop());
      if (handTotal(seat.cards) >= 21) doStand();
      else build();
    }
    function doDouble() {
      if (!hand || hand.lock || hand.phase !== 'you') return;
      var seat = currentSeat();
      if (!seat || seat.cards.length !== 2 || seat.stood) return;
      if (S.get().gold < seatBetSum() + seat.bet) return;
      seat.bet *= 2;
      seat.cards.push(hand.deck.pop());
      seat.stood = true;
      advanceSeat();
    }
    function doSplit() {
      if (!hand || hand.lock || hand.phase !== 'you' || hand.split) return;
      if (hand.seats.length !== 1) return;
      var seat = hand.seats[0];
      if (seat.cards.length !== 2 || seat.cards[0].r !== seat.cards[1].r) return;
      if (S.get().gold < seat.bet * 2) return;
      var aces = seat.cards[0].r === 'A';
      hand.split = true;
      hand.seats = [
        { cards: [seat.cards[0], hand.deck.pop()], bet: seat.bet, stood: aces },
        { cards: [seat.cards[1], hand.deck.pop()], bet: seat.bet, stood: aces }
      ];
      hand.seat = 0;
      if (aces) playDealer();
      else build();
    }
    function dealTable() {
            if (S.progress().level < 4 || S.get().gold < cardBet) return;
      var deck = freshShoe();
      hand = {
        deck: deck,
        seats: [{ cards: [], bet: cardBet, stood: false }],
        seat: 0,
        dealer: [],
        phase: 'you',
        lock: true,
        split: false,
        showHole: false
      };
      shown = null;
      var seq = ['p', 'd', 'p', 'd'];
      function give(i) {
        if (!hand) return;
        if (i >= seq.length) {
          hand.lock = false;
          if (handTotal(hand.seats[0].cards) === 21) playDealer();
          else build();
          return;
        }
        var card = deck.pop();
        if (seq[i] === 'p') hand.seats[0].cards.push(card);
        else hand.dealer.push(card);
        build();
        later(function () { give(i + 1); }, 240);
      }
      give(0);
    }
    function buildCards() {
            var st = S.get();
      var locked = S.progress().level < 4;
      var live = !!hand;
      if (!live) cardBet = legalStake(cardBet);
      var view = live ? hand : shown;
      var actions = [
        el('button', { class: 'btn small', text: 'Reels', onclick: function () { if (hand || timer) return; mode = 'reels'; build(); } }),
        el('button', { class: 'btn small', text: 'Poker', onclick: function () { if (hand || timer) return; mode = 'poker'; build(); } }),
        el('button', { class: 'btn small', text: 'Wheel', onclick: function () { if (hand || timer) return; mode = 'wheel'; build(); } })
      ].concat(stakeRow(cardBet, function (n) { if (hand) return; cardBet = n; build(); }, !!hand));
      var seat = live ? hand.seats[hand.seat] : null;
      var canAct = live && hand.phase === 'you' && !hand.lock && seat && !seat.stood;
      if (!live) {
        actions.push(el('button', {
          class: 'btn primary',
          text: locked ? 'Level 4' : 'Deal',
          disabled: (locked || st.gold < cardBet) ? 'disabled' : null,
          onclick: dealTable
        }));
      } else if (canAct) {
        var canDouble = seat.cards.length === 2 && st.gold >= seatBetSum() + seat.bet;
        var canSplit = !hand.split && hand.seats.length === 1 && seat.cards.length === 2 && seat.cards[0].r === seat.cards[1].r && st.gold >= seat.bet * 2;
        actions.push(el('button', { class: 'btn primary', text: 'Hit  H', onclick: doHit }));
        actions.push(el('button', { class: 'btn', text: 'Stand  S', onclick: doStand }));
        actions.push(el('button', { class: 'btn', text: 'Double  D', disabled: canDouble ? null : 'disabled', onclick: doDouble }));
        actions.push(el('button', { class: 'btn', text: 'Split  P', disabled: canSplit ? null : 'disabled', onclick: doSplit }));
      }
      var rows = [];
      if (view && view.seats) {
        var hideHole = live && !hand.showHole;
        rows.push(el('p', { class: 'stat-line', text: 'Dealer' + (hideHole ? '' : (' ' + handTotal(view.dealer))) }));
        rows.push(faces(view.dealer, hideHole));
        view.seats.forEach(function (s, i) {
          var label = view.seats.length > 1 ? ('Hand ' + (i + 1)) : 'You';
          var hot = live && i === hand.seat && hand.phase === 'you';
          rows.push(el('p', { class: 'stat-line', text: label + ' ' + handTotal(s.cards) + '   ·   $' + s.bet + (hot ? '   ·   your play' : '') }));
          rows.push(faces(s.cards, false));
        });
      }
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Cash out'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Blackjack' }),
          el('p', { class: 'stat-line', text: 'Pocket $' + st.gold.toLocaleString() }),
          el('p', { class: 'play-note', text: 'Hit, stand, double, or split a pair. The dealer draws to 17, one card at a time. A natural pays 3 to 2. Keys H, S, D, and P.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: lastCardNote })
        ].concat(rows).concat([
          el('div', { class: 'detail-actions' }, actions)
        ]))
      ]));
    }
    function pokerRank(v) {
      if (v === 'A') return 14;
      if (v === 'K') return 13;
      if (v === 'Q') return 12;
      if (v === 'J') return 11;
      return parseInt(v, 10);
    }
    function evalPoker(cards) {
      var vals = cards.map(function (c) { return pokerRank(c.r); }).sort(function (a, b) { return a - b; });
      var flush = cards.every(function (c) { return c.s === cards[0].s; });
      var counts = {};
      vals.forEach(function (v) { counts[v] = (counts[v] || 0) + 1; });
      var countVals = Object.keys(counts).map(function (k) { return counts[k]; }).sort(function (a, b) { return b - a; });
      var unique = Object.keys(counts).length;
      var straight = false;
      var wheel = false;
      if (unique === 5) {
        if (vals[4] - vals[0] === 4) straight = true;
        else if (vals[0] === 2 && vals[1] === 3 && vals[2] === 4 && vals[3] === 5 && vals[4] === 14) {
          straight = true;
          wheel = true;
        }
      }
      var jacks = false;
      Object.keys(counts).forEach(function (k) {
        if (counts[k] === 2 && parseInt(k, 10) >= 11) jacks = true;
      });
      if (straight && flush && !wheel && vals[0] === 10) return { name: 'Royal flush', mult: 250 };
      if (straight && flush) return { name: 'Straight flush', mult: 50 };
      if (countVals[0] === 4) return { name: 'Four of a kind', mult: 25 };
      if (countVals[0] === 3 && countVals[1] === 2) return { name: 'Full house', mult: 9 };
      if (flush) return { name: 'Flush', mult: 6 };
      if (straight) return { name: 'Straight', mult: 4 };
      if (countVals[0] === 3) return { name: 'Three of a kind', mult: 3 };
      if (countVals[0] === 2 && countVals[1] === 2) return { name: 'Two pair', mult: 2 };
      if (jacks) return { name: 'Jacks or better', mult: 1 };
      return { name: 'No win', mult: 0 };
    }
    function buildPoker() {
            var st = S.get();
      var locked = S.progress().level < 4;
      var live = poker && poker.phase === 'hold';
      if (!live) cardBet = legalStake(cardBet);
      var actions = [
        el('button', { class: 'btn small', text: 'Reels', onclick: function () { if (live || timer) return; mode = 'reels'; build(); } }),
        el('button', { class: 'btn small', text: 'Blackjack', onclick: function () { if (live || timer) return; mode = 'cards'; build(); } }),
        el('button', { class: 'btn small', text: 'Wheel', onclick: function () { if (live || timer) return; mode = 'wheel'; build(); } })
      ].concat(stakeRow(cardBet, function (n) { cardBet = n; build(); }, !!live));
      if (!live) {
        actions.push(el('button', {
          class: 'btn primary',
          text: locked ? 'Level 4' : 'Deal',
          disabled: (locked || st.gold < cardBet) ? 'disabled' : null,
          onclick: function () {
                        if (locked || S.get().gold < cardBet) return;
            var deck = freshShoe();
            poker = {
              deck: deck,
              cards: [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()],
              held: [false, false, false, false, false],
              bet: cardBet,
              phase: 'hold'
            };
            build();
          }
        }));
      } else {
        actions.push(el('button', {
          class: 'btn primary',
          text: 'Draw',
          onclick: function () {
                        if (!poker || poker.phase !== 'hold') return;
            var i;
            for (i = 0; i < 5; i++) if (!poker.held[i]) poker.cards[i] = poker.deck.pop();
            var result = evalPoker(poker.cards);
            poker.phase = 'done';
            poker.rankName = result.name;
            var r = S.settleVideoPoker(poker.bet, result.mult, result.name);
            lastPokerNote = r.msg;
            toast(r.msg, r.ok && result.mult > 1 ? 'good' : (r.ok && result.mult === 1 ? '' : 'bad'));
            build();
          }
        }));
      }
      var rankLine = 'Deal five. Hold with a click or keys 1 to 5, then draw.';
      if (poker && poker.phase === 'hold') rankLine = 'As dealt: ' + evalPoker(poker.cards).name + '.';
      if (poker && poker.phase === 'done') rankLine = (poker.rankName || 'Hand') + '. The cards stay until the next deal.';
      var row = el('div', { class: 'bj-row' });
      if (poker) {
        poker.cards.forEach(function (c, i) {
          row.appendChild(cardNode(c, {
            held: poker.held[i],
            click: function () {
              if (!poker || poker.phase !== 'hold') return;
              poker.held[i] = !poker.held[i];
              build();
            }
          }));
        });
      }
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Cash out'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Video poker' }),
          el('p', { class: 'stat-line', text: 'Pocket $' + st.gold.toLocaleString() }),
          el('p', { class: 'play-note', text: 'Jacks or better returns the stake. Two pair pays 2x, up to a royal at 250x.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: lastPokerNote }),
          el('p', { class: 'pay-line', text: rankLine }),
          row,
          el('div', { class: 'detail-actions' }, actions)
        ])
      ]));
    }
    function buildPhoto() {
            bet = legalStake(bet);
      var st = S.get();
      var locked = S.progress().level < 4;
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Back to the floor'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Photo finish' }),
          el('p', { class: 'stat-line', text: 'Pocket $' + st.gold.toLocaleString() }),
          el('p', { class: 'play-note', text: 'Your silks are gold. Hold the whip, then snap when you lead at the line.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: lastNote }),
          el('div', { class: 'detail-actions' }, stakeRow(bet, function (n) { bet = n; build(); }, false).concat([
            el('button', {
              class: 'btn primary',
              text: locked ? 'Level 4' : 'Drop the flag',
              disabled: (locked || st.gold < bet) ? 'disabled' : null,
              onclick: function () {
                                if (locked) return;
                if (S.get().gold < bet) { toast('You are short.', 'bad'); return; }
                playMini(shop, build, 'photo', {
                  title: 'Photo finish',
                  blurb: 'Your silks are gold. Whip the horse, then snap the line.',
                  intro: 'Hold the whip to push your horse. Snap when you lead. A clear lead pays the jackpot.',
                  leave: 'Back to the rail',
                  finish: function (res, back) {
                    var r = S.gambleSlots(bet, res.matches || 1);
                    lastNote = r.msg;
                    toast(r.msg, r.ok && r.win > bet ? 'good' : (r.ok && r.win > 0 ? '' : 'bad'));
                    back();
                  }
                });
              }
            })
          ]))
        ])
      ]));
    }
    function buildCage() {
            var st = S.get();
      var owned = !!(st.businesses && st.businesses.casino);
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Back to the floor'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'Cash cage' }),
          el('p', { class: 'stat-line', text: 'Pocket $' + st.gold.toLocaleString() }),
          el('p', { class: 'stat-line', text: owned ? 'You own the floor. Payouts take an extra tenth.' : 'Buy The Royale from the safehouse computer and the floor pays you a tenth more.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: 'The cage posts the board. The tables take the bets.' }),
          el('p', { class: 'pay-line', text: 'Cherries: one pays 1x, two pay 2x, three pay 5x. Three of a kind: LM GR 5x, OR 10x, BL 15x, CP 25x, 7 50x, GM 100x.' }),
          el('p', { class: 'pay-line', text: 'Blackjack: dealer stands on 17. A natural pays 3 to 2. A push returns the stake.' }),
          el('p', { class: 'pay-line', text: 'Poker: jacks or better returns the stake. Two pair 2x, trips 3x, straight 4x, flush 6x, full house 9x, quads 25x, straight flush 50x, royal 250x.' }),
          el('p', { class: 'pay-line', text: 'Wheel: red or black pays even money. A straight number pays 35 to 1. Zero takes the outside bets.' }),
          el('p', { class: 'stat-line', text: 'Each spin or hand burns an hour. A fat line ticks the heat.' })
        ])
      ]));
    }
    function pickWheel(kind, n) {
      if (timer) return;
      wheelKind = kind;
      if (typeof n === 'number') wheelPick = n;
      build();
    }
    function drawWheelFace(canvas, ang) {
      var order = (G.World && G.World.WHEEL_ORDER) || [0];
      var reds = (G.World && G.World.WHEEL_RED) || {};
      var g = canvas.getContext('2d');
      var cx = 140;
      var cy = 140;
      var rad = 118;
      var slice = (Math.PI * 2) / order.length;
      var i;
      g.clearRect(0, 0, 280, 280);
      g.fillStyle = '#14080c';
      g.fillRect(0, 0, 280, 280);
      for (i = 0; i < order.length; i++) {
        var num = order[i];
        var a0 = ang + i * slice;
        g.beginPath();
        g.moveTo(cx, cy);
        g.arc(cx, cy, rad, a0, a0 + slice);
        g.closePath();
        g.fillStyle = num === 0 ? '#0e6b3c' : (reds[num] ? '#9a1820' : '#1a1a1e');
        g.fill();
        g.save();
        g.translate(cx, cy);
        g.rotate(a0 + slice / 2);
        g.fillStyle = '#f4efe4';
        g.font = 'bold 10px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(num), rad - 18, 0);
        g.restore();
      }
      g.fillStyle = '#e8c040';
      g.beginPath();
      g.arc(cx, cy, 16, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffcc00';
      g.beginPath();
      g.moveTo(cx - 7, 14);
      g.lineTo(cx + 7, 14);
      g.lineTo(cx, 30);
      g.fill();
    }
    function wheelBoard() {
      var reds = (G.World && G.World.WHEEL_RED) || {};
      var board = el('div', { class: 'wheel-board' });
      board.appendChild(el('button', {
        type: 'button',
        class: 'zero' + (wheelKind === 'straight' && wheelPick === 0 ? ' on' : ''),
        text: '0',
        onclick: function () { pickWheel('straight', 0); }
      }));
      var n;
      for (n = 1; n <= 36; n++) {
        (function (num) {
          var red = !!reds[num];
          board.appendChild(el('button', {
            type: 'button',
            class: (red ? 'red' : 'black') + (wheelKind === 'straight' && wheelPick === num ? ' on' : ''),
            text: String(num),
            onclick: function () { pickWheel('straight', num); }
          }));
        })(n);
      }
      return board;
    }
    function buildWheel() {
            bet = legalStake(bet);
      var st = S.get();
      var locked = S.progress().level < 4;
      var order = (G.World && G.World.WHEEL_ORDER) || [0];
      var canvas = el('canvas', { class: 'wheel-stage', width: '280', height: '280' });
      drawWheelFace(canvas, -Math.PI / 2);
      function spinWheel() {
                if (timer || locked) return;
        if (S.get().gold < bet) { toast('You are short.', 'bad'); return; }
        var r = S.settleRoulette(bet, wheelKind, wheelPick);
        if (!r.ok) { toast(r.msg, 'bad'); return; }
        var idx = 0;
        var i;
        for (i = 0; i < order.length; i++) if (order[i] === r.pocket) idx = i;
        var slice = (Math.PI * 2) / order.length;
        var target = -Math.PI / 2 - idx * slice - slice / 2 - Math.PI * 2 * 4;
        var start = Date.now();
        timer = setInterval(function () {
          var u = Math.min(1, (Date.now() - start) / 2800);
          var ease = 1 - Math.pow(1 - u, 3);
          drawWheelFace(canvas, -Math.PI / 2 + (target + Math.PI / 2) * ease);
          if (u >= 1) {
            lastWheelNote = r.msg;
            toast(r.msg, r.win > bet ? 'good' : (r.win > 0 ? '' : 'bad'));
            stop();
            build();
          }
        }, 30);
      }
      wheelRef = spinWheel;
      var spin = el('button', {
        class: 'btn primary',
        text: locked ? 'Level 4' : 'Spin',
        disabled: (locked || st.gold < bet) ? 'disabled' : null,
        onclick: spinWheel
      });
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Cash out'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'The wheel' }),
          el('p', { class: 'stat-line', text: 'Pocket $' + st.gold.toLocaleString() }),
          el('p', { class: 'play-note', text: wheelKind === 'straight' ? ('Straight up on ' + wheelPick + '. It pays 35 to 1.') : (wheelKind.charAt(0).toUpperCase() + wheelKind.slice(1) + ' pays even money.') })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: lastWheelNote }),
          canvas,
          el('div', { class: 'wheel-outs' }, [
            el('button', { class: 'btn small' + (wheelKind === 'red' ? ' primary' : ''), text: 'Red', onclick: function () { pickWheel('red'); } }),
            el('button', { class: 'btn small' + (wheelKind === 'black' ? ' primary' : ''), text: 'Black', onclick: function () { pickWheel('black'); } })
          ]),
          wheelBoard(),
          el('div', { class: 'detail-actions' }, stakeRow(bet, function (n) { if (timer) return; bet = n; build(); }, !!timer).concat([
            spin,
            el('button', { class: 'btn small', text: 'Reels', onclick: function () { if (timer) return; mode = 'reels'; build(); } }),
            el('button', { class: 'btn small', text: 'Blackjack', onclick: function () { if (timer) return; mode = 'cards'; build(); } })
          ]))
        ])
      ]));
    }
    function build() {
      stop();
      if (mode === 'cards') { buildCards(); return; }
      if (mode === 'poker') { buildPoker(); return; }
      if (mode === 'wheel') { buildWheel(); return; }
      if (mode === 'photo') { buildPhoto(); return; }
      if (mode === 'cage') { buildCage(); return; }
            bet = legalStake(bet);
      var st = S.get();
      var locked = S.progress().level < 4;
      var owned = !!(st.businesses && st.businesses.casino);
      var reelEls = [0, 1, 2].map(function () {
        return el('canvas', { class: 'reel-art', width: '96', height: '112' });
      });
      reelEls.forEach(function (node, i) { paintSlot(node, slotName(lastRoll[i])); });
      var note = el('p', { class: 'play-note', text: lastNote });
      function pull() {
                if (timer || locked) return;
        if (S.get().gold < bet) { toast('You are short.', 'bad'); return; }
        var names = G.World.SLOTS.map(function (s) { return s.name; });
        var r = S.spinSlots(bet);
        if (!r.ok) { toast(r.msg, 'bad'); return; }
        var rolled = r.reels;
        var faces = rolled.map(slotName);
        var stopped = [false, false, false];
        var force = [false, false, false];
        var stopsAt = [720, 1320, 1960];
        var t0 = Date.now();
        reelEls.forEach(function (node, i) {
          node.onclick = function () { force[i] = true; };
        });
        timer = setInterval(function () {
          var now = Date.now() - t0;
          var i;
          for (i = 0; i < 3; i++) {
            if (stopped[i]) continue;
            if (force[i] || now >= stopsAt[i]) {
              stopped[i] = true;
              paintSlot(reelEls[i], faces[i]);
            } else {
              paintSlot(reelEls[i], names[Math.floor(Math.random() * names.length)]);
            }
          }
          if (stopped[0] && stopped[1] && stopped[2]) {
            lastRoll = rolled.slice();
            lastNote = r.msg;
            reelHot = r.win > bet;
            toast(r.msg, r.win > bet ? 'good' : (r.win > 0 ? '' : 'bad'));
            stop();
            build();
          }
        }, 70);
      }
      pullRef = pull;
      var spin = el('button', {
        class: 'btn primary',
        text: locked ? 'Level 4' : 'Spin',
        disabled: (locked || st.gold < bet) ? 'disabled' : null,
        onclick: pull
      });
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Cash out'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'The floor' }),
          el('p', { class: 'stat-line', text: 'Pocket $' + st.gold.toLocaleString() }),
          el('p', { class: 'stat-line', text: owned ? 'You own the floor. Payouts take an extra tenth.' : 'Buy The Royale from the safehouse and the floor pays you a tenth more.' })
        ]),
        el('div', { class: 'right' }, [
          note,
          el('div', { class: 'slot-machine' + (reelHot ? ' hot' : '') }, [
            el('div', { class: 'slot-marquee', text: 'ROYALE' }),
            el('div', { class: 'reels' }, reelEls)
          ]),
          el('div', { class: 'detail-actions' }, stakeRow(bet, function (n) { if (timer) return; bet = n; build(); }, false).concat([
            spin,
            el('button', { class: 'btn small', text: 'Blackjack', onclick: function () { if (timer) return; mode = 'cards'; build(); } }),
            el('button', { class: 'btn small', text: 'Video poker', onclick: function () { if (timer) return; mode = 'poker'; build(); } }),
            el('button', { class: 'btn small', text: 'Wheel', onclick: function () { if (timer) return; mode = 'wheel'; build(); } }),
            el('button', {
              class: 'btn small',
              text: 'Photo finish',
              onclick: function () {
                                if (timer || locked) return;
                if (S.get().gold < bet) { toast('You are short.', 'bad'); return; }
                playMini(shop, build, 'photo', {
                  title: 'Photo finish',
                  blurb: 'Your silks are gold. Whip the horse, then snap the line.',
                  intro: 'Hold the whip to push your horse. Snap when you lead. A clear lead pays the jackpot.',
                  leave: 'Back to the floor',
                  finish: function (res, back) {
                    var paid = S.gambleSlots(bet, res.matches || 1);
                    lastNote = paid.msg;
                    toast(paid.msg, paid.ok && paid.win > bet ? 'good' : (paid.ok && paid.win > 0 ? '' : 'bad'));
                    back();
                  }
                });
              }
            })
          ])),
          el('p', { class: 'pay-line', text: 'Click a reel to stop it. Cherries: one 1x, two 2x, three 5x. Three of a kind: LM GR 5x, OR 10x, BL 15x, CP 25x, 7 50x, GM 100x.' }),
          el('p', { class: 'stat-line', text: 'Space spins. Each spin burns an hour. A fat line ticks the heat.' })
        ])
      ]));
    }
    function casinoTyping(e) {
      var tag = e.target && e.target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA';
    }
    function onCasinoKey(e) {
      if (casinoTyping(e)) return;
      if (mode === 'poker' && poker && poker.phase === 'hold') {
        var n = parseInt(e.key, 10);
        if (n >= 1 && n <= 5) {
          e.preventDefault();
          poker.held[n - 1] = !poker.held[n - 1];
          build();
        }
        return;
      }
      if (mode === 'cards' && hand && hand.phase === 'you' && !hand.lock) {
        var k = (e.key || '').toLowerCase();
        if (k === 'h') { e.preventDefault(); doHit(); }
        else if (k === 's') { e.preventDefault(); doStand(); }
        else if (k === 'd') { e.preventDefault(); doDouble(); }
        else if (k === 'p') { e.preventDefault(); doSplit(); }
        return;
      }
      if (!timer && (e.key === ' ' || e.key === 'Enter')) {
        if (mode === 'reels') { e.preventDefault(); pullRef(); }
        else if (mode === 'wheel') { e.preventDefault(); wheelRef(); }
      }
    }
    open('casino', build, function () {
      haltMotion();
      window.removeEventListener('keydown', onCasinoKey, true);
    });
    window.addEventListener('keydown', onCasinoKey, true);
  }

  function openCityhall(shop) {
    function build() {
      var turf = null;
      S.territoryView().forEach(function (t) { if (t.key === 'cityhall') turf = t; });
      var cost = S.donateCost();
      var tuesday = S.hud().weekday.name.indexOf('Tuesday') === 0;
      var fileWait = S.cooldownLeft('file');
      var takeLabel = 'Take the steps';
      var takeOff = false;
      if (!turf) takeOff = true;
      else if (turf.owned) { takeLabel = 'The steps are yours'; takeOff = true; }
      else if (turf.locked) { takeLabel = 'Level ' + turf.levelReq; takeOff = true; }
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Leave'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'The Machine' }),
          el('p', { class: 'stat-line', text: 'Heat ' + S.hud().heat.toFixed(1) }),
          el('p', { class: 'stat-line', text: tuesday ? 'Tuesday. The clerk takes half.' : 'A donation buys quieter streets.' })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: 'Suburbs, the Financial District, these steps, and the airport are on V\'s board. This door is the steps.' }),
          el('div', { class: 'detail-actions' }, [
            el('button', {
              class: 'btn primary',
              text: takeLabel,
              disabled: takeOff ? 'disabled' : null,
              onclick: function () {
                if (!turf || turf.owned || turf.locked) return;
                close();
                openCombat(turf.guards, {
                  label: turf.name,
                  onWin: function () {
                    var r = S.claimTerritory('cityhall');
                    toast(r.msg, 'good');
                  }
                });
              }
            }),
            el('button', {
              class: 'btn',
              text: cost ? ('Donate $' + cost) : 'Nothing to wash',
              disabled: cost ? null : 'disabled',
              onclick: function () {
                var r = S.donate();
                toast(r.msg, r.ok ? 'good' : 'bad');
                build();
              }
            }),
            el('button', {
              class: 'btn',
              text: fileWait ? 'Clerk is out' : 'File a stack',
              disabled: fileWait ? 'disabled' : null,
              onclick: function () {
                if (S.cooldownLeft('file') > 0) return;
                playMini(shop, build, 'file', {
                  title: 'Quiet filing',
                  blurb: 'Ward, Streets, or Vice. Voss pays the right drawer.',
                  intro: 'Read the stamp. File it before the clerk looks up.',
                  finish: function (res, back) {
                    var gold = 14 + res.perfect * 14;
                    var r = S.finishJob('file', gold, 0, { tier: res.perfect || 0 });
                    toast(r.ok ? ('Filed. +$' + gold + '.' + xpBit(r)) : r.msg, r.ok ? 'good' : '');
                    back();
                  }
                });
              }
            })
          ])
        ])
      ]));
    }
    open('cityhall', build);
  }

  function streetPack(key) {
    var src = G.World.ENEMIES[key] || G.World.ENEMIES.mugger;
    var stars = Math.min(5, Math.ceil((S.get().heat || 0)));
    if (src.cop) {
      var cops = [key];
      if (stars >= 2) cops.push('beatcop');
      if (stars >= 4) cops.push(stars >= 5 ? 'swat' : 'sergeant');
      return cops;
    }
    var lv = S.progress().level;
    var pack = [key];
    if (lv >= 4 && Math.random() < 0.55) pack.push(lv >= 12 ? 'thug' : 'mugger');
    if (lv >= 9 && Math.random() < 0.3) pack.push(lv >= 16 ? 'enforcer' : 'gangbanger');
    return pack;
  }

  function openEncounter(key, who) {
    who = who || 0;
    pendingOwner = who;
    var e = G.World.ENEMIES[key] || G.World.ENEMIES.mugger;
    var pack = streetPack(key);
    var company = pack.length > 1;
    function beginFight() {
      var help = !!(current && current.assist);
      var owner = who;
      close(who);
      openCombat(pack, { label: company ? 'Street crew' : 'Street beef', assist: help, owner: owner });
    }
    function build() {
      panel.innerHTML = '';
      panel.appendChild(el('div', { class: 'panel-head', style: '--shop:#ff2a2a' }, [
        el('div', {}, [el('h2', { text: 'Trouble' }), el('p', { class: 'greet', text: company ? (e.name + ' did not come alone.') : (e.name + ' steps out of the rain.') })])
      ]));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('p', { class: 'stat-line', text: 'HP ' + e.hp + '  ·  ' + e.dmg[0] + '-' + e.dmg[1] + ' dmg' + (company ? ('  ·  ' + pack.length + ' of them') : '') })
        ]),
        el('div', { class: 'right' }, [
          el('div', { class: 'detail-actions' }, [
            el('button', {
              class: 'btn primary', text: 'Fight',
              onclick: beginFight
            }),
            el('button', {
              class: 'btn', text: e.cop ? 'Try to slip them' : 'Walk',
              onclick: function () {
                var stars = Math.min(5, Math.ceil((S.get().heat || 0)));
                var slip = 0.7;
                if (e.cop) {
                  slip = Math.max(0.06, 0.42 - (stars - 1) * 0.09);
                  if (G.State.has('escapeartist')) slip += 0.1;
                  if (G.State.has('ghostprotocol')) slip += 0.08;
                  if (slip > 0.55) slip = 0.55;
                }
                if (Math.random() < slip) {
                  if (e.cop && stars >= 3) S.addHeat(0.15);
                  toast(e.cop ? 'You lose them for a block.' : 'You keep walking.', '');
                  close();
                } else {
                  toast(e.cop ? 'They have the block sealed.' : 'They will not let it go.', 'bad');
                  beginFight();
                }
              }
            })
          ])
        ])
      ]));
    }
    open('encounter', build, null, who);
  }


  function toggleCoop() {
    openMenu();
  }


  function openCombat(keys, opts) {
    opts = opts || {};
    var owner = typeof opts.owner === 'number' ? opts.owner : pendingOwner;
    var coop = false;
    var partner = null;
    var ally = null;
    var mate = S.escortUnit && S.escortUnit();
    if (mate) {
      var prep = (S.pullCompanionFight && S.pullCompanionFight(mate.id)) || { extra: false, buffs: [] };
      ally = {
        id: mate.id,
        name: mate.name,
        hp: mate.hp,
        maxHp: mate.maxHp,
        armor: mate.armor || 0,
        armorMax: mate.armorMax || 0,
        look: mate.look,
        equipped: mate.equipped,
        weapon: mate.weapon,
        passive: mate.passive,
        extra: !!prep.extra,
        buffs: prep.buffs || [],
        aim: 0,
        guard: false,
        swung: false
      };
    }
    G.Combat.begin({
      enemies: keys,
      label: opts.label,
      onWin: opts.onWin,
      onLose: opts.onLose,
      heat: opts.heat || 0,
      purse: opts.purse || 1,
      flatGold: typeof opts.flatGold === 'number' ? opts.flatGold : 0,
      fistsOnly: !!opts.fistsOnly,
      noHeat: !!opts.noHeat,
      partner: partner,
      ally: ally,
      leadFocus: owner,
      seat: owner
    });
    var fight0 = G.Combat.current(owner);
    var stage = el('canvas', { class: 'combat-stage', width: '880', height: '320' });
    var logBox = el('div', { class: 'combat-log' });
    var targets = el('div', { class: 'combat-targets' });
    var note = el('p', { class: 'play-note', text: '' });
    var strikeBtn = el('button', { class: 'btn primary', text: 'Strike', onclick: function () { hit('strike', owner); } });
    var guardBtn = el('button', { class: 'btn', text: 'Guard', onclick: function () { hit('guard', owner); } });
    var useBtn = el('button', { class: 'btn', text: 'Use', onclick: function () { if (itemPick.value) hit(itemPick.value, owner); } });
    var itemPick = makeItemPick(function (act) { useBtn.textContent = useLabel(act); });
    var fleeBtn = el('button', { class: 'btn ghost', text: 'Run', onclick: function () { hit('flee', owner); } });
    var leaveBtn = el('button', { class: 'btn ghost', text: 'Leave', onclick: function () { finish(); } });
    leaveBtn.hidden = true;
    var palNote = null;
    var palTargets = null;
    var palLog = null;
    var palStrike = null;
    var palGuard = null;
    var palPick = null;
    var palUse = null;
    var palFlee = null;
    var palLeave = null;

    function hit(kind, seat) {
      if (G.Combat.animating(owner)) return;
      var cur = G.Combat.current(owner);
      if (!cur || cur.over) return;
      if (coop && typeof seat === 'number') {
        var actor = actorIndex(cur);
        if ((actor ? 1 : 0) !== (seat ? 1 : 0)) return;
      }
      G.Combat.act(kind, owner);
    }

    function actorIndex(fight) {
      if (!fight) return owner || 0;
      if (G.Combat.actorSeat) return G.Combat.actorSeat(fight);
      if (fight.player && fight.player.hp <= 0 && fight.partner && fight.partner.hp > 0) return fight.partner.focus || 1;
      if (fight.phase === 'p2' && fight.partner && fight.partner.hp > 0) return fight.partner.focus || 1;
      return fight.leadFocus || 0;
    }

    function aimAt(i, seat) {
      var cur = G.Combat.current(owner);
      if (!cur || cur.over || G.Combat.animating(owner)) return;
      G.Combat.focus(i, owner, cur.partner ? seat : undefined);
    }

    function pockets(seat) {
      return { body: (S.peek && S.peek(seat)) || S.get() || {} };
    }

    function paintSide(btns, pack, myTurn, fight, tgt) {
      btns.strike.textContent = tgt && !fight.over ? ('Strike ' + tgt.name) : 'Strike';
      if (btns.pick) {
        var key = pocketKey(pack.body, !!fight.fistsOnly, fight.ally);
        var over = !!fight.over;
        if (btns.pick._pocketKey !== key) {
          btns.pick._pocketKey = key;
          paintItemPick(btns.pick, pocketRows(pack.body, !!fight.fistsOnly, fight.ally), over);
        } else if (btns.pick._face) {
          if (over) btns.pick._face.setAttribute('disabled', 'disabled');
          else btns.pick._face.removeAttribute('disabled');
        }
      }
      var chosen = btns.pick && btns.pick.value;
      if (btns.use) btns.use.textContent = useLabel(chosen);
      btns.flee.textContent = 'Run ' + Math.round(G.Combat.fleeChance(pack.body) * 100) + '%';
      var lock = fight.over || G.Combat.animating(owner) || !myTurn;
      [btns.strike, btns.guard, btns.flee].forEach(function (b) {
        if (lock) b.setAttribute('disabled', 'disabled');
        else b.removeAttribute('disabled');
      });
      if (btns.use) {
        if (lock || !chosen) btns.use.setAttribute('disabled', 'disabled');
        else btns.use.removeAttribute('disabled');
      }
      if (btns.leave) btns.leave.hidden = !fight.over;
      return lock;
    }

    function sync(fight) {
      if (!fight) return;
      var logLines = fight.log.slice(-8);
      var logSig = '';
      logLines.forEach(function (line) { logSig += line.kind + '\n' + line.text + '\n'; });
      if (logBox._sig !== logSig) {
        logBox._sig = logSig;
        logBox.textContent = '';
        logLines.forEach(function (line) {
          logBox.appendChild(el('p', { class: line.kind, text: line.text }));
        });
        logBox.scrollTop = logBox.scrollHeight;
      }
      if (palLog) palLog.innerHTML = logBox.innerHTML;
      var ended = fight.result === 'win' ? 'They drop. The alley keeps the mess.'
        : fight.result === 'flee' ? 'You got out.'
        : fight.result === 'lose' ? 'You dropped.'
        : '';
      var leadSeat = owner ? 1 : 0;
      var leadBody = (S.peek && S.peek(leadSeat)) || S.get();
      var at = (leadBody && leadBody.attributes) || {};
      var armed = leadBody && leadBody.flags && leadBody.flags.nextExtra ? '  ·  double strike' : '';
      var leadMark = markedFoe(fight, leadSeat);
      var tgt = leadMark ? leadMark.foe : null;
      var turnSeat = actorIndex(fight);
      var self = (fight.partner && (fight.partner.focus || 1) === turnSeat) ? fight.partner : fight.player;
      var leadBit = (fight.player.name || 'You') + ' ' + fight.player.hp + '/' + fight.player.maxHp + plateBit(fight.player);
      var palBit = fight.partner ? ('  ·  ' + fight.partner.name + ' ' + fight.partner.hp + '/' + fight.partner.maxHp + plateBit(fight.partner)) : '';
      var allyBit = fight.ally ? ('  ·  ' + fight.ally.name + ' ' + fight.ally.hp + '/' + fight.ally.maxHp + plateBit(fight.ally)) : '';
      var turnBit = fight.partner ? (((self === fight.partner ? fight.partner.name : fight.player.name) || 'You') + ' swings. ') : '';
      note.textContent = ended || (
        turnBit + leadBit + palBit + allyBit +
        '  ·  STR ' + (at.str || 5) + ' AGI ' + (at.agi || 5) + ' TOU ' + (at.tou || 5) +
        (tgt ? ('  ·  you aim ' + tgt.name) : '') + armed + buffLine(fight.player)
      );
      var palSeat = fight.partner ? (fight.partner.focus ? 1 : 0) : -1;
      var palMark = palSeat >= 0 ? markedFoe(fight, palSeat) : null;
      var palTgt = palMark ? palMark.foe : null;
      if (palNote && fight.partner) {
        var palTurnNow = turnSeat === palSeat;
        palNote.textContent = ended || (
          (palTurnNow ? 'Your swing. ' : 'Their swing. ') +
          (fight.partner.name || 'You') + ' ' + fight.partner.hp + '/' + fight.partner.maxHp + plateBit(fight.partner) +
          (palTgt ? ('  ·  you aim ' + palTgt.name) : '') + buffLine(fight.partner)
        );
      }
      var busy = fight.over || G.Combat.animating(owner);
      paintMarks(targets, fight, busy, leadMark, function (i) { aimAt(i, leadSeat); });
      if (palTargets) paintMarks(palTargets, fight, busy, palMark, function (i) { aimAt(i, palSeat); });
      var leadPack = pockets(leadSeat);
      var leadTurn = !coop || turnSeat === leadSeat;
      paintSide({
        strike: strikeBtn, guard: guardBtn, pick: itemPick, use: useBtn, flee: fleeBtn, leave: leaveBtn
      }, leadPack, leadTurn, fight, tgt);
      if (palStrike && fight.partner) {
        var palPack = pockets(palSeat);
        var palTurn = turnSeat === palSeat;
        paintSide({
          strike: palStrike, guard: palGuard, pick: palPick, use: palUse, flee: palFlee, leave: palLeave
        }, palPack, palTurn, fight, palTgt);
      }
    }

    function onCombatKey(e) {
      var tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (!coop && e.key >= '1' && e.key <= '9') {
        G.Combat.focus(parseInt(e.key, 10) - 1, owner);
        e.preventDefault();
        return;
      }
      var f = G.Combat.current(owner);
      if (!f || f.over) return;
      var pal = f.phase === 'p2' && f.partner && f.partner.hp > 0;
      var k = e.key;
      var used = false;
      if (!pal) {
        if (k === 'z' || k === 'Z' || k === 'f' || k === 'F') { hit('strike'); used = true; }
        else if (k === 'x' || k === 'X') { hit('guard'); used = true; }
        else if (k === 'c' || k === 'C') { hit(listAct(itemPick, 'item')); used = true; }
        else if (k === 'v' || k === 'V') { hit(listKind(itemPick, 'throw:', 'throw')); used = true; }
        else if (k === 'b' || k === 'B') { hit('flee'); used = true; }
        else if (k === 'g' || k === 'G') { hit(listKind(itemPick, 'dose:', firstDose(owner))); used = true; }
      } else if (k === 'n' || k === 'N') { hit('strike'); used = true; }
      else if (k === 'm' || k === 'M') { hit('guard'); used = true; }
      else if (k === ',') { hit(listAct(palPick || itemPick, 'item')); used = true; }
      else if (k === '.') { hit(listKind(palPick || itemPick, 'throw:', 'throw')); used = true; }
      else if (k === '/') { hit('flee'); used = true; }
      else if (k === 'k' || k === 'K') { hit(listKind(palPick || itemPick, 'dose:', firstDose(f.partner ? (f.partner.focus || 1) : owner))); used = true; }
      if (used) e.preventDefault();
    }

    var endedFight = false;
    function finish() {
      if (endedFight) return;
      endedFight = true;
      var settled = G.Combat.settle(owner);
      if (settled && settled.result === 'win') toast('Take $' + settled.loot + ', +' + settled.xp + ' xp.', 'good');
      if (settled && settled.result === 'lose') {
        var wake = (S.get() && S.get().ticker) || 'You wake at St. Mary\'s.';
        toast(wake, 'bad');
      }
      close();
    }

    open('combat', function () {
        panel.innerHTML = '';
        panel.appendChild(el('div', { class: 'panel-head', style: '--shop:#8b0000' }, [
          el('div', {}, [
            el('h2', { text: fight0 ? fight0.label : 'Street fight' }),
            el('p', { class: 'greet', text: 'The list is every item on you. Use it on your swing. Lines that start with On patch the companion. Drawing a weapon leaves the swing. Mark who you hit.' })
          ]),
          leaveBtn
        ]));
        panel.appendChild(el('div', { class: 'panel-body combat-body' }, [
          el('div', { class: 'combat-col' }, [
            stage,
            targets,
            note,
            el('div', { class: 'combat-actions' }, [strikeBtn, guardBtn, useBtn, itemPick, fleeBtn]),
            logBox
          ])
        ]));
        stage.addEventListener('click', function (ev) {
          var rect = stage.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var x = (ev.clientX - rect.left) * (stage.width / rect.width);
          var y = (ev.clientY - rect.top) * (stage.height / rect.height);
          G.Combat.pickPoint(x, y, owner);
        });
        window.addEventListener('keydown', onCombatKey, true);
        G.Combat.bindView(stage, { onIdle: function () { sync(G.Combat.current(owner)); } }, owner);
      }, function () {
        window.removeEventListener('keydown', onCombatKey, true);
        G.Combat.unbindView(owner);
        if (G.Combat.current(owner) && G.Combat.current(owner).over) G.Combat.settle(owner);
      });
    G.Combat.onChange(sync, owner);
    sync(G.Combat.current(owner));
  }

  function speakName(who) {
    if (!who || who === 'you') {
      var look = S.get().look;
      return (look && look.name) || 'You';
    }
    return who;
  }

  function fillYou(text) {
    var name = speakName('you');
    return String(text || '').split('{you}').join(name);
  }

  function runStoryMission(id, owner, assist) {
    var m = null;
    G.World.STORY.forEach(function (s) { if (s.id === id) m = s; });
    if (!m) return;
    var cur = S.currentStory && S.currentStory();
    if (!cur || cur.id !== m.id) { toast('That job is not the one in front of you.'); return; }
    var why = (S.storyLock && S.storyLock(m)) || '';
    if (!why && S.progress().level < m.levelReq) why = 'You need level ' + m.levelReq;
    if (why) { toast(why.replace(/\.$/, '') + '.'); return; }
    if (current) close(owner);
    openCombat(m.squad, {
      label: m.name,
      owner: owner,
      assist: !!assist,
      onWin: function () {
        if (S.withPlayer) S.withPlayer(owner, function () { S.completeStory(m.id); });
        else S.completeStory(m.id);
        toast(m.outro, 'good');
      }
    });
  }

  function runRecruit(id, owner) {
    var d = G.World.CREW[id];
    if (!d) return;
    if (S.progress().level < d.levelReq) { toast(d.name + ' needs you at level ' + d.levelReq + '.'); return; }
    var already = false;
    if (S.crewView) S.crewView().forEach(function (c) { if (c.id === id && c.hired) already = true; });
    if (already) { toast(d.name + ' is already with you.'); return; }
    if (current) close(owner);
    openCombat(d.rescue, {
      label: 'Rescuing ' + d.name,
      owner: owner,
      onWin: function () {
        var r = S.withPlayer ? S.withPlayer(owner, function () { return S.recruitCrew(id); }) : S.recruitCrew(id);
        toast(r.msg, 'good');
      }
    });
  }

  function openDialogue(npc, owner, forceId) {
    if (!npc) return;
    owner = owner ? 1 : 0;
    pendingOwner = owner;
    var npcId = npc.id || String(npc.name || '').toLowerCase();
    var pinned = forceId || null;
    var shown = null;
    var step = 0;
    if (S.setTicker) S.setTicker((npc.name || 'Someone') + ' wants a word.');

    function build() {
      var d = S.dialogueView(npcId, pinned, npc.line || '', npc.name || 'Talk');
      if (!d || !d.lines || !d.lines.length) {
        toast((npc.name || 'They') + ' have nothing to say.');
        close(owner);
        return;
      }
      if (!pinned && d.sceneId) pinned = d.sceneId;
      if (shown && shown.once && d.sceneId !== shown.sceneId && S.noteDialogue) S.noteDialogue(npcId, shown.sceneId, true);
      shown = d;
      if (S.noteDialogue) S.noteDialogue(npcId, d.sceneId, false);
      if (step > d.lines.length - 1) step = d.lines.length - 1;
      if (step < 0) step = 0;
      var shownLines = d.lines.slice(0, step + 1);
      var last = step >= d.lines.length - 1;
      var kids = shownLines.map(function (ln, i) {
        return el('p', { class: 'dialogue-line' + (i === shownLines.length - 1 ? ' now' : '') }, [
          el('span', { class: 'dialogue-who', text: speakName(ln.who) }),
          el('span', { class: 'dialogue-text', text: fillYou(ln.text) })
        ]);
      });
      var actions = [];
      if (!last) {
        actions.push(el('button', {
          class: 'btn primary',
          text: 'Continue',
          onclick: function () { step += 1; build(); }
        }));
      } else {
        (d.choices || []).forEach(function (ch) {
          actions.push(el('button', {
            class: 'btn' + ((!ch.disabled && (ch.mission || ch.recruit)) ? ' primary' : ''),
            text: ch.label,
            disabled: ch.disabled ? 'disabled' : null,
            onclick: function () { pickChoice(ch); }
          }));
        });
      }
      panel.innerHTML = '';
      panel.appendChild(el('div', { class: 'panel-head', style: '--shop:#5a1020' }, [
        el('div', {}, [
          el('h2', { text: d.title || npc.name || 'Talk' }),
          el('p', { class: 'greet', text: d.where || 'On the block' })
        ]),
        el('button', { class: 'btn ghost', text: 'Leave', onclick: function () { close(owner); } })
      ]));
      var speaker = shownLines[shownLines.length - 1].who;
      var sk = speakerKit(speaker);
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          sk ? portraitCanvas(sk.look, sk.equipped, sk.weapon) : null,
          el('div', { class: 'detail-name', text: speakName(speaker) }),
          el('p', { class: 'play-note', text: last ? 'Your move.' : 'They are still talking.' })
        ]),
        el('div', { class: 'right dialogue' }, kids.concat([
          el('div', { class: 'dialogue-actions' }, actions)
        ]))
      ]));
      if (current) current.menuAt = 0;
      var right = panel.querySelector('.right');
      if (right) right.scrollTop = right.scrollHeight;
    }

    function pickChoice(ch) {
      if (!ch || ch.disabled) return;
      if (ch.cash) {
        var paid = ch.flag ? S.setStoryFlag(ch.flag) : false;
        if (paid && S.addGold) S.addGold(ch.cash);
      } else if (ch.flag) S.setStoryFlag(ch.flag);
      if (ch.mission) {
        runStoryMission(ch.mission, owner, !!ch.assist);
        return;
      }
      if (ch.recruit) {
        runRecruit(ch.recruit, owner);
        return;
      }
      if (ch.go) {
        if (S.armShit) S.armShit(npcId, ch.go);
        if (ch.go === 'mission:current') {
          var cur = S.currentStory && S.currentStory();
          pinned = cur ? ('mission:' + cur.id) : null;
        } else pinned = ch.go;
        step = 0;
        build();
        return;
      }
      close(owner);
    }

    open('talk', build, function () {
      if (shown && shown.once && S.noteDialogue) S.noteDialogue(npcId, shown.sceneId, true);
    }, owner);
  }

  function openFollowing() {
    if (current) return;
    var body = S.get();
    var mate = S.escortUnit && S.escortUnit(body);
    if (!mate) {
      toast('Nobody is walking with you.', '');
      return;
    }
    pendingOwner = 0;
    openCompanion(mate.id, 0);
  }

  function talkNpc(npc, owner) {
    if (!npc) return;
    if (typeof owner !== 'number') owner = (S.focus && S.focus()) || 0;
    var npcId = npc.id || String(npc.name || '').toLowerCase();
    if (G.World.CREW[npcId] && S.companionSheet && S.companionSheet(npcId)) {
      openCompanion(npcId, owner);
      return;
    }
    openDialogue(npc, owner, null);
  }

  function companionBack(id, owner) {
    return function () { openCompanion(id, owner); };
  }

  function openCompanion(id, owner) {
    owner = owner ? 1 : 0;
    function build() {
      var c = S.companionSheet(id);
      if (!c) {
        toast('They are not with you.');
        close(owner);
        return;
      }
      var prev = previewCanvas();
      paintAvatar(prev, c.look, c.equipped, (c.weapons && c.weapons.equipped) || '');
      var postLine = c.post === 'score'
        ? 'Watching the next score.'
        : (c.post ? ('Runs ' + ((G.World.BUSINESSES[c.post] && G.World.BUSINESSES[c.post].name) || c.post) + '. Skims ' + (c.skimPct || 0) + '% · $' + (c.skimHour || 0) + ' an hour into your pockets.') : 'On call.');
      var actions = [
        el('button', {
          class: 'btn',
          text: 'Talk',
          onclick: function () { openDialogue({ id: c.id, name: c.name, line: c.note }, owner); }
        }),
        el('button', {
          class: 'btn',
          text: 'Wardrobe',
          onclick: function () { openCompanionCloset(id, owner); }
        }),
        el('button', {
          class: 'btn',
          text: 'Equip',
          onclick: function () { openCompanionGear(id, owner); }
        }),
        el('button', {
          class: 'btn',
          text: 'Patch',
          onclick: function () { openCompanionMeds(id, owner); }
        }),
        el('button', {
          class: 'btn' + ((S.get().flags && S.get().flags.escort === id) ? ' primary' : ''),
          text: (S.get().flags && S.get().flags.escort === id) ? 'Walking with you' : 'Walk with me',
          onclick: function () {
            var on = S.get().flags && S.get().flags.escort === id;
            var r = S.setEscort(on ? '' : id);
            toast(r.msg, r.ok ? 'good' : 'bad');
            build();
          }
        }),
        el('button', {
          class: 'btn small' + (c.post === 'score' ? ' primary' : ''),
          text: c.post === 'score' ? 'On the score' : 'Watch the score',
          onclick: function () {
            var r = S.assignCrew(id, c.post === 'score' ? '' : 'score');
            toast(r.msg, r.ok ? 'good' : 'bad');
            build();
          }
        })
      ];
      var fronts = [];
      if (S.businessView) {
        S.businessView().forEach(function (b) { if (b.owned) fronts.push(b); });
      }
      fronts.forEach(function (f) {
        actions.push(el('button', {
          class: 'btn small' + (c.post === f.key ? ' primary' : ''),
          text: (c.post === f.key ? 'Runs ' : 'Run ') + f.name,
          onclick: function () {
            var r = S.assignCrew(id, c.post === f.key ? '' : f.key);
            toast(r.msg, r.ok ? 'good' : 'bad');
            build();
          }
        }));
      });
      actions.push(el('button', { class: 'btn ghost', text: 'Back', onclick: function () { close(owner); } }));
      panel.innerHTML = '';
      panel.appendChild(el('div', { class: 'panel-head', style: '--shop:#c94a6a' }, [
        el('div', {}, [
          el('h2', { text: c.name }),
          el('p', { class: 'greet', text: c.role + '. ' + c.note })
        ]),
        el('button', { class: 'btn ghost', text: 'Leave', onclick: function () { close(owner); } })
      ]));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          prev,
          el('p', { class: 'stat-line', text: postLine }),
          el('p', { class: 'stat-line', text: 'HP ' + c.hp + '/' + c.maxHp + (c.plate && c.plate.max ? ('  ·  ' + c.plate.name + ' ' + c.plate.points + '/' + c.plate.max) : '  ·  no vest') }),
          el('p', { class: 'stat-line', text: 'Ready: ' + c.weaponName })
        ]),
        el('div', { class: 'right' }, [
          el('p', { class: 'play-note', text: 'Talk, dress them, hand them a gun, or patch them from your pockets. Shops put their name at the top of the counter, next to yours. Pick it and the clothes, guns, vests, mods, meds, and drinks are bought for them. Walk with me puts them on your heels, in the car, and in the next fight. On the street, E opens this while they follow. Q opens it beside a door. The other player uses Up and ].' }),
          el('div', { class: 'detail-actions' }, actions)
        ])
      ]));
    }
    open('companion', build, null, owner);
  }

  function openCompanionMeds(id, owner) {
    owner = owner ? 1 : 0;
    function build() {
      var c = S.companionSheet(id);
      if (!c) { close(owner); return; }
      var st = S.get();
      var rows = [];
      Object.keys(G.World.CONSUMABLES).forEach(function (k) {
        var med = G.World.CONSUMABLES[k];
        if (!med || med.cars || (!med.heal && !med.extra)) return;
        var n = (st.consumables && st.consumables[k]) || 0;
        if (!n) return;
        var full = !med.extra && c.hp >= c.maxHp;
        rows.push(el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: med.name + '  x' + n }),
            el('p', { class: 'stat-line', text: med.desc + (med.heal ? ('  ·  ' + med.heal + ' HP') : '') })
          ]),
          el('button', {
            class: 'btn small primary',
            text: full ? 'Full' : 'Use',
            disabled: full ? 'disabled' : null,
            onclick: function () {
              var r = S.healCompanion(id, k);
              toast(r.msg, r.ok ? 'good' : 'bad');
              build();
            }
          })
        ]));
      });
      Object.keys(G.World.PRODUCTS).forEach(function (k) {
        var drug = G.World.PRODUCTS[k];
        var n = (st.product && st.product[k]) || 0;
        if (!n || !drug || !drug.effect || !drug.effect.heal) return;
        rows.push(el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: drug.name + '  x' + n }),
            el('p', { class: 'stat-line', text: drug.fx || '' })
          ]),
          el('button', {
            class: 'btn small primary',
            text: 'Dose',
            onclick: function () {
              var r = S.healCompanion(id, k);
              toast(r.msg, r.ok ? 'good' : 'bad');
              build();
            }
          })
        ]));
      });
      if (!rows.length) rows.push(el('p', { class: 'empty-grid', text: 'Nothing in your pockets that patches them. Bandages are at the corner store.' }));
      var prev = previewCanvas();
      paintAvatar(prev, c.look, c.equipped, (c.weapons && c.weapons.equipped) || '');
      panel.innerHTML = '';
      panel.appendChild(el('div', { class: 'panel-head', style: '--shop:#1f6b45' }, [
        el('div', {}, [
          el('h2', { text: c.name + ' · patch' }),
          el('p', { class: 'greet', text: 'HP ' + c.hp + '/' + c.maxHp + (c.plate && c.plate.max ? ('  ·  ' + c.plate.name + ' ' + c.plate.points + '/' + c.plate.max) : '') })
        ]),
        el('button', { class: 'btn ghost', text: 'Back', onclick: companionBack(id, owner) })
      ]));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          prev,
          el('p', { class: 'play-note', text: 'This spends your bandages, drinks, adrenaline, or a dose that heals. In a fight, the same items are in the list as On ' + c.name + '.' })
        ]),
        el('div', { class: 'right' }, rows)
      ]));
    }
    open('crew-meds', build, null, owner);
  }

  function openCompanionCloset(id, owner) {
    owner = owner ? 1 : 0;
    var tab = 'closet';
    function build() {
      var c = S.companionSheet(id);
      if (!c) { close(owner); return; }
      var prev = previewCanvas();
      paintAvatar(prev, c.look, c.equipped, (c.weapons && c.weapons.equipped) || '');
      var rows = [];
      if (tab === 'closet') {
        var owned = Object.keys(c.inventory).map(function (itemId) { return Cat.ITEMS[itemId]; }).filter(Boolean);
        owned.sort(function (a, b) { return a.slot === b.slot ? a.name.localeCompare(b.name) : a.slot.localeCompare(b.slot); });
        if (!owned.length) rows.push(el('p', { class: 'empty-grid', text: 'The closet is empty.' }));
        owned.forEach(function (it) {
          var worn = c.equipped[it.slot] === it.id;
          rows.push(el('div', { class: 'market-row' }, [
            el('div', {}, [
              el('div', { class: 'detail-name', text: it.name + (worn ? '  ·  worn' : '') }),
              el('p', { class: 'stat-line', text: cutLine(it) })
            ]),
            el('button', {
              class: 'btn small' + (worn ? ' primary' : ''),
              text: worn ? 'Take off' : 'Wear',
              onclick: function () {
                var r = S.companionToggle(id, it.id);
                toast(r.msg, r.ok ? 'good' : 'bad');
                build();
              }
            }),
            el('button', {
              class: 'btn small',
              text: 'Take back',
              onclick: function () {
                var r = S.companionTake(id, it.id);
                toast(r.msg, r.ok ? 'good' : 'bad');
                build();
              }
            })
          ]));
        });
      } else {
        var mine = S.get();
        var bag = Object.keys(mine.inventory || {}).map(function (itemId) { return Cat.ITEMS[itemId]; }).filter(function (it) {
          return it && mine.inventory[it.id] > 0 && Cat.fitsBody(it.wear, c.sex);
        });
        bag.sort(function (a, b) { return a.name.localeCompare(b.name); });
        if (!bag.length) rows.push(el('p', { class: 'empty-grid', text: 'Nothing in your bag fits this cut.' }));
        bag.forEach(function (it) {
          rows.push(el('div', { class: 'market-row' }, [
            el('div', {}, [
              el('div', { class: 'detail-name', text: it.name + (mine.inventory[it.id] > 1 ? ('  x' + mine.inventory[it.id]) : '') }),
              el('p', { class: 'stat-line', text: cutLine(it) })
            ]),
            el('button', {
              class: 'btn small primary',
              text: 'Give',
              onclick: function () {
                var r = S.companionGive(id, it.id);
                toast(r.msg, r.ok ? 'good' : 'bad');
                build();
              }
            })
          ]));
        });
      }
      panel.innerHTML = '';
      panel.appendChild(el('div', { class: 'panel-head', style: '--shop:#7b4a9e' }, [
        el('div', {}, [
          el('h2', { text: c.name + ' · wardrobe' }),
          el('p', { class: 'greet', text: 'Their closet, or a piece from yours.' })
        ]),
        el('button', { class: 'btn ghost', text: 'Back', onclick: companionBack(id, owner) })
      ]));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [prev]),
        el('div', { class: 'right' }, [
          tabs([
            { id: 'closet', name: 'Closet' },
            { id: 'give', name: 'Your bag' }
          ], tab, function (next) { tab = next; build(); }),
          el('div', {}, rows)
        ])
      ]));
    }
    open('crew-wardrobe', build, null, owner);
  }

  function openCompanionGear(id, owner) {
    owner = owner ? 1 : 0;
    function build() {
      var c = S.companionSheet(id);
      if (!c) { close(owner); return; }
      var prev = previewCanvas();
      paintAvatar(prev, c.look, c.equipped, (c.weapons && c.weapons.equipped) || '');
      var rows = [el('p', { class: 'detail-name', text: 'Theirs' })];
      c.weapons.owned.forEach(function (key) {
        var w = G.World.WEAPONS[key];
        if (!w) return;
        var ready = c.weapons.equipped === key;
        rows.push(el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: w.name + (ready ? '  ·  ready' : '') }),
            el('p', { class: 'stat-line', text: w.type + '  ·  ' + w.min + '-' + w.max })
          ]),
          el('button', {
            class: 'btn small' + (ready ? ' primary' : ''),
            text: ready ? 'Ready' : 'Equip',
            disabled: ready ? 'disabled' : null,
            onclick: function () {
              var r = S.companionReady(id, key);
              toast(r.msg, r.ok ? 'good' : 'bad');
              build();
            }
          }),
          key === 'fists' ? el('span') : el('button', {
            class: 'btn small',
            text: 'Take back',
            onclick: function () {
              var r = S.companionTakeGun(id, key);
              toast(r.msg, r.ok ? 'good' : 'bad');
              build();
            }
          })
        ]));
      });
      rows.push(el('p', { class: 'detail-name', text: 'Yours' }));
      var mine = (S.get().weapons && S.get().weapons.owned) || [];
      var spare = mine.filter(function (key) { return key !== 'fists' && c.weapons.owned.indexOf(key) < 0; });
      if (!spare.length) rows.push(el('p', { class: 'stat-line', text: 'No spare gun to hand over.' }));
      spare.forEach(function (key) {
        var w = G.World.WEAPONS[key];
        if (!w) return;
        rows.push(el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: w.name }),
            el('p', { class: 'stat-line', text: w.type + '  ·  ' + w.min + '-' + w.max })
          ]),
          el('button', {
            class: 'btn small primary',
            text: 'Hand over',
            onclick: function () {
              var r = S.companionHandGun(id, key);
              toast(r.msg, r.ok ? 'good' : 'bad');
              build();
            }
          })
        ]));
      });
      panel.innerHTML = '';
      panel.appendChild(el('div', { class: 'panel-head', style: '--shop:#ffcc00' }, [
        el('div', {}, [
          el('h2', { text: c.name + ' · equip' }),
          el('p', { class: 'greet', text: 'Ready ' + c.weaponName + '. Hand a gun across, or take one back.' })
        ]),
        el('button', { class: 'btn ghost', text: 'Back', onclick: companionBack(id, owner) })
      ]));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          prev,
          el('p', { class: 'play-note', text: 'A gun that fits their cut shows in the hand. Fists stay.' })
        ]),
        el('div', { class: 'right' }, rows)
      ]));
    }
    open('crew-gear', build, null, owner);
  }


  /* ---------------------------------------------------------------- init */

  function init() {
    overlay = document.getElementById('overlay');
    panel = document.getElementById('panel');
    goldEl = document.getElementById('gold');
    levelEl = document.getElementById('level');
    xpFill = document.getElementById('xp-fill');
    xpText = document.getElementById('xp-text');
    gasBox = document.getElementById('gas-box');
    gasEl = document.getElementById('gas');
    toastEl = document.getElementById('toast');
    noteList = document.getElementById('note-list');
    noteDock = document.getElementById('note-dock');
    bellBtn = document.getElementById('btn-bell');
    bellCount = document.getElementById('bell-count');
    paintNotes();
    hpFill = document.getElementById('hp-fill');
    hpText = document.getElementById('hp-text');
    armorBox = document.getElementById('armor-box');
    armorFill = document.getElementById('armor-fill');
    armorText = document.getElementById('armor-text');
    heatStars = document.getElementById('heat-stars');
    credName = document.getElementById('cred-name');
    clockEl = document.getElementById('clock');
    dayEl = document.getElementById('day');
    weekdayEl = document.getElementById('weekday');
    tickerEl = document.getElementById('ticker');

    document.getElementById('btn-save').addEventListener('click', function () {
      if (!S.get()) { toast('Nothing to save yet.', 'bad'); return; }
      if (!S.save()) { toast('Save failed.', 'bad'); return; }
      toast('Saved. Continue from here.', 'good');
    });
    document.getElementById('btn-help').addEventListener('click', openHelp);
    if (bellBtn) bellBtn.addEventListener('click', toggleNotes);
    var noteClear = document.getElementById('btn-note-clear');
    if (noteClear) noteClear.addEventListener('click', function () {
      noteLog = [];
      noteUnread = 0;
      paintNotes();
    });
    document.getElementById('btn-character').addEventListener('click', function () {
      pendingOwner = 0;
      openCharacter(0);
    });
    document.getElementById('btn-coop').addEventListener('click', toggleCoop);
    document.getElementById('btn-mode-1').addEventListener('click', startSolo);
    document.getElementById('btn-daily').addEventListener('click', function () {
      var g = S.claimDaily();
      if (g.reason === 'empty') toast('No cut yet. Buy a business or take a block.', '');
      else if (g.reason === 'claimed') toast('Already collected today\'s cut.', '');
      else toast('Daily cut: +$' + g.gold + ' from what you own.', 'good');
      updateDaily();
    });
    var cheatBtn = document.getElementById('btn-cheat');
    if (cheatBtn) cheatBtn.addEventListener('click', function () {
      pendingOwner = (S.focus && S.focus()) || 0;
      openCheats();
    });
    paintCheatButton();
    document.getElementById('btn-reset').addEventListener('click', function () {
      if (window.confirm('Erase your save and start over?')) {
        S.reset();
        if (G.Town.exitHome) G.Town.exitHome();
        close();
        openSalon(true);
      }
    });
    overlay.addEventListener('click', function (e) {
      if (current && current.playing) return;
      if (e.target === overlay && current && current.kind !== 'salon' && current.kind !== 'combat' && current.kind !== 'encounter') close();
    });
    window.addEventListener('keydown', function (e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!e.key || e.key.length !== 1) return;
      var ch = e.key.toLowerCase();
      if (ch < 'a' || ch > 'z') return;
      cheatBuf = (cheatBuf + ch).slice(-12);
      if (cheatBuf.slice(-10) !== 'isuckballs') return;
      cheatBuf = '';
      var unlocked = S.unlockCheats();
      paintCheatButton();
      if (unlocked.fresh) toast('Cheat menu unlocked. The button is on the HUD.', 'good');
      else if (!titleOpen()) openCheats();
      else toast('Cheat menu is on the HUD.', '');
    }, true);
    window.addEventListener('keydown', function (e) {
      if (titleOpen()) {
        if (e.key === '1' || e.key === 'Enter') { startSolo(); e.preventDefault(); }
        return;
      }
      var tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'F2') {
        e.preventDefault();
        openMenu();
        return;
      }
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        if (!current || current.kind === 'help' || (!current.playing && canDismiss(current))) {
          openHelp();
          e.preventDefault();
        }
        return;
      }
      if (current && current.playing) {
        if (e.key === 'Escape' && canDismiss()) { close(); e.preventDefault(); }
        return;
      }
      if (e.key === 'Escape' && canDismiss()) close();
      var free = !current;
      if (free && (e.key === 'g' || e.key === 'G')) {
        pendingOwner = 0;
        openCharacter(0);
        e.preventDefault();
      }
      if (free && (e.key === 'i' || e.key === 'I')) {
        if (G.Town.fixtureAt && G.Town.fixtureAt() === 'wardrobe') useHome('wardrobe', 0);
        else toast(G.Town.isHome && G.Town.isHome() ? 'Walk up to the wardrobe.' : 'The closet is the wardrobe in the safehouse.', '');
      }
      if (free && (e.key === 'c' || e.key === 'C')) {
        if (G.Town.fixtureAt && G.Town.fixtureAt() === 'computer') useHome('computer', 0);
        else toast('Jobs and fronts are on the computer at home. The Den still keeps the street board.', '');
      }
      if (free && (e.key === 'q' || e.key === 'Q')) { openFollowing(0); e.preventDefault(); return; }
      if (!current) return;
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') { moveMenu(-1); e.preventDefault(); }
      else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') { moveMenu(1); e.preventDefault(); }
      else if (e.key === 'e' || e.key === 'E' || e.key === 'f' || e.key === 'F' || e.key === 'Enter') { pressMenu(); e.preventDefault(); }
      else if ((e.key === 'q' || e.key === 'Q') && canDismiss()) { close(); e.preventDefault(); }
    }, true);

    var seenLevel = S.progress().level;
    S.on('change', function (why) {
      if (why === 'focus') { refreshGold(); return; }
      var lv = S.progress().level;
      if (lv > seenLevel) toast('You reached level ' + lv + '!', 'good');
      seenLevel = lv;
      refreshGold();
      updateDaily();
      paintCheatButton();
    });
    refreshGold();
    updateDaily();
  }

  var cheatBuf = '';

  function paintCheatButton() {
    var b = document.getElementById('btn-cheat');
    if (!b) return;
    b.hidden = !(S.cheatsOn && S.cheatsOn());
  }

  function openCheats() {
    if (titleOpen()) {
      toast('Cheat menu waits on the HUD.', '');
      return;
    }
    var who = typeof pendingOwner === 'number' ? pendingOwner : ((S.focus && S.focus()) || 0);
    if (current && (current.kind === 'combat' || current.kind === 'encounter')) {
      toast('Finish this first.', '');
      return;
    }
    function build() {
      var seat = 0;
      var name = 'You';
      if (S.peek) {
        var body = S.peek(seat);
        if (body && body.look && body.look.name) name = body.look.name;
      }
      function go(kind) {
        return function () {
          var r = S.cheat(kind);
          toast(r.msg, r.ok ? 'good' : 'bad');
          build();
        };
      }
      function row(title, note, label, kind) {
        return el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: title }),
            el('p', { class: 'stat-line', text: note })
          ]),
          el('button', { class: 'btn primary small', text: label, onclick: go(kind) })
        ]);
      }
      var rows = [
        row('Pocket money', '$10,000 for ' + name, 'Take it', 'cash'),
        row('Patch up', 'Fill HP for ' + name, 'Heal', 'heal'),
        row('Cool off', 'Drop heat for ' + name, 'Wipe', 'heat'),
        row('A level', 'The next level, points included', 'Climb', 'level'),
        row('Belts', 'Four boxes of every round', 'Load', 'ammo'),
        row('Mike\'s rack', 'Every gun on his wall, plus a box each', 'Trunk', 'guns'),
        row('Meds', 'Bandages, adrenaline, drinks', 'Pocket', 'meds')
      ];
      panel.innerHTML = '';
      panel.appendChild(panelHead({
        name: 'Cheat menu',
        keeper: 'You',
        greeting: 'The street looks the other way.',
        awning: '#4a1020'
      }, 'Close'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: name }),
          el('p', { class: 'stat-line', text: 'The pocket, the belt, and the heat are yours.' }),
          el('p', { class: 'play-note', text: 'The button stays on the HUD.' })
        ]),
        el('div', { class: 'right' }, rows)
      ]));
    }
    open('cheats', build, null, who);
  }

  function updateDaily() {
    var b = document.getElementById('btn-daily');
    if (b) {
      var cut = S.ownedCut();
      b.classList.toggle('ready', S.canClaimDaily() && cut > 0);
      b.title = cut ? ('$' + cut + ' from owned businesses and blocks') : 'Own a business or a block to collect a cut';
    }
    var tasks = document.getElementById('btn-tasks');
    if (tasks) tasks.classList.toggle('ready', S.questReady());
  }

  function openClubBar(who) {
    if (typeof who === 'number') pendingOwner = who;
    var shop = {
      name: 'The Velvet Room',
      keeper: 'Madam Joy',
      greeting: 'The list is short. The pour is not.',
      kind: 'tavern',
      awning: '#ff2a6a'
    };
    var shopFor = '';
    function build() {
      var st = S.get();
      var mate = shopMate(shopFor);
      if (shopFor && !mate) shopFor = '';
      var rows = [];
      var whoBar = shopForTabs(shopFor, function (id) { shopFor = id || ''; build(); });
      if (whoBar) rows.push(whoBar);
      Object.keys(G.World.CONSUMABLES).filter(function (k) {
        return !!G.World.CONSUMABLES[k].bar;
      }).forEach(function (k) {
        var c = G.World.CONSUMABLES[k];
        var carried = mate ? ((mate.consumables && mate.consumables[k]) || 0) : ((st.consumables && st.consumables[k]) || 0);
        rows.push(el('div', { class: 'market-row' }, [
          el('div', {}, [
            el('div', { class: 'detail-name', text: c.name }),
            el('p', { class: 'stat-line', text: c.desc + '  ·  ' + c.heal + ' HP  ·  carry ' + carried })
          ]),
          el('div', { text: '$' + S.priceOf(c.price, 'tavern') }),
          el('div', { class: 'detail-actions' }, [
            el('button', {
              class: 'btn primary small', text: 'Buy',
              onclick: function () {
                var r = mate ? S.buyCompanionConsumable(mate.id, k) : S.buyConsumable(k);
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            }),
            el('button', {
              class: 'btn small', text: mate ? ('On ' + mate.name) : 'Drink',
              disabled: carried > 0 ? null : 'disabled',
              onclick: function () {
                var r = mate ? S.useCompanionConsumable(mate.id, k) : S.useConsumable(k);
                toast(r.msg, r.ok ? 'good' : 'bad');
                keepPlace(build);
              }
            })
          ].concat(mate ? [] : companionHealButtons(k, build)))
        ]));
      });
      panel.innerHTML = '';
      panel.appendChild(panelHead(shop, 'Back to the floor'));
      panel.appendChild(el('div', { class: 'panel-body' }, [
        el('div', { class: 'left' }, [
          el('div', { class: 'detail-name', text: 'The bar' }),
          el('p', { class: 'stat-line', text: mate ? (mate.name + '  ·  HP ' + mate.hp + ' / ' + mate.maxHp) : ('HP ' + st.hp + ' / ' + st.maxHp) }),
          el('p', { class: 'play-note', text: mate ? ('Buying for ' + mate.name + '. The pour goes in their pockets.') : 'Buy a pour, or drink one you are already carrying. A name at the top buys it for them.' })
        ]),
        el('div', { class: 'right' }, rows)
      ]));
    }
    open('velvetbar', build, null, typeof who === 'number' ? who : pendingOwner);
  }

  G.UI = {
    init: init,
    openShop: openShop,
    openClubBar: openClubBar,
    openWardrobe: openWardrobe,
    useHome: useHome,
    openFloor: function (id, who) {
      pendingOwner = 0;
      var shop = Cat.shopById('royale');
      if (!shop) return;
      if (id === 'cards') openCasino(shop, 'cards');
      else if (id === 'poker') openCasino(shop, 'poker');
      else if (id === 'photo') openCasino(shop, 'photo');
      else if (id === 'wheel') openCasino(shop, 'wheel');
      else if (id === 'cage') openCasino(shop, 'cage');
      else openCasino(shop, 'reels');
    },
    openCharacter: openCharacter,
    openSalon: openSalon,
    openHall: openHall,
    openCombat: openCombat,
    openEncounter: openEncounter,
    talkNpc: talkNpc,
    close: close,
    toast: toast,
    refresh: refreshGold,
    paintClock: paintClock,
    showTitle: showTitle,
    isOpen: function () { return !!(current && overlay && !overlay.hidden); },
    menuOwner: function () { return current ? (current.owner || 0) : -1; },
    menuKind: function () {
      return current ? current.kind : '';
    }
  };
})(window.Glaia = window.Glaia || {});
