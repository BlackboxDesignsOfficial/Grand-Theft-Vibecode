/* Glaia - world.js
 * Gangsters Paradise (GP.html) as the adventure bible. Locations, story,
 * enemies, weapons, product, territories and the clock live here so the
 * 2D canvas can play New Carthage instead of inventing a second setting.
 */
(function (G) {
  'use strict';

  var REP_TIERS = [
    [0, 'Nobody'],
    [200, 'Corner Hustler'],
    [600, 'Known Name'],
    [1500, 'Shot Caller'],
    [3500, 'Lieutenant'],
    [7000, 'Underboss'],
    [14000, 'Kingpin'],
    [30000, 'Untouchable']
  ];

  /* One street price to buy or sell. The swing is the profit. A hit in a fight is the other use. */
  var PRODUCTS = {
    weed:     { name: 'Weed',     base: 90,   vol: 0.35, risk: 0.10,
      fx: 'Steadies you: 20% less damage for 3 rounds.',
      effect: { dr: 0.20, turns: 3 } },
    mdma:     { name: 'MDMA',     base: 220,  vol: 0.40, risk: 0.20,
      fx: 'A rush: heal 20 and dodge 12% more for 3 rounds.',
      effect: { heal: 20, dodge: 0.12, turns: 3 } },
    meth:     { name: 'Meth',     base: 300,  vol: 0.45, risk: 0.25,
      fx: 'Tweaked: +50% damage for 3 rounds, and you still have this swing. Then a crash.',
      effect: { dmg: 0.50, extraAction: true, turns: 3, crash: 15 } },
    coke:     { name: 'Coke',     base: 420,  vol: 0.50, risk: 0.30,
      fx: 'Wired: +20% crit and +15% dodge for 3 rounds.',
      effect: { crit: 0.20, dodge: 0.15, turns: 3 } },
    heroin:   { name: 'Heroin',   base: 650,  vol: 0.55, risk: 0.40,
      fx: 'Numb: heal 50 and take 30% less for 3 rounds.',
      effect: { heal: 50, dr: 0.30, turns: 3 } },
    fentanyl: { name: 'Fentanyl', base: 1100, vol: 0.65, risk: 0.60,
      fx: 'Dangerous: heal 80 and +30% damage for 3 rounds. One in four hits is an overdose.',
      effect: { heal: 80, dmg: 0.30, turns: 3, odChance: 0.25, crash: 25 } }
  };

  /* Rusty Nail. skill is how straight they shoot. odds is the whole payback, stake included.
     level is the player level that puts them on the card. */
  var POOL = {
    lefty: { name: 'Lefty', skill: 0.32, odds: 1.7, stakes: [50, 150], level: 1, xp: 6, desc: 'Loose game, plays it safe.' },
    dutch: { name: 'Dutch', skill: 0.48, odds: 2.2, stakes: [150, 400], level: 5, xp: 9, desc: 'Solid, unhurried, rarely rattled.' },
    shark: { name: 'The Shark', skill: 0.65, odds: 3.0, stakes: [400, 1000], level: 10, xp: 12, desc: 'Hustles for a living. Do not blink.' },
    cleo: { name: 'Cleo', skill: 0.8, odds: 3.8, stakes: [1000, 2500], level: 16, xp: 15, desc: 'Runs the back room. She calls the pocket and means it.' }
  };

  /* Weighted reels. Cherries: one pays 1, two pay 2, three pay 5.
     Orange is the 10x fruit. Lemon and grape stay at 5. A blank line is the only total loss. */
  var SLOTS = [
    { face: 'CH', name: 'cherry', w: 5, three: 5, pair: 2, one: 1 },
    { face: 'LM', name: 'lemon',  w: 5, three: 5,  pair: 0 },
    { face: 'OR', name: 'orange', w: 4, three: 10, pair: 0 },
    { face: 'GR', name: 'grape',  w: 4, three: 5,  pair: 0 },
    { face: 'BL', name: 'bell',   w: 3, three: 15, pair: 0 },
    { face: 'CP', name: 'cup',    w: 2, three: 25, pair: 0 },
    { face: '7',  name: 'seven',  w: 1, three: 50, pair: 0 },
    { face: 'GM', name: 'gem',    w: 1, three: 100, pair: 0 }
  ];

  /* European wheel, clockwise from zero. Red map is the colored pockets. Zero is green. */
  var WHEEL_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  var WHEEL_RED = { 1: 1, 3: 1, 5: 1, 7: 1, 9: 1, 12: 1, 14: 1, 16: 1, 18: 1, 19: 1, 21: 1, 23: 1, 25: 1, 27: 1, 30: 1, 32: 1, 34: 1, 36: 1 };

  /* Boxes at Iron Mike's. Black-market guns use the same belts. rounds is the cost of one swing. */
  var AMMO = {
    lr22:   { name: '.22 LR',      price: 20,  pack: 30 },
    mag38:  { name: '.38 Special', price: 28,  pack: 24 },
    mm9:    { name: '9mm',         price: 40,  pack: 24 },
    acp45:  { name: '.45 ACP',     price: 55,  pack: 20 },
    mag357: { name: '.357 Mag',    price: 70,  pack: 18 },
    ae50:   { name: '.50 AE',      price: 110, pack: 12 },
    ga12:   { name: '12 Gauge',    price: 48,  pack: 16 },
    win30:  { name: '.30-30',      price: 60,  pack: 16 },
    win308: { name: '.308',        price: 75,  pack: 16 },
    mm762:  { name: '7.62',        price: 80,  pack: 30 },
    nato:   { name: '5.56',        price: 75,  pack: 30 }
  };

  var WEAPONS = {
    fists:    { name: 'Fists',          type: 'melee',   min: 5,  max: 10,  price: 0,    crit: 0.10, src: null,    hand: null },
    knuckles: { name: 'Brass Knuckles', type: 'melee',   min: 10, max: 18,  price: 150,  crit: 0.12, src: 'store', hand: 'knuckles_ink' },
    knife:    { name: 'Switchblade',    type: 'melee',   min: 18, max: 30,  price: 300,  crit: 0.15, src: 'store', hand: 'switchblade_ink' },
    machete:  { name: 'Machete',        type: 'melee',   min: 25, max: 40,  price: 650,  crit: 0.15, src: 'store', hand: 'machete_ink' },
    p22:      { name: '.22 Pistol',     type: 'pistol',  min: 12, max: 20,  price: 220,  crit: 0.10, src: 'store', hand: 'pistol_ink',  ammo: 'lr22',   rounds: 1 },
    snub:     { name: '.38 Snub',       type: 'pistol',  min: 14, max: 24,  price: 260,  crit: 0.13, src: 'store', hand: 'pistol_ink',  ammo: 'mag38',  rounds: 1 },
    glock:    { name: '9mm Glock',      type: 'pistol',  min: 18, max: 30,  price: 400,  crit: 0.10, src: 'store', hand: 'pistol_ink',  ammo: 'mm9',    rounds: 1 },
    beretta:  { name: 'Beretta 92',     type: 'pistol',  min: 17, max: 28,  price: 520,  crit: 0.11, src: 'store', hand: 'pistol_ink',  ammo: 'mm9',    rounds: 1 },
    colt45:   { name: '.45 1911',       type: 'pistol',  min: 25, max: 40,  price: 700,  crit: 0.12, src: 'store', hand: 'pistol_ink', ammo: 'acp45',  rounds: 1 },
    magnum:   { name: '.357 Magnum',    type: 'pistol',  min: 30, max: 48,  price: 980,  crit: 0.16, src: 'store', hand: 'pistol_ink', ammo: 'mag357', rounds: 1 },
    deagle:   { name: 'Desert Eagle',   type: 'pistol',  min: 35, max: 55,  price: 1500, crit: 0.15, src: 'store', hand: 'pistol_ink', ammo: 'ae50',   rounds: 1 },
    sawedoff: { name: 'Sawed-off',      type: 'shotgun', min: 30, max: 50,  price: 800,  crit: 0.10, src: 'store', hand: 'pistol_ink', ammo: 'ga12',   rounds: 1 },
    double:   { name: 'Double Barrel',  type: 'shotgun', min: 38, max: 60,  price: 1100, crit: 0.08, src: 'store', hand: 'pistol_ink', ammo: 'ga12',   rounds: 2 },
    pump:     { name: 'Pump Shotgun',   type: 'shotgun', min: 40, max: 65,  price: 1400, crit: 0.12, src: 'store', hand: 'pistol_ink', ammo: 'ga12',   rounds: 1 },
    hunting:  { name: 'Hunting Rifle',  type: 'rifle',   min: 35, max: 55,  price: 1800, crit: 0.12, src: 'store', hand: 'rifle_ink',   ammo: 'win308', rounds: 1 },
    lever:    { name: 'Lever Rifle',    type: 'rifle',   min: 32, max: 50,  price: 1500, crit: 0.16, src: 'store', hand: 'rifle_ink',   ammo: 'win30',  rounds: 1 },
    uzi:      { name: 'Uzi',            type: 'smg',     min: 14, max: 24,  price: 2200, crit: 0.08, src: 'store', hand: 'smg_ink',     ammo: 'mm9',    rounds: 3 },
    mac10:    { name: 'MAC-10',         type: 'smg',     min: 12, max: 20,  price: 1900, crit: 0.07, src: 'store', hand: 'smg_ink',     ammo: 'acp45',  rounds: 4 },
    mp5:      { name: 'MP5',            type: 'smg',     min: 18, max: 30,  price: 3400, crit: 0.10, src: 'store', hand: 'smg_ink',    ammo: 'mm9',    rounds: 2 },
    katana:   { name: 'Katana',          type: 'melee',   min: 35, max: 55,  price: 1800, crit: 0.18, src: 'black', hand: 'katana_ink' },
    silenced: { name: 'Silenced Pistol', type: 'pistol',  min: 20, max: 35,  price: 1200, crit: 0.10, src: 'black', hand: 'pistol_ink', ammo: 'mm9',    rounds: 1 },
    ak47:     { name: 'AK-47',           type: 'rifle',   min: 45, max: 70,  price: 3500, crit: 0.10, src: 'black', hand: 'rifle_ink',   ammo: 'mm762',  rounds: 1 },
    m4:       { name: 'M4 Carbine',      type: 'rifle',   min: 50, max: 80,  price: 4500, crit: 0.12, src: 'black', hand: 'rifle_ink',  ammo: 'nato',   rounds: 1 },
    sniper:   { name: 'Sniper Rifle',    type: 'rifle',   min: 70, max: 120, price: 8000, crit: 0.40, src: 'black', hand: 'rifle_ink',  ammo: 'win308', rounds: 1 },
    usp:        { name: 'USP .45',     type: 'pistol',  min: 36, max: 58,  price: 2400, crit: 0.14, src: 'downtown', hand: 'pistol_ink', ammo: 'acp45',  rounds: 1 },
    python:     { name: 'Python',      type: 'pistol',  min: 40, max: 62,  price: 3000, crit: 0.22, src: 'downtown', hand: 'pistol_ink', ammo: 'mag357', rounds: 1 },
    golddeagle: { name: '.50 Custom',  type: 'pistol',  min: 42, max: 68,  price: 3200, crit: 0.16, src: 'downtown', hand: 'pistol_ink', ammo: 'ae50',   rounds: 1 },
    benelli:    { name: 'M4 Benelli',  type: 'shotgun', min: 46, max: 74,  price: 2800, crit: 0.11, src: 'downtown', hand: 'pistol_ink', ammo: 'ga12',   rounds: 1 },
    spas:       { name: 'SPAS-12',     type: 'shotgun', min: 50, max: 82,  price: 3600, crit: 0.12, src: 'downtown', hand: 'pistol_ink', ammo: 'ga12',   rounds: 1 },
    fal:        { name: 'FAL',         type: 'rifle',   min: 54, max: 84,  price: 5800, crit: 0.12, src: 'downtown', hand: 'rifle_ink',  ammo: 'win308', rounds: 1 },
    mk14:       { name: 'Mk 14',       type: 'rifle',   min: 52, max: 84,  price: 6400, crit: 0.26, src: 'downtown', hand: 'rifle_ink',  ammo: 'win308', rounds: 1 },
    scar:       { name: 'SCAR-H',      type: 'rifle',   min: 58, max: 92,  price: 7000, crit: 0.14, src: 'downtown', hand: 'rifle_ink',  ammo: 'win308', rounds: 1 },
    p90:        { name: 'P90',         type: 'smg',     min: 20, max: 34,  price: 5200, crit: 0.10, src: 'downtown', hand: 'smg_ink',    ammo: 'nato',   rounds: 3 },
    vector:     { name: 'Vector',      type: 'smg',     min: 28, max: 44,  price: 6400, crit: 0.10, src: 'downtown', hand: 'smg_ink',    ammo: 'acp45',  rounds: 4 }
  };

  /* Iron Mike's side rack. Two of these fit one gun. fits limits the piece. */
  var GUN_MOD_CAP = 2;
  var GUN_MODS = {
    reddot: { name: 'Red Dot',      price: 280, crit: 0.08, desc: 'Crits land 8% more often.' },
    match:  { name: 'Match Barrel', price: 460, dmg: 0.12,  desc: 'Hits hit 12% harder.' },
    hollow: { name: 'Hollow Points', price: 190, flat: 6, extraRound: 1, desc: '+6 damage. The swing drinks one extra round.' },
    mag:    { name: 'Extended Mag', price: 320, save: 1, chamber: true, desc: 'A burst spends one fewer round. A one-round gun fires its first shot of a fight free.' },
    laser:  { name: 'Laser',        price: 240, dodge: 0.06, desc: 'While this gun is ready, you dodge 6% more.' },
    can:    { name: 'Suppressor',   price: 680, heat: 0.5, desc: 'A gunfight you actually shoot in lays half the heat on you.' },
    choke:  { name: 'Full Choke',   price: 260, dmg: 0.18, fits: ['shotgun'], desc: 'Shotguns only. The pattern hits 18% harder.' },
    scope:  { name: 'Rifle Scope',  price: 540, crit: 0.12, fits: ['rifle'], desc: 'Rifles only. Crits land 12% more often.' }
  };

  /* Vests at Iron Mike's. One piece worn. The bar is the points left on it. */
  var ARMOR = {
    light:  { name: 'Light Armor',  points: 100, price: 450,  desc: 'A soft vest. The armor bar fills to 100. Hits land on the vest before they land on you.' },
    medium: { name: 'Medium Armor', points: 125, price: 1100, desc: 'Plates. The armor bar fills to 125. Hits land on the vest before they land on you.' },
    heavy:  { name: 'Heavy Armor',  points: 150, price: 2200, desc: 'A full rig. The armor bar fills to 150. Hits land on the vest before they land on you.' }
  };

  /* Throwables. Frags and molotovs at Iron Mike's. C4 stays in the black market. */
  var THROWABLES = {
    frag:    { name: 'Frag Grenade', price: 400,  dmg: [55, 95],   splash: [35, 60], desc: 'Blows up your target and shreds anyone near them.' },
    molotov: { name: 'Molotov',      price: 300,  dmg: [35, 60],   splash: [25, 45], burn: 3, desc: 'Fire on the whole group. The target burns harder.' },
    c4:      { name: 'C4 Charge',    price: 1200, dmg: [120, 190], splash: [15, 30], desc: 'A shaped charge. Devastating to one target.' }
  };

  /* Bought with ability points at the Iron Gym. Two per category. */
  var ABILITIES = {
    secondwind:   { name: 'Second Wind',     cat: 'Combat',    cost: 1, desc: 'Once a fight, at 30 HP or less, you surge back for 30.' },
    riposte:      { name: 'Riposte',         cat: 'Combat',    cost: 1, desc: 'A guard returns half the damage it stops.' },
    executioner:  { name: 'Executioner',     cat: 'Combat',    cost: 2, desc: 'A strike finishes anyone under 15% HP.' },
    deathstrike:  { name: 'Death Strike',    cat: 'Combat',    cost: 2, desc: 'Critical hits hit half again as hard.' },
    shadowstep:   { name: 'Shadow Step',     cat: 'Stealth',   cost: 1, desc: 'For the first two rounds you are much harder to hit.' },
    escapeartist: { name: 'Escape Artist',   cat: 'Survival',  cost: 1, desc: 'Running from a fight is much more likely to work.' },
    toughasnails: { name: 'Tough as Nails',  cat: 'Survival',  cost: 1, desc: 'You take less from every hit.' },
    streetdoc:    { name: 'Street Doctor',   cat: 'Survival',  cost: 1, desc: 'Bandages, drinks, and adrenaline heal more.' },
    undying:      { name: 'Undying',         cat: 'Survival',  cost: 2, desc: 'Once a day, a killing blow leaves you at 1 HP.' },
    hustler:      { name: 'Street Hustler',  cat: 'Street',    cost: 1, desc: 'Corner work pays half again as much.' },
    territorylord:{ name: 'Territory Lord',  cat: 'Street',    cost: 2, desc: 'Blocks you hold pay an extra quarter at dawn.' },
    kingpin:      { name: 'Kingpin',         cat: 'Street',    cost: 2, desc: 'Hustles, scores, and block income all pay more.' },
    silvertongue: { name: 'Silver Tongue',   cat: 'Influence', cost: 1, desc: 'Bribes cost a quarter less.' }
  };

  var COMBAT_PERKS = {
    heavyhitter: { name: 'Heavy Hitter', cost: 1, desc: 'Melee hits harder.' },
    deadeye:     { name: 'Dead Eye',     cost: 1, desc: 'Firearms crit more often.' },
    quickhands:  { name: 'Quick Hands',  cost: 1, desc: 'The first item or dose each fight does not cost the swing.' },
    thickskin:   { name: 'Thick Skin',   cost: 1, desc: 'You soak more of every hit.' },
    hardtokill:  { name: 'Hard to Kill', cost: 2, desc: '+25 max HP, for good.' },
    ironveins:   { name: 'Iron Veins',   cost: 2, desc: 'A dose lasts one round longer, and the crash hits half as hard.' }
  };

  /* One free pick at level 5, 10, 15, and 20. */
  var PERKS = {
    5: [
      { key: 'streetrunner', name: 'Street Runner', desc: 'Scouting the block gives more XP.' },
      { key: 'ironstomach',  name: 'Iron Stomach',  desc: 'Consumables heal a quarter more.' },
      { key: 'supplier',     name: 'Scavenger',     desc: 'Fights drop a quarter more cash.' },
      { key: 'quicklearner', name: 'Quick Learner', desc: 'All XP gains are a tenth higher.' },
      { key: 'luckystreak',  name: 'Lucky Streak',  desc: 'The Royale pays an extra tenth on a win.' }
    ],
    10: [
      { key: 'haggler',    name: 'Haggler',    desc: 'Guns, mods, armor, throwables, and meds cost a tenth less.' },
      { key: 'stockpiler', name: 'Stockpiler', desc: 'The lab cooks eight units instead of five, and the stash holds half again as much.' }
    ],
    15: [
      { key: 'entrepreneur', name: 'Entrepreneur', desc: 'Fronts pay an extra 15% at dawn.' },
      { key: 'mademan',      name: 'Made Man',     desc: 'Street ambushes come half as often.' },
      { key: 'cardcounter',  name: 'Card Counter', desc: 'A push at blackjack pays as a win.' }
    ],
    20: [
      { key: 'warlord',       name: 'Warlord',        desc: 'Held blocks pay an extra quarter.' },
      { key: 'don',           name: 'The Don',        desc: 'Fronts pay an extra 15%.' },
      { key: 'legend',        name: 'Living Legend',  desc: 'XP and street cred both climb faster.' },
      { key: 'ghostprotocol', name: 'Ghost Protocol', desc: 'Dawn cools more heat, and cops pick fewer fights.' }
    ]
  };

  var CONSUMABLES = {
    bandages:    { name: 'Bandages',     price: 40,  heal: 35, desc: 'Wrap it. Walk it off.' },
    adrenaline:  { name: 'Adrenaline',   price: 120, heal: 20, extra: true, desc: 'A jolt. You strike twice next fight turn.' },
    energy:      { name: 'Energy Drink', price: 25,  heal: 12, desc: 'Sugar and spite.' },
    martini:     { name: 'Velvet Martini', price: 40, heal: 10, bar: true, desc: 'Cold gin, one olive. The house pour.' },
    negroni:     { name: 'Negroni',        price: 48, heal: 12, bar: true, desc: 'Bitter, red, and not in a hurry.' },
    oldfash:     { name: 'Old Fashioned',  price: 55, heal: 14, bar: true, desc: 'Bourbon, sugar, a peel.' },
    champagne:   { name: 'Champagne',      price: 90, heal: 16, bar: true, desc: 'A coupe. The stage drinks first.' },
    soda:        { name: 'Club Soda',      price: 12, heal: 6,  bar: true, desc: 'Bubbles. No bill you cannot pay.' },
    gascan:      { name: 'Gas Can', price: 80, fuel: 45, cars: true, desc: 'Five gallons for a Lot 9 tank.' }
  };

  var ENEMIES = {
    junkie:     { name: 'Tweaker Junkie',   hp: 50,  dmg: [7, 13],  xp: 11,  loot: [10, 40],    heat: 0.1, level: 1 },
    mugger:     { name: 'Street Mugger',    hp: 66,  dmg: [10, 17], xp: 12,  loot: [30, 80],    heat: 0.2, level: 1 },
    gangbanger: { name: 'Gangbanger',       hp: 84,  dmg: [12, 21], xp: 22,  loot: [40, 120],   heat: 0.3, level: 2 },
    dealer:     { name: 'Rival Dealer',     hp: 88,  dmg: [13, 22], xp: 22,  loot: [80, 200],   heat: 0.3, level: 3 },
    thug:       { name: 'Turf Thug',        hp: 96,  dmg: [14, 24], xp: 26,  loot: [60, 160],   heat: 0.3, level: 3 },
    enforcer:   { name: 'Santos Enforcer',  hp: 148, dmg: [22, 38], xp: 36,  loot: [150, 350],  heat: 0.4, level: 5 },
    beatcop:    { name: 'Beat Cop',         hp: 100, dmg: [14, 24], xp: 26,  loot: [50, 100],   heat: 0.5, level: 1, cop: true },
    sergeant:   { name: 'Police Sergeant',  hp: 156, dmg: [24, 42], xp: 40,  loot: [100, 200],  heat: 0.7, level: 4, cop: true },
    rival_lt:   { name: 'Rival Lieutenant', hp: 210, dmg: [26, 44], xp: 70,  loot: [300, 700],  heat: 0.6, level: 8 },
    kings_lt:   { name: 'Tony "Two-Times"', hp: 74,  dmg: [11, 18], xp: 60,  loot: [200, 400],  heat: 0.4, level: 2, boss: true },
    collector:  { name: 'Fat Vinny',        hp: 240, dmg: [22, 36], xp: 100, loot: [400, 800],  heat: 0.5, level: 4, boss: true },
    hitman:     { name: 'Cartel Hitman',    hp: 220, dmg: [34, 56], xp: 90,  loot: [400, 900],  heat: 0.5, level: 10 },
    rival_boss: { name: 'Rival Boss',       hp: 340, dmg: [32, 54], xp: 150, loot: [800, 2000], heat: 0.9, level: 12 },
    detective:  { name: 'Detective',        hp: 180, dmg: [30, 50], xp: 60,  loot: [150, 300],  heat: 0.9, level: 6, cop: true },
    swat:       { name: 'SWAT',             hp: 250, dmg: [40, 66], xp: 90,  loot: [200, 400],  heat: 1.2, level: 10, cop: true },
    reyes:      { name: 'Captain Reyes',    hp: 330, dmg: [26, 42], xp: 160, loot: [700, 1300], heat: 0.6, level: 5, boss: true },
    bishop:     { name: 'Bishop',           hp: 420, dmg: [30, 48], xp: 220, loot: [1000, 1900], heat: 0.7, level: 8, boss: true },
    mateo:      { name: 'Mateo Santos',     hp: 540, dmg: [34, 54], xp: 300, loot: [1500, 2700], heat: 0.8, level: 11, boss: true },
    mrgray:     { name: 'Mr. Gray',         hp: 600, dmg: [32, 52], xp: 360, loot: [1800, 3200], heat: 0.8, level: 14, boss: true },
    viktor:     { name: 'Viktor',           hp: 740, dmg: [38, 60], xp: 440, loot: [2500, 4400], heat: 1.0, level: 17, boss: true },
    doyle:      { name: 'Doyle',            hp: 820, dmg: [40, 64], xp: 520, loot: [3000, 5200], heat: 1.2, level: 20, boss: true, cop: true },
    widow:      { name: 'La Viuda',         hp: 960, dmg: [44, 70], xp: 680, loot: [4000, 7200], heat: 1.3, level: 24, boss: true },
    salvatore:  { name: 'Don Salvatore',    hp: 1260, dmg: [48, 76], xp: 1000, loot: [9000, 16000], heat: 1.5, level: 28, boss: true },
    spike:      { name: 'Spike',            hp: 102,  dmg: [13, 22], xp: 40,   loot: [80, 180],     heat: 0.3, level: 2,  boss: true },
    wrench:     { name: 'Wrench',           hp: 190,  dmg: [20, 34], xp: 70,   loot: [200, 450],    heat: 0.4, level: 4,  boss: true },
    pell:       { name: 'Mr. Pell',         hp: 210,  dmg: [22, 36], xp: 90,   loot: [350, 700],    heat: 0.4, level: 6,  boss: true, gun: 'pistol' },
    crowe:      { name: 'Crowe',            hp: 260,  dmg: [24, 40], xp: 120,  loot: [500, 900],    heat: 0.5, level: 9,  boss: true, gun: 'pistol' },
    silvio:     { name: 'Silvio',           hp: 300,  dmg: [28, 46], xp: 160,  loot: [700, 1200],   heat: 0.5, level: 13, boss: true, gun: 'smg' },
    ledger:     { name: 'The Ledger',       hp: 340,  dmg: [26, 44], xp: 180,  loot: [900, 1600],   heat: 0.6, level: 16, boss: true, gun: 'pistol' },
    aldo:       { name: 'Aldo',             hp: 1100, dmg: [46, 72], xp: 800,  loot: [6000, 11000], heat: 1.2, level: 30, boss: true, gun: 'pistol' },
    chair:      { name: 'The Chair',        hp: 1280, dmg: [50, 78], xp: 900,  loot: [8000, 14000], heat: 1.3, level: 33, boss: true, gun: 'shotgun' },
    ruiz:       { name: 'Cousin Ruiz',      hp: 1460, dmg: [52, 82], xp: 1100, loot: [10000, 18000], heat: 1.4, level: 36, boss: true, gun: 'rifle' },
    bell:       { name: 'Bell',             hp: 240,  dmg: [23, 38], xp: 110,  loot: [400, 800],    heat: 0.45, level: 7,  boss: true, gun: 'pistol' },
    harlan:     { name: 'Harlan',           hp: 300,  dmg: [26, 42], xp: 140,  loot: [550, 1000],   heat: 0.55, level: 10, boss: true, gun: 'pistol' },
    ivo:        { name: 'Ivo',              hp: 340,  dmg: [28, 44], xp: 160,  loot: [650, 1100],   heat: 0.55, level: 10, boss: true, gun: 'pistol' },
    nia:        { name: 'Nia Voss',         hp: 380,  dmg: [30, 48], xp: 180,  loot: [750, 1300],   heat: 0.6,  level: 10, boss: true, gun: 'smg' },
    pim:        { name: 'Pim',              hp: 780,  dmg: [39, 62], xp: 480,  loot: [2700, 4700],  heat: 1.05, level: 18, boss: true, gun: 'smg' }
  };

  var STORY = [
    {
      id: 's1', name: 'First Blood', levelReq: 1, boss: 'kings_lt',
      intro: 'V don\'t get up. "The Kings are skimming a corner that pays us. Tony Two-Times and two mutts who think a chain is a five-year plan and a dog is a pension. Delete them."',
      squad: [
        { key: 'mugger', hp: 40, dmg: [8, 13] },
        { key: 'gangbanger', hp: 48, dmg: [9, 15] },
        'kings_lt'
      ],
      reward: { cash: 600, cred: 30 },
      outro: 'Tony won\'t be counting anybody\'s money again. V almost smiles, which on him is a fireworks show. "Maybe you ain\'t useless. Stay reachable, and don\'t get cute."',
      scene: [
        { who: 'V', text: 'The Kings are skimming a corner that feeds us. Tony Two-Times and two mutts who think a chain is a five-year plan.' },
        { who: 'you', text: 'You want them scared, or you want them deleted?' },
        { who: 'V', text: 'Gone. This city forgets a warning by morning and then asks you to prompt it again. Scarface said it, say hello to my little friend, but he had a bigger gun and worse neighbors.' },
        { who: 'Roxy', text: 'Tony swings wide, like a comment section with fists and no follow-up. Step inside it.', ifHired: 'roxy' },
        { who: 'you', text: 'Then I won\'t miss. Try not to clap from the doorway like a theatre critic.' }
      ]
    },
    {
      id: 's1a', name: 'Seventh Street', levelReq: 2, boss: 'spike',
      intro: 'Roxy is bleeding behind the diner and still mouthing off. Spike and the Kings want her quiet before she can name them out loud in a room with witnesses.',
      squad: [
        { key: 'mugger', hp: 48, dmg: [9, 15] },
        { key: 'gangbanger', hp: 58, dmg: [11, 18] },
        'spike'
      ],
      reward: { cash: 800, cred: 25 },
      outro: 'Spike don\'t get up. Roxy spits blood, mumbles something that might be thanks, and Seventh stays loud.',
      scene: [
        { who: 'Roxy', text: 'Spike put a blade on my ribs so I would stop saying the Kings\' name out loud.' },
        { who: 'you', text: 'You are still saying it.' },
        { who: 'Roxy', text: 'That is the point, genius. V sent you, or you came because the block is ugly. Either way, he is behind the diner with his little smile.' },
        { who: 'V', text: 'Bring her back breathing. I can use a mouth that don\'t scare and I can\'t use a headstone.' },
        { who: 'you', text: 'Stay on your feet, Roxy. I will take Spike.' }
      ]
    },
    {
      id: 's2', name: 'The Collector', levelReq: 3, boss: 'collector',
      intro: '"Problem," V says, and slides a photo of a bloated man across the table like a bill he refuses to pay. "Fat Vinny breaks legs that owe. Two of those legs are mine. Cancel his debt. Take the book."',
      squad: ['mugger', 'enforcer', 'collector'],
      reward: { cash: 1200, cred: 40 },
      outro: 'Vinny\'s little black book is yours. Plenty of names still owe in it, and now they owe the right person and the right person has a gun.',
      scene: [
        { who: 'V', text: 'Fat Vinny lends, then breaks the legs that can\'t pay. Two of those legs belong to my people and the rest belong to people who will remember.' },
        { who: 'you', text: 'Cancel the debt, or cancel Vinny?' },
        { who: 'V', text: 'The man. The book comes home with you. You don\'t cancel a debt with a loan officer, you cancel it with a receipt he can\'t sign.' },
        { who: 'Vince', text: 'He keeps a car at the alley mouth. I can box it in and lean on the horn.', ifHired: 'vince' },
        { who: 'you', text: 'Then the book changes owners tonight.' }
      ]
    },
    {
      id: 's2a', name: 'The Wheel', levelReq: 4, boss: 'wrench',
      intro: 'Vince stole a Kings car, then ran out of road and talent. Wrench has him in the yard and wants the keys back in blood, because a car is a car and pride is a Kings religion with a dress code.',
      squad: ['thug', 'enforcer', 'wrench'],
      reward: { cash: 1600, cred: 35 },
      outro: 'Wrench folds. Vince wipes his mouth and nods at his own car. "Next time I drive, you ride. Same deal, better music and no speeches."',
      scene: [
        { who: 'Vince', text: 'I took their car because they took my cousin\'s route. Wrench didn\'t see the joke, he never sees the joke.' },
        { who: 'you', text: 'Where are they holding you?' },
        { who: 'Vince', text: 'The yard. Two of them, plus the one with the iron. Tell V I still make the lights and tell him quick.' },
        { who: 'V', text: 'I heard. A driver who lives is worth more than a car that don\'t, and the car was never that nice.' },
        { who: 'you', text: 'Hold on. I am coming through the gate.' }
      ]
    },
    {
      id: 's3', name: 'Dockside Double-Cross', levelReq: 5, boss: 'reyes',
      intro: '"The Dockside Crew took our shipment and sold the route to Reyes," V says, like you let it happen personally. "Take the docks. Take it back, and leave the pier smelling like us."',
      squad: ['gangbanger', 'gangbanger', 'thug', 'reyes'],
      reward: { cash: 2500, cred: 60 },
      outro: 'Reyes floats in his own harbor. The shipment and the routes answer to you, and the pier smells slightly better for it.',
      scene: [
        { who: 'V', text: 'The Dockside Crew took our shipment and sold the route to Reyes. The pier is the job and the pier is the only thing on it that don\'t lie.' },
        { who: 'you', text: 'Marlow said the harbor was quiet. Quiet means sold.' },
        { who: 'Jess', text: 'I watched the handoff from the roof. Reyes counts the crates himself, like a man who don\'t trust people or math.', ifHired: 'jess' },
        { who: 'V', text: 'Then he can count them while he sinks. Tell him Luca Brasi sleeps with the fishes, he will pretend he read the book.' },
        { who: 'you', text: 'The docks answer to us by dawn.' }
      ]
    },
    {
      id: 's3a', name: 'The Quiet Roof', levelReq: 6, boss: 'pell',
      intro: 'Jess watched Reyes sell the docks. The buyer, Pell, is still in town spending what he stole and calling it a reservation on a booth he don\'t need.',
      squad: ['dealer', 'gangbanger', 'pell'],
      reward: { cash: 3000, cred: 50 },
      outro: 'Pell\'s wallet is flat and his pulse is gone. Jess lifts the buyer list. "There are more of these. Not tonight. Tonight you get to feel clever."',
      scene: [
        { who: 'Jess', text: 'Reyes is done. The man who paid him is named Pell, and he is still eating downtown like the tablecloth is a moat.' },
        { who: 'you', text: 'You saw the money move.' },
        { who: 'Jess', text: 'I see everything worth seeing. Pell thinks a booth in the back makes him invisible. It makes him a rumor with a napkin.' },
        { who: 'Jess', text: 'Marlow says Pell rented a room over his slip. He wants that room empty and the rent forgiven.' },
        { who: 'you', text: 'Point the roof. I will make the booth a bad idea.' }
      ]
    },
    {
      id: 's3b', name: 'The Night Bell', levelReq: 7, boss: 'bell',
      intro: 'A Kings lookout named Bell sells the roof timetable by the night. Ironwood would love to know who is still watching them, and V likes being the one who knows.',
      squad: ['gangbanger', 'dealer', 'bell'],
      reward: { cash: 3500, cred: 55 },
      outro: 'Bell don\'t ring again. Jess pockets the schedule. "Ironwood can guess all night. They don\'t get the list and they don\'t get the roof."',
      scene: [
        { who: 'Jess', text: 'Bell sits the night roof on Seventh and sells who comes and goes. Pell paid him. The Kings still do, twice on Fridays.' },
        { who: 'you', text: 'A lookout with a price list.' },
        { who: 'V', text: 'Ironwood is already telling stories about you, most of them bad. Don\'t hand them a timetable, they read it out loud at meetings.' },
        { who: 'Jess', text: 'Two mutts on the stairs. Bell keeps the radio. I will be on the next roof and I will not wave.' },
        { who: 'you', text: 'Then the night goes quiet, and the list stays ours.' }
      ]
    },
    {
      id: 's4', name: 'Ghosts of Ironwood', levelReq: 8, boss: 'bishop',
      intro: 'Bishop has been telling the yard how he plans to finish you, with pictures and a little diagram. V shrugs. "Old business. Close it before he writes a book about it."',
      squad: ['enforcer', 'enforcer', 'thug', 'bishop'],
      reward: { cash: 4000, cred: 80 },
      outro: 'Bishop is done talking, permanently. Whatever Ironwood started, you ended it and left the bill on the counter with the mustard.',
      scene: [
        { who: 'V', text: 'Bishop has been telling Ironwood how he will finish you. Old business. Close it, and close it loud enough that the yard hears the door.' },
        { who: 'you', text: 'How old?' },
        { who: 'V', text: 'Older than your name on this block, which ain\'t a compliment. He thinks the yard still belongs to the Vultures and he is the last one who can spell it.' },
        { who: 'Marco', text: 'Bishop talks big when his boys are close. Take the boys first, the speech don\'t swing.', ifHired: 'marco' },
        { who: 'you', text: 'Then Ironwood hears a different story tonight.' }
      ]
    },
    {
      id: 's4a', name: 'St. Mary\'s Back Door', levelReq: 9, boss: 'crowe',
      intro: 'The Vultures are shaking St. Mary\'s for Bishop\'s last cut. Maria won\'t hand over patients and Marco won\'t let them ask twice, so the alley gets loud.',
      squad: ['enforcer', 'thug', 'crowe'],
      reward: { cash: 4800, cred: 70 },
      outro: 'Crowe drops in the alley behind the ward. Maria ties off a bleed that ain\'t hers. Marco: "That is the last time they use a hospital as a till."',
      scene: [
        { who: 'Maria', text: 'They came through the back door asking for Bishop\'s cut. I don\'t keep that kind of money next to the gauze, the gauze is cleaner.' },
        { who: 'Marco', text: 'Crowe is the one smiling. He will stop smiling, I got a whole plan for the smiling.' },
        { who: 'you', text: 'Patients stay inside. The alley is mine.' },
        { who: 'V', text: 'Don\'t burn the ward. We still need somewhere to bleed that ain\'t the street and the street has a smell.' },
        { who: 'Maria', text: 'Bring me whoever is still breathing. I decide the rest and the rest is a lot of shouting.' }
      ]
    },
    {
      id: 's4b', name: 'Past the Gate', levelReq: 10, downtown: true, boss: 'harlan',
      intro: 'Downtown is open, so Harlan of the Kings is taxing Mercer like the ward is a rumor that stops at the paint. V wants the first corner past the gate and he wants it loud.',
      squad: ['thug', 'gangbanger', 'harlan'],
      reward: { cash: 5200, cred: 85 },
      outro: 'Harlan drops on Mercer. The corner past the gate answers to you and the paint stops being a border. "Now they know the ward walks downtown and it don\'t knock."',
      scene: [
        { who: 'V', text: 'The gate is open. Harlan is already charging a toll on Mercer, like the ward stops at the paint and the paint is a wall.' },
        { who: 'you', text: 'He thinks we will not cross.' },
        { who: 'V', text: 'Correct him. The first block past the gate is the one the rest of downtown watches and the one that decides what the paint means.' },
        { who: 'Marco', text: 'Two of his on the corner. Harlan likes the doorway. I take the doorway and a little of the wall.', ifHired: 'marco' },
        { who: 'you', text: 'Mercer stops paying the Kings tonight.' }
      ]
    },
    {
      id: 's4c', name: 'The Velvet Marker', levelReq: 10, downtown: true, boss: 'ivo',
      intro: 'Ivo works the Velvet door and writes down every ward face that walks in. By midnight the list has a buyer. V likes the drinks and hates being on a list.',
      squad: ['enforcer', 'dealer', 'ivo'],
      reward: { cash: 5800, cred: 95 },
      outro: 'Ivo\'s list burns in the alley behind the Velvet Room. The door stays, the marker don\'t, and the drinks keep pouring for people who ain\'t been written down.',
      scene: [
        { who: 'V', text: 'Ivo works the Velvet door and writes down every ward face that walks through. By midnight the list has a buyer and a price.' },
        { who: 'you', text: 'Who is paying?' },
        { who: 'V', text: 'Whoever wants a map of us downtown. Tonight you take the pen, not the room. The Velvet Room still pours and I still like the drinks.' },
        { who: 'Roxy', text: 'He stamps the wrist and he stamps the book. Take the book and stamp his hand with it.', ifHired: 'roxy' },
        { who: 'you', text: 'The door can stay. The list does not leave with him.' }
      ]
    },
    {
      id: 's4d', name: 'Glass on Mercer', levelReq: 10, downtown: true, boss: 'nia',
      intro: 'Nia Voss bought what was left of Ivo\'s list and is walking it to a Santos runner. If Mateo hears those names before the sit-down, the whole ward is a map with our faces on it.',
      squad: ['hitman', 'rival_lt', 'nia'],
      reward: { cash: 6400, cred: 105 },
      outro: 'Nia never makes the handoff. The names stay off Mateo\'s table and downtown keeps one secret for one more night, which is a lifetime downtown.',
      scene: [
        { who: 'Jess', text: 'Nia Voss bought what was left of Ivo\'s list. She is walking it to a Santos runner on the Mercer glass, nice and slow, like a woman who thinks she is invisible.' },
        { who: 'you', text: 'Mateo does not get those names.' },
        { who: 'V', text: 'Not before the sit-down, and not after if you are quick. She got a gun and a lieutenant who thinks a window is cover.' },
        { who: 'Nikki', text: 'The glass faces the avenue. I can see the handoff if you flush them out and don\'t wave.', ifHired: 'nikki' },
        { who: 'you', text: 'Then the list ends on Mercer, not at Mateo\'s table.' }
      ]
    },
    {
      id: 's5', name: 'Santos Reckoning', levelReq: 11, boss: 'mateo',
      intro: 'The Santos Familia put a price on your head and Mateo is throwing a sit-down to brag about it to a room full of chairs and cowards. "Crash the party, and bring the ugly."',
      squad: ['enforcer', 'rival_lt', 'hitman', 'mateo'],
      reward: { cash: 7000, cred: 120 },
      outro: 'Mateo Santos dies in a room full of people who could not save him and would not stand up. The Familia goes quiet and stays quiet, like a table waiting for the check.',
      scene: [
        { who: 'V', text: 'The Santos Familia put a price on your head. Mateo is throwing a sit-down to brag about it. Bragging is a tell and a tell is a gift.' },
        { who: 'you', text: 'Crash the party.' },
        { who: 'V', text: 'That is the whole order. Don\'t let him finish the story about the price, he does a voice.' },
        { who: 'Nikki', text: 'The window on the west wall is open. I can see his chair from the roof and the chair is nicer than he is.', ifHired: 'nikki' },
        { who: 'Marco', text: 'Sit-downs are where men get brave with a table in front of them. Be the reason they stop.', ifHired: 'marco' },
        { who: 'you', text: 'Then Mateo brags to an empty table.' }
      ]
    },
    {
      id: 's5a', name: 'The Long Glass', levelReq: 13, boss: 'silvio',
      intro: 'Silvio walked out of the reckoning through the kitchen and is rebuilding the price on your head a thousand at a time. Nikki has kept a glass on him all week and her patience has a limit.',
      squad: ['hitman', 'rival_lt', 'silvio'],
      reward: { cash: 8500, cred: 100 },
      outro: 'Silvio\'s glass breaks with him. Nikki lowers the rifle. "That was the last Santos who could spell your name, and probably the last who could read."',
      scene: [
        { who: 'Nikki', text: 'Silvio left the sit-down through the kitchen with a napkin still in his hand. He is putting the price back up, a thousand at a time, like a man who enjoys arithmetic.' },
        { who: 'you', text: 'You had the shot and you waited.' },
        { who: 'Nikki', text: 'I wait until the shot means something. It means something now, and the wind finally shut up about it.' },
        { who: 'you', text: 'Where?' },
        { who: 'Nikki', text: 'The long room over the old social club. Two guns, then him. I will be on the glass and you will be the noise.' },
        { who: 'V', text: 'Let her call it. She ain\'t been wrong about a roof yet and roofs don\'t lie like people.' }
      ]
    },
    {
      id: 's6', name: 'The Syndicate\'s Hand', levelReq: 14, boss: 'mrgray',
      intro: '"Someone is feeding the cops our schedules. A fixer called Mr. Gray." V don\'t shout it, which is worse. "Find him before the next sweep and burn the handwriting."',
      squad: ['hitman', 'rival_lt', 'hitman', 'mrgray'],
      reward: { cash: 10000, cred: 150 },
      outro: 'Gray\'s files burn in a barrel behind the garage. The leak is plugged. The Syndicate noticed and did not send flowers, which means it noticed a lot.',
      scene: [
        { who: 'V', text: 'Someone has been feeding the cops our schedules. A fixer. He calls himself Mr. Gray, because his real name is Disappointment and it don\'t fit on a card.' },
        { who: 'you', text: 'Hale?' },
        { who: 'V', text: 'Hale takes cash and looks away. Gray takes cash and writes it down. Notes are how men like Doyle sleep. Find him before the next sweep.' },
        { who: 'Dahlia', text: 'His payments land in a suburb account. I can show you the last three and the shape they make.', ifHired: 'dahlia' },
        { who: 'Jess', text: 'He meets a detective, not a uniform. Tuesday, the garage under the bank, second bay.', ifHired: 'jess' },
        { who: 'you', text: 'Then the files burn, and so does the hand that wrote them.' }
      ]
    },
    {
      id: 's6a', name: 'Clean Books', levelReq: 16, boss: 'ledger',
      intro: 'Dahlia traced Gray\'s money to a suburb accountant who is still breathing, still keeping copies, and still talking to a detective on a retainer. The copies are the point.',
      squad: ['rival_lt', 'detective', 'ledger'],
      reward: { cash: 12000, cred: 130 },
      outro: 'The columns stop and Dahlia closes the book herself. "Gray is dead. His math is not a person anymore, it is paper with a crease and a coffee ring."',
      scene: [
        { who: 'Dahlia', text: 'Gray is ash. The woman who kept his numbers is alive and she kept copies, because accountants think paper is immortality and a filing cabinet is a legacy.' },
        { who: 'you', text: 'The Ledger.' },
        { who: 'Dahlia', text: 'She likes the name, she puts it on things. She should not have liked the copies.' },
        { who: 'Hale', text: 'That detective is not mine. If you drop him, do it where I don\'t have to file it and don\'t make a speech about it.' },
        { who: 'you', text: 'Bring the copies. I will bring the quiet.' }
      ]
    },
    {
      id: 's7', name: 'Blood in the Suburbs', levelReq: 17, boss: 'viktor',
      intro: 'The Syndicate sends Viktor to run the quiet money in the suburbs. "He thinks a lawn makes him untouchable. Prove the lawn wrong and ruin the grass while you are at it."',
      squad: ['rival_lt', 'rival_lt', 'hitman', 'viktor'],
      reward: { cash: 16000, cred: 200 },
      outro: 'Viktor bleeds out on a lawn he paid somebody else to mow. The suburbs slip into your hand with the grass clippings and a bad attitude.',
      scene: [
        { who: 'V', text: 'The Syndicate sent Viktor. He runs the quiet money behind the hedges and thinks that makes him untouchable. It don\'t, it makes him a man with a gardener.' },
        { who: 'you', text: 'Rich streets still bleed.' },
        { who: 'Dahlia', text: 'His lawn service is three guns in coveralls. The real safe is in the garage, next to a car that never saw a curb.', ifHired: 'dahlia' },
        { who: 'V', text: 'Prove the hedges wrong. Tell him I said the hedges were tacky and the stripes were worse.' },
        { who: 'you', text: 'Viktor meets the curb like everybody else.' }
      ]
    },
    {
      id: 's7a', name: 'The Service Entrance', levelReq: 18, boss: 'pim',
      intro: 'Viktor\'s lawn crew left a cousin, Pim, holding a quiet door into the suburbs. Dahlia wants the door shut before City Hall finds the address.',
      squad: ['rival_lt', 'hitman', 'pim'],
      reward: { cash: 19000, cred: 230 },
      outro: 'Pim never reaches the service door again. Dahlia shuts the lawn down. "Doyle can knock. He don\'t get a key and he don\'t get a cup of tea."',
      scene: [
        { who: 'Dahlia', text: 'Viktor is on the lawn. His cousin Pim still got a key to the service door behind the hedges, and cousins talk when they get nervous.' },
        { who: 'you', text: 'A back way into the suburbs.' },
        { who: 'Dahlia', text: 'And a back way out for anyone Doyle sends. Two guns, then Pim. The door gets a new lock after and the lock is mine.' },
        { who: 'V', text: 'Shut it before City Hall learns the address. I am tired of rich streets with poor security and a man at the gate who says sir.' },
        { who: 'you', text: 'Pim hands over the key or he stays in the hedge.' }
      ]
    },
    {
      id: 's8', name: 'City Hall Coup', levelReq: 20, boss: 'doyle',
      intro: '"Commissioner Doyle is coming for everything we built. We hit him first, at City Hall, while he still has a parking space and a swagger."',
      squad: ['sergeant', 'detective', 'swat', 'doyle'],
      reward: { cash: 24000, cred: 280 },
      outro: 'Doyle\'s badge is a souvenir on a shelf. The lawmakers suddenly remember whose calls to take and whose to let ring until Tuesday.',
      scene: [
        { who: 'V', text: 'Commissioner Doyle is coming for everything we built. We hit him first, at City Hall, while he still has a parking space with his name on it.' },
        { who: 'you', text: 'That is a badge, not a crew.' },
        { who: 'V', text: 'A badge with SWAT on a leash is a crew that files overtime. Hale won\'t stop him. Hale will survive him, which is Hale\'s only true religion.' },
        { who: 'Maria', text: 'Doyle\'s men have been in my ward dressed as patients. They sit and they listen and they don\'t take their hats off.', ifHired: 'maria' },
        { who: 'you', text: 'Then City Hall learns whose calls to take.' }
      ]
    },
    {
      id: 's9', name: 'The Cartel Arrives', levelReq: 24, boss: 'widow',
      intro: 'V\'s hands shake and he dares you to notice. "The Cartel is sending La Viuda. She buried three crews. She came here to bury a fourth and she brought good luggage."',
      squad: ['hitman', 'hitman', 'rival_boss', 'widow'],
      reward: { cash: 35000, cred: 350 },
      outro: 'The Widow underestimated New Carthage and the airport road. One name is left between you and the chair.',
      scene: [
        { who: 'V', text: 'The Cartel is sending La Viuda. She buried three crews and came here to bury a fourth. My hands are shaking and don\'t look at them.' },
        { who: 'you', text: 'Your hands are shaking.' },
        { who: 'V', text: 'I have buried people too. I prefer not to be next and I prefer not to be narrated by a man with a coffee.' },
        { who: 'Nikki', text: 'She will use the airport road. I want that shot and I got the wind for it.', ifHired: 'nikki' },
        { who: 'you', text: 'She does not get the city. She gets a hole.' }
      ]
    },
    {
      id: 's10', name: 'King of New Carthage', levelReq: 28, boss: 'salvatore',
      intro: 'V always answered to somebody. Don Salvatore has run this city from a dark room for decades. "End it, or there is no city left to take and nothing to pass around."',
      squad: ['hitman', 'rival_boss', 'rival_boss', 'salvatore'],
      reward: { cash: 75000, cred: 600 },
      outro: 'Don Salvatore falls. V meets your eyes. "It is yours now. All of it." He don\'t look finished, he looks like a man holding a receipt he can\'t read.',
      scene: [
        { who: 'V', text: 'I always answered to somebody. Don Salvatore has run this city from a dark room for decades, like a man afraid of his own name on a letter.' },
        { who: 'you', text: 'And you pointed me at everyone but him. Cute. Late. Rude.' },
        { who: 'V', text: 'I pointed you at the chair. End him, or there is no city left to take, and I am not explaining that twice in one day.' },
        { who: 'Roxy', text: 'If this is a trick, V, say it before the guns come out. I charge extra for surprises and double for old ones.', ifHired: 'roxy' },
        { who: 'you', text: 'Salvatore falls. Then you and I talk about the rest, and you will hate the rest.' }
      ]
    },
    {
      id: 's11', name: 'What V Kept', levelReq: 30, boss: 'aldo',
      intro: 'V admits Salvatore paid for the early jobs. Consigliere Aldo still thinks the chair passes by blood, and he is coming with what is left of the old guard and their good coats.',
      squad: ['rival_boss', 'hitman', 'aldo'],
      reward: { cash: 90000, cred: 700 },
      outro: 'Aldo dies still arguing about blood. V stands where you can see him. The lie is on the table with the coffee, and so is the city.',
      scene: [
        { who: 'V', text: 'Salvatore paid for the first jobs. The corner. Vinny. I took the money and I pointed you. There. The confession. Try not to swoon, it is unbecoming and the floor is filthy.' },
        { who: 'you', text: 'You aimed me at your own boss and called it a career plan.' },
        { who: 'V', text: 'I aimed you at the chair. Aldo still thinks it passes by blood, which is a fairy tale for men who can\'t win a vote or a fight. He is coming with the leftovers and their coats.' },
        { who: 'Roxy', text: 'Say the rest, V. All of it. I got a knife and a low tolerance for sequels.', ifHired: 'roxy' },
        { who: 'Marco', text: 'If this is a riddle I am already bored, and bored is when furniture dies.', ifHired: 'marco' },
        { who: 'V', text: 'There is no rest of it. Aldo dies, or he puts you in the ground I dug for Salvatore. The ground was expensive, so do not waste it.' },
        { who: 'you', text: 'You do not give the orders anymore. You stand where I can see you, and you keep your hands on the coffee.' }
      ]
    },
    {
      id: 's12', name: 'The Table', levelReq: 33, boss: 'chair',
      intro: 'Hale, Goldie, and whoever is still stupid enough to sit with you are counting the city at a table. The Remainder is coming to tip it over and take the chairs.',
      squad: ['rival_boss', 'swat', 'chair'],
      reward: { cash: 110000, cred: 800 },
      outro: 'The Chair never sits. The table holds. Goldie counts twice, Hale pretends he was never there, then asks what the city owes him for it.',
      scene: [
        { who: 'Dahlia', text: 'I set the chairs. Hale on the end, Goldie with the count, you at the head. Goldie counts loud, she does not do it quiet.', ifHired: 'dahlia' },
        { who: 'Goldie', text: 'I fence. I don\'t referee a war. I came because the numbers are mine to say out loud and nobody else can count past twelve.' },
        { who: 'Hale', text: 'Doyle\'s remnant ain\'t a rumor. They picked a spokesman with a speech and a ghost. He calls himself the Chair, like furniture with a lawyer.' },
        { who: 'you', text: 'Then the sit-down is a fight. Say what you came to say before they kick the door.' },
        { who: 'V', text: 'I came to watch you keep it. That is the only apology I got and it is on the table.' },
        { who: 'you', text: 'Apology later. Guns first.' }
      ]
    },
    {
      id: 's13', name: 'Names on the Street', levelReq: 36, boss: 'ruiz',
      intro: 'Edie is printing who runs New Carthage. Ruiz wants the Herald silent and the name buried with the presses, which is how you know the name is worth something.',
      squad: ['hitman', 'hitman', 'ruiz'],
      reward: { cash: 140000, cred: 900 },
      outro: 'Ruiz don\'t get the presses. Edie runs the edition anyway. By morning the city can say your name without whispering it first.',
      scene: [
        { who: 'Edie', text: 'The lead is your name. I can kill it, or I can print it. Both choices come with guns attached, because this city can\'t have a feeling without a caliber.' },
        { who: 'you', text: 'Print it. I am done being a rumor with bad shoes.' },
        { who: 'V', text: 'A cartel cousin, Ruiz, is already on the roof. He thinks a dead paper is a quiet city. He has not met you. God help the ink and the delivery boy.' },
        { who: 'Nikki', text: 'I got the roof opposite. Ruiz likes the skyline. I like him better when he is not moving.', ifHired: 'nikki' },
        { who: 'Jess', text: 'Two more came in through the loading dock. They did not ask about a subscription.', ifHired: 'jess' },
        { who: 'you', text: 'Edie, run the presses. The rest of us keep the roof, and nobody waves. Waving is how you get a new hair part.' }
      ]
    }
  ];

  var TERRITORIES = {
    downtown:   { name: 'Downtown',        levelReq: 1, income: 100,  rival: 'the Kings',      guards: ['mugger', 'gangbanger'],          bonus: 'Hub of street deals.', drugBonus: 0.10 },
    harbor:     { name: 'The Harbor',      levelReq: 3, income: 300,  rival: 'Dockside Crew',  guards: ['gangbanger', 'thug'],             bonus: 'Smuggling routes on the water.', drugBonus: 0.10 },
    industrial: { name: 'Industrial Park', levelReq: 5, income: 600,  rival: 'the Vultures',   guards: ['enforcer', 'gangbanger'],        bonus: 'Warehouses and chop shops.', drugBonus: 0.10 },
    projects:   { name: 'The Projects',    levelReq: 8, income: 1000, rival: 'Santos Familia', guards: ['enforcer', 'enforcer', 'thug'],  bonus: 'Loyal foot soldiers.', drugBonus: 0.15 },
    suburbs:    { name: 'The Suburbs',        levelReq: 12, income: 1500, rival: 'the Syndicate',    guards: ['rival_lt', 'enforcer'], bonus: 'Quiet money behind trimmed hedges.', drugBonus: 0.10 },
    financial:  { name: 'Financial District', levelReq: 15, income: 2500, rival: 'White Collar Mob', guards: ['rival_lt', 'hitman'], bonus: 'Where the real money sleeps.', drugBonus: 0.05 },
    cityhall:   { name: 'City Hall',          levelReq: 20, income: 3500, rival: 'the Machine',      guards: ['rival_lt', 'rival_lt', 'hitman'], bonus: 'Own the lawmakers, own the law.', drugBonus: 0.05 },
    airport:    { name: 'New Carthage Int\'l', levelReq: 25, income: 5000, rival: 'the Cartel',      guards: ['rival_boss', 'hitman', 'hitman'], bonus: 'Move anything, anywhere.', drugBonus: 0.10 }
  };

  var BUSINESSES = {
    hotdog:  { name: 'Hot Dog Stand', price: 1000,  income: 200,  levelReq: 1,  note: 'Honest-ish money. Everyone starts somewhere.' },
    carwash: { name: 'Car Wash',      price: 3000,  income: 600,  levelReq: 3,  heatCut: 0.2, note: 'Cleans cars and dirty cash: cuts a little heat.' },
    bar:      { name: 'The Tap Room',      price: 8000,   income: 1500,  levelReq: 5,  note: 'Booze, backroom deals, and a place to be seen.' },
    nightclub:{ name: 'Velvet Nightclub', price: 20000,  income: 4000,  levelReq: 10, note: 'Bottle service and a very profitable VIP list.' },
    druglab:  { name: 'Drug Lab',         price: 30000,  income: 6000,  levelReq: 12, produces: true, note: 'Cooks product: five free units at dawn.' },
    pawnshop: { name: 'Pawn & Fence',     price: 40000,  income: 8000,  levelReq: 13, fenceBonus: 0.15, note: 'Fences stolen goods: a bigger cut when you rob.' },
    casino:   { name: 'The Royale Casino',price: 100000, income: 20000, levelReq: 18, note: 'The house always wins. Especially yours.' }
  };

  /* Face comes from the premade. outfit is that companion's own preset wardrobe. */
  var CREW = {
    roxy:   { name: 'Roxy',   sex: 'female', role: 'Knife',    levelReq: 1,  passive: 'combat', rescue: ['mugger', 'gangbanger'], note: 'Brawler. Pull her out of a bad crew.', premade: 'nia', weapon: 'knife', outfit: ['cami_cherry', 'femmejeans_ink', 'ankleboots_ink', 'choker_ink', 'goldchain_silver', 'headband_cherry'] },
    vince:  { name: 'Vince',  sex: 'male',   role: 'Wheelman', levelReq: 4,  passive: 'heist',  rescue: ['thug', 'mugger'], note: 'Drives like the lights are a suggestion.', premade: 'rex', weapon: 'snub', outfit: ['biker_ink', 'henley_grey', 'joggers_ink', 'boots_ink', 'shades_ink', 'gloves_ink'] },
    jess:   { name: 'Jess',   sex: 'female', role: 'Lookout',  levelReq: 6,  passive: 'heist',  rescue: ['gangbanger', 'gangbanger'], note: 'On a score she cuts the heat hardest.', premade: 'mira', weapon: 'p22', outfit: ['turtleneck_ink', 'femmejeans_navy', 'ankleboots_ink', 'peacoat_navy', 'beret_ink', 'sling_ink'] },
    marco:  { name: 'Marco',  sex: 'male',   role: 'Muscle',   levelReq: 8,  passive: 'combat', rescue: ['enforcer'], note: 'Hits first and asks later.', premade: 'mal', weapon: 'machete', outfit: ['tank_grey', 'cargo_ink', 'workboots_ink', 'biker_ink', 'goldchain_gold', 'durag_ink'] },
    maria:  { name: 'Maria',  sex: 'female', role: 'Medic',    levelReq: 9,  passive: 'medic',  rescue: ['enforcer', 'dealer'], note: 'Keeps people breathing.', premade: 'lark', weapon: 'fists', outfit: ['blouse_snow', 'culottes_cream', 'flats_cream', 'cardigan_snow', 'tote_cream'] },
    nikki:  { name: 'Nikki',  sex: 'female', role: 'Marksman', levelReq: 12, passive: 'robbery', rescue: ['rival_lt'], note: 'Cold and exact. A steady lookout.', premade: 'juniper', weapon: 'hunting', outfit: ['turtleneck_navy', 'femmejeans_ink', 'ankleboots_ink', 'peacoat_ink', 'headband_navy'] },
    dahlia: { name: 'Dahlia', sex: 'female', role: 'Fixer',    levelReq: 15, passive: 'fixer',  rescue: ['rival_lt', 'hitman'], note: 'On a front she lifts the dawn take higher than anyone.', premade: 'lark', weapon: 'snub', tweak: { hairStyle: 'long', hairColor: '#2b2230', mouth: 'neutral', skin: '#c2875c' }, outfit: ['blouse_cream', 'pencil_ink', 'heels_ink', 'blazer_wine', 'pearls_snow', 'clutch_ink'] }
  };

  var ROBBERIES = {
    convenience: { name: 'Convenience Store', minLoot: 200,   maxLoot: 400,   heat: 0.5, dc: 10, levelReq: 0,  desc: 'A register and a jumpy clerk.' },
    liquor:      { name: 'Liquor Store',      minLoot: 400,   maxLoot: 800,   heat: 0.8, dc: 12, levelReq: 2,  desc: 'Cash and a shotgun under the counter.' },
    jewelry:     { name: 'Jewelry Store',     minLoot: 2000,  maxLoot: 5000,  heat: 1.5, dc: 16, levelReq: 5,  desc: 'Glass cases, silent alarms, real money.' },
    armored:     { name: 'Armored Truck',     minLoot: 5000,  maxLoot: 12000, heat: 2.0, dc: 18, levelReq: 8,  desc: 'Guards, timing, and a very small window.' },
    casino:      { name: 'Casino Vault',      minLoot: 10000, maxLoot: 25000, heat: 2.5, dc: 20, levelReq: 12, desc: 'Cameras everywhere. The take is obscene.' },
    bank:        { name: 'Bank of New Carthage', minLoot: 15000, maxLoot: 40000, heat: 3.0, dc: 22, levelReq: 15, desc: 'The big one. Vault, hostages, the works.' },
    mansion:     { name: 'Mansion Heist',     minLoot: 15000, maxLoot: 50000, heat: 3.5, dc: 24, levelReq: 18, desc: 'A crime boss estate. Private security.' }
  };

  var WEEKLY = [
    { name: 'Sunday Quiet',         desc: 'The city exhales. Heat drops on its own.' },
    { name: 'Monday Market Reset',  desc: 'Product prices swing across the city.' },
    { name: 'Tuesday Bribe Day',    desc: 'Cops take bribes at half price.' },
    { name: 'Wednesday Sit-down',   desc: 'Rival crews meet. Tensions rise.' },
    { name: 'Thursday Fight Night', desc: 'The club pays double purses.' },
    { name: 'Friday Night Rush',    desc: 'Nightlife peaks. Fronts pay extra.' },
    { name: 'Saturday Surge',       desc: 'The city is flush. Street takes climb.' }
  ];

  var STREET_NPCS = [
    { name: 'V',           line: 'Keep walking unless you have what I asked for. The Kings are still on that corner and they still think a chain is a business plan.' },
    { name: 'Lefty',       line: 'Rusty Nail is open. Cash for a chair, and leave the movie quotes at the door. The whiskey is watered and so am I.' },
    { name: 'Roxy',        line: 'Stay off Seventh unless you came for me. I am done being the quiet one for a crew that thinks a knife is a personality.' },
    { name: 'Goldie',      line: 'Seventy cents on the dollar and that is the friendly rate. Goods on the counter. I do not need the story, I have heard the story.' },
    { name: 'Marlow',      line: 'Harbor is quiet. On this water that means the money moved already or somebody is under a pylon. Either way, wipe the shoes.' },
    { name: 'Beat cop',    line: 'Keep moving. I have a route, a full pen, and a sergeant who reads. None of the three wants your name on it.' },
    { name: 'Sal',         line: 'Grill is hot, five if your hands are steady. Leave the onions alone and we get along like two professionals.' },
    { name: 'Anton',       line: 'If you have to ask the price, the shop down the street will be kinder. If you have to ask twice, they will be kinder twice.' },
    { name: 'Nix',         line: 'Wait until the guard faces the water, then slide the crate. Not before. The guard is not deaf and the crate is not patient.' },
    { name: 'Rico',        line: 'Five bolts, torch the one that goes white, and go slow. Slow is how you keep all the fingers and most of the face.' },
    { name: 'Coach Vega',  line: 'Bag is free, advice is not, and both are cheaper than the hospital. Hands up before you start talking.' },
    { name: 'Marla',       line: 'Hook is moving. Hit the strap, not the truck. My crew is not your cushion and the dock does not owe you a story.' },
    { name: 'Edie',        line: 'Evening edition is short a fact. If you have one, speak up. If you have a rumor, move, everybody has a rumor and most are wet.' },
    { name: 'Dee',         line: 'Lot is open. If it starts, I can sell it. If it starts well, we talk price. If it does not start, we talk about Vince.' },
    { name: 'Hale',        line: 'Clean or pay double for the mess. I am not your friend, I am the desk, and the desk has a rate and a long memory.' },
    { name: 'Dizzy',       line: 'Hands, not badges. You know the price. Do not block the ones who are buying, they are the reason this corner eats.' }
  ];

  var SCOUT_LINES = [
    'A beat cop is practicing his I-saw-nothing face in a window. He is bad at it.',
    'Two Kings are arguing about who gets to be the tutorial corpse. Both are qualified.',
    'Somebody cut a shortcut through the alley. It ends in a dumpster and a bad idea.',
    'The Rustbucket is still pretending it is a car. Respect the delusion. Do not get in it drunk.',
    'Raj\'s hot dogs have achieved sentience and filed a complaint. The complaint is the smell.',
    'Hale\'s desk has a price list. Your name is in pencil, which is optimistic and insulting.',
    'Dizzy sold to a man in a suit who called it wellness. The suit will call his lawyer by dawn.',
    'The pier is quiet. Quiet means the double-cross already cashed the check.',
    'Edie has a headline with your name and a question mark. She is deciding if you deserve the ink.',
    'The downtown gate laughs at your level like it is a credit score. It is not wrong.',
    'The gym bag has seen better fighters. It said so. The bag is a snob.',
    'Lot 9 has a coupe that costs more than your personality. Dee will let you sit in the regret.',
    'Someone tagged ship-it on the precinct wall. The cops think it is a threat. They are correct.',
    'Maria is out of patience and almost out of gauze. Try not to be the reason for either.',
    'Vince parked on three exits and one war crime. Ask him which is the getaway.',
    'The Royale is taking money from people who think luck is a build. It is a toll.',
    'A junkie asked for directions to the plot. I pointed at you. He looked disappointed.',
    'Heat stars are not a horoscope. Stop collecting them like they make you interesting.',
    'The safehouse computer is running jobs and judging your search history. Both pay.',
    'One fighter on this block is already a crowd. The street does not need a second opinion.',
    'Tony Two-Times is a ghost who still counts money wrong. Do not inherit the habit.',
    'A cartel cousin is already pricing your obituary. Edie wants the exclusive. Rude of both of them.',
    'Bishop preached at Ironwood like the yard was a church. The congregation is bullet casings.',
    'Doyle\'s badge is a souvenir waiting to happen. Do not lick it. Cops are filthy.',
    'The old warehouse still has no fire exit. V calls that a feature. Do not test it.'
  ];

  /* Street faces that are not crew. Each outfit is that person's own catalogue clothes. */
  var STREET_LOOKS = {
    v: {
      look: { name: 'V', sex: 'male', skin: '#6e4229', hairStyle: 'short', hairColor: '#2b2230' },
      outfit: ['trench_ink', 'slacks_plum', 'oxfords_ink', 'fedora_ink', 'necktie_ink', 'cuban_platinum']
    },
    lefty: {
      look: { name: 'Lefty', sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#5a3a24' },
      outfit: ['vest_khaki', 'henley_cream', 'chinos_khaki', 'loafers_ink', 'flatcap_khaki', 'figaro_gold']
    },
    goldie: {
      look: { name: 'Goldie', sex: 'female', skin: '#e0a982', hairStyle: 'bob', hairColor: '#e7c36a' },
      outfit: ['blazer_wine', 'pencil_khaki', 'heels_cherry', 'goldchain_gold', 'belt_ink']
    },
    marlow: {
      look: { name: 'Marlow', sex: 'male', skin: '#9a6340', hairStyle: 'bun', hairColor: '#2b2230' },
      outfit: ['hoodie_navy', 'cargo_olive', 'boots_navy', 'cap_ocean', 'ropechain_silver']
    },
    beatcop: {
      look: { name: 'Beat cop', sex: 'male', skin: '#e0a982', hairStyle: 'short', hairColor: '#3a2a18' },
      outfit: ['jacket_navy', 'jeans_navy', 'boots_ink', 'cap_ink', 'belt_navy']
    },
    sal: {
      look: { name: 'Sal', sex: 'male', skin: '#f3c9a5', hairStyle: 'spiky', hairColor: '#a8693a' },
      outfit: ['vest_sun', 'tank_snow', 'jeans_denim', 'sneakers_snow', 'belt_khaki']
    },
    anton: {
      look: { name: 'Anton', sex: 'male', skin: '#fde0c8', hairStyle: 'bun', hairColor: '#2b2230' },
      outfit: ['pinstripe_navy', 'slacks_ink', 'oxfords_sun', 'fedora_plum', 'necktie_denim', 'goldchain_platinum']
    },
    nix: {
      look: { name: 'Nix', sex: 'female', skin: '#c2875c', hairStyle: 'ponytail', hairColor: '#2b2230' },
      outfit: ['femjacket_ink', 'femmejeans_navy', 'ankleboots_ink', 'cuban_sice']
    },
    rico: {
      look: { name: 'Rico', sex: 'male', skin: '#6e4229', hairStyle: 'mohawk', hairColor: '#1a120c' },
      outfit: ['tank_grey', 'cargo_ink', 'workboots_rust', 'bandana_ink', 'figaro_sice']
    },
    vega: {
      look: { name: 'Coach Vega', sex: 'male', skin: '#9a6340', hairStyle: 'short', hairColor: '#2b2230' },
      outfit: ['polo_navy', 'joggers_navy', 'hightops_ink', 'cap_moss']
    },
    marla: {
      look: { name: 'Marla', sex: 'female', skin: '#f3c9a5', hairStyle: 'braid', hairColor: '#5a3a24' },
      outfit: ['jumpsuit_khaki', 'ankleboots_ink', 'beret_ink']
    },
    edie: {
      look: { name: 'Edie', sex: 'female', skin: '#fde0c8', hairStyle: 'wavy', hairColor: '#a8693a' },
      outfit: ['blouse_cream', 'pencil_navy', 'flats_ink', 'beret_plum', 'pearls_snow']
    },
    dee: {
      look: { name: 'Dee', sex: 'female', skin: '#e0a982', hairStyle: 'short', hairColor: '#2b2230' },
      outfit: ['jumpsuit_denim', 'ankleboots_khaki', 'beret_ink', 'boxchain_silver']
    },
    hale: {
      look: { name: 'Hale', sex: 'male', skin: '#c2875c', hairStyle: 'short', hairColor: '#3a3028' },
      outfit: ['trench_grey', 'slacks_ink', 'oxfords_ink', 'fedora_ink', 'necktie_ink']
    },
    dizzy: {
      look: { name: 'Dizzy', sex: 'male', skin: '#e0a982', hairStyle: 'spiky', hairColor: '#c9433f' },
      outfit: ['sweatshirt_cherry', 'joggers_ink', 'sneakers_cherry', 'durag_cherry', 'goldchain_gice']
    }
  };

  /* Bought at Lot 9. speed multiplies street pace while the car is equipped. */
  var CARS = {
    beater: { name: 'Rustbucket',    price: 800,   speed: 1.35, level: 1,  body: '#6a5344', trim: '#c4a574', glass: '#9fd0e8', wheel: '#1a1a1a', len: 78 },
    sedan:  { name: 'City Sedan',    price: 2400,  speed: 1.55, level: 2,  body: '#1a3a6a', trim: '#d0d8e8', glass: '#b7e0f2', wheel: '#111111', len: 86 },
    van:    { name: 'Panel Van',     price: 3600,  speed: 1.42, level: 3,  body: '#3a3428', trim: '#e8c040', glass: '#7a90a0', wheel: '#111111', len: 98, tall: true },
    coupe:  { name: 'Night Coupe',   price: 6200,  speed: 1.8,  level: 5,  body: '#8b1e2a', trim: '#1a1a1a', glass: '#6ec4e0', wheel: '#0a0a0a', len: 84 },
    muscle: { name: 'V8 Judge',      price: 9800,  speed: 2.0,  level: 7,  body: '#e07020', trim: '#1a1208', glass: '#9fd0e8', wheel: '#111111', len: 90 },
    limo:   { name: 'Black Limo',    price: 16000, speed: 1.5,  level: 10, body: '#141418', trim: '#e8c040', glass: '#4a6070', wheel: '#0a0a0a', len: 118, long: true },
    sport:  { name: 'Harbor Sport',  price: 24000, speed: 2.25, level: 12, body: '#14b8c8', trim: '#f4efe8', glass: '#e8f6ff', wheel: '#111111', len: 88 },
    ghost:  { name: 'Ghost Widebody', price: 42000, speed: 2.45, level: 16, body: '#f2efe9', trim: '#111111', glass: '#1a1a22', wheel: '#111111', len: 92 }
  };

  /* Lot 9 lines. One tank for the whole road. The purse is first place. */
  var RACE = [
    { id: 'block', name: 'Block', level: 1, purse: 220, second: 100, third: 50, rivals: 2, length: 4600, gap: 560, pair: 0.2, rival: 0.9, wrecks: 4, heat: 0.06, xp: 8, cred: 1 },
    { id: 'harbor', name: 'Harbor', level: 4, purse: 540, second: 240, third: 120, rivals: 3, length: 6200, gap: 400, pair: 0.4, rival: 1.02, wrecks: 3, heat: 0.12, xp: 12, cred: 2 },
    { id: 'strip', name: 'Strip', level: 8, purse: 1000, second: 450, third: 220, rivals: 4, length: 7800, gap: 300, pair: 0.55, rival: 1.12, wrecks: 3, heat: 0.2, xp: 16, cred: 4 },
    { id: 'redline', name: 'Redline', level: 12, purse: 1860, second: 820, third: 400, rivals: 4, length: 9200, gap: 220, pair: 0.72, rival: 1.24, wrecks: 2, heat: 0.3, xp: 20, cred: 6 }
  ];

  /* Lowline Customs. Empty id is the factory part. speed and grip feed the street pace and the race. */
  var CUSTOMS = {
    rims: [
      { id: '', name: 'Stock Steel', price: 0, note: 'The wheels it left the lot with.' },
      { id: 'dish', name: 'Dish', price: 280, note: 'Smooth face. A cheap shine.' },
      { id: 'mesh', name: 'Mesh', price: 520, note: 'Open face. The brakes show through.' },
      { id: 'five', name: 'Five Spoke', price: 860, note: 'A street spoke. Light on the hub.' },
      { id: 'deep', name: 'Deep Dish', price: 1200, note: 'A thick lip. The tire sits in.' },
      { id: 'chrome', name: 'Chrome Blade', price: 1800, note: 'Mirror polish. It throws the streetlights.' },
      { id: 'gold', name: 'Gold Wire', price: 2600, note: 'Loud money. Nico polishes it twice.' }
    ],
    kit: [
      { id: '', name: 'Stock Body', price: 0, note: 'Factory panels.', speed: 0 },
      { id: 'lip', name: 'Front Lip', price: 450, note: 'A splitter under the nose.', speed: 0.03 },
      { id: 'skirts', name: 'Side Skirts', price: 700, note: 'A rocker between the wheels.', speed: 0.04 },
      { id: 'wide', name: 'Widebody', price: 1600, note: 'Flares over both arches.', speed: 0.07 },
      { id: 'race', name: 'Race Kit', price: 2800, note: 'Flares, splitter, and a diffuser.', speed: 0.1 },
      { id: 'boss', name: 'Boss Kit', price: 4200, note: 'The full clip. Nose, flares, and a deep rear.', speed: 0.14 }
    ],
    spoiler: [
      { id: '', name: 'No Wing', price: 0, note: 'A clean deck.', grip: 0 },
      { id: 'lip', name: 'Deck Lip', price: 320, note: 'A low blade on the trunk.', grip: 0 },
      { id: 'duck', name: 'Ducktail', price: 640, note: 'A short tail. It plants the rear.', grip: 1 },
      { id: 'wing', name: 'GT Wing', price: 1200, note: 'Two uprights and a real plane.', grip: 2 },
      { id: 'tall', name: 'Tall Wing', price: 1900, note: 'It clears the roof. The line feels it.', grip: 3 }
    ],
    hood: [
      { id: '', name: 'Stock Hood', price: 0, note: 'Flat metal.' },
      { id: 'vents', name: 'Vents', price: 380, note: 'Two slots cut in the nose.' },
      { id: 'scoop', name: 'Scoop', price: 720, note: 'A raised mouth on the hood.' },
      { id: 'stripe', name: 'Racing Stripe', price: 260, note: 'A band along the doors.' }
    ],
    tint: [
      { id: '', name: 'Clear Glass', price: 0, note: 'You can see who is driving.' },
      { id: 'light', name: 'Light Tint', price: 180, note: 'A smoke that still shows a face.' },
      { id: 'smoke', name: 'Smoke Tint', price: 340, note: 'The cabin goes dim.' },
      { id: 'limo', name: 'Limo Black', price: 520, note: 'The glass is a wall.' }
    ],
    neon: [
      { id: '', name: 'No Neon', price: 0, note: 'Dark under the rocker.' },
      { id: 'cyan', name: 'Cyan Tube', price: 640, note: 'A cold glow on the pavement.' },
      { id: 'magenta', name: 'Magenta Tube', price: 640, note: 'Club light under the doors.' },
      { id: 'amber', name: 'Amber Tube', price: 640, note: 'Warm light. It reads as heat.' },
      { id: 'green', name: 'Green Tube', price: 640, note: 'A mean glow. Night traffic notices.' }
    ]
  };

  function customsRow(part, id) {
    var list = CUSTOMS[part];
    if (!list || !list.length) return null;
    id = id || '';
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function carLook(mods) {
    mods = mods || {};
    var kit = customsRow('kit', mods.kit);
    var spoiler = customsRow('spoiler', mods.spoiler);
    return {
      paint: typeof mods.paint === 'string' ? mods.paint : '',
      engine: mods.engine || 0,
      tires: mods.tires || 0,
      rims: customsRow('rims', mods.rims).id,
      kit: kit.id,
      spoiler: spoiler.id,
      tint: customsRow('tint', mods.tint).id,
      neon: customsRow('neon', mods.neon).id,
      hood: customsRow('hood', mods.hood).id,
      grip: spoiler.grip || 0,
      kitSpeed: kit.speed || 0
    };
  }

  function carPace(id, mods, fuel) {
    var c = CARS[id];
    if (!c) return 0;
    var look = carLook(mods);
    var speed = c.speed + look.engine * 0.18 + look.tires * 0.06 + (look.kitSpeed || 0);
    if (typeof fuel === 'number' && fuel <= 0) return 0;
    return Math.round(speed * 100) / 100;
  }

  /* Side profile, nose to the right until face < 0 mirrors it.
     Wheelbase and overhangs first. A wheel is about a third of the height,
     the arch clears the tire, and the glass is about a third of the height.
     c0/c1 is the glass from the tail, r0/r1 the roof inside it. The roof
     sits over the middle, so the deck behind it is no longer than the hood.
     The hood and the deck meet the bottom of that glass. Light is top-left:
     roof, hood, and glass take the highlight, the rocker and the nose fall
     into shade, and cast shadows sit down and away from that light.
     Paint, glass, rubber, a metal disc, then the rim, lip, skirt, scoop, and wing
     bolted to those same surfaces. Exhaust tips stay in the rear overhang,
     clear of the tire. The neon tube and its halo stop short of both wheels. */
  var CAR_PROFILE = {
    beater: { roof: 34, glass: 11, c0: 0.21, c1: 0.80, r0: 0.35, r1: 0.66, arch: 1.2 },
    sedan:  { roof: 35, glass: 12, c0: 0.21, c1: 0.80, r0: 0.35, r1: 0.66, arch: 1.16 },
    van:    { roof: 42, glass: 16, c0: 0.10, c1: 0.92, r0: 0.16, r1: 0.78, arch: 1.12 },
    coupe:  { roof: 32, glass: 11, c0: 0.21, c1: 0.78, r0: 0.35, r1: 0.64, arch: 1.18 },
    muscle: { roof: 33, glass: 11, c0: 0.20, c1: 0.79, r0: 0.34, r1: 0.65, arch: 1.24 },
    limo:   { roof: 34, glass: 11, c0: 0.14, c1: 0.86, r0: 0.24, r1: 0.76, arch: 1.14 },
    sport:  { roof: 32, glass: 11, c0: 0.20, c1: 0.77, r0: 0.34, r1: 0.63, arch: 1.2 },
    ghost:  { roof: 32, glass: 11, c0: 0.20, c1: 0.77, r0: 0.34, r1: 0.63, arch: 1.3 }
  };

  function shadeHex(hex, f) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return '#888888';
    var r = parseInt(h.slice(0, 2), 16);
    var g = parseInt(h.slice(2, 4), 16);
    var b = parseInt(h.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return '#888888';
    function ch(v) {
      v = Math.round(Math.max(0, Math.min(255, v)));
      var s = v.toString(16);
      return s.length === 1 ? '0' + s : s;
    }
    if (f < 0) {
      var k = 1 + f;
      return '#' + ch(r * k) + ch(g * k) + ch(b * k);
    }
    return '#' + ch(r + (255 - r) * f) + ch(g + (255 - g) * f) + ch(b + (255 - b) * f);
  }

  /* Side-view car. x,y is the ground point under the middle. face < 0 points left.
     extras.yaw (or extras.angle) is radians off pure side; the wheel ellipse narrows with it. */
  function paintCar(ctx, id, x, y, face, extras) {
    var c = CARS[id];
    if (!c || !ctx) return;
    extras = extras || {};
    var sc = extras.scale || 1;
    var bob = extras.bob || 0;
    var w = c.len;
    var tail = -w / 2;
    var nose = w / 2;
    var pf = CAR_PROFILE[id] || CAR_PROFILE.sedan;
    var bodyCol = extras.paint || c.body;
    var tires = extras.tires || 0;
    var engine = extras.engine || 0;
    var rim = extras.rims || '';
    var kit = extras.kit || '';
    var spoiler = extras.spoiler || '';
    var hood = extras.hood || '';
    var tint = extras.tint || '';
    var neon = extras.neon || '';
    var wide = kit === 'wide' || kit === 'race' || kit === 'boss';
    var yaw = 0;
    if (typeof extras.yaw === 'number') yaw = extras.yaw;
    else if (typeof extras.angle === 'number') yaw = extras.angle;
    else if (typeof extras.view === 'number') yaw = extras.view;
    var squash = Math.max(0.18, Math.min(1, Math.abs(Math.cos(yaw))));
    var rad = 6.3 + tires * 0.7;
    var cy = -rad;
    var rearCx = tail + w * 0.16 + rad;
    var frontCx = nose - w * 0.18 - rad;
    var yRoof = -pf.roof;
    var yBelt = -(pf.roof - pf.glass);
    var rocker = -4.6;
    var wind = tail + w * pf.c0;
    var rearGlass = tail + w * pf.c1;
    var roofA = tail + w * pf.r0;
    var roofB = tail + w * pf.r1;
    var archK = pf.arch * (wide ? 1.14 : 1);
    var lightX = face < 0 ? 1 : -1;
    var neonCol = neon === 'cyan' ? '#00e5ff' : neon === 'magenta' ? '#ff2a8a' : neon === 'amber' ? '#ffb020' : neon === 'green' ? '#39ff88' : '';
    /* Inboard of both tires, plus a little air so the glow does not climb the rubber. */
    var neonPad = 2.6;
    var neonL = rearCx + rad + neonPad;
    var neonR = frontCx - rad - neonPad;
    if (neonR < neonL + 8) {
      neonL = rearCx + rad + 1.2;
      neonR = frontCx - rad - 1.2;
    }
    var neonCx = (neonL + neonR) * 0.5;
    /* Hood, roof, and deck are level with each other. The windshield and
       the rear pillar meet those surfaces, and the glass is that opening.
       A van keeps its roof to the back. Parts use the hood, the lid, the
       arch, and the rocker — the same edges as the body. */
    var archTop = cy - rad * archK;
    var wedge = id === 'van' ? 3.4 : (id === 'sport' || id === 'ghost' ? 2.0 : 1.2);
    var hoodLine = yBelt + wedge;
    var deckY = id === 'van' ? yRoof : (yBelt + 1.7);
    var crownLimit = archTop - 2;
    if (hoodLine > crownLimit) hoodLine = crownLimit;
    if (deckY > crownLimit && id !== 'van') deckY = crownLimit;
    var roofY = yRoof + 0.65;
    if (id === 'van') deckY = roofY;
    var cowlX = rearGlass - 1.1;
    var roofNX = roofB;
    var roofTX = roofA;
    var rearX = wind + 0.5;
    function along(x0, y0, x1, y1, y) {
      var dy = y1 - y0;
      if (Math.abs(dy) < 0.01) return x1;
      return x0 + (x1 - x0) * ((y - y0) / dy);
    }
    var beltN = along(cowlX, hoodLine, roofNX, roofY, yBelt);
    var beltT = along(roofTX, roofY, rearX, deckY, yBelt);
    /* Flat hood from the nose to the windshield. Flat lid from the rear
       pillar to the tail lamp. A van lid is the back of the roof. */
    var hoodTip = nose - Math.max(4.2, w * 0.05);
    var hoodCowl = cowlX - 0.45;
    if (hoodCowl > hoodTip - 6) hoodCowl = hoodTip - 6;
    var lidY = id === 'van' ? roofY : deckY;
    var lidL = id === 'van' ? (tail + 7) : (tail + 8.4);
    var lidR = id === 'van' ? (tail + 7 + Math.max(12, w * 0.18)) : (rearX - 1.7);
    if (lidR < lidL + 6.5) lidL = lidR - 6.5;
    if (id !== 'van' && lidL < tail + 7.4) lidL = tail + 7.4;
    var yNose = hoodLine + (rocker - hoodLine) * 0.42;
    var yDeck = id === 'van' ? (roofY + (rocker - roofY) * 0.4) : (deckY + (rocker - deckY) * 0.42);
    var flareBulge = 0;
    if (wide) {
      flareBulge = kit === 'boss' ? 2.7 : (kit === 'race' ? 2.2 : 1.85);
      var flareRoom = archTop - Math.min(hoodLine, id === 'van' ? yBelt : deckY) - 1.1;
      if (flareBulge > flareRoom) flareBulge = Math.max(1.05, flareRoom);
    }

    function stripeInk(hex) {
      var h = String(hex || '').replace('#', '');
      if (h.length !== 6) return '#f4efe8';
      var r = parseInt(h.slice(0, 2), 16);
      var g = parseInt(h.slice(2, 4), 16);
      var b = parseInt(h.slice(4, 6), 16);
      if (isNaN(r) || isNaN(g) || isNaN(b)) return '#f4efe8';
      return ((r * 299 + g * 587 + b * 114) / 1000) > 150 ? '#1a1a1a' : '#f4efe8';
    }

    function archEnds(cx, archR) {
      var dy = rocker - cy;
      var dx = Math.sqrt(Math.max(1, archR * archR - dy * dy));
      return { dx: dx, a0: Math.atan2(dy, -dx), a1: Math.atan2(dy, dx) };
    }

    function traceBody() {
      var archR = rad * archK;
      var box = id === 'van';
      function cut(cx) {
        var a = archEnds(cx, archR);
        ctx.lineTo(cx - a.dx, rocker);
        ctx.arc(cx, cy, archR, a.a0, a.a1, false);
      }
      ctx.beginPath();
      ctx.moveTo(tail + (box ? 3 : 2.2), rocker);
      cut(rearCx);
      cut(frontCx);
      if (box) {
        ctx.lineTo(nose - 5, rocker);
        ctx.quadraticCurveTo(nose + 0.5, rocker, nose - 0.2, (rocker + hoodLine) * 0.5);
        ctx.quadraticCurveTo(nose + 0.3, hoodLine + 2.1, nose - 2.2, hoodLine);
        ctx.lineTo(cowlX, hoodLine);
        ctx.lineTo(roofNX, roofY);
        ctx.lineTo(tail + 5, roofY);
        ctx.quadraticCurveTo(tail + 0.5, roofY + 1.2, tail + 1.3, (roofY + rocker) * 0.38);
        ctx.quadraticCurveTo(tail - 0.3, rocker, tail + 3, rocker);
      } else {
        ctx.lineTo(nose - 7.2, rocker);
        ctx.quadraticCurveTo(nose + 0.6, rocker + 0.15, nose + 0.2, (rocker + hoodLine) * 0.5);
        ctx.quadraticCurveTo(nose + 0.4, hoodLine + 2.2, nose - 2.5, hoodLine);
        ctx.lineTo(cowlX, hoodLine);
        ctx.lineTo(roofNX, roofY);
        ctx.lineTo(roofTX, roofY);
        ctx.lineTo(rearX, deckY);
        ctx.lineTo(tail + 7.2, deckY);
        ctx.quadraticCurveTo(tail + 0.4, deckY + 1.5, tail + 0.5, (deckY + rocker) * 0.46);
        ctx.quadraticCurveTo(tail - 0.6, rocker - 0.2, tail + 2.2, rocker);
      }
      ctx.closePath();
    }

    function traceGlass() {
      ctx.beginPath();
      ctx.moveTo(beltN - 0.35, yBelt - 0.3);
      ctx.lineTo(roofNX - 1.35, roofY + 1.85);
      ctx.lineTo(roofTX + 1.35, roofY + 1.85);
      ctx.lineTo(beltT + 0.35, yBelt - 0.3);
      ctx.closePath();
    }

    function ring(outer, inner, col) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, outer, 0, Math.PI * 2, false);
      ctx.arc(0, 0, inner, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
    }

    function hubCap(col, hi, hr, spin) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, rad * hr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hi;
      ctx.beginPath();
      ctx.arc(lightX * rad * 0.025, -rad * 0.03, rad * hr * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shadeHex(col, -0.35);
      var i;
      for (i = 0; i < 5; i++) {
        var a = -Math.PI / 2 + spin * 0.15 + i * Math.PI * 2 / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rad * hr * 0.52, Math.sin(a) * rad * hr * 0.52, Math.max(0.35, rad * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function spoke(spin, i, n, reach, half, col, hi, inner) {
      ctx.save();
      ctx.rotate(spin + i * Math.PI * 2 / n);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-half * 0.42, rad * inner);
      ctx.lineTo(-half, rad * reach);
      ctx.quadraticCurveTo(0, rad * (reach + 0.045), half, rad * reach);
      ctx.lineTo(half * 0.42, rad * inner);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hi;
      ctx.beginPath();
      ctx.moveTo(-half * 0.06, rad * (inner + 0.06));
      ctx.lineTo(-half * 0.32, rad * reach * 0.9);
      ctx.lineTo(half * 0.05, rad * reach * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /* Dark tire, lighter sidewall, drilled disc, caliper, then the rim. */
    function paintWheel(cx) {
      var spin = extras.moving ? ((extras.tick || 0) * 8) : 0;
      var i;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(squash, 1);

      ctx.fillStyle = '#0a0a0a';
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      ring(rad, rad * 0.9, '#050505');
      ring(rad * 0.9, rad * 0.62, '#8d8d8d');
      ring(rad * 0.86, rad * 0.8, '#c4c4c4');
      ring(rad * 0.68, rad * 0.62, '#3a3a3a');
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = Math.max(0.7, rad * 0.06);
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.78, Math.PI * 1.05, Math.PI * 1.7);
      ctx.stroke();
      ctx.fillStyle = '#07080a';
      ctx.beginPath();
      ctx.arc(0, rad * 0.02, rad * 0.6, 0, Math.PI * 2);
      ctx.fill();

      var dg = ctx.createRadialGradient(lightX * rad * 0.08, -rad * 0.08, rad * 0.05, 0, 0, rad * 0.56);
      dg.addColorStop(0, '#f2f5f8');
      dg.addColorStop(0.45, '#b4bcc6');
      dg.addColorStop(1, '#5a626a');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#12161c';
      for (i = 0; i < 10; i++) {
        ctx.save();
        ctx.rotate(spin * 0.55 + i * Math.PI / 5);
        ctx.beginPath();
        ctx.ellipse(0, rad * 0.42, rad * 0.045, rad * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = '#dfe5ec';
      ctx.lineWidth = Math.max(0.4, rad * 0.04);
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#4e565e';
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.2, 0, Math.PI * 2);
      ctx.fill();

      /* Open faces show the caliper behind the spokes. A dish, a deep lip,
         and stock steel cover it, so it is not painted on those faces. */
      var openFace = rim === 'mesh' || rim === 'five' || rim === 'chrome' || rim === 'gold';
      if (openFace) {
        ctx.save();
        ctx.rotate(lightX * 0.55);
        ctx.scale(0.72, 0.72);
        ctx.fillStyle = '#8f1f1f';
        ctx.beginPath();
        ctx.moveTo(-rad * 0.22, -rad * 0.58);
        ctx.quadraticCurveTo(-rad * 0.32, -rad * 0.4, -rad * 0.16, -rad * 0.34);
        ctx.lineTo(rad * 0.16, -rad * 0.34);
        ctx.quadraticCurveTo(rad * 0.32, -rad * 0.4, rad * 0.22, -rad * 0.58);
        ctx.quadraticCurveTo(0, -rad * 0.66, -rad * 0.22, -rad * 0.58);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e07064';
        ctx.beginPath();
        ctx.moveTo(-rad * 0.12, -rad * 0.54);
        ctx.quadraticCurveTo(0, -rad * 0.6, rad * 0.12, -rad * 0.52);
        ctx.lineTo(rad * 0.07, -rad * 0.42);
        ctx.lineTo(-rad * 0.07, -rad * 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (rim === 'dish') {
        var dish = ctx.createRadialGradient(lightX * rad * 0.08, -rad * 0.1, rad * 0.04, 0, 0, rad * 0.52);
        dish.addColorStop(0, '#6a7078');
        dish.addColorStop(0.55, '#c8ced6');
        dish.addColorStop(1, '#f7f8fb');
        ctx.fillStyle = dish;
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.52, 0, Math.PI * 2);
        ctx.fill();
        ring(rad * 0.52, rad * 0.46, '#ffffff');
        hubCap('#e4e6ec', '#ffffff', 0.16, spin);
      } else if (rim === 'mesh') {
        ring(rad * 0.7, rad * 0.64, '#c5ccd4');
        for (i = 0; i < 16; i++) spoke(spin, i, 16, 0.66, Math.max(0.28, rad * 0.035), '#9aa3ad', '#f4f7fb', 0.16);
        for (i = 0; i < 16; i++) spoke(spin + Math.PI / 16, i, 16, 0.66, Math.max(0.22, rad * 0.028), '#6e767e', '#dfe6ee', 0.16);
        hubCap('#5c646c', '#ffffff', 0.13, spin);
      } else if (rim === 'five') {
        ring(rad * 0.7, rad * 0.64, '#2a2a2a');
        for (i = 0; i < 5; i++) spoke(spin, i, 5, 0.66, Math.max(0.7, rad * 0.11), '#1a1a1a', '#c8c8ce', 0.16);
        hubCap('#e8c040', '#fff1a8', 0.16, spin);
      } else if (rim === 'deep') {
        ring(rad * 0.74, rad * 0.6, '#f4f5f8');
        ring(rad * 0.6, rad * 0.54, '#1a1c22');
        ctx.fillStyle = '#0c0e12';
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.52, 0, Math.PI * 2);
        ctx.fill();
        for (i = 0; i < 5; i++) spoke(spin, i, 5, 0.5, Math.max(0.45, rad * 0.07), '#f7f7fb', '#ffffff', 0.16);
        hubCap('#111111', '#f7f7fb', 0.13, spin);
      } else if (rim === 'chrome') {
        ring(rad * 0.7, rad * 0.64, '#ffffff');
        for (i = 0; i < 7; i++) spoke(spin, i, 7, 0.66, Math.max(0.32, rad * 0.045), '#f4f6fa', '#ffffff', 0.18);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = Math.max(0.5, rad * 0.05);
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.58, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        hubCap('#d5dae2', '#ffffff', 0.15, spin);
      } else if (rim === 'gold') {
        ring(rad * 0.7, rad * 0.64, '#e8c040');
        for (i = 0; i < 18; i++) spoke(spin, i, 18, 0.66, Math.max(0.22, rad * 0.026), '#e8c040', '#fff1a8', 0.15);
        hubCap('#6a4a10', '#fff1a8', 0.14, spin);
      } else {
        ctx.fillStyle = '#8d949e';
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.7, 0, Math.PI * 2, false);
        for (i = 0; i < 8; i++) {
          var a = spin - Math.PI / 2 + i * Math.PI / 4;
          var hx = Math.cos(a) * rad * 0.46;
          var hy = Math.sin(a) * rad * 0.46;
          ctx.moveTo(hx + rad * 0.1, hy);
          ctx.arc(hx, hy, rad * 0.1, 0, Math.PI * 2, true);
        }
        ctx.fill('evenodd');
        ring(rad * 0.7, rad * 0.63, '#d5dbe3');
        hubCap('#4a515a', '#eef2f6', 0.16, spin);
      }

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.96, Math.PI * 1.12, Math.PI * 1.55);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.98, 0.25, Math.PI - 0.25, false);
      ctx.arc(0, 0, rad * 0.74, Math.PI - 0.25, 0.25, true);
      ctx.fill();
      ctx.restore();
    }

    function paintWindowHead(spr, px, py, ww, hh) {
      if (!spr || !spr.width || !G.Avatar || !G.Avatar.metrics) return;
      var box = G.Avatar.metrics(spr, 1).src(18, 6, 28, 28);
      ctx.save();
      traceGlass();
      ctx.clip();
      ctx.beginPath();
      ctx.rect(px, py, ww, hh);
      ctx.clip();
      ctx.imageSmoothingEnabled = spr.height > 90;
      ctx.drawImage(spr, box.x, box.y, box.w, box.h, px, py - hh * 0.2, ww, hh * 1.6);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + bob));
    if (face < 0) ctx.scale(-1, 1);
    if (sc !== 1) ctx.scale(sc, sc);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(-lightX * w * 0.05, 4.2, w * 0.42, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(-lightX * w * 0.02, 2.3, w * 0.32, 2.15, 0, 0, Math.PI * 2);
    ctx.fill();
    if (neonCol) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = neonCol;
      ctx.beginPath();
      ctx.ellipse(neonCx, 3.0, Math.max(4, (neonR - neonL) * 0.46), 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function well(cx) {
      ctx.fillStyle = '#07080c';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 0.6, rad * archK * 0.96, rad * archK * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    well(rearCx);
    well(frontCx);

    traceBody();
    var grad = ctx.createLinearGradient(0, yRoof - 2, 0, 2);
    grad.addColorStop(0, shadeHex(bodyCol, id === 'beater' ? 0.1 : 0.42));
    grad.addColorStop(0.28, shadeHex(bodyCol, id === 'beater' ? 0.02 : 0.12));
    grad.addColorStop(0.62, bodyCol);
    grad.addColorStop(1, shadeHex(bodyCol, -0.38));
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    traceBody();
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(tail - 2, -7.2, w + 4, 10);
    var shine = ctx.createLinearGradient(tail + lightX * 10, yRoof - 2, nose - lightX * 6, rocker);
    shine.addColorStop(0, 'rgba(255,255,255,' + (id === 'beater' ? 0.04 : 0.16) + ')');
    shine.addColorStop(0.42, 'rgba(255,255,255,0)');
    shine.addColorStop(1, 'rgba(0,0,0,0.2)');
    ctx.fillStyle = shine;
    ctx.fillRect(tail - 6, yRoof - 6, w + 14, rocker - yRoof + 10);
    ctx.fillStyle = 'rgba(255,255,255,' + (id === 'beater' ? 0.07 : 0.2) + ')';
    ctx.beginPath();
    ctx.moveTo(roofTX + 1.2, roofY + 0.35);
    ctx.lineTo(roofNX - 1.2, roofY + 0.35);
    ctx.lineTo(roofNX - 1.2, roofY + 2.4);
    ctx.lineTo(roofTX + 1.2, roofY + 2.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,' + (id === 'beater' ? 0.12 : 0.32) + ')';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(hoodCowl + 1.2, hoodLine + 0.4);
    ctx.lineTo(Math.max(hoodCowl + 4, hoodTip - 3), hoodLine + 0.32);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,' + (id === 'beater' ? 0.04 : 0.08) + ')';
    ctx.beginPath();
    ctx.ellipse((roofA + roofB) * 0.5, (yRoof + yBelt) * 0.5, (roofB - roofA) * 0.42, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    if (id === 'beater') {
      ctx.fillStyle = '#6a3a28';
      ctx.beginPath();
      ctx.ellipse(rearCx + rad * 1.3, yBelt + 5, 6.5, 2.6, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a4038';
      ctx.beginPath();
      ctx.ellipse(frontCx - rad * 0.2, hoodLine + 4.2, 4.2, 1.8, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    function seam(x0, y0, x1, y1) {
      ctx.strokeStyle = shadeHex(bodyCol, -0.48);
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      ctx.moveTo(x0 + lightX * 0.45, y0 - 0.55);
      ctx.lineTo(x1 + lightX * 0.45, y1 - 0.55);
      ctx.stroke();
    }
    var doorN = (id === 'coupe' || id === 'muscle' || id === 'sport' || id === 'ghost') ? 1 : (id === 'limo' ? 3 : 2);
    var gapL = rearCx + rad * 0.85;
    var gapR = frontCx - rad * 0.85;
    var di;
    for (di = 1; di < doorN; di++) {
      var sx = gapL + (gapR - gapL) * di / doorN;
      seam(sx, yBelt + 0.3, sx, rocker + 0.8);
    }
    if (doorN === 1) seam((rearCx + frontCx) * 0.42, yBelt + 0.4, (rearCx + frontCx) * 0.42, rocker + 0.7);
    ctx.strokeStyle = shadeHex(bodyCol, 0.1);
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(rearCx + rad * 1.05, yBelt + 4.2);
    ctx.lineTo(frontCx - rad * 1.05, yBelt + 4.2);
    ctx.stroke();
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(beltT + 0.8, yBelt);
    ctx.lineTo(beltN - 0.8, yBelt);
    ctx.stroke();
    if (id === 'muscle') {
      ctx.strokeStyle = shadeHex(bodyCol, -0.4);
      ctx.lineWidth = 0.7;
      var gill;
      for (gill = 0; gill < 3; gill++) {
        ctx.beginPath();
        ctx.moveTo(frontCx - rad * 0.2, yBelt + 3.2 + gill * 1.5);
        ctx.lineTo(frontCx - rad * 1.15, yBelt + 4.4 + gill * 1.5);
        ctx.stroke();
      }
    }
    if (id === 'sport' || id === 'ghost') {
      ctx.fillStyle = shadeHex(bodyCol, -0.22);
      ctx.beginPath();
      ctx.ellipse(rearCx + rad * 1.35, yBelt + 5.2, 3.2, 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#12141a';
      ctx.beginPath();
      ctx.ellipse(rearCx + rad * 1.7, yBelt + 5.2, 1.5, 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    function contact(cx) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(cx, 1.3, rad * 0.82, 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    contact(rearCx);
    contact(frontCx);
    var bayL = rearCx + rad + 1.6;
    var bayR = frontCx - rad - 1.6;
    if (bayR > bayL + 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse((bayL + bayR) * 0.5 - lightX * 1.2, 1.65, (bayR - bayL) * 0.42, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    paintWheel(rearCx);
    paintWheel(frontCx);

    function paintFlare(cx) {
      var archR = rad * archK;
      var bulge = flareBulge;
      var inner = archEnds(cx, archR);
      var outer = archEnds(cx, archR + bulge);
      ctx.beginPath();
      ctx.arc(cx, cy, archR + bulge, outer.a0, outer.a1, false);
      ctx.arc(cx, cy, archR, inner.a1, inner.a0, true);
      ctx.closePath();
      var fg = ctx.createLinearGradient(cx, cy - archR, cx, rocker);
      fg.addColorStop(0, shadeHex(bodyCol, 0.32));
      fg.addColorStop(0.5, bodyCol);
      fg.addColorStop(1, shadeHex(bodyCol, -0.3));
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = shadeHex(bodyCol, -0.45);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(cx, cy, archR + bulge - 0.25, outer.a0, outer.a1, false);
      ctx.stroke();
      ctx.strokeStyle = shadeHex(bodyCol, 0.45);
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.arc(cx, cy, archR + 0.7, outer.a0 + 0.15, (outer.a0 + outer.a1) * 0.5, false);
      ctx.stroke();
    }
    function stockArch(cx) {
      var archR = rad * archK;
      var a = archEnds(cx, archR);
      ctx.strokeStyle = shadeHex(bodyCol, -0.42);
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.arc(cx, cy, archR, a.a0, a.a1, false);
      ctx.stroke();
      ctx.strokeStyle = shadeHex(bodyCol, 0.34);
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.arc(cx, cy, archR - 0.85, a.a0 + 0.12, a.a1 - 0.08, false);
      ctx.stroke();
    }
    if (wide) {
      paintFlare(rearCx);
      paintFlare(frontCx);
    } else {
      stockArch(rearCx);
      stockArch(frontCx);
    }

    ctx.fillStyle = shadeHex(bodyCol, -0.18);
    ctx.beginPath();
    ctx.moveTo(nose - 4.4, hoodLine + 0.55);
    ctx.quadraticCurveTo(nose - 0.2, hoodLine + 1.8, nose - 0.15, (hoodLine + rocker) * 0.5);
    ctx.quadraticCurveTo(nose - 1.3, rocker + 0.25, nose - 6.4, rocker + 0.2);
    ctx.lineTo(nose - 6.8, rocker - 0.15);
    ctx.quadraticCurveTo(nose - 7.4, (hoodLine + rocker) * 0.55, nose - 5, hoodLine + 1.3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = shadeHex(bodyCol, 0.38);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(nose - 6.2, hoodLine + 2.2);
    ctx.quadraticCurveTo(nose - 0.5, hoodLine + 3.1, nose - 0.7, (hoodLine + rocker) * 0.42);
    ctx.stroke();

    if (id === 'van') {
      ctx.fillStyle = shadeHex(bodyCol, -0.22);
      ctx.beginPath();
      ctx.moveTo(tail + 5.2, roofY + 0.45);
      ctx.lineTo(tail + 1.5, roofY + 2.2);
      ctx.lineTo(tail + 1.7, rocker + 0.35);
      ctx.lineTo(tail + 5.6, rocker + 0.25);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = shadeHex(bodyCol, -0.22);
      ctx.beginPath();
      ctx.moveTo(tail + 6.6, deckY + 0.45);
      ctx.quadraticCurveTo(tail + 0.5, deckY + 1.3, tail + 0.7, (deckY + rocker) * 0.42);
      ctx.quadraticCurveTo(tail + 0.9, rocker + 0.2, tail + 7, rocker + 0.15);
      ctx.lineTo(tail + 7.4, deckY + 0.55);
      ctx.closePath();
      ctx.fill();
    }

    var fasciaTop = hoodLine + (rocker - hoodLine) * 0.2;
    var fasciaBot = hoodLine + (rocker - hoodLine) * 0.7;
    var slot;
    var slotN = id === 'van' ? 2 : (id === 'muscle' || id === 'sport' || id === 'ghost' ? 4 : 3);
    var slotSpan = Math.max(2.2, fasciaBot - fasciaTop);
    ctx.fillStyle = '#101218';
    for (slot = 0; slot < slotN; slot++) {
      var slotY = fasciaTop + (slot + 0.25) * (slotSpan / slotN);
      if (slotY > rocker - 1.4) break;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(nose - 2.55, slotY, 3.4, Math.max(0.65, slotSpan / slotN * 0.38), 0.3) : ctx.rect(nose - 2.55, slotY, 3.4, 0.85);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(nose - 2.35, slotY, 3, 0.22);
      ctx.fillStyle = '#101218';
    }

    var lamp = ctx.createRadialGradient(nose - 2.2, yNose - 0.35, 0.2, nose - 1.4, yNose, 2.2);
    lamp.addColorStop(0, '#fffef8');
    lamp.addColorStop(0.4, '#ffe7a4');
    lamp.addColorStop(1, '#b8893a');
    ctx.fillStyle = shadeHex(bodyCol, -0.4);
    ctx.beginPath();
    ctx.ellipse(nose - 1.35, yNose, 2.7, 1.7, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e4e8ee';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.ellipse(nose - 1.5, yNose - 0.05, 2.15, 1.28, 0.06, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.ellipse(nose - 1.55, yNose - 0.08, 1.75, 1.02, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffef8';
    ctx.beginPath();
    ctx.ellipse(nose - 2.15, yNose - 0.42, 0.4, 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.5;
    var beam = ctx.createRadialGradient(nose - 1.4, yNose - 0.1, 0.2, nose + 0.8, yNose, 4.6);
    beam.addColorStop(0, 'rgba(255, 248, 220, 0.95)');
    beam.addColorStop(0.4, 'rgba(255, 214, 130, 0.35)');
    beam.addColorStop(1, 'rgba(255, 200, 110, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.ellipse(nose + 0.6, yNose, 3.6, 1.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    var tailLamp = ctx.createRadialGradient(tail + 1.3, yDeck - 0.4, 0.2, tail + 2, yDeck, 2);
    tailLamp.addColorStop(0, '#ffd0d0');
    tailLamp.addColorStop(0.45, '#ff2a2a');
    tailLamp.addColorStop(1, '#6a1014');
    ctx.fillStyle = '#2a0c0c';
    ctx.beginPath();
    ctx.ellipse(tail + 2.05, yDeck, 2.45, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tailLamp;
    ctx.beginPath();
    ctx.ellipse(tail + 1.95, yDeck - 0.1, 1.85, 1.02, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff0f0';
    ctx.beginPath();
    ctx.ellipse(tail + 1.25, yDeck - 0.42, 0.36, 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.45;
    var tailGlow = ctx.createRadialGradient(tail + 1.7, yDeck - 0.1, 0.2, tail + 0.5, yDeck, 3.8);
    tailGlow.addColorStop(0, 'rgba(255, 80, 80, 0.95)');
    tailGlow.addColorStop(0.45, 'rgba(255, 30, 40, 0.35)');
    tailGlow.addColorStop(1, 'rgba(180, 10, 20, 0)');
    ctx.fillStyle = tailGlow;
    ctx.beginPath();
    ctx.ellipse(tail + 0.8, yDeck, 3.1, 1.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    traceGlass();
    var glassGrad = ctx.createLinearGradient(wind, yRoof, rearGlass, yBelt);
    glassGrad.addColorStop(0, shadeHex(c.glass, 0.35));
    glassGrad.addColorStop(0.45, c.glass);
    glassGrad.addColorStop(1, shadeHex(c.glass, -0.28));
    ctx.fillStyle = glassGrad;
    ctx.fill();
    ctx.save();
    traceGlass();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.beginPath();
    ctx.moveTo(roofTX + 2.2, roofY + 2.5);
    ctx.lineTo(roofTX + 7.5, roofY + 3.3);
    ctx.lineTo(beltT + 3.2, yBelt - 1.5);
    ctx.lineTo(beltT + 1.8, yBelt - 1.1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(roofTX + 2.4, roofY + 2.15);
    ctx.lineTo(roofNX - 2.2, roofY + 2.05);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.moveTo(beltN - 1, yBelt - 0.6);
    ctx.lineTo(beltT + 1, yBelt - 0.6);
    ctx.lineTo(beltT + 0.4, yBelt - 2.1);
    ctx.lineTo(beltN - 0.4, yBelt - 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#14161c';
    ctx.lineWidth = 1.25;
    traceGlass();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 0.45;
    traceGlass();
    ctx.stroke();
    if (id === 'sedan' || id === 'beater' || id === 'limo' || id === 'van') {
      var pillars = id === 'limo' ? 2 : 1;
      var pi;
      for (pi = 1; pi <= pillars; pi++) {
        var px = wind + (rearGlass - wind) * pi / (pillars + 1);
        ctx.fillStyle = shadeHex(bodyCol, -0.25);
        ctx.fillRect(px, yRoof + 2.6, 1.7, yBelt - yRoof - 3.6);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(px, yRoof + 2.6, 0.45, yBelt - yRoof - 3.6);
      }
    }
    if (tint === 'light') {
      ctx.save();
      ctx.globalAlpha = 0.28;
      traceGlass();
      ctx.fillStyle = '#1a2834';
      ctx.fill();
      ctx.restore();
    }

    var glassX = wind + 2;
    var glassY = yRoof + 3;
    var glassW = Math.max(8, rearGlass - wind - 4);
    var glassH = Math.max(5, yBelt - yRoof - 4);
    var seatW = Math.max(4, glassW * 0.42);
    var seatH = Math.max(4, glassH - 1);
    if (extras.driverHead) paintWindowHead(extras.driverHead, glassX, glassY, seatW, seatH);
    else if (extras.driver) {
      ctx.fillStyle = extras.driver;
      ctx.fillRect(glassX + 1, glassY + 1, 5, 5);
      ctx.fillStyle = '#1a120c';
      ctx.fillRect(glassX + 2, glassY + 2, 1.4, 1.4);
    }
    if (extras.passengerHead) paintWindowHead(extras.passengerHead, glassX + glassW - seatW, glassY, seatW, seatH);
    else if (extras.passenger) {
      ctx.fillStyle = extras.passenger;
      ctx.fillRect(glassX + glassW - 6, glassY + 1, 4, 4);
      ctx.fillStyle = '#1a120c';
      ctx.fillRect(glassX + glassW - 5, glassY + 2, 1.2, 1.2);
    }
    if (tint === 'smoke' || tint === 'limo') {
      ctx.save();
      ctx.globalAlpha = tint === 'limo' ? 0.78 : 0.5;
      traceGlass();
      ctx.fillStyle = '#07080c';
      ctx.fill();
      ctx.restore();
    }

    var mx = beltN - 0.3;
    var my = yBelt + 0.35;
    ctx.strokeStyle = shadeHex(bodyCol, -0.3);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(beltN - 1.1, yBelt + 0.1);
    ctx.lineTo(mx, my);
    ctx.stroke();
    ctx.fillStyle = shadeHex(bodyCol, -0.12);
    ctx.beginPath();
    ctx.ellipse(mx + 1.4, my, 2.2, 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9ec8d8';
    ctx.beginPath();
    ctx.ellipse(mx + 1.7, my, 1.05, 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(mx + 1.3, my - 0.25, 0.3, 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    function doorHandle(hx) {
      ctx.fillStyle = shadeHex(bodyCol, -0.35);
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(hx, yBelt + 4.2, 3.4, 1.15, 0.45) : ctx.rect(hx, yBelt + 4.2, 3.4, 1.15);
      ctx.fill();
      ctx.fillStyle = shadeHex(bodyCol, 0.4);
      ctx.fillRect(hx + 0.3, yBelt + 4.3, 2.6, 0.35);
    }
    doorHandle((rearCx + frontCx) * 0.5 - 1);
    if (id === 'sedan' || id === 'beater' || id === 'limo' || id === 'van') doorHandle(rearCx + rad * 1.1);

    var hoodSpan = Math.abs(hoodTip - hoodCowl);
    var hoodMid = (hoodTip + hoodCowl) * 0.5;
    var mountY = (kit === 'boss' && id !== 'van') ? (lidY - 1.65) : lidY;

    if (hood === 'stripe') {
      var ink = stripeInk(bodyCol);
      var bandY = yBelt + (rocker - yBelt) * 0.38;
      var bandH = Math.max(2.4, (rocker - yBelt) * 0.18);
      ctx.save();
      traceBody();
      ctx.clip();
      ctx.fillStyle = ink;
      ctx.fillRect(tail + 4, bandY, w - 8, bandH);
      ctx.fillStyle = ink === '#1a1a1a' ? 'rgba(255,255,255,0.38)' : 'rgba(0,0,0,0.3)';
      ctx.fillRect(tail + 4, bandY, w - 8, 0.45);
      ctx.restore();
    } else if (hood === 'vents') {
      function vent(vx) {
        if (vx < hoodCowl + 1.8 || vx > hoodTip - 1.8) return;
        ctx.fillStyle = '#07080c';
        ctx.beginPath();
        ctx.moveTo(vx - 2.25, hoodLine + 0.08);
        ctx.lineTo(vx - 2, hoodLine + 1.6);
        ctx.lineTo(vx + 2, hoodLine + 1.6);
        ctx.lineTo(vx + 2.25, hoodLine + 0.08);
        ctx.closePath();
        ctx.fill();
        var s;
        for (s = 0; s < 3; s++) {
          ctx.fillStyle = s === 1 ? shadeHex(bodyCol, 0.45) : shadeHex(bodyCol, -0.05);
          ctx.fillRect(vx - 1.7, hoodLine + 0.32 + s * 0.4, 3.4, 0.16);
        }
      }
      var ventGap = Math.min(3.3, hoodSpan * 0.16);
      vent(hoodMid - ventGap);
      vent(hoodMid + ventGap);
    } else if (hood === 'scoop') {
      var scoopHalf = Math.min(4.4, Math.max(2.6, hoodSpan * 0.2));
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(hoodMid - lightX * 0.8, hoodLine + 1.05, scoopHalf + 0.5, 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shadeHex(bodyCol, -0.16);
      ctx.beginPath();
      ctx.moveTo(hoodMid - scoopHalf, hoodLine + 0.05);
      ctx.quadraticCurveTo(hoodMid - scoopHalf * 0.55, hoodLine - 2.7, hoodMid, hoodLine - 2.85);
      ctx.quadraticCurveTo(hoodMid + scoopHalf * 0.7, hoodLine - 2.2, hoodMid + scoopHalf * 0.9, hoodLine + 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0c0e12';
      ctx.beginPath();
      ctx.ellipse(hoodMid + scoopHalf * 0.42, hoodLine - 0.35, 1.7, 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shadeHex(bodyCol, 0.48);
      ctx.beginPath();
      ctx.ellipse(hoodMid - scoopHalf * 0.15, hoodLine - 1.7, 1.6, 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (kit === 'lip' || kit === 'race' || kit === 'boss') {
      var deep = kit === 'boss';
      var frontArch = archEnds(frontCx, rad * archK + flareBulge);
      var lipInner = frontCx + frontArch.dx + 0.2;
      var lipTip = nose - 4.6;
      if (lipTip < lipInner + 4) lipTip = lipInner + 4;
      var blade = deep ? 2.15 : 1.55;
      var lipBot = rocker + blade;
      if (lipBot > -0.45) lipBot = -0.45;
      ctx.fillStyle = '#101114';
      ctx.beginPath();
      ctx.moveTo(lipInner, rocker + 0.1);
      ctx.lineTo(lipTip, rocker + 0.25);
      ctx.lineTo(lipTip + 0.7, lipBot);
      ctx.lineTo(lipInner + 0.4, rocker + (lipBot - rocker) * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5a6068';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(lipInner + 0.6, rocker + 0.45);
      ctx.lineTo(lipTip + 0.15, rocker + (lipBot - rocker) * 0.5);
      ctx.stroke();
      ctx.fillStyle = '#2c3138';
      ctx.beginPath();
      ctx.moveTo(lipTip - 0.2, rocker + 0.3);
      ctx.lineTo(lipTip + 0.65, rocker + 0.55);
      ctx.lineTo(lipTip + 0.55, lipBot);
      ctx.lineTo(lipTip - 0.35, lipBot - 0.25);
      ctx.closePath();
      ctx.fill();
      if (kit === 'race' || kit === 'boss') {
        var canardY = hoodLine + 1.05;
        ctx.fillStyle = shadeHex(bodyCol, -0.2);
        ctx.beginPath();
        ctx.moveTo(nose - 5.8, canardY);
        ctx.lineTo(nose - 2.5, canardY - 0.15);
        ctx.lineTo(nose - 2.9, canardY + 1.15);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#16181c';
        ctx.beginPath();
        ctx.moveTo(nose - 4.6, canardY + 0.2);
        ctx.lineTo(nose - 3.1, canardY + 0.12);
        ctx.lineTo(nose - 3.35, canardY + 0.9);
        ctx.closePath();
        ctx.fill();
      }
    }
    var skirtBot = rocker + 2.05;
    if (kit === 'skirts' || wide) {
      var skirtRad = rad * archK + flareBulge;
      var skirtRear = archEnds(rearCx, skirtRad);
      var skirtFront = archEnds(frontCx, skirtRad);
      var skirtL = rearCx + skirtRear.dx + 0.15;
      var skirtR = frontCx - skirtFront.dx - 0.15;
      var skirtTop = rocker - 0.3;
      if (skirtBot > -0.5) skirtBot = -0.5;
      if (skirtR > skirtL + 3) {
        ctx.fillStyle = '#121418';
        ctx.beginPath();
        ctx.moveTo(skirtL, skirtBot);
        ctx.lineTo(skirtL + 0.8, skirtTop);
        ctx.lineTo(skirtR - 0.8, skirtTop);
        ctx.lineTo(skirtR, skirtBot);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#8a9098';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(skirtL + 1.2, skirtTop + 0.45);
        ctx.lineTo(skirtR - 1.2, skirtTop + 0.45);
        ctx.stroke();
      }
    }
    var diffBot = rocker + 2.85;
    if (diffBot > -0.45) diffBot = -0.45;
    if (kit === 'race' || kit === 'boss') {
      var fins = kit === 'boss' ? 4 : 3;
      var fin;
      var diffL = tail + 2.8;
      var diffR = rearCx - rad * 0.92;
      var diffCap = tail + (kit === 'boss' ? 16 : 13);
      if (diffR > diffCap) diffR = diffCap;
      var diffDy = (rocker + 0.12) - cy;
      var diffHalf = Math.abs(diffDy) >= rad ? 0 : Math.sqrt(Math.max(0, rad * rad - diffDy * diffDy));
      var diffLimit = rearCx - diffHalf - 2.1;
      if (diffR > diffLimit) diffR = diffLimit;
      if (diffR < diffL + 5) diffR = Math.min(diffL + 5, diffLimit);
      var diffTop = rocker + 0.12;
      ctx.fillStyle = '#0e1014';
      ctx.beginPath();
      ctx.moveTo(diffL, diffBot);
      ctx.lineTo(diffR, diffBot);
      ctx.lineTo(diffR - 0.6, diffTop);
      ctx.lineTo(diffL + 0.7, diffTop);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#4a5058';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(diffL + 1, diffTop + 0.4);
      ctx.lineTo(diffR - 1, diffTop + 0.4);
      ctx.stroke();
      for (fin = 0; fin < fins; fin++) {
        var fx = diffL + 1.4 + fin * ((diffR - diffL - 2.8) / fins);
        ctx.fillStyle = fin % 2 ? '#2a3038' : '#14181e';
        ctx.beginPath();
        ctx.moveTo(fx, diffBot + 0.08);
        ctx.lineTo(fx + 0.3, diffTop + 0.28);
        ctx.lineTo(fx + 1.25, diffTop + 0.28);
        ctx.lineTo(fx + 1, diffBot + 0.08);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (kit === 'boss' && id !== 'van') {
      ctx.fillStyle = shadeHex(bodyCol, -0.08);
      ctx.beginPath();
      ctx.moveTo(lidL + 0.45, lidY + 0.05);
      ctx.lineTo(lidR - 0.45, lidY + 0.05);
      ctx.lineTo(lidR - 0.85, lidY - 1.65);
      ctx.lineTo(lidL + 0.85, lidY - 1.65);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1a1c22';
      ctx.fillRect(lidL + 1.2, lidY - 1.3, Math.max(3, lidR - lidL - 2.4), 0.55);
    }

    var lidSpan = Math.max(4, lidR - lidL);
    if (spoiler === 'lip') {
      var bladeW = Math.max(5, Math.min(lidSpan * 0.72, lidSpan - 0.6));
      var bladeX = lidL + 0.15;
      ctx.fillStyle = '#101010';
      ctx.beginPath();
      ctx.moveTo(bladeX, mountY + 0.05);
      ctx.lineTo(bladeX + bladeW, mountY + 0.05);
      ctx.lineTo(bladeX + bladeW - 0.25, mountY - 1.9);
      ctx.lineTo(bladeX + 0.3, mountY - 1.75);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5a5a5a';
      ctx.fillRect(bladeX + 0.45, mountY - 1.75, bladeW - 1.05, 0.42);
    } else if (spoiler === 'duck') {
      ctx.fillStyle = shadeHex(bodyCol, -0.18);
      ctx.beginPath();
      ctx.moveTo(lidL + 0.35, mountY - 2.45);
      ctx.quadraticCurveTo(lidL + lidSpan * 0.42, mountY - 1.05, lidR - 0.3, mountY + 0.05);
      ctx.lineTo(lidL + 1.05, mountY + 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.moveTo(lidL + 0.85, mountY - 1.85);
      ctx.quadraticCurveTo(lidL + lidSpan * 0.4, mountY - 0.7, lidR - 0.7, mountY);
      ctx.lineTo(lidL + 1.45, mountY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = shadeHex(bodyCol, 0.4);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(lidL + 0.7, mountY - 1.9);
      ctx.quadraticCurveTo(lidL + lidSpan * 0.38, mountY - 0.75, lidR - 0.85, mountY - 0.05);
      ctx.stroke();
    } else if (spoiler === 'wing' || spoiler === 'tall') {
      var tallWing = spoiler === 'tall';
      var chord = tallWing ? 4.2 : 2.3;
      var planeY = tallWing ? (roofY - 2.6) : (mountY - 3.5);
      if (planeY + chord > mountY - 0.55) planeY = mountY - chord - 0.55;
      var planeL = lidL - 0.2;
      var planeR = lidR;
      function strut(sx) {
        var foot = mountY + 0.02;
        var head = planeY + chord * 0.7;
        ctx.fillStyle = '#1c1e24';
        ctx.beginPath();
        ctx.moveTo(sx, foot);
        ctx.lineTo(sx + 0.7, foot);
        ctx.lineTo(sx + 0.58, head);
        ctx.lineTo(sx + 0.1, head);
        ctx.closePath();
        ctx.fill();
      }
      strut(lidL + lidSpan * 0.28);
      strut(lidL + lidSpan * 0.66);
      ctx.fillStyle = '#3a404a';
      ctx.beginPath();
      ctx.moveTo(planeL, planeY + chord * 0.42);
      ctx.lineTo(planeR, planeY + 0.15);
      ctx.lineTo(planeR, planeY + chord * 0.72);
      ctx.lineTo(planeL, planeY + chord);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f4f7fb';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(planeL + 0.3, planeY + chord * 0.48);
      ctx.lineTo(planeR - 0.3, planeY + 0.28);
      ctx.stroke();
      function endplate(px) {
        ctx.fillStyle = '#14161c';
        ctx.fillRect(px, planeY - 0.2, 0.85, chord + 0.55);
      }
      endplate(planeL - 0.8);
      endplate(planeR - 0.05);
    }
    if (spoiler) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.ellipse((lidL + lidR) * 0.5 - lightX * 0.5, mountY + 0.45, Math.max(3.2, (lidR - lidL) * 0.26), 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function exhaust(ex, ey) {
      ctx.fillStyle = '#2a2a2a';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 2.1, 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0e0e0e';
      ctx.beginPath();
      ctx.ellipse(ex + 0.35, ey + 0.25, 1.05, 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6a6a72';
      ctx.beginPath();
      ctx.ellipse(ex - 0.3, ey - 0.25, 0.4, 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    /* Widest point of the rear tire. Cans stay behind it. */
    var rearRubber = rearCx - rad - 1.25;
    function canX(x) {
      if (x + 2.15 > rearRubber) x = rearRubber - 2.15;
      if (x < tail + 2.2) x = tail + 2.2;
      return x;
    }
    var exY = (kit === 'race' || kit === 'boss') ? (diffBot - 0.15) : (rocker + 1.65);
    if (exY > -0.7) exY = -0.7;
    if (engine >= 1) exhaust(canX(tail + 3.8), exY);
    if (engine >= 2) {
      exhaust(canX(tail + 7.2), exY);
      if (hood !== 'scoop') {
        ctx.fillStyle = shadeHex(bodyCol, -0.12);
        ctx.beginPath();
        ctx.moveTo(hoodMid - 4.2, hoodLine + 0.08);
        ctx.quadraticCurveTo(hoodMid - 1.6, hoodLine - 1.65, hoodMid, hoodLine - 1.8);
        ctx.quadraticCurveTo(hoodMid + 2.2, hoodLine - 1.4, hoodMid + 4.3, hoodLine + 0.06);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shadeHex(bodyCol, 0.4);
        ctx.beginPath();
        ctx.ellipse(hoodMid - 0.6, hoodLine - 1.15, 1.5, 0.26, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (engine >= 3) {
      var pipeY = Math.min(exY + 0.1, -0.9);
      var pipeDy = pipeY - cy;
      var pipeHalf = Math.abs(pipeDy) >= rad ? 0 : Math.sqrt(Math.max(0, rad * rad - pipeDy * pipeDy));
      var clearX = rearCx - pipeHalf - 3.2;
      var fromX = canX(tail + (engine >= 2 ? 7.2 : 3.8));
      var tipX = clearX - 2.3;
      if (tipX > fromX + 5.2) {
        ctx.save();
        ctx.strokeStyle = '#2a2a2a';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(fromX + 1.6, exY);
        ctx.quadraticCurveTo((fromX + tipX) * 0.5, pipeY + 0.35, tipX - 1.8, pipeY);
        ctx.stroke();
        ctx.restore();
        exhaust(tipX, pipeY);
      }
    }

    if (neonCol) {
      var tubeY = (kit === 'skirts' || wide) ? (skirtBot + 0.85) : (rocker + 1.9);
      if (tubeY > -0.85) tubeY = -0.85;
      var tubeL = neonL;
      var tubeR = neonR;
      ctx.save();
      ctx.strokeStyle = neonCol;
      ctx.lineCap = 'butt';
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(tubeL, tubeY);
      ctx.quadraticCurveTo(neonCx, Math.min(-0.35, tubeY + 1.05), tubeR, tubeY);
      ctx.stroke();
      ctx.globalAlpha = 0.95;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.strokeStyle = '#f7fbff';
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 0.4;
      ctx.stroke();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = neonCol;
      ctx.beginPath();
      ctx.ellipse(neonCx, 2.4, Math.max(3.5, (tubeR - tubeL) * 0.38), 2.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (extras.moving) {
      var puff = Math.floor((extras.tick || 0) * 12) % 3;
      ctx.save();
      ctx.globalAlpha = 0.22 + puff * 0.08;
      ctx.fillStyle = '#c8c8d0';
      ctx.beginPath();
      ctx.ellipse(tail - 3 - puff * 3, -4 - puff, 2.2 + puff * 0.4, 1.6 + puff * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function formatHour(h, minute) {
    var hh = Math.floor(h);
    if (hh < 0) hh = 0;
    hh = hh % 24;
    var mm = Math.floor(minute || 0);
    if (mm < 0) mm = 0;
    if (mm > 59) mm = 59;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return pad(hh) + ':' + pad(mm);
  }

  /* Sunday is index 0. day % 7 keeps the old Monday-start names on the same day numbers. */
  function weekday(day) {
    return WEEKLY[Math.max(1, day) % 7];
  }

  function repName(cred) {
    var name = REP_TIERS[0][1];
    var i;
    for (i = 0; i < REP_TIERS.length; i++) {
      if (cred >= REP_TIERS[i][0]) name = REP_TIERS[i][1];
    }
    return name;
  }

  function roll(arr) {
    return arr[0] + Math.floor(Math.random() * (arr[1] - arr[0] + 1));
  }

  function enemyName(entry) {
    var key = entry;
    if (entry && typeof entry === 'object') key = entry.key || entry.id;
    var src = ENEMIES[key];
    return (src && src.name) || key || 'Someone';
  }

  function enemyUnit(entry) {
    var key = entry;
    var over = null;
    if (entry && typeof entry === 'object') {
      over = entry;
      key = entry.key || entry.id;
    }
    var src = ENEMIES[key];
    if (!src) src = ENEMIES.mugger;
    var guns = {
      gangbanger: 'pistol',
      dealer: 'pistol',
      beatcop: 'pistol',
      sergeant: 'pistol',
      hitman: 'pistol',
      rival_lt: 'smg',
      detective: 'pistol',
      swat: 'rifle',
      reyes: 'pistol',
      rival_boss: 'shotgun',
      mrgray: 'pistol',
      viktor: 'smg',
      doyle: 'pistol',
      widow: 'rifle',
      salvatore: 'pistol'
    };
    var unit = {
      key: key,
      name: src.name,
      hp: src.hp,
      maxHp: src.hp,
      dmg: src.dmg.slice(),
      xp: src.xp,
      loot: src.loot.slice(),
      heat: src.heat,
      cop: !!src.cop,
      boss: !!src.boss,
      gun: src.gun || guns[key] || (src.cop ? 'pistol' : ''),
      guard: false
    };
    if (over && typeof over.hp === 'number') {
      unit.hp = Math.max(1, Math.round(over.hp));
      unit.maxHp = unit.hp;
    }
    if (over && over.dmg && over.dmg.length >= 2) {
      unit.dmg = [over.dmg[0], over.dmg[1]];
    }
    return unit;
  }

  G.World = {
    REP_TIERS: REP_TIERS,
    PRODUCTS: PRODUCTS,
    POOL: POOL,
    SLOTS: SLOTS,
    WHEEL_ORDER: WHEEL_ORDER,
    WHEEL_RED: WHEEL_RED,
    WEAPONS: WEAPONS,
    ARMOR: ARMOR,
    AMMO: AMMO,
    GUN_MODS: GUN_MODS,
    GUN_MOD_CAP: GUN_MOD_CAP,
    THROWABLES: THROWABLES,
    ABILITIES: ABILITIES,
    COMBAT_PERKS: COMBAT_PERKS,
    PERKS: PERKS,
    CONSUMABLES: CONSUMABLES,
    ENEMIES: ENEMIES,
    STORY: STORY,
    TERRITORIES: TERRITORIES,
    BUSINESSES: BUSINESSES,
    CREW: CREW,
    ROBBERIES: ROBBERIES,
    WEEKLY: WEEKLY,
    STREET_NPCS: STREET_NPCS,
    SCOUT_LINES: SCOUT_LINES,
    STREET_LOOKS: STREET_LOOKS,
    CARS: CARS,
    RACE: RACE,
    CUSTOMS: CUSTOMS,
    carLook: carLook,
    carPace: carPace,
    paintCar: paintCar,
    formatHour: formatHour,
    weekday: weekday,
    repName: repName,
    roll: roll,
    enemyName: enemyName,
    enemyUnit: enemyUnit
  };
})(window.Glaia = window.Glaia || {});
