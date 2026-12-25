// Original 64x64 pixel textures for walls, floors, ceilings and rune gates.
import { C, PixBuf, mulberry32, prepareFrame } from './pixel.js';

export const GLYPHS = {
  a: [
    '...#...',
    '..###..',
    '..#.#..',
    '.#...#.',
    '#..#..#',
    '...#...',
    '..#.#..',
    '.#...#.',
    '#.....#',
  ],
  b: [
    '#.....#',
    '#.....#',
    '##...##',
    '.#...#.',
    '..#.#..',
    '...#...',
    '..###..',
    '.#...#.',
    '#.....#',
  ],
  c: [
    '...#...',
    '..###..',
    '.#.#.#.',
    '#..#..#',
    '...#...',
    '..#.#..',
    '.#...#.',
    '#..#..#',
    '...#...',
  ],
  d: [
    '#..#..#',
    '.#.#.#.',
    '..###..',
    '...#...',
    '#######',
    '...#...',
    '..###..',
    '.#.#.#.',
    '#..#..#',
  ],
};

export function drawGlyph(pb, x, y, scale, glyph, color, glowColor = null) {
  const g = GLYPHS[glyph] || GLYPHS.a;
  for (let row = 0; row < g.length; row++) {
    for (let col = 0; col < g[row].length; col++) {
      if (g[row][col] !== '#') continue;
      if (glowColor) {
        // soft halo around glyph pixels
        for (let yy = -1; yy <= 1; yy++) {
          for (let xx = -1; xx <= 1; xx++) {
            pb.blend(x + col * scale + xx, y + row * scale + yy, glowColor, 42);
          }
        }
      }
      pb.rect(x + col * scale, y + row * scale, scale, scale, color);
    }
  }
}

function speck(pb, rng, x0, y0, x1, y1, colors, count) {
  for (let i = 0; i < count; i++) {
    const x = x0 + Math.floor(rng() * (x1 - x0));
    const y = y0 + Math.floor(rng() * (y1 - y0));
    pb.px(x, y, colors[Math.floor(rng() * colors.length)]);
  }
}

function texBark() {
  const pb = new PixBuf(64, 64);
  const rng = mulberry32(11);
  pb.rect(0, 0, 64, 64, C('#291a12'));
  // vertical plates of bark
  for (let x = 0; x < 64; x += 8) {
    pb.rect(x, 0, 2, 64, C('#1a100c'));
    pb.rect(x + 2, 0, 3, 64, C('#3c281b'));
    pb.rect(x + 5, 0, 2, 64, C('#2f1f16'));
  }
  // wavy grooves
  for (let i = 0; i < 26; i++) {
    let x = Math.floor(rng() * 64);
    let y = Math.floor(rng() * 64);
    const len = 8 + Math.floor(rng() * 22);
    const col = rng() < 0.5 ? C('#160e0b') : C('#553a25');
    for (let k = 0; k < len; k++) {
      pb.px(x, y, col);
      if (rng() < 0.34) x += rng() < 0.5 ? -1 : 1;
      y = (y + 1) % 64;
      x = (x + 64) % 64;
    }
  }
  // knots
  for (const [kx, ky] of [
    [20, 22],
    [48, 46],
    [36, 8],
  ]) {
    pb.ellipse(kx, ky, 5, 7, C('#140d0a'));
    pb.ellipse(kx, ky, 3, 5, C('#3a2518'));
    pb.ellipse(kx, ky, 1.5, 2.5, C('#0f0907'));
    pb.px(kx - 1, ky - 2, C('#6c4a2c'));
  }
  // moss and lichen
  for (let i = 0; i < 8; i++) {
    const cx = Math.floor(rng() * 64);
    const cy = Math.floor(rng() * 64);
    for (let k = 0; k < 14; k++) {
      const a = rng() * Math.PI * 2;
      const r = rng() * 7;
      pb.px((cx + Math.cos(a) * r + 64) % 64, (cy + Math.sin(a) * r + 64) % 64, rng() < 0.5 ? C('#506b2e') : C('#7d9843'));
    }
  }
  // tiny amber sap glints
  speck(pb, rng, 0, 0, 64, 64, [C('#c67b33'), C('#8f5625')], 20);
  // dark seam on tile edge
  pb.rect(0, 0, 64, 2, C('#120b08'));
  pb.rect(0, 62, 64, 2, C('#120b08'));
  return prepareFrame(pb.data, 64, 64);
}

