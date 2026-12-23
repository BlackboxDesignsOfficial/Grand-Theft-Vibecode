/* Glaia - minigames.js
 * Side jobs for New Carthage. Each room has its own board. The panel
 * still pays through the callers in ui.js.
 */
(function (G) {
  'use strict';

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined) return;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else n.setAttribute(k, v);
      });
    }
    (kids || []).forEach(function (c) {
      if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  function listen(node, type, fn, bag) {
    var wrapped = fn;
    var capture = false;
    if (type === 'keydown' || type === 'keyup') {
      capture = true;
      wrapped = function (e) {
        fn(e);
        if (e.defaultPrevented) e.stopImmediatePropagation();
      };
    }
    node.addEventListener(type, wrapped, capture);
    bag.push(function () { node.removeEventListener(type, wrapped, capture); });
  }

  function loop(step, dead, bag) {
    var raf = 0;
    var last = 0;
    function frame(t) {
      if (dead()) return;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
      last = t;
      step(dt, t);
      if (dead()) return;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    bag.push(function () { cancelAnimationFrame(raf); });
  }

  function board(w, h) {
    var c = el('canvas', { class: 'mini-stage', width: String(w), height: String(h) });
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { c: c, ctx: ctx, w: w, h: h };
  }

  function typing(e) {
    var t = e.target && e.target.tagName;
    return t === 'INPUT' || t === 'TEXTAREA';
  }

  function shuffle(list) {
    var a = list.slice();
    var i;
    for (i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function statusLine(host, text) {
    var p = el('p', { class: 'stat-line', text: text });
    host.appendChild(p);
    return p;
  }

  /* Side-job people are the same 64x80 avatars as the street.
     Proportions: head in the top third, feet at sprite y73, about seven heads tall.
     Materials: skin, cloth, and one metal or glass piece from that person's own preset.
     Light is top-left, already baked into the avatar pass. */
  var CAST = {
    clerk:   { sex: 'female', skin: '#fde0c8', hairStyle: 'wavy', hairColor: '#a8693a', outfit: ['blouse_cream', 'pencil_navy', 'flats_ink', 'beret_plum', 'pearls_snow'] },
    clerk2:  { sex: 'male', skin: '#e0a982', hairStyle: 'short', hairColor: '#3a2a18', outfit: ['buttonup_cream', 'slacks_ink', 'oxfords_ink', 'fedora_ink'] },
    armed:   { sex: 'male', skin: '#e0a982', hairStyle: 'mohawk', hairColor: '#1a120c', outfit: ['tank_cherry', 'jeans_denim', 'hightops_cherry', 'bandana_ink', 'goldchain_gold', 'pistol_ink'] },
    armed2:  { sex: 'female', skin: '#c2875c', hairStyle: 'ponytail', hairColor: '#2b2230', outfit: ['femjacket_ink', 'femmejeans_ink', 'ankleboots_ink', 'sword_ink'] },
    guard:   { sex: 'male', skin: '#9a6340', hairStyle: 'short', hairColor: '#1a120c', outfit: ['jacket_navy', 'jeans_navy', 'boots_ink', 'cap_ink', 'belt_navy'] },
    buyer:   { sex: 'male', skin: '#e0a982', hairStyle: 'spiky', hairColor: '#c9433f', outfit: ['sweatshirt_cherry', 'joggers_ink', 'sneakers_cherry', 'durag_cherry', 'goldchain_gice'] },
    dock:    { sex: 'male', skin: '#6e4229', hairStyle: 'bun', hairColor: '#2b2230', outfit: ['hoodie_navy', 'cargo_olive', 'boots_navy', 'cap_ocean', 'ropechain_silver'] },
    suit:    { sex: 'male', skin: '#fde0c8', hairStyle: 'bun', hairColor: '#2b2230', outfit: ['pinstripe_navy', 'slacks_ink', 'oxfords_sun', 'fedora_plum', 'necktie_denim'] },
    cop:     { sex: 'male', skin: '#f3c9a5', hairStyle: 'short', hairColor: '#3a2a18', outfit: ['jacket_navy', 'buttonup_snow', 'chinos_navy', 'boots_ink', 'cap_ink', 'belt_navy'] },
    plain:   { sex: 'male', skin: '#f3c9a5', hairStyle: 'short', hairColor: '#3a2a18', outfit: ['trench_grey', 'buttonup_cream', 'slacks_ink', 'oxfords_khaki', 'fedora_ink'] },
    regular: { sex: 'female', skin: '#e0a982', hairStyle: 'bob', hairColor: '#e7c36a', outfit: ['blazer_wine', 'pencil_khaki', 'heels_cherry', 'goldchain_gold', 'belt_ink'] },
    cabbie:  { sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#5a3a24', outfit: ['vest_khaki', 'henley_cream', 'chinos_khaki', 'loafers_ink', 'flatcap_khaki'] }
  };

  function seatBody() {
    if (G.State && G.State.get) return G.State.get();
    return null;
  }

  function castSprite(id) {
    var kit = CAST[id];
    if (!kit || !G.Avatar || !G.Catalog) return null;
    var look = {
      sex: kit.sex,
      skin: kit.skin,
      hairStyle: kit.hairStyle,
      hairColor: kit.hairColor
    };
    if (G.Catalog.normalizeLook) G.Catalog.normalizeLook(look);
    return G.Avatar.compose(look, G.Catalog.outfitEq ? G.Catalog.outfitEq(kit.outfit) : {});
  }

  function heroSprite() {
    var st = seatBody();
    if (!st || !st.look || !G.Avatar) return null;
    var gear = st.equipped || {};
    var key = (st.weapons && st.weapons.equipped) || '';
    if (G.Avatar.streetGear) gear = G.Avatar.streetGear(gear, key);
    return G.Avatar.compose(st.look, gear);
  }

  /* anchorRow 73 plants the shoes. A smaller row plants the eyes or the neck. */
  function drawAvatar(ctx, spr, x, anchorY, scale, faceLeft, anchorRow) {
    if (!spr) return;
    scale = scale || 1;
    var m = G.Avatar.metrics(spr, scale);
    var anchor = typeof anchorRow === 'number' ? (anchorRow / 80) * m.dh : m.foot;
    ctx.save();
    ctx.imageSmoothingEnabled = !!m.smooth;
    ctx.translate(Math.round(x), Math.round(anchorY));
    if (faceLeft) ctx.scale(-1, 1);
    ctx.drawImage(spr, -m.dw / 2, -anchor, m.dw, m.dh);
    ctx.restore();
  }

  function paintWindowFace(ctx, spr, x, y, w, h) {
    if (!spr || w < 2 || h < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    ctx.clip();
    var face = G.Avatar.metrics(spr, 1).src(18, 6, 28, 28);
    ctx.imageSmoothingEnabled = spr.height > 90;
    ctx.drawImage(spr, face.x, face.y, face.w, face.h, Math.round(x), Math.round(y) - 2, Math.round(w), Math.round(h) + 6);
    ctx.restore();
  }

  /* ----------------------------------------------------------- grill */

  function grill(host, opts, finish, dead, bag) {
    var tops = ['Mustard', 'Onion', 'Kraut', 'Chili', 'Relish'];
    var ink = { Mustard: '#e6c020', Onion: '#f4efe4', Kraut: '#c6d36a', Chili: '#a02818', Relish: '#3a8a30' };
    var orders = 5;
    var n = 0;
    var perfect = 0;
    var step = 0;
    var rush = false;
    var rushed = false;
    var seq = [];
    var limit = 4000;
    var start = 0;
    var timer = 0;
    var shake = 0;
    var status = statusLine(host, 'Ticket 1 of 5');
    var view = board(440, 150);
    var ticket = el('p', { class: 'play-note', text: '' });
    var bar = el('div', { class: 'mini-timer' });
    var fill = el('span');
    var row = el('div', { class: 'mini-row' });
    bar.appendChild(fill);
    host.appendChild(view.c);
    host.appendChild(ticket);
    host.appendChild(bar);
    host.appendChild(row);
    bag.push(function () { clearInterval(timer); });

    /* Counter pass. Window, dog, toppings stacked on the bun. Light is the upper-left highlight on the bread. */
    function drawCounter() {
      var ctx = view.ctx;
      var stacked = seq.slice(0, step);
      var jx = shake > 0 ? Math.sin(shake * 40) * 4 : 0;
      ctx.fillStyle = '#2a140c';
      ctx.fillRect(0, 0, 440, 150);
      ctx.fillStyle = '#1a2838';
      ctx.fillRect(292, 10, 132, 76);
      ctx.fillStyle = '#8ab4d4';
      ctx.fillRect(300, 16, 116, 52);
      var cust = castSprite(rush ? 'buyer' : 'regular');
      if (cust) paintWindowFace(ctx, cust, 324, 18, 68, 46);
      ctx.fillStyle = '#4a2418';
      ctx.fillRect(0, 98, 440, 52);
      ctx.fillStyle = '#1a0c08';
      ctx.fillRect(0, 94, 440, 6);
      ctx.fillStyle = '#c9843a';
      ctx.fillRect(78 + jx, 86 - stacked.length * 8, 132, 14);
      ctx.fillStyle = '#f0d090';
      ctx.fillRect(78 + jx, 100, 132, 16);
      var i;
      for (i = 0; i < stacked.length; i++) {
        ctx.fillStyle = ink[stacked[i]] || '#ccc';
        ctx.fillRect(86 + jx, 92 - i * 8, 116, 8);
      }
      ctx.fillStyle = '#e0b060';
      ctx.fillRect(86 + jx, 108, 116, 8);
      if (rush) {
        ctx.fillStyle = '#ffcc00';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('RUSH', 16, 28);
      }
      ctx.fillStyle = '#f0e6d8';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText((step) + ' / ' + seq.length, 16, 48);
    }

    function paintTicket() {
      ticket.textContent = seq.map(function (name, i) {
        return i === step ? ('[' + name + ']') : name;
      }).join('   ');
      drawCounter();
    }

    function next(ok) {
      if (dead()) return;
      clearInterval(timer);
      timer = 0;
      if (ok) {
        perfect += rush ? 2 : 1;
        if (rush) rushed = true;
      }
      n += 1;
      if (n >= orders) {
        finish({
          perfect: perfect,
          total: orders,
          win: perfect >= 3,
          note: perfect + ' on the board.' + (rushed ? ' The rush counted double.' : '')
        });
        return;
      }
      deal();
    }

    function deal() {
      rush = n === 2;
      var count = rush ? 4 : (n % 2 === 0 ? 2 : 3);
      var pool = tops.slice();
      seq = [];
      var i;
      for (i = 0; i < count; i++) seq.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      step = 0;
      status.textContent = (rush ? 'Rush ticket' : ('Ticket ' + (n + 1) + ' of 5')) + '   ·   clean ' + perfect;
      paintTicket();
      limit = rush
        ? Math.max(1700, 3000 - Math.min(10, opts.level || 1) * 40)
        : Math.max(1900, 4700 - n * 420 - Math.min(10, opts.level || 1) * 50);
      start = Date.now();
      timer = setInterval(function () {
        if (dead()) return;
        if (shake > 0) shake = Math.max(0, shake - 0.04);
        drawCounter();
        var left = 1 - (Date.now() - start) / limit;
        fill.style.width = Math.max(0, left * 100) + '%';
        if (left <= 0) next(false);
      }, 40);
    }

    function place(name) {
      if (dead()) return;
      if (seq[step] === name) {
        step += 1;
        if (step >= seq.length) next(true);
        else paintTicket();
      } else {
        shake = 1;
        next(false);
      }
    }

    tops.forEach(function (name) {
      var b = el('button', { type: 'button', class: 'btn mini-choice', text: name });
      listen(b, 'click', function () { place(name); }, bag);
      row.appendChild(b);
    });
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      var n = parseInt(e.key, 10);
      if (!(n >= 1 && n <= tops.length)) return;
      e.preventDefault();
      place(tops[n - 1]);
    }, bag);
    deal();
  }

  /* ------------------------------------------------------------ pier
     Night water, side on. The school swims the deep band.
     Cast to a spot, set the hook when a fish takes it, then reel.
     Light is top-left: a pale sheen on the near surface, a darker belly on each fish. */

  function pier(host, opts, finish, dead, bag) {
    var W = 520;
    var H = 300;
    var SURFACE = 82;
    var ROD_X = 126;
    var ROD_Y = 28;
    var view = board(W, H);
    view.c.className = 'mini-stage pier-water';
    var status = statusLine(host, 'The school is on the bottom. Aim, then cast.');
    var lv = Math.min(12, Math.max(1, opts.level || 1));
    var SPECIES = [
      { id: 'boot', name: 'an old boot', gold: 5, w: 18, h: 10, speed: 26, color: '#6a4a32', rare: 0.14, fight: 0.28, tier: 0 },
      { id: 'minnow', name: 'a minnow', gold: 12, w: 18, h: 7, speed: 64, color: '#d5dee6', rare: 0.36, fight: 0.4, tier: 1 },
      { id: 'carp', name: 'a river carp', gold: 18, w: 30, h: 12, speed: 42, color: '#c4a05a', rare: 0.26, fight: 0.55, tier: 2 },
      { id: 'koi', name: 'a lantern koi', gold: 40, w: 36, h: 14, speed: 34, color: '#e25a1c', rare: 0.16, fight: 0.72, tier: 3 },
      { id: 'moon', name: 'a moonfish', gold: 90, w: 42, h: 16, speed: 28, color: '#b9dcff', rare: 0.1, fight: 0.86, tier: 3 }
    ];
    var phase = 'aim';
    var aimX = 280;
    var castT = 0;
    var bobX = ROD_X;
    var bobY = ROD_Y;
    var hookX = 280;
    var hookY = SURFACE;
    var sinkT = 0;
    var waitLeft = 24;
    var biteLeft = 0;
    var biting = null;
    var misses = 0;
    var holdPointer = false;
    var holdKey = false;
    var tension = 0.36;
    var pull = 0;
    var fishMode = 'tire';
    var modeLeft = 1;
    var fight = 0.4;
    var prize = null;
    var hooked = null;
    var beam = 0.4;
    var lightWarn = false;
    var reelClock = 0;
    var bubbles = [];
    var angler = heroSprite();
    var school = [];

    function pickSpecies() {
      var bagSp = [];
      SPECIES.forEach(function (s) {
        var w = s.rare;
        if (s.tier >= 3) w *= 0.5 + lv * 0.05;
        var n = Math.max(1, Math.round(w * 24));
        var i;
        for (i = 0; i < n; i++) bagSp.push(s);
      });
      return bagSp[Math.floor(Math.random() * bagSp.length)];
    }

    function addFish(spec, x, lane) {
      var sp = spec.speed * (0.82 + Math.random() * 0.36);
      school.push({
        spec: spec,
        x: x,
        y: lane,
        lane: lane,
        dir: Math.random() < 0.5 ? -1 : 1,
        phase: Math.random() * 6.28,
        speed: sp,
        base: sp,
        state: 'swim',
        t: 0
      });
    }

    var lanes = [206, 228, 250, 272];
    addFish(SPECIES[1], 200, lanes[0]);
    addFish(SPECIES[2], 360, lanes[2]);
    addFish(pickSpecies(), 120, lanes[1]);
    addFish(pickSpecies(), 300, lanes[3]);
    addFish(pickSpecies(), 430, lanes[1]);
    addFish(pickSpecies(), 250, lanes[0]);

    var landed = 0;
    var earned = 0;
    var resetTimer = 0;
    host.appendChild(view.c);
    host.appendChild(el('p', { class: 'stat-line', text: 'Aim with the mouse or A and D. Click or Space casts. When the bobber dies, set the hook. Hold to reel, and let go while it runs. You stay until you leave the pier.' }));
    bag.push(function () { clearTimeout(resetTimer); });

    function reeling() { return holdPointer || holdKey; }

    function pointX(e) {
      var r = view.c.getBoundingClientRect();
      if (!r.width) return aimX;
      return (e.clientX - r.left) * (W / r.width);
    }

    function setAim(x) {
      aimX = Math.max(158, Math.min(W - 24, x));
    }

    function puff(x, y) {
      bubbles.push({ x: x, y: y, r: 2 + Math.random() * 2, life: 0.7 });
      if (bubbles.length > 18) bubbles.shift();
    }

    function report(res) {
      if (opts.onProgress) opts.onProgress(res);
    }

    function releaseSchool(caught) {
      var i;
      for (i = school.length - 1; i >= 0; i--) {
        var f = school[i];
        if (caught && f === hooked) {
          var lane = f.lane;
          school.splice(i, 1);
          addFish(pickSpecies(), 80 + Math.random() * (W - 140), lane);
          continue;
        }
        if (f.state !== 'swim') {
          f.state = 'swim';
          f.speed = f.base;
          f.y = f.lane;
        }
      }
      hooked = null;
      biting = null;
    }

    function readyAgain(note) {
      holdPointer = false;
      holdKey = false;
      prize = null;
      tension = 0.36;
      pull = 0;
      fishMode = 'tire';
      modeLeft = 1;
      fight = 0.4;
      reelClock = 0;
      lightWarn = false;
      castT = 0;
      sinkT = 0;
      biteLeft = 0;
      misses = 0;
      bobX = ROD_X;
      bobY = ROD_Y;
      hookX = aimX;
      hookY = SURFACE;
      phase = 'aim';
      status.textContent = note;
    }

    function againSoon(note, caught) {
      clearTimeout(resetTimer);
      resetTimer = setTimeout(function () {
        if (dead()) return;
        releaseSchool(caught);
        var tally = landed ? (' Landed ' + landed + ', $' + earned + ' so far.') : '';
        readyAgain(note + tally + ' Cast again, or leave the pier.');
      }, 820);
    }

    function fail(note) {
      if (dead() || phase === 'done' || phase === 'landed' || phase === 'aim') return;
      phase = 'done';
      holdPointer = false;
      holdKey = false;
      report({
        perfect: 0,
        total: 3,
        caught: false,
        win: false,
        fish: '',
        gold: 0,
        note: note
      });
      status.textContent = note;
      againSoon(note, false);
    }

    function land(spec) {
      if (dead() || phase === 'done' || phase === 'landed') return;
      phase = 'landed';
      prize = spec;
      holdPointer = false;
      holdKey = false;
      landed += 1;
      earned += spec.gold;
      status.textContent = 'You landed ' + spec.name + '.';
      puff(150, SURFACE + 8);
      report({
        perfect: spec.tier,
        total: 3,
        caught: true,
        win: true,
        fish: spec.name,
        gold: spec.gold,
        note: 'You landed ' + spec.name + '.'
      });
      againSoon('You landed ' + spec.name + '. $' + spec.gold + ' in the pocket.', true);
    }

    function mouthOf(f) {
      return f.x + f.dir * f.spec.w * 0.42;
    }

    function beamX() {
      return 168 + (Math.sin(beam) * 0.5 + 0.5) * 320;
    }

    function lightOn(x) {
      return Math.abs(beamX() - x) < 40;
    }

    function fleeFish(f, countMiss) {
      f.state = 'flee';
      f.t = 0;
      f.dir = f.x < hookX ? -1 : 1;
      f.speed = 120;
      if (f === biting) biting = null;
      if (!countMiss) return;
      misses += 1;
      if (misses >= 3) {
        status.textContent = 'The school spooks.';
        fail('The school spooks and the line comes up empty.');
        return;
      }
      status.textContent = 'It spit the hook. The rest are still down there.';
      phase = 'wait';
    }

    function castLine() {
      if (phase !== 'aim') return;
      phase = 'cast';
      castT = 0;
      bobX = ROD_X;
      bobY = ROD_Y;
      status.textContent = 'The line is out.';
    }

    function setHook() {
      if (phase !== 'bite' || !biting) return;
      phase = 'hooked';
      hooked = biting;
      hooked.state = 'hooked';
      fight = Math.min(0.94, hooked.spec.fight + lv * 0.012);
      tension = 0.38;
      pull = 0.04;
      fishMode = 'tire';
      modeLeft = 0.85;
      reelClock = 0;
      lightWarn = false;
      castT = 0;
      status.textContent = hooked.spec.name + ' is on. Get ready to reel.';
      puff(hookX, hookY);
    }

    function nextFight(run) {
      fishMode = run ? 'run' : 'tire';
      modeLeft = run ? (0.4 + Math.random() * 0.32 + fight * 0.22) : (0.7 + Math.random() * 0.5);
      if (!lightWarn) status.textContent = run ? 'It runs. Give line.' : 'Reel while it tires.';
    }

    listen(view.c, 'pointermove', function (e) {
      if (dead() || phase !== 'aim') return;
      setAim(pointX(e));
    }, bag);
    listen(view.c, 'pointerdown', function (e) {
      if (dead()) return;
      if (phase === 'aim') {
        setAim(pointX(e));
        castLine();
      } else if (phase === 'bite') {
        setHook();
        holdPointer = true;
      } else if (phase === 'hooked' || phase === 'reel') holdPointer = true;
    }, bag);
    listen(window, 'pointerup', function () {
      holdPointer = false;
    }, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        if (phase !== 'aim') return;
        e.preventDefault();
        setAim(aimX - (e.repeat ? 9 : 16));
        return;
      }
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        if (phase !== 'aim') return;
        e.preventDefault();
        setAim(aimX + (e.repeat ? 9 : 16));
        return;
      }
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (e.repeat) return;
      e.preventDefault();
      if (phase === 'aim') castLine();
      else if (phase === 'bite') setHook();
      else if (phase === 'hooked' || phase === 'reel') holdKey = true;
    }, bag);
    listen(window, 'keyup', function (e) {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      holdKey = false;
    }, bag);

    function bounce(f) {
      if (f.x < 36) { f.x = 36; f.dir = 1; }
      if (f.x > W - 20) { f.x = W - 20; f.dir = -1; }
    }

    function sim(dt) {
      beam += dt * (0.55 + lv * 0.03);
      var i;
      for (i = bubbles.length - 1; i >= 0; i--) {
        bubbles[i].y -= 16 * dt;
        bubbles[i].life -= dt;
        if (bubbles[i].life <= 0) bubbles.splice(i, 1);
      }
      for (i = 0; i < school.length; i++) {
        var f = school[i];
        if (f.state === 'hooked') continue;
        if (f.state === 'flee') {
          f.t += dt;
          f.x += f.dir * f.speed * dt;
          f.y += (f.lane - f.y) * Math.min(1, dt * 3);
          bounce(f);
          if (f.t > 0.9) {
            f.state = 'swim';
            f.speed = f.base;
          }
          continue;
        }
        if (f.state === 'bite') {
          f.x += (hookX - mouthOf(f)) * Math.min(1, dt * 8);
          f.y += (hookY - f.y) * Math.min(1, dt * 8);
          continue;
        }
        if (f.state === 'interest') {
          if (phase !== 'wait') {
            f.state = 'swim';
            f.speed = f.base;
            continue;
          }
          var dx = hookX - mouthOf(f);
          f.dir = dx < 0 ? -1 : 1;
          f.x += f.dir * 34 * dt;
          f.y += (hookY - f.y) * Math.min(1, dt * 2.4);
          f.t += dt;
          if (lightOn(hookX)) {
            fleeFish(f, false);
            if (dead()) return;
            status.textContent = 'The patrol light crosses the hook. They sheer off.';
            continue;
          }
          if (Math.abs(dx) < 14 && Math.abs(f.y - hookY) < 16 && f.t > 0.28 && phase === 'wait' && !biting) {
            f.state = 'bite';
            biting = f;
            phase = 'bite';
            biteLeft = Math.max(0.48, 0.98 - lv * 0.03);
            status.textContent = 'Bite. Set the hook.';
            puff(hookX, SURFACE);
          }
          continue;
        }
        f.x += f.dir * f.speed * dt;
        f.y = f.lane + Math.sin(f.phase + f.x * 0.02) * 3.5;
        bounce(f);
        if (phase === 'wait' && !biting && !lightOn(hookX)) {
          var near = Math.abs(mouthOf(f) - hookX);
          if (near < 30 && Math.abs(f.y - hookY) < 36) {
            f.state = 'interest';
            f.t = 0;
          }
        }
      }

      if (phase === 'cast') {
        castT += dt;
        var u = Math.min(1, castT / 0.46);
        var arc = Math.sin(u * Math.PI) * 42;
        bobX = ROD_X + (aimX - ROD_X) * u;
        bobY = ROD_Y + (SURFACE - ROD_Y) * u - arc;
        if (u >= 1) {
          phase = 'sink';
          sinkT = 0;
          hookX = aimX;
          hookY = SURFACE;
          bobX = hookX;
          bobY = SURFACE;
          puff(hookX, SURFACE);
          status.textContent = 'The hook is dropping.';
        }
        return;
      }
      if (phase === 'sink') {
        sinkT += dt;
        var v = Math.min(1, sinkT / 0.62);
        hookY = SURFACE + (238 - SURFACE) * v;
        bobY = SURFACE + Math.sin(sinkT * 9) * 1.2;
        if (v >= 1) {
          phase = 'wait';
          waitLeft = 22;
          status.textContent = 'Wait on the bobber. They swim the bottom.';
        }
        return;
      }
      if (phase === 'wait') {
        waitLeft -= dt;
        bobY = SURFACE + Math.sin(waitLeft * 3) * 1.6;
        if (waitLeft <= 0) fail('Nothing took it. The line comes up empty.');
        return;
      }
      if (phase === 'bite') {
        biteLeft -= dt;
        bobY = SURFACE + 7;
        if (biteLeft <= 0 && biting) fleeFish(biting, true);
        return;
      }
      if (phase === 'hooked') {
        castT += dt;
        bobY = SURFACE + 4;
        if (castT >= 0.42) {
          phase = 'reel';
          nextFight(false);
        }
        return;
      }
      if (phase === 'reel' && hooked) {
        reelClock += dt;
        modeLeft -= dt;
        var holding = reeling();
        var covered = lightOn(hookX + (118 - hookX) * pull);
        if (fishMode === 'tire') {
          if (holding) {
            pull += (0.42 - fight * 0.1) * dt;
            tension += 0.12 * dt;
          } else {
            pull -= 0.04 * dt;
            tension -= 0.42 * dt;
          }
        } else if (holding) {
          pull -= 0.08 * dt;
          tension += (0.7 + fight * 0.45) * dt;
        } else {
          pull -= (0.12 + fight * 0.1) * dt;
          tension -= 0.62 * dt;
        }
        if (covered && holding) {
          tension += 0.48 * dt;
          if (!lightWarn) {
            lightWarn = true;
            status.textContent = 'The light is on the line. Ease off.';
          }
        } else if (lightWarn) {
          lightWarn = false;
          status.textContent = fishMode === 'run' ? 'It runs. Give line.' : 'Reel while it tires.';
        }
        if (tension < 0.04) tension = 0.04;
        if (pull < 0) pull = 0;
        if (tension >= 1) {
          fail('The line snaps.');
          return;
        }
        if (pull >= 1) {
          land(hooked.spec);
          return;
        }
        if (modeLeft <= 0) nextFight(fishMode === 'tire');
        if (reelClock > 22) fail('It threw the hook.');
      }
    }

    function drawFish(ctx, f, wobble) {
      var spec = f.spec;
      ctx.save();
      ctx.translate(f.x, f.y + (wobble || 0));
      ctx.scale(f.dir < 0 ? -1 : 1, 1);
      if (spec.id === 'boot') {
        ctx.fillStyle = '#5a3a24';
        ctx.fillRect(-9, -2, 16, 9);
        ctx.fillRect(3, -9, 7, 11);
        ctx.fillStyle = '#2a1c12';
        ctx.fillRect(-9, 5, 16, 3);
        ctx.fillStyle = '#c4a574';
        ctx.fillRect(-6, -1, 4, 2);
        ctx.restore();
        return;
      }
      ctx.fillStyle = spec.color;
      ctx.beginPath();
      ctx.moveTo(-spec.w * 0.28, 0);
      ctx.lineTo(-spec.w * 0.62, -spec.h * 0.55);
      ctx.lineTo(-spec.w * 0.62, spec.h * 0.48);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, spec.w * 0.46, spec.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.beginPath();
      ctx.ellipse(-spec.w * 0.06, -spec.h * 0.16, spec.w * 0.2, spec.h * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      if (spec.id === 'koi') {
        ctx.fillStyle = '#f4efe4';
        ctx.beginPath();
        ctx.ellipse(-4, 1, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (spec.id === 'carp') {
        ctx.fillStyle = '#8a6230';
        ctx.fillRect(-2, -1, spec.w * 0.2, 2);
      }
      if (spec.id === 'moon') {
        ctx.strokeStyle = 'rgba(220, 240, 255, 0.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, spec.w * 0.46, spec.h * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#1a120c';
      ctx.fillRect(spec.w * 0.18, -3, 3, 3);
      ctx.restore();
    }

    function paint(t) {
      var ctx = view.ctx;
      ctx.fillStyle = '#0c1828';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1c3a5c';
      ctx.fillRect(0, 0, 150, 36);
      ctx.fillStyle = '#e7eef6';
      ctx.beginPath();
      ctx.arc(78, 18, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a2118';
      ctx.fillRect(0, 64, W, 18);
      ctx.fillStyle = '#4a3424';
      var plank;
      for (plank = 0; plank < 16; plank++) ctx.fillRect(6 + plank * 32, 66, 22, 8);
      ctx.fillStyle = '#1a120c';
      ctx.fillRect(16, 78, 10, 36);
      ctx.fillRect(148, 78, 8, 26);
      ctx.fillStyle = '#123044';
      ctx.fillRect(0, SURFACE, W, 46);
      ctx.fillStyle = '#0c283c';
      ctx.fillRect(0, SURFACE + 46, W, 70);
      ctx.fillStyle = '#081c2e';
      ctx.fillRect(0, SURFACE + 116, W, H - SURFACE - 116);
      ctx.fillStyle = 'rgba(186, 220, 245, 0.16)';
      ctx.fillRect(0, SURFACE, 150, 10);
      ctx.strokeStyle = '#7eb0c4';
      ctx.lineWidth = 1;
      ctx.beginPath();
      var x;
      for (x = 0; x <= W; x += 8) {
        var wy = SURFACE + Math.sin(t * 0.003 + x * 0.045) * 2;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
      var bx = beamX();
      ctx.fillStyle = 'rgba(255, 226, 150, 0.16)';
      ctx.fillRect(bx - 32, SURFACE, 64, H - SURFACE);
      ctx.fillStyle = '#e8c040';
      ctx.fillRect(bx - 5, 58, 10, 8);

      var fi;
      for (fi = 0; fi < school.length; fi++) {
        var fish = school[fi];
        if (fish.state === 'hooked') continue;
        var wob = fish.state === 'bite' ? Math.sin(t * 0.02) * 2 : 0;
        drawFish(ctx, fish, wob);
      }

      if (angler) drawAvatar(ctx, angler, 54, 80, 0.68, false);
      else {
        ctx.fillStyle = '#24180f';
        ctx.fillRect(42, 40, 16, 26);
        ctx.fillRect(38, 64, 10, 14);
        ctx.fillRect(54, 64, 8, 14);
      }
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(72, 56);
      ctx.lineTo(ROD_X, ROD_Y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(236, 230, 214, 0.9)';
      ctx.lineWidth = 1;
      var reelX = hookX + (118 - hookX) * pull;
      var reelY = hookY + (SURFACE + 8 - hookY) * pull;
      ctx.beginPath();
      ctx.moveTo(ROD_X, ROD_Y);
      if (phase === 'aim') ctx.lineTo(aimX, SURFACE);
      else if (phase === 'reel' && hooked) ctx.lineTo(reelX, reelY);
      else ctx.lineTo(bobX, bobY);
      ctx.stroke();

      if (phase === 'aim') {
        ctx.strokeStyle = 'rgba(232, 192, 64, 0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(aimX, SURFACE, 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(232, 192, 64, 0.35)';
        ctx.fillRect(aimX - 1, SURFACE, 2, 238 - SURFACE);
      } else if (phase === 'cast') {
        ctx.fillStyle = '#e23a2a';
        ctx.beginPath();
        ctx.arc(bobX, bobY, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (phase === 'sink' || phase === 'wait' || phase === 'bite' || phase === 'hooked') {
        ctx.fillStyle = '#e23a2a';
        ctx.beginPath();
        ctx.arc(bobX, bobY - 2, 5, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#f4efe4';
        ctx.beginPath();
        ctx.arc(bobX, bobY - 2, 5, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = 'rgba(236, 230, 214, 0.75)';
        ctx.beginPath();
        ctx.moveTo(bobX, bobY + 3);
        ctx.lineTo(hookX, hookY);
        ctx.stroke();
        ctx.strokeStyle = '#d8d8e0';
        ctx.beginPath();
        ctx.arc(hookX, hookY, 4, 0.4, Math.PI * 1.2);
        ctx.stroke();
      }
      if (phase === 'reel' && hooked) {
        var thrash = fishMode === 'run' ? Math.sin(t * 0.04) * 4 : Math.sin(t * 0.01) * 1.5;
        hooked.x = reelX;
        hooked.y = reelY + thrash;
        hooked.dir = -1;
        drawFish(ctx, hooked, 0);
      }

      var b;
      for (b = 0; b < bubbles.length; b++) {
        ctx.strokeStyle = 'rgba(200, 230, 240, ' + Math.max(0, bubbles[b].life) + ')';
        ctx.beginPath();
        ctx.arc(bubbles[b].x, bubbles[b].y, bubbles[b].r, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (phase === 'reel') {
        var barX = 188;
        var barW = 220;
        ctx.fillStyle = '#1a120c';
        ctx.fillRect(barX, 96, barW, 10);
        ctx.fillStyle = '#3a6a40';
        ctx.fillRect(barX + barW * 0.28, 96, barW * 0.4, 10);
        ctx.fillStyle = tension > 0.74 ? '#e23a2a' : '#e8c040';
        ctx.fillRect(barX, 96, barW * Math.max(0, Math.min(1, tension)), 10);
      }

      if (phase === 'landed' && prize) {
        drawFish(ctx, { spec: prize, x: 176, y: 118, dir: 1 }, 0);
        ctx.fillStyle = '#f4efe4';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(prize.name, 168, 148);
      }
    }

    loop(function (dt, t) {
      if (phase !== 'done' && phase !== 'landed') sim(dt);
      if (dead()) return;
      paint(t);
    }, dead, bag);
  }

  /* ---------------------------------------------------------- velvet */

  function velvet(host, opts, finish, dead, bag) {
    var names = ['Kick', 'Snare', 'Hat', 'Vox'];
    var rounds = 3;
    var round = 0;
    var perfect = 0;
    var seq = [];
    var step = 0;
    var input = false;
    var timer = 0;
    var status = statusLine(host, 'Watch the floor.');
    var row = el('div', { class: 'mini-row' });
    var pads = [];
    host.appendChild(row);
    host.appendChild(el('p', { class: 'stat-line', text: 'Watch the phrase once, then play it back from memory. Keys 1 to 4.' }));
    bag.push(function () { clearTimeout(timer); });

    function setPad(i, cls) {
      pads.forEach(function (p, n) { p.className = 'btn mini-pad' + (n === i ? (' ' + cls) : ''); });
    }

    function arm() {
      if (dead()) return;
      /* Pads stay dark on the player's turn. Lighting the next hit, or
         naming it, shows the phrase again. No fail clock: an unanswered
         pad used to count as a miss and skip the rest of the set. */
      input = true;
      clearTimeout(timer);
      setPad(-1, '');
      status.textContent = 'Your turn. Phrase ' + (round + 1) + ' of 3. ' + (step + 1) + ' of ' + seq.length + '.';
    }

    function failRound() {
      input = false;
      clearTimeout(timer);
      round += 1;
      if (round >= rounds) {
        finish({
          perfect: perfect,
          total: rounds,
          notes: perfect,
          win: perfect > 0,
          note: perfect + ' of 3 phrases stayed on beat.'
        });
        return;
      }
      beginRound();
    }

    function press(i) {
      if (dead() || !input) return;
      clearTimeout(timer);
      if (seq[step] !== i) {
        setPad(i, 'bad');
        failRound();
        return;
      }
      setPad(i, 'good');
      step += 1;
      input = false;
      if (step >= seq.length) {
        perfect += 1;
        round += 1;
        if (round >= rounds) {
          finish({
            perfect: perfect,
            total: rounds,
            notes: perfect,
            win: true,
            note: perfect + ' of 3 phrases stayed on beat.'
          });
          return;
        }
        timer = setTimeout(beginRound, 380);
        return;
      }
      timer = setTimeout(arm, 140);
    }

    names.forEach(function (name, i) {
      var b = el('button', { type: 'button', class: 'btn mini-pad', text: name });
      listen(b, 'click', function () { press(i); }, bag);
      pads.push(b);
      row.appendChild(b);
    });
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= 4) {
        e.preventDefault();
        press(n - 1);
      }
    }, bag);

    function playback(i) {
      if (dead()) return;
      if (i >= seq.length) {
        step = 0;
        setPad(-1, '');
        timer = setTimeout(arm, 180);
        return;
      }
      input = false;
      setPad(seq[i], 'lit');
      status.textContent = 'Watch. Phrase ' + (round + 1) + ' of 3.';
      timer = setTimeout(function () {
        setPad(-1, '');
        timer = setTimeout(function () { playback(i + 1); }, 120);
      }, Math.max(240, 460 - round * 70 - Math.min(6, opts.level || 1) * 12));
    }

    function beginRound() {
      if (dead()) return;
      seq = [];
      var len = 3 + round;
      var i;
      for (i = 0; i < len; i++) seq.push(Math.floor(Math.random() * 4));
      playback(0);
    }
    beginRound();
  }

  /* ------------------------------------------------------------ pool
     Eight-ball. Break from the kitchen. The first pot after the break
     assigns solids or stripes. The eight is last, in the called pocket. */

  function pool(host, opts, finish, dead, bag) {
    var view = board(700, 408);
    view.c.className = 'mini-stage pool-felt';
    view.ctx.imageSmoothingEnabled = true;
    var name = opts.name || 'Dutch';
    var skill = typeof opts.skill === 'number' ? opts.skill : 0.48;
    var R = 10;
    var left = 50;
    var right = 650;
    var top = 64;
    var bot = 346;
    var midX = (left + right) / 2;
    var midY = (top + bot) / 2;
    var headX = left + (right - left) * 0.25;
    var footX = left + (right - left) * 0.75;
    var pockets = [
      { x: left, y: top, name: 'top head' },
      { x: midX, y: top - 6, name: 'top side' },
      { x: right, y: top, name: 'top foot' },
      { x: left, y: bot, name: 'bottom head' },
      { x: midX, y: bot + 6, name: 'bottom side' },
      { x: right, y: bot, name: 'bottom foot' }
    ];
    var COLORS = {
      1: '#e2c31a', 2: '#1d4e9c', 3: '#d02323', 4: '#6a2a9a',
      5: '#e07a14', 6: '#1d7a3a', 7: '#7a2218',
      9: '#e2c31a', 10: '#1d4e9c', 11: '#d02323', 12: '#6a2a9a',
      13: '#e07a14', 14: '#1d7a3a', 15: '#7a2218'
    };
    var cue = {
      x: (left + headX) / 2, y: midY, vx: 0, vy: 0,
      n: 0, group: 'cue', color: '#f7f3ea', alive: true, english: 0, shotAim: 0
    };
    var balls = [cue];
    var suit = { you: null, them: null };
    var openTable = true;
    var breakShot = true;
    var kitchenOnly = true;
    var ballInHand = true;
    var youMade = 0;
    var turn = 'you';
    var mode = 'hand';
    var aim = 0;
    var spinX = 0;
    var spinY = 0;
    var holding = false;
    var pull = 0;
    var pause = 0;
    var rollT = 0;
    var shotLive = false;
    var scratched = false;
    var pottedNow = [];
    var firstHit = null;
    var railAfter = false;
    var called = null;
    var eightPocket = null;
    var shootingEight = false;
    var shotNeed = 'any';
    var breakWas = true;
    var npcPower = 0.6;
    var npcCalled = null;
    var banner = 'Place the cue behind the line.';
    var bannerT = 2.4;
    var felt = null;

    function rackBalls() {
      var solids = shuffle([1, 2, 3, 4, 5, 6, 7]);
      var stripes = shuffle([9, 10, 11, 12, 13, 14, 15]);
      var slots = [];
      var r;
      var c;
      var dx = R * Math.sqrt(3) + 0.5;
      var dy = R * 2 + 0.5;
      for (r = 0; r < 5; r++) {
        for (c = 0; c <= r; c++) {
          slots.push({
            r: r,
            c: c,
            x: footX + r * dx,
            y: midY + (c - r / 2) * dy
          });
        }
      }
      var used = {};
      function take(slot, n, group) {
        used[slot.r + ':' + slot.c] = true;
        balls.push({
          x: slot.x, y: slot.y, vx: 0, vy: 0,
          n: n, group: group, color: n === 8 ? '#141414' : COLORS[n],
          alive: true, english: 0, shotAim: 0
        });
      }
      var eightSlot = null;
      var cornerA = null;
      var cornerB = null;
      var i;
      for (i = 0; i < slots.length; i++) {
        if (slots[i].r === 2 && slots[i].c === 1) eightSlot = slots[i];
        if (slots[i].r === 4 && slots[i].c === 0) cornerA = slots[i];
        if (slots[i].r === 4 && slots[i].c === 4) cornerB = slots[i];
      }
      take(eightSlot, 8, 'eight');
      if (Math.random() < 0.5) {
        take(cornerA, solids.pop(), 'solid');
        take(cornerB, stripes.pop(), 'stripe');
      } else {
        take(cornerA, stripes.pop(), 'stripe');
        take(cornerB, solids.pop(), 'solid');
      }
      var rest = [];
      solids.forEach(function (n) { rest.push({ n: n, group: 'solid' }); });
      stripes.forEach(function (n) { rest.push({ n: n, group: 'stripe' }); });
      rest = shuffle(rest);
      for (i = 0; i < slots.length; i++) {
        var s = slots[i];
        if (used[s.r + ':' + s.c]) continue;
        var spec = rest.pop();
        take(s, spec.n, spec.group);
      }
    }
    rackBalls();

    function paintFelt() {
      var w = Math.ceil(right - left);
      var h = Math.ceil(bot - top);
      var c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      var g = c.getContext('2d');
      g.fillStyle = '#0c6a3a';
      g.fillRect(0, 0, w, h);
      var x;
      var y;
      for (y = 0; y < h; y += 3) {
        for (x = 0; x < w; x += 3) {
          var n = (x * 13 + y * 7) % 19;
          if (n > 15) g.fillStyle = 'rgba(255,255,255,0.045)';
          else if (n < 3) g.fillStyle = 'rgba(0,0,0,0.07)';
          else continue;
          g.fillRect(x, y, 3, 2);
        }
      }
      var rad = g.createRadialGradient(w * 0.5, h * 0.46, 30, w * 0.5, h * 0.5, w * 0.62);
      rad.addColorStop(0, 'rgba(255,244,210,0.13)');
      rad.addColorStop(1, 'rgba(0,20,8,0.38)');
      g.fillStyle = rad;
      g.fillRect(0, 0, w, h);
      felt = c;
    }
    paintFelt();

    var status = statusLine(host, 'Place the cue in the kitchen, then break against ' + name + '.');
    host.appendChild(view.c);
    host.appendChild(el('p', {
      class: 'stat-line',
      text: 'Eight-ball. Hit your ball first. A legal pot keeps the table. Scratch, no hit, the wrong ball first, the other suit in a pocket, or no rail is ball in hand. The eight is last, in the pocket your aim calls. Eight early, or a scratch on it, loses.'
    }));
    host.appendChild(el('p', {
      class: 'stat-line',
      text: 'A/D or arrows aim. Hold space, Enter, or the mouse to draw, then let go. Z/X side english. F follows, V draws. Click places the cue when it is in hand.'
    }));

    function endRack(playerWins, why) {
      finish({
        perfect: youMade + (playerWins ? 1 : 0),
        total: 8,
        win: !!playerWins,
        note: playerWins
          ? 'You clear the rack. The eight drops.'
          : (name + ' takes the rack.' + (why ? (' ' + why) : ''))
      });
    }

    function other(side) { return side === 'you' ? 'them' : 'you'; }

    function countGroup(g) {
      var n = 0;
      var i;
      for (i = 0; i < balls.length; i++) {
        if (balls[i].alive && balls[i].group === g) n += 1;
      }
      return n;
    }

    function legalNeed(side) {
      if (breakShot) return 'any';
      if (openTable || !suit[side]) return 'open';
      if (countGroup(suit[side]) === 0) return 'eight';
      return suit[side];
    }

    function isLegalFirst(ball, need) {
      if (!ball || ball.group === 'cue') return false;
      if (need === 'any') return true;
      if (need === 'open') return ball.group === 'solid' || ball.group === 'stripe';
      if (need === 'eight') return ball.group === 'eight';
      return ball.group === need;
    }

    /* A pocketed object ball that is not the group required at the stroke.
       Open table and the break have no suit yet, so either color is legal. */
    function pottedWrong(objs, need) {
      if (need === 'any' || need === 'open') return false;
      var i;
      for (i = 0; i < objs.length; i++) {
        if (objs[i].group !== need) return true;
      }
      return false;
    }

    function targetsFor(side) {
      var need = legalNeed(side);
      var list = [];
      var i;
      for (i = 0; i < balls.length; i++) {
        var b = balls[i];
        if (!b.alive || b.group === 'cue') continue;
        if (need === 'any' || need === 'open') {
          if (b.group === 'solid' || b.group === 'stripe' || (need === 'any' && b.group === 'eight')) list.push(b);
        } else if (b.group === need) list.push(b);
      }
      return list;
    }

    function scoreText() {
      if (openTable) return 'Table is open.';
      var yNeed = countGroup(suit.you);
      var tNeed = countGroup(suit.them);
      return 'You ' + (yNeed ? (suit.you + ' ' + yNeed) : 'on the eight')
        + '. ' + name + ' ' + (tNeed ? (suit.them + ' ' + tNeed) : 'on the eight') + '.';
    }

    function local(ev) {
      var rect = view.c.getBoundingClientRect();
      return {
        x: (ev.clientX - rect.left) * (view.w / Math.max(1, rect.width)),
        y: (ev.clientY - rect.top) * (view.h / Math.max(1, rect.height))
      };
    }

    function clearOf(x, y, ignore) {
      var i;
      var min = (R * 2 + 1) * (R * 2 + 1);
      for (i = 0; i < balls.length; i++) {
        var b = balls[i];
        if (!b.alive || b === ignore) continue;
        var dx = b.x - x;
        var dy = b.y - y;
        if (dx * dx + dy * dy < min) return false;
      }
      if (inPocketMouth(x, y)) return false;
      return true;
    }

    function gapX(x) {
      return x < left + 20 || x > right - 20 || Math.abs(x - midX) < 18;
    }

    function gapY(y) {
      return y < top + 20 || y > bot - 20;
    }

    function inPocketMouth(x, y) {
      var i;
      for (i = 0; i < pockets.length; i++) {
        var dx = x - pockets[i].x;
        var dy = y - pockets[i].y;
        if (dx * dx + dy * dy < 18 * 18) return true;
      }
      return false;
    }

    function sink(ball, pocket) {
      if (!ball.alive) return;
      ball.alive = false;
      ball.vx = 0;
      ball.vy = 0;
      if (ball.group === 'cue') scratched = true;
      else {
        pottedNow.push(ball);
        if (ball.group === 'eight') eightPocket = pocket;
      }
    }

    function anyMoving() {
      var i;
      for (i = 0; i < balls.length; i++) {
        var b = balls[i];
        if (!b.alive) continue;
        if (b.vx * b.vx + b.vy * b.vy > 36) return true;
      }
      return false;
    }

    function collide(a, b) {
      if (!a.alive || !b.alive) return;
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      var min = R * 2;
      var d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 < 0.01) return;
      var d = Math.sqrt(d2);
      var nx = dx / d;
      var ny = dy / d;
      var overlap = min - d;
      a.x -= nx * overlap * 0.5;
      a.y -= ny * overlap * 0.5;
      b.x += nx * overlap * 0.5;
      b.y += ny * overlap * 0.5;
      var rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel < 0) return;
      a.vx -= rel * nx;
      a.vy -= rel * ny;
      b.vx += rel * nx;
      b.vy += rel * ny;
      var cueBall = a.group === 'cue' ? a : (b.group === 'cue' ? b : null);
      var otherBall = cueBall === a ? b : (cueBall === b ? a : null);
      if (cueBall && otherBall && !firstHit) firstHit = otherBall;
      if (cueBall && cueBall.english) {
        cueBall.vx += Math.cos(cueBall.shotAim) * cueBall.english * 120;
        cueBall.vy += Math.sin(cueBall.shotAim) * cueBall.english * 120;
        cueBall.english = 0;
      }
    }

    function sim(dt) {
      var steps = 8;
      var s;
      var h = dt / steps;
      for (s = 0; s < steps; s++) {
        var i;
        var j;
        var hitRail = false;
        for (i = 0; i < balls.length; i++) {
          var b = balls[i];
          if (!b.alive) continue;
          b.x += b.vx * h;
          b.y += b.vy * h;
          var p;
          var sunk = false;
          var nearHole = false;
          for (p = 0; p < pockets.length; p++) {
            var dx = b.x - pockets[p].x;
            var dy = b.y - pockets[p].y;
            var d = Math.sqrt(dx * dx + dy * dy);
            if (d < 15) {
              sink(b, pockets[p]);
              sunk = true;
              break;
            }
            if (d < 24 && d > 0.01) {
              var toward = (pockets[p].x - b.x) * b.vx + (pockets[p].y - b.y) * b.vy;
              if (toward > 0) {
                nearHole = true;
                b.vx += (pockets[p].x - b.x) / d * 720 * h;
                b.vy += (pockets[p].y - b.y) / d * 720 * h;
              }
            }
          }
          if (sunk || !b.alive) continue;
          if (!gapY(b.y)) {
            if (b.x < left + R) { b.x = left + R; b.vx = Math.abs(b.vx) * 0.86; hitRail = true; }
            if (b.x > right - R) { b.x = right - R; b.vx = -Math.abs(b.vx) * 0.86; hitRail = true; }
          }
          if (!gapX(b.x)) {
            if (b.y < top + R) { b.y = top + R; b.vy = Math.abs(b.vy) * 0.86; hitRail = true; }
            if (b.y > bot - R) { b.y = bot - R; b.vy = -Math.abs(b.vy) * 0.86; hitRail = true; }
          }
          if (b.x < left - 10 || b.x > right + 10 || b.y < top - 10 || b.y > bot + 10) {
            var closest = 1e9;
            var pi;
            for (pi = 0; pi < pockets.length; pi++) {
              var pdx = b.x - pockets[pi].x;
              var pdy = b.y - pockets[pi].y;
              var pd = pdx * pdx + pdy * pdy;
              if (pd < closest) closest = pd;
            }
            if (closest > 26 * 26) {
              if (b.x < left + R) { b.x = left + R; b.vx = Math.abs(b.vx); }
              if (b.x > right - R) { b.x = right - R; b.vx = -Math.abs(b.vx); }
              if (b.y < top + R) { b.y = top + R; b.vy = Math.abs(b.vy); }
              if (b.y > bot - R) { b.y = bot - R; b.vy = -Math.abs(b.vy); }
            }
          }
          var drag = Math.exp(-1.15 * h);
          b.vx *= drag;
          b.vy *= drag;
          if (!nearHole && b.vx * b.vx + b.vy * b.vy < 22) { b.vx = 0; b.vy = 0; }
        }
        for (i = 0; i < balls.length; i++) {
          for (j = i + 1; j < balls.length; j++) collide(balls[i], balls[j]);
        }
        if (hitRail && firstHit) railAfter = true;
      }
    }

    function ballEight() {
      var i;
      for (i = 0; i < balls.length; i++) {
        if (balls[i].group === 'eight') return balls[i];
      }
      return null;
    }

    function spotEight() {
      var eight = ballEight();
      if (!eight) return;
      var x = footX;
      var y = midY;
      var guard = 0;
      while (!clearOf(x, y, eight) && guard < 24) {
        x -= R * 2;
        if (x < headX) { x = footX; y += R * 2; }
        guard += 1;
      }
      eight.alive = true;
      eight.x = x;
      eight.y = y;
      eight.vx = 0;
      eight.vy = 0;
    }

    function parkCue(x, y) {
      cue.alive = true;
      cue.vx = 0;
      cue.vy = 0;
      cue.english = 0;
      cue.x = x;
      cue.y = y;
      var guard = 0;
      while (!clearOf(cue.x, cue.y, cue) && guard < 12) {
        cue.y += 12;
        if (cue.y > bot - 16) { cue.y = top + 16; cue.x += 8; }
        guard += 1;
      }
    }

    function clampCue(x, y) {
      var minX = left + R + 2;
      var maxX = kitchenOnly ? headX - R - 1 : right - R - 2;
      var minY = top + R + 2;
      var maxY = bot - R - 2;
      if (x < minX) x = minX;
      if (x > maxX) x = maxX;
      if (y < minY) y = minY;
      if (y > maxY) y = maxY;
      return { x: x, y: y };
    }

    function aimCast() {
      var dx = Math.cos(aim);
      var dy = Math.sin(aim);
      var best = null;
      var bestT = 520;
      var i;
      for (i = 0; i < balls.length; i++) {
        var b = balls[i];
        if (!b.alive || b === cue) continue;
        var fx = b.x - cue.x;
        var fy = b.y - cue.y;
        var proj = fx * dx + fy * dy;
        if (proj <= 0) continue;
        var perp2 = fx * fx + fy * fy - proj * proj;
        var rad = R * 2;
        if (perp2 > rad * rad) continue;
        var t = proj - Math.sqrt(Math.max(0, rad * rad - perp2));
        if (t > 0 && t < bestT) { bestT = t; best = b; }
      }
      return { ball: best, t: bestT, dx: dx, dy: dy };
    }

    function callForEight() {
      var cast = aimCast();
      if (!cast.ball || cast.ball.group !== 'eight') return null;
      var gx = cue.x + cast.dx * cast.t;
      var gy = cue.y + cast.dy * cast.t;
      var ox = cast.ball.x - gx;
      var oy = cast.ball.y - gy;
      var len = Math.sqrt(ox * ox + oy * oy) || 1;
      ox /= len;
      oy /= len;
      var best = null;
      var bestD = 36;
      var i;
      for (i = 0; i < pockets.length; i++) {
        var p = pockets[i];
        var along = (p.x - cast.ball.x) * ox + (p.y - cast.ball.y) * oy;
        if (along < 10) continue;
        var perp = Math.abs((p.x - cast.ball.x) * oy - (p.y - cast.ball.y) * ox);
        if (perp < bestD) { bestD = perp; best = p; }
      }
      return best;
    }

    function segClear(x1, y1, x2, y2, ignore, pad) {
      var dx = x2 - x1;
      var dy = y2 - y1;
      var len2 = dx * dx + dy * dy;
      if (len2 < 1) return true;
      var i;
      for (i = 0; i < balls.length; i++) {
        var b = balls[i];
        if (!b.alive || b === ignore) continue;
        var t = ((b.x - x1) * dx + (b.y - y1) * dy) / len2;
        if (t < 0.04 || t > 0.96) continue;
        var px = x1 + dx * t;
        var py = y1 + dy * t;
        var ex = b.x - px;
        var ey = b.y - py;
        var need = R + pad;
        if (ex * ex + ey * ey < need * need) return false;
      }
      return true;
    }

    function lineUpNpc() {
      if (!cue.alive) return false;
      if (breakShot) {
        aim = Math.atan2(midY - cue.y, footX - cue.x) + (Math.random() - 0.5) * (1 - skill) * 0.2;
        npcPower = 0.82 + skill * 0.12;
        npcCalled = null;
        return true;
      }
      var list = targetsFor(turn);
      if (!list.length) return false;
      var bestScore = -1e9;
      var bestAim = 0;
      var bestPocket = null;
      var bestPower = 0.55;
      var found = false;
      list.forEach(function (ball) {
        pockets.forEach(function (p) {
          var dx = ball.x - p.x;
          var dy = ball.y - p.y;
          var len = Math.sqrt(dx * dx + dy * dy) || 1;
          var gx = ball.x + (dx / len) * (R * 2);
          var gy = ball.y + (dy / len) * (R * 2);
          if (gx < left + R || gx > right - R || gy < top + R || gy > bot - R) return;
          if (!segClear(cue.x, cue.y, gx, gy, ball, R * 0.95)) return;
          if (!segClear(ball.x, ball.y, p.x, p.y, ball, R * 0.65)) return;
          var dist = Math.sqrt((cue.x - gx) * (cue.x - gx) + (cue.y - gy) * (cue.y - gy));
          var toBall = Math.atan2(ball.y - cue.y, ball.x - cue.x);
          var potAng = Math.atan2(p.y - ball.y, p.x - ball.x);
          var cut = Math.abs(Math.atan2(Math.sin(toBall - potAng), Math.cos(toBall - potAng)));
          var score = 900 - dist * 0.55 - len * 0.35 - cut * 220;
          if (score > bestScore) {
            found = true;
            bestScore = score;
            bestAim = Math.atan2(gy - cue.y, gx - cue.x);
            bestPocket = p;
            bestPower = Math.max(0.36, Math.min(0.92, 0.32 + len / 640 + dist / 980));
          }
        });
      });
      if (!found) {
        var ball = list[0];
        var bestD = 1e9;
        list.forEach(function (b) {
          var d = (b.x - cue.x) * (b.x - cue.x) + (b.y - cue.y) * (b.y - cue.y);
          if (d < bestD) { bestD = d; ball = b; }
        });
        aim = Math.atan2(ball.y - cue.y, ball.x - cue.x) + (Math.random() - 0.5) * 0.35;
        npcPower = 0.48;
        npcCalled = null;
        return true;
      }
      var wobble = (1 - skill) * 0.42;
      if (Math.random() > skill + 0.2) wobble += 0.18;
      if (bestScore < 250) wobble *= 1.35;
      aim = bestAim + (Math.random() - 0.5) * wobble;
      npcPower = bestPower;
      npcCalled = bestPocket;
      return true;
    }

    function placeNpcCue() {
      if (kitchenOnly || breakShot) {
        parkCue((left + headX) / 2, midY);
        return;
      }
      var list = targetsFor('them');
      var best = null;
      list.forEach(function (ball) {
        pockets.forEach(function (p) {
          var dx = ball.x - p.x;
          var dy = ball.y - p.y;
          var len = Math.sqrt(dx * dx + dy * dy) || 1;
          var gx = ball.x + (dx / len) * (R * 2 + 36);
          var gy = ball.y + (dy / len) * (R * 2 + 36);
          if (gx < left + R + 4 || gx > right - R - 4 || gy < top + R + 4 || gy > bot - R - 4) return;
          if (!clearOf(gx, gy, cue)) return;
          var score = -len;
          if (!best || score > best.score) best = { x: gx, y: gy, score: score };
        });
      });
      if (best) parkCue(best.x, best.y);
      else parkCue(midX, midY);
    }

    function beginNpc() {
      mode = 'npc';
      pause = 0.7;
      if (ballInHand) {
        placeNpcCue();
        ballInHand = false;
      }
      if (!lineUpNpc()) {
        turn = 'you';
        mode = 'aim';
        status.textContent = 'Your shot. ' + scoreText();
        return;
      }
      status.textContent = name + ' is on the cue. ' + scoreText();
    }

    function launch(pwr, bare) {
      if (dead() || !cue.alive) return;
      if (mode !== 'aim' && mode !== 'npc') return;
      var side = bare ? 0 : spinX;
      var follow = bare ? 0 : spinY;
      var spd = 260 + Math.max(0, Math.min(1, pwr)) * 920;
      cue.vx = Math.cos(aim) * spd - Math.sin(aim) * side * 80;
      cue.vy = Math.sin(aim) * spd + Math.cos(aim) * side * 80;
      cue.english = follow;
      cue.shotAim = aim;
      /* Freeze the legal group at the stroke. Settle runs after the ball is
         already off the table, so the last of a suit would look like the eight. */
      shotNeed = legalNeed(turn);
      shootingEight = shotNeed === 'eight';
      breakWas = breakShot;
      if (turn === 'them' && shootingEight) called = npcCalled;
      else if (shootingEight) called = callForEight();
      else called = null;
      pottedNow = [];
      firstHit = null;
      railAfter = false;
      scratched = false;
      eightPocket = null;
      shotLive = true;
      rollT = 0;
      mode = 'roll';
      holding = false;
      pull = 0;
      ballInHand = false;
    }

    function settle() {
      if (!shotLive) return;
      shotLive = false;
      var shooter = turn;
      var objs = [];
      var eightHit = false;
      var i;
      for (i = 0; i < pottedNow.length; i++) {
        if (pottedNow[i].group === 'eight') eightHit = true;
        else objs.push(pottedNow[i]);
      }
      var foul = null;
      if (scratched) foul = 'scratch';
      else if (!firstHit) foul = 'miss';
      else if (!isLegalFirst(firstHit, shotNeed)) foul = 'wrong';
      else if (pottedWrong(objs, shotNeed)) foul = 'color';
      else if (!objs.length && !eightHit && !railAfter) foul = 'rail';

      if (eightHit && breakWas) {
        spotEight();
        eightHit = false;
      }

      if (eightHit && !breakWas) {
        var calledOk = !!(called && eightPocket === called);
        var shooterWins = shootingEight && !foul && calledOk;
        var playerWins = shooter === 'you' ? shooterWins : !shooterWins;
        var why = !shootingEight ? 'The eight went early.'
          : (scratched ? 'Scratch on the eight.' : (!calledOk ? 'The eight missed the call.' : ''));
        endRack(playerWins, why);
        return;
      }

      if (foul) {
        kitchenOnly = !!breakWas;
        ballInHand = true;
        breakShot = false;
        turn = other(shooter);
        var whyF = foul === 'scratch' ? 'Scratch.'
          : foul === 'miss' ? 'No ball hit.'
          : foul === 'wrong' ? 'Wrong ball first.'
          : foul === 'color' ? 'Wrong color down.'
          : 'No rail after contact.';
        banner = whyF;
        bannerT = 1.6;
        if (turn === 'you') {
          var spot = clampCue(kitchenOnly ? (left + headX) / 2 : midX, midY);
          parkCue(spot.x, spot.y);
          mode = 'hand';
          status.textContent = whyF + ' Ball in hand' + (kitchenOnly ? ' in the kitchen.' : '.');
        } else {
          status.textContent = whyF + ' ' + name + ' has ball in hand.';
          beginNpc();
        }
        return;
      }

      var kept = false;
      if (openTable && !breakWas && objs.length) {
        var solids = 0;
        var stripes = 0;
        for (i = 0; i < objs.length; i++) {
          if (objs[i].group === 'solid') solids += 1;
          else if (objs[i].group === 'stripe') stripes += 1;
        }
        if (solids && !stripes) {
          suit[shooter] = 'solid';
          suit[other(shooter)] = 'stripe';
          openTable = false;
          kept = true;
        } else if (stripes && !solids) {
          suit[shooter] = 'stripe';
          suit[other(shooter)] = 'solid';
          openTable = false;
          kept = true;
        } else if (solids && stripes) kept = true;
      } else if (objs.length) {
        if (breakWas || !suit[shooter]) kept = true;
        else {
          for (i = 0; i < objs.length; i++) {
            if (objs[i].group === suit[shooter]) kept = true;
          }
        }
      }

      if (shooter === 'you') youMade += objs.length;
      breakShot = false;
      ballInHand = false;
      kitchenOnly = false;
      if (kept) {
        status.textContent = (shooter === 'you' ? 'Ball down. Still you. ' : (name + ' stays up. ')) + scoreText();
        banner = shooter === 'you' ? 'Ball down' : (name + ' pots');
        bannerT = 1.1;
        if (shooter === 'you') mode = 'aim';
        else beginNpc();
        return;
      }
      turn = other(shooter);
      if (turn === 'you') {
        mode = 'aim';
        status.textContent = 'Your shot. ' + scoreText();
      } else beginNpc();
    }

    function confirmPlace() {
      var spot = clampCue(cue.x, cue.y);
      cue.x = spot.x;
      cue.y = spot.y;
      if (!clearOf(cue.x, cue.y, cue)) {
        status.textContent = 'The cue is sitting on a ball. Nudge it clear.';
        return;
      }
      ballInHand = false;
      mode = 'aim';
      status.textContent = (breakShot ? 'Break. ' : 'Your shot. ') + scoreText();
    }

    function nudgeHand(dx, dy) {
      var spot = clampCue(cue.x + dx, cue.y + dy);
      cue.x = spot.x;
      cue.y = spot.y;
    }

    listen(view.c, 'pointermove', function (e) {
      if (dead() || mode === 'roll' || mode === 'npc') return;
      var pt = local(e);
      if (mode === 'hand') {
        var placed = clampCue(pt.x, pt.y);
        cue.x = placed.x;
        cue.y = placed.y;
        return;
      }
      aim = Math.atan2(pt.y - cue.y, pt.x - cue.x);
    }, bag);
    listen(view.c, 'pointerdown', function (e) {
      if (dead()) return;
      var pt = local(e);
      if (mode === 'hand') {
        var placed = clampCue(pt.x, pt.y);
        cue.x = placed.x;
        cue.y = placed.y;
        confirmPlace();
        return;
      }
      if (mode !== 'aim') return;
      aim = Math.atan2(pt.y - cue.y, pt.x - cue.x);
      holding = true;
      pull = 0.16;
    }, bag);
    listen(window, 'pointerup', function () {
      if (dead() || !holding) return;
      holding = false;
      launch(Math.max(0.22, pull));
    }, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      var k = e.key;
      if (mode === 'hand') {
        if (k === 'a' || k === 'A' || k === 'ArrowLeft') nudgeHand(-8, 0);
        else if (k === 'd' || k === 'D' || k === 'ArrowRight') nudgeHand(8, 0);
        else if (k === 'w' || k === 'W' || k === 'ArrowUp') nudgeHand(0, -8);
        else if (k === 's' || k === 'S' || k === 'ArrowDown') nudgeHand(0, 8);
        else if (k === ' ' || k === 'Enter') confirmPlace();
        else return;
        e.preventDefault();
        return;
      }
      if (e.repeat) return;
      if (k === 'a' || k === 'A' || k === 'ArrowLeft') { aim -= 0.08; e.preventDefault(); }
      else if (k === 'd' || k === 'D' || k === 'ArrowRight') { aim += 0.08; e.preventDefault(); }
      else if (k === 'w' || k === 'W' || k === 'ArrowUp') { aim -= 0.035; e.preventDefault(); }
      else if (k === 's' || k === 'S' || k === 'ArrowDown') { aim += 0.035; e.preventDefault(); }
      else if (k === 'z' || k === 'Z' || k === 'n' || k === 'N') { spinX = Math.max(-1, spinX - 0.5); e.preventDefault(); }
      else if (k === 'x' || k === 'X' || k === 'm' || k === 'M') { spinX = Math.min(1, spinX + 0.5); e.preventDefault(); }
      else if (k === 'f' || k === 'F' || k === 'o' || k === 'O') { spinY = Math.min(1, spinY + 0.5); e.preventDefault(); }
      else if (k === 'v' || k === 'V' || k === 'l' || k === 'L') { spinY = Math.max(-1, spinY - 0.5); e.preventDefault(); }
      else if ((k === ' ' || k === 'Enter') && mode === 'aim') {
        e.preventDefault();
        holding = true;
        pull = 0.16;
      }
    }, bag);
    listen(window, 'keyup', function (e) {
      if (dead() || typing(e) || !holding) return;
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      holding = false;
      launch(Math.max(0.22, pull));
    }, bag);

    loop(function (dt) {
      if (dead()) return;
      if (mode === 'roll') {
        rollT += dt;
        sim(Math.min(dt, 0.05));
        if (!anyMoving() || rollT > 9) {
          for (i = 0; i < balls.length; i++) { balls[i].vx = 0; balls[i].vy = 0; }
          settle();
        }
      } else if (mode === 'npc') {
        pause -= dt;
        if (pause <= 0) launch(npcPower, true);
      } else if (holding && mode === 'aim') {
        pull = Math.min(1, pull + dt * 0.7);
      }
      if (bannerT > 0) bannerT -= dt;
      var ctx = view.ctx;
      var i;
      ctx.clearRect(0, 0, view.w, view.h);
      ctx.fillStyle = '#120c09';
      ctx.fillRect(0, 0, view.w, view.h);
      roundRect(ctx, 18, 34, view.w - 36, bot - top + 56, 18);
      ctx.fillStyle = '#5c3218';
      ctx.fill();
      ctx.save();
      roundRect(ctx, 18, 34, view.w - 36, bot - top + 56, 18);
      ctx.clip();
      ctx.strokeStyle = 'rgba(90, 48, 22, 0.55)';
      ctx.lineWidth = 2;
      for (i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.moveTo(18, 48 + i * 22);
        ctx.lineTo(view.w - 18, 40 + i * 22);
        ctx.stroke();
      }
      ctx.restore();
      roundRect(ctx, 18, 34, view.w - 36, bot - top + 56, 18);
      ctx.strokeStyle = '#2a140c';
      ctx.lineWidth = 5;
      ctx.stroke();
      roundRect(ctx, left - 14, top - 14, right - left + 28, bot - top + 28, 12);
      ctx.fillStyle = '#8d552c';
      ctx.fill();
      roundRect(ctx, left - 8, top - 8, right - left + 16, bot - top + 16, 8);
      ctx.fillStyle = '#0a3d24';
      ctx.fill();
      if (felt) ctx.drawImage(felt, left, top, right - left, bot - top);
      if (mode === 'hand' && kitchenOnly) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(left, top, headX - left, bot - top);
      }
      ctx.strokeStyle = 'rgba(240,230,216,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(headX, top + 1);
      ctx.lineTo(headX, bot - 1);
      ctx.stroke();
      ctx.fillStyle = 'rgba(240,230,216,0.75)';
      ctx.beginPath();
      ctx.arc(footX, midY, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f3e6c8';
      [0.18, 0.32, 0.68, 0.82].forEach(function (t) {
        var mx = left + (right - left) * t;
        diamond(ctx, mx, top - 11);
        diamond(ctx, mx, bot + 11);
      });
      diamond(ctx, left - 11, midY);
      diamond(ctx, right + 11, midY);
      var liveCall = null;
      if ((mode === 'aim' || mode === 'npc') && legalNeed(turn) === 'eight') {
        liveCall = mode === 'npc' ? npcCalled : callForEight();
      }
      for (i = 0; i < pockets.length; i++) drawPocket(ctx, pockets[i], liveCall === pockets[i]);
      if ((mode === 'aim' || mode === 'npc') && cue.alive) drawAim(ctx);
      if (mode === 'hand' && cue.alive) {
        ctx.save();
        ctx.strokeStyle = '#ffcc00';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cue.x, cue.y, R + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (!breakShot && !openTable && (mode === 'aim' || mode === 'npc')) {
        var legal = targetsFor(turn);
        ctx.strokeStyle = 'rgba(255,204,0,0.75)';
        ctx.lineWidth = 1;
        for (i = 0; i < legal.length; i++) {
          ctx.beginPath();
          ctx.arc(legal[i].x, legal[i].y, R + 3, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      for (i = 0; i < balls.length; i++) {
        if (balls[i].alive) drawBall(ctx, balls[i]);
      }
      if (bannerT > 0 && banner) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, bannerT));
        ctx.fillStyle = '#ffcc00';
        ctx.font = '700 18px "Pixelify Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(banner, view.w / 2, top + 22);
        ctx.restore();
      }
      ctx.textBaseline = 'top';
      ctx.font = '700 15px "Pixelify Sans", sans-serif';
      ctx.fillStyle = turn === 'you' && mode !== 'roll' ? '#ffcc00' : '#f0e6d8';
      ctx.textAlign = 'left';
      ctx.fillText('You' + (suit.you ? (' · ' + suit.you) : ' · open'), 24, 8);
      ctx.textAlign = 'right';
      ctx.fillStyle = turn === 'them' && mode !== 'roll' ? '#ffcc00' : '#f0e6d8';
      ctx.fillText(name + (suit.them ? (' · ' + suit.them) : ' · open'), view.w - 24, 8);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f0e6d8';
      var midLabel = '';
      if (liveCall) midLabel = 'Calling ' + liveCall.name;
      else if ((mode === 'aim' || mode === 'npc') && legalNeed(turn) === 'eight') midLabel = 'Aim the eight at a pocket';
      else if (mode === 'hand') midLabel = kitchenOnly ? 'Kitchen' : 'Ball in hand';
      else if (mode === 'roll') midLabel = 'Rolling';
      else if (breakShot && mode === 'aim') midLabel = 'Break';
      if (midLabel) ctx.fillText(midLabel, view.w / 2, 8);
      var bx = 24;
      var by = view.h - 22;
      roundRect(ctx, bx, by, 220, 12, 4);
      ctx.fillStyle = '#1a120c';
      ctx.fill();
      if (mode === 'aim' && pull > 0) {
        var grd = ctx.createLinearGradient(bx, by, bx + 220, by);
        grd.addColorStop(0, '#1d7a3a');
        grd.addColorStop(0.65, '#e2c31a');
        grd.addColorStop(1, '#d02323');
        ctx.fillStyle = grd;
        roundRect(ctx, bx, by, Math.max(4, 220 * pull), 12, 4);
        ctx.fill();
      }
      ctx.fillStyle = '#f0e6d8';
      ctx.font = '12px "Pixelify Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(holding ? 'Power' : 'Draw', bx + 228, by + 6);
      var ex = view.w - 36;
      var ey = view.h - 18;
      ctx.strokeStyle = '#f0e6d8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ex, ey, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#c94a4a';
      ctx.beginPath();
      ctx.arc(ex + spinX * 6, ey - spinY * 6, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a89888';
      ctx.textAlign = 'right';
      ctx.fillText('English', ex - 16, ey);
    }, dead, bag);

    function roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function diamond(ctx, x, y) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-2.3, -2.3, 4.6, 4.6);
      ctx.restore();
    }

    function drawPocket(ctx, p, hot) {
      ctx.fillStyle = '#3a2216';
      ctx.beginPath();
      ctx.arc(p.x, p.y, hot ? 18 : 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a0c08';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hot ? '#e8c040' : '#07060a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, hot ? 11 : 10, 0, Math.PI * 2);
      ctx.fill();
      if (hot) {
        ctx.strokeStyle = '#fff4c4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function drawAim(ctx) {
      var cast = aimCast();
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.setLineDash([2, 5]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cue.x, cue.y);
      if (cast.ball) ctx.lineTo(cue.x + cast.dx * cast.t, cue.y + cast.dy * cast.t);
      else ctx.lineTo(cue.x + cast.dx * 190, cue.y + cast.dy * 190);
      ctx.stroke();
      ctx.setLineDash([]);
      if (cast.ball) {
        var gx = cue.x + cast.dx * cast.t;
        var gy = cue.y + cast.dy * cast.t;
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.arc(gx, gy, R, 0, Math.PI * 2);
        ctx.stroke();
      }
      var back = R + 4 + (mode === 'aim' ? pull * 42 : 8);
      var tx = cue.x - Math.cos(aim) * back;
      var ty = cue.y - Math.sin(aim) * back;
      var stick = 170;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#d7b07a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(tx - Math.cos(aim) * stick, ty - Math.sin(aim) * stick);
      ctx.lineTo(tx - Math.cos(aim) * 16, ty - Math.sin(aim) * 16);
      ctx.stroke();
      ctx.strokeStyle = '#f7f4ee';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(tx - Math.cos(aim) * 16, ty - Math.sin(aim) * 16);
      ctx.lineTo(tx - Math.cos(aim) * 3, ty - Math.sin(aim) * 3);
      ctx.stroke();
      ctx.fillStyle = '#2a6fbf';
      ctx.beginPath();
      ctx.arc(tx, ty, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawBall(ctx, b) {
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(b.x + 2, b.y + 4, R * 0.9, R * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(b.x, b.y, R, 0, Math.PI * 2);
      ctx.fillStyle = b.group === 'stripe' ? '#f6f3ec' : b.color;
      ctx.fill();
      if (b.group === 'stripe') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(b.x, b.y, R, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x - R - 1, b.y - R - 1, R * 2 + 2, R * 0.38);
        ctx.fillRect(b.x - R - 1, b.y + R * 0.4, R * 2 + 2, R * 0.7);
        ctx.restore();
      }
      var shine = ctx.createRadialGradient(b.x - 3, b.y - 4, 1, b.x, b.y, R);
      shine.addColorStop(0, 'rgba(255,255,255,0.72)');
      shine.addColorStop(0.28, 'rgba(255,255,255,0.05)');
      shine.addColorStop(1, 'rgba(0,0,0,0.32)');
      ctx.fillStyle = shine;
      ctx.beginPath();
      ctx.arc(b.x, b.y, R, 0, Math.PI * 2);
      ctx.fill();
      if (b.n) {
        ctx.fillStyle = b.group === 'eight' ? '#f7f4ee' : '#f7f4ee';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.n > 9 ? 4.6 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a120c';
        ctx.font = '700 ' + (b.n > 9 ? '7px' : '8px') + ' sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(b.n), b.x, b.y + 0.4);
      }
      if (b.group === 'cue') {
        ctx.fillStyle = '#c94a4a';
        ctx.beginPath();
        ctx.arc(b.x + spinX * 3.2, b.y - spinY * 3.2, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /* ----------------------------------------------------------- score */

  function score(host, opts, finish, dead, bag) {
    var dc = opts.dc || 12;
    var phase = 0;
    var perfect = 0;
    var started = false;
    var status = statusLine(host, 'Get in. Remember the marked door.');
    var row = el('div', { class: 'mini-row' });
    var view = board(440, 168);
    host.appendChild(row);
    host.appendChild(view.c);
    var doors = [];
    var safe = 0;
    var lockHits = 0;
    var lockStops = 0;
    var ang = 0;
    var target = 0;
    var mode = 'memory';
    var showUntil = 0;
    var escapeT = 0;
    var overlap = 0;
    var player = 220;
    var left = false;
    var right = false;
    var timer = 0;
    bag.push(function () { clearTimeout(timer); });

    function markStart() {
      started = true;
      if (opts.onProgress) opts.onProgress(perfect, true);
    }

    function nextPhase(ok) {
      if (ok) perfect += 1;
      if (opts.onProgress) opts.onProgress(perfect, started);
      phase += 1;
      row.innerHTML = '';
      doors = [];
      if (phase >= 3) {
        finish({
          perfect: perfect,
          total: 3,
          win: perfect > 0,
          note: perfect + ' of 3 beats clean.'
        });
        return;
      }
      if (phase === 1) beginLock();
      else beginEscape();
    }

    function beginMemory() {
      mode = 'memory';
      safe = Math.floor(Math.random() * 3);
      status.textContent = 'Get in. The lookout marks a door.';
      var labels = ['Alley', 'Loading', 'Side'];
      labels.forEach(function (name, i) {
        var b = el('button', { type: 'button', class: 'btn mini-choice' + (i === safe ? ' lit' : ''), text: name });
        listen(b, 'click', function () {
          if (dead() || mode !== 'pick') return;
          markStart();
          nextPhase(i === safe);
        }, bag);
        doors.push(b);
        row.appendChild(b);
      });
      var flash = Math.max(420, 1100 - dc * 28);
      timer = setTimeout(function () {
        if (dead()) return;
        doors.forEach(function (b) { b.className = 'btn mini-choice'; });
        mode = 'pick';
        status.textContent = 'Which door was marked?';
      }, flash);
    }

    function beginLock() {
      mode = 'lock';
      view.c.hidden = false;
      lockHits = 0;
      lockStops = 0;
      ang = 0;
      target = Math.random() * Math.PI * 2;
      status.textContent = 'Crack it. Stop the needle on the notch. 0 of 3.';
    }

    function stopNeedle() {
      if (dead() || mode !== 'lock') return;
      markStart();
      var diff = Math.atan2(Math.sin(ang - target), Math.cos(ang - target));
      var win = Math.max(0.22, 0.62 - dc * 0.012);
      if (Math.abs(diff) <= win) lockHits += 1;
      lockStops += 1;
      status.textContent = 'Crack it. Notch ' + lockStops + ' of 3.   Hit ' + lockHits + '.';
      if (lockStops >= 3) nextPhase(lockHits >= 2);
      else target = Math.random() * Math.PI * 2;
    }

    function beginEscape() {
      mode = 'escape';
      escapeT = 0;
      overlap = 0;
      player = 80 + Math.random() * 280;
      status.textContent = 'Get out. Stay out of the light. Arrows or A and D.';
    }

    listen(view.c, 'pointerdown', function () { stopNeedle(); }, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      if (mode === 'lock' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        stopNeedle();
      }
      if (mode === 'escape') {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') left = true;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') right = true;
      }
      if (mode === 'pick' && (e.key === '1' || e.key === '2' || e.key === '3')) {
        e.preventDefault();
        markStart();
        nextPhase(parseInt(e.key, 10) - 1 === safe);
      }
    }, bag);
    listen(window, 'keyup', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') right = false;
    }, bag);

    view.c.hidden = true;
    beginMemory();

    loop(function (dt) {
      var ctx = view.ctx;
      ctx.clearRect(0, 0, 440, 168);
      if (mode === 'lock') {
        view.c.hidden = false;
        ang += dt * (1.5 + dc * 0.06 + phase);
        ctx.fillStyle = '#14080c';
        ctx.fillRect(0, 0, 440, 168);
        ctx.translate(220, 84);
        ctx.strokeStyle = '#e8c040';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 52, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ff5a5a';
        ctx.beginPath();
        ctx.arc(Math.cos(target) * 52, Math.sin(target) * 52, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f0e6d8';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * 46, Math.sin(ang) * 46);
        ctx.stroke();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      } else if (mode === 'escape') {
        view.c.hidden = false;
        escapeT += dt;
        if (left) player -= dt * 170;
        if (right) player += dt * 170;
        if (player < 20) player = 20;
        if (player > 420) player = 420;
        var lx = 220 + Math.sin(escapeT * (1.3 + dc * 0.04)) * 160;
        var half = Math.max(28, 52 - dc);
        if (Math.abs(player - lx) < half) overlap += dt;
        ctx.fillStyle = '#10080c';
        ctx.fillRect(0, 0, 440, 168);
        ctx.fillStyle = 'rgba(255, 220, 120, 0.38)';
        ctx.fillRect(lx - half, 20, half * 2, 120);
        var sneak = heroSprite();
        if (sneak) drawAvatar(ctx, sneak, player, 146, 1, false);
        else {
          ctx.fillStyle = '#f0e6d8';
          ctx.fillRect(player - 6, 96, 12, 28);
        }
        ctx.fillStyle = '#3a1018';
        ctx.fillRect(20, 146, 400, 8);
        ctx.fillStyle = overlap > 0.7 ? '#ff2a2a' : '#e8c040';
        ctx.fillRect(20, 146, Math.min(400, overlap / 0.7 * 400), 8);
        if (escapeT >= 5.4) nextPhase(overlap < 0.7);
      } else {
        view.c.hidden = true;
      }
    }, dead, bag);
  }

  /* --------------------------------------------------------- rounds */

  function rounds(host, opts, finish, dead, bag) {
    var cases = [
      { line: 'Blood through a bottle cut.', care: 'Stitch' },
      { line: 'Pale, shaking, nothing left in him.', care: 'Fluids' },
      { line: 'Screaming loud enough for the precinct.', care: 'Quiet' },
      { line: 'Knuckles like rotten fruit.', care: 'Ice' },
      { line: 'A dock spike still in the calf.', care: 'Stitch' },
      { line: 'Heat off the asphalt, no sweat left.', care: 'Fluids' },
      { line: 'A cop in the hall is listening.', care: 'Quiet' },
      { line: 'Jaw swollen. Teeth in a napkin.', care: 'Ice' }
    ];
    var deck = shuffle(cases).slice(0, 3);
    var cares = ['Stitch', 'Fluids', 'Quiet', 'Ice'];
    var n = 0;
    var perfect = 0;
    var limit = 0;
    var start = 0;
    var timer = 0;
    var status = statusLine(host, 'Ward 1 of 3. Keys 1 to 4.');
    var waiting = '';
    var line = el('p', { class: 'play-note', text: '' });
    var bar = el('div', { class: 'mini-timer' });
    var fill = el('span');
    var row = el('div', { class: 'mini-row' });
    bar.appendChild(fill);
    host.appendChild(line);
    host.appendChild(bar);
    host.appendChild(row);
    bag.push(function () { clearInterval(timer); });

    function chooseCare(care) {
      if (dead() || !waiting) return;
      var ok = care === waiting;
      waiting = '';
      if (ok) perfect += 1;
      n += 1;
      clearInterval(timer);
      go();
    }

    function go() {
      if (n >= 3) {
        waiting = '';
        finish({
          perfect: perfect,
          total: 3,
          win: perfect > 0,
          note: perfect + ' of 3 wards stayed quiet.'
        });
        return;
      }
      var item = deck[n];
      waiting = item.care;
      status.textContent = 'Ward ' + (n + 1) + ' of 3   ·   clean ' + perfect + '   ·   keys 1 to 4';
      line.textContent = item.line;
      row.innerHTML = '';
      shuffle(cares).forEach(function (care) {
        var b = el('button', { type: 'button', class: 'btn mini-choice', text: care });
        listen(b, 'click', function () { chooseCare(care); }, bag);
        row.appendChild(b);
      });
      limit = Math.max(2800, 5200 - Math.min(10, opts.level || 1) * 80);
      start = Date.now();
      clearInterval(timer);
      timer = setInterval(function () {
        if (dead()) return;
        var left = 1 - (Date.now() - start) / limit;
        fill.style.width = Math.max(0, left * 100) + '%';
        if (left <= 0) {
          n += 1;
          clearInterval(timer);
          go();
        }
      }, 40);
    }
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e) || !waiting) return;
      var nkey = parseInt(e.key, 10);
      if (!(nkey >= 1 && nkey <= row.children.length)) return;
      e.preventDefault();
      chooseCare(row.children[nkey - 1].textContent);
    }, bag);
    go();
  }

  /* --------------------------------------------------------- crane */

  function crane(host, opts, finish, dead, bag) {
    var view = board(440, 180);
    var status = statusLine(host, 'Drop 1 of 4. Drive the hook onto the strap.');
    var n = 0;
    var perfect = 0;
    var sway = 0;
    var hookX = 70;
    var leftHold = false;
    var rightHold = false;
    host.appendChild(view.c);
    host.appendChild(el('p', { class: 'stat-line', text: 'A and D, or the arrows, move the hook. Space drops the crate.' }));
    var row = el('div', { class: 'mini-row' });
    host.appendChild(row);
    [['Left', 'l'], ['Drop', 'drop'], ['Right', 'r']].forEach(function (pair) {
      var b = el('button', { type: 'button', class: 'btn mini-choice', text: pair[0] });
      if (pair[1] === 'drop') {
        listen(b, 'click', function () { drop(); }, bag);
      } else {
        listen(b, 'pointerdown', function (e) {
          e.preventDefault();
          if (pair[1] === 'l') leftHold = true;
          else rightHold = true;
        }, bag);
        listen(b, 'pointerup', function () { leftHold = false; rightHold = false; }, bag);
        listen(b, 'pointerleave', function () { leftHold = false; rightHold = false; }, bag);
      }
      row.appendChild(b);
    });

    function strapX() {
      return 220 + Math.sin(sway) * (26 + n * 12);
    }

    function drop() {
      if (dead() || n >= 4) return;
      if (Math.abs(hookX - strapX()) <= 24) perfect += 1;
      n += 1;
      if (n >= 4) {
        finish({
          perfect: perfect,
          total: 4,
          win: perfect > 0,
          note: perfect + ' of 4 crates hit the strap.'
        });
        return;
      }
      status.textContent = 'Drop ' + (n + 1) + ' of 4.   Clean ' + perfect + '.';
    }

    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      var k = e.key;
      if (k === ' ' || k === 'Enter') { e.preventDefault(); drop(); }
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { leftHold = true; e.preventDefault(); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { rightHold = true; e.preventDefault(); }
    }, bag);
    listen(window, 'keyup', function (e) {
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') leftHold = false;
      if (k === 'ArrowRight' || k === 'd' || k === 'D') rightHold = false;
    }, bag);

    loop(function (dt) {
      sway += dt * (1.15 + n * 0.32 + Math.min(8, opts.level || 1) * 0.04);
      if (leftHold) hookX -= 170 * dt;
      if (rightHold) hookX += 170 * dt;
      if (hookX < 28) hookX = 28;
      if (hookX > 412) hookX = 412;
      var strap = strapX();
      var ctx = view.ctx;
      ctx.fillStyle = '#14100c';
      ctx.fillRect(0, 0, 440, 180);
      ctx.fillStyle = '#2a241c';
      ctx.fillRect(0, 16, 440, 8);
      ctx.strokeStyle = '#8a8070';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hookX, 24);
      ctx.lineTo(hookX, 78);
      ctx.stroke();
      ctx.fillStyle = '#c45a2a';
      ctx.fillRect(hookX - 16, 78, 32, 16);
      ctx.fillStyle = '#3a3028';
      ctx.fillRect(70, 140, 300, 22);
      ctx.fillStyle = '#e8c040';
      ctx.fillRect(strap - 24, 140, 48, 22);
      ctx.fillStyle = '#1a120c';
      var i;
      for (i = 0; i < n; i++) ctx.fillRect(150 + (i % 4) * 36, 124 - Math.floor(i / 4) * 18, 30, 14);
    }, dead, bag);
  }

  /* --------------------------------------------------------- route */

  function route(host, opts, finish, dead, bag) {
    var view = board(440, 168);
    var plan = [
      { kind: 'porch', name: 'Ninth' },
      { kind: 'porch', name: 'Harbor' },
      { kind: 'dog', name: 'Dog' },
      { kind: 'porch', name: 'Voss' },
      { kind: 'car', name: 'Cab' },
      { kind: 'porch', name: 'Pier' }
    ];
    var travel = 0;
    var perfect = 0;
    var thrown = {};
    var resolved = {};
    var papers = [];
    var done = false;
    var flash = 0;
    var status = statusLine(host, 'Porches come from the right. Throw on the gold line. Hold the paper for the dog and the cab.');
    host.appendChild(view.c);
    var mark = 168;
    var speed = 88 + Math.min(10, opts.level || 1) * 4;
    var gap = 196;

    function screenX(i) {
      return 430 + i * gap - travel;
    }

    function toss() {
      if (dead() || done) return;
      var i;
      for (i = 0; i < plan.length; i++) {
        if (resolved[i] || thrown[i]) continue;
        if (Math.abs(screenX(i) - mark) <= 34) {
          thrown[i] = true;
          papers.push({ i: i, u: 0 });
          return;
        }
      }
      papers.push({ i: -1, u: 0 });
      status.textContent = 'Air. Wait until it sits on the gold line.';
      flash = 0.5;
    }

    listen(view.c, 'pointerdown', toss, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e) || done) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        toss();
      }
    }, bag);

    loop(function (dt) {
      if (done || dead()) return;
      travel += speed * dt;
      if (flash > 0) flash -= dt;
      var i;
      var pending = 0;
      var ahead = '';
      for (i = 0; i < plan.length; i++) {
        if (resolved[i]) continue;
        var x = screenX(i);
        if (x < mark - 42) {
          resolved[i] = true;
          var spot = plan[i];
          var wantThrow = spot.kind === 'porch';
          var ok = wantThrow ? !!thrown[i] : !thrown[i];
          if (ok) perfect += 1;
          var word = ok ? (wantThrow ? 'On the porch.' : 'Held.') : (wantThrow ? 'Missed ' + spot.name + '.' : ('Hit the ' + spot.name.toLowerCase() + '.'));
          status.textContent = word + '  Clean ' + perfect + '.';
          flash = 0.85;
        } else {
          pending += 1;
          if (!ahead && x > mark && x < 470) ahead = plan[i].name;
        }
      }
      if (flash <= 0) {
        status.textContent = (ahead ? (ahead + ' coming. ') : 'Street is empty. ') + 'Clean ' + perfect + ' of ' + plan.length + '.';
      }
      var ctx = view.ctx;
      ctx.fillStyle = '#12141c';
      ctx.fillRect(0, 0, 440, 168);
      ctx.fillStyle = '#1a2230';
      ctx.fillRect(0, 108, 440, 60);
      ctx.fillStyle = '#2a3344';
      ctx.fillRect(0, 104, 440, 8);
      ctx.fillStyle = '#e8c040';
      ctx.fillRect(mark - 2, 28, 3, 80);
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#e8c040';
      ctx.textAlign = 'center';
      ctx.fillText('THROW', mark, 22);
      ctx.textAlign = 'left';
      for (i = 0; i < plan.length; i++) {
        var sx = screenX(i);
        if (sx < -50 || sx > 490) continue;
        var kind = plan[i].kind;
        if (kind === 'dog') {
          var leg = Math.floor(travel / 10) % 2;
          ctx.fillStyle = '#c9a24a';
          ctx.fillRect(sx - 16, 86, 34, 14);
          ctx.fillRect(sx + 14, 80, 10, 8);
          ctx.fillStyle = '#1a120c';
          ctx.fillRect(sx + 20, 82, 3, 3);
          ctx.fillRect(sx - 10, 100, 4, 6 + leg * 3);
          ctx.fillRect(sx + 8, 100, 4, 9 - leg * 3);
        } else if (kind === 'car') {
          if (G.World && G.World.paintCar) {
            G.World.paintCar(ctx, 'sedan', sx, 108, -1, {
              scale: 1,
              paint: '#e8c040',
              driverHead: castSprite('cabbie')
            });
          } else {
            ctx.fillStyle = '#e8c040';
            ctx.fillRect(sx - 30, 88, 60, 22);
          }
        } else {
          ctx.fillStyle = resolved[i] && thrown[i] ? '#3a6a40' : '#3a342c';
          ctx.fillRect(sx - 18, 62, 36, 44);
          ctx.fillStyle = '#8ab4d4';
          ctx.fillRect(sx - 8, 72, 12, 12);
          ctx.fillStyle = '#f0e6d8';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(plan[i].name, sx, 58);
          ctx.textAlign = 'left';
        }
        if (!resolved[i] && (kind === 'dog' || kind === 'car') && Math.abs(sx - mark) < 70) {
          ctx.fillStyle = '#ffb4b4';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('HOLD', sx, kind === 'car' ? 82 : 76);
          ctx.textAlign = 'left';
        }
      }
      var p;
      for (p = papers.length - 1; p >= 0; p--) {
        papers[p].u += dt * 2.4;
        var u = papers[p].u;
        var tx = papers[p].i < 0 ? mark + 36 : screenX(papers[p].i);
        var px = 46 + (tx - 46) * Math.min(1, u);
        var py = 112 + (84 - 112) * Math.min(1, u) - Math.sin(Math.min(1, u) * Math.PI) * 30;
        ctx.fillStyle = '#f4efe4';
        ctx.fillRect(px, py, 10, 7);
        ctx.fillStyle = '#1a120c';
        ctx.fillRect(px + 1, py + 1, 8, 1);
        if (u >= 1) papers.splice(p, 1);
      }
      var carrier = heroSprite();
      if (carrier) drawAvatar(ctx, carrier, 48, 108, 1, false);
      else {
        ctx.fillStyle = '#c45a2a';
        ctx.fillRect(22, 96, 12, 16);
      }
      if (pending === 0) {
        done = true;
        finish({
          perfect: perfect,
          total: plan.length,
          win: perfect > 0,
          note: perfect + ' of ' + plan.length + ' stops. Papers on the porch. Dog and cab left alone.'
        });
      }
    }, dead, bag);
  }

  /* --------------------------------------------------------- detail */

  function detail(host, opts, finish, dead, bag) {
    var view = board(440, 180);
    var cols = 16;
    var rows = 8;
    var mask = [
      '0000111111110000',
      '0001111111111000',
      '0111111111111110',
      '0111111111111110',
      '0111111111111110',
      '0011111111111100',
      '0001100000011000',
      '0001100000011000'
    ];
    var paint = [];
    var r;
    var c;
    for (r = 0; r < rows; r++) {
      paint[r] = [];
      for (c = 0; c < cols; c++) paint[r][c] = false;
    }
    var zone = 0;
    var zoneT = 0;
    var perfect = 0;
    var down = false;
    var status = statusLine(host, 'Hood. Hold Space or Enter and rub with WASD or arrows.');
    var names = ['Hood', 'Doors', 'Trunk'];
    host.appendChild(view.c);
    var cell = 22;
    var ox = 44;
    var oy = 16;
    var limit = Math.max(2.4, 3.6 - Math.min(8, opts.level || 1) * 0.06);

    function zoneOf(cx) {
      if (cx < 5) return 0;
      if (cx < 11) return 1;
      return 2;
    }

    function paintAt(ev) {
      if (!down || dead()) return;
      var rect = view.c.getBoundingClientRect();
      var x = (ev.clientX - rect.left) * (view.w / Math.max(1, rect.width));
      var y = (ev.clientY - rect.top) * (view.h / Math.max(1, rect.height));
      var cx = Math.floor((x - ox) / cell);
      var cy = Math.floor((y - oy) / cell);
      var dy;
      var dx;
      for (dy = -1; dy <= 1; dy++) {
        for (dx = -1; dx <= 0; dx++) {
          var yy = cy + dy;
          var xx = cx + dx;
          if (yy < 0 || xx < 0 || yy >= rows || xx >= cols) continue;
          if (mask[yy].charAt(xx) === '1' && zoneOf(xx) === zone) paint[yy][xx] = true;
        }
      }
    }

    function coverage(z) {
      var need = 0;
      var got = 0;
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          if (mask[r].charAt(c) !== '1' || zoneOf(c) !== z) continue;
          need += 1;
          if (paint[r][c]) got += 1;
        }
      }
      return need ? got / need : 0;
    }

    var ragC = 8;
    var ragR = 3;
    function stampAt(cx, cy) {
      var dy;
      var dx;
      for (dy = -1; dy <= 1; dy++) {
        for (dx = -1; dx <= 0; dx++) {
          var yy = cy + dy;
          var xx = cx + dx;
          if (yy < 0 || xx < 0 || yy >= rows || xx >= cols) continue;
          if (mask[yy].charAt(xx) === '1' && zoneOf(xx) === zone) paint[yy][xx] = true;
        }
      }
    }
    function moveRag(dc, dr) {
      ragC = Math.max(0, Math.min(cols - 1, ragC + dc));
      ragR = Math.max(0, Math.min(rows - 1, ragR + dr));
      if (down) stampAt(ragC, ragR);
    }
    listen(view.c, 'pointerdown', function (e) {
      down = true;
      view.c.setPointerCapture && view.c.setPointerCapture(e.pointerId);
      paintAt(e);
    }, bag);
    listen(view.c, 'pointermove', paintAt, bag);
    listen(window, 'pointerup', function () { down = false; }, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      var k = e.key;
      if (k === 'a' || k === 'A' || k === 'ArrowLeft') { moveRag(-1, 0); e.preventDefault(); }
      else if (k === 'd' || k === 'D' || k === 'ArrowRight') { moveRag(1, 0); e.preventDefault(); }
      else if (k === 'w' || k === 'W' || k === 'ArrowUp') { moveRag(0, -1); e.preventDefault(); }
      else if (k === 's' || k === 'S' || k === 'ArrowDown') { moveRag(0, 1); e.preventDefault(); }
      else if (k === ' ' || k === 'Enter' || k === 'e' || k === 'E') {
        down = true;
        stampAt(ragC, ragR);
        e.preventDefault();
      }
    }, bag);
    listen(window, 'keyup', function (e) {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'e' || e.key === 'E') down = false;
    }, bag);

    loop(function (dt) {
      zoneT += dt;
      if (zoneT >= limit) {
        if (coverage(zone) >= 0.62) perfect += 1;
        zone += 1;
        zoneT = 0;
        if (zone >= 3) {
          finish({
            perfect: perfect,
            total: 3,
            win: perfect > 0,
            note: perfect + ' of 3 panels waxed.'
          });
          return;
        }
        status.textContent = names[zone] + '. Rub the paint.';
      }
      var ctx = view.ctx;
      ctx.fillStyle = '#12151c';
      ctx.fillRect(0, 0, 440, 180);
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          if (mask[r].charAt(c) !== '1') continue;
          var z = zoneOf(c);
          ctx.fillStyle = paint[r][c] ? '#d7ecff' : (z === zone ? '#3a4a62' : '#232a36');
          ctx.fillRect(ox + c * cell, oy + r * cell, cell - 1, cell - 1);
        }
      }
      ctx.fillStyle = '#e8c040';
      ctx.fillRect(ox, 168, (1 - zoneT / limit) * (cols * cell), 6);
      ctx.strokeStyle = '#ffcc00';
      ctx.lineWidth = 2;
      ctx.strokeRect(ox + ragC * cell, oy + ragR * cell, cell - 1, cell - 1);
    }, dead, bag);
  }

  /* ----------------------------------------------------------- fare */

  function fare(host, opts, finish, dead, bag) {
    var view = board(440, 180);
    var lane = 1;
    var seg = 0;
    var perfect = 0;
    var t = 0;
    var hits = 0;
    var rocks = [];
    var status = statusLine(host, 'Stop 1 of 3. Arrows or A and D. The buttons change lanes.');
    var row = el('div', { class: 'mini-row' });
    host.appendChild(view.c);
    host.appendChild(row);
    ['Left', 'Mid', 'Right'].forEach(function (name, i) {
      var b = el('button', { type: 'button', class: 'btn mini-choice', text: name });
      listen(b, 'click', function () { lane = i; }, bag);
      row.appendChild(b);
    });

    function spawn() {
      rocks = [];
      var k;
      for (k = 0; k < 4; k++) {
        rocks.push({
          lane: Math.floor(Math.random() * 3),
          y: -30 - k * 48
        });
      }
    }
    spawn();

    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') lane = Math.max(0, lane - 1);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') lane = Math.min(2, lane + 1);
    }, bag);

    var span = 3.3;
    loop(function (dt) {
      t += dt;
      var pace = 92 + (opts.speed || 1) * 16 + seg * 10;
      var i;
      for (i = 0; i < rocks.length; i++) {
        rocks[i].y += pace * dt;
        if (!rocks[i].hit && rocks[i].y > 120 && rocks[i].y < 150 && rocks[i].lane === lane) {
          rocks[i].hit = true;
          hits += 1;
        }
      }
      if (t >= span) {
        if (hits === 0) perfect += 1;
        seg += 1;
        if (seg >= 3) {
          finish({
            perfect: perfect,
            total: 3,
            win: perfect > 0,
            note: perfect + ' of 3 lights with the fare still in the back.'
          });
          return;
        }
        t = 0;
        hits = 0;
        spawn();
        status.textContent = 'Stop ' + (seg + 1) + ' of 3.   Clean ' + perfect + '.';
      }
      var ctx = view.ctx;
      ctx.fillStyle = '#10161c';
      ctx.fillRect(0, 0, 440, 180);
      ctx.fillStyle = '#2a3038';
      var ln;
      for (ln = 0; ln < 3; ln++) ctx.fillRect(40 + ln * 130, 0, 110, 180);
      ctx.strokeStyle = '#e8c040';
      ctx.strokeRect(40 + lane * 130, 0, 110, 180);
      rocks.forEach(function (rk) {
        ctx.fillStyle = rk.hit ? '#ff2a2a' : '#c9a24a';
        ctx.fillRect(62 + rk.lane * 130, rk.y, 66, 18);
      });
      ctx.fillStyle = '#d7ecff';
      ctx.fillRect(58 + lane * 130, 128, 74, 26);
    }, dead, bag);
  }

  /* ----------------------------------------------------------- race */

  /* Side-view road. The player's car stays in frame. The world scrolls.
     Other cars run their own lines. Cones, barriers, oil, and wrecks sit in lanes. */
  function race(host, opts, finish, dead, bag) {
    var W = 480;
    var H = 240;
    var view = board(W, H);
    var tiers = (G.World && G.World.RACE) || [];
    var tier = null;
    var i;
    for (i = 0; i < tiers.length; i++) if (tiers[i].id === opts.tier) tier = tiers[i];
    if (!tier) {
      tier = tiers[0] || {
        id: 'block', name: 'Block', rivals: 2, length: 4600, gap: 560, pair: 0.2, rival: 0.9, wrecks: 4
      };
    }
    var car = opts.car || { id: 'beater', name: 'Car', paint: '' };
    var grip = opts.grip || opts.tires || 0;
    var cruise = 168 + (opts.speed || 1) * 52;
    var sting = Math.max(0.32, 0.92 - grip * 0.08);
    var playerDist = 0;
    var lane = 1;
    var laneLock = 0;
    var hits = 0;
    var slow = 0;
    var tick = 0;
    var clean = 0;
    var passed = {};
    var anchor = 96;
    var grounds = [122, 162, 202];
    var scales = [0.56, 0.72, 0.9];
    var status = statusLine(host, tier.name + '. Up and down change lanes. The tank stays shut.');
    host.appendChild(view.c);
    var row = el('div', { class: 'mini-row' });
    host.appendChild(row);
    var laneBtns = [];

    function setLane(n) {
      if (dead() || laneLock > 0) return;
      n = Math.max(0, Math.min(2, n));
      if (n === lane) return;
      lane = n;
      laneLock = 0.1;
      laneBtns.forEach(function (b, idx) {
        b.className = 'btn mini-choice' + (idx === lane ? ' lit' : '');
      });
    }

    ['Far', 'Mid', 'Near'].forEach(function (name, idx) {
      var b = el('button', { type: 'button', class: 'btn mini-choice' + (idx === lane ? ' lit' : ''), text: name });
      listen(b, 'click', function () { setLane(idx); }, bag);
      row.appendChild(b);
      laneBtns.push(b);
    });

    function halfOf(kind) {
      if (kind === 'barrier') return 34;
      if (kind === 'wreck') return 42;
      if (kind === 'oil') return 28;
      return 18;
    }

    function pickKind() {
      var roll = Math.random();
      var hard = tier.rival || 1;
      if (hard < 0.95) return roll < 0.72 ? 'cone' : 'barrier';
      if (hard < 1.08) return roll < 0.38 ? 'cone' : (roll < 0.72 ? 'barrier' : 'oil');
      if (hard < 1.18) return roll < 0.22 ? 'cone' : (roll < 0.5 ? 'barrier' : (roll < 0.78 ? 'oil' : 'wreck'));
      return roll < 0.12 ? 'cone' : (roll < 0.38 ? 'barrier' : (roll < 0.66 ? 'oil' : 'wreck'));
    }

    var obstacles = [];
    function lanesBusy(at) {
      var busy = {};
      obstacles.forEach(function (o) {
        if (Math.abs(o.dist - at) < 100) busy[o.lane] = true;
      });
      return busy;
    }
    var cursor = 640;
    var guard = 0;
    while (cursor < tier.length - 360 && guard < 80) {
      guard += 1;
      cursor += (tier.gap || 400) + Math.floor(Math.random() * 120);
      if (cursor >= tier.length - 360) break;
      var busy = lanesBusy(cursor);
      var open = [];
      for (i = 0; i < 3; i++) if (!busy[i]) open.push(i);
      if (!open.length) continue;
      var laneA = open[Math.floor(Math.random() * open.length)];
      var kind = pickKind();
      obstacles.push({ dist: cursor, lane: laneA, kind: kind, half: halfOf(kind), hit: false });
      if (Math.random() < (tier.pair || 0) && open.length > 1) {
        var rest = [];
        open.forEach(function (n) { if (n !== laneA) rest.push(n); });
        var laneB = rest[Math.floor(Math.random() * rest.length)];
        var kindB = pickKind();
        obstacles.push({ dist: cursor + 36, lane: laneB, kind: kindB, half: halfOf(kindB), hit: false });
      }
    }

    var pool = [];
    if (G.World && G.World.CARS) {
      Object.keys(G.World.CARS).forEach(function (id) {
        if (id !== car.id) pool.push(id);
      });
    }
    if (!pool.length) pool = ['sedan'];
    pool = shuffle(pool);
    var paints = ['#c9433f', '#3a7bd5', '#e8c040', '#f2efe9', '#6a1030', '#14b8c8'];
    var starts = [-220, 200, 360, -110];
    var startLanes = [0, 2, 1, 0];
    var rivals = [];
    var field = 168 + 1.7 * 52;
    var nRivals = tier.rivals || 2;
    for (i = 0; i < nRivals; i++) {
      rivals.push({
        id: pool[i % pool.length],
        paint: paints[i % paints.length],
        lane: startLanes[i % startLanes.length],
        dist: starts[i % starts.length],
        cruise: field * (tier.rival || 1) * (0.94 + i * 0.05),
        slow: 0,
        think: 0.3 + i * 0.2,
        bump: 0
      });
    }

    function obstacleNear(dist, ln, reach) {
      var k;
      for (k = 0; k < obstacles.length; k++) {
        var o = obstacles[k];
        if (o.lane === ln && o.dist > dist && o.dist - dist < reach) return o;
      }
      return null;
    }

    function placeNow() {
      var ahead = 0;
      rivals.forEach(function (r) { if (r.dist > playerDist + 12) ahead += 1; });
      return ahead + 1;
    }

    function endRace(wrecked) {
      var place = wrecked ? (rivals.length + 1) : placeNow();
      finish({
        perfect: clean,
        total: obstacles.length || 1,
        win: !wrecked && place === 1,
        place: place,
        wrecked: !!wrecked,
        tier: tier.id,
        note: wrecked
          ? ('You stuffed it. Last on the ' + tier.name + '.')
          : ('P' + place + ' on the ' + tier.name + '.' + (place === 1 ? ' The purse is yours.' : ''))
      });
    }

    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setLane(lane - 1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setLane(lane + 1);
      }
    }, bag);
    listen(view.c, 'pointerdown', function (e) {
      var rect = view.c.getBoundingClientRect();
      var y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * H;
      if (y < 146) setLane(0);
      else if (y < 182) setLane(1);
      else setLane(2);
    }, bag);

    function drawObstacle(ctx, o, sx, gy, sc) {
      if (o.kind === 'wreck' && G.World && G.World.paintCar) {
        G.World.paintCar(ctx, 'beater', sx, gy, 1, { scale: sc * 0.78, paint: '#4a3028', moving: false });
        ctx.fillStyle = '#ff2a2a';
        ctx.fillRect(sx - 3, gy - Math.round(22 * sc), 6, 4);
        return;
      }
      if (o.kind === 'barrier') {
        ctx.fillStyle = '#e8c040';
        ctx.fillRect(sx - 16, gy - 14, 32, 12);
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(sx - 16, gy - 10, 8, 8);
        ctx.fillRect(sx, gy - 14, 8, 8);
        ctx.fillRect(sx + 8, gy - 10, 8, 8);
        return;
      }
      if (o.kind === 'oil') {
        ctx.fillStyle = '#12161e';
        ctx.fillRect(sx - 14, gy - 5, 28, 5);
        ctx.fillStyle = '#445068';
        ctx.fillRect(sx - 8, gy - 4, 6, 2);
        return;
      }
      ctx.fillStyle = '#e07020';
      ctx.fillRect(sx - 5, gy - 14, 10, 12);
      ctx.fillStyle = '#f4efe8';
      ctx.fillRect(sx - 5, gy - 10, 10, 3);
    }

    function drawCar(ctx, id, sx, gy, sc, extras) {
      if (G.World && G.World.paintCar && G.World.CARS && G.World.CARS[id]) {
        G.World.paintCar(ctx, id, sx, gy, 1, extras);
        return;
      }
      ctx.fillStyle = (extras && extras.paint) || '#d7ecff';
      ctx.fillRect(sx - 28, gy - 16, 56, 16);
    }

    var shown = '';
    loop(function (dt) {
      tick += dt;
      if (laneLock > 0) laneLock -= dt;
      if (slow > 0) slow -= dt;
      playerDist += cruise * (slow > 0 ? 0.58 : 1) * dt;

      rivals.forEach(function (r) {
        if (r.slow > 0) r.slow -= dt;
        if (r.bump > 0) r.bump -= dt;
        r.dist += r.cruise * (r.slow > 0 ? 0.6 : 1) * dt;
        r.think -= dt;
        if (r.think <= 0) {
          r.think = 0.4 + Math.random() * 0.55;
          if (obstacleNear(r.dist, r.lane, 240)) {
            var choice = -1;
            var ln;
            for (ln = 0; ln < 3; ln++) {
              if (ln === r.lane) continue;
              if (!obstacleNear(r.dist, ln, 240)) { choice = ln; break; }
            }
            if (choice >= 0) r.lane = choice;
          } else if (Math.random() < 0.22) {
            r.lane = Math.max(0, Math.min(2, r.lane + (Math.random() < 0.5 ? -1 : 1)));
          }
        }
        obstacles.forEach(function (o) {
          if (o.lane !== r.lane) return;
          if (Math.abs(o.dist - r.dist) > o.half + 10) return;
          if (r.slow > 0.2) return;
          r.slow = 0.85;
        });
      });

      if (hits < (tier.wrecks || 3)) {
        obstacles.forEach(function (o) {
          if (o.hit || o.lane !== lane) return;
          if (Math.abs(o.dist - playerDist) > o.half + 16) return;
          o.hit = true;
          hits += 1;
          slow = Math.max(slow, o.kind === 'oil' ? sting + 0.35 : sting);
        });
        rivals.forEach(function (r) {
          if (r.lane !== lane || r.bump > 0) return;
          if (Math.abs(r.dist - playerDist) > 48) return;
          r.bump = 0.7;
          r.slow = Math.max(r.slow, 0.45);
          slow = Math.max(slow, sting * 0.7);
        });
      }

      obstacles.forEach(function (o, idx) {
        if (passed[idx]) return;
        if (playerDist > o.dist + o.half + 20) {
          passed[idx] = true;
          if (!o.hit) clean += 1;
        }
      });

      if (hits >= (tier.wrecks || 3)) {
        endRace(true);
        return;
      }
      if (playerDist >= tier.length) {
        endRace(false);
        return;
      }

      var pct = Math.min(99, Math.floor(playerDist / tier.length * 100));
      var line = tier.name + '  ·  P' + placeNow() + '  ·  ' + pct + '%  ·  hits ' + hits + '/' + tier.wrecks;
      if (line !== shown) {
        shown = line;
        status.textContent = line;
      }

      var ctx = view.ctx;
      ctx.fillStyle = '#10141c';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1a2230';
      ctx.fillRect(0, 22, W, 56);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.arc(64, 16, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#ffd090';
      ctx.beginPath();
      ctx.arc(64, 16, 26, 0, Math.PI * 2);
      ctx.fill();
      var ri;
      for (ri = 0; ri < 6; ri++) {
        var u = (ri / 5) * 2 - 1;
        var wob = Math.sin(tick * 0.8 + ri) * 8;
        ctx.globalAlpha = ri % 2 ? 0.12 : 0.06;
        ctx.fillStyle = '#ffe6b0';
        ctx.beginPath();
        ctx.moveTo(60, 18);
        ctx.lineTo(68, 18);
        ctx.lineTo(64 + u * 210 + wob + 18, 78);
        ctx.lineTo(64 + u * 210 + wob - 18, 78);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      var skyShift = (playerDist * 0.22) % 200;
      var b;
      for (b = -1; b < 5; b++) {
        var bx = Math.round(b * 200 - skyShift);
        ctx.fillStyle = b % 2 ? '#12161e' : '#181c28';
        ctx.fillRect(bx, b % 2 ? 34 : 44, 78, b % 2 ? 44 : 34);
        ctx.fillStyle = (b + Math.floor(playerDist / 200)) % 3 ? '#e8c040' : '#6ec4e0';
        ctx.globalAlpha = 0.85;
        ctx.fillRect(bx + 10, 50, 6, 8);
        ctx.fillRect(bx + 24, 50, 6, 8);
        ctx.fillRect(bx + 40, 62, 6, 8);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = '#3a342c';
      ctx.fillRect(0, 78, W, 12);
      ctx.fillStyle = 'rgba(255, 214, 160, 0.06)';
      ctx.fillRect(0, 78, W, 16);
      ctx.fillStyle = '#2c323c';
      ctx.fillRect(0, 90, W, 122);
      ctx.fillStyle = '#c9a24a';
      ctx.fillRect(0, 90, W, 3);
      ctx.fillRect(0, 209, W, 3);
      var period = 46;
      var dashOff = playerDist % period;
      ctx.fillStyle = '#d9d3c6';
      var x;
      for (x = -period; x < W + period; x += period) {
        ctx.fillRect(Math.round(x - dashOff), 128, 26, 3);
        ctx.fillRect(Math.round(x - dashOff), 168, 26, 3);
      }
      var lampOff = (playerDist * 0.85) % 170;
      for (b = -1; b < 5; b++) {
        var lx = Math.round(b * 170 - lampOff);
        ctx.fillStyle = '#141414';
        ctx.fillRect(lx, 64, 3, 26);
        ctx.fillStyle = '#ffe9a0';
        ctx.fillRect(lx - 7, 60, 18, 5);
      }
      ctx.fillStyle = '#1e2a22';
      ctx.fillRect(0, 212, W, 28);

      var finishX = anchor + (tier.length - playerDist);
      if (finishX > -20 && finishX < W + 20) {
        ctx.fillStyle = '#f4efe8';
        ctx.fillRect(finishX, 90, 4, 122);
        var stripe;
        for (stripe = 0; stripe < 8; stripe++) {
          ctx.fillStyle = stripe % 2 ? '#1a1a1a' : '#f4efe8';
          ctx.fillRect(finishX + 4, 96 + stripe * 14, 10, 14);
        }
      }

      function screenX(dist) { return anchor + (dist - playerDist); }
      var layer;
      for (layer = 0; layer < 3; layer++) {
        var gy = grounds[layer];
        var sc = scales[layer];
        obstacles.forEach(function (o) {
          if (o.lane !== layer) return;
          var sx = screenX(o.dist);
          if (sx < -70 || sx > W + 70) return;
          drawObstacle(ctx, o, sx, gy, sc);
        });
        rivals.forEach(function (r) {
          if (r.lane !== layer) return;
          var sx = screenX(r.dist);
          if (sx < -90 || sx > W + 90) return;
          drawCar(ctx, r.id, sx, gy, sc, {
            scale: sc,
            paint: r.paint,
            moving: true,
            tick: tick
          });
        });
        if (lane === layer) {
          drawCar(ctx, car.id || 'beater', anchor, gy, sc, {
            scale: sc,
            paint: car.paint || '',
            engine: car.engine || 0,
            tires: car.tires || 0,
            rims: car.rims || '',
            kit: car.kit || '',
            spoiler: car.spoiler || '',
            tint: car.tint || '',
            neon: car.neon || '',
            hood: car.hood || '',
            moving: true,
            tick: tick,
            bob: slow > 0 ? 1 : 0
          });
        }
      }

      ctx.fillStyle = '#f0e6d8';
      ctx.fillRect(16, 10, Math.round((W - 32) * Math.min(1, playerDist / tier.length)), 6);
      ctx.strokeStyle = '#e8c040';
      ctx.lineWidth = 1;
      ctx.strokeRect(16, 10, W - 32, 6);
      if (slow > 0) {
        ctx.fillStyle = 'rgba(255, 42, 42, 0.18)';
        ctx.fillRect(0, 0, W, H);
      }
    }, dead, bag);
  }

  /* -------------------------------------------------------- smuggle */

  function smuggle(host, opts, finish, dead, bag) {
    var view = board(440, 160);
    var steps = 0;
    var perfect = 0;
    var t = 0;
    var look = 1.1;
    var away = 0.85;
    var latch = false;
    var saw = true;
    var status = statusLine(host, 'Slide the crate while the guard faces the water. 0 of 4.');
    host.appendChild(view.c);
    var btn = el('button', { type: 'button', class: 'btn primary', text: 'Slide' });
    host.appendChild(btn);

    function watching() {
      var cycle = look + away;
      var into = t % cycle;
      return into < look;
    }

    function slide() {
      if (dead() || steps >= 4 || latch) return;
      latch = true;
      var ok = !watching();
      if (ok) perfect += 1;
      steps += 1;
      look = Math.max(0.55, look - 0.08);
      away = Math.max(0.42, away - 0.05);
      if (steps >= 4) {
        finish({
          perfect: perfect,
          total: 4,
          win: perfect >= 3,
          hit: perfect >= 3,
          note: perfect >= 3 ? 'The crate changes hands.' : 'A light finds the crate.'
        });
        return;
      }
      status.textContent = (watching() ? 'He is looking.' : 'His back is turned.') + '   Quiet ' + perfect + '   ·   ' + steps + ' of 4.';
    }

    listen(btn, 'click', slide, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        slide();
      }
    }, bag);

    loop(function (dt) {
      t += dt;
      var see = watching();
      if (see !== saw) {
        saw = see;
        latch = false;
      }
      var ctx = view.ctx;
      ctx.fillStyle = '#120c18';
      ctx.fillRect(0, 0, 440, 160);
      ctx.fillStyle = '#241828';
      ctx.fillRect(0, 110, 440, 50);
      ctx.fillStyle = see ? 'rgba(255,220,120,0.35)' : 'rgba(80,80,120,0.2)';
      ctx.beginPath();
      ctx.moveTo(330, 48);
      ctx.lineTo(see ? 80 : 420, 150);
      ctx.lineTo(see ? 200 : 300, 150);
      ctx.fill();
      var watch = castSprite('guard');
      if (watch) drawAvatar(ctx, watch, 360, 110, 1, !!see);
      else {
        ctx.fillStyle = '#d7c4a4';
        ctx.fillRect(312, 36, 28, 40);
      }
      ctx.fillStyle = '#6a3a28';
      ctx.fillRect(40 + steps * 36, 96, 28, 18);
    }, dead, bag);
  }

  /* ----------------------------------------------------------- chop */

  function chop(host, opts, finish, dead, bag) {
    var view = board(440, 180);
    var spots = [
      { x: 90, y: 70 }, { x: 170, y: 48 }, { x: 250, y: 48 },
      { x: 330, y: 78 }, { x: 210, y: 120 }
    ];
    var order = shuffle([0, 1, 2, 3, 4]);
    var n = 0;
    var perfect = 0;
    var left = 0;
    var dwell = Math.max(0.42, 0.85 - Math.min(12, opts.level || 1) * 0.03);
    var status = statusLine(host, 'Torch the white bolt. Keys 1 to 5.');
    host.appendChild(view.c);

    function hitIndex(best) {
      if (dead() || n >= 5 || best < 0) return;
      if (best === order[n]) perfect += 1;
      n += 1;
      left = dwell;
      if (n >= 5) {
        finish({
          perfect: perfect,
          total: 5,
          win: perfect >= 4,
          hit: perfect >= 4,
          note: perfect >= 4 ? 'The shell comes apart clean.' : 'The torch wanders. Rico swears.'
        });
        return;
      }
      status.textContent = 'Bolt ' + (n + 1) + ' of 5.   Clean ' + perfect + '.';
    }

    function hitAt(ev) {
      if (dead() || n >= 5) return;
      var rect = view.c.getBoundingClientRect();
      var x = (ev.clientX - rect.left) * (view.w / Math.max(1, rect.width));
      var y = (ev.clientY - rect.top) * (view.h / Math.max(1, rect.height));
      var best = -1;
      var bestD = 28;
      var i;
      for (i = 0; i < spots.length; i++) {
        var d = Math.hypot(spots[i].x - x, spots[i].y - y);
        if (d < bestD) { bestD = d; best = i; }
      }
      hitIndex(best);
    }

    listen(view.c, 'pointerdown', hitAt, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e) || n >= 5) return;
      if (e.key >= '1' && e.key <= '5') {
        e.preventDefault();
        hitIndex(parseInt(e.key, 10) - 1);
      }
    }, bag);
    loop(function (dt) {
      left -= dt;
      if (n < 5 && left <= 0) {
        n += 1;
        left = dwell;
        if (n >= 5) {
          finish({
            perfect: perfect,
            total: 5,
            win: perfect >= 4,
            hit: perfect >= 4,
            note: perfect >= 4 ? 'The shell comes apart clean.' : 'The torch wanders. Rico swears.'
          });
          return;
        }
        status.textContent = 'Bolt ' + (n + 1) + ' of 5.   Clean ' + perfect + '.';
      }
      var ctx = view.ctx;
      ctx.fillStyle = '#1a120c';
      ctx.fillRect(0, 0, 440, 180);
      ctx.strokeStyle = '#5a4030';
      ctx.lineWidth = 8;
      ctx.strokeRect(70, 40, 280, 90);
      ctx.fillStyle = '#2a2018';
      ctx.fillRect(150, 58, 70, 36);
      spots.forEach(function (s, i) {
        var hot = n < 5 && order[n] === i;
        ctx.fillStyle = hot ? '#fff4d0' : '#8a4a28';
        ctx.beginPath();
        ctx.arc(s.x, s.y, hot ? 12 : 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a120c';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1), s.x, s.y + 4);
      });
    }, dead, bag);
    left = dwell;
  }

  /* ----------------------------------------------------------- file */

  function file(host, opts, finish, dead, bag) {
    var pile = shuffle([
      { name: 'Pier overtime sheets', drawer: 'Streets' },
      { name: 'Ward intake, no names', drawer: 'Ward' },
      { name: 'Vice ledger, circled', drawer: 'Vice' },
      { name: 'Dock manifest, rewritten', drawer: 'Streets' },
      { name: 'Night clinic vouchers', drawer: 'Ward' },
      { name: 'Royale skim, unsigned', drawer: 'Vice' },
      { name: 'Precinct courtesy list', drawer: 'Streets' },
      { name: 'Morgue release', drawer: 'Ward' }
    ]).slice(0, 4);
    var drawers = ['Ward', 'Streets', 'Vice'];
    var n = 0;
    var perfect = 0;
    var status = statusLine(host, 'Folder 1 of 4. Keys 1 to 3.');
    var waiting = '';
    var line = el('p', { class: 'play-note', text: '' });
    var row = el('div', { class: 'mini-row' });
    var bar = el('div', { class: 'mini-timer' });
    var fill = el('span');
    var timer = 0;
    var limit = Math.max(2200, 3600 - Math.min(10, opts.level || 1) * 60);
    var start = 0;
    bar.appendChild(fill);
    host.appendChild(line);
    host.appendChild(bar);
    host.appendChild(row);
    bag.push(function () { clearInterval(timer); });

    function chooseDrawer(name) {
      if (dead() || !waiting) return;
      if (name === waiting) perfect += 1;
      waiting = '';
      n += 1;
      clearInterval(timer);
      go();
    }

    function go() {
      if (n >= 4) {
        waiting = '';
        finish({
          perfect: perfect,
          total: 4,
          win: perfect > 0,
          note: perfect + ' of 4 folders found the right drawer.'
        });
        return;
      }
      var item = pile[n];
      waiting = item.drawer;
      status.textContent = 'Folder ' + (n + 1) + ' of 4   ·   clean ' + perfect + '   ·   keys 1 to 3';
      line.textContent = item.name;
      row.innerHTML = '';
      drawers.forEach(function (name) {
        var b = el('button', { type: 'button', class: 'btn mini-choice', text: name });
        listen(b, 'click', function () { chooseDrawer(name); }, bag);
        row.appendChild(b);
      });
      start = Date.now();
      clearInterval(timer);
      timer = setInterval(function () {
        if (dead()) return;
        var leftAmt = 1 - (Date.now() - start) / limit;
        fill.style.width = Math.max(0, leftAmt * 100) + '%';
        if (leftAmt <= 0) {
          n += 1;
          clearInterval(timer);
          go();
        }
      }, 40);
    }
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e) || !waiting) return;
      var nkey = parseInt(e.key, 10);
      if (!(nkey >= 1 && nkey <= row.children.length)) return;
      e.preventDefault();
      chooseDrawer(row.children[nkey - 1].textContent);
    }, bag);
    go();
  }

  /* ---------------------------------------------------------- calls */

  function calls(host, opts, finish, dead, bag) {
    var names = ['Left', 'Right', 'Slip', 'Guard'];
    var keys = { a: 0, d: 1, w: 2, s: 3, arrowleft: 0, arrowright: 1, arrowup: 2, arrowdown: 3 };
    var total = opts.total || 4;
    var seq = [];
    var i;
    for (i = 0; i < total; i++) seq.push(Math.floor(Math.random() * 4));
    var watch = opts.echo;
    var step = 0;
    var perfect = 0;
    var input = !watch;
    var timer = 0;
    var status = statusLine(host, watch ? 'Watch the bag.' : 'Match the mitt.');
    var big = el('p', { class: 'mini-call', text: '' });
    var row = el('div', { class: 'mini-row' });
    host.appendChild(big);
    host.appendChild(row);
    host.appendChild(el('p', { class: 'stat-line', text: 'A left, D right, W slip, S guard. Player 2 uses the arrow keys.' }));
    bag.push(function () { clearTimeout(timer); });

    var closed = false;
    function done() {
      if (closed || dead()) return;
      closed = true;
      input = false;
      clearTimeout(timer);
      finish({
        perfect: perfect,
        total: total,
        win: perfect >= Math.ceil(total * 0.75),
        edge: perfect >= Math.ceil(total * 0.75),
        note: perfect + ' of ' + total + ' calls clean.'
      });
    }

    function showLive() {
      if (dead() || watch) return;
      if (step >= total) return;
      input = true;
      big.className = 'mini-call';
      big.textContent = names[seq[step]];
      status.textContent = 'Call ' + (step + 1) + ' of ' + total;
      timer = setTimeout(function () {
        if (!input || dead()) return;
        input = false;
        big.className = 'mini-call bad';
        step += 1;
        if (step >= total) done();
        else showLive();
      }, Math.max(520, 820 - Math.min(10, opts.level || 1) * 20));
    }

    function press(idx) {
      if (dead() || !input) return;
      input = false;
      clearTimeout(timer);
      var ok = seq[step] === idx;
      big.textContent = names[idx];
      big.className = 'mini-call ' + (ok ? 'good' : 'bad');
      if (watch && !ok) {
        if (closed || dead()) return;
        closed = true;
        clearTimeout(timer);
        finish({
          perfect: perfect,
          total: total,
          win: false,
          edge: false,
          note: 'The bag eats the combo at ' + perfect + ' of ' + total + '.'
        });
        return;
      }
      if (ok) perfect += 1;
      step += 1;
      if (step >= total) done();
      else if (watch) {
        input = true;
        status.textContent = 'Hit it back. ' + step + ' of ' + total + '.';
      } else showLive();
    }

    names.forEach(function (name, idx) {
      var b = el('button', { type: 'button', class: 'btn mini-choice', text: name });
      listen(b, 'click', function () { press(idx); }, bag);
      row.appendChild(b);
    });
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      var k = keys[(e.key || '').toLowerCase()];
      if (k === undefined) return;
      e.preventDefault();
      press(k);
    }, bag);

    if (!watch) {
      showLive();
      return;
    }

    function playShow(idx) {
      if (dead()) return;
      if (idx >= total) {
        input = true;
        step = 0;
        big.textContent = 'Your combination.';
        status.textContent = 'Hit it back. 0 of ' + total + '.';
        return;
      }
      input = false;
      big.className = 'mini-call';
      big.textContent = names[seq[idx]];
      status.textContent = 'Watch ' + (idx + 1) + ' of ' + total;
      timer = setTimeout(function () { playShow(idx + 1); }, 520);
    }
    playShow(0);
  }

  /* ----------------------------------------------------------- cups */

  function cups(host, opts, finish, dead, bag) {
    var ball = 0;
    var swaps = 0;
    var maxSwaps = 5;
    var timer = 0;
    var live = false;
    var round = 0;
    var wins = 0;
    var status = statusLine(host, 'Three rounds. Stay with the ball twice.');
    var row = el('div', { class: 'mini-row' });
    var buttons = [];
    host.appendChild(row);
    bag.push(function () { clearTimeout(timer); });

    function paint(mark) {
      buttons.forEach(function (b, i) {
        b.className = 'btn mini-pad' + (mark === i ? ' lit' : '');
        b.textContent = (!live && mark === ball && swaps === 0) ? '●' : (i + 1);
      });
    }

    function pick(i) {
      if (dead() || !live) return;
      live = false;
      var win = i === ball;
      if (win) wins += 1;
      buttons[i].className = 'btn mini-pad ' + (win ? 'good' : 'bad');
      status.textContent = (win ? 'You stay with the ball.' : 'Dutch had it under another cup.') + '   ' + wins + ' of 3.';
      round += 1;
      timer = setTimeout(function () {
        if (dead()) return;
        if (round >= 3) {
          finish({
            perfect: wins,
            total: 3,
            win: wins >= 2,
            note: wins + ' of 3. ' + (wins >= 2 ? 'You read Dutch.' : 'Dutch keeps the ball.')
          });
          return;
        }
        beginShuffle();
      }, 420);
    }

    var i;
    for (i = 0; i < 3; i++) {
      (function (n) {
        var b = el('button', { type: 'button', class: 'btn mini-pad', text: String(n + 1) });
        listen(b, 'click', function () { pick(n); }, bag);
        buttons.push(b);
        row.appendChild(b);
      })(i);
    }
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        e.preventDefault();
        pick(parseInt(e.key, 10) - 1);
      }
    }, bag);
    function beginShuffle() {
      ball = Math.floor(Math.random() * 3);
      swaps = 0;
      maxSwaps = 5 + round * 2;
      live = false;
      paint(ball);
      status.textContent = 'Round ' + (round + 1) + ' of 3. Eyes on the cup.';
      timer = setTimeout(swapOnce, 600);
    }

    function swapOnce() {
      if (dead()) return;
      buttons.forEach(function (b, i) { b.textContent = String(i + 1); });
      if (swaps >= maxSwaps) {
        live = true;
        paint(-1);
        status.textContent = 'Round ' + (round + 1) + '. Where is it? Keys 1 to 3.';
        return;
      }
      var a = Math.floor(Math.random() * 3);
      var b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
      if (ball === a) ball = b;
      else if (ball === b) ball = a;
      swaps += 1;
      buttons[a].className = 'btn mini-pad lit';
      buttons[b].className = 'btn mini-pad lit';
      status.textContent = 'Shuffle ' + swaps + ' of ' + maxSwaps + '.';
      timer = setTimeout(function () {
        paint(-1);
        timer = setTimeout(swapOnce, Math.max(90, 260 - swaps * 22));
      }, Math.max(120, 280 - swaps * 18));
    }
    beginShuffle();
  }

  /* ---------------------------------------------------------- photo */

  function photo(host, opts, finish, dead, bag) {
    var view = board(440, 160);
    var pos = [0.02, 0.02, 0.04];
    var vel = [0.18, 0.2, 0.17];
    var snapped = false;
    var elapsed = 0;
    var juice = 1;
    var whipping = false;
    var colors = ['#e8c040', '#c94a4a', '#7eb6e0'];
    var names = ['You', 'Dee', 'Rico'];
    var status = statusLine(host, 'Hold the whip to push your horse. Snap when you lead at the line.');
    host.appendChild(view.c);
    var btn = el('button', { type: 'button', class: 'btn primary', text: 'Snap' });
    var whip = el('button', { type: 'button', class: 'btn', text: 'Whip' });
    host.appendChild(el('div', { class: 'mini-row' }, [whip, btn]));

    function leader() {
      var lead = 0;
      var i;
      for (i = 1; i < 3; i++) if (pos[i] > pos[lead]) lead = i;
      var second = lead === 0 ? 1 : 0;
      for (i = 0; i < 3; i++) if (i !== lead && pos[i] > pos[second]) second = i;
      return { lead: lead, gap: pos[lead] - pos[second] };
    }

    function snap() {
      if (dead() || snapped) return;
      snapped = true;
      var info = leader();
      var matches = 1;
      if (info.lead === 0 && pos[0] > 0.76 && pos[0] < 0.98 && info.gap > 0.035) matches = 3;
      else if (info.lead === 0 && pos[0] > 0.55) matches = 2;
      finish({
        perfect: matches,
        total: 3,
        matches: matches,
        win: matches >= 2,
        note: matches >= 3 ? 'Photo finish. You own the frame.' : (matches === 2 ? 'You are in front. The house nods.' : 'The frame belongs to someone else.')
      });
    }

    listen(btn, 'click', snap, bag);
    listen(whip, 'pointerdown', function (e) {
      e.preventDefault();
      whipping = true;
    }, bag);
    listen(window, 'pointerup', function () { whipping = false; }, bag);
    listen(view.c, 'pointerdown', snap, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e)) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        snap();
      } else if (e.key === 'w' || e.key === 'W' || e.key === 'Shift') {
        whipping = true;
        e.preventDefault();
      }
    }, bag);
    listen(window, 'keyup', function (e) {
      if (e.key === 'w' || e.key === 'W' || e.key === 'Shift') whipping = false;
    }, bag);

    loop(function (dt) {
      if (snapped) return;
      if (whipping && juice > 0.02) {
        vel[0] += dt * 0.45;
        juice -= dt * 0.5;
      } else if (!whipping) {
        juice = Math.min(1, juice + dt * 0.22);
      }
      elapsed += dt;
      var i;
      for (i = 0; i < 3; i++) {
        vel[i] += (Math.random() - 0.48) * dt * 0.55;
        if (vel[i] < 0.1) vel[i] = 0.1;
        if (vel[i] > 0.32) vel[i] = 0.32;
        pos[i] += vel[i] * dt;
      }
      var ctx = view.ctx;
      ctx.fillStyle = '#10140e';
      ctx.fillRect(0, 0, 440, 160);
      ctx.fillStyle = '#24301c';
      ctx.fillRect(0, 36, 440, 108);
      ctx.strokeStyle = '#f4efe4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(360, 28);
      ctx.lineTo(360, 150);
      ctx.stroke();
      for (i = 0; i < 3; i++) {
        var x = 20 + Math.min(0.98, pos[i]) * 340;
        ctx.fillStyle = colors[i];
        ctx.fillRect(x, 48 + i * 32, 36, 16);
        ctx.fillStyle = '#f0e6d8';
        ctx.font = '12px sans-serif';
        ctx.fillText(names[i], 8, 60 + i * 32);
      }
      ctx.fillStyle = '#1a120c';
      ctx.fillRect(16, 148, 80, 6);
      ctx.fillStyle = whipping ? '#ffcc00' : '#e8c040';
      ctx.fillRect(16, 148, 80 * Math.max(0, juice), 6);
      if (elapsed > 8.5 || pos[0] >= 1 || pos[1] >= 1 || pos[2] >= 1) snap();
    }, dead, bag);
  }

  /* --------------------------------------------------------- corner */

  function corner(host, opts, finish, dead, bag) {
    var view = board(440, 160);
    var plan = [
      { kind: 'buyer', name: 'Kid' },
      { kind: 'cop', name: 'Badge' },
      { kind: 'regular', name: 'Regular' },
      { kind: 'buyer', name: 'Dock' },
      { kind: 'cop', name: 'Plain' },
      { kind: 'buyer', name: 'Suit' }
    ];
    var travel = 0;
    var perfect = 0;
    var served = 0;
    var burned = 0;
    var sold = {};
    var resolved = {};
    var doneRun = false;
    var mark = 168;
    var speed = 84 + Math.min(10, opts.level || 1) * 3;
    var status = statusLine(host, 'Sell to a buyer in the gold. The gold coat counts double. Let the badges walk.');
    host.appendChild(view.c);

    function screenX(i) { return 420 + i * 188 - travel; }

    function sell() {
      if (dead() || doneRun) return;
      var i;
      for (i = 0; i < plan.length; i++) {
        if (resolved[i] || sold[i]) continue;
        if (Math.abs(screenX(i) - mark) <= 32) {
          sold[i] = true;
          return;
        }
      }
    }

    listen(view.c, 'pointerdown', sell, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e) || doneRun) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        sell();
      }
    }, bag);

    loop(function (dt) {
      if (doneRun) return;
      travel += speed * dt;
      var i;
      var pending = 0;
      for (i = 0; i < plan.length; i++) {
        if (resolved[i]) continue;
        if (screenX(i) < mark - 40) {
          resolved[i] = true;
          var kind = plan[i].kind;
          var buyer = kind === 'buyer' || kind === 'regular';
          var ok = buyer ? !!sold[i] : !sold[i];
          if (sold[i] && kind === 'regular') served += 2;
          else if (sold[i] && buyer) served += 1;
          if (sold[i] && !buyer) burned += 1;
          if (ok) perfect += 1;
        } else pending += 1;
      }
      status.textContent = 'Clean ' + perfect + '   ·   served ' + served + '   ·   badges ' + burned;
      var ctx = view.ctx;
      ctx.fillStyle = '#141018';
      ctx.fillRect(0, 0, 440, 160);
      ctx.fillStyle = '#2a241c';
      ctx.fillRect(0, 108, 440, 52);
      ctx.fillStyle = '#e8c040';
      ctx.fillRect(mark - 2, 36, 3, 80);
      for (i = 0; i < plan.length; i++) {
        var sx = screenX(i);
        if (sx < -30 || sx > 470) continue;
        var cop = plan[i].kind === 'cop';
        var regular = plan[i].kind === 'regular';
        var who = cop
          ? (plan[i].name === 'Plain' ? 'plain' : 'cop')
          : (regular ? 'regular' : (plan[i].name === 'Dock' ? 'dock' : (plan[i].name === 'Suit' ? 'suit' : 'buyer')));
        var body = castSprite(who);
        if (body) drawAvatar(ctx, body, sx, 108, 1, true);
        else {
          ctx.fillStyle = cop ? '#1a3a78' : (regular ? '#e8c040' : '#6a3a28');
          ctx.fillRect(sx - 10, 72, 20, 32);
          ctx.fillStyle = cop ? '#c9d4ee' : (regular ? '#fff6ea' : '#e0b090');
          ctx.fillRect(sx - 8, 60, 16, 14);
        }
        if (regular && !resolved[i]) {
          ctx.fillStyle = '#ffcc00';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('2x', sx, 22);
          ctx.textAlign = 'left';
        }
        if (sold[i]) {
          ctx.fillStyle = cop ? '#ff2a2a' : '#00ff66';
          ctx.fillRect(sx - 4, 100, 8, 6);
        }
      }
      if (pending === 0) {
        doneRun = true;
        finish({
          perfect: perfect,
          served: served,
          total: plan.length,
          burned: burned,
          win: perfect >= 3,
          note: perfect + ' of ' + plan.length + ' passed clean. Served ' + served + '.' + (burned ? ' A badge took a taste.' : '')
        });
      }
    }, dead, bag);
  }

  /* ---------------------------------------------------------- shake */

  function shake(host, opts, finish, dead, bag) {
    var view = board(440, 180);
    var px = 210;
    var py = 156;
    var hits = 0;
    var t = 0;
    var held = { u: false, d: false, l: false, r: false };
    var cars = [
      { y: 118, x: -20, v: 110, w: 78 },
      { y: 74, x: 420, v: -150, w: 78 },
      { y: 30, x: 40, v: 180, w: 70 }
    ];
    var status = statusLine(host, 'Cross to the alley. Arrows or WASD. Do not kiss a cruiser.');
    host.appendChild(view.c);
    var row = el('div', { class: 'mini-row' });
    host.appendChild(row);
    [['Up', 'u'], ['Down', 'd'], ['Left', 'l'], ['Right', 'r']].forEach(function (pair) {
      var b = el('button', { type: 'button', class: 'btn mini-choice', text: pair[0] });
      listen(b, 'pointerdown', function (e) {
        e.preventDefault();
        held[pair[1]] = true;
      }, bag);
      listen(b, 'pointerup', function () { held[pair[1]] = false; }, bag);
      listen(b, 'pointerleave', function () { held[pair[1]] = false; }, bag);
      row.appendChild(b);
    });

    function setKey(e, on) {
      if (typing(e)) return;
      var k = e.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') held.u = on;
      else if (k === 'ArrowDown' || k === 's' || k === 'S') held.d = on;
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') held.l = on;
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') held.r = on;
      else return;
      e.preventDefault();
    }
    listen(window, 'keydown', function (e) { setKey(e, true); }, bag);
    listen(window, 'keyup', function (e) { setKey(e, false); }, bag);

    function endRun() {
      var lanes = 0;
      if (py < 118) lanes += 1;
      if (py < 74) lanes += 1;
      if (py < 30) lanes += 1;
      var perfect = Math.max(0, lanes - hits);
      finish({
        perfect: perfect,
        total: 3,
        win: perfect >= 2,
        note: perfect >= 3 ? 'You come in clean. Hale is bored.' : (perfect >= 2 ? 'You shook most of the tail.' : 'They watched you the whole way.')
      });
    }

    loop(function (dt) {
      t += dt;
      var step = 150 * dt;
      if (held.u) py -= step;
      if (held.d) py += step;
      if (held.l) px -= step;
      if (held.r) px += step;
      if (px < 12) px = 12;
      if (px > 420) px = 420;
      if (py > 164) py = 164;
      if (py < 8) py = 8;
      cars.forEach(function (car) {
        car.x += car.v * dt * (1 + Math.min(8, opts.level || 1) * 0.03);
        if (car.x > 480) car.x = -90;
        if (car.x < -100) car.x = 470;
        var overlap = Math.abs((car.x + car.w / 2) - px) < car.w / 2 + 6 && Math.abs(car.y - py) < 16;
        if (overlap && t - (car.hitAt || -9) > 0.7) {
          car.hitAt = t;
          hits += 1;
          py = Math.min(164, py + 28);
        }
      });
      status.textContent = 'Tail ' + hits + '   ·   ' + Math.max(0, 8 - Math.floor(t)) + 's';
      var ctx = view.ctx;
      ctx.fillStyle = '#10141c';
      ctx.fillRect(0, 0, 440, 180);
      ctx.fillStyle = '#1c2838';
      ctx.fillRect(0, 0, 440, 22);
      ctx.fillStyle = '#8a8070';
      ctx.fillRect(24, 8, 80, 8);
      var cruiser = castSprite('cop');
      cars.forEach(function (car) {
        ctx.fillStyle = '#1a3a78';
        ctx.fillRect(car.x, car.y - 10, car.w, 20);
        ctx.fillStyle = '#9fd0e8';
        ctx.fillRect(car.x + 8, car.y - 6, 16, 8);
        paintWindowFace(ctx, cruiser, car.x + 9, car.y - 6, 14, 8);
        ctx.fillStyle = '#ff2a2a';
        ctx.fillRect(car.x + car.w - 10, car.y - 4, 6, 4);
      });
      var runner = heroSprite();
      if (runner) drawAvatar(ctx, runner, px, py + 16, 0.5, px > 220);
      else {
        ctx.fillStyle = '#f0e6d8';
        ctx.fillRect(px - 6, py - 12, 12, 22);
      }
      if (py <= 16 || t >= 8) endRun();
    }, dead, bag);
  }

  /* ---------------------------------------------------------- rumor */

  function rumor(host, opts, finish, dead, bag) {
    var jobs = [
      { name: 'Dutch', line: 'The jewelry glass is soft after two. Soft like a jaw at closing time.' },
      { name: 'Nix', line: 'An armored truck idles behind the bank at dusk. Driver eats a sandwich and checks his phone like a tourist.' },
      { name: 'Goldie', line: 'The Royale vault door sticks if you hit it twice. Twice, not twenty, hero.' },
      { name: 'Marlow', line: 'A liquor count comes up short on Harbor tonight. Short counts make loud men.' }
    ];
    var noise = [
      { name: 'Lefty', line: 'Sal burned another tray. The street can smell it and the gulls are circling like it is a funeral.' },
      { name: 'Roxy', line: 'Seventh is swinging tonight. Bring your hands, not the gun, the gun makes it a story.' },
      { name: 'Edie', line: 'The Herald lead is dull. Nobody reads a Tuesday, not even the people in it.' },
      { name: 'Vega', line: 'The bag does not care what your name is. It is wood and sand and it has never once cared.' },
      { name: 'Dee', line: 'Lot 9 has a judge on the lot with a cracked manifold and an attitude about it.' }
    ];
    var truth = jobs[Math.floor(Math.random() * jobs.length)];
    truth.job = true;
    var shown = shuffle([truth].concat(shuffle(noise).slice(0, 3)));
    var status = statusLine(host, 'Listen. One of them named a job.');
    var list = el('div', { class: 'mini-rumor' });
    var row = el('div', { class: 'mini-row' });
    var timer = 0;
    var openPick = false;
    host.appendChild(list);
    host.appendChild(row);
    bag.push(function () { clearTimeout(timer); });
    shown.forEach(function (voice) {
      list.appendChild(el('p', { class: 'stat-line', text: voice.name + ': ' + voice.line }));
    });
    timer = setTimeout(function () {
      if (dead()) return;
      list.innerHTML = '';
      openPick = true;
      status.textContent = 'Who named the job?';
      shown.forEach(function (voice) {
        var b = el('button', { type: 'button', class: 'btn mini-choice', text: voice.name });
        listen(b, 'click', function () { pickRumor(voice); }, bag);
        row.appendChild(b);
      });
    }, 3200);
    function pickRumor(voice) {
      if (!openPick || dead()) return;
      openPick = false;
      var ok = !!voice.job;
      finish({
        perfect: ok ? 1 : 0,
        total: 1,
        win: ok,
        note: ok ? (voice.name + ' had the job.') : 'That was bar talk. The job walked.'
      });
    }
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e) || !openPick) return;
      var nkey = parseInt(e.key, 10);
      if (!(nkey >= 1 && nkey <= shown.length)) return;
      e.preventDefault();
      pickRumor(shown[nkey - 1]);
    }, bag);
  }

  /* ----------------------------------------------------------- till */

  function till(host, opts, finish, dead, bag) {
    var view = board(440, 168);
    var bills = [20, 50, 100, 75, 120, 180, 250, 400];
    var total = 5;
    var n = 0;
    var perfect = 0;
    var round = null;
    var left = 0;
    var limit = 0;
    var status = statusLine(host, 'Match the count. Keys 1, 2, and 3.');
    host.appendChild(view.c);

    function deal() {
      if (n >= total) {
        round = null;
        finish({
          perfect: perfect,
          total: total,
          win: perfect >= 4,
          note: perfect + ' of ' + total + ' drawers matched.'
        });
        return;
      }
      var want = bills[Math.floor(Math.random() * bills.length)];
      var piles = [want];
      var guard = 0;
      while (piles.length < 3 && guard < 20) {
        guard += 1;
        var other = bills[Math.floor(Math.random() * bills.length)];
        if (piles.indexOf(other) < 0) piles.push(other);
      }
      piles = shuffle(piles);
      round = { want: want, piles: piles };
      limit = Math.max(1.7, 3.6 - n * 0.35 - Math.min(8, opts.level || 1) * 0.04);
      left = limit;
      status.textContent = 'Drawer ' + (n + 1) + ' of ' + total + '  ·  $' + want;
    }

    function pick(i) {
      if (dead() || !round) return;
      if (round.piles[i] === round.want) perfect += 1;
      round = null;
      n += 1;
      deal();
    }

    listen(view.c, 'pointerdown', function (e) {
      var rect = view.c.getBoundingClientRect();
      if (!rect.width) return;
      var x = (e.clientX - rect.left) * (view.w / rect.width);
      if (x < 146) pick(0);
      else if (x < 293) pick(1);
      else pick(2);
    }, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e) || !round) return;
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        e.preventDefault();
        pick(parseInt(e.key, 10) - 1);
      }
    }, bag);

    deal();
    loop(function (dt) {
      if (dead() || !round) return;
      left -= dt;
      if (left <= 0) {
        round = null;
        n += 1;
        deal();
        return;
      }
      var ctx = view.ctx;
      var i;
      ctx.fillStyle = '#12161c';
      ctx.fillRect(0, 0, 440, 168);
      ctx.fillStyle = '#2a313c';
      ctx.fillRect(0, 118, 440, 50);
      ctx.fillStyle = '#f4efe4';
      ctx.fillRect(0, 118, 440, 3);
      ctx.fillStyle = '#f0e6d8';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('$' + round.want, 220, 28);
      for (i = 0; i < 3; i++) {
        var x = 40 + i * 140;
        ctx.fillStyle = '#3a3428';
        ctx.fillRect(x, 58, 72, 48);
        ctx.fillStyle = '#f0d878';
        ctx.fillRect(x, 58, 22, 10);
        ctx.fillStyle = '#1a120c';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText('$' + round.piles[i], x + 36, 88);
        ctx.fillStyle = '#c8b890';
        ctx.font = '12px sans-serif';
        ctx.fillText(String(i + 1), x + 36, 106);
      }
      ctx.fillStyle = '#1a120c';
      ctx.fillRect(20, 146, 400, 8);
      ctx.fillStyle = left < limit * 0.3 ? '#ff2a2a' : '#e8c040';
      ctx.fillRect(20, 146, Math.max(0, left / limit) * 400, 8);
    }, dead, bag);
  }

  /* ---------------------------------------------------------- range */

  function range(host, opts, finish, dead, bag) {
    var view = board(440, 160);
    var plan = shuffle(['armed', 'armed', 'clerk', 'armed', 'clerk', 'armed']);
    var travel = 0;
    var perfect = 0;
    var headHits = 0;
    var resolved = {};
    var shot = {};
    var heads = {};
    var doneRun = false;
    var mark = 210;
    var speed = 72 + Math.min(12, opts.level || 1) * 4;
    var status = statusLine(host, 'Fire on an armed target in the gold. A head in the bright band pays extra. Let the clerk pass.');
    host.appendChild(view.c);

    function screenX(i) { return 430 + i * 168 - travel; }

    function bobOf(i) { return Math.sin(travel * 0.05 + i * 1.7) * 16; }

    function headCenter(i) { return 70 + bobOf(i) - 7; }

    function fire() {
      if (dead() || doneRun) return;
      var i;
      for (i = 0; i < plan.length; i++) {
        if (resolved[i] || shot[i]) continue;
        if (Math.abs(screenX(i) - mark) <= 26) {
          shot[i] = true;
          if (plan[i] === 'armed' && headCenter(i) > 60 && headCenter(i) < 86) heads[i] = true;
          return;
        }
      }
    }

    listen(view.c, 'pointerdown', fire, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e) || doneRun) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        fire();
      }
    }, bag);

    loop(function (dt) {
      if (doneRun || dead()) return;
      travel += speed * dt;
      var i;
      var pending = 0;
      for (i = 0; i < plan.length; i++) {
        if (resolved[i]) continue;
        if (screenX(i) < mark - 36) {
          resolved[i] = true;
          var armed = plan[i] === 'armed';
          if (armed ? !!shot[i] : !shot[i]) perfect += 1;
          if (heads[i]) headHits += 1;
        } else pending += 1;
      }
      status.textContent = 'Clean shots ' + perfect + ' of ' + plan.length + (headHits ? ('   ·   heads ' + headHits) : '');
      if (!pending) {
        doneRun = true;
        finish({
          perfect: perfect,
          total: plan.length,
          heads: headHits,
          win: perfect >= 4,
          note: perfect + ' of ' + plan.length + ' calls on the lane.' + (headHits ? (' ' + headHits + ' in the head.') : '')
        });
        return;
      }
      var ctx = view.ctx;
      ctx.fillStyle = '#14120e';
      ctx.fillRect(0, 0, 440, 160);
      ctx.fillStyle = '#2a261c';
      ctx.fillRect(0, 112, 440, 48);
      ctx.fillStyle = '#e8c040';
      ctx.fillRect(mark - 16, 36, 32, 78);
      ctx.fillStyle = '#fff1a8';
      ctx.fillRect(mark - 16, 60, 32, 26);
      ctx.fillStyle = '#1a1408';
      ctx.fillRect(mark - 1, 36, 2, 78);
      for (i = 0; i < plan.length; i++) {
        var sx = screenX(i);
        if (sx < -24 || sx > 480 || resolved[i]) continue;
        var armed = plan[i] === 'armed';
        var by = 70 + bobOf(i);
        var lane = castSprite(armed ? (i % 2 ? 'armed2' : 'armed') : (i % 2 ? 'clerk2' : 'clerk'));
        if (lane) drawAvatar(ctx, lane, sx, headCenter(i), 1, true, 20);
        else {
          ctx.fillStyle = armed ? '#1a2438' : '#e4d2bc';
          ctx.fillRect(sx - 8, by, 16, 36);
          ctx.fillStyle = armed ? '#c9d4ee' : '#8a623c';
          ctx.fillRect(sx - 6, by - 14, 12, 14);
        }
        if (shot[i]) {
          ctx.fillStyle = heads[i] ? '#ff2a2a' : '#ffcc00';
          ctx.beginPath();
          ctx.arc(sx, by - 7, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }, dead, bag);
  }

  /* ---------------------------------------------------------- stock */

  function stock(host, opts, finish, dead, bag) {
    var view = board(440, 168);
    var labels = ['Bandage', 'Drink', 'Snack'];
    var colors = ['#d94a5a', '#3a7bd5', '#f0b93a'];
    var total = 5;
    var n = 0;
    var perfect = 0;
    var box = null;
    var status = statusLine(host, '1 bandage, 2 drink, 3 snack. Shelve it before it hits.');
    host.appendChild(view.c);

    function nextBox() {
      if (n >= total) {
        box = null;
        finish({
          perfect: perfect,
          total: total,
          win: perfect >= 4,
          note: perfect + ' of ' + total + ' boxes shelved.'
        });
        return;
      }
      box = {
        kind: Math.floor(Math.random() * 3),
        y: 18,
        spd: 46 + n * 12 + Math.min(8, opts.level || 1) * 2
      };
      status.textContent = 'Box ' + (n + 1) + ' of ' + total + '  ·  ' + labels[box.kind];
    }

    function shelf(i) {
      if (dead() || !box) return;
      if (box.kind === i && box.y < 132) perfect += 1;
      box = null;
      n += 1;
      nextBox();
    }

    listen(view.c, 'pointerdown', function (e) {
      var rect = view.c.getBoundingClientRect();
      if (!rect.width) return;
      var x = (e.clientX - rect.left) * (view.w / rect.width);
      if (x < 146) shelf(0);
      else if (x < 293) shelf(1);
      else shelf(2);
    }, bag);
    listen(window, 'keydown', function (e) {
      if (dead() || typing(e) || !box) return;
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        e.preventDefault();
        shelf(parseInt(e.key, 10) - 1);
      }
    }, bag);

    nextBox();
    loop(function (dt) {
      if (dead() || !box) return;
      box.y += box.spd * dt;
      if (box.y >= 132) {
        box = null;
        n += 1;
        nextBox();
        return;
      }
      var ctx = view.ctx;
      var i;
      ctx.fillStyle = '#10141a';
      ctx.fillRect(0, 0, 440, 168);
      ctx.fillStyle = '#1c2430';
      ctx.fillRect(0, 132, 440, 36);
      for (i = 0; i < 3; i++) {
        var x = 16 + i * 146;
        ctx.fillStyle = colors[i];
        ctx.fillRect(x, 136, 120, 22);
        ctx.fillStyle = '#fff6ea';
        ctx.fillRect(x, 136, 28, 6);
        ctx.fillStyle = '#1a120c';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((i + 1) + ' ' + labels[i], x + 60, 152);
      }
      var bx = 16 + box.kind * 146 + 36;
      ctx.fillStyle = colors[box.kind];
      ctx.fillRect(bx, box.y, 48, 28);
      ctx.fillStyle = '#fff6ea';
      ctx.fillRect(bx, box.y, 16, 8);
      ctx.fillStyle = '#1a120c';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(labels[box.kind], bx + 24, box.y + 18);
    }, dead, bag);
  }

  var GAMES = {
    grill: grill,
    pier: pier,
    velvet: velvet,
    pool: pool,
    score: score,
    rounds: rounds,
    load: crane,
    route: route,
    detail: detail,
    fare: fare,
    race: race,
    smuggle: smuggle,
    chop: chop,
    file: file,
    bag: function (host, opts, finish, dead, bag) {
      opts.total = 6;
      opts.echo = true;
      calls(host, opts, finish, dead, bag);
    },
    cups: cups,
    photo: photo,
    corner: corner,
    shake: shake,
    rumor: rumor,
    till: till,
    range: range,
    stock: stock
  };

  function play(host, id, opts) {
    opts = opts || {};
    var bag = [];
    var finished = false;
    var aborted = false;
    function dead() { return finished || aborted; }
    function off() {
      bag.splice(0).forEach(function (fn) { fn(); });
    }
    function finish(res) {
      if (dead()) return;
      finished = true;
      off();
      if (opts.onDone) opts.onDone(res || { perfect: 0, total: 1, win: false, note: '' });
    }
    var api = {
      stop: function () {
        if (finished || aborted) return;
        aborted = true;
        off();
        if (opts.onAbort) opts.onAbort();
      }
    };
    host.innerHTML = '';
    var fn = GAMES[id];
    if (!fn) {
      finish({ perfect: 0, total: 1, win: false, note: 'The room is dark.' });
      return api;
    }
    fn(host, opts, finish, dead, bag);
    return api;
  }

  G.Mini = { play: play };
})(window.Glaia = window.Glaia || {});
