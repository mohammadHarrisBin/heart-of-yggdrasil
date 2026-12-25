// First-person weapons, muzzle flashes, the heart-in-hand viewmodel and the animated title scene.
import { C, PixBuf, makeCanvas, mulberry32, lerp, clamp, unpack } from './pixel.js';
import { drawGlyph } from './art-textures.js';

const O = C('#0d090a');
const BRONZE_D = C('#6b512c');
const BRONZE = C('#a27b3c');
const BRONZE_H = C('#d8ad5c');
const GOLD = C('#ffd36b');
const GOLD_D = C('#a87832');
const GOLD_H = C('#fff0b8');
const WOOD_D = C('#3b2517');
const WOOD = C('#5a3a21');
const WOOD_H = C('#82582f');
const LEATHER = C('#5c3c26');
const LEATHER_H = C('#8a6038');
const TEAL = C('#52f0c8');
const TEAL_H = C('#d6fff5');
const EMBER = C('#ff9b3d');
const EMBER_H = C('#ffe08a');

export function pixToCanvas(pb) {
  const { canvas, ctx } = makeCanvas(pb.w, pb.h);
  const img = ctx.createImageData(pb.w, pb.h);
  new Uint32Array(img.data.buffer).set(pb.data);
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/* ------------------------------------------------------------------ */
/* Guns                                                                */
/* ------------------------------------------------------------------ */
function drawGun(kind) {
  const pb = new PixBuf(220, 150);
  const breaker = kind === 'breaker';
  const M = breaker ? { x: 34, y: 24 } : { x: 38, y: 26 };
  const angle = Math.atan2(56, 100);
  const ax = Math.cos(angle);
  const ay = Math.sin(angle);
  const px = -ay;
  const py = ax;
  const pt = (d, off = 0) => [M.x + ax * d + px * off, M.y + ay * d + py * off];

  const seg = (d0, d1, off, wid, col, outline = true) => {
    const [cx, cy] = pt((d0 + d1) / 2, off);
    if (outline) pb.rotRect(cx, cy, d1 - d0 + 4, wid + 4, angle, O);
    pb.rotRect(cx, cy, d1 - d0, wid, angle, col);
  };
  const stripe = (d0, d1, off, wid, col) => seg(d0, d1, off, wid, col, false);
  const dot = (d, off, r, col, outline = O) => {
    const [cx, cy] = pt(d, off);
    if (outline) pb.ellipse(cx, cy, r + 1.3, r + 1.3, outline);
    pb.ellipse(cx, cy, r, r, col);
  };

  // ambient glow from runes
  const [gx, gy] = pt(breaker ? 56 : 52, 0);
  pb.glow(gx, gy, breaker ? 28 : 20, breaker ? EMBER : TEAL, 65);

  if (breaker) {
    /* ---- World Breaker: heavy twin-barrel rune scattergun ---- */
    // stock butt
    seg(198, 221, 8, 46, WOOD_D);
    stripe(202, 217, -4, 6, WOOD_H);
    // stock
    seg(118, 202, 6, 32, WOOD);
    stripe(124, 194, 1, 5, WOOD_H);
    stripe(126, 190, 14, 5, WOOD_D);
    // stock wrap bands
    for (const d of [140, 158, 178]) seg(d - 2, d + 2, 6, 35, C('#2a1a12'), false);
    // twin barrels
    for (const off of [-8, 8]) {
      seg(12, 92, off, 14, C('#4a3a2c'));
      stripe(18, 84, off - 3, 3, C('#8f7952'));
      stripe(20, 82, off + 4, 3, C('#231913'));
      for (const d of [24, 44, 64, 82]) seg(d - 2.5, d + 2.5, off, 17, BRONZE_D, false);
      // flared muzzles
      seg(0, 15, off, 21, C('#674a2f'));
      stripe(1, 11, off - 6, 4, C('#a8814e'));
      seg(-1, 4, off, 24, BRONZE_D);
      stripe(0, 3, off - 6, 3, BRONZE_H);
    }
    // central spine and glowing vents
    seg(10, 94, 0, 8, C('#241a14'));
    stripe(14, 88, -1, 2, C('#3f2d1d'));
    for (const d of [24, 40, 56, 72]) {
      const [cx, cy] = pt(d, 0);
      pb.glow(cx, cy, 7, EMBER, 130);
      dot(d, 0, 2.4, EMBER, O);
      pb.px(cx - 0.6, cy - 0.6, GOLD_H);
    }
    // heavy receiver
    seg(82, 140, 0, 44, C('#5b432c'));
    stripe(86, 136, -15, 8, BRONZE);
    stripe(88, 132, -17, 3, BRONZE_H);
    stripe(88, 136, 15, 5, C('#342318'));
    // top spikes
    for (const [d, h] of [
      [96, 24],
      [116, 20],
      [130, 14],
    ]) {
      const [bx, by] = pt(d, -19);
      const [tx, ty] = pt(d - 5, -19 - h);
      const [bx2, by2] = pt(d + 8, -19);
      pb.poly(
        [
          [bx, by + 5],
          [tx, ty],
          [bx2, by2 + 5],
        ],
        O,
      );
      pb.poly(
        [
          [bx + 1, by + 2],
          [tx + 1, ty + 5],
          [bx2 - 3, by2 + 2],
        ],
        C('#c9ad7c'),
      );
      pb.line(tx + 1, ty + 5, bx + 2, by, C('#f3e2b8'), 1);
    }
    // receiver rune medallion
    const [mx, my] = pt(110, 0);
    pb.ellipse(mx, my, 10, 10, O);
    pb.ellipse(mx, my, 8, 8, C('#2c1a12'));
    pb.ring(mx, my, 7, 7, 1.6, GOLD_D);
    pb.glow(mx, my, 10, EMBER, 150);
    pb.poly(
      [
        [mx, my - 5],
        [mx + 4, my],
        [mx, my + 5],
        [mx - 4, my],
      ],
      EMBER,
    );
    pb.rect(mx - 1, my - 2, 2, 4, GOLD_H);
    // bolts
    for (const [d, off] of [
      [90, 12],
      [130, 12],
      [90, -8],
      [130, -8],
    ]) {
      dot(d, off, 1.8, C('#1d1511'));
      dot(d - 0.6, off - 0.6, 0.8, BRONZE_H, null);
    }
  } else {
    /* ---- Rune Repeater: ornate hand-cannon ---- */
    // stock butt
    seg(192, 214, 8, 34, WOOD_D);
    stripe(196, 210, -4, 5, WOOD_H);
    // wooden stock
    seg(122, 194, 6, 25, WOOD);
    stripe(128, 186, 0, 5, WOOD_H);
    stripe(130, 184, 13, 4, WOOD_D);
    // brass butt plate
    seg(210, 217, 8, 36, BRONZE_D);
    // stock inlay line
    stripe(134, 182, 7, 2, BRONZE, false);
    for (const d of [144, 162, 180]) {
      dot(d, 7, 1.6, BRONZE_H, null);
    }
    // barrel
    seg(12, 86, 0, 13, C('#4b3b2c'));
    stripe(18, 80, -3, 3, C('#a8895a'));
    stripe(20, 78, 4, 2, C('#21160f'));
    // muzzle bell
    seg(0, 15, 0, 20, C('#5a4530'));
    stripe(1, 11, -5, 4, C('#a9854d'));
    seg(-1, 4, 0, 23, BRONZE_D);
    stripe(0, 3, -6, 3, BRONZE_H);
    // barrel bands
    for (const d of [22, 48, 76]) {
      seg(d - 3, d + 3, 0, 17, BRONZE_D, false);
      seg(d - 3, d - 1, 0, 18, O, false);
      stripe(d - 1, d + 2, -6, 2, BRONZE_H);
    }
    // rune conduit and glowing pips
    seg(26, 74, -1, 5, C('#152426'), false);
    for (const d of [34, 46, 58, 70]) {
      const [cx, cy] = pt(d, -1);
      pb.glow(cx, cy, 7, TEAL, 150);
      pb.rect(cx - 2, cy - 2, 4, 4, O);
      pb.rect(cx - 1, cy - 1, 2, 2, TEAL);
      pb.px(cx - 1, cy - 1, TEAL_H);
    }
    // receiver
    seg(86, 128, 0, 25, C('#5d4630'));
    stripe(90, 124, -8, 6, BRONZE);
    stripe(92, 120, -10, 2, BRONZE_H);
    stripe(90, 122, 8, 5, C('#342318'));
    // raised sight rail and front sight
    seg(92, 122, -14, 7, BRONZE_D);
    seg(114, 122, -18, 5, C('#2c2119'));
    seg(7, 13, -11, 5, O);
    stripe(8, 12, -11, 2, BRONZE_H);
    // knotwork medallion
    const [mx, my] = pt(106, 0);
    pb.ellipse(mx, my, 8.5, 8.5, O);
    pb.ellipse(mx, my, 6.8, 6.8, C('#2a1c14'));
    pb.ring(mx, my, 6, 6, 1.5, GOLD_D);
    pb.glow(mx, my, 9, TEAL, 130);
    pb.rect(mx - 1, my - 3, 2, 6, TEAL);
    pb.rect(mx - 3, my - 1, 6, 2, TEAL);
    pb.px(mx - 1, my - 3, TEAL_H);
    // side bolts
    for (const [d, off] of [
      [92, 11],
      [121, 11],
      [92, -7],
      [121, -7],
    ]) {
      dot(d, off, 1.6, C('#1b130f'));
      dot(d - 0.5, off - 0.5, 0.7, BRONZE_H, null);
    }
    // small decorative horn on the receiver top
    const [hx, hy] = pt(115, -15);
    pb.poly(
      [
        [hx - 4, hy + 5],
        [hx - 1, hy - 9],
        [hx + 5, hy + 4],
      ],
      O,
    );
    pb.poly(
      [
        [hx - 2, hy + 2],
        [hx - 1, hy - 6],
        [hx + 3, hy + 2],
      ],
      C('#d0b17f'),
    );
  }

  /* ---- Grip, gauntlet and forearm (shared) ---- */
  const [rx, ry] = pt(breaker ? 118 : 112, 16);
  const ggx = rx + px * 17;
  const ggy = ry + py * 17;
  const gripAngle = angle + Math.PI / 2;
  const gripW = breaker ? 37 : 32;
  const gripWid = breaker ? 18 : 15;
  // grip
  pb.rotRect(ggx, ggy, gripW + 4, gripWid + 4, gripAngle, O);
  pb.rotRect(ggx, ggy, gripW, gripWid, gripAngle, C('#3a2517'));
  pb.rotRect(ggx - 2, ggy - 2, gripW - 8, 3, gripAngle, C('#6c4826'));
  // wrap bands
  for (let i = -1; i <= 1; i++) {
    const c = pt((breaker ? 118 : 112) + i * 7, 24 + i * 2);
    pb.rotRect(c[0], c[1], 4, gripWid - 1, gripAngle, C('#22150e'));
  }
  // trigger guard
  const [tx, ty] = pt(breaker ? 96 : 90, 15);
  pb.ellipse(tx, ty, 7, 7, O);
  pb.ellipse(tx, ty, 5, 5, C('#2a1d15'));

  // forearm in a leather bracer
  const armAngle = 0.64;
  const armC = breaker ? { x: 191, y: 135 } : { x: 184, y: 132 };
  pb.rotRect(armC.x, armC.y, 116, 42, armAngle, O);
  pb.rotRect(armC.x, armC.y, 112, 37, armAngle, LEATHER);
  pb.rotRect(armC.x - 9, armC.y - 8, 96, 8, armAngle, LEATHER_H);
  pb.rotRect(armC.x + 10, armC.y + 11, 94, 8, armAngle, C('#332116'));
  // bracer straps
  for (const t of [-0.34, -0.1, 0.14, 0.36]) {
    const cxx = armC.x + Math.cos(armAngle) * 105 * t;
    const cyy = armC.y + Math.sin(armAngle) * 105 * t;
    pb.rotRect(cxx, cyy, 7, 39, armAngle, t < 0 ? BRONZE_D : C('#2b1c13'));
    pb.rotRect(cxx - 1.5, cyy - 2, 2, 30, armAngle, t < 0 ? BRONZE : C('#5a4028'));
  }
  // fur/leather cuff closer to the wrist
  const cuff = pt(breaker ? 128 : 122, 34);
  pb.rotRect(cuff[0] + 14, cuff[1] + 22, 13, 43, armAngle, O);
  pb.rotRect(cuff[0] + 14, cuff[1] + 22, 9, 38, armAngle, breaker ? C('#8a6038') : BRONZE_D);
  pb.rotRect(cuff[0] + 13, cuff[1] + 22, 3, 34, armAngle, breaker ? C('#c28d52') : BRONZE);
  if (breaker) {
    for (let i = 0; i < 7; i++) {
      const t = -0.42 + i * 0.14;
      pb.ellipse(cuff[0] + 16 + Math.cos(armAngle) * 82 * t, cuff[1] + 24 + Math.sin(armAngle) * 82 * t, 5, 4, i % 2 ? C('#c69458') : C('#8a6038'));
    }
  }

  // hand gripping the handle: finger bars wrapping across the grip
  for (let i = 0; i < 4; i++) {
    const [fx, fy] = pt((breaker ? 118 : 112) - 7 + i * 6.5, 16 + i * 1.8);
    const ccx = fx + px * 14;
    const ccy = fy + py * 14;
    pb.rotRect(ccx, ccy, 21, 10.5, angle - 0.08, O);
    pb.rotRect(ccx, ccy, 18, 7.5, angle - 0.08, i % 2 ? LEATHER : C('#4d3220'));
    pb.rotRect(ccx - 1, ccy - 2.5, 13, 2, angle - 0.08, LEATHER_H);
    // bronze knuckle plate
    pb.rotRect(ccx - 5, ccy - 1, 7, 6, angle - 0.08, i % 2 ? BRONZE_D : BRONZE);
    pb.rotRect(ccx - 6, ccy - 2, 3, 2, angle - 0.08, BRONZE_H);
  }
  // thumb
  const [thx, thy] = pt((breaker ? 106 : 100), 21);
  pb.rotRect(thx + px * 11, thy + py * 11, 27, 12, angle + 0.34, O);
  pb.rotRect(thx + px * 11, thy + py * 11, 24, 9, angle + 0.34, LEATHER);
  pb.rotRect(thx + px * 9, thy + py * 9, 20, 3, angle + 0.34, LEATHER_H);

  // final edge wear glints
  const [h1x, h1y] = pt(breaker ? 96 : 94, -18);
  pb.px(h1x, h1y, BRONZE_H);
  pb.px(h1x + 2, h1y + 1, BRONZE_H);

  return { canvas: pixToCanvas(pb), muzzle: breaker ? { x: M.x - 1, y: M.y + 6 } : { x: M.x - 1, y: M.y + 3 } };
}

/* ------------------------------------------------------------------ */
/* Muzzle flashes                                                      */
/* ------------------------------------------------------------------ */
function drawMuzzleFlash(kind) {
  const pb = new PixBuf(84, 68);
  const cx = 42;
  const cy = 34;
  const breaker = kind === 'breaker';
  const outer = breaker ? C('#ff7a2e') : C('#3fe0c8');
  const mid = breaker ? C('#ffc04a') : C('#8affdf');
  const core = C('#fffbe8');
  const rng = mulberry32(breaker ? 911 : 713);

  // glow base
  pb.glow(cx, cy, breaker ? 33 : 27, outer, breaker ? 170 : 150);

  // radial spikes; bias toward the barrel direction (up-left)
  const spike = (ang, len, width, col, outline = false) => {
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const nx = -dy;
    const ny = dx;
    const bx = cx + dx * 4;
    const by = cy + dy * 4;
    const tx = cx + dx * len;
    const ty = cy + dy * len;
    const pts = [
      [bx + nx * width, by + ny * width],
      [tx, ty],
      [bx - nx * width, by - ny * width],
    ];
    if (outline) {
      pb.poly(
        pts.map(([x, y]) => [cx + (x - cx) * 1.12, cy + (y - cy) * 1.12]),
        O,
      );
    }
    pb.poly(pts, col);
  };

  const baseAngle = Math.atan2(-0.481, -0.876); // up-left
  const n = breaker ? 9 : 7;
  for (let i = 0; i < n; i++) {
    const ang = baseAngle + (i - (n - 1) / 2) * (breaker ? 0.4 : 0.45) + (rng() - 0.5) * 0.12;
    spike(ang, breaker ? 30 + rng() * 9 : 25 + rng() * 7, breaker ? 7 : 5.5, outer, true);
  }
  for (let i = 0; i < n; i++) {
    const ang = baseAngle + (i - (n - 1) / 2) * (breaker ? 0.38 : 0.42) + (rng() - 0.5) * 0.1;
    spike(ang, breaker ? 22 + rng() * 7 : 18 + rng() * 6, breaker ? 4 : 3.2, mid);
  }
  // forward jet
  spike(baseAngle, breaker ? 40 : 35, breaker ? 8 : 6, mid, true);
  spike(baseAngle, breaker ? 31 : 27, breaker ? 4 : 3, core);
  // side wisps
  for (let i = 0; i < 4; i++) {
    const ang = rng() * Math.PI * 2;
    spike(ang, 12 + rng() * 8, 2.5, mid);
  }
  // hot core
  pb.ellipse(cx, cy, breaker ? 11 : 9, breaker ? 11 : 9, outer);
  pb.ellipse(cx, cy, breaker ? 7.5 : 6, breaker ? 7.5 : 6, mid);
  pb.ellipse(cx, cy, breaker ? 4 : 3.2, breaker ? 4 : 3.2, core);
  // sparks
  for (let i = 0; i < 14; i++) {
    const ang = rng() * Math.PI * 2;
    const r = 14 + rng() * 20;
    pb.rect(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 2, 2, i % 2 ? mid : core);
  }
  return pixToCanvas(pb);
}

/* ------------------------------------------------------------------ */
/* Heart in hand viewmodel                                             */
/* ------------------------------------------------------------------ */
function drawHeartHand() {
  const pb = new PixBuf(240, 208);
  const cx = 100;
  const cy = 84;
  const s = 6.1;

  // soft warm halo — the renderer adds the large bloom at runtime
  pb.glow(cx, cy, 36, C('#ff8a3c'), 16);
  pb.glow(cx, cy, 22, C('#ffe6a8'), 20);

  // forearm and palm behind the heart
  const armAngle = 0.62;
  pb.rotRect(206, 180, 122, 48, armAngle, O);
  pb.rotRect(206, 180, 117, 43, armAngle, LEATHER);
  pb.rotRect(196, 170, 100, 9, armAngle, LEATHER_H);
  pb.rotRect(216, 193, 96, 8, armAngle, C('#332116'));
  for (const t of [-0.34, -0.08, 0.18, 0.4]) {
    const x = 206 + Math.cos(armAngle) * 110 * t;
    const y = 180 + Math.sin(armAngle) * 110 * t;
    pb.rotRect(x, y, 8, 46, armAngle, t < 0.05 ? BRONZE_D : C('#2b1c13'));
    pb.rotRect(x - 1.5, y - 2, 2.5, 34, armAngle, t < 0.05 ? BRONZE : C('#5a4028'));
  }
  // wrist cuff
  pb.rotRect(160, 148, 15, 57, armAngle, O);
  pb.rotRect(160, 148, 10, 51, armAngle, BRONZE_D);
  pb.rotRect(158, 147, 3, 45, armAngle, GOLD);
  pb.rect(156, 139, 4, 5, O);
  pb.rect(157, 140, 2, 3, TEAL_H);
  // palm cupping the heart from below
  pb.ellipse(132, 136, 43, 31, O);
  pb.ellipse(130, 134, 39, 27, LEATHER);
  pb.ellipse(122, 128, 26, 17, LEATHER_H);
  pb.ellipse(142, 146, 20, 12, C('#3e291b'));

  // root tendrils behind the heart, holding it like a nest
  const tendril = (pts, col, thick = 3) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      pb.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], O, thick + 2);
    }
    for (let i = 0; i + 1 < pts.length; i++) {
      pb.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], col, thick);
    }
  };
  tendril(
    [
      [52, 132],
      [44, 114],
      [50, 96],
      [40, 80],
      [46, 66],
    ],
    C('#8a6238'),
    3,
  );
  tendril(
    [
      [48, 100],
      [34, 92],
      [28, 78],
    ],
    C('#8a6238'),
    2,
  );
  tendril(
    [
      [150, 112],
      [166, 92],
      [160, 72],
      [170, 58],
    ],
    C('#8a6238'),
    3,
  );
  tendril(
    [
      [164, 86],
      [180, 80],
      [186, 66],
    ],
    C('#8a6238'),
    2,
  );
  // little leaves on the tendrils
  for (const [lx, ly] of [
    [40, 72],
    [32, 82],
    [166, 62],
    [184, 70],
  ]) {
    pb.ellipse(lx, ly, 5, 3, O);
    pb.ellipse(lx, ly, 4, 2, C('#4fa85e'));
    pb.px(lx - 1, ly - 1, C('#a5e88a'));
  }

  /* ---- The Heart of Yggdrasil ---- */
  // outer dark shape
  pb.ellipse(cx - 2.9 * s, cy - 1.9 * s, 3.65 * s, 3.65 * s, C('#3a0c10'));
  pb.ellipse(cx + 2.9 * s, cy - 1.9 * s, 3.65 * s, 3.65 * s, C('#3a0c10'));
  pb.poly(
    [
      [cx - 6.45 * s, cy - 0.7 * s],
      [cx + 6.45 * s, cy - 0.7 * s],
      [cx, cy + 7.5 * s],
    ],
    C('#3a0c10'),
  );
  // dark base
  pb.ellipse(cx - 2.9 * s, cy - 1.9 * s, 3.35 * s, 3.35 * s, C('#bf2c36'));
  pb.ellipse(cx + 2.9 * s, cy - 1.9 * s, 3.35 * s, 3.35 * s, C('#a62431'));
  pb.poly(
    [
      [cx - 6.05 * s, cy - 0.6 * s],
      [cx + 6.05 * s, cy - 0.6 * s],
      [cx, cy + 7.0 * s],
    ],
    C('#b12632'),
  );
  // main red muscle
  pb.ellipse(cx - 3.1 * s, cy - 2.1 * s, 2.75 * s, 2.75 * s, C('#e04335'));
  pb.ellipse(cx + 3.0 * s, cy - 2.0 * s, 2.55 * s, 2.55 * s, C('#d83a32'));
  pb.poly(
    [
      [cx - 5.3 * s, cy - 0.8 * s],
      [cx + 5.15 * s, cy - 0.8 * s],
      [cx, cy + 5.8 * s],
    ],
    C('#d63930'),
  );
  // left lobe fiery highlight
  pb.ellipse(cx - 3.5 * s, cy - 2.7 * s, 2.15 * s, 2.1 * s, C('#ff7a45'));
  pb.ellipse(cx - 3.9 * s, cy - 3.1 * s, 1.35 * s, 1.25 * s, C('#ffb45a'));
  pb.ellipse(cx - 4.1 * s, cy - 3.3 * s, 0.7 * s, 0.6 * s, C('#ffe9a8'));
  // right lobe glint
  pb.ellipse(cx + 2.5 * s, cy - 2.9 * s, 1.15 * s, 0.9 * s, C('#ff9b4f'));
  pb.ellipse(cx + 2.2 * s, cy - 3.0 * s, 0.5 * s, 0.4 * s, C('#ffe9a8'));
  // lower shading
  pb.ellipse(cx + 1.4 * s, cy + 2.9 * s, 2.5 * s, 2.3 * s, C('#951e2e'));
  pb.ellipse(cx - 0.8 * s, cy + 4.2 * s, 1.6 * s, 1.7 * s, C('#e04b3c'));
  // heart seam
  pb.line(cx, cy - 3.6 * s, cx, cy + 5.4 * s, C('#7c1a25'), 2, 150);

  // golden veins branching like the World Tree
  const vein = (pts, thick = 2, col = C('#ffd36b')) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      pb.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], col, thick);
    }
  };
  vein(
    [
      [cx, cy - 5.2 * s],
      [cx + 3, cy - 3.5 * s],
      [cx - 3, cy - 1.8 * s],
      [cx + 4, cy],
      [cx - 2, cy + 2 * s],
      [cx + 2, cy + 4 * s],
      [cx, cy + 6 * s],
    ],
    2.5,
  );
  vein(
    [
      [cx - 3, cy - 1.8 * s],
      [cx - 4.6 * s, cy - 3.2 * s],
      [cx - 5.4 * s, cy - 4.2 * s],
    ],
    2,
  );
  vein(
    [
      [cx + 4, cy],
      [cx + 4.5 * s, cy - 1.2 * s],
      [cx + 5.2 * s, cy - 1.6 * s],
    ],
    2,
  );
  vein(
    [
      [cx - 2, cy + 2 * s],
      [cx - 4 * s, cy + 2.5 * s],
      [cx - 4.8 * s, cy + 3 * s],
    ],
    2,
  );
  vein(
    [
      [cx + 3, cy - 3.5 * s],
      [cx + 1.2 * s, cy - 4.6 * s],
    ],
    1.5,
  );
  vein(
    [
      [cx - 1.2 * s, cy - 2.6 * s],
      [cx - 2.2 * s, cy - 1.2 * s],
    ],
    1.5,
    C('#fff0b8'),
  );
  // glints
  for (const [gx, gy] of [
    [cx - 4.4 * s, cy - 3.8 * s],
    [cx + 3.6 * s, cy - 0.6 * s],
    [cx - 1.4 * s, cy + 2.6 * s],
    [cx + 1.1 * s, cy - 0.8 * s],
  ]) {
    pb.rect(gx, gy, 3, 3, C('#fff6cf'));
    pb.px(gx + 1, gy + 1, C('#ffffff'));
  }

  // golden rootlets growing out of the heart, wrapping the hand
  tendril(
    [
      [cx - 1.5 * s, cy + 7 * s],
      [cx - 10 * s, cy + 8.4 * s],
      [cx - 16 * s, cy + 6.6 * s],
      [cx - 20 * s, cy + 7.6 * s],
    ],
    C('#ffcf6a'),
    2.5,
  );
  tendril(
    [
      [cx + 1 * s, cy + 6.8 * s],
      [cx + 8 * s, cy + 9.6 * s],
      [cx + 13 * s, cy + 8.2 * s],
    ],
    C('#ffcf6a'),
    2.5,
  );
  tendril(
    [
      [cx - 4.2 * s, cy - 4 * s],
      [cx - 6 * s, cy - 6.4 * s],
      [cx - 5.2 * s, cy - 8 * s],
    ],
    C('#ffcf6a'),
    2,
  );

  // fingers wrapping over the lower right of the heart
  const fingers = [
    { x: 142, y: 112, len: 61, ang: Math.PI - 0.14, wid: 13 },
    { x: 138, y: 126, len: 64, ang: Math.PI - 0.1, wid: 13.5 },
    { x: 132, y: 139, len: 60, ang: Math.PI - 0.16, wid: 13 },
    { x: 124, y: 150, len: 50, ang: Math.PI - 0.25, wid: 12 },
  ];
  fingers.forEach((f, i) => {
    pb.rotRect(f.x, f.y, f.len + 6, f.wid + 5, f.ang, O);
    pb.rotRect(f.x, f.y, f.len, f.wid, f.ang, i % 2 ? C('#5a3a24') : LEATHER);
    pb.rotRect(f.x, f.y - 3.5, f.len - 14, 3, f.ang, LEATHER_H);
    pb.rotRect(f.x, f.y + 3.5, f.len - 16, 3, f.ang, C('#332116'));
    // bronze knuckle plate near the knuckle
    const kx = f.x + Math.cos(f.ang) * (f.len / 2 - 10);
    const ky = f.y + Math.sin(f.ang) * (f.len / 2 - 10);
    pb.rotRect(kx, ky, 11, f.wid - 3, f.ang, O);
    pb.rotRect(kx, ky, 8, f.wid - 6, f.ang, i % 2 ? BRONZE_D : BRONZE);
    pb.rotRect(kx - 1, ky - 2, 3, 3, f.ang, BRONZE_H);
  });
  // thumb wrapping in from the left
  pb.rotRect(63, 116, 49, 24, 1.82, O);
  pb.rotRect(63, 116, 44, 19, 1.82, C('#5c3c26'));
  pb.rotRect(60, 114, 34, 5, 1.82, LEATHER_H);
  pb.rotRect(57, 111, 12, 19, 1.82, BRONZE_D);
  pb.rotRect(56, 109, 4, 9, 1.82, BRONZE_H);

  // floating golden motes
  const rng = mulberry32(4242);
  for (let i = 0; i < 36; i++) {
    const a = rng() * Math.PI * 2;
    const r = 46 + rng() * 46;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r * 0.85;
    pb.rect(x, y, rng() < 0.25 ? 3 : 2, 2, rng() < 0.5 ? GOLD_H : EMBER);
  }
  return pixToCanvas(pb);
}

