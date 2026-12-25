// Original pixel sprites: monsters, Loki on his throne, pickups, wards and projectiles.
import { C, PixBuf, mulberry32, prepareFrame } from './pixel.js';
import { drawGlyph } from './art-textures.js';

const O = C('#100a0c');
const BARK_D = C('#2c1b13');
const BARK_M = C('#4a2f1e');
const BARK_L = C('#76502f');
const BARK_H = C('#a97846');
const MOSS_D = C('#2b3d21');
const MOSS_M = C('#4d692f');
const MOSS_L = C('#86a548');
const BONE = C('#d8c9a3');
const BONE_D = C('#8d7c5d');
const GOLD = C('#ffd36b');
const GOLD_D = C('#a87832');
const GOLD_H = C('#fff0b8');
const EMBER = C('#ff9b3d');
const EMBER_H = C('#ffd68a');
const TEAL = C('#52f0c8');
const TEAL_D = C('#1f7a6a');
const TEAL_H = C('#d6fff5');
const MAGENTA = C('#ff6a9a');
const MAGENTA_D = C('#7b2a4c');
const IRON = C('#3b404a');
const IRON_H = C('#69707d');

function claws(pb, x, y, dirX, dirY, color = BONE) {
  const px1 = x + dirX * 5;
  const py1 = y + dirY * 5;
  pb.line(x, y, px1, py1 - 3, O, 3);
  pb.line(x, y, px1, py1 - 3, color, 1);
  pb.line(x, y, px1 + dirX * 2, py1 + 1, O, 3);
  pb.line(x, y, px1 + dirX * 2, py1 + 1, color, 1);
  pb.line(x, y, px1 - dirX * 2, py1 + 4, O, 3);
  pb.line(x, y, px1 - dirX * 2, py1 + 4, color, 1);
}

/* ------------------------------------------------------------------ */
/* Root Stalker                                                        */
/* ------------------------------------------------------------------ */
function drawRoot(pb, mode) {
  const attack = mode === 2;
  const walk = mode === 1;
  const bob = walk ? -1 : 0;
  const rng = mulberry32(301 + mode);

  // branch antlers behind the body
  const antler = (sx, sy, ex, ey, sign) => {
    pb.line(sx, sy + bob, ex, ey, O, 4);
    pb.line(sx, sy + bob, ex, ey, BARK_M, 2);
    pb.line(sx + (ex - sx) * 0.45, sy + bob + (ey - sy) * 0.45, ex + sign * 8, ey + 4, O, 3);
    pb.line(sx + (ex - sx) * 0.45, sy + bob + (ey - sy) * 0.45, ex + sign * 8, ey + 4, BARK_L, 1);
    pb.ellipse(ex + sign * 8, ey + 4, 3, 2, MOSS_M);
    pb.px(ex + sign * 8, ey + 3, MOSS_L);
  };
  antler(27, 26, 17, 7, -1);
  antler(37, 26, 48, 6, 1);

  // legs
  const lx = 23 + (walk ? 2 : 0);
  const rx = 41 - (walk ? 2 : 0);
  for (const [x, s] of [
    [lx, 1],
    [rx, -1],
  ]) {
    pb.line(x, 46 + bob, x + s * 2, 58, O, 8);
    pb.line(x, 46 + bob, x + s * 2, 58, BARK_D, 5);
    pb.line(x - 1, 48 + bob, x + s * 1, 57, BARK_M, 2);
    for (let k = -1; k <= 1; k++) {
      pb.line(x + s * 2 + k * 2, 58, x + s * 2 + k * 3, 62, O, 2);
      pb.line(x + s * 2 + k * 2, 58, x + s * 2 + k * 3, 62, BONE_D, 1);
    }
  }

  // arms
  const arm = (shoulderX, sign) => {
    let handX;
    let handY;
    if (attack) {
      handX = shoulderX + sign * 20;
      handY = 31;
    } else {
      handX = shoulderX + sign * 15;
      handY = 45 + (walk ? sign * 2 : 0);
    }
    pb.line(shoulderX, 36 + bob, handX, handY, O, 8);
    pb.line(shoulderX, 36 + bob, handX, handY, BARK_D, 5);
    pb.line(shoulderX + sign * 2, 35 + bob, handX - sign * 2, handY - 1, BARK_M, 2);
    pb.ellipse(handX, handY, 4, 4, O);
    pb.ellipse(handX, handY, 2.8, 2.8, BARK_L);
    claws(pb, handX, handY, sign * 0.8, attack ? -0.5 : 0.8, attack ? GOLD : BONE);
  };
  arm(18, -1);
  arm(46, 1);

  // main hunched body
  pb.ellipse(32, 39 + bob, 17, 13.5, O);
  pb.ellipse(32, 38.5 + bob, 15.5, 12, BARK_D);
  pb.ellipse(31, 35.5 + bob, 12, 8.5, BARK_M);
  // bark ridges
  for (let i = 0; i < 5; i++) {
    const y = 31 + i * 3 + bob;
    pb.line(21 + (i % 2), y, 30, y + 2, BARK_D, 1);
    pb.line(34, y + 1, 43, y, BARK_L, 1);
  }
  // moss on the back
  for (let i = 0; i < 16; i++) {
    pb.px(22 + Math.floor(rng() * 22), 32 + Math.floor(rng() * 12) + bob, i % 3 === 0 ? MOSS_L : MOSS_M);
  }
  // a glowing crack in the chest
  pb.line(38, 38 + bob, 41, 44 + bob, C('#5a2c16'), 2);
  pb.line(39, 39 + bob, 41, 43 + bob, EMBER, 1);

  // head
  pb.ellipse(32, 27 + bob, 10, 9, O);
  pb.ellipse(32, 26.5 + bob, 8.6, 7.5, BARK_D);
  pb.ellipse(31, 24.5 + bob, 6, 4.5, BARK_M);
  pb.line(24, 24 + bob, 29, 21 + bob, BARK_L, 2);
  pb.line(36, 21 + bob, 40, 24 + bob, BARK_L, 2);
  // eyes
  pb.glow(27, 27 + bob, 5, EMBER, 110);
  pb.glow(37, 27 + bob, 5, EMBER, 110);
  pb.rect(26, 26 + bob, 3, 2, O);
  pb.rect(36, 26 + bob, 3, 2, O);
  pb.rect(27, 26 + bob, 2, 2, GOLD);
  pb.rect(37, 26 + bob, 2, 2, GOLD);
  pb.px(27, 26 + bob, GOLD_H);
  pb.px(37, 26 + bob, GOLD_H);
  // mouth
  if (attack) {
    pb.ellipse(32, 34 + bob, 5.5, 4, O);
    pb.ellipse(32, 34.5 + bob, 4, 2.5, C('#511a1a'));
    for (let x = 28; x <= 35; x += 2) {
      pb.px(x, 31 + bob, BONE);
      pb.px(x + 1, 37 + bob, BONE);
    }
    pb.px(29, 35 + bob, EMBER);
    pb.px(34, 35 + bob, EMBER);
  } else {
    pb.rect(28, 32 + bob, 8, 2, O);
    pb.px(29, 32 + bob, BONE);
    pb.px(31, 32 + bob, BONE_D);
    pb.px(35, 33 + bob, BONE);
  }
  // twig crown
  pb.line(28, 19 + bob, 24, 12 + bob, BARK_M, 2);
  pb.line(35, 19 + bob, 40, 11 + bob, BARK_M, 2);
  pb.px(24, 11 + bob, MOSS_L);
  pb.px(41, 10 + bob, MOSS_L);
}

