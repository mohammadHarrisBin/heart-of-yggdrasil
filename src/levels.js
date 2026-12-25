// Level definitions. Tiles are built from rooms, corridors, pillars and gates, then entities are placed.
export const TILE = {
  EMPTY: 0,
  BARK: 1,
  ROOTS: 2,
  STONE: 3,
  TEMPLE: 4,
  GATE_A: 5,
  GATE_B: 6,
};

export const TILE_CHARS = {
  0: '.',
  1: '#',
  2: '%',
  3: 'S',
  4: 'T',
  5: 'A',
  6: 'B',
};

const WALL_CHARS = { '#': TILE.BARK, '%': TILE.ROOTS, S: TILE.STONE, T: TILE.TEMPLE };

const ENTITY_CHARS = {
  P: 'player',
  X: 'portal',
  a: 'runeA',
  b: 'runeB',
  '+': 'health',
  '*': 'megahealth',
  m: 'ammo',
  W: 'weapon',
  1: 'root',
  2: 'hound',
  3: 'raven',
  4: 'thrall',
  L: 'boss',
  o: 'ward',
};

export const ENEMY_NAMES = {
  root: 'Root Stalker',
  hound: 'Bark Hound',
  raven: 'Spore Raven',
  thrall: 'Rune Thrall',
};

function buildLevel(def) {
  const { width: w, height: h } = def;
  const tiles = new Uint8Array(w * h);
  const defaultWall = WALL_CHARS[def.wall || '#'] ?? TILE.BARK;
  tiles.fill(defaultWall);

  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const set = (x, y, v) => {
    if (inside(x, y)) tiles[y * w + x] = v;
  };
  const get = (x, y) => (inside(x, y) ? tiles[y * w + x] : defaultWall);

  const carveRect = (x1, y1, x2, y2) => {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(x, y, TILE.EMPTY);
  };
  const ringWall = (x1, y1, x2, y2, wallId) => {
    for (let y = y1 - 1; y <= y2 + 1; y++) {
      for (let x = x1 - 1; x <= x2 + 1; x++) {
        if (x >= x1 && x <= x2 && y >= y1 && y <= y2) continue;
        if (inside(x, y) && get(x, y) !== TILE.EMPTY) set(x, y, wallId);
      }
    }
  };

  for (const room of def.rooms || []) {
    const [x1, y1, x2, y2, wall] = room;
    carveRect(x1, y1, x2, y2);
    if (wall) ringWall(x1, y1, x2, y2, WALL_CHARS[wall] ?? defaultWall);
  }
  for (const cor of def.corridors || []) {
    const [x1, y1, x2, y2, wall] = cor;
    carveRect(x1, y1, x2, y2);
    ringWall(x1, y1, x2, y2, wall ? WALL_CHARS[wall] ?? defaultWall : defaultWall);
  }
  // corridors cut through room interiors again (corners / T-junctions stay open)
  for (const cor of def.corridors || []) carveRect(cor[0], cor[1], cor[2], cor[3]);

  for (const p of def.pillars || []) {
    const [x1, y1, x2, y2, wall] = p;
    const wallId = WALL_CHARS[wall || '#'] ?? defaultWall;
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(x, y, wallId);
  }
  for (const g of def.gates || []) {
    const [x1, y1, x2, y2, id] = g;
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(x, y, id);
  }

  const entities = [];
  for (const [x, y, ch] of def.entities || []) {
    const kind = ENTITY_CHARS[ch];
    if (!kind) throw new Error(`Unknown entity char ${ch}`);
    if (!inside(x, y)) throw new Error(`Entity outside map: ${x},${y} (${ch})`);
    if (get(x, y) !== TILE.EMPTY) throw new Error(`Entity placed on wall at ${x},${y} (${ch})`);
    entities.push({ kind, x: x + 0.5, y: y + 0.5, cx: x, cy: y });
  }
  const playerEnt = entities.find((e) => e.kind === 'player');
  if (!playerEnt) throw new Error('Level needs a player start');

  return {
    ...def,
    w,
    h,
    tiles,
    entities,
    start: { x: playerEnt.x, y: playerEnt.y, yaw: def.startYaw ?? 0 },
  };
}

