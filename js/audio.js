/* Glaia - audio.js
 * Procedural music and effects. Oscillators and noise only: no audio files.
 * Each area is a looping score. Hits, steps, and menus are one-shots.
 */
(function (G) {
  'use strict';

  var ctx = null;
  var master = null;
  var comp = null;
  var musicGain = null;
  var sfxGain = null;
  var noiseBuf = null;
  var layers = [];
  var cue = 0;
  var lastUi = 0;
  var feet = [0, 0];
  var footSide = [0, 0];
  var motors = [null, null];

  var MIN = [0, 3, 5, 7, 10];
  var MAJ = [0, 2, 4, 7, 9];
  var DOR = [0, 2, 3, 5, 7, 9, 10];
  var HAR = [0, 2, 3, 5, 7, 8, 11];
  var BLU = [0, 3, 5, 6, 7, 10];
  var PHR = [0, 1, 3, 5, 7, 8, 10];
  var WHO = [0, 2, 4, 6, 8, 10];

  function fit(s) {
    s = s || '';
    while (s.length < 16) s += '.';
    return s.slice(0, 16);
  }

  function make(o) {
    o.kick = fit(o.kick);
    o.snare = fit(o.snare);
    o.hat = fit(o.hat);
    o.bass = fit(o.bass);
    o.lead = fit(o.lead);
    o.pad = fit(o.pad);
    return o;
  }

  var SCORES = {
    title: make({
      bpm: 70, root: 98, scale: HAR, swing: 0, wave: 'sine', leadWave: 'sine', cutoff: 900,
      drum: 0.04, hatG: 0.018, bassG: 0.08, leadG: 0.03, padG: 0.06,
      kick: 'x...............', snare: '................', hat: '..x...x...x...x.',
      bass: '0.......3.......', lead: '....4.......7...', pad: '0...............'
    }),
    ward: make({
      bpm: 90, root: 110, scale: BLU, swing: 0.08, wave: 'triangle', leadWave: 'square', cutoff: 1400,
      drum: 0.14, hatG: 0.032, bassG: 0.11, leadG: 0.032, padG: 0.028,
      kick: 'x...x...x...x..x', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
      bass: '0.0.3.4.0.3.5.0.', lead: '..4...7...5...3.', pad: '0...............'
    }),
    downtown: make({
      bpm: 108, root: 131, scale: MAJ, swing: 0, wave: 'triangle', leadWave: 'square', cutoff: 2200,
      drum: 0.12, hatG: 0.03, bassG: 0.1, leadG: 0.034, padG: 0.03,
      kick: 'x.x.x..xx.x.x..x', snare: '....x.......x...', hat: 'xxxxxxxx.x.x.x.x',
      bass: '0.0.4.0.2.4.7.4.', lead: '4.7.4...2.4.7.4.', pad: '0.......4.......'
    }),
    club: make({
      bpm: 124, root: 87, scale: MIN, swing: 0, wave: 'square', leadWave: 'square', cutoff: 2200,
      drum: 0.2, hatG: 0.048, bassG: 0.12, leadG: 0.03, padG: 0.025,
      kick: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', hat: '.x.x.x.x.x.x.x.x',
      bass: '0.0.0.7.0.0.5.3.', lead: '..7...5...3...4.', pad: '0...............'
    }),
    casino: make({
      bpm: 96, root: 117, scale: DOR, swing: 0.16, wave: 'triangle', leadWave: 'sine', cutoff: 1600,
      drum: 0.1, hatG: 0.028, bassG: 0.09, leadG: 0.04, padG: 0.035,
      kick: 'x.....x.x.....x.', snare: '....x.......x...', hat: 'x.x.x.xxx.x.x.xx',
      bass: '0..4.0..3..5.0.7', lead: '4.7...2.4..7.5.4', pad: '0.......3.......'
    }),
    home: make({
      bpm: 60, root: 82, scale: MIN, swing: 0, wave: 'sine', leadWave: 'sine', cutoff: 700,
      drum: 0, hatG: 0, bassG: 0.07, leadG: 0.04, padG: 0.08,
      kick: '................', snare: '................', hat: '................',
      bass: '0.......5.......', lead: '....7...........', pad: '0...............'
    }),
    drive: make({
      bpm: 102, root: 92, scale: MIN, swing: 0, wave: 'sawtooth', leadWave: 'triangle', cutoff: 800,
      drum: 0.08, hatG: 0.02, bassG: 0.1, leadG: 0.025, padG: 0.02,
      kick: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
      bass: '0.0.0.0.7.5.3.5.', lead: '..3...5...7...3.', pad: '0...............'
    }),
    combat: make({
      bpm: 146, root: 73, scale: PHR, swing: 0, wave: 'square', leadWave: 'square', cutoff: 2400,
      drum: 0.22, hatG: 0.04, bassG: 0.14, leadG: 0.042, padG: 0.02,
      kick: 'x.xxx.x.x.xxx..x', snare: '..x...x...x...x.', hat: 'xxxxxxxxxxxxxxxx',
      bass: '0.0.1.0.6.1.0.1.', lead: '6.1.6.8.6...1.0.', pad: '0...............'
    }),
    shop: make({
      bpm: 98, root: 123, scale: MAJ, swing: 0, wave: 'triangle', leadWave: 'triangle', cutoff: 1500,
      drum: 0.08, hatG: 0.024, bassG: 0.08, leadG: 0.03, padG: 0.03,
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
      bass: '0...4...0...2...', lead: '..4...7...4...2.', pad: '0...............'
    }),
    guns: make({
      bpm: 110, root: 65, scale: PHR, swing: 0, wave: 'square', leadWave: 'square', cutoff: 1100,
      drum: 0.16, hatG: 0.03, bassG: 0.12, leadG: 0.03, padG: 0.02,
      kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x..x..x..x..x..x',
      bass: '0.1.0.6.0.1.0.8.', lead: '6...1...8...6...', pad: '0...............'
    }),
    tavern: make({
      bpm: 116, root: 98, scale: BLU, swing: 0.18, wave: 'triangle', leadWave: 'square', cutoff: 1700,
      drum: 0.15, hatG: 0.034, bassG: 0.11, leadG: 0.036, padG: 0.025,
      kick: 'x...x.x.x...x..x', snare: '....x.......x...', hat: 'x.x.x.xxx.x.x.x.',
      bass: '0.0.3.0.4.0.5.3.', lead: '..3.5...7...4.3.', pad: '0.......4.......'
    }),
    bank: make({
      bpm: 78, root: 131, scale: MAJ, swing: 0, wave: 'triangle', leadWave: 'sine', cutoff: 1300,
      drum: 0.07, hatG: 0.02, bassG: 0.08, leadG: 0.03, padG: 0.04,
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x...x.x.x...x.',
      bass: '0.....4.....2...', lead: '....4.....7.....', pad: '0...............'
    }),
    hospital: make({
      bpm: 64, root: 196, scale: WHO, swing: 0, wave: 'sine', leadWave: 'sine', cutoff: 1000,
      drum: 0, hatG: 0.012, bassG: 0.05, leadG: 0.03, padG: 0.07,
      kick: '................', snare: '................', hat: '....x.......x...',
      bass: '0.......2.......', lead: '....4.......6...', pad: '0...............'
    }),
    police: make({
      bpm: 114, root: 87, scale: MIN, swing: 0, wave: 'square', leadWave: 'square', cutoff: 1700,
      drum: 0.16, hatG: 0.03, bassG: 0.1, leadG: 0.03, padG: 0,
      kick: 'x.x.x.x.x.x.x.x.', snare: '..x...x...x...x.', hat: 'x.x.x.x.x.x.x.x.',
      bass: '0.0.0.5.0.0.3.5.', lead: '..7...5...3...5.', pad: '................'
    }),
    market: make({
      bpm: 128, root: 147, scale: MAJ, swing: 0, wave: 'square', leadWave: 'square', cutoff: 2400,
      drum: 0.1, hatG: 0.04, bassG: 0.08, leadG: 0.034, padG: 0.025,
      kick: 'x.x..xx.x.x..xx.', snare: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx',
      bass: '0.4.0.4.2.4.0.7.', lead: '4.7.4.2.4.7.2.4.', pad: '0.......4.......'
    }),
    pawn: make({
      bpm: 88, root: 104, scale: BLU, swing: 0.1, wave: 'triangle', leadWave: 'square', cutoff: 1500,
      drum: 0.1, hatG: 0.028, bassG: 0.09, leadG: 0.032, padG: 0.02,
      kick: 'x...x...x..x.x..', snare: '....x.......x...', hat: 'x.x..x.x.x..x.x.',
      bass: '0.3.0.4.6.4.3.0.', lead: '..6...4...3...7.', pad: '0...............'
    }),
    hall: make({
      bpm: 68, root: 65, scale: HAR, swing: 0, wave: 'sine', leadWave: 'triangle', cutoff: 800,
      drum: 0.05, hatG: 0.018, bassG: 0.1, leadG: 0.04, padG: 0.08,
      kick: 'x...............', snare: '........x.......', hat: '..x.......x.....',
      bass: '0.......6.....5.', lead: '....7.....6.....', pad: '0...............'
    }),
    arcade: make({
      bpm: 150, root: 220, scale: MAJ, swing: 0, wave: 'square', leadWave: 'square', cutoff: 3200,
      drum: 0.12, hatG: 0.05, bassG: 0.09, leadG: 0.05, padG: 0,
      kick: 'x.x.x.x.x.x.x.x.', snare: '....x...x...x...', hat: 'xxxx.xxx.xxx.xxx',
      bass: '0.0.4.4.2.2.0.4.', lead: '4.7.4.9.7.4.2.4.', pad: '................'
    }),
    pit: make({
      bpm: 138, root: 78, scale: MIN, swing: 0, wave: 'sine', leadWave: 'square', cutoff: 900,
      drum: 0.24, hatG: 0.04, bassG: 0.12, leadG: 0, padG: 0.02,
      kick: 'x.xxx.x.x.x.x.x.', snare: '..x...x...x...x.', hat: 'x.x.x.x.x.x.x.x.',
      bass: '0.0.0.0.0.1.0.0.', lead: '................', pad: '0...............'
    }),
    gym: make({
      bpm: 100, root: 98, scale: MIN, swing: 0, wave: 'triangle', leadWave: 'square', cutoff: 1400,
      drum: 0.14, hatG: 0.03, bassG: 0.1, leadG: 0.03, padG: 0,
      kick: 'x.x.x.x.x.x.x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
      bass: '0...0...5...0...', lead: '..5...7...5...3.', pad: '................'
    }),
    pier: make({
      bpm: 74, root: 87, scale: DOR, swing: 0, wave: 'triangle', leadWave: 'sine', cutoff: 900,
      drum: 0.06, hatG: 0.02, bassG: 0.09, leadG: 0.03, padG: 0.05,
      kick: 'x.......x.......', snare: '........x.......', hat: '..x...x...x...x.',
      bass: '0.....3.....4...', lead: '....7.....4.....', pad: '0...............'
    }),
    yard: make({
      bpm: 92, root: 61, scale: MIN, swing: 0, wave: 'sawtooth', leadWave: 'square', cutoff: 700,
      drum: 0.16, hatG: 0.03, bassG: 0.11, leadG: 0.025, padG: 0,
      kick: 'x..x..x..x..x.x.', snare: '....x..x....x..x', hat: 'x..x..x..x..x..x',
      bass: '0.0.1.0.0.6.0.1.', lead: '..6...1...6...0.', pad: '................'
    }),
    cafe: make({
      bpm: 104, root: 131, scale: MAJ, swing: 0.06, wave: 'triangle', leadWave: 'sine', cutoff: 1700,
      drum: 0.08, hatG: 0.024, bassG: 0.08, leadG: 0.034, padG: 0.04,
      kick: 'x...x.x.x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
      bass: '0.0.4.0.2.4.0.2.', lead: '..4.7...4.2...4.', pad: '0.......4.......'
    }),
    paper: make({
      bpm: 84, root: 156, scale: MAJ, swing: 0, wave: 'triangle', leadWave: 'triangle', cutoff: 2000,
      drum: 0.05, hatG: 0.04, bassG: 0.06, leadG: 0.025, padG: 0.02,
      kick: 'x.......x.......', snare: '..x...x...x...x.', hat: 'x..x...x..x...x.',
      bass: '0.......4.......', lead: '....2.....4.....', pad: '0...............'
    }),
    chop: make({
      bpm: 96, root: 69, scale: PHR, swing: 0, wave: 'sawtooth', leadWave: 'square', cutoff: 900,
      drum: 0.14, hatG: 0.03, bassG: 0.11, leadG: 0.03, padG: 0,
      kick: 'x.x..x.xx.x..x.x', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
      bass: '0.1.0.0.6.0.1.0.', lead: '..6...1...0...6.', pad: '................'
    }),
    garage: make({
      bpm: 110, root: 82, scale: MIN, swing: 0, wave: 'sawtooth', leadWave: 'square', cutoff: 1000,
      drum: 0.12, hatG: 0.03, bassG: 0.12, leadG: 0.03, padG: 0.02,
      kick: 'x.x.x..xx.x.x.x.', snare: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx',
      bass: '0.0.0.7.0.0.5.0.', lead: '..3...5...3...7.', pad: '0...............'
    })
  };

  var ROOM = {
    store: 'market',
    guns: 'guns',
    tavern: 'tavern',
    bank: 'bank',
    hospital: 'hospital',
    police: 'police',
    market: 'market',
    pawn: 'pawn',
    hall: 'hall',
    arcade: 'arcade',
    fightclub: 'pit',
    gym: 'gym',
    pier: 'pier',
    yard: 'yard',
    cafe: 'cafe',
    paper: 'paper',
    chop: 'chop',
    cars: 'garage',
    customs: 'garage',
    cityhall: 'bank',
    shop: 'shop'
  };

  function ensure() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.9;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.7;
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.82;
    musicGain.connect(master);
    sfxGain.connect(master);
    master.connect(comp);
    comp.connect(ctx.destination);
    var len = Math.floor(ctx.sampleRate);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuf.getChannelData(0);
    var i;
    for (i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function unlock() {
    var c = ensure();
    if (!c) return;
    if (c.state !== 'running') c.resume();
  }

  function playWhen(fn) {
    var c = ensure();
    if (!c) return;
    if (c.state === 'running') {
      fn();
      return;
    }
    var p = c.resume();
    if (p && p.then) p.then(function () { fn(); });
  }

  function bury(nodes, src) {
    src.onended = function () {
      var i;
      for (i = 0; i < nodes.length; i++) {
        try { nodes[i].disconnect(); } catch (e) {}
      }
    };
  }

  function env(gain, when, dur, peak) {
    var attack = Math.min(0.03, Math.max(0.004, dur * 0.22));
    var end = when + Math.max(attack + 0.012, dur);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
  }

  function tone(when, freq, dur, type, peak, dest, sweep, cut) {
    if (!(freq > 0) || !(dur > 0) || !(peak > 0) || !dest) return;
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    var nodes;
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, freq), when);
    if (sweep && sweep > 0) o.frequency.exponentialRampToValueAtTime(Math.max(20, sweep), when + dur);
    env(g, when, dur, peak);
    if (cut > 0) {
      var filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(cut, when);
      o.connect(filt);
      filt.connect(g);
      nodes = [o, filt, g];
    } else {
      o.connect(g);
      nodes = [o, g];
    }
    g.connect(dest);
    o.start(when);
    o.stop(when + dur + 0.04);
    bury(nodes, o);
  }

  function burst(when, dur, peak, dest, shape) {
    if (!noiseBuf || !(dur > 0) || !(peak > 0) || !dest) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var filt = ctx.createBiquadFilter();
    filt.Q.value = 0.7;
    if (shape === 'hat') {
      filt.type = 'highpass';
      filt.frequency.value = 5000;
    } else if (shape === 'low') {
      filt.type = 'lowpass';
      filt.frequency.value = 380;
    } else if (shape === 'mid') {
      filt.type = 'bandpass';
      filt.frequency.value = 900;
    } else if (shape === 'crack') {
      filt.type = 'highpass';
      filt.frequency.value = 1800;
    } else if (shape === 'blood') {
      filt.type = 'bandpass';
      filt.frequency.value = 480;
      filt.Q.value = 0.55;
    } else {
      filt.type = 'lowpass';
      filt.frequency.value = 2000;
    }
    var g = ctx.createGain();
    env(g, when, dur, peak);
    src.connect(filt);
    filt.connect(g);
    g.connect(dest);
    var off = Math.random() * Math.max(0.01, noiseBuf.duration - dur - 0.02);
    src.start(when, off, dur);
    src.stop(when + dur + 0.03);
    bury([src, filt, g], src);
  }

  function shotNoise(when, dur, peak, freq, q) {
    if (!noiseBuf || !(dur > 0)) return;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = q || 0.7;
    filt.frequency.setValueAtTime(Math.max(80, freq), when);
    var g = ctx.createGain();
    env(g, when, dur, peak);
    src.connect(filt);
    filt.connect(g);
    g.connect(sfxGain);
    src.start(when, Math.random() * 0.4, dur);
    src.stop(when + dur + 0.03);
    bury([src, filt, g], src);
    return filt;
  }

  function at(s, i) {
    if (!s || i < 0 || i >= s.length) return '.';
    return s.charAt(i);
  }

  function degreeHz(score, ch, oct) {
    if (!ch || ch === '.' || ch === '-' || ch === ' ') return 0;
    var idx = ch.charCodeAt(0) - 48;
    if (idx < 0 || idx > 9) return 0;
    var semi = score.scale[idx % score.scale.length];
    return score.root * Math.pow(2, semi / 12) * oct;
  }

  function scheduleStep(score, layer, when) {
    var i = layer.step % 16;
    var dur = (60 / score.bpm) / 2;
    var swing = (i % 2) ? (score.swing || 0) * dur : 0;
    var t = when + swing;
    var dest = layer.gain;
    var drum = score.drum || 0;
    var ch = at(score.kick, i);
    if (drum && (ch === 'x' || ch === 'o')) {
      tone(t, ch === 'o' ? 110 : 148, 0.11, 'sine', drum * (ch === 'o' ? 0.45 : 1), dest, 42);
    }
    ch = at(score.snare, i);
    if (drum && (ch === 'x' || ch === 'o')) {
      tone(t, 190, 0.07, 'triangle', drum * 0.45, dest, 90);
      burst(t, 0.08, drum * (ch === 'o' ? 0.35 : 0.7), dest, 'crack');
    }
    var hatG = (typeof score.hatG === 'number') ? score.hatG : 0.03;
    ch = at(score.hat, i);
    if (hatG && (ch === 'x' || ch === 'o')) burst(t, 0.028, hatG * (ch === 'o' ? 0.45 : 1), dest, 'hat');
    var bassG = (typeof score.bassG === 'number') ? score.bassG : 0.1;
    ch = at(score.bass, i);
    var fb = degreeHz(score, ch, 0.5);
    var bassCut = (score.wave === 'sawtooth' || score.wave === 'square') ? 640 : 0;
    if (fb && bassG) tone(t, fb, dur * 0.86, score.wave || 'triangle', bassG, dest, 0, bassCut);
    var leadG = (typeof score.leadG === 'number') ? score.leadG : 0.032;
    ch = at(score.lead, i);
    var fl = degreeHz(score, ch, 2);
    if (fl && leadG) {
      var o = ctx.createOscillator();
      var filt = ctx.createBiquadFilter();
      var g = ctx.createGain();
      o.type = score.leadWave || 'square';
      o.frequency.setValueAtTime(fl, t);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(score.cutoff || 1600, t);
      env(g, t, dur * 0.7, leadG);
      o.connect(filt);
      filt.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + dur * 0.7 + 0.04);
      bury([o, filt, g], o);
    }
    var padG = (typeof score.padG === 'number') ? score.padG : 0;
    ch = at(score.pad, i);
    var prev = at(score.pad, (i + 15) % 16);
    var fp = degreeHz(score, ch, 1);
    if (fp && padG && (i === 0 || prev === '.' || prev === '-')) {
      tone(t, fp, dur * 8, 'sine', padG, dest, 0);
      tone(t, fp * 1.5, dur * 8, 'sine', padG * 0.35, dest, 0);
    }
  }

  function startBed(id) {
    if (!ctx || !musicGain) return;
    var i;
    for (i = 0; i < layers.length; i++) {
      if (layers[i].id === id && !layers[i].dieAt) return;
    }
    var now = ctx.currentTime;
    for (i = 0; i < layers.length; i++) {
      var old = layers[i];
      if (old.dieAt) continue;
      old.dieAt = now + 0.9;
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(Math.max(0.0001, old.gain.gain.value), now);
      old.gain.gain.linearRampToValueAtTime(0.0001, now + 0.75);
    }
    while (layers.length > 2) {
      var drop = layers.shift();
      try { drop.gain.disconnect(); } catch (e) {}
    }
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(1, now + 0.6);
    g.connect(musicGain);
    layers.push({ id: id, gain: g, step: 0, next: now + 0.03, dieAt: 0 });
    if (id === 'combat') {
      tone(now, 92, 0.22, 'sawtooth', 0.07, sfxGain, 36, 480);
      burst(now, 0.16, 0.1, sfxGain, 'low');
    }
  }

  function pump() {
    var now = ctx.currentTime;
    var horizon = now + 0.2;
    var i;
    for (i = layers.length - 1; i >= 0; i--) {
      var layer = layers[i];
      if (layer.dieAt && now >= layer.dieAt) {
        try { layer.gain.disconnect(); } catch (e) {}
        layers.splice(i, 1);
        continue;
      }
      var score = SCORES[layer.id] || SCORES.ward;
      var step = (60 / score.bpm) / 2;
      var guard = 0;
      if (layer.next < now - 0.02) layer.next = now + 0.02;
      while (layer.next < horizon && guard < 6) {
        scheduleStep(score, layer, layer.next);
        layer.step = (layer.step + 1) % 16;
        layer.next += step;
        guard++;
      }
    }
  }

  function titleOn() {
    var screen = document.getElementById('title-screen');
    return !!(screen && !screen.hidden);
  }

  function resolve(place) {
    if (!place) return 'ward';
    if (place.indexOf('room:') === 0) return ROOM[place.slice(5)] || 'shop';
    if (SCORES[place]) return place;
    return 'ward';
  }

  function placeNow() {
    if (titleOn()) return 'title';
    if (G.Combat && G.Combat.busy && G.Combat.busy()) return 'combat';
    if (G.Town && G.Town.musicPlace) return G.Town.musicPlace();
    return 'ward';
  }

  function take(span) {
    var t = ctx.currentTime;
    if (cue < t) cue = t;
    var out = cue;
    cue = out + (span || 0.1);
    return out;
  }

  function fire(when, kind, evt) {
    var quiet = !!(evt && evt.quiet);
    var n = 1;
    var gap = 0.07;
    var body = 170;
    var dur = 0.07;
    var noise = 0.24;
    var hp = 1400;
    if (kind === 'shotgun') {
      body = 78; dur = 0.16; noise = 0.4; hp = 520;
    } else if (kind === 'rifle') {
      body = 230; dur = 0.055; noise = 0.3; hp = 2400;
    } else if (kind === 'smg') {
      n = 4; body = 190; dur = 0.035; noise = 0.14; hp = 1700; gap = 0.055;
    }
    if (quiet) {
      n = 1; noise = 0.045; hp = 480; body = 110; dur = 0.05;
    }
    var i;
    for (i = 0; i < n; i++) {
      var t = when + i * gap;
      tone(t, body, dur, 'sine', quiet ? 0.06 : 0.2, sfxGain, body * 0.42);
      shotNoise(t, dur, quiet ? 0.04 : noise, hp, kind === 'shotgun' ? 0.45 : 0.8);
      if (!quiet) tone(t + dur * 0.8, 2400, 0.012, 'square', 0.025, sfxGain, 900);
    }
  }

  function impact(when, evt) {
    var gun = (evt && evt.gun) || 'pistol';
    if (evt && evt.blocked) {
      tone(when, 980, 0.045, 'square', 0.11, sfxGain, 380);
      tone(when, 1540, 0.03, 'square', 0.05, sfxGain, 700);
      burst(when, 0.04, 0.07, sfxGain, 'crack');
      return;
    }
    if (gun === 'shotgun') {
      var i;
      for (i = 0; i < 5; i++) {
        burst(when + i * 0.018, 0.03, 0.09, sfxGain, 'mid');
        tone(when + i * 0.018, 130 - i * 10, 0.035, 'sine', 0.06, sfxGain, 55);
      }
      return;
    }
    var crit = !!(evt && evt.crit);
    burst(when, 0.028, crit ? 0.16 : 0.1, sfxGain, 'crack');
    tone(when, crit ? 86 : 118, 0.06, 'sine', crit ? 0.16 : 0.09, sfxGain, 42);
  }

  function spray(when, evt) {
    if (!evt || !(evt.dmg > 0)) return;
    var kill = !!evt.kill;
    var mag = kill ? 0.2 : (evt.blocked ? 0.05 : (evt.crit ? 0.14 : 0.1));
    var n = kill ? 5 : 3;
    var i;
    for (i = 0; i < n; i++) {
      burst(when + i * 0.026, kill ? 0.08 : 0.045, mag * (1 - i * 0.12), sfxGain, 'blood');
    }
    if (kill) tone(when + 0.02, 150, 0.16, 'sine', 0.07, sfxGain, 36);
  }

  function blunt(when, evt) {
    var crit = !!(evt && evt.crit);
    var blocked = !!(evt && evt.blocked);
    var peak = blocked ? 0.1 : (crit ? 0.26 : 0.17);
    tone(when, blocked ? 68 : (crit ? 58 : 86), blocked ? 0.06 : 0.12, 'sine', peak, sfxGain, 32);
    burst(when, 0.045, peak * 0.75, sfxGain, 'low');
    if (blocked) tone(when, 220, 0.04, 'square', 0.07, sfxGain, 90);
  }

  function slash(when, evt) {
    var crit = !!(evt && evt.crit);
    var dur = crit ? 0.12 : 0.08;
    var filt = shotNoise(when, dur, crit ? 0.2 : 0.13, 2200, 0.6);
    if (filt) filt.frequency.exponentialRampToValueAtTime(380, when + dur);
    tone(when, 720, dur, 'sawtooth', 0.035, sfxGain, 180);
    if (evt && evt.blocked) tone(when, 1200, 0.04, 'square', 0.08, sfxGain, 420);
  }

  function boom(when, kind) {
    var big = kind === 'c4';
    var molotov = kind === 'molotov' || kind === 'molotov-edge';
    var splash = kind === 'splash';
    var peak = splash ? 0.12 : (big ? 0.38 : 0.26);
    var dur = splash ? 0.12 : (big ? 0.42 : 0.26);
    tone(when, big ? 48 : (molotov ? 96 : 70), dur, 'sine', peak, sfxGain, 26);
    burst(when, dur, peak, sfxGain, molotov ? 'mid' : 'low');
    if (molotov) burst(when + 0.04, 0.18, 0.1, sfxGain, 'crack');
  }

  function dry(when) {
    tone(when, 1860, 0.018, 'square', 0.06, sfxGain, 700);
    tone(when + 0.028, 1100, 0.014, 'square', 0.035, sfxGain, 500);
  }

  function whoosh(when) {
    shotNoise(when, 0.09, 0.07, 640, 0.5);
    tone(when, 280, 0.08, 'triangle', 0.045, sfxGain, 640);
  }

  function scuff(when) {
    burst(when, 0.05, 0.1, sfxGain, 'low');
    burst(when + 0.08, 0.045, 0.07, sfxGain, 'low');
  }

  function chime(when) {
    tone(when, 523, 0.12, 'sine', 0.055, sfxGain, 0);
    tone(when + 0.07, 659, 0.14, 'sine', 0.045, sfxGain, 0);
  }

  function crackle(when) {
    burst(when, 0.07, 0.07, sfxGain, 'crack');
    burst(when + 0.04, 0.05, 0.045, sfxGain, 'mid');
  }

  function combat(evt) {
    if (!evt) return;
    playWhen(function () {
      var kind = evt.kind;
      if (kind === 'hit') {
        var gun = evt.gun || '';
        var ranged = !!evt.ranged || gun === 'pistol' || gun === 'shotgun' || gun === 'rifle' || gun === 'smg';
        if (ranged) {
          var span = gun === 'smg' ? 0.3 : (gun === 'shotgun' ? 0.22 : 0.14);
          var t0 = take(span);
          fire(t0, gun || 'pistol', evt);
          impact(t0 + (gun === 'rifle' ? 0.045 : 0.08), evt);
          spray(t0 + 0.09, evt);
        } else if (evt.tool === 'blade') {
          var t1 = take(0.16);
          slash(t1, evt);
          spray(t1 + 0.04, evt);
        } else {
          var t2 = take(0.15);
          blunt(t2, evt);
          spray(t2 + 0.03, evt);
        }
      } else if (kind === 'miss') dry(take(0.08));
      else if (kind === 'boom') {
        var tb = take(evt.boom === 'splash' ? 0.14 : 0.32);
        boom(tb, evt.boom || 'frag');
        spray(tb + 0.04, evt);
      } else if (kind === 'guard') whoosh(take(0.1));
      else if (kind === 'flee') scuff(take(0.12));
      else if (kind === 'heal') chime(take(0.12));
      else if (kind === 'burn') {
        crackle(take(0.08));
        if (evt.kill) spray(ctx.currentTime, evt);
      }
    });
  }

  function ui(kind) {
    playWhen(function () {
      var t = ctx.currentTime;
      if ((kind === 'click' || kind === 'move') && t - lastUi < 0.04) return;
      lastUi = t;
      if (kind === 'open') tone(t, 240, 0.09, 'triangle', 0.07, sfxGain, 740);
      else if (kind === 'close') tone(t, 540, 0.08, 'triangle', 0.06, sfxGain, 150);
      else if (kind === 'deny') tone(t, 130, 0.1, 'square', 0.05, sfxGain, 70);
      else if (kind === 'move') tone(t, 760, 0.022, 'square', 0.028, sfxGain, 0);
      else tone(t, 990, 0.028, 'square', 0.042, sfxGain, 620);
    });
  }

  function stepSound(surface, id) {
    var alt = footSide[id] ? 1 : 0;
    footSide[id] = 1 - alt;
    var t = ctx.currentTime;
    var soft = surface === 'soft';
    var room = surface === 'room';
    var peak = soft ? 0.045 : (room ? 0.065 : 0.1);
    var f = (soft ? 170 : (room ? 140 : 96)) * (alt ? 1.08 : 0.92);
    tone(t, f, soft ? 0.035 : 0.055, 'sine', peak, sfxGain, f * 0.55);
    burst(t, soft ? 0.028 : 0.04, peak, sfxGain, soft ? 'mid' : 'low');
  }

  function motor(id, speed, engine) {
    if (!ctx || !sfxGain) return;
    var freq = 40 + Math.max(0.25, speed) * 18 + (engine || 0) * 6;
    var m = motors[id];
    if (!m) {
      var o1 = ctx.createOscillator();
      var o2 = ctx.createOscillator();
      var filt = ctx.createBiquadFilter();
      var g = ctx.createGain();
      o1.type = 'sawtooth';
      o2.type = 'square';
      o2.detune.value = 7;
      filt.type = 'lowpass';
      filt.frequency.value = 260;
      g.gain.value = 0.0001;
      o1.connect(filt);
      o2.connect(filt);
      filt.connect(g);
      g.connect(sfxGain);
      o1.start();
      o2.start();
      m = motors[id] = { o1: o1, o2: o2, f: filt, g: g };
    }
    var t = ctx.currentTime;
    m.o1.frequency.setTargetAtTime(freq, t, 0.12);
    m.o2.frequency.setTargetAtTime(freq * 0.5, t, 0.12);
    m.g.gain.setTargetAtTime(0.028 + Math.min(0.045, Math.max(0, speed) * 0.018), t, 0.1);
  }

  function silence(id) {
    var m = motors[id];
    if (!m || !ctx) return;
    motors[id] = null;
    var t = ctx.currentTime;
    try {
      m.g.gain.cancelScheduledValues(t);
      m.g.gain.setValueAtTime(Math.max(0.0001, m.g.gain.value), t);
      m.g.gain.linearRampToValueAtTime(0.0001, t + 0.08);
    } catch (e) {}
    setTimeout(function () {
      try {
        m.o1.stop();
        m.o2.stop();
        m.o1.disconnect();
        m.o2.disconnect();
        m.f.disconnect();
        m.g.disconnect();
      } catch (err) {}
    }, 140);
  }

  function stepBodies(dt) {
    var list = (G.Town && G.Town.motion) ? (G.Town.motion() || []) : [];
    var seen = [false, false];
    var i;
    for (i = 0; i < list.length; i++) {
      var m = list[i];
      var id = m.id ? 1 : 0;
      seen[id] = true;
      if (m.mode === 'drive') {
        feet[id] = 0;
        motor(id, m.speed || 1, m.engine || 0);
      } else {
        silence(id);
        var gap = m.surface === 'soft' ? 0.48 : (m.surface === 'room' ? 0.4 : 0.36);
        feet[id] += dt;
        if (feet[id] >= gap) {
          feet[id] = 0;
          stepSound(m.surface, id);
        }
      }
    }
    if (!seen[0]) { silence(0); feet[0] = 0; }
    if (!seen[1]) { silence(1); feet[1] = 0; }
  }

  function tick(dt) {
    if (!ctx || ctx.state !== 'running') return;
    if (!(dt > 0)) dt = 0;
    startBed(resolve(placeNow()));
    pump();
    stepBodies(dt);
  }

  function menuHit(node) {
    if (!node || !node.closest) return false;
    if (node.closest('#town')) return false;
    if (node.closest('.combat-stage')) return false;
    if (node.closest('button, a, select, label, .btn, .chip, .die, .reel-art, .wheel-stage, .mini-stage, .meter')) return true;
    return false;
  }

  function arm() {
    window.addEventListener('pointerdown', function () { unlock(); }, true);
    window.addEventListener('keydown', function () { unlock(); }, true);
    document.addEventListener('click', function (e) {
      unlock();
      if (menuHit(e.target)) ui('click');
    }, true);
  }

  arm();

  G.Audio = {
    tick: tick,
    ui: ui,
    combat: combat,
    unlock: unlock
  };
})(window.Glaia = window.Glaia || {});
