/* Glaia - parts.js
 * Every drawable piece of an avatar, in 64x80 sprite-pixel space.
 * Each draw function receives:
 *   p - Pen for the main shape (gets an automatic dark outline)
 *   d - Pen for detail work drawn on top WITHOUT an outline (lines, shine)
 *   a - primary colour, b - accent colour
 * Anchor points: head x20..43 y10..33, torso x24..39 y36..53,
 * arms x20..23 / x40..43 y37..53, legs x25..30 / x33..38 y54..69, feet y70..72.
 * Fists: viewer's left x18 y49, weapon hand x39 y49, each 6x6.
 * A held handle must cover x41,y50. Packs and tails draw behind the body,
 * so their root has to cross the torso or the body will not pin them.
 * Light is top-left on every piece: pale edge upper-left, shade lower-right.
 */
(function (G) {
  'use strict';

  var shade = G.Pixel.shade;
  var INK = G.Pixel.OUTLINE;
  var EYE_X = [24, 35];

  /* ---------------------------------------------------------------- base */

  function limbs(p, d, skin, sd) {
    p.rect(25, 54, 6, 16, skin); p.rect(33, 54, 6, 16, skin);
    p.rect(30, 54, 1, 16, sd); p.rect(38, 54, 1, 16, sd);
    p.rect(24, 70, 7, 3, skin); p.rect(33, 70, 7, 3, skin);
  }

  /* Palms face us. The weapon hand is the viewer's right fist. */
  function hands(p, d, skin, sd, pose) {
    var hi = shade(skin, 0.22);
    var L = [18, 49];
    var R = [39, 49];
    if (pose === 'dance') { L = [15, 20]; R = [45, 20]; }
    else if (pose === 'dance2') { L = [12, 32]; R = [46, 32]; }
    p.round(L[0], L[1], 6, 6, 1, skin);
    p.round(R[0], R[1], 6, 6, 1, skin);
    d.rect(L[0] + 1, L[1] + 1, 2, 1, hi);
    d.rect(R[0] + 1, R[1] + 1, 2, 1, hi);
    d.rect(L[0] + 4, L[1] + 3, 1, 2, sd);
    d.rect(R[0] + 4, R[1] + 3, 1, 2, sd);
  }

  function head(p, d, skin, sd) {
    var blush = shade('#f08a8a', 0.2);
    var hi = shade(skin, 0.22);
    p.rect(18, 21, 2, 5, skin); p.rect(44, 21, 2, 5, skin);
    p.round(20, 10, 24, 24, 3, skin);
    d.rect(22, 12, 6, 2, hi);
    d.rect(23, 14, 2, 2, shade(skin, 0.12));
    d.rect(41, 14, 1, 16, sd);
    d.rect(22, 32, 8, 1, sd);
    d.rect(22, 27, 3, 1, blush); d.rect(39, 27, 3, 1, blush);
  }

  /* Male: wide shoulders, thick neck, flat chest. Clothes still sit on the same anchors. */
  function bodyMale(p, d, skin) {
    var sd = shade(skin, -0.16);
    limbs(p, d, skin, sd);
    p.rect(23, 36, 18, 18, skin);
    p.rect(19, 36, 5, 12, skin); p.rect(40, 36, 5, 12, skin);
    p.rect(20, 37, 4, 17, skin); p.rect(40, 37, 4, 17, skin);
    d.rect(22, 37, 1, 14, sd); d.rect(43, 37, 1, 14, sd);
    d.rect(38, 36, 2, 18, sd);
    d.rect(26, 41, 12, 2, sd);
    d.rect(28, 44, 8, 1, shade(skin, -0.08));
    p.rect(28, 32, 8, 5, sd);
    head(p, d, skin, sd);
    d.rect(24, 30, 16, 2, shade(skin, -0.1));
    hands(p, d, skin, sd);
  }

  /* Chest seams for a female top. Sits on the torso anchor so a shirt still reads as a body. */
  function bust(d, a) {
    var line = shade(a, -0.42);
    var hi = shade(a, 0.42);
    d.rect(26, 37, 3, 2, hi);
    d.rect(35, 37, 3, 2, hi);
    d.rect(31, 39, 1, 4, line);
    d.px(30, 40, line);
    d.px(32, 40, line);
    d.rect(26, 43, 5, 1, line);
    d.rect(33, 43, 5, 1, line);
    d.px(25, 42, line);
    d.px(39, 42, line);
  }

  /* Side shade where a top still covers the waist. */
  function waist(d, a) {
    var line = shade(a, -0.34);
    d.rect(24, 46, 2, 4, line);
    d.rect(38, 46, 2, 4, line);
  }

  /* Bare chest. The areola sits on the lower inner curve of each breast.
     A top or a bra hides it. Velvet Room dancers wear smallBra instead. */
  function nipples(d, skin) {
    var areola = shade(skin, -0.32);
    var tip = shade(skin, -0.52);
    d.rect(26, 40, 2, 2, areola);
    d.rect(35, 40, 2, 2, areola);
    d.px(27, 41, tip);
    d.px(35, 41, tip);
  }

  /* Small bra. Cups use the same rounds as the breast volume, so no bare
     breast shows through. Straps and a short band keep it a bra, not a shirt. */
  function smallBra(p, d, a) {
    var band = shade(a, -0.34);
    var hi = shade(a, 0.42);
    p.rect(26, 33, 2, 4, a);
    p.rect(36, 33, 2, 4, a);
    p.round(22, 36, 10, 9, 2, a);
    p.round(32, 36, 10, 9, 2, a);
    p.rect(22, 43, 20, 2, a);
    d.rect(24, 37, 3, 2, hi);
    d.rect(34, 37, 3, 2, hi);
    d.rect(31, 37, 2, 7, band);
    d.rect(22, 44, 20, 1, band);
  }

  /* Female: narrow waist, wide hips, thicker thighs. The chest is a smooth
     base-mesh volume. Seams belong on clothes. Nipples only if topless and
     no bra is drawn over them. Dance poses lift the arms. */
  function bodyFemale(p, d, skin, pose, topless) {
    var sd = shade(skin, -0.2);
    var hi = shade(skin, 0.28);
    limbs(p, d, skin, sd);
    p.rect(23, 54, 2, 9, skin);
    p.rect(39, 54, 2, 9, skin);
    d.rect(23, 55, 1, 8, sd);
    d.rect(40, 55, 1, 8, sd);
    p.rect(22, 49, 20, 6, skin);
    p.rect(21, 51, 22, 4, skin);
    d.rect(21, 52, 1, 3, sd);
    d.rect(42, 52, 1, 3, sd);
    p.rect(27, 44, 10, 7, skin);
    d.rect(27, 45, 1, 5, sd);
    d.rect(36, 45, 1, 5, hi);
    p.rect(22, 36, 4, 5, skin);
    p.rect(38, 36, 4, 5, skin);
    if (pose === 'dance') {
      p.rect(16, 22, 4, 14, skin);
      p.rect(44, 22, 4, 14, skin);
      d.rect(16, 24, 1, 10, sd);
      d.rect(47, 24, 1, 10, sd);
    } else if (pose === 'dance2') {
      p.rect(14, 34, 8, 4, skin);
      p.rect(42, 34, 8, 4, skin);
      d.rect(14, 37, 6, 1, sd);
      d.rect(44, 34, 6, 1, shade(skin, 0.22));
    } else {
      p.rect(20, 38, 4, 15, skin);
      p.rect(40, 38, 4, 15, skin);
      d.rect(20, 40, 1, 12, sd);
      d.rect(43, 40, 1, 12, sd);
    }
    p.round(22, 36, 10, 9, 2, skin);
    p.round(32, 36, 10, 9, 2, skin);
    d.rect(24, 37, 3, 2, hi);
    d.rect(34, 37, 3, 2, hi);
    if (topless) nipples(d, skin);
    p.rect(30, 32, 4, 5, sd);
    head(p, d, skin, sd);
    hands(p, d, skin, sd, pose);
  }

  function body(p, d, skin, sex, pose, topless) {
    if (sex === 'female') bodyFemale(p, d, skin, pose, topless);
    else bodyMale(p, d, skin);
  }

  function underwear(p, d, sex, topless) {
    if (sex === 'female') {
      if (!topless) {
        p.round(23, 37, 8, 7, 2, '#f4d6e2');
        p.round(33, 37, 8, 7, 2, '#f4d6e2');
        d.rect(30, 38, 2, 5, '#c47a90');
        d.rect(25, 42, 5, 1, '#e7b8c8');
        d.rect(34, 42, 5, 1, '#e7b8c8');
        d.rect(25, 38, 2, 2, '#fff6fa');
        d.rect(35, 38, 2, 2, '#fff6fa');
      }
      p.rect(23, 50, 18, 5, '#f4d6e2');
      p.rect(24, 55, 6, 2, '#f4d6e2');
      p.rect(34, 55, 6, 2, '#f4d6e2');
      d.rect(24, 50, 1, 5, '#e7b8c8');
      d.rect(37, 50, 3, 5, '#e7b8c8');
      return;
    }
    p.rect(24, 49, 16, 7, '#2c3a58');
    p.rect(25, 56, 6, 3, '#2c3a58');
    p.rect(33, 56, 6, 3, '#2c3a58');
    d.rect(31, 49, 2, 7, '#1c2840');
    d.rect(24, 49, 16, 1, '#6a7a9a');
  }

  var eyes = {
    round: function (p, d, col, brow) {
      EYE_X.forEach(function (x) {
        d.rect(x, 21, 5, 6, '#ffffff');
        d.rect(x + 1, 22, 3, 4, col);
        d.rect(x + 2, 23, 2, 2, shade(col, -0.65));
        d.px(x + 1, 22, '#ffffff');
        d.rect(x, 20, 5, 1, INK);
        d.px(x - 1, 21, INK); d.px(x + 5, 21, INK);
        d.rect(x, 18, 5, 1, brow);
      });
    },
    sparkle: function (p, d, col, brow) {
      EYE_X.forEach(function (x) {
        d.rect(x, 21, 5, 6, col);
        d.rect(x, 24, 5, 3, shade(col, 0.3));
        d.rect(x + 1, 22, 2, 2, '#ffffff');
        d.px(x + 3, 25, '#ffffff');
        d.rect(x - 1, 20, 7, 1, INK);
        d.rect(x, 18, 5, 1, brow);
      });
    },
    sleepy: function (p, d, col, brow) {
      EYE_X.forEach(function (x) {
        d.rect(x, 23, 5, 1, INK);
        d.rect(x + 1, 24, 3, 1, col);
        d.rect(x, 19, 5, 1, brow);
      });
    },
    cat: function (p, d, col, brow) {
      EYE_X.forEach(function (x) {
        d.rect(x, 21, 5, 5, '#fffbe8');
        d.rect(x + 1, 21, 3, 5, col);
        d.rect(x + 2, 21, 1, 5, INK);
        d.rect(x - 1, 20, 7, 1, INK);
        d.px(x + 5, 19, INK);
        d.rect(x, 18, 5, 1, brow);
      });
    },
    happy: function (p, d, col, brow) {
      EYE_X.forEach(function (x) {
        d.rect(x + 1, 22, 3, 1, INK);
        d.px(x, 23, INK); d.px(x + 4, 23, INK);
        d.rect(x, 18, 5, 1, brow);
      });
    },
    sharp: function (p, d, col, brow) {
      EYE_X.forEach(function (x) {
        d.rect(x, 23, 5, 3, '#ffffff');
        d.rect(x + 1, 23, 3, 3, col);
        d.rect(x + 2, 24, 1, 2, shade(col, -0.65));
        d.px(x + 1, 23, '#ffffff');
        d.rect(x, 22, 5, 1, INK);
        d.px(x + 5, 21, INK);
        d.rect(x + 1, 18, 4, 1, brow);
      });
    },
    wide: function (p, d, col, brow) {
      EYE_X.forEach(function (x) {
        d.rect(x - 1, 20, 7, 7, '#ffffff');
        d.rect(x, 21, 5, 5, col);
        d.rect(x + 2, 22, 2, 3, shade(col, -0.65));
        d.px(x + 1, 21, '#ffffff');
        d.rect(x - 1, 19, 7, 1, INK);
        d.rect(x, 17, 6, 1, brow);
      });
    },
    wink: function (p, d, col, brow) {
      var open = EYE_X[0];
      var shut = EYE_X[1];
      d.rect(open, 21, 5, 6, '#ffffff');
      d.rect(open + 1, 22, 3, 4, col);
      d.rect(open + 2, 23, 2, 2, shade(col, -0.65));
      d.px(open + 1, 22, '#ffffff');
      d.rect(open, 20, 5, 1, INK);
      d.rect(open, 18, 5, 1, brow);
      d.rect(shut, 23, 5, 1, INK);
      d.px(shut, 24, INK);
      d.px(shut + 4, 24, INK);
      d.rect(shut, 18, 5, 1, brow);
    },
    /* White squares, black X. Reads on every skin tone. */
    dead: function (p, d) {
      EYE_X.forEach(function (x) {
        d.rect(x, 20, 5, 5, '#fffef6');
        d.px(x, 20, INK); d.px(x + 4, 20, INK);
        d.px(x + 1, 21, INK); d.px(x + 3, 21, INK);
        d.px(x + 2, 22, INK);
        d.px(x + 1, 23, INK); d.px(x + 3, 23, INK);
        d.px(x, 24, INK); d.px(x + 4, 24, INK);
      });
    }
  };

  var mouths = {
    smile: function (p, d) {
      var c = '#7a3a3a';
      d.rect(30, 30, 4, 1, c); d.px(29, 29, c); d.px(34, 29, c);
    },
    grin: function (p, d) {
      d.rect(29, 29, 6, 3, '#7a2a35'); d.rect(30, 29, 4, 1, '#ffffff');
      d.rect(30, 31, 4, 1, '#e07080');
    },
    cat: function (p, d) {
      var c = '#7a3a3a';
      d.px(29, 29, c); d.px(30, 30, c); d.px(31, 29, c);
      d.px(32, 29, c); d.px(33, 30, c); d.px(34, 29, c);
    },
    neutral: function (p, d) { d.rect(30, 30, 4, 1, '#7a3a3a'); },
    pout: function (p, d) { d.rect(31, 29, 2, 2, '#c25a6a'); },
    gasp: function (p, d) { d.rect(31, 29, 2, 3, '#7a2a35'); },
    smirk: function (p, d) {
      var c = '#7a3a3a';
      d.px(29, 30, c);
      d.rect(30, 29, 4, 1, c);
      d.px(34, 28, c);
    },
    frown: function (p, d) {
      var c = '#7a3a3a';
      d.rect(30, 30, 4, 1, c);
      d.px(29, 31, c);
      d.px(34, 31, c);
    },
    kiss: function (p, d) {
      d.oval(30, 29, 4, 3, '#c25a6a');
      d.px(31, 29, '#e0909a');
      d.px(30, 30, '#7a3a3a');
      d.px(33, 30, '#7a3a3a');
    },
    /* Downturned mouth with the tongue hanging to the chin. Stays inside the head crop. */
    dead: function (p, d) {
      var lip = '#4a1820';
      d.rect(29, 28, 6, 1, lip);
      d.px(28, 29, lip);
      d.px(35, 29, lip);
      d.rect(30, 29, 4, 1, '#2a1014');
      d.rect(31, 30, 3, 4, '#ee6a86');
      d.rect(32, 30, 1, 4, '#c04058');
      d.px(31, 30, '#ffc0cc');
    }
  };

  /* hair helpers */
  function cap(p, d, h) {
    p.round(19, 7, 26, 10, 3, h);
    d.rect(24, 9, 7, 1, shade(h, 0.3));
    d.rect(23, 10, 2, 1, shade(h, 0.3));
  }
  function bangs(p, h) {
    p.rect(20, 16, 24, 2, h);
    p.rect(21, 18, 2, 1, h); p.rect(30, 18, 4, 1, h); p.rect(41, 18, 2, 1, h);
  }
  function sides(p, h, len) {
    p.rect(19, 14, 3, len, h); p.rect(42, 14, 3, len, h);
  }

  var hairBack = {
    short: null,
    spiky: null,
    mohawk: null,
    bun: null,
    long: function (p, d, h) {
      p.round(18, 12, 28, 34, 2, shade(h, -0.2));
    },
    bob: function (p, d, h) {
      p.round(18, 12, 28, 22, 2, shade(h, -0.2));
    },
    twintails: function (p, d, h) {
      p.round(9, 14, 8, 28, 2, h); p.round(47, 14, 8, 28, 2, h);
      d.rect(11, 16, 1, 22, shade(h, 0.25)); d.rect(49, 16, 1, 22, shade(h, 0.25));
      p.rect(15, 15, 4, 3, '#e05a7a'); p.rect(45, 15, 4, 3, '#e05a7a');
    },
    ponytail: function (p, d, h) {
      p.round(43, 10, 8, 32, 2, h);
      d.rect(45, 13, 1, 26, shade(h, 0.25));
      p.rect(42, 11, 4, 3, '#4a6ad9');
    },
    braid: function (p, d, h) {
      p.round(44, 16, 7, 30, 2, h);
      d.rect(46, 18, 3, 2, shade(h, 0.3));
      d.rect(46, 24, 3, 2, shade(h, -0.2));
      d.rect(46, 30, 3, 2, shade(h, 0.3));
      d.rect(46, 36, 3, 2, shade(h, -0.2));
      p.rect(45, 44, 5, 3, '#e05a7a');
    },
    wavy: function (p, d, h) {
      p.round(16, 14, 8, 30, 3, shade(h, -0.15));
      p.round(42, 16, 8, 28, 3, shade(h, -0.15));
    },
    buzz: null,
    fade: null,
    slick: function (p, d, h) {
      p.round(27, 26, 12, 8, 2, shade(h, -0.18));
      d.rect(30, 28, 2, 4, shade(h, 0.22));
    },
    afro: function (p, d, h) {
      p.oval(10, 2, 44, 40, shade(h, -0.2));
      d.rect(16, 8, 6, 2, shade(h, 0.12));
    },
    pixie: function (p, d, h) {
      p.round(22, 24, 14, 8, 2, shade(h, -0.16));
    },
    curls: function (p, d, h) {
      p.oval(12, 14, 14, 24, shade(h, -0.18));
      p.oval(40, 16, 14, 22, shade(h, -0.18));
      p.oval(16, 30, 12, 12, shade(h, -0.28));
      p.oval(38, 32, 12, 12, shade(h, -0.28));
      d.rect(16, 18, 3, 2, shade(h, 0.2));
    },
    buns: null,
    knot: function (p, d, h) {
      p.round(17, 18, 7, 18, 2, shade(h, -0.18));
      p.round(40, 18, 7, 18, 2, shade(h, -0.18));
      d.rect(19, 22, 1, 10, shade(h, 0.22));
      d.rect(42, 24, 1, 8, shade(h, 0.22));
    }
  };

  var hairFront = {
    short: function (p, d, h) { cap(p, d, h); bangs(p, h); sides(p, h, 8); },
    long: function (p, d, h) {
      cap(p, d, h); bangs(p, h);
      p.rect(18, 14, 4, 26, h); p.rect(42, 14, 4, 26, h);
      d.rect(19, 18, 1, 18, shade(h, 0.25));
    },
    bob: function (p, d, h) {
      cap(p, d, h); bangs(p, h);
      p.rect(18, 13, 5, 19, h); p.rect(41, 13, 5, 19, h);
      p.rect(21, 30, 3, 2, h); p.rect(40, 30, 3, 2, h);
    },
    spiky: function (p, d, h) {
      p.triUp(18, 2, 7, 9, h); p.triUp(24, 0, 7, 10, h);
      p.triUp(31, 1, 7, 9, h); p.triUp(38, 3, 7, 8, h);
      cap(p, d, h); bangs(p, h); sides(p, h, 6);
      p.rect(25, 18, 3, 2, h); p.rect(36, 18, 3, 2, h);
    },
    twintails: function (p, d, h) { cap(p, d, h); bangs(p, h); sides(p, h, 10); },
    ponytail: function (p, d, h) { cap(p, d, h); bangs(p, h); sides(p, h, 8); },
    bun: function (p, d, h) {
      p.oval(25, 0, 14, 10, h);
      d.rect(29, 2, 3, 1, shade(h, 0.3));
      cap(p, d, h); bangs(p, h); sides(p, h, 8);
    },
    mohawk: function (p, d, h) {
      p.round(28, 0, 8, 17, 2, h);
      d.rect(30, 2, 1, 12, shade(h, 0.3));
    },
    braid: function (p, d, h) { cap(p, d, h); bangs(p, h); sides(p, h, 12); },
    wavy: function (p, d, h) {
      cap(p, d, h); bangs(p, h);
      p.rect(18, 16, 4, 22, h); p.rect(42, 16, 4, 22, h);
      d.rect(19, 22, 2, 4, shade(h, 0.28));
      d.rect(43, 28, 2, 4, shade(h, 0.28));
    },
    buzz: function (p, d, h) {
      p.round(20, 8, 24, 8, 2, h);
      d.rect(23, 9, 10, 1, shade(h, 0.4));
      p.rect(19, 14, 2, 4, h);
      p.rect(43, 14, 2, 4, h);
    },
    fade: function (p, d, h) {
      p.round(22, 6, 22, 8, 2, h);
      p.rect(28, 12, 16, 4, h);
      d.rect(24, 8, 8, 1, shade(h, 0.45));
      d.rect(19, 16, 4, 1, shade(h, -0.4));
      d.rect(41, 16, 4, 1, shade(h, -0.4));
    },
    slick: function (p, d, h) {
      p.round(20, 7, 26, 8, 2, h);
      p.rect(22, 14, 18, 3, h);
      d.rect(24, 8, 12, 1, shade(h, 0.55));
      d.rect(34, 10, 6, 1, shade(h, 0.28));
      p.rect(19, 15, 2, 5, shade(h, -0.25));
      p.rect(43, 15, 2, 5, shade(h, -0.25));
    },
    afro: function (p, d, h) {
      p.oval(16, 2, 32, 16, h);
      p.oval(12, 12, 8, 14, h);
      p.oval(44, 12, 8, 14, h);
      d.rect(22, 5, 8, 2, shade(h, 0.35));
      d.rect(14, 16, 2, 4, shade(h, 0.25));
    },
    pixie: function (p, d, h) {
      cap(p, d, h);
      p.rect(20, 15, 14, 3, h);
      p.rect(18, 16, 4, 10, h);
      p.rect(42, 15, 3, 6, h);
      d.rect(22, 16, 6, 1, shade(h, 0.32));
    },
    curls: function (p, d, h) {
      p.oval(18, 6, 8, 8, h);
      p.oval(28, 4, 9, 8, h);
      p.oval(38, 7, 8, 8, h);
      p.oval(14, 16, 8, 12, h);
      p.oval(43, 16, 8, 12, h);
      d.rect(20, 8, 3, 2, shade(h, 0.35));
      d.rect(31, 6, 3, 2, shade(h, 0.35));
    },
    buns: function (p, d, h) {
      p.oval(12, 4, 12, 12, h);
      p.oval(40, 4, 12, 12, h);
      d.rect(15, 6, 3, 2, shade(h, 0.38));
      d.rect(43, 6, 3, 2, shade(h, 0.38));
      p.rect(16, 12, 4, 3, shade(h, -0.25));
      p.rect(44, 12, 4, 3, shade(h, -0.25));
      cap(p, d, h);
      bangs(p, h);
      sides(p, h, 6);
    },
    knot: function (p, d, h) {
      p.oval(26, 1, 12, 10, h);
      d.rect(30, 3, 3, 2, shade(h, 0.38));
      p.rect(29, 8, 6, 3, shade(h, -0.25));
      cap(p, d, h);
      bangs(p, h);
      sides(p, h, 8);
    }
  };

  /* --------------------------------------------------------------- items */

  var LIP = '#7a3a3a';
  var LIP_HI = '#c25a6a';
  var LIP_HOLE = '#3a1820';

  /* Parted lips. The stick leaves through the hole at x33, y29. */
  function gripLips(d) {
    d.rect(30, 28, 3, 1, LIP);
    d.px(29, 29, LIP);
    d.px(32, 29, LIP);
    d.px(29, 30, LIP);
    d.rect(30, 30, 3, 1, LIP_HI);
    d.px(31, 31, LIP);
    d.px(34, 28, LIP);
    d.px(34, 31, LIP_HI);
    d.px(33, 29, LIP_HOLE);
    d.px(33, 30, LIP_HOLE);
  }

  function ember(d, x, y) {
    d.px(x, y, '#ff6622');
    d.px(x + 1, y - 2, '#c8c4c0');
    d.px(x + 2, y - 4, '#e4e0dc');
  }

  /* Mouth-slot props that draw parted lips around the stick. */
  var holdsLips = {
    cigar: 1, cigarette: 1, pipe: 1, blunt: 1, joint: 1,
    cigarillo: 1, crackpipe: 1, methpipe: 1, vape: 1
  };

  /* Cloth construction. Light is top-left: pale edge upper-left, shade lower-right. */
  function thread(a) { return shade(a, 0.62); }
  function seamCol(a) { return shade(a, -0.48); }

  function stitch(d, x, y, len, a, vertical) {
    var ctx = d.ctx;
    ctx.save();
    ctx.strokeStyle = thread(a);
    ctx.lineWidth = 1;
    ctx.setLineDash([1, 1]);
    ctx.beginPath();
    if (vertical) {
      ctx.moveTo(x + 0.5, y + 0.5);
      ctx.lineTo(x + 0.5, y + len + 0.5);
    } else {
      ctx.moveTo(x + 0.5, y + 0.5);
      ctx.lineTo(x + len + 0.5, y + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  function button(d, x, y, a) {
    d.px(x + 1, y + 1, shade(a, -0.55));
    d.rect(x, y, 2, 2, shade(a, 0.08));
    d.px(x, y, shade(a, 0.78));
  }

  function zipper(d, x, y, h, a) {
    var i;
    d.rect(x, y, 2, h, shade(a, -0.35));
    for (i = 0; i < h; i += 2) d.px(x, y + i, shade(a, 0.5));
    d.px(x, y, '#f7f8fa');
    d.px(x + 1, y + h - 1, shade(a, -0.55));
  }

  function pocket(d, x, y, w, h, a) {
    d.rect(x, y, w, h, shade(a, -0.32));
    d.rect(x, y, w, 1, shade(a, -0.55));
    stitch(d, x, y + 1, w, a, false);
  }

  function beltLoops(d, y, a) {
    var xs = [25, 29, 35, 39];
    var i;
    for (i = 0; i < xs.length; i++) d.rect(xs[i], y, 1, 3, seamCol(a));
  }

  function cuff(d, x, y, w, a) {
    d.rect(x, y, w, 2, shade(a, -0.22));
    stitch(d, x, y, w, a, false);
  }

  /* Hem drops a pixel at the belly so the edge wraps the torso instead of cutting straight across. */
  function curveHem(d, x, y, w, a) {
    var i, drop;
    var col = seamCol(a);
    var st = thread(a);
    for (i = 0; i < w; i++) {
      drop = (i < 2 || i > w - 3) ? 0 : ((i > w / 2 - 2 && i < w / 2 + 2) ? 1 : 0);
      d.px(x + i, y + drop, col);
      if ((i % 2) === 0) d.px(x + i, y + drop - 1, st);
    }
  }

  var METAL_ROWS = {
    gold: ['#6a3808', '#ffe14a', '#fff8e4', '#e0a018'],
    silver: ['#1e262e', '#e8eef5', '#ffffff', '#8b97a4'],
    platinum: ['#2c343c', '#f7f8fa', '#ffffff', '#d0d6de']
  };
  var METAL_EDGE = { gold: '#3d2208', silver: '#12181e', platinum: '#1a2026' };

  function metalOf(item) {
    if (item && METAL_ROWS[item.metal]) return item.metal;
    return 'silver';
  }

  /* Stone in prongs, or in a bezel when the seat is wide.
     Light is top-left, so the setting casts onto the stone's lower-right. */
  function seatStone(d, x, y, setting, mode) {
    var hi = shade(setting, 0.55);
    var edge = shade(setting, -0.48);
    d.px(x, y, '#ffffff');
    d.px(x + 1, y, '#d7f3ff');
    d.px(x, y + 1, '#8ec4ef');
    d.px(x + 1, y + 1, '#3a5470');
    if (mode === 'bezel') {
      d.px(x - 1, y, hi);
      d.px(x + 2, y, setting);
      d.px(x - 1, y + 1, edge);
      d.px(x + 2, y + 1, edge);
      d.px(x, y - 1, hi);
      d.px(x + 1, y - 1, setting);
      d.px(x, y + 2, edge);
      d.px(x + 1, y + 2, edge);
    } else {
      d.px(x - 1, y - 1, hi);
      d.px(x + 2, y - 1, setting);
      d.px(x - 1, y + 2, edge);
      d.px(x + 2, y + 2, edge);
    }
  }

  /* Short links still need a dark band, or gold, silver and platinum collapse into one grey. */
  function metalLink(p, d, x, y, w, h, metal, stone) {
    var rows = METAL_ROWS[metal] || METAL_ROWS.silver;
    var edge = METAL_EDGE[metal] || METAL_EDGE.silver;
    var i, col, sx, sy, t;
    if (w < 1 || h < 1) return;
    for (i = 0; i < h; i++) {
      t = h <= 1 ? 0 : i / (h - 1);
      if (h >= 3 && i === h - 2) col = rows[0];
      else if (t < 0.34) col = rows[1];
      else if (t < 0.67) col = rows[2];
      else col = rows[3];
      p.rect(x, y + i, w, 1, col);
    }
    d.rect(x, y + h - 1, w, 1, edge);
    if (w > 1) d.rect(x + w - 1, y, 1, h, edge);
    d.px(x, y, '#ffffff');
    if (w > 2 && h > 2) d.px(x + 1, y + 1, '#ffffff');
    if (stone && w > 1 && h > 1) {
      sx = x + Math.max(0, Math.floor((w - 2) / 2));
      sy = y + Math.max(0, Math.floor((h - 2) / 2));
      seatStone(d, sx, sy, rows[1], (w >= 5 && h >= 4) ? 'bezel' : 'prong');
    }
  }

  /* Quadratic stand-in for a catenary. The control point is 2*drop below
     the ends, so the chain hangs `drop` pixels at mid-span. */
  function droopXY(x0, x1, y, drop, t) {
    var u = 1 - t;
    var mx = (x0 + x1) / 2;
    var my = y + drop * 2;
    return [
      Math.round(u * u * x0 + 2 * u * t * mx + t * t * x1),
      Math.round(u * u * y + 2 * u * t * my + t * t * y)
    ];
  }

  /* Links along the droop. Even links lie with the curve, odd links turn.
     curb: flat oval. rope: tight twist. cuban: wide plate. figaro: long, short, short.
     box: square face then edge. cable: fine trace for pendants and tags. */
  function drapeChain(p, d, item, opt) {
    var metal = metalOf(item);
    var iced = !!(item && item.iced) || !!opt.stones;
    var n = opt.n;
    var i, t, xy, k, w, h, flat, stone;
    for (i = 0; i < n; i++) {
      t = (i + 0.5) / n;
      xy = droopXY(opt.x0, opt.x1, opt.y, opt.drop, t);
      flat = (i % 2) === 0;
      k = i % 3;
      if (opt.kind === 'figaro') {
        if (k === 0) { w = 4; h = 2; }
        else { w = 2; h = 3; flat = false; }
      } else if (opt.kind === 'cuban') {
        w = flat ? 4 : 3;
        h = flat ? 3 : 4;
      } else if (opt.kind === 'box') {
        w = flat ? 3 : 2;
        h = 3;
      } else if (opt.kind === 'rope') {
        w = 2;
        h = flat ? 2 : 3;
        xy[1] += flat ? 0 : 1;
      } else if (opt.kind === 'cable') {
        w = flat ? 2 : 1;
        h = flat ? 2 : 3;
      } else {
        w = flat ? 3 : 2;
        h = flat ? 2 : 3;
      }
      stone = iced && (opt.kind === 'figaro' ? k === 0 : flat);
      metalLink(p, d, xy[0] - (w >> 1), xy[1] - (h >> 1), w, h, metal, stone);
    }
    return droopXY(opt.x0, opt.x1, opt.y, opt.drop, 0.5);
  }

  function chainRun(p, d, item, links) {
    var metal = metalOf(item);
    var iced = !!(item && item.iced);
    var i;
    for (i = 0; i < links.length; i++) {
      metalLink(p, d, links[i][0], links[i][1], links[i][2], links[i][3], metal, iced && (i % 2 === 0));
    }
  }

  var items = {
    /* tops */
    tee: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(24, 36, 16, 15, a);
      p.rect(20, 37, 4, 5, a); p.rect(40, 37, 4, 5, a);
      d.rect(38, 37, 2, 14, s); d.rect(43, 37, 1, 5, s);
      d.rect(29, 36, 6, 2, shade(a, -0.15));
      stitch(d, 29, 37, 6, a, false);
      stitch(d, 24, 37, 5, a, false);
      stitch(d, 35, 37, 5, a, false);
      stitch(d, 24, 38, 12, a, true);
      stitch(d, 39, 38, 12, a, true);
      cuff(d, 20, 41, 4, a);
      cuff(d, 40, 41, 4, a);
      curveHem(d, 24, 50, 16, a);
    },
    stripetee: function (p, d, a, b) {
      items.tee(p, d, a, b);
      var rows = [39, 42, 45, 48];
      var r, i, drop;
      for (r = 0; r < rows.length; r++) {
        for (i = 0; i < 16; i++) {
          drop = (i < 3 || i > 12) ? 0 : 1;
          d.px(24 + i, rows[r] + drop, b);
        }
        d.rect(20, rows[r], 4, 1, b);
        d.rect(40, rows[r], 4, 1, b);
      }
    },
    hoodie: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(25, 33, 14, 4, s);
      p.rect(24, 36, 16, 16, a);
      p.rect(20, 37, 4, 10, a); p.rect(40, 37, 4, 10, a);
      p.rect(20, 46, 4, 2, s); p.rect(40, 46, 4, 2, s);
      d.rect(24, 50, 16, 2, s);
      pocket(d, 27, 44, 10, 4, a);
      stitch(d, 24, 37, 16, a, false);
      stitch(d, 24, 38, 12, a, true);
      d.rect(29, 37, 1, 5, b); d.rect(34, 37, 1, 5, b);
      cuff(d, 20, 45, 4, a); cuff(d, 40, 45, 4, a);
      curveHem(d, 24, 51, 16, a);
      d.rect(38, 37, 2, 13, s);
    },
    tank: function (p, d, a, b) {
      p.rect(26, 38, 12, 13, a);
      p.rect(26, 36, 2, 2, a); p.rect(36, 36, 2, 2, a);
      d.rect(26, 38, 12, 1, b);
      d.rect(36, 39, 2, 12, shade(a, -0.2));
    },
    blouse: function (p, d, a, b) {
      p.rect(24, 36, 16, 15, a);
      p.round(19, 36, 6, 7, 2, a); p.round(39, 36, 6, 7, 2, a);
      d.rect(27, 36, 4, 3, b); d.rect(33, 36, 4, 3, b);
      d.rect(30, 38, 4, 2, shade(b, -0.35));
      d.rect(31, 42, 2, 1, b); d.rect(31, 45, 2, 1, b); d.rect(31, 48, 2, 1, b);
      d.rect(38, 39, 2, 12, shade(a, -0.18));
      bust(d, a);
      waist(d, a);
    },
    sweater: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(24, 36, 16, 16, a);
      p.rect(20, 37, 4, 13, a); p.rect(40, 37, 4, 13, a);
      d.rect(20, 48, 4, 2, s); d.rect(40, 48, 4, 2, s);
      d.rect(24, 49, 16, 3, s);
      for (var x = 25; x < 40; x += 2) d.rect(x, 49, 1, 3, shade(a, -0.35));
      d.rect(30, 41, 4, 1, b); d.rect(29, 42, 6, 1, b); d.rect(30, 43, 4, 1, b);
      d.rect(28, 36, 8, 1, s);
    },

    /* outerwear */
    jacket: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(19, 36, 5, 14, a); p.rect(40, 36, 5, 14, a);
      p.rect(24, 36, 7, 17, a); p.rect(33, 36, 7, 17, a);
      p.rect(28, 35, 4, 3, a); p.rect(33, 35, 4, 3, a);
      d.rect(31, 36, 2, 14, shade(a, -0.28));
      stitch(d, 24, 37, 6, a, false);
      stitch(d, 34, 37, 6, a, false);
      button(d, 30, 40, b); button(d, 30, 44, b); button(d, 30, 48, b);
      pocket(d, 25, 44, 4, 4, a); pocket(d, 35, 44, 4, 4, a);
      cuff(d, 19, 48, 5, a); cuff(d, 40, 48, 5, a);
      curveHem(d, 24, 52, 16, a);
      d.rect(44, 36, 1, 12, s); d.rect(38, 42, 2, 11, s);
    },
    vest: function (p, d, a, b) {
      p.rect(24, 36, 7, 16, a); p.rect(33, 36, 7, 16, a);
      d.px(29, 41, b); d.px(29, 45, b); d.px(29, 49, b);
      d.rect(38, 38, 2, 14, shade(a, -0.2));
    },
    coat: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(19, 36, 5, 14, a); p.rect(40, 36, 5, 14, a);
      p.rect(23, 36, 8, 27, a); p.rect(33, 36, 8, 27, a);
      p.rect(23, 47, 18, 2, b);
      d.rect(30, 47, 4, 2, shade(b, -0.35));
      d.rect(28, 36, 3, 5, s); d.rect(33, 36, 3, 5, s);
      d.rect(19, 48, 5, 2, s); d.rect(40, 48, 5, 2, s);
      d.rect(39, 49, 2, 14, s);
    },
    cardigan: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(19, 36, 5, 14, a); p.rect(40, 36, 5, 14, a);
      p.rect(24, 36, 6, 16, a); p.rect(34, 36, 6, 16, a);
      d.rect(29, 36, 1, 16, b); d.rect(34, 36, 1, 16, b);
      d.px(28, 40, b); d.px(28, 44, b); d.px(28, 48, b);
      d.rect(19, 48, 5, 2, s); d.rect(40, 48, 5, 2, s);
      d.rect(24, 50, 6, 2, s); d.rect(34, 50, 6, 2, s);
    },

    /* bottoms */
    jeans: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(24, 50, 16, 5, a);
      p.rect(25, 55, 6, 15, a); p.rect(33, 55, 6, 15, a);
      d.rect(24, 50, 16, 1, b);
      beltLoops(d, 50, a);
      button(d, 31, 51, b);
      stitch(d, 32, 53, 5, a, true);
      pocket(d, 25, 53, 4, 3, a);
      d.rect(30, 55, 1, 15, s); d.rect(38, 55, 1, 15, s);
      stitch(d, 25, 56, 13, a, true);
      stitch(d, 38, 56, 13, a, true);
      curveHem(d, 25, 69, 6, a);
      curveHem(d, 33, 69, 6, a);
    },
    shorts: function (p, d, a, b) {
      p.rect(24, 50, 16, 5, a);
      p.rect(25, 55, 6, 4, a); p.rect(33, 55, 6, 4, a);
      d.rect(24, 50, 16, 1, b);
      d.rect(25, 58, 6, 1, b); d.rect(33, 58, 6, 1, b);
    },
    skirt: function (p, d, a, b) {
      for (var i = 0; i < 11; i++) {
        var e = Math.floor(i / 3);
        p.rect(24 - e, 50 + i, 16 + 2 * e, 1, a);
      }
      d.rect(24, 50, 16, 1, b);
      d.rect(21, 59, 22, 2, b);
      d.rect(28, 52, 1, 7, shade(a, -0.2)); d.rect(35, 52, 1, 7, shade(a, -0.2));
    },
    cargo: function (p, d, a, b) {
      items.jeans(p, d, a, b);
      d.rect(25, 58, 3, 4, shade(a, -0.25)); d.rect(36, 58, 3, 4, shade(a, -0.25));
      d.rect(25, 58, 3, 1, b); d.rect(36, 58, 3, 1, b);
    },
    maxi: function (p, d, a, b) {
      for (var i = 0; i < 20; i++) {
        var e = Math.floor(i / 4);
        p.rect(24 - e, 50 + i, 16 + 2 * e, 1, a);
      }
      d.rect(24, 50, 16, 1, b);
      d.rect(20, 66, 24, 1, b);
      d.rect(27, 53, 1, 16, shade(a, -0.18)); d.rect(36, 53, 1, 16, shade(a, -0.18));
    },

    /* shoes */
    sneakers: function (p, d, a, b) {
      p.rect(24, 69, 7, 4, a); p.rect(33, 69, 7, 4, a);
      d.rect(24, 72, 7, 1, shade(a, -0.45)); d.rect(33, 72, 7, 1, shade(a, -0.45));
      stitch(d, 24, 70, 7, a, false); stitch(d, 33, 70, 7, a, false);
      d.rect(26, 69, 3, 1, b); d.rect(35, 69, 3, 1, b);
      stitch(d, 27, 69, 2, a, true); stitch(d, 36, 69, 2, a, true);
    },
    boots: function (p, d, a, b) {
      var s = shade(a, -0.25);
      p.rect(25, 62, 6, 8, a); p.rect(33, 62, 6, 8, a);
      p.rect(24, 69, 7, 4, a); p.rect(33, 69, 7, 4, a);
      d.rect(25, 62, 6, 2, b); d.rect(33, 62, 6, 2, b);
      d.rect(24, 72, 7, 1, s); d.rect(33, 72, 7, 1, s);
    },
    maryjanes: function (p, d, a, b) {
      p.rect(24, 70, 7, 3, a); p.rect(33, 70, 7, 3, a);
      d.rect(25, 69, 5, 1, a); d.rect(34, 69, 5, 1, a);
      d.px(28, 70, b); d.px(37, 70, b);
      d.px(25, 71, shade(a, 0.5)); d.px(34, 71, shade(a, 0.5));
    },
    slippers: function (p, d, a, b) {
      p.round(23, 69, 9, 4, 1, a); p.round(32, 69, 9, 4, 1, a);
      p.rect(26, 67, 3, 2, b); p.rect(35, 67, 3, 2, b);
    },

    /* hats */
    beanie: function (p, d, a, b) {
      p.oval(29, 0, 6, 5, b);
      p.round(19, 4, 26, 10, 3, a);
      p.rect(19, 12, 26, 3, b);
      for (var x = 22; x < 44; x += 3) d.rect(x, 6, 1, 6, shade(a, -0.18));
    },
    cap: function (p, d, a, b) {
      p.round(20, 5, 24, 9, 3, a);
      p.rect(17, 13, 30, 2, shade(a, -0.2));
      d.rect(31, 4, 2, 1, b);
      d.rect(29, 8, 6, 3, b);
    },
    tophat: function (p, d, a, b) {
      p.rect(23, 0, 18, 11, a);
      p.rect(17, 11, 30, 2, a);
      d.rect(23, 8, 18, 2, b);
      d.rect(39, 0, 2, 8, shade(a, -0.25));
    },
    catears: function (p, d, a, b) {
      p.triUp(18, 2, 8, 9, a); p.triUp(38, 2, 8, 9, a);
      d.triUp(20, 6, 4, 5, b); d.triUp(40, 6, 4, 5, b);
      p.rect(20, 10, 24, 1, shade(a, -0.2));
    },
    witchhat: function (p, d, a, b) {
      p.triUp(24, 0, 16, 12, a);
      p.oval(13, 10, 38, 5, a);
      d.rect(25, 9, 14, 2, b);
      d.rect(30, 9, 4, 2, shade(b, -0.35));
    },
    flowercrown: function (p, d, a, b) {
      p.rect(20, 11, 24, 1, '#4f8a46');
      [19, 25, 31, 37, 42].forEach(function (x, i) {
        p.oval(x, 8, 5, 5, i % 2 ? b : a);
        d.px(x + 2, 10, '#fff2a8');
      });
    },
    bigbow: function (p, d, a, b) {
      p.round(36, 8, 7, 7, 2, a); p.round(44, 8, 7, 7, 2, a);
      p.rect(42, 10, 3, 3, shade(a, -0.3));
      d.rect(38, 10, 2, 1, b); d.rect(46, 10, 2, 1, b);
      d.rect(37, 9, 3, 1, shade(a, 0.35));
    },

    /* face */
    roundglasses: function (p, d, a, b) {
      [23, 34].forEach(function (x) {
        d.rect(x + 1, 20, 5, 1, a); d.rect(x + 1, 27, 5, 1, a);
        d.rect(x, 21, 1, 6, a); d.rect(x + 6, 21, 1, 6, a);
        d.px(x + 2, 22, 'rgba(255,255,255,0.8)');
      });
      d.rect(30, 22, 4, 1, a);
      d.rect(20, 21, 3, 1, a); d.rect(41, 21, 3, 1, a);
    },
    shades: function (p, d, a, b) {
      p.rect(23, 21, 7, 4, a); p.rect(34, 21, 7, 4, a);
      p.rect(30, 22, 4, 1, a);
      d.rect(24, 22, 2, 1, shade(a, 0.55)); d.rect(35, 22, 2, 1, shade(a, 0.55));
      d.rect(20, 21, 3, 1, INK); d.rect(41, 21, 3, 1, INK);
    },
    eyepatch: function (p, d, a, b) {
      d.rect(20, 18, 15, 1, INK);
      p.round(34, 20, 7, 7, 2, a);
      d.px(37, 23, b);
    },
    mask: function (p, d, a, b) {
      p.round(24, 26, 16, 7, 2, a);
      d.rect(26, 28, 12, 1, shade(a, -0.15)); d.rect(26, 30, 12, 1, shade(a, -0.15));
      d.rect(20, 25, 4, 1, b); d.rect(40, 25, 4, 1, b);
    },

    /* neck */
    scarf: function (p, d, a, b) {
      p.rect(23, 33, 18, 4, a);
      p.rect(34, 37, 5, 10, a);
      d.rect(27, 33, 1, 4, b); d.rect(33, 33, 1, 4, b);
      d.rect(34, 40, 5, 1, b); d.rect(34, 43, 5, 1, b);
    },
    bowtie: function (p, d, a, b) {
      p.rect(27, 35, 4, 4, a); p.rect(33, 35, 4, 4, a);
      p.rect(31, 36, 2, 2, shade(a, -0.3));
      d.px(28, 36, b); d.px(35, 36, b);
    },
    /* Fine cable on a droop, then a teardrop. The stone, when iced, sits in prongs. */
    pendant: function (p, d, a, b, item) {
      var metal = metalOf(item);
      var rows = METAL_ROWS[metal];
      var mid = drapeChain(p, d, item, { kind: 'cable', n: 7, x0: 24, x1: 40, y: 33, drop: 2 });
      metalLink(p, d, mid[0] - 2, mid[1] + 1, 5, 6, metal, false);
      d.px(mid[0], mid[1] + 7, rows[3]);
      d.px(mid[0] - 1, mid[1] + 2, '#ffffff');
      if (item && item.iced) seatStone(d, mid[0] - 1, mid[1] + 3, rows[1], 'prong');
    },
    choker: function (p, d, a, b) {
      p.rect(28, 34, 8, 2, a);
      p.rect(31, 36, 2, 2, b);
    },

    /* back */
    angelwings: function (p, d, a, b) {
      var s = shade(a, -0.15);
      var hi = shade(a, 0.28);
      p.round(14, 26, 12, 8, 2, a); p.round(38, 26, 12, 8, 2, a);
      p.round(8, 32, 18, 18, 3, a); p.round(38, 32, 18, 18, 3, a);
      for (var y = 36; y < 48; y += 4) { d.rect(10, y, 12, 1, s); d.rect(42, y, 12, 1, s); }
      d.rect(16, 28, 6, 1, hi); d.rect(40, 28, 6, 1, hi);
      d.rect(12, 34, 6, 1, b); d.rect(46, 34, 6, 1, b);
    },
    batwings: function (p, d, a, b) {
      for (var i = 0; i < 17; i++) {
        var top = 29 + Math.floor(i * 0.45);
        var bot = 50 - Math.floor(i * 0.35) - ((i % 6) === 5 ? 4 : 0);
        p.rect(28 - i, top, 1, bot - top, a);
        p.rect(35 + i, top, 1, bot - top, a);
      }
      d.rect(14, 32, 12, 1, b); d.rect(38, 32, 12, 1, b);
    },
    cape: function (p, d, a, b) {
      p.rect(17, 34, 30, 36, a);
      d.rect(19, 36, 6, 2, shade(a, 0.22));
      d.rect(17, 34, 2, 36, b); d.rect(45, 34, 2, 36, b);
      d.rect(17, 68, 30, 2, shade(a, -0.25));
    },
    fairywings: function (p, d, a, b) {
      var l = shade(a, 0.35);
      var hi = shade(a, 0.55);
      p.oval(8, 24, 18, 14, l); p.oval(12, 38, 14, 11, l);
      p.oval(38, 24, 18, 14, l); p.oval(38, 38, 14, 11, l);
      d.rect(12, 28, 8, 1, hi); d.rect(42, 28, 8, 1, hi);
      d.rect(14, 30, 8, 1, b); d.rect(42, 30, 8, 1, b);
      d.rect(16, 42, 6, 1, b); d.rect(42, 42, 6, 1, b);
    },

    /* held */
    balloon: function (p, d, a, b) {
      p.oval(44, 4, 12, 14, a);
      p.rect(48, 18, 2, 2, shade(a, -0.25));
      d.rect(46, 7, 2, 4, shade(a, 0.55));
      d.rect(49, 20, 1, 10, '#efe7f2');
      d.rect(46, 30, 1, 10, '#efe7f2');
      d.rect(42, 40, 1, 12, '#efe7f2');
    },
    wand: function (p, d, a, b) {
      p.rect(42, 26, 2, 28, '#8a5a3a');
      p.rect(39, 18, 2, 2, a); p.rect(38, 20, 10, 2, a);
      p.rect(39, 22, 8, 1, a); p.rect(39, 23, 2, 2, a); p.rect(45, 23, 2, 2, a);
      d.px(40, 20, shade(a, 0.6));
      d.px(49, 16, b); d.px(36, 18, b);
    },
    lollipop: function (p, d, a, b) {
      p.rect(42, 34, 2, 18, '#f4f0f6');
      p.oval(36, 20, 14, 14, a);
      d.rect(40, 24, 6, 1, b); d.rect(39, 25, 1, 5, b); d.rect(40, 30, 6, 1, b);
      d.rect(46, 25, 1, 4, b); d.rect(42, 26, 2, 2, b);
      d.rect(38, 22, 3, 2, shade(a, 0.4));
    },
    plushie: function (p, d, a, b) {
      p.rect(38, 34, 3, 3, a); p.rect(47, 34, 3, 3, a);
      p.round(37, 36, 13, 10, 2, a);
      p.round(38, 44, 11, 9, 2, a);
      d.px(41, 39, INK); d.px(46, 39, INK);
      d.rect(42, 41, 3, 2, b);
      d.rect(40, 46, 6, 4, shade(a, 0.25));
      d.rect(38, 37, 3, 2, shade(a, 0.35));
    },

    crop: function (p, d, a, b) {
      p.rect(25, 36, 14, 8, a);
      p.rect(22, 36, 3, 4, a); p.rect(39, 36, 3, 4, a);
      d.rect(25, 43, 14, 1, b);
      d.rect(37, 36, 2, 8, shade(a, -0.2));
      bust(d, a);
    },
    sailor: function (p, d, a, b) {
      items.tee(p, d, a, b);
      p.rect(24, 36, 16, 4, b);
      d.rect(31, 40, 2, 8, b);
      d.rect(29, 46, 6, 2, b);
      bust(d, a);
      waist(d, a);
    },
    tunic: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(23, 36, 18, 20, a);
      p.rect(20, 37, 4, 6, a); p.rect(40, 37, 4, 6, a);
      d.rect(23, 54, 18, 2, b);
      d.rect(30, 38, 4, 1, s);
      d.rect(39, 38, 2, 16, s);
    },
    dress: function (p, d, a, b) {
      var s = shade(a, -0.18);
      var i, e;
      p.rect(24, 36, 16, 10, a);
      p.rect(21, 37, 3, 5, a); p.rect(40, 37, 3, 5, a);
      for (i = 0; i < 18; i++) {
        e = Math.floor(i / 3);
        p.rect(23 - e, 46 + i, 18 + e * 2, 1, a);
      }
      d.rect(24, 36, 16, 2, b);
      d.rect(31, 40, 2, 4, b);
      d.rect(22, 62, 20, 2, b);
      d.rect(39, 38, 1, 8, s);
      bust(d, a);
      waist(d, a);
    },
    apron: function (p, d, a, b) {
      p.rect(26, 40, 12, 14, a);
      d.rect(28, 36, 2, 6, b); d.rect(34, 36, 2, 6, b);
      d.rect(26, 40, 12, 2, b);
      d.rect(30, 46, 4, 4, shade(a, -0.2));
    },
    kimono: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(18, 36, 6, 16, a); p.rect(40, 36, 6, 16, a);
      p.rect(22, 36, 20, 30, a);
      d.rect(30, 36, 4, 30, b);
      d.rect(22, 36, 20, 3, b);
      d.rect(18, 50, 6, 2, s); d.rect(40, 50, 6, 2, s);
      d.rect(40, 40, 2, 24, s);
    },
    varsity: function (p, d, a, b) {
      items.jacket(p, d, a, b);
      d.rect(20, 38, 3, 6, b); d.rect(41, 38, 3, 6, b);
      d.rect(25, 40, 5, 4, b);
    },
    leggings: function (p, d, a, b) {
      p.rect(23, 51, 8, 19, a); p.rect(33, 51, 8, 19, a);
      d.rect(23, 51, 8, 1, b); d.rect(33, 51, 8, 1, b);
      d.rect(30, 52, 1, 17, shade(a, -0.25)); d.rect(40, 52, 1, 17, shade(a, -0.25));
    },
    heels: function (p, d, a, b) {
      p.rect(25, 68, 5, 3, a); p.rect(34, 68, 5, 3, a);
      p.rect(24, 71, 7, 2, a); p.rect(33, 71, 7, 2, a);
      d.rect(29, 71, 1, 2, shade(a, -0.4)); d.rect(38, 71, 1, 2, shade(a, -0.4));
      d.px(26, 69, b); d.px(35, 69, b);
    },
    sandals: function (p, d, a, b) {
      p.rect(24, 71, 7, 2, a); p.rect(33, 71, 7, 2, a);
      d.rect(25, 68, 1, 4, b); d.rect(28, 68, 1, 4, b);
      d.rect(34, 68, 1, 4, b); d.rect(37, 68, 1, 4, b);
    },
    loafers: function (p, d, a, b) {
      p.round(23, 69, 8, 4, 1, a); p.round(33, 69, 8, 4, 1, a);
      d.rect(24, 69, 6, 1, b); d.rect(34, 69, 6, 1, b);
    },
    beret: function (p, d, a, b) {
      p.oval(18, 6, 28, 8, a);
      p.rect(30, 4, 6, 3, shade(a, -0.15));
      d.px(34, 8, b);
    },
    crown: function (p, d, a, b) {
      p.rect(20, 8, 24, 6, a);
      p.rect(20, 4, 4, 5, a); p.rect(30, 2, 4, 7, a); p.rect(40, 4, 4, 5, a);
      d.px(22, 10, b); d.px(32, 10, b); d.px(42, 10, b);
    },
    bunnyears: function (p, d, a, b) {
      p.round(20, 0, 6, 14, 2, a); p.round(38, 0, 6, 14, 2, a);
      d.round(22, 3, 2, 8, 1, b); d.round(40, 3, 2, 8, 1, b);
    },
    horns: function (p, d, a, b) {
      p.rect(20, 8, 4, 4, a); p.rect(21, 5, 3, 3, a); p.rect(22, 3, 2, 2, a);
      p.rect(40, 8, 4, 4, a); p.rect(40, 5, 3, 3, a); p.rect(40, 3, 2, 2, a);
      d.px(22, 4, b); d.px(41, 4, b);
    },
    sunhat: function (p, d, a, b) {
      p.oval(16, 8, 32, 8, a);
      p.rect(14, 14, 36, 2, shade(a, -0.2));
      d.rect(28, 10, 8, 2, b);
    },
    headphones: function (p, d, a, b) {
      p.rect(16, 19, 5, 9, a); p.rect(43, 19, 5, 9, a);
      p.rect(19, 7, 26, 3, a);
      d.rect(17, 21, 3, 4, b); d.rect(44, 21, 3, 4, b);
      d.rect(22, 7, 8, 1, shade(a, 0.4));
    },
    halo: function (p, d, a, b) {
      p.rect(22, 2, 20, 2, a);
      p.rect(20, 3, 2, 2, a); p.rect(42, 3, 2, 2, a);
      d.rect(26, 2, 6, 1, b);
    },
    piratehat: function (p, d, a, b) {
      p.rect(16, 10, 32, 3, a);
      p.triUp(22, 2, 20, 10, a);
      d.rect(30, 6, 4, 4, b);
      d.px(31, 7, '#ffffff');
    },
    daisy: function (p, d, a, b) {
      p.oval(38, 8, 8, 8, a);
      d.oval(40, 10, 4, 4, b);
      p.rect(41, 15, 2, 2, '#4f8a46');
      d.px(39, 10, shade(a, 0.45));
    },
    freckles: function (p, d, a, b) {
      d.px(24, 27, a); d.px(26, 28, a); d.px(23, 29, a);
      d.px(39, 27, a); d.px(41, 28, a); d.px(40, 29, a);
    },
    blushstick: function (p, d, a, b) {
      d.rect(22, 26, 4, 2, a); d.rect(38, 26, 4, 2, a);
      d.px(24, 26, b); d.px(39, 26, b);
    },
    /* Drop: post, two links turned against each other, then a pear. */
    earrings: function (p, d, a, b, item) {
      function side(x) {
        d.px(x, 23, shade(a, 0.5));
        d.rect(x, 24, 1, 2, a);
        d.px(x - 1, 26, a);
        d.rect(x, 26, 1, 2, shade(a, -0.25));
        d.px(x - 1, 28, a);
        d.px(x, 28, shade(a, 0.45));
        d.px(x + 1, 28, a);
        d.px(x, 29, shade(a, -0.35));
        if (item && item.iced) seatStone(d, x - 1, 28, a, 'prong');
      }
      side(17);
      side(46);
    },
    monocle: function (p, d, a, b) {
      d.rect(35, 20, 6, 1, a); d.rect(35, 26, 6, 1, a);
      d.rect(34, 21, 1, 5, a); d.rect(41, 21, 1, 5, a);
      d.rect(41, 23, 4, 1, a);
      d.px(36, 21, b);
    },
    necktie: function (p, d, a, b) {
      p.rect(29, 35, 6, 3, a);
      p.rect(30, 38, 4, 6, a);
      p.rect(31, 44, 2, 3, a);
      d.rect(31, 36, 2, 1, b);
    },
    pearls: function (p, d, a, b) {
      var x;
      for (x = 27; x <= 36; x += 3) d.oval(x, 35, 3, 3, a);
      d.oval(31, 39, 3, 3, b);
    },
    lei: function (p, d, a, b) {
      [26, 29, 32, 35, 38].forEach(function (x, i) {
        p.oval(x, 34, 4, 4, i % 2 ? a : b);
      });
      d.px(28, 35, '#fff2a8'); d.px(34, 35, '#fff2a8');
    },
    /* Cable droop and a round medal. Inner ring and a bar, not a pendant drop. */
    medal: function (p, d, a, b, item) {
      var metal = metalOf(item);
      var rows = METAL_ROWS[metal];
      var mid = drapeChain(p, d, item, { kind: 'cable', n: 7, x0: 24, x1: 40, y: 33, drop: 2 });
      p.oval(mid[0] - 3, mid[1] + 1, 7, 7, rows[1]);
      d.oval(mid[0] - 1, mid[1] + 3, 3, 3, rows[0]);
      d.rect(mid[0] - 2, mid[1] + 4, 5, 1, rows[2]);
      d.px(mid[0] - 2, mid[1] + 2, '#ffffff');
      if (item && item.iced) seatStone(d, mid[0] - 1, mid[1] + 3, rows[1], 'bezel');
    },
    backpack: function (p, d, a, b) {
      p.round(14, 36, 10, 16, 2, a);
      p.round(40, 36, 10, 16, 2, a);
      p.rect(20, 32, 5, 8, a);
      p.rect(39, 32, 5, 8, a);
      d.rect(16, 38, 3, 2, shade(a, 0.3));
      d.rect(16, 42, 4, 3, b);
      d.rect(44, 42, 4, 3, b);
    },
    foxtail: function (p, d, a, b) {
      p.round(18, 50, 12, 8, 2, a);
      p.round(8, 54, 12, 16, 3, a);
      p.oval(9, 66, 8, 8, a);
      d.oval(10, 68, 6, 5, b);
      d.rect(20, 51, 4, 2, shade(a, 0.3));
    },
    satchel: function (p, d, a, b) {
      d.rect(40, 34, 3, 12, shade(a, -0.3));
      p.round(42, 44, 14, 12, 2, a);
      d.rect(46, 48, 8, 2, b);
      d.rect(44, 45, 3, 3, shade(a, 0.3));
    },
    parasol: function (p, d, a, b) {
      p.oval(32, 12, 22, 10, a);
      p.rect(42, 21, 2, 31, '#8a5a3a');
      d.rect(36, 14, 6, 2, b);
      d.rect(46, 14, 6, 2, shade(a, -0.25));
      d.rect(34, 13, 4, 1, shade(a, 0.4));
    },
    sword: function (p, d, a, b) {
      p.rect(43, 14, 3, 34, '#d7dbe6');
      d.rect(43, 16, 1, 28, '#ffffff');
      p.rect(39, 47, 11, 3, a);
      p.rect(42, 50, 4, 5, b);
      d.px(44, 14, a);
    },
    book: function (p, d, a, b) {
      p.rect(36, 38, 14, 15, a);
      d.rect(36, 38, 2, 15, shade(a, -0.3));
      d.rect(38, 39, 4, 1, shade(a, 0.35));
      d.rect(40, 42, 8, 1, b);
      d.rect(40, 45, 7, 1, b);
      d.rect(40, 48, 6, 1, b);
    },
    bouquet: function (p, d, a, b) {
      p.rect(42, 38, 2, 14, '#4f8a46');
      p.oval(36, 26, 7, 7, a); p.oval(42, 24, 7, 7, b); p.oval(40, 30, 7, 7, a);
      d.px(39, 28, '#fff2a8'); d.px(45, 27, '#fff2a8');
    },
    coffee: function (p, d, a, b) {
      p.round(37, 40, 10, 13, 2, a);
      p.rect(47, 43, 3, 4, a);
      d.rect(39, 38, 6, 2, b);
      d.rect(38, 41, 3, 1, shade(a, 0.4));
      d.rect(40, 35, 1, 3, shade(b, 0.4));
      d.rect(43, 34, 1, 3, shade(b, 0.4));
    },
    camera: function (p, d, a, b) {
      p.round(36, 40, 16, 13, 2, a);
      p.oval(40, 42, 8, 8, b);
      d.oval(42, 44, 4, 4, '#9fd0e8');
      p.rect(40, 38, 6, 3, shade(a, -0.2));
      d.rect(37, 41, 3, 2, shade(a, 0.35));
    },
    tracksuit: function (p, d, a, b) {
      var s = shade(a, -0.22);
      p.rect(24, 36, 16, 16, a);
      p.rect(20, 37, 4, 13, a); p.rect(40, 37, 4, 13, a);
      d.rect(21, 38, 2, 12, b); d.rect(41, 38, 2, 12, b);
      d.rect(24, 50, 16, 2, s);
      d.rect(30, 40, 4, 8, s);
      d.px(31, 42, b); d.px(32, 45, b);
    },
    bandana: function (p, d, a, b) {
      p.rect(20, 16, 24, 6, a);
      p.rect(18, 17, 3, 8, a);
      p.rect(16, 22, 6, 5, a);
      d.rect(22, 16, 20, 2, shade(a, 0.25));
      d.rect(28, 19, 8, 2, b);
    },
    grillz: function (p, d, a, b) {
      d.rect(27, 29, 10, 3, a);
      d.px(28, 29, b); d.px(31, 29, b); d.px(34, 29, b);
      d.px(29, 31, shade(a, 0.5)); d.px(32, 31, shade(a, 0.5));
    },
    /* Curb: flattened ovals, each one turned from the last, hanging in a droop. */
    goldchain: function (p, d, a, b, item) {
      var metal = metalOf(item);
      var mid = drapeChain(p, d, item, { kind: 'curb', n: 7, x0: 23, x1: 40, y: 33, drop: 3 });
      metalLink(p, d, mid[0] - 1, mid[1] + 2, 3, 2, metal, !!(item && item.iced));
    },
    knuckles: function (p, d, a, b) {
      p.rect(38, 48, 8, 5, a);
      d.rect(38, 47, 2, 2, b); d.rect(41, 47, 2, 2, b); d.rect(44, 47, 2, 2, b);
      d.rect(39, 49, 3, 1, shade(a, 0.4));
      d.rect(40, 51, 5, 1, shade(a, -0.3));
    },
    switchblade: function (p, d, a, b) {
      p.rect(44, 30, 2, 20, '#d7dbe6');
      d.rect(44, 32, 1, 14, '#ffffff');
      p.rect(40, 49, 7, 6, a);
      d.rect(41, 50, 4, 1, b);
      d.rect(41, 50, 2, 1, shade(a, 0.35));
    },
    pistol: function (p, d, a, b) {
      p.rect(41, 49, 4, 6, shade(a, -0.25));
      p.rect(43, 46, 14, 4, a);
      d.rect(44, 47, 8, 1, shade(a, 0.4));
      d.rect(54, 47, 3, 2, b);
      d.rect(42, 50, 2, 1, shade(a, 0.25));
    },
    machete: function (p, d, a, b) {
      p.rect(44, 22, 4, 28, '#c8d0d8');
      d.rect(44, 24, 1, 22, '#ffffff');
      p.rect(40, 49, 8, 6, a);
      d.rect(41, 50, 4, 1, b);
      d.rect(41, 50, 2, 1, shade(a, 0.3));
    },

    bomber: function (p, d, a, b) {
      items.jacket(p, d, a, b);
      p.rect(19, 48, 5, 3, shade(a, -0.15));
      p.rect(24, 50, 16, 3, shade(a, -0.15));
      p.rect(40, 48, 5, 3, shade(a, -0.15));
      d.rect(24, 36, 16, 3, b);
      d.rect(20, 49, 3, 1, b);
      d.rect(41, 49, 3, 1, b);
    },
    trackpants: function (p, d, a, b) {
      p.rect(24, 50, 7, 20, a);
      p.rect(33, 50, 7, 20, a);
      d.rect(24, 50, 7, 2, b);
      d.rect(33, 50, 7, 2, b);
      d.rect(24, 52, 2, 16, b);
      d.rect(38, 52, 2, 16, b);
    },
    hightops: function (p, d, a, b) {
      p.rect(24, 66, 7, 7, a);
      p.rect(33, 66, 7, 7, a);
      d.rect(24, 68, 7, 2, b);
      d.rect(33, 68, 7, 2, b);
      d.rect(26, 66, 2, 2, '#f4f0f6');
      d.rect(35, 66, 2, 2, '#f4f0f6');
    },
    bucket: function (p, d, a, b) {
      p.round(20, 4, 24, 10, 2, a);
      p.oval(14, 11, 36, 7, a);
      d.rect(22, 7, 8, 2, b);
      d.rect(18, 12, 8, 1, shade(a, 0.35));
    },
    cigar: function (p, d, a, b) {
      gripLips(d);
      p.rect(34, 29, 10, 2, a);
      d.rect(34, 29, 7, 1, shade(a, 0.28));
      d.rect(37, 30, 3, 1, b);
      d.rect(42, 29, 2, 2, '#efe7d2');
      ember(d, 44, 28);
    },
    cigarette: function (p, d, a, b) {
      gripLips(d);
      p.rect(34, 29, 10, 1, '#f4f0e8');
      d.rect(34, 29, 2, 1, a);
      d.px(35, 29, b);
      ember(d, 44, 28);
    },
    pipe: function (p, d, a, b) {
      gripLips(d);
      p.rect(34, 29, 6, 2, a);
      p.round(39, 25, 5, 5, 1, shade(a, -0.2));
      d.rect(40, 26, 3, 2, '#2a1810');
      d.px(41, 26, b);
      ember(d, 42, 24);
    },
    blunt: function (p, d, a, b) {
      gripLips(d);
      p.rect(34, 29, 9, 2, a);
      d.rect(35, 29, 6, 1, shade(a, 0.22));
      d.px(36, 30, b);
      d.px(39, 30, b);
      d.px(43, 28, '#ffaa44');
      d.px(44, 26, '#d8d4d0');
      d.px(45, 24, '#ece8e4');
    },
    joint: function (p, d, a, b) {
      gripLips(d);
      p.rect(34, 29, 9, 1, '#f3efe4');
      d.rect(34, 29, 2, 1, a);
      d.px(36, 29, b);
      d.px(42, 29, shade(a, -0.35));
      ember(d, 43, 28);
    },
    cigarillo: function (p, d, a, b) {
      gripLips(d);
      p.rect(34, 29, 8, 2, a);
      d.rect(34, 29, 5, 1, shade(a, 0.25));
      d.rect(40, 29, 2, 2, '#efe7d2');
      ember(d, 42, 28);
    },
    crackpipe: function (p, d, a, b) {
      gripLips(d);
      p.rect(34, 29, 8, 1, '#d7e6f2');
      d.rect(35, 29, 6, 1, '#ffffff');
      p.rect(41, 28, 3, 3, a);
      d.px(42, 28, b);
      d.px(42, 29, '#c9a24a');
      ember(d, 43, 27);
    },
    methpipe: function (p, d, a, b) {
      gripLips(d);
      p.rect(34, 29, 8, 1, '#e7f3fb');
      d.rect(35, 29, 6, 1, '#ffffff');
      p.oval(41, 25, 6, 6, '#d4e6f4');
      d.oval(42, 26, 3, 3, a);
      d.px(43, 27, b);
      d.px(44, 26, '#ffffff');
      ember(d, 46, 25);
    },
    vape: function (p, d, a, b) {
      gripLips(d);
      p.rect(34, 28, 2, 3, shade(a, -0.25));
      p.rect(36, 29, 8, 2, a);
      d.rect(36, 29, 6, 1, shade(a, 0.4));
      d.px(42, 29, b);
      d.px(44, 27, '#d8dce4');
      d.px(45, 25, '#f4f6fa');
    },
    whiskey: function (p, d, a, b) {
      p.round(37, 40, 12, 13, 2, a);
      d.rect(39, 46, 8, 5, b);
      d.rect(38, 41, 5, 1, shade(a, 0.45));
      d.rect(38, 38, 10, 2, shade(a, 0.2));
    },
    pinstripe: function (p, d, a, b) {
      items.jacket(p, d, a, b);
      var x;
      for (x = 25; x < 40; x += 3) d.rect(x, 38, 1, 14, b);
    },
    trench: function (p, d, a, b) {
      var s = shade(a, -0.22);
      p.rect(18, 36, 6, 16, a);
      p.rect(40, 36, 6, 16, a);
      p.rect(22, 36, 20, 34, a);
      d.rect(22, 36, 20, 4, s);
      p.rect(22, 50, 20, 3, b);
      d.rect(30, 49, 4, 5, shade(b, -0.3));
      d.rect(40, 40, 2, 28, s);
      d.rect(18, 50, 6, 2, s);
      d.rect(40, 50, 6, 2, s);
    },
    slacks: function (p, d, a, b) {
      p.rect(24, 50, 7, 20, a);
      p.rect(33, 50, 7, 20, a);
      d.rect(27, 52, 1, 16, shade(a, 0.28));
      d.rect(36, 52, 1, 16, shade(a, 0.28));
      d.rect(24, 50, 16, 2, b);
    },
    oxfords: function (p, d, a, b) {
      p.round(23, 68, 8, 5, 1, a);
      p.round(33, 68, 8, 5, 1, a);
      d.rect(24, 70, 6, 1, b);
      d.rect(34, 70, 6, 1, b);
    },
    fedora: function (p, d, a, b) {
      p.round(22, 3, 20, 10, 2, a);
      p.oval(15, 11, 34, 6, a);
      d.rect(22, 10, 20, 2, b);
      d.rect(28, 4, 8, 1, shade(a, 0.35));
    },
    briefcase: function (p, d, a, b) {
      p.rect(40, 49, 8, 3, shade(a, -0.15));
      p.round(44, 52, 14, 12, 2, a);
      d.rect(49, 56, 4, 2, b);
      d.rect(45, 53, 2, 6, shade(a, 0.28));
    },
    /* Left wrist: arm is x20-23, fist starts at y49. */
    /* Tennis: small links on the left wrist, a pronged stone on every other link. */
    tennis: function (p, d, a, b) {
      var i, x;
      for (i = 0; i < 4; i++) {
        x = 19 + i;
        if (i % 2) d.rect(x, 47, 1, 2, shade(a, -0.2));
        else d.rect(x, 47, 1, 1, a);
        d.px(x, 47, i % 2 ? shade(a, -0.3) : shade(a, 0.45));
      }
      seatStone(d, 20, 46, a, 'prong');
      d.px(22, 47, b);
    },
    /* Stud: four prongs and a stone. The shadow sits on the stone's lower-right. */
    studs: function (p, d, a, b) {
      seatStone(d, 16, 24, a, 'prong');
      seatStone(d, 45, 24, a, 'prong');
      d.px(16, 24, b);
      d.px(45, 24, b);
    },
    /* Pocket watch: bow, round case, crown, hands. Glint is the upper-left of the glass. */
    pocketwatch: function (p, d, a, b) {
      d.rect(41, 42, 3, 1, shade(a, -0.3));
      d.rect(42, 43, 1, 3, b);
      p.oval(37, 46, 10, 10, a);
      d.oval(39, 48, 6, 6, shade(a, 0.35));
      d.oval(40, 49, 4, 4, '#f4f1ea');
      d.rect(41, 50, 1, 2, INK);
      d.rect(41, 51, 2, 1, INK);
      d.px(46, 50, shade(a, 0.2));
      d.px(39, 48, shade(a, 0.6));
      d.px(44, 54, shade(a, -0.4));
    },
    /* Beads on a drooping cord, tiny links turned between them, cross under the centre. */
    rosary: function (p, d, a, b, item) {
      var metal = metalOf(item);
      var rows = METAL_ROWS[metal];
      var iced = !!(item && item.iced);
      var n = 7;
      var i, t, xy, mid;
      for (i = 0; i < n; i++) {
        t = (i + 0.5) / n;
        xy = droopXY(24, 40, 33, 3, t);
        if (i % 2) metalLink(p, d, xy[0], xy[1] - 1, 1, 3, metal, false);
        else metalLink(p, d, xy[0] - 1, xy[1], 3, 1, metal, false);
        d.oval(xy[0] - 1, xy[1] - 1, 3, 3, i % 3 === 2 ? rows[2] : rows[1]);
        if (iced && i % 2 === 0) d.px(xy[0] - 1, xy[1] - 1, '#ffffff');
      }
      mid = droopXY(24, 40, 33, 3, 0.5);
      metalLink(p, d, mid[0], mid[1] + 3, 1, 5, metal, false);
      metalLink(p, d, mid[0] - 2, mid[1] + 5, 5, 1, metal, iced);
    },
    balaclava: function (p, d, a, b) {
      p.rect(19, 11, 26, 8, a);
      p.rect(19, 19, 4, 8, a);
      p.rect(41, 19, 4, 8, a);
      p.round(22, 27, 20, 8, 2, a);
      d.rect(22, 13, 12, 1, b);
      d.rect(22, 27, 20, 1, shade(a, -0.25));
    },
    holster: function (p, d, a, b) {
      d.rect(22, 34, 3, 8, a);
      d.rect(22, 40, 8, 2, a);
      p.rect(24, 41, 7, 11, a);
      d.rect(26, 39, 3, 4, '#c8c8d0');
      d.px(27, 45, b);
      d.rect(25, 42, 2, 2, shade(a, 0.3));
    },
    /* Ball-chain droop and two offset tags. The hole is the dark pixel near the top. */
    dogtags: function (p, d, a, b, item) {
      var metal = metalOf(item);
      var iced = !!(item && item.iced);
      var mid = drapeChain(p, d, item, { kind: 'cable', n: 8, x0: 24, x1: 40, y: 33, drop: 2 });
      metalLink(p, d, mid[0] - 5, mid[1] + 2, 5, 7, metal, iced);
      metalLink(p, d, mid[0] - 1, mid[1] + 4, 5, 7, metal, iced);
      d.px(mid[0] - 3, mid[1] + 3, '#1a1a1a');
      d.px(mid[0] + 1, mid[1] + 5, '#1a1a1a');
      d.px(mid[0] - 4, mid[1] + 3, '#ffffff');
      d.px(mid[0], mid[1] + 5, '#ffffff');
    },
    duffel: function (p, d, a, b) {
      p.rect(18, 32, 4, 14, shade(a, -0.25));
      p.round(4, 44, 20, 12, 2, a);
      d.rect(6, 42, 14, 2, b);
      d.rect(8, 46, 6, 2, shade(a, 0.3));
      d.rect(6, 45, 4, 2, shade(a, 0.25));
    },
    gloves: function (p, d, a, b) {
      p.round(18, 49, 6, 6, 1, a);
      p.round(39, 49, 6, 6, 1, a);
      d.rect(18, 49, 6, 1, b);
      d.rect(39, 49, 6, 1, b);
      d.rect(19, 50, 2, 1, shade(a, 0.35));
      d.rect(40, 50, 2, 1, shade(a, 0.35));
    },
    katana: function (p, d, a, b) {
      p.rect(44, 8, 2, 40, '#d7dbe6');
      d.rect(44, 10, 1, 34, '#ffffff');
      p.rect(40, 47, 10, 3, a);
      p.rect(42, 50, 4, 5, shade(a, -0.2));
      d.rect(41, 48, 8, 1, b);
    },
    rifle: function (p, d, a, b) {
      p.rect(32, 42, 10, 6, shade(a, -0.3));
      p.rect(40, 44, 12, 4, a);
      p.rect(52, 43, 10, 3, a);
      d.rect(58, 42, 5, 2, b);
      p.rect(42, 48, 4, 6, shade(a, -0.25));
      d.rect(41, 45, 6, 1, shade(a, 0.35));
      d.rect(46, 45, 2, 2, '#c8c8d0');
    },
    smg: function (p, d, a, b) {
      p.rect(44, 45, 14, 4, a);
      p.rect(41, 48, 4, 6, shade(a, -0.25));
      p.rect(46, 49, 4, 5, shade(a, -0.15));
      p.rect(52, 42, 4, 4, b);
      d.rect(45, 46, 8, 1, shade(a, 0.35));
      d.rect(56, 46, 3, 2, shade(a, -0.3));
    },
    nosering: function (p, d, a, b) {
      d.oval(30, 26, 4, 3, a);
      d.px(31, 28, b);
    },
    /* Lip hoop: a small ring on the lower lip. Catchlight is the upper-left pixel. */
    lipring: function (p, d, a, b) {
      d.oval(32, 30, 4, 3, a);
      d.px(33, 30, shade(a, 0.55));
      d.px(34, 32, shade(a, -0.45));
      d.px(33, 31, b);
    },
    /* Right wrist: arm is x40-43. The case stays above the fist at y49.
       Strap, lugs, crown at 3 o'clock, glass glint top-left. */
    wristwatch: function (p, d, a, b) {
      p.rect(40, 47, 4, 2, shade(a, -0.4));
      d.px(40, 47, shade(a, 0.35));
      p.round(40, 44, 5, 5, 2, a);
      d.oval(41, 45, 3, 3, '#f7f4ee');
      d.px(42, 45, INK);
      d.px(42, 46, INK);
      d.px(43, 46, INK);
      d.px(45, 46, shade(a, 0.3));
      d.px(40, 44, b);
      d.px(44, 48, shade(a, -0.45));
    },
    divewatch: function (p, d, a, b) {
      p.rect(40, 47, 4, 2, shade(a, -0.5));
      p.round(39, 44, 6, 5, 1, a);
      d.rect(40, 45, 4, 3, '#0e1824');
      d.px(39, 44, shade(a, 0.45));
      d.px(44, 44, shade(a, -0.2));
      d.px(39, 48, shade(a, -0.35));
      d.px(44, 48, shade(a, -0.45));
      d.px(41, 45, b);
      d.px(42, 46, b);
      d.px(45, 46, a);
    },
    lcdwatch: function (p, d, a, b) {
      p.rect(40, 47, 4, 2, shade(a, -0.4));
      p.rect(39, 44, 6, 4, a);
      d.rect(40, 45, 4, 2, '#10261c');
      d.px(40, 45, '#7dffb0');
      d.px(42, 45, '#7dffb0');
      d.px(43, 46, '#3a8f5a');
      d.px(45, 45, shade(a, 0.35));
      d.px(39, 44, b);
      d.px(44, 47, shade(a, -0.4));
    },
    /* Signet: a band and a raised table. The table's lower-right is the shade. */
    signetring: function (p, d, a, b, item) {
      d.rect(42, 53, 3, 1, shade(a, -0.35));
      d.rect(43, 51, 3, 2, a);
      d.px(43, 51, shade(a, 0.5));
      d.px(45, 52, shade(a, -0.4));
      d.px(44, 51, b);
      if (item && item.iced) seatStone(d, 43, 51, a, 'bezel');
    },
    /* Anklet: tiny links over the left ankle, alternating flat and turned. */
    anklet: function (p, d, a, b) {
      var i, xy;
      for (i = 0; i < 5; i++) {
        xy = droopXY(25, 31, 68, 1, (i + 0.5) / 5);
        if (i % 2) d.rect(xy[0], xy[1], 1, 2, shade(a, -0.25));
        else d.rect(xy[0], xy[1], 2, 1, a);
        d.px(xy[0], xy[1], i % 2 ? shade(a, -0.2) : shade(a, 0.45));
      }
      d.px(27, 68, b);
    },
    /* Chain belt: links around the waist, not a neck chain. Shallow hang between them. */
    chainbelt: function (p, d, a, b) {
      var i, xy, w, h;
      for (i = 0; i < 7; i++) {
        xy = droopXY(24, 40, 50, 1, (i + 0.5) / 7);
        if (i % 2) { w = 2; h = 3; }
        else { w = 3; h = 2; }
        p.rect(xy[0] - 1, xy[1], w, h, a);
        d.px(xy[0], xy[1], shade(a, 0.4));
      }
      d.rect(30, 50, 2, 2, b);
    },
    armband: function (p, d, a, b) {
      p.rect(40, 38, 4, 3, a);
      d.rect(40, 39, 4, 1, b);
    },
    visor: function (p, d, a, b) {
      p.rect(18, 16, 28, 3, a);
      p.rect(18, 19, 6, 2, shade(a, -0.2));
      d.rect(22, 17, 16, 1, b);
    },
    pauldron: function (p, d, a, b) {
      p.round(16, 33, 10, 8, 2, a);
      d.rect(18, 35, 6, 2, b);
      d.px(20, 34, shade(a, 0.4));
    },
    kneestrap: function (p, d, a, b) {
      p.rect(25, 58, 6, 3, a);
      d.rect(26, 59, 3, 1, b);
    },
    suspenders: function (p, d, a, b) {
      p.rect(26, 34, 12, 3, a);
      p.rect(26, 36, 3, 16, a);
      p.rect(35, 36, 3, 16, a);
      d.rect(26, 50, 3, 2, b);
      d.rect(35, 50, 3, 2, b);
    },
    bandolier: function (p, d, a, b) {
      p.rect(26, 36, 4, 4, a);
      p.rect(29, 40, 4, 4, a);
      p.rect(32, 44, 4, 4, a);
      p.rect(35, 48, 4, 4, a);
      d.px(27, 37, b);
      d.px(30, 41, b);
      d.px(33, 45, b);
      d.px(36, 49, b);
    },
    spurs: function (p, d, a, b) {
      d.rect(22, 70, 3, 2, a);
      d.rect(39, 70, 3, 2, a);
      d.px(21, 71, b);
      d.px(42, 71, b);
    },
    scar: function (p, d, a, b) {
      d.rect(38, 18, 1, 2, a);
      d.rect(39, 20, 1, 2, a);
      d.rect(40, 22, 1, 2, a);
      d.px(39, 19, b);
    },
    /* Ankle cuffs sit just above the shoe and over a pant hem. */
    socks: function (p, d, a, b) {
      p.rect(25, 66, 6, 4, a);
      p.rect(33, 66, 6, 4, a);
      d.rect(25, 66, 6, 1, b);
      d.rect(33, 66, 6, 1, b);
      d.rect(25, 67, 1, 2, shade(a, 0.3));
      d.rect(33, 67, 1, 2, shade(a, 0.3));
    },
    /* One thigh, clear of the knee strap at y58 and the belt at y50. */
    garter: function (p, d, a, b) {
      p.rect(25, 54, 6, 2, a);
      d.rect(27, 54, 2, 2, b);
    },
    kneepad: function (p, d, a, b) {
      p.round(24, 56, 8, 6, 1, a);
      d.rect(25, 58, 6, 1, b);
    },
    /* Above the eyes (y21) and under the hat line. */
    browbar: function (p, d, a, b) {
      d.rect(26, 18, 12, 1, a);
      d.px(26, 18, b);
      d.px(37, 18, b);
    },
    /* Hoop: a ring with a dark opening, hinge at the lobe, highlight on the upper-left rim. */
    hoops: function (p, d, a, b) {
      function hoop(x) {
        d.oval(x, 23, 6, 7, a);
        d.oval(x + 1, 24, 4, 4, '#1a120e');
        d.px(x + 1, 24, shade(a, 0.55));
        d.px(x + 4, 28, shade(a, -0.4));
        d.px(x + 2, 23, b);
      }
      hoop(14);
      hoop(43);
    },
    /* Left chest, on top of a jacket. */
    lapel: function (p, d, a, b) {
      p.rect(26, 40, 3, 3, a);
      d.px(27, 41, b);
    },
    /* Left arm. The arm band stays on the right arm. */
    armlet: function (p, d, a, b) {
      p.rect(20, 39, 4, 3, a);
      d.rect(20, 40, 4, 1, b);
    },
    /* Female silk cut. Sits on the same torso anchors as a tee. */
    gown: function (p, d, a, b) {
      var s = shade(a, -0.22);
      var i;
      var e;
      p.rect(27, 36, 10, 6, a);
      d.rect(29, 36, 2, 3, b); d.rect(33, 36, 2, 3, b);
      for (i = 0; i < 28; i++) {
        e = i < 6 ? 0 : Math.floor((i - 6) / 6);
        p.rect(26 - e, 42 + i, 12 + e * 2, 1, a);
      }
      d.rect(31, 44, 2, 18, b);
      d.rect(36, 48, 1, 14, s);
      bust(d, a);
    },
    stilettos: function (p, d, a, b) {
      p.rect(25, 70, 6, 2, a); p.rect(34, 70, 6, 2, a);
      p.rect(30, 71, 2, 2, a); p.rect(39, 71, 2, 2, a);
      d.rect(26, 69, 4, 1, b); d.rect(35, 69, 4, 1, b);
      d.px(31, 72, shade(a, -0.45)); d.px(40, 72, shade(a, -0.45));
    },
    fascinator: function (p, d, a, b) {
      p.oval(32, 6, 12, 6, a);
      d.rect(34, 7, 4, 1, shade(a, 0.35));
      p.rect(42, 8, 6, 2, b);
      p.rect(46, 6, 2, 3, shade(b, -0.25));
    },
    /* Female alley cover. A sheer fall from the brow to the mouth. */
    veil: function (p, d, a, b) {
      var y;
      d.rect(22, 18, 20, 1, a);
      for (y = 20; y < 32; y += 2) d.rect(23, y, 18, 1, a);
      d.rect(24, 24, 16, 1, b);
    },
    /* Rope: small round links, every other one dropped a pixel so the pair twists. */
    ropechain: function (p, d, a, b, item) {
      drapeChain(p, d, item, { kind: 'rope', n: 9, x0: 23, x1: 40, y: 33, drop: 2 });
    },
    /* Cuban: wide plates, turned links between them, one heavier link at the bottom. */
    cuban: function (p, d, a, b, item) {
      var metal = metalOf(item);
      var mid = drapeChain(p, d, item, { kind: 'cuban', n: 5, x0: 22, x1: 41, y: 33, drop: 2 });
      metalLink(p, d, mid[0] - 2, mid[1] + 2, 5, 3, metal, !!(item && item.iced));
    },
    /* Figaro: one long link, then two short links stood on end. Repeats along the droop. */
    figaro: function (p, d, a, b, item) {
      var metal = metalOf(item);
      var mid = drapeChain(p, d, item, { kind: 'figaro', n: 6, x0: 22, x1: 41, y: 33, drop: 2 });
      metalLink(p, d, mid[0], mid[1] + 2, 2, 4, metal, !!(item && item.iced));
    },
    /* Box: square face, then the next link edge-on, with a small square drop. */
    boxchain: function (p, d, a, b, item) {
      var metal = metalOf(item);
      var mid = drapeChain(p, d, item, { kind: 'box', n: 7, x0: 23, x1: 40, y: 33, drop: 2 });
      metalLink(p, d, mid[0] - 1, mid[1] + 2, 3, 3, metal, !!(item && item.iced));
    },
    /* Huggie: thick tube hugging the lobe, small opening, highlight on the upper-left rim. */
    huggies: function (p, d, a, b) {
      function hug(x) {
        d.oval(x, 23, 5, 6, a);
        d.oval(x + 1, 24, 3, 3, '#1a120e');
        d.px(x + 1, 24, shade(a, 0.5));
        d.px(x + 3, 27, shade(a, -0.4));
        d.px(x + 1, 24, b);
      }
      hug(15);
      hug(44);
    },
    /* Dangler: post, three links that alternate, teardrop charm. Charm highlight is top-left. */
    danglers: function (p, d, a, b, item) {
      function side(x) {
        d.px(x, 23, shade(a, 0.5));
        d.rect(x, 24, 1, 2, a);
        d.px(x - 1, 26, shade(a, -0.15));
        d.rect(x, 26, 1, 2, a);
        d.oval(x - 1, 28, 3, 4, a);
        d.px(x - 1, 28, shade(a, 0.5));
        d.px(x, 31, shade(a, -0.35));
        if (item && item.iced) seatStone(d, x - 1, 29, a, 'prong');
        else d.px(x - 1, 28, b);
      }
      side(17);
      side(46);
    },
    /* Gauge: round plug, metal rim, dark tunnel. Rim catchlight is top-left. */
    gauges: function (p, d, a, b) {
      function plug(x) {
        d.oval(x + 1, 24, 5, 5, shade(a, -0.4));
        d.oval(x, 23, 5, 5, a);
        d.oval(x + 1, 24, 3, 3, '#1a120c');
        d.px(x + 1, 24, b);
        d.px(x + 3, 26, shade(a, -0.4));
      }
      plug(15);
      plug(44);
    },
    /* Cross drop: a turned link and a cross under each lobe. */
    crossear: function (p, d, a, b) {
      function side(x) {
        d.px(x, 23, shade(a, 0.45));
        d.rect(x, 24, 1, 2, shade(a, -0.2));
        d.rect(x - 1, 27, 3, 1, a);
        d.rect(x, 26, 1, 3, a);
        d.px(x, 26, b);
        d.px(x + 1, 28, shade(a, -0.35));
      }
      side(17);
      side(46);
    },
    /* Spike: a cone on a small post. Pale edge is the upper pixel. */
    spikes: function (p, d, a, b) {
      d.px(17, 24, shade(a, 0.4));
      d.rect(15, 24, 3, 2, a);
      d.px(14, 24, a);
      d.px(46, 24, shade(a, 0.4));
      d.rect(46, 24, 3, 2, a);
      d.px(49, 24, a);
      d.px(15, 24, b);
      d.px(48, 24, b);
      d.px(16, 25, shade(a, -0.35));
      d.px(47, 25, shade(a, -0.35));
    },
    /* Chandelier: post, a bar, three drops, each stone in prongs. */
    chandelier: function (p, d, a, b) {
      function side(x) {
        d.px(x + 2, 22, shade(a, 0.45));
        d.rect(x, 24, 5, 1, a);
        d.px(x, 24, shade(a, 0.4));
        d.rect(x, 25, 1, 2, shade(a, -0.2));
        d.rect(x + 2, 25, 1, 3, shade(a, -0.15));
        d.rect(x + 4, 25, 1, 2, shade(a, -0.25));
        seatStone(d, x - 1, 27, a, 'prong');
        seatStone(d, x + 1, 28, a, 'prong');
        seatStone(d, x + 3, 27, a, 'prong');
      }
      side(15);
      side(44);
    },
    /* Cuff: three bands climbing the helix, not the lobe. Top band carries the highlight. */
    cuffs: function (p, d, a, b) {
      function side(x) {
        d.rect(x, 18, 3, 1, a);
        d.rect(x, 20, 3, 1, shade(a, -0.1));
        d.rect(x, 22, 3, 1, shade(a, -0.25));
        d.px(x, 18, b);
        d.px(x + 2, 22, shade(a, -0.4));
      }
      side(18);
      side(43);
    },
    /* Pave stud: four pronged stones. The upper-left stone keeps the white catchlight. */
    pavestuds: function (p, d, a, b) {
      function side(x) {
        seatStone(d, x, 23, a, 'prong');
        seatStone(d, x + 2, 23, a, 'prong');
        seatStone(d, x, 25, a, 'prong');
        seatStone(d, x + 2, 25, a, 'prong');
        d.px(x, 23, b);
      }
      side(15);
      side(43);
    },
    /* Stone hoop: a hoop with bezel-set stones along the front edge. */
    stonehoops: function (p, d, a, b) {
      function hoop(x) {
        d.oval(x, 23, 6, 7, a);
        d.oval(x + 1, 24, 4, 4, '#1a120e');
        d.px(x + 1, 24, shade(a, 0.45));
        seatStone(d, x, 25, a, 'bezel');
        seatStone(d, x + 2, 28, a, 'bezel');
      }
      hoop(14);
      hoop(43);
    },
    /* Stone drop: a link, a pear frame, and a pronged stone. Facet highlight is top-left. */
    stonedrops: function (p, d, a, b) {
      function side(x) {
        d.px(x, 23, shade(a, 0.45));
        d.rect(x, 24, 1, 2, a);
        d.oval(x - 1, 26, 4, 5, a);
        d.px(x + 1, 30, shade(a, -0.35));
        seatStone(d, x - 1, 27, a, 'prong');
        d.px(x - 1, 27, b);
      }
      side(16);
      side(45);
    },
    /* Stone cuban: a bezel stone in every wide link, plus a three-stone drop. */
    stonecuban: function (p, d, a, b, item) {
      var metal = metalOf(item);
      var rows = METAL_ROWS[metal];
      var mid = drapeChain(p, d, item, { kind: 'cuban', n: 5, x0: 22, x1: 41, y: 33, drop: 2, stones: true });
      seatStone(d, mid[0] - 3, mid[1] + 3, rows[1], 'prong');
      seatStone(d, mid[0] + 1, mid[1] + 3, rows[1], 'prong');
      seatStone(d, mid[0] - 1, mid[1] + 5, rows[1], 'prong');
    },
    /* Stone rope: a pronged stone in every twist, and a pear under the chain. */
    stonerope: function (p, d, a, b, item) {
      var metal = metalOf(item);
      var rows = METAL_ROWS[metal];
      var mid = drapeChain(p, d, item, { kind: 'rope', n: 8, x0: 23, x1: 40, y: 33, drop: 2, stones: true });
      metalLink(p, d, mid[0] - 1, mid[1] + 2, 3, 4, metal, false);
      seatStone(d, mid[0] - 1, mid[1] + 3, rows[1], 'prong');
    },
    /* Stone grill: gold teeth with a diamond cap on every other tooth. */
    stonegrill: function (p, d, a, b) {
      d.rect(27, 29, 10, 3, a);
      d.px(28, 29, '#f7fbff'); d.px(30, 29, '#8fd4ff');
      d.px(32, 29, '#f7fbff'); d.px(34, 29, '#8fd4ff');
      d.px(28, 29, b);
      d.px(29, 31, shade(a, -0.3)); d.px(33, 31, shade(a, -0.3));
    },
    /* Bezel watch: round case, stone bezel, dark face. Catchlight is the upper-left stone. */
    bezelwatch: function (p, d, a, b) {
      p.rect(40, 47, 4, 2, shade(a, -0.4));
      p.round(39, 44, 6, 5, 1, a);
      d.oval(41, 45, 3, 3, '#121820');
      seatStone(d, 39, 44, a, 'bezel');
      seatStone(d, 42, 44, a, 'bezel');
      seatStone(d, 39, 47, a, 'bezel');
      d.px(45, 46, shade(a, 0.25));
      d.px(41, 45, b);
      d.px(44, 48, shade(a, -0.4));
    },
    /* Helvetia. Right wrist, same anchors as the ward watches. */
    geneve: function (p, d, a, b) {
      p.rect(40, 47, 4, 2, shade(a, -0.4));
      p.round(40, 44, 5, 5, 2, a);
      d.oval(41, 45, 3, 3, '#f7f4ee');
      d.px(42, 44, '#9a1c2a');
      d.px(42, 45, INK);
      d.px(42, 46, INK);
      d.px(43, 46, INK);
      d.px(45, 46, shade(a, 0.3));
      d.px(41, 45, b);
      d.px(44, 48, shade(a, -0.4));
    },
    alpine: function (p, d, a, b) {
      p.rect(40, 47, 4, 2, shade(a, -0.5));
      p.round(39, 44, 6, 5, 1, a);
      d.oval(41, 45, 3, 3, '#f4f7fb');
      d.px(39, 44, shade(a, -0.35));
      d.px(44, 44, shade(a, -0.35));
      d.px(39, 48, shade(a, -0.45));
      d.px(44, 48, shade(a, -0.45));
      d.rect(42, 45, 1, 2, INK);
      d.px(41, 46, INK);
      d.px(42, 45, '#9a1c2a');
      d.px(45, 46, a);
      d.px(41, 44, b);
    },
    moonphase: function (p, d, a, b) {
      p.rect(40, 47, 4, 2, shade(a, -0.4));
      p.round(40, 44, 5, 5, 2, a);
      d.oval(41, 45, 3, 3, '#141820');
      d.px(42, 46, '#f4e6a8');
      d.px(43, 46, '#141820');
      d.px(41, 46, '#f4e6a8');
      d.px(45, 46, shade(a, 0.25));
      d.px(42, 45, b);
      d.px(41, 44, shade(a, 0.45));
      d.px(44, 48, shade(a, -0.4));
    },
    chrono: function (p, d, a, b) {
      p.rect(40, 47, 4, 2, shade(a, -0.45));
      p.round(39, 44, 6, 5, 1, a);
      d.rect(40, 45, 4, 3, '#121820');
      d.px(40, 45, '#d7dbe2');
      d.px(43, 46, '#d7dbe2');
      d.px(41, 46, '#f7f4ee');
      d.px(42, 45, '#f7f4ee');
      d.px(39, 45, shade(a, 0.35));
      d.px(45, 45, shade(a, 0.2));
      d.px(39, 44, b);
      d.px(44, 48, shade(a, -0.4));
    },
    tourbillon: function (p, d, a, b) {
      p.rect(40, 47, 4, 2, shade(a, -0.35));
      p.round(40, 44, 5, 5, 2, a);
      d.oval(41, 45, 3, 3, shade(a, 0.25));
      d.px(42, 45, INK);
      d.px(41, 46, INK);
      d.px(43, 46, INK);
      d.px(42, 46, '#9a1c2a');
      d.px(45, 46, shade(a, 0.3));
      d.px(41, 45, b);
      d.px(40, 44, '#f7fbff');
      d.px(44, 48, shade(a, -0.4));
    },
    /* Pave ring: a band on the weapon hand, pronged stones across the top. */
    pavering: function (p, d, a, b) {
      d.rect(42, 53, 4, 1, shade(a, -0.3));
      d.rect(42, 52, 4, 1, a);
      seatStone(d, 42, 51, a, 'prong');
      seatStone(d, 44, 51, a, 'prong');
      d.px(42, 51, b);
    },
    /* Cluster pendant: fine cable, round seat, stones in prongs. Brightest stone is top-left. */
    clusterpendant: function (p, d, a, b, item) {
      var metal = metalOf(item);
      var rows = METAL_ROWS[metal];
      var mid = drapeChain(p, d, item, { kind: 'cable', n: 7, x0: 24, x1: 40, y: 33, drop: 2 });
      p.oval(mid[0] - 4, mid[1] + 1, 8, 8, rows[0]);
      seatStone(d, mid[0] - 2, mid[1] + 2, rows[1], 'prong');
      seatStone(d, mid[0] + 1, mid[1] + 3, rows[1], 'prong');
      seatStone(d, mid[0] - 1, mid[1] + 5, rows[1], 'bezel');
    },
    /* Stone tennis: one pronged diamond per link on the left wrist. */
    stonetennis: function (p, d, a, b) {
      var i, x;
      for (i = 0; i < 4; i++) {
        x = 19 + i;
        if (i % 2) d.rect(x, 48, 1, 2, shade(a, -0.25));
        else d.rect(x, 48, 2, 1, a);
      }
      seatStone(d, 19, 46, a, 'prong');
      seatStone(d, 22, 46, a, 'prong');
      d.px(19, 46, b);
    },
    /* Stone anklet: drooping links just above the shoe, a bezel stone on the top. */
    stoneanklet: function (p, d, a, b) {
      var i, xy;
      for (i = 0; i < 5; i++) {
        xy = droopXY(25, 31, 68, 1, (i + 0.5) / 5);
        if (i % 2) d.rect(xy[0], xy[1], 1, 2, shade(a, -0.25));
        else d.rect(xy[0], xy[1], 2, 1, a);
      }
      seatStone(d, 26, 67, a, 'bezel');
      d.px(26, 67, b);
    },
    /* Stone crown: five points, each tipped with a diamond. Center tip is the brightest. */
    stonecrown: function (p, d, a, b) {
      p.rect(20, 8, 24, 6, a);
      p.rect(20, 4, 4, 5, a); p.rect(30, 2, 4, 7, a); p.rect(40, 4, 4, 5, a);
      d.px(21, 4, '#f7fbff'); d.px(31, 2, '#f7fbff'); d.px(41, 4, '#8fd4ff');
      d.px(24, 6, '#8fd4ff'); d.px(34, 4, '#f7fbff');
      d.px(31, 2, b);
      d.px(42, 12, shade(a, -0.3));
    },

    /* Street clothes. Light is top-left on every piece: pale upper-left, shade lower-right.
       Silhouette, then cloth colour, then form shade, then stitches and hardware. */

    /* Polo: torso and short sleeves, soft collar, two-button placket. Knit. */
    polo: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(24, 38, 16, 13, a);
      p.rect(20, 37, 4, 5, a); p.rect(40, 37, 4, 5, a);
      p.rect(27, 36, 5, 4, a); p.rect(32, 36, 5, 4, a);
      d.rect(31, 36, 2, 8, s);
      button(d, 30, 40, b); button(d, 30, 43, b);
      d.rect(26, 37, 3, 1, shade(a, 0.35));
      d.rect(38, 38, 2, 12, s);
      cuff(d, 20, 41, 4, a); cuff(d, 40, 41, 4, a);
      curveHem(d, 24, 50, 16, a);
    },
    /* Henley: long sleeves, round neck, three-button placket, rib cuffs. Knit. */
    henley: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(24, 36, 16, 15, a);
      p.rect(20, 37, 4, 13, a); p.rect(40, 37, 4, 13, a);
      d.rect(29, 36, 6, 2, s);
      d.rect(30, 37, 2, 7, shade(a, -0.32));
      button(d, 30, 38, b); button(d, 30, 41, b); button(d, 30, 44, b);
      cuff(d, 20, 48, 4, a); cuff(d, 40, 48, 4, a);
      d.rect(38, 37, 2, 14, s);
      d.rect(25, 37, 3, 1, shade(a, 0.4));
      curveHem(d, 24, 50, 16, a);
    },
    /* Button-up: pointed collar, full placket, one chest pocket, long sleeves. Woven cotton. */
    buttonup: function (p, d, a, b) {
      var s = shade(a, -0.18);
      p.rect(24, 36, 16, 16, a);
      p.rect(20, 37, 4, 13, a); p.rect(40, 37, 4, 13, a);
      p.rect(26, 36, 6, 4, a); p.rect(32, 36, 6, 4, a);
      d.rect(31, 36, 2, 16, s);
      button(d, 30, 40, b); button(d, 30, 44, b); button(d, 30, 48, b);
      pocket(d, 34, 42, 4, 4, a);
      cuff(d, 20, 48, 4, a); cuff(d, 40, 48, 4, a);
      d.rect(38, 38, 2, 13, s);
      d.rect(25, 37, 4, 1, shade(a, 0.45));
      curveHem(d, 24, 51, 16, a);
    },
    /* Flannel: open overshirt, check in the accent, two chest pockets. Brushed cotton. */
    flannel: function (p, d, a, b) {
      var s = shade(a, -0.22);
      var y, x;
      p.rect(19, 36, 5, 14, a); p.rect(40, 36, 5, 14, a);
      p.rect(24, 36, 7, 17, a); p.rect(33, 36, 7, 17, a);
      p.rect(27, 35, 5, 3, a); p.rect(33, 35, 5, 3, a);
      for (y = 38; y < 52; y += 3) {
        d.rect(24, y, 7, 1, b); d.rect(33, y, 7, 1, b);
        d.rect(19, y, 5, 1, b); d.rect(40, y, 5, 1, b);
      }
      for (x = 26; x < 30; x += 3) d.rect(x, 38, 1, 14, b);
      for (x = 35; x < 39; x += 3) d.rect(x, 38, 1, 14, b);
      pocket(d, 25, 42, 4, 3, a); pocket(d, 35, 42, 4, 3, a);
      d.rect(30, 38, 2, 14, s);
      cuff(d, 19, 48, 5, a); cuff(d, 40, 48, 5, a);
      d.rect(43, 37, 1, 12, s);
    },
    /* Trucker: yoke, buttoned chest pockets, pointed collar, cropped hem. Denim. */
    trucker: function (p, d, a, b) {
      var s = shade(a, -0.22);
      p.rect(19, 36, 5, 14, a); p.rect(40, 36, 5, 14, a);
      p.rect(24, 36, 16, 16, a);
      d.rect(24, 36, 16, 4, s);
      stitch(d, 24, 40, 16, a, false);
      p.rect(26, 35, 5, 3, a); p.rect(33, 35, 5, 3, a);
      pocket(d, 25, 42, 5, 4, a); pocket(d, 34, 42, 5, 4, a);
      button(d, 26, 43, b); button(d, 35, 43, b);
      button(d, 30, 42, b); button(d, 30, 47, b);
      d.rect(31, 38, 1, 12, shade(a, -0.4));
      cuff(d, 19, 48, 5, a); cuff(d, 40, 48, 5, a);
      curveHem(d, 24, 51, 16, a);
      d.rect(38, 40, 2, 11, s);
      d.rect(25, 37, 4, 1, shade(a, 0.35));
    },
    /* Windbreaker: stand collar, half zip, colour-block stripe, elastic hem. Nylon. */
    windbreaker: function (p, d, a, b) {
      var s = shade(a, -0.2);
      p.rect(19, 36, 5, 14, a); p.rect(40, 36, 5, 14, a);
      p.rect(24, 36, 16, 16, a);
      p.rect(28, 34, 8, 3, a);
      zipper(d, 31, 37, 8, a);
      d.rect(24, 44, 16, 3, b);
      d.rect(19, 44, 5, 2, b); d.rect(40, 44, 5, 2, b);
      d.rect(24, 50, 16, 2, s);
      cuff(d, 19, 48, 5, a); cuff(d, 40, 48, 5, a);
      d.rect(38, 37, 2, 13, s);
      d.rect(25, 37, 4, 1, shade(a, 0.5));
    },
    /* Chinos: slim legs, single crease, belt loops, plain hem. Twill. */
    chinos: function (p, d, a, b) {
      var s = shade(a, -0.22);
      p.rect(24, 50, 16, 4, a);
      p.rect(26, 54, 5, 16, a); p.rect(34, 54, 5, 16, a);
      beltLoops(d, 50, a);
      button(d, 31, 51, b);
      d.rect(24, 50, 16, 1, shade(a, 0.25));
      d.rect(28, 55, 1, 14, shade(a, 0.15));
      d.rect(36, 55, 1, 14, shade(a, 0.15));
      d.rect(30, 54, 1, 16, s); d.rect(38, 54, 1, 16, s);
      curveHem(d, 26, 69, 5, a); curveHem(d, 34, 69, 5, a);
    },
    /* Flat cap: low crown, short brim. Wool. */
    flatcap: function (p, d, a, b) {
      p.round(18, 8, 26, 8, 2, a);
      p.rect(16, 14, 22, 2, shade(a, -0.25));
      d.rect(20, 9, 8, 2, shade(a, 0.35));
      d.rect(30, 11, 8, 2, b);
      d.rect(40, 9, 2, 5, shade(a, -0.3));
    },
    /* Wristband: fabric band on the viewer's left wrist. */
    wristband: function (p, d, a, b) {
      p.rect(19, 46, 5, 3, a);
      d.rect(19, 47, 5, 1, b);
      d.px(19, 46, shade(a, 0.45));
      d.px(23, 48, shade(a, -0.4));
    },
    /* Crossbody: strap crosses the torso so the body pins it. Bag hangs off the right hip. Canvas. */
    crossbody: function (p, d, a, b) {
      p.rect(22, 34, 4, 6, a);
      p.rect(26, 40, 4, 6, a);
      p.rect(30, 46, 4, 6, a);
      p.rect(34, 50, 4, 4, a);
      p.round(40, 46, 12, 12, 2, a);
      d.rect(42, 48, 8, 2, b);
      d.rect(41, 47, 3, 2, shade(a, 0.35));
      d.rect(48, 50, 3, 6, shade(a, -0.3));
      zipper(d, 44, 50, 5, a);
    },
    /* Sweatshirt: crew rib, raglan seams, ribbed hem and cuffs. Fleece. */
    sweatshirt: function (p, d, a, b) {
      var s = shade(a, -0.2);
      var x;
      p.rect(24, 36, 16, 16, a);
      p.rect(20, 37, 4, 13, a); p.rect(40, 37, 4, 13, a);
      d.rect(28, 36, 8, 3, s);
      d.rect(30, 37, 4, 2, b);
      d.rect(22, 38, 6, 1, s); d.rect(36, 38, 6, 1, s);
      cuff(d, 20, 48, 4, a); cuff(d, 40, 48, 4, a);
      d.rect(24, 50, 16, 2, s);
      for (x = 25; x < 39; x += 2) d.px(x, 51, shade(a, -0.45));
      d.rect(38, 38, 2, 12, s);
      d.rect(25, 38, 3, 1, shade(a, 0.4));
    },
    /* Puffer: high collar, horizontal baffles, half zip. Quilted nylon. */
    puffer: function (p, d, a, b) {
      var s = shade(a, -0.25);
      var y;
      p.rect(19, 37, 5, 13, a); p.rect(40, 37, 5, 13, a);
      p.rect(24, 36, 16, 16, a);
      p.rect(27, 33, 10, 4, a);
      for (y = 38; y <= 50; y += 3) {
        d.rect(24, y, 16, 1, s);
        d.rect(19, y, 5, 1, s);
        d.rect(40, y, 5, 1, s);
      }
      zipper(d, 31, 37, 12, a);
      d.rect(25, 34, 4, 1, shade(a, 0.45));
      d.rect(38, 38, 2, 12, s);
      cuff(d, 19, 48, 5, a); cuff(d, 40, 48, 5, a);
      d.rect(36, 40, 3, 2, b);
    },
    /* Leather jacket: notched lapel, offset zip, waist strap. Smooth leather. */
    biker: function (p, d, a, b) {
      var s = shade(a, -0.3);
      p.rect(19, 36, 5, 15, a); p.rect(40, 36, 5, 15, a);
      p.rect(24, 36, 16, 16, a);
      p.rect(26, 35, 6, 4, shade(a, -0.15));
      p.rect(34, 35, 6, 4, a);
      zipper(d, 33, 38, 12, a);
      d.rect(24, 49, 16, 2, b);
      d.rect(28, 49, 3, 2, shade(b, 0.4));
      pocket(d, 25, 42, 4, 3, a);
      d.rect(25, 37, 4, 1, shade(a, 0.35));
      d.rect(42, 38, 2, 12, s);
      cuff(d, 19, 49, 5, a); cuff(d, 40, 49, 5, a);
    },
    /* Joggers: drawstring waist, tapered legs, rib cuffs. Fleece. */
    joggers: function (p, d, a, b) {
      var s = shade(a, -0.22);
      p.rect(24, 50, 16, 4, a);
      p.rect(26, 54, 5, 14, a); p.rect(34, 54, 5, 14, a);
      p.rect(25, 67, 7, 3, s); p.rect(33, 67, 7, 3, s);
      d.rect(28, 50, 2, 2, b); d.rect(32, 50, 2, 2, b);
      d.rect(30, 51, 1, 2, shade(a, -0.4));
      d.rect(30, 54, 1, 13, s); d.rect(38, 54, 1, 13, s);
      d.rect(26, 55, 1, 10, shade(a, 0.18)); d.rect(34, 55, 1, 10, shade(a, 0.18));
      pocket(d, 25, 53, 3, 3, a);
    },
    /* Work boot: tall shaft, lace column, toe cap, thick sole. Leather. */
    workboots: function (p, d, a, b) {
      var s = shade(a, -0.28);
      p.rect(25, 58, 6, 12, a); p.rect(33, 58, 6, 12, a);
      p.rect(24, 69, 8, 4, a); p.rect(32, 69, 8, 4, a);
      d.rect(27, 60, 1, 8, b); d.rect(35, 60, 1, 8, b);
      d.px(26, 61, b); d.px(28, 63, b); d.px(26, 65, b);
      d.px(34, 61, b); d.px(36, 63, b); d.px(34, 65, b);
      d.rect(24, 68, 7, 2, s); d.rect(32, 68, 7, 2, s);
      d.rect(24, 72, 8, 1, shade(a, -0.5)); d.rect(32, 72, 8, 1, shade(a, -0.5));
      d.rect(25, 59, 2, 2, shade(a, 0.35)); d.rect(33, 59, 2, 2, shade(a, 0.35));
    },
    /* Durag: cloth over the crown, band at the brow, tail at the side. Does not cover the eyes. */
    durag: function (p, d, a, b) {
      p.round(19, 6, 26, 10, 3, a);
      p.rect(18, 14, 28, 2, a);
      p.rect(42, 15, 4, 2, a);
      p.rect(44, 17, 2, 5, a);
      d.rect(22, 8, 8, 2, shade(a, 0.4));
      d.rect(30, 14, 8, 1, b);
      d.rect(44, 19, 1, 3, shade(a, -0.35));
    },
    /* Overalls: shoulder straps, bib pocket, full legs. Denim. */
    overalls: function (p, d, a, b) {
      var s = shade(a, -0.22);
      p.rect(26, 36, 3, 14, a); p.rect(35, 36, 3, 14, a);
      p.rect(24, 42, 16, 10, a);
      p.rect(25, 52, 6, 18, a); p.rect(33, 52, 6, 18, a);
      button(d, 27, 44, b); button(d, 35, 44, b);
      pocket(d, 26, 46, 5, 4, a);
      d.rect(30, 54, 1, 15, s); d.rect(38, 54, 1, 15, s);
      d.rect(25, 43, 4, 1, shade(a, 0.35));
      stitch(d, 25, 53, 14, a, true);
      curveHem(d, 25, 69, 6, a); curveHem(d, 33, 69, 6, a);
    },

    /* Cami: thin straps, short bodice, ends above the waist. Jersey. */
    cami: function (p, d, a, b) {
      p.rect(26, 38, 12, 8, a);
      p.rect(27, 35, 2, 4, a); p.rect(35, 35, 2, 4, a);
      d.rect(26, 45, 12, 1, b);
      bust(d, a);
      d.rect(27, 38, 3, 1, shade(a, 0.45));
      d.rect(36, 40, 2, 6, shade(a, -0.25));
    },
    /* Wrap top: crossover front, short sleeves, tie at the waist. Jersey. */
    wraptop: function (p, d, a, b) {
      p.rect(24, 36, 16, 14, a);
      p.rect(22, 36, 3, 5, a); p.rect(39, 36, 3, 5, a);
      d.rect(26, 38, 10, 1, shade(a, -0.35));
      d.rect(28, 40, 8, 1, shade(a, -0.35));
      d.rect(30, 42, 6, 1, shade(a, -0.35));
      p.rect(28, 48, 8, 2, b);
      d.rect(36, 49, 4, 1, b);
      bust(d, a);
      waist(d, a);
      d.rect(25, 37, 3, 1, shade(a, 0.4));
    },
    /* Turtleneck: folded collar, long sleeves, rib hem. Knit. */
    turtleneck: function (p, d, a, b) {
      var s = shade(a, -0.2);
      var x;
      p.rect(27, 32, 10, 6, a);
      p.rect(24, 37, 16, 14, a);
      p.rect(20, 38, 4, 12, a); p.rect(40, 38, 4, 12, a);
      d.rect(28, 33, 8, 1, shade(a, 0.3));
      d.rect(27, 35, 10, 1, s);
      cuff(d, 20, 48, 4, a); cuff(d, 40, 48, 4, a);
      d.rect(24, 49, 16, 2, s);
      for (x = 25; x < 39; x += 2) d.px(x, 50, shade(a, -0.4));
      bust(d, a);
      d.rect(38, 38, 2, 12, s);
    },
    /* Pencil skirt: straight to the knee, waistband, short side slit. Woven. */
    pencil: function (p, d, a, b) {
      p.rect(24, 50, 16, 14, a);
      d.rect(24, 50, 16, 2, b);
      d.rect(31, 52, 1, 12, shade(a, -0.2));
      d.rect(37, 58, 2, 6, shade(a, -0.35));
      d.rect(38, 52, 2, 12, shade(a, -0.28));
      d.rect(25, 51, 4, 1, shade(a, 0.35));
    },
    /* Culottes: wide short legs, center split, soft pleat. Woven. */
    culottes: function (p, d, a, b) {
      p.rect(22, 50, 10, 12, a);
      p.rect(32, 50, 10, 12, a);
      d.rect(22, 50, 20, 2, b);
      d.rect(31, 52, 2, 10, shade(a, -0.3));
      d.rect(24, 54, 1, 7, shade(a, 0.2));
      d.rect(34, 54, 1, 7, shade(a, 0.2));
      d.rect(30, 52, 1, 10, shade(a, -0.22));
      d.rect(40, 52, 1, 10, shade(a, -0.22));
      curveHem(d, 22, 61, 10, a);
      curveHem(d, 32, 61, 10, a);
    },
    /* High-waist jeans: rise above the natural waist, slim legs, coin pocket. Denim. */
    femmejeans: function (p, d, a, b) {
      var s = shade(a, -0.22);
      p.rect(23, 48, 18, 6, a);
      p.rect(25, 54, 6, 16, a); p.rect(34, 54, 6, 16, a);
      beltLoops(d, 48, a);
      button(d, 31, 49, b);
      pocket(d, 25, 52, 3, 2, a);
      stitch(d, 32, 51, 6, a, true);
      d.rect(30, 55, 1, 14, s); d.rect(39, 55, 1, 14, s);
      d.rect(24, 48, 16, 1, shade(a, 0.28));
      curveHem(d, 25, 69, 6, a); curveHem(d, 34, 69, 6, a);
    },
    /* Denim jacket, cropped under the bust, yoke and two pockets. */
    femjacket: function (p, d, a, b) {
      var s = shade(a, -0.22);
      p.rect(20, 36, 4, 12, a); p.rect(40, 36, 4, 12, a);
      p.rect(24, 36, 16, 13, a);
      p.rect(27, 35, 4, 3, a); p.rect(33, 35, 4, 3, a);
      d.rect(24, 36, 16, 3, s);
      stitch(d, 24, 39, 16, a, false);
      pocket(d, 25, 41, 4, 3, a); pocket(d, 35, 41, 4, 3, a);
      button(d, 30, 41, b); button(d, 30, 45, b);
      cuff(d, 20, 46, 4, a); cuff(d, 40, 46, 4, a);
      curveHem(d, 24, 48, 16, a);
      bust(d, a);
      d.rect(38, 38, 2, 10, s);
      d.rect(25, 37, 3, 1, shade(a, 0.4));
    },
    /* Ballet flat: low oval, tiny bow, no heel. Leather. */
    flats: function (p, d, a, b) {
      p.round(23, 70, 8, 3, 1, a); p.round(33, 70, 8, 3, 1, a);
      d.rect(26, 70, 2, 1, b); d.rect(36, 70, 2, 1, b);
      d.px(24, 71, shade(a, 0.45)); d.px(34, 71, shade(a, 0.45));
      d.rect(28, 72, 3, 1, shade(a, -0.4)); d.rect(38, 72, 3, 1, shade(a, -0.4));
    },
    /* Headband: band across the hair, above the brows. */
    headband: function (p, d, a, b) {
      p.rect(20, 13, 24, 3, a);
      d.rect(20, 14, 24, 1, b);
      d.rect(21, 13, 4, 1, shade(a, 0.4));
      d.px(42, 15, shade(a, -0.35));
    },
    /* Scrunchie: puffy ring at the side of the head. Knit. */
    scrunchie: function (p, d, a, b) {
      p.oval(40, 14, 10, 8, a);
      d.oval(42, 16, 6, 4, shade(a, -0.25));
      d.rect(41, 15, 3, 1, shade(a, 0.45));
      d.px(46, 17, b);
    },
    /* Tote: rectangle in the weapon hand, two handles. Canvas. Handle covers the fist. */
    tote: function (p, d, a, b) {
      p.rect(38, 44, 14, 16, a);
      p.rect(40, 38, 2, 8, shade(a, -0.2));
      p.rect(48, 38, 2, 8, shade(a, -0.2));
      d.rect(40, 46, 10, 2, b);
      d.rect(39, 45, 3, 2, shade(a, 0.35));
      d.rect(48, 50, 3, 8, shade(a, -0.3));
      pocket(d, 42, 50, 6, 5, a);
    },
    /* Bangle: solid cuff on the viewer's left wrist. Smooth, not a chain. */
    bangle: function (p, d, a, b) {
      p.rect(18, 46, 6, 3, a);
      d.rect(18, 46, 6, 1, shade(a, 0.55));
      d.rect(18, 48, 6, 1, shade(a, -0.35));
      d.px(20, 47, b);
    },
    /* Sling: one strap over the shoulder, small bag off the left hip. The strap crosses the torso. */
    sling: function (p, d, a, b) {
      p.rect(22, 32, 16, 3, a);
      p.rect(20, 34, 4, 14, a);
      p.round(12, 44, 12, 12, 2, a);
      d.rect(14, 46, 8, 2, b);
      zipper(d, 16, 49, 4, a);
      d.rect(13, 45, 3, 2, shade(a, 0.4));
      d.rect(20, 50, 3, 5, shade(a, -0.3));
    },
    /* Sundress: thin straps, fitted bodice, flared skirt to mid-calf. Cotton. */
    sundress: function (p, d, a, b) {
      var i, e;
      p.rect(26, 36, 12, 10, a);
      p.rect(28, 34, 2, 3, a); p.rect(34, 34, 2, 3, a);
      for (i = 0; i < 16; i++) {
        e = Math.floor(i / 3);
        p.rect(24 - e, 46 + i, 16 + e * 2, 1, a);
      }
      d.rect(26, 45, 12, 1, b);
      d.rect(22, 60, 20, 2, b);
      bust(d, a);
      waist(d, a);
      d.rect(27, 37, 3, 1, shade(a, 0.45));
      d.rect(36, 48, 2, 12, shade(a, -0.22));
    },
    /* Peacoat: wide lapels, two columns of buttons, hip length. Wool. */
    peacoat: function (p, d, a, b) {
      var s = shade(a, -0.22);
      p.rect(19, 36, 5, 14, a); p.rect(40, 36, 5, 14, a);
      p.rect(23, 36, 18, 22, a);
      p.rect(24, 35, 6, 5, a); p.rect(34, 35, 6, 5, a);
      button(d, 28, 40, b); button(d, 34, 40, b);
      button(d, 28, 45, b); button(d, 34, 45, b);
      button(d, 28, 50, b); button(d, 34, 50, b);
      d.rect(26, 36, 4, 8, shade(a, 0.2));
      d.rect(34, 36, 4, 8, s);
      pocket(d, 25, 50, 4, 4, a); pocket(d, 35, 50, 4, 4, a);
      cuff(d, 19, 48, 5, a); cuff(d, 40, 48, 5, a);
      d.rect(39, 40, 2, 16, s);
      d.rect(24, 36, 3, 1, shade(a, 0.4));
    },
    /* Ankle boot: short shaft, low heel, top band. Leather. */
    ankleboots: function (p, d, a, b) {
      p.rect(25, 64, 6, 6, a); p.rect(34, 64, 6, 6, a);
      p.rect(24, 70, 7, 2, a); p.rect(33, 70, 7, 2, a);
      d.rect(29, 70, 1, 3, shade(a, -0.45)); d.rect(38, 70, 1, 3, shade(a, -0.45));
      d.rect(25, 64, 6, 1, b); d.rect(34, 64, 6, 1, b);
      d.px(26, 66, shade(a, 0.4)); d.px(35, 66, shade(a, 0.4));
      d.rect(25, 71, 5, 1, shade(a, -0.3)); d.rect(34, 71, 5, 1, shade(a, -0.3));
    },
    /* Jumpsuit: collar, front zip, waistband, full legs. Cotton twill. */
    jumpsuit: function (p, d, a, b) {
      var s = shade(a, -0.22);
      p.rect(24, 36, 16, 16, a);
      p.rect(21, 37, 3, 8, a); p.rect(40, 37, 3, 8, a);
      p.rect(26, 35, 5, 3, a); p.rect(33, 35, 5, 3, a);
      p.rect(25, 52, 6, 18, a); p.rect(33, 52, 6, 18, a);
      zipper(d, 31, 38, 10, a);
      d.rect(24, 50, 16, 2, b);
      d.rect(30, 50, 4, 2, shade(b, -0.3));
      bust(d, a);
      d.rect(30, 54, 1, 14, s); d.rect(38, 54, 1, 14, s);
      d.rect(25, 37, 3, 1, shade(a, 0.4));
      curveHem(d, 25, 69, 6, a); curveHem(d, 33, 69, 6, a);
    },
    /* Mini skirt: short A-line, waistband, hem just under the hip. */
    miniskirt: function (p, d, a, b) {
      var i, e;
      for (i = 0; i < 7; i++) {
        e = Math.floor(i / 3);
        p.rect(24 - e, 50 + i, 16 + e * 2, 1, a);
      }
      d.rect(24, 50, 16, 1, b);
      d.rect(23, 56, 18, 1, shade(a, -0.3));
      d.rect(28, 51, 1, 5, shade(a, -0.18));
      d.rect(36, 51, 1, 5, shade(a, -0.18));
      d.rect(25, 51, 3, 1, shade(a, 0.35));
    },
    /* Clutch: small hard case in the weapon hand, clasp, no strap. Covers the fist. */
    clutch: function (p, d, a, b) {
      p.round(36, 46, 16, 10, 2, a);
      d.rect(38, 48, 12, 1, b);
      d.rect(42, 50, 4, 2, shade(a, -0.35));
      d.rect(37, 47, 4, 1, shade(a, 0.5));
      d.rect(48, 50, 3, 4, shade(a, -0.3));
    },
    /* Blazer: notched lapels, one button, hip pockets. Wool suiting. */
    blazer: function (p, d, a, b) {
      var s = shade(a, -0.22);
      p.rect(20, 36, 4, 14, a); p.rect(40, 36, 4, 14, a);
      p.rect(24, 36, 7, 17, a); p.rect(33, 36, 7, 17, a);
      p.rect(26, 35, 6, 6, a); p.rect(34, 35, 6, 6, shade(a, -0.12));
      button(d, 31, 44, b);
      pocket(d, 25, 48, 4, 3, a); pocket(d, 35, 48, 4, 3, a);
      d.rect(31, 40, 1, 10, s);
      cuff(d, 20, 48, 4, a); cuff(d, 40, 48, 4, a);
      bust(d, a);
      d.rect(38, 40, 2, 12, s);
      d.rect(25, 37, 3, 1, shade(a, 0.4));
    },
    /* Leather belt: band on the waist, buckle at the center. Sits over the trousers. */
    belt: function (p, d, a, b) {
      p.rect(24, 50, 16, 3, a);
      d.rect(24, 50, 16, 1, shade(a, 0.35));
      d.rect(24, 52, 16, 1, shade(a, -0.35));
      p.rect(30, 49, 4, 4, b);
      d.px(31, 50, shade(b, 0.6));
      d.rect(31, 51, 2, 1, shade(a, -0.2));
    },
    /* Downtown evening rack. Same torso anchors as the ward clothes. */
    column: function (p, d, a, b) {
      var s = shade(a, -0.22);
      var i;
      p.rect(26, 35, 12, 8, a);
      d.rect(28, 35, 3, 4, b);
      d.rect(33, 35, 3, 4, b);
      for (i = 0; i < 30; i++) p.rect(25, 42 + i, 14, 1, a);
      d.rect(31, 44, 2, 22, b);
      d.rect(37, 50, 1, 16, s);
      bust(d, a);
      d.rect(26, 36, 4, 1, shade(a, 0.4));
    },
    sequin: function (p, d, a, b) {
      p.rect(24, 36, 16, 12, a);
      p.rect(22, 38, 3, 6, a);
      p.rect(39, 38, 3, 6, a);
      bust(d, a);
      d.px(26, 39, b); d.px(30, 41, b); d.px(34, 38, b); d.px(37, 42, b);
      d.px(28, 44, shade(a, 0.65)); d.px(33, 43, shade(a, 0.65));
      d.rect(24, 47, 16, 1, shade(a, -0.3));
    },
    opera: function (p, d, a, b) {
      p.rect(19, 36, 6, 18, a);
      p.rect(39, 36, 6, 18, a);
      d.rect(19, 36, 6, 2, b);
      d.rect(39, 36, 6, 2, b);
      d.rect(20, 48, 4, 1, shade(a, 0.5));
      d.rect(40, 48, 4, 1, shade(a, 0.5));
    },
    dinner: function (p, d, a, b) {
      var s = shade(a, -0.25);
      p.rect(19, 35, 5, 20, a);
      p.rect(40, 35, 5, 20, a);
      p.rect(24, 35, 8, 22, a);
      p.rect(32, 35, 8, 22, a);
      p.rect(26, 34, 6, 8, shade(a, 0.15));
      p.rect(34, 34, 6, 8, a);
      button(d, 31, 46, b);
      button(d, 31, 51, b);
      d.rect(31, 40, 1, 14, s);
      pocket(d, 25, 50, 4, 3, a);
      cuff(d, 19, 52, 5, a);
      cuff(d, 40, 52, 5, a);
      d.rect(25, 36, 4, 1, shade(a, 0.45));
    },
    pleats: function (p, d, a, b) {
      p.rect(24, 50, 7, 20, a);
      p.rect(33, 50, 7, 20, a);
      d.rect(24, 50, 16, 2, b);
      d.rect(27, 52, 1, 16, shade(a, -0.2));
      d.rect(31, 52, 1, 16, shade(a, 0.25));
      d.rect(36, 52, 1, 16, shade(a, -0.2));
      d.rect(30, 52, 1, 18, shade(a, -0.35));
      d.rect(25, 69, 6, 1, shade(a, -0.3));
      d.rect(33, 69, 6, 1, shade(a, -0.3));
    },
    patent: function (p, d, a, b) {
      p.rect(23, 68, 8, 4, a);
      p.rect(33, 68, 8, 4, a);
      p.rect(29, 66, 3, 4, a);
      p.rect(39, 66, 3, 4, a);
      d.rect(24, 68, 5, 1, shade(a, 0.7));
      d.rect(34, 68, 5, 1, shade(a, 0.7));
      d.rect(23, 71, 8, 1, shade(a, -0.4));
      d.rect(33, 71, 8, 1, shade(a, -0.4));
    },
    stole: function (p, d, a, b) {
      var fur = shade(a, -0.15);
      p.rect(18, 34, 28, 8, a);
      p.rect(16, 36, 4, 10, a);
      p.rect(44, 36, 4, 10, a);
      d.rect(20, 35, 3, 2, shade(a, 0.45));
      d.rect(28, 34, 2, 3, fur);
      d.rect(34, 36, 3, 2, shade(a, 0.35));
      d.rect(22, 40, 2, 2, b);
      d.rect(40, 40, 2, 2, b);
      d.px(26, 37, shade(a, 0.55));
      d.px(38, 38, shade(a, 0.55));
    },
    cocktail: function (p, d, a, b) {
      var i;
      var e;
      p.rect(26, 35, 12, 8, a);
      d.rect(28, 36, 2, 3, b);
      d.rect(34, 36, 2, 3, b);
      bust(d, a);
      for (i = 0; i < 16; i++) {
        e = i < 4 ? 0 : Math.floor((i - 4) / 3);
        p.rect(25 - e, 42 + i, 14 + e * 2, 1, a);
      }
      d.rect(24, 57, 18, 1, shade(a, -0.28));
      d.rect(30, 44, 1, 10, shade(a, -0.2));
      d.rect(26, 36, 3, 1, shade(a, 0.4));
    },
    /* Sable. The gown hangs from the straps and opens over the hips. */
    bias: function (p, d, a, b) {
      var i;
      var e;
      var y;
      p.rect(28, 34, 3, 4, a);
      p.rect(34, 34, 2, 4, a);
      p.rect(26, 36, 12, 8, a);
      bust(d, a);
      for (i = 0; i < 26; i++) {
        y = 44 + i;
        e = i < 8 ? 0 : Math.floor((i - 8) / 3);
        p.rect(24 - e, y, 16 + e * 2, 1, a);
      }
      for (i = 0; i < 20; i++) d.px(29 + Math.floor(i / 7), 40 + i, b);
      curveHem(d, 19, 69, 26, a);
      d.rect(36, 50, 2, 14, shade(a, -0.24));
      d.rect(26, 37, 3, 1, shade(a, 0.45));
    },
    /* Short cape off the shoulders. The hem bows under its own weight. */
    capelet: function (p, d, a, b) {
      var i;
      var e;
      p.rect(22, 34, 20, 3, a);
      for (i = 0; i < 10; i++) {
        e = i < 3 ? 0 : Math.floor((i - 2) / 2);
        p.rect(20 - e, 37 + i, 24 + e * 2, 1, a);
      }
      curveHem(d, 17, 46, 30, a);
      d.rect(29, 34, 6, 2, b);
      d.rect(23, 35, 4, 1, shade(a, 0.45));
      d.rect(42, 40, 2, 6, shade(a, -0.28));
    },
    /* Open-back mule. The heel is the support. A stone sits on the toe. */
    mules: function (p, d, a, b) {
      p.rect(24, 70, 7, 2, a);
      p.rect(34, 70, 7, 2, a);
      p.rect(29, 67, 2, 5, a);
      p.rect(39, 67, 2, 5, a);
      d.rect(25, 70, 4, 1, shade(a, 0.7));
      d.rect(35, 70, 4, 1, shade(a, 0.7));
      d.px(26, 70, b);
      d.px(36, 70, b);
      d.px(28, 70, '#f7fbff');
      d.px(38, 70, '#f7fbff');
      d.rect(29, 71, 2, 1, shade(a, -0.45));
      d.rect(39, 71, 2, 1, shade(a, -0.45));
    },
    /* Harrow. Tails hang from the waist. Satin faces fall from the collar. */
    tailcoat: function (p, d, a, b) {
      var s = shade(a, -0.25);
      p.rect(19, 35, 5, 16, a);
      p.rect(40, 35, 5, 16, a);
      p.rect(23, 35, 18, 18, a);
      p.rect(24, 52, 6, 14, a);
      p.rect(34, 52, 6, 14, a);
      p.rect(26, 34, 6, 8, b);
      p.rect(34, 34, 5, 8, shade(b, -0.15));
      button(d, 31, 46, b);
      cuff(d, 19, 49, 5, a);
      cuff(d, 40, 49, 5, a);
      curveHem(d, 24, 65, 6, a);
      curveHem(d, 34, 65, 6, a);
      d.rect(30, 53, 4, 2, shade(a, -0.4));
      d.rect(39, 38, 2, 14, s);
      d.rect(25, 36, 3, 1, shade(a, 0.45));
    },
    /* High rise. One crease down each leg, hem curved over the shoe. */
    formal: function (p, d, a, b) {
      var s = shade(a, -0.28);
      p.rect(24, 48, 16, 6, a);
      p.rect(25, 54, 6, 16, a);
      p.rect(33, 54, 6, 16, a);
      d.rect(24, 48, 16, 2, b);
      beltLoops(d, 48, a);
      d.rect(27, 54, 1, 14, shade(a, 0.22));
      d.rect(35, 54, 1, 14, shade(a, 0.22));
      d.rect(30, 54, 1, 16, s);
      d.rect(38, 54, 1, 16, s);
      curveHem(d, 25, 69, 6, a);
      curveHem(d, 33, 69, 6, a);
    },
    /* Stiff crown, band, brim that dips at the front. */
    homburg: function (p, d, a, b) {
      var i;
      var drop;
      p.round(23, 5, 18, 8, 2, a);
      d.rect(28, 6, 3, 2, shade(a, -0.4));
      d.rect(33, 6, 3, 2, shade(a, -0.25));
      for (i = 0; i < 26; i++) {
        drop = (i < 4 || i > 21) ? 0 : 1;
        p.rect(19 + i, 12 + drop, 1, 2, a);
      }
      d.rect(24, 10, 16, 2, b);
      d.rect(21, 13, 5, 1, shade(a, 0.45));
      d.rect(38, 14, 6, 1, shade(a, -0.35));
    },
    /* Wingtip. The punch line follows the toe, not a straight bar. */
    brogue: function (p, d, a, b) {
      p.round(23, 68, 9, 4, 1, a);
      p.round(33, 68, 9, 4, 1, a);
      d.rect(24, 68, 5, 1, shade(a, 0.45));
      d.rect(34, 68, 5, 1, shade(a, 0.45));
      d.px(25, 69, b); d.px(27, 69, b); d.px(26, 70, b);
      d.px(35, 69, b); d.px(37, 69, b); d.px(36, 70, b);
      d.rect(28, 71, 3, 1, shade(a, -0.4));
      d.rect(38, 71, 3, 1, shade(a, -0.4));
    },
    /* Orchid. Coat hangs from the shoulders. Fur wraps the neck. */
    shearling: function (p, d, a, b) {
      var s = shade(a, -0.22);
      var i;
      var widen;
      p.rect(19, 36, 5, 16, a);
      p.rect(40, 36, 5, 16, a);
      for (i = 0; i < 28; i++) {
        widen = i > 20 ? 1 : 0;
        p.rect(23 - widen, 35 + i, 18 + widen * 2, 1, a);
      }
      p.round(22, 33, 20, 6, 2, b);
      d.rect(24, 34, 4, 2, shade(b, 0.4));
      d.px(28, 35, shade(b, -0.2));
      d.px(36, 36, shade(b, 0.35));
      cuff(d, 19, 50, 5, a);
      cuff(d, 40, 50, 5, a);
      curveHem(d, 22, 62, 20, a);
      d.rect(31, 40, 1, 18, s);
      d.rect(38, 40, 2, 18, s);
      bust(d, a);
    },
    /* Fitted through the waist, hem at the knee. */
    sheath: function (p, d, a, b) {
      var i;
      var inset;
      p.rect(27, 34, 3, 3, a);
      p.rect(34, 34, 3, 3, a);
      for (i = 0; i < 26; i++) {
        inset = (i > 8 && i < 16) ? 1 : 0;
        p.rect(25 + inset, 36 + i, 14 - inset * 2, 1, a);
      }
      bust(d, a);
      waist(d, a);
      d.rect(30, 40, 4, 1, b);
      curveHem(d, 25, 61, 14, a);
      d.rect(37, 44, 1, 14, shade(a, -0.28));
      d.rect(26, 37, 3, 1, shade(a, 0.45));
    },
    /* Round crown, no brim. Band sits on the hair. */
    pillbox: function (p, d, a, b) {
      p.round(24, 6, 16, 7, 2, a);
      d.rect(24, 10, 16, 2, b);
      d.rect(26, 7, 5, 1, shade(a, 0.5));
      d.rect(36, 9, 3, 2, shade(a, -0.3));
    },
    /* Heel and a strap that climbs the back of the ankle. */
    slingbacks: function (p, d, a, b) {
      p.rect(24, 70, 7, 2, a);
      p.rect(34, 70, 7, 2, a);
      p.rect(29, 66, 2, 5, shade(a, -0.15));
      p.rect(39, 66, 2, 5, shade(a, -0.15));
      d.rect(25, 66, 1, 4, a);
      d.rect(35, 66, 1, 4, a);
      d.rect(25, 70, 4, 1, shade(a, 0.65));
      d.rect(35, 70, 4, 1, shade(a, 0.65));
      d.px(26, 70, b);
      d.px(36, 70, b);
      d.rect(29, 71, 2, 1, shade(a, -0.45));
      d.rect(39, 71, 2, 1, shade(a, -0.45));
    }
  };

  /* Iced colourway: a few cold glints on the slot, same top-left light as the metal. */
  function spark(d, slot) {
    var spots = {
      ears: [[17, 23], [46, 23], [18, 27]],
      chain: [[28, 34], [33, 36], [31, 40]],
      mouth: [[28, 29], [32, 29], [35, 30]],
      watch: [[41, 45], [43, 46]],
      wrist: [[20, 47], [22, 47]],
      ring: [[43, 52], [44, 52]],
      neck: [[30, 35], [34, 36]],
      hat: [[22, 6], [32, 4], [41, 6]],
      nose: [[31, 26]],
      anklet: [[26, 68], [29, 68]],
      hand: [[40, 49], [44, 50]],
      lip: [[33, 31]]
    };
    var list = spots[slot] || [[30, 36], [34, 40]];
    var i;
    for (i = 0; i < list.length; i++) d.px(list[i][0], list[i][1], i % 2 ? '#8fd4ff' : '#f7fbff');
  }

  G.Parts = {
    body: body,
    underwear: underwear,
    smallBra: smallBra,
    eyes: eyes,
    mouths: mouths,
    holdsLips: holdsLips,
    hairBack: hairBack,
    hairFront: hairFront,
    items: items,
    spark: spark
  };
})(window.Glaia = window.Glaia || {});