/* ------------------------------------------------------------------ */
/* Title scene                                                         */
/* ------------------------------------------------------------------ */
function bigHeartOnTree(pb, cx, cy, s) {
  pb.ellipse(cx - 2.9 * s, cy - 1.9 * s, 3.6 * s, 3.6 * s, C('#43100c'));
  pb.ellipse(cx + 2.9 * s, cy - 1.9 * s, 3.6 * s, 3.6 * s, C('#43100c'));
  pb.poly(
    [
      [cx - 6.4 * s, cy - 0.7 * s],
      [cx + 6.4 * s, cy - 0.7 * s],
      [cx, cy + 7.4 * s],
    ],
    C('#43100c'),
  );
  pb.ellipse(cx - 2.9 * s, cy - 1.9 * s, 2.85 * s, 2.85 * s, C('#e8532b'));
  pb.ellipse(cx + 2.9 * s, cy - 1.9 * s, 2.85 * s, 2.85 * s, C('#dd4629'));
  pb.poly(
    [
      [cx - 5.3 * s, cy - 0.4 * s],
      [cx + 5.3 * s, cy - 0.4 * s],
      [cx, cy + 6 * s],
    ],
    C('#e24d2b'),
  );
  pb.ellipse(cx - 3.4 * s, cy - 2.5 * s, 1.6 * s, 1.4 * s, C('#ff9b3d'));
  pb.ellipse(cx - 3.8 * s, cy - 2.8 * s, 0.8 * s, 0.65 * s, C('#fff0b0'));
  pb.ellipse(cx + 2.2 * s, cy - 2.4 * s, 1.1 * s, 0.85 * s, C('#ffb45a'));
  pb.poly(
    [
      [cx - 1.6 * s, cy - 2 * s],
      [cx + 1.8 * s, cy - 2 * s],
      [cx, cy + 3.2 * s],
    ],
    C('#ffe27a'),
  );
  pb.rect(cx - 1, cy - 2, 2, 9, C('#fff6cf'));
}