/* ------------------------------------------------------------------ */
/* Bark Hound                                                          */
/* ------------------------------------------------------------------ */
function drawHound(pb, mode) {
  const walkPhase = mode === 1 ? 1 : 0;
  const charge = mode === 2;
  const attack = mode === 3;
  const openJaw = charge || attack;
  const lean = charge ? 3 : 0;

  // tail root
  pb.line(58, 36, 64, 30, O, 6);
  pb.line(58, 36, 64, 30, BARK_D, 4);
  pb.line(64, 30, 70, 31, O, 5);
  pb.line(64, 30, 70, 31, BARK_M, 3);
  pb.line(69, 30, 71, 24, O, 3);
  pb.line(69, 30, 71, 24, BARK_L, 1);

  // back spikes (drawn before the body)
  for (const [sx, sy, h] of [
    [32, 30, 10],
    [40, 28, 14],
    [48, 28, 12],
    [55, 30, 9],
  ]) {
    const hh = h + (charge ? 4 : 0);
    pb.poly(
      [
        [sx - 5, sy + 2],
        [sx + 1, sy - hh],
        [sx + 5, sy + 2],
      ],
      O,
    );
    pb.poly(
      [
        [sx - 3, sy + 1],
        [sx + 1, sy - hh + 3],
        [sx + 3, sy + 1],
      ],
      BARK_L,
    );
    pb.line(sx + 1, sy - hh + 3, sx + 1, sy - 1, BARK_H, 1);
    pb.px(sx - 1, sy - 2, MOSS_L);
  }

  // legs (far pair then near pair)
  const legX = [23, 35, 47, 57];
  legX.forEach((x, i) => {
    const phase = (i + walkPhase) % 2 === 0 ? 1 : -1;
    const dx = walkPhase ? phase * 3 : i < 2 ? -1 : 1;
    const topY = 42;
    const colInner = i === 1 || i === 3 ? BARK_D : BARK_M;
    pb.line(x, topY, x + dx, 58, O, 8);
    pb.line(x, topY, x + dx, 58, colInner, 5);
    pb.line(x - 1, topY + 3, x + dx - 1, 56, BARK_L, 1);
    pb.rect(x + dx - 4, 57, 9, 4, O);
    pb.rect(x + dx - 3, 57, 7, 2, BARK_D);
    for (let k = -1; k <= 1; k++) {
      pb.line(x + dx + k * 3, 60, x + dx + k * 3 - 1, 63, O, 2);
      pb.line(x + dx + k * 3, 60, x + dx + k * 3 - 1, 63, BONE_D, 1);
    }
  });

  // body
  pb.ellipse(39, 39, 22, 13, O);
  pb.ellipse(39, 38, 20.5, 11.5, BARK_D);
  pb.ellipse(37, 34, 16, 7.5, BARK_M);
  // bark plates on the back
  for (let i = 0; i < 4; i++) {
    const px = 27 + i * 8;
    pb.ellipse(px, 31 + (i % 2) * 2, 6, 4, BARK_L);
    pb.ellipse(px, 31 + (i % 2) * 2, 4, 2.2, BARK_M);
    pb.px(px - 2, 29 + (i % 2) * 2, BARK_H);
  }
  // flank ribs / cracks
  pb.line(27, 42, 33, 44, O, 2);
  pb.line(33, 44, 36, 40, O, 2);
  pb.line(45, 44, 52, 41, C('#25160f'), 2);
  pb.line(48, 34, 54, 39, C('#25160f'), 2);
  // moss
  for (let i = 0; i < 12; i++) pb.px(40 + Math.floor((i * 7) % 16), 38 + Math.floor((i * 5) % 9), i % 2 ? MOSS_M : MOSS_D);
  pb.ellipse(43, 40, 4, 2, MOSS_M);
  pb.px(42, 39, MOSS_L);
  // glowing ember fissure
  pb.line(38, 36, 42, 40, C('#6e3416'), 2);
  pb.px(40, 38, EMBER);
  pb.px(41, 39, GOLD);

  // horns behind head
  pb.line(22 + lean, 28, 27 + lean, 12, O, 5);
  pb.line(22 + lean, 28, 27 + lean, 12, BARK_D, 3);
  pb.line(21 + lean, 20, 17 + lean, 15, O, 4);
  pb.line(21 + lean, 20, 17 + lean, 15, BARK_L, 2);
  pb.px(28 + lean, 11, MOSS_L);
  pb.px(16 + lean, 14, MOSS_M);

  // head
  const hx = 19 + lean;
  const hy = 37 - (charge ? 2 : 0);
  pb.ellipse(hx, hy, 12, 11, O);
  pb.ellipse(hx, hy - 0.5, 10, 9, BARK_M);
  pb.ellipse(hx - 1, hy - 3.5, 8, 5, BARK_L);
  // cheek plates
  pb.line(hx - 4, hy + 5, hx + 5, hy + 7, BARK_D, 2);
  pb.ellipse(hx + 3, hy + 1, 5, 5, BARK_D);

  if (openJaw) {
    // upper snout
    pb.poly(
      [
        [hx - 5, hy - 3],
        [4, hy - 2],
        [2, hy + 3],
        [hx - 4, hy + 4],
      ],
      O,
    );
    pb.poly(
      [
        [hx - 6, hy - 1],
        [4, hy],
        [3, hy + 2],
        [hx - 5, hy + 2],
      ],
      BARK_M,
    );
    // gaping maw
    pb.poly(
      [
        [5, hy + 3],
        [hx - 2, hy + 4],
        [hx + 2, hy + 11],
        [10, hy + 12],
      ],
      O,
    );
    pb.ellipse(hx + 2, hy + 8, 5, 5, C('#551a1a'));
    // lower jaw
    pb.poly(
      [
        [5, hy + 10],
        [hx + 2, hy + 9],
        [hx + 3, hy + 16],
        [10, hy + 15],
      ],
      O,
    );
    pb.poly(
      [
        [7, hy + 11],
        [hx + 1, hy + 11],
        [hx + 1, hy + 14],
        [10, hy + 14],
      ],
      BARK_D,
    );
    // teeth
    for (let i = 0; i < 4; i++) {
      const tx = 7 + i * 4;
      pb.poly(
        [
          [tx, hy + 3],
          [tx + 3, hy + 3],
          [tx + 1.5, hy + 7],
        ],
        BONE,
      );
      pb.poly(
        [
          [tx + 1, hy + 12],
          [tx + 4, hy + 12],
          [tx + 2.5, hy + 8],
        ],
        BONE,
      );
    }
    pb.px(3, hy + 1, O);
    // drool ember
    pb.line(8, hy + 9, 9, hy + 12, EMBER, 1);
  } else {
    // closed snout
    pb.poly(
      [
        [hx - 5, hy - 3],
        [3, hy],
        [3, hy + 5],
        [hx - 4, hy + 5],
      ],
      O,
    );
    pb.poly(
      [
        [hx - 6, hy - 1],
        [4, hy + 1],
        [4, hy + 3],
        [hx - 5, hy + 3],
      ],
      BARK_M,
    );
    pb.ellipse(4, hy + 1, 2.2, 2, O);
    // lip and fangs
    pb.line(6, hy + 4, hx - 4, hy + 5, O, 2);
    pb.poly(
      [
        [7, hy + 4],
        [10, hy + 4],
        [8.5, hy + 8],
      ],
      BONE,
    );
    pb.poly(
      [
        [12, hy + 5],
        [15, hy + 5],
        [13.5, hy + 8],
      ],
      BONE_D,
    );
  }

  // eyes
  const eyeColor = charge || attack ? C('#ff5b3a') : EMBER;
  pb.glow(hx - 4, hy - 3, 5, eyeColor, 120);
  pb.glow(hx + 4, hy - 3, 5, eyeColor, 120);
  pb.rect(hx - 6, hy - 4, 4, 3, O);
  pb.rect(hx + 3, hy - 4, 4, 3, O);
  pb.rect(hx - 5, hy - 3, 2, 2, eyeColor);
  pb.rect(hx + 4, hy - 3, 2, 2, eyeColor);
  pb.px(hx - 5, hy - 3, GOLD_H);
  pb.px(hx + 4, hy - 3, GOLD_H);
  // angry brow
  pb.line(hx - 8, hy - 7, hx - 1, hy - 5, O, 2);
  pb.line(hx + 8, hy - 7, hx + 1, hy - 5, O, 2);
}

/* ------------------------------------------------------------------ */
/* Spore Raven                                                         */
/* ------------------------------------------------------------------ */
function drawRaven(pb, frame) {
  const wingShapes = [
    [
      [26, 28],
      [15, 14],
      [3, 3],
      [7, 17],
      [4, 26],
      [12, 21],
      [13, 31],
      [20, 27],
      [22, 37],
    ],
    [
      [26, 29],
      [13, 17],
      [2, 12],
      [8, 23],
      [4, 34],
      [13, 27],
      [14, 36],
      [21, 31],
      [23, 39],
    ],
    [
      [26, 31],
      [12, 27],
      [2, 42],
      [3, 50],
      [9, 41],
      [10, 53],
      [16, 43],
      [20, 51],
      [23, 40],
    ],
  ];
  const wing = wingShapes[frame];
  const mirror = (pts) => pts.map(([x, y]) => [63 - x, y]);

  // wings
  for (const pts of [wing, mirror(wing)]) {
    const outer = pts.map(([x, y]) => [32 + (x - 32) * 1.06, 32 + (y - 32) * 1.06]);
    pb.poly(outer, O);
    pb.poly(pts, C('#171b2e'));
    // inner feathers
    const inner = pts.map(([x, y]) => [32 + (x - 32) * 0.78 + (x < 32 ? 2 : -2), 31 + (y - 31) * 0.74 + 3]);
    pb.poly(inner, C('#222742'));
    // feather strokes
    const tip = pts[2];
    for (let i = 0; i < 3; i++) {
      const sx = 32 + (tip[0] - 32) * (0.35 + i * 0.2);
      const sy = 30 + (tip[1] - 30) * (0.35 + i * 0.2);
      pb.line(32 + (sx - 32) * 0.55, 32 + (sy - 32) * 0.55, sx, sy, C('#3c456b'), 1);
    }
    pb.line(tip[0] + (tip[0] < 32 ? 3 : -3), tip[1] + 2, tip[0] + (tip[0] < 32 ? 7 : -7), tip[1] + 7, O, 1);
  }

  // tail feathers
  pb.poly(
    [
      [27, 42],
      [37, 42],
      [40, 57],
      [35, 53],
      [32, 61],
      [29, 53],
      [24, 57],
    ],
    O,
  );
  pb.poly(
    [
      [29, 43],
      [35, 43],
      [37, 54],
      [33, 51],
      [32, 57],
      [30, 51],
      [27, 54],
    ],
    C('#1c2035'),
  );
  pb.line(29, 45, 27, 53, C('#3a4266'), 1);
  pb.line(35, 45, 37, 53, C('#3a4266'), 1);

  // talons
  for (const [tx, dir] of [
    [27, -1],
    [37, 1],
  ]) {
    pb.line(tx, 44, tx + dir * 2, 53, O, 3);
    pb.line(tx, 44, tx + dir * 2, 53, GOLD_D, 1);
    pb.line(tx + dir * 2, 53, tx + dir * 5, 56, O, 2);
    pb.line(tx + dir * 2, 53, tx + dir * 5, 56, GOLD, 1);
    pb.line(tx + dir * 2, 53, tx + dir * 1, 57, O, 2);
    pb.line(tx + dir * 2, 53, tx + dir * 1, 57, GOLD_D, 1);
  }

  // spore sacs glow
  const bright = frame === 2;
  pb.glow(32, 37, 12, C('#4fffc0'), bright ? 100 : 70);
  // body
  pb.ellipse(32, 35, 10.5, 12.5, O);
  pb.ellipse(32, 34.5, 9, 11, C('#20233a'));
  pb.ellipse(30, 33, 6, 7, C('#2b304f'));
  for (let y = 29; y <= 42; y += 3) {
    pb.line(25 + (y % 2), y, 31, y + 1, C('#414a72'), 1);
    pb.line(33, y + 1, 39 - (y % 2), y, C('#363e62'), 1);
  }
  // chest spores
  for (const [sx, sy, rad] of [
    [28, 35, 2.6],
    [36, 36, 2.2],
    [32, 40, 2.4],
  ]) {
    pb.ellipse(sx, sy, rad + 1, rad + 1, O);
    pb.ellipse(sx, sy, rad, rad, bright ? C('#7dffb2') : C('#4be0b0'));
    pb.px(sx - 1, sy - 1, C('#e6fff2'));
  }
  // neck ruff
  pb.poly(
    [
      [25, 26],
      [32, 31],
      [39, 26],
      [36, 33],
      [32, 30],
      [28, 33],
    ],
    C('#161a2b'),
  );

  // head
  pb.ellipse(32, 22, 8.5, 8, O);
  pb.ellipse(32, 22, 7.2, 6.8, C('#282d49'));
  pb.ellipse(31, 20, 4.5, 3.8, C('#353c60'));
  // crest tufts
  pb.poly(
    [
      [27, 16],
      [26, 9],
      [31, 14],
    ],
    O,
  );
  pb.poly(
    [
      [31, 14],
      [33, 7],
      [35, 14],
    ],
    O,
  );
  pb.poly(
    [
      [35, 14],
      [40, 10],
      [37, 17],
    ],
    O,
  );
  // beak (front view, pointing down)
  pb.poly(
    [
      [28, 23],
      [36, 23],
      [38, 28],
      [32, 33],
      [26, 28],
    ],
    O,
  );
  pb.poly(
    [
      [29, 24],
      [35, 24],
      [36, 27],
      [32, 31],
      [28, 27],
    ],
    GOLD_D,
  );
  pb.poly(
    [
      [30, 24],
      [32, 24],
      [32, 29],
      [29, 27],
    ],
    GOLD,
  );
  pb.px(31, 25, GOLD_H);
  pb.line(32, 25, 32, 31, O, 1);
  // eyes
  pb.glow(27, 21, 4, TEAL, 140);
  pb.glow(37, 21, 4, TEAL, 140);
  pb.rect(25, 20, 4, 3, O);
  pb.rect(35, 20, 4, 3, O);
  pb.rect(26, 20, 2, 2, TEAL);
  pb.rect(36, 20, 2, 2, TEAL);
  pb.px(26, 20, TEAL_H);
  pb.px(36, 20, TEAL_H);
}

