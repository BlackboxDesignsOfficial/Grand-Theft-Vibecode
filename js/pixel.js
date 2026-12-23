/* Glaia - pixel.js
 * Low-level pixel-art helpers: colour maths, a tiny drawing context that
 * works in logical "sprite pixels", outlining, cropping and scaled blits.
 */
(function (G) {
  'use strict';

  var SPRITE_W = 64;
  var SPRITE_H = 80;
  var OUTLINE = '#2a1f33';

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgbToHex(r, g, b) {
    var s = ((1 << 24) | (clamp(Math.round(r), 0, 255) << 16) |
      (clamp(Math.round(g), 0, 255) << 8) | clamp(Math.round(b), 0, 255)).toString(16);
    return '#' + s.slice(1);
  }

  /* f < 0 darkens toward black, f > 0 lightens toward white. */
  function shade(hex, f) {
    var c = hexToRgb(hex);
    if (f < 0) {
      var k = 1 + f;
      return rgbToHex(c.r * k, c.g * k, c.b * k);
    }
    return rgbToHex(c.r + (255 - c.r) * f, c.g + (255 - c.g) * f, c.b + (255 - c.b) * f);
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  /* Pen: wraps a 2D context with pixel-unit drawing primitives. */
  function Pen(ctx) { this.ctx = ctx; }

  Pen.prototype.rect = function (x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    this.ctx.fillStyle = col;
    this.ctx.fillRect(x, y, w, h);
  };

  Pen.prototype.px = function (x, y, col) { this.rect(x, y, 1, 1, col); };

  /* Rectangle with clipped pixel corners of radius r (0..3). */
  Pen.prototype.round = function (x, y, w, h, r, col) {
    var i;
    if (r <= 0) { this.rect(x, y, w, h, col); return; }
    var cut = [0, [1], [2, 1], [3, 1, 1], [4, 2, 1, 1]][Math.min(r, 4)];
    for (i = 0; i < cut.length; i++) {
      this.rect(x + cut[i], y + i, w - cut[i] * 2, 1, col);
      this.rect(x + cut[i], y + h - 1 - i, w - cut[i] * 2, 1, col);
    }
    this.rect(x, y + cut.length, w, h - cut.length * 2, col);
  };

  /* Horizontal-ish filled ellipse. */
  Pen.prototype.oval = function (x, y, w, h, col) {
    var cx = x + w / 2, cy = y + h / 2, rx = w / 2, ry = h / 2, yy, half, dy;
    for (yy = 0; yy < h; yy++) {
      dy = (y + yy + 0.5 - cy) / ry;
      half = rx * Math.sqrt(Math.max(0, 1 - dy * dy));
      var x0 = Math.round(cx - half), x1 = Math.round(cx + half);
      this.rect(x0, y + yy, x1 - x0, 1, col);
    }
  };

  /* Triangle pointing up, base at (x, y + h), apex centred. */
  Pen.prototype.triUp = function (x, y, w, h, col) {
    var i;
    for (i = 0; i < h; i++) {
      var span = Math.max(1, Math.round(w * (i + 1) / h));
      this.rect(x + Math.floor((w - span) / 2), y + i, span, 1, col);
    }
  };

  /* Adds a 1px outline around every opaque pixel on the canvas. */
  function outline(canvas, col) {
    var w = canvas.width, h = canvas.height;
    var ctx = canvas.getContext('2d');
    var img = ctx.getImageData(0, 0, w, h);
    var d = img.data;
    var oc = hexToRgb(col || OUTLINE);
    var mark = new Uint8Array(w * h);
    var x, y, i;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        i = y * w + x;
        if (d[i * 4 + 3] > 0) continue;
        if ((x > 0 && d[(i - 1) * 4 + 3] > 0) ||
            (x < w - 1 && d[(i + 1) * 4 + 3] > 0) ||
            (y > 0 && d[(i - w) * 4 + 3] > 0) ||
            (y < h - 1 && d[(i + w) * 4 + 3] > 0)) {
          mark[i] = 1;
        }
      }
    }
    for (i = 0; i < w * h; i++) {
      if (!mark[i]) continue;
      d[i * 4] = oc.r; d[i * 4 + 1] = oc.g; d[i * 4 + 2] = oc.b; d[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  /* Bounding box of opaque pixels, or null when empty. */
  function bounds(canvas) {
    var w = canvas.width, h = canvas.height;
    var d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    var minX = w, minY = h, maxX = -1, maxY = -1, x, y;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 0) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) return null;
    return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  }

  /* Draw src onto ctx at integer scale with smoothing disabled. */
  function blit(ctx, src, dx, dy, scale, flip) {
    ctx.imageSmoothingEnabled = false;
    if (flip) {
      ctx.save();
      ctx.translate(dx + src.width * scale, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(src, 0, 0, src.width * scale, src.height * scale);
      ctx.restore();
    } else {
      ctx.drawImage(src, dx, dy, src.width * scale, src.height * scale);
    }
  }

  G.Pixel = {
    SPRITE_W: SPRITE_W,
    SPRITE_H: SPRITE_H,
    OUTLINE: OUTLINE,
    clamp: clamp,
    shade: shade,
    hexToRgb: hexToRgb,
    rgbToHex: rgbToHex,
    makeCanvas: makeCanvas,
    Pen: Pen,
    outline: outline,
    bounds: bounds,
    blit: blit
  };
})(window.Glaia = window.Glaia || {});