export function buildTitleArt() {
  const W = 480;
  const H = 270;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.imageSmoothingEnabled = false;
  const rng = mulberry32(2026);

  // --- sky gradient in 2px pixel bands ---
  for (let y = 0; y < H; y += 2) {
    const t = clamp(y / 212, 0, 1);
    let r, g, b;
    if (t < 0.55) {
      const k = t / 0.55;
      r = lerp(4, 10, k);
      g = lerp(10, 30, k);
      b = lerp(19, 44, k);
    } else {
      const k = (t - 0.55) / 0.45;
      r = lerp(10, 44, k);
      g = lerp(30, 86, k);
      b = lerp(44, 82, k);
    }
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    ctx.fillRect(0, y, W, 2);
  }

  // --- stars ---
  const stars = [];
  for (let i = 0; i < 190; i++) {
    const x = Math.floor(rng() * W);
    const y = Math.floor(rng() * 190);
    const c = rng();
    ctx.fillStyle = c < 0.6 ? 'rgba(207,231,255,0.85)' : c < 0.82 ? 'rgba(255,224,150,0.85)' : 'rgba(120,235,205,0.8)';
    const s = rng() < 0.12 ? 2 : 1;
    ctx.fillRect(x, y, s, s);
    if (s === 2) stars.push({ x, y });
  }

  // --- pale moon with halo ---
  const moonX = 396;
  const moonY = 46;
  const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 58);
  halo.addColorStop(0, 'rgba(255,228,163,0.32)');
  halo.addColorStop(0.45, 'rgba(255,200,120,0.1)');
  halo.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 60, moonY - 60, 120, 120);
  ctx.fillStyle = '#ffe6ac';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2cf8e';
  ctx.beginPath();
  ctx.arc(moonX + 7, moonY - 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(moonX - 7, moonY + 7, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a1a26';
  ctx.beginPath();
  ctx.arc(moonX - 9, moonY - 8, 18, 0, Math.PI * 2);
  ctx.fill();

  // --- aurora curtains made from vertical pixel strips ---
  function aurora(baseY, amp, freq, phase, hMax, rgb, alphaMax) {
    for (let x = 0; x < W; x += 2) {
      const y0 = baseY + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.7 + phase * 1.7) * amp * 0.35;
      const len = hMax * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(x * freq * 1.3 + phase * 0.6)));
      const grad = ctx.createLinearGradient(0, y0, 0, y0 + len);
      grad.addColorStop(0, `rgba(${rgb},0)`);
      grad.addColorStop(0.22, `rgba(${rgb},${alphaMax})`);
      grad.addColorStop(0.72, `rgba(${rgb},${alphaMax * 0.45})`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y0, 2, len);
    }
  }
  aurora(52, 16, 0.026, 0.4, 86, '86,240,196', 0.16);
  aurora(74, 13, 0.019, 2.1, 74, '84,190,240', 0.11);
  aurora(38, 11, 0.033, 4.0, 62, '255,196,96', 0.075);

  // --- far mountains ---
  ctx.fillStyle = '#0a1b24';
  ctx.beginPath();
  ctx.moveTo(0, 214);
  ctx.lineTo(0, 198);
  ctx.lineTo(32, 182);
  ctx.lineTo(58, 192);
  ctx.lineTo(88, 172);
  ctx.lineTo(122, 194);
  ctx.lineTo(152, 180);
  ctx.lineTo(190, 206);
  ctx.lineTo(300, 206);
  ctx.lineTo(332, 178);
  ctx.lineTo(366, 194);
  ctx.lineTo(402, 170);
  ctx.lineTo(438, 190);
  ctx.lineTo(480, 176);
  ctx.lineTo(480, 214);
  ctx.closePath();
  ctx.fill();
  // faint teal rim light
  ctx.strokeStyle = 'rgba(92,210,180,0.22)';
  ctx.lineWidth = 1;
  for (const [x0, y0, x1, y1] of [
    [32, 182, 58, 192],
    [88, 172, 122, 194],
    [332, 178, 366, 194],
    [402, 170, 438, 190],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  // second closer ridge
  ctx.fillStyle = '#08161c';
  ctx.beginPath();
  ctx.moveTo(0, 226);
  ctx.lineTo(40, 206);
  ctx.lineTo(78, 218);
  ctx.lineTo(120, 200);
  ctx.lineTo(170, 220);
  ctx.lineTo(240, 206);
  ctx.lineTo(310, 220);
  ctx.lineTo(360, 202);
  ctx.lineTo(410, 218);
  ctx.lineTo(450, 204);
  ctx.lineTo(480, 214);
  ctx.lineTo(480, 240);
  ctx.lineTo(0, 240);
  ctx.closePath();
  ctx.fill();
  // tiny distant trees
  for (let i = 0; i < 60; i++) {
    const x = rng() * W;
    const h = 6 + rng() * 12;
    ctx.fillStyle = 'rgba(5,14,17,0.9)';
    ctx.beginPath();
    ctx.moveTo(x, 226 - h);
    ctx.lineTo(x + 5, 228);
    ctx.lineTo(x - 5, 228);
    ctx.closePath();
    ctx.fill();
  }

  // --- foreground world tree drawn in a pixel buffer for crisp edges ---
  const pb = new PixBuf(W, H);
  const branch = (pts, baseW) => {
    let w = baseW;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      pb.line(x0, y0, x1, y1, C('#080b0c'), w + 7);
      pb.line(x0, y0, x1, y1, C('#15100e'), w + 2);
      pb.line(x0 - w * 0.2, y0 - w * 0.15, x1 - w * 0.2, y1 - w * 0.15, C('#35251a'), Math.max(2, w * 0.42));
      pb.line(x0 - w * 0.28, y0 - w * 0.25, x1 - w * 0.28, y1 - w * 0.25, C('#5a3b24'), Math.max(1, w * 0.16));
      w *= 0.8;
    }
  };

  // roots
  const roots = [
    [[232, 250], [206, 256], [176, 262], [140, 268], [112, 270]],
    [[214, 252], [186, 244], [150, 248], [118, 256], [74, 268]],
    [[196, 258], [156, 256], [118, 262], [86, 270]],
    [[248, 250], [274, 256], [304, 262], [342, 268], [372, 270]],
    [[266, 252], [294, 244], [330, 248], [364, 256], [410, 268]],
    [[284, 258], [324, 256], [364, 262], [398, 270]],
    [[224, 258], [190, 268], [140, 274]],
    [[256, 258], [290, 268], [342, 274]],
  ];
  for (const r of roots) branch(r, 15);

  // trunk polygon
  const trunk = [
    [202, 272],
    [207, 248],
    [214, 224],
    [218, 200],
    [214, 176],
    [220, 152],
    [224, 122],
    [222, 98],
    [230, 84],
    [250, 84],
    [258, 98],
    [256, 122],
    [260, 152],
    [266, 176],
    [262, 200],
    [266, 224],
    [273, 248],
    [278, 272],
  ];
  pb.poly(
    trunk.map(([x, y]) => [240 + (x - 240) * 1.07, y]),
    C('#090c0d'),
  );
  pb.poly(trunk, C('#17110f'));
  pb.poly(
    [
      [228, 268],
      [222, 240],
      [224, 210],
      [220, 180],
      [226, 150],
      [230, 120],
      [236, 96],
      [244, 96],
      [246, 140],
      [244, 190],
      [250, 240],
      [254, 268],
    ],
    C('#211712'),
  );
  // bark ridges and highlights
  for (let i = 0; i < 26; i++) {
    const x = 224 + Math.floor(rng() * 32);
    const y = 100 + Math.floor(rng() * 158);
    const len = 8 + Math.floor(rng() * 22);
    pb.line(x, y, x + Math.floor(rng() * 5 - 2), y + len, rng() < 0.5 ? C('#33231a') : C('#100c0b'), 1);
  }
  for (const [x0, y0, x1, y1] of [
    [224, 120, 219, 176],
    [220, 182, 216, 204],
    [214, 206, 210, 236],
    [218, 110, 224, 98],
  ]) {
    pb.line(x0, y0, x1, y1, C('#5d3e25'), 2);
    pb.line(x0 - 1, y0, x1 - 1, y1, C('#86603a'), 1);
  }
  // knot hole
  pb.ellipse(251, 188, 6, 10, C('#0a0807'));
  pb.ring(251, 188, 8, 12, 2, C('#3a2719'));
  pb.ellipse(251, 188, 2.5, 5, C('#050505'));
  pb.rect(248, 182, 2, 3, C('#6f4b2c'));

  // main branches
  branch(
    [
      [232, 102],
      [196, 80],
      [160, 64],
      [122, 58],
      [82, 44],
      [36, 28],
      [10, 34],
    ],
    25,
  );
  branch(
    [
      [248, 102],
      [284, 78],
      [322, 64],
      [360, 56],
      [402, 42],
      [446, 26],
      [472, 32],
    ],
    25,
  );
  branch(
    [
      [181, 72],
      [168, 42],
      [142, 24],
      [112, 14],
    ],
    13,
  );
  branch(
    [
      [301, 70],
      [318, 42],
      [344, 24],
      [374, 12],
    ],
    13,
  );
  branch(
    [
      [240, 94],
      [226, 58],
      [210, 34],
      [190, 14],
    ],
    15,
  );
  branch(
    [
      [240, 94],
      [254, 60],
      [276, 36],
      [306, 18],
    ],
    15,
  );
  branch(
    [
      [128, 58],
      [110, 74],
      [86, 84],
      [64, 88],
    ],
    8,
  );
  branch(
    [
      [358, 57],
      [380, 72],
      [406, 82],
      [430, 88],
    ],
    8,
  );
  branch(
    [
      [88, 46],
      [58, 58],
      [24, 58],
      [4, 66],
    ],
    9,
  );
  branch(
    [
      [402, 42],
      [432, 54],
      [464, 56],
      [478, 62],
    ],
    9,
  );

  // hanging moss / vines
  for (const [vx, vy, vl] of [
    [70, 86, 36],
    [104, 76, 26],
    [160, 66, 20],
    [322, 66, 22],
    [388, 76, 30],
    [420, 84, 40],
    [38, 56, 28],
    [446, 56, 24],
    [200, 46, 22],
    [286, 44, 26],
  ]) {
    pb.line(vx, vy, vx + (rng() < 0.5 ? -4 : 4), vy + vl, C('#16332a'), 2);
    for (let k = 0; k < vl; k += 5) {
      pb.ellipse(vx + Math.sin(k * 0.5) * 3, vy + k, 3, 2, C('#204b3a'));
      pb.px(vx + Math.sin(k * 0.5) * 3 - 1, vy + k - 1, C('#3f7a58'));
    }
  }

  // canopy clusters
  const clusters = [
    [14, 20, 34],
    [70, 18, 30],
    [128, 20, 28],
    [182, 24, 26],
    [236, 14, 27],
    [292, 18, 28],
    [348, 20, 28],
    [410, 18, 34],
    [470, 28, 30],
    [18, 64, 26],
    [72, 56, 23],
    [126, 46, 22],
    [172, 40, 20],
    [304, 36, 22],
    [356, 40, 22],
    [412, 30, 24],
    [462, 62, 24],
    [22, 102, 19],
    [48, 92, 18],
    [446, 102, 20],
    [476, 132, 18],
    [38, 22, 22],
    [436, 38, 22],
    [152, 24, 18],
    [336, 26, 18],
  ];
  const leafCols = ['#0a211d', '#0e2c24', '#12392c', '#184634', '#21563d'];
  for (const [cx, cy, cr] of clusters) {
    const blobs = 9;
    for (let i = 0; i < blobs; i++) {
      const ang = rng() * Math.PI * 2;
      const rr = rng() * cr * 0.62;
      const bx = cx + Math.cos(ang) * rr;
      const by = cy + Math.sin(ang) * rr * 0.55;
      const brx = cr * (0.42 + rng() * 0.3);
      const bry = cr * (0.26 + rng() * 0.2);
      pb.ellipse(bx, by, brx, bry, C(leafCols[Math.floor(rng() * leafCols.length)]));
    }
    // top-lit leaf highlights
    for (let i = 0; i < 14; i++) {
      const lx = cx + (rng() - 0.5) * cr * 1.35;
      const ly = cy - rng() * cr * 0.45;
      pb.ellipse(lx, ly, 3 + rng() * 3, 1.5 + rng() * 1.2, C(i % 4 === 0 ? '#3d8661' : i % 3 === 0 ? '#2c6a4d' : '#225640'));
      if (i % 5 === 0) pb.px(lx, ly, C('#7fd6a4'));
    }
    // dangling leaf tips
    for (let i = 0; i < 4; i++) {
      const lx = cx + (rng() - 0.5) * cr * 1.3;
      const ly = cy + cr * (0.25 + rng() * 0.25);
      pb.ellipse(lx, ly, 3, 2, C('#143a2c'));
    }
  }

  // a few foreground leaf silhouettes at the edges
  for (let i = 0; i < 44; i++) {
    const left = i % 2 === 0;
    const x = left ? rng() * 90 : 390 + rng() * 90;
    const y = 170 + rng() * 70;
    pb.ellipse(x, y, 10 + rng() * 14, 5 + rng() * 7, C(i % 3 ? '#07120f' : '#0b1b16'));
  }

  // ground silhouette
  pb.poly(
    [
      [0, 262],
      [60, 250],
      [120, 258],
      [180, 252],
      [240, 260],
      [300, 252],
      [360, 258],
      [420, 250],
      [480, 262],
      [480, 270],
      [0, 270],
    ],
    C('#070d0b'),
  );
  // reeds and grass on the ground
  for (let i = 0; i < 60; i++) {
    const x = rng() * W;
    const h = 4 + rng() * 12;
    const y = 266 - rng() * 4;
    pb.line(x, y, x + (rng() - 0.5) * 7, y - h, i % 4 === 0 ? C('#183126') : C('#0d1c16'), 1);
  }

  // glowing veins climbing the trunk and branches from the heart
  const vein = (pts, color, thick = 2) => {
    for (let i = 0; i + 1 < pts.length; i++) pb.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], color, thick);
  };
  const veinGlow = C('#ff9b3d', 95);
  const veinHot = C('#ffd36b');
  const veinCore = C('#fff3c4');
  const veins = [
    [
      [240, 130],
      [238, 116],
      [230, 104],
      [224, 92],
      [214, 78],
      [198, 68],
      [178, 60],
      [156, 56],
      [140, 48],
      [122, 40],
    ],
    [
      [240, 130],
      [242, 116],
      [250, 104],
      [256, 92],
      [268, 78],
      [286, 66],
      [308, 58],
      [330, 54],
      [350, 46],
      [372, 36],
    ],
    [
      [240, 162],
      [244, 184],
      [240, 204],
      [246, 226],
      [240, 246],
      [230, 262],
      [208, 270],
      [180, 274],
    ],
    [
      [240, 162],
      [238, 184],
      [244, 206],
      [238, 230],
      [248, 252],
      [264, 264],
      [292, 270],
    ],
    [
      [230, 104],
      [238, 88],
      [234, 70],
      [224, 52],
      [214, 36],
    ],
    [
      [250, 104],
      [244, 86],
      [252, 68],
      [262, 48],
      [278, 34],
    ],
  ];
  for (const v of veins) {
    vein(v, veinGlow, 4);
    vein(v, C('#c57a33'), 2);
    vein(v, veinHot, 1);
  }
  // small glowing branches off the veins
  for (const [x0, y0, x1, y1] of [
    [208, 76, 196, 56],
    [184, 62, 176, 44],
    [282, 68, 294, 48],
    [322, 56, 336, 38],
    [242, 204, 260, 196],
    [242, 226, 222, 220],
    [238, 114, 228, 122],
    [250, 108, 262, 118],
  ]) {
    pb.line(x0, y0, x1, y1, C('#c57a33'), 2);
    pb.line(x0, y0, x1, y1, veinHot, 1);
  }
  // rune carvings on the trunk (faint teal + gold)
  drawGlyph(pb, 229, 112, 1, 'c', C('#ffcf6a'), null);
  pb.rect(259, 140, 2, 4, C('#ffcf6a'));
  pb.rect(257, 142, 6, 2, C('#ffcf6a'));
  pb.rect(260, 152, 2, 5, C('#52f0c8'));
  pb.rect(257, 154, 4, 2, C('#52f0c8'));
  pb.rect(252, 164, 2, 4, C('#ffcf6a'));
  // glowing nodes along the roots
  for (const [nx, ny] of [
    [170, 258],
    [138, 266],
    [312, 258],
    [346, 266],
    [240, 186],
    [220, 84],
    [262, 82],
  ]) {
    pb.glow(nx, ny, 5, EMBER, 100);
    pb.px(nx, ny, GOLD_H);
  }

  // the heart of Yggdrasil, nested in the trunk
  pb.glow(240, 146, 31, C('#ff8a3c'), 34);
  pb.glow(240, 146, 19, C('#ffd36b'), 44);
  bigHeartOnTree(pb, 240, 146, 2.55);
  // tiny golden rootlets holding the heart
  for (const [x0, y0, x1, y1, x2, y2] of [
    [228, 166, 214, 176, 208, 190],
    [252, 166, 266, 176, 272, 190],
    [220, 134, 208, 122, 204, 108],
    [260, 134, 272, 122, 276, 108],
  ]) {
    pb.line(x0, y0, x1, y1, C('#7a522c'), 2);
    pb.line(x1, y1, x2, y2, C('#ffcf6a'), 1);
  }

  // lone tiny warrior on the right root, facing the tree
  const wx = 322;
  const wy = 244;
  pb.ellipse(wx, wy + 18, 11, 3, C('#050908'));
  // legs
  pb.line(wx - 3, wy + 8, wx - 5, wy + 17, C('#090b0b'), 3);
  pb.line(wx + 2, wy + 8, wx + 4, wy + 17, C('#090b0b'), 3);
  // cloak/body
  pb.poly(
    [
      [wx - 3, wy - 5],
      [wx + 4, wy - 5],
      [wx + 6, wy + 9],
      [wx - 5, wy + 9],
    ],
    C('#0a0d0d'),
  );
  pb.poly(
    [
      [wx + 1, wy - 4],
      [wx + 8, wy + 7],
      [wx + 3, wy + 8],
    ],
    C('#2a1a18'),
  );
  // head/hood
  pb.ellipse(wx, wy - 9, 4, 4.5, C('#0b0e0e'));
  // spear / rune-lance pointing at the heart
  pb.line(wx - 16, wy - 22, wx + 5, wy + 5, C('#090b0b'), 3);
  pb.line(wx - 15, wy - 21, wx + 3, wy + 2, C('#c59a52'), 1);
  pb.poly(
    [
      [wx - 15, wy - 20],
      [wx - 24, wy - 27],
      [wx - 18, wy - 18],
    ],
    C('#0b0d0d'),
  );
  pb.glow(wx - 22, wy - 26, 6, TEAL, 170);
  pb.rect(wx - 23, wy - 27, 2, 2, TEAL_H);

  // composite pixel layer onto sky
  const layer = pixToCanvas(pb);
  ctx.drawImage(layer, 0, 0);

  // fireflies + falling leaves seeds
  const fireflies = [];
  for (let i = 0; i < 46; i++) {
    fireflies.push({
      x: rng() * W,
      y: 120 + rng() * 140,
      r: 9 + rng() * 26,
      sp: 0.2 + rng() * 0.7,
      ph: rng() * Math.PI * 2,
      col: rng() < 0.6 ? '255,211,107' : '82,240,200',
    });
  }
  const leaves = [];
  for (let i = 0; i < 22; i++) {
    leaves.push({ x: rng() * W, y: rng() * H, sp: 5 + rng() * 12, ph: rng() * 10, col: rng() < 0.5 ? '#2a6447' : '#1b4735' });
  }
  return { canvas, heroHeart: { x: 240, y: 146 }, fireflies, leaves };
}