/* ------------------------------------------------------------------ */
/* Rune Thrall                                                         */
/* ------------------------------------------------------------------ */
function drawThrall(pb, mode) {
  const walk = mode === 1;
  const cast = mode === 2;
  const cloak = [
    [20, 35],
    [38, 34],
    [45, 47],
    [48, 61],
    [43, 58],
    [41, 69],
    [35, 62],
    [31, 70],
    [26, 63],
    [20, 70],
    [16, 58],
    [10, 63],
    [13, 48],
  ];
  const cloakOuter = cloak.map(([x, y]) => [26 + (x - 26) * 1.12, 50 + (y - 50) * 1.08]);

  // staff behind arm (drawn first so the hand can wrap over it)
  const staffX = cast ? 44 : 46;
  const staffTop = cast ? 9 : 17;
  pb.line(46, 72, 46, cast ? 60 : 70, O, 5);
  pb.line(46, 72, 46, cast ? 60 : 70, C('#3c2a1e'), 3);
  pb.line(45, 72, 45, cast ? 60 : 70, C('#725033'), 1);
  if (cast) {
    pb.line(46, 62, staffX, staffTop + 5, O, 5);
    pb.line(46, 62, staffX, staffTop + 5, C('#3c2a1e'), 3);
    pb.line(45, 62, staffX - 1, staffTop + 5, C('#725033'), 1);
  }

  // cloak
  pb.poly(cloakOuter, O);
  pb.poly(cloak, C('#1b3128'));
  pb.poly(
    [
      [20, 37],
      [26, 38],
      [30, 50],
      [27, 64],
      [20, 66],
      [16, 56],
      [12, 58],
      [15, 46],
    ],
    C('#274638'),
  );
  pb.line(31, 40, 34, 58, C('#10211c'), 2);
  pb.line(35, 48, 40, 62, C('#0e1c18'), 2);
  for (let i = 0; i < 8; i++) pb.px(16 + (i * 5) % 26, 46 + (i * 7) % 20, MOSS_M);
  // tattered lit hem
  pb.line(16, 59, 19, 68, MOSS_D, 1);
  pb.line(36, 60, 38, 64, MOSS_D, 1);

  // legs
  const legOffset = walk ? 2 : 0;
  const drawLeg = (hx, footDx) => {
    pb.line(hx, 50, hx + footDx * 0.5, 61, O, 6);
    pb.line(hx, 50, hx + footDx * 0.5, 61, BONE_D, 3.5);
    pb.line(hx, 50, hx + footDx * 0.5, 61, BONE, 2);
    pb.line(hx + footDx * 0.5, 61, hx + footDx, 71, O, 5);
    pb.line(hx + footDx * 0.5, 61, hx + footDx, 71, BONE_D, 3);
    pb.line(hx + footDx * 0.5, 61, hx + footDx, 70, BONE, 1.5);
    pb.rect(hx + footDx - 4, 70, 8, 3, O);
    pb.rect(hx + footDx - 3, 70, 6, 2, BONE_D);
  };
  drawLeg(23, -2 + legOffset);
  drawLeg(30, 2 + legOffset);

  // pelvis and spine
  pb.ellipse(26, 50, 6, 4, O);
  pb.ellipse(26, 50, 4.5, 2.8, BONE_D);
  pb.line(23, 44, 30, 49, O, 4);
  pb.line(23, 44, 30, 49, BONE, 2);
  // torso tunic
  pb.poly(
    [
      [18, 36],
      [35, 36],
      [34, 49],
      [26, 53],
      [19, 49],
    ],
    O,
  );
  pb.poly(
    [
      [20, 37],
      [33, 37],
      [32, 48],
      [26, 51],
      [21, 48],
    ],
    C('#24211d'),
  );
  // ribcage
  pb.line(26, 37, 26, 50, BONE_D, 3);
  for (const y of [39, 42, 45]) {
    pb.line(21, y, 26, y + 2, O, 3);
    pb.line(21, y, 25, y + 1.5, BONE, 1.5);
    pb.line(31, y, 26, y + 2, O, 3);
    pb.line(31, y, 27, y + 1.5, BONE, 1.5);
  }
  // glowing sigil in the ribs
  pb.glow(26, 42, 5, MAGENTA, 80);
  pb.rect(25, 41, 2, 3, MAGENTA);

  // pauldrons
  for (const [px, py] of [
    [17, 37],
    [36, 37],
  ]) {
    pb.ellipse(px, py, 7, 5.5, O);
    pb.ellipse(px, py - 0.5, 5.5, 4, BARK_D);
    pb.ellipse(px - 1, py - 2, 4, 2, BARK_M);
    pb.px(px - 2, py - 2, MOSS_L);
    pb.px(px + 1, py - 1, BARK_H);
  }

  // left arm and ritual blade
  pb.line(16, 39, 11, 50, O, 7);
  pb.line(16, 39, 11, 50, BONE_D, 4);
  pb.line(15, 40, 11, 49, BONE, 1.5);
  pb.line(11, 50, 14, 58, O, 6);
  pb.line(11, 50, 14, 58, BONE_D, 3);
  pb.line(11, 50, 14, 57, BONE, 1.5);
  // curved blade
  pb.poly(
    [
      [12, 56],
      [9, 62],
      [5, 68],
      [11, 64],
      [15, 58],
    ],
    O,
  );
  pb.poly(
    [
      [12, 57],
      [10, 62],
      [8, 65],
      [12, 62],
      [14, 58],
    ],
    BONE_D,
  );
  pb.line(11, 59, 9, 63, GOLD, 1);

  // right arm (or raised casting arm)
  if (cast) {
    pb.line(36, 38, 43, 41, O, 7);
    pb.line(36, 38, 43, 41, BONE_D, 4);
    pb.line(36, 38, 42, 40, BONE, 1.5);
    pb.line(43, 41, 47, 33, O, 6);
    pb.line(43, 41, 47, 33, BONE_D, 3);
    pb.line(43, 41, 46, 34, BONE, 1.5);
    pb.ellipse(47, 32, 3.5, 3.5, O);
    pb.ellipse(47, 32, 2.3, 2.3, BONE);
  } else {
    pb.line(36, 39, 41, 49, O, 7);
    pb.line(36, 39, 41, 49, BONE_D, 4);
    pb.line(36, 39, 40, 48, BONE, 1.5);
    pb.line(41, 49, 46, 55, O, 6);
    pb.line(41, 49, 46, 55, BONE_D, 3);
    pb.line(41, 49, 45, 54, BONE, 1.5);
    pb.ellipse(46, 55, 3.3, 3.3, O);
    pb.ellipse(46, 55, 2.2, 2.2, BONE);
  }

  // staff top ornament
  const topY = cast ? staffTop : staffTop;
  if (cast) {
    pb.line(46, topY + 6, staffX, topY + 2, C('#3c2a1e'), 3);
  }
  // prongs
  pb.line(staffX, topY + 6, staffX - 6, topY - 2, O, 4);
  pb.line(staffX, topY + 6, staffX - 6, topY - 2, GOLD_D, 2);
  pb.line(staffX, topY + 6, staffX + 6, topY - 2, O, 4);
  pb.line(staffX, topY + 6, staffX + 6, topY - 2, GOLD_D, 2);
  pb.px(staffX - 6, topY - 3, GOLD);
  pb.px(staffX + 6, topY - 3, GOLD);
  // crystal
  const cy = topY + 2;
  pb.glow(staffX, cy, cast ? 12 : 8, MAGENTA, cast ? 150 : 110);
  pb.poly(
    [
      [staffX, cy - 6],
      [staffX + 4, cy],
      [staffX, cy + 6],
      [staffX - 4, cy],
    ],
    O,
  );
  pb.poly(
    [
      [staffX, cy - 4],
      [staffX + 2.5, cy],
      [staffX, cy + 4],
      [staffX - 2.5, cy],
    ],
    MAGENTA,
  );
  pb.poly(
    [
      [staffX, cy - 3],
      [staffX + 1, cy],
      [staffX, cy + 2],
      [staffX - 1, cy],
    ],
    C('#ffd5e6'),
  );
  if (cast) {
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      pb.line(staffX + Math.cos(ang) * 7, cy + Math.sin(ang) * 7, staffX + Math.cos(ang) * 11, cy + Math.sin(ang) * 11, MAGENTA, 1, 160);
    }
  }

  // skull
  pb.ellipse(26, 27, 9, 10, O);
  pb.ellipse(26, 27, 7.5, 8.4, BONE);
  pb.ellipse(24, 25, 4, 4, C('#efe3c2'));
  // jaw
  pb.poly(
    [
      [20, 31],
      [32, 31],
      [30, 38],
      [22, 38],
    ],
    O,
  );
  pb.poly(
    [
      [21.5, 32],
      [30.5, 32],
      [29, 36.5],
      [23, 36.5],
    ],
    BONE_D,
  );
  for (let x = 23; x <= 28; x += 2) pb.line(x, 32, x, 36, O, 1);
  // cheek cracks
  pb.line(20, 27, 22, 31, O, 1);
  pb.line(32, 27, 30, 31, O, 1);
  // eye sockets
  pb.ellipse(22.5, 26.5, 3, 3.3, O);
  pb.ellipse(29.5, 26.5, 3, 3.3, O);
  pb.glow(22.5, 27, 5, MAGENTA, cast ? 160 : 110);
  pb.glow(29.5, 27, 5, MAGENTA, cast ? 160 : 110);
  pb.rect(22, 27, 2, 2, cast ? C('#ffd5e6') : MAGENTA);
  pb.rect(29, 27, 2, 2, cast ? C('#ffd5e6') : MAGENTA);
  // nose
  pb.poly(
    [
      [26, 28],
      [28, 31],
      [24, 31],
    ],
    O,
  );
  // helmet dome
  pb.poly(
    [
      [16, 23],
      [18, 16],
      [26, 12],
      [34, 16],
      [36, 23],
    ],
    O,
  );
  pb.poly(
    [
      [18, 22],
      [19, 17],
      [26, 14],
      [33, 17],
      [34, 22],
    ],
    IRON,
  );
  pb.line(20, 17, 26, 14, IRON_H, 1);
  pb.line(27, 14, 33, 17, C('#505663'), 1);
  pb.rect(17, 22, 18, 2, GOLD_D);
  pb.rect(18, 22, 9, 1, GOLD);
  drawGlyph(pb, 25, 15, 1, 'c', GOLD, null);
  // horns
  pb.line(18, 20, 13, 13, O, 5);
  pb.line(18, 20, 13, 13, BONE_D, 3);
  pb.line(13, 13, 8, 9, O, 4);
  pb.line(13, 13, 8, 9, BONE, 2);
  pb.px(7, 8, C('#f4ead0'));
  pb.line(34, 20, 39, 13, O, 5);
  pb.line(34, 20, 39, 13, BONE_D, 3);
  pb.line(39, 13, 44, 9, O, 4);
  pb.line(39, 13, 44, 9, BONE, 2);
  pb.px(45, 8, C('#f4ead0'));
}

