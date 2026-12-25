// Software raycasting renderer with pixelated output, depth-tested billboards and 2D viewmodel overlay.
import { clamp } from './pixel.js';

const FOV = 0.82;
const WALL_KEYS = [null, 'bark', 'roots', 'stone', 'temple', 'gateA', 'gateB'];
const SPRITE_ALPHA_RE = null;

export class Renderer {
  constructor(canvas, art) {
    this.canvas = canvas;
    this.art = art;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.W = 0;
    this.H = 0;
    this.wallShaded = WALL_KEYS.map((k) => (k ? art.textures[k].shaded : null));
    this.resize(window.innerWidth, window.innerHeight);
  }

  resize(cssW, cssH) {
    const aspect = Math.max(0.35, cssW / Math.max(1, cssH));
    let W;
    let H;
    if (aspect >= 1.1) {
      H = 270;
      W = Math.round(H * aspect);
      if (W < 360) {
        W = 360;
        H = Math.round(W / aspect);
      }
      if (W > 640) {
        W = 640;
        H = Math.round(W / aspect);
      }
    } else if (aspect >= 0.8) {
      W = 340;
      H = Math.round(W / aspect);
    } else {
      // portrait phones: a narrower, taller view keeps a 77° horizontal field of view
      W = 280;
      H = Math.min(620, Math.round(W / aspect));
      W = Math.round(H * aspect);
    }
    if (W === this.W && H === this.H) return;
    this.W = W;
    this.H = H;
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.imageData = this.ctx.createImageData(W, H);
    this.fb = new Uint32Array(this.imageData.data.buffer);
    this.zbuf = new Float32Array(W);
    this.ctx.imageSmoothingEnabled = false;
  }

  makeCamera(game) {
    const p = game.player;
    const yaw = p.yaw + (game.shakeX || 0) * 0.0026;
    const dirX = Math.cos(yaw);
    const dirY = Math.sin(yaw);
    const planeX = -dirY * FOV;
    const planeY = dirX * FOV;
    let horizon = Math.round(this.H * 0.5 + p.pitch * this.H * 0.3 + (game.shakeY || 0));
    horizon = clamp(horizon, Math.round(this.H * 0.24), Math.round(this.H * 0.76));
    return {
      yaw,
      dirX,
      dirY,
      planeX,
      planeY,
      horizon,
      posX: p.x,
      posY: p.y,
      invDet: 1 / (planeX * dirY - dirX * planeY),
      leftX: dirX - planeX,
      leftY: dirY - planeY,
      rightX: dirX + planeX,
      rightY: dirY + planeY,
    };
  }