function texRoots() {
  const pb = new PixBuf(64, 64);
  const rng = mulberry32(23);
  pb.rect(0, 0, 64, 64, C('#171218'));
  // dark chasm blocks
  for (let i = 0; i < 12; i++) {
    pb.rect(Math.floor(rng() * 64), Math.floor(rng() * 64), 4 + Math.floor(rng() * 8), 3 + Math.floor(rng() * 5), C('#0f0b10'));
  }
  // thick twisting roots
  const roots = [
    { x: -4, y: 8, dx: 1, dy: 0.65, len: 70, c: '#3d2a26', h: '#6e4c40', w: 7 },
    { x: 54, y: -5, dx: -0.75, dy: 1, len: 74, c: '#352422', h: '#5d4038', w: 6 },
    { x: 20, y: 68, dx: 0.42, dy: -1, len: 76, c: '#2d1f22', h: '#55403c', w: 5 },
    { x: -8, y: 50, dx: 1, dy: -0.35, len: 60, c: '#42292a', h: '#7a4f45', w: 5 },
    { x: 64, y: 26, dx: -0.9, dy: 0.55, len: 55, c: '#3a2624', h: '#68453c', w: 4 },
  ];
  for (const r of roots) {
    let x = r.x;
    let y = r.y;
    for (let k = 0; k < r.len; k++) {
      const wob = Math.sin(k * 0.3 + r.x) * 2.2;
      const px = x - r.dy * wob;
      const py = y + r.dx * wob;
      pb.rect(px, py, r.w, r.w, C('#120d11'));
      pb.rect(px + 1, py + 1, Math.max(1, r.w - 3), Math.max(1, r.w - 3), C(r.c));
      if (r.w > 4) pb.rect(px + 1, py + 1, 1, Math.max(2, r.w - 4), C(r.h));
      x += r.dx;
      y += r.dy;
    }
  }
  // small tendrils
  for (let i = 0; i < 10; i++) {
    const x0 = Math.floor(rng() * 64);
    const y0 = Math.floor(rng() * 64);
    pb.line(x0, y0, x0 + (rng() * 20 - 10), y0 + (rng() * 20 - 10), C('#4a3130'), 1);
  }
  // glowing spores
  for (const [x, y] of [
    [10, 20],
    [46, 12],
    [55, 42],
    [24, 52],
    [38, 30],
    [6, 56],
  ]) {
    pb.glow(x, y, 4, C('#3fe0c0'), 55);
    pb.rect(x, y, 2, 2, C('#86ffe6'));
    pb.px(x, y, C('#e6fffa'));
  }
  speck(pb, rng, 0, 0, 64, 64, [C('#5c4337'), C('#2b3e3a')], 28);
  pb.rect(0, 0, 64, 2, C('#0d0a0e'));
  pb.rect(0, 62, 64, 2, C('#0d0a0e'));
  return prepareFrame(pb.data, 64, 64);
}