/* ------------------------------------------------------------------ */
/* Heart + Boss Loki                                                   */
/* ------------------------------------------------------------------ */
function heartShape(pb, cx, cy, s, base, light, core, outline) {
  pb.ellipse(cx - 2.9 * s, cy - 1.9 * s, 3.6 * s, 3.6 * s, outline);
  pb.ellipse(cx + 2.9 * s, cy - 1.9 * s, 3.6 * s, 3.6 * s, outline);
  pb.poly(
    [
      [cx - 6.4 * s, cy - 0.7 * s],
      [cx + 6.4 * s, cy - 0.7 * s],
      [cx, cy + 7.4 * s],
    ],
    outline,
  );
  pb.ellipse(cx - 2.9 * s, cy - 1.9 * s, 2.8 * s, 2.8 * s, base);
  pb.ellipse(cx + 2.9 * s, cy - 1.9 * s, 2.8 * s, 2.8 * s, base);
  pb.poly(
    [
      [cx - 5.3 * s, cy - 0.4 * s],
      [cx + 5.3 * s, cy - 0.4 * s],
      [cx, cy + 6 * s],
    ],
    base,
  );
  pb.ellipse(cx - 3.3 * s, cy - 2.4 * s, 1.5 * s, 1.3 * s, light);
  pb.ellipse(cx + 2.3 * s, cy - 2.2 * s, 1.1 * s, 0.9 * s, light);
  pb.rect(cx - 0.5 * s, cy, 1.2 * s, 3.5 * s, core);
  pb.px(cx - 0.5 * s, cy + 1 * s, light);
}

function drawThrone(pb) {
  const THRONE_D = C('#1a1217');
  const THRONE_M = C('#2c1e23');
  const THRONE_L = C('#4a3335');
  const HORN_D = C('#2a2025');
  const HORN_M = C('#513d42');

  // giant curved horns rising from the backrest
  const horn = (pts, flip) => {
    for (const [thick, col] of [
      [9, O],
      [6, HORN_D],
      [3, HORN_M],
    ]) {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        pb.line(flip ? 127 - x0 : x0, y0, flip ? 127 - x1 : x1, y1, col, thick);
      }
    }
    const [tx, ty] = pts[pts.length - 1];
    pb.rect(flip ? 127 - tx - 1 : tx - 1, ty, 3, 3, C('#d9b77a'));
    // gold bands
    for (const i of [1, 2]) {
      const [bx, by] = pts[i];
      pb.line(flip ? 127 - bx - 2 : bx - 2, by - 3, flip ? 127 - bx - 2 : bx - 2, by + 3, GOLD_D, 2);
    }
  };
  horn(
    [
      [44, 18],
      [30, 9],
      [18, 9],
      [7, 3],
    ],
    false,
  );
  horn(
    [
      [44, 18],
      [30, 9],
      [18, 9],
      [7, 3],
    ],
    true,
  );

  // backrest
  pb.poly(
    [
      [30, 126],
      [30, 20],
      [42, 9],
      [86, 9],
      [98, 20],
      [98, 126],
    ],
    O,
  );
  pb.poly(
    [
      [34, 124],
      [34, 22],
      [45, 13],
      [83, 13],
      [94, 22],
      [94, 124],
    ],
    THRONE_D,
  );
  pb.poly(
    [
      [43, 114],
      [43, 29],
      [52, 21],
      [76, 21],
      [85, 29],
      [85, 114],
    ],
    THRONE_M,
  );
  // panels in the backrest
  for (const x of [48, 56, 72, 80]) pb.line(x, 24, x, 114, C('#160f13'), 2);
  for (const x of [51, 60, 68, 76]) pb.line(x, 34, x, 104, C('#3b282e'), 1);
  // knot carvings
  for (const [cx, cy] of [
    [53, 37],
    [75, 37],
    [53, 104],
    [75, 104],
  ]) {
    pb.poly(
      [
        [cx, cy - 6],
        [cx + 5, cy],
        [cx, cy + 6],
        [cx - 5, cy],
      ],
      C('#1c1316'),
    );
    pb.line(cx, cy - 5, cx + 4, cy, GOLD_D, 1);
    pb.line(cx, cy - 5, cx - 4, cy, GOLD_D, 1);
    pb.line(cx, cy + 5, cx + 4, cy, GOLD_D, 1);
    pb.line(cx, cy + 5, cx - 4, cy, GOLD_D, 1);
    pb.rect(cx - 1, cy - 1, 2, 2, TEAL_D);
  }
  // top crest
  pb.poly(
    [
      [42, 14],
      [50, 6],
      [64, 12],
      [78, 6],
      [86, 14],
      [76, 20],
      [52, 20],
    ],
    O,
  );
  pb.poly(
    [
      [46, 14],
      [52, 9],
      [64, 14],
      [76, 9],
      [82, 14],
      [74, 17],
      [54, 17],
    ],
    THRONE_M,
  );
  pb.glow(64, 15, 8, EMBER, 100);
  pb.ellipse(64, 15, 3.5, 3.5, O);
  pb.ellipse(64, 15, 2.2, 2.2, EMBER);
  pb.px(63, 14, GOLD_H);

  // side pillars
  for (const [x, flip] of [
    [27, false],
    [92, true],
  ]) {
    pb.rect(x, 30, 9, 92, O);
    pb.rect(x + 1, 31, 7, 90, THRONE_D);
    pb.rect(x + 2, 32, 2, 88, THRONE_L);
    for (const y of [48, 84, 106]) pb.rect(x + 1, y, 7, 4, GOLD_D);
    pb.rect(x + 3, 22, 3, 9, O); // spike
    pb.rect(x + 3, 23, 2, 6, HORN_M);
  }

  // armrests
  pb.poly(
    [
      [8, 86],
      [40, 84],
      [46, 90],
      [46, 100],
      [12, 100],
      [8, 95],
    ],
    O,
  );
  pb.poly(
    [
      [11, 88],
      [39, 87],
      [43, 91],
      [43, 97],
      [13, 97],
      [11, 94],
    ],
    THRONE_D,
  );
  pb.line(13, 89, 39, 88, THRONE_L, 2);
  pb.poly(
    [
      [88, 86],
      [120, 86],
      [120, 95],
      [116, 100],
      [82, 100],
      [82, 90],
    ],
    O,
  );
  pb.poly(
    [
      [85, 88],
      [117, 88],
      [117, 94],
      [114, 97],
      [85, 97],
      [85, 91],
    ],
    THRONE_D,
  );
  pb.line(85, 89, 116, 89, THRONE_L, 2);
  // claw ends
  for (const [x, dir] of [
    [9, -1],
    [118, 1],
  ]) {
    pb.ellipse(x, 92, 4, 5, O);
    pb.ellipse(x, 92, 2.5, 3.5, GOLD_D);
    pb.px(x, 90, GOLD);
  }

  // base slab
  pb.poly(
    [
      [9, 118],
      [119, 118],
      [127, 128],
      [1, 128],
    ],
    O,
  );
  pb.poly(
    [
      [14, 120],
      [114, 120],
      [120, 126],
      [8, 126],
    ],
    THRONE_D,
  );
  pb.line(16, 121, 112, 121, GOLD_D, 1);
  pb.line(14, 123, 114, 123, C('#3b282e'), 1);
  for (const x of [22, 104]) {
    pb.poly(
      [
        [x, 122],
        [x + 8, 126],
        [x, 126],
      ],
      TEAL_D,
    );
  }
}

