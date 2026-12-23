/* Glaia - town.js
 * The side-scrolling high street: walk or drive with arrows/A-D or click, enter
 * a shop the way you enter the safehouse, and deal with the person inside.
 */
(function (G) {
  'use strict';

  var P = G.Pixel;
  var Cat = G.Catalog;

  var VIEW_W = 960, VIEW_H = 420;
  var WORLD_W = 5600;
  var BASE_Y = 330;      // where buildings meet the pavement
  var FEET_Y = 366;      // where the avatar stands
  var ROAD_Y = 384;
  var SCALE = 2;         // avatar draw scale in town
  var SPEED = 230;       // px per second

  var canvas, ctx, opts;
  var active = true;
  var keyState = { p1l: false, p1r: false };
  var t = 0;
  var camX = 0;
  var actors = [
    { id: 0, x: 120, facing: 1, walking: false, targetX: null, enterOnArrive: null, fuelAcc: 0 }
  ];
  var player = actors[0];
  var locks = [false];
  var viewActor = actors[0];
  var viewW = VIEW_W;

  var CAR_NEAR = 130;
  var carHits = [];

  function rideOf(body) {
    if (!body || !body.garage || !body.garage.driving || !body.garage.equipped) return null;
    var id = body.garage.equipped;
    if (!body.garage.owned || body.garage.owned.indexOf(id) < 0) return null;
    var c = G.World.CARS[id];
    if (!c) return null;
    var mods = (body.garage.mods && body.garage.mods[id]) || {};
    var fuel = body.garage.fuel && typeof body.garage.fuel[id] === 'number' ? body.garage.fuel[id] : 100;
    var look = G.World.carLook ? G.World.carLook(mods) : { engine: mods.engine || 0, tires: mods.tires || 0, paint: mods.paint || '' };
    var speed = G.World.carPace ? G.World.carPace(id, mods, fuel) : (c.speed + (look.engine || 0) * 0.18 + (look.tires || 0) * 0.06);
    return {
      id: id,
      speed: speed,
      fuel: fuel,
      engine: look.engine || 0,
      tires: look.tires || 0,
      paint: look.paint || '',
      rims: look.rims || '',
      kit: look.kit || '',
      spoiler: look.spoiler || '',
      tint: look.tint || '',
      neon: look.neon || '',
      hood: look.hood || '',
      grip: look.grip || 0,
      name: c.name
    };
  }

  function bodyOf(actor) {
    var id = actor && actor.id ? 1 : 0;
    return (G.State.peek && G.State.peek(id)) || G.State.get();
  }

  function actAs(id, fn) {
    return fn();
  }

  function placeOf(actor) {
    if (!actor) return 'ward';
    if (actor.home) return 'home';
    if (actor.floor) return 'casino';
    if (actor.district === 'club') return 'club';
    if (actor.room && actor.room.id) return 'room-' + actor.room.id;
    if (actor.district === 'downtown') return 'downtown';
    return 'ward';
  }

  function sheltered(actor) {
    return !!(actor && (actor.home || actor.floor || actor.district === 'club' || actor.room));
  }

  function puff(actor, text) {
    if (!actor || !text) return;
    floaters.push({ x: actor.x, y: FEET_Y - 88, text: text, life: 1.6, home: !!actor.home, place: placeOf(actor) });
  }

  function equippedCar(body) {
    if (!body || !body.garage) return null;
    var id = body.garage.equipped;
    if (!id || !body.garage.owned || body.garage.owned.indexOf(id) < 0) return null;
    if (!G.World.CARS[id]) return null;
    var fuel = body.garage.fuel && typeof body.garage.fuel[id] === 'number' ? body.garage.fuel[id] : 100;
    return { id: id, x: body.garage.x || 0, driving: !!body.garage.driving, fuel: fuel, name: G.World.CARS[id].name };
  }

  function clearKeys() {
    keyState.p1l = false;
    keyState.p1r = false;
  }
  var floaters = [];
  var buildings = [];
  var downBuildings = [];
  var downNpcs = [];
  var DOWN_W = 2200;
  var CLUB_W = 1100;
  var clouds = [];
  var npcs = [];
  var hover = null;
  var encTimer = 12;
  var rain = [];
  var wardPuddles = [];
  var downPuddles = [];
  var splashes = [];
  var wetness = 0;
  var fxStamp = 0;
  var nightAmt = 0;
  var streetPhotos = {};
  var FACADE_KIND = {
    safehouse: 'brownstone',
    store: 'market',
    guns: 'brick',
    tavern: 'brick',
    bank: 'civic',
    hospital: 'hospital',
    police: 'precinct',
    market: 'market',
    pawn: 'brick',
    hall: 'brick',
    arcade: 'club',
    fightclub: 'garage',
    gym: 'garage',
    pier: 'garage',
    yard: 'garage',
    cafe: 'market',
    paper: 'brick',
    chop: 'garage',
    cars: 'garage',
    casino: 'casino',
    cityhall: 'civic',
    gate: 'civic',
    customs: 'garage',
    club: 'club'
  };

  /* Street photographs stay unloaded. Sky, ground, buildings, trees, cars,
     lamps, and people all use the drawn painters below. */
  function photoReady() {
    return false;
  }

  var flatCache = {};

  /* Backdrop and magenta fringe go clear. The subject itself stays fully opaque. */
  function flatCutout(im) {
    if (!photoReady(im)) return null;
    var hit = flatCache[im.src];
    if (hit) return hit;
    var c = document.createElement('canvas');
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    var g = c.getContext('2d');
    g.drawImage(im, 0, 0);
    var img = g.getImageData(0, 0, c.width, c.height);
    var d = img.data;
    var i, r, gv, b, a;
    for (i = 0; i < d.length; i += 4) {
      r = d[i]; gv = d[i + 1]; b = d[i + 2]; a = d[i + 3];
      if (a < 8 || (r > 150 && b > 90 && gv < 170 && r > gv + 28 && b > gv + 12)) {
        d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = 0;
      } else d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    flatCache[im.src] = c;
    return c;
  }

  function srcSize(im) {
    return { w: im.naturalWidth || im.width, h: im.naturalHeight || im.height };
  }

  function loadStreetPhotos() {}

  function facadeFor(shop) {
    var key = 'brick';
    if (shop && shop.kind && FACADE_KIND[shop.kind]) key = FACADE_KIND[shop.kind];
    else if (shop && shop.district === 'downtown') key = 'casino';
    var im = streetPhotos[key] || streetPhotos.brick;
    return photoReady(im) ? im : null;
  }

  var PERSON_KEYS = ['personA', 'personB', 'personC', 'personD'];

  function personPhoto(seed) {
    var s = String(seed || 'wanderer');
    var n = 0;
    var i;
    for (i = 0; i < s.length; i++) n = (n * 33 + s.charCodeAt(i)) >>> 0;
    var im = streetPhotos[PERSON_KEYS[n % 4]];
    if (photoReady(im)) return im;
    for (i = 0; i < 4; i++) {
      im = streetPhotos[PERSON_KEYS[i]];
      if (photoReady(im)) return im;
    }
    return null;
  }

  /* Direct photograph, used until Avatar.compose has the same picture ready. */
  function drawPhotoPerson(im, x, footY, facing, lift, lean) {
    if (!photoReady(im)) return 0;
    im = flatCutout(im);
    var sz = srcSize(im);
    var th = 156;
    var tw = Math.round(th * (sz.w / sz.h));
    if (tw > 72) {
      th = Math.round(th * 72 / tw);
      tw = 72;
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(Math.round(x), Math.round(footY - (lift || 0)));
    if (lean) ctx.rotate(lean);
    if (facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(im, -Math.round(tw / 2), -th, tw, th);
    ctx.restore();
    return th;
  }

  function carPhoto(id) {
    var sporty = id === 'sport' || id === 'coupe' || id === 'ghost' || id === 'muscle';
    var im = sporty ? streetPhotos.carSport : streetPhotos.carSedan;
    if (!photoReady(im)) im = sporty ? streetPhotos.carSedan : streetPhotos.carSport;
    return photoReady(im) ? im : null;
  }

  /* Photos nose right. face < 0 mirrors them, same way paintCar points left. */
  function drawPhotoCar(id, x, y, face, tall) {
    var im = carPhoto(id);
    if (!im) return false;
    im = flatCutout(im);
    var sz = srcSize(im);
    var th = tall || 52;
    var tw = Math.round(th * (sz.w / sz.h));
    drawContactShadow(x, y - 1, Math.round(tw * 0.72), 12, 0.34);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) ctx.scale(-1, 1);
    ctx.drawImage(im, -Math.round(tw / 2), -th, tw, th);
    ctx.restore();
    return true;
  }

  function onStreet(actor) {
    return !!(actor && !actor.home && !actor.floor && actor.district !== 'club' && !actor.room);
  }

  var NPC_IDS = {
    'V': 'v', 'Lefty': 'lefty', 'Roxy': 'roxy', 'Goldie': 'goldie', 'Marlow': 'marlow',
    'Beat cop': 'beatcop', 'Sal': 'sal', 'Anton': 'anton', 'Nix': 'nix', 'Rico': 'rico',
    'Coach Vega': 'vega', 'Marla': 'marla', 'Edie': 'edie', 'Dee': 'dee', 'Hale': 'hale', 'Dizzy': 'dizzy'
  };

  function streetRoster() {
    var src = (G.World.STREET_NPCS || []).slice();
    var extras = [
      { id: 'vince', name: 'Vince', line: 'I drive. The lights are a suggestion.' },
      { id: 'jess', name: 'Jess', line: 'I already saw you coming. That is the job.' },
      { id: 'marco', name: 'Marco', line: 'Say it plain or do not say it.' },
      { id: 'maria', name: 'Maria', line: 'If you are bleeding, say so. If you are not, move.' },
      { id: 'nikki', name: 'Nikki', line: 'I do not talk for the fun of it.' },
      { id: 'dahlia', name: 'Dahlia', line: 'Everything in this city has a number. So do you.' }
    ];
    extras.forEach(function (n) {
      var have = false;
      src.forEach(function (r) { if (r.name === n.name) have = true; });
      if (!have) src.push(n);
    });
    return src.map(function (r) {
      return {
        id: r.id || NPC_IDS[r.name] || String(r.name || '').toLowerCase(),
        name: r.name,
        line: r.line
      };
    });
  }

  function layoutRow(list) {
    var out = [];
    var x = 150;
    var i;
    for (i = 0; i < list.length; i++) {
      var s = list[i];
      var w = s.span || 330;
      var h = s.tall ? 268 : 236;
      out.push({ shop: s, x: x, doorX: x + w / 2, w: w, h: h });
      x += w + (s.gap || 118);
    }
    return { buildings: out, width: x + 100 };
  }

  function seedDown() {
    downNpcs = [
      {
        x: 480, facing: 1, speed: 18, pause: 2, id: 'porter', name: 'Porter',
        line: 'Wipe your shoes. Ms. Cho counts what you track onto the marble.',
        look: { name: 'Porter', sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#2b2230' },
        equipped: { top: 'pinstripe_ink', bottom: 'slacks_ink', shoes: 'oxfords_ink', hat: 'fedora_ink' }
      },
      {
        x: 1280, facing: -1, speed: 22, pause: 1.4, id: 'celine', name: 'Celine',
        line: 'You are in the way. I have a room to get to.',
        look: { name: 'Celine', sex: 'female', skin: '#f3c9a5', hairStyle: 'bob', hairColor: '#2b2230' },
        equipped: { top: 'gown_ink', shoes: 'heels_ink' }
      },
      {
        x: 2100, facing: 1, speed: 16, pause: 2.6, id: 'marcus', name: 'Marcus',
        line: 'If you cannot sit still, the Velvet Room is not for you.',
        look: { name: 'Marcus', sex: 'male', skin: '#6e4229', hairStyle: 'bun', hairColor: '#2b2230' },
        equipped: { outer: 'trench_ink', bottom: 'slacks_ink', shoes: 'oxfords_ink' }
      }
    ];
  }

  function layout() {
    var wardShops = [];
    var downShops = [];
    Cat.SHOPS.forEach(function (s) {
      if (s.district === 'downtown') downShops.push(s);
      else wardShops.push(s);
    });
    var ward = layoutRow(wardShops);
    buildings = ward.buildings;
    WORLD_W = ward.width;
    var down = layoutRow(downShops);
    downBuildings = down.buildings;
    DOWN_W = Math.max(1800, down.width);
    seedDown();
    clouds = [];
    for (var i = 0; i < 9; i++) {
      clouds.push({ x: i * 340 + Math.random() * 120, y: 30 + Math.random() * 70, w: 70 + Math.random() * 60 });
    }
    npcs = [];
    var roster = streetRoster();
    for (i = 0; i < roster.length; i++) {
      npcs.push({
        x: 220 + i * ((WORLD_W - 400) / Math.max(1, roster.length - 1)),
        facing: Math.random() < 0.5 ? -1 : 1,
        speed: 28 + Math.random() * 36,
        pause: Math.random() * 4,
        id: roster[i].id,
        name: roster[i].name,
        line: roster[i].line,
        hue: ['#c94a6a', '#3a7bd5', '#e8c040', '#9a5cff', '#58b38a', '#f0b93a'][i % 6]
      });
    }
    rain = [];
    wardPuddles = makePuddles(WORLD_W);
    downPuddles = makePuddles(DOWN_W);
    splashes = [];
    wetness = 0;
  }

  function makePuddles(span) {
    var list = [];
    var n = Math.max(8, Math.floor(span / 220));
    var i;
    var x;
    var onWalk;
    for (i = 0; i < n; i++) {
      x = 90 + ((i * 311 + 47) % Math.max(80, span - 180));
      onWalk = (i % 5) !== 0;
      list.push({
        x: x,
        y: onWalk ? (BASE_Y + 14 + (i % 4) * 8) : (ROAD_Y + 8 + (i % 3) * 7),
        w: 14 + (i % 4) * 6,
        h: 4 + (i % 3) * 2,
        phase: (i * 0.9) % 6.28,
        rings: [],
        acc: (i % 5) * 0.2,
        wasWet: false
      });
    }
    return list;
  }

  function activePuddles() {
    if (viewActor && viewActor.district === 'downtown') return downPuddles;
    return wardPuddles;
  }

  function outdoors() {
    var a = viewActor;
    if (!a) return true;
    if (a.home || a.floor || a.room || a.district === 'club') return false;
    return true;
  }

  function splashAt(p) {
    if (p.rings.length < 3) p.rings.push({ age: 0 });
    var n = 2 + (Math.random() < 0.45 ? 1 : 0);
    var i;
    for (i = 0; i < n; i++) {
      if (splashes.length > 40) return;
      splashes.push({
        x: p.x + (Math.random() - 0.5) * p.w * 0.7,
        y: p.y + p.h * 0.35,
        vx: (Math.random() - 0.5) * 46,
        vy: -34 - Math.random() * 52,
        life: 0.26 + Math.random() * 0.14,
        max: 0.4
      });
    }
  }

  function noteRainHit(worldX, y0, y1) {
    if (!outdoors() || y1 < BASE_Y || y0 > VIEW_H) return;
    var list = activePuddles();
    var i;
    var p;
    for (i = 0; i < list.length; i++) {
      p = list[i];
      if (y0 < p.y && y1 >= p.y && Math.abs(worldX - p.x) <= p.w * 0.55) {
        splashAt(p);
        return;
      }
    }
  }

  function stepPuddleList(list, dt, wet) {
    var i;
    var p;
    var k;
    var gap;
    for (i = 0; i < list.length; i++) {
      p = list[i];
      if (!p.rings) p.rings = [];
      if (wet && !p.wasWet) {
        p.wasWet = true;
        p.rings.push({ age: (i % 5) * 0.1 });
      }
      if (!wet) p.wasWet = false;
      if (wet && outdoors()) {
        p.acc = (p.acc || 0) + dt;
        gap = 1.15 + (i % 4) * 0.22;
        if (p.acc >= gap) {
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

  function stepSplashes(dt) {
    var i;
    var s;
    for (i = splashes.length - 1; i >= 0; i--) {
      s = splashes[i];
      s.life -= dt;
      s.vy += 280 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life <= 0) splashes.splice(i, 1);
    }
  }

  function stepWeather() {
    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var dt = fxStamp ? (now - fxStamp) / 1000 : 0.016;
    fxStamp = now;
    if (!(dt > 0)) dt = 0;
    if (dt > 0.05) dt = 0.05;
    var wet = rainOn();
    wetness += ((wet ? 1 : 0) - wetness) * Math.min(1, dt * 1.6);
    if (wetness < 0.001) wetness = 0;
    stepPuddleList(wardPuddles, dt, wet);
    stepPuddleList(downPuddles, dt, wet);
    stepSplashes(dt);
  }

  function rainOn() {
    return !!(G.State.isRaining && G.State.isRaining());
  }

  function fillRain(list, n, w, h) {
    while (list.length < n) {
      list.push({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 8 + Math.random() * 10,
        spd: 280 + Math.random() * 160
      });
    }
  }

  function doorReach(actor) {
    var id = actor && typeof actor.id === 'number' ? actor.id : 0;
    var body = G.State.peek ? G.State.peek(id) : G.State.get();
    var ride = rideOf(body);
    return ride ? 64 : 34;
  }

  function spanOf(actor) {
    if (actor && actor.home) return HOME_W;
    if (actor && actor.floor) return FLOOR_W;
    if (actor && actor.district === 'club') return CLUB_W;
    if (actor && actor.room) return ROOM_W;
    if (actor && actor.district === 'downtown') return DOWN_W;
    return WORLD_W;
  }

  function buildingsOf(actor) {
    if (!actor || actor.home || actor.floor || actor.district === 'club' || actor.room) return [];
    if (actor.district === 'downtown') return downBuildings;
    return buildings;
  }

  function nearDoor(actor) {
    actor = actor || player;
    if (actor.home || actor.floor || actor.district === 'club' || actor.room) return null;
    var list = buildingsOf(actor);
    var reach = doorReach(actor);
    for (var i = 0; i < list.length; i++) {
      if (Math.abs(actor.x - list[i].doorX) < reach) return list[i];
    }
    return null;
  }

  /* The downtown gate is a street, not a room. Every other door is indoors. */
  function doorKeepsCar(shop) {
    return !!(shop && shop.kind !== 'gate');
  }

  function enter(b, who) {
    var actor = actors[who ? 1 : 0];
    actor.walking = false;
    actor.targetX = null;
    actor.enterOnArrive = null;
    actor.homeUse = null;
    actor.clubUse = null;
    actor.floorUse = null;
    actor.roomUse = null;
    if (b.shop && doorKeepsCar(b.shop) && rideOf(bodyOf(actor))) {
      puff(actor, 'Get out of the car');
      return;
    }
    if (b.shop && b.shop.kind === 'safehouse') { enterHome(actor); return; }
    if (b.shop && b.shop.kind === 'casino') { enterFloor(actor); return; }
    if (b.shop && b.shop.kind === 'gate') { enterGate(actor); return; }
    if (b.shop && b.shop.kind === 'club') { enterClub(actor); return; }
    if (b.shop) { enterRoom(actor, b.shop); return; }
  }

  /* The safehouse is a room, not a menu. Furniture along the floor is the UI. */
  var HOME_W = 1480;
  var FIXTURES = [
    { id: 'door', x: 100, w: 70, label: 'Door', verb: 'Step out' },
    { id: 'bed', x: 280, w: 140, label: 'Bed', verb: 'Sleep' },
    { id: 'wardrobe', x: 470, w: 84, label: 'Wardrobe', verb: 'Open the closet' },
    { id: 'cabinet', x: 650, w: 70, label: 'Cabinet', verb: 'Use supplies' },
    { id: 'stash', x: 830, w: 76, label: 'Safe', verb: 'Open the safe' },
    { id: 'couch', x: 1040, w: 130, label: 'Couch', verb: 'See the crew' },
    { id: 'computer', x: 1260, w: 120, label: 'Computer', verb: 'Use the computer' }
  ];
  var homeHover = null;

  function fixtureById(id) {
    var i;
    for (i = 0; i < FIXTURES.length; i++) if (FIXTURES[i].id === id) return FIXTURES[i];
    return null;
  }

  function safehouseDoorX() {
    var i;
    for (i = 0; i < buildings.length; i++) {
      if (buildings[i].shop.kind === 'safehouse') return buildings[i].doorX;
    }
    return 200;
  }

  function enterHome(actor) {
    if (!actor || actor.home) return;
    if (rideOf(bodyOf(actor))) { puff(actor, 'Get out of the car'); return; }
    actor.streetX = actor.x;
    actor.home = true;
    actor.x = 160;
    actor.facing = 1;
    actor.walking = false;
    actor.targetX = null;
    actor.enterOnArrive = null;
    actor.homeUse = null;
    puff(actor, 'Home');
  }

  function leaveHome(actor) {
    if (!actor || !actor.home) return;
    var back = actor.streetX || safehouseDoorX();
    actor.home = false;
    actor.x = back;
    actor.facing = 1;
    actor.walking = false;
    actor.targetX = null;
    actor.enterOnArrive = null;
    actor.homeUse = null;
    homeHover = null;
  }

  function nearFixture(actor) {
    if (!actor || !actor.home) return null;
    var best = null;
    var bestD = 56;
    var i;
    for (i = 0; i < FIXTURES.length; i++) {
      var d = Math.abs(actor.x - FIXTURES[i].x);
      if (d < bestD) { best = FIXTURES[i]; bestD = d; }
    }
    return best;
  }

  function fixtureAt(pt) {
    if (!pt) return null;
    var i;
    for (i = 0; i < FIXTURES.length; i++) {
      var f = FIXTURES[i];
      if (Math.abs(pt.x - f.x) > f.w / 2 + 14) continue;
      if (pt.y < BASE_Y - 170 || pt.y > FEET_Y + 10) continue;
      return f;
    }
    return null;
  }

  function useFixture(actor, piece) {
    if (!actor || !piece) return;
    actor.walking = false;
    actor.targetX = null;
    actor.homeUse = null;
    actor.enterOnArrive = null;
    if (piece.id === 'door') { leaveHome(actor); return; }
    if (G.UI && G.UI.useHome) G.UI.useHome(piece.id, actor.id);
  }

  /* Downtown is its own street. The club is a room off that street.
     Each player keeps their own district, the same way they keep a safehouse. */
  var DANCERS = [
    { name: 'Lola', x: 380, skin: '#f3c9a5', hair: '#e98ab8', bottom: 'miniskirt_cherry', heels: 'heels_cherry', bra: '#d94a5a', line: 'The song is the conversation. Buy a drink or keep your mouth off my set, pick one.', phase: 0 },
    { name: 'Rae', x: 560, skin: '#e0a982', hair: '#2b2230', bottom: 'miniskirt_ink', heels: 'heels_ink', bra: '#2f3140', line: 'Eyes up, hands home. Everybody knows the rule until the chorus comes on and suddenly nobody knows the rule.', phase: 2.1 },
    { name: 'Noor', x: 740, skin: '#c2875c', hair: '#a8693a', bottom: 'miniskirt_wine', heels: 'heels_navy', bra: '#7a2438', line: 'Bar is behind you. I am not the menu and the far pole is not a museum, stop pointing.', phase: 4.2 }
  ];
  var CLUB_DOOR = { id: 'door', x: 90, verb: 'Step out' };
  var CLUB_JOY = { id: 'joy', x: 980, verb: 'See Madam Joy' };
  var clubHover = null;

  function clubBits() {
    var bits = [CLUB_DOOR, CLUB_JOY];
    var i;
    for (i = 0; i < DANCERS.length; i++) {
      bits.push({ id: 'dancer', x: DANCERS[i].x, verb: DANCERS[i].name, line: DANCERS[i].line });
    }
    return bits;
  }

  function actorLevel(actor) {
    var hud = G.State.hudOf && G.State.hudOf(actor && actor.id ? actor.id : 0);
    if (hud && hud.level) return hud.level;
    var p = G.State.progress && G.State.progress();
    return (p && p.level) || 1;
  }

  function clearMove(actor) {
    actor.walking = false;
    actor.targetX = null;
    actor.enterOnArrive = null;
    actor.homeUse = null;
    actor.clubUse = null;
    actor.floorUse = null;
    actor.roomUse = null;
  }

  function parkRide(actor) {
    if (rideOf(bodyOf(actor)) && G.State.noteCar) G.State.noteCar(actor.x, actor.id);
  }

  function gateNeed() {
    var i;
    for (i = 0; i < buildings.length; i++) {
      if (buildings[i].shop.kind === 'gate' && buildings[i].shop.level) return buildings[i].shop.level;
    }
    return 10;
  }

  function gateDoorX() {
    var i;
    for (i = 0; i < buildings.length; i++) {
      if (buildings[i].shop.kind === 'gate') return buildings[i].doorX;
    }
    return 200;
  }

  function enterDowntown(actor) {
    if (!actor || actor.home || actor.floor || actor.district) return;
    var need = gateNeed();
    if (actorLevel(actor) < need) { puff(actor, 'Level ' + need); return; }
    actor.wardX = actor.x;
    actor.district = 'downtown';
    actor.x = 180;
    actor.facing = 1;
    clearMove(actor);
    parkRide(actor);
    puff(actor, 'Downtown');
  }

  function leaveDowntown(actor) {
    if (!actor || actor.district !== 'downtown') return;
    var back = actor.wardX || gateDoorX();
    actor.district = '';
    actor.x = back;
    actor.facing = -1;
    clearMove(actor);
    parkRide(actor);
  }

  function enterGate(actor) {
    if (!actor || actor.home || actor.district === 'club') return;
    if (actor.district === 'downtown') leaveDowntown(actor);
    else enterDowntown(actor);
  }

  function enterClub(actor) {
    if (!actor || actor.home || actor.floor) return;
    if (actor.district === 'club') return;
    if (actor.district !== 'downtown') { puff(actor, 'The Velvet Room is downtown'); return; }
    if (rideOf(bodyOf(actor))) { puff(actor, 'Get out of the car'); return; }
    actor.downX = actor.x;
    actor.district = 'club';
    actor.x = 150;
    actor.facing = 1;
    clearMove(actor);
    puff(actor, 'Velvet Room');
  }

  function leaveClub(actor) {
    if (!actor || actor.district !== 'club') return;
    actor.district = 'downtown';
    actor.x = actor.downX || 400;
    actor.facing = -1;
    clearMove(actor);
    clubHover = null;
  }

  function nearClub(actor) {
    if (!actor || actor.district !== 'club') return null;
    var bits = clubBits();
    var best = null;
    var bestD = 80;
    var i;
    for (i = 0; i < bits.length; i++) {
      var reach = bits[i].id === 'joy' ? 64 : (bits[i].id === 'door' ? 56 : 44);
      var dist = Math.abs(actor.x - bits[i].x);
      if (dist < reach && dist < bestD) { best = bits[i]; bestD = dist; }
    }
    return best;
  }

  function clubAt(pt) {
    if (!pt || pt.y < BASE_Y - 190 || pt.y > FEET_Y + 10) return null;
    var bits = clubBits();
    var best = null;
    var bestD = 80;
    var i;
    for (i = 0; i < bits.length; i++) {
      var reach = bits[i].id === 'joy' ? 60 : 40;
      var dist = Math.abs(pt.x - bits[i].x);
      if (dist < reach && dist < bestD) { best = bits[i]; bestD = dist; }
    }
    return best;
  }

  function useClub(actor, bit) {
    if (!actor || !bit) return;
    clearMove(actor);
    if (bit.id === 'door') { leaveClub(actor); return; }
    if (bit.id === 'joy') {
      if (G.UI && G.UI.openClubBar) G.UI.openClubBar(actor.id);
      return;
    }
    if (bit.id === 'dancer' && G.UI && G.UI.talkNpc) {
      G.UI.talkNpc({
        id: String(bit.verb || 'dancer').toLowerCase(),
        name: bit.verb || 'Dancer',
        line: bit.line || ''
      }, actor.id);
      return;
    }
    if (bit.line) puff(actor, bit.line);
  }

  /* The Royale is a room. Tables along the carpet open the games. */
  var FLOOR_W = 1860;
  var FLOOR = [
    { id: 'door', x: 110, w: 72, verb: 'Step out' },
    { id: 'slots', x: 340, w: 120, verb: 'Play the reels' },
    { id: 'cards', x: 620, w: 150, verb: 'Sit at blackjack' },
    { id: 'poker', x: 900, w: 140, verb: 'Play poker' },
    { id: 'wheel', x: 1160, w: 130, verb: 'Spin the wheel' },
    { id: 'photo', x: 1420, w: 120, verb: 'Photo finish' },
    { id: 'cage', x: 1680, w: 100, verb: 'See The House' }
  ];
  var floorHover = null;

  function floorById(id) {
    var i;
    for (i = 0; i < FLOOR.length; i++) if (FLOOR[i].id === id) return FLOOR[i];
    return null;
  }

  function casinoDoorX() {
    var i;
    for (i = 0; i < buildings.length; i++) {
      if (buildings[i].shop.kind === 'casino') return buildings[i].doorX;
    }
    return 400;
  }

  function enterFloor(actor) {
    if (!actor || actor.home || actor.floor) return;
    if (rideOf(bodyOf(actor))) { puff(actor, 'Get out of the car'); return; }
    actor.streetX = actor.x;
    actor.floor = true;
    actor.x = 180;
    actor.facing = 1;
    clearMove(actor);
    puff(actor, 'The Royale');
  }

  function leaveFloor(actor) {
    if (!actor || !actor.floor) return;
    var back = actor.streetX || casinoDoorX();
    actor.floor = false;
    actor.x = back;
    actor.facing = 1;
    clearMove(actor);
    floorHover = null;
  }

  function nearFloor(actor) {
    if (!actor || !actor.floor) return null;
    var best = null;
    var bestD = 62;
    var i;
    for (i = 0; i < FLOOR.length; i++) {
      var d = Math.abs(actor.x - FLOOR[i].x);
      if (d < bestD) { best = FLOOR[i]; bestD = d; }
    }
    return best;
  }

  function floorAt(pt) {
    if (!pt) return null;
    var i;
    for (i = 0; i < FLOOR.length; i++) {
      var f = FLOOR[i];
      if (Math.abs(pt.x - f.x) > f.w / 2 + 16) continue;
      if (pt.y < BASE_Y - 180 || pt.y > FEET_Y + 12) continue;
      return f;
    }
    return null;
  }

  function useFloor(actor, piece) {
    if (!actor || !piece) return;
    clearMove(actor);
    if (piece.id === 'door') { leaveFloor(actor); return; }
    if (G.UI && G.UI.openFloor) G.UI.openFloor(piece.id, actor.id);
  }

  /* A shop is a room, same as the safehouse. The door is behind you.
     The person who runs the place is at the counter, and that person
     opens the shop this building already had. */
  var ROOM_W = 1480;
  var ROOM_DOOR = { id: 'door', x: 120, w: 72, verb: 'Step out' };
  var ROOM_KEEPER_X = 560;
  var roomHover = null;
  var KEEPER_LOOKS = {
    threadbare: { sex: 'male', skin: '#e0a982', hairStyle: 'short', hairColor: '#5a3a24', top: 'tee_ink', bottom: 'jeans_denim', shoes: 'sneakers_ink', outer: 'apron_snow' },
    convenience: { sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#2b2230', top: 'henley_cream', bottom: 'jeans_ink', shoes: 'sneakers_navy', outer: 'apron_mint' },
    ironmike: { sex: 'male', skin: '#9a6340', hairStyle: 'mohawk', hairColor: '#1a120c', top: 'tank_grey', bottom: 'cargo_khaki', shoes: 'workboots_ink', outer: 'vest_ink' },
    hemline: { sex: 'male', skin: '#f3c9a5', hairStyle: 'bun', hairColor: '#2b2230', top: 'turtleneck_navy', bottom: 'slacks_ink', shoes: 'oxfords_ink', glasses: 'roundglasses_ink' },
    rustynail: { sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#a8693a', top: 'henley_ink', bottom: 'jeans_denim', shoes: 'boots_ink', hat: 'beanie_ink' },
    salon: { sex: 'female', skin: '#fde0c8', hairStyle: 'bob', hairColor: '#e98ab8', top: 'blouse_snow', bottom: 'skirt_ink', shoes: 'heels_ink', outer: 'apron_peach' },
    topknot: { sex: 'female', skin: '#e0a982', hairStyle: 'bun', hairColor: '#5a3a24', top: 'sweater_moss', bottom: 'jeans_moss', shoes: 'ankleboots_ink', hat: 'beanie_moss', glasses: 'roundglasses_ink' },
    bank: { sex: 'female', skin: '#f3c9a5', hairStyle: 'bun', hairColor: '#2b2230', top: 'blouse_cream', bottom: 'pencil_ink', shoes: 'heels_navy', outer: 'blazer_navy' },
    hospital: { sex: 'female', skin: '#fde0c8', hairStyle: 'ponytail', hairColor: '#a8693a', top: 'tee_snow', bottom: 'slacks_plum', shoes: 'sneakers_snow', outer: 'cardigan_snow' },
    police: { sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#3a3028', top: 'turtleneck_navy', bottom: 'slacks_ink', shoes: 'oxfords_ink', outer: 'jacket_navy', hat: 'cap_ink' },
    ribbon: { sex: 'female', skin: '#f3c9a5', hairStyle: 'wavy', hairColor: '#5a3a24', top: 'blouse_cream', bottom: 'skirt_wine', shoes: 'heels_ink', outer: 'cardigan_peach' },
    thespot: { sex: 'male', skin: '#e0a982', hairStyle: 'spiky', hairColor: '#c9433f', top: 'tee_ink', bottom: 'cargo_ink', shoes: 'sneakers_ink', hat: 'cap_ink' },
    curio: { sex: 'female', skin: '#e0a982', hairStyle: 'bob', hairColor: '#e7c36a', top: 'blouse_cream', bottom: 'pencil_plum', shoes: 'heels_navy', outer: 'vest_sun', hat: 'fedora_plum' },
    hall: { sex: 'male', skin: '#6e4229', hairStyle: 'short', hairColor: '#2b2230', top: 'pinstripe_ink', bottom: 'slacks_ink', shoes: 'oxfords_ink', hat: 'fedora_ink' },
    arcade: { sex: 'male', skin: '#c2875c', hairStyle: 'spiky', hairColor: '#9b6ad6', top: 'tee_ocean', bottom: 'joggers_ink', shoes: 'sneakers_ocean', outer: 'jacket_ink' },
    fightclub: { sex: 'male', skin: '#9a6340', hairStyle: 'mohawk', hairColor: '#2b2230', top: 'tank_grey', bottom: 'shorts_ink', shoes: 'workboots_ink' },
    gym: { sex: 'male', skin: '#9a6340', hairStyle: 'short', hairColor: '#2b2230', top: 'tank_grey', bottom: 'joggers_navy', shoes: 'sneakers_navy' },
    pier: { sex: 'male', skin: '#9a6340', hairStyle: 'bun', hairColor: '#2b2230', top: 'henley_navy', bottom: 'cargo_khaki', shoes: 'workboots_khaki', hat: 'beanie_ocean' },
    yard: { sex: 'female', skin: '#f3c9a5', hairStyle: 'braid', hairColor: '#5a3a24', top: 'henley_grey', bottom: 'cargo_ink', shoes: 'workboots_ink', outer: 'vest_khaki' },
    luckydog: { sex: 'male', skin: '#f3c9a5', hairStyle: 'spiky', hairColor: '#a8693a', top: 'tee_snow', bottom: 'jeans_denim', shoes: 'sneakers_ink', outer: 'apron_sun', hat: 'cap_ink' },
    herald: { sex: 'female', skin: '#fde0c8', hairStyle: 'wavy', hairColor: '#a8693a', top: 'blouse_cream', bottom: 'pencil_navy', shoes: 'heels_navy', outer: 'blazer_ink' },
    silk: { sex: 'male', skin: '#fde0c8', hairStyle: 'bun', hairColor: '#2b2230', top: 'pinstripe_navy', bottom: 'slacks_ink', shoes: 'oxfords_ink', hat: 'fedora_ink' },
    glass: { sex: 'female', skin: '#f3c9a5', hairStyle: 'long', hairColor: '#2b2230', top: 'blouse_snow', bottom: 'pencil_ink', shoes: 'heels_ink', outer: 'blazer_cream' },
    alley: { sex: 'female', skin: '#c2875c', hairStyle: 'ponytail', hairColor: '#2b2230', top: 'turtleneck_ink', bottom: 'cargo_ink', shoes: 'boots_ink', outer: 'jacket_ink', hat: 'beanie_ink' },
    chop: { sex: 'male', skin: '#6e4229', hairStyle: 'mohawk', hairColor: '#1a120c', top: 'tank_grey', bottom: 'cargo_khaki', shoes: 'workboots_rust', outer: 'overalls_denim' },
    lot9: { sex: 'female', skin: '#e0a982', hairStyle: 'short', hairColor: '#2b2230', top: 'tee_ink', bottom: 'jeans_ink', shoes: 'boots_ink', outer: 'jacket_ink' },
    cityhall: { sex: 'male', skin: '#e0a982', hairStyle: 'short', hairColor: '#3a3028', top: 'turtleneck_cream', bottom: 'slacks_plum', shoes: 'oxfords_khaki', outer: 'blazer_navy' },
    maison: { sex: 'female', skin: '#fde0c8', hairStyle: 'bun', hairColor: '#2b2230', top: 'gown_ink', shoes: 'heels_ink', outer: 'coat_ink' },
    vale: { sex: 'male', skin: '#f3c9a5', hairStyle: 'short', hairColor: '#5a3a24', top: 'pinstripe_plum', bottom: 'slacks_plum', shoes: 'oxfords_ink' },
    lumen: { sex: 'female', skin: '#fde0c8', hairStyle: 'bob', hairColor: '#e98ab8', top: 'dress_cherry', shoes: 'heels_cherry' },
    sable: { sex: 'female', skin: '#c2875c', hairStyle: 'wavy', hairColor: '#5a3a24', top: 'dress_wine', shoes: 'heels_navy', outer: 'coat_plum' },
    harrow: { sex: 'male', skin: '#e0a982', hairStyle: 'short', hairColor: '#2b2230', top: 'pinstripe_navy', bottom: 'slacks_ink', shoes: 'oxfords_ink', hat: 'fedora_ink' },
    orchid: { sex: 'female', skin: '#f3c9a5', hairStyle: 'long', hairColor: '#a8693a', top: 'gown_plum', shoes: 'heels_peach', outer: 'coat_navy' },
    caliber: { sex: 'male', skin: '#9a6340', hairStyle: 'short', hairColor: '#2b2230', top: 'henley_ink', bottom: 'cargo_ink', shoes: 'workboots_ink', outer: 'jacket_ink' },
    lowline: { sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#2b2230', top: 'tee_ink', bottom: 'cargo_khaki', shoes: 'workboots_ink', outer: 'overalls_khaki', hat: 'cap_ink' },
    helvetia: { sex: 'male', skin: '#fde0c8', hairStyle: 'bun', hairColor: '#5a3a24', top: 'turtleneck_cream', bottom: 'slacks_ink', shoes: 'oxfords_ink', outer: 'blazer_navy' },
    royale: { sex: 'male', skin: '#e0a982', hairStyle: 'slick', hairColor: '#2b2230', top: 'pinstripe_ink', bottom: 'slacks_ink', shoes: 'oxfords_ink', hat: 'fedora_ink' },
    velvet: { sex: 'female', skin: '#c2875c', hairStyle: 'wavy', hairColor: '#2b2230', top: 'gown_wine', shoes: 'heels_ink', outer: 'coat_ink' }
  };

  function roomBits(shop) {
    var keeper = (shop && shop.keeper) || 'the counter';
    return [
      ROOM_DOOR,
      { id: 'keeper', x: ROOM_KEEPER_X, w: 88, verb: 'See ' + keeper }
    ];
  }

  function roomBit(shop, id) {
    var bits = roomBits(shop);
    var i;
    for (i = 0; i < bits.length; i++) if (bits[i].id === id) return bits[i];
    return null;
  }

  function doorXForShop(shop) {
    var lists = [buildings, downBuildings];
    var a, i;
    for (a = 0; a < lists.length; a++) {
      var list = lists[a];
      for (i = 0; i < list.length; i++) {
        if (list[i].shop && shop && list[i].shop.id === shop.id) return list[i].doorX;
      }
    }
    return 200;
  }

  function enterRoom(actor, shop) {
    if (!actor || !shop || actor.room) return;
    if (rideOf(bodyOf(actor))) { puff(actor, 'Get out of the car'); return; }
    if (actor.home || actor.floor || actor.district === 'club') return;
    if (shop.kind === 'gate' || shop.kind === 'safehouse' || shop.kind === 'casino' || shop.kind === 'club') return;
    actor.streetX = actor.x;
    actor.room = shop;
    actor.x = 220;
    actor.facing = 1;
    clearMove(actor);
    puff(actor, shop.name || 'Inside');
  }

  function leaveRoom(actor) {
    if (!actor || !actor.room) return;
    var back = typeof actor.streetX === 'number' ? actor.streetX : doorXForShop(actor.room);
    actor.room = null;
    actor.x = back;
    actor.facing = 1;
    clearMove(actor);
    roomHover = null;
  }

  function nearRoom(actor) {
    if (!actor || !actor.room) return null;
    var bits = roomBits(actor.room);
    var best = null;
    var bestD = 72;
    var i;
    for (i = 0; i < bits.length; i++) {
      var d = Math.abs(actor.x - bits[i].x);
      if (d < bestD) { best = bits[i]; bestD = d; }
    }
    return best;
  }

  function roomAt(shop, pt) {
    if (!pt || !shop) return null;
    var bits = roomBits(shop);
    var i;
    for (i = 0; i < bits.length; i++) {
      var bit = bits[i];
      if (Math.abs(pt.x - bit.x) > bit.w / 2 + 18) continue;
      if (pt.y < BASE_Y - 190 || pt.y > FEET_Y + 12) continue;
      return bit;
    }
    return null;
  }

  function useRoom(actor, bit) {
    if (!actor || !bit) return;
    clearMove(actor);
    if (bit.id === 'door') { leaveRoom(actor); return; }
    if (actor.room && opts && opts.onEnter) opts.onEnter(actor.room, actor.id);
  }

  function keeperRow(shop) {
    var row = shop && KEEPER_LOOKS[shop.id];
    if (row) return row;
    return { sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#2b2230', top: 'tee_ink', bottom: 'jeans_ink', shoes: 'sneakers_ink' };
  }

  function keeperLook(shop) {
    var row = keeperRow(shop);
    var hair = row.hairStyle;
    if (hair === 'slick') hair = 'short';
    return {
      name: (shop && shop.keeper) || 'Keeper',
      sex: row.sex || 'male',
      skin: row.skin || '#c2875c',
      hairStyle: hair || 'short',
      hairColor: row.hairColor || '#2b2230',
      eyeStyle: 'round',
      eyeColor: '#4a3426',
      mouth: 'neutral'
    };
  }

  function keeperGear(shop) {
    var row = keeperRow(shop);
    var gear = {};
    if (row.top) gear.top = row.top;
    if (row.bottom) gear.bottom = row.bottom;
    if (row.shoes) gear.shoes = row.shoes;
    if (row.outer) gear.outer = row.outer;
    if (row.hat) gear.hat = row.hat;
    if (row.glasses) gear.glasses = row.glasses;
    return gear;
  }

  /* --------------------------------------------------------------- input */

  function useStreet(actor) {
    if (!actor || locks[actor.id]) return;
    if (actor.home) {
      var piece = nearFixture(actor);
      if (piece) useFixture(actor, piece);
      return;
    }
    if (actor.floor) {
      var station = nearFloor(actor);
      if (station) useFloor(actor, station);
      return;
    }
    if (actor.district === 'club') {
      var bit = nearClub(actor);
      if (bit) { useClub(actor, bit); return; }
      return;
    }
    if (actor.room) {
      var kept = nearRoom(actor);
      if (kept) useRoom(actor, kept);
      return;
    }
    var n = nearNpc(actor);
    if (n && opts && opts.onTalk) { opts.onTalk(n, actor.id); return; }
    var b = nearDoor(actor);
    if (b) { enter(b, actor.id); return; }
    var mate = escortTalk(actor);
    if (mate && opts && opts.onTalk) opts.onTalk(mate, actor.id);
  }

  function onKey(e, down) {
    if (!active) return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    var k = e.key;
    if (k === 'a' || k === 'A' || k === 'd' || k === 'D' || k === 'ArrowLeft' || k === 'ArrowRight') {
      if (locks[0]) return;
      var left = k === 'a' || k === 'A' || k === 'ArrowLeft';
      keyState[left ? 'p1l' : 'p1r'] = down;
      if (down) { actors[0].targetX = null; actors[0].enterOnArrive = null; actors[0].homeUse = null; actors[0].floorUse = null; actors[0].roomUse = null; }
      e.preventDefault();
    }
    if (!down || e.repeat) return;
    if (k === 'f' || k === 'F') { toggleSeat(actors[0]); e.preventDefault(); return; }
    if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'e' || k === 'E' || k === 'Enter') {
      useStreet(actors[0]);
      e.preventDefault();
    }
  }

  function paneCam() {
    var actor = actors[0];
    var world = spanOf(actor);
    return P.clamp(actor.x - VIEW_W / 2, 0, Math.max(0, world - VIEW_W));
  }

  function toWorld(ev) {
    var r = canvas.getBoundingClientRect();
    var lx = (ev.clientX - r.left) * (VIEW_W / r.width);
    var ly = (ev.clientY - r.top) * (VIEW_H / r.height);
    return { x: lx + camX, y: ly, who: 0 };
  }

  function doorAt(pt, actor) {
    var list = buildingsOf(actor || actors[0]);
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (Math.abs(pt.x - b.doorX) < 36 && pt.y > BASE_Y - 110 && pt.y < BASE_Y + 4) return b;
    }
    return null;
  }

  function onClick(ev) {
    if (!active) return;
    if (pressCar(ev)) return;
    var pt = toWorld(ev);
    var actor = actors[pt.who ? 1 : 0];
    if (locks[actor.id]) return;
    if (actor.home) {
      var piece = fixtureAt(pt);
      if (piece) {
        if (Math.abs(actor.x - piece.x) < 56) { useFixture(actor, piece); return; }
        actor.targetX = piece.x;
        actor.homeUse = piece.id;
        actor.enterOnArrive = null;
        return;
      }
      if (pt.y > BASE_Y - 40) {
        actor.targetX = P.clamp(pt.x, 40, HOME_W - 40);
        actor.homeUse = null;
        actor.enterOnArrive = null;
      }
      return;
    }
    if (actor.floor) {
      var station = floorAt(pt);
      if (station) {
        if (Math.abs(actor.x - station.x) < 64) { useFloor(actor, station); return; }
        actor.targetX = station.x;
        actor.floorUse = station.id;
        actor.enterOnArrive = null;
        return;
      }
      if (pt.y > BASE_Y - 40) {
        actor.targetX = P.clamp(pt.x, 40, FLOOR_W - 40);
        actor.floorUse = null;
        actor.enterOnArrive = null;
      }
      return;
    }
    if (actor.district === 'club') {
      var bit = clubAt(pt);
      if (bit) {
        if (Math.abs(actor.x - bit.x) < 56) { useClub(actor, bit); return; }
        actor.targetX = bit.x;
        actor.clubUse = bit.id;
        actor.enterOnArrive = null;
        return;
      }
      if (pt.y > BASE_Y - 40) {
        actor.targetX = P.clamp(pt.x, 40, CLUB_W - 40);
        actor.clubUse = null;
        actor.enterOnArrive = null;
      }
      return;
    }
    if (actor.room) {
      var kept = roomAt(actor.room, pt);
      if (kept) {
        if (Math.abs(actor.x - kept.x) < 72) { useRoom(actor, kept); return; }
        actor.targetX = kept.x;
        actor.roomUse = kept.id;
        actor.enterOnArrive = null;
        return;
      }
      if (pt.y > BASE_Y - 40) {
        actor.targetX = P.clamp(pt.x, 40, ROOM_W - 40);
        actor.roomUse = null;
        actor.enterOnArrive = null;
      }
      return;
    }
    if (escortHit(actor, pt)) {
      var mate = escortTalk(actor);
      if (mate && opts && opts.onTalk) opts.onTalk(mate, actor.id);
      return;
    }
    var b = doorAt(pt, actor);
    if (b) {
      if (doorKeepsCar(b.shop) && rideOf(bodyOf(actor))) {
        puff(actor, 'Get out of the car');
        return;
      }
      if (Math.abs(actor.x - b.doorX) < doorReach(actor)) { enter(b, actor.id); return; }
      actor.targetX = b.doorX;
      actor.enterOnArrive = b;
      return;
    }
    if (pt.y > BASE_Y - 40) {
      actor.targetX = P.clamp(pt.x, 30, spanOf(actor) - 30);
      actor.enterOnArrive = null;
    }
  }

  function onMove(ev) {
    if (!active) {
      if (canvas) canvas.style.cursor = 'default';
      return;
    }
    var pt = toWorld(ev);
    if (actors[0].home) {
      hover = null;
      homeHover = fixtureAt(pt);
      floorHover = null;
      clubHover = null;
      roomHover = null;
      canvas.style.cursor = homeHover ? 'pointer' : 'default';
      return;
    }
    if (actors[0].floor) {
      hover = null;
      homeHover = null;
      floorHover = floorAt(pt);
      clubHover = null;
      roomHover = null;
      canvas.style.cursor = floorHover ? 'pointer' : 'default';
      return;
    }
    if (actors[0].district === 'club') {
      hover = null;
      homeHover = null;
      clubHover = clubAt(pt);
      roomHover = null;
      canvas.style.cursor = clubHover ? 'pointer' : 'default';
      return;
    }
    if (actors[0].room) {
      hover = null;
      homeHover = null;
      floorHover = null;
      clubHover = null;
      roomHover = roomAt(actors[0].room, pt);
      canvas.style.cursor = roomHover ? 'pointer' : 'default';
      return;
    }
    homeHover = null;
    floorHover = null;
    clubHover = null;
    roomHover = null;
    hover = doorAt(pt, actors[0]);
    canvas.style.cursor = (hover || escortHit(actors[0], pt)) ? 'pointer' : 'default';
  }

  /* -------------------------------------------------------------- update */

  function stepActor(actor, dt) {
    if (locks[actor.id]) {
      actor.walking = false;
      actor.targetX = null;
      return;
    }
    var dir = 0;
    if (keyState.p1l) dir -= 1;
    if (keyState.p1r) dir += 1;
    if (!dir && actor.targetX !== null) {
      var dx = actor.targetX - actor.x;
      if (Math.abs(dx) < 4) {
        actor.x = actor.targetX;
        actor.targetX = null;
        if (actor.homeUse) {
          var piece = fixtureById(actor.homeUse);
          actor.homeUse = null;
          if (piece && Math.abs(actor.x - piece.x) < 56) useFixture(actor, piece);
          return;
        }
        if (actor.clubUse) {
          var bit = nearClub(actor);
          actor.clubUse = null;
          if (bit && Math.abs(actor.x - bit.x) < 56) useClub(actor, bit);
          return;
        }
        if (actor.floorUse) {
          var station = floorById(actor.floorUse);
          actor.floorUse = null;
          if (station && Math.abs(actor.x - station.x) < 64) useFloor(actor, station);
          return;
        }
        if (actor.roomUse) {
          var kept = roomBit(actor.room, actor.roomUse);
          actor.roomUse = null;
          if (kept && Math.abs(actor.x - kept.x) < 72) useRoom(actor, kept);
          return;
        }
        if (actor.enterOnArrive) { enter(actor.enterOnArrive, actor.id); return; }
      } else dir = dx > 0 ? 1 : -1;
    }
    var body = bodyOf(actor);
    var indoors = actor.home || actor.floor || actor.district === 'club' || actor.room;
    var ride = indoors ? null : rideOf(body);
    var spd = SPEED * (ride ? ride.speed : 1);
    var span = spanOf(actor);
    var edge = indoors ? 40 : 30;
    actor.walking = dir !== 0;
    if (!dir) return;
    actor.facing = dir;
    var step = dir * spd * dt;
    actor.x = P.clamp(actor.x + step, edge, span - edge);
    if (!ride) return;
    if (G.State.noteCar) G.State.noteCar(actor.x, actor.id);
    if (ride.fuel <= 0) return;
    actor.fuelAcc = (actor.fuelAcc || 0) + Math.abs(step);
    if (actor.fuelAcc < 320) return;
    var chunks = Math.floor(actor.fuelAcc / 320);
    actor.fuelAcc -= chunks * 320;
    G.State.burnFuel(chunks);
  }

  function update(dt) {
    if (!active) return;
    t += dt;
    ensurePark(actors[0]);
    stepActor(actors[0], dt);

    for (var j = floaters.length - 1; j >= 0; j--) {
      floaters[j].life -= dt;
      floaters[j].y -= 40 * dt;
      if (floaters[j].life <= 0) floaters.splice(j, 1);
    }

    stepCrowd(npcs, WORLD_W, dt);
    stepCrowd(downNpcs, DOWN_W, dt);

    var wet = rainOn();
    var ri;
    if (wet && rain.length < 70) fillRain(rain, 70, VIEW_W, VIEW_H);
    for (ri = rain.length - 1; ri >= 0; ri--) {
      var drop = rain[ri];
      var prevY = drop.y;
      drop.y += drop.spd * dt;
      drop.x -= 40 * dt;
      if (wet) noteRainHit(drop.x + camX, prevY, drop.y);
      if (drop.y > VIEW_H) {
        if (wet) {
          drop.y = -12;
          drop.x = Math.random() * VIEW_W;
        } else rain.splice(ri, 1);
      }
    }

    encTimer -= dt;
    var encWho = 0;
    if (sheltered(actors[encWho])) encTimer = 10;
    var blocked = locks[encWho] || sheltered(actors[encWho]) || (G.Combat.busy && G.Combat.busy(encWho));
    if (encTimer <= 0 && active && !blocked) {
      var fireEnc = function () {
      var st = G.State.get();
      var heat = st.heat || 0;
      var stars = Math.min(5, Math.ceil(heat));
      var night = st.hour >= 22 || st.hour < 6;
      encTimer = stars >= 5 ? (7 + Math.random() * 6)
        : stars >= 3 ? (11 + Math.random() * 9)
        : (20 + Math.random() * 16);
      var copChance = 0;
      if (stars >= 1) copChance = 0.22 + (stars - 1) * 0.16;
      if (night) copChance += 0.08;
      if (G.State.has('ghostprotocol')) copChance *= 0.6;
      if (G.State.has('mademan')) copChance *= 0.8;
      if (copChance > 0.94) copChance = 0.94;
      var crime = 0.16 + Math.min(0.28, heat * 0.04);
      if (night) crime += 0.06;
      if (G.State.has('mademan')) crime *= 0.5;
      if (stars >= 4) crime *= 0.65;
      var hunt = Math.random() < copChance;
      if ((hunt || Math.random() < crime) && opts && opts.onEncounter) {
        var key;
        if (hunt) {
          if (stars >= 5) key = Math.random() < 0.6 ? 'swat' : 'detective';
          else if (stars >= 4) key = Math.random() < 0.55 ? 'detective' : 'sergeant';
          else if (stars >= 3) key = Math.random() < 0.6 ? 'sergeant' : 'beatcop';
          else if (stars >= 2) key = Math.random() < 0.35 ? 'sergeant' : 'beatcop';
          else key = 'beatcop';
        } else {
          var pool = ['mugger', 'junkie', 'gangbanger'];
          if (heat >= 2.5) pool.push('thug');
          if (G.State.progress().level >= 3) pool.push('dealer');
          if (G.State.progress().level >= 8) pool.push('enforcer');
          key = pool[Math.floor(Math.random() * pool.length)];
        }
        opts.onEncounter(key, encWho);
      }
      };
      fireEnc();
    }
  }

  function escortTalk(actor) {
    actor = actor || player;
    var body = bodyOf(actor);
    var unit = G.State.escortUnit && G.State.escortUnit(body);
    if (!unit) return null;
    return { id: unit.id, name: unit.name, line: '' };
  }

  /* One body of air behind the player. Farther than a normal talk reach. */
  var ESCORT_FOLLOW = 68;

  function escortHit(actor, pt) {
    if (!actor || !pt || rideOf(bodyOf(actor))) return false;
    if (!escortTalk(actor)) return false;
    var bx = actor.x - (actor.facing || 1) * ESCORT_FOLLOW;
    if (Math.abs(pt.x - bx) > 30) return false;
    if (pt.y < FEET_Y - 160 || pt.y > FEET_Y + 6) return false;
    return true;
  }

  function stepCrowd(list, span, dt) {
    var i;
    for (i = 0; i < list.length; i++) {
      var n = list[i];
      var host = n.id ? escortHost(n.id) : null;
      if (host) {
        if (host.home || host.floor || host.district || host.room) continue;
        n.x = P.clamp(host.x - host.facing * ESCORT_FOLLOW, 30, span - 30);
        n.facing = host.facing;
        n.pause = 0.4;
        continue;
      }
      n.pause -= dt;
      if (n.pause > 0) continue;
      n.x += n.facing * n.speed * dt;
      if (n.x < 80 || n.x > span - 80 || Math.random() < 0.004) {
        n.facing *= -1;
        n.pause = 0.6 + Math.random() * 2.4;
      }
    }
  }

  function nearNpc(actor) {
    actor = actor || player;
    if (actor.home || actor.floor || actor.district === 'club' || actor.room) return null;
    var list = actor.district === 'downtown' ? downNpcs : npcs;
    var mine = escortTalk(actor);
    for (var i = 0; i < list.length; i++) {
      if (mine && list[i].id === mine.id) continue;
      if (Math.abs(actor.x - list[i].x) < 28) return list[i];
    }
    return null;
  }

  /* -------------------------------------------------------------- render */

  function mixHex(a, b, t) {
    var A = P.hexToRgb(a);
    var B = P.hexToRgb(b);
    return P.rgbToHex(A.r + (B.r - A.r) * t, A.g + (B.g - A.g) * t, A.b + (B.b - A.b) * t);
  }

  function sampleRamp(stops, h) {
    var i;
    var t;
    if (h <= stops[0][0]) return stops[0][1];
    for (i = 1; i < stops.length; i++) {
      if (h <= stops[i][0]) {
        t = (h - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
        t = t * t * (3 - 2 * t);
        return mixHex(stops[i - 1][1], stops[i][1], t);
      }
    }
    return stops[stops.length - 1][1];
  }

  function worldHour() {
    if (G.State.clockNow) return G.State.clockNow().h;
    var st = G.State.get();
    return st ? (st.hour || 0) + (st.minute || 0) / 60 : 12;
  }

  function nightCover(h) {
    if (h >= 21 || h < 5) return 1;
    if (h < 7) return 1 - (h - 5) / 2;
    if (h >= 18) return (h - 18) / 3;
    return 0;
  }

  function sunState() {
    var h = worldHour();
    var risen = h >= 5.5 && h < 18.5;
    var arc;
    var x;
    var y;
    if (risen) {
      arc = (h - 5.5) / 13;
      x = 70 + arc * (viewW - 140);
      y = 248 - Math.sin(arc * Math.PI) * 170;
    } else {
      arc = h >= 18.5 ? (h - 18.5) / 11 : (h + 5.5) / 11;
      x = 80 + arc * (viewW - 160);
      y = 230 - Math.sin(arc * Math.PI) * 150;
    }
    var elev = risen ? Math.sin(arc * Math.PI) : 0;
    return { h: h, risen: risen, x: x, y: y, elev: elev, low: risen ? (1 - elev) : 0 };
  }

  function warmShaft(col) {
    if (!col || col.charAt(0) !== '#') return false;
    var r = parseInt(col.slice(1, 3), 16);
    var g = parseInt(col.slice(3, 5), 16);
    var b = parseInt(col.slice(5, 7), 16);
    return r > 180 && g > 120 && b < 200 && r > b;
  }

  /* Photo beams for warm sun. Pink club light stays painted. Roofs drawn later cut the street shafts. */
  function drawShafts(ox, oy, count, reachY, col, alpha, spread) {
    var beam = streetPhotos.shaft;
    if (photoReady(beam) && warmShaft(col)) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.imageSmoothingEnabled = true;
      var i;
      for (i = 0; i < count; i++) {
        var u = count <= 1 ? 0 : (i / (count - 1)) * 2 - 1;
        var wob = Math.sin(t * 0.35 + i * 1.37) * 10;
        var endX = ox + u * spread + wob;
        var dx = endX - ox;
        var dy = reachY - oy;
        var len = Math.sqrt(dx * dx + dy * dy);
        if (len < 8) continue;
        var beamW = 52 + (i % 3) * 24;
        var a = alpha < 0.25 ? alpha * 3.4 : alpha;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(Math.atan2(dx, dy));
        ctx.globalAlpha = Math.max(0.22, Math.min(0.72, a));
        ctx.drawImage(beam, -beamW / 2, 0, beamW, len);
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var i;
    for (i = 0; i < count; i++) {
      var u = count <= 1 ? 0 : (i / (count - 1)) * 2 - 1;
      var wob = Math.sin(t * 0.45 + i * 1.37) * 8;
      var endX = ox + u * spread + wob;
      var half = 12 + (i % 3) * 8;
      ctx.globalAlpha = alpha * (i % 2 ? 1 : 0.5);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(ox - 5, oy + 2);
      ctx.lineTo(ox + 5, oy + 2);
      ctx.lineTo(endX + half, reachY);
      ctx.lineTo(endX - half, reachY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawContactShadow(cx, groundY, w, h, alpha) {
    var im = streetPhotos.shadow;
    if (!photoReady(im) || w < 4 || h < 2) return false;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = alpha;
    ctx.drawImage(im, Math.round(cx - w / 2), Math.round(groundY - h / 2), Math.round(w), Math.round(h));
    ctx.restore();
    return true;
  }

  function drawPhotoFog(y, h, alpha) {
    var im = streetPhotos.fog;
    if (!photoReady(im) || h < 2 || alpha < 0.02) return false;
    var drift = Math.round(Math.sin(t * 0.12) * 14 - (camX * 0.06) % 48);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = alpha;
    ctx.drawImage(im, drift - 40, y, viewW + 80, h);
    ctx.restore();
    return true;
  }

  /* Full frame, bottom on the pavement. No source crop and no fade, so roofs stay solid. */
  function blitSkyline(im, parallax, band) {
    if (!photoReady(im)) return;
    if (band > BASE_Y) band = BASE_Y;
    if (band < 8) return;
    var tw = Math.max(8, Math.round(band * (im.naturalWidth / im.naturalHeight)));
    var period = tw * 2;
    var scroll = camX * parallax;
    var off = -((scroll % period) + period) % period;
    var y = BASE_Y - band;
    var x;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    for (x = off; x < viewW + 4; x += period) {
      ctx.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, x, y, tw, band);
      ctx.save();
      ctx.translate(x + tw * 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, 0, y, tw, band);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPhotoSkyLayers() {
    var day = streetPhotos.skyDay;
    var night = streetPhotos.skyNight;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (photoReady(day)) {
      ctx.drawImage(day, 0, 0, day.naturalWidth, day.naturalHeight, 0, 0, viewW, BASE_Y);
    }
    if (photoReady(night) && nightAmt > 0.42) {
      ctx.globalAlpha = Math.min(1, (nightAmt - 0.42) / 0.35);
      ctx.drawImage(night, 0, 0, night.naturalWidth, night.naturalHeight, 0, 0, viewW, BASE_Y);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    blitSkyline(streetPhotos.skylineFar, 0.22, 220);
    blitSkyline(streetPhotos.skylineNear, 0.5, 176);
  }

  /* The whole photo fills the strip. Width follows the photo so nothing is cropped or left empty. */
  function fillPhotoStrip(im, y, h, scroll) {
    if (!photoReady(im) || h < 1) return false;
    var tileW = Math.max(8, Math.round(h * (im.naturalWidth / im.naturalHeight)));
    var off = -((scroll % tileW) + tileW) % tileW;
    var x;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    for (x = off; x < viewW; x += tileW) {
      ctx.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, x, y, tileW, h);
    }
    ctx.restore();
    return true;
  }

  var LOGO_KIND = {
    safehouse: 'logoHome',
    store: 'logoStore',
    guns: 'logoGuns',
    tavern: 'logoTavern',
    bank: 'logoBank',
    hospital: 'logoHospital',
    police: 'logoPolice',
    market: 'logoMarket',
    pawn: 'logoPawn',
    hall: 'logoHall',
    arcade: 'logoArcade',
    fightclub: 'logoFight',
    gym: 'logoGym',
    pier: 'logoPier',
    yard: 'logoYard',
    cafe: 'logoCafe',
    paper: 'logoPaper',
    chop: 'logoChop',
    cars: 'logoCars',
    casino: 'logoCasino',
    cityhall: 'logoCivic',
    gate: 'logoGate',
    customs: 'logoCustoms',
    club: 'logoClub'
  };

  function logoFor(shop) {
    var key = 'logoClothes';
    if (shop && shop.kind && LOGO_KIND[shop.kind]) key = LOGO_KIND[shop.kind];
    var im = streetPhotos[key];
    return photoReady(im) ? im : null;
  }

  /* Glass-tube word for this shop, with the kind's emblem beside it. */
  function drawShopMark(shop, cx, cy, maxW) {
    var neon = (shop && (shop.neon || shop.awning)) || '#ffcc00';
    var name = (shop && shop.name) || '';
    var logo = logoFor(shop);
    var sign = shop && streetPhotos['sign_' + shop.id];
    if (!photoReady(sign)) {
      if (photoReady(logo)) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(logo, Math.round(cx - 18), Math.round(cy - 58), 36, 36);
        ctx.restore();
      }
      drawNeonName(name, cx, cy, neon);
      return;
    }
    var sh = name.length > 18 ? 26 : 36;
    var sw = Math.round(sh * (sign.naturalWidth / sign.naturalHeight));
    var lh = 0;
    var lw = 0;
    if (photoReady(logo)) {
      lh = 44;
      lw = Math.round(lh * (logo.naturalWidth / logo.naturalHeight));
      if (lw > 58) {
        lh = Math.round(lh * 58 / lw);
        lw = 58;
      }
    }
    var gap = lw ? 8 : 0;
    if (sw + lw + gap > maxW) {
      sw = Math.max(48, maxW - lw - gap);
      sh = Math.max(16, Math.round(sw * (sign.naturalHeight / sign.naturalWidth)));
    }
    var left = cx - (lw + gap + sw) / 2;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (lw) ctx.drawImage(logo, Math.round(left), Math.round(cy - lh / 2), lw, lh);
    ctx.shadowColor = neon;
    ctx.shadowBlur = 14;
    ctx.drawImage(sign, Math.round(left + lw + gap), Math.round(cy - sh / 2), sw, sh);
    ctx.restore();
  }

  /* Tube letters only: a colored bloom and a thin hot core. No plate behind the word. */
  function drawNeonName(text, cx, cy, neon) {
    var size = text.length > 16 ? 15 : 18;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.font = '600 ' + size + 'px "Segoe UI", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 1;
    ctx.shadowColor = neon;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = neon;
    ctx.lineWidth = 3.2;
    ctx.strokeText(text, cx, cy);
    ctx.shadowBlur = 4;
    ctx.lineWidth = 1.5;
    ctx.strokeText(text, cx, cy);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff8ee';
    ctx.lineWidth = 0.9;
    ctx.strokeText(text, cx, cy);
    ctx.restore();
  }

  function drawPhotoFacade(b, x, top) {
    var im = facadeFor(b.shop);
    if (!im) return false;
    var s = b.shop;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(im, x, top, b.w, b.h);
    ctx.restore();
    var bandY = top + Math.round(b.h * 0.24);
    drawShopMark(s, x + b.w / 2, bandY, b.w - 28);
    if (hover === b) {
      var dx = Math.round(b.doorX - camX) - 32;
      var dy = BASE_Y - 108;
      ctx.save();
      ctx.strokeStyle = '#ffcc00';
      ctx.lineWidth = 3;
      ctx.strokeRect(dx + 1.5, dy + 1.5, 61, 105);
      ctx.restore();
    }
    return true;
  }

  function drawSky() {
    var sun = sunState();
    var h = sun.h;
    nightAmt = nightCover(h);
    var photoSky = photoReady(streetPhotos.skyDay);
    if (photoSky) drawPhotoSkyLayers();
    var top = [[0, '#070614'], [5, '#0c1024'], [6.5, '#2a2048'], [8, '#3a6aaa'], [12, '#4a88d0'], [16, '#3a78c0'], [18.5, '#2a2050'], [20, '#100818'], [24, '#070614']];
    var mid = [[0, '#100818'], [5, '#1a1430'], [6.5, '#c46a58'], [8, '#7aa4d0'], [12, '#8eb8e8'], [16, '#e0a070'], [18.5, '#e07058'], [20, '#2a1848'], [24, '#100818']];
    var low = [[0, '#1a1028'], [5, '#2a1840'], [6.5, '#f0a070'], [8, '#f0c8b0'], [12, '#f4e2c4'], [16, '#f0c090'], [18.5, '#f0a060'], [20, '#4a2040'], [24, '#1a1028']];
    if (!photoSky) {
    var g = ctx.createLinearGradient(0, 0, 0, BASE_Y);
    g.addColorStop(0, sampleRamp(top, h));
    g.addColorStop(0.55, sampleRamp(mid, h));
    g.addColorStop(1, sampleRamp(low, h));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, BASE_Y);

    if (sun.risen) {
      var air = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 160 + sun.low * 90);
      air.addColorStop(0, 'rgba(255, 228, 170, ' + (0.2 + sun.low * 0.22).toFixed(3) + ')');
      air.addColorStop(0.4, 'rgba(255, 186, 120, ' + (0.06 + sun.low * 0.08).toFixed(3) + ')');
      air.addColorStop(1, 'rgba(255, 170, 100, 0)');
      ctx.fillStyle = air;
      ctx.fillRect(0, 0, viewW, BASE_Y);
    }

    if (nightAmt > 0.35) {
      ctx.globalAlpha = Math.min(1, (nightAmt - 0.35) / 0.4);
      ctx.fillStyle = 'rgba(255,255,220,0.92)';
      for (var s = 0; s < 40; s++) {
        var sx = ((s * 97 + Math.floor(camX * 0.08)) % viewW);
        if (sx < 0) sx += viewW;
        var sy = 6 + (s * 37) % 88;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    }

    /* The photo sky already has its light. The painted disc is only the fallback sky. */
    if (!photoSky) {
    var warmDisc = h < 8 || h > 16.5;
    if (sun.risen) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.28 + sun.low * 0.22;
      ctx.fillStyle = warmDisc ? '#ffb060' : '#ffe9b0';
      ctx.beginPath();
      ctx.arc(sun.x, sun.y, 48 + sun.low * 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = warmDisc ? '#ffb060' : '#ffe08a';
      ctx.beginPath();
      ctx.arc(sun.x, sun.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath();
      ctx.arc(sun.x - 4, sun.y - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      if (nightAmt < 0.75) {
        drawShafts(
          sun.x,
          sun.y,
          9,
          BASE_Y + 6,
          warmDisc ? '#ffb060' : '#ffe6b8',
          (0.07 + sun.low * 0.15) * (1 - nightAmt * 0.7),
          viewW * 0.46
        );
      }
    } else {
      ctx.fillStyle = '#efe6c8';
      ctx.beginPath();
      ctx.arc(sun.x, sun.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sampleRamp(top, h);
      ctx.beginPath();
      ctx.arc(sun.x + 5, sun.y - 2, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#d7e4ff';
      ctx.beginPath();
      ctx.arc(sun.x, sun.y, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawShafts(sun.x, sun.y, 4, BASE_Y, '#c5d4ff', 0.04 * nightAmt, viewW * 0.3);
    }
    }

    if (!photoSky) {
    ctx.fillStyle = nightAmt > 0.45 ? 'rgba(40,30,60,0.85)' : 'rgba(255,255,255,0.55)';
    clouds.forEach(function (c) {
      var x = Math.round(((c.x - camX * 0.15 + t * 6) % (WORLD_W * 0.6 + 200)) - 100);
      ctx.fillRect(x, c.y, c.w, 14);
      ctx.fillRect(x + 12, c.y - 8, c.w - 30, 10);
      ctx.fillRect(x + 6, c.y + 14, c.w - 14, 6);
      ctx.fillStyle = nightAmt > 0.45 ? 'rgba(20,12,32,0.35)' : 'rgba(255,255,255,0.28)';
      ctx.fillRect(x + 8, c.y + 2, Math.max(8, c.w - 24), 4);
      ctx.fillStyle = nightAmt > 0.45 ? 'rgba(40,30,60,0.85)' : 'rgba(255,255,255,0.55)';
    });
    }

    if (!photoReady(streetPhotos.skylineFar)) {
    ctx.fillStyle = nightAmt > 0.45 ? '#1a1228' : '#3a3a55';
    for (var x = 0; x <= viewW; x += 4) {
      var wx = x + camX * 0.3;
      var bh = 70 + ((Math.floor(wx / 48) * 17) % 50);
      ctx.fillRect(x, BASE_Y - bh, 4, bh);
    }
    }
    if (!photoReady(streetPhotos.skylineNear)) {
    ctx.fillStyle = nightAmt > 0.45 ? '#12101c' : '#2a2a40';
    for (x = 0; x <= viewW; x += 4) {
      wx = x + camX * 0.55;
      var nearH = 48 + ((Math.floor(wx / 32) * 13) % 36);
      ctx.fillRect(x, BASE_Y - nearH, 4, nearH);
      if ((Math.floor(wx / 32) % 5) === 0 && nearH > 20) {
        ctx.fillStyle = nightAmt > 0.4 ? '#e7b85a' : '#9ec4d8';
        ctx.fillRect(x, BASE_Y - nearH + 8, 2, 3);
        ctx.fillStyle = nightAmt > 0.45 ? '#12101c' : '#2a2a40';
      }
    }
    }

    var fogA = sun.risen ? (0.22 + sun.low * 0.36) * (1 - nightAmt * 0.35) : 0.12 + nightAmt * 0.1;
    if (!drawPhotoFog(BASE_Y - 108, 156, fogA)) {
      var haze = ctx.createLinearGradient(0, BASE_Y - 130, 0, BASE_Y);
      if (sun.risen && (h < 9 || h > 16)) {
        haze.addColorStop(0, 'rgba(255, 176, 110, 0)');
        haze.addColorStop(1, 'rgba(255, 150, 80, ' + (0.16 + sun.low * 0.2).toFixed(3) + ')');
      } else if (sun.risen) {
        haze.addColorStop(0, 'rgba(214, 226, 240, 0)');
        haze.addColorStop(1, 'rgba(186, 204, 220, 0.2)');
      } else {
        haze.addColorStop(0, 'rgba(16, 8, 28, 0)');
        haze.addColorStop(1, 'rgba(10, 6, 20, 0.4)');
      }
      ctx.fillStyle = haze;
      ctx.fillRect(0, BASE_Y - 130, viewW, 130);
    } else {
      drawPhotoFog(ROAD_Y - 20, 64, fogA * 0.62);
    }
    if (!photoSky && sun.risen && nightAmt < 0.65) {
      ctx.fillStyle = '#fff4dc';
      var mi;
      for (mi = 0; mi < 18; mi++) {
        var drift = ((mi * 53 + Math.floor(t * 16)) % 100) / 100;
        var mx = sun.x + ((mi * 47) % 280) - 140 + Math.sin(t * 0.8 + mi) * 8;
        var my = sun.y + 18 + drift * Math.max(24, BASE_Y - sun.y - 30);
        ctx.globalAlpha = 0.16 + (mi % 4) * 0.06;
        ctx.fillRect(mx, my, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  /* The disc sits in the open sky. Roofs drawn later cover whatever hangs below them. */
  function drawPhotoSun(sun) {
    var im = streetPhotos.sun;
    if (!photoReady(im) || !sun.risen || nightAmt > 0.92) return;
    var skyY = 20 + (1 - sun.elev) * 52;
    var size = 64 + sun.low * 108;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = (0.78 + sun.low * 0.22) * (1 - nightAmt * 0.28);
    ctx.drawImage(im, sun.x - size / 2, skyY - size / 2, size, size);
    ctx.restore();
  }

  /* One light: the sun, warm and low at the horizons, gone after dusk. The veil is thin on the sky and heavy on the street. Lamps and windows are drawn again afterwards so they stay bright. */
  function drawGrade() {
    var h = worldHour();
    if (nightAmt > 0.03) {
      var veil = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      var n = nightAmt;
      veil.addColorStop(0, 'rgba(6, 8, 22, ' + (n * 0.08).toFixed(3) + ')');
      veil.addColorStop(0.22, 'rgba(6, 8, 22, ' + (n * 0.22).toFixed(3) + ')');
      veil.addColorStop(0.5, 'rgba(6, 8, 22, ' + (n * 0.48).toFixed(3) + ')');
      veil.addColorStop(1, 'rgba(6, 8, 22, ' + (n * 0.58).toFixed(3) + ')');
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    var warm = 0;
    var fromLeft = true;
    if (h >= 5 && h <= 8) {
      warm = Math.sin(((h - 5) / 3) * Math.PI);
      fromLeft = true;
    } else if (h >= 16.5 && h <= 19.5) {
      warm = Math.sin(((h - 16.5) / 3) * Math.PI);
      fromLeft = false;
    }
    if (warm > 0.04) {
      var g = ctx.createLinearGradient(fromLeft ? 0 : VIEW_W, 0, fromLeft ? VIEW_W : 0, 0);
      g.addColorStop(0, 'rgba(255, 148, 64, ' + (warm * 0.22).toFixed(3) + ')');
      g.addColorStop(0.55, 'rgba(255, 148, 64, ' + (warm * 0.07).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255, 148, 64, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 70, viewW, VIEW_H - 70);
    }
    var sun = sunState();
    if (sun.risen && nightAmt < 0.72) {
      var dust = ctx.createLinearGradient(0, BASE_Y - 30, 0, VIEW_H);
      var da = (0.04 + sun.low * 0.08) * (1 - nightAmt);
      dust.addColorStop(0, 'rgba(255, 214, 170, 0)');
      dust.addColorStop(0.4, 'rgba(255, 206, 160, ' + (da * 0.55).toFixed(3) + ')');
      dust.addColorStop(1, 'rgba(150, 132, 124, ' + da.toFixed(3) + ')');
      ctx.fillStyle = dust;
      ctx.fillRect(0, BASE_Y - 24, viewW, VIEW_H - BASE_Y + 24);
    }
  }

  function placeTitle(actor) {
    if (actor && actor.home) return 'SAFEHOUSE';
    if (actor && actor.floor) return 'THE ROYALE';
    if (actor && actor.district === 'club') return 'VELVET ROOM';
    if (actor && actor.room) return String(actor.room.name || 'SHOP').toUpperCase();
    if (actor && actor.district === 'downtown') return 'DOWNTOWN';
    return 'THE WARD';
  }

  function drawReadout() {
    var ck = G.State.clockNow ? G.State.clockNow() : { hour: 6, minute: 0 };
    var label = G.World.formatHour(ck.hour, ck.minute);
    ctx.font = 'bold 18px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.save();
    ctx.shadowColor = 'rgba(8, 6, 12, 0.92)';
    ctx.shadowBlur = 6;
    var title = placeTitle(viewActor) + '  ·  NEW CARTHAGE';
    ctx.fillStyle = '#ff6a6a';
    ctx.fillText(title, 16, 12);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffcc00';
    ctx.fillText(label, viewW - 16, 12);
    ctx.restore();
  }

  function drawGround() {
    var sun = sunState();
    var walkTop = BASE_Y;
    var walkH = ROAD_Y - 12 - BASE_Y;
    var photoWalk = fillPhotoStrip(streetPhotos.sidewalk, walkTop, walkH, camX);
    var photoRoad = fillPhotoStrip(streetPhotos.road, ROAD_Y, VIEW_H - ROAD_Y, camX);
    var off;
    var x;
    if (!photoWalk) {
      ctx.fillStyle = '#2a2430';
      ctx.fillRect(0, BASE_Y, viewW, ROAD_Y - BASE_Y);
      off = -Math.round(camX) % 48;
      for (x = off; x < viewW; x += 48) {
        ctx.fillStyle = '#1e1a24';
        ctx.fillRect(x, BASE_Y, 2, ROAD_Y - BASE_Y);
        if ((Math.floor((x + camX) / 48) % 2) === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.035)';
          ctx.fillRect(x + 4, BASE_Y + 4, 38, 18);
        }
      }
      ctx.fillStyle = '#3a342c';
      ctx.fillRect(0, ROAD_Y - 12, viewW, 10);
      ctx.fillStyle = '#514838';
      ctx.fillRect(0, ROAD_Y - 12, viewW, 2);
      ctx.fillStyle = '#16121a';
      ctx.fillRect(0, ROAD_Y - 2, viewW, 2);
    } else if (!tilePhotoStrip(streetPhotos.curb, ROAD_Y - 16, 18, camX, true)) {
      ctx.fillStyle = '#5c564c';
      ctx.fillRect(0, ROAD_Y - 12, viewW, 8);
      ctx.fillStyle = '#2a2622';
      ctx.fillRect(0, ROAD_Y - 4, viewW, 4);
    }
    if (!photoRoad) {
      ctx.fillStyle = '#121018';
      ctx.fillRect(0, ROAD_Y, viewW, VIEW_H - ROAD_Y);
      ctx.fillStyle = '#1c1822';
      off = -Math.round(camX * 1.3) % 72;
      for (x = off; x < viewW; x += 72) ctx.fillRect(x, ROAD_Y + 8, 26, 2);
      ctx.fillStyle = '#8a7a58';
      ctx.fillRect(0, ROAD_Y + 2, viewW, 2);
      var cap = 220 - (((Math.round(camX) % 520) + 520) % 520);
      if (cap < -16) cap += 520;
      if (cap < viewW + 16) {
        ctx.fillStyle = '#2a262e';
        ctx.beginPath();
        ctx.arc(cap, ROAD_Y + 20, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3e3a44';
        ctx.fillRect(cap - 6, ROAD_Y + 19, 12, 2);
        ctx.fillRect(cap - 1, ROAD_Y + 14, 2, 12);
      }
    }
    ctx.save();
    ctx.globalAlpha = 0.58;
    var lane = !photoRoad || !tilePhotoStrip(streetPhotos.dashes, ROAD_Y + 15, 7, camX, false);
    ctx.restore();
    if (lane) {
      ctx.fillStyle = '#c9a24a';
      off = -Math.round(camX) % 80;
      for (x = off; x < viewW; x += 80) ctx.fillRect(x, ROAD_Y + 16, 34, 3);
    }
    if (!photoRoad) {
      if (sun.risen && nightAmt < 0.55) {
        ctx.fillStyle = 'rgba(255, 220, 160, ' + (0.035 + sun.low * 0.07).toFixed(3) + ')';
        ctx.fillRect(0, ROAD_Y, viewW, 16);
      } else {
        ctx.fillStyle = 'rgba(180, 80, 200, 0.08)';
        ctx.fillRect(0, ROAD_Y, viewW, 10);
      }
    }
  }

  function tilePhotoStrip(im, y, h, scroll, mirror) {
    if (!photoReady(im) || h < 2) return false;
    var tileW = Math.max(64, Math.round(h * (im.naturalWidth / im.naturalHeight)));
    var step = mirror ? tileW * 2 : tileW;
    var off = -((Math.round(scroll) % step) + step) % step;
    var x;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.beginPath();
    ctx.rect(0, y, viewW, h);
    ctx.clip();
    for (x = off; x < viewW; x += step) {
      ctx.drawImage(im, x, y, tileW, h);
      if (mirror) {
        ctx.save();
        ctx.translate(x + tileW * 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(im, 0, y, tileW, h);
        ctx.restore();
      }
    }
    ctx.restore();
    return true;
  }

  function scallops(x, y, w, col) {
    ctx.fillStyle = col;
    for (var i = 0; i < w; i += 20) {
      ctx.beginPath();
      ctx.arc(x + i + 10, y, 10, 0, Math.PI);
      ctx.fill();
    }
  }

  function drawBuilding(b) {
    var s = b.shop;
    var x = Math.round(b.x - camX);
    if (x > VIEW_W + 20 || x + b.w < -20) return;
    var top = BASE_Y - b.h;
    var dark = P.shade(s.wall, -0.25);
    var sun = sunState();
    if (!facadeFor(s) && sun.risen && nightAmt < 0.8) {
      var lean = (12 - sun.h) * (1.1 + sun.low * 2.4);
      ctx.fillStyle = 'rgba(16, 10, 22, ' + (0.1 + sun.elev * 0.14).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(x, BASE_Y);
      ctx.lineTo(x + b.w, BASE_Y);
      ctx.lineTo(x + b.w + lean, BASE_Y + 26);
      ctx.lineTo(x + lean * 0.35, BASE_Y + 26);
      ctx.closePath();
      ctx.fill();
    }

    var photoOn = drawPhotoFacade(b, x, top);
    if (!photoOn) {
    // body + roof
    ctx.fillStyle = s.wall;
    ctx.fillRect(x, top, b.w, b.h);
    if (nightAmt < 0.85 && sun.risen) {
      ctx.fillStyle = 'rgba(20, 10, 30, ' + (0.12 + sun.elev * 0.12).toFixed(3) + ')';
      if (sun.h < 12) ctx.fillRect(x + b.w - 16, top, 16, b.h);
      else ctx.fillRect(x, top, 16, b.h);
      ctx.fillStyle = 'rgba(255, 214, 150, ' + (0.05 + sun.low * 0.1).toFixed(3) + ')';
      if (sun.h < 12) ctx.fillRect(x, top, 18, b.h);
      else ctx.fillRect(x + b.w - 18, top, 18, b.h);
    }
    ctx.fillStyle = P.shade(s.trim, -0.45);
    ctx.fillRect(sun.h < 12 ? x + b.w - 7 : x + 3, top + 12, 3, b.h - 20);
    ctx.fillStyle = dark;
    ctx.fillRect(x - 10, top - 16, b.w + 20, 18);
    ctx.fillStyle = P.shade(dark, 0.2);
    ctx.fillRect(x - 10, top - 16, b.w + 20, 3);
    ctx.fillStyle = s.trim;
    ctx.fillRect(x - 10, top + 2, b.w + 20, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x - 2, top + 6, b.w + 4, 6);
    ctx.fillStyle = s.trim;
    ctx.fillRect(x, BASE_Y - 8, b.w, 8);
    // brick hint
    ctx.fillStyle = P.shade(s.wall, -0.08);
    for (var by = top + 12; by < BASE_Y - 10; by += 14) {
      var shift = ((by - top) / 14) % 2 ? 20 : 0;
      for (var bx = shift; bx < b.w; bx += 40) ctx.fillRect(x + bx, by, 18, 2);
    }

    drawShopMark(s, x + b.w / 2, top + 46, b.w - 28);

    // awning
    var ax = x + 20, aw = b.w - 40, ay = top + 72;
    ctx.fillStyle = '#2a2428';
    ctx.fillRect(ax + 6, ay - 10, 4, 12);
    ctx.fillRect(ax + aw - 10, ay - 10, 4, 12);
    var flick = s.kind === 'arcade' ? Math.floor(t * 6) : 0;
    for (var i = 0; i < aw; i += 20) {
      ctx.fillStyle = ((i / 20) + flick) % 2 ? '#ffffff' : s.awning;
      ctx.fillRect(ax + i, ay, 20, 24);
    }
    scallops(ax, ay + 24, aw, s.awning);
    ctx.fillStyle = P.shade(s.wall, -0.2);
    ctx.fillRect(x + 8, ay + 36, b.w - 16, 6);

    // windows
    var wy = top + 120, ww = 92, wh = 76;
    [x + 22, x + b.w - 22 - ww].forEach(function (wx, wi) {
      ctx.fillStyle = '#3a2b40';
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      ctx.fillStyle = '#cfe6f2';
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(wx + 8, wy + 6, 6, 30);
      ctx.fillRect(wx + 18, wy + 6, 3, 18);
      drawWindowDisplay(s, wx, wy, ww, wh, wi);
      ctx.fillStyle = 'rgba(16, 10, 20, 0.55)';
      ctx.fillRect(wx + Math.floor(ww / 2) - 1, wy, 3, wh);
      ctx.fillRect(wx, wy + Math.floor(wh / 2) - 1, ww, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(wx + 2, wy + 2, ww - 4, 4);
      ctx.fillStyle = s.trim;
      ctx.fillRect(wx - 6, wy + wh + 4, ww + 12, 6);
    });
    if (b.h > 250) {
      var ly = top + 206;
      [x + 34, x + b.w - 70].forEach(function (lx) {
        ctx.fillStyle = '#241820';
        ctx.fillRect(lx - 3, ly - 3, 42, 32);
        ctx.fillStyle = '#b7d4e4';
        ctx.fillRect(lx, ly, 36, 26);
        ctx.fillStyle = 'rgba(16, 10, 20, 0.45)';
        ctx.fillRect(lx + 17, ly, 2, 26);
      });
    }

    // door
    var dx = Math.round(b.doorX - camX) - 32;
    var dy = BASE_Y - 108;
    ctx.fillStyle = '#3a2b40';
    ctx.fillRect(dx - 4, dy - 4, 72, 112);
    ctx.fillStyle = hover === b ? P.shade(dark, 0.25) : dark;
    ctx.fillRect(dx, dy, 64, 108);
    ctx.fillStyle = '#9ec4d8';
    ctx.fillRect(dx + 8, dy + 6, 48, 12);
    ctx.fillStyle = '#1a1218';
    ctx.fillRect(dx + 31, dy + 6, 2, 12);
    ctx.fillStyle = P.shade(dark, -0.2);
    ctx.fillRect(dx + 8, dy + 24, 20, 28);
    ctx.fillRect(dx + 36, dy + 24, 20, 28);
    ctx.fillRect(dx + 8, dy + 58, 20, 38);
    ctx.fillRect(dx + 36, dy + 58, 20, 38);
    ctx.fillStyle = '#2a2018';
    ctx.fillRect(dx + 30, dy + 8, 2, 90);
    ctx.fillStyle = '#f0c850';
    ctx.fillRect(dx + 52, dy + 54, 6, 6);
    ctx.fillStyle = s.awning;
    ctx.fillRect(dx - 8, BASE_Y - 2, 80, 6);
    }

    if (!photoOn) {
    if (s.kind === 'hall') {
      ctx.fillStyle = dark;
      ctx.fillRect(x + b.w / 2 - 14, top - 52, 28, 38);
      ctx.fillStyle = s.trim;
      ctx.fillRect(x + b.w / 2 - 8, top - 42, 16, 12);
      ctx.fillStyle = '#f0c850';
      ctx.fillRect(x + b.w / 2 - 2, top - 64, 4, 14);
    }
    if (s.kind === 'pier') {
      ctx.fillStyle = '#7a5a3e';
      ctx.fillRect(x + 28, BASE_Y, 8, 16);
      ctx.fillRect(x + b.w - 36, BASE_Y, 8, 16);
      ctx.fillStyle = '#c4a574';
      ctx.fillRect(x + 14, BASE_Y - 6, b.w - 28, 8);
    }
    if (s.kind === 'chop') {
      ctx.fillStyle = '#3a3a44';
      ctx.fillRect(x + 16, BASE_Y - 16, 56, 16);
      ctx.fillStyle = '#8fd0ff';
      ctx.fillRect(x + 22, BASE_Y - 26, 18, 10);
      ctx.fillRect(x + 44, BASE_Y - 26, 16, 10);
      ctx.fillStyle = '#111';
      ctx.fillRect(x + 20, BASE_Y - 6, 12, 6);
      ctx.fillRect(x + 52, BASE_Y - 6, 12, 6);
    }
    if (s.kind === 'cars') {
      G.World.paintCar(ctx, 'coupe', x + 72, BASE_Y, 1, { scale: 1 });
    }
    if (s.kind === 'customs') {
      G.World.paintCar(ctx, 'sport', x + 78, BASE_Y, 1, {
        scale: 1,
        paint: '#ff2a6a',
        rims: 'chrome',
        kit: 'wide',
        spoiler: 'wing',
        hood: 'scoop',
        neon: 'cyan'
      });
    }
    if (s.kind === 'yard') {
      ctx.fillStyle = '#8a5a3a';
      ctx.fillRect(x + 18, BASE_Y - 28, 26, 22);
      ctx.fillRect(x + 48, BASE_Y - 22, 22, 18);
      ctx.fillStyle = '#5a4030';
      ctx.fillRect(x + 18, BASE_Y - 28, 26, 5);
    }
    if (s.kind === 'paper') {
      ctx.fillStyle = '#f4efe4';
      ctx.fillRect(x + 16, BASE_Y - 36, 18, 28);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(x + 19, BASE_Y - 32, 12, 2);
      ctx.fillRect(x + 19, BASE_Y - 28, 10, 2);
    }
    if (s.kind === 'casino') {
      ctx.fillStyle = '#1a0a10';
      ctx.fillRect(x + b.w / 2 - 46, top - 36, 92, 22);
      ctx.fillStyle = Math.floor(t * 4) % 2 ? '#ffcc00' : '#ff2a2a';
      ctx.fillRect(x + b.w / 2 - 42, top - 32, 84, 14);
    }
    if (s.kind === 'cityhall') {
      ctx.fillStyle = s.trim;
      ctx.beginPath();
      ctx.moveTo(x + 24, top - 6);
      ctx.lineTo(x + b.w / 2, top - 46);
      ctx.lineTo(x + b.w - 24, top - 6);
      ctx.closePath();
      ctx.fill();
    }
    if (s.kind === 'gym') {
      ctx.fillStyle = s.trim;
      ctx.fillRect(x + 18, top - 28, 8, 30);
      ctx.fillRect(x + b.w - 26, top - 28, 8, 30);
      ctx.fillRect(x + 18, top - 30, b.w - 36, 6);
    }
    if (s.kind === 'hospital') {
      ctx.fillStyle = '#ff2a2a';
      ctx.fillRect(x + b.w / 2 - 4, top - 46, 8, 30);
      ctx.fillRect(x + b.w / 2 - 14, top - 36, 28, 8);
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + b.w / 2 - 2, top - 44, 4, 26);
      ctx.fillRect(x + b.w / 2 - 12, top - 34, 24, 4);
    }
    if (s.kind === 'police') {
      ctx.fillStyle = '#1a2a48';
      ctx.fillRect(dx + 30, dy - 28, 4, 20);
      ctx.fillStyle = nightAmt > 0.2 ? '#8ec0ff' : '#3a7bd5';
      ctx.beginPath();
      ctx.arc(dx + 32, dy - 30, 8, 0, Math.PI * 2);
      ctx.fill();
      if (nightAmt > 0.25) {
        ctx.fillStyle = 'rgba(80, 150, 255, ' + (0.08 + nightAmt * 0.12).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(dx + 32, dy - 30, 26, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (s.kind === 'tavern') {
      ctx.fillStyle = '#6a3a18';
      ctx.fillRect(x + 8, BASE_Y - 30, 24, 30);
      ctx.fillStyle = '#c4a574';
      ctx.fillRect(x + 8, BASE_Y - 22, 24, 3);
      ctx.fillRect(x + 8, BASE_Y - 14, 24, 3);
      ctx.fillStyle = '#3a2418';
      ctx.fillRect(x + 16, BASE_Y - 36, 8, 8);
    }
    if (s.kind === 'market') {
      ctx.fillStyle = '#8a5a3a';
      ctx.fillRect(x + b.w - 52, BASE_Y - 24, 28, 24);
      ctx.fillStyle = '#c4a574';
      ctx.fillRect(x + b.w - 50, BASE_Y - 22, 24, 4);
      ctx.fillStyle = '#5a4030';
      ctx.fillRect(x + b.w - 78, BASE_Y - 16, 22, 16);
      ctx.fillStyle = '#b300ff';
      ctx.fillRect(x + b.w - 74, BASE_Y - 14, 14, 3);
    }
    if (s.kind === 'bank') {
      ctx.fillStyle = '#cfc6b4';
      ctx.fillRect(dx - 16, BASE_Y - 12, 96, 6);
      ctx.fillRect(dx - 24, BASE_Y - 6, 112, 8);
      ctx.fillStyle = '#8a8274';
      ctx.fillRect(dx - 16, BASE_Y - 6, 96, 2);
    }
    if (s.kind === 'fightclub') {
      ctx.fillStyle = '#140808';
      ctx.fillRect(x + 4, top + 148, 16, 28);
      ctx.fillStyle = '#ff2a2a';
      ctx.fillRect(x + 7, top + 152, 10, 8);
      ctx.fillStyle = '#ffcc00';
      ctx.fillRect(x + 7, top + 164, 10, 3);
    }
    if (s.kind === 'store') {
      ctx.fillStyle = '#f4efe4';
      ctx.fillRect(x + 4, BASE_Y - 42, 16, 30);
      ctx.fillStyle = '#00ff66';
      ctx.fillRect(x + 7, BASE_Y - 38, 10, 8);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(x + 7, BASE_Y - 26, 10, 2);
    }
    if (s.kind === 'cafe') {
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(x + 26, BASE_Y - 4, 7, 0, Math.PI * 2);
      ctx.arc(x + 58, BASE_Y - 4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(230,230,230,0.45)';
      var steam = 6 + Math.round(Math.sin(t * 4) * 4);
      ctx.fillRect(x + b.w - 36, BASE_Y - 48 - steam, 3, 10);
      ctx.fillRect(x + b.w - 28, BASE_Y - 56 - steam, 3, 14);
    }
    if (s.kind === 'guns') {
      ctx.fillStyle = '#3a3a32';
      ctx.fillRect(x + 8, BASE_Y - 18, 30, 18);
      ctx.fillStyle = s.neon || '#ffcc00';
      ctx.fillRect(x + 12, BASE_Y - 14, 22, 3);
      ctx.fillStyle = '#8a5a3a';
      ctx.fillRect(x + 18, BASE_Y - 28, 8, 10);
    }
    if (s.kind === 'customs') {
      ctx.fillStyle = '#c45a12';
      ctx.fillRect(x + b.w - 48, BASE_Y - 26, 30, 26);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(x + b.w - 44, BASE_Y - 22, 22, 3);
      ctx.fillRect(x + b.w - 44, BASE_Y - 16, 22, 3);
      ctx.fillRect(x + b.w - 44, BASE_Y - 10, 22, 3);
    }
    if (s.kind === 'gate') {
      ctx.fillStyle = s.trim;
      ctx.fillRect(x + b.w / 2 - 26, top - 54, 8, 40);
      ctx.fillRect(x + b.w / 2 + 18, top - 54, 8, 40);
      ctx.fillRect(x + b.w / 2 - 26, top - 54, 52, 8);
      ctx.fillStyle = s.neon || '#ffcc00';
      ctx.fillRect(x + b.w / 2 - 2, top - 46, 4, 18);
    }
    if (s.kind === 'club') {
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(dx - 22, BASE_Y - 42, 4, 42);
      ctx.fillRect(dx + 82, BASE_Y - 42, 4, 42);
      ctx.fillStyle = '#6a1028';
      ctx.fillRect(dx - 20, BASE_Y - 30, 18, 3);
      ctx.fillRect(dx + 66, BASE_Y - 30, 18, 3);
    }
    if (s.kind === 'yard') {
      ctx.fillStyle = '#3a4450';
      ctx.fillRect(x + b.w - 30, top - 78, 6, 64);
      ctx.fillRect(x + b.w - 92, top - 78, 68, 5);
      ctx.fillStyle = '#c9a24a';
      ctx.fillRect(x + b.w - 58, top - 73, 2, 26);
    }
    if (s.kind === 'paper') {
      ctx.fillStyle = '#c45a3a';
      ctx.fillRect(x + b.w - 40, BASE_Y - 32, 22, 18);
      ctx.fillStyle = '#f4efe4';
      ctx.fillRect(x + b.w - 36, BASE_Y - 28, 14, 10);
    }
    if (s.kind === 'cityhall') {
      ctx.fillStyle = '#3a3a44';
      ctx.fillRect(x + b.w - 48, top - 64, 3, 46);
      ctx.fillStyle = '#3a7bd5';
      ctx.fillRect(x + b.w - 45, top - 62, 16, 10);
      ctx.fillStyle = '#ff2a2a';
      ctx.fillRect(x + b.w - 45, top - 62, 16, 4);
    }
    }
    if (photoOn && (s.kind === 'cars' || s.kind === 'customs')) {
      var lotId = s.kind === 'customs' ? 'sport' : 'coupe';
      if (!drawPhotoCar(lotId, x + Math.round(b.w * 0.46), BASE_Y + 4, 1, 44)) {
        if (s.kind === 'cars') G.World.paintCar(ctx, 'coupe', x + 72, BASE_Y, 1, { scale: 1 });
        else G.World.paintCar(ctx, 'sport', x + 78, BASE_Y, 1, {
          scale: 1, paint: '#ff2a6a', rims: 'chrome', kit: 'wide', spoiler: 'wing', hood: 'scoop', neon: 'cyan'
        });
      }
    }
  }

  /* Each shop window shows a couple of its own wares. */
  function drawWindowDisplay(s, wx, wy, ww, wh, wi) {
    if (s.salon) {
      ctx.fillStyle = '#e8c040';
      ctx.fillRect(wx + ww / 2 - 20, wy + 10, 40, 56);
      ctx.fillStyle = '#e9f4fb';
      ctx.fillRect(wx + ww / 2 - 15, wy + 15, 30, 46);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(wx + ww / 2 - 10, wy + 20, 4, 18);
      return;
    }
    if (s.kind === 'cafe') {
      ctx.fillStyle = '#f4efe8';
      ctx.fillRect(wx + ww / 2 - 12, wy + 22, 24, 28);
      ctx.fillStyle = '#6a3a28';
      ctx.fillRect(wx + ww / 2 - 8, wy + 28, 16, 16);
      ctx.fillStyle = '#fff';
      ctx.fillRect(wx + ww / 2 + 10, wy + 30, 8, 6);
      return;
    }
    if (s.kind === 'hall') {
      ctx.fillStyle = '#fff8ef';
      ctx.fillRect(wx + 14, wy + 12, ww - 28, wh - 24);
      ctx.fillStyle = '#7b4a9e';
      ctx.fillRect(wx + 22, wy + 20, ww - 44, 4);
      ctx.fillRect(wx + 22, wy + 30, ww - 52, 3);
      ctx.fillRect(wx + 22, wy + 38, ww - 48, 3);
      return;
    }
    if (s.kind === 'arcade') {
      ctx.fillStyle = '#1b1626';
      ctx.fillRect(wx + 10, wy + 12, ww - 20, wh - 28);
      ctx.fillStyle = (Math.floor(t * 4) + wi) % 2 ? '#f0b93a' : '#9a5cff';
      ctx.fillRect(wx + 22, wy + 24, 10, 10);
      ctx.fillRect(wx + ww - 36, wy + 40, 10, 10);
      return;
    }
    if (s.kind === 'exchange') {
      ctx.fillStyle = '#f0c040';
      ctx.beginPath();
      ctx.arc(wx + ww / 2, wy + wh / 2, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(wx + ww / 2 - 3, wy + wh / 2 - 8, 6, 16);
      return;
    }
    if (s.kind === 'pier') {
      ctx.fillStyle = '#2f6f99';
      ctx.fillRect(wx + 8, wy + wh - 22, ww - 16, 14);
      ctx.fillStyle = '#f27a3a';
      ctx.beginPath();
      ctx.ellipse(wx + ww / 2, wy + 28, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(wx + ww / 2 + 8, wy + 24, 3, 3);
      return;
    }
    if (s.kind === 'guns') {
      ctx.fillStyle = '#1a1a22';
      ctx.fillRect(wx + 14, wy + 18, 64, 8);
      ctx.fillStyle = '#c8c8d0';
      ctx.fillRect(wx + 18, wy + 20, 50, 4);
      ctx.fillStyle = '#8a5a3a';
      ctx.fillRect(wx + 20, wy + 36, 10, 18);
      return;
    }
    if (s.kind === 'tavern') {
      ctx.fillStyle = '#6a3a18';
      ctx.fillRect(wx + 18, wy + 22, 20, 28);
      ctx.fillStyle = '#e8c040';
      ctx.fillRect(wx + 22, wy + 28, 12, 16);
      return;
    }
    if (s.kind === 'market') {
      ctx.fillStyle = '#b300ff';
      ctx.fillRect(wx + 20, wy + 20, 16, 22);
      ctx.fillStyle = '#00ff66';
      ctx.fillRect(wx + 44, wy + 28, 16, 22);
      return;
    }
    if (s.kind === 'police') {
      ctx.fillStyle = '#3a7bd5';
      ctx.fillRect(wx + ww / 2 - 10, wy + 16, 20, 28);
      ctx.fillStyle = '#fff';
      ctx.fillRect(wx + ww / 2 - 4, wy + 22, 8, 16);
      return;
    }
    if (s.kind === 'hospital') {
      ctx.fillStyle = '#fff';
      ctx.fillRect(wx + ww / 2 - 6, wy + 16, 12, 36);
      ctx.fillRect(wx + ww / 2 - 16, wy + 26, 32, 12);
      ctx.fillStyle = '#ff2a2a';
      ctx.fillRect(wx + ww / 2 - 3, wy + 18, 6, 32);
      ctx.fillRect(wx + ww / 2 - 14, wy + 28, 28, 8);
      return;
    }
    if (s.kind === 'bank') {
      ctx.fillStyle = '#e8c040';
      ctx.fillRect(wx + 16, wy + 18, ww - 32, 8);
      ctx.fillRect(wx + 22, wy + 30, 8, 24);
      ctx.fillRect(wx + ww - 30, wy + 30, 8, 24);
      return;
    }
    if (s.kind === 'fightclub') {
      ctx.fillStyle = '#ff2a2a';
      ctx.fillRect(wx + 18, wy + 20, 12, 12);
      ctx.fillRect(wx + 40, wy + 32, 12, 12);
      return;
    }
    if (s.kind === 'gym') {
      ctx.fillStyle = '#2a2420';
      ctx.fillRect(wx + 22, wy + 18, 12, 36);
      ctx.fillRect(wx + 48, wy + 18, 12, 36);
      ctx.fillStyle = '#ffcc00';
      ctx.fillRect(wx + 18, wy + 16, 46, 5);
      return;
    }
    if (s.kind === 'safehouse') {
      ctx.fillStyle = '#6a3a28';
      ctx.fillRect(wx + 14, wy + 36, 30, 16);
      ctx.fillStyle = '#f4efe4';
      ctx.fillRect(wx + 16, wy + 32, 12, 8);
      ctx.fillStyle = '#39ff88';
      ctx.fillRect(wx + ww - 34, wy + 26, 16, 12);
      return;
    }
    if (s.kind === 'chop') {
      ctx.fillStyle = '#2a2a30';
      ctx.fillRect(wx + 16, wy + 30, 52, 16);
      ctx.fillStyle = '#9fd0e8';
      ctx.fillRect(wx + 22, wy + 22, 16, 10);
      ctx.fillRect(wx + 42, wy + 22, 14, 10);
      ctx.fillStyle = '#ff8800';
      ctx.fillRect(wx + 58, wy + 14, 4, 24);
      return;
    }
    if (s.kind === 'cars') {
      ctx.fillStyle = '#8b1e2a';
      ctx.fillRect(wx + 16, wy + 36, 58, 16);
      ctx.fillRect(wx + 28, wy + 24, 26, 14);
      ctx.fillStyle = '#9fd0e8';
      ctx.fillRect(wx + 32, wy + 26, 18, 8);
      ctx.fillStyle = '#111';
      ctx.fillRect(wx + 22, wy + 48, 10, 10);
      ctx.fillRect(wx + 56, wy + 48, 10, 10);
      return;
    }
    if (s.kind === 'customs') {
      ctx.fillStyle = '#ff2a6a';
      ctx.fillRect(wx + 16, wy + 18, 10, 22);
      ctx.fillStyle = '#e8c040';
      ctx.fillRect(wx + 30, wy + 22, 10, 18);
      ctx.fillStyle = '#14b8c8';
      ctx.fillRect(wx + 44, wy + 16, 10, 24);
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(wx + 68, wy + 46, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7f7fb';
      ctx.beginPath();
      ctx.arc(wx + 68, wy + 46, 4, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (s.kind === 'yard') {
      ctx.fillStyle = '#8a5a3a';
      ctx.fillRect(wx + 18, wy + 28, 22, 22);
      ctx.fillRect(wx + 44, wy + 34, 22, 18);
      ctx.fillStyle = '#c4a574';
      ctx.fillRect(wx + 18, wy + 28, 22, 4);
      return;
    }
    if (s.kind === 'paper') {
      ctx.fillStyle = '#f4efe4';
      ctx.fillRect(wx + 22, wy + 16, 44, 48);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(wx + 28, wy + 22, 32, 3);
      ctx.fillRect(wx + 28, wy + 28, 28, 2);
      ctx.fillRect(wx + 28, wy + 33, 30, 2);
      ctx.fillRect(wx + 28, wy + 38, 22, 2);
      return;
    }
    if (s.kind === 'casino') {
      ctx.fillStyle = '#1a1020';
      ctx.fillRect(wx + 14, wy + 20, ww - 28, 34);
      ctx.fillStyle = (Math.floor(t * 3) + wi) % 2 ? '#ffcc00' : '#ff2a2a';
      ctx.fillRect(wx + 22, wy + 28, 12, 18);
      ctx.fillRect(wx + 40, wy + 28, 12, 18);
      ctx.fillRect(wx + 58, wy + 28, 12, 18);
      return;
    }
    if (s.kind === 'cityhall') {
      ctx.fillStyle = '#f4efe4';
      ctx.fillRect(wx + 16, wy + 18, 10, 40);
      ctx.fillRect(wx + ww - 26, wy + 18, 10, 40);
      ctx.fillRect(wx + 16, wy + 14, ww - 32, 8);
      ctx.fillStyle = '#3a7bd5';
      ctx.fillRect(wx + ww / 2 - 8, wy + 28, 16, 12);
      return;
    }
    if (s.kind === 'store') {
      ctx.fillStyle = '#f0c040';
      ctx.fillRect(wx + 18, wy + 22, 14, 20);
      ctx.fillStyle = '#c9433f';
      ctx.fillRect(wx + 40, wy + 28, 14, 20);
      ctx.fillStyle = '#e8eef4';
      ctx.fillRect(wx + 58, wy + 18, 16, 28);
      ctx.fillStyle = '#7ecbff';
      ctx.fillRect(wx + 61, wy + 22, 10, 8);
      return;
    }
    if (s.kind === 'pawn') {
      ctx.fillStyle = '#e8c040';
      ctx.beginPath();
      ctx.arc(wx + 24, wy + 26, 8, 0, Math.PI * 2);
      ctx.arc(wx + 44, wy + 26, 8, 0, Math.PI * 2);
      ctx.arc(wx + 64, wy + 26, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f4efe4';
      ctx.fillRect(wx + 30, wy + 44, 28, 16);
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(wx + 36, wy + 48, 16, 2);
      ctx.fillRect(wx + 40, wy + 52, 8, 2);
      return;
    }
    if (s.kind === 'gate') {
      ctx.fillStyle = s.back ? '#7ecbff' : '#e8c040';
      ctx.font = 'bold 18px "Pixelify Sans", "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.back ? 'WARD' : 'DT', wx + ww / 2, wy + wh / 2);
      return;
    }
    if (s.kind === 'club') {
      ctx.fillStyle = '#4a1028';
      ctx.fillRect(wx + 8, wy + 8, 16, wh - 16);
      ctx.fillRect(wx + ww - 24, wy + 8, 16, wh - 16);
      ctx.fillStyle = '#ff2a6a';
      ctx.fillRect(wx + ww / 2 - 3, wy + 16, 6, wh - 32);
      ctx.fillStyle = '#ffcc00';
      ctx.fillRect(wx + ww / 2 - 8, wy + wh - 18, 16, 4);
      return;
    }
    if (!s._display) {
      var pool = Cat.ITEM_LIST.filter(function (it) { return Cat.itemInShop(it, s); });
      if (!pool.length) { s._display = []; return; }
      s._display = [pool[3 % pool.length].id, pool[Math.floor(pool.length * 0.6) % pool.length].id];
    }
    if (!s._display.length) return;
    var icon = G.Avatar.itemIcon(s._display[wi]);
    var sc = Math.max(1, Math.min(3, Math.floor(Math.min((ww - 16) / icon.width, (wh - 16) / icon.height))));
    P.blit(ctx, icon, Math.round(wx + (ww - icon.width * sc) / 2), Math.round(wy + (wh - icon.height * sc) / 2), sc, false);
  }

  /* Iron post, lantern to the right. Day keeps the head dark. Night lights it in drawLampGlow. */
  function drawLamp(wx) {
    var x = Math.round(wx - camX);
    if (x < -80 || x > viewW + 80) return;
    var im = streetPhotos.lamp;
    if (photoReady(im)) {
      im = flatCutout(im);
      var lampSz = srcSize(im);
      var h = 176;
      var w = Math.round(h * (lampSz.w / lampSz.h));
      var foot = FEET_Y + 8;
      drawContactShadow(x + 6, foot - 1, Math.round(w * 0.72), 14, 0.42);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(im, x - Math.round(w * 0.34), foot - h, w, h);
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#2a242c';
    ctx.fillRect(x - 8, BASE_Y + 6, 18, 6);
    ctx.fillStyle = '#3a2b40';
    ctx.fillRect(x - 3, BASE_Y - 116, 6, 128);
    ctx.fillRect(x - 3, BASE_Y - 122, 26, 5);
    ctx.fillStyle = '#1a1218';
    ctx.fillRect(x + 14, BASE_Y - 140, 18, 20);
    ctx.fillStyle = '#5c584e';
    ctx.fillRect(x + 16, BASE_Y - 137, 14, 14);
  }

  /* Warm bulb and one cone under the lantern. Drawn after the night veil so the grade does not swallow it. */
  function drawLampGlow(wx) {
    if (nightAmt < 0.18) return;
    var x = Math.round(wx - camX);
    if (x < -160 || x > viewW + 160) return;
    var fade = Math.min(1, (nightAmt - 0.18) / 0.4);
    var flick = 0.92 + Math.sin(t * 1.7 + wx * 0.013) * 0.05;
    var a = fade * flick;
    var hx = x + 23;
    var hy = BASE_Y - 129;
    var ground = ROAD_Y - 2;
    var spread = 92;
    var reach = ground - hy;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.moveTo(hx - 5, hy + 8);
    ctx.lineTo(hx + 6, hy + 8);
    ctx.lineTo(hx + spread, ground);
    ctx.lineTo(hx - spread, ground);
    ctx.closePath();
    ctx.clip();
    var shaft = ctx.createLinearGradient(hx, hy, hx, ground);
    shaft.addColorStop(0, 'rgba(255, 236, 186, ' + (0.5 * a).toFixed(3) + ')');
    shaft.addColorStop(0.16, 'rgba(255, 196, 96, ' + (0.2 * a).toFixed(3) + ')');
    shaft.addColorStop(0.55, 'rgba(255, 168, 64, ' + (0.08 * a).toFixed(3) + ')');
    shaft.addColorStop(1, 'rgba(255, 150, 48, 0)');
    ctx.fillStyle = shaft;
    ctx.fillRect(hx - spread - 4, hy, spread * 2 + 8, reach + 6);
    var core = ctx.createLinearGradient(hx, hy + 6, hx, ground);
    core.addColorStop(0, 'rgba(255, 248, 220, ' + (0.34 * a).toFixed(3) + ')');
    core.addColorStop(0.4, 'rgba(255, 210, 120, ' + (0.1 * a).toFixed(3) + ')');
    core.addColorStop(1, 'rgba(255, 180, 80, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(hx - 3, hy + 10);
    ctx.lineTo(hx + 4, hy + 10);
    ctx.lineTo(hx + spread * 0.42, ground);
    ctx.lineTo(hx - spread * 0.36, ground);
    ctx.closePath();
    ctx.fill();
    var band;
    for (band = 0; band < 4; band++) {
      var by = hy + 18 + band * (reach / 5);
      var widen = (by - hy) / reach;
      ctx.globalAlpha = (0.05 + (band % 2) * 0.03) * a;
      ctx.fillStyle = '#ffe6b0';
      ctx.fillRect(hx - spread * widen * 0.55, by, spread * widen * 1.1, 2);
    }
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var pool = ctx.createRadialGradient(hx, ground, 8, hx, ground, spread);
    pool.addColorStop(0, 'rgba(255, 206, 120, ' + (0.26 * a).toFixed(3) + ')');
    pool.addColorStop(0.5, 'rgba(255, 170, 70, ' + (0.09 * a).toFixed(3) + ')');
    pool.addColorStop(1, 'rgba(255, 150, 40, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(hx, ground + 1, spread, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    var halo = ctx.createRadialGradient(hx, hy, 1, hx, hy, 26);
    halo.addColorStop(0, 'rgba(255, 244, 210, ' + (0.7 * a).toFixed(3) + ')');
    halo.addColorStop(0.45, 'rgba(255, 196, 90, ' + (0.22 * a).toFixed(3) + ')');
    halo.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(hx, hy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffe7a6';
    ctx.fillRect(x + 17, BASE_Y - 136, 12, 12);
    ctx.fillStyle = '#fff8e6';
    ctx.fillRect(x + 20, BASE_Y - 133, 5, 4);
    ctx.restore();
  }

  function drawStreetLamps(list) {
    if (nightAmt < 0.18) return;
    var i;
    for (i = 0; i < list.length - 1; i++) {
      var b = list[i];
      if (b.shop.prop === 'fountain' || (i % 2)) continue;
      var next = list[i + 1];
      drawLampGlow((b.x + b.w + next.x) / 2);
    }
  }

  function drawFountain(wx) {
    var x = Math.round(wx - camX);
    if (x < -80 || x > viewW + 80) return;
    var im = streetPhotos.fountain;
    if (photoReady(im)) {
      im = flatCutout(im);
      var fsz = srcSize(im);
      var fh = 96;
      var fw = Math.round(fh * (fsz.w / fsz.h));
      var foot = BASE_Y + 8;
      drawContactShadow(x, foot - 1, Math.round(fw * 0.62), 12, 0.3);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(im, x - Math.round(fw / 2), foot - fh, fw, fh);
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#6a7384';
    ctx.fillRect(x - 36, BASE_Y - 8, 72, 12);
    ctx.fillStyle = '#8a93a8';
    ctx.fillRect(x - 28, BASE_Y - 30, 56, 24);
    ctx.fillStyle = '#d7dee8';
    ctx.fillRect(x - 28, BASE_Y - 30, 56, 3);
    ctx.fillStyle = '#2a6a88';
    ctx.fillRect(x - 20, BASE_Y - 26, 40, 14);
    ctx.fillStyle = '#6ec4e0';
    ctx.fillRect(x - 18, BASE_Y - 24, 36, 8);
    ctx.fillStyle = '#9aa3b4';
    ctx.fillRect(x - 6, BASE_Y - 40, 12, 12);
    var jet = 18 + Math.round(Math.sin(t * 3) * 5);
    ctx.fillStyle = '#d7f4ff';
    ctx.fillRect(x - 2, BASE_Y - 28 - jet, 4, jet);
    ctx.fillRect(x - 14, BASE_Y - 26 - jet, 28, 3);
    ctx.globalAlpha = 0.7;
    ctx.fillRect(x - 10 + Math.round(Math.sin(t * 5) * 6), BASE_Y - 20, 3, 3);
    ctx.fillRect(x + 6 + Math.round(Math.cos(t * 4) * 5), BASE_Y - 18, 2, 2);
    ctx.globalAlpha = 1;
  }

  function drawTree(wx) {
    var x = Math.round(wx - camX);
    if (x < -120 || x > viewW + 120) return;
    var sun = sunState();
    var im = (Math.floor(wx / 160) % 2) ? streetPhotos.treeB : streetPhotos.tree;
    if (!photoReady(im)) im = photoReady(streetPhotos.tree) ? streetPhotos.tree : null;
    var shift = sun.risen ? (12 - sun.h) * 1.2 : 0;
    if (im) {
      im = flatCutout(im);
      var treeSz = srcSize(im);
      var th = 176;
      var tw = Math.round(th * (treeSz.w / treeSz.h));
      if (tw > 108) {
        th = Math.round(th * 108 / tw);
        tw = 108;
      }
      var foot = BASE_Y + 18;
      if (!drawContactShadow(x + shift * 0.4, foot - 2, Math.round(tw * 0.82), 16, 0.36 + sun.elev * 0.2)) {
        ctx.fillStyle = 'rgba(20, 14, 26, ' + (0.16 + sun.elev * 0.12) + ')';
        ctx.fillRect(x - 30 + shift, BASE_Y - 4, 60, 8);
      }
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(im, x - Math.round(tw / 2), foot - th, tw, th);
      ctx.restore();
      return;
    }
    ctx.fillStyle = 'rgba(20, 14, 26, ' + (0.16 + sun.elev * 0.12) + ')';
    ctx.fillRect(x - 30 + (sun.risen ? (12 - sun.h) * 1.3 : 0), BASE_Y - 4, 60, 8);
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(x - 6, BASE_Y - 74, 12, 78);
    ctx.fillStyle = '#7a5a3e';
    ctx.fillRect(x - 4, BASE_Y - 74, 5, 78);
    ctx.fillStyle = '#3e6e3a';
    ctx.fillRect(x - 36, BASE_Y - 116, 72, 40);
    ctx.fillStyle = '#5f9a55';
    ctx.fillRect(x - 30, BASE_Y - 134, 60, 36);
    ctx.fillRect(x - 20, BASE_Y - 152, 40, 24);
    ctx.fillStyle = '#76b46a';
    ctx.fillRect(x - 24, BASE_Y - 128, 18, 12);
    ctx.fillRect(x - 8, BASE_Y - 148, 14, 10);
    ctx.fillStyle = '#2f5a32';
    ctx.fillRect(x - 8, BASE_Y - 98, 30, 8);
  }

  function drawName(x, ty, name) {
    ctx.save();
    ctx.font = 'bold 14px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(8, 6, 12, 0.92)';
    ctx.shadowBlur = 5;
    ctx.fillStyle = '#f4efe4';
    ctx.fillText(name, x, ty);
    ctx.restore();
  }

  function ensurePark(actor) {
    if (!actor || actor.home || actor.floor || actor.district || actor.room) return;
    var body = bodyOf(actor);
    var car = equippedCar(body);
    if (!car || car.driving || car.x > 30) return;
    var spot = P.clamp(actor.x - (actor.facing || 1) * 96, 40, WORLD_W - 40);
    if (G.State.noteCar) G.State.noteCar(spot, actor.id);
  }

  function toggleSeat(actor) {
    if (!actor || locks[actor.id]) return;
    if (actor.home || actor.floor || actor.district === 'club' || actor.room) { puff(actor, 'The car stays outside'); return; }
    var body = bodyOf(actor);
    var car = equippedCar(body);
    if (!car) { puff(actor, 'No equipped car'); return; }
    if (car.driving) {
      var carX = actor.x;
      var face = actor.facing || 1;
      var left = actAs(actor.id, function () { return G.State.leaveCar(carX); });
      actor.x = P.clamp(carX + face * 100, 30, spanOf(actor) - 30);
      actor.walking = false;
      actor.targetX = null;
      actor.enterOnArrive = null;
      puff(actor, left.msg);
      return;
    }
    if (!car.x || Math.abs(actor.x - car.x) > CAR_NEAR) { puff(actor, 'Get closer to the car'); return; }
    var got = actAs(actor.id, function () { return G.State.boardCar(); });
    if (got.ok) {
      actor.x = car.x;
      actor.walking = false;
      actor.targetX = null;
      actor.enterOnArrive = null;
    }
    puff(actor, got.msg);
  }

  function pourHere(actor) {
    if (!actor || locks[actor.id]) return;
    var body = bodyOf(actor);
    var car = equippedCar(body);
    if (!car) { puff(actor, 'No equipped car'); return; }
    if (!car.driving && (!car.x || Math.abs(actor.x - car.x) > CAR_NEAR)) {
      puff(actor, 'Get closer to the car');
      return;
    }
    var r = actAs(actor.id, function () { return G.State.pourGas(car.id); });
    puff(actor, r.msg);
  }

  function pressCar(ev) {
    var r = canvas.getBoundingClientRect();
    var lx = (ev.clientX - r.left) * (VIEW_W / Math.max(1, r.width));
    var ly = (ev.clientY - r.top) * (VIEW_H / Math.max(1, r.height));
    var who = 0;
    var x = lx;
    var i;
    for (i = 0; i < carHits.length; i++) {
      var h = carHits[i];
      if (h.who !== who) continue;
      if (x < h.x || yOut(ly, h)) continue;
      if (x > h.x + h.w) continue;
      if (h.act === 'gas') pourHere(actors[who]);
      else toggleSeat(actors[who]);
      return true;
    }
    return false;
  }

  function yOut(y, h) { return y < h.y || y > h.y + h.h; }

  function chip(x, y, label, act, who) {
    ctx.font = 'bold 14px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var w = Math.ceil(ctx.measureText(label).width) + 22;
    ctx.fillStyle = '#1a1020';
    ctx.fillRect(x, y, w, 28);
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(x + 2, y + 2, w - 4, 24);
    ctx.fillStyle = '#1a1020';
    ctx.fillText(label, x + w / 2, y + 14);
    carHits.push({ x: x, y: y, w: w, h: 28, act: act, who: who });
    return w;
  }

  function drawParked(actor) {
    if (!actor || placeOf(actor) !== placeOf(viewActor)) return;
    if (actor.home || actor.floor || actor.district === 'club' || actor.room) return;
    var st = bodyOf(actor);
    var car = equippedCar(st);
    if (!car || car.driving || !car.x) return;
    var mods = (st.garage.mods && st.garage.mods[car.id]) || {};
    var parkedLook = G.World.carLook ? G.World.carLook(mods) : mods;
    var px = Math.round(car.x - camX);
    if (drawPhotoCar(car.id, px, FEET_Y, 1, 62)) return;
    var sun = sunState();
    ctx.fillStyle = 'rgba(16, 10, 20, ' + (0.2 + sun.elev * 0.16) + ')';
    ctx.fillRect(px - 72 + (sun.risen ? (12 - sun.h) * 1.5 : 0), FEET_Y - 6, 148, 8);
    G.World.paintCar(ctx, car.id, px, FEET_Y, 1, {
      scale: 2,
      paint: parkedLook.paint || '',
      engine: parkedLook.engine || 0,
      tires: parkedLook.tires || 0,
      rims: parkedLook.rims || '',
      kit: parkedLook.kit || '',
      spoiler: parkedLook.spoiler || '',
      tint: parkedLook.tint || '',
      neon: parkedLook.neon || '',
      hood: parkedLook.hood || ''
    });
  }

  function drawCarControls() {
    var actor = viewActor || player;
    var body = bodyOf(actor);
    var car = equippedCar(body);
    if (!car) return;
    var near = car.driving || (car.x && Math.abs(actor.x - car.x) <= CAR_NEAR);
    if (!near) return;
    var key = actor.id ? 'K' : 'F';
    var y = VIEW_H - 46;
    var x = 12;
    var gas = Math.round(car.fuel);
    ctx.font = 'bold 13px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    var note = gas <= 0 ? 'Tank empty' : ('Gas ' + gas + '%');
    var nw = Math.ceil(ctx.measureText(note).width) + 16;
    ctx.fillStyle = 'rgba(10,8,16,0.72)';
    ctx.fillRect(x, y - 22, nw, 18);
    ctx.fillStyle = gas <= 0 ? '#ff5a62' : '#ffcc00';
    ctx.fillText(note, x + 8, y - 13);
    x += chip(x, y, car.driving ? ('Get out  [' + key + ']') : ('Get in  [' + key + ']'), car.driving ? 'out' : 'in', actor.id);
    if (gas < 40) chip(x + 8, y, 'Refuel', 'gas', actor.id);
  }

  function streetGear(st) {
    var key = (st && st.weapons && st.weapons.equipped) || '';
    if (G.Avatar.streetGear) return G.Avatar.streetGear(st.equipped || {}, key);
    return (st && st.equipped) || {};
  }

  function mateGear(mate) {
    if (!mate) return {};
    if (G.Avatar.streetGear) return G.Avatar.streetGear(mate.equipped || {}, mate.weapon || '');
    return mate.equipped || {};
  }

  function drawPlayer(actor) {
    if (!actor) {
      var roster = [actors[0]];
      var here = placeOf(viewActor);
      var i;
      for (i = 0; i < roster.length; i++) {
        if (placeOf(roster[i]) !== here) continue;
        drawPlayer(roster[i]);
      }
      return;
    }
    var st = (G.State.peek && G.State.peek(actor.id)) || G.State.get();
    var ride = (actor.home || actor.floor || actor.district === 'club' || actor.room) ? null : rideOf(st);
    var x = Math.round(actor.x - camX);
    var name = (st.look && st.look.name) || 'Wanderer';
    var mate = G.State.escortUnit ? G.State.escortUnit(st) : null;
    if (ride) {
      var bob = actor.walking ? Math.round(Math.sin(t * 22) * 1.5) : 0;
      if (onStreet(actor) && drawPhotoCar(st.garage.equipped, x, FEET_Y + bob, actor.facing, 64)) {
        drawName(x, FEET_Y - 78, mate ? (name + ' + ' + mate.name) : name);
        return;
      }
      G.World.paintCar(ctx, st.garage.equipped, x, FEET_Y, actor.facing, {
        scale: 2,
        bob: bob,
        driverHead: (G.Avatar && st.look) ? G.Avatar.compose(st.look, streetGear(st)) : null,
        passengerHead: (mate && mate.look && G.Avatar) ? G.Avatar.compose(mate.look, mateGear(mate)) : null,
        moving: actor.walking,
        tick: t,
        paint: ride.paint || '',
        engine: ride.engine || 0,
        tires: ride.tires || 0,
        rims: ride.rims || '',
        kit: ride.kit || '',
        spoiler: ride.spoiler || '',
        tint: ride.tint || '',
        neon: ride.neon || '',
        hood: ride.hood || ''
      });
      drawName(x, FEET_Y - 96, mate ? (name + ' + ' + mate.name) : name);
      return;
    }
    var spr = G.Avatar.compose(st.look, streetGear(st));
    var phase = t * 7;
    var wave = Math.sin(phase);
    var lift = 0;
    var squash = 1;
    var stretch = 1;
    var lean = 0;
    if (actor.walking) {
      lift = wave > 0 ? wave * wave * 7 : 0;
      var plant = wave < 0 ? wave * wave : 0;
      squash = 1 + plant * 0.08;
      stretch = 1 + (wave > 0 ? wave * 0.06 : -plant * 0.05);
      lean = wave * 0.04 * actor.facing;
    } else {
      var breath = (Math.sin(t * 1.7) + 1) / 2;
      var eased = breath * breath * (3 - 2 * breath);
      stretch = 1 + eased * 0.02;
      squash = 1 - eased * 0.015;
      lift = eased * 1.5;
    }
    var sun = sunState();
    var shadowShift = sun.risen ? (12 - sun.h) * 2.2 : 0;
    var sw = 52 + (1 - sun.elev) * 18;
    if (!drawContactShadow(x + shadowShift, FEET_Y, sw, 14, 0.3 + sun.elev * 0.22)) {
      ctx.fillStyle = 'rgba(40,30,50,' + (0.12 + sun.elev * 0.16) + ')';
      ctx.fillRect(x - 22 + shadowShift, FEET_Y - 4, 44 + (1 - sun.elev) * 10, 6);
    }
    if (onStreet(actor) && !(G.Avatar.isPhoto && G.Avatar.isPhoto(spr))) {
      var ph = drawPhotoPerson(personPhoto((st.look && st.look.name) || 'wanderer'), x, FEET_Y, actor.facing, lift, lean);
      if (ph) {
        drawName(x, FEET_Y - ph - lift - 4, name);
        if (mate && mate.look) {
          var bx = x - actor.facing * ESCORT_FOLLOW;
          var mh = drawPhotoPerson(personPhoto(mate.name || 'mate'), bx, FEET_Y, actor.facing, Math.round((lift || 0) * 0.6), 0);
          if (mh) drawName(bx, FEET_Y - mh - 4, mate.name);
        }
        return;
      }
    }
    var m = G.Avatar.metrics(spr, SCALE);
    var dw = m.dw * squash;
    var dh = m.dh * stretch;
    var foot = m.foot * stretch;
    ctx.imageSmoothingEnabled = !!m.smooth;
    ctx.save();
    ctx.translate(x, FEET_Y - lift);
    ctx.rotate(lean);
    if (actor.facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(spr, -dw / 2, -foot, dw, dh);
    ctx.restore();
    drawName(x, FEET_Y - foot - lift - 4, name);
    if (mate && mate.look && G.Avatar) {
      var tail = G.Avatar.compose(mate.look, mateGear(mate));
      var tm = G.Avatar.metrics(tail, SCALE);
      var bx = x - actor.facing * ESCORT_FOLLOW;
      ctx.save();
      ctx.imageSmoothingEnabled = !!tm.smooth;
      ctx.translate(bx, FEET_Y - Math.round(lift * 0.6));
      if (actor.facing < 0) ctx.scale(-1, 1);
      ctx.drawImage(tail, -tm.dw / 2, -tm.foot, tm.dw, tm.dh);
      ctx.restore();
      drawName(bx, FEET_Y - tm.foot - 4, mate.name);
    }
  }

  function escortHost(npcId) {
    var seats = [0];
    var i;
    for (i = 0; i < seats.length; i++) {
      var body = G.State.peek ? G.State.peek(seats[i]) : G.State.get();
      var unit = G.State.escortUnit && G.State.escortUnit(body);
      if (unit && unit.id === npcId) return actors[seats[i]];
    }
    return null;
  }

  function drawPrompt() {
    var actor = viewActor || player;
    if (actor.walking) return;
    var n = nearNpc(actor);
    var b = nearDoor(actor);
    if (b && !n && doorKeepsCar(b.shop) && rideOf(bodyOf(actor))) return;
    if (!n && !b) return;
    var x = Math.round((n ? n.x : b.doorX) - camX);
    var y = BASE_Y - 130 + Math.round(Math.sin(t * 4) * 2);
    var verb = 'Enter';
    if (b && b.shop.salon) verb = 'Get a look';
    else if (b && b.shop.kind === 'cafe') verb = 'Work the stand';
    else if (b && b.shop.kind === 'hall') verb = 'See V';
    else if (b && b.shop.kind === 'arcade') verb = 'Hit the floor';
    else if (b && (b.shop.kind === 'exchange' || b.shop.kind === 'pawn')) verb = 'Fence goods';
    else if (b && b.shop.kind === 'pier') verb = 'Fish the pier';
    else if (b && b.shop.kind === 'safehouse') verb = 'Go home';
    else if (b && b.shop.kind === 'gate' && b.shop.back) verb = 'Back to the ward';
    else if (b && b.shop.kind === 'gate') verb = actorLevel(actor) < (b.shop.level || 10) ? ('Level ' + (b.shop.level || 10)) : 'Enter downtown';
    else if (b && b.shop.kind === 'club') verb = 'Step inside';
    else if (b && b.shop.id === 'helvetia') verb = 'See Laurent';
    else if (b && b.shop.kind === 'guns' && b.shop.rack === 'downtown') verb = 'See Reed';
    else if (b && b.shop.kind === 'guns') verb = 'See Mike';
    else if (b && b.shop.kind === 'store') verb = 'Buy supplies';
    else if (b && b.shop.kind === 'tavern') verb = 'Belly up';
    else if (b && b.shop.kind === 'bank') verb = 'See the vault';
    else if (b && b.shop.kind === 'hospital') verb = 'See the ward';
    else if (b && b.shop.kind === 'police') verb = 'Talk to Hale';
    else if (b && b.shop.kind === 'market') verb = 'Hit The Spot';
    else if (b && b.shop.kind === 'fightclub') verb = 'Step in the cage';
    else if (b && b.shop.kind === 'gym') verb = 'Train';
    else if (b && b.shop.kind === 'chop') verb = 'Strip a car';
    else if (b && b.shop.kind === 'cars') verb = 'See the lot';
    else if (b && b.shop.kind === 'customs') verb = 'See Nico';
    else if (b && b.shop.kind === 'yard') verb = 'Load crates';
    else if (b && b.shop.kind === 'paper') verb = 'Run the route';
    else if (b && b.shop.kind === 'casino') verb = 'Step inside';
    else if (b && b.shop.kind === 'cityhall') verb = 'See the clerk';
    var label = n ? ('Talk to ' + n.name + '  [E]') : (verb + '  [Up / E]');
    ctx.font = 'bold 14px "Pixelify Sans", "Trebuchet MS", sans-serif';
    var tw = ctx.measureText(label).width + 20;
    ctx.fillStyle = '#1a1020';
    ctx.fillRect(Math.round(x - tw / 2), y - 14, Math.round(tw), 28);
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(Math.round(x - tw / 2) + 2, y - 12, Math.round(tw) - 4, 24);
    ctx.fillStyle = '#1a1020';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y);
  }

  function drawBubble(x, y, label) {
    ctx.font = 'bold 14px "Pixelify Sans", "Trebuchet MS", sans-serif';
    var tw = ctx.measureText(label).width + 20;
    ctx.fillStyle = '#1a1020';
    ctx.fillRect(Math.round(x - tw / 2), y - 14, Math.round(tw), 28);
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(Math.round(x - tw / 2) + 2, y - 12, Math.round(tw) - 4, 24);
    ctx.fillStyle = '#1a1020';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y);
  }

  /* Q (or ]) opens the follower menu even beside a door. E does it in the open. */
  function drawEscortPrompt() {
    var actor = viewActor || player;
    if (!actor || actor.home || actor.floor || actor.district === 'club' || actor.room || locks[actor.id]) return;
    var mate = escortTalk(actor);
    if (!mate) return;
    var ride = rideOf(bodyOf(actor));
    var x = Math.round((ride ? actor.x : actor.x - (actor.facing || 1) * ESCORT_FOLLOW) - camX);
    var y = ride ? (FEET_Y - 122) : (FEET_Y - 73 * SCALE - 30);
    var blocked = !!(nearNpc(actor) || nearDoor(actor));
    var menuKey = 'Q';
    var useKey = 'E';
    var label = blocked ? (mate.name + '  [' + menuKey + ']') : ('With ' + mate.name + '  [' + useKey + ']');
    drawBubble(x, y, label);
  }

  function drawFloaters() {
    ctx.font = 'bold 18px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    var here = placeOf(viewActor);
    floaters.forEach(function (f) {
      var fp = f.place || (f.home ? 'home' : 'ward');
      if (fp !== here) return;
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = '#3a2b40';
      ctx.fillText(f.text, Math.round(f.x - camX) + 2, Math.round(f.y) + 2);
      ctx.fillStyle = '#ffd84a';
      ctx.fillText(f.text, Math.round(f.x - camX), Math.round(f.y));
    });
    ctx.globalAlpha = 1;
  }

  function fitCanvas() {
    var dpr = window.devicePixelRatio || 1;
    if (dpr < 1) dpr = 1;
    if (dpr > 3) dpr = 3;
    var rect = canvas.getBoundingClientRect();
    var cssW = rect.width > 2 ? rect.width : VIEW_W;
    var cssH = rect.height > 2 ? rect.height : VIEW_H;
    var bw = Math.max(1, Math.round(cssW * dpr));
    var bh = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(bw / VIEW_W, 0, 0, bh / VIEW_H, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  function hx(worldX) { return Math.round(worldX - camX); }

  function hotFixture(piece) {
    if (homeHover && homeHover.id === piece.id) return true;
    var near = nearFixture(viewActor);
    return !!(near && near.id === piece.id && viewActor && !viewActor.walking);
  }

  function drawBed(x) {
    var night = worldHour() >= 20 || worldHour() < 6;
    ctx.fillStyle = '#4a3028';
    ctx.fillRect(x - 62, FEET_Y - 78, 14, 78);
    ctx.fillRect(x - 64, FEET_Y - 86, 128, 12);
    ctx.fillStyle = '#6a4030';
    ctx.fillRect(x - 50, FEET_Y - 36, 112, 36);
    ctx.fillStyle = night ? '#c9a86a' : '#f4efe4';
    ctx.fillRect(x - 46, FEET_Y - 48, 28, 16);
    ctx.fillStyle = night ? '#8b1e1e' : '#6a3048';
    ctx.fillRect(x - 16, FEET_Y - 32, 74, 22);
    ctx.fillStyle = '#3a241c';
    ctx.fillRect(x - 54, FEET_Y - 8, 120, 8);
  }

  function drawWardrobe(x) {
    ctx.fillStyle = '#3a2418';
    ctx.fillRect(x - 36, FEET_Y - 148, 72, 148);
    ctx.fillStyle = '#5a3824';
    ctx.fillRect(x - 32, FEET_Y - 142, 30, 132);
    ctx.fillRect(x + 2, FEET_Y - 142, 30, 132);
    ctx.fillStyle = '#e8c040';
    ctx.fillRect(x - 6, FEET_Y - 78, 4, 10);
    ctx.fillRect(x + 2, FEET_Y - 78, 4, 10);
    ctx.fillStyle = '#2a1a10';
    ctx.fillRect(x - 36, FEET_Y - 8, 72, 8);
  }

  function drawCabinet(x) {
    ctx.fillStyle = '#d8dce8';
    ctx.fillRect(x - 28, FEET_Y - 150, 56, 44);
    ctx.fillStyle = '#ff2a2a';
    ctx.fillRect(x - 4, FEET_Y - 140, 8, 24);
    ctx.fillRect(x - 12, FEET_Y - 132, 24, 8);
    ctx.fillStyle = '#6a5038';
    ctx.fillRect(x - 36, FEET_Y - 70, 72, 70);
    ctx.fillStyle = '#f4efe4';
    ctx.fillRect(x - 22, FEET_Y - 58, 10, 22);
    ctx.fillStyle = '#3a7bd5';
    ctx.fillRect(x - 4, FEET_Y - 56, 10, 18);
    ctx.fillStyle = '#00ff66';
    ctx.fillRect(x + 12, FEET_Y - 52, 8, 16);
  }

  function drawSafe(x) {
    ctx.fillStyle = '#2a2e36';
    ctx.fillRect(x - 34, FEET_Y - 78, 68, 78);
    ctx.fillStyle = '#4a525e';
    ctx.fillRect(x - 26, FEET_Y - 68, 52, 58);
    ctx.fillStyle = '#e8c040';
    ctx.beginPath();
    ctx.arc(x, FEET_Y - 40, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1c22';
    ctx.fillRect(x - 2, FEET_Y - 46, 8, 3);
    ctx.fillStyle = '#1a1c22';
    ctx.fillRect(x - 34, FEET_Y - 8, 68, 8);
  }

  function drawCouch(x) {
    ctx.fillStyle = '#4a2848';
    ctx.fillRect(x - 64, FEET_Y - 58, 128, 50);
    ctx.fillRect(x - 64, FEET_Y - 86, 14, 78);
    ctx.fillRect(x + 50, FEET_Y - 86, 14, 78);
    ctx.fillStyle = '#6a3860';
    ctx.fillRect(x - 46, FEET_Y - 70, 40, 28);
    ctx.fillRect(x + 2, FEET_Y - 66, 40, 24);
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(x + 28, FEET_Y - 78, 16, 10);
    ctx.fillStyle = '#2a1828';
    ctx.fillRect(x - 60, FEET_Y - 8, 120, 8);
  }

  function drawComputer(x) {
    ctx.fillStyle = '#4a3428';
    ctx.fillRect(x - 58, FEET_Y - 40, 116, 40);
    ctx.fillStyle = '#3a2a22';
    ctx.fillRect(x - 58, FEET_Y - 46, 116, 8);
    ctx.fillStyle = '#141820';
    ctx.fillRect(x - 28, FEET_Y - 108, 56, 40);
    var glow = Math.floor(t * 3) % 2 ? '#39ff88' : '#7dffb0';
    ctx.fillStyle = glow;
    ctx.fillRect(x - 24, FEET_Y - 104, 48, 32);
    ctx.fillStyle = '#102818';
    ctx.fillRect(x - 20, FEET_Y - 100, 28, 3);
    ctx.fillRect(x - 20, FEET_Y - 94, 20, 3);
    ctx.fillRect(x - 20, FEET_Y - 88, 24, 3);
    ctx.fillStyle = '#2a2e36';
    ctx.fillRect(x - 8, FEET_Y - 68, 16, 22);
    ctx.fillStyle = '#1a1c22';
    ctx.fillRect(x - 36, FEET_Y - 36, 40, 6);
    ctx.fillStyle = '#5a4638';
    ctx.fillRect(x + 28, FEET_Y - 36, 18, 28);
    ctx.fillStyle = '#39ff88';
    ctx.fillRect(x + 34, FEET_Y - 30, 6, 4);
  }

  function drawHomeDoor(x) {
    ctx.fillStyle = '#1a1214';
    ctx.fillRect(x - 36, FEET_Y - 128, 72, 128);
    ctx.fillStyle = '#4a2428';
    ctx.fillRect(x - 30, FEET_Y - 122, 60, 122);
    ctx.fillStyle = '#2a1418';
    ctx.fillRect(x - 22, FEET_Y - 110, 18, 36);
    ctx.fillRect(x + 4, FEET_Y - 110, 18, 36);
    ctx.fillStyle = '#e8c040';
    ctx.fillRect(x + 16, FEET_Y - 62, 6, 6);
    ctx.fillStyle = '#8b1e1e';
    ctx.fillRect(x - 40, FEET_Y - 6, 80, 6);
  }

  function drawHomeWindow(worldX) {
    var x = hx(worldX);
    ctx.fillStyle = '#1a1214';
    ctx.fillRect(x - 46, 78, 92, 70);
    ctx.fillStyle = nightAmt > 0.35 ? '#1a2040' : '#8eb4d8';
    ctx.fillRect(x - 40, 84, 80, 58);
    ctx.fillStyle = nightAmt > 0.35 ? '#ff2a6a' : '#f4efe4';
    ctx.fillRect(x - 28, 96, 16, 22);
    ctx.fillStyle = nightAmt > 0.35 ? '#ffcc00' : '#d8e8f4';
    ctx.fillRect(x + 4, 108, 18, 14);
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(x - 48, 146, 96, 6);
  }

  function drawFixture(piece) {
    var x = hx(piece.x);
    if (x < -80 || x > VIEW_W + 80) return;
    if (piece.id === 'door') drawHomeDoor(x);
    else if (piece.id === 'bed') drawBed(x);
    else if (piece.id === 'wardrobe') drawWardrobe(x);
    else if (piece.id === 'cabinet') drawCabinet(x);
    else if (piece.id === 'stash') drawSafe(x);
    else if (piece.id === 'couch') drawCouch(x);
    else if (piece.id === 'computer') drawComputer(x);
    if (!hotFixture(piece)) return;
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(x - piece.w / 2, FEET_Y + 2, piece.w, 3);
  }

  function drawHomePrompt() {
    var actor = viewActor || player;
    if (!actor || actor.walking) return;
    var piece = nearFixture(actor);
    if (!piece) return;
    var key = actor.id ? 'Up' : 'E';
    drawBubble(hx(piece.x), BASE_Y - 168, piece.verb + '  [' + key + ']');
  }

  function drawHome() {
    nightAmt = nightCover(worldHour());
    ctx.fillStyle = '#241820';
    ctx.fillRect(0, 0, VIEW_W, BASE_Y);
    ctx.fillStyle = '#120c10';
    ctx.fillRect(0, 0, VIEW_W, 28);
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(0, 28, VIEW_W, 4);
    ctx.fillStyle = '#3a2830';
    ctx.fillRect(0, 64, viewW, 10);
    ctx.fillStyle = '#1a1216';
    ctx.fillRect(0, BASE_Y - 86, viewW, 86);
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(0, BASE_Y - 88, viewW, 3);
    drawHomeWindow(360);
    drawHomeWindow(1100);
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(hx(500), 108, 56, 40);
    ctx.fillStyle = '#3a1a18';
    ctx.fillRect(hx(504), 112, 48, 32);
    ctx.fillStyle = '#8b1e1e';
    ctx.fillRect(hx(512), 122, 32, 14);
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(hx(860), 96, 48, 36);
    ctx.fillStyle = '#1a2430';
    ctx.fillRect(hx(864), 100, 40, 28);
    ctx.fillStyle = '#7ecbff';
    ctx.fillRect(hx(872), 108, 16, 12);
    ctx.fillStyle = '#5a3a28';
    ctx.fillRect(0, BASE_Y, VIEW_W, VIEW_H - BASE_Y);
    ctx.fillStyle = '#4a2e1e';
    var off = -Math.round(camX) % 28;
    var x;
    for (x = off; x < VIEW_W; x += 28) ctx.fillRect(x, BASE_Y, 2, VIEW_H - BASE_Y);
    ctx.fillStyle = '#6a4630';
    ctx.fillRect(0, BASE_Y, VIEW_W, 6);
    var rug = hx(250);
    ctx.fillStyle = '#6a1e2a';
    ctx.fillRect(rug, FEET_Y - 6, 200, 26);
    ctx.fillStyle = '#8b1e1e';
    ctx.fillRect(rug + 8, FEET_Y - 2, 184, 14);
    ctx.font = 'bold 14px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#c9a86a';
    ctx.fillText('BEDROOM', hx(370), 46);
    ctx.fillText('FRONT ROOM', hx(1100), 46);
    var sun = sunState();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (sun.risen && nightAmt < 0.62) {
      drawShafts(hx(360), 118, 3, FEET_Y + 6, '#ffd8a8', 0.055 + (1 - nightAmt) * 0.05, 78);
      drawShafts(hx(1100), 118, 3, FEET_Y + 6, '#ffd8a8', 0.045 + (1 - nightAmt) * 0.04, 68);
    }
    drawShafts(hx(980), 40, 1, FEET_Y + 4, '#ffcc66', nightAmt > 0.35 ? 0.11 : 0.05, 52);
    ctx.restore();
    ctx.fillStyle = '#e8c040';
    ctx.fillRect(hx(980) - 14, 32, 28, 7);
    ctx.fillStyle = '#fff2c4';
    ctx.fillRect(hx(980) - 6, 34, 12, 3);
    FIXTURES.forEach(drawFixture);
    ctx.fillStyle = 'rgba(255, 196, 120, 0.07)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawPlayer();
    drawHomePrompt();
    drawFloaters();
    drawReadout();
  }

  function drawDancer(d) {
    if (!G.Avatar) return;
    var x = hx(d.x);
    if (x < -90 || x > VIEW_W + 90) return;
    var beat = t * 6.4 + (d.phase || 0);
    var pose = Math.sin(beat) > 0 ? 'dance' : 'dance2';
    var look = {
      name: d.name, sex: 'female', skin: d.skin, hairStyle: 'bob', hairColor: d.hair,
      bra: d.bra || '#2f3140', pose: pose
    };
    var spr = G.Avatar.compose(look, { bottom: d.bottom, shoes: d.heels });
    var bob = Math.round(Math.abs(Math.sin(beat)) * 10);
    var sway = Math.round(Math.sin(beat * 0.5) * 12);
    var lean = Math.sin(beat) * 0.16;
    var m = G.Avatar.metrics(spr, SCALE);
    ctx.imageSmoothingEnabled = !!m.smooth;
    ctx.save();
    ctx.translate(x + sway, FEET_Y - 28 - bob);
    ctx.rotate(lean);
    ctx.drawImage(spr, -m.dw / 2, -m.foot, m.dw, m.dh);
    ctx.restore();
    drawName(x + sway, FEET_Y - 28 - m.foot - bob - 4, d.name);
  }

  function drawClubPrompt() {
    var actor = viewActor || player;
    if (!actor || actor.walking || actor.district !== 'club') return;
    var bit = nearClub(actor);
    if (!bit) return;
    var key = actor.id ? 'Up' : 'E';
    drawBubble(hx(bit.x), BASE_Y - 168, bit.verb + '  [' + key + ']');
  }

  function drawClub() {
    nightAmt = 0.85;
    ctx.fillStyle = '#10060c';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#2a1218';
    ctx.fillRect(0, BASE_Y, VIEW_W, VIEW_H - BASE_Y);
    var off = -Math.round(camX) % 24;
    var x;
    for (x = off; x < VIEW_W; x += 24) {
      ctx.fillStyle = '#1a0c12';
      ctx.fillRect(x, BASE_Y, 2, VIEW_H - BASE_Y);
    }
    var stageL = hx(280);
    var stageW = hx(860) - stageL;
    ctx.fillStyle = '#3a1020';
    ctx.fillRect(stageL, BASE_Y - 28, stageW, 28);
    ctx.fillStyle = '#ff2a6a';
    ctx.fillRect(stageL, BASE_Y - 28, stageW, 4);
    var bulb;
    for (bulb = 0; bulb < 6; bulb++) {
      ctx.fillStyle = bulb % 2 ? '#ffcc00' : '#ff2a6a';
      ctx.fillRect(stageL + 18 + bulb * Math.max(16, (stageW - 40) / 5), BASE_Y - 36, 8, 6);
    }
    function speaker(wx) {
      var sx = hx(wx);
      ctx.fillStyle = '#141414';
      ctx.fillRect(sx, BASE_Y - 86, 26, 86);
      ctx.fillStyle = '#2a2a2a';
      ctx.beginPath();
      ctx.arc(sx + 13, BASE_Y - 62, 8, 0, Math.PI * 2);
      ctx.arc(sx + 13, BASE_Y - 34, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath();
      ctx.arc(sx + 13, BASE_Y - 62, 3, 0, Math.PI * 2);
      ctx.arc(sx + 13, BASE_Y - 34, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    speaker(250);
    speaker(820);
    var pole = hx(560);
    ctx.fillStyle = '#d7dbe6';
    ctx.fillRect(pole - 2, BASE_Y - 200, 4, 176);
    ctx.fillStyle = 'rgba(255, 80, 140, 0.28)';
    ctx.fillRect(pole - 16, BASE_Y - 190, 32, 150);
    var bar = hx(980);
    ctx.fillStyle = '#4a2030';
    ctx.fillRect(bar - 50, FEET_Y - 70, 100, 70);
    ctx.fillStyle = '#1a0c10';
    ctx.fillRect(bar - 44, FEET_Y - 64, 88, 18);
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(bar - 30, FEET_Y - 58, 8, 10);
    ctx.fillStyle = '#ff2a6a';
    ctx.fillRect(bar - 8, FEET_Y - 60, 8, 12);
    ctx.fillStyle = '#7ecbff';
    ctx.fillRect(bar + 12, FEET_Y - 56, 8, 8);
    ctx.fillStyle = '#6a2038';
    ctx.fillRect(bar - 36, FEET_Y - 86, 6, 16);
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(bar - 22, FEET_Y - 92, 6, 22);
    ctx.fillStyle = '#1e4a32';
    ctx.fillRect(bar + 22, FEET_Y - 84, 6, 14);
    ctx.fillStyle = '#1a0c10';
    ctx.fillRect(bar - 36, FEET_Y - 132, 72, 50);
    ctx.fillStyle = '#ff2a6a';
    ctx.fillRect(bar - 36, FEET_Y - 132, 72, 3);
    ctx.font = 'bold 11px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffcc00';
    ctx.fillText('DRINKS', bar, FEET_Y - 126);
    ctx.fillStyle = '#f4efe4';
    ctx.fillText('Martini', bar, FEET_Y - 112);
    ctx.fillText('Negroni', bar, FEET_Y - 100);
    ctx.fillText('Champagne', bar, FEET_Y - 88);
    var door = hx(CLUB_DOOR.x);
    ctx.fillStyle = '#0a0608';
    ctx.fillRect(door - 22, FEET_Y - 92, 44, 92);
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(door - 18, FEET_Y - 86, 36, 78);
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(door + 8, FEET_Y - 48, 4, 4);
    ctx.font = 'bold 18px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ff2a6a';
    ctx.fillText('VELVET', hx(560), 36);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawShafts(hx(430), 18, 1, BASE_Y, '#ff2a6a', 0.16, 22);
    drawShafts(hx(560), 14, 1, BASE_Y, '#ffd4e2', 0.2, 16);
    drawShafts(hx(690), 18, 1, BASE_Y, '#ff2a6a', 0.14, 22);
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = '#ff4a88';
    ctx.fillRect(0, BASE_Y - 16, viewW, VIEW_H - BASE_Y + 16);
    ctx.restore();
    var i;
    for (i = 0; i < DANCERS.length; i++) drawDancer(DANCERS[i]);
    var joyShop = Cat.shopById('velvet');
    if (joyShop) drawKeeper(joyShop, CLUB_JOY.x, -1);
    drawPlayer();
    drawClubPrompt();
    drawFloaters();
    drawReadout();
  }

  function drawPuddleBodies(list) {
    var wet = rainOn();
    var show = wet ? Math.max(wetness, 0.9) : wetness;
    if (show < 0.02 || !list) return;
    var i;
    var p;
    var x;
    var y;
    var w;
    var h;
    ctx.save();
    for (i = 0; i < list.length; i++) {
      p = list[i];
      x = hx(p.x);
      if (x < -40 || x > VIEW_W + 40) continue;
      w = p.w;
      h = p.h;
      y = p.y;
      ctx.globalAlpha = show * 0.9;
      ctx.fillStyle = '#16304a';
      ctx.fillRect(x - Math.floor(w / 2) + 1, y, w - 2, h);
      ctx.fillRect(x - Math.floor(w / 2), y + 1, w, Math.max(2, h - 2));
      ctx.globalAlpha = show * (0.45 + 0.35 * Math.sin(t * 4 + p.phase));
      ctx.fillStyle = '#d5e8ff';
      ctx.fillRect(x - Math.floor(w / 2) + 3, y + 1, Math.max(2, w - 8), 1);
      ctx.globalAlpha = show * 0.55;
      ctx.fillStyle = '#7eb0e0';
      ctx.fillRect(x - Math.floor(w / 4), y + 2, Math.max(2, Math.floor(w / 2)), 1);
    }
    ctx.restore();
  }

  function drawPuddleFx(list) {
    var wet = rainOn();
    var show = wet ? Math.max(wetness, 0.9) : wetness;
    if (!list || (show < 0.02 && !splashes.length)) return;
    var i;
    var p;
    var k;
    var ring;
    var x;
    var y;
    var grow;
    var rw;
    var rh;
    var s;
    var sx;
    ctx.save();
    for (i = 0; i < list.length; i++) {
      p = list[i];
      if (!p.rings || !p.rings.length) continue;
      x = hx(p.x);
      if (x < -40 || x > VIEW_W + 40) continue;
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
            Math.round(x + Math.cos(ang) * (rw / 2)),
            Math.round(y + Math.sin(ang) * rh),
            1,
            1
          );
        }
        if (grow < 0.7) {
          ctx.fillRect(Math.round(x - 3), Math.round(y - rh - 2 - grow * 4), 1, 1);
          ctx.fillRect(Math.round(x + 1), Math.round(y - rh - 4 - grow * 5), 1, 1);
          ctx.fillRect(Math.round(x + 4), Math.round(y - rh - 1 - grow * 3), 1, 1);
        }
      }
    }
    ctx.fillStyle = '#e7f2ff';
    for (i = 0; i < splashes.length; i++) {
      s = splashes[i];
      sx = hx(s.x);
      if (sx < -8 || sx > VIEW_W + 8) continue;
      ctx.globalAlpha = Math.max(0, s.life / s.max);
      ctx.fillRect(Math.round(sx), Math.round(s.y), 1, 1);
    }
    ctx.restore();
  }

  function drawStreet(list, span, crowd) {
    drawSky();
    drawGround();
    drawPuddleBodies(activePuddles());
    drawTree(80);
    list.forEach(function (b, i) {
      drawBuilding(b);
      if (i < list.length - 1) {
        var next = list[i + 1];
        var mid = (b.x + b.w + next.x) / 2;
        if (b.shop.prop === 'fountain') drawFountain(mid);
        else if (i % 2) drawTree(mid);
        else drawLamp(mid);
      }
    });
    drawTree(span - 80);
    drawCrowd(crowd);
    drawParked(actors[0]);
    drawPlayer();
    drawGrade();
    drawPhotoSun(sunState());
    drawRain();
    drawPuddleFx(activePuddles());
    drawStreetLamps(list);
    drawPrompt();
    drawEscortPrompt();
    drawCarControls();
    drawFloaters();
    drawReadout();
  }

  function hotFloor(piece) {
    if (floorHover && floorHover.id === piece.id) return true;
    var near = nearFloor(viewActor);
    return !!(near && near.id === piece.id && viewActor && !viewActor.walking);
  }

  function drawFloorDoor(x) {
    ctx.fillStyle = '#1a1208';
    ctx.fillRect(x - 34, FEET_Y - 132, 68, 132);
    ctx.fillStyle = '#8a6230';
    ctx.fillRect(x - 28, FEET_Y - 126, 56, 126);
    ctx.fillStyle = '#5a3018';
    ctx.fillRect(x - 24, FEET_Y - 118, 22, 110);
    ctx.fillRect(x + 2, FEET_Y - 118, 22, 110);
    ctx.fillStyle = '#e8c040';
    ctx.fillRect(x - 6, FEET_Y - 64, 4, 8);
    ctx.fillRect(x + 2, FEET_Y - 64, 4, 8);
  }

  function drawSlotBank(x) {
    ctx.fillStyle = '#3a100c';
    ctx.fillRect(x - 52, FEET_Y - 156, 104, 156);
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(x - 44, FEET_Y - 148, 88, 14);
    ctx.fillStyle = '#1a0808';
    ctx.fillRect(x - 40, FEET_Y - 128, 80, 40);
    ctx.fillStyle = '#f6efe2';
    ctx.fillRect(x - 36, FEET_Y - 124, 20, 32);
    ctx.fillRect(x - 10, FEET_Y - 124, 20, 32);
    ctx.fillRect(x + 16, FEET_Y - 124, 20, 32);
    ctx.fillStyle = '#d02323';
    ctx.beginPath();
    ctx.arc(x - 26, FEET_Y - 106, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c040';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('7', x, FEET_Y - 108);
    ctx.fillStyle = '#7a3ad0';
    ctx.beginPath();
    ctx.arc(x + 26, FEET_Y - 108, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(x + 52, FEET_Y - 96, 8, 36);
    ctx.fillStyle = '#ff2a2a';
    ctx.beginPath();
    ctx.arc(x + 56, FEET_Y - 104, 8, 0, Math.PI * 2);
    ctx.fill();
    var blink = Math.floor(t * 4) % 2;
    ctx.fillStyle = blink ? '#ff2a2a' : '#ffcc00';
    ctx.fillRect(x - 40, FEET_Y - 156, 8, 6);
    ctx.fillRect(x - 16, FEET_Y - 156, 8, 6);
    ctx.fillRect(x + 8, FEET_Y - 156, 8, 6);
    ctx.fillRect(x + 32, FEET_Y - 156, 8, 6);
  }

  function drawFeltTable(x, cloth, wide) {
    var w = wide || 150;
    ctx.fillStyle = '#4a3018';
    ctx.fillRect(x - w / 2, FEET_Y - 52, w, 52);
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(x - w / 2, FEET_Y - 52, w, 4);
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.ellipse(x, FEET_Y - 30, w / 2 - 16, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMiniCard(x, y, red) {
    ctx.fillStyle = '#f7f3ea';
    ctx.fillRect(x, y, 12, 16);
    ctx.fillStyle = red ? '#c01428' : '#1a1a1e';
    ctx.font = '12px "Segoe UI Symbol", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(red ? '♥' : '♠', x + 6, y + 8);
  }

  function drawBjTable(x) {
    drawFeltTable(x, '#0e6b3c', 160);
    drawMiniCard(x - 28, FEET_Y - 44, true);
    drawMiniCard(x - 12, FEET_Y - 46, false);
    ctx.fillStyle = '#1a1028';
    ctx.fillRect(x + 8, FEET_Y - 44, 12, 16);
    ctx.fillStyle = '#ff2a2a';
    ctx.beginPath();
    ctx.arc(x + 36, FEET_Y - 20, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(x + 48, FEET_Y - 18, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c040';
    ctx.fillRect(x + 44, FEET_Y - 20, 8, 2);
  }

  function drawPokerTable(x) {
    drawFeltTable(x, '#1a3a78', 150);
    var i;
    for (i = 0; i < 5; i++) drawMiniCard(x - 36 + i * 14, FEET_Y - 46, i % 2 === 0);
  }

  function drawWheelBooth(x) {
    ctx.fillStyle = '#3a2010';
    ctx.fillRect(x - 40, FEET_Y - 108, 80, 108);
    ctx.fillStyle = '#1a1008';
    ctx.beginPath();
    ctx.arc(x, FEET_Y - 64, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9a1820';
    ctx.beginPath();
    ctx.arc(x, FEET_Y - 64, 28, -0.5, 1.1);
    ctx.fill();
    ctx.fillStyle = '#f4efe4';
    ctx.beginPath();
    ctx.arc(x, FEET_Y - 64, 28, 1.4, 2.4);
    ctx.fill();
    ctx.fillStyle = '#e8c040';
    ctx.beginPath();
    ctx.arc(x, FEET_Y - 64, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(x - 2, FEET_Y - 100, 4, 12);
  }

  function drawPhotoBooth(x) {
    ctx.fillStyle = '#2a2018';
    ctx.fillRect(x - 46, FEET_Y - 120, 92, 120);
    ctx.fillStyle = '#141820';
    ctx.fillRect(x - 36, FEET_Y - 108, 72, 40);
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(x - 30, FEET_Y - 96, 28, 10);
    ctx.fillStyle = '#ff2a2a';
    ctx.fillRect(x + 4, FEET_Y - 98, 24, 8);
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(x - 10, FEET_Y - 64, 20, 14);
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(x, FEET_Y - 70, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9fd0e8';
    ctx.beginPath();
    ctx.arc(x, FEET_Y - 70, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCage(x) {
    ctx.fillStyle = '#3a342c';
    ctx.fillRect(x - 40, FEET_Y - 110, 80, 110);
    ctx.fillStyle = '#1a1814';
    ctx.fillRect(x - 28, FEET_Y - 96, 56, 40);
    ctx.fillStyle = '#e8c040';
    ctx.fillRect(x - 16, FEET_Y - 84, 32, 16);
    var i;
    ctx.fillStyle = '#c9a24a';
    for (i = 0; i < 5; i++) ctx.fillRect(x - 26 + i * 12, FEET_Y - 96, 3, 40);
    ctx.fillStyle = '#6a5438';
    ctx.fillRect(x - 40, FEET_Y - 8, 80, 8);
  }

  function drawFloorPiece(piece) {
    var x = hx(piece.x);
    if (x < -90 || x > VIEW_W + 90) return;
    if (piece.id === 'door') drawFloorDoor(x);
    else if (piece.id === 'slots') drawSlotBank(x);
    else if (piece.id === 'cards') drawBjTable(x);
    else if (piece.id === 'poker') drawPokerTable(x);
    else if (piece.id === 'wheel') drawWheelBooth(x);
    else if (piece.id === 'photo') drawPhotoBooth(x);
    else if (piece.id === 'cage') drawCage(x);
    if (!hotFloor(piece)) return;
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(x - piece.w / 2, FEET_Y + 2, piece.w, 3);
  }

  function drawFloorPrompt() {
    var actor = viewActor || player;
    if (!actor || actor.walking) return;
    var piece = nearFloor(actor);
    if (!piece) return;
    var key = actor.id ? 'Up' : 'E';
    drawBubble(hx(piece.x), BASE_Y - 176, piece.verb + '  [' + key + ']');
  }

  function drawFloor() {
    nightAmt = nightCover(worldHour());
    ctx.fillStyle = '#1a0c12';
    ctx.fillRect(0, 0, VIEW_W, BASE_Y);
    ctx.fillStyle = '#0c0608';
    ctx.fillRect(0, 0, VIEW_W, 26);
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(0, 26, VIEW_W, 4);
    ctx.fillStyle = '#3a1824';
    ctx.fillRect(0, 46, viewW, 8);
    var nx = -Math.round(camX) % 48;
    var i;
    ctx.fillStyle = '#ff2a2a';
    for (i = nx; i < VIEW_W; i += 96) ctx.fillRect(i + 20, 48, 8, 4);
    ctx.font = 'bold 16px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffcc00';
    ctx.fillText('SLOTS', hx(340), 58);
    ctx.fillText('BLACKJACK', hx(620), 58);
    ctx.fillText('POKER', hx(900), 58);
    ctx.fillText('WHEEL', hx(1160), 58);
    ctx.fillText('PHOTO', hx(1420), 58);
    ctx.fillText('CAGE', hx(1680), 58);
    ctx.fillStyle = '#4a1020';
    ctx.fillRect(0, BASE_Y, VIEW_W, VIEW_H - BASE_Y);
    ctx.fillStyle = '#6a1830';
    var off = -Math.round(camX) % 36;
    for (i = off; i < VIEW_W; i += 36) {
      ctx.fillRect(i, BASE_Y + 18, 10, 10);
      ctx.fillRect(i + 18, BASE_Y + 36, 10, 10);
    }
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(0, BASE_Y, VIEW_W, 4);
    drawChandeliers();
    FLOOR.forEach(drawFloorPiece);
    var house = Cat.shopById('royale');
    if (house) drawKeeper(house, 1680, -1);
    ctx.fillStyle = 'rgba(255, 180, 80, 0.05)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawPlayer();
    drawFloorPrompt();
    drawFloaters();
    drawReadout();
  }

  function drawChandeliers() {
    var spots = [280, 620, 980, 1320, 1680];
    var i;
    for (i = 0; i < spots.length; i++) {
      var x = hx(spots[i]);
      ctx.fillStyle = '#c9a24a';
      ctx.fillRect(x - 1, 30, 3, 22);
      ctx.beginPath();
      ctx.arc(x, 58, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = Math.floor(t * 3 + i) % 2 ? '#fff2c4' : '#e8c040';
      ctx.fillRect(x - 14, 62, 5, 8);
      ctx.fillRect(x - 2, 66, 5, 8);
      ctx.fillRect(x + 10, 62, 5, 8);
    }
  }

  function drawKeeper(shop, worldX, facing) {
    if (!shop || !G.Avatar) return;
    var x = hx(worldX);
    if (x < -90 || x > VIEW_W + 90) return;
    var look = keeperLook(shop);
    var spr = G.Avatar.compose(look, keeperGear(shop));
    var m = G.Avatar.metrics(spr, SCALE);
    var breath = (Math.sin(t * 1.6 + worldX) + 1) / 2;
    var lift = breath * 1.4;
    if (!drawContactShadow(x, FEET_Y, 40, 12, 0.28)) {
      ctx.fillStyle = 'rgba(20, 12, 16, 0.28)';
      ctx.fillRect(x - 16, FEET_Y - 4, 32, 6);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = !!m.smooth;
    ctx.translate(x, FEET_Y - lift);
    if (facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(spr, -m.dw / 2, -m.foot, m.dw, m.dh);
    ctx.restore();
    drawName(x, FEET_Y - m.foot - lift - 4, look.name);
  }

  function hotRoom(bit) {
    if (roomHover && bit && roomHover.id === bit.id) return true;
    var near = nearRoom(viewActor);
    return !!(near && bit && near.id === bit.id && viewActor && !viewActor.walking);
  }

  function drawRoomCounter(shop) {
    var x = hx(ROOM_KEEPER_X);
    var trim = (shop && shop.trim) || '#c9a86a';
    ctx.fillStyle = '#3a2418';
    ctx.fillRect(x - 86, FEET_Y - 52, 172, 52);
    ctx.fillStyle = trim;
    ctx.fillRect(x - 86, FEET_Y - 56, 172, 6);
    ctx.fillStyle = '#2a1c14';
    ctx.fillRect(x - 74, FEET_Y - 44, 148, 8);
  }

  function drawRoomSet(shop) {
    var kind = (shop && shop.kind) || (shop && shop.salon ? 'salon' : 'rack');
    var ax = (shop && shop.awning) || '#c9433f';
    var neon = (shop && shop.neon) || '#ffcc00';
    function shelf(wx) {
      var x = hx(wx);
      ctx.fillStyle = '#3a2a22';
      ctx.fillRect(x - 40, FEET_Y - 124, 80, 124);
      ctx.fillStyle = ax;
      ctx.fillRect(x - 34, FEET_Y - 102, 68, 8);
      ctx.fillRect(x - 34, FEET_Y - 72, 68, 8);
      ctx.fillRect(x - 34, FEET_Y - 42, 68, 8);
      ctx.fillStyle = neon;
      ctx.fillRect(x - 18, FEET_Y - 116, 18, 10);
      ctx.fillRect(x + 4, FEET_Y - 86, 16, 10);
    }
    if (kind === 'guns' || kind === 'customs' || kind === 'cars' || kind === 'chop' || kind === 'gym' || kind === 'fightclub' || kind === 'yard' || kind === 'pier') {
      var x = hx(1000);
      ctx.fillStyle = '#2a2e36';
      ctx.fillRect(x - 78, FEET_Y - 156, 156, 156);
      ctx.fillStyle = neon;
      ctx.fillRect(x - 52, FEET_Y - 124, 40, 8);
      ctx.fillRect(x - 6, FEET_Y - 136, 8, 44);
      ctx.fillStyle = ax;
      ctx.fillRect(x + 18, FEET_Y - 112, 32, 18);
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(x - 60, FEET_Y - 70, 120, 6);
    } else if (kind === 'hospital') {
      drawBed(hx(1020));
    } else if (kind === 'cafe' || kind === 'tavern' || kind === 'arcade') {
      var i;
      var sx;
      for (i = 0; i < 3; i++) {
        sx = hx(900 + i * 80);
        ctx.fillStyle = '#3a2418';
        ctx.fillRect(sx - 10, FEET_Y - 36, 20, 36);
        ctx.fillStyle = ax;
        ctx.fillRect(sx - 16, FEET_Y - 46, 32, 10);
      }
    } else if (kind === 'bank' || kind === 'cityhall' || kind === 'police') {
      var desk = hx(1040);
      ctx.fillStyle = '#4a4034';
      ctx.fillRect(desk - 70, FEET_Y - 48, 160, 48);
      ctx.fillStyle = '#e8dcc8';
      ctx.fillRect(desk - 40, FEET_Y - 70, 36, 22);
      ctx.fillRect(desk + 8, FEET_Y - 66, 28, 18);
      ctx.fillStyle = neon;
      ctx.fillRect(desk - 70, FEET_Y - 52, 160, 4);
    } else {
      shelf(940);
      shelf(1160);
    }
  }

  function drawRoomPrompt() {
    var actor = viewActor || player;
    if (!actor || actor.walking || !actor.room) return;
    var bit = nearRoom(actor);
    if (!bit) return;
    var key = actor.id ? 'Up' : 'E';
    drawBubble(hx(bit.x), BASE_Y - 168, bit.verb + '  [' + key + ']');
  }

  function drawRoom() {
    var shop = viewActor && viewActor.room;
    if (!shop) return;
    var wall = shop.wall || '#241820';
    var trim = shop.trim || '#c9a86a';
    var neon = shop.neon || '#ffcc00';
    nightAmt = 0.28;
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VIEW_W, BASE_Y);
    ctx.fillStyle = '#120c10';
    ctx.fillRect(0, 0, VIEW_W, 28);
    ctx.fillStyle = trim;
    ctx.fillRect(0, 28, VIEW_W, 4);
    ctx.fillStyle = shop.awning || '#3a2830';
    ctx.fillRect(0, 64, viewW, 10);
    ctx.fillStyle = '#1a1216';
    ctx.fillRect(0, BASE_Y - 86, viewW, 86);
    ctx.fillStyle = trim;
    ctx.fillRect(0, BASE_Y - 88, viewW, 3);
    drawHomeWindow(320);
    drawHomeWindow(1180);
    ctx.font = 'bold 16px "Pixelify Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = neon;
    ctx.fillText(shop.name || 'Shop', hx(760), 42);
    ctx.fillStyle = '#5a3a28';
    ctx.fillRect(0, BASE_Y, VIEW_W, VIEW_H - BASE_Y);
    ctx.fillStyle = '#4a2e1e';
    var off = -Math.round(camX) % 28;
    var x;
    for (x = off; x < VIEW_W; x += 28) ctx.fillRect(x, BASE_Y, 2, VIEW_H - BASE_Y);
    ctx.fillStyle = '#6a4630';
    ctx.fillRect(0, BASE_Y, VIEW_W, 6);
    var rug = hx(240);
    ctx.fillStyle = shop.awning || '#6a1e2a';
    ctx.fillRect(rug, FEET_Y - 6, 180, 22);
    drawRoomSet(shop);
    var bits = roomBits(shop);
    var i;
    for (i = 0; i < bits.length; i++) {
      if (bits[i].id !== 'door') continue;
      drawHomeDoor(hx(bits[i].x));
      if (hotRoom(bits[i])) {
        ctx.fillStyle = '#ffcc00';
        ctx.fillRect(hx(bits[i].x) - bits[i].w / 2, FEET_Y + 2, bits[i].w, 3);
      }
    }
    var face = (viewActor && viewActor.x > ROOM_KEEPER_X) ? 1 : -1;
    drawKeeper(shop, ROOM_KEEPER_X, face);
    drawRoomCounter(shop);
    if (hotRoom(roomBit(shop, 'keeper'))) {
      ctx.fillStyle = '#ffcc00';
      ctx.fillRect(hx(ROOM_KEEPER_X) - 44, FEET_Y + 2, 88, 3);
    }
    ctx.fillStyle = 'rgba(255, 196, 120, 0.06)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawPlayer();
    drawRoomPrompt();
    drawFloaters();
    drawReadout();
  }

  function drawFrame() {
    if (viewActor && viewActor.room) {
      drawRoom();
      return;
    }
    if (viewActor && viewActor.home) {
      drawHome();
      return;
    }
    if (viewActor && viewActor.floor) {
      drawFloor();
      return;
    }
    if (viewActor && viewActor.district === 'club') {
      drawClub();
      return;
    }
    if (viewActor && viewActor.district === 'downtown') {
      drawStreet(downBuildings, DOWN_W, downNpcs);
      return;
    }
    drawStreet(buildings, WORLD_W, npcs);
  }

  function render() {
    if (!ctx) return;
    carHits = [];
    fitCanvas();
    viewW = VIEW_W;
    viewActor = actors[0];
    camX = paneCam();
    stepWeather();
    drawFrame();
  }

  /* Hired companions keep the closet they are wearing. Everyone else uses that person's own preset. */
  function streetKit(body, id, name) {
    var hired = G.State.companionOf && G.State.companionOf(body, id);
    if (hired && hired.look) return hired;
    var crew = G.World.CREW && G.World.CREW[id];
    var face = crew && G.Catalog.premadeById && G.Catalog.premadeById(crew.premade);
    if (face) {
      var look = {
        name: crew.name,
        sex: face.sex,
        skin: face.skin,
        hairStyle: face.hairStyle,
        hairColor: face.hairColor,
        premade: face.id
      };
      if (crew.tweak) {
        Object.keys(crew.tweak).forEach(function (k) { look[k] = crew.tweak[k]; });
      }
      if (G.Catalog.normalizeLook) G.Catalog.normalizeLook(look);
      look.name = crew.name;
      var clothes = (crew.outfit && crew.outfit.length) ? crew.outfit : face.outfit;
      return { look: look, equipped: G.Catalog.outfitEq(clothes) };
    }
    var row = G.World.STREET_LOOKS && G.World.STREET_LOOKS[id];
    if (!row || !row.look) return null;
    var street = {};
    Object.keys(row.look).forEach(function (k) { street[k] = row.look[k]; });
    if (!street.name) street.name = name || id;
    if (G.Catalog.normalizeLook) G.Catalog.normalizeLook(street);
    street.name = row.look.name || name || id;
    return { look: street, equipped: G.Catalog.outfitEq(row.outfit) };
  }

  function drawCrowd(list) {
    var body = (G.State.peek && viewActor) ? G.State.peek(viewActor.id) : G.State.get();
    (list || []).forEach(function (n) {
      var x = Math.round(n.x - camX);
      if (x < -40 || x > VIEW_W + 40) return;
      if (n.id && escortHost(n.id)) return;
      var kit = n.look ? { look: n.look, equipped: n.equipped || {} } : streetKit(body, n.id, n.name);
      if (!kit || !G.Avatar) return;
      var sun = sunState();
      var spr = G.Avatar.compose(kit.look, kit.equipped || {});
      if (!(G.Avatar.isPhoto && G.Avatar.isPhoto(spr))) {
        var stood = personPhoto(n.id || n.name);
        if (photoReady(stood)) {
          if (!drawContactShadow(x, FEET_Y, 54, 12, 0.32 + sun.elev * 0.1)) {
            ctx.fillStyle = 'rgba(40,30,50,' + (0.16 + sun.elev * 0.12) + ')';
            ctx.fillRect(x - 18, FEET_Y - 4, 36, 6);
          }
          var ph = drawPhotoPerson(stood, x, FEET_Y, n.facing || 1, 0, 0);
          drawName(x, FEET_Y - ph - 4, n.name);
          return;
        }
      }
      if (!drawContactShadow(x, FEET_Y, 40, 12, 0.28 + sun.elev * 0.12)) {
        ctx.fillStyle = 'rgba(40,30,50,' + (0.16 + sun.elev * 0.12) + ')';
        ctx.fillRect(x - 16 + (sun.risen ? (12 - sun.h) * 1.4 : 0), FEET_Y - 4, 32 + (1 - sun.elev) * 8, 6);
      }
      var cm = G.Avatar.metrics(spr, SCALE);
      ctx.imageSmoothingEnabled = !!cm.smooth;
      ctx.save();
      ctx.translate(x, FEET_Y);
      if (n.facing < 0) ctx.scale(-1, 1);
      ctx.drawImage(spr, -cm.dw / 2, -cm.foot, cm.dw, cm.dh);
      ctx.restore();
      drawName(x, FEET_Y - cm.foot - 4, n.name);
    });
  }

  function drawRain() {
    if (!rain.length) return;
    var im = streetPhotos.rain;
    if (photoReady(im)) {
      var span = VIEW_H;
      var off = -((Math.round(t * 260) % span) + span) % span;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = nightAmt > 0.4 ? 0.32 : 0.45;
      ctx.drawImage(im, 0, off, viewW, span);
      ctx.drawImage(im, 0, off - span, viewW, span);
      ctx.restore();
      return;
    }
    ctx.fillStyle = nightAmt > 0.4 ? 'rgba(140,160,210,0.22)' : 'rgba(180,200,255,0.35)';
    rain.forEach(function (r) {
      ctx.fillRect(Math.round(r.x), Math.round(r.y), 1, r.len);
    });
  }

  function init(c, o) {
    canvas = c;
    opts = o || {};
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    ctx = canvas.getContext('2d');
    loadStreetPhotos();
    layout();
    window.addEventListener('keydown', function (e) { onKey(e, true); });
    window.addEventListener('keyup', function (e) { onKey(e, false); });
    window.addEventListener('blur', function () { clearKeys(); });
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('mousemove', onMove);
  }

  function setActive(on) {
    active = on;
    clearKeys();
    if (!on) {
      actors[0].targetX = null;
      actors[0].enterOnArrive = null;
      actors[0].walking = false;
    }
  }

  function lock(id, on) {
    if (id) return;
    locks[0] = !!on;
    if (on) {
      actors[0].walking = false;
      actors[0].targetX = null;
      actors[0].enterOnArrive = null;
    }
  }

  function bedKey(actor) {
    if (!actor) return 'ward';
    if (actor.home) return 'home';
    if (actor.floor) return 'casino';
    if (actor.district === 'club') return 'club';
    if (actor.room) return 'room:' + (actor.room.kind || 'shop');
    if (actor.district === 'downtown') return 'downtown';
    if (rideOf(bodyOf(actor))) return 'drive';
    return 'ward';
  }

  function musicPlace() {
    return bedKey(actors[0]);
  }

  function motion() {
    if (!active) return [];
    var out = [];
    function one(actor) {
      if (!actor) return;
      var indoors = sheltered(actor);
      var ride = !indoors && rideOf(bodyOf(actor));
      if (ride) {
        out.push({
          id: actor.id || 0,
          mode: 'drive',
          surface: 'street',
          speed: actor.walking ? ride.speed : 0.35,
          engine: ride.engine || 0
        });
        return;
      }
      if (!actor.walking) return;
      out.push({
        id: actor.id || 0,
        mode: 'walk',
        surface: actor.home ? 'soft' : (indoors ? 'room' : 'street'),
        speed: 1,
        engine: 0
      });
    }
    one(actors[0]);
    return out;
  }

  G.Town = {
    init: init,
    gateNeed: gateNeed,
    update: update,
    render: render,
    setActive: setActive,
    lock: lock,
    streetAt: function () {
      var actor = actors[0];
      var b = nearDoor(actor);
      var n = nearNpc(actor);
      return { door: b ? b.shop : null, npc: n || null };
    },
    enterHome: function () { enterHome(actors[0]); },
    enterGate: function () { enterGate(actors[0]); },
    enterClub: function () { enterClub(actors[0]); },
    exitHome: function () {
      var i;
      for (i = 0; i < actors.length; i++) {
        if (actors[i].room) leaveRoom(actors[i]);
        if (actors[i].floor) leaveFloor(actors[i]);
        if (actors[i].district === 'club') leaveClub(actors[i]);
        if (actors[i].district === 'downtown') leaveDowntown(actors[i]);
        leaveHome(actors[i]);
        actors[i].district = '';
      }
    },
    isHome: function () { return !!actors[0].home; },
    fixtureAt: function () {
      var f = nearFixture(actors[0]);
      return f ? f.id : '';
    },
    isActive: function () { return active; },
    musicPlace: musicPlace,
    motion: motion
  };
})(window.Glaia = window.Glaia || {});