  render(game) {
    const level = game.level;
    if (!level) return;
    const { W, H, fb, zbuf, art } = this;
    const cam = this.makeCamera(game);
    const tiles = level.tiles;
    const mapW = level.w;
    const mapH = level.h;

    // ---------------- floor + ceiling ----------------
    const floorShaded = art.textures[level.floorTex].shaded;
    const ceilShaded = art.textures[level.ceilTex].shaded;
    const stepSpanX = (cam.rightX - cam.leftX) / W;
    const stepSpanY = (cam.rightY - cam.leftY) / W;
    const horizon = cam.horizon;
    for (let y = 0; y < H; y++) {
      const row = y * W;
      if (y === horizon || y === horizon + 1) {
        // thin horizon seam, kept dark like deep forest
        fb.fill(0xff0a0d0f, row, row + W);
        continue;
      }
      const isFloor = y > horizon;
      const dy = isFloor ? y - horizon : horizon - y;
      const rowDist = (0.5 * H) / dy;
      let si = (rowDist * 1.12) | 0;
      if (si > 15) si = 15;
      const tex = (isFloor ? floorShaded : ceilShaded)[si];
      const stepX = rowDist * stepSpanX;
      const stepY = rowDist * stepSpanY;
      let fx = cam.posX + rowDist * cam.leftX;
      let fy = cam.posY + rowDist * cam.leftY;
      for (let x = 0; x < W; x++) {
        const tx = ((fx * 64) | 0) & 63;
        const ty = ((fy * 64) | 0) & 63;
        fb[row + x] = tex[(ty << 6) | tx];
        fx += stepX;
        fy += stepY;
      }
    }

    // ---------------- walls (DDA) ----------------
    const wallShaded = this.wallShaded;
    for (let x = 0; x < W; x++) {
      const cameraX = (2 * x) / W - 1;
      const rayDirX = cam.dirX + cam.planeX * cameraX;
      const rayDirY = cam.dirY + cam.planeY * cameraX;
      let mapX = cam.posX | 0;
      let mapY = cam.posY | 0;
      const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(1 / rayDirX);
      const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(1 / rayDirY);
      let stepX;
      let stepY;
      let sideDistX;
      let sideDistY;
      if (rayDirX < 0) {
        stepX = -1;
        sideDistX = (cam.posX - mapX) * deltaDistX;
      } else {
        stepX = 1;
        sideDistX = (mapX + 1 - cam.posX) * deltaDistX;
      }
      if (rayDirY < 0) {
        stepY = -1;
        sideDistY = (cam.posY - mapY) * deltaDistY;
      } else {
        stepY = 1;
        sideDistY = (mapY + 1 - cam.posY) * deltaDistY;
      }
      let hitTile = 0;
      let side = 0;
      let steps = 0;
      while (steps++ < 80) {
        if (sideDistX < sideDistY) {
          sideDistX += deltaDistX;
          mapX += stepX;
          side = 0;
        } else {
          sideDistY += deltaDistY;
          mapY += stepY;
          side = 1;
        }
        if (mapX < 0 || mapY < 0 || mapX >= mapW || mapY >= mapH) {
          hitTile = 1;
          break;
        }
        const t = tiles[mapY * mapW + mapX];
        if (t !== 0) {
          hitTile = t;
          break;
        }
      }
      let perp = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
      if (perp < 0.02) perp = 0.02;
      zbuf[x] = perp;
      const lineH = Math.max(1, (H / perp) | 0);
      const drawStart = horizon - (lineH >> 1);
      const yStart = drawStart < 0 ? 0 : drawStart;
      const yEnd = drawStart + lineH > H ? H : drawStart + lineH;
      if (yEnd <= yStart) continue;
      let wallX = side === 0 ? cam.posY + perp * rayDirY : cam.posX + perp * rayDirX;
      wallX -= Math.floor(wallX);
      let texX = (wallX * 64) | 0;
      if (side === 0 && rayDirX > 0) texX = 63 - texX;
      if (side === 1 && rayDirY < 0) texX = 63 - texX;
      let si = (perp * 1.15 + (side === 1 ? 1 : 0)) | 0;
      if (si > 15) si = 15;
      const tex = wallShaded[hitTile][si];
      let texPos = ((yStart - drawStart) * 64) / lineH;
      const texStep = 64 / lineH;
      let idx = yStart * W + x;
      for (let y = yStart; y < yEnd; y++) {
        fb[idx] = tex[((texPos | 0) & 63) * 64 + texX];
        texPos += texStep;
        idx += W;
      }
    }

    // ---------------- billboards ----------------
    const list = game.getRenderables();
    const vis = [];
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const relX = s.x - cam.posX;
      const relY = s.y - cam.posY;
      const tX = cam.invDet * (cam.dirY * relX - cam.dirX * relY);
      const tY = cam.invDet * (-cam.planeY * relX + cam.planeX * relY);
      if (tY < 0.12) continue;
      vis.push({ s, tX, tY });
    }
    vis.sort((a, b) => b.tY - a.tY);