function drawSeatedLoki(pb, mode) {
  const phase2 = mode === 'phase2';
  const active = mode === 'active' || phase2;
  const ROBE = C('#18352d');
  const ROBE_D = C('#0f231e');
  const ROBE_L = C('#2a5545');
  const ROBE_H = C('#3d7760');
  const SKIN = C('#cdb9a1');
  const SKIN_D = C('#937966');
  const SKIN_L = C('#ecd9bf');
  const HAIR = C('#7b2a22');
  const HAIR_L = C('#c2532f');
  const HEART_C = C('#ffe27a');

  // aura behind the figure when the ward is down
  if (active) {
    pb.glow(64, 62, phase2 ? 46 : 34, phase2 ? C('#ff7a3c') : C('#52f0c8'), phase2 ? 55 : 34);
  }

  // robe skirt and legs
  pb.poly(
    [
      [42, 117],
      [45, 93],
      [64, 84],
      [83, 93],
      [86, 117],
      [76, 122],
      [64, 114],
      [52, 122],
    ],
    O,
  );
  pb.poly(
    [
      [45, 116],
      [47, 95],
      [64, 87],
      [81, 95],
      [83, 116],
      [75, 119],
      [64, 110],
      [53, 119],
    ],
    ROBE,
  );
  pb.line(64, 92, 64, 111, ROBE_D, 3);
  pb.line(52, 100, 55, 115, ROBE_D, 2);
  pb.line(76, 100, 73, 115, ROBE_D, 2);
  pb.line(50, 98, 56, 94, ROBE_L, 2);
  pb.line(78, 98, 72, 94, ROBE_L, 2);
  pb.line(55, 105, 58, 105, ROBE_L, 1);
  pb.line(70, 105, 73, 105, ROBE_L, 1);
  pb.line(49, 116, 55, 117, GOLD_D, 2);
  pb.line(73, 117, 79, 116, GOLD_D, 2);
  pb.px(52, 111, GOLD);
  pb.px(75, 111, GOLD);
  // boots
  pb.poly(
    [
      [42, 117],
      [52, 119],
      [51, 124],
      [41, 123],
    ],
    O,
  );
  pb.poly(
    [
      [86, 117],
      [76, 119],
      [77, 124],
      [87, 123],
    ],
    O,
  );
  pb.line(43, 121, 49, 122, GOLD_D, 1);
  pb.line(85, 121, 79, 122, GOLD_D, 1);

  // torso
  pb.poly(
    [
      [48, 90],
      [50, 59],
      [56, 50],
      [72, 50],
      [78, 59],
      [80, 90],
      [64, 96],
    ],
    O,
  );
  pb.poly(
    [
      [51, 89],
      [53, 60],
      [58, 53],
      [70, 53],
      [75, 60],
      [77, 89],
      [64, 94],
    ],
    ROBE,
  );
  // robe lapels with gold trim
  pb.poly(
    [
      [53, 60],
      [60, 54],
      [61, 62],
      [58, 88],
      [53, 88],
    ],
    ROBE_L,
  );
  pb.poly(
    [
      [75, 60],
      [68, 54],
      [67, 62],
      [70, 88],
      [75, 88],
    ],
    ROBE_L,
  );
  pb.line(59, 55, 60, 61, GOLD_D, 1);
  pb.line(60, 61, 57, 87, GOLD_D, 1);
  pb.line(69, 55, 68, 61, GOLD_D, 1);
  pb.line(68, 61, 71, 87, GOLD_D, 1);
  pb.line(55, 66, 55, 82, ROBE_H, 1);
  pb.line(73, 66, 73, 82, ROBE_H, 1);
  // belt
  pb.line(54, 86, 74, 86, O, 5);
  pb.line(54, 86, 74, 86, GOLD_D, 3);
  pb.rect(61, 83, 7, 6, O);
  pb.rect(62, 84, 5, 4, GOLD);
  pb.rect(63, 85, 3, 2, TEAL);
  pb.px(63, 85, TEAL_H);

  // exposed chest cavity
  pb.ellipse(64, 67, 12, 14, O);
  pb.ellipse(64, 67, 10.5, 12.5, C('#28161b'));
  pb.ellipse(64, 67, 8, 10, C('#3b1a1e'));
  // rib hints
  for (const [y, w] of [
    [59, 7],
    [65, 9],
    [71, 8],
  ]) {
    pb.line(64 - w, y, 64 - 3, y + 2, C('#6f4a45'), 2);
    pb.line(64 + w, y, 64 + 3, y + 2, C('#6f4a45'), 2);
  }

  // heart of Yggdrasil
  const glowR = active ? (phase2 ? 25 : 18) : 12;
  pb.glow(64, 67, glowR, C('#ff8a3c'), active ? 150 : 100);
  heartShape(pb, 64, 67, active ? 1.25 : 1.05, C('#e8502c'), C('#ff9b4a'), HEART_C, C('#5c1512'));
  if (active) {
    // golden splinters of light
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.2;
      const r0 = 10;
      const r1 = phase2 ? 22 : 16;
      pb.line(64 + Math.cos(a) * r0, 67 + Math.sin(a) * r0, 64 + Math.cos(a) * r1, 67 + Math.sin(a) * r1, GOLD, 1, phase2 ? 200 : 130);
    }
  }
  // dark roots crossing the heart
  pb.line(58, 62, 62, 66, C('#431218'), 1);
  pb.line(69, 70, 73, 73, C('#431218'), 1);
  pb.px(64, 65, GOLD_H);

  // left sleeve (viewer's left) resting on the armrest
  pb.line(51, 58, 39, 72, O, 13);
  pb.line(39, 72, 33, 86, O, 12);
  pb.line(51, 58, 39, 72, ROBE, 9);
  pb.line(39, 72, 33, 86, ROBE, 8);
  pb.line(50, 58, 39, 71, ROBE_L, 3);
  pb.line(39, 71, 34, 84, ROBE_L, 2);
  pb.ellipse(39, 72, 6, 6, O);
  pb.ellipse(39, 72, 4.5, 4.5, ROBE_L);
  pb.line(31, 85, 36, 87, GOLD, 3);
  // hand
  pb.ellipse(29, 88, 6, 4.5, O);
  pb.ellipse(29, 88, 4.5, 3.2, SKIN);
  pb.line(24, 87, 29, 86, SKIN_L, 1);
  pb.line(25, 90, 31, 89, SKIN_D, 1);
  pb.line(28, 86, 31, 88, SKIN_D, 1);

  // right sleeve holding the staff
  pb.line(77, 58, 91, 70, O, 13);
  pb.line(91, 70, 97, 82, O, 12);
  pb.line(77, 58, 91, 70, ROBE, 9);
  pb.line(91, 70, 97, 82, ROBE, 8);
  pb.line(78, 57, 91, 68, ROBE_L, 3);
  pb.line(91, 69, 96, 80, ROBE_L, 2);
  pb.ellipse(91, 70, 6, 6, O);
  pb.ellipse(91, 70, 4.5, 4.5, ROBE_L);
  pb.line(94, 80, 99, 82, GOLD, 3);

  // staff of trickery
  pb.line(104, 119, 104, 34, O, 6);
  pb.line(104, 119, 104, 34, C('#3c2a1e'), 4);
  pb.line(103, 119, 103, 34, C('#7c5836'), 1);
  pb.ellipse(104, 112, 4.5, 4.5, O);
  pb.ellipse(104, 112, 2.6, 2.6, GOLD_D);
  // staff horns
  pb.line(104, 36, 96, 27, O, 5);
  pb.line(104, 36, 96, 27, GOLD_D, 3);
  pb.line(96, 27, 93, 17, O, 4);
  pb.line(96, 27, 93, 17, GOLD, 2);
  pb.line(104, 36, 112, 27, O, 5);
  pb.line(104, 36, 112, 27, GOLD_D, 3);
  pb.line(112, 27, 115, 17, O, 4);
  pb.line(112, 27, 115, 17, GOLD, 2);
  pb.px(92, 16, GOLD_H);
  pb.px(116, 16, GOLD_H);
  // emerald flame
  const fh = phase2 ? 20 : active ? 14 : 9;
  pb.glow(104, 28, phase2 ? 19 : 13, C('#59ffb4'), phase2 ? 170 : 110);
  pb.poly(
    [
      [104, 28 - fh],
      [110, 26],
      [108, 34],
      [104, 38],
      [100, 34],
      [98, 26],
    ],
    C('#2fbf8a'),
  );
  pb.poly(
    [
      [104, 28 - fh + 4],
      [107, 28],
      [105, 34],
      [104, 36],
      [101, 31],
    ],
    C('#8dffcc'),
  );
  pb.rect(103, 29, 2, 4, C('#effff5'));
  // hand on staff
  pb.ellipse(101, 82, 6, 4.5, O);
  pb.ellipse(101, 82, 4.5, 3.2, SKIN);
  for (let y = 80; y <= 84; y += 2) pb.line(98, y, 105, y - 1, SKIN_D, 1);
  pb.line(100, 80, 103, 80, SKIN_L, 1);

  // hair draping behind the head
  pb.line(54, 31, 48, 45, O, 7);
  pb.line(54, 31, 48, 45, HAIR, 4);
  pb.line(48, 45, 50, 58, O, 6);
  pb.line(48, 45, 50, 58, HAIR, 3);
  pb.line(53, 33, 49, 44, HAIR_L, 1);
  pb.line(74, 31, 80, 45, O, 7);
  pb.line(74, 31, 80, 45, HAIR, 4);
  pb.line(80, 45, 78, 58, O, 6);
  pb.line(80, 45, 78, 58, HAIR, 3);
  pb.line(75, 33, 79, 44, HAIR_L, 1);

  // neck
  pb.rect(59, 47, 10, 8, O);
  pb.rect(60, 48, 8, 6, SKIN_D);
  pb.rect(61, 48, 5, 3, SKIN);

  // face
  pb.ellipse(64, 38, 11.5, 13.5, O);
  pb.ellipse(64, 38, 10, 12, SKIN);
  pb.ellipse(61, 37, 6, 8, SKIN_L);
  // gaunt cheeks
  pb.ellipse(57, 42, 2.5, 4, SKIN_D);
  pb.ellipse(71, 42, 2.5, 4, SKIN_D);
  pb.line(58, 43, 60, 46, C('#6f594b'), 1);
  pb.line(70, 43, 68, 46, C('#6f594b'), 1);
  // nose
  pb.line(64, 36, 64, 42, SKIN_D, 2);
  pb.line(61, 42, 67, 42, C('#6f594b'), 1);
  pb.px(63, 39, SKIN_L);
  // mouth smirk
  pb.line(59, 46, 66, 46, C('#4a2a2c'), 2);
  pb.line(66, 46, 69, 44, C('#4a2a2c'), 1);
  pb.px(62, 47, C('#7b4144'));
  // goatee
  pb.poly(
    [
      [61, 49],
      [67, 49],
      [64, 55],
    ],
    HAIR,
  );
  pb.line(64, 50, 64, 53, HAIR_L, 1);

  // eyes
  if (phase2) {
    pb.glow(58.5, 36, 6, C('#ff6a3a'), 170);
    pb.glow(69.5, 36, 6, C('#ff6a3a'), 170);
  } else {
    pb.glow(58.5, 36, 5, GOLD, 140);
    pb.glow(69.5, 36, 5, GOLD, 140);
  }
  pb.rect(56, 35, 5, 3, O);
  pb.rect(67, 35, 5, 3, O);
  pb.rect(57, 35, 3, 2, phase2 ? C('#ff8a4a') : GOLD);
  pb.rect(68, 35, 3, 2, phase2 ? C('#ff8a4a') : GOLD);
  pb.px(57, 35, GOLD_H);
  pb.px(68, 35, GOLD_H);
  // brows
  pb.line(55, 32, 61, 34, HAIR, 2);
  pb.line(73, 32, 67, 34, HAIR, 2);
  // front hair strands
  pb.line(55, 29, 52, 41, HAIR, 2);
  pb.line(73, 29, 76, 41, HAIR, 2);
  pb.line(54, 30, 53, 38, HAIR_L, 1);
  pb.line(74, 30, 75, 38, HAIR_L, 1);

  // crown and great horns
  pb.line(54, 28, 74, 28, O, 5);
  pb.line(55, 28, 73, 28, GOLD_D, 3);
  pb.line(58, 27, 70, 27, GOLD, 1);
  pb.rect(62, 26, 4, 4, TEAL_D);
  pb.px(63, 27, TEAL_H);
  // small crown points
  for (const x of [57, 64, 71]) {
    pb.poly(
      [
        [x - 2, 27],
        [x, 21],
        [x + 2, 27],
      ],
      O,
    );
    pb.line(x, 23, x, 27, GOLD, 1);
  }
  // horns
  for (const flip of [false, true]) {
    const pts = [
      [55, 27],
      [50, 17],
      [44, 11],
      [37, 8],
    ];
    for (const [th, col] of [
      [8, O],
      [5.5, GOLD_D],
      [3, GOLD],
    ]) {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        pb.line(flip ? 127 - x0 : x0, y0, flip ? 127 - x1 : x1, y1, col, th);
      }
    }
    const [tx, ty] = pts[3];
    pb.px(flip ? 127 - tx : tx, ty, GOLD_H);
    // ridge rings
    const [bx, by] = pts[1];
    pb.line(flip ? 127 - bx - 2 : bx - 2, by - 3, flip ? 127 - bx - 2 : bx - 2, by + 3, O, 1);
  }
}