function texStone() {
  const pb = new PixBuf(64, 64);
  const rng = mulberry32(37);
  pb.rect(0, 0, 64, 64, C('#181d22'));
  const mortar = C('#101418');
  const rows = 4;
  const bh = 16;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : -16;
    for (let bx = off; bx < 64; bx += 32) {
      const baseCols = ['#3a4048', '#333a42', '#414952', '#363c45'];
      pb.rect(bx + 1, r * bh + 1, 30, bh - 2, C(baseCols[(r + bx / 16 + 20) % 4 | 0] || baseCols[0]));
      // highlights
      pb.rect(bx + 1, r * bh + 1, 30, 2, C('#58616b'));
      pb.rect(bx + 1, r * bh + 1, 2, bh - 2, C('#4a535c'));
      pb.rect(bx + 1, r * bh + bh - 3, 30, 2, C('#252b31'));
      // chips and speckles
      for (let k = 0; k < 8; k++) {
        pb.px(bx + 2 + Math.floor(rng() * 28), r * bh + 3 + Math.floor(rng() * 11), rng() < 0.5 ? C('#2c333a') : C('#4d555f'));
      }
    }
  }
  for (let y = 0; y < 64; y += bh) pb.rect(0, y, 64, 1, mortar);
  for (let r = 0; r < rows; r++) {
    pb.rect(r % 2 === 0 ? 0 : 16, r * bh, 2, bh, mortar);
    pb.rect(r % 2 === 0 ? 32 : 48, r * bh, 2, bh, mortar);
  }
  // moss creeping up
  for (let i = 0; i < 8; i++) {
    const cx = Math.floor(rng() * 64);
    const cy = 46 + Math.floor(rng() * 18);
    for (let k = 0; k < 10; k++) {
      pb.px((cx + Math.floor(rng() * 9 - 4) + 64) % 64, cy + Math.floor(rng() * 7 - 3), rng() < 0.5 ? C('#546d33') : C('#3b5328'));
    }
  }
  // faint carved band
  for (let x = 4; x < 60; x += 8) pb.rect(x, 31, 4, 1, C('#78623b'));
  return prepareFrame(pb.data, 64, 64);
}

function texTemple() {
  const pb = new PixBuf(64, 64);
  const rng = mulberry32(53);
  pb.rect(0, 0, 64, 64, C('#11141a'));
  // panelled obsidian wall
  pb.rect(2, 2, 60, 60, C('#20242d'));
  pb.rect(4, 4, 56, 56, C('#2b303b'));
  pb.rect(4, 4, 56, 3, C('#464d5c'));
  pb.rect(4, 4, 3, 56, C('#3a404e'));
  pb.rect(4, 57, 56, 3, C('#12151b'));
  pb.rect(57, 4, 3, 56, C('#151921'));
  // bronze trim lines
  pb.rect(8, 9, 48, 2, C('#7b5a2a'));
  pb.rect(8, 53, 48, 2, C('#7b5a2a'));
  pb.rect(8, 9, 2, 46, C('#7b5a2a'));
  pb.rect(54, 9, 2, 46, C('#7b5a2a'));
  pb.rect(8, 11, 48, 1, C('#c59343'));
  // rune plate
  pb.ellipse(32, 31, 18, 19, C('#141923'));
  pb.ring(32, 31, 18, 19, 2, C('#7c5f32'));
  drawGlyph(pb, 25, 17, 2, 'c', C('#ffd36b'), C('#ff9b3d'));
  // rune side marks
  for (const [x, y] of [
    [12, 16],
    [12, 40],
    [48, 16],
    [48, 40],
  ]) {
    pb.rect(x, y, 4, 1, C('#52f0c8'));
    pb.rect(x + 1, y - 2, 1, 5, C('#52f0c8'));
  }
  // cracks
  pb.line(52, 44, 58, 52, C('#0d1015'), 1);
  pb.line(58, 52, 55, 58, C('#0d1015'), 1);
  speck(pb, rng, 6, 6, 58, 58, [C('#3b4250'), C('#1b1f27')], 26);
  return prepareFrame(pb.data, 64, 64);
}