    for (let k = 0; k < vis.length; k++) {
      const { s, tX, tY } = vis[k];
      const frame = s.frame;
      if (!frame) continue;
      const sw = Math.max(1, Math.round((H * s.w) / tY));
      const sh = Math.max(1, Math.round((H * s.h) / tY));
      const centerX = W * 0.5 * (1 + tX / tY);
      const left = centerX - sw * 0.5;
      const bottom = horizon + (H * (0.5 - (s.z || 0))) / tY;
      const top = bottom - sh;
      const x0 = Math.max(0, Math.ceil(left));
      const x1 = Math.min(W, Math.floor(left + sw));
      const y0 = Math.max(0, Math.ceil(top));
      const y1 = Math.min(H, Math.floor(bottom));
      if (x1 <= x0 || y1 <= y0) continue;
      let si = (tY * 1.15) | 0;
      const maxShade = frame.shaded ? frame.shaded.length - 1 : 0;
      if (si > maxShade) si = maxShade;
      if (s.emissive) si = Math.min(si, s.emissive === true ? 2 : s.emissive);
      if (si < 0) si = 0;
      const src = s.flash && frame.white ? frame.white : frame.shaded && frame.shaded[si];
      if (!src) continue;
      const fw = frame.w;
      const fh = frame.h;
      const sxStep = fw / sw;
      const syStep = fh / sh;
      for (let x = x0; x < x1; x++) {
        if (tY >= zbuf[x]) continue;
        let tx = ((x - left) * sxStep) | 0;
        if (tx < 0) tx = 0;
        else if (tx >= fw) tx = fw - 1;
        let tyF = (y0 - top) * syStep;
        let idx = y0 * W + x;
        for (let y = y0; y < y1; y++) {
          let ty = tyF | 0;
          if (ty < 0) ty = 0;
          else if (ty >= fh) ty = fh - 1;
          tyF += syStep;
          const p = src[ty * fw + tx];
          if (p === 0) {
            idx += W;
            continue;
          }
          const a = p >>> 24;
          if (a === 255) {
            fb[idx] = p;
          } else if (a > 0) {
            const dst = fb[idx];
            const dr = dst & 255;
            const dg = (dst >>> 8) & 255;
            const db = (dst >>> 16) & 255;
            const sr = p & 255;
            const sg = (p >>> 8) & 255;
            const sb = (p >>> 16) & 255;
            const af = a / 255;
            const r = (sr * af + dr * (1 - af)) | 0;
            const g = (sg * af + dg * (1 - af)) | 0;
            const b = (sb * af + db * (1 - af)) | 0;
            fb[idx] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
          }
          idx += W;
        }
      }
    }

    // ---------------- present world ----------------
    this.ctx.putImageData(this.imageData, 0, 0);
    this.ctx.imageSmoothingEnabled = false;