function drawSlumpedLoki(pb, heartless) {
  const ROBE = C('#18352d');
  const ROBE_D = C('#0f231e');
  const ROBE_L = C('#274c3f');
  const SKIN = C('#c2ad96');
  const SKIN_D = C('#8a7362');
  const HAIR = C('#7b2a22');
  const HAIR_L = C('#b34a2d');

  // pooled robe
  pb.poly(
    [
      [36, 117],
      [44, 97],
      [64, 90],
      [84, 97],
      [92, 117],
      [76, 123],
      [64, 116],
      [52, 123],
    ],
    O,
  );
  pb.poly(
    [
      [40, 117],
      [46, 99],
      [64, 93],
      [82, 99],
      [88, 117],
      [75, 120],
      [64, 112],
      [53, 120],
    ],
    ROBE_D,
  );
  pb.line(50, 105, 58, 118, ROBE, 2);
  pb.line(78, 105, 70, 118, ROBE, 2);
  pb.line(41, 116, 50, 118, GOLD_D, 2);
  pb.line(87, 116, 78, 118, GOLD_D, 2);

  // crumpled torso, bent forward
  pb.poly(
    [
      [47, 91],
      [45, 71],
      [52, 58],
      [70, 58],
      [79, 68],
      [79, 88],
      [64, 95],
    ],
    O,
  );
  pb.poly(
    [
      [50, 89],
      [48, 72],
      [54, 61],
      [69, 61],
      [76, 70],
      [76, 87],
      [64, 92],
    ],
    ROBE,
  );
  pb.poly(
    [
      [49, 72],
      [55, 61],
      [58, 66],
      [56, 86],
      [50, 88],
    ],
    ROBE_L,
  );
  pb.line(54, 62, 52, 87, GOLD_D, 1);
  pb.line(52, 66, 52, 82, C('#3d7760'), 1);

  // torn chest cavity
  const cx = 64;
  const cy = 72;
  if (heartless) {
    pb.glow(cx, cy, 14, C('#12080b'), 120);
    pb.ellipse(cx, cy, 14, 16, O);
    pb.ellipse(cx, cy, 12, 14, C('#070509'));
    pb.poly(
      [
        [53, 64],
        [58, 61],
        [57, 67],
      ],
      C('#2b1116'),
    );
    pb.poly(
      [
        [75, 64],
        [70, 61],
        [71, 67],
      ],
      C('#2b1116'),
    );
    pb.line(55, 80, 58, 85, C('#3b1a1e'), 2);
    pb.line(73, 80, 70, 85, C('#3b1a1e'), 2);
    // dying embers
    pb.px(60, 73, C('#7b3a22'));
    pb.px(68, 80, C('#b3582a'));
    pb.px(66, 67, C('#5a2c16'));
  } else {
    pb.glow(cx, cy, 34, C('#ff8a3c'), 170);
    pb.ellipse(cx, cy, 15, 17, O);
    pb.ellipse(cx, cy, 13, 15, C('#401b1d'));
    // torn cloth petals
    for (const [px, py] of [
      [51, 63],
      [77, 63],
      [52, 82],
      [76, 82],
    ]) {
      pb.poly(
        [
          [px, py - 4],
          [px + (px < 64 ? 5 : -5), py],
          [px, py + 4],
        ],
        C('#6b1f25'),
      );
    }
    // bright heart still beating inside the wound
    pb.glow(cx, cy, 24, C('#ffbf4a'), 190);
    heartShape(pb, cx, cy, 1.55, C('#ee542d'), C('#ffb45a'), C('#fff0b0'), C('#5c1512'));
    // golden root veins spreading from the heart
    for (const [x2, y2] of [
      [47, 62],
      [81, 64],
      [49, 84],
      [79, 85],
      [64, 54],
      [64, 92],
    ]) {
      pb.line(cx, cy, x2, y2, C('#ffcf6a'), 1);
    }
    pb.line(cx, cy, 56, 66, C('#5c1512'), 1);
    pb.line(cx, cy, 72, 78, C('#5c1512'), 1);
  }

  // left arm hanging limp
  pb.line(50, 62, 38, 79, O, 11);
  pb.line(38, 79, 41, 94, O, 10);
  pb.line(50, 62, 38, 79, ROBE, 7);
  pb.line(38, 79, 41, 94, ROBE, 6);
  pb.line(49, 63, 39, 78, ROBE_L, 2);
  pb.ellipse(42, 96, 5.5, 5, O);
  pb.ellipse(42, 96, 4, 3.6, SKIN_D);
  for (let x = 39; x <= 45; x += 2) pb.line(x, 97, x - 1, 102, SKIN_D, 2);

  // right arm draped over the armrest
  pb.line(76, 62, 88, 80, O, 11);
  pb.line(88, 80, 86, 93, O, 10);
  pb.line(76, 62, 88, 80, ROBE, 7);
  pb.line(88, 80, 86, 93, ROBE, 6);
  pb.line(77, 63, 88, 79, ROBE_L, 2);
  pb.ellipse(86, 95, 5.5, 5, O);
  pb.ellipse(86, 95, 4, 3.6, SKIN_D);
  for (let x = 84; x <= 90; x += 2) pb.line(x, 96, x + 1, 101, SKIN_D, 2);

  // dropped staff
  pb.line(92, 114, 121, 107, O, 6);
  pb.line(92, 114, 121, 107, C('#3c2a1e'), 4);
  pb.line(93, 113, 120, 107, C('#7c5836'), 1);
  pb.ellipse(121, 106, 5, 5, O);
  pb.ellipse(121, 106, 3, 3, GOLD_D);
  if (!heartless) {
    pb.glow(121, 106, 8, C('#59ffb4'), 70);
    pb.ellipse(121, 106, 2, 2, C('#59ffb4'));
  }

  // head slumped over to the right, crown askew
  pb.line(72, 30, 86, 50, O, 7);
  pb.line(72, 30, 86, 50, HAIR, 4);
  pb.line(86, 50, 90, 62, O, 6);
  pb.line(86, 50, 90, 62, HAIR, 3);
  pb.line(73, 32, 84, 48, HAIR_L, 1);
  pb.line(52, 35, 48, 52, O, 7);
  pb.line(52, 35, 48, 52, HAIR, 4);
  pb.line(48, 52, 52, 64, O, 6);
  pb.line(48, 52, 52, 64, HAIR, 3);
  // neck
  pb.poly(
    [
      [58, 55],
      [68, 57],
      [70, 65],
      [60, 62],
    ],
    SKIN_D,
  );
  // face tilted
  pb.ellipse(68, 48, 12, 13.5, O);
  pb.ellipse(68, 48, 10.5, 12, SKIN);
  pb.ellipse(64, 47, 5.5, 8, C('#d9c6ae'));
  pb.ellipse(62, 52, 2.5, 4, SKIN_D);
  pb.ellipse(75, 52, 2.5, 4, SKIN_D);
  // closed eyes
  pb.line(62, 46, 66, 48, C('#3a2226'), 2);
  pb.line(71, 48, 76, 47, C('#3a2226'), 2);
  pb.line(60, 43, 66, 45, HAIR, 2);
  pb.line(76, 43, 70, 46, HAIR, 2);
  // nose and pained mouth
  pb.line(69, 46, 70, 51, SKIN_D, 2);
  pb.line(65, 54, 72, 55, C('#4a2a2c'), 2);
  pb.line(72, 55, 75, 53, C('#4a2a2c'), 1);
  // goatee
  pb.poly(
    [
      [67, 58],
      [73, 58],
      [70, 64],
    ],
    HAIR,
  );
  // hair over face
  pb.line(58, 39, 56, 53, HAIR, 2);
  pb.line(78, 40, 82, 55, HAIR, 2);

  // askew crown
  pb.line(59, 33, 78, 37, O, 5);
  pb.line(60, 33, 77, 36, GOLD_D, 3);
  pb.line(62, 33, 74, 35, GOLD, 1);
  pb.px(68, 35, TEAL_H);
  // horns tilted
  for (const [pts, flip] of [
    [
      [
        [59, 32],
        [51, 23],
        [45, 18],
        [38, 17],
      ],
      false,
    ],
    [
      [
        [59, 32],
        [51, 23],
        [45, 18],
        [38, 17],
      ],
      true,
    ],
  ]) {
    const dx = flip ? 12 : 0;
    for (const [th, col] of [
      [8, O],
      [5.5, GOLD_D],
      [3, GOLD],
    ]) {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const fx0 = flip ? 138 - x0 + dx - 12 : x0;
        const fx1 = flip ? 138 - x1 + dx - 12 : x1;
        pb.line(fx0, y0 + 4, fx1, y1 + 4, col, th);
      }
    }
  }
}

