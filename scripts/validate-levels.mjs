#!/usr/bin/env node
// Validates that every level is enclosed, every required objective is reachable with the right runes,
// and prints ASCII maps with --maps.
import { LEVELS, TILE, tileChar, levelToAscii } from '../src/levels.js';

let failed = false;
const fail = (msg) => {
  failed = true;
  console.error('  FAIL ' + msg);
};

for (const level of LEVELS) {
  console.log(`\n== ${level.chapter}: ${level.name} (${level.w}x${level.h}) ==`);
  const { w, h, tiles } = level;

  // Border must be solid
  for (let x = 0; x < w; x++) {
    if (tiles[x] === 0 || tiles[(h - 1) * w + x] === 0) fail(`open border at row top/bottom x=${x}`);
  }
  for (let y = 0; y < h; y++) {
    if (tiles[y * w] === 0 || tiles[y * w + w - 1] === 0) fail(`open border at col left/right y=${y}`);
  }

  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 1 : tiles[y * w + x]);
  const keys = { a: false, b: false };
  const ents = level.entities;
  const runes = ents.filter((e) => e.kind === 'runeA' || e.kind === 'runeB');
  const enemies = ents.filter((e) => ['root', 'hound', 'raven', 'thrall', 'boss'].includes(e.kind));
  const wards = ents.filter((e) => e.kind === 'ward');
  const portal = ents.find((e) => e.kind === 'portal');
  const weapon = ents.find((e) => e.kind === 'weapon');
  const pickups = ents.filter((e) => ['health', 'megahealth', 'ammo', 'weapon'].includes(e.kind));

  function reachable() {
    const seen = new Uint8Array(w * h);
    const q = [[Math.floor(level.start.x), Math.floor(level.start.y)]];
    seen[q[0][1] * w + q[0][0]] = 1;
    const block = (v) => v !== 0;
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        if (seen[ny * w + nx]) continue;
        if (block(at(nx, ny))) continue;
        seen[ny * w + nx] = 1;
        q.push([nx, ny]);
      }
    }
    return seen;
  }

  // Progressively collect reachable runes; each new rune can open a gate and grow the reachable area.
  let seen = reachable();
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of runes) {
      const k = r.kind === 'runeA' ? 'a' : 'b';
      if (!keys[k] && seen[r.cy * w + r.cx]) {
        keys[k] = true;
        changed = true;
        console.log(`  rune ${k.toUpperCase()} reachable at (${r.cx},${r.cy}) -> gates for ${k.toUpperCase()} open`);
        // permanently open matching gates for this reachability pass
        for (let i = 0; i < tiles.length; i++) {
          if (k === 'a' && tiles[i] === TILE.GATE_A) tiles[i] = 0;
          if (k === 'b' && tiles[i] === TILE.GATE_B) tiles[i] = 0;
        }
        seen = reachable();
      }
    }
  }

  for (const r of runes) {
    const k = r.kind === 'runeA' ? 'a' : 'b';
    if (!seen[r.cy * w + r.cx]) fail(`rune ${k.toUpperCase()} is unreachable`);
  }
  if (level.minRun.a !== (runes.some((r) => r.kind === 'runeA') ? 1 : 0)) fail('minRun.a mismatch');
  if (level.minRun.b !== (runes.some((r) => r.kind === 'runeB') ? 1 : 0)) fail('minRun.b mismatch');

  for (const e of [...enemies, ...wards, ...pickups]) {
    if (!seen[e.cy * w + e.cx]) fail(`${e.kind} at (${e.cx},${e.cy}) unreachable`);
  }
  if (portal && !seen[portal.cy * w + portal.cx]) fail('portal unreachable');
  if (level.isBossLevel) {
    for (const needed of ['boss', 'ward']) {
      if (!ents.some((e) => e.kind === needed)) fail(`boss level missing ${needed}`);
    }
    if (ents.filter((e) => e.kind === 'ward').length !== 3) fail('boss level needs exactly 3 wards');
  } else if (!portal) fail('level has no portal');

  // Count floor coverage and required gates
  let floorCount = 0;
  for (const t of tiles) if (t === 0) floorCount++;
  const gateACount = tiles.reduce((n, t) => n + (t === TILE.GATE_A ? 1 : 0), 0);
  const gateBCount = tiles.reduce((n, t) => n + (t === TILE.GATE_B ? 1 : 0), 0);
  console.log(
    `  entities: ${ents.length - 1} (${enemies.length} enemies, ${pickups.length} pickups, ${wards.length} wards, ${runes.length} runes, portal:${portal ? 'yes' : 'no'})`,
  );
  console.log(`  floor cells: ${floorCount}, gates A:${gateACount} B:${gateBCount}, runes reachable: ${keys.a ? 'A' : '-'}${keys.b ? 'B' : '-'}`);
  if (process.argv.includes('--maps')) {
    // Rebuild the display with gates closed for clarity
    console.log(levelToAscii(level));
  }
}

if (failed) {
  console.error('\nLevel validation FAILED');
  process.exit(1);
}
console.log('\nAll levels valid.');