const LEVEL_1 = buildLevel({
  id: 'rootward',
  chapter: 'CHAPTER I',
  name: 'THE ROOTWARD PATH',
  tagline: 'Where the roots drink deep.',
  intro: 'The lower roots are crawling with bark-born things. Claim the Rune of Roots and find the gate.',
  width: 28,
  height: 22,
  wall: '#',
  floorTex: 'floorRoots',
  ceilTex: 'ceilCanopy',
  startYaw: -Math.PI / 2,
  ambient: 0,
  rooms: [
    [1, 14, 8, 20, '#'],
    [1, 8, 9, 11, '#'],
    [1, 1, 8, 6, '#'],
    [11, 6, 18, 12, '#'],
    [11, 1, 18, 4, '#'],
    [11, 15, 15, 19, '#'],
    [22, 8, 26, 14, '#'],
  ],
  corridors: [
    [4, 11, 5, 14],
    [4, 6, 5, 8],
    [9, 9, 11, 10],
    [14, 4, 15, 6],
    [13, 12, 14, 15],
    [18, 10, 22, 11],
  ],
  pillars: [
    [4, 3, 5, 4, '#'],
    [14, 8, 15, 9, '#'],
    [23, 12, 24, 13, '#'],
  ],
  gates: [[20, 10, 20, 11, TILE.GATE_A]],
  minRun: { a: 1, b: 0 },
  entities: [
    [4, 18, 'P'],
    // grove
    [7, 2, '1'],
    [6, 5, '2'],
    [2, 2, '*'],
    [2, 5, 'm'],
    // hall
    [8, 9, '1'],
    [1, 10, 'm'],
    [7, 11, '+'],
    // centre
    [12, 11, '1'],
    [16, 7, '3'],
    [17, 11, '2'],
    [12, 7, '+'],
    [17, 6, 'm'],
    // north chamber
    [15, 2, 'a'],
    [12, 3, '3'],
    [11, 2, 'm'],
    [17, 2, '+'],
    // side chamber
    [14, 18, '1'],
    [12, 16, '2'],
    [15, 15, 'm'],
    [11, 19, '+'],
    // exit wing
    [24, 11, 'X'],
    [22, 9, '1'],
    [25, 10, '2'],
    [22, 13, 'm'],
    [26, 13, '+'],
    [26, 8, '1'],
  ],
});

const LEVEL_2 = buildLevel({
  id: 'bough',
  chapter: 'CHAPTER II',
  name: 'THE WHISPERING BOUGH',
  tagline: 'The ravens remember your name.',
  intro: 'Two runes seal the Bifrost. Break the ward on the armoury and claim the World Breaker.',
  width: 32,
  height: 26,
  wall: '%',
  floorTex: 'floorMoss',
  ceilTex: 'ceilForest',
  startYaw: -Math.PI / 2,
  ambient: 1,
  rooms: [
    [1, 19, 7, 24, '%'],
    [1, 11, 9, 16, '%'],
    [2, 2, 9, 7, '#'],
    [11, 9, 20, 18, '%'],
    [22, 2, 29, 7, 'S'],
    [23, 11, 29, 18, 'S'],
    [23, 20, 29, 24, '%'],
  ],
  corridors: [
    [4, 16, 5, 19],
    [9, 13, 11, 14],
    [4, 7, 5, 11],
    [17, 6, 18, 9],
    [18, 6, 22, 7],
    [20, 14, 23, 15],
    [26, 18, 27, 20],
  ],
  pillars: [
    [13, 11, 14, 12, 'S'],
    [17, 15, 18, 16, 'S'],
  ],
  gates: [
    [21, 6, 21, 7, TILE.GATE_A],
    [22, 14, 22, 15, TILE.GATE_B],
  ],
  minRun: { a: 1, b: 1 },
  entities: [
    [4, 22, 'P'],
    [1, 24, 'm'],
    [6, 23, '+'],
    // west grove
    [7, 13, '2'],
    [2, 12, '3'],
    [8, 15, '1'],
    [2, 15, '+'],
    [8, 11, 'm'],
    // rune crypt
    [3, 4, 'a'],
    [7, 4, '4'],
    [3, 6, '3'],
    [7, 2, '1'],
    [8, 6, '+'],
    [2, 2, 'm'],
    // central courtyard
    [15, 13, '2'],
    [19, 10, '3'],
    [12, 16, '4'],
    [13, 17, '1'],
    [19, 17, '1'],
    [11, 10, 'm'],
    [19, 12, '+'],
    // armoury
    [27, 4, 'b'],
    [24, 5, 'W'],
    [25, 3, '4'],
    [28, 5, '2'],
    [23, 3, '3'],
    [29, 2, 'm'],
    [22, 6, '*'],
    // Bifrost threshold
    [26, 14, 'X'],
    [24, 12, '4'],
    [27, 16, '2'],
    [29, 12, '1'],
    [24, 17, 'm'],
    [28, 11, '+'],
    // lower vault
    [25, 22, '2'],
    [28, 23, '1'],
    [24, 21, '1'],
    [28, 24, '*'],
    [23, 23, 'm'],
  ],
});