function drawLoki(pb, mode) {
  drawThrone(pb);
  if (mode === 'down' || mode === 'heartless') drawSlumpedLoki(pb, mode === 'heartless');
  else drawSeatedLoki(pb, mode);
}

function drawBossWard() {
  const pb = new PixBuf(140, 140);
  const cx = 70;
  const cy = 70;
  const col = C('#52f0c8', 120);
  const colDim = C('#52f0c8', 55);
  const gold = C('#ffd36b', 120);
  // big oval shield rings
  pb.ring(cx, cy, 64, 66, 2.5, col);
  pb.ring(cx, cy, 58, 60, 1.2, colDim);
  pb.ring(cx, cy, 48, 52, 1, colDim);
  // rune diamonds around the rim
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    const x = cx + Math.cos(a) * 63;
    const y = cy + Math.sin(a) * 65;
    pb.poly(
      [
        [x, y - 4],
        [x + 3, y],
        [x, y + 4],
        [x - 3, y],
      ],
      i % 2 ? gold : col,
    );
  }
  // hex shards
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.1;
    const r = 35 + ((i * 13) % 20);
    const x = cx + Math.cos(a) * r * 0.96;
    const y = cy + Math.sin(a) * r;
    pb.line(x - 2, y - 2, x + 2, y - 2, colDim, 1);
    pb.line(x - 2, y + 2, x - 2, y - 2, colDim, 1);
    pb.line(x - 2, y + 2, x + 2, y + 2, colDim, 1);
  }
  // top + bottom glyphs
  drawGlyph(pb, 63, 4, 2, 'c', gold, null);
  drawGlyph(pb, 63, 121, 2, 'd', col, null);
  return pb.frame(8);
}

/* ------------------------------------------------------------------ */
/* Wards, pickups, portal and projectiles                              */
/* ------------------------------------------------------------------ */
function drawWard(cracked) {
  const pb = new PixBuf(48, 72);
  // roots at base
  pb.line(8, 66, 20, 58, O, 6);
  pb.line(8, 66, 20, 58, BARK_D, 4);
  pb.line(40, 66, 28, 58, O, 6);
  pb.line(40, 66, 28, 58, BARK_D, 4);
  pb.line(24, 64, 24, 72, O, 10);
  pb.line(24, 64, 24, 72, BARK_M, 6);
  // monolith outline
  const pts = [
    [24, 3],
    [38, 13],
    [43, 38],
    [37, 62],
    [11, 62],
    [5, 38],
    [10, 13],
  ];
  pb.poly(
    pts.map(([x, y]) => [24 + (x - 24) * 1.14, 34 + (y - 34) * 1.08 + 2]),
    O,
  );
  pb.poly(pts, C('#262d38'));
  pb.poly(
    [
      [24, 7],
      [34, 15],
      [38, 37],
      [34, 58],
      [14, 58],
      [10, 37],
      [14, 15],
    ],
    C('#333c4a'),
  );
  // highlights / bevel
  pb.line(13, 17, 9, 38, C('#5a6678'), 2);
  pb.line(9, 38, 14, 56, C('#4a5566'), 2);
  pb.line(35, 16, 39, 37, C('#151a21'), 2);
  pb.line(39, 37, 34, 57, C('#151a21'), 2);
  // horned top
  pb.poly(
    [
      [24, 2],
      [30, 12],
      [18, 12],
    ],
    O,
  );
  pb.line(15, 11, 8, 6, O, 4);
  pb.line(15, 11, 8, 6, GOLD_D, 2);
  pb.line(33, 11, 40, 6, O, 4);
  pb.line(33, 11, 40, 6, GOLD_D, 2);
  pb.px(7, 5, GOLD);
  pb.px(41, 5, GOLD);
  // glowing eye-rune
  const glowCol = cracked ? C('#2aa892') : C('#52f0c8');
  pb.glow(24, 31, cracked ? 8 : 13, glowCol, cracked ? 90 : 170);
  pb.ellipse(24, 31, 9, 11, C('#111820'));
  pb.ellipse(24, 31, 7, 9, C('#0e2c2e'));
  drawGlyph(pb, 21, 24, 1, 'a', cracked ? C('#5a988c') : TEAL, null);
  pb.line(20, 27, 28, 27, cracked ? C('#5a988c') : TEAL_H, 2);
  pb.line(24, 23, 24, 39, cracked ? C('#5a988c') : TEAL_H, 2);
  // little runes
  pb.rect(20, 47, 3, 1, GOLD_D);
  pb.rect(25, 47, 3, 1, GOLD_D);
  pb.rect(22, 45, 1, 5, GOLD_D);
  pb.rect(26, 45, 1, 5, GOLD_D);
  // moss
  pb.ellipse(15, 57, 5, 3, MOSS_D);
  pb.px(14, 56, MOSS_L);
  pb.px(17, 57, MOSS_M);
  if (cracked) {
    pb.line(28, 16, 24, 25, O, 2);
    pb.line(24, 25, 29, 34, O, 2);
    pb.line(29, 34, 23, 43, O, 2);
    pb.line(37, 31, 33, 39, O, 2);
    pb.line(17, 39, 20, 46, O, 2);
    pb.line(28, 46, 25, 52, O, 2);
    pb.line(13, 24, 17, 29, O, 1);
  }
  return pb.frame(12);
}

function drawApple(big) {
  const pb = new PixBuf(32, 32);
  const scale = big ? 1.15 : 1;
  if (big) {
    pb.glow(16, 18, 15, GOLD, 120);
    pb.ring(16, 17, 13, 13, 1.4, C('#ffd36b', 150));
  } else {
    pb.glow(16, 18, 11, EMBER, 80);
  }
  // apple body
  const r = 7.5 * scale;
  pb.ellipse(16, 19, r + 1, r + 1, O);
  pb.ellipse(16, 19, r, r, C('#d9422e'));
  pb.ellipse(14.5, 17.5, r * 0.7, r * 0.68, C('#ff7a3c'));
  pb.ellipse(13, 16, 3, 2.4, C('#ffc46b'));
  pb.ellipse(19, 22.5, 3.2, 2.8, C('#a62b24'));
  // golden stripe
  pb.line(18, 14, 21, 21, C('#ffd36b'), 1);
  pb.px(14, 15, C('#fff3c4'));
  // stem
  pb.line(16, 12, 17, 8, O, 3);
  pb.line(16, 12, 17, 8, BARK_M, 1);
  // leaf
  pb.ellipse(21, 10, 4, 2.2, O);
  pb.ellipse(21, 10, 3, 1.4, MOSS_M);
  pb.px(20, 9, MOSS_L);
  if (big) {
    pb.px(6, 8, GOLD_H);
    pb.px(26, 23, GOLD_H);
    pb.px(25, 8, GOLD);
  }
  return pb.frame(12);
}

function drawAmmo() {
  const pb = new PixBuf(32, 32);
  pb.glow(16, 19, 12, EMBER, 95);
  // vial body
  pb.poly(
    [
      [11, 9],
      [20, 9],
      [22, 15],
      [22, 26],
      [18, 28],
      [13, 28],
      [10, 25],
      [10, 15],
    ],
    O,
  );
  pb.poly(
    [
      [12.5, 11],
      [19, 11],
      [20.5, 16],
      [20.5, 25],
      [17.5, 26.5],
      [13.5, 26.5],
      [11.5, 24],
      [11.5, 16],
    ],
    C('#28403c'),
  );
  // glowing sap
  pb.poly(
    [
      [12.5, 16],
      [20, 16],
      [20, 24.5],
      [17.5, 25.5],
      [13.5, 25.5],
      [12, 23.5],
    ],
    C('#ffac3e'),
  );
  pb.line(12, 20, 14, 20, C('#ffe08a'), 2);
  pb.px(14, 18, GOLD_H);
  pb.px(18, 23, EMBER_H);
  // glass highlight
  pb.line(13, 14, 13, 23, C('#9fe8d8'), 1, 180);
  pb.line(19, 14, 19, 17, C('#9fe8d8'), 1, 140);
  // cork
  pb.rect(12, 6, 8, 5, O);
  pb.rect(13, 7, 6, 3, C('#8f6b3c'));
  pb.rect(13, 7, 4, 1, C('#c59a5f'));
  // tiny bubbles
  pb.px(16, 21, GOLD_H);
  pb.px(17, 18, GOLD_H);
  return pb.frame(12);
}

