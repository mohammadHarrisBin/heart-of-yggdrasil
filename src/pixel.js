// Tiny pixel-art toolkit. All colours are packed as little-endian ABGR uint32 values.

export const SHADES = 16;
export const SHADE_FACTORS = Array.from({ length: SHADES }, (_, i) => Math.pow(0.9, i));

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function C(hex, a = 255) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (((a & 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

export function unpack(p) {
  return [p & 255, (p >>> 8) & 255, (p >>> 16) & 255, (p >>> 24) & 255];
}

export function pack(r, g, b, a = 255) {
  return (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0;
}

export function cssColor(p) {
  const [r, g, b, a] = unpack(p);
  return `rgba(${r},${g},${b},${(a / 255).toFixed(3)})`;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function shadeCopy(src, factor, white = false) {
  const out = new Uint32Array(src.length);
  for (let i = 0; i < src.length; i++) {
    const p = src[i];
    const a = p >>> 24;
    if (!a) continue;
    if (white) {
      const v = Math.round(255 * factor);
      out[i] = (((a & 255) << 24) | (v << 16) | (v << 8) | v) >>> 0;
    } else {
      const r = Math.min(255, Math.round((p & 255) * factor));
      const g = Math.min(255, Math.round(((p >>> 8) & 255) * factor));
      const b = Math.min(255, Math.round(((p >>> 16) & 255) * factor));
      out[i] = (((a & 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
  }
  return out;
}

/** A prepared frame includes 16 pre-shaded copies for the software renderer. */
export function prepareFrame(data, w, h, shades = SHADES) {
  const arr = data instanceof Uint32Array ? data.slice() : new Uint32Array(data);
  const shaded = [];
  for (let i = 0; i < shades; i++) shaded.push(shadeCopy(arr, SHADE_FACTORS[i] || 0.2));
  return { w, h, data: arr, shaded, white: shadeCopy(arr, 1, true) };
}

export function frameFromCanvas(canvas, shades = SHADES) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return prepareFrame(new Uint32Array(img.data.buffer.slice(0)), canvas.width, canvas.height, shades);
}

export function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

/** A small software pixel buffer with crisp, non-antialiased primitives. */
export class PixBuf {
  constructor(w, h) {
    this.w = w | 0;
    this.h = h | 0;
    this.data = new Uint32Array(this.w * this.h);
  }

  px(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data[y * this.w + x] = c >>> 0;
  }

  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.data[y * this.w + x];
  }

  rect(x, y, w, h, c) {
    x = Math.round(x);
    y = Math.round(y);
    w = Math.round(w);
    h = Math.round(h);
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(this.w, x + w);
    const y1 = Math.min(this.h, y + h);
    for (let yy = y0; yy < y1; yy++) {
      const row = yy * this.w;
      for (let xx = x0; xx < x1; xx++) this.data[row + xx] = c >>> 0;
    }
  }

  clearRect(x, y, w, h) {
    x = Math.round(x);
    y = Math.round(y);
    for (let yy = Math.max(0, y); yy < Math.min(this.h, y + h); yy++) {
      for (let xx = Math.max(0, x); xx < Math.min(this.w, x + w); xx++) {
        this.data[yy * this.w + xx] = 0;
      }
    }
  }

  ellipse(cx, cy, rx, ry, c) {
    const y0 = Math.floor(cy - ry);
    const y1 = Math.ceil(cy + ry);
    const x0 = Math.floor(cx - rx);
    const x1 = Math.ceil(cx + rx);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1.02) this.px(x, y, c);
      }
    }
  }

  circle(cx, cy, r, c) {
    this.ellipse(cx, cy, r, r, c);
  }

  ring(cx, cy, rx, ry, thickness, c) {
    const y0 = Math.floor(cy - ry);
    const y1 = Math.ceil(cy + ry);
    const x0 = Math.floor(cx - rx);
    const x1 = Math.ceil(cx + rx);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d <= 1.02 && d >= (1 - thickness / Math.max(rx, ry)) ** 2) this.px(x, y, c);
      }
    }
  }

  line(x0, y0, x1, y1, c, thick = 1, a = 255) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const cc = a === 255 ? c : (c & 0x00ffffff) | ((a & 255) << 24);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    const t = Math.max(1, thick | 0);
    const off = (t - 1) >> 1;
    let guard = 0;
    while (guard++ < 4000) {
      if (a === 255) {
        this.rect(x0 - off, y0 - off, t, t, cc);
      } else {
        // manual alpha composite for translucent pixels
        for (let yy = y0 - off; yy < y0 - off + t; yy++) {
          for (let xx = x0 - off; xx < x0 - off + t; xx++) this.blend(xx, yy, c, a);
        }
      }
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  blend(x, y, c, a = 255) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    const dst = this.data[i];
    if (!dst || a >= 255) {
      this.data[i] = (c & 0x00ffffff) | 255 << 24;
      return;
    }
    const [dr, dg, db, da] = unpack(dst);
    const [sr, sg, sb] = unpack(c);
    const sa = a / 255;
    const outA = sa + (da / 255) * (1 - sa);
    const r = Math.round((sr * sa + dr * (da / 255) * (1 - sa)) / outA);
    const g = Math.round((sg * sa + dg * (da / 255) * (1 - sa)) / outA);
    const b = Math.round((sb * sa + db * (da / 255) * (1 - sa)) / outA);
    this.data[i] = pack(r, g, b, Math.round(outA * 255));
  }

  glow(cx, cy, r, color, maxA = 80) {
    const c = typeof color === 'string' ? C(color) : color >>> 0;
    const [rr, gg, bb] = unpack(c);
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const d = Math.hypot(x - cx, y - cy) / r;
        if (d < 1) {
          const a = Math.round(maxA * (1 - d) ** 2);
          if (a > 2) this.blend(x, y, pack(rr, gg, bb), a);
        }
      }
    }
  }

  poly(points, c, a = 255) {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of points) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    const yStart = Math.floor(minY);
    const yEnd = Math.ceil(maxY);
    for (let y = yStart; y <= yEnd; y++) {
      const yc = y + 0.5;
      const xs = [];
      for (let i = 0; i < points.length; i++) {
        const [x0, y0] = points[i];
        const [x1, y1] = points[(i + 1) % points.length];
        if (y0 === y1) continue;
        if ((y0 <= yc && y1 > yc) || (y1 <= yc && y0 > yc)) {
          xs.push(x0 + ((yc - y0) * (x1 - x0)) / (y1 - y0));
        }
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xa = Math.ceil(xs[k] - 0.5);
        const xb = Math.floor(xs[k + 1] - 0.5);
        for (let x = xa; x <= xb; x++) {
          if (a === 255) this.px(x, y, c);
          else {
            const [rr, gg, bb] = unpack(c);
            this.blend(x, y, pack(rr, gg, bb), a);
          }
        }
      }
    }
  }

  /** Rotated rectangle. cx/cy is the centre, angle in radians. */
  rotRect(cx, cy, len, wid, angle, c, a = 255) {
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const hl = len / 2;
    const hw = wid / 2;
    const pts = [
      [-hl, -hw],
      [hl, -hw],
      [hl, hw],
      [-hl, hw],
    ].map(([x, y]) => [cx + x * ca - y * sa, cy + x * sa + y * ca]);
    this.poly(pts, c, a);
  }

  stamp(other, ox = 0, oy = 0, flipX = false) {
    for (let y = 0; y < other.h; y++) {
      for (let x = 0; x < other.w; x++) {
        const p = other.data[y * other.w + x];
        if (!p) continue;
        const dx = ox + (flipX ? other.w - 1 - x : x);
        this.px(dx, oy + y, p);
      }
    }
  }

  frame(shades = SHADES) {
    return prepareFrame(this.data, this.w, this.h, shades);
  }
}

/** Deterministic dither noise over a rectangular area. */
export function speckle(pb, rng, x, y, w, h, colors, density = 0.08) {
  for (let i = 0; i < w * h * density; i++) {
    const px = x + Math.floor(rng() * w);
    const py = y + Math.floor(rng() * h);
    pb.px(px, py, colors[Math.floor(rng() * colors.length)]);
  }
}
