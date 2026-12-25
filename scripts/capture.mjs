// One-time capture script: renders the real game in Chromium and saves the README screenshots + banner.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shotDir = path.join(root, 'screenshots');
const gameUrl = 'http://127.0.0.1:4173/';
const bannerPort = 4174;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

async function waitForServer(url) {
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* server is still starting */
    }
    await wait(500);
  }
  throw new Error(`Server did not start: ${url}`);
}

function serveRoot(port) {
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      try {
        const url = new URL(req.url || '/', 'http://localhost');
        let file = path.join(root, decodeURIComponent(url.pathname));
        if (!file.startsWith(root)) {
          res.writeHead(403).end();
          return;
        }
        const info = await stat(file);
        if (info.isDirectory()) file = path.join(file, 'index.html');
        const data = await readFile(file);
        res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404).end('not found');
      }
    });
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

const stageLevel = ({ index, x, y, yaw, opts = {} }) => {
  const g = window.__HOY__;
  g.debug.warp(index);
  g.debug.hideCard();
  g.debug.setGod(true);
  g.debug.grantAll();
  g.debug.setPlayer(x, y, yaw);
  g.player.hp = opts.hp ?? 100;
  g.player.ammo = opts.ammo ?? 140;
  g.player.weapon = opts.weapon ?? 0;
  g.player.hasBreaker = !!opts.weapon;
  g.player.raise = 0;
  for (let i = 0; i < (opts.steps ?? 20); i++) g.advance(1 / 60);
  return { state: g.state, level: g.level.name };
};

const run = async () => {
  await mkdir(shotDir, { recursive: true });

  const preview = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
    cwd: root,
    stdio: 'ignore',
  });
  const bannerServer = await serveRoot(bannerPort);
  let browser;

  try {
    await waitForServer(gameUrl);
    browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });

    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.on('pageerror', (err) => console.error('[pageerror]', err));
    await page.goto(gameUrl, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__HOY__ && window.__HOY__.state === 'title');
    await page.evaluate(async () => { await document.fonts.ready; });
    await wait(1300);
    await page.screenshot({ path: path.join(shotDir, '00-title.png') });

    await page.evaluate(() => {
      const g = window.__HOY__;
      g.debug.freeze(true);
      g.debug.startRun();
      g.debug.freeze(true);
    });
    await page.evaluate(stageLevel, { index: 0, x: 12.5, y: 20.2, yaw: -Math.PI / 2, opts: { hp: 74, ammo: 42 } });
    await page.screenshot({ path: path.join(shotDir, '01-rootward-path.png') });

    await page.evaluate(stageLevel, { index: 1, x: 27.5, y: 20.8, yaw: -Math.PI / 2, opts: { hp: 58, ammo: 96, weapon: 1 } });
    await page.screenshot({ path: path.join(shotDir, '02-whispering-bough.png') });

    await page.evaluate(stageLevel, { index: 2, x: 12.5, y: 14.2, yaw: -Math.PI / 2, opts: { weapon: 1 } });
    await page.screenshot({ path: path.join(shotDir, '03-throne-of-loki.png') });

    const finale = await page.evaluate(() => {
      const g = window.__HOY__;
      g.debug.setGod(true);
      g.defeatBoss();
      g.run.time = 287;
      g.run.kills = 41;
      g.run.shots = 236;
      g.run.hits = 162;
      g.debug.setPlayer(12.5, 8.25, -Math.PI / 2);
      for (let i = 0; i < 10; i++) g.advance(1 / 60);
      g.interact();
      for (let i = 0; i < 120; i++) g.advance(1 / 60);
      return { state: g.state, ripTime: g.ripTime };
    });
    await page.screenshot({ path: path.join(shotDir, '04-heart-rip.png') });
    await page.evaluate(() => {
      const g = window.__HOY__;
      for (let i = 0; i < 220; i++) g.advance(1 / 60);
    });
    await page.screenshot({ path: path.join(shotDir, '05-victory.png') });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${gameUrl}?touch=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__HOY__ && window.__HOY__.state === 'title');
    await page.evaluate(async () => { await document.fonts.ready; });
    await wait(700);
    await page.screenshot({ path: path.join(shotDir, '06-phone-title.png') });
    await page.evaluate(() => {
      const g = window.__HOY__;
      g.debug.freeze(true);
      g.debug.startRun();
      g.debug.freeze(true);
      g.debug.hideCard();
      g.debug.setGod(true);
      g.debug.setPlayer(12.5, 20.2, -Math.PI / 2);
      g.player.hp = 82;
      g.player.ammo = 48;
      g.player.raise = 0;
      for (let i = 0; i < 20; i++) g.advance(1 / 60);
    });
    await page.screenshot({ path: path.join(shotDir, '07-phone-gameplay.png') });

    await page.setViewportSize({ width: 1280, height: 640 });
    await page.goto(`http://127.0.0.1:${bannerPort}/scripts/banner.html`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => { await document.fonts.ready; });
    await wait(400);
    await page.screenshot({ path: path.join(root, 'banner.png') });

    console.log('Captured screenshots and banner.', { finale });
  } finally {
    if (browser) await browser.close();
    bannerServer.close();
    preview.kill('SIGTERM');
  }
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