function drawRuneStone(kind) {
  const pb = new PixBuf(32, 32);
  const isA = kind === 'a';
  const cGlow = isA ? C('#3fe0c8') : C('#ff9b3d');
  const cCore = isA ? C('#d6fff5') : C('#fff0c2');
  pb.glow(16, 16, 15, cGlow, 120);
  // floating tablet
  const pts = [
    [16, 3],
    [26, 7],
    [27, 21],
    [22, 27],
    [16, 29],
    [10, 27],
    [5, 21],
    [6, 7],
  ];
  pb.poly(
    pts.map(([x, y]) => [16 + (x - 16) * 1.14, 16 + (y - 16) * 1.1]),
    O,
  );
  pb.poly(pts, isA ? C('#163b3a') : C('#402614'));
  pb.poly(
    [
      [16, 6],
      [23, 9],
      [24, 20],
      [20, 25],
      [16, 26],
      [12, 25],
      [8, 20],
      [9, 9],
    ],
    isA ? C('#245957') : C('#6b421e'),
  );
  pb.line(10, 10, 9, 19, isA ? C('#5fbdb0') : C('#d0944d'), 1);
  pb.line(15, 7, 15, 9, cCore, 1);
  drawGlyph(pb, 13, 9, 1, kind, cCore, null);
  // stronger outline pixels for the rune
  if (isA) {
    pb.rect(16, 9, 1, 8, cCore);
    pb.rect(14, 11, 4, 1, cCore);
    pb.rect(13, 13, 6, 1, cCore);
    pb.rect(15, 14, 1, 7, cCore);
  } else {
    pb.rect(12, 10, 1, 8, cCore);
    pb.rect(20, 10, 1, 8, cCore);
    pb.rect(13, 12, 7, 1, cCore);
    pb.rect(14, 14, 5, 1, cCore);
    pb.rect(16, 15, 1, 6, cCore);
  }
  pb.px(16, 24, cCore);
  return pb.frame(12);
}

function drawWeaponPickup() {
  const pb = new PixBuf(72, 40);
  const axis = -0.25;
  const ca = Math.cos(axis);
  const sa = Math.sin(axis);
  const pt = (d, off) => [8 + d * ca - off * sa, 30 + d * sa + off * ca];
  const seg = (d0, d1, off, wid, col, outline = true) => {
    const [cx, cy] = pt((d0 + d1) / 2, off);
    if (outline) pb.rotRect(cx, cy, d1 - d0 + 4, wid + 4, axis, O);
    pb.rotRect(cx, cy, d1 - d0, wid, axis, col);
  };
  pb.glow(40, 22, 22, EMBER, 80);
  for (const off of [-5, 5]) {
    seg(4, 38, off, 9, C('#3a4150'));
    seg(7, 34, off - 2, 2, C('#7f8a99'));
    seg(0, 8, off, 13, C('#8a6430'));
    seg(1, 5, off - 2, 2, GOLD);
    seg(34, 42, off, 12, C('#b88944'));
  }
  seg(36, 56, 0, 24, C('#5b4530'));
  seg(40, 52, 0, 16, C('#8d6c3d'));
  seg(14, 32, 0, 6, C('#4e2d18'));
  seg(16, 30, 0, 2, EMBER);
  seg(54, 70, 0, 22, C('#4a2f1b'));
  seg(56, 68, -4, 3, C('#7d5630'));
  // rune gem
  pb.ellipse(34, 21, 4.5, 4.5, O);
  pb.ellipse(34, 21, 3, 3, EMBER);
  pb.px(33, 20, GOLD_H);
  // spikes
  pb.poly(
    [
      pt(44, -10),
      pt(48, -20),
      pt(50, -8),
    ],
    O,
  );
  pb.poly(
    [
      pt(40, -8),
      pt(44, -16),
      pt(46, -8),
    ],
    BONE_D,
  );
  return pb.frame(12);
}

function drawPortal(frame) {
  const pb = new PixBuf(64, 80);
  const cx = 32;
  const cy = 43;
  // root arch behind
  pb.glow(cx, cy, 38, C('#46e0c8'), 85);
  // glowing depths
  pb.ellipse(cx, cy, 28, 36, O);
  pb.ellipse(cx, cy + 1, 25, 33, C('#0c3b3c'));
  pb.ellipse(cx, cy + 2, 21, 29, C('#0f6363'));
  pb.ellipse(cx, cy + 3, 16, 24, C('#1b9a8e'));
  pb.ellipse(cx, cy + 4, 11, 18, C('#40d8bc'));
  pb.ellipse(cx, cy + 5, 7, 13, C('#9dffe8'));
  pb.ellipse(cx, cy + 6, 3.5, 8, C('#f2fffb'));
  // swirl streaks
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + frame * 0.55;
    const r1 = 0.25 + (i % 3) * 0.18;
    const r2 = r1 + 0.28;
    pb.line(cx + Math.cos(a) * 22 * r1, cy + 4 + Math.sin(a) * 28 * r1, cx + Math.cos(a + 0.5) * 22 * r2, cy + 4 + Math.sin(a + 0.5) * 28 * r2, C('#b9fff2'), 1, 190);
  }
  // braided root ring
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    const wob = Math.sin(a * 9 + (frame ? 0.9 : 0));
    const rx = 27 + wob * 1.5;
    const ry = 35 + wob * 1.2;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    const col = i % 3 === 0 ? C('#6c4e35') : i % 3 === 1 ? C('#3e2b20') : C('#26221f');
    pb.rect(x - 2, y - 2, 4, 4, O);
    pb.rect(x - 1, y - 1, 2, 2, col);
  }
  // top knotted crest
  pb.line(24, 10, 32, 2, O, 5);
  pb.line(24, 10, 32, 2, C('#3e2b20'), 3);
  pb.line(40, 10, 32, 2, O, 5);
  pb.line(40, 10, 32, 2, C('#3e2b20'), 3);
  pb.rect(31, 2, 2, 2, GOLD);
  // rune stones around the arch
  for (const [rx, ry, g] of [
    [32, 6, 'c'],
    [5, 32, 'a'],
    [59, 32, 'b'],
    [10, 64, 'd'],
    [54, 64, 'd'],
  ]) {
    pb.glow(rx + 2, ry + 2, 6, GOLD, 110);
    pb.ellipse(rx + 2, ry + 2, 5.5, 5.5, C('#121a1e'));
    drawGlyph(pb, rx - 2, ry - 2, 1, g, GOLD_H, null);
  }
  // frame 2 shimmer
  if (frame === 1) {
    for (const [x, y] of [
      [22, 28],
      [42, 46],
      [30, 60],
      [38, 22],
    ]) {
      pb.rect(x, y, 2, 2, C('#ffffff'));
      pb.px(x + 3, y + 1, C('#9dffe8'));
    }
  }
  return pb.frame(12);
}

function drawOrb(hex, frame) {
  const pb = new PixBuf(16, 16);
  pb.glow(8, 8, 8, C(hex), frame ? 150 : 190);
  pb.ellipse(8, 8, frame ? 4.5 : 3.6, frame ? 4.5 : 3.6, O);
  pb.ellipse(8, 8, frame ? 3.4 : 2.7, frame ? 3.4 : 2.7, C(hex));
  pb.ellipse(7.5, 7.5, frame ? 1.8 : 1.4, frame ? 1.8 : 1.4, C('#ffffff'));
  return pb.frame();
}

/* ------------------------------------------------------------------ */
/* Export                                                              */
/* ------------------------------------------------------------------ */
export function createSprites() {
  const rootFrames = [0, 1, 2].map((mode) => {
    const pb = new PixBuf(64, 64);
    drawRoot(pb, mode);
    return pb.frame();
  });
  const houndFrames = [0, 1, 2, 3].map((mode) => {
    const pb = new PixBuf(72, 64);
    drawHound(pb, mode);
    return pb.frame();
  });
  const ravenFrames = [0, 1, 2].map((frame) => {
    const pb = new PixBuf(64, 64);
    drawRaven(pb, frame);
    return pb.frame();
  });
  const thrallFrames = [0, 1, 2].map((mode) => {
    const pb = new PixBuf(56, 74);
    drawThrall(pb, mode);
    return pb.frame();
  });

  const bossFrames = {};
  for (const mode of ['warded', 'active', 'phase2', 'down', 'heartless']) {
    const pb = new PixBuf(128, 128);
    drawLoki(pb, mode);
    bossFrames[mode] = pb.frame();
  }

  const portal = [0, 1].map((f) => drawPortal(f));

  // standalone big heart for the banner / UI ornaments
  const bigHeart = (() => {
    const pb = new PixBuf(48, 48);
    pb.glow(24, 25, 23, EMBER, 150);
    heartShape(pb, 24, 24, 3.1, C('#e8502c'), C('#ff9b4a'), C('#ffe27a'), C('#4a100e'));
    return pb.frame(8);
  })();

  return {
    enemies: {
      root: { frames: rootFrames, w: 0.78, h: 0.72, z: 0, shadow: 0.34, radius: 0.34 },
      hound: { frames: houndFrames, w: 0.98, h: 0.84, z: 0, shadow: 0.44, radius: 0.44 },
      raven: { frames: ravenFrames, w: 0.7, h: 0.66, z: 0.28, shadow: 0.28, radius: 0.38 },
      thrall: { frames: thrallFrames, w: 0.66, h: 0.94, z: 0.02, shadow: 0.34, radius: 0.38 },
    },
    boss: { frames: bossFrames, w: 1.42, h: 1.34, z: 0 },
    bossWard: drawBossWard(),
    wards: { frames: [drawWard(false), drawWard(true)], w: 0.5, h: 0.86, z: 0 },
    pickups: {
      health: drawApple(false),
      megahealth: drawApple(true),
      ammo: drawAmmo(),
      runeA: drawRuneStone('a'),
      runeB: drawRuneStone('b'),
      weapon: drawWeaponPickup(),
    },
    portal,
    orbs: {
      spore: [drawOrb('#7dff9e', 0), drawOrb('#7dff9e', 1)],
      rune: [drawOrb('#ff7ac8', 0), drawOrb('#ff7ac8', 1)],
      boss: [drawOrb('#ffbf4a', 0), drawOrb('#ffbf4a', 1)],
    },
    bigHeart,
  };
}