    this.drawParticles(game, cam);
    if (game.state === 'rip' || (game.state === 'victory' && game.ripTime < 99)) {
      this.drawHeartFinale(game, cam);
    } else {
      this.drawViewModel(game, cam);
    }
    this.lastCamera = cam;
  }

  project(cam, x, y, z) {
    const relX = x - cam.posX;
    const relY = y - cam.posY;
    const tX = cam.invDet * (cam.dirY * relX - cam.dirX * relY);
    const tY = cam.invDet * (-cam.planeY * relX + cam.planeX * relY);
    if (tY < 0.15) return null;
    return {
      x: this.W * 0.5 * (1 + tX / tY),
      y: cam.horizon + (this.H * (0.5 - z)) / tY,
      depth: tY,
    };
  }

  drawParticles(game, cam) {
    const parts = game.particles;
    if (!parts || !parts.length) return;
    const ctx = this.ctx;
    const { W, H, zbuf } = this;
    ctx.save();
    for (let i = 0; i < parts.length; i++) {
      const pt = parts[i];
      const pr = this.project(cam, pt.x, pt.y, pt.z);
      if (!pr) continue;
      const sx = Math.round(pr.x);
      if (sx < 0 || sx >= W) continue;
      if (pr.depth >= zbuf[sx] + 0.15) continue;
      const size = Math.max(1, Math.round((pt.size * H) / pr.depth));
      const sy = Math.round(pr.y - size * 0.5);
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1) * (pt.alpha ?? 1);
      ctx.fillStyle = pt.color;
      ctx.fillRect(sx - (size >> 1), sy, size, size);
    }
    ctx.restore();
  }

  drawViewModel(game, cam) {
    if (game.state !== 'playing' && game.state !== 'paused' && game.state !== 'dead') return;
    if (game.player.dead) return;
    const { ctx, W, H, art } = this;
    const p = game.player;
    const key = p.weapon === 1 ? 'breaker' : 'repeater';
    const gun = art.weapons[key];
    const scale = clamp(W / 500, 0.62, 1.04);
    const dw = Math.round(gun.w * scale);
    const dh = Math.round(gun.h * scale);
    const moving = p.moving || 0;
    const bobX = Math.sin(p.bobPhase) * 3.4 * (0.3 + 0.7 * moving);
    const bobY = Math.abs(Math.cos(p.bobPhase)) * 2.6 * (0.25 + 0.75 * moving);
    const recoil = p.recoil || 0;
    const raise = p.raise || 0;
    // weapon sits in the lower-right corner, kicks down-right with recoil
    const x = W - dw + Math.round((10 + bobX + recoil * 7 - (1 - scale) * 30) * scale);
    const y = H - dh + Math.round((8 + bobY + recoil * 17 + raise * 66) * scale);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(gun.canvas, x, y, dw, dh);
    if (p.muzzle > 0) {
      const flash = art.flashes[key];
      const mx = x + gun.muzzle.x * scale;
      const my = y + gun.muzzle.y * scale;
      const fw = Math.round(84 * scale * (key === 'breaker' ? 1.22 : 1.05));
      const fh = Math.round(68 * scale * (key === 'breaker' ? 1.22 : 1.05));
      ctx.drawImage(flash, Math.round(mx - fw / 2), Math.round(my - fh / 2), fw, fh);
    }
    ctx.restore();
  }

  drawHeartFinale(game, cam) {
    const { ctx, W, H, art } = this;
    const rt = game.ripTime || 0;
    // warm flash when the heart tears free
    if (rt < 0.62) {
      const a = Math.max(0, 1 - rt / 0.62);
      ctx.save();
      ctx.fillStyle = `rgba(255,224,150,${(a * 0.72).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    if (rt < 0.4) return;
    const rise = clamp((rt - 0.4) / 0.7, 0, 1);
    const ease = 1 - Math.pow(1 - rise, 3);
    const scale = clamp(W / 490, 0.64, 1.02);
    const hw = Math.round(240 * scale);
    const hh = Math.round(208 * scale);
    const beatPhase = (rt % 0.62) / 0.62;
    const beat = Math.exp(-beatPhase * 5.5);
    const pulse = 1 + 0.028 * Math.sin(rt * 7.5) + beat * 0.045;
    const drawW = Math.round(hw * pulse);
    const drawH = Math.round(hh * pulse);
    const sway = Math.sin(rt * 1.7) * 5 * scale;
    const dropIn = (1 - ease) * 170 * scale;
    const baseX = Math.round(W * 0.5 - drawW * 0.52 + sway);
    const baseY = Math.round(H - drawH + 20 * scale + dropIn + Math.sin(rt * 2.3) * 2);
    // heart centre in hand-canvas coordinates (~100, 84)
    const gx = baseX + 100 * scale * pulse;
    const gy = baseY + 84 * scale * pulse;
    const radius = (74 + beat * 16 + Math.sin(rt * 4) * 5) * scale;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, radius);
    g.addColorStop(0, `rgba(255,205,120,${0.2 + beat * 0.14})`);
    g.addColorStop(0.35, `rgba(255,130,55,${0.09 + beat * 0.06})`);
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - radius, gy - radius, radius * 2, radius * 2);
    // slow golden rays behind the heart
    ctx.translate(gx, gy);
    ctx.rotate(rt * 0.16);
    for (let i = 0; i < 16; i++) {
      ctx.rotate((Math.PI * 2) / 16);
      const len = (78 + (i % 4) * 16 + beat * 18) * scale;
      ctx.fillStyle = `rgba(255,214,138,${(0.07 + 0.04 * (i % 3)).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(12 * scale, -3.2 * scale);
      ctx.lineTo(len, 0);
      ctx.lineTo(12 * scale, 3.2 * scale);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(art.heartHand, baseX, baseY, drawW, drawH);
    // rim bloom on top of the hand for the beating core
    ctx.globalCompositeOperation = 'lighter';
    const g2 = ctx.createRadialGradient(gx - 12 * scale, gy - 10 * scale, 1, gx, gy, 42 * scale);
    g2.addColorStop(0, `rgba(255,236,170,${0.18 + beat * 0.22})`);
    g2.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(gx - 70 * scale, gy - 70 * scale, 140 * scale, 140 * scale);
    ctx.restore();
  }
}