function texGate(hexDark, hexMid, hexGlow, hexCore, glyph) {
  const pb = new PixBuf(64, 64);
  const rng = mulberry32(67 + glyph.charCodeAt(0));
  pb.rect(0, 0, 64, 64, C('#070d10'));
  // side posts
  pb.rect(0, 0, 7, 64, C(hexDark));
  pb.rect(7, 0, 1, 64, C(hexMid));
  pb.rect(56, 0, 7, 64, C(hexDark));
  pb.rect(56, 0, 1, 64, C(hexMid));
  for (let y = 3; y < 64; y += 10) {
    pb.rect(2, y, 3, 4, C(hexGlow));
    pb.rect(59, y, 3, 4, C(hexGlow));
  }
  // bars
  for (const x of [14, 24, 40, 50]) {
    pb.rect(x - 1, 0, 6, 64, C('#050708'));
    pb.rect(x, 0, 4, 64, C(hexDark));
    pb.rect(x, 0, 1, 64, C(hexMid));
    pb.rect(x + 3, 0, 1, 64, C('#030506'));
  }
  // horizontal bands
  for (const y of [8, 54]) {
    pb.rect(0, y, 64, 5, C('#050708'));
    pb.rect(0, y + 1, 64, 3, C(hexDark));
    pb.rect(0, y + 1, 64, 1, C(hexMid));
  }
  // sigil
  pb.glow(32, 31, 20, C(hexGlow), 52);
  pb.ellipse(32, 31, 17, 18, C('#071012'));
  pb.ring(32, 31, 17, 18, 2.5, C(hexMid));
  pb.ring(32, 31, 13, 14, 1, C(hexGlow));
  drawGlyph(pb, 25, 17, 2, glyph, C(hexCore), C(hexGlow));
  // rivets
  speck(pb, rng, 2, 2, 62, 62, [C(hexGlow), C('#ffffff')], 10);
  return prepareFrame(pb.data, 64, 64);
}

function texFloorRoots() {
  const pb = new PixBuf(64, 64);
  const rng = mulberry32(71);
  pb.rect(0, 0, 64, 64, C('#211811'));
  for (let i = 0; i < 36; i++) {
    pb.rect(Math.floor(rng() * 64), Math.floor(rng() * 64), 1 + Math.floor(rng() * 3), 1 + Math.floor(rng() * 2), rng() < 0.5 ? C('#1a130e') : C('#2d2117'));
  }
  // woven roots
  for (let i = 0; i < 6; i++) {
    let x = rng() * 64;
    let y = rng() * 64;
    const dx = Math.cos(rng() * Math.PI * 2) * 0.9;
    const dy = Math.sin(rng() * Math.PI * 2) * 0.9;
    for (let k = 0; k < 42; k++) {
      const wob = Math.sin(k * 0.25 + i) * 1.6;
      const px = (x - dy * wob + 64) % 64;
      const py = (y + dx * wob + 64) % 64;
      pb.rect(px, py, 3, 2, C('#140e0c'));
      pb.rect(px, py, 2, 1, C('#4a3222'));
      pb.px(px, py, C('#6e4c2d'));
      x += dx;
      y += dy;
    }
  }
  // moss patches
  for (let i = 0; i < 7; i++) {
    const cx = Math.floor(rng() * 64);
    const cy = Math.floor(rng() * 64);
    for (let k = 0; k < 16; k++) {
      const px = (cx + Math.floor(rng() * 13 - 6) + 64) % 64;
      const py = (cy + Math.floor(rng() * 11 - 5) + 64) % 64;
      pb.px(px, py, rng() < 0.55 ? C('#475b2a') : C('#68823a'));
    }
  }
  accentSpores(pb, rng, C('#5bd6b1'), 4);
  return prepareFrame(pb.data, 64, 64);
}