export function drawTitleFrame(ctx, art, t) {
  const W = 480;
  const H = 270;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art.canvas, 0, 0);

  // pulsing warm glow around the heart
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.1);
  const hx = art.heroHeart.x;
  const hy = art.heroHeart.y;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createRadialGradient(hx, hy, 3, hx, hy, 62 + pulse * 16);
  grad.addColorStop(0, `rgba(255,190,95,${0.3 + pulse * 0.14})`);
  grad.addColorStop(0.4, `rgba(255,130,50,${0.14 + pulse * 0.06})`);
  grad.addColorStop(1, 'rgba(255,130,50,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(hx - 90, hy - 90, 180, 180);
  // slowly turning rays
  ctx.translate(hx, hy);
  ctx.rotate(t * 0.07);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    const len = 44 + (i % 3) * 11 + pulse * 8;
    ctx.fillStyle = `rgba(255,205,115,${0.05 + 0.035 * ((i + 1) % 3)})`;
    ctx.beginPath();
    ctx.moveTo(10, -3);
    ctx.lineTo(len, 0);
    ctx.lineTo(10, 3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // fireflies
  for (const f of art.fireflies) {
    const x = (f.x + Math.sin(t * f.sp + f.ph) * f.r + t * 4) % W;
    const y = f.y + Math.cos(t * f.sp * 0.8 + f.ph * 1.3) * f.r * 0.5;
    const a = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * (1.2 + f.sp * 2) + f.ph));
    ctx.fillStyle = `rgba(${f.col},${a.toFixed(3)})`;
    ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
    if (a > 0.75) {
      ctx.fillStyle = `rgba(${f.col},${(a * 0.18).toFixed(3)})`;
      ctx.fillRect(Math.round(x) - 3, Math.round(y), 8, 2);
      ctx.fillRect(Math.round(x), Math.round(y) - 3, 2, 8);
    }
  }

  // drifting leaves
  for (const l of art.leaves) {
    const x = (l.x + Math.sin(t * 0.5 + l.ph) * 26 + t * l.sp) % W;
    const y = (l.y + t * l.sp * 1.7) % H;
    ctx.fillStyle = l.col;
    ctx.fillRect(Math.round(x), Math.round(y), 3, 2);
    ctx.fillStyle = 'rgba(111,190,122,0.5)';
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }

  // subtle sweeping aurora shimmer
  const shim = 0.5 + 0.5 * Math.sin(t * 0.6);
  const ag = ctx.createLinearGradient(0, 0, W, 0);
  ag.addColorStop(0, 'rgba(82,240,200,0)');
  ag.addColorStop(0.35 + shim * 0.3, 'rgba(82,240,200,0.045)');
  ag.addColorStop(1, 'rgba(82,240,200,0)');
  ctx.fillStyle = ag;
  ctx.fillRect(0, 26, W, 110);
}

/* ------------------------------------------------------------------ */
/* Export                                                              */
/* ------------------------------------------------------------------ */
export function createWeaponArt() {
  const repeater = drawGun('repeater');
  const breaker = drawGun('breaker');
  return {
    weapons: {
      repeater: { canvas: repeater.canvas, muzzle: repeater.muzzle, w: 220, h: 150 },
      breaker: { canvas: breaker.canvas, muzzle: breaker.muzzle, w: 220, h: 150 },
    },
    flashes: {
      repeater: drawMuzzleFlash('repeater'),
      breaker: drawMuzzleFlash('breaker'),
    },
    heartHand: drawHeartHand(),
  };
}
