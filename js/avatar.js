/* Glaia - avatar.js
 * The player and every NPC are drawn. Bodies, hair, and clothes come from
 * the pixel parts. Photographs are not loaded and are not painted on top.
 */
(function (G) {
  'use strict';

  var P = G.Pixel;
  var Parts = G.Parts;
  var Cat = G.Catalog;
  var W = P.SPRITE_W, H = P.SPRITE_H;

  var scratchMain = P.makeCanvas(W, H);
  var scratchDetail = P.makeCanvas(W, H);
  var penMain = new P.Pen(scratchMain.getContext('2d'));
  var penDetail = new P.Pen(scratchDetail.getContext('2d'));

  var avatarCache = {};
  var avatarCacheSize = 0;
  var iconCache = {};
  /* Set only while composing a full body, so a male cut cannot draw over a female one. */
  var layerSex = null;

  /* Light is top-left. A garment is a volume on the body: the layer under it
     keeps a one-pixel contact shadow along the overlap, darker down and to the right. */
  function shadeUnder(destCanvas, layerCanvas) {
    var w = destCanvas.width;
    var h = destCanvas.height;
    var dctx = destCanvas.getContext('2d');
    var dest = dctx.getImageData(0, 0, w, h);
    var dd = dest.data;
    var ld = layerCanvas.getContext('2d').getImageData(0, 0, w, h).data;
    var y, x, i, up, left, diag, k;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        i = (y * w + x) * 4;
        if (dd[i + 3] < 40) continue;
        if (ld[i + 3] > 30) continue;
        up = y > 0 && ld[((y - 1) * w + x) * 4 + 3] > 40;
        left = x > 0 && ld[(y * w + (x - 1)) * 4 + 3] > 40;
        diag = y > 0 && x > 0 && ld[((y - 1) * w + (x - 1)) * 4 + 3] > 40;
        if (!up && !left && !diag) continue;
        k = (up && left) ? 0.62 : ((up || left) ? 0.74 : 0.86);
        dd[i] = (dd[i] * k) | 0;
        dd[i + 1] = (dd[i + 1] * k) | 0;
        dd[i + 2] = (dd[i + 2] * k) | 0;
      }
    }
    dctx.putImageData(dest, 0, 0);
  }

  /* Run one draw function through the outline pipeline onto ctx. */
  function drawLayer(ctx, fn, shadow) {
    if (!fn) return;
    var mc = scratchMain.getContext('2d');
    var dc = scratchDetail.getContext('2d');
    mc.clearRect(0, 0, W, H);
    dc.clearRect(0, 0, W, H);
    fn(penMain, penDetail);
    P.outline(scratchMain);
    if (shadow) shadeUnder(ctx.canvas, scratchMain);
    ctx.drawImage(scratchMain, 0, 0);
    ctx.drawImage(scratchDetail, 0, 0);
  }

  function itemLayer(itemId) {
    var item = itemId ? Cat.ITEMS[itemId] : null;
    if (!item) return null;
    if (layerSex && !Cat.fitsBody(item.wear, layerSex)) return null;
    if (FANTASY[item.template]) return null;
    var draw = Parts.items[item.template];
    if (!draw) return null;
    return function (p, d) {
      draw(p, d, item.a, item.b, item);
      if (item.iced && Parts.spark) Parts.spark(d, item.slot);
    };
  }

  var DW = 192, DH = 240;
  var tintScratch = P.makeCanvas(DW, DH);
  var dollImgs = {};
  var personImgs = {};
  var PLATE = {
    tee: { file: 'tee', dye: 0.42 },
    stripetee: { file: 'tee', dye: 0.42 },
    hoodie: { file: 'hoodie', dye: 0.4 },
    tank: { file: 'tank', dye: 0.42 },
    jeans: { file: 'jeans', dye: 0.28 },
    cargo: { file: 'jeans', dye: 0.32 },
    shorts: { file: 'shorts', dye: 0.32 },
    sneakers: { file: 'sneakers', dye: 0.4, fit: 'feet' },
    boots: { file: 'boots', dye: 0.38, fit: 'feet' },
    cap: { file: 'cap', dye: 0.45 },
    shades: { file: 'shades', dye: 0.22 },
    polo: { file: 'polo', dye: 0.55, fit: 'short' },
    henley: { file: 'polo', dye: 0.5, fit: 'short' },
    wraptop: { file: 'polo', dye: 0.45, fit: 'short' },
    buttonup: { file: 'buttonup', dye: 0.5, fit: 'long' },
    blouse: { file: 'buttonup', dye: 0.42, fit: 'short' },
    flannel: { file: 'buttonup', dye: 0.48, fit: 'open' },
    pinstripe: { file: 'buttonup', dye: 0.32, fit: 'open' },
    dinner: { file: 'buttonup', dye: 0.28, fit: 'open' },
    sweater: { file: 'sweater', dye: 0.5, fit: 'long' },
    sweatshirt: { file: 'sweater', dye: 0.48, fit: 'long' },
    turtleneck: { file: 'sweater', dye: 0.52, fit: 'long' },
    tunic: { file: 'sweater', dye: 0.42, fit: 'long' },
    tracksuit: { file: 'sweater', dye: 0.4, fit: 'long' },
    cardigan: { file: 'sweater', dye: 0.5, fit: 'long' },
    sailor: { file: 'sailor', dye: 0.22, fit: 'short' },
    crop: { file: 'crop', dye: 0.52, fit: 'crop' },
    cami: { file: 'crop', dye: 0.4, fit: 'crop' },
    sequin: { file: 'crop', dye: 0.35, fit: 'crop' },
    biker: { file: 'biker', dye: 0.18, fit: 'open' },
    jacket: { file: 'biker', dye: 0.4, fit: 'open' },
    blazer: { file: 'biker', dye: 0.42, fit: 'open' },
    varsity: { file: 'biker', dye: 0.4, fit: 'open' },
    bomber: { file: 'biker', dye: 0.35, fit: 'open' },
    trucker: { file: 'biker', dye: 0.32, fit: 'open' },
    femjacket: { file: 'biker', dye: 0.32, fit: 'open' },
    windbreaker: { file: 'biker', dye: 0.4, fit: 'long' },
    puffer: { file: 'biker', dye: 0.38, fit: 'long' },
    coat: { file: 'biker', dye: 0.34, fit: 'long' },
    trench: { file: 'biker', dye: 0.28, fit: 'long' },
    peacoat: { file: 'biker', dye: 0.34, fit: 'long' },
    shearling: { file: 'biker', dye: 0.28, fit: 'long' },
    tailcoat: { file: 'biker', dye: 0.2, fit: 'long' },
    skirt: { file: 'skirt', dye: 0.55, fit: 'skirt' },
    miniskirt: { file: 'skirt', dye: 0.55, fit: 'mini' },
    culottes: { file: 'skirt', dye: 0.45, fit: 'skirt' },
    pencil: { file: 'skirt', dye: 0.45, fit: 'pencil' },
    slacks: { file: 'slacks', dye: 0.48, fit: 'legs' },
    chinos: { file: 'slacks', dye: 0.5, fit: 'legs' },
    trackpants: { file: 'slacks', dye: 0.42, fit: 'legs' },
    joggers: { file: 'slacks', dye: 0.42, fit: 'legs' },
    leggings: { file: 'slacks', dye: 0.55, fit: 'legs' },
    femmejeans: { file: 'jeans', dye: 0.3, fit: 'legs' },
    formal: { file: 'slacks', dye: 0.38, fit: 'legs' },
    pleats: { file: 'slacks', dye: 0.4, fit: 'legs' },
    gown: { file: 'gown', dye: 0.42, fit: 'gown' },
    bias: { file: 'gown', dye: 0.38, fit: 'gown' },
    column: { file: 'gown', dye: 0.35, fit: 'gown' },
    maxi: { file: 'gown', dye: 0.4, fit: 'maxi' },
    dress: { file: 'dress', dye: 0.48, fit: 'dress' },
    sundress: { file: 'dress', dye: 0.45, fit: 'dress' },
    cocktail: { file: 'dress', dye: 0.42, fit: 'dress' },
    sheath: { file: 'dress', dye: 0.4, fit: 'dress' },
    heels: { file: 'heels', dye: 0.45, fit: 'feet' },
    stilettos: { file: 'heels', dye: 0.4, fit: 'feet' },
    slingbacks: { file: 'heels', dye: 0.4, fit: 'feet' },
    mules: { file: 'heels', dye: 0.4, fit: 'feet' },
    flats: { file: 'heels', dye: 0.4, fit: 'feet' },
    maryjanes: { file: 'heels', dye: 0.42, fit: 'feet' },
    oxfords: { file: 'oxfords', dye: 0.32, fit: 'feet' },
    loafers: { file: 'oxfords', dye: 0.38, fit: 'feet' },
    brogue: { file: 'oxfords', dye: 0.28, fit: 'feet' },
    patent: { file: 'oxfords', dye: 0.25, fit: 'feet' },
    fedora: { file: 'fedora', dye: 0.4, fit: 'hat' },
    beanie: { file: 'beanie', dye: 0.55, fit: 'beanie' },
    roundglasses: { file: 'specs', dye: 0.12, fit: 'eyes' },
    /* Curb photo is the silver plate. Other links swap in their own file. */
    goldchain: { file: 'chain', metal: 1, fit: 'chain' },
    ropechain: { file: 'ropechain', alt: 'chain', metal: 1, fit: 'chain' },
    stonerope: { file: 'ropechain', alt: 'chain', metal: 1, fit: 'chain' },
    cuban: { file: 'cuban', alt: 'chain', metal: 1, fit: 'chain' },
    stonecuban: { file: 'cuban', alt: 'chain', metal: 1, fit: 'chain' },
    figaro: { file: 'figaro', alt: 'chain', metal: 1, fit: 'chain' },
    boxchain: { file: 'boxchain', alt: 'chain', metal: 1, fit: 'chain' },
    pendant: { file: 'pendant', alt: 'chain', metal: 1, fit: 'chain' },
    clusterpendant: { file: 'pendant', alt: 'chain', metal: 1, fit: 'chain' },
    medal: { file: 'medal', alt: 'chain', metal: 1, fit: 'chain' },
    rosary: { file: 'rosary', alt: 'chain', metal: 1, fit: 'chain' },
    dogtags: { file: 'dogtags', alt: 'chain', metal: 1, fit: 'chain' },
    vest: { file: 'vest', alt: 'tank', dye: 0.48, fit: 'tank' },
    apron: { file: 'apron', alt: 'polo', dye: 0.42, fit: 'long' },
    kimono: { file: 'kimono', alt: 'gown', dye: 0.32, fit: 'gown' },
    overalls: { file: 'overalls', alt: 'jeans', dye: 0.3, fit: 'coverall' },
    jumpsuit: { file: 'jumpsuit', alt: 'sweater', dye: 0.4, fit: 'coverall' },
    stole: { file: 'stole', alt: 'sweater', dye: 0.28, fit: 'crop' },
    capelet: { file: 'capelet', dye: 0.3, fit: 'stamp', at: 'capelet' },
    cape: { file: 'cape', dye: 0.32, fit: 'stamp', at: 'cape' },
    slippers: { file: 'slippers', alt: 'boots', dye: 0.35, fit: 'feet' },
    sandals: { file: 'sandals', alt: 'heels', dye: 0.42, fit: 'feet' },
    hightops: { file: 'hightops', alt: 'sneakers', dye: 0.42, fit: 'feet' },
    workboots: { file: 'workboots', alt: 'boots', dye: 0.28, fit: 'feet' },
    ankleboots: { file: 'ankleboots', alt: 'boots', dye: 0.34, fit: 'feet' },
    flatcap: { file: 'flatcap', alt: 'fedora', dye: 0.4, fit: 'hat' },
    homburg: { file: 'homburg', alt: 'fedora', dye: 0.32, fit: 'hat' },
    tophat: { file: 'tophat', alt: 'fedora', dye: 0.2, fit: 'hat' },
    sunhat: { file: 'sunhat', alt: 'fedora', dye: 0.4, fit: 'hat' },
    bucket: { file: 'bucket', alt: 'fedora', dye: 0.42, fit: 'hat' },
    beret: { file: 'beret', alt: 'beanie', dye: 0.48, fit: 'beanie' },
    fascinator: { file: 'fascinator', alt: 'fedora', dye: 0.28, fit: 'hat' },
    piratehat: { file: 'piratehat', alt: 'fedora', dye: 0.26, fit: 'hat' },
    pillbox: { file: 'pillbox', alt: 'beanie', dye: 0.4, fit: 'beanie' },
    durag: { file: 'durag', alt: 'beanie', dye: 0.5, fit: 'beanie' },
    headband: { file: 'headband', alt: 'beanie', dye: 0.55, fit: 'beanie' },
    bandana: { file: 'bandana', alt: 'beanie', dye: 0.48, fit: 'beanie' },
    visor: { file: 'visor', alt: 'cap', dye: 0.4, fit: 'hat' },
    flowercrown: { file: 'flowercrown', dye: 0.22, fit: 'beanie' },
    balaclava: { file: 'balaclava', dye: 0.35, fit: 'stamp', at: 'face' },
    veil: { file: 'veil', dye: 0.22, fit: 'hat' },
    eyepatch: { file: 'eyepatch', dye: 0.42, fit: 'stamp', at: 'patch' },
    monocle: { file: 'monocle', dye: 0.16, fit: 'stamp', at: 'lens' },
    mask: { file: 'mask', dye: 0.4, fit: 'stamp', at: 'mask' },
    scarf: { file: 'scarf', alt: 'sweater', dye: 0.45, fit: 'stamp', at: 'neck' },
    choker: { file: 'choker', alt: 'chain', dye: 0.35, fit: 'stamp', at: 'neck' },
    pearls: { file: 'pearls', alt: 'chain', dye: 0.12, fit: 'stamp', at: 'neck' },
    lei: { file: 'lei', alt: 'chain', dye: 0.3, fit: 'stamp', at: 'neck' },
    necktie: { file: 'necktie', dye: 0.45, fit: 'stamp', at: 'neck' },
    bowtie: { file: 'bowtie', dye: 0.48, fit: 'stamp', at: 'neck' },
    belt: { file: 'belt', dye: 0.35, fit: 'stamp', at: 'belt' },
    /* A chain belt is links around the waist. It is not a neck chain. */
    chainbelt: { dye: 0.15, fit: 'stamp', at: 'belt' },
    suspenders: { file: 'suspenders', dye: 0.4, fit: 'stamp', at: 'braces' },
    wristband: { file: 'wristband', dye: 0.55, fit: 'stamp', at: 'wrist' },
    bangle: { file: 'bangle', alt: 'chain', dye: 0.3, fit: 'stamp', at: 'wrist' },
    tennis: { file: 'tennis', alt: 'chain', metal: 1, fit: 'stamp', at: 'wrist' },
    stonetennis: { file: 'tennis', alt: 'chain', metal: 1, fit: 'stamp', at: 'wrist' },
    wristwatch: { file: 'watch', dye: 0.16, fit: 'stamp', at: 'wrist' },
    divewatch: { file: 'watch', dye: 0.14, fit: 'stamp', at: 'wrist' },
    lcdwatch: { file: 'watch', dye: 0.18, fit: 'stamp', at: 'wrist' },
    bezelwatch: { file: 'watch', dye: 0.12, fit: 'stamp', at: 'wrist' },
    geneve: { file: 'watch', dye: 0.12, fit: 'stamp', at: 'wrist' },
    alpine: { file: 'watch', dye: 0.12, fit: 'stamp', at: 'wrist' },
    moonphase: { file: 'watch', dye: 0.1, fit: 'stamp', at: 'wrist' },
    chrono: { file: 'watch', dye: 0.12, fit: 'stamp', at: 'wrist' },
    tourbillon: { file: 'watch', dye: 0.1, fit: 'stamp', at: 'wrist' },
    pocketwatch: { file: 'watch', dye: 0.14, fit: 'stamp', at: 'hand' },
    signetring: { file: 'ring', dye: 0.18, fit: 'stamp', at: 'ring' },
    pavering: { file: 'ring', dye: 0.12, fit: 'stamp', at: 'ring' },
    hoops: { file: 'hoops', dye: 0.28, fit: 'stamp', at: 'ears' },
    huggies: { file: 'hoops', dye: 0.28, fit: 'stamp', at: 'ears' },
    stonehoops: { file: 'hoops', metal: 1, fit: 'stamp', at: 'ears' },
    earrings: { file: 'drops', alt: 'hoops', dye: 0.3, fit: 'stamp', at: 'ears' },
    danglers: { file: 'drops', alt: 'hoops', dye: 0.3, fit: 'stamp', at: 'ears' },
    crossear: { file: 'drops', alt: 'hoops', dye: 0.25, fit: 'stamp', at: 'ears' },
    stonedrops: { file: 'drops', alt: 'hoops', metal: 1, fit: 'stamp', at: 'ears' },
    chandelier: { file: 'drops', alt: 'hoops', dye: 0.28, fit: 'stamp', at: 'ears' },
    studs: { file: 'studs', dye: 0.12, fit: 'stamp', at: 'ears' },
    spikes: { file: 'studs', dye: 0.18, fit: 'stamp', at: 'ears' },
    pavestuds: { file: 'studs', metal: 1, fit: 'stamp', at: 'ears' },
    gauges: { file: 'studs', dye: 0.16, fit: 'stamp', at: 'ears' },
    cuffs: { file: 'studs', dye: 0.16, fit: 'stamp', at: 'ears' },
    anklet: { file: 'chain', metal: 1, fit: 'stamp', at: 'anklet' },
    stoneanklet: { file: 'chain', metal: 1, fit: 'stamp', at: 'anklet' },
    backpack: { file: 'backpack', dye: 0.38, fit: 'stamp', at: 'pack' },
    satchel: { file: 'satchel', alt: 'backpack', dye: 0.36, fit: 'stamp', at: 'pack' },
    duffel: { file: 'duffel', alt: 'backpack', dye: 0.32, fit: 'stamp', at: 'pack' },
    crossbody: { file: 'crossbody', alt: 'backpack', dye: 0.4, fit: 'stamp', at: 'pack' },
    sling: { file: 'sling', alt: 'backpack', dye: 0.4, fit: 'stamp', at: 'pack' },
    tote: { file: 'tote', alt: 'backpack', dye: 0.4, fit: 'stamp', at: 'hand' },
    clutch: { file: 'clutch', alt: 'tote', dye: 0.32, fit: 'stamp', at: 'hand' },
    briefcase: { file: 'briefcase', alt: 'tote', dye: 0.28, fit: 'stamp', at: 'hand' },
    scrunchie: { file: 'scrunchie', dye: 0.55, fit: 'stamp', at: 'clip' },
    bigbow: { file: 'bigbow', dye: 0.5, fit: 'stamp', at: 'clip' },
    daisy: { file: 'daisy', dye: 0.15, fit: 'stamp', at: 'clip' },
    opera: { file: 'opera', alt: 'sweater', dye: 0.4, fit: 'gloves' },
    gloves: { file: 'gloves', alt: 'biker', dye: 0.3, fit: 'gloves' },
    socks: { file: 'socks', alt: 'sweater', dye: 0.48, fit: 'socks' },
    headphones: { file: 'headphones', dye: 0.22, fit: 'stamp', at: 'phones' },
    holster: { file: 'holster', dye: 0.22, fit: 'stamp', at: 'pack' },
    nosering: { file: 'nosering', dye: 0.32, fit: 'stamp', at: 'nose' },
    lipring: { file: 'lipring', dye: 0.28, fit: 'stamp', at: 'lip' },
    browbar: { file: 'browbar', dye: 0.3, fit: 'stamp', at: 'brow' },
    armlet: { file: 'armlet', dye: 0.3, fit: 'stamp', at: 'arm' },
    pauldron: { file: 'pauldron', dye: 0.28, fit: 'stamp', at: 'paul' },
    garter: { file: 'garter', dye: 0.45, fit: 'stamp', at: 'thigh' },
    kneepad: { file: 'kneepad', dye: 0.4, fit: 'stamp', at: 'knee' },
    kneestrap: { file: 'kneestrap', dye: 0.42, fit: 'stamp', at: 'kneetie' },
    spurs: { file: 'spurs', dye: 0.22, fit: 'stamp', at: 'spur' },
    bandolier: { file: 'bandolier', dye: 0.32, fit: 'stamp', at: 'sash' },
    lapel: { file: 'lapel', dye: 0.28, fit: 'stamp', at: 'pin' },
    grillz: { file: 'grillz', dye: 0.2, fit: 'stamp', at: 'mouth' },
    stonegrill: { file: 'grillz', metal: 1, fit: 'stamp', at: 'mouth' },
    cigarette: { file: 'cigarette', dye: 0.12, fit: 'stamp', at: 'smoke' },
    cigar: { file: 'cigar', dye: 0.22, fit: 'stamp', at: 'smoke' },
    cigarillo: { file: 'cigarillo', dye: 0.22, fit: 'stamp', at: 'smoke' },
    blunt: { file: 'blunt', dye: 0.24, fit: 'stamp', at: 'smoke' },
    joint: { file: 'joint', dye: 0.12, fit: 'stamp', at: 'smoke' },
    pipe: { file: 'pipe', dye: 0.28, fit: 'stamp', at: 'smoke' },
    vape: { file: 'vape', dye: 0.3, fit: 'stamp', at: 'smoke' },
    balloon: { file: 'balloon', dye: 0.4, fit: 'stamp', at: 'carry' },
    lollipop: { file: 'lollipop', dye: 0.2, fit: 'stamp', at: 'carry' },
    plushie: { file: 'plushie', dye: 0.35, fit: 'stamp', at: 'carry' },
    parasol: { file: 'parasol', dye: 0.3, fit: 'stamp', at: 'carry' },
    bouquet: { file: 'bouquet', dye: 0.18, fit: 'stamp', at: 'carry' },
    crackpipe: { file: 'crackpipe', dye: 0.16, fit: 'stamp', at: 'smoke' },
    methpipe: { file: 'methpipe', dye: 0.16, fit: 'stamp', at: 'smoke' },
    armband: { file: 'armband', dye: 0.45, fit: 'stamp', at: 'arm' },
    book: { file: 'book', dye: 0.35, fit: 'stamp', at: 'carry' },
    coffee: { file: 'coffee', dye: 0.28, fit: 'stamp', at: 'carry' },
    whiskey: { file: 'whiskey', dye: 0.22, fit: 'stamp', at: 'carry' },
    camera: { file: 'camera', dye: 0.2, fit: 'stamp', at: 'carry' },
    sword: { file: 'sword', dye: 0.22, fit: 'stamp', at: 'blade' },
    katana: { file: 'katana', dye: 0.18, fit: 'stamp', at: 'blade' },
    machete: { file: 'machete', dye: 0.24, fit: 'stamp', at: 'blade' },
    rifle: { file: 'rifle', dye: 0.26, fit: 'stamp', at: 'longgun' },
    smg: { file: 'smg', dye: 0.26, fit: 'stamp', at: 'compact' },
    pistol: { file: 'pistol', dye: 0.26, fit: 'stamp', at: 'sidearm' },
    knuckles: { file: 'knuckles', dye: 0.32, fit: 'stamp', at: 'fist' },
    switchblade: { file: 'switchblade', dye: 0.22, fit: 'stamp', at: 'knife' }
  };
  var DOLL_FILES = [
    'body-male', 'body-female',
    'hair-short', 'hair-spiky', 'hair-mohawk', 'hair-bun', 'hair-ponytail',
    'hair-long', 'hair-bob', 'hair-twintails', 'hair-wavy', 'hair-braid',
    'tee', 'hoodie', 'tank', 'cap', 'jeans', 'shorts', 'sneakers', 'boots', 'shades', 'chain',
    'polo', 'buttonup', 'sweater', 'sailor', 'biker', 'skirt', 'slacks', 'gown', 'dress', 'crop',
    'fedora', 'heels', 'oxfords', 'specs', 'beanie',
    'flatcap', 'durag', 'homburg', 'pillbox', 'beret', 'bucket', 'sunhat', 'tophat',
    'vest', 'overalls', 'jumpsuit', 'kimono', 'apron', 'stole', 'belt', 'scarf',
    'watch', 'ring', 'hoops', 'studs', 'sandals', 'necktie', 'pearls', 'choker', 'wristband',
    'backpack', 'tote', 'clutch', 'crossbody', 'sling', 'satchel', 'duffel', 'briefcase',
    'bowtie', 'headband', 'bandana', 'visor', 'scrunchie', 'bigbow', 'headphones', 'lei', 'bangle',
    'ropechain', 'cuban', 'figaro', 'boxchain',
    'mask', 'flowercrown', 'veil', 'eyepatch', 'monocle', 'suspenders', 'daisy', 'holster', 'pendant',
    'slippers', 'hightops', 'workboots', 'ankleboots',
    'tennis', 'drops', 'medal', 'rosary', 'dogtags', 'fascinator', 'piratehat',
    'balaclava', 'cape', 'capelet', 'opera', 'gloves', 'socks',
    'nosering', 'lipring', 'browbar', 'armlet', 'pauldron', 'garter',
    'kneepad', 'kneestrap', 'spurs', 'bandolier', 'lapel', 'grillz',
    'cigarette', 'cigar', 'cigarillo', 'blunt', 'joint', 'pipe', 'vape',
    'balloon', 'lollipop', 'plushie', 'parasol', 'bouquet',
    'crackpipe', 'methpipe', 'armband', 'book', 'coffee', 'whiskey',
    'camera', 'sword', 'katana', 'machete', 'rifle', 'smg',
    'pistol', 'knuckles', 'switchblade'
  ];

  function loadDolls() {}

  /* Street people are the pixel bodies. Image files are not loaded. */
  var PERSON_FILES = ['person-a', 'person-b', 'person-c', 'person-d'];

  function loadPeople() {}

  function peopleSettled() {
    var i, im;
    for (i = 0; i < PERSON_FILES.length; i++) {
      im = personImgs[PERSON_FILES[i]];
      if (!im || !im.complete) return false;
    }
    return true;
  }

  /* person-a and person-b are the deeper skin. person-d and person-c are lighter. */
  function basePhoto(look) {
    var female = look && look.sex === 'female';
    var c = P.hexToRgb((look && look.skin) || '#e0a982');
    var lum = (c.r * 0.299 + c.g * 0.587 + c.b * 0.114) / 255;
    var key = female
      ? (lum < 0.66 ? 'person-a' : 'person-d')
      : (lum < 0.66 ? 'person-b' : 'person-c');
    var order = [key].concat(female
      ? ['person-a', 'person-d', 'person-c', 'person-b']
      : ['person-b', 'person-c', 'person-a', 'person-d']);
    var i, im;
    for (i = 0; i < order.length; i++) {
      im = personImgs[order[i]];
      if (photoOk(im)) return im;
    }
    return null;
  }

  /* Backdrop and magenta fringe go clear. The photograph itself is left as shot. */
  function cutFringe(canvas) {
    var g = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    var img = g.getImageData(0, 0, w, h);
    var d = img.data;
    var i, r, gv, b, a, sole = 0;
    for (i = 0; i < d.length; i += 4) {
      r = d[i]; gv = d[i + 1]; b = d[i + 2]; a = d[i + 3];
      if (a < 8 || (r > 150 && b > 90 && gv < 170 && r > gv + 28 && b > gv + 12)) {
        d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = 0;
      } else {
        d[i + 3] = 255;
        sole = (i / 4 / w) | 0;
      }
    }
    g.putImageData(img, 0, 0);
    return sole;
  }

  /* Clothing plates stay off. Icons and worn pieces are drawn. */
  function photoOk() {
    return false;
  }

  /* Prefer the plate named for this template. A cousin plate keeps the
     piece photographic when its own file has not loaded. */
  function plateImage(spec) {
    if (!spec) return null;
    var im = dollImgs[spec.file];
    if (photoOk(im)) return im;
    if (spec.alt) {
      im = dollImgs[spec.alt];
      if (photoOk(im)) return im;
    }
    return dollImgs[spec.file] || null;
  }

  /* Product shots leave the figure half-transparent. The backdrop stays clear. The body does not. */
  function solidifySubject(canvas) {
    var g = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    var img = g.getImageData(0, 0, w, h);
    var d = img.data;
    var i, a;
    for (i = 0; i < d.length; i += 4) {
      a = d[i + 3];
      if (a >= 12) d[i + 3] = 255;
      else { d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = 0; }
    }
    g.putImageData(img, 0, 0);
  }

  function dollsSettled() {
    var i;
    for (i = 0; i < DOLL_FILES.length; i++) {
      if (!dollImgs[DOLL_FILES[i]] || !dollImgs[DOLL_FILES[i]].complete) return false;
    }
    return true;
  }

  /* Measured from the body that is actually on the canvas. Clothes and
     jewellery use these anchors, so a hat fits the skull and a sleeve fits the arm. */
  var silCache = {};
  var dressSil = null;

  function measureSilhouette(canvas) {
    var data = canvas.getContext('2d').getImageData(0, 0, DW, DH).data;
    var rows = new Array(DH);
    var y, top = -1, bot = 0;
    for (y = 0; y < DH; y++) {
      rows[y] = rowRuns(data, y);
      if (rows[y].length) {
        if (top < 0) top = y;
        bot = y;
      }
    }
    if (top < 0) return null;
    function widthAt(yy) {
      var rs = rows[yy];
      if (!rs || !rs.length) return 0;
      return rs[rs.length - 1].x1 - rs[0].x0 + 1;
    }
    function spanAt(yy) {
      var rs = rows[yy];
      if (!rs || !rs.length) return null;
      return { x0: rs[0].x0, x1: rs[rs.length - 1].x1 };
    }
    var bodyH = Math.max(1, bot - top);
    var neck = top + 16;
    var neckW = 999;
    var yN0 = top + ((bodyH * 0.08) | 0);
    var yN1 = Math.min(bot, top + ((bodyH * 0.28) | 0));
    for (y = yN0; y <= yN1; y++) {
      var nw = widthAt(y);
      if (nw >= 8 && nw < neckW) { neckW = nw; neck = y; }
    }
    var rise = Math.min(bot - 10, neck + 8);
    var riseLimit = Math.min(bot - 8, neck + ((bodyH * 0.22) | 0));
    for (y = neck + 1; y <= riseLimit; y++) {
      if (widthAt(y) >= neckW * 2.15 && widthAt(Math.min(bot, y + 3)) >= neckW * 2) {
        rise = y;
        break;
      }
    }
    var peak = 0;
    var yPeak = Math.min(bot, rise + 20);
    for (y = rise; y < yPeak; y++) peak = Math.max(peak, widthAt(y));
    var shoulder = rise;
    for (y = rise; y < yPeak; y++) {
      if (widthAt(y) >= peak * 0.84) { shoulder = y; break; }
    }
    var hx0 = DW, hx1 = 0;
    for (y = top; y < neck; y++) {
      var sp = spanAt(y);
      if (!sp) continue;
      if (sp.x0 < hx0) hx0 = sp.x0;
      if (sp.x1 > hx1) hx1 = sp.x1;
    }
    if (hx1 <= hx0) { hx0 = 85; hx1 = 106; }
    var cx = (hx0 + hx1) / 2;
    function legPair(yy) {
      var rs = rows[yy] || [];
      var big = [];
      var i, r, rw;
      for (i = 0; i < rs.length; i++) {
        r = rs[i];
        rw = r.x1 - r.x0 + 1;
        if (rw >= 8) big.push(r);
      }
      if (big.length !== 2) return null;
      var L = big[0], R = big[1];
      if (!(L.x1 < cx - 1 && R.x0 > cx + 1)) return null;
      if (Math.abs((L.x1 + R.x0) / 2 - cx) > 14) return null;
      var lw = L.x1 - L.x0 + 1, rw2 = R.x1 - R.x0 + 1;
      var lo = Math.min(lw, rw2), hi = Math.max(lw, rw2);
      if (lo < 8 || hi > lo * 1.85) return null;
      return { L: L, R: R };
    }
    var split = null;
    var scan0 = top + ((bodyH * 0.38) | 0);
    var scan1 = top + ((bodyH * 0.78) | 0);
    for (y = scan0; y < scan1; y++) {
      var ok = true;
      var k;
      for (k = 0; k < 5; k++) {
        if (!legPair(y + k)) { ok = false; break; }
      }
      if (ok) { split = y; break; }
    }
    if (split == null) split = top + ((bodyH * 0.58) | 0);
    function torsoRun(yy) {
      var rs = rows[yy] || [];
      var i, r;
      for (i = 0; i < rs.length; i++) {
        r = rs[i];
        if (r.x0 <= cx && r.x1 >= cx) return r;
      }
      return null;
    }
    var chest = [];
    for (y = shoulder + 4; y < split - 4; y++) {
      var tr = torsoRun(y);
      if (!tr || (rows[y] || []).length < 2) continue;
      chest.push((tr.x1 - tr.x0) / 2);
    }
    chest.sort(function (a, b) { return a - b; });
    var torsoHalf = chest.length ? chest[(chest.length / 5) | 0] : Math.max(10, (hx1 - hx0) * 0.9);
    var sh = spanAt(shoulder);
    var shoulderHalf = sh ? (sh.x1 - sh.x0 + 1) / 2 : torsoHalf * 1.3;
    var waistY = shoulder + (((split - shoulder) * 0.55) | 0);
    var waistHalf = torsoHalf;
    var wy0 = shoulder + (((split - shoulder) * 0.2) | 0);
    var wy1 = shoulder + (((split - shoulder) * 0.78) | 0);
    for (y = wy0; y <= wy1; y++) {
      var trw = torsoRun(y);
      if (!trw || (rows[y] || []).length < 2) continue;
      var half = (trw.x1 - trw.x0) / 2;
      if (half > shoulderHalf) continue;
      if (half < waistHalf) { waistHalf = half; waistY = y; }
    }
    var hip = spanAt(Math.max(0, split - 1));
    var hipHalf = hip ? (hip.x1 - hip.x0 + 1) / 2 : shoulderHalf;
    function armsAt(yy) {
      var trA = torsoRun(yy);
      if (!trA) return { left: null, right: null };
      var left = null, right = null;
      var rsA = rows[yy] || [];
      var iA, rA;
      for (iA = 0; iA < rsA.length; iA++) {
        rA = rsA[iA];
        if (rA.x1 - rA.x0 + 1 > 18) continue;
        if (rA.x1 < trA.x0 - 1) left = rA;
        else if (rA.x0 > trA.x1 + 1) right = rA;
      }
      return { left: left, right: right };
    }
    var handY = shoulder + 8;
    for (y = shoulder + 6; y < split; y++) {
      var sd = armsAt(y);
      if (sd.left && sd.right) handY = y;
    }
    var ankle = bot - 18;
    var minLeg = 1e9;
    for (y = split + 12; y <= bot - 10; y++) {
      var pair = legPair(y);
      if (!pair) continue;
      var tw = (pair.L.x1 - pair.L.x0) + (pair.R.x1 - pair.R.x0);
      if (tw < minLeg) { minLeg = tw; ankle = y; }
    }
    var feet = legPair(Math.min(bot - 1, ankle + 6)) || legPair(Math.max(0, bot - 2));
    var hands = armsAt(handY);
    var leg = legPair(Math.min(bot - 4, split + 18)) || feet;
    function boxOf(run, yy, fallbackX) {
      if (!run) return { x: fallbackX, y: yy, w: 10, h: 8, cx: fallbackX + 5 };
      return { x: run.x0, y: yy, w: run.x1 - run.x0 + 1, h: 8, cx: (run.x0 + run.x1) / 2 };
    }
    return {
      cx: cx,
      head: { x: hx0, y: top, w: hx1 - hx0 + 1, h: Math.max(8, neck - top) },
      shoulder: shoulder,
      neck: neck,
      neckHalf: Math.max(4, neckW / 2),
      torsoHalf: torsoHalf,
      shoulderHalf: shoulderHalf,
      spanW: peak,
      waistY: waistY,
      waistHalf: waistHalf,
      split: split,
      hipHalf: hipHalf,
      armLo: shoulder + Math.max(8, ((handY - shoulder) * 0.48) | 0),
      armHi: handY,
      ankle: ankle,
      sole: bot,
      wristL: boxOf(hands.left, handY, cx - shoulderHalf),
      wristR: boxOf(hands.right, handY, cx + shoulderHalf - 8),
      legL: boxOf(leg && leg.L, split + 16, cx - 16),
      legR: boxOf(leg && leg.R, split + 16, cx + 8),
      footL: boxOf(feet && feet.L, ankle, cx - 14),
      footR: boxOf(feet && feet.R, ankle, cx + 4),
      soleSpan: spanAt(bot) || spanAt(Math.max(0, bot - 1))
    };
  }

  function silhouette(sex) {
    if (dressSil) return dressSil;
    if (silCache[sex]) return silCache[sex];
    var im = dollImgs['body-' + sex];
    if (!photoOk(im)) return null;
    var c = P.makeCanvas(DW, DH);
    var g = c.getContext('2d');
    g.drawImage(im, 0, 0, DW, DH);
    solidifySubject(c);
    var rec = measureSilhouette(c);
    if (rec) silCache[sex] = rec;
    return rec;
  }

  function layoutOf(sex) {
    var sil = silhouette(sex);
    var b = sil
      ? {
        x: Math.round(sil.cx - Math.max(sil.hipHalf, sil.torsoHalf)),
        y: sil.head.y,
        w: Math.round(Math.max(sil.hipHalf, sil.torsoHalf) * 2),
        h: Math.max(10, sil.sole - sil.head.y)
      }
      : (sex === 'female' ? { x: 68, y: 14, w: 56, h: 202 } : { x: 63, y: 14, w: 66, h: 202 });
    /* The photo skull is much narrower than the shoulders. Hair and hats use this box. */
    var head = sil ? sil.head : { x: b.x + b.w * 0.32, y: b.y, w: b.w * 0.34, h: b.h * 0.13 };
    var cx = sil ? sil.cx : (head.x + head.w / 2);
    var neckY = sil ? sil.neck : (b.y + b.h * 0.16);
    var chestW = sil ? sil.torsoHalf * 1.55 : b.w * 0.62;
    var chainH = sil ? Math.max(18, (sil.waistY - neckY) * 0.62) : b.h * 0.2;
    return {
      box: b,
      sil: sil,
      head: head,
      face: { cx: cx, cy: head.y + head.h * 0.46, rx: head.w * 0.46, ry: head.h * 0.42 },
      eyes: { x: head.x + head.w * 0.06, y: head.y + head.h * 0.4, w: head.w * 0.88, h: head.h * 0.26 },
      mouth: { x: head.x + head.w * 0.22, y: head.y + head.h * 0.62, w: head.w * 0.56, h: head.h * 0.2 },
      torso: { x: cx - (sil ? sil.torsoHalf : b.w * 0.32), y: sil ? sil.shoulder : b.y + b.h * 0.17, w: sil ? sil.torsoHalf * 2 : b.w * 0.64, h: sil ? (sil.waistY - sil.shoulder) : b.h * 0.34 },
      tank: { x: cx - (sil ? sil.torsoHalf * 0.78 : b.w * 0.24), y: sil ? sil.shoulder + 4 : b.y + b.h * 0.18, w: sil ? sil.torsoHalf * 1.56 : b.w * 0.48, h: sil ? (sil.waistY - sil.shoulder) : b.h * 0.32 },
      hoodie: { x: cx - (sil ? sil.torsoHalf * 1.15 : b.w * 0.4), y: sil ? sil.neck - 2 : b.y + b.h * 0.1, w: sil ? sil.torsoHalf * 2.3 : b.w * 0.8, h: sil ? (sil.armHi - sil.neck) : b.h * 0.42 },
      legs: { x: cx - (sil ? sil.hipHalf : b.w * 0.3), y: sil ? sil.waistY : b.y + b.h * 0.46, w: sil ? sil.hipHalf * 2 : b.w * 0.6, h: sil ? (sil.ankle - sil.waistY) : b.h * 0.4 },
      shorts: { x: cx - (sil ? sil.hipHalf : b.w * 0.3), y: sil ? sil.waistY : b.y + b.h * 0.45, w: sil ? sil.hipHalf * 2 : b.w * 0.6, h: sil ? Math.max(16, (sil.split - sil.waistY) + sil.torsoHalf) : b.h * 0.18 },
      feet: { x: b.x - b.w * 0.02, y: sil ? sil.ankle - 4 : b.y + b.h * 0.82, w: b.w * 1.04, h: sil ? (sil.sole - sil.ankle + 8) : b.h * 0.18 },
      neck: { x: cx - head.w * 0.7, y: neckY - 2, w: head.w * 1.4, h: head.h * 0.45 },
      chain: { x: cx - chestW / 2, y: neckY - 1, w: chestW, h: chainH },
      cap: { x: head.x - head.w * 0.42, y: head.y - head.h * 0.72, w: head.w * 1.84, h: head.h * 0.95 },
      shades: { x: head.x - head.w * 0.14, y: head.y + head.h * 0.3, w: head.w * 1.28, h: head.h * 0.32 }
    };
  }

  function plateRect(tpl, lay) {
    if (tpl === 'shorts') return lay.shorts;
    if (tpl === 'jeans' || tpl === 'cargo') return lay.legs;
    if (tpl === 'sneakers' || tpl === 'boots') return lay.feet;
    if (tpl === 'cap') return lay.cap;
    if (tpl === 'shades') return lay.shades;
    if (tpl === 'tank') return lay.tank;
    if (tpl === 'hoodie') return lay.hoodie;
    if (tpl === 'tee' || tpl === 'stripetee') return lay.torso;
    if (PLATE[tpl] && PLATE[tpl].file === 'chain') return lay.chain;
    return lay.neck;
  }

  function plateAnchor(tpl) {
    if (tpl === 'sneakers' || tpl === 'boots' || tpl === 'cap') return 'bottom';
    if (tpl === 'shades') return 'mid';
    return 'top';
  }

  function plateFit(tpl) {
    if (tpl === 'cap' || tpl === 'shades' || tpl === 'sneakers' || tpl === 'boots') return 'contain';
    if (PLATE[tpl] && PLATE[tpl].file === 'chain') return 'contain';
    return 'cover';
  }

  function paintPlate(ctx, im, rect, anchor, tintHex, tintA, crop, fit) {
    if (!photoOk(im) || !rect || rect.w < 2 || rect.h < 2) return;
    var sc = tintScratch.getContext('2d');
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.clearRect(0, 0, DW, DH);
    sc.imageSmoothingEnabled = true;
    var sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight;
    if (crop) {
      sx = sw * crop.x; sy = sh * crop.y; sw = sw * crop.w; sh = sh * crop.h;
    } else {
      var gb = garmentPixels(im);
      if (gb && gb.box) {
        sx = gb.box.x; sy = gb.box.y; sw = gb.box.w; sh = gb.box.h;
      }
    }
    var cover = fit === 'cover';
    var s = cover ? Math.max(rect.w / sw, rect.h / sh) : Math.min(rect.w / sw, rect.h / sh);
    var dw = sw * s, dh = sh * s;
    var x = rect.x + (rect.w - dw) / 2;
    var y = rect.y;
    if (anchor === 'bottom') y = rect.y + rect.h - dh;
    else if (anchor === 'mid') y = rect.y + (rect.h - dh) / 2;
    sc.drawImage(im, sx, sy, sw, sh, x, y, dw, dh);
    if (tintHex && tintA) dyeDrawn(tintHex, tintA);
    else clearFringe();
    ctx.drawImage(tintScratch, 0, 0);
  }

  function tintSkin(canvas, hex) {
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, DW, DH);
    var d = img.data;
    var c = P.hexToRgb(hex || '#e0a982');
    var i, r, g, b, lum, k, nr, ng, nb;
    for (i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 24) continue;
      r = d[i]; g = d[i + 1]; b = d[i + 2];
      if (b > r + 8 && b > g) continue;
      if (r > 200 && g > 200 && b > 200) continue;
      if (Math.abs(r - g) < 16 && Math.abs(g - b) < 16 && r > 90 && r < 210) continue;
      if (!(r > 80 && r + 8 > b && g > 45 && r - g < 90)) continue;
      lum = (r * 0.4 + g * 0.4 + b * 0.2) / 255;
      k = 0.5;
      nr = r * (1 - k) + c.r * lum * 1.35 * k;
      ng = g * (1 - k) + c.g * lum * 1.35 * k;
      nb = b * (1 - k) + c.b * lum * 1.35 * k;
      d[i] = nr < 0 ? 0 : (nr > 255 ? 255 : nr);
      d[i + 1] = ng < 0 ? 0 : (ng > 255 ? 255 : ng);
      d[i + 2] = nb < 0 ? 0 : (nb > 255 ? 255 : nb);
    }
    ctx.putImageData(img, 0, 0);
  }

  /* Flat colour washes hide the weave. Keep the cloth's light and dark, and drop
     the pink fringe that transparent product-shot pixels leave behind. */
  function fringePixel(r, g, b, a) {
    if (a < 32) return true;
    return r > 150 && b > 90 && g < 170 && r > g + 28 && b > g + 12;
  }

  function clearFringe() {
    var sc = tintScratch.getContext('2d');
    var img = sc.getImageData(0, 0, DW, DH);
    var d = img.data;
    var i;
    for (i = 0; i < d.length; i += 4) {
      if (fringePixel(d[i], d[i + 1], d[i + 2], d[i + 3])) {
        d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = 0;
      }
    }
    sc.putImageData(img, 0, 0);
  }

  function dyeDrawn(hex, amount) {
    var sc = tintScratch.getContext('2d');
    var img = sc.getImageData(0, 0, DW, DH);
    var d = img.data;
    var c = P.hexToRgb(hex);
    var i, a, lum, nr, ng, nb;
    for (i = 0; i < d.length; i += 4) {
      a = d[i + 3];
      if (fringePixel(d[i], d[i + 1], d[i + 2], a)) {
        d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = 0; continue;
      }
      lum = (d[i] * 0.3 + d[i + 1] * 0.5 + d[i + 2] * 0.2) / 255;
      nr = d[i] * (1 - amount) + c.r * (0.35 + lum * 0.85) * amount;
      ng = d[i + 1] * (1 - amount) + c.g * (0.35 + lum * 0.85) * amount;
      nb = d[i + 2] * (1 - amount) + c.b * (0.35 + lum * 0.85) * amount;
      d[i] = nr > 255 ? 255 : nr;
      d[i + 1] = ng > 255 ? 255 : ng;
      d[i + 2] = nb > 255 ? 255 : nb;
    }
    sc.putImageData(img, 0, 0);
  }

  /* Older plates arrived in a tee, jeans and sneakers. Those files are base
     meshes now, so this is unused. Left here so a dressed plate can be
     flattened without putting the garment silhouette back under the closet. */
  function stripGarments(canvas, lay, skinHex) {
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, DW, DH);
    var d = img.data;
    var c = P.hexToRgb(skinHex || '#e0a982');
    var box = lay.box;
    var mid = box.x + box.w / 2;
    var half = box.w * 0.55;
    var y, x, i, r, g, b, maxc, minc, chroma, lum, side, k, nr, ng, nb, shirt, denim, shoe;
    for (y = 46; y < DH; y++) {
      for (x = box.x - 10; x <= box.x + box.w + 10; x++) {
        if (x < 0 || x >= DW) continue;
        i = (y * DW + x) * 4;
        if (d[i + 3] < 24) continue;
        r = d[i]; g = d[i + 1]; b = d[i + 2];
        maxc = r > g ? (r > b ? r : b) : (g > b ? g : b);
        minc = r < g ? (r < b ? r : b) : (g < b ? g : b);
        chroma = maxc - minc;
        if (r > 90 && r > g + 10 && r > b + 18 && chroma > 26) continue;
        shirt = y <= 114 && chroma < 32 && r > 45 && b < r + 24;
        denim = y >= 104 && y < 198 && b + 8 >= r && b + 6 >= g && b > 30 && r < 200;
        shoe = y >= 196 && minc > 145 && chroma < 48;
        if (!shirt && !denim && !shoe) continue;
        lum = (r * 0.4 + g * 0.4 + b * 0.2) / 255;
        side = (x - mid) / half;
        if (side < 0) side = -side;
        if (side > 1) side = 1;
        k = (0.62 + lum * 0.55) * (0.86 + 0.14 * (1 - side * side));
        nr = c.r * k; ng = c.g * k; nb = c.b * k;
        d[i] = nr > 255 ? 255 : nr;
        d[i + 1] = ng > 255 ? 255 : ng;
        d[i + 2] = nb > 255 ? 255 : nb;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function paintUnderwear(ctx, sex, lay, topless) {
    var b = lay.box;
    var cloth = sex === 'female' ? '#f4d6e2' : '#2c3a58';
    var edge = sex === 'female' ? '#e7b8c8' : '#6a7a9a';
    var line = sex === 'female' ? '#c47a90' : '#1c2840';
    var uy = b.y + b.h * 0.46;
    var uh = Math.max(8, b.h * 0.07);
    var ux = b.x + b.w * 0.22;
    var uw = b.w * 0.56;
    ctx.save();
    ctx.fillStyle = cloth;
    if (sex === 'female' && !topless) {
      var cupY = b.y + b.h * 0.3;
      var cupRx = b.w * 0.15;
      var cupRy = b.h * 0.04;
      ctx.beginPath();
      ctx.ellipse(b.x + b.w * 0.36, cupY, cupRx, cupRy, 0, 0, Math.PI * 2);
      ctx.ellipse(b.x + b.w * 0.64, cupY, cupRx, cupRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = line;
      ctx.fillRect(b.x + b.w * 0.48, cupY - cupRy * 0.15, Math.max(1, b.w * 0.04), cupRy * 1.1);
      ctx.fillStyle = cloth;
    }
    ctx.beginPath();
    ctx.moveTo(ux, uy);
    ctx.quadraticCurveTo(b.x + b.w * 0.5, uy + uh * 1.15, ux + uw, uy);
    ctx.lineTo(ux + uw * 0.82, uy + uh);
    ctx.quadraticCurveTo(b.x + b.w * 0.5, uy + uh * 0.72, ux + uw * 0.18, uy + uh);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = edge;
    ctx.fillRect(ux, uy, uw, Math.max(1, uh * 0.14));
    ctx.fillStyle = line;
    ctx.fillRect(b.x + b.w * 0.47, uy, Math.max(1, b.w * 0.06), uh * 0.85);
    ctx.restore();
  }

  var garmentCache = {};

  function rowRuns(data, y) {
    var runs = [];
    var x, a, start = -1;
    if (y < 0 || y >= DH) return runs;
    for (x = 0; x < DW; x++) {
      a = data[(y * DW + x) * 4 + 3];
      if (a > 40) {
        if (start < 0) start = x;
      } else if (start >= 0) {
        runs.push({ x0: start, x1: x - 1 });
        start = -1;
      }
    }
    if (start >= 0) runs.push({ x0: start, x1: DW - 1 });
    return runs;
  }

  /* Hands hang beside the hips. A shirt uses the span through the chest.
     Pants and shoes stay on the runs that actually cross the hips. */
  function coreRuns(data, y, mode) {
    var runs = rowRuns(data, y);
    var mid = 96;
    var i, r, keep = [];
    if (!runs.length) return runs;
    if (mode === 'torso' || mode === 'tank') {
      for (i = 0; i < runs.length; i++) {
        r = runs[i];
        if (r.x0 <= mid && r.x1 >= mid) return [r];
      }
      return runs;
    }
    for (i = 0; i < runs.length; i++) {
      r = runs[i];
      if (r.x1 >= 78 && r.x0 <= 114) keep.push(r);
    }
    return keep.length ? keep : runs;
  }

  function garmentPixels(im) {
    if (!photoOk(im)) return null;
    if (garmentCache[im.src]) return garmentCache[im.src];
    var c = P.makeCanvas(im.naturalWidth, im.naturalHeight);
    var gctx = c.getContext('2d');
    gctx.drawImage(im, 0, 0);
    var img = gctx.getImageData(0, 0, c.width, c.height);
    var d = img.data;
    var w = c.width, h = c.height;
    var minX = w, minY = h, maxX = 0, maxY = 0, x, y, a, n = 0;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        a = d[(y * w + x) * 4 + 3];
        if (a < 180) continue;
        n++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
    var rec = {
      w: w, h: h, d: d,
      box: n ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 } : null
    };
    garmentCache[im.src] = rec;
    return rec;
  }

  function clothAt(g, x, y) {
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) return null;
    var i = (y * g.w + x) * 4;
    if (g.d[i + 3] < 180) return null;
    return { r: g.d[i], g: g.d[i + 1], b: g.d[i + 2] };
  }

  function sampleCloth(g, u, v) {
    var box = g.box;
    var ix = (box.x + u * (box.w - 1)) | 0;
    var iy = (box.y + v * (box.h - 1)) | 0;
    var pix = clothAt(g, ix, iy);
    var o;
    if (pix) return pix;
    for (o = 1; o <= 8; o++) {
      pix = clothAt(g, ix - o, iy) || clothAt(g, ix + o, iy);
      if (pix) return pix;
    }
    return null;
  }

  /* Hang the cloth on the body. u/v stay inside the garment panel (the shirt
     body, not the sleeve wings) so the collar and hem land on the body.
     Each row follows that row's width, so a hem curves instead of cutting straight. */
  function drapeOnBody(canvas, im, y0, y1, tint, mode, uv) {
    var g = garmentPixels(im);
    if (!g || !g.box) return;
    var anc = silhouette(layerSex === 'female' ? 'female' : 'male');
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, DW, DH);
    var d = img.data;
    var tintRgb = tint && tint.hex ? P.hexToRgb(tint.hex) : null;
    var ta = tint && tint.a ? tint.a : 0;
    var u0 = uv && uv.u0 != null ? uv.u0 : 0;
    var u1 = uv && uv.u1 != null ? uv.u1 : 1;
    var v0 = uv && uv.v0 != null ? uv.v0 : 0;
    var v1 = uv && uv.v1 != null ? uv.v1 : 1;
    var y, runs, spans, s, span, x, u, edge, v, vs, sample, k, lum, nr, ng, nb, di, L, R, half, left, right;
    if (y0 < 0) y0 = 0;
    if (y1 > DH - 1) y1 = DH - 1;
    for (y = y0; y <= y1; y++) {
      runs = coreRuns(d, y, mode === 'hips' ? 'torso' : mode);
      if (!runs.length) continue;
      spans = [];
      if (mode === 'tank' && anc) {
        half = anc.torsoHalf * 0.78;
        spans.push({ x0: anc.cx - half, x1: anc.cx + half, u0: u0, u1: u1 });
      } else if (mode === 'torso' && anc) {
        half = anc.torsoHalf;
        spans.push({ x0: anc.cx - half, x1: anc.cx + half, u0: u0, u1: u1 });
      } else if (mode === 'hips' && anc) {
        half = anc.hipHalf;
        spans.push({ x0: anc.cx - half, x1: anc.cx + half, u0: u0, u1: u1 });
      } else if (mode === 'legs' && runs.length >= 2) {
        left = runs[0];
        right = runs[runs.length - 1];
        spans.push({ x0: left.x0, x1: left.x1, u0: u0 + (u1 - u0) * 0.02, u1: u0 + (u1 - u0) * 0.46 });
        spans.push({ x0: right.x0, x1: right.x1, u0: u0 + (u1 - u0) * 0.54, u1: u0 + (u1 - u0) * 0.98 });
      } else if (mode === 'tank') {
        L = runs[0].x0;
        R = runs[0].x1;
        spans.push({ x0: L + (R - L) * 0.2, x1: R - (R - L) * 0.2, u0: u0, u1: u1 });
      } else {
        spans.push({ x0: runs[0].x0, x1: runs[runs.length - 1].x1, u0: u0, u1: u1 });
      }
      v = v0 + (y - y0) / Math.max(1, y1 - y0) * (v1 - v0);
      for (s = 0; s < spans.length; s++) {
        span = spans[s];
        if (span.x1 - span.x0 < 2) continue;
        for (x = span.x0 | 0; x <= span.x1; x++) {
          if (x < 0 || x >= DW) continue;
          di = (y * DW + x) * 4;
          if (d[di + 3] < 40) continue;
          u = span.u0 + (x - span.x0) / (span.x1 - span.x0) * (span.u1 - span.u0);
          edge = Math.abs((u - (span.u0 + span.u1) / 2) / Math.max(0.001, (span.u1 - span.u0) / 2));
          if (edge > 1) edge = 1;
          vs = v + edge * edge * 0.035 * (v1 - v0);
          if (vs > v1) vs = v1;
          if (vs < v0) vs = v0;
          if (u < 0) u = 0;
          if (u > 1) u = 1;
          sample = sampleCloth(g, u, vs);
          if (!sample) continue;
          k = 0.78 + 0.22 * Math.sin(Math.max(0, Math.min(1, (u - span.u0) / Math.max(0.001, span.u1 - span.u0))) * Math.PI);
          nr = sample.r * k;
          ng = sample.g * k;
          nb = sample.b * k;
          if (tintRgb && ta) {
            lum = (sample.r * 0.3 + sample.g * 0.5 + sample.b * 0.2) / 255;
            nr = nr * (1 - ta) + tintRgb.r * (0.35 + lum * 0.85) * ta;
            ng = ng * (1 - ta) + tintRgb.g * (0.35 + lum * 0.85) * ta;
            nb = nb * (1 - ta) + tintRgb.b * (0.35 + lum * 0.85) * ta;
          }
          d[di] = nr < 0 ? 0 : (nr > 255 ? 255 : nr);
          d[di + 1] = ng < 0 ? 0 : (ng > 255 ? 255 : ng);
          d[di + 2] = nb < 0 ? 0 : (nb > 255 ? 255 : nb);
          d[di + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  /* Product sleeves lie sideways in the photo. Turn that wing down each arm. */
  function drapeSleeves(canvas, im, tint, reach) {
    var g = garmentPixels(im);
    var anc = silhouette(layerSex === 'female' ? 'female' : 'male');
    if (!g || !g.box || !anc) return;
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, DW, DH);
    var d = img.data;
    var tintRgb = tint && tint.hex ? P.hexToRgb(tint.hex) : null;
    var ta = tint && tint.a ? tint.a : 0;
    var armSpan = Math.max(8, anc.armHi - anc.shoulder);
    var y0 = anc.shoulder - 1;
    var y1 = reach === 'long'
      ? anc.armHi - Math.max(6, armSpan * 0.18)
      : anc.shoulder + Math.max(6, armSpan * 0.3);
    var y, runs, i, r, along, side;
    if (y1 < y0 + 4) y1 = y0 + 4;
    for (y = y0; y <= y1; y++) {
      runs = rowRuns(d, y);
      along = (y - y0) / Math.max(1, y1 - y0);
      for (i = 0; i < runs.length; i++) {
        r = runs[i];
        if (r.x0 <= anc.cx && r.x1 >= anc.cx) {
          /* Fused shoulder: only the cloth outside the torso is sleeve. */
          if (r.x0 < anc.cx - anc.torsoHalf) {
            paintSleeveRun(d, g, y, r.x0, anc.cx - anc.torsoHalf, along, true, tintRgb, ta);
          }
          if (r.x1 > anc.cx + anc.torsoHalf) {
            paintSleeveRun(d, g, y, anc.cx + anc.torsoHalf, r.x1, along, false, tintRgb, ta);
          }
          continue;
        }
        side = (r.x0 + r.x1) / 2 < anc.cx;
        if (Math.abs((r.x0 + r.x1) / 2 - anc.cx) < anc.torsoHalf * 0.45) continue;
        paintSleeveRun(d, g, y, r.x0, r.x1, along, side, tintRgb, ta);
      }
    }
    ctx.putImageData(img, 0, 0);
    function paintSleeveRun(data, gar, yy, x0, x1, alongArm, isLeft, rgb, amount) {
      var xx, di2, sample2, across2, su2, sv2, edge2, kk, lum2, nr2, ng2, nb2;
      if (x1 - x0 < 1) return;
      for (xx = x0 | 0; xx <= x1; xx++) {
        if (xx < 0 || xx >= DW) continue;
        di2 = (yy * DW + xx) * 4;
        if (data[di2 + 3] < 40) continue;
        across2 = (xx - x0) / (x1 - x0);
        if (!isLeft) across2 = 1 - across2;
        /* across2 0 is the outer cuff side of the photo wing. */
        su2 = isLeft ? (0.02 + (1 - alongArm) * 0.2) : (0.98 - (1 - alongArm) * 0.2);
        sv2 = 0.12 + across2 * 0.28;
        sample2 = sampleCloth(gar, su2, sv2);
        if (!sample2) continue;
        edge2 = Math.abs(across2 - 0.5) * 2;
        kk = 0.76 + 0.24 * (1 - edge2 * edge2);
        nr2 = sample2.r * kk;
        ng2 = sample2.g * kk;
        nb2 = sample2.b * kk;
        if (rgb && amount) {
          lum2 = (sample2.r * 0.3 + sample2.g * 0.5 + sample2.b * 0.2) / 255;
          nr2 = nr2 * (1 - amount) + rgb.r * (0.35 + lum2 * 0.85) * amount;
          ng2 = ng2 * (1 - amount) + rgb.g * (0.35 + lum2 * 0.85) * amount;
          nb2 = nb2 * (1 - amount) + rgb.b * (0.35 + lum2 * 0.85) * amount;
        }
        data[di2] = nr2 < 0 ? 0 : (nr2 > 255 ? 255 : nr2);
        data[di2 + 1] = ng2 < 0 ? 0 : (ng2 > 255 ? 255 : ng2);
        data[di2 + 2] = nb2 < 0 ? 0 : (nb2 > 255 ? 255 : nb2);
        data[di2 + 3] = 255;
      }
    }
  }

  /* The product hood is a ring at the top of the plate. Wear it around the skull, face open. */
  function paintHood(canvas, im, tint) {
    var g = garmentPixels(im);
    var anc = silhouette(layerSex === 'female' ? 'female' : 'male');
    if (!g || !g.box || !anc) return;
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, DW, DH);
    var d = img.data;
    var hd = anc.head;
    var cx = anc.cx;
    var cy = hd.y + hd.h * 0.42;
    var orx = Math.max(8, hd.w * 0.95);
    var ory = Math.max(8, hd.h * 0.9);
    var irx = Math.max(5, hd.w * 0.42);
    var iry = Math.max(5, hd.h * 0.46);
    var icy = hd.y + hd.h * 0.58;
    var tintRgb = tint && tint.hex ? P.hexToRgb(tint.hex) : null;
    var ta = tint && tint.a ? tint.a : 0;
    var y0 = (hd.y - 4) | 0;
    var y1 = (anc.shoulder + 4) | 0;
    var y, x, ox, oy, ix, iy, u, v, sample, k, lum, nr, ng, nb, di, inHood, cowl;
    if (y0 < 0) y0 = 0;
    if (y1 > DH - 1) y1 = DH - 1;
    for (y = y0; y <= y1; y++) {
      for (x = (cx - orx - 1) | 0; x <= cx + orx + 1; x++) {
        if (x < 0 || x >= DW) continue;
        di = (y * DW + x) * 4;
        ox = (x - cx) / orx;
        oy = (y - cy) / ory;
        inHood = ox * ox + oy * oy <= 1;
        ix = (x - cx) / irx;
        iy = (y - icy) / iry;
        if (ix * ix + iy * iy < 1) continue;
        cowl = y >= anc.neck && y <= anc.shoulder + 2 && Math.abs(x - cx) <= anc.torsoHalf * 0.72 && Math.abs(x - cx) >= hd.w * 0.28;
        if (!inHood && !cowl) continue;
        if (!inHood && d[di + 3] < 40) continue;
        u = 0.3 + ((x - (cx - orx)) / (orx * 2)) * 0.4;
        v = 0.03 + ((y - y0) / Math.max(1, y1 - y0)) * 0.16;
        if (u < 0.26) u = 0.26;
        if (u > 0.74) u = 0.74;
        sample = sampleCloth(g, u, v);
        if (!sample) continue;
        k = 0.78 + 0.22 * (1 - Math.min(1, ox * ox + oy * oy));
        nr = sample.r * k;
        ng = sample.g * k;
        nb = sample.b * k;
        if (tintRgb && ta) {
          lum = (sample.r * 0.3 + sample.g * 0.5 + sample.b * 0.2) / 255;
          nr = nr * (1 - ta) + tintRgb.r * (0.35 + lum * 0.85) * ta;
          ng = ng * (1 - ta) + tintRgb.g * (0.35 + lum * 0.85) * ta;
          nb = nb * (1 - ta) + tintRgb.b * (0.35 + lum * 0.85) * ta;
        }
        d[di] = nr > 255 ? 255 : nr;
        d[di + 1] = ng > 255 ? 255 : ng;
        d[di + 2] = nb > 255 ? 255 : nb;
        d[di + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    ctx.save();
    ctx.strokeStyle = '#d5d8de';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(cx - hd.w * 0.12, icy + iry * 0.15);
    ctx.lineTo(cx - hd.w * 0.16, anc.shoulder + (anc.waistY - anc.shoulder) * 0.36);
    ctx.moveTo(cx + hd.w * 0.12, icy + iry * 0.15);
    ctx.lineTo(cx + hd.w * 0.2, anc.shoulder + (anc.waistY - anc.shoulder) * 0.48);
    ctx.stroke();
    ctx.restore();
  }

  function paintStripes(canvas, y0, y1, hex) {
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, DW, DH);
    var d = img.data;
    var col = P.hexToRgb(hex || '#ffffff');
    var bands = [0.3, 0.48, 0.66, 0.84];
    var bi, y, x, runs, r0, edge, v, sag, i, mid;
    for (bi = 0; bi < bands.length; bi++) {
      for (y = y0; y <= y1; y++) {
        v = (y - y0) / Math.max(1, y1 - y0);
        runs = coreRuns(d, y, 'torso');
        if (!runs.length) continue;
        r0 = runs[0];
        mid = (r0.x0 + r0.x1) / 2;
        for (x = r0.x0; x <= r0.x1; x++) {
          edge = Math.abs((x - mid) / Math.max(1, (r0.x1 - r0.x0) / 2));
          sag = edge * edge * 0.06;
          if (Math.abs(v + sag - bands[bi]) > 0.016) continue;
          i = (y * DW + x) * 4;
          if (d[i + 3] < 40) continue;
          d[i] = col.r; d[i + 1] = col.g; d[i + 2] = col.b;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function paintCargoPockets(canvas, hex) {
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, DW, DH);
    var d = img.data;
    var col = P.hexToRgb(P.shade(hex || '#6a7a48', -0.28));
    var anc = silhouette(layerSex === 'female' ? 'female' : 'male');
    var y0 = anc ? anc.split + 8 : 140;
    var y, runs, leg, pocket, x0, x1, x, i;
    for (y = y0; y <= y0 + 12; y++) {
      runs = coreRuns(d, y, 'legs');
      for (leg = 0; leg < runs.length; leg++) {
        pocket = runs[leg];
        x0 = pocket.x0 + (pocket.x1 - pocket.x0) * 0.15;
        x1 = pocket.x0 + (pocket.x1 - pocket.x0) * 0.7;
        for (x = x0 | 0; x <= x1; x++) {
          i = (y * DW + x) * 4;
          if (d[i + 3] < 40) continue;
          d[i] = d[i] * 0.55 + col.r * 0.45;
          d[i + 1] = d[i + 1] * 0.55 + col.g * 0.45;
          d[i + 2] = d[i + 2] * 0.55 + col.b * 0.45;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  /* Soles sit on the measured foot. High-tops stop above the ankle; boots climb the shin. */
  function shoeTop(kind) {
    var anc = silhouette(layerSex === 'female' ? 'female' : 'male');
    var ankle = anc ? anc.ankle : 198;
    var sole = anc ? Math.min(DH - 2, anc.sole) : 215;
    var lift = 3;
    if (kind === 'hightops') lift = 7;
    else if (kind === 'ankle') lift = 9;
    else if (kind === 'boot') lift = 14;
    else if (kind === 'work') lift = 16;
    return { y0: ankle - lift, y1: sole };
  }

  /* Top-down product shoes read as a pair lying at the feet. Paint a shoe
     that fills the foot itself, sole at the ground, lace down the centre. */
  function paintWornShoes(canvas, tpl, hex) {
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, DW, DH);
    var d = img.data;
    var boot = tpl === 'boots';
    var span = shoeTop(boot ? 'boot' : 'shoe');
    var y0 = span.y0;
    var y1 = span.y1;
    var upper = P.hexToRgb(hex || '#f2f2f2');
    var sole = P.hexToRgb(P.shade(hex || '#f2f2f2', -0.5));
    var lace = P.hexToRgb(P.shade(hex || '#f2f2f2', 0.4));
    var y, runs, leg, span, x, t, edge, k, nr, ng, nb, i, mid, onLace;
    for (y = y0; y <= y1; y++) {
      runs = coreRuns(d, y, 'legs');
      t = (y - y0) / Math.max(1, y1 - y0);
      for (leg = 0; leg < runs.length; leg++) {
        span = runs[leg];
        mid = (span.x0 + span.x1) / 2;
        for (x = span.x0; x <= span.x1; x++) {
          i = (y * DW + x) * 4;
          if (d[i + 3] < 40) continue;
          edge = Math.abs(x - mid) / Math.max(1, (span.x1 - span.x0) / 2);
          k = 0.72 + 0.28 * (1 - edge * edge);
          onLace = !boot && t < 0.62 && Math.abs(x - mid) <= 1;
          if (t > 0.72) { nr = sole.r; ng = sole.g; nb = sole.b; }
          else if (onLace) { nr = lace.r; ng = lace.g; nb = lace.b; }
          else { nr = upper.r * k; ng = upper.g * k; nb = upper.b * k; }
          d[i] = nr > 255 ? 255 : nr;
          d[i + 1] = ng > 255 ? 255 : ng;
          d[i + 2] = nb > 255 ? 255 : nb;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  /* Cloth light follows the round of the body. Fabric changes the highlight. */
  function clothRgb(hex, u, x, y, fabric) {
    var c = P.hexToRgb(hex || '#888888');
    var uu = u < 0 ? 0 : (u > 1 ? 1 : u);
    var k = 0.56 + 0.44 * Math.sin(uu * Math.PI);
    var n = (((x * 17 + y * 31) ^ (x * 131)) & 255) / 255;
    if (fabric === 'silk') {
      k = 0.42 + 0.7 * Math.pow(Math.sin(uu * Math.PI), 0.4);
      if (Math.abs(uu - 0.34) < 0.05) k += 0.35;
      k += Math.sin(y * 0.45 + uu * 9) * 0.05;
    } else if (fabric === 'leather') {
      k = 0.38 + (Math.abs(uu - 0.3) < 0.06 ? 0.72 : 0.1);
    } else if (fabric === 'denim') {
      k *= 0.9;
      if (((x + y * 2) & 3) === 0) k += 0.1;
      if (uu < 0.08 || uu > 0.92) k += 0.1;
    } else if (fabric === 'knit') {
      if ((y % 3) === 0) k *= 0.8;
    } else if (fabric === 'nylon') {
      k = 0.48 + 0.62 * Math.sin(uu * Math.PI) * Math.sin(uu * Math.PI);
    } else {
      k += (n - 0.5) * 0.07;
      k += Math.sin(uu * 8 + y * 0.04) * 0.035;
    }
    if (k < 0.15) k = 0.15;
    if (k > 1.35) k = 1.35;
    return { r: c.r * k, g: c.g * k, b: c.b * k };
  }

  function putRgb(d, x, y, col) {
    if (x < 0 || y < 0 || x >= DW || y >= DH) return;
    var i = (y * DW + x) * 4;
    d[i] = col.r > 255 ? 255 : col.r;
    d[i + 1] = col.g > 255 ? 255 : col.g;
    d[i + 2] = col.b > 255 ? 255 : col.b;
    d[i + 3] = 255;
  }

  /* Body box the photo actually occupies. Garments are cut from this, not from noisy row edges. */
  function figure() {
    var female = layerSex === 'female';
    var b = female ? { x: 68, y: 14, w: 56, h: 202 } : { x: 63, y: 14, w: 66, h: 202 };
    return {
      female: female,
      cx: b.x + b.w / 2,
      arm: b.w * 0.5,
      chest: b.w * 0.36,
      waist: b.w * 0.29,
      hip: b.w * 0.40,
      thigh: b.w * 0.16,
      calf: b.w * 0.125,
      gap: female ? 5 : 6,
      bustY: b.y + 56,
      waistY: b.y + 96,
      kneeY: b.y + 154
    };
  }

  function shadeStyle(ctx, hex, fabric) {
    var c = P.hexToRgb(hex || '#888888');
    function css(k) {
      var r = c.r * k, g = c.g * k, b = c.b * k;
      if (r > 255) r = 255;
      if (g > 255) g = 255;
      if (b > 255) b = 255;
      return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
    }
    var g = ctx.createLinearGradient(58, 46, 136, 80);
    if (fabric === 'silk') {
      g.addColorStop(0, css(0.4));
      g.addColorStop(0.3, css(1.32));
      g.addColorStop(0.46, css(0.58));
      g.addColorStop(1, css(0.36));
    } else if (fabric === 'leather') {
      g.addColorStop(0, css(0.32));
      g.addColorStop(0.26, css(1.15));
      g.addColorStop(0.4, css(0.4));
      g.addColorStop(1, css(0.26));
    } else if (fabric === 'denim') {
      g.addColorStop(0, css(0.66));
      g.addColorStop(0.45, css(1.02));
      g.addColorStop(1, css(0.58));
    } else if (fabric === 'nylon') {
      g.addColorStop(0, css(0.5));
      g.addColorStop(0.36, css(1.22));
      g.addColorStop(1, css(0.55));
    } else if (fabric === 'knit') {
      g.addColorStop(0, css(0.8));
      g.addColorStop(0.5, css(1.04));
      g.addColorStop(1, css(0.76));
    } else {
      g.addColorStop(0, css(0.7));
      g.addColorStop(0.4, css(1.06));
      g.addColorStop(1, css(0.74));
    }
    ctx.fillStyle = g;
  }

  function detailCloth(ctx, hex, fabric, opt, accent) {
    var x, y;
    if (opt.pleat) {
      ctx.save();
      ctx.globalAlpha = 0.38;
      ctx.fillStyle = P.shade(hex, -0.3);
      for (x = 62; x < 140; x += 7) ctx.fillRect(x, 36, 3, 190);
      ctx.restore();
    }
    if (opt.check) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (x = 58; x < 142; x += 8) { ctx.moveTo(x, 36); ctx.lineTo(x, 220); }
      for (y = 40; y < 220; y += 8) { ctx.moveTo(58, y); ctx.lineTo(142, y); }
      ctx.stroke();
      ctx.restore();
    }
    if (opt.pin) {
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = P.shade(hex, 0.5);
      ctx.beginPath();
      for (x = 66; x < 132; x += 4) { ctx.moveTo(x, 36); ctx.lineTo(x, 220); }
      ctx.stroke();
      ctx.restore();
    }
    if (opt.baffle) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = P.shade(hex, -0.28);
      for (y = 50; y < 210; y += 8) ctx.fillRect(50, y, 100, 2);
      ctx.restore();
    }
    if (fabric === 'denim') {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = P.shade(hex, 0.28);
      ctx.beginPath();
      for (x = -30; x < 80; x += 4) { ctx.moveTo(70 + x, 90); ctx.lineTo(92 + x, 210); }
      ctx.stroke();
      ctx.restore();
    }
    if (fabric === 'knit') {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = '#1a1c22';
      for (y = 44; y < 220; y += 3) ctx.fillRect(50, y, 100, 1);
      ctx.restore();
    }
    if (fabric === 'silk' || fabric === 'leather') {
      ctx.save();
      ctx.globalAlpha = fabric === 'leather' ? 0.5 : 0.38;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = fabric === 'leather' ? 2 : 1.15;
      ctx.beginPath();
      ctx.moveTo(90, 48);
      ctx.quadraticCurveTo(96, 120, 88, 200);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.strokeStyle = P.shade(hex, -0.32);
    ctx.globalAlpha = fabric === 'silk' ? 0.32 : 0.24;
    ctx.lineWidth = fabric === 'leather' ? 1.4 : 1.1;
    var n = fabric === 'leather' ? 2 : (fabric === 'silk' ? 6 : 4);
    var i;
    for (i = 0; i < n; i++) {
      x = 74 + i * (46 / n);
      ctx.beginPath();
      ctx.moveTo(x, 46);
      ctx.bezierCurveTo(x + 5, 96, x - 4, 146, x + 1, 214);
      ctx.stroke();
    }
    ctx.restore();
  }

  function fillCut(ctx, hex, fabric, opt, accent, trace) {
    ctx.save();
    ctx.beginPath();
    trace(ctx);
    shadeStyle(ctx, hex, fabric || 'cotton');
    ctx.fill();
    ctx.strokeStyle = P.shade(hex || '#888888', -0.4);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.clip();
    detailCloth(ctx, hex || '#888888', fabric || 'cotton', opt, accent || '#f4f1ea');
    ctx.restore();
  }

  function traceMirror(ctx, cx, pts, sag) {
    var i, q, last = pts[pts.length - 1];
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.quadraticCurveTo(cx, last.y + sag, cx + (cx - last.x), last.y);
    for (i = pts.length - 2; i >= 0; i--) {
      q = pts[i];
      ctx.lineTo(cx + (cx - q.x), q.y);
    }
    ctx.closePath();
  }

  function ribBand(ctx, x, y, w, h, hex) {
    var i;
    for (i = 0; i < h; i++) {
      ctx.fillStyle = (i % 2) ? P.shade(hex, -0.28) : (hex || '#888');
      ctx.fillRect(x, y + i, w, 1);
    }
  }

  function paintTop(ctx, fig, opt, item) {
    var how = opt.how;
    var cx = fig.cx;
    var y0 = opt.y0, y1 = opt.y1;
    var none = how === 'none' || how === 'cami';
    var long = how === 'long';
    var puff = how === 'puff';
    var chest = how === 'cami' ? fig.chest * 0.78 : fig.chest;
    var arm = fig.arm * (puff ? 1.1 : 1);
    var neck = chest * (opt.neck === 'v' ? 0.5 : 0.38);
    var sleeveEnd = long ? Math.min(fig.waistY + 6, y1 - 2) : y0 + (puff ? 36 : 34);
    var pts;
    if (none) {
      pts = [
        { x: cx - neck, y: y0 + 2 },
        { x: cx - chest, y: y0 + 8 },
        { x: cx - chest * 0.94, y: y1 }
      ];
    } else if (long && y1 <= sleeveEnd + 8) {
      pts = [
        { x: cx - neck, y: y0 + 1 },
        { x: cx - arm, y: y0 + 6 },
        { x: cx - arm * 0.9, y: y1 }
      ];
    } else if (long) {
      pts = [
        { x: cx - neck, y: y0 + 1 },
        { x: cx - arm, y: y0 + 6 },
        { x: cx - arm * 0.88, y: sleeveEnd },
        { x: cx - fig.waist, y: y1 }
      ];
    } else {
      pts = [
        { x: cx - neck, y: y0 + 1 },
        { x: cx - arm, y: y0 + 6 },
        { x: cx - arm * 0.98, y: sleeveEnd },
        { x: cx - chest * 0.92, y: sleeveEnd + 1 },
        { x: cx - chest * 0.96, y: y1 }
      ];
    }
    fillCut(ctx, item.a, opt.fabric, opt, item.b, function (c) { traceMirror(c, cx, pts, 5); });
    if (opt.rib) {
      var hemW = (none || !long) ? chest : (y1 <= sleeveEnd + 8 ? arm * 0.9 : fig.waist);
      ribBand(ctx, cx - hemW, y1 - 6, hemW * 2, 6, item.a);
      if (long) {
        ribBand(ctx, cx - arm * 0.9 - 2, sleeveEnd - 6, 12, 6, item.a);
        ribBand(ctx, cx + arm * 0.9 - 10, sleeveEnd - 6, 12, 6, item.a);
      }
    }
  }

  function paintHang(ctx, fig, opt, item) {
    var cx = fig.cx;
    var y0 = opt.y0, y1 = opt.y1;
    var sign;
    function panel(s) {
      var gap = 6;
      fillCut(ctx, item.a, opt.fabric, opt, item.b, function (c) {
        c.moveTo(cx + s * gap, y0 + 18);
        c.lineTo(cx + s * fig.chest * 0.3, y0 + 2);
        c.lineTo(cx + s * fig.arm, y0 + 8);
        c.lineTo(cx + s * fig.arm * 0.92, fig.waistY);
        c.lineTo(cx + s * fig.hip * 0.9, y1);
        c.lineTo(cx + s * (gap + 1), y1);
        c.closePath();
      });
    }
    for (sign = -1; sign <= 1; sign += 2) panel(sign);
  }

  function paintKimono(ctx, fig, opt, item) {
    var cx = fig.cx;
    var y0 = opt.y0, y1 = opt.y1;
    var arm = fig.arm + 12;
    function side(sign, overlap) {
      fillCut(ctx, item.a, opt.fabric, opt, item.b, function (c) {
        c.moveTo(cx + overlap, y0 + 18);
        c.lineTo(cx + sign * fig.chest * 0.15, y0 + 2);
        c.lineTo(cx + sign * arm, y0 + 8);
        c.lineTo(cx + sign * arm, y0 + 46);
        c.lineTo(cx + sign * fig.chest, y0 + 42);
        c.lineTo(cx + sign * fig.hip * 0.92, y1);
        c.lineTo(cx + overlap, y1);
        c.closePath();
      });
    }
    side(1, -3);
    side(-1, 9);
  }

  function paintFlare(ctx, fig, opt, item) {
    var cx = fig.cx;
    var y0 = opt.y0, y1 = opt.y1;
    var how = opt.how;
    var bodice = y0 < fig.waistY - 8;
    var drop = (y1 - (bodice ? fig.waistY : y0)) / 78;
    if (drop < 0) drop = 0;
    if (drop > 1.15) drop = 1.15;
    var hemW = how === 'pencil' ? fig.waist * 0.9 : fig.hip + (how === 'maxi' ? 16 : 11) * drop;
    var pts = [];
    if (bodice) {
      pts.push({ x: cx - fig.chest * 0.4, y: y0 + 1 });
      pts.push({ x: cx - fig.chest * 0.92, y: y0 + 8 });
      pts.push({ x: cx - fig.chest * 0.88, y: fig.bustY });
      pts.push({ x: cx - fig.waist * 0.82, y: fig.waistY });
      pts.push({ x: cx - hemW, y: y1 });
    } else {
      pts.push({ x: cx - fig.waist * 0.95, y: y0 });
      pts.push({ x: cx - (fig.waist + hemW) * 0.5, y: (y0 + y1) * 0.55 });
      pts.push({ x: cx - hemW, y: y1 });
    }
    fillCut(ctx, item.a, opt.fabric, opt, item.b, function (c) {
      traceMirror(c, cx, pts, how === 'pencil' ? 2 : 8);
    });
  }

  function traceLeg(ctx, fig, opt, sign, wide) {
    var cx = fig.cx;
    var gap = fig.gap;
    var y0 = opt.y0, y1 = opt.y1;
    var thigh = fig.thigh * wide;
    var calf = fig.calf * wide;
    var knee = (thigh + calf) * 0.52;
    var yk = fig.kneeY;
    if (yk < y0 + 6) yk = (y0 + y1) / 2;
    if (yk > y1 - 2) yk = y1 - 2;
    ctx.moveTo(cx + sign * gap, y0);
    ctx.lineTo(cx + sign * (gap + thigh), y0 + 1);
    ctx.quadraticCurveTo(cx + sign * (gap * 0.75 + knee), yk, cx + sign * (gap * 0.5 + calf), y1);
    ctx.lineTo(cx + sign * (gap * 0.5), y1);
    ctx.quadraticCurveTo(cx + sign * (gap * 0.85), yk, cx + sign * gap, y0 + 2);
    ctx.closePath();
  }

  function paintLegs(ctx, fig, opt, item) {
    var wide = opt.how === 'wide' ? 1.6 : (opt.how === 'tight' ? 0.8 : 1);
    function one(sign) {
      fillCut(ctx, item.a, opt.fabric, opt, item.b, function (c) { traceLeg(c, fig, opt, sign, wide); });
      var mid = fig.cx + sign * (fig.gap + fig.thigh * wide * 0.48);
      if (opt.crease) {
        ctx.save();
        ctx.strokeStyle = P.shade(item.a, 0.28);
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.moveTo(mid, opt.y0 + 2);
        ctx.lineTo(mid - sign, opt.y1 - 2);
        ctx.stroke();
        ctx.restore();
      }
      if (opt.stripe) {
        ctx.save();
        ctx.strokeStyle = item.b || '#f4f1ea';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fig.cx + sign * (fig.gap + fig.thigh * wide), opt.y0 + 2);
        ctx.lineTo(fig.cx + sign * (fig.gap * 0.5 + fig.calf * wide), opt.y1 - 1);
        ctx.stroke();
        ctx.restore();
      }
    }
    one(-1);
    one(1);
  }

  function shadePixel(d, x, y, col) {
    var i = (y * DW + x) * 4;
    d[i] = col.r > 255 ? 255 : (col.r < 0 ? 0 : col.r);
    d[i + 1] = col.g > 255 ? 255 : (col.g < 0 ? 0 : col.g);
    d[i + 2] = col.b > 255 ? 255 : (col.b < 0 ? 0 : col.b);
    d[i + 3] = 255;
  }

  /* Colour the body pixels a garment actually covers, plus a skirt that hangs
     from the measured waist. Nothing is drawn as a box bigger than the figure. */
  function fillBodyCloth(data, anc, opt, item, y0, y1, kind) {
    var how = opt.how || 'short';
    var open = how === 'open' || how === 'kimono';
    var bare = how === 'none' || how === 'cami';
    var armSpan = Math.max(8, anc.armHi - anc.shoulder);
    var sleeveEnd = bare ? y0 - 1 : (how === 'long' || how === 'open' || how === 'kimono'
      ? anc.armHi - Math.max(6, armSpan * 0.18)
      : anc.shoulder + Math.max(6, armSpan * 0.3));
    var half = anc.torsoHalf * (how === 'cami' ? 0.72 : (bare ? 0.84 : 1));
    var y, x, runs, i, r, u, edge, col, inTorso, inSleeve, di;
    for (y = y0; y <= y1; y++) {
      runs = rowRuns(data, y);
      for (i = 0; i < runs.length; i++) {
        r = runs[i];
        for (x = r.x0; x <= r.x1; x++) {
          di = (y * DW + x) * 4;
          if (data[di + 3] < 40) continue;
          inTorso = Math.abs(x - anc.cx) <= half;
          inSleeve = !bare && y <= sleeveEnd && !inTorso && y < anc.split && Math.abs(x - anc.cx) > half;
          if (kind === 'legs') {
            if (Math.abs(x - anc.cx) > anc.hipHalf * 1.35 && y < anc.split) continue;
            if (y < anc.waistY - 8) continue;
          } else if (!inTorso && !inSleeve) continue;
          if (!bare && y < y0 + 12 && Math.abs(x - anc.cx) < anc.head.w * 0.34 && how !== 'turtle') {
            if (opt.neck !== 'turtle') continue;
          }
          if (open && y > y0 + 16 && Math.abs(x - anc.cx) < half * 0.22) continue;
          u = (x - (anc.cx - half)) / Math.max(1, half * 2);
          if (u < 0) u = 0;
          if (u > 1) u = 1;
          edge = Math.abs(u - 0.5) * 2;
          col = clothRgb(item.a, u, x, y, opt.fabric);
          if (opt.pleat && ((x / 7) | 0) % 2 === 0) {
            col = { r: col.r * 0.78, g: col.g * 0.78, b: col.b * 0.78 };
          }
          if (opt.stripe && edge > 0.82) {
            var band = P.hexToRgb(item.b || '#f4f1ea');
            col = { r: band.r, g: band.g, b: band.b };
          }
          if (opt.pin && (x % 5) === 0) {
            col = { r: col.r * 0.72, g: col.g * 0.72, b: col.b * 0.72 };
          }
          shadePixel(data, x, y, col);
        }
      }
    }
  }

  function fillSkirt(data, anc, opt, item) {
    var y0 = Math.max(opt.y0, anc.waistY - 6);
    var y1 = opt.y1;
    if (y1 > anc.ankle - 3) y1 = anc.ankle - 3;
    var how = opt.how;
    var waistHalf = anc.waistHalf;
    var hemHalf = how === 'pencil' ? waistHalf * 0.96 : anc.hipHalf * (how === 'maxi' ? 1.42 : 1.18);
    var y, t, half, x, edge, u, yLim, col;
    if (y1 < y0 + 4) return;
    for (y = y0; y <= y1; y++) {
      t = (y - y0) / (y1 - y0);
      half = waistHalf + (hemHalf - waistHalf) * t;
      for (x = (anc.cx - half) | 0; x <= anc.cx + half; x++) {
        if (x < 0 || x >= DW) continue;
        edge = Math.abs(x - anc.cx) / Math.max(1, half);
        yLim = y1 - edge * edge * 7;
        if (y > yLim) continue;
        /* A hem curves around the front instead of cutting straight across. */
        u = (x - (anc.cx - half)) / Math.max(1, half * 2);
        col = clothRgb(item.a, u, x, y, opt.fabric);
        if (opt.pleat && ((x / 6) | 0) % 2 === 0) col = { r: col.r * 0.76, g: col.g * 0.76, b: col.b * 0.76 };
        shadePixel(data, x, y, col);
      }
    }
  }

  /* Fitted cloth: collars, sleeves and hems follow the body instead of the photo's jagged edge. */
  function paintCloth(canvas, opt, item) {
    var ctx = canvas.getContext('2d');
    var sex = layerSex === 'female' ? 'female' : 'male';
    var anc = silhouette(sex);
    var how = opt.how || 'short';
    if (!anc) {
      var fig = figure();
      ctx.save();
      if (how === 'legs' || how === 'tight' || how === 'wide') paintLegs(ctx, fig, opt, item);
      else if (how === 'flare' || how === 'maxi' || how === 'pencil') paintFlare(ctx, fig, opt, item);
      else if (how === 'kimono') paintKimono(ctx, fig, opt, item);
      else if (how === 'open') paintHang(ctx, fig, opt, item);
      else paintTop(ctx, fig, opt, item);
      ctx.restore();
      return;
    }
    var img = ctx.getImageData(0, 0, DW, DH);
    var data = img.data;
    if (how === 'legs' || how === 'tight' || how === 'wide') {
      var y, runs, i, r, x, u, grow, col;
      /* Hang from the waist. Above the split, stay inside the waist, not the arms. */
      var legTop = opt.y0 < anc.waistY - 4 ? anc.waistY - 4 : opt.y0;
      var legBot = opt.y1 > anc.ankle - 1 ? anc.ankle - 1 : opt.y1;
      for (y = legTop; y <= legBot; y++) {
        runs = rowRuns(data, y);
        for (i = 0; i < runs.length; i++) {
          r = runs[i];
          if (y < anc.split) {
            if (Math.abs((r.x0 + r.x1) / 2 - anc.cx) > anc.torsoHalf) continue;
          } else if (Math.abs((r.x0 + r.x1) / 2 - anc.cx) > anc.hipHalf * 1.4) continue;
          grow = how === 'wide' ? Math.round((r.x1 - r.x0) * 0.28) : 0;
          for (x = r.x0 - grow; x <= r.x1 + grow; x++) {
            if (x < 0 || x >= DW) continue;
            if (y < anc.split && Math.abs(x - anc.cx) > anc.waistHalf + 1) continue;
            if (grow === 0 && data[(y * DW + x) * 4 + 3] < 40) continue;
            u = (x - r.x0) / Math.max(1, r.x1 - r.x0);
            col = clothRgb(item.a, u, x, y, opt.fabric);
            if (opt.pleat && ((x / 6) | 0) % 2 === 0) col = { r: col.r * 0.78, g: col.g * 0.78, b: col.b * 0.78 };
            if (opt.stripe && (u < 0.12 || u > 0.88)) {
              var band = P.hexToRgb(item.b || '#f4f1ea');
              col = band;
            }
            shadePixel(data, x, y, col);
          }
        }
      }
    } else if (how === 'flare' || how === 'maxi' || how === 'pencil') {
      if (opt.y0 < anc.waistY - 6) {
        fillBodyCloth(data, anc, { how: 'short', y0: opt.y0, y1: anc.waistY, fabric: opt.fabric, neck: opt.neck, pleat: opt.pleat, stripe: opt.stripe, pin: opt.pin }, item, opt.y0, anc.waistY, 'top');
      }
      fillSkirt(data, anc, opt, item);
    } else {
      fillBodyCloth(data, anc, opt, item, opt.y0, opt.y1, 'top');
    }
    ctx.putImageData(img, 0, 0);
  }

  function paintMarks(ctx, opt, item) {
    var a = item.a || '#888888';
    var b = item.b || '#f4f1ea';
    var dark = P.shade(a, -0.42);
    var y0 = opt.y0 || 50;
    var y1 = opt.y1 || 120;
    var mid = 96;
    var i, by, z;
    ctx.save();
    if (opt.neck === 'polo') {
      ctx.fillStyle = clothCss(a, 1.28);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mid - 13, y0 + 1);
      ctx.lineTo(mid - 3, y0 + 15);
      ctx.lineTo(mid - 1, y0 + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mid + 13, y0 + 1);
      ctx.lineTo(mid + 3, y0 + 15);
      ctx.lineTo(mid + 1, y0 + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = dark;
      ctx.beginPath();
      ctx.moveTo(mid, y0 + 5);
      ctx.lineTo(mid, y0 + 16);
      ctx.stroke();
    } else if (opt.neck === 'point') {
      ctx.fillStyle = clothCss(a, 0.78);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mid - 16, y0);
      ctx.lineTo(mid - 3, y0 + 20);
      ctx.lineTo(mid - 1, y0 + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mid + 16, y0);
      ctx.lineTo(mid + 3, y0 + 20);
      ctx.lineTo(mid + 1, y0 + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (opt.neck === 'turtle') {
      ribBand(ctx, mid - 9, y0 - 8, 18, 12, a);
      ctx.strokeStyle = dark;
      ctx.strokeRect(mid - 9, y0 - 8, 18, 12);
    } else if (opt.neck === 'sail') {
      ctx.fillStyle = b;
      ctx.beginPath();
      ctx.moveTo(mid - 6, y0 + 2);
      ctx.lineTo(mid - 22, y0 + 8);
      ctx.lineTo(mid - 16, y0 + 26);
      ctx.lineTo(mid - 5, y0 + 22);
      ctx.lineTo(mid, y0 + 10);
      ctx.lineTo(mid + 5, y0 + 22);
      ctx.lineTo(mid + 16, y0 + 26);
      ctx.lineTo(mid + 22, y0 + 8);
      ctx.lineTo(mid + 6, y0 + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = a;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mid - 18, y0 + 12);
      ctx.lineTo(mid - 14, y0 + 22);
      ctx.moveTo(mid + 18, y0 + 12);
      ctx.lineTo(mid + 14, y0 + 22);
      ctx.stroke();
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.moveTo(mid, y0 + 8);
      ctx.lineTo(mid - 4, y0 + 32);
      ctx.lineTo(mid - 1, y0 + 32);
      ctx.lineTo(mid, y0 + 14);
      ctx.lineTo(mid + 1, y0 + 32);
      ctx.lineTo(mid + 4, y0 + 32);
      ctx.fill();
    } else if (opt.neck === 'v') {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(mid - 14, y0 + 1);
      ctx.lineTo(mid, y0 + 18);
      ctx.lineTo(mid + 14, y0 + 1);
      ctx.stroke();
    } else if (opt.neck === 'crew') {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(mid, y0 + 3, 9, 6, 0, 0, Math.PI);
      ctx.stroke();
    }
    if (opt.buttons) {
      for (i = 0; i < opt.buttons; i++) {
        by = y0 + 16 + i * 11;
        if (by > y1 - 6) break;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.arc(mid + 0.7, by + 0.7, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = b;
        ctx.beginPath();
        ctx.arc(mid, by, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = dark;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
    if (opt.zip) {
      ctx.strokeStyle = '#d5dae3';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (z = y0 + 12; z < y1 - 8; z += 3) {
        ctx.moveTo(mid - 2, z);
        ctx.lineTo(mid + 2, z + 1.4);
      }
      ctx.stroke();
      ctx.fillStyle = '#eef1f6';
      ctx.fillRect(mid - 2.5, y0 + 12, 5, 6);
      ctx.strokeStyle = '#1c2430';
      ctx.strokeRect(mid - 2.5, y0 + 12, 5, 6);
    }
    if (opt.pockets) {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1;
      ctx.strokeRect(mid - 20, y0 + 30, 13, 11);
      ctx.strokeRect(mid + 7, y0 + 30, 13, 11);
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#000';
      ctx.fillRect(mid - 19, y0 + 31, 11, 3);
      ctx.fillRect(mid + 8, y0 + 31, 11, 3);
      ctx.globalAlpha = 1;
    }
    if (opt.belt) {
      ctx.fillStyle = '#2a2118';
      ctx.fillRect(mid - 24, 110, 48, 6);
      ctx.fillStyle = b;
      ctx.fillRect(mid - 5, 109, 10, 8);
      ctx.strokeStyle = dark;
      ctx.strokeRect(mid - 5, 109, 10, 8);
    }
    if (opt.obi) {
      ctx.fillStyle = b;
      ctx.fillRect(mid - 30, 106, 60, 12);
      ctx.strokeStyle = dark;
      ctx.strokeRect(mid - 30, 106, 60, 12);
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.moveTo(mid, 112);
      ctx.quadraticCurveTo(mid - 18, 98, mid - 16, 112);
      ctx.quadraticCurveTo(mid - 18, 126, mid, 112);
      ctx.moveTo(mid, 112);
      ctx.quadraticCurveTo(mid + 18, 98, mid + 16, 112);
      ctx.quadraticCurveTo(mid + 18, 126, mid, 112);
      ctx.fill();
      ctx.fillStyle = b;
      ctx.fillRect(mid - 3, 106, 6, 12);
      ctx.fillStyle = a;
      ctx.beginPath();
      ctx.moveTo(mid - 2, 118); ctx.lineTo(mid - 10, 136); ctx.lineTo(mid - 3, 132); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(mid + 2, 118); ctx.lineTo(mid + 10, 136); ctx.lineTo(mid + 3, 132); ctx.fill();
    }
    if (opt.bib) {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(mid - 14, 46);
      ctx.lineTo(mid - 10, 78);
      ctx.moveTo(mid + 14, 46);
      ctx.lineTo(mid + 10, 78);
      ctx.stroke();
    }
    if (howStraps(opt)) {
      ctx.fillStyle = a;
      ctx.fillRect(mid - 12, 44, 3, 20);
      ctx.fillRect(mid + 9, 44, 3, 20);
    }
    if ((opt.how === 'maxi' || opt.how === 'flare' || opt.how === 'pencil') && y0 < 90) {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mid - 16, 110);
      ctx.quadraticCurveTo(mid, 114, mid + 16, 110);
      ctx.stroke();
    }
    if (opt.y0 >= 100 && (opt.how === 'flare' || opt.how === 'pencil' || opt.how === 'wide' || opt.how === 'maxi')) {
      ctx.fillStyle = dark;
      ctx.fillRect(mid - 18, y0, 36, 3);
    }
    ctx.restore();
  }

  function howStraps(opt) { return opt.how === 'cami' || opt.bib; }

  function clothCss(hex, k) {
    var c = P.hexToRgb(hex);
    return 'rgb(' + ((c.r * k) | 0) + ',' + ((c.g * k) | 0) + ',' + ((c.b * k) | 0) + ')';
  }

  function paintShoeStyle(canvas, style, hex, accent) {
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, DW, DH);
    var d = img.data;
    var span = shoeTop(style === 'work' ? 'work' : style);
    var y0 = span.y0;
    var y1 = span.y1;
    var upper = P.hexToRgb(hex || '#2a2c33');
    var sole = P.hexToRgb(P.shade(hex || '#2a2c33', -0.5));
    var light = P.hexToRgb(P.shade(hex || '#2a2c33', 0.45));
    var bows = [];
    var y, runs, leg, span, x, t, edge, k, nr, ng, nb, i, mid, draw, half;
    for (y = y0; y <= y1; y++) {
      runs = coreRuns(d, y, 'legs');
      t = (y - y0) / Math.max(1, y1 - y0);
      for (leg = 0; leg < runs.length; leg++) {
        span = runs[leg];
        mid = (span.x0 + span.x1) / 2;
        half = Math.max(1, (span.x1 - span.x0) / 2);
        if (style === 'flat' && y === y0 + 6) bows.push(mid);
        for (x = span.x0; x <= span.x1; x++) {
          i = (y * DW + x) * 4;
          if (d[i + 3] < 28) continue;
          edge = Math.abs(x - mid) / half;
          k = 0.58 + 0.5 * (1 - Math.min(1, edge));
          draw = true;
          if (style === 'sandal') draw = (t > 0.12 && t < 0.24) || (t > 0.4 && t < 0.52) || t > 0.74;
          if (style === 'heel' || style === 'stiletto') {
            draw = t < 0.4 || (t > 0.48 && t < 0.58) || t > 0.8;
            if (t < 0.22 && edge > 0.62) draw = false;
          }
          if (style === 'loafer' && t > 0.28 && t < 0.4 && Math.abs(x - mid) > 2) k *= 0.72;
          if (!draw) continue;
          if (t > (style === 'work' ? 0.55 : 0.74) || (style === 'hightops' && t < 0.1)) {
            nr = sole.r; ng = sole.g; nb = sole.b;
          } else if ((style === 'oxford' || style === 'hightops') && Math.abs(x - mid) < half * 0.34 &&
              ((t > 0.2 && t < 0.28) || (t > 0.36 && t < 0.44) || (t > 0.5 && t < 0.58))) {
            nr = light.r; ng = light.g; nb = light.b;
          } else if (style === 'mary' && t > 0.26 && t < 0.38) {
            nr = upper.r * 0.7; ng = upper.g * 0.7; nb = upper.b * 0.7;
          } else {
            nr = upper.r * k; ng = upper.g * k; nb = upper.b * k;
            if (style === 'slipper') {
              nr = Math.min(255, nr + 28);
              ng = Math.min(255, ng + 26);
              nb = Math.min(255, nb + 26);
            }
          }
          d[i] = nr > 255 ? 255 : nr;
          d[i + 1] = ng > 255 ? 255 : ng;
          d[i + 2] = nb > 255 ? 255 : nb;
          d[i + 3] = 255;
        }
        if ((style === 'heel' || style === 'stiletto') && t > 0.5) {
          var hw = style === 'stiletto' ? 2 : 4;
          var hx0 = (mid - hw / 2) | 0;
          for (x = hx0; x < hx0 + hw; x++) putRgb(d, x, y, { r: sole.r, g: sole.g, b: sole.b });
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    if (style === 'flat') {
      ctx.fillStyle = accent || '#fff';
      for (i = 0; i < bows.length; i++) {
        ctx.beginPath();
        ctx.ellipse(bows[i] - 2, 204, 3, 2, -0.4, 0, Math.PI * 2);
        ctx.ellipse(bows[i] + 2, 204, 3, 2, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (style === 'mary') {
      ctx.fillStyle = P.shade(hex || '#222', 0.4);
      ctx.fillRect(84, 204, 3, 2);
      ctx.fillRect(108, 204, 3, 2);
    }
  }

  var FANTASY = {
    angelwings: 1, batwings: 1, fairywings: 1, foxtail: 1,
    horns: 1, halo: 1, catears: 1, bunnyears: 1,
    witchhat: 1, wand: 1, crown: 1, stonecrown: 1
  };

  function jewel(item) {
    var a = (item && item.a) || '#c9ced6';
    return { a: a, hi: (item && item.b) || '#f7fbff', dark: P.shade(a, -0.45), mid: P.shade(a, 0.22) };
  }

  function ovalLink(ctx, x, y, rx, ry, rot, m) {
    rx = Math.max(0.8, rx);
    ry = Math.max(0.55, ry);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.fillStyle = m.dark;
    ctx.beginPath();
    ctx.ellipse(rx * 0.14, ry * 0.2, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = m.a;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.92, ry * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.shade(m.a, -0.38);
    ctx.beginPath();
    ctx.ellipse(rx * 0.04, ry * 0.08, rx * 0.4, ry * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = m.hi;
    ctx.fillRect(-rx * 0.32, -ry * 0.58, Math.max(0.55, rx * 0.22), Math.max(0.4, ry * 0.16));
    ctx.restore();
  }

  /* Quadratic stand-in for a catenary. Mid-span hangs by `drop`. */
  function droopPoint(x0, y0, w, drop, t) {
    var u = 1 - t;
    var mx = x0 + w / 2;
    var my = y0 + drop * 2;
    return {
      x: u * u * x0 + 2 * u * t * mx + t * t * (x0 + w),
      y: u * u * y0 + 2 * u * t * my + t * t * y0
    };
  }

  function droopAngle(x0, y0, w, drop, t) {
    var mx = x0 + w / 2;
    var my = y0 + drop * 2;
    var x1 = x0 + w;
    var u = 1 - t;
    var dx = 2 * u * (mx - x0) + 2 * t * (x1 - mx);
    var dy = 2 * u * (my - y0) + 2 * t * (y0 - my);
    return Math.atan2(dy, dx);
  }

  function roundBox(ctx, x, y, w, h) {
    var r = Math.min(2, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
  }

  /* Diamond in prongs, or a bezel. Light is top-left, so the seat
     casts a small shadow onto the stone's lower-right. */
  function stone(ctx, x, y, r, m, seat) {
    var angs, k, px, py;
    r = Math.max(0.8, r);
    m = m || { a: '#d5dbe3', hi: '#ffffff', dark: '#3a4450' };
    seat = seat || 'prong';
    if (seat === 'bezel') {
      ctx.fillStyle = m.dark;
      ctx.beginPath();
      ctx.arc(x + r * 0.1, y + r * 0.14, r + Math.max(0.55, r * 0.34), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m.a;
      ctx.beginPath();
      ctx.arc(x, y, r + Math.max(0.35, r * 0.18), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = m.hi;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(x, y, r + Math.max(0.2, r * 0.1), Math.PI * 1.15, Math.PI * 1.75);
      ctx.stroke();
    }
    ctx.fillStyle = '#c5e4ff';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.7, y + r * 0.05);
    ctx.lineTo(x + r * 0.08, y + r * 0.88);
    ctx.lineTo(x - r * 0.68, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(36, 56, 82, 0.55)';
    ctx.beginPath();
    ctx.moveTo(x + r * 0.04, y + r * 0.14);
    ctx.lineTo(x + r * 0.46, y + r * 0.2);
    ctx.lineTo(x + r * 0.05, y + r * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - r * 0.34, y - r * 0.5, Math.max(0.45, r * 0.24), Math.max(0.4, r * 0.18));
    if (seat !== 'bezel') {
      angs = [-1.15, 0.45, 2.05, 3.7];
      for (k = 0; k < angs.length; k++) {
        px = x + Math.cos(angs[k]) * r * 0.95;
        py = y + Math.sin(angs[k]) * r * 0.95;
        ctx.fillStyle = (k === 0 || k === 3) ? m.hi : m.a;
        ctx.fillRect(px - 0.4, py - 0.4, Math.max(0.9, r * 0.32), Math.max(0.9, r * 0.32));
      }
    }
  }

  /* Chains hang on a quadratic droop. Even links lie with the curve, odd links turn.
     curb oval, rope twist, cuban plate, figaro long-short, box square, cable for drops.
     Light is top-left on the metal and on every stone. */
  function paintChainProp(ctx, tpl, item) {
    var m = jewel(item);
    var lay = layoutOf(layerSex === 'female' ? 'female' : 'male');
    var box = lay.chain;
    var x0 = box.x;
    var y0 = box.y + box.h * 0.06;
    var w = box.w;
    var h = box.h;
    var iced = !!(item && item.iced);
    var drop = h * 0.34;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    function boxLink(x, y, s, ang, edge) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang + (edge ? Math.PI / 2 : 0));
      if (edge) {
        ctx.fillStyle = m.dark;
        ctx.fillRect(-s * 0.22, -s * 0.9, s * 0.44, s * 1.8);
        ctx.fillStyle = m.a;
        ctx.fillRect(-s * 0.12, -s * 0.72, s * 0.24, s * 1.44);
        ctx.fillStyle = m.hi;
        ctx.fillRect(-s * 0.05, -s * 0.48, s * 0.08, s * 0.26);
      } else {
        ctx.fillStyle = m.dark;
        roundBox(ctx, -s * 0.55, -s * 0.55, s * 1.1, s * 1.1);
        ctx.fillStyle = m.a;
        roundBox(ctx, -s * 0.36, -s * 0.4, s * 0.72, s * 0.72);
        ctx.fillStyle = P.shade(m.a, -0.32);
        roundBox(ctx, -s * 0.14, -s * 0.1, s * 0.28, s * 0.28);
        ctx.fillStyle = m.hi;
        ctx.fillRect(-s * 0.22, -s * 0.36, s * 0.16, s * 0.1);
      }
      ctx.restore();
    }

    function links(kind, n, sag, force) {
      var i, t, pt, ang, longR, shortR, off, stoneOn;
      for (i = 0; i < n; i++) {
        t = (i + 0.5) / n;
        pt = droopPoint(x0, y0, w, sag, t);
        ang = droopAngle(x0, y0, w, sag, t);
        if (kind === 'rope') {
          off = (i % 2 ? 1 : -1) * Math.max(1.15, w * 0.02);
          pt = {
            x: pt.x + Math.cos(ang + Math.PI / 2) * off,
            y: pt.y + Math.sin(ang + Math.PI / 2) * off
          };
          longR = Math.max(1.45, w / n * 0.62);
          shortR = longR * 0.76;
        } else if (kind === 'cuban') {
          longR = Math.max(3.3, w / n * 0.9);
          shortR = longR * 0.44;
        } else if (kind === 'cable') {
          longR = Math.max(1.2, w / n * 0.46);
          shortR = longR * 0.48;
        } else if (kind === 'box') {
          boxLink(pt.x, pt.y, Math.max(2.3, w / n * 0.52), ang, i % 2 === 1);
          if ((force || iced) && i % 2 === 0) stone(ctx, pt.x, pt.y, 1.05, m, 'prong');
          continue;
        } else {
          longR = Math.max(2.05, w / n * 0.7);
          shortR = longR * 0.36;
        }
        ovalLink(ctx, pt.x, pt.y, longR, shortR, ang + (i % 2 ? Math.PI / 2 : 0), m);
        stoneOn = (force || iced) && (i % 2 === 0);
        if (stoneOn) stone(ctx, pt.x, pt.y, kind === 'cuban' ? 1.6 : 1.05, m, kind === 'cuban' ? 'bezel' : 'prong');
      }
    }

    function figaro(sag) {
      var weight, weights, total, acc, i, t, pt, ang, count;
      weights = [];
      total = 0;
      count = 8;
      for (i = 0; i < count; i++) {
        weight = (i % 3 === 0) ? 1.7 : 0.72;
        weights.push(weight);
        total += weight;
      }
      acc = 0;
      for (i = 0; i < count; i++) {
        t = (acc + weights[i] / 2) / total;
        acc += weights[i];
        pt = droopPoint(x0, y0, w, sag, t);
        ang = droopAngle(x0, y0, w, sag, t);
        if (i % 3 === 0) {
          ovalLink(ctx, pt.x, pt.y, Math.max(3.1, w * 0.065), Math.max(1.15, w * 0.02), ang, m);
          if (iced) stone(ctx, pt.x, pt.y, 1.1, m, 'prong');
        } else {
          ovalLink(ctx, pt.x, pt.y, Math.max(1.35, w * 0.026), Math.max(2.15, w * 0.042), ang + Math.PI / 2, m);
        }
      }
    }

    function pear(hx, hy, reach) {
      ctx.fillStyle = m.dark;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.bezierCurveTo(hx + 7, hy + reach * 0.35, hx + 5.5, hy + reach * 0.85, hx, hy + reach);
      ctx.bezierCurveTo(hx - 5.5, hy + reach * 0.85, hx - 7, hy + reach * 0.35, hx, hy);
      ctx.fill();
      ctx.fillStyle = m.a;
      ctx.beginPath();
      ctx.moveTo(hx, hy + reach * 0.16);
      ctx.bezierCurveTo(hx + 4, hy + reach * 0.4, hx + 3.2, hy + reach * 0.75, hx, hy + reach * 0.86);
      ctx.bezierCurveTo(hx - 3.2, hy + reach * 0.75, hx - 4, hy + reach * 0.4, hx, hy + reach * 0.16);
      ctx.fill();
      ctx.fillStyle = m.hi;
      ctx.fillRect(hx - 1.4, hy + reach * 0.22, 1.1, reach * 0.12);
    }

    if (tpl === 'ropechain' || tpl === 'stonerope') {
      links('rope', 12, h * 0.3, tpl === 'stonerope');
      if (tpl === 'stonerope') {
        var rp = droopPoint(x0, y0, w, h * 0.3, 0.5);
        pear(rp.x, rp.y + 2, h * 0.34);
        stone(ctx, rp.x, rp.y + h * 0.2, 2.3, m, 'prong');
      }
    } else if (tpl === 'cuban' || tpl === 'stonecuban') {
      links('cuban', 6, h * 0.3, tpl === 'stonecuban');
      if (tpl === 'stonecuban') {
        var cp = droopPoint(x0, y0, w, h * 0.3, 0.5);
        stone(ctx, cp.x - 3.2, cp.y + 6, 1.7, m, 'prong');
        stone(ctx, cp.x + 3.2, cp.y + 6.4, 1.7, m, 'prong');
        stone(ctx, cp.x, cp.y + 10, 2, m, 'prong');
      }
    } else if (tpl === 'figaro') {
      figaro(h * 0.3);
      var fp = droopPoint(x0, y0, w, h * 0.3, 0.5);
      ovalLink(ctx, fp.x, fp.y + 6, 1.3, 3.2, Math.PI / 2, m);
    } else if (tpl === 'boxchain') {
      links('box', 9, h * 0.28, false);
      var bp = droopPoint(x0, y0, w, h * 0.28, 0.5);
      boxLink(bp.x, bp.y + 6, 3.1, 0, false);
    } else if (tpl === 'pendant') {
      links('cable', 11, drop, false);
      var pp = droopPoint(x0, y0, w, drop, 0.5);
      pear(pp.x, pp.y + 1, h * 0.42);
      if (iced) stone(ctx, pp.x, pp.y + h * 0.22, 2.2, m, 'prong');
    } else if (tpl === 'medal') {
      links('cable', 11, h * 0.26, false);
      var mp = droopPoint(x0, y0, w, h * 0.26, 0.5);
      var mr = Math.min(h * 0.22, w * 0.16);
      ctx.fillStyle = m.dark;
      ctx.beginPath();
      ctx.arc(mp.x + 0.4, mp.y + mr + 1.2, mr + 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m.a;
      ctx.beginPath();
      ctx.arc(mp.x, mp.y + mr + 0.6, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = m.hi;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(mp.x, mp.y + mr + 0.6, mr * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = m.dark;
      ctx.fillRect(mp.x - mr * 0.7, mp.y + mr * 0.35, mr * 1.4, 1.3);
      ctx.fillStyle = m.hi;
      ctx.fillRect(mp.x - mr * 0.45, mp.y + 1.2, mr * 0.35, 1.1);
      if (iced) stone(ctx, mp.x, mp.y + mr + 0.6, 1.5, m, 'bezel');
    } else if (tpl === 'rosary') {
      var rn = 9;
      var ri, rt, rpt, rang;
      for (ri = 0; ri < rn; ri++) {
        rt = (ri + 0.5) / rn;
        rpt = droopPoint(x0, y0, w, h * 0.4, rt);
        rang = droopAngle(x0, y0, w, h * 0.4, rt);
        ovalLink(ctx, rpt.x, rpt.y, ri % 2 ? 0.7 : 1.5, ri % 2 ? 1.6 : 0.6, rang + (ri % 2 ? Math.PI / 2 : 0), m);
        ctx.fillStyle = ri % 3 === 2 ? m.hi : m.a;
        ctx.beginPath();
        ctx.arc(rpt.x, rpt.y + 0.4, ri % 3 === 2 ? 2.2 : 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rpt.x - 0.7, rpt.y - 0.5, 0.7, 0.6);
      }
      var rhang = droopPoint(x0, y0, w, h * 0.4, 0.5);
      ctx.fillStyle = m.dark;
      ctx.fillRect(rhang.x - 0.9, rhang.y + 3, 2.2, h * 0.28);
      ctx.fillRect(rhang.x - 4.2, rhang.y + 3 + h * 0.08, 8.4, 2.1);
      ctx.fillStyle = m.hi;
      ctx.fillRect(rhang.x - 0.35, rhang.y + 4, 0.7, h * 0.12);
    } else if (tpl === 'dogtags') {
      var dn = 10;
      var di, dt, dpt, dang;
      for (di = 0; di < dn; di++) {
        dt = (di + 0.5) / dn;
        dpt = droopPoint(x0, y0, w, h * 0.22, dt);
        dang = droopAngle(x0, y0, w, h * 0.22, dt);
        ovalLink(ctx, dpt.x, dpt.y, di % 2 ? 0.7 : 1.35, di % 2 ? 1.45 : 0.6, dang + (di % 2 ? Math.PI / 2 : 0), m);
        ctx.fillStyle = m.a;
        ctx.beginPath();
        ctx.arc(dpt.x, dpt.y, 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = m.hi;
        ctx.fillRect(dpt.x - 0.45, dpt.y - 0.7, 0.5, 0.45);
      }
      var dhang = droopPoint(x0, y0, w, h * 0.22, 0.5);
      function tag(tx, ty) {
        ctx.fillStyle = m.dark;
        roundBox(ctx, tx + 0.4, ty + 0.5, 11, 16);
        ctx.fillStyle = m.a;
        roundBox(ctx, tx, ty, 11, 16);
        ctx.fillStyle = m.hi;
        ctx.fillRect(tx + 1.2, ty + 1, 3.2, 1);
        ctx.fillStyle = '#1a1c22';
        ctx.fillRect(tx + 3.6, ty + 1.5, 3.6, 1.5);
        ctx.fillStyle = m.dark;
        ctx.fillRect(tx + 2, ty + 6, 7, 0.7);
        ctx.fillRect(tx + 2, ty + 8.6, 7, 0.7);
        ctx.fillRect(tx + 2, ty + 11, 5, 0.6);
      }
      tag(dhang.x - 10, dhang.y + 3);
      tag(dhang.x - 2, dhang.y + 7);
    } else if (tpl === 'clusterpendant') {
      links('cable', 11, h * 0.28, false);
      var cl = droopPoint(x0, y0, w, h * 0.28, 0.5);
      var rr = Math.min(h * 0.2, w * 0.16);
      ctx.fillStyle = m.dark;
      ctx.beginPath();
      ctx.arc(cl.x + 0.5, cl.y + rr + 1.2, rr + 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m.a;
      ctx.beginPath();
      ctx.arc(cl.x, cl.y + rr + 0.4, rr, 0, Math.PI * 2);
      ctx.fill();
      var spots = [[0, -0.42], [-0.5, 0.02], [0.52, -0.04], [-0.28, 0.46], [0.34, 0.4], [0, 0.08]];
      var si;
      for (si = 0; si < spots.length; si++) {
        stone(ctx, cl.x + spots[si][0] * rr * 1.15, cl.y + rr + 0.4 + spots[si][1] * rr * 1.15, si === 0 ? 2.2 : 1.55, m, si % 2 ? 'bezel' : 'prong');
      }
    } else {
      links('curb', 9, h * 0.32, false);
      var kp = droopPoint(x0, y0, w, h * 0.32, 0.5);
      ovalLink(ctx, kp.x, kp.y + 4, 2.4, 1.15, 0, m);
    }
    ctx.restore();
  }

  function paintFaceJewel(ctx, tpl, item) {
    var m = jewel(item);
    ctx.save();
    ctx.strokeStyle = m.a;
    ctx.fillStyle = m.a;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    if (tpl === 'nosering') {
      ctx.beginPath(); ctx.arc(100, 36, 2.2, 0.2, Math.PI * 1.7); ctx.stroke();
      ctx.restore();
      return;
    }
    if (tpl === 'lipring') {
      ctx.beginPath(); ctx.arc(98, 43, 2.1, 0, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(98, 43, 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }
    if (tpl === 'browbar') {
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(100, 26); ctx.lineTo(114, 26); ctx.stroke();
      ctx.fillStyle = m.hi;
      ctx.beginPath(); ctx.arc(114, 26, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }
    function lobe(x, dir) {
      var k, ang;
      ctx.strokeStyle = m.a;
      ctx.fillStyle = m.a;
      if (tpl === 'studs') {
        stone(ctx, x, 35, 1.7, m, 'prong');
      } else if (tpl === 'spikes') {
        ctx.beginPath();
        ctx.moveTo(x, 34); ctx.lineTo(x, 38); ctx.lineTo(x + dir * 7, 36);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = m.hi; ctx.fillRect(x + dir, 34.4, 1.2, 1);
      } else if (tpl === 'gauges') {
        ctx.beginPath(); ctx.arc(x, 36, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1a120c';
        ctx.beginPath(); ctx.arc(x, 36, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = m.hi; ctx.fillRect(x - 2.2, 33.8, 1.3, 1);
      } else if (tpl === 'hoops') {
        ctx.strokeStyle = m.dark;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(x + 0.3, 38.4, 5.2, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
        ctx.strokeStyle = m.a;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, 38, 5.2, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
        ctx.strokeStyle = m.hi;
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(x, 38, 5.2, Math.PI * 0.16, Math.PI * 0.42); ctx.stroke();
      } else if (tpl === 'huggies') {
        ctx.strokeStyle = m.dark;
        ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.arc(x + 0.3, 36.3, 3.1, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = m.a;
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(x, 36, 3.1, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = m.hi;
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(x, 36, 3.1, Math.PI * 1.15, Math.PI * 1.7); ctx.stroke();
      } else if (tpl === 'stonehoops') {
        ctx.strokeStyle = m.dark;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(x + 0.3, 38.3, 5.4, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
        ctx.strokeStyle = m.a;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, 38, 5.4, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
        for (k = 0; k < 4; k++) {
          ang = Math.PI * (0.2 + k * 0.2);
          stone(ctx, x + Math.cos(ang) * 5.4, 38 + Math.sin(ang) * 5.4, 1.15, m, 'bezel');
        }
      } else if (tpl === 'cuffs') {
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, 28, 4, -0.8, 0.5); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, 31, 4.4, -0.7, 0.6); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, 34, 4.8, -0.6, 0.7); ctx.stroke();
      } else if (tpl === 'crossear') {
        ctx.fillRect(x - 0.6, 34, 1.2, 2);
        ctx.fillRect(x - 0.7, 37, 1.4, 6);
        ctx.fillRect(x - 3.2, 38.5, 6.4, 1.5);
      } else if (tpl === 'chandelier') {
        ctx.fillRect(x - 4, 34, 8, 1.3);
        var drops = [-3, 0, 3];
        var lens = [5, 8, 4];
        for (k = 0; k < 3; k++) {
          ctx.fillStyle = m.a;
          ctx.fillRect(x + drops[k] - 0.4, 35, 0.8, lens[k]);
          stone(ctx, x + drops[k], 35 + lens[k] + 1.2, 1.3, m, 'prong');
        }
      } else if (tpl === 'danglers') {
        ovalLink(ctx, x, 35, 1.15, 0.55, 0.15, m);
        ovalLink(ctx, x, 38.2, 0.55, 1.2, Math.PI / 2, m);
        ctx.fillStyle = m.a;
        ctx.beginPath();
        ctx.moveTo(x, 40);
        ctx.bezierCurveTo(x + 2.4, 44, x + 2, 48, x, 50);
        ctx.bezierCurveTo(x - 2, 48, x - 2.4, 44, x, 40);
        ctx.fill();
        ctx.fillStyle = m.hi;
        ctx.fillRect(x - 1.1, 41, 0.7, 1.1);
      } else if (tpl === 'pavestuds') {
        stone(ctx, x - 1.3, 34.2, 1.3, m, 'prong');
        stone(ctx, x + 1.3, 34.2, 1.15, m, 'prong');
        stone(ctx, x - 1.3, 36.6, 1.15, m, 'prong');
        stone(ctx, x + 1.3, 36.6, 1.3, m, 'prong');
      } else if (tpl === 'stonedrops') {
        ovalLink(ctx, x, 35.2, 0.55, 1.15, Math.PI / 2, m);
        ctx.fillStyle = m.a;
        ctx.beginPath();
        ctx.moveTo(x, 37);
        ctx.bezierCurveTo(x + 3, 40, x + 2.6, 46, x, 48);
        ctx.bezierCurveTo(x - 2.6, 46, x - 3, 40, x, 37);
        ctx.fill();
        stone(ctx, x, 44, 2.1, m, 'prong');
      } else {
        ovalLink(ctx, x, 36, 1.15, 0.5, 0.1, m);
        ovalLink(ctx, x, 39, 0.5, 1.15, Math.PI / 2, m);
        ctx.fillStyle = m.a;
        ctx.beginPath();
        ctx.moveTo(x, 41);
        ctx.bezierCurveTo(x + 2.2, 45, x + 1.8, 49, x, 50);
        ctx.bezierCurveTo(x - 1.8, 49, x - 2.2, 45, x, 41);
        ctx.fill();
        ctx.fillStyle = m.hi;
        ctx.fillRect(x - 1, 42, 0.7, 1);
        if (item.iced) stone(ctx, x, 46, 1.5, m, 'prong');
      }
    }
    lobe(80, -1);
    lobe(112, 1);
    ctx.restore();
  }

  function paintWatch(ctx, tpl, item, wr) {
    var m = jewel(item);
    var cx = wr.cx;
    var cy = wr.y;
    var strapW = Math.max(12, (wr.w || 12) + 2);
    var strapX = wr.x != null ? wr.x : cx - strapW / 2;
    ctx.fillStyle = m.dark;
    if (tpl === 'lcdwatch') {
      ctx.fillRect(strapX, cy - 1, strapW, 7);
      ctx.fillStyle = m.a;
      ctx.fillRect(cx - 6.2, cy - 3.2, 12.4, 6.6);
      ctx.fillStyle = m.hi;
      ctx.fillRect(cx - 6.2, cy - 3.2, 12.4, 1);
      ctx.fillStyle = '#10261c';
      ctx.fillRect(cx - 5, cy - 2.1, 10, 4.4);
      ctx.fillStyle = '#7dffb0';
      ctx.fillRect(cx - 3.5, cy - 1.1, 1.4, 2.2);
      ctx.fillRect(cx - 1.2, cy - 1.1, 1.4, 2.2);
      ctx.fillRect(cx + 1.4, cy - 1.1, 2.2, 2.2);
      ctx.fillStyle = m.dark;
      ctx.fillRect(cx + 6.2, cy - 0.4, 1.5, 1.3);
      return;
    }
    ctx.fillRect(strapX, cy - 1, strapW, 6);
    ctx.fillStyle = m.a;
    ctx.fillRect(strapX, cy - 2.4, strapW, 4);
    ctx.fillStyle = m.hi;
    ctx.fillRect(strapX, cy - 2.4, strapW, 1);
    ctx.fillStyle = m.dark;
    var r = 4.2;
    var face = '#f7f4ee';
    if (tpl === 'divewatch') { r = 5.6; face = '#0e1824'; }
    else if (tpl === 'bezelwatch') { r = 5.2; face = '#121820'; }
    else if (tpl === 'alpine') { r = 5; face = '#f4f7fb'; }
    else if (tpl === 'moonphase') { r = 4.8; face = '#141820'; }
    else if (tpl === 'chrono') { r = 5.4; face = '#1a1e28'; }
    else if (tpl === 'tourbillon') { r = 4.8; face = m.mid; }
    else if (tpl === 'geneve') { r = 4; face = '#f7f4ee'; }
    ctx.beginPath(); ctx.arc(cx, cy, r + (tpl === 'divewatch' ? 2.1 : 1.3), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = m.a;
    ctx.beginPath(); ctx.arc(cx, cy, r + 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = face;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = m.a;
    ctx.fillRect(cx - r * 0.62, cy - r - 2.1, r * 0.26, 2.2);
    ctx.fillRect(cx + r * 0.34, cy - r - 2.1, r * 0.26, 2.2);
    ctx.fillStyle = m.dark;
    ctx.fillRect(cx - r * 0.62, cy + r - 0.2, r * 0.26, 2.1);
    ctx.fillRect(cx + r * 0.34, cy + r - 0.2, r * 0.26, 2.1);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1.2, r * 0.68), Math.PI * 1.12, Math.PI * 1.72);
    ctx.stroke();
    var k, ang;
    if (tpl === 'divewatch') {
      ctx.fillStyle = m.hi;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r - 0.2); ctx.lineTo(cx - 1.3, cy - r + 1.6); ctx.lineTo(cx + 1.3, cy - r + 1.6);
      ctx.fill();
      ctx.fillStyle = '#9ad0ff';
      ctx.fillRect(cx - 0.4, cy - r * 0.55, 0.8, r * 0.55);
      ctx.fillRect(cx, cy - 0.4, r * 0.4, 0.8);
    } else if (tpl === 'bezelwatch') {
      for (k = 0; k < 8; k++) {
        ang = k / 8 * Math.PI * 2;
        stone(ctx, cx + Math.cos(ang) * (r + 1.05), cy + Math.sin(ang) * (r + 1.05), 1.05, m, 'bezel');
      }
    } else if (tpl === 'alpine') {
      ctx.strokeStyle = m.dark;
      ctx.lineWidth = 1;
      for (k = 0; k < 12; k++) {
        ang = k / 12 * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * (r + 0.5), cy + Math.sin(ang) * (r + 0.5));
        ctx.lineTo(cx + Math.cos(ang) * (r + 1.6), cy + Math.sin(ang) * (r + 1.6));
        ctx.stroke();
      }
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(cx + 1.1, cy - 0.6, 1.6, 1.2);
    } else if (tpl === 'moonphase') {
      ctx.fillStyle = '#f4e6a8';
      ctx.beginPath(); ctx.arc(cx, cy + 1.2, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = face;
      ctx.beginPath(); ctx.arc(cx + 0.8, cy + 1.2, 1.3, 0, Math.PI * 2); ctx.fill();
    } else if (tpl === 'chrono') {
      ctx.strokeStyle = '#d5dbe3';
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(cx - 1.6, cy + 0.8, 1.5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 1.7, cy + 0.8, 1.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = m.a;
      ctx.fillRect(cx + r + 0.4, cy - 2.2, 1.4, 1.3);
      ctx.fillRect(cx + r + 0.4, cy + 0.8, 1.4, 1.3);
    } else if (tpl === 'tourbillon') {
      ctx.strokeStyle = m.dark;
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(cx, cy + 0.6, 1.8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 1.2); ctx.lineTo(cx, cy + 2.4);
      ctx.moveTo(cx - 1.6, cy + 1.4); ctx.lineTo(cx + 1.6, cy - 0.2);
      ctx.stroke();
      ctx.fillStyle = '#9a1c2a';
      ctx.fillRect(cx - 0.4, cy + 0.3, 0.8, 0.8);
    } else if (tpl === 'geneve') {
      ctx.fillStyle = '#9a1c2a';
      ctx.fillRect(cx - 0.4, cy - r * 0.72, 0.8, 1.1);
      ctx.strokeStyle = '#1c2430';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx, cy); ctx.lineTo(cx - 0.2, cy - r * 0.55);
      ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.42, cy + 0.4);
      ctx.stroke();
      ctx.fillStyle = m.a;
      ctx.fillRect(cx + r + 0.4, cy - 0.7, 1.5, 1.4);
    } else {
      ctx.strokeStyle = '#1c2430';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - r * 0.62);
      ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.4, cy + 0.3);
      ctx.stroke();
      ctx.fillStyle = m.a;
      ctx.fillRect(cx + r + 0.3, cy - 0.6, 1.3, 1.2);
    }
  }

  function paintBand(ctx, tpl, item, anc, wr) {
    var m = jewel(item);
    var i, px;
    if (tpl === 'tennis' || tpl === 'stonetennis') {
      var n = tpl === 'stonetennis' ? 5 : 7;
      ctx.strokeStyle = m.a;
      ctx.lineWidth = tpl === 'stonetennis' ? 1.3 : 0.8;
      ctx.beginPath();
      ctx.ellipse(wr.cx, wr.y, Math.max(5, (wr.w || 12) * 0.42), 2.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (i = 0; i < n; i++) {
        px = wr.cx - 5 + (10 * i) / (n - 1);
        if (i % 2) ovalLink(ctx, px, wr.y + 0.6, 0.7, 1.3, Math.PI / 2, m);
        else ovalLink(ctx, px, wr.y, 1.35, 0.55, 0, m);
        if (tpl === 'stonetennis' || i % 2 === 0) stone(ctx, px, wr.y - 0.2, 1.05, m, 'prong');
      }
      return;
    }
    if (tpl === 'wristband') {
      ctx.fillStyle = item.a || m.a;
      ctx.fillRect(wr.x, wr.y - 2, Math.max(10, wr.w || 10), 6);
      ctx.fillStyle = item.b || m.hi;
      ctx.fillRect(wr.x, wr.y - 0.3, Math.max(10, wr.w || 10), 1.8);
      ctx.fillStyle = m.dark;
      ctx.fillRect(wr.x + (wr.w || 10) * 0.65, wr.y - 1, 2, 4);
      return;
    }
    if (tpl === 'armlet') {
      var ay = anc ? anc.shoulder + 10 : 70;
      ctx.strokeStyle = m.a;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(wr.cx, ay, Math.max(6, (wr.w || 12) * 0.5), 2.6, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    var bandY = anc ? ((anc.shoulder + anc.armLo) / 2) : 78;
    ctx.fillStyle = item.a || m.a;
    ctx.fillRect(wr.x - 1, bandY, Math.max(12, (wr.w || 12) + 2), 7);
    ctx.fillStyle = item.b || m.hi;
    ctx.fillRect(wr.x - 1, bandY + 2.2, Math.max(12, (wr.w || 12) + 2), 2);
  }

  function paintRingProp(ctx, tpl, item, anc) {
    var ring = anc ? anc.wristR : { cx: 122, y: 108 };
    var m = jewel(item);
    var cx = ring.cx + 2;
    var cy = ring.y + 7;
    var i;
    if (tpl === 'pavering') {
      ctx.strokeStyle = m.dark;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(cx, cy + 0.45, 5.2, 2.3, -0.2, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = m.a;
      ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.ellipse(cx, cy, 5.2, 2.15, -0.2, 0, Math.PI * 2); ctx.stroke();
      for (i = 0; i < 4; i++) stone(ctx, cx - 3 + i * 2, cy - 1.8, 1.1, m, 'prong');
    } else {
      ctx.strokeStyle = m.dark;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.ellipse(cx, cy + 0.5, 3.6, 2.3, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = m.a;
      ctx.beginPath(); ctx.ellipse(cx, cy - 1.6, 3, 1.85, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = m.hi;
      ctx.fillRect(cx - 1.5, cy - 2.5, 1.1, 0.6);
      ctx.fillStyle = m.dark;
      ctx.fillRect(cx + 0.7, cy - 1.1, 1.15, 0.7);
      if (item && item.iced) stone(ctx, cx, cy - 1.7, 1.15, m, 'bezel');
    }
  }

  function paintProp(ctx, tpl, item) {
    if (FANTASY[tpl]) return;
    if (item && item.slot === 'chain') {
      paintChainProp(ctx, tpl, item);
      return;
    }
    var a = item.a || '#c8ccd4';
    var b = item.b || '#f4f1ea';
    var dark = P.shade(a, -0.4);
    var light = P.shade(a, 0.4);
    ctx.save();
    ctx.fillStyle = a;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.5;
    var lay = layoutOf(layerSex === 'female' ? 'female' : 'male');
    var hd = lay.head;
    var anc = lay.sil;
    var hx = hd.x + hd.w / 2;
    var hy = hd.y;
    var onHead = {
      beanie: 1, beret: 1, flatcap: 1, bucket: 1, durag: 1, headband: 1,
      fedora: 1, tophat: 1, sunhat: 1, witchhat: 1, piratehat: 1, crown: 1, stonecrown: 1,
      fascinator: 1, homburg: 1, pillbox: 1, catears: 1, bunnyears: 1, horns: 1,
      flowercrown: 1, daisy: 1, bigbow: 1, lei: 1, roundglasses: 1, monocle: 1, eyepatch: 1,
      mask: 1, balaclava: 1, veil: 1, bandana: 1, headphones: 1, halo: 1, visor: 1,
      freckles: 1, blushstick: 1, scar: 1, grillz: 1, stonegrill: 1,
      cigar: 1, cigarette: 1, cigarillo: 1, blunt: 1, joint: 1, pipe: 1, vape: 1, crackpipe: 1, methpipe: 1,
      nosering: 1, lipring: 1, browbar: 1, gauges: 1, hoops: 1, huggies: 1, stonehoops: 1,
      studs: 1, spikes: 1, pavestuds: 1, cuffs: 1, drops: 1, chandeliers: 1
    };
    var fittedHead = { beanie: 1, beret: 1, flatcap: 1, bucket: 1, durag: 1, headband: 1, fedora: 1, homburg: 1, bigbow: 1, bandana: 1, daisy: 1 };
    if (anc && !fittedHead[tpl] && (onHead[tpl] || item.slot === 'ears' || item.slot === 'nose' || item.slot === 'brow' || item.slot === 'lip')) {
      var sc = anc.head.w / 28;
      if (sc < 0.62) sc = 0.62;
      if (sc > 0.88) sc = 0.88;
      ctx.translate(anc.cx, anc.head.y + anc.head.h * 0.48);
      ctx.scale(sc, sc);
      ctx.translate(-96, -30);
    }
    if (tpl === 'beanie' || tpl === 'beret' || tpl === 'flatcap' || tpl === 'bucket' || tpl === 'durag' || tpl === 'headband') {
      var brim = hy + hd.h * 0.32;
      if (tpl === 'beanie') {
        ctx.beginPath(); ctx.ellipse(hx, hy + hd.h * 0.08, hd.w * 0.58, hd.h * 0.4, 0, 0, Math.PI * 2); ctx.fill();
        ribBand(ctx, hx - hd.w * 0.5, brim, hd.w, 5, a);
        ctx.strokeStyle = dark; ctx.strokeRect(hx - hd.w * 0.5, brim, hd.w, 5);
      } else if (tpl === 'beret') {
        ctx.beginPath(); ctx.ellipse(hx + hd.w * 0.12, hy + hd.h * 0.05, hd.w * 0.7, hd.h * 0.22, -0.35, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = b; ctx.beginPath(); ctx.arc(hx + hd.w * 0.4, hy, 2, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'flatcap') {
        ctx.beginPath(); ctx.ellipse(hx, brim - 2, hd.w * 0.62, hd.h * 0.22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = dark; ctx.fillRect(hx - hd.w * 0.55, brim, hd.w * 1.1, 3);
      } else if (tpl === 'bucket') {
        ctx.beginPath(); ctx.ellipse(hx, hy + hd.h * 0.02, hd.w * 0.48, hd.h * 0.3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(hx, brim, hd.w * 0.92, 4, 0, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'durag') {
        ctx.beginPath(); ctx.ellipse(hx, hy + hd.h * 0.16, hd.w * 0.55, hd.h * 0.38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(hx + hd.w * 0.3, brim); ctx.lineTo(hx + hd.w * 1.1, brim + hd.h * 0.65); ctx.lineTo(hx + hd.w * 0.5, brim + hd.h * 0.8); ctx.fill();
      } else {
        ctx.fillRect(hd.x, hy + hd.h * 0.22, hd.w, 5);
      }
    } else if (tpl === 'fedora' || tpl === 'tophat' || tpl === 'sunhat' || tpl === 'witchhat' || tpl === 'piratehat' || tpl === 'crown' || tpl === 'stonecrown' || tpl === 'fascinator' || tpl === 'homburg' || tpl === 'pillbox') {
      if (tpl === 'fedora') {
        var brimY = hy + hd.h * 0.34;
        var crown = hy - hd.h * 0.28;
        ctx.beginPath(); ctx.ellipse(hx, brimY, hd.w * 0.78, 3.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(hx - hd.w * 0.32, brimY - 1);
        ctx.lineTo(hx - hd.w * 0.24, crown);
        ctx.lineTo(hx + hd.w * 0.24, crown);
        ctx.lineTo(hx + hd.w * 0.32, brimY - 1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = dark; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(hx - 4, crown + 4); ctx.quadraticCurveTo(hx, crown + hd.h * 0.35, hx + 4, crown + 4); ctx.stroke();
        ctx.fillStyle = dark; ctx.fillRect(hx - hd.w * 0.32, brimY - 4, hd.w * 0.64, 3);
      } else if (tpl === 'tophat') {
        ctx.fillRect(88, 4, 16, 20);
        ctx.beginPath(); ctx.ellipse(96, 24, 20, 4, 0, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'sunhat') {
        ctx.beginPath(); ctx.ellipse(96, 22, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(96, 28, 28, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = b; ctx.fillRect(84, 26, 24, 2);
      } else if (tpl === 'witchhat') {
        ctx.beginPath(); ctx.moveTo(96, 2); ctx.lineTo(84, 26); ctx.lineTo(108, 26); ctx.fill();
        ctx.beginPath(); ctx.ellipse(96, 28, 24, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = b; ctx.fillRect(88, 18, 16, 2);
      } else if (tpl === 'piratehat') {
        ctx.beginPath();
        ctx.moveTo(70, 30); ctx.lineTo(96, 14); ctx.lineTo(122, 30); ctx.lineTo(108, 24); ctx.lineTo(96, 32); ctx.lineTo(84, 24); ctx.closePath();
        ctx.fill();
      } else if (tpl === 'homburg') {
        var brimH = hy + hd.h * 0.4;
        var crownTop = hy - hd.h * 0.48;
        ctx.beginPath();
        ctx.ellipse(hx, (crownTop + brimH) / 2, hd.w * 0.36, Math.max(4, (brimH - crownTop) * 0.48), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = dark;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, crownTop + 2);
        ctx.lineTo(hx, brimH - 3);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(hx, brimH, hd.w * 0.58, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = b;
        ctx.beginPath();
        ctx.ellipse(hx, brimH, hd.w * 0.58, 2.6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = dark;
        ctx.fillRect(hx - hd.w * 0.34, brimH - 5, hd.w * 0.68, 2.4);
      } else if (tpl === 'pillbox') {
        ctx.beginPath(); ctx.ellipse(100, 20, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'fascinator') {
        ctx.beginPath(); ctx.ellipse(108, 18, 10, 6, -0.6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = b; ctx.beginPath(); ctx.moveTo(112, 16); ctx.lineTo(126, 6); ctx.stroke();
      } else {
        var p;
        ctx.fillRect(82, 22, 28, 6);
        ctx.beginPath();
        ctx.moveTo(82, 22);
        for (p = 0; p < 5; p++) {
          ctx.lineTo(84 + p * 6, 8);
          ctx.lineTo(87 + p * 6, 22);
        }
        ctx.fill();
        if (item.iced || tpl === 'stonecrown') {
          ctx.fillStyle = '#fff';
          ctx.fillRect(90, 16, 2, 2); ctx.fillRect(102, 14, 2, 2);
        }
      }
    } else if (tpl === 'catears' || tpl === 'bunnyears' || tpl === 'horns') {
      if (tpl === 'bunnyears') {
        ctx.beginPath(); ctx.ellipse(82, 10, 4, 14, 0, 0, Math.PI * 2); ctx.ellipse(110, 10, 4, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = b; ctx.beginPath(); ctx.ellipse(82, 12, 2, 10, 0, 0, Math.PI * 2); ctx.ellipse(110, 12, 2, 10, 0, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'horns') {
        ctx.beginPath(); ctx.moveTo(80, 28); ctx.quadraticCurveTo(74, 8, 86, 18); ctx.fill();
        ctx.beginPath(); ctx.moveTo(112, 28); ctx.quadraticCurveTo(118, 8, 106, 18); ctx.fill();
      } else {
        ctx.beginPath(); ctx.moveTo(78, 28); ctx.lineTo(84, 8); ctx.lineTo(92, 26); ctx.fill();
        ctx.beginPath(); ctx.moveTo(100, 26); ctx.lineTo(108, 8); ctx.lineTo(114, 28); ctx.fill();
      }
    } else if (tpl === 'flowercrown' || tpl === 'daisy' || tpl === 'bigbow' || tpl === 'lei') {
      var n, ang;
      if (tpl === 'bigbow') {
        var bx = hd.x + hd.w * 0.92, by = hy + hd.h * 0.12;
        var rw = Math.max(4, hd.w * 0.28), rh = Math.max(3, hd.h * 0.14);
        ctx.beginPath();
        ctx.ellipse(bx - rw * 0.7, by, rw, rh, -0.4, 0, Math.PI * 2);
        ctx.ellipse(bx + rw * 0.7, by, rw, rh, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = dark; ctx.fillRect(bx - 2, by - rh, 4, rh * 2);
        ctx.fillStyle = light; ctx.fillRect(bx - 1, by - 1, 2, 2);
      } else if (tpl === 'daisy') {
        var dx = hd.x + hd.w * 0.78, dy = hy + hd.h * 0.08;
        ctx.fillStyle = '#fff';
        for (n = 0; n < 6; n++) { ang = n / 6 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(dx + Math.cos(ang) * 3, dy + Math.sin(ang) * 3, 1.6, 2.2, ang, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = a; ctx.beginPath(); ctx.arc(dx, dy, 1.6, 0, Math.PI * 2); ctx.fill();
      } else {
        for (n = 0; n < 9; n++) {
          ang = Math.PI + n / 8 * Math.PI;
          ctx.fillStyle = (n % 2) ? a : b;
          ctx.beginPath(); ctx.arc(96 + Math.cos(ang) * (tpl === 'lei' ? 16 : 18), (tpl === 'lei' ? 58 : 20) + Math.sin(ang) * 8, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (tpl === 'roundglasses' || tpl === 'monocle' || tpl === 'eyepatch') {
      ctx.strokeStyle = a; ctx.lineWidth = 1.6;
      if (tpl === 'monocle') {
        ctx.beginPath(); ctx.arc(106, 33, 6, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(112, 36); ctx.lineTo(112, 52); ctx.stroke();
      } else if (tpl === 'eyepatch') {
        ctx.fillStyle = a; ctx.beginPath(); ctx.ellipse(86, 33, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = dark; ctx.beginPath(); ctx.moveTo(80, 30); ctx.lineTo(70, 24); ctx.moveTo(92, 30); ctx.lineTo(118, 28); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(88, 33, 6, 0, Math.PI * 2); ctx.arc(106, 33, 6, 0, Math.PI * 2); ctx.moveTo(94, 33); ctx.lineTo(100, 33); ctx.stroke();
      }
    } else if (tpl === 'mask' || tpl === 'balaclava' || tpl === 'veil' || tpl === 'bandana') {
      if (tpl === 'mask') {
        ctx.fillStyle = a; ctx.fillRect(84, 38, 24, 10);
        ctx.strokeStyle = dark; ctx.beginPath(); ctx.moveTo(84, 42); ctx.lineTo(74, 36); ctx.moveTo(108, 42); ctx.lineTo(118, 36); ctx.stroke();
      } else if (tpl === 'bandana') {
        var brow = hy + hd.h * 0.22;
        ctx.fillRect(hd.x, brow, hd.w, 4);
        ctx.beginPath();
        ctx.moveTo(hd.x + hd.w, brow);
        ctx.lineTo(hd.x + hd.w + hd.w * 0.35, brow - 1);
        ctx.lineTo(hd.x + hd.w + hd.w * 0.2, brow + 6);
        ctx.fill();
      } else if (tpl === 'veil') {
        ctx.globalAlpha = 0.45; ctx.fillStyle = a; ctx.fillRect(80, 36, 32, 28); ctx.globalAlpha = 1;
      } else {
        ctx.beginPath(); ctx.ellipse(96, 32, 16, 18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillRect(86, 28, 8, 5); ctx.fillRect(102, 28, 8, 5);
        ctx.globalCompositeOperation = 'source-over';
      }
    } else if (tpl === 'scarf' || tpl === 'bowtie' || tpl === 'necktie' || tpl === 'choker' || tpl === 'pearls') {
      if (tpl === 'scarf') {
        ctx.fillRect(78, 46, 36, 8);
        ctx.fillRect(108, 50, 8, 28);
        ctx.strokeStyle = b; ctx.strokeRect(108, 50, 8, 28);
      } else if (tpl === 'bowtie') {
        ctx.beginPath(); ctx.moveTo(96, 50); ctx.lineTo(84, 44); ctx.lineTo(84, 56); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(96, 50); ctx.lineTo(108, 44); ctx.lineTo(108, 56); ctx.closePath(); ctx.fill();
      } else if (tpl === 'necktie') {
        ctx.beginPath();
        ctx.moveTo(90, 48); ctx.lineTo(102, 48); ctx.lineTo(100, 58); ctx.lineTo(92, 58); ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(93, 58); ctx.lineTo(99, 58); ctx.lineTo(101, 78); ctx.lineTo(96, 98); ctx.lineTo(91, 78);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = dark; ctx.fillRect(94, 58, 4, 2);
      } else if (tpl === 'choker') {
        ctx.fillRect(82, 46, 28, 4);
        ctx.fillStyle = b; ctx.beginPath(); ctx.arc(96, 52, 2.5, 0, Math.PI * 2); ctx.fill();
      } else {
        var bead;
        for (bead = 0; bead < 7; bead++) {
          ctx.beginPath(); ctx.arc(82 + bead * 5, 52 + (bead % 2), 2.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = light; ctx.fillRect(81 + bead * 5, 50, 1, 1); ctx.fillStyle = a;
        }
      }
    } else if (tpl === 'angelwings' || tpl === 'batwings' || tpl === 'fairywings' || tpl === 'cape' || tpl === 'foxtail') {
      if (tpl === 'cape') {
        ctx.globalAlpha = 0.95;
        ctx.beginPath(); ctx.moveTo(70, 50); ctx.lineTo(122, 50); ctx.lineTo(132, 170); ctx.lineTo(60, 170); ctx.fill();
        ctx.globalAlpha = 1;
      } else if (tpl === 'foxtail') {
        ctx.beginPath(); ctx.moveTo(70, 130); ctx.quadraticCurveTo(40, 150, 48, 190); ctx.quadraticCurveTo(60, 160, 78, 140); ctx.fill();
        ctx.fillStyle = light; ctx.beginPath(); ctx.arc(48, 188, 4, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'batwings') {
        ctx.beginPath(); ctx.moveTo(70, 60); ctx.lineTo(40, 70); ctx.lineTo(48, 100); ctx.lineTo(58, 80); ctx.lineTo(70, 110); ctx.fill();
        ctx.beginPath(); ctx.moveTo(122, 60); ctx.lineTo(152, 70); ctx.lineTo(144, 100); ctx.lineTo(134, 80); ctx.lineTo(122, 110); ctx.fill();
      } else {
        ctx.globalAlpha = tpl === 'fairywings' ? 0.55 : 0.9;
        ctx.beginPath(); ctx.ellipse(62, 80, 22, 28, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(130, 80, 22, 28, 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    } else if (tpl === 'backpack' || tpl === 'satchel' || tpl === 'duffel' || tpl === 'crossbody' || tpl === 'sling') {
      ctx.strokeStyle = a; ctx.lineWidth = 3;
      if (tpl === 'duffel') {
        ctx.beginPath(); ctx.moveTo(118, 100); ctx.lineTo(146, 100); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(132, 108, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(118, 108, 28, 12);
        ctx.beginPath(); ctx.ellipse(132, 120, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'sling') {
        ctx.beginPath(); ctx.moveTo(78, 50); ctx.lineTo(116, 88); ctx.stroke();
        ctx.fillRect(110, 84, 12, 18);
        ctx.strokeStyle = dark; ctx.strokeRect(110, 84, 12, 18);
        ctx.beginPath(); ctx.moveTo(112, 84); ctx.lineTo(120, 84); ctx.lineTo(118, 90); ctx.lineTo(114, 90); ctx.fill();
      } else if (tpl === 'crossbody') {
        ctx.beginPath(); ctx.moveTo(74, 54); ctx.lineTo(122, 104); ctx.stroke();
        ctx.fillRect(114, 102, 14, 11);
        ctx.fillStyle = dark;
        ctx.beginPath(); ctx.moveTo(114, 102); ctx.lineTo(128, 102); ctx.lineTo(126, 107); ctx.lineTo(116, 107); ctx.fill();
      } else if (tpl === 'satchel') {
        ctx.beginPath(); ctx.moveTo(108, 70); ctx.lineTo(108, 96); ctx.lineTo(130, 96); ctx.stroke();
        ctx.fillRect(106, 96, 24, 18);
        ctx.fillStyle = dark; ctx.fillRect(106, 96, 24, 7);
        ctx.fillStyle = b; ctx.fillRect(115, 100, 4, 4);
      } else {
        ctx.beginPath(); ctx.moveTo(78, 52); ctx.lineTo(74, 100); ctx.moveTo(114, 52); ctx.lineTo(118, 100); ctx.stroke();
        ctx.fillRect(70, 70, 52, 36);
        ctx.strokeStyle = dark; ctx.strokeRect(70, 70, 52, 36);
        ctx.strokeRect(82, 84, 28, 14);
      }
    } else if (tpl === 'headphones') {
      ctx.strokeStyle = a; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(96, 28, 16, Math.PI, 0); ctx.stroke();
      ctx.fillRect(78, 26, 6, 12); ctx.fillRect(110, 26, 6, 12);
    } else if (tpl === 'halo') {
      ctx.strokeStyle = a; ctx.lineWidth = 3; ctx.shadowColor = b; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.ellipse(96, 8, 14, 4, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (tpl === 'visor') {
      ctx.fillStyle = a; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.ellipse(96, 30, 20, 5, 0, 0, Math.PI); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (tpl === 'freckles' || tpl === 'blushstick' || tpl === 'scar') {
      var fi;
      if (tpl === 'blushstick') {
        ctx.globalAlpha = 0.45; ctx.fillStyle = a;
        ctx.beginPath(); ctx.ellipse(84, 38, 5, 3, 0, 0, Math.PI * 2); ctx.ellipse(108, 38, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'scar') {
        ctx.strokeStyle = P.shade(a, -0.2); ctx.beginPath(); ctx.moveTo(108, 30); ctx.lineTo(114, 42); ctx.stroke();
      } else {
        ctx.fillStyle = P.shade(a, -0.2);
        for (fi = 0; fi < 8; fi++) ctx.fillRect(80 + (fi % 4) * 3, 36 + ((fi / 4) | 0) * 3, 1, 1);
        for (fi = 0; fi < 8; fi++) ctx.fillRect(106 + (fi % 4) * 3, 36 + ((fi / 4) | 0) * 3, 1, 1);
      }
    } else if (tpl === 'grillz' || tpl === 'stonegrill') {
      var g;
      ctx.fillStyle = a;
      for (g = 0; g < 4; g++) {
        ctx.fillRect(90 + g * 3.2, 40, 2.6, tpl === 'stonegrill' ? 2.2 : 3.4);
        if (tpl === 'stonegrill') stone(ctx, 91.2 + g * 3.2, 39.2, 1.15);
      }
    } else if (tpl === 'cigar' || tpl === 'cigarette' || tpl === 'cigarillo' || tpl === 'blunt' || tpl === 'joint' || tpl === 'pipe' || tpl === 'vape' || tpl === 'crackpipe' || tpl === 'methpipe') {
      if (tpl === 'pipe') {
        ctx.strokeStyle = a; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(100, 40); ctx.quadraticCurveTo(112, 42, 114, 34); ctx.stroke();
        ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(114, 32, 3, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'crackpipe') {
        ctx.strokeStyle = '#d8e4ee'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(100, 40); ctx.lineTo(114, 40); ctx.stroke();
        ctx.beginPath(); ctx.arc(116, 40, 2.4, 0, Math.PI * 2); ctx.stroke();
      } else if (tpl === 'methpipe') {
        ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(100, 41); ctx.lineTo(110, 36); ctx.stroke();
        ctx.fillStyle = '#f4fbff'; ctx.beginPath(); ctx.arc(113, 33, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#9fd0e8'; ctx.stroke();
      } else if (tpl === 'vape') {
        ctx.fillStyle = a; ctx.fillRect(102, 36, 4, 12); ctx.fillStyle = b; ctx.fillRect(102, 34, 4, 3);
      } else if (tpl === 'cigarette') {
        ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(100, 41); ctx.lineTo(116, 38); ctx.stroke();
        ctx.strokeStyle = a; ctx.beginPath(); ctx.moveTo(100, 41); ctx.lineTo(104, 40); ctx.stroke();
        ctx.fillStyle = '#e07030'; ctx.fillRect(115, 37, 2, 2);
      } else if (tpl === 'cigar') {
        ctx.strokeStyle = a; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(100, 42); ctx.lineTo(118, 38); ctx.stroke();
        ctx.fillStyle = b; ctx.fillRect(106, 38, 3, 3);
        ctx.fillStyle = '#e07030'; ctx.fillRect(117, 37, 3, 2);
      } else if (tpl === 'cigarillo') {
        ctx.strokeStyle = a; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(100, 41); ctx.lineTo(110, 39); ctx.stroke();
        ctx.fillStyle = '#e07030'; ctx.fillRect(109, 38, 2, 2);
      } else if (tpl === 'blunt') {
        ctx.strokeStyle = a; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(100, 42); ctx.quadraticCurveTo(108, 36, 116, 39); ctx.stroke();
        ctx.fillStyle = '#efe7d2'; ctx.beginPath(); ctx.arc(116, 39, 1.4, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(100, 41); ctx.lineTo(112, 38); ctx.stroke();
        ctx.strokeStyle = a; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(112, 38); ctx.lineTo(116, 36); ctx.stroke();
      }
    } else if (item.slot === 'ears' || tpl === 'nosering' || tpl === 'lipring' || tpl === 'browbar') {
      paintFaceJewel(ctx, tpl, item);
    } else if (item.slot === 'watch' || item.slot === 'wrist' || item.slot === 'gloves' || tpl === 'armband' || tpl === 'armlet' || tpl === 'pauldron') {
      var wr = anc ? anc.wristR : { x: 114, y: 96, w: 14, cx: 122 };
      var wl = anc ? anc.wristL : { x: 62, y: 96, w: 12, cx: 68 };
      if (tpl === 'bangle') {
        ctx.strokeStyle = a; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(wr.cx, wr.y, Math.max(4, wr.w * 0.45), 3, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (tpl === 'opera') {
        var topY = anc ? anc.shoulder + 4 : 60;
        ctx.fillRect(wl.x, topY, Math.max(8, wl.w), wr.y - topY);
        ctx.fillRect(wr.x, topY, Math.max(8, wr.w), wr.y - topY);
      } else if (tpl === 'gloves') {
        ctx.globalAlpha = 0.92;
        ctx.fillRect(wl.x, wl.y - 6, Math.max(10, wl.w), 16);
        ctx.fillRect(wr.x, wr.y - 6, Math.max(10, wr.w), 16);
        ctx.globalAlpha = 1;
      } else if (tpl === 'pauldron') {
        ctx.beginPath(); ctx.ellipse(anc ? anc.cx - anc.torsoHalf : 70, anc ? anc.shoulder + 6 : 58, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = light; ctx.stroke();
      } else if (tpl === 'armband' || tpl === 'armlet' || tpl === 'wristband' || tpl === 'tennis' || tpl === 'stonetennis') {
        paintBand(ctx, tpl, item, anc, wr);
      } else {
        paintWatch(ctx, tpl, item, wr);
      }
    } else if (item.slot === 'hand') {
      hx = anc ? anc.wristR.cx : 126;
      hy = anc ? anc.wristR.y : 108;
      ctx.fillStyle = a;
      if (tpl === 'tote' || tpl === 'clutch') {
        ctx.fillRect(hx, hy, tpl === 'tote' ? 22 : 16, tpl === 'tote' ? 18 : 10);
        ctx.strokeStyle = dark;
        if (tpl === 'tote') { ctx.beginPath(); ctx.moveTo(hx + 4, hy); ctx.lineTo(hx + 4, hy - 8); ctx.lineTo(hx + 18, hy - 8); ctx.lineTo(hx + 18, hy); ctx.stroke(); }
      } else if (tpl === 'balloon') {
        ctx.beginPath(); ctx.arc(hx + 8, hy - 20, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = dark; ctx.beginPath(); ctx.moveTo(hx + 8, hy - 10); ctx.lineTo(hx, hy + 10); ctx.stroke();
      } else if (tpl === 'wand') {
        ctx.strokeStyle = b; ctx.beginPath(); ctx.moveTo(hx, hy + 16); ctx.lineTo(hx + 8, hy - 16); ctx.stroke();
        ctx.fillStyle = a; ctx.beginPath(); ctx.arc(hx + 8, hy - 18, 4, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'lollipop') {
        ctx.beginPath(); ctx.arc(hx + 6, hy - 8, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(hx + 6, hy - 1); ctx.lineTo(hx + 6, hy + 16); ctx.stroke();
      } else if (tpl === 'plushie') {
        ctx.beginPath(); ctx.arc(hx + 8, hy, 10, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(hx + 2, hy - 8, 4, 0, Math.PI * 2); ctx.arc(hx + 14, hy - 8, 4, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'parasol') {
        ctx.beginPath(); ctx.arc(hx + 4, hy - 4, 16, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = dark; ctx.beginPath(); ctx.moveTo(hx + 4, hy - 4); ctx.lineTo(hx + 4, hy + 18); ctx.stroke();
      } else if (tpl === 'bouquet') {
        ctx.fillStyle = a; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = b; ctx.beginPath(); ctx.arc(hx + 8, hy - 2, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = P.shade(a, 0.2); ctx.beginPath(); ctx.arc(hx + 4, hy + 6, 5, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'book') {
        ctx.fillRect(hx, hy, 16, 20); ctx.fillStyle = b; ctx.fillRect(hx + 2, hy + 3, 12, 2);
      } else if (tpl === 'coffee' || tpl === 'whiskey') {
        ctx.fillStyle = tpl === 'coffee' ? '#f4f1ea' : '#e7d8b0';
        ctx.fillRect(hx, hy, 12, tpl === 'coffee' ? 14 : 12);
        ctx.fillStyle = a; ctx.fillRect(hx + 1, hy + 2, 10, 6);
      } else if (tpl === 'camera') {
        ctx.fillRect(hx, hy, 18, 12); ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(hx + 9, hy + 6, 3, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'briefcase') {
        ctx.fillRect(hx, hy, 20, 14); ctx.strokeStyle = dark; ctx.strokeRect(hx, hy, 20, 14);
        ctx.beginPath(); ctx.moveTo(hx + 6, hy); ctx.lineTo(hx + 6, hy - 4); ctx.lineTo(hx + 14, hy - 4); ctx.lineTo(hx + 14, hy); ctx.stroke();
      } else if (tpl === 'pocketwatch') {
        ctx.beginPath(); ctx.arc(hx + 6, hy, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = light; ctx.stroke();
      } else if (tpl === 'sword') {
        ctx.fillStyle = '#d8dde6'; ctx.fillRect(hx + 5, hy - 16, 3, 22);
        ctx.fillStyle = a; ctx.fillRect(hx, hy + 4, 14, 4);
        ctx.fillStyle = b; ctx.fillRect(hx + 4, hy + 4, 6, 2);
      } else if (tpl === 'katana') {
        ctx.strokeStyle = '#d8dde6'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(hx + 6, hy + 8); ctx.quadraticCurveTo(hx + 10, hy - 10, hx + 4, hy - 36); ctx.stroke();
        ctx.fillStyle = a; ctx.fillRect(hx, hy + 6, 12, 3);
        ctx.fillStyle = '#1a1a1a'; ctx.fillRect(hx + 2, hy + 9, 6, 6);
      } else if (tpl === 'machete') {
        ctx.fillStyle = '#c5ced6';
        ctx.beginPath();
        ctx.moveTo(hx + 4, hy + 8); ctx.lineTo(hx + 8, hy - 26); ctx.lineTo(hx + 14, hy - 22); ctx.lineTo(hx + 8, hy + 8);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = a; ctx.fillRect(hx, hy + 6, 10, 5);
      } else if (tpl === 'rifle' || tpl === 'smg') {
        ctx.fillRect(hx - 8, hy, tpl === 'rifle' ? 40 : 28, 4);
        ctx.fillRect(hx, hy, 4, 12);
      } else if (tpl === 'pistol') {
        ctx.fillRect(hx, hy, 16, 5); ctx.fillRect(hx + 2, hy, 5, 10);
      } else if (tpl === 'knuckles') {
        ctx.strokeStyle = a; ctx.lineWidth = 3; ctx.strokeRect(hx, hy, 14, 8);
      } else if (tpl === 'switchblade') {
        ctx.fillStyle = '#e6e8ee'; ctx.fillRect(hx, hy, 16, 3); ctx.fillStyle = a; ctx.fillRect(hx, hy, 6, 3);
      } else {
        ctx.fillRect(hx, hy, 14, 16);
      }
    } else if (tpl === 'belt') {
      var bw = anc ? anc.torsoHalf : 22;
      var by = anc ? anc.waistY : 112;
      var bcx = anc ? anc.cx : 96;
      ctx.fillStyle = a; ctx.fillRect(bcx - bw, by, bw * 2, 6);
      ctx.fillStyle = b; ctx.fillRect(bcx - 4, by - 1, 8, 8);
    } else if (tpl === 'scrunchie') {
      ctx.beginPath(); ctx.arc(112, 34, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = dark; ctx.stroke();
    } else if (tpl === 'suspenders' || tpl === 'bandolier' || tpl === 'holster' || tpl === 'chainbelt' || tpl === 'lapel') {
      ctx.strokeStyle = a; ctx.lineWidth = tpl === 'bandolier' ? 4 : 2;
      if (tpl === 'suspenders') {
        ctx.beginPath(); ctx.moveTo(82, 114); ctx.lineTo(84, 52); ctx.moveTo(110, 114); ctx.lineTo(108, 52); ctx.stroke();
      } else if (tpl === 'bandolier') {
        ctx.beginPath(); ctx.moveTo(78, 48); ctx.lineTo(118, 130); ctx.stroke();
      } else if (tpl === 'holster') {
        ctx.beginPath(); ctx.moveTo(110, 52); ctx.lineTo(112, 100); ctx.stroke();
        ctx.fillRect(106, 96, 12, 16);
      } else if (tpl === 'chainbelt') {
        var bm = jewel(item);
        var beltX = anc ? anc.cx : 96;
        var beltY = anc ? anc.waistY + 2 : 114;
        var beltHalf = anc ? Math.max(12, anc.waistHalf) : 22;
        var links = 9;
        var step = (beltHalf * 2) / links;
        var li, px, bt, by;
        for (li = 0; li < links; li++) {
          bt = (li + 0.5) / links;
          px = beltX - beltHalf + (beltHalf * 2) * bt;
          by = beltY + 4 * bt * (1 - bt) * 2.8;
          ovalLink(ctx, px, by, li % 2 ? Math.max(1.1, step * 0.18) : Math.max(2.2, step * 0.42), li % 2 ? Math.max(2.2, step * 0.36) : Math.max(1.05, step * 0.16), li % 2 ? Math.PI / 2 : 0, bm);
        }
      } else {
        ctx.fillStyle = b; ctx.beginPath(); ctx.arc(108, 62, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (tpl === 'socks' || tpl === 'garter' || tpl === 'kneestrap' || tpl === 'kneepad' || tpl === 'anklet' || tpl === 'stoneanklet' || tpl === 'spurs') {
      if (tpl === 'socks' && anc) {
        ctx.fillRect(anc.legL.x, anc.ankle - 16, anc.legL.w, 14);
        ctx.fillRect(anc.legR.x, anc.ankle - 16, anc.legR.w, 14);
      } else if (tpl === 'socks') { ctx.fillRect(76, 184, 16, 14); ctx.fillRect(104, 184, 16, 14); }
      else if (tpl === 'garter' && anc) {
        ctx.fillRect(anc.legL.x, anc.split + 8, anc.legL.w, 4);
        ctx.fillRect(anc.legR.x, anc.split + 8, anc.legR.w, 4);
      } else if (tpl === 'garter') { ctx.fillRect(74, 150, 16, 4); ctx.fillRect(106, 150, 16, 4); }
      else if (tpl === 'kneepad' && anc) {
        ctx.beginPath(); ctx.ellipse(anc.legL.x + anc.legL.w / 2, anc.split + 20, Math.max(4, anc.legL.w * 0.55), 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(anc.legR.x + anc.legR.w / 2, anc.split + 20, Math.max(4, anc.legR.w * 0.55), 6, 0, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'kneestrap' && anc) {
        ctx.fillRect(anc.legL.x, anc.split + 18, anc.legL.w, 3);
        ctx.fillStyle = b; ctx.fillRect(anc.legL.x + anc.legL.w * 0.3, anc.split + 17, 3, 5);
        ctx.fillStyle = a;
        ctx.fillRect(anc.legR.x, anc.split + 18, anc.legR.w, 3);
        ctx.fillStyle = b; ctx.fillRect(anc.legR.x + anc.legR.w * 0.3, anc.split + 17, 3, 5);
      } else if (tpl === 'kneepad') {
        ctx.beginPath(); ctx.ellipse(82, 162, 8, 6, 0, 0, Math.PI * 2); ctx.ellipse(114, 162, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
      } else if (tpl === 'kneestrap') {
        ctx.fillRect(74, 160, 16, 3); ctx.fillRect(106, 160, 16, 3);
        ctx.fillStyle = b; ctx.fillRect(80, 159, 3, 5); ctx.fillRect(112, 159, 3, 5);
      }
      else if ((tpl === 'anklet' || tpl === 'stoneanklet') && anc) {
        var am = jewel(item);
        function ankleRun(acx, ay, span) {
          var ai, at, apx, apy;
          for (ai = 0; ai < 5; ai++) {
            at = (ai + 0.5) / 5;
            apx = acx - span / 2 + span * at;
            apy = ay + 4 * at * (1 - at) * 2.2;
            ovalLink(ctx, apx, apy, ai % 2 ? 0.65 : 1.55, ai % 2 ? 1.45 : 0.55, ai % 2 ? Math.PI / 2 : 0, am);
            if (tpl === 'stoneanklet' && ai % 2 === 0) stone(ctx, apx, apy - 0.3, 1.05, am, 'bezel');
          }
        }
        ankleRun(anc.footL.cx, anc.ankle + 1, Math.max(10, anc.footL.w));
        ankleRun(anc.footR.cx, anc.ankle + 1, Math.max(10, anc.footR.w));
      } else if (tpl === 'anklet' || tpl === 'stoneanklet') {
        var am2 = jewel(item);
        function ankleFlat(acx) {
          var ai, at, apx, apy;
          for (ai = 0; ai < 5; ai++) {
            at = (ai + 0.5) / 5;
            apx = acx - 6 + 12 * at;
            apy = 198 + 4 * at * (1 - at) * 2;
            ovalLink(ctx, apx, apy, ai % 2 ? 0.65 : 1.5, ai % 2 ? 1.4 : 0.55, ai % 2 ? Math.PI / 2 : 0, am2);
            if (tpl === 'stoneanklet' && ai % 2 === 0) stone(ctx, apx, apy - 0.3, 1.05, am2, 'bezel');
          }
        }
        ankleFlat(84);
        ankleFlat(112);
      } else if (tpl === 'spurs' && anc) {
        ctx.strokeStyle = a; ctx.beginPath();
        ctx.moveTo(anc.footL.cx, anc.sole - 6); ctx.lineTo(anc.footL.x - 4, anc.sole - 2);
        ctx.moveTo(anc.footR.cx, anc.sole - 6); ctx.lineTo(anc.footR.x + anc.footR.w + 4, anc.sole - 2);
        ctx.stroke();
      } else if (tpl === 'spurs') { ctx.strokeStyle = a; ctx.beginPath(); ctx.moveTo(74, 206); ctx.lineTo(66, 210); ctx.moveTo(118, 206); ctx.lineTo(126, 210); ctx.stroke(); }
      else if (anc) {
        ctx.strokeStyle = a; ctx.beginPath();
        ctx.ellipse(anc.footL.cx, anc.ankle + 2, anc.footL.w * 0.45, 2, 0, 0, Math.PI * 2);
        ctx.ellipse(anc.footR.cx, anc.ankle + 2, anc.footR.w * 0.45, 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = a; ctx.beginPath(); ctx.ellipse(84, 198, 8, 2, 0, 0, Math.PI * 2); ctx.ellipse(112, 198, 8, 2, 0, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (item.slot === 'ring') {
      paintRingProp(ctx, tpl, item, anc);
    } else if (tpl === 'cap') {
      ctx.beginPath(); ctx.ellipse(hx, hy + hd.h * 0.12, hd.w * 0.5, hd.h * 0.28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = dark; ctx.fillRect(hx - hd.w * 0.1, hy + hd.h * 0.28, hd.w * 0.85, 4);
    } else if (tpl === 'shades') {
      ctx.fillStyle = '#141820';
      ctx.fillRect(hd.x + hd.w * 0.08, hy + hd.h * 0.38, hd.w * 0.36, hd.h * 0.16);
      ctx.fillRect(hd.x + hd.w * 0.52, hy + hd.h * 0.38, hd.w * 0.36, hd.h * 0.16);
      ctx.fillRect(hd.x + hd.w * 0.42, hy + hd.h * 0.42, hd.w * 0.14, 2);
    } else {
      ctx.fillStyle = a;
      ctx.fillRect(108, 70, 10, 10);
    }
    ctx.restore();
  }

  /* Photo plates cover the plain basics. Everything else is drawn from its name:
     a polo gets a collar, a fedora a brim, a pleated skirt pleats. */
  var RECIPES = {
    blouse: { cloth: 1, how: 'puff', y0: 50, y1: 118, fabric: 'silk', neck: 'crew' },
    sweater: { cloth: 1, how: 'long', y0: 48, y1: 122, fabric: 'knit', neck: 'crew', rib: 1 },
    polo: { cloth: 1, how: 'short', y0: 50, y1: 114, fabric: 'cotton', neck: 'polo', buttons: 2 },
    henley: { cloth: 1, how: 'short', y0: 50, y1: 114, fabric: 'cotton', neck: 'crew', buttons: 3 },
    buttonup: { cloth: 1, how: 'long', y0: 48, y1: 120, fabric: 'cotton', neck: 'point', buttons: 5 },
    sweatshirt: { cloth: 1, how: 'long', y0: 48, y1: 124, fabric: 'knit', neck: 'crew', rib: 1 },
    crop: { cloth: 1, how: 'short', y0: 52, y1: 96, fabric: 'cotton', neck: 'crew' },
    sailor: { cloth: 1, how: 'short', y0: 50, y1: 114, fabric: 'cotton', neck: 'sail' },
    tunic: { cloth: 1, how: 'short', y0: 50, y1: 142, fabric: 'cotton', neck: 'crew' },
    dress: { cloth: 1, how: 'flare', y0: 50, y1: 176, fabric: 'silk', neck: 'v' },
    tracksuit: { cloth: 1, how: 'long', y0: 48, y1: 118, fabric: 'nylon', zip: 1, stripe: 1 },
    pinstripe: { cloth: 1, how: 'open', y0: 48, y1: 128, fabric: 'silk', neck: 'point', buttons: 3, pin: 1 },
    gown: { cloth: 1, how: 'maxi', y0: 52, y1: 202, fabric: 'silk', neck: 'v' },
    cami: { cloth: 1, how: 'cami', y0: 64, y1: 112, fabric: 'silk', neck: 'v' },
    wraptop: { cloth: 1, how: 'short', y0: 52, y1: 116, fabric: 'silk', neck: 'v' },
    turtleneck: { cloth: 1, how: 'long', y0: 46, y1: 120, fabric: 'knit', neck: 'turtle' },
    jacket: { cloth: 1, how: 'open', y0: 48, y1: 128, fabric: 'cotton', neck: 'point', buttons: 3, pockets: 1 },
    vest: { cloth: 1, how: 'none', y0: 50, y1: 124, fabric: 'cotton', neck: 'v', buttons: 4 },
    coat: { cloth: 1, how: 'open', y0: 48, y1: 176, fabric: 'cotton', neck: 'point', buttons: 4, belt: 1 },
    cardigan: { cloth: 1, how: 'open', y0: 48, y1: 132, fabric: 'knit', buttons: 5 },
    apron: { cloth: 1, how: 'none', y0: 72, y1: 160, fabric: 'cotton', bib: 1, pockets: 1 },
    kimono: { cloth: 1, how: 'kimono', y0: 48, y1: 176, fabric: 'silk', obi: 1 },
    varsity: { cloth: 1, how: 'long', y0: 48, y1: 122, fabric: 'cotton', rib: 1, buttons: 4, stripe: 1 },
    bomber: { cloth: 1, how: 'long', y0: 48, y1: 122, fabric: 'nylon', rib: 1, zip: 1 },
    flannel: { cloth: 1, how: 'open', y0: 48, y1: 128, fabric: 'cotton', check: 1, pockets: 1 },
    trucker: { cloth: 1, how: 'open', y0: 48, y1: 122, fabric: 'denim', pockets: 1, buttons: 4 },
    windbreaker: { cloth: 1, how: 'long', y0: 48, y1: 120, fabric: 'nylon', zip: 1 },
    puffer: { cloth: 1, how: 'long', y0: 48, y1: 130, fabric: 'nylon', baffle: 1, zip: 1 },
    biker: { cloth: 1, how: 'open', y0: 48, y1: 124, fabric: 'leather', zip: 1 },
    overalls: { cloth: 1, how: 'legs', y0: 100, y1: 198, fabric: 'denim', bib: 1 },
    trench: { cloth: 1, how: 'open', y0: 48, y1: 186, fabric: 'cotton', neck: 'point', buttons: 6, belt: 1 },
    femjacket: { cloth: 1, how: 'open', y0: 48, y1: 116, fabric: 'denim', buttons: 4, pockets: 1 },
    skirt: { cloth: 1, how: 'flare', y0: 108, y1: 162, fabric: 'cotton', pleat: 1 },
    maxi: { cloth: 1, how: 'maxi', y0: 108, y1: 204, fabric: 'silk', pleat: 1 },
    leggings: { cloth: 1, how: 'tight', y0: 110, y1: 198, fabric: 'nylon' },
    chinos: { cloth: 1, how: 'legs', y0: 108, y1: 198, fabric: 'cotton', crease: 1 },
    slacks: { cloth: 1, how: 'legs', y0: 108, y1: 198, fabric: 'silk', crease: 1 },
    trackpants: { cloth: 1, how: 'legs', y0: 108, y1: 198, fabric: 'nylon', stripe: 1 },
    joggers: { cloth: 1, how: 'legs', y0: 108, y1: 196, fabric: 'knit', rib: 1 },
    pencil: { cloth: 1, how: 'pencil', y0: 108, y1: 170, fabric: 'cotton' },
    culottes: { cloth: 1, how: 'wide', y0: 108, y1: 162, fabric: 'cotton', pleat: 1 },
    femmejeans: { cloth: 1, how: 'legs', y0: 100, y1: 198, fabric: 'denim', buttons: 1 },
    sundress: { cloth: 1, how: 'flare', y0: 52, y1: 168, fabric: 'cotton', neck: 'v' },
    peacoat: { cloth: 1, how: 'open', y0: 48, y1: 150, fabric: 'cotton', neck: 'point', buttons: 6 },
    jumpsuit: { cloth: 1, how: 'long', y0: 48, y1: 116, fabric: 'cotton', zip: 1, also: 'legs' },
    miniskirt: { cloth: 1, how: 'flare', y0: 108, y1: 142, fabric: 'cotton' },
    blazer: { cloth: 1, how: 'open', y0: 48, y1: 124, fabric: 'silk', neck: 'point', buttons: 2, pockets: 1 },
    column: { cloth: 1, how: 'pencil', y0: 52, y1: 214, fabric: 'silk', neck: 'v' },
    sequin: { cloth: 1, how: 'cami', y0: 64, y1: 118, fabric: 'silk', spark: 1 },
    dinner: { cloth: 1, how: 'open', y0: 48, y1: 122, fabric: 'silk', neck: 'point', buttons: 1 },
    pleats: { cloth: 1, how: 'legs', y0: 108, y1: 198, fabric: 'silk', pleat: 1 },
    stole: { cloth: 1, how: 'none', y0: 52, y1: 96, fabric: 'knit' },
    cocktail: { cloth: 1, how: 'flare', y0: 54, y1: 160, fabric: 'silk', neck: 'v' },
    bias: { cloth: 1, how: 'maxi', y0: 52, y1: 202, fabric: 'silk', neck: 'v' },
    capelet: { cloth: 1, how: 'short', y0: 48, y1: 100, fabric: 'silk' },
    tailcoat: { cloth: 1, how: 'open', y0: 48, y1: 186, fabric: 'silk', neck: 'point', buttons: 2 },
    formal: { cloth: 1, how: 'legs', y0: 108, y1: 198, fabric: 'silk', crease: 1 },
    shearling: { cloth: 1, how: 'open', y0: 48, y1: 160, fabric: 'leather', neck: 'point' },
    sheath: { cloth: 1, how: 'pencil', y0: 54, y1: 176, fabric: 'silk', neck: 'v' }
  };

  var SHOE_STYLE = {
    maryjanes: 'mary', slippers: 'slipper', heels: 'heel', sandals: 'sandal',
    loafers: 'loafer', hightops: 'hightops', oxfords: 'oxford', stilettos: 'stiletto',
    workboots: 'work', flats: 'flat', ankleboots: 'hightops', patent: 'oxford',
    brogue: 'oxford', slingbacks: 'heel', mules: 'flat'
  };

  function paintNamed(ctx, canvas, item) {
    var spec = RECIPES[item.template];
    var shoe = SHOE_STYLE[item.template];
    if (spec) {
      if (spec.cloth) paintCloth(canvas, spec, item);
      paintMarks(ctx, spec, item);
      if (item.template === 'overalls') {
        paintCloth(canvas, { how: 'none', y0: 70, y1: 108, fabric: 'denim' }, item);
      }
      if (spec.also === 'legs') {
        paintCloth(canvas, { how: 'legs', y0: 112, y1: 198, fabric: spec.fabric || 'cotton' }, item);
      }
      if (spec.spark) {
        ctx.fillStyle = '#fff';
        var sx, sy;
        for (sy = spec.y0; sy < spec.y1; sy += 7) {
          for (sx = 78; sx < 116; sx += 7) ctx.fillRect(sx, sy, 1, 1);
        }
      }
      return;
    }
    if (shoe) {
      paintShoeStyle(canvas, shoe, item.a, item.b);
      return;
    }
    paintProp(ctx, item.template, item);
  }

  function paintMannequin(ctx) {
    ctx.fillStyle = '#010203';
    ctx.beginPath();
    ctx.ellipse(96, 32, 14, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(64, 48, 64, 68);
    ctx.fillRect(76, 112, 16, 88);
    ctx.fillRect(100, 112, 16, 88);
    ctx.fillRect(70, 198, 24, 16);
    ctx.fillRect(100, 198, 24, 16);
  }

  /* A photo plate dyed to the colourway, then hung on the measured body. */
  function dyeSample(sample, tint, k) {
    var nr = sample.r * k, ng = sample.g * k, nb = sample.b * k;
    if (tint && tint.hex && tint.a) {
      var c = P.hexToRgb(tint.hex);
      var lum = (sample.r * 0.3 + sample.g * 0.5 + sample.b * 0.2) / 255;
      var ta = tint.a;
      nr = nr * (1 - ta) + c.r * (0.35 + lum * 0.85) * ta;
      ng = ng * (1 - ta) + c.g * (0.35 + lum * 0.85) * ta;
      nb = nb * (1 - ta) + c.b * (0.35 + lum * 0.85) * ta;
    }
    return {
      r: nr > 255 ? 255 : nr,
      g: ng > 255 ? 255 : ng,
      b: nb > 255 ? 255 : nb
    };
  }

  function drapePhotoSkirt(canvas, im, tint, how, vShift) {
    var g = garmentPixels(im);
    var anc = silhouette(layerSex === 'female' ? 'female' : 'male');
    if (!g || !g.box || !anc) return;
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, DW, DH);
    var data = img.data;
    var y0 = anc.waistY - 4;
    var y1 = anc.ankle - 3;
    if (how === 'mini') y1 = Math.min(y1, anc.split + anc.torsoHalf);
    else if (how === 'pencil') y1 = Math.min(y1, anc.split + (anc.ankle - anc.split) * 0.42);
    else if (how === 'skirt' || how === 'dress') y1 = Math.min(y1, anc.split + (anc.ankle - anc.split) * 0.7);
    var hem = how === 'pencil' ? anc.waistHalf : anc.hipHalf * (how === 'maxi' || how === 'gown' ? 1.38 : (how === 'mini' ? 1.05 : 1.16));
    var waist = anc.waistHalf;
    var v0 = vShift || 0;
    var y, t, half, x, edge, u, v, sample, col;
    if (y1 < y0 + 6) return;
    for (y = y0; y <= y1; y++) {
      t = (y - y0) / (y1 - y0);
      half = waist + (hem - waist) * t;
      for (x = (anc.cx - half) | 0; x <= anc.cx + half; x++) {
        if (x < 0 || x >= DW) continue;
        edge = Math.abs(x - anc.cx) / Math.max(1, half);
        if (y > y1 - edge * edge * 7) continue;
        u = (x - (anc.cx - half)) / Math.max(1, half * 2);
        v = v0 + (1 - v0) * t;
        sample = sampleCloth(g, u, v);
        if (!sample) continue;
        col = dyeSample(sample, tint, 0.72 + 0.28 * Math.sin(Math.max(0, Math.min(1, u)) * Math.PI));
        shadePixel(data, x, y, col);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function drapePhotoShoes(canvas, im, tint) {
    var g = garmentPixels(im);
    var anc = silhouette(layerSex === 'female' ? 'female' : 'male');
    if (!g || !g.box || !anc) return;
    var span = shoeTop('shoe');
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, DW, DH);
    var d = img.data;
    var y, runs, leg, run, x, u, su, sv, sample, col, i, mid;
    for (y = span.y0; y <= span.y1; y++) {
      runs = coreRuns(d, y, 'legs');
      sv = 0.12 + ((y - span.y0) / Math.max(1, span.y1 - span.y0)) * 0.78;
      for (leg = 0; leg < runs.length; leg++) {
        run = runs[leg];
        mid = (run.x0 + run.x1) / 2;
        for (x = run.x0; x <= run.x1; x++) {
          i = (y * DW + x) * 4;
          if (d[i + 3] < 28) continue;
          u = (x - run.x0) / Math.max(1, run.x1 - run.x0);
          su = mid < anc.cx ? (0.06 + u * 0.4) : (0.94 - u * 0.4);
          sample = sampleCloth(g, su, sv);
          if (!sample) continue;
          col = dyeSample(sample, tint, 0.85);
          d[i] = col.r; d[i + 1] = col.g; d[i + 2] = col.b; d[i + 3] = 255;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  /* Draw one product photo into a body slot. Hats and cloth use wearPlate. */
  function stampPlate(ctx, im, spec, tint, item) {
    var lay = layoutOf(layerSex === 'female' ? 'female' : 'male');
    var anc = lay.sil;
    var hd = lay.head;
    var hex = tint && tint.hex;
    var amt = tint && tint.a;
    var at = spec.at || 'neck';
    function one(rect, anchor) {
      paintPlate(ctx, im, rect, anchor || 'mid', hex, amt, null, 'contain');
    }
    if (at === 'ears') {
      var ey = hd.y + hd.h * 0.42;
      var ew = Math.max(8, hd.w * 0.42);
      one({ x: hd.x - ew * 0.7, y: ey, w: ew, h: ew }, 'mid');
      one({ x: hd.x + hd.w - ew * 0.3, y: ey, w: ew, h: ew }, 'mid');
    } else if (at === 'phones') {
      one({ x: hd.x - hd.w * 0.55, y: hd.y - hd.h * 0.45, w: hd.w * 2.1, h: hd.h * 1.45 }, 'mid');
    } else if (at === 'mask') {
      one({ x: hd.x - hd.w * 0.22, y: hd.y + hd.h * 0.38, w: hd.w * 1.44, h: hd.h * 0.7 }, 'mid');
    } else if (at === 'patch') {
      one({ x: hd.x - hd.w * 0.22, y: hd.y + hd.h * 0.16, w: hd.w * 1.4, h: hd.h * 0.5 }, 'mid');
    } else if (at === 'lens') {
      one({ x: hd.x + hd.w * 0.46, y: hd.y + hd.h * 0.24, w: hd.w * 0.48, h: hd.h * 0.62 }, 'mid');
    } else if (at === 'braces' && anc) {
      one({ x: anc.cx - anc.torsoHalf * 0.95, y: anc.shoulder - 2, w: anc.torsoHalf * 1.9, h: (anc.waistY - anc.shoulder) + 16 }, 'top');
    } else if (at === 'face') {
      one({ x: hd.x - hd.w * 0.2, y: hd.y - hd.h * 0.22, w: hd.w * 1.4, h: hd.h * 1.4 }, 'mid');
    } else if (at === 'cape' && anc) {
      one({ x: anc.cx - anc.torsoHalf * 1.45, y: anc.shoulder - 8, w: anc.torsoHalf * 2.9, h: (anc.ankle - anc.shoulder) * 0.95 }, 'top');
    } else if (at === 'capelet' && anc) {
      one({ x: anc.cx - anc.torsoHalf * 1.35, y: anc.shoulder - 6, w: anc.torsoHalf * 2.7, h: (anc.waistY - anc.shoulder) * 0.95 }, 'top');
    } else if (at === 'nose') {
      var nw = Math.max(5, hd.w * 0.18);
      one({ x: hd.x + hd.w * 0.5 - nw * 0.35, y: hd.y + hd.h * 0.5, w: nw, h: nw }, 'mid');
    } else if (at === 'lip') {
      var lw = Math.max(4, hd.w * 0.12);
      one({ x: hd.x + hd.w * 0.46, y: hd.y + hd.h * 0.7, w: lw, h: lw }, 'mid');
    } else if (at === 'brow') {
      one({ x: hd.x + hd.w * 0.5, y: hd.y + hd.h * 0.3, w: hd.w * 0.38, h: Math.max(3, hd.h * 0.08) }, 'mid');
    } else if (at === 'arm' && anc) {
      one({ x: anc.wristR.x - 2, y: anc.shoulder + 6, w: Math.max(12, anc.wristR.w + 4), h: 14 }, 'mid');
    } else if (at === 'paul' && anc) {
      one({ x: anc.cx - anc.torsoHalf - 6, y: anc.shoulder - 4, w: anc.torsoHalf * 0.95, h: anc.torsoHalf * 0.85 }, 'mid');
    } else if (at === 'thigh' && anc) {
      one({ x: anc.legL.x - 3, y: anc.split + 2, w: Math.max(14, anc.legL.w + 6), h: 16 }, 'mid');
      one({ x: anc.legR.x - 3, y: anc.split + 2, w: Math.max(14, anc.legR.w + 6), h: 16 }, 'mid');
    } else if (at === 'knee' && anc) {
      one({ x: anc.legL.x - 2, y: anc.split + 12, w: Math.max(12, anc.legL.w + 4), h: 14 }, 'mid');
      one({ x: anc.legR.x - 2, y: anc.split + 12, w: Math.max(12, anc.legR.w + 4), h: 14 }, 'mid');
    } else if (at === 'kneetie' && anc) {
      one({ x: anc.legL.x - 1, y: anc.split + 16, w: Math.max(12, anc.legL.w + 2), h: 6 }, 'mid');
      one({ x: anc.legR.x - 1, y: anc.split + 16, w: Math.max(12, anc.legR.w + 2), h: 6 }, 'mid');
    } else if (at === 'spur' && anc) {
      one({ x: anc.footL.x - 8, y: anc.ankle - 6, w: Math.max(14, anc.footL.w + 8), h: 18 }, 'mid');
      one({ x: anc.footR.x - 2, y: anc.ankle - 6, w: Math.max(14, anc.footR.w + 8), h: 18 }, 'mid');
    } else if (at === 'sash' && anc) {
      one({ x: anc.cx - anc.torsoHalf * 1.05, y: anc.shoulder - 2, w: anc.torsoHalf * 2.1, h: (anc.waistY - anc.shoulder) + 18 }, 'mid');
    } else if (at === 'pin' && anc) {
      one({ x: anc.cx + anc.torsoHalf * 0.15, y: anc.shoulder + 8, w: 10, h: 10 }, 'mid');
    } else if (at === 'smoke') {
      var lipY = lay.mouth.y + lay.mouth.h * 0.42;
      var lipX = lay.mouth.x + lay.mouth.w * 0.58;
      var stickW = Math.max(16, hd.w * 0.82);
      var stickH = Math.max(3, hd.h * 0.08);
      /* Cigarette and joint photos put the filter on the right. The mouth takes that end. */
      var filterRight = spec.file === 'cigarette' || spec.file === 'joint';
      one({
        x: filterRight ? lipX - stickW : lipX,
        y: lipY - stickH * 0.5,
        w: stickW,
        h: stickH
      }, 'mid');
    } else if (at === 'carry' && anc) {
      one({ x: anc.cx + anc.torsoHalf * 0.35, y: anc.shoulder - 6, w: anc.torsoHalf * 1.85, h: (anc.wristR.y - anc.shoulder) + 28 }, 'mid');
    } else if (at === 'blade' && anc) {
      one({ x: anc.cx + anc.torsoHalf * 0.4, y: anc.shoulder - 18, w: anc.torsoHalf * 0.9, h: (anc.ankle - anc.shoulder) * 0.62 }, 'mid');
    } else if ((at === 'longgun' || at === 'compact') && anc) {
      var span = at === 'compact' ? 1.55 : 2.55;
      one({ x: anc.wristR.x - 6, y: anc.wristR.y - 8, w: anc.torsoHalf * span, h: Math.max(12, anc.torsoHalf * 0.58) }, 'mid');
    } else if (at === 'sidearm' && anc) {
      one({ x: anc.wristR.x - 2, y: anc.wristR.y - 4, w: anc.torsoHalf * 1.05, h: Math.max(12, anc.torsoHalf * 0.62) }, 'mid');
    } else if (at === 'fist' && anc) {
      one({ x: anc.wristR.x - 1, y: anc.wristR.y + 2, w: Math.max(14, anc.wristR.w + 6), h: 12 }, 'mid');
    } else if (at === 'knife' && anc) {
      one({ x: anc.wristR.x - 2, y: anc.wristR.y - 1, w: anc.torsoHalf * 1.05, h: Math.max(8, anc.torsoHalf * 0.28) }, 'mid');
    } else if (at === 'wrist' && anc) {
      one({ x: anc.wristL.x - 2, y: anc.wristL.y - 4, w: Math.max(14, anc.wristL.w + 4), h: 16 }, 'mid');
      one({ x: anc.wristR.x - 2, y: anc.wristR.y - 4, w: Math.max(14, anc.wristR.w + 4), h: 16 }, 'mid');
    } else if (at === 'ring' && anc) {
      one({ x: anc.wristR.cx - 6, y: anc.wristR.y + 6, w: 12, h: 12 }, 'mid');
    } else if (at === 'belt' && anc) {
      one({ x: anc.cx - anc.hipHalf, y: anc.waistY - 5, w: anc.hipHalf * 2, h: 16 }, 'mid');
    } else if (at === 'anklet' && anc) {
      one({ x: anc.footL.x - 2, y: anc.ankle - 8, w: Math.max(12, anc.footL.w), h: 10 }, 'mid');
      one({ x: anc.footR.x - 2, y: anc.ankle - 8, w: Math.max(12, anc.footR.w), h: 10 }, 'mid');
    } else if (at === 'pack' && anc) {
      one({ x: anc.cx - anc.torsoHalf * 0.95, y: anc.shoulder + 2, w: anc.torsoHalf * 1.9, h: (anc.waistY - anc.shoulder) * 1.15 }, 'top');
    } else if (at === 'hand' && anc) {
      one({ x: anc.cx + anc.torsoHalf * 0.85, y: anc.waistY - 4, w: anc.torsoHalf * 1.15, h: anc.torsoHalf * 1.35 }, 'mid');
    } else if (at === 'clip') {
      one({ x: hd.x + hd.w * 0.5, y: hd.y + hd.h * 0.02, w: hd.w * 0.72, h: hd.h * 0.55 }, 'mid');
    } else if (at === 'mouth') {
      one(lay.mouth, 'mid');
    } else if (at === 'chain') {
      one(lay.chain, 'top');
    } else {
      one(lay.neck, 'mid');
    }
    if (item && item.iced && anc) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(anc.cx - 2, (anc.neck || hd.y + hd.h) + 6, 2, 2);
      ctx.fillRect(anc.cx + 4, (anc.neck || hd.y + hd.h) + 10, 2, 2);
    }
  }

  function wearPlate(ctx, canvas, item, spec, im, tint) {
    var lay = layoutOf(layerSex === 'female' ? 'female' : 'male');
    var anc = lay.sil;
    var fit = spec.fit;
    var sh = anc ? anc.shoulder : 48;
    var waist = anc ? anc.waistY + 6 : 114;
    var hip = anc ? anc.waistY - 2 : 106;
    var split = anc ? anc.split : 136;
    var ankle = anc ? anc.ankle - 2 : 196;
    var hd = lay.head;
    if (fit === 'chain') {
      var chainLay = garmentLayout(im);
      if (anc && chainLay) hangChain(ctx, im, chainLay.box, anc, tint, item);
      else paintPlate(ctx, im, lay.chain, 'top', tint && tint.hex, tint && tint.a, null, 'contain');
      return;
    }
    if (fit === 'stamp') {
      stampPlate(ctx, im, spec, tint, item);
      return;
    }
    if (fit === 'coverall') {
      var yWaist = anc ? anc.waistY : 114;
      drapeOnBody(canvas, im, sh, yWaist, tint, 'torso', { u0: 0.28, u1: 0.72, v0: 0.02, v1: 0.42 });
      drapeSleeves(canvas, im, tint, 'long');
      drapeOnBody(canvas, im, hip, split, tint, 'hips', { u0: 0, u1: 1, v0: 0.36, v1: 0.55 });
      drapeOnBody(canvas, im, split, ankle, tint, 'legs', { u0: 0, u1: 1, v0: 0.48, v1: 1 });
      return;
    }
    if (fit === 'socks') {
      var sockTop = anc ? Math.max(anc.split + 8, anc.ankle - 34) : 168;
      drapeOnBody(canvas, im, sockTop, anc ? anc.ankle + 2 : 200, tint, 'legs', { u0: 0, u1: 1, v0: 0.4, v1: 1 });
      return;
    }
    if (fit === 'gloves') {
      drapeSleeves(canvas, im, tint, 'long');
      return;
    }
    if (fit === 'short' || fit === 'long' || fit === 'crop' || fit === 'open' || fit === 'tank') {
      var y1 = waist;
      if (fit === 'crop') y1 = anc ? anc.waistY - 18 : 96;
      else if (fit === 'long' || fit === 'open') y1 = anc ? anc.waistY + 14 : 132;
      var uv = fit === 'open'
        ? { u0: 0.16, u1: 0.84, v0: 0.02, v1: 0.98 }
        : { u0: 0.28, u1: 0.72, v0: 0.02, v1: 0.98 };
      drapeOnBody(canvas, im, sh + (fit === 'tank' ? 4 : 0), y1, tint, fit === 'tank' ? 'tank' : 'torso', uv);
      if (fit === 'long' || fit === 'open') drapeSleeves(canvas, im, tint, 'long');
      else if (fit === 'short') drapeSleeves(canvas, im, tint, 'short');
      return;
    }
    if (fit === 'legs') {
      drapeOnBody(canvas, im, hip, split, tint, 'hips', { u0: 0, u1: 1, v0: 0, v1: 0.22 });
      drapeOnBody(canvas, im, split, ankle, tint, 'legs', { u0: 0, u1: 1, v0: 0.18, v1: 1 });
      return;
    }
    if (fit === 'skirt' || fit === 'mini' || fit === 'pencil' || fit === 'maxi') {
      drapePhotoSkirt(canvas, im, tint, fit, 0);
      return;
    }
    if (fit === 'dress' || fit === 'gown') {
      drapeOnBody(canvas, im, sh, anc ? anc.waistY : 120, tint, 'torso', { u0: 0.32, u1: 0.68, v0: 0.02, v1: 0.34 });
      drapePhotoSkirt(canvas, im, tint, fit === 'gown' ? 'gown' : 'dress', 0.3);
      return;
    }
    if (fit === 'feet') {
      drapePhotoShoes(canvas, im, tint);
      return;
    }
    if (fit === 'hat' || fit === 'beanie') {
      var rect = fit === 'beanie'
        ? { x: hd.x - hd.w * 0.12, y: hd.y - hd.h * 0.55, w: hd.w * 1.24, h: hd.h * 0.9 }
        : { x: hd.x - hd.w * 0.85, y: hd.y - hd.h * 1.05, w: hd.w * 2.7, h: hd.h * 1.25 };
      paintPlate(ctx, im, rect, 'bottom', tint && tint.hex, tint && tint.a, null, 'contain');
    }
    if (fit === 'eyes') {
      paintPlate(ctx, im, lay.shades, 'mid', tint && tint.hex, tint && tint.a, null, 'contain');
    }
  }

  var layoutCache = {};

  /* Where the cloth actually sits in the product photo: a torso column, sleeves
     out to the sides, or sleeves already hanging. The sleeve line is the wide
     shoulder row, not the collar at the top of the file. */
  function garmentLayout(im) {
    var g = garmentPixels(im);
    if (!g || !g.box) return null;
    var key = im.src || '';
    if (key && layoutCache[key]) return layoutCache[key];
    var box = g.box;
    var step = Math.max(1, (box.h / 80) | 0);
    var rows = [];
    var y, x, a, runs, x0, cx, i, f, j, r, hit;
    cx = box.x + box.w / 2;
    for (y = box.y; y < box.y + box.h; y += step) {
      runs = []; x0 = -1;
      for (x = box.x; x < box.x + box.w; x += step) {
        a = g.d[(y * g.w + x) * 4 + 3];
        if (a > 170) {
          if (x0 < 0) x0 = x;
        } else if (x0 >= 0) {
          runs.push({ x0: x0, x1: x - step });
          x0 = -1;
        }
      }
      if (x0 >= 0) runs.push({ x0: x0, x1: box.x + box.w - 1 });
      if (runs.length) rows.push({ y: y, w: runs[runs.length - 1].x1 - runs[0].x0 + 1, runs: runs });
    }
    function band(a0, b0) {
      var i0 = (rows.length * a0) | 0;
      var i1 = Math.max(i0 + 1, (rows.length * b0) | 0);
      var ws = [];
      for (i = i0; i < i1 && i < rows.length; i++) ws.push(rows[i].w);
      ws.sort(function (p, q) { return p - q; });
      return ws.length ? ws[(ws.length / 2) | 0] : box.w;
    }
    var torsoW = band(0.62, 0.9);
    var maxW = 0;
    var sleeveAt = 0.3;
    for (i = 0; i < rows.length; i++) {
      f = (rows[i].y - box.y) / box.h;
      if (f < 0.06 || f > 0.62) continue;
      if (rows[i].w > maxW) { maxW = rows[i].w; sleeveAt = f; }
    }
    var sleevesOut = maxW > torsoW * 1.22;
    var sleevesDown = false;
    if (!sleevesOut) {
      for (i = (rows.length * 0.5) | 0; i < (rows.length * 0.92); i++) {
        if (rows[i] && rows[i].runs.length >= 3) sleevesDown = true;
      }
    }
    var sleeveTop = sleeveAt;
    var sleeveBot = sleeveAt;
    var wideCut = Math.max(torsoW * 1.12, maxW * 0.78);
    for (i = 0; i < rows.length; i++) {
      if (rows[i].w < wideCut) continue;
      f = (rows[i].y - box.y) / box.h;
      if (f < 0.04 || f > 0.72) continue;
      if (f < sleeveTop) sleeveTop = f;
      if (f > sleeveBot) sleeveBot = f;
    }
    if (sleeveBot < sleeveTop + 0.05) sleeveBot = Math.min(0.72, sleeveTop + 0.1);
    var x0s = [];
    var x1s = [];
    for (i = (rows.length * 0.58) | 0; i < (rows.length * 0.9); i++) {
      if (!rows[i]) continue;
      hit = null;
      for (j = 0; j < rows[i].runs.length; j++) {
        r = rows[i].runs[j];
        if (r.x0 <= cx && r.x1 >= cx) hit = r;
      }
      if (!hit) continue;
      x0s.push(hit.x0);
      x1s.push(hit.x1);
    }
    x0s.sort(function (p, q) { return p - q; });
    x1s.sort(function (p, q) { return p - q; });
    var tx0 = x0s.length ? x0s[(x0s.length / 2) | 0] : box.x;
    var tx1 = x1s.length ? x1s[(x1s.length / 2) | 0] : box.x + box.w - 1;
    var armL = null;
    var armR = null;
    var nArm = 0;
    var left, right, lw, rw, L, R;
    for (i = (rows.length * 0.45) | 0; i < (rows.length * 0.96); i++) {
      if (!rows[i] || rows[i].runs.length < 3) continue;
      left = rows[i].runs[0];
      right = rows[i].runs[rows[i].runs.length - 1];
      lw = left.x1 - left.x0 + 1;
      rw = right.x1 - right.x0 + 1;
      if (lw < 8 || rw < 8) continue;
      if (left.x1 >= cx - 4 || right.x0 <= cx + 4) continue;
      nArm++;
      if (!L) L = { x0: left.x0, x1: left.x1, y0: rows[i].y, y1: rows[i].y };
      else {
        if (left.x0 < L.x0) L.x0 = left.x0;
        if (left.x1 > L.x1) L.x1 = left.x1;
        if (rows[i].y > L.y1) L.y1 = rows[i].y;
      }
      if (!R) R = { x0: right.x0, x1: right.x1, y0: rows[i].y, y1: rows[i].y };
      else {
        if (right.x0 < R.x0) R.x0 = right.x0;
        if (right.x1 > R.x1) R.x1 = right.x1;
        if (rows[i].y > R.y1) R.y1 = rows[i].y;
      }
    }
    if (nArm >= 3) { armL = L; armR = R; }
    var early = band(0.06, 0.16);
    var narrow = 1e9;
    var waistFrac = 0.28;
    for (i = (rows.length * 0.15) | 0; i < (rows.length * 0.5); i++) {
      if (rows[i] && rows[i].w < narrow) {
        narrow = rows[i].w;
        waistFrac = (rows[i].y - box.y) / box.h;
      }
    }
    var rec = {
      box: box,
      mode: sleevesOut ? 'out' : (sleevesDown || armL ? 'down' : 'block'),
      torsoW: Math.max(8, torsoW),
      hood: early < torsoW * 0.92 && early < maxW * 0.72,
      waistFrac: waistFrac,
      waistW: narrow < 1e8 ? narrow : box.w * 0.4,
      topW: rows.length > 2 ? rows[1].w : box.w * 0.5,
      sleeveAt: sleeveAt,
      sleeveTop: sleeveTop,
      sleeveBot: sleeveBot,
      maxW: Math.max(8, maxW),
      torsoX0: tx0,
      torsoX1: tx1,
      armL: armL,
      armR: armR
    };
    if (key) layoutCache[key] = rec;
    return rec;
  }

  function blitPlate(ctx, im, box, rect, tint, mode) {
    if (!photoOk(im) || !box || !rect || rect.w < 2 || rect.h < 2) return;
    var sc = tintScratch.getContext('2d');
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.clearRect(0, 0, DW, DH);
    sc.imageSmoothingEnabled = true;
    var dw = rect.w, dh = rect.h, x = rect.x, y = rect.y;
    if (mode !== 'stretch') {
      var s = Math.min(rect.w / box.w, rect.h / box.h);
      dw = box.w * s;
      dh = box.h * s;
      x = rect.x + (rect.w - dw) / 2;
      if (mode === 'bottom') y = rect.y + rect.h - dh;
      else if (mode === 'mid') y = rect.y + (rect.h - dh) / 2;
    }
    sc.drawImage(im, box.x, box.y, box.w, box.h, x, y, dw, dh);
    if (tint && tint.hex && tint.a) dyeDrawn(tint.hex, tint.a);
    else clearFringe();
    ctx.drawImage(tintScratch, 0, 0);
  }

  /* Draw a plate, then drop the pixels that cross the neck so the back of a
     chain passes behind it instead of sitting on the throat. */
  function blitTucked(ctx, im, box, rect, tint, anc, tuckY) {
    if (!photoOk(im) || !box || !rect || rect.w < 2 || rect.h < 2 || !anc) return;
    var sc = tintScratch.getContext('2d');
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.clearRect(0, 0, DW, DH);
    sc.imageSmoothingEnabled = true;
    var s = Math.min(rect.w / box.w, rect.h / box.h);
    var dw = box.w * s;
    var dh = box.h * s;
    var x = rect.x + (rect.w - dw) / 2;
    var y = rect.y;
    sc.drawImage(im, box.x, box.y, box.w, box.h, x, y, dw, dh);
    if (tint && tint.hex && tint.a) dyeDrawn(tint.hex, tint.a);
    else clearFringe();
    var src = sc.getImageData(0, 0, DW, DH);
    var dst = ctx.getImageData(0, 0, DW, DH);
    var sd = src.data;
    var dd = dst.data;
    var neckR = anc.neckHalf || (anc.head.w * 0.34);
    var cut = tuckY == null ? anc.neck + 4 : tuckY;
    var y0 = Math.max(0, Math.floor(Math.min(y, rect.y)));
    var x0 = Math.max(0, Math.floor(Math.min(x, rect.x)));
    var y1 = Math.min(DH, Math.ceil(Math.max(y + dh, rect.y + rect.h)));
    var x1 = Math.min(DW, Math.ceil(Math.max(x + dw, rect.x + rect.w)));
    var yy, xx, i;
    for (yy = y0; yy < y1; yy++) {
      for (xx = x0; xx < x1; xx++) {
        i = (yy * DW + xx) * 4;
        if (sd[i + 3] < 40) continue;
        if (yy <= cut && Math.abs(xx - anc.cx) <= neckR && dd[i + 3] > 40) continue;
        dd[i] = sd[i];
        dd[i + 1] = sd[i + 1];
        dd[i + 2] = sd[i + 2];
        dd[i + 3] = 255;
      }
    }
    ctx.putImageData(dst, 0, 0);
  }

  function chainRect(anc) {
    var neckW = (anc.neckHalf || anc.head.w * 0.34) * 2;
    var chw = neckW * 1.12;
    if (chw < anc.torsoHalf * 0.9) chw = anc.torsoHalf * 0.9;
    if (chw > anc.torsoHalf * 1.35) chw = anc.torsoHalf * 1.35;
    var chh = Math.max(18, (anc.waistY - anc.neck) * 0.52);
    return { x: anc.cx - chw / 2, y: anc.neck - 1, w: chw, h: chh };
  }

  function hangChain(ctx, im, box, anc, tint, item) {
    var rect = chainRect(anc);
    blitTucked(ctx, im, box, rect, tint, anc, anc.neck + Math.max(4, (anc.head.h || 12) * 0.16));
    if (item && item.iced) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(anc.cx - 2, rect.y + rect.h * 0.62, 2, 2);
      ctx.fillRect(anc.cx + 3, rect.y + rect.h * 0.78, 2, 2);
    }
  }

  function hangNeck(ctx, im, box, anc, tint, spec) {
    var neckW = (anc.neckHalf || anc.head.w * 0.34) * 2;
    var file = spec && spec.file;
    var wrap = file === 'choker' || file === 'pearls' || file === 'lei' || file === 'scarf';
    if (!wrap) {
      var nw = anc.torsoHalf * 1.2;
      var nh = Math.max(10, (anc.waistY - anc.neck) * 0.36);
      blitPlate(ctx, im, box, { x: anc.cx - nw / 2, y: anc.neck + 2, w: nw, h: nh }, tint, 'top');
      return;
    }
    var bandW = neckW * 1.18;
    var bandH = Math.max(8, neckW * (file === 'scarf' ? 0.95 : 0.62));
    var ny = anc.neck - bandH * 0.28;
    blitTucked(ctx, im, box, { x: anc.cx - bandW / 2, y: ny, w: bandW, h: bandH }, tint, anc, anc.neck + bandH * 0.22);
  }

  function blitFaceHole(ctx, im, box, rect, tint, anc) {
    if (!photoOk(im) || !box || !rect || rect.w < 2 || rect.h < 2) return;
    var sc = tintScratch.getContext('2d');
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.clearRect(0, 0, DW, DH);
    sc.imageSmoothingEnabled = true;
    var s = Math.min(rect.w / box.w, rect.h / box.h);
    var dw = box.w * s, dh = box.h * s;
    var x = rect.x + (rect.w - dw) / 2;
    var y = rect.y + rect.h - dh;
    sc.drawImage(im, box.x, box.y, box.w, box.h, x, y, dw, dh);
    if (tint && tint.hex && tint.a) dyeDrawn(tint.hex, tint.a);
    else clearFringe();
    var hd = anc.head;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, DW, DH);
    ctx.ellipse(anc.cx, hd.y + hd.h * 0.56, Math.max(3, hd.w * 0.4), Math.max(3, hd.h * 0.4), 0, 0, Math.PI * 2);
    ctx.clip('evenodd');
    ctx.drawImage(tintScratch, 0, 0);
    ctx.restore();
  }

  function hemY(anc, how) {
    if (how === 'crop') return anc.waistY - 6;
    if (how === 'tank') return anc.waistY + (anc.split - anc.waistY) * 0.35;
    if (how === 'short') return anc.waistY + (anc.split - anc.waistY) * 0.55;
    if (how === 'open') return anc.waistY + (anc.split - anc.waistY) * 0.95;
    if (how === 'long') return anc.split + (anc.ankle - anc.split) * 0.42;
    return anc.waistY + 8;
  }

  function hangKind(tpl, spec) {
    var fit = spec.fit || '';
    if (!fit) {
      if (tpl === 'tee' || tpl === 'stripetee' || tpl === 'hoodie') fit = 'short';
      else if (tpl === 'tank') fit = 'tank';
      else if (tpl === 'jeans' || tpl === 'cargo') fit = 'legs';
      else if (tpl === 'shorts') fit = 'shorts';
      else if (tpl === 'cap') fit = 'cap';
      else if (tpl === 'shades') fit = 'eyes';
      else if (tpl === 'sneakers') fit = 'feet';
      else if (tpl === 'boots') fit = 'boots';
    }
    if (tpl === 'cap') return 'cap';
    if (fit === 'beanie') return 'beanie';
    if (fit === 'hat') return 'hat';
    if (fit === 'feet') {
      if (tpl === 'workboots') return 'work';
      if (tpl === 'boots') return 'boots';
      if (tpl === 'ankleboots') return 'ankle';
      if (tpl === 'hightops') return 'hightops';
      return 'feet';
    }
    if (fit === 'eyes' || tpl === 'shades') return 'eyes';
    if (fit === 'chain') return 'chain';
    return fit;
  }

  /* Stretch the plate, then keep cloth only on pixels that are already body.
     A shirt rectangle must not paint a halo beside the waist or the arms. */
  function blitOnBody(ctx, im, box, rect, tint, opts) {
    if (!photoOk(im) || !box || !rect || rect.w < 2 || rect.h < 2) return;
    var sc = tintScratch.getContext('2d');
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.clearRect(0, 0, DW, DH);
    sc.imageSmoothingEnabled = true;
    sc.drawImage(im, box.x, box.y, box.w, box.h, rect.x, rect.y, rect.w, rect.h);
    if (tint && tint.hex && tint.a) dyeDrawn(tint.hex, tint.a);
    else clearFringe();
    var src = sc.getImageData(0, 0, DW, DH);
    var dst = ctx.getImageData(0, 0, DW, DH);
    var sd = src.data;
    var dd = dst.data;
    var x0 = Math.max(0, rect.x | 0);
    var y0 = Math.max(0, rect.y | 0);
    var x1 = Math.min(DW, Math.ceil(rect.x + rect.w));
    var y1 = Math.min(DH, Math.ceil(rect.y + rect.h));
    var y, x, i, a, runs, ri, run, arm;
    var skipArms = opts && opts.skipArms;
    var cx = opts ? opts.cx : 0;
    for (y = y0; y < y1; y++) {
      runs = skipArms ? rowRuns(dd, y) : null;
      for (x = x0; x < x1; x++) {
        i = (y * DW + x) * 4;
        a = sd[i + 3];
        if (a < 40 || dd[i + 3] < 40) continue;
        if (skipArms) {
          arm = false;
          var beside = false;
          for (ri = 0; ri < runs.length; ri++) {
            if (runs[ri].x0 <= cx && runs[ri].x1 >= cx) { beside = true; break; }
          }
          if (beside) {
            for (ri = 0; ri < runs.length; ri++) {
              run = runs[ri];
              if (x < run.x0 || x > run.x1) continue;
              if ((run.x0 > cx || run.x1 < cx) && run.x1 - run.x0 <= 22) arm = true;
              break;
            }
          }
          if (arm) continue;
        }
        dd[i] = sd[i];
        dd[i + 1] = sd[i + 1];
        dd[i + 2] = sd[i + 2];
        dd[i + 3] = 255;
      }
    }
    ctx.putImageData(dst, 0, 0);
  }

  function hangArm(ctx, im, src, anc, tint, side, yStop) {
    var y0 = anc.shoulder - 1;
    var y1 = yStop || (anc.armHi - 6);
    var wrist = side < 0 ? anc.wristL : anc.wristR;
    var x0, x1;
    if (side < 0) {
      x0 = Math.min(anc.cx - anc.shoulderHalf, wrist.x) - 2;
      x1 = anc.cx - anc.torsoHalf * 0.75;
    } else {
      x0 = anc.cx + anc.torsoHalf * 0.75;
      x1 = Math.max(anc.cx + anc.shoulderHalf, wrist.x + wrist.w) + 2;
    }
    if (x1 < x0 + 6) {
      if (side < 0) x0 = x1 - 8;
      else x1 = x0 + 8;
    }
    blitOnBody(ctx, im, {
      x: src.x0, y: src.y0,
      w: Math.max(4, src.x1 - src.x0),
      h: Math.max(4, src.y1 - src.y0)
    }, { x: x0, y: y0, w: x1 - x0, h: Math.max(8, y1 - y0) }, tint);
  }

  /* Pin the plate's shoulder seam (its widest upper row) to the body shoulder.
     The collar stays on the neck. Hanging sleeves, when the photo has them,
     follow the arms to the wrist. */
  function hangTop(ctx, im, anc, how, tint) {
    var lay = garmentLayout(im);
    if (!lay) return false;
    var box = lay.box;
    var span = Math.max(anc.spanW || 0, anc.shoulderHalf * 2);
    if (span < 12) span = anc.torsoHalf * 2.4;
    var chest = Math.max(anc.torsoHalf * 2 * 1.08, anc.waistHalf * 2);
    var scale = span / lay.maxW;
    var bare = how === 'tank' || how === 'crop' || lay.mode === 'block';
    var armSpan = Math.max(8, anc.armHi - anc.shoulder);
    /* Short sleeves end on the upper arm. Long sleeves stop at the wrist, above the hand. */
    var shortEnd = anc.shoulder + Math.max(7, armSpan * 0.3);
    var wrist = anc.armHi - Math.max(6, armSpan * 0.18);
    if (!bare && lay.sleeveBot > lay.sleeveTop + 0.02) {
      if (lay.hood) {
        var hoodH = Math.max(8, box.h * Math.min(0.34, Math.max(0.16, lay.sleeveTop)));
        var hd = anc.head;
        var hw = hd.w * 1.85;
        var hy0 = Math.max(1, hd.y - hd.h * 0.42);
        blitFaceHole(ctx, im, { x: box.x, y: box.y, w: box.w, h: hoodH }, {
          x: anc.cx - hw / 2, y: hy0, w: hw, h: Math.max(10, anc.shoulder - hy0)
        }, tint, anc);
      }
      var drop = how === 'short'
        ? Math.max(6, shortEnd - anc.shoulder)
        : (lay.mode === 'down'
          ? Math.max(6, (anc.armLo - anc.shoulder) * 0.32)
          : Math.max(8, wrist - anc.shoulder));
      if (how === 'open' && lay.mode !== 'down') drop = Math.max(8, (wrist - anc.shoulder) * 0.85);
      var yB0 = anc.shoulder - 3;
      var yB1 = anc.shoulder + drop;
      blitOnBody(ctx, im, {
        x: box.x,
        y: box.y + box.h * lay.sleeveTop,
        w: box.w,
        h: Math.max(6, box.h * (lay.sleeveBot - lay.sleeveTop))
      }, { x: anc.cx - span / 2, y: yB0, w: span, h: Math.max(8, yB1 - yB0) }, tint);
      var tubeY = box.y + box.h * Math.max(lay.sleeveAt, lay.sleeveTop);
      var yT0 = anc.shoulder + drop * 0.5;
      var yT1 = hemY(anc, how);
      if (yT1 < yT0 + 8) yT1 = yT0 + 8;
      blitOnBody(ctx, im, {
        x: lay.torsoX0,
        y: tubeY,
        w: Math.max(8, lay.torsoX1 - lay.torsoX0),
        h: Math.max(8, box.y + box.h - tubeY)
      }, { x: anc.cx - chest / 2, y: yT0, w: chest, h: yT1 - yT0 }, tint);
      if (!lay.hood && lay.sleeveTop > 0.03) {
        var colW = Math.max(chest * 0.55, (lay.topW || box.w * 0.4) * scale);
        if (colW > chest * 0.92) colW = chest * 0.92;
        var yCol0 = Math.max(anc.head.y + anc.head.h * 0.7, anc.neck - 3);
        var yCol1 = anc.shoulder + 4;
        blitOnBody(ctx, im, {
          x: box.x, y: box.y, w: box.w, h: Math.max(6, box.h * lay.sleeveTop)
        }, { x: anc.cx - colW / 2, y: yCol0, w: colW, h: Math.max(6, yCol1 - yCol0) }, tint);
      }
      /* A short shirt keeps short sleeves even when the photo is a long-sleeve cut. */
      if ((how === 'long' || how === 'open') && lay.armL && lay.armR && lay.mode === 'down') {
        hangArm(ctx, im, lay.armL, anc, tint, -1, wrist);
        hangArm(ctx, im, lay.armR, anc, tint, 1, wrist);
      }
      return true;
    }
    var y0 = anc.shoulder - (how === 'tank' ? 0 : 2);
    var y1 = hemY(anc, how);
    var dw = how === 'tank' ? anc.torsoHalf * 1.7 : chest;
    blitOnBody(ctx, im, box, { x: anc.cx - dw / 2, y: y0, w: dw, h: Math.max(8, y1 - y0) }, tint);
    return true;
  }

  function shoeRise(anc, kind) {
    var footH = Math.max(6, anc.sole - anc.ankle);
    if (kind === 'work') return Math.max(14, footH * 1.05);
    if (kind === 'boots') return Math.max(12, footH * 0.85);
    if (kind === 'ankle') return Math.max(7, footH * 0.45);
    if (kind === 'hightops') return Math.max(6, footH * 0.36);
    return Math.max(2, footH * 0.14);
  }

  /* Soles stay on the ground. Only a tall shaft climbs the shin. */
  function shoeBox(anc, kind) {
    var fl = anc.footL, fr = anc.footR;
    var tall = kind === 'boots' || kind === 'work';
    var x0 = Math.min(fl.x, fr.x) - (tall ? 4 : 2);
    var x1 = Math.max(fl.x + fl.w, fr.x + fr.w) + (tall ? 4 : 2);
    if (anc.soleSpan) {
      x0 = Math.min(x0, anc.soleSpan.x0 - 2);
      x1 = Math.max(x1, anc.soleSpan.x1 + 2);
    }
    var y0 = anc.ankle - shoeRise(anc, kind);
    var y1 = anc.sole + 1;
    return { x: x0, y: y0, w: Math.max(12, x1 - x0), h: Math.max(8, y1 - y0) };
  }

  /* Draw the photograph itself on the measured body. Returns false for props
     that still use the stamp path. */
  function hangGarment(ctx, im, spec, item, tint) {
    var anc = silhouette(layerSex === 'female' ? 'female' : 'male');
    var lay = garmentLayout(im);
    if (!anc || !anc.head || !lay) return false;
    var kind = hangKind(item.template, spec);
    var box = lay.box;
    var hd = anc.head;
    var cx = anc.cx;
    if (kind === 'short' || kind === 'long' || kind === 'open' || kind === 'crop' || kind === 'tank') {
      return hangTop(ctx, im, anc, kind, tint);
    }
    if (kind === 'legs') {
      var y0 = anc.waistY + (anc.split - anc.waistY) * 0.08;
      var y1 = anc.ankle - Math.max(10, ((anc.sole - anc.ankle) * 0.35) | 0);
      var width = anc.hipHalf * 2 * 1.02;
      blitOnBody(ctx, im, box, { x: cx - width / 2, y: y0, w: width, h: Math.max(12, y1 - y0) }, tint, { skipArms: true, cx: cx });
      return true;
    }
    if (kind === 'shorts') {
      var sy0 = anc.waistY + 2;
      var sy1 = anc.split + (anc.ankle - anc.split) * 0.22;
      var sw = anc.hipHalf * 2 * 1.02;
      blitOnBody(ctx, im, box, { x: cx - sw / 2, y: sy0, w: sw, h: Math.max(12, sy1 - sy0) }, tint, { skipArms: true, cx: cx });
      return true;
    }
    if (kind === 'skirt' || kind === 'mini' || kind === 'pencil' || kind === 'maxi') {
      var frac = kind === 'mini' ? 0.42 : kind === 'pencil' ? 0.55 : kind === 'maxi' ? 1 : 0.7;
      var cut = { x: box.x, y: box.y, w: box.w, h: Math.max(8, box.h * frac) };
      var ky0 = anc.waistY - 2;
      var ky1 = kind === 'mini' ? anc.split + 6 : kind === 'maxi' ? anc.ankle - 2 : anc.split + (anc.ankle - anc.split) * 0.48;
      var ks = (anc.waistHalf * 2 * 1.15) / Math.max(8, lay.topW);
      var kdw = box.w * ks;
      var kdh = Math.min(Math.max(cut.h * ks, 12), Math.max(12, ky1 - ky0));
      blitPlate(ctx, im, cut, { x: cx - kdw / 2, y: ky0, w: kdw, h: kdh }, tint, 'stretch');
      return true;
    }
    if (kind === 'dress' || kind === 'gown') {
      var ds = (anc.waistHalf * 2 * 1.2) / Math.max(8, lay.waistW);
      var ddw = box.w * ds;
      var ddh = box.h * ds;
      var top = anc.waistY - ddh * lay.waistFrac;
      if (top < anc.neck - 2) top = anc.neck - 2;
      var bot = Math.min(anc.ankle + 1, top + ddh);
      blitPlate(ctx, im, box, { x: cx - ddw / 2, y: top, w: ddw, h: Math.max(12, bot - top) }, tint, 'stretch');
      return true;
    }
    if (kind === 'coverall') {
      var cw = Math.max(anc.shoulderHalf, anc.hipHalf) * 2 * 1.02;
      blitPlate(ctx, im, box, { x: cx - cw / 2, y: anc.shoulder - 2, w: cw, h: Math.max(20, anc.ankle - anc.shoulder) }, tint, 'stretch');
      return true;
    }
    if (kind === 'socks') {
      var skw = anc.hipHalf * 1.5;
      blitPlate(ctx, im, box, { x: cx - skw / 2, y: anc.split, w: skw, h: Math.max(10, anc.ankle - anc.split) }, tint, 'stretch');
      return true;
    }
    if (kind === 'feet' || kind === 'boots' || kind === 'work' || kind === 'ankle' || kind === 'hightops') {
      blitOnBody(ctx, im, box, shoeBox(anc, kind), tint);
      return true;
    }
    if (kind === 'cap') {
      var capW = hd.w * 2.25;
      var capTop = Math.max(1, hd.y - hd.h * 0.36);
      var capBrow = hd.y + hd.h * 0.42;
      blitPlate(ctx, im, box, { x: cx - capW / 2, y: capTop, w: capW, h: Math.max(12, capBrow - capTop) }, tint, 'stretch');
      return true;
    }
    if (kind === 'beanie') {
      var beW = hd.w * 1.55;
      var beTop = Math.max(1, hd.y - hd.h * 0.48);
      var beBrow = hd.y + hd.h * 0.58;
      blitPlate(ctx, im, box, { x: cx - beW / 2, y: beTop, w: beW, h: Math.max(12, beBrow - beTop) }, tint, 'stretch');
      return true;
    }
    if (kind === 'hat') {
      var hatSrc = { x: box.x, y: box.y, w: box.w, h: Math.max(8, box.h * 0.58) };
      var hatW = hd.w * 1.85;
      var eyeLine = hd.y + hd.h * 0.36;
      var hatBrow = eyeLine - Math.max(5, hd.h * 0.18);
      var hatTop = Math.max(1, hatBrow - Math.max(12, hd.h * 0.62));
      blitPlate(ctx, im, hatSrc, { x: cx - hatW / 2, y: hatTop, w: hatW, h: Math.max(10, hatBrow - hatTop) }, tint, 'stretch');
      return true;
    }
    if (kind === 'eyes') {
      var ew = hd.w * 1.15;
      var eh = Math.max(7, hd.h * 0.26);
      blitPlate(ctx, im, box, { x: cx - ew / 2, y: hd.y + hd.h * 0.4, w: ew, h: eh }, tint, 'mid');
      return true;
    }
    if (kind === 'chain') {
      hangChain(ctx, im, box, anc, tint, item);
      return true;
    }
    if (kind === 'stamp') {
      if (spec.at === 'ears') {
        var earW = hd.w * 1.35;
        var earH = Math.max(6, hd.h * 0.28);
        blitPlate(ctx, im, box, { x: cx - earW / 2, y: hd.y + hd.h * 0.58, w: earW, h: earH }, tint, 'mid');
        return true;
      }
      if (spec.at === 'belt') {
        var bw = anc.hipHalf * 2 * 0.95;
        blitPlate(ctx, im, box, { x: cx - bw / 2, y: anc.waistY - 7, w: bw, h: 16 }, tint, 'mid');
        return true;
      }
      if (spec.at === 'neck') {
        hangNeck(ctx, im, box, anc, tint, spec);
        return true;
      }
      if (spec.at === 'wrist' && spec.file === 'watch') {
        var wr = anc.wristL;
        blitPlate(ctx, im, box, { x: wr.cx - 7, y: wr.y - 12, w: 14, h: 20 }, tint, 'mid');
        return true;
      }
      return false;
    }
    return false;
  }

  function placeGarment(ctx, canvas, item) {
    var tpl = item.template;
    var spec = PLATE[tpl];
    var im = spec && plateImage(spec);
    var tint = spec ? chainTint(item, spec) : null;
    var lay = layoutOf(layerSex === 'female' ? 'female' : 'male');
    var photo = spec && photoOk(im);
    if (photo && hangGarment(ctx, im, spec, item, tint)) {
      if (tpl === 'stripetee') {
        var stripeAnc = silhouette(layerSex === 'female' ? 'female' : 'male');
        if (stripeAnc) paintStripes(canvas, stripeAnc.shoulder, stripeAnc.waistY + (stripeAnc.split - stripeAnc.waistY) * 0.45, item.b || '#ffffff');
      }
      if (tpl === 'cargo') paintCargoPockets(canvas, item.a);
      return;
    }
    if (photo && spec.fit) {
      wearPlate(ctx, canvas, item, spec, im, tint);
      return;
    }
    var anc = lay.sil;
    var sh = anc ? anc.shoulder : 48;
    var waist = anc ? anc.waistY + 6 : 114;
    var hip = anc ? anc.waistY - 2 : 106;
    var split = anc ? anc.split : 136;
    var ankle = anc ? anc.ankle - 2 : 196;
    var torsoUv = { u0: 0.28, u1: 0.72, v0: 0.02, v1: 0.98 };
    if ((tpl === 'tee' || tpl === 'stripetee') && photo) {
      drapeOnBody(canvas, im, sh, waist, tint, 'torso', torsoUv);
      drapeSleeves(canvas, im, tint, 'short');
      if (tpl === 'stripetee') paintStripes(canvas, sh, waist, item.b || '#ffffff');
      return;
    }
    if (tpl === 'tank' && photo) {
      drapeOnBody(canvas, im, sh + 4, waist, tint, 'tank', torsoUv);
      return;
    }
    if (tpl === 'hoodie' && photo) {
      drapeOnBody(canvas, im, sh, anc ? anc.waistY + 10 : 128, tint, 'torso', { u0: 0.32, u1: 0.68, v0: 0.5, v1: 0.96 });
      drapeSleeves(canvas, im, tint, 'long');
      paintHood(canvas, im, tint);
      if (anc) {
        ctx.save();
        ctx.strokeStyle = P.shade((tint && tint.hex) || item.a || '#8a9098', -0.35);
        ctx.lineWidth = 1.2;
        ctx.strokeRect(anc.cx - anc.torsoHalf * 0.4, anc.shoulder + (anc.waistY - anc.shoulder) * 0.5, anc.torsoHalf * 0.8, 8);
        ctx.restore();
      }
      return;
    }
    if ((tpl === 'jeans' || tpl === 'cargo') && photo) {
      drapeOnBody(canvas, im, hip, split, tint, 'hips', { u0: 0, u1: 1, v0: 0, v1: 0.2 });
      drapeOnBody(canvas, im, split, ankle, tint, 'legs', { u0: 0, u1: 1, v0: 0.16, v1: 1 });
      if (tpl === 'cargo') paintCargoPockets(canvas, item.a);
      return;
    }
    if (tpl === 'shorts' && photo) {
      drapeOnBody(canvas, im, hip, split, tint, 'hips', { u0: 0, u1: 1, v0: 0, v1: 0.42 });
      drapeOnBody(canvas, im, split, Math.min(ankle, split + (anc ? anc.torsoHalf : 18)), tint, 'legs', { u0: 0, u1: 1, v0: 0.4, v1: 1 });
      return;
    }
    if (tpl === 'cap' && photo) {
      paintPlate(ctx, im, lay.cap, 'bottom', tint && tint.hex, tint && tint.a, { x: 0.04, y: 0, w: 0.92, h: 0.4 }, 'contain');
      return;
    }
    if (tpl === 'shades' && photo) {
      paintPlate(ctx, im, lay.shades, 'mid', tint && tint.hex, tint && tint.a, null, 'contain');
      return;
    }
    if (spec && spec.fit === 'chain' && photo) {
      var chainLay = garmentLayout(im);
      if (anc && chainLay) hangChain(ctx, im, chainLay.box, anc, tint, item);
      else paintPlate(ctx, im, lay.chain, 'top', tint && tint.hex, tint && tint.a, null, 'contain');
      return;
    }
    paintNamed(ctx, canvas, item);
  }

  function chainTint(item, spec) {
    if (spec.metal) {
      if (item.metal === 'gold') return { hex: '#d4a017', a: 0.55 };
      if (item.metal === 'platinum') return { hex: '#e6edf4', a: 0.42 };
      return null;
    }
    if (!item.a || !spec.dye) return null;
    return { hex: item.a, a: spec.dye };
  }

  function punchFace(ctx, src, face) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(face.cx, face.cy, Math.max(2, face.rx), Math.max(2, face.ry), 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(src, 0, 0);
    ctx.restore();
  }

  function cacheKey(look, eq) {
    var parts = [look.sex || 'male', look.skin, look.hairStyle, look.hairColor, look.eyeStyle, look.eyeColor, look.mouth, look.topless ? '1' : '0', look.bra || '', look.pose || '', look.dead ? 'dead' : ''];
    Cat.SLOTS.forEach(function (s) { parts.push(eq[s.id] || ''); });
    return parts.join('|');
  }

  /* Drop the readied weapon's hand prop. Clothing in the hand stays. Combat opts out. */
  function streetGear(eq, weaponKey) {
    eq = eq || {};
    var table = G.World && G.World.WEAPONS;
    var w = table && weaponKey && table[weaponKey];
    if (!w || !w.hand || eq.hand !== w.hand) return eq;
    var copy = {};
    var k;
    for (k in eq) {
      if (Object.prototype.hasOwnProperty.call(eq, k)) copy[k] = eq[k];
    }
    delete copy.hand;
    return copy;
  }

  /* look: base appearance; eq: { slotId: itemId }. Always the drawn figure. */
  function compose(look, eq) {
    eq = eq || {};
    look = look || {};
    var key = cacheKey(look, eq);
    if (avatarCache[key]) return avatarCache[key];
    var out = composeDrawn(look, eq);
    if (avatarCacheSize > 200) { avatarCache = {}; avatarCacheSize = 0; }
    avatarCache[key] = out;
    avatarCacheSize++;
    return out;
  }

  function composeDrawn(look, eq) {
    var out = P.makeCanvas(W, H);
    var ctx = out.getContext('2d');
    var brow = P.shade(look.hairColor || '#5a3a24', -0.3);
    var sex = look.sex === 'female' ? 'female' : 'male';
    layerSex = sex;
    var hb = Parts.hairBack[look.hairStyle];
    var hf = Parts.hairFront[look.hairStyle];
    var deadFace = !!look.dead;
    var eyes = deadFace ? Parts.eyes.dead : ((Parts.eyes && Parts.eyes[look.eyeStyle]) || Parts.eyes.round);
    var mouth = deadFace ? Parts.mouths.dead : ((Parts.mouths && Parts.mouths[look.mouth]) || Parts.mouths.smile);
    var mouthItem = eq.mouth ? Cat.ITEMS[eq.mouth] : null;
    var mouthLayer = itemLayer(eq.mouth);
    var held = !!(mouthLayer && mouthItem && Parts.holdsLips[mouthItem.template]);

    drawLayer(ctx, itemLayer(eq.back));
    drawLayer(ctx, itemLayer(eq.pack));
    drawLayer(ctx, itemLayer(eq.tail));
    if (hb) drawLayer(ctx, function (p, d) { hb(p, d, look.hairColor); });
    var bare = !!look.topless && !look.bra;
    drawLayer(ctx, function (p, d) { Parts.body(p, d, look.skin, sex, look.pose || '', bare); });
    drawLayer(ctx, function (p, d) { Parts.underwear(p, d, sex, bare); }, true);
    if (look.bra && Parts.smallBra) drawLayer(ctx, function (p, d) { Parts.smallBra(p, d, look.bra); }, true);
    drawLayer(ctx, function (p, d) {
      eyes(p, d, look.eyeColor || '#4a3426', brow);
      if (deadFace || !held) mouth(p, d);
    });
    drawLayer(ctx, itemLayer(eq.shoes), true);
    drawLayer(ctx, itemLayer(eq.spur), true);
    drawLayer(ctx, itemLayer(eq.bottom), true);
    drawLayer(ctx, itemLayer(eq.knee), true);
    drawLayer(ctx, itemLayer(eq.garter), true);
    drawLayer(ctx, itemLayer(eq.socks), true);
    drawLayer(ctx, itemLayer(eq.anklet), true);
    drawLayer(ctx, itemLayer(eq.belt), true);
    drawLayer(ctx, itemLayer(eq.top), true);
    drawLayer(ctx, itemLayer(eq.braces), true);
    drawLayer(ctx, itemLayer(eq.outer), true);
    drawLayer(ctx, itemLayer(eq.pin), true);
    drawLayer(ctx, itemLayer(eq.holster), true);
    drawLayer(ctx, itemLayer(eq.sash), true);
    drawLayer(ctx, itemLayer(eq.shoulder), true);
    drawLayer(ctx, itemLayer(eq.armlet), true);
    drawLayer(ctx, itemLayer(eq.armband), true);
    drawLayer(ctx, itemLayer(eq.gloves), true);
    drawLayer(ctx, itemLayer(eq.wrist), true);
    drawLayer(ctx, itemLayer(eq.watch), true);
    drawLayer(ctx, itemLayer(eq.ring), true);
    drawLayer(ctx, itemLayer(eq.neck), true);
    drawLayer(ctx, itemLayer(eq.tie), true);
    drawLayer(ctx, itemLayer(eq.chain), true);
    if (hf) drawLayer(ctx, function (p, d) { hf(p, d, look.hairColor); });
    drawLayer(ctx, itemLayer(eq.cheeks), true);
    drawLayer(ctx, itemLayer(eq.scar), true);
    drawLayer(ctx, itemLayer(eq.brow), true);
    drawLayer(ctx, itemLayer(eq.ears), true);
    drawLayer(ctx, itemLayer(eq.glasses), true);
    drawLayer(ctx, itemLayer(eq.patch), true);
    drawLayer(ctx, itemLayer(eq.nose), true);
    drawLayer(ctx, itemLayer(eq.lip), true);
    if (!deadFace) drawLayer(ctx, mouthLayer, true);
    drawLayer(ctx, itemLayer(eq.cover), true);
    drawLayer(ctx, itemLayer(eq.clip), true);
    drawLayer(ctx, itemLayer(eq.hat), true);
    drawLayer(ctx, itemLayer(eq.crest), true);
    drawLayer(ctx, itemLayer(eq.phones), true);
    drawLayer(ctx, itemLayer(eq.halo), true);
    drawLayer(ctx, itemLayer(eq.visor), true);
    if (deadFace) {
      drawLayer(ctx, function (p, d) {
        Parts.eyes.dead(p, d);
        Parts.mouths.dead(p, d);
      });
    }
    drawLayer(ctx, itemLayer(eq.hand), true);
    return out;
  }

  function hairRect(style, lay) {
    var head = lay.head;
    var sil = lay.sil;
    var long = style === 'long' || style === 'twintails' || style === 'wavy' || style === 'braid' || style === 'ponytail';
    if (long) {
      var drop = sil ? Math.max(head.h * 2.6, (sil.waistY - head.y) * 1.05) : lay.box.h * 0.48;
      return {
        x: head.x - head.w * 0.62,
        y: Math.max(1, head.y - head.h * 0.28),
        w: head.w * 2.24,
        h: drop
      };
    }
    return {
      x: head.x - head.w * 0.2,
      y: head.y - head.h * 0.32,
      w: head.w * 1.4,
      h: head.h * 1.15
    };
  }

  /* The street photograph is the body. Hair and the wardrobe plates are the
     only things drawn on top of it. The photograph already has the face. */
  function composePhoto(look, eq, sex, bodyIm) {
    var out = P.makeCanvas(DW, DH);
    var ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    var szW = bodyIm.naturalWidth || bodyIm.width;
    var szH = bodyIm.naturalHeight || bodyIm.height;
    var fit = Math.min(DW / szW, DH / szH);
    var dw = Math.max(1, Math.round(szW * fit));
    var dh = Math.max(1, Math.round(szH * fit));
    ctx.drawImage(bodyIm, Math.round((DW - dw) / 2), DH - dh, dw, dh);
    var sole = cutFringe(out);
    out._sole = (sole + 1) / DH;
    layerSex = sex;
    dressSil = measureSilhouette(out);
    try {
      var lay = layoutOf(sex);
      var faceSrc = P.makeCanvas(DW, DH);
      faceSrc.getContext('2d').drawImage(out, 0, 0);
      var hair = dollImgs['hair-' + (look.hairStyle || 'short')];
      if (photoOk(hair)) {
        paintPlate(ctx, hair, hairRect(look.hairStyle, lay), 'top', look.hairColor, 0.58, null, 'cover');
        punchFace(ctx, faceSrc, lay.face);
      }
      var shoeItems = [];
      Cat.SLOTS.forEach(function (s) {
        var id = eq[s.id];
        if (!id) return;
        var item = Cat.ITEMS[id];
        if (!item) return;
        if (layerSex && item.wear && Cat.fitsBody && !Cat.fitsBody(item.wear, layerSex)) return;
        if (item.slot === 'bottom' && coversLegs(eq)) return;
        if (item.slot === 'top' && eq.outer) {
          var over = Cat.ITEMS[eq.outer];
          var dressUnderShort = coversLegs(eq) && over && over.template !== 'overalls' && over.template !== 'kimono';
          if (!dressUnderShort) return;
        }
        if (item.slot === 'shoes') { shoeItems.push(item); return; }
        placeGarment(ctx, out, item);
      });
      shoeItems.forEach(function (item) { placeGarment(ctx, out, item); });
    } finally {
      dressSil = null;
      layerSex = null;
    }
    return out;
  }



  /* A tight crop of the pixel piece. Photographs are not used. */
  function itemIcon(itemId) {
    if (iconCache[itemId]) return iconCache[itemId];
    var prevSex = layerSex;
    var full = P.makeCanvas(W, H);
    layerSex = null;
    drawLayer(full.getContext('2d'), itemLayer(itemId));
    layerSex = prevSex;
    var bb = P.bounds(full) || { x: 0, y: 0, w: 1, h: 1 };
    var pad = 1;
    var icon = P.makeCanvas(bb.w + pad * 2, bb.h + pad * 2);
    icon.getContext('2d').drawImage(full, bb.x, bb.y, bb.w, bb.h, pad, pad, bb.w, bb.h);
    iconCache[itemId] = icon;
    return icon;
  }

  /* Paint src centred inside a target canvas. Photo dolls scale smoothly.
     maxScale is still in pixel-sprite steps, so a 3x cap matches the old preview. */
  function paintFit(target, src, maxScale) {
    var ctx = target.getContext('2d');
    ctx.clearRect(0, 0, target.width, target.height);
    if (src.height > H) {
      var cap = maxScale ? (H * maxScale) / src.height : 99;
      var s = Math.min(target.width / src.width, target.height / src.height, cap);
      var dw = src.width * s, dh = src.height * s;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(src, (target.width - dw) / 2, (target.height - dh) / 2, dw, dh);
      return;
    }
    var s = Math.max(1, Math.floor(Math.min(target.width / src.width, target.height / src.height)));
    if (maxScale) s = Math.min(s, maxScale);
    var x = Math.floor((target.width - src.width * s) / 2);
    var y = Math.floor((target.height - src.height * s) / 2);
    P.blit(ctx, src, x, y, s, false);
  }

  /* A dress, gown, jumpsuit or overalls already covers the legs, so pants
     are not drawn under it. An outer layer replaces a separate shirt. */
  function coversLegs(eq) {
    var one = { dress: 1, gown: 1, jumpsuit: 1, sundress: 1, column: 1, cocktail: 1, bias: 1, sheath: 1, overalls: 1, kimono: 1 };
    var top = eq.top && Cat.ITEMS[eq.top];
    var outer = eq.outer && Cat.ITEMS[eq.outer];
    if (top && one[top.template]) return true;
    if (outer && (outer.template === 'overalls' || outer.template === 'kimono')) return true;
    return false;
  }

  function metrics(spr, scale) {
    scale = scale || 1;
    var dh = H * scale;
    var dw = spr.width * (dh / spr.height);
    var foot = 73 * scale;
    if (spr.height > H + 2) foot = (spr._sole > 0 ? spr._sole : 1) * dh;
    return {
      dw: dw,
      dh: dh,
      foot: foot,
      smooth: spr.height > H + 2,
      src: function (x, y, w, h) {
        return {
          x: spr.width * x / W,
          y: spr.height * y / H,
          w: spr.width * w / W,
          h: spr.height * h / H
        };
      }
    };
  }

  function isPhoto(spr) {
    return !!(spr && spr.height > H + 2);
  }

  G.Avatar = {
    compose: compose,
    streetGear: streetGear,
    itemIcon: itemIcon,
    paintFit: paintFit,
    metrics: metrics,
    isPhoto: isPhoto
  };
})(window.Glaia = window.Glaia || {});