function texFloorMoss() {
  const pb = new PixBuf(64, 64);
  const rng = mulberry32(83);
  pb.rect(0, 0, 64, 64, C('#18231c'));
  // flagstones
  for (let gy = 0; gy < 2; gy++) {
    for (let gx = 0; gx < 2; gx++) {
      const ox = gx * 32 + (gy === 1 ? 16 : 0);
      for (let tx = -1; tx < 3; tx++) {
        const x = ox + tx * 64;
        pb.rect(x + 1, gy * 32 + 1, 30, 30, C(gx + gy === 1 ? '#33402f' : '#2b382c'));
        pb.rect(x + 1, gy * 32 + 1, 30, 2, C('#48573c'));
        pb.rect(x + 1, gy * 32 + 1, 2, 30, C('#3c4b36'));
        pb.rect(x + 1, gy * 32 + 29, 30, 2, C('#182019'));
        pb.rect(x + 29, gy * 32 + 1, 2, 30, C('#1c251d'));
        for (let k = 0; k < 7; k++) pb.px(x + 3 + Math.floor(rng() * 26), gy * 32 + 4 + Math.floor(rng() * 24), C('#3f4f39'));
      }
    }
  }
  for (let y = 0; y < 64; y += 32) pb.rect(0, y, 64, 2, C('#121a15'));
  for (let x = 0; x < 64; x += 32) pb.rect((x + 16) % 64, 0, 2, 32, C('#121a15'));
  pb.rect(16, 32, 2, 32, C('#121a15'));
  // moss and tiny flowers
  for (let i = 0; i < 12; i++) {
    const cx = Math.floor(rng() * 64);
    const cy = Math.floor(rng() * 64);
    for (let k = 0; k < 9; k++) {
      pb.px((cx + Math.floor(rng() * 12 - 6) + 64) % 64, (cy + Math.floor(rng() * 8 - 4) + 64) % 64, rng() < 0.5 ? C('#4e6a34') : C('#6e8b3f'));
    }
  }
  accentSpores(pb, rng, C('#62e6cf'), 6);
  return prepareFrame(pb.data, 64, 64);
}

function texFloorTemple() {
  const pb = new PixBuf(64, 64);
  const rng = mulberry32(97);
  pb.rect(0, 0, 64, 64, C('#16151b'));
  for (let gy = 0; gy < 2; gy++) {
    for (let gx = 0; gx < 2; gx++) {
      pb.rect(gx * 32 + 1, gy * 32 + 1, 30, 30, C((gx + gy) % 2 ? '#27232c' : '#231f28'));
      pb.rect(gx * 32 + 1, gy * 32 + 1, 30, 2, C('#3d3642'));
      pb.rect(gx * 32 + 1, gy * 32 + 1, 2, 30, C('#332d39'));
      pb.rect(gx * 32 + 1, gy * 32 + 29, 30, 2, C('#100f14'));
      // inlaid bronze diamond
      const cx = gx * 32 + 16;
      const cy = gy * 32 + 16;
      pb.poly(
        [
          [cx, cy - 9],
          [cx + 9, cy],
          [cx, cy + 9],
          [cx - 9, cy],
        ],
        C('#141318'),
      );
      pb.line(cx, cy - 9, cx + 8, cy, C('#7b5a2a'), 1);
      pb.line(cx + 8, cy, cx, cy + 9, C('#7b5a2a'), 1);
      pb.line(cx, cy + 9, cx - 8, cy, C('#7b5a2a'), 1);
      pb.line(cx - 8, cy, cx, cy - 9, C('#7b5a2a'), 1);
      pb.rect(cx - 1, cy - 1, 3, 3, C('#c59343'));
      pb.px(cx, cy - 1, C('#ffe08a'));
    }
  }
  for (let y = 0; y < 64; y += 32) pb.rect(0, y, 64, 2, C('#0e0d12'));
  for (let x = 0; x < 64; x += 32) pb.rect(x, 0, 2, 64, C('#0e0d12'));
  speck(pb, rng, 0, 0, 64, 64, [C('#38313e'), C('#17151c'), C('#5c4630')], 34);
  return prepareFrame(pb.data, 64, 64);
}

function texCeilCanopy() {
  const pb = new PixBuf(64, 64);
  const rng = mulberry32(101);
  pb.rect(0, 0, 64, 64, C('#081217'));
  // gaps of night sky
  for (let i = 0; i < 8; i++) {
    const x = Math.floor(rng() * 64);
    const y = Math.floor(rng() * 64);
    pb.rect(x, y, 2 + Math.floor(rng() * 4), 1 + Math.floor(rng() * 2), C('#14313a'));
    pb.px((x + 2) % 64, (y + 1) % 64, C('#5fbfae'));
  }
  // leaf clusters
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(rng() * 64);
    const y = Math.floor(rng() * 64);
    const w = 5 + Math.floor(rng() * 10);
    const h = 3 + Math.floor(rng() * 5);
    pb.ellipse(x, y, w, h, C(rng() < 0.4 ? '#0d221d' : rng() < 0.5 ? '#132a21' : '#0b1a19'));
    pb.rect(x - 1, y - 1, 3, 1, C('#244434'));
  }
  for (let i = 0; i < 12; i++) {
    pb.line(rng() * 64, rng() * 64, rng() * 64, rng() * 64, C('#1a110d'), 1);
  }
  speck(pb, rng, 0, 0, 64, 64, [C('#316a50'), C('#857a3e'), C('#47806c')], 22);
  return prepareFrame(pb.data, 64, 64);
}