const LEVEL_3 = buildLevel({
  id: 'throne',
  chapter: 'CHAPTER III',
  name: 'THE THRONE OF LOKI',
  tagline: 'The World Tree holds its breath.',
  intro: 'Loki sits wrapped in a ward of three rune stones. Shatter them, break the trickster, then take what beats in his chest.',
  width: 25,
  height: 26,
  wall: 'S',
  floorTex: 'floorTemple',
  ceilTex: 'ceilTemple',
  startYaw: -Math.PI / 2,
  ambient: 2,
  isBossLevel: true,
  rooms: [
    [8, 20, 16, 24, 'T'],
    [2, 4, 22, 17, 'T'],
  ],
  corridors: [[11, 17, 13, 20]],
  pillars: [
    [6, 8, 7, 9, 'T'],
    [17, 8, 18, 9, 'T'],
    [5, 14, 6, 15, 'T'],
    [18, 14, 19, 15, 'T'],
  ],
  gates: [],
  minRun: { a: 0, b: 0 },
  entities: [
    [12, 23, 'P'],
    [9, 21, '+'],
    [15, 21, 'm'],
    [9, 24, '*'],
    [15, 24, '+'],
    // arena supplies
    [2, 5, 'm'],
    [22, 5, 'm'],
    [2, 16, 'm'],
    [22, 16, 'm'],
    [8, 17, 'm'],
    [16, 17, 'm'],
    [3, 16, '+'],
    [21, 16, '+'],
    [8, 5, '+'],
    [16, 5, '+'],
    [9, 17, '+'],
    [15, 17, '+'],
    [2, 11, '*'],
    [22, 11, '*'],
    // boss and wards
    [12, 6, 'L'],
    [4, 10, 'o'],
    [20, 10, 'o'],
    [12, 11, 'o'],
  ],
});

export const LEVELS = [LEVEL_1, LEVEL_2, LEVEL_3];

export function tileChar(id) {
  return TILE_CHARS[id] || '.';
}

/**
 * Render a level to ASCII for validation and debugging. Entities are drawn on top of floors.
 * Carved floors are '.'; closed gates show A/B.
 */
export function levelToAscii(level) {
  const rows = [];
  const entAt = new Map();
  for (const e of level.entities) entAt.set(`${e.cx},${e.cy}`, e.kind);
  const kindChar = {
    player: 'P',
    portal: 'X',
    runeA: 'a',
    runeB: 'b',
    health: '+',
    megahealth: '*',
    ammo: 'm',
    weapon: 'W',
    root: '1',
    hound: '2',
    raven: '3',
    thrall: '4',
    boss: 'L',
    ward: 'o',
  };
  for (let y = 0; y < level.h; y++) {
    let line = '';
    for (let x = 0; x < level.w; x++) {
      const t = level.tiles[y * level.w + x];
      const ent = entAt.get(`${x},${y}`);
      line += t !== TILE.EMPTY ? tileChar(t) : ent ? kindChar[ent] : ' ';
    }
    rows.push(line);
  }
  return rows.join('\n');
}
