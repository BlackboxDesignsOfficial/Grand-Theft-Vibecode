/* Glaia - catalog.js
 * Data only: slots, colourways, item templates, shops and base-look options.
 * Items are generated as template x colourway, so adding one template line
 * with five colourways adds five buyable items.
 */
(function (G) {
  'use strict';

  /* Draw order, back to front. Base parts are interleaved in avatar.js. */
  /* Each accessory has its own slot so they can all be worn together. */
  var SLOTS = [
    { id: 'back', name: 'Back' },
    { id: 'pack', name: 'Pack' },

    { id: 'shoes', name: 'Shoes' },
    { id: 'spur', name: 'Spurs' },
    { id: 'bottom', name: 'Bottoms' },
    { id: 'knee', name: 'Knee' },
    { id: 'garter', name: 'Thigh' },
    { id: 'socks', name: 'Socks' },
    { id: 'anklet', name: 'Anklet' },
    { id: 'belt', name: 'Belt' },
    { id: 'top', name: 'Tops' },
    { id: 'braces', name: 'Braces' },
    { id: 'outer', name: 'Outerwear' },
    { id: 'pin', name: 'Pin' },
    { id: 'holster', name: 'Holster' },
    { id: 'sash', name: 'Sash' },
    { id: 'shoulder', name: 'Shoulder' },
    { id: 'armlet', name: 'Armlet' },
    { id: 'armband', name: 'Arm' },
    { id: 'gloves', name: 'Gloves' },
    { id: 'wrist', name: 'Wrist' },
    { id: 'watch', name: 'Watch' },
    { id: 'ring', name: 'Ring' },
    { id: 'neck', name: 'Neck' },
    { id: 'tie', name: 'Tie' },
    { id: 'chain', name: 'Chain' },
    { id: 'cheeks', name: 'Cheeks' },
    { id: 'scar', name: 'Scar' },
    { id: 'brow', name: 'Brow' },
    { id: 'ears', name: 'Ears' },
    { id: 'glasses', name: 'Eyes' },
    { id: 'patch', name: 'Patch' },
    { id: 'nose', name: 'Nose' },
    { id: 'lip', name: 'Lip' },
    { id: 'mouth', name: 'Mouth' },
    { id: 'cover', name: 'Cover' },
    { id: 'clip', name: 'Clip' },
    { id: 'hat', name: 'Hat' },

    { id: 'phones', name: 'Phones' },

    { id: 'visor', name: 'Visor' },
    { id: 'hand', name: 'Held' }
  ];

  var COLORWAYS = {
    cherry: { name: 'Cherry',  a: '#d94a5a', b: '#f5e6d0', mult: 1 },
    ocean:  { name: 'Ocean',   a: '#3a7bd5', b: '#e8f1ff', mult: 1 },
    moss:   { name: 'Moss',    a: '#5b8c4a', b: '#e9dfb8', mult: 1 },
    plum:   { name: 'Plum',    a: '#7b4a9e', b: '#f0d9ff', mult: 1 },
    sun:    { name: 'Sunbeam', a: '#f0b93a', b: '#7a4a1a', mult: 1 },
    ink:    { name: 'Ink',     a: '#2f3140', b: '#c94a6a', mult: 1 },
    snow:   { name: 'Snow',    a: '#eef0f4', b: '#6a7ba8', mult: 1 },
    peach:  { name: 'Peach',   a: '#f4a58a', b: '#fff4e0', mult: 1 },
    denim:  { name: 'Denim',   a: '#4d6fa8', b: '#c9a86a', mult: 1 },
    mint:   { name: 'Mint',    a: '#7fd1b0', b: '#2f6a58', mult: 1 },
    rust:   { name: 'Rust',    a: '#b5522a', b: '#f3d2b4', mult: 1 },
    navy:   { name: 'Navy',    a: '#243656', b: '#d5deee', mult: 1 },
    olive:  { name: 'Olive',   a: '#6a7040', b: '#e6dcb0', mult: 1 },
    cream:  { name: 'Cream',   a: '#f3ead6', b: '#8a6a48', mult: 1 },
    wine:   { name: 'Wine',    a: '#7a2438', b: '#f0c8c4', mult: 1 },
    khaki:  { name: 'Khaki',   a: '#c2a56a', b: '#3e321c', mult: 1 },
    grey:   { name: 'Grey',    a: '#8b919a', b: '#2c3138', mult: 1 },
    /* Chain slot only. Cloth never uses these names. */
    silver:   { name: 'Silver',        a: '#9aa3b2', b: '#f7f9fc', mult: 2.2, rare: true, metal: 'silver' },
    gold:     { name: 'Gold',          a: '#c98418', b: '#fff1b0', mult: 2.4, rare: true, metal: 'gold' },
    platinum: { name: 'Platinum',      a: '#d5dbe3', b: '#ffffff', mult: 2.8, rare: true, metal: 'platinum' },
    sice:     { name: 'Silver Iced',   a: '#9aa3b2', b: '#d7f3ff', mult: 3.2, rare: true, metal: 'silver', iced: true },
    gice:     { name: 'Gold Iced',     a: '#c98418', b: '#fff6d0', mult: 3.4, rare: true, metal: 'gold', iced: true },
    pice:     { name: 'Platinum Iced', a: '#d5dbe3', b: '#eaf6ff', mult: 3.6, rare: true, metal: 'platinum', iced: true },
    /* Stones on earrings, watches and rings. Not a chain finish. */
    ice:    { name: 'Iced', a: '#f4f8ff', b: '#7ecbff', mult: 3.2, rare: true, iced: true },
    /* Watch cases. Not a chain finish, so the metal flag stays off. */
    steel:  { name: 'Steel', a: '#c5ced8', b: '#1c2430', mult: 2.2, rare: true },
    rose:   { name: 'Rose',  a: '#c47b62', b: '#3a221c', mult: 2.5, rare: true }
  };

  /* Every chain template uses this list and nothing else. */
  var CHAIN_FINISHES = 'silver gold platinum sice gice pice';

  /* id, display name, slot, base price, colourways */
  var TEMPLATES = [
    ['tee',          'Tee',            'top',    60,  'snow cherry ocean moss ink sun navy cream'],
    ['stripetee',    'Striped Tee',    'top',    90,  'snow cherry ocean ink navy'],
    ['hoodie',       'Hoodie',         'top',    180, 'ink plum moss peach snow navy grey'],
    ['tank',         'Tank Top',       'top',    50,  'snow cherry mint sun grey'],
    ['blouse',       'Puff Blouse',    'top',    150, 'snow peach plum mint wine cream'],
    ['sweater',      'Knit Sweater',   'top',    160, 'sun moss cherry plum navy cream'],
    ['jacket',       'Jacket',         'outer',  260, 'ink denim cherry navy'],
    ['vest',         'Vest',           'outer',  120, 'ink moss sun khaki'],
    ['coat',         'Belted Coat',    'outer',  380, 'ink peach plum navy'],
    ['cardigan',     'Cardigan',       'outer',  200, 'peach mint snow sun'],
    ['jeans',        'Jeans',          'bottom', 140, 'denim ink snow moss navy'],
    ['shorts',       'Shorts',         'bottom', 70,  'denim peach ink mint khaki'],
    ['skirt',        'Pleated Skirt',  'bottom', 110, 'cherry ink plum ocean mint wine'],
    ['cargo',        'Cargo Pants',    'bottom', 170, 'moss ink sun olive khaki'],
    ['maxi',         'Maxi Skirt',     'bottom', 190, 'plum ocean peach wine'],
    ['sneakers',     'Sneakers',       'shoes',  120, 'cherry snow ink ocean mint navy'],
    ['boots',        'Tall Boots',     'shoes',  220, 'ink sun cherry navy'],
    ['maryjanes',    'Mary Janes',     'shoes',  140, 'ink cherry snow'],
    ['slippers',     'Fluffy Slippers','shoes',  90,  'peach mint plum'],
    ['beanie',       'Beanie',         'hat',    90,  'cherry ocean moss sun ink'],
    ['cap',          'Ball Cap',       'hat',    80,  'ocean cherry ink moss'],
    ['tophat',       'Top Hat',        'hat',    300, 'ink plum navy'],
    ['flowercrown',  'Flower Crown',   'clip',   200, 'peach cherry sun', 'topknot ribbon'],
    ['bigbow',       'Big Bow',        'clip',   130, 'cherry ocean peach ink'],
    ['roundglasses', 'Round Specs',    'glasses',150, 'ink grey cherry'],
    ['shades',       'Shades',         'glasses',180, 'ink ocean cherry grey'],
    ['eyepatch',     'Eyepatch',       'patch',  160, 'ink plum cherry'],
    ['mask',         'Cloth Mask',     'mouth',  90,  'snow ink peach mint'],
    ['scarf',        'Scarf',          'neck',   120, 'cherry ocean moss sun plum'],
    ['bowtie',       'Bow Tie',        'tie',    80,  'cherry ink ocean sun'],
    ['pendant',      'Pendant',        'chain',  260, CHAIN_FINISHES, 'ribbon glass'],
    ['choker',       'Bell Choker',    'neck',   110, 'ink cherry plum ice'],
    ['cape',         'Cape',           'back',   500, 'cherry ink ocean navy'],
    ['balloon',      'Balloon',        'hand',   70,  'cherry ocean sun mint plum'],
    ['lollipop',     'Lollipop',       'hand',   60,  'cherry mint sun peach'],
    ['plushie',      'Bear Plushie',   'hand',   300, 'sun peach mint snow'],
    ['crop',         'Crop Top',       'top',    70,  'snow cherry mint sun peach', 'threadbare'],
    ['sailor',       'Sailor Top',     'top',    170, 'ocean snow cherry ink', 'threadbare'],
    ['tunic',        'Long Tunic',     'top',    140, 'moss peach sun ink', 'threadbare'],
    ['dress',        'Party Dress',    'top',    280, 'cherry plum peach mint wine', 'threadbare'],
    ['apron',        'Shop Apron',     'outer',  110, 'mint peach snow sun', 'threadbare'],
    ['kimono',       'Kimono',         'outer',  420, 'cherry plum ocean navy cream', 'threadbare'],
    ['varsity',      'Varsity Jacket', 'outer',  300, 'ink cherry ocean denim', 'threadbare'],
    ['leggings',     'Leggings',       'bottom', 100, 'ink plum moss snow', 'hemline'],
    ['heels',        'Heels',          'shoes',  200, 'cherry ink navy peach', 'hemline'],
    ['sandals',      'Sandals',        'shoes',  80,  'sun peach mint snow', 'hemline'],
    ['loafers',      'Loafers',        'shoes',  160, 'ink sun denim', 'hemline'],
    ['beret',        'Beret',          'hat',    110, 'cherry plum ink ocean', 'topknot'],
    ['headphones',   'Headphones',     'phones', 190, 'ink ocean cherry plum', 'topknot'],
    ['piratehat',    'Pirate Hat',     'hat',    340, 'ink sun plum', 'topknot'],
    ['sunhat',       'Sun Hat',        'hat',    150, 'sun peach mint', 'ribbon'],
    ['daisy',        'Daisy Clip',     'clip',   70,  'peach sun cherry mint', 'ribbon'],
    ['freckles',     'Freckles',       'cheeks', 40,  'peach sun', 'topknot'],
    ['blushstick',   'Blush Stickers', 'cheeks', 50,  'cherry peach plum', 'topknot'],
    ['monocle',      'Monocle',        'glasses',220, 'ink grey', 'topknot'],
    ['earrings',     'Drop Earrings',  'ears',   180, 'ocean cherry ice grey', 'topknot glass'],
    ['necktie',      'Necktie',        'tie',    90,  'cherry ink ocean denim', 'curio'],
    ['pearls',       'Pearl Strand',   'neck',   480, 'snow peach cream mint', 'curio'],
    ['medal',        'Town Medal',     'chain',  360, CHAIN_FINISHES, 'curio ribbon'],
    ['lei',          'Flower Lei',     'neck',   140, 'peach cherry sun mint', 'ribbon'],
    ['backpack',     'Backpack',       'pack',   220, 'moss ink denim cherry', 'curio'],
    ['satchel',      'Satchel',        'pack',   180, 'sun ink moss', 'curio'],
    ['parasol',      'Parasol',        'hand',   160, 'cherry ocean peach mint', 'ribbon'],
    ['bouquet',      'Bouquet',        'hand',   130, 'cherry peach sun mint', 'ribbon'],
    ['sword',        'Practice Sword', 'hand',   380, 'ink grey', 'curio'],
    ['book',         'Storybook',      'hand',   90,  'plum ocean peach ink', 'curio'],
    ['coffee',       'Coffee Cup',     'hand',   40,  'sun ink peach', 'curio'],
    ['camera',       'Pocket Camera',  'hand',   340, 'ink snow ocean', 'curio'],
    ['tracksuit',    'Tracksuit',      'top',    220, 'ink cherry ocean navy', 'threadbare'],
    ['bandana',      'Bandana',        'hat',    80,  'ink cherry ocean sun', 'topknot'],
    ['grillz',       'Grillz',         'mouth',  400, 'sun ice grey', 'topknot'],
    ['goldchain',    'Curb Chain',     'chain',  520, CHAIN_FINISHES, 'ribbon glass'],
    ['ropechain',    'Rope Chain',     'chain',  460, CHAIN_FINISHES, 'glass ribbon'],
    ['cuban',        'Cuban Link',     'chain',  680, CHAIN_FINISHES, 'glass ribbon'],
    ['figaro',       'Figaro Chain',   'chain',  540, CHAIN_FINISHES, 'ribbon glass'],
    ['boxchain',     'Box Chain',      'chain',  400, CHAIN_FINISHES, 'glass ribbon'],
    ['knuckles',     'Brass Knuckles', 'hand',   150, 'ink khaki', 'ironmike'],
    ['switchblade',  'Switchblade',    'hand',   300, 'ink grey', 'ironmike'],
    ['pistol',       'Pistol',         'hand',   400, 'ink', 'ironmike'],
    ['machete',      'Machete',        'hand',   650, 'ink sun', 'ironmike'],
    ['bomber',       'Bomber Jacket',  'outer',  280, 'ink cherry denim moss', 'threadbare'],
    ['trackpants',   'Track Pants',    'bottom', 160, 'ink cherry ocean navy', 'hemline'],
    ['hightops',     'High Tops',      'shoes',  180, 'cherry ink snow ocean', 'hemline'],
    ['bucket',       'Bucket Hat',     'hat',    100, 'moss sun ink mint', 'topknot'],
    ['cigar',        'Cigar',          'mouth',  40,  'sun ink', 'curio'],
    ['cigarette',    'Cigarette',      'mouth',  20,  'snow ink peach', 'curio'],
    ['pipe',         'Smoking Pipe',   'mouth',  80,  'ink sun', 'curio'],
    ['blunt',        'Blunt',          'mouth',  30,  'moss sun ink', 'curio'],
    ['joint',        'Joint',          'mouth',  25,  'moss sun peach ink', 'curio'],
    ['cigarillo',    'Cigarillo',      'mouth',  35,  'sun ink', 'curio'],
    ['crackpipe',    'Crack Pipe',     'mouth',  90,  'snow ink grey', 'curio alley'],
    ['methpipe',     'Meth Pipe',      'mouth',  120, 'snow ink mint', 'curio alley'],
    ['vape',         'Vape Pen',       'mouth',  70,  'ink ocean mint grey', 'curio'],
    ['whiskey',      'Whiskey Glass',  'hand',   70,  'sun ink khaki', 'curio'],
    ['pinstripe',    'Pinstripe Jacket','top',   480, 'ink denim plum navy', 'silk'],
    ['trench',       'Trench Coat',    'outer',  640, 'ink denim plum grey', 'silk'],
    ['slacks',       'Dress Slacks',   'bottom', 260, 'ink denim plum', 'silk'],
    ['oxfords',      'Oxfords',        'shoes',  240, 'ink sun khaki', 'silk'],
    ['fedora',       'Fedora',         'hat',    220, 'ink plum sun', 'silk'],
    ['briefcase',    'Briefcase',      'hand',   300, 'ink sun denim', 'silk'],
    ['tennis',       'Tennis Bracelet','wrist',  900, 'snow grey ice', 'glass'],
    ['studs',        'Diamond Studs',  'ears',   700, 'snow ice grey', 'glass topknot'],
    ['pocketwatch',  'Pocket Watch',   'hand',   420, 'ink ice grey', 'glass'],
    ['rosary',       'Rosary',         'chain',  180, CHAIN_FINISHES, 'glass ribbon'],
    ['balaclava',    'Balaclava',      'cover',  160, 'ink moss grey', 'alley'],
    ['holster',      'Shoulder Holster','holster', 340, 'ink sun', 'alley'],
    ['dogtags',      'Dog Tags',       'chain',  140, CHAIN_FINISHES, 'alley ribbon'],
    ['duffel',       'Duffel Bag',     'pack',   260, 'moss ink denim', 'alley'],
    ['gloves',       'Driving Gloves', 'gloves', 120, 'ink sun', 'alley'],
    ['katana',       'Katana',         'hand',   1800, 'ink', 'alley'],
    ['rifle',        'Rifle',          'hand',   2200, 'ink', 'alley'],
    ['smg',          'SMG',            'hand',   1600, 'ink', 'alley'],
    ['nosering',     'Nose Ring',      'nose',   240, 'snow ice grey', 'glass'],
    ['lipring',      'Lip Ring',       'lip',    160, 'ink cherry grey', 'topknot'],
    ['wristwatch',   'Wrist Watch',    'watch',  520, 'ink snow ice grey', 'glass'],
    ['divewatch',    'Dive Watch',     'watch',  740, 'ink snow ice grey', 'glass'],
    ['lcdwatch',     'LCD Watch',      'watch',  280, 'ink snow grey', 'glass'],
    ['signetring',   'Signet Ring',    'ring',   640, 'ink ice grey', 'glass'],
    ['anklet',       'Anklet',         'anklet', 300, 'cherry snow ice', 'ribbon'],
    ['chainbelt',    'Chain Belt',     'belt',   280, 'ink sun khaki', 'curio'],
    ['armband',      'Arm Band',       'armband',140, 'ink cherry navy', 'alley'],
    ['visor',        'Visor',          'visor',  120, 'ink ocean cherry sun', 'topknot'],
    ['pauldron',     'Pauldron',       'shoulder',360, 'ink denim grey', 'ribbon'],
    ['kneestrap',    'Knee Strap',     'knee',   90,  'ink moss sun', 'hemline'],
    ['suspenders',  'Suspenders',     'braces', 90,  'ink cherry denim sun', 'threadbare'],
    ['bandolier',   'Bandolier',      'sash',   220, 'ink moss khaki', 'alley'],
    ['spurs',       'Boot Spurs',     'spur',   160, 'ink sun khaki', 'hemline'],
    ['scar',        'Old Scar',       'scar',   40,  'ink peach', 'topknot'],
    ['socks',       'Crew Socks',     'socks',  40,  'snow ink cherry denim', 'hemline'],
    ['garter',      'Thigh Band',     'garter', 70,  'ink cherry wine', 'hemline'],
    ['kneepad',     'Knee Pad',       'knee',   110, 'ink moss denim', 'hemline'],
    ['browbar',     'Brow Bar',       'brow',   80,  'ink snow grey', 'topknot'],
    ['hoops',       'Hoop Earrings',  'ears',   160, 'ink cherry ice grey', 'topknot glass'],
    ['lapel',       'Lapel Pin',      'pin',    140, 'ink cherry grey', 'ribbon'],
    ['armlet',      'Armlet',         'armlet', 180, 'ink denim grey', 'alley'],
    ['gown',        'Evening Gown',   'top',    860, 'ink plum wine navy', 'silk'],
    ['stilettos',   'Stilettos',      'shoes',  420, 'ink cherry wine', 'silk'],
    ['fascinator',  'Fascinator',     'hat',    380, 'ink plum cream', 'silk'],
    ['veil',        'Night Veil',     'cover',  240, 'ink plum grey', 'alley'],
    /* Ears sit on both racks. Light is top-left on every stone. */
    ['huggies',      'Huggie Hoops',   'ears',   220, 'ink cherry ice grey', 'topknot glass'],
    ['danglers',     'Dangler Charms', 'ears',   260, 'cherry ocean ice grey', 'topknot glass'],
    ['gauges',       'Ear Gauges',     'ears',   240, 'ink snow ice grey', 'topknot glass'],
    ['crossear',     'Cross Drops',    'ears',   280, 'ink snow ice grey', 'topknot glass'],
    ['spikes',       'Spike Studs',    'ears',   200, 'ink ice grey', 'topknot glass'],
    ['chandelier',   'Chandelier Drops','ears',  340, 'cherry ice grey', 'topknot glass'],
    ['cuffs',        'Ear Cuffs',      'ears',   210, 'ink ice grey', 'topknot glass'],
    ['pavestuds',    'Pave Studs',     'ears',   980, 'ice grey', 'glass topknot'],
    ['stonehoops',   'Stone Hoops',    'ears',   860, 'ice grey', 'glass topknot'],
    ['stonedrops',   'Stone Drops',    'ears',   920, 'ice grey', 'glass topknot'],
    ['stonecuban',   'Stone Cuban',    'chain',  1600,'sice gice pice', 'glass'],
    ['stonerope',    'Stone Rope',     'chain',  1400,'sice gice pice', 'glass'],
    ['stonegrill',   'Stone Grillz',   'mouth',  1200,'ice grey', 'glass topknot'],
    ['bezelwatch',   'Bezel Watch',    'watch',  1500,'ice grey', 'glass'],
    /* Helvetia, downtown. Geneva cases. They never land on the ward racks. */
    ['geneve',       'Geneve',         'watch',  2400, 'steel snow ink rose', 'helvetia'],
    ['alpine',       'Alpine',         'watch',  3200, 'steel ink navy rose', 'helvetia'],
    ['moonphase',    'Moonphase',      'watch',  4800, 'steel ink rose ice', 'helvetia'],
    ['chrono',       'Chronograph',    'watch',  4100, 'steel ink navy rose', 'helvetia'],
    ['tourbillon',   'Tourbillon',     'watch',  8600, 'steel rose ice', 'helvetia'],
    ['pavering',     'Pave Ring',      'ring',   1100,'ice grey', 'glass'],
    ['clusterpendant','Cluster Pendant','chain', 1300, CHAIN_FINISHES, 'glass'],
    ['stonetennis',  'Stone Tennis',   'wrist',  1700,'ice grey', 'glass'],
    ['stoneanklet',  'Stone Anklet',   'anklet', 900, 'ice grey', 'glass ribbon'],

    /* Ordinary street clothes and accessories. Male cut. */
    ['polo',         'Polo',           'top',    110, 'navy ink cherry cream khaki olive', 'threadbare'],
    ['henley',       'Henley',         'top',    90,  'ink grey cream navy moss', 'threadbare'],
    ['buttonup',     'Button-Up',      'top',    140, 'snow cream khaki navy denim', 'threadbare'],
    ['flannel',      'Flannel',        'outer',  190, 'navy rust olive wine cream', 'threadbare'],
    ['trucker',      'Trucker Jacket', 'outer',  280, 'denim ink navy', 'threadbare'],
    ['windbreaker',  'Windbreaker',    'outer',  240, 'navy ocean ink grey mint', 'threadbare'],
    ['chinos',       'Chinos',         'bottom', 150, 'khaki navy ink olive cream', 'hemline'],
    ['flatcap',      'Flat Cap',       'hat',    90,  'ink khaki navy grey', 'topknot'],
    ['wristband',    'Wristband',      'wrist',  40,  'ink cherry navy grey', 'topknot'],
    ['crossbody',    'Crossbody Bag',  'pack',   160, 'ink denim khaki moss', 'curio'],
    ['sweatshirt',   'Sweatshirt',     'top',    130, 'ink navy grey moss cream cherry', 'threadbare'],
    ['puffer',       'Puffer',         'outer',  320, 'ink navy olive grey', 'threadbare'],
    ['biker',        'Leather Jacket', 'outer',  360, 'ink wine grey', 'threadbare'],
    ['joggers',      'Joggers',        'bottom', 120, 'ink grey navy moss', 'hemline'],
    ['workboots',    'Work Boots',     'shoes',  200, 'ink khaki rust', 'hemline'],
    ['durag',        'Durag',          'hat',    60,  'ink cherry navy grey', 'topknot'],
    ['overalls',     'Overalls',       'outer',  240, 'denim ink khaki', 'threadbare'],
    /* Ordinary street clothes and accessories. Female cut. */
    ['cami',         'Cami',           'top',    70,  'snow cherry wine cream peach mint', 'threadbare'],
    ['wraptop',      'Wrap Top',       'top',    130, 'plum wine peach navy cream', 'threadbare'],
    ['turtleneck',   'Turtleneck',     'top',    140, 'ink navy cream wine grey', 'threadbare'],
    ['pencil',       'Pencil Skirt',   'bottom', 120, 'ink navy wine plum khaki', 'hemline'],
    ['culottes',     'Culottes',       'bottom', 140, 'khaki cream navy mint olive', 'hemline'],
    ['femmejeans',   'High-waist Jeans','bottom',160, 'denim ink navy snow', 'hemline'],
    ['femjacket',    'Denim Jacket',   'outer',  260, 'denim ink navy cream', 'threadbare'],
    ['flats',        'Ballet Flats',   'shoes',  110, 'ink peach cream wine', 'hemline'],
    ['headband',     'Headband',       'hat',    50,  'cherry navy cream wine mint', 'topknot'],
    ['scrunchie',    'Scrunchie',      'clip',   30,  'cherry peach mint cream wine', 'topknot'],
    ['tote',         'Tote Bag',       'hand',   80,  'cream navy ink khaki', 'ribbon'],
    ['bangle',       'Bangle',         'wrist',  70,  'cherry wine cream navy', 'topknot'],
    ['sling',        'Sling Bag',      'pack',   150, 'wine ink cream denim', 'curio'],
    ['sundress',     'Sundress',       'top',    160, 'peach cherry mint cream wine sun', 'threadbare'],
    ['peacoat',      'Peacoat',        'outer',  340, 'navy ink wine cream', 'threadbare'],
    ['ankleboots',   'Ankle Boots',    'shoes',  180, 'ink wine cream khaki', 'hemline'],
    ['jumpsuit',     'Jumpsuit',       'top',    220, 'ink navy denim khaki', 'threadbare'],
    ['miniskirt',    'Mini Skirt',     'bottom', 90,  'ink cherry wine denim khaki', 'hemline'],
    ['clutch',       'Clutch',         'hand',   140, 'ink wine cream navy', 'ribbon'],
    ['blazer',       'Blazer',         'outer',  280, 'ink navy wine cream grey', 'threadbare'],
    /* Shared rack. Both cuts buy it in two-player the same way they buy chains. */
    ['belt',         'Leather Belt',   'belt',   70,  'ink khaki navy', 'hemline curio'],
    /* Downtown only. Each piece lists its shop, so the ward racks never show it. */
    ['column',       'Column Gown',    'top',    1600, 'ink wine cream navy plum', 'maison'],
    ['sequin',       'Sequin Bustier', 'top',    980,  'wine cherry ink plum', 'maison'],
    ['opera',        'Opera Gloves',   'gloves', 420,  'ink cream wine', 'maison'],
    ['dinner',       'Dinner Jacket',  'outer',  1400, 'ink navy wine cream', 'vale'],
    ['pleats',       'Pleated Trousers','bottom',720,  'ink navy cream grey', 'vale'],
    ['patent',       'Patent Shoes',   'shoes',  640,  'ink navy wine', 'vale'],
    ['stole',        'Fur Stole',      'outer',  2200, 'cream snow ink', 'lumen'],
    ['cocktail',     'Cocktail Dress', 'top',    1200, 'cherry plum wine ink navy', 'lumen'],
    /* Sable, Harrow & Sons, Orchid. Bases sit above the first downtown racks. */
    ['bias',         'Bias Gown',      'top',    3400, 'ink wine cream navy plum', 'sable'],
    ['capelet',      'Silk Capelet',   'outer',  2400, 'ink cream wine plum', 'sable'],
    ['mules',        'Crystal Mules',  'shoes',  2200, 'ink wine cream', 'sable'],
    ['tailcoat',     'Tailcoat',       'outer',  4200, 'ink navy', 'harrow'],
    ['formal',       'Formal Trousers','bottom', 2600, 'ink navy cream grey', 'harrow'],
    ['homburg',      'Homburg',        'hat',    2400, 'ink navy cream', 'harrow'],
    ['brogue',       'Brogues',        'shoes',  2200, 'ink navy khaki', 'harrow'],
    ['shearling',    'Shearling Coat', 'outer',  3800, 'cream snow ink wine', 'orchid'],
    ['sheath',       'Sheath Dress',   'top',    3000, 'ink navy wine plum cream', 'orchid'],
    ['pillbox',      'Pillbox',        'hat',    2200, 'ink wine cream', 'orchid'],
    ['slingbacks',   'Slingbacks',     'shoes',  2600, 'ink cherry wine navy', 'orchid']
  ];

  /* male and female are separate cuts. either is the shared rack. */
  var WEAR = {
    tee: 'male', stripetee: 'male', hoodie: 'male', tank: 'male', sweater: 'male',
    jacket: 'male', vest: 'male', jeans: 'male', shorts: 'male', cargo: 'male',
    sneakers: 'male', boots: 'male', cap: 'male', tophat: 'male', shades: 'male',
    bowtie: 'male', necktie: 'male', tracksuit: 'male', bandana: 'male', grillz: 'male',
    knuckles: 'male', switchblade: 'male', pistol: 'male',
    machete: 'male', bomber: 'male', trackpants: 'male', hightops: 'male', bucket: 'male',
    cigar: 'male', whiskey: 'male', pinstripe: 'male', trench: 'male', slacks: 'male',
    oxfords: 'male', fedora: 'male', briefcase: 'male', balaclava: 'male', holster: 'male',
    duffel: 'male', gloves: 'male', signetring: 'male', chainbelt: 'male', armband: 'male',
    pauldron: 'male', suspenders: 'male', bandolier: 'male', spurs: 'male', loafers: 'male',
    varsity: 'male',
    polo: 'male', henley: 'male', buttonup: 'male', flannel: 'male', trucker: 'male',
    windbreaker: 'male', chinos: 'male', flatcap: 'male', wristband: 'male', crossbody: 'male',
    sweatshirt: 'male', puffer: 'male', biker: 'male', joggers: 'male', workboots: 'male',
    durag: 'male', overalls: 'male',
    blouse: 'female', cardigan: 'female', skirt: 'female', maxi: 'female',
    maryjanes: 'female', slippers: 'female', flowercrown: 'female',
    bigbow: 'female', choker: 'female', crop: 'female', sailor: 'female', dress: 'female',
    apron: 'female', kimono: 'female', leggings: 'female', heels: 'female', sandals: 'female',
    beret: 'female', sunhat: 'female', daisy: 'female',
    freckles: 'female', blushstick: 'female', pearls: 'female',
    lei: 'female', parasol: 'female', bouquet: 'female', anklet: 'female',
    garter: 'female', gown: 'female', stilettos: 'female',
    fascinator: 'female', veil: 'female',
    cami: 'female', wraptop: 'female', turtleneck: 'female', pencil: 'female',
    culottes: 'female', femmejeans: 'female', femjacket: 'female', flats: 'female',
    headband: 'female', scrunchie: 'female', tote: 'female', bangle: 'female', sling: 'female',
    sundress: 'female', peacoat: 'female', ankleboots: 'female', jumpsuit: 'female',
    miniskirt: 'female', clutch: 'female', blazer: 'female',
    column: 'female', sequin: 'female', opera: 'female', stole: 'female', cocktail: 'female',
    dinner: 'male', pleats: 'male', patent: 'male',
    bias: 'female', capelet: 'female', mules: 'female',
    tailcoat: 'male', formal: 'male', homburg: 'male', brogue: 'male',
    shearling: 'female', sheath: 'female', pillbox: 'female', slingbacks: 'female',
    /* both: listed on the male rack and the female rack. */
    earrings: 'both', studs: 'both', hoops: 'both',
    huggies: 'both', danglers: 'both', gauges: 'both', crossear: 'both',
    spikes: 'both', chandelier: 'both', cuffs: 'both',
    pavestuds: 'both', stonehoops: 'both', stonedrops: 'both',
    stonecuban: 'both', stonerope: 'both', stonegrill: 'both',
    bezelwatch: 'both', pavering: 'both', clusterpendant: 'both',
    geneve: 'both', alpine: 'both', moonphase: 'both', chrono: 'both', tourbillon: 'both',
    stonetennis: 'both', stoneanklet: 'both',
    pendant: 'both', medal: 'both', goldchain: 'both', ropechain: 'both',
    cuban: 'both', figaro: 'both', boxchain: 'both', rosary: 'both', dogtags: 'both',
    belt: 'both'
  };

  var WEARS = [
    { id: 'male', name: 'Male' },
    { id: 'female', name: 'Female' },
    { id: 'either', name: 'Either' }
  ];

  /* New Carthage high street. Kinds other than clothing shops open gameplay
     panels; clothing shops keep the wardrobe loop from Glaia. */
  var SHOPS = [
    {
      id: 'safehouse', name: 'Safehouse', keeper: 'You', kind: 'safehouse',
      greeting: 'Lock it behind you. Bed, closet, computer. The neighbors are nosy and one of them is a cop with a hobby and a scanner he don\'t know how to work.',
      slots: [], wall: '#3a2a32', trim: '#c9a86a', awning: '#8b1e1e', neon: '#ff2a2a', span: 300
    },
    {
      id: 'threadbare', name: "Vinnie's Threads", keeper: 'Vinnie',
      greeting: 'Vinnie. If it survives a week on this block I can move it. If it rips, bring it back and don\'t make it a whole thing with a speech and a bag.',
      slots: ['top', 'outer', 'braces'], wall: '#5a3030', trim: '#e8c9a0', awning: '#c9433f', neon: '#ff6644'
    },
    {
      id: 'convenience', name: 'Corner Convenience', keeper: 'Raj', kind: 'store',
      greeting: 'Raj. Bandages behind me, dogs are hot, nobody asks what is in them and everybody lies anyway. Feet out of the doorway, there is a line and a man in it.',
      slots: [], wall: '#2f4a3a', trim: '#d4e8c8', awning: '#f0c040', neon: '#00ff66'
    },
    {
      id: 'ironmike', name: "Iron Mike's", keeper: 'Mike', kind: 'guns',
      greeting: 'Mike. Cash on the counter. You point it, you own the hole and the paperwork is your problem. No layaway, no story, no fingerprints on the glass.',
      slots: [], wall: '#2a2a32', trim: '#8a8a98', awning: '#ffcc00', neon: '#ffcc00', span: 340
    },
    {
      id: 'hemline', name: 'Hemline & Heel', keeper: 'Oswin',
      greeting: 'Oswin. Stand straight. Your whole week is in that heel. We can still save the shoe if you stop dragging it like a bad marriage with a good lawyer.',
      slots: ['bottom', 'shoes', 'belt', 'knee', 'spur', 'socks', 'garter'], wall: '#2a3a58', trim: '#c8d8f0', awning: '#f0b93a', neon: '#00ccff'
    },
    {
      id: 'rustynail', name: 'The Rusty Nail', keeper: 'Dutch', kind: 'tavern',
      greeting: 'Dutch. Chair costs the buy-in. Hovering ain\'t a seat and the doorway ain\'t a windbreak. Drinks are at the bar and the bar got a man behind it.',
      slots: [], wall: '#4a2a1a', trim: '#c4a574', awning: '#ff8800', neon: '#ff8800', span: 340
    },
    {
      id: 'salon', name: 'The Look', keeper: 'Pip', salon: true,
      greeting: 'Pip. Sit. Hair and eyes. The decisions you walked in with are still yours, including the one from 1998 and the one you made in a mirror this morning.',
      slots: [], wall: '#4a2a40', trim: '#f0d0e0', awning: '#ff2a7a', neon: '#ff66aa'
    },
    {
      id: 'topknot', name: 'Shades & Lid', keeper: 'Greta',
      greeting: 'Greta. Hat first. A wrong hat is not saved by glasses, that is Hollywood nonsense and Hollywood is a town with better light. Tell me what you actually wear.',
      slots: ['hat', 'glasses', 'patch', 'mouth', 'cheeks', 'scar', 'brow', 'clip', 'phones', 'visor', 'ears', 'lip', 'wrist'], wall: '#1e3a2e', trim: '#c8e0b8', awning: '#d94a5a', neon: '#66ff99'
    },
    {
      id: 'bank', name: 'Bank of New Carthage', keeper: 'Ms. Cho', kind: 'bank', tall: true,
      greeting: 'Ms. Cho. Deposit, withdraw, or get out of the line. I don\'t ask where the money came from and you don\'t volunteer it, that is the whole treaty.',
      slots: [], wall: '#3a3a48', trim: '#e8d98a', awning: '#00ccff', neon: '#00ccff', span: 360
    },
    {
      id: 'hospital', name: "St. Mary's", keeper: 'Nurse Keene', kind: 'hospital',
      greeting: 'Keene. Sit down before you drip. We fix the wound, we don\'t ask who made it, and we don\'t take your side. Your side is always the same story anyway.',
      slots: [], wall: '#d8dce8', trim: '#ffffff', awning: '#ff2a2a', neon: '#ffffff', span: 340
    },
    {
      id: 'police', name: 'Precinct 12', keeper: 'Sgt. Hale', kind: 'police', tall: true,
      greeting: 'Hale. Clean or double. Cash shortens the file. Charm is worth nothing in here and a story is worth less than the paper it don\'t get written on.',
      slots: [], wall: '#1a2a48', trim: '#8ab4e8', awning: '#3a7bd5', neon: '#3a7bd5', span: 340
    },
    {
      id: 'ribbon', name: 'Gold & Thorn', keeper: 'Lila', exclusive: true,
      greeting: 'Lila. Tap the glass and you are not ready. Eyes on, wallet out, breathe on the outside of it like a grown man at a counter.',
      slots: ['hat', 'neck', 'chain', 'hand', 'clip', 'anklet', 'shoulder', 'pin'], wall: '#5a2040', trim: '#f0d0e0', awning: '#e8c040', neon: '#ffcc66'
    },
    {
      id: 'thespot', name: 'The Spot', keeper: 'Dizzy', kind: 'market',
      greeting: 'Dizzy. Hands, not badges. Price is on the board, it moves at dawn, and everybody standing before you paid it too and grumbled the same grumble.',
      slots: [], wall: '#24182a', trim: '#b300ff', awning: '#b300ff', neon: '#b300ff', span: 320
    },
    {
      id: 'curio', name: 'Pawn & Fence', keeper: 'Goldie', kind: 'pawn',
      greeting: 'Goldie. Seventy cents if the piece is clean. Put it down and step back. I say if I want it and the sigh is free because the sigh is mine.',
      slots: ['neck', 'tie', 'chain', 'back', 'pack', 'hand', 'belt', 'mouth'], wall: '#3a2a18', trim: '#e8c040', awning: '#2f3140', neon: '#e8c040'
    },
    {
      id: 'hall', name: "The Architect's Den", keeper: 'V', kind: 'hall', tall: true, prop: 'fountain',
      greeting: 'V. So you came. Say it standing up. Books in front, work upstairs, the coffee is mine and it is not the good kind. Sit down, you are making the room nervous.',
      slots: [], wall: '#2a1a28', trim: '#c9a86a', awning: '#b300ff', neon: '#b300ff', span: 380, gap: 180
    },
    {
      id: 'arcade', name: 'Velvet Nightclub', keeper: 'Jax', kind: 'arcade',
      greeting: 'Jax. Beat is running. Don\'t stop in the doorway like a tourist with a camera. If you are staying, you are buying, and the bar is that way.',
      slots: [], wall: '#1a1020', trim: '#9a5cff', awning: '#ff2a7a', neon: '#ff2a7a', span: 340
    },
    {
      id: 'fightclub', name: 'Fight Club', keeper: 'Anvil', kind: 'fightclub',
      greeting: 'Anvil. Purse goes to the win. Don\'t bleed on the stairs, they are the only nice thing in here and I just swept. Fighting or watching, pick one and stand still.',
      slots: [], wall: '#3a1818', trim: '#ff2a2a', awning: '#ffcc00', neon: '#ff2a2a', span: 320
    },
    {
      id: 'gym', name: 'The Iron Gym', keeper: 'Coach Vega', kind: 'gym',
      greeting: 'Vega. Hands up and hit the bag. The bag don\'t care what you are called and it has never once been impressed by a jacket or a chain.',
      slots: [], wall: '#2a2420', trim: '#c4a574', awning: '#ff2a2a', neon: '#ffcc00', span: 340
    },
    {
      id: 'pier', name: 'Harbor Pier', keeper: 'Marlow', kind: 'pier',
      greeting: 'Marlow. School is on the bottom. Past the light, hook it when the bobber dies, give line when it runs. Wipe the rail, the rail outlives us both.',
      slots: [], wall: '#1a3048', trim: '#8ab4e8', awning: '#e8c040', neon: '#00ccff', span: 360
    },
    {
      id: 'yard', name: 'Dock Yard', keeper: 'Marla', kind: 'yard',
      greeting: 'Marla. Hook is moving. Hit the strap. Hit the truck and you explain the dent with your own mouth and no story and no hands in your pockets.',
      slots: [], wall: '#2a3038', trim: '#c4a574', awning: '#3a7bd5', neon: '#ffcc00', span: 360
    },
    /* East of the pier. */
    {
      id: 'luckydog', name: 'Lucky Dog', keeper: 'Sal', kind: 'cafe',
      greeting: 'Sal. Five if the hands are steady. Leave the onions alone. Tony argued about the onions and he is dead and still wrong about them.',
      slots: [], wall: '#6a3020', trim: '#f0c040', awning: '#ff8800', neon: '#ffcc00', span: 300
    },
    {
      id: 'herald', name: 'Carthage Herald', keeper: 'Edie', kind: 'paper',
      greeting: 'Edie. Fact, I got a page. Rumor, you are furniture with a mouth. Either way, out of my doorway and off the good light.',
      slots: [], wall: '#3a3428', trim: '#f4efe4', awning: '#f4efe4', neon: '#ff2a2a', span: 320
    },
    {
      id: 'silk', name: 'Silk & Iron', keeper: 'Anton', exclusive: true,
      greeting: 'Anton. Ask the price and the shop down the street will be kinder. Stand still and I show you what you should have been wearing this whole time.',
      slots: ['top', 'outer', 'bottom', 'shoes', 'hat', 'hand'],
      wall: '#1a1a24', trim: '#e8d98a', awning: '#1a1a1a', neon: '#e8c040', span: 360
    },
    {
      id: 'glass', name: 'Glass & Ice', keeper: 'Inez', exclusive: true, score: 'jewelry',
      greeting: 'Inez. Hands out where I can see them. Look at the case. Don\'t breathe on it, it costs more than you and it shows every print you got.',
      slots: ['chain', 'ears', 'hand', 'wrist', 'watch', 'ring', 'nose'],
      wall: '#1a2838', trim: '#d8e8ff', awning: '#00ccff', neon: '#e8c040', span: 340
    },
    {
      id: 'alley', name: 'Black Market', keeper: 'Nix', exclusive: true, side: 'smuggle',
      greeting: 'Nix. Cash, no names. Guard turns to the water, then you move the crate. Not before, not early, not with your mouth running.',
      slots: ['cover', 'outer', 'holster', 'sash', 'chain', 'back', 'pack', 'hand', 'gloves', 'armband', 'armlet', 'mouth'],
      wall: '#141018', trim: '#9a5cff', awning: '#2a1030', neon: '#b300ff', span: 340
    },
    {
      id: 'chop', name: 'Ninth Street Chop', keeper: 'Rico', kind: 'chop',
      greeting: 'Rico. White bolt, slow torch. I don\'t scrape people off frames. Rush it and the shell keeps you and one of your shoes and the other shoe is a lie.',
      slots: [], wall: '#2a2418', trim: '#c4a574', awning: '#ff8800', neon: '#ff8800', span: 360
    },
    {
      id: 'lot9', name: 'Lot 9 Motors', keeper: 'Dee', kind: 'cars',
      greeting: 'Dee. If it starts, it is for sale. If it starts well we talk price. I don\'t do wishes and I don\'t do your cousin and your cousin don\'t do brakes.',
      slots: [], wall: '#1e2430', trim: '#e8c040', awning: '#ff2a2a', neon: '#00ccff', span: 400
    },
    {
      id: 'royale', name: 'The Royale', keeper: 'The House', kind: 'casino', tall: true,
      greeting: 'The house keeps the edge. Buy in or lean on the rail like a man deciding. The tables don\'t explain twice and the wheel don\'t care about your week.',
      slots: [], wall: '#2a1020', trim: '#e8c040', awning: '#ff2a2a', neon: '#ffcc00', span: 400, gap: 160
    },
    {
      id: 'cityhall', name: 'City Hall', keeper: 'Clerk Voss', kind: 'cityhall', tall: true,
      greeting: 'Voss. Forms on the counter, box for the donation, both before the stamp. The stamp is the entire government and it is tired and underpaid.',
      slots: [], wall: '#d8d0c4', trim: '#c4b48a', awning: '#3a7bd5', neon: '#00ccff', span: 400
    },
    {
      id: 'dtgate', name: 'Downtown', keeper: 'Gate', kind: 'gate', level: 10,
      greeting: 'Downtown is level ten. Not ten soon, ten now. Turn around, the gate don\'t argue and it don\'t make change for the bus.',
      slots: [], wall: '#1c1a24', trim: '#e8c040', awning: '#1a1a1a', neon: '#ffcc00', span: 280, gap: 80
    },
    {
      id: 'dtback', name: 'Ward Line', keeper: 'Gate', kind: 'gate', back: true, district: 'downtown',
      greeting: 'Ward is back that way. Mind the step. Downtown stays on this side of the line, and so does the rent and the attitude.',
      slots: [], wall: '#1c1a24', trim: '#c9a86a', awning: '#3a7bd5', neon: '#7ecbff', span: 240
    },
    {
      id: 'maison', name: 'Maison Noir', keeper: 'Colette', exclusive: true, district: 'downtown',
      greeting: 'Colette. Evening cloth. The tag is the price. Hurry don\'t negotiate in here, it just looks poor and it makes the silk nervous.',
      slots: ['top', 'gloves'], wall: '#1a1020', trim: '#e8c040', awning: '#2a1028', neon: '#ff2a6a', span: 340
    },
    {
      id: 'vale', name: 'Atelier Vale', keeper: 'Vale', exclusive: true, district: 'downtown',
      greeting: 'Vale. Stand still. I can fix the suit inside a week. The name you walked in with is your own problem and the shoulders are mine.',
      slots: ['outer', 'bottom', 'shoes'], wall: '#141820', trim: '#d8d0c4', awning: '#1a1a1a', neon: '#e8c040', span: 360
    },
    {
      id: 'lumen', name: 'Lumen', keeper: 'Iris', exclusive: true, district: 'downtown',
      greeting: 'Iris. One rack. The quiet clothes are behind you and gone. The tag is the price, that is the whole speech, take it or leave it and don\'t ask me to enjoy either.',
      slots: ['top', 'outer'], wall: '#201018', trim: '#f4efe4', awning: '#6a1030', neon: '#ff88cc', span: 320
    },
    {
      id: 'sable', name: 'Sable', keeper: 'Maren', exclusive: true, district: 'downtown',
      greeting: 'Maren. Take your time with the hem, the dress is patient. Tell me the room, not how you feel about the room. Nobody here wants the feelings.',
      slots: ['top', 'outer', 'shoes'], wall: '#1c1410', trim: '#e8d2b0', awning: '#3a2418', neon: '#e8b060', span: 360
    },
    {
      id: 'harrow', name: 'Harrow & Sons', keeper: 'Harrow', exclusive: true, district: 'downtown',
      greeting: 'Harrow. I measure once. The number is the number. You flinch, we are done for the day and you come back humble with better posture.',
      slots: ['outer', 'bottom', 'hat', 'shoes'], wall: '#1a1c22', trim: '#e4dcc8', awning: '#2a2418', neon: '#d4b483', span: 380
    },
    {
      id: 'orchid', name: 'Orchid', keeper: 'Willa', exclusive: true, district: 'downtown',
      greeting: 'Willa. The coat is the point. The check room is not my job. Tell me how cold the room is, not how cold your ex was and how he never called.',
      slots: ['outer', 'top', 'hat', 'shoes'], wall: '#241428', trim: '#f0d8ea', awning: '#4a1840', neon: '#e070c0', span: 360
    },
    {
      id: 'caliber', name: 'Caliber', keeper: 'Reed', kind: 'guns', rack: 'downtown', district: 'downtown',
      greeting: 'Reed. Cleaner stock than Mike, cash first. The story stays in the alley. I sell the gun, the reason is your funeral and your funeral is not my appointment.',
      slots: [], wall: '#161410', trim: '#c4a574', awning: '#8b1e1e', neon: '#ff4400', span: 340
    },
    {
      id: 'lowline', name: 'Lowline Customs', keeper: 'Nico', kind: 'customs', district: 'downtown',
      greeting: 'Nico. Around back. Paint, rims, kit, spoiler, hood. A wing on the wrong car is just weight with a payment plan and a sad owner.',
      slots: [], wall: '#1a1814', trim: '#e8c040', awning: '#c45a12', neon: '#ff6a00', span: 380
    },
    {
      id: 'helvetia', name: 'Helvetia', keeper: 'Laurent', exclusive: true, district: 'downtown',
      greeting: 'Laurent. The second hand can wait, the payment can\'t. No layaway. Try it on with a serious face and don\'t shake your wrist at me.',
      slots: ['watch'], wall: '#12161c', trim: '#e8e4d8', awning: '#10141a', neon: '#e8dcc8', span: 360
    },
    {
      id: 'velvet', name: 'The Velvet Room', keeper: 'Madam Joy', kind: 'club', district: 'downtown',
      greeting: 'Joy. Low light, the stage is the show. Staying means buying. Not staying means the door, and the door is heavy and it don\'t open for free.',
      slots: [], wall: '#140810', trim: '#ff2a6a', awning: '#2a0818', neon: '#ff2a6a', span: 380
    }
  ];

  var BASE = {
    skins: ['#fde0c8', '#f3c9a5', '#e0a982', '#c2875c', '#9a6340', '#6e4229', '#f6d6e8', '#c8e6d4', '#c9d4f2'],
    hairColors: ['#2b2230', '#5a3a24', '#a8693a', '#e7c36a', '#f2efe9', '#c9433f', '#e98ab8', '#5c7fe0', '#58b38a', '#9b6ad6', '#c5ccd6', '#c4622d'],
    eyeColors: ['#4a3426', '#3a6fd0', '#3c9a5c', '#8a5ad0', '#d04a5a', '#d9a030', '#40b8c8', '#2b2230', '#8a93a0'],
    hairStyles: ['short', 'long', 'bob', 'spiky', 'twintails', 'ponytail', 'bun', 'mohawk', 'braid', 'wavy', 'buzz', 'fade', 'afro', 'slick', 'pixie', 'curls', 'buns', 'knot'],
    sexes: [
      { id: 'male', name: 'Male' },
      { id: 'female', name: 'Female' }
    ],
    hairBySex: {
      male: ['short', 'spiky', 'mohawk', 'bun', 'ponytail', 'buzz', 'fade', 'afro', 'slick'],
      female: ['long', 'bob', 'twintails', 'ponytail', 'bun', 'braid', 'wavy', 'short', 'pixie', 'curls', 'buns', 'knot', 'afro']
    },
    eyeStyles: ['round', 'sparkle', 'sleepy', 'cat', 'happy', 'sharp', 'wide', 'wink'],
    mouths: ['smile', 'grin', 'cat', 'neutral', 'pout', 'gasp', 'smirk', 'frown', 'kiss']
  };

  var DEFAULT_LOOK = {
    name: 'Wanderer',
    sex: 'male',
    skin: '#f3c9a5',
    hairStyle: 'short',
    hairColor: '#5a3a24',
    eyeStyle: 'round',
    eyeColor: '#3a6fd0',
    mouth: 'smile'
  };

  /* Finished faces for the opening salon. Outfits are real catalogue ids. */
  var PREMADES = [
    {
      id: 'cole', name: 'Cole', sex: 'male',
      skin: '#e0a982', hairStyle: 'short', hairColor: '#2b2230',
      eyeStyle: 'round', eyeColor: '#4a3426', mouth: 'smile',
      outfit: ['tee_ink', 'jeans_denim', 'sneakers_ink', 'cap_ink']
    },
    {
      id: 'rex', name: 'Rex', sex: 'male',
      skin: '#c2875c', hairStyle: 'spiky', hairColor: '#5a3a24',
      eyeStyle: 'sleepy', eyeColor: '#3a6fd0', mouth: 'grin',
      outfit: ['hoodie_ink', 'cargo_moss', 'boots_ink', 'shades_ink']
    },
    {
      id: 'ellis', name: 'Ellis', sex: 'male',
      skin: '#fde0c8', hairStyle: 'bun', hairColor: '#2b2230',
      eyeStyle: 'cat', eyeColor: '#2b2230', mouth: 'neutral',
      outfit: ['pinstripe_ink', 'slacks_ink', 'oxfords_ink', 'fedora_ink', 'necktie_cherry']
    },
    {
      id: 'mal', name: 'Mal', sex: 'male',
      skin: '#9a6340', hairStyle: 'mohawk', hairColor: '#c9433f',
      eyeStyle: 'happy', eyeColor: '#d04a5a', mouth: 'grin',
      outfit: ['tank_cherry', 'shorts_denim', 'hightops_cherry', 'bandana_ink', 'goldchain_gold']
    },
    {
      id: 'mira', name: 'Mira', sex: 'female',
      skin: '#f3c9a5', hairStyle: 'bob', hairColor: '#2b2230',
      eyeStyle: 'sparkle', eyeColor: '#3a6fd0', mouth: 'smile',
      outfit: ['sailor_ocean', 'skirt_ocean', 'heels_ink', 'bigbow_ocean']
    },
    {
      id: 'nia', name: 'Nia', sex: 'female',
      skin: '#e0a982', hairStyle: 'twintails', hairColor: '#e98ab8',
      eyeStyle: 'cat', eyeColor: '#8a5ad0', mouth: 'pout',
      outfit: ['crop_cherry', 'leggings_ink', 'sandals_peach', 'choker_cherry', 'daisy_cherry']
    },
    {
      id: 'lark', name: 'Lark', sex: 'female',
      skin: '#fde0c8', hairStyle: 'wavy', hairColor: '#a8693a',
      eyeStyle: 'round', eyeColor: '#3c9a5c', mouth: 'smile',
      outfit: ['blouse_snow', 'maxi_plum', 'maryjanes_ink', 'beret_plum', 'pearls_snow']
    },
    {
      id: 'juniper', name: 'Juniper', sex: 'female',
      skin: '#c8e6d4', hairStyle: 'braid', hairColor: '#58b38a',
      eyeStyle: 'happy', eyeColor: '#d9a030', mouth: 'gasp',
      outfit: ['dress_peach', 'cardigan_peach', 'sandals_mint', 'sunhat_sun', 'flowercrown_peach']
    },
    {
      id: 'deke', name: 'Deke', sex: 'male',
      skin: '#c2875c', hairStyle: 'fade', hairColor: '#2b2230',
      eyeStyle: 'sharp', eyeColor: '#4a3426', mouth: 'smirk',
      outfit: ['hoodie_ink', 'cargo_moss', 'boots_ink']
    },
    {
      id: 'rio', name: 'Rio', sex: 'male',
      skin: '#6e4229', hairStyle: 'afro', hairColor: '#2b2230',
      eyeStyle: 'wide', eyeColor: '#3a6fd0', mouth: 'grin',
      outfit: ['tank_cherry', 'shorts_denim', 'hightops_cherry', 'goldchain_gold']
    },
    {
      id: 'vesper', name: 'Vesper', sex: 'female',
      skin: '#fde0c8', hairStyle: 'pixie', hairColor: '#c5ccd6',
      eyeStyle: 'sharp', eyeColor: '#8a93a0', mouth: 'kiss',
      outfit: ['blouse_snow', 'maxi_plum', 'maryjanes_ink', 'pearls_snow']
    },
    {
      id: 'sable', name: 'Sable', sex: 'female',
      skin: '#9a6340', hairStyle: 'buns', hairColor: '#c9433f',
      eyeStyle: 'wink', eyeColor: '#d04a5a', mouth: 'smirk',
      outfit: ['crop_cherry', 'leggings_ink', 'sandals_peach', 'choker_cherry']
    }
  ];

  var STARTER_ITEMS = ['tee_ink', 'jeans_ink', 'sneakers_ink'];
  var STARTER_GOLD = 500;

  /* ---- build the item table ---- */
  var ITEMS = {};
  var ITEM_LIST = [];
  TEMPLATES.forEach(function (t) {
    var shopIds = t[5] ? t[5].split(' ') : null;
    t[4].split(' ').forEach(function (cw) {
      var c = COLORWAYS[cw];
      if (!c) throw new Error('Unknown colourway ' + cw + ' on ' + t[0]);
      if (c.metal && t[2] !== 'chain') throw new Error('Metal finish ' + cw + ' is only for chains, not ' + t[0]);
      if (t[2] === 'chain' && !c.metal) throw new Error('Chain ' + t[0] + ' uses a non-metal colour ' + cw);
      var item = {
        id: t[0] + '_' + cw,
        template: t[0],
        name: c.name + ' ' + t[1],
        slot: t[2],
        price: Math.round(t[3] * c.mult / 5) * 5,
        a: c.a,
        b: c.b,
        rare: !!c.rare,
        iced: !!c.iced,
        metal: c.metal || '',
        shops: shopIds,
        wear: WEAR[t[0]] || 'either'
      };
      if (/gilded|voidtouched|void touched/i.test(item.name)) throw new Error('Fantasy dye still named ' + item.name);
      ITEMS[item.id] = item;
      ITEM_LIST.push(item);
    });
  });

  function shopById(id) {
    for (var i = 0; i < SHOPS.length; i++) if (SHOPS[i].id === id) return SHOPS[i];
    return null;
  }

  function slotName(id) {
    for (var i = 0; i < SLOTS.length; i++) if (SLOTS[i].id === id) return SLOTS[i].name;
    return id;
  }

  function wearName(id) {
    if (id === 'male') return 'Male';
    if (id === 'female') return 'Female';
    if (id === 'both') return 'Male & female';
    return 'Either';
  }

  /* Male and female racks stay separate. 'both' is the cut that is stocked on each. */
  function fitsWear(item, cut) {
    var w = typeof item === 'string' ? item : (item && item.wear);
    if (cut === 'either') return w === 'either';
    return w === cut || w === 'both';
  }

  function fitsBody(wear, sex) {
    var w = typeof wear === 'string' ? wear : (wear && wear.wear);
    return w === 'either' || w === 'both' || w === sex;
  }

  function hairFor(sex) {
    var list = BASE.hairBySex[sex] || BASE.hairStyles;
    return list.slice();
  }

  function premadeById(id) {
    var i;
    for (i = 0; i < PREMADES.length; i++) if (PREMADES[i].id === id) return PREMADES[i];
    return null;
  }

  function outfitEq(ids) {
    var eq = {};
    (ids || []).forEach(function (id) {
      var item = ITEMS[id];
      if (item) eq[item.slot] = id;
    });
    return eq;
  }

  /* Old saves have no sex. A feminine-only haircut implies female; anything else stays male. */
  function normalizeLook(look) {
    if (!look) return false;
    var changed = false;
    var femOnly = { long: 1, bob: 1, twintails: 1, braid: 1, wavy: 1, pixie: 1, curls: 1, buns: 1, knot: 1 };
    if (look.sex !== 'male' && look.sex !== 'female') {
      look.sex = femOnly[look.hairStyle] ? 'female' : 'male';
      changed = true;
    }
    var styles = BASE.hairBySex[look.sex];
    if (styles.indexOf(look.hairStyle) < 0) {
      look.hairStyle = styles[0];
      changed = true;
    }
    if (BASE.eyeStyles.indexOf(look.eyeStyle) < 0) {
      look.eyeStyle = 'round';
      changed = true;
    }
    if (BASE.eyeColors.indexOf(look.eyeColor) < 0) {
      look.eyeColor = '#3a6fd0';
      changed = true;
    }
    if (BASE.mouths.indexOf(look.mouth) < 0) {
      look.mouth = 'smile';
      changed = true;
    }
    return changed;
  }

  /* Items with a shop list only appear there. Exclusive shops ignore the rest. */
  function itemInShop(item, shop) {
    if (!item || !shop) return false;
    if (shop.kind && shop.kind !== 'shop' && shop.kind !== 'pawn') return false;
    if (item.shops && item.shops.length) return item.shops.indexOf(shop.id) >= 0;
    if (shop.exclusive) return false;
    return shop.slots.indexOf(item.slot) >= 0;
  }

  G.Catalog = {
    SLOTS: SLOTS,
    COLORWAYS: COLORWAYS,
    TEMPLATES: TEMPLATES,
    SHOPS: SHOPS,
    BASE: BASE,
    WEARS: WEARS,
    DEFAULT_LOOK: DEFAULT_LOOK,
    PREMADES: PREMADES,
    premadeById: premadeById,
    outfitEq: outfitEq,
    STARTER_ITEMS: STARTER_ITEMS,
    FEMALE_STARTER: ['sailor_ink', 'skirt_ink', 'heels_ink'],
    STARTER_GOLD: STARTER_GOLD,
    ITEMS: ITEMS,
    ITEM_LIST: ITEM_LIST,
    shopById: shopById,
    slotName: slotName,
    wearName: wearName,
    fitsWear: fitsWear,
    fitsBody: fitsBody,
    hairFor: hairFor,
    normalizeLook: normalizeLook,
    itemInShop: itemInShop
  };
})(window.Glaia = window.Glaia || {});