function texCeilForest() {
  const pb = new PixBuf(64, 64);
  const rng = mulberry32(103);
  pb.rect(0, 0, 64, 64, C('#0d1020'));
  // faint stars
  for (let i = 0; i < 16; i++) pb.px(Math.floor(rng() * 64), Math.floor(rng() * 64), C(rng() < 0.4 ? '#a7b4e8' : '#4b6a9a'));
  // hanging foliage silhouettes
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(rng() * 64);
    const y = Math.floor(rng() * 64);
    pb.ellipse(x, y, 6 + rng() * 8, 4 + rng() * 5, C(rng() < 0.5 ? '#131b2b' : '#162b32'));
    pb.rect(x - 1, y - 1, 2, 2, C('#274759'));
  }
  for (let i = 0; i < 10; i++) {
    let x = Math.floor(rng() * 64);
    let y = Math.floor(rng() * 64);
    for (let k = 0; k < 14; k++) {
      pb.px(x, y, C('#203a3e'));
      if (rng() < 0.3) pb.px(x + 1, y, C('#173038'));
      y = (y + 1) % 64;
      if (rng() < 0.4) x = (x + (rng() < 0.5 ? 1 : -1) + 64) % 64;
    }
  }
  speck(pb, rng, 0, 0, 64, 64, [C('#3a6e7e'), C('#6f79b6'), C('#4b8f86')], 18);
  return prepareFrame(pb.data, 64, 64);
}

function texCeilTemple() {
  const pb = new PixBuf(64, 64);
  const rng = mulberry32(107);
  pb.rect(0, 0, 64, 64, C('#0b0b11'));
  // vaulted coffer
  pb.rect(4, 4, 56, 56, C('#12121b'));
  pb.rect(8, 8, 48, 48, C('#0f0f17'));
  pb.ring(32, 32, 24, 24, 2, C('#5c4524'));
  pb.ring(32, 32, 15, 15, 1, C('#3f3320'));
  // star runes
  for (const [x, y] of [
    [32, 9],
    [32, 54],
    [9, 32],
    [54, 32],
    [32, 20],
    [32, 43],
    [20, 32],
    [43, 32],
  ]) {
    pb.rect(x - 1, y, 3, 1, C('#ffd36b'));
    pb.rect(x, y - 1, 1, 3, C('#ffd36b'));
    pb.px(x, y, C('#fff3c4'));
  }
  pb.rect(30, 30, 4, 4, C('#7b5a2a'));
  pb.rect(31, 31, 2, 2, C('#52f0c8'));
  speck(pb, rng, 0, 0, 64, 64, [C('#23202f'), C('#3b2e1e'), C('#4f4f70')], 24);
  return prepareFrame(pb.data, 64, 64);
}

function accentSpores(pb, rng, color, count) {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rng() * 64);
    const y = Math.floor(rng() * 64);
    pb.glow(x, y, 3, color, 50);
    pb.px(x, y, C('#ffffff'));
  }
}

export function createTextures() {
  const gateA = texGate('#102c2c', '#2f7c74', '#3fd8c0', '#d8fff5', 'a');
  const gateB = texGate('#2d1c0c', '#8a5426', '#ff9b3d', '#fff0c2', 'b');
  return {
    bark: texBark(),
    roots: texRoots(),
    stone: texStone(),
    temple: texTemple(),
    gateA,
    gateB,
    floorRoots: texFloorRoots(),
    ceilCanopy: texCeilCanopy(),
    floorMoss: texFloorMoss(),
    ceilForest: texCeilForest(),
    floorTemple: texFloorTemple(),
    ceilTemple: texCeilTemple(),
  };
}
